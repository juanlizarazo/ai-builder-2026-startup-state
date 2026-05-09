import { getFirestore } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import Anthropic from '@anthropic-ai/sdk';
import * as logger from 'firebase-functions/logger';

interface IChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ILocalFounderProfile {
  stage: string;
  industries: string[];
  county: string;
  needs: string[];
  urgency: string;
}

interface ILocalInvestorProfile {
  sectors: string[];
  stages: string[];
  geoCounties: string[];
  checkSize: string;
  lookingFor: string[];
}

interface ILocalResource {
  id: string;
  title: string;
  description: string;
  industries: string[];
  locations: string[];
  stage: string;
  needs: string[];
}

interface ILocalCompany {
  id: string;
  name: string;
  description?: string;
  sector?: string;
  stage?: string;
  website?: string;
  isHiring?: boolean;
}

interface IChatRequest {
  sessionId: string;
  messages: IChatMessage[];
}

interface IChatResponse {
  text: string;
  citedResourceIds: string[];
}

export const chat = onCall<IChatRequest, Promise<IChatResponse>>(
  { secrets: ['ANTHROPIC_API_KEY'] },
  async (request) => {
    if (!request.auth?.uid) {
      throw new HttpsError('unauthenticated', 'Sign in to use Navigator chat');
    }

    const { sessionId, messages } = request.data;

    if (!sessionId || !Array.isArray(messages)) {
      throw new HttpsError('invalid-argument', 'Missing sessionId or messages');
    }

    const db = getFirestore();
    const sessionSnap = await db.collection('sessions').doc(sessionId).get();

    if (!sessionSnap.exists) {
      throw new HttpsError('not-found', 'Session not found');
    }

    const session = sessionSnap.data()!;

    if (session['uid'] !== request.auth.uid) {
      throw new HttpsError('permission-denied', 'Cannot chat with another user\'s briefing');
    }

    const isInvestorSession = session['kind'] === 'investor';
    const sessionSummary = (session['summary'] as string) ?? '';
    const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    const queryLower = latestUserMessage.toLowerCase();

    const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY'] });
    let systemPrompt: string;

    if (isInvestorSession) {
      const profile = session['profileSnapshot'] as ILocalInvestorProfile;
      const existingRecs = (session['recommendations'] as Array<{ companyId: string }>) || [];
      const existingCompanyIds = existingRecs.map((r) => r.companyId);

      const companiesSnap = await db.collection('companies').get();

      const allCompanies = companiesSnap.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<ILocalCompany, 'id'>)
      }));

      const scored = allCompanies.map((company) => {
        let score = 0;

        if (company.sector && profile.sectors.includes(company.sector)) {
          score += 2;
        }

        if (company.stage && profile.stages.includes(company.stage)) {
          score += 2;
        }

        const textLower = `${company.name} ${company.description ?? ''}`.toLowerCase();
        const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 3);

        if (queryWords.some((word) => textLower.includes(word))) {
          score += 3;
        }

        if (existingCompanyIds.includes(company.id)) {
          score += 1;
        }

        return { company, score };
      });

      const topCompanies = scored
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((s) => s.company);

      const companyContext = topCompanies
        .map((c) => `[ID: ${c.id}] ${c.name}${c.sector ? ` (${c.sector})` : ''}${c.stage ? ` — ${c.stage}` : ''}\n${(c.description ?? '').substring(0, 200)}`)
        .join('\n\n');

      const checkSizeLabels: Record<string, string> = {
        'lt50k': '< $50k',
        '50k-250k': '$50k – $250k',
        '250k-1m': '$250k – $1M',
        '1m-plus': '$1M+'
      };

      systemPrompt = `You are the Startup State Navigator, an AI advisor for investors exploring Utah's startup ecosystem.

Investor focus:
- Sectors: ${profile.sectors.join(', ')}
- Stages: ${profile.stages.join(', ')}
- Geography: ${profile.geoCounties.join(', ')} County
- Check size: ${checkSizeLabels[profile.checkSize] ?? profile.checkSize}
- Looking for: ${profile.lookingFor.join(', ')}

Shortlist summary: ${sessionSummary}

Relevant companies:
${companyContext}

Instructions:
- Be direct, specific, and helpful — 2-3 paragraphs max
- When referencing a company, use [RESOURCE:id] notation (e.g., [RESOURCE:${topCompanies[0]?.id ?? 'abc123'}])
- Focus on actionable deal-flow advice for this investor's specific thesis`;
    } else {
      const profile = session['profileSnapshot'] as ILocalFounderProfile;
      const existingRecs = (session['recommendations'] as Array<{ resourceId: string }>) || [];
      const existingResourceIds = existingRecs.map((r) => r.resourceId);

      const resourcesSnap = await db.collection('resources').where('status', '==', 'published').get();

      const allResources = resourcesSnap.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<ILocalResource, 'id'>)
      }));

      const scored = allResources.map((resource) => {
        let score = 0;

        if (resource.stage === profile.stage || resource.stage === 'All Stages') {
          score += 2;
        }

        if (profile.industries.some((ind) => resource.industries.includes(ind))) {
          score += 2;
        }

        if (resource.locations.some((loc) => {
          const locLower = loc.toLowerCase();
          const countyLower = profile.county.toLowerCase();

          return locLower.includes(countyLower) || countyLower.includes(locLower);
        })) {
          score += 1;
        }

        const needsOverlap = profile.needs.filter((need) => resource.needs.includes(need)).length;
        score += Math.min(needsOverlap, 2);

        const textLower = `${resource.title} ${resource.description}`.toLowerCase();
        const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 3);

        if (queryWords.some((word) => textLower.includes(word))) {
          score += 3;
        }

        if (existingResourceIds.includes(resource.id)) {
          score += 1;
        }

        return { resource, score };
      });

      const topResources = scored
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((s) => s.resource);

      const resourceContext = topResources
        .map((r) => `[ID: ${r.id}] ${r.title}\n${r.description.substring(0, 200)}`)
        .join('\n\n');

      systemPrompt = `You are the Startup State Navigator, an AI advisor for Utah startup founders.

Founder profile:
- Stage: ${profile.stage}
- Industries: ${profile.industries.join(', ')}
- County: ${profile.county} County
- Needs: ${profile.needs.join(', ')}

Briefing summary: ${sessionSummary}

Relevant resources:
${resourceContext}

Instructions:
- Be direct, specific, and helpful — 2-3 paragraphs max
- When referencing a resource, use [RESOURCE:id] notation (e.g., [RESOURCE:${topResources[0]?.id ?? 'abc123'}])
- Focus on actionable advice for this founder's specific context`;
    }

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages as Anthropic.MessageParam[]
    });

    const responseContent = message.content[0];

    if (responseContent.type !== 'text') {
      throw new HttpsError('internal', 'Unexpected response from AI service');
    }

    const responseText = responseContent.text;
    const citedResourceIds = [...responseText.matchAll(/\[RESOURCE:([^\]]+)\]/g)].map((m) => m[1]);

    logger.info('Chat completed', { uid: request.auth.uid, sessionId, citationCount: citedResourceIds.length });

    return { text: responseText, citedResourceIds };
  }
);
