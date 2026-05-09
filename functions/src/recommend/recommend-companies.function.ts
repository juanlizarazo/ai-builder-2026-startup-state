import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import Anthropic from '@anthropic-ai/sdk';
import * as logger from 'firebase-functions/logger';

interface ILocalInvestorProfile {
  uid: string;
  kind: 'investor';
  sectors: string[];
  stages: string[];
  geoCounties: string[];
  checkSize: string;
  lookingFor: string[];
}

interface ILocalCompany {
  id: string;
  name: string;
  description?: string;
  sector?: string;
  stage?: string;
  county?: string;
  state?: string;
  isHiring?: boolean;
  website?: string;
}

interface IRecommendedCompany {
  companyId: string;
  tier: 'most-aligned' | 'worth-watching' | 'adjacent';
  rationale: string;
}

export const recommendCompanies = onCall<
  StartupState.API.RecommendCompanies.IRequest,
  Promise<StartupState.API.RecommendCompanies.IResponse>
>({ secrets: ['ANTHROPIC_API_KEY'] }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in to get company recommendations');
  }

  const uid = request.auth.uid;
  const { profileId } = request.data;

  if (profileId !== uid) {
    throw new HttpsError('permission-denied', 'Can only generate recommendations for your own profile');
  }

  const db = getFirestore();

  const profileSnap = await db.collection('profiles').doc(profileId).get();

  if (!profileSnap.exists) {
    throw new HttpsError('not-found', 'Profile not found. Please complete the investor intake first.');
  }

  const profile = profileSnap.data() as ILocalInvestorProfile;

  if (profile.kind !== 'investor') {
    throw new HttpsError('invalid-argument', 'Profile is not an investor profile. Use the investor intake form.');
  }

  const companiesSnap = await db.collection('companies').get();

  const companies: ILocalCompany[] = companiesSnap.docs.map((docSnapshot) => ({
    id: docSnapshot.id,
    ...(docSnapshot.data() as Omit<ILocalCompany, 'id'>)
  }));

  const isAllUtah = profile.geoCounties.includes('All Utah');

  const scored = companies.map((company) => {
    let score = 0;

    if (company.sector && profile.sectors.some((sector) => {
      const sectorLower = sector.toLowerCase();
      const companySectorLower = company.sector!.toLowerCase();
      return sectorLower.includes(companySectorLower) ||
        companySectorLower.includes(sectorLower) ||
        sectorLower === companySectorLower;
    })) {
      score += 3;
    }

    if (company.stage && profile.stages.some((stage) =>
      stage.toLowerCase() === company.stage!.toLowerCase() ||
      (stage === 'Series B+' && ['Series B', 'Series C', 'Series D+'].includes(company.stage!))
    )) {
      score += 3;
    }

    if (isAllUtah || (company.county && profile.geoCounties.some((geo) =>
      geo.toLowerCase() === company.county!.toLowerCase()
    ))) {
      score += 2;
    }

    if (company.isHiring && profile.lookingFor.includes('hiring')) {
      score += 1;
    }

    return { company, score };
  });

  const candidates = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 15)
    .map((s) => s.company);

  if (candidates.length === 0) {
    const fallback = companies.slice(0, 15);
    candidates.push(...fallback);
  }

  const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY'] });

  const candidateSummaries = candidates
    .map(
      (company, index) =>
        `${index + 1}. [ID: ${company.id}] ${company.name}${company.sector ? ` (${company.sector})` : ''}${company.stage ? ` · ${company.stage}` : ''}${company.county ? ` · ${company.county} County` : ''}\n   ${(company.description ?? '').substring(0, 150)}`
    )
    .join('\n\n');

  const prompt = `You are matching a Utah investor with startup companies. Select the top 6 most relevant.

INVESTOR PROFILE:
- Sectors: ${profile.sectors.join(', ')}
- Stage focus: ${profile.stages.join(', ')}
- Geography: ${profile.geoCounties.join(', ')}
- Check size: ${profile.checkSize}
- Looking for: ${profile.lookingFor.length > 0 ? profile.lookingFor.join(', ') : 'any'}

CANDIDATE COMPANIES (${candidates.length} pre-filtered by match):
${candidateSummaries}

Return a JSON object with two fields:

1. "summary": A 2-3 sentence paragraph written directly to the investor. Reference their specific sector focus, stage preference, and geography. Explain what types of companies were prioritized for them and why. Be direct and professional.

2. "recommendations": An array of exactly 6 objects. Assign tiers: "most-aligned" (2 companies), "worth-watching" (2 companies), "adjacent" (2 companies). Write a 1-2 sentence rationale referencing the investor's specific sector, stage, or geography focus.

{"summary":"...","recommendations":[{"companyId":"...","tier":"most-aligned","rationale":"..."},...]}

Return ONLY the JSON object.`;

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }]
  });

  const responseContent = message.content[0];

  if (responseContent.type !== 'text') {
    throw new HttpsError('internal', 'Unexpected response format from AI service');
  }

  let summary: string;
  let recommendations: IRecommendedCompany[];

  try {
    const jsonText = responseContent.text.trim();
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : jsonText);

    summary = parsed.summary ?? '';
    recommendations = parsed.recommendations ?? parsed;
  } catch (parseError) {
    logger.error('Failed to parse Claude response for company recommendations', {
      response: responseContent.text,
      error: String(parseError)
    });
    throw new HttpsError('internal', 'Failed to process recommendations. Please try again.');
  }

  if (!Array.isArray(recommendations) || recommendations.length === 0) {
    throw new HttpsError('internal', 'Received invalid recommendations from AI service');
  }

  const sessionRef = db.collection('sessions').doc();

  await sessionRef.set({
    uid,
    kind: 'investor',
    profileSnapshot: profile,
    recommendations,
    summary,
    createdAt: FieldValue.serverTimestamp()
  });

  await db
    .collection('metrics')
    .doc('briefings')
    .set(
      {
        briefingsCount: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    );

  logger.info('RecommendCompanies completed', {
    uid,
    sessionId: sessionRef.id,
    candidateCount: candidates.length
  });

  return { sessionId: sessionRef.id, summary, recommendations };
});
