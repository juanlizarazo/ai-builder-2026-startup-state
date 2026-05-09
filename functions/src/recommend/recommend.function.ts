import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import Anthropic from '@anthropic-ai/sdk';
import * as logger from 'firebase-functions/logger';

type ResourceNeed = 'capital' | 'mentorship' | 'customers' | 'hiring' | 'legal' | 'space' | 'technical' | 'marketing';

interface ILocalProfile {
  uid: string;
  stage: string;
  industries: string[];
  county: string;
  needs: string[];
  urgency: string;
}

interface ILocalResource {
  id: string;
  title: string;
  description: string;
  link?: string;
  email?: string;
  industries: string[];
  locations: string[];
  stage: string;
  needs: ResourceNeed[];
  status: string;
}

interface IRecommendedResource {
  resourceId: string;
  tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
  rationale: string;
}

export const recommend = onCall<
  StartupState.API.Recommend.IRequest,
  Promise<StartupState.API.Recommend.IResponse>
>({ secrets: ['ANTHROPIC_API_KEY'] }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in to get recommendations');
  }

  const uid = request.auth.uid;
  const { profileId } = request.data;

  if (profileId !== uid) {
    throw new HttpsError('permission-denied', 'Can only generate recommendations for your own profile');
  }

  const db = getFirestore();

  const profileSnap = await db.collection('profiles').doc(profileId).get();

  if (!profileSnap.exists) {
    throw new HttpsError('not-found', 'Profile not found. Please complete the intake form first.');
  }

  const profile = profileSnap.data() as ILocalProfile;

  const resourcesSnap = await db.collection('resources').where('status', '==', 'published').get();

  const resources: ILocalResource[] = resourcesSnap.docs.map((docSnapshot) => ({
    id: docSnapshot.id,
    ...(docSnapshot.data() as Omit<ILocalResource, 'id'>)
  }));

  const scored = resources.map((resource) => {
    let score = 0;

    if (resource.stage === profile.stage || resource.stage === 'All Stages') {
      score += 3;
    }

    if (profile.industries.some((ind) => resource.industries.includes(ind))) {
      score += 2;
    }

    if (
      resource.locations.some((loc) => {
        const locLower = loc.toLowerCase();
        const countyLower = profile.county.toLowerCase();
        return locLower.includes(countyLower) || countyLower.includes(locLower);
      })
    ) {
      score += 2;
    }

    const needsOverlap = profile.needs.filter((need) =>
      resource.needs.includes(need as ResourceNeed)
    ).length;
    score += Math.min(needsOverlap, 3);

    return { resource, score };
  });

  const candidates = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 15)
    .map((s) => s.resource);

  if (candidates.length === 0) {
    throw new HttpsError('not-found', 'No matching resources found. Try broadening your industry or county selection.');
  }

  const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY'] });

  const candidateSummaries = candidates
    .map(
      (resource, index) =>
        `${index + 1}. [ID: ${resource.id}] ${resource.title}\n   ${resource.description.substring(0, 200)}`
    )
    .join('\n\n');

  const prompt = `You are matching a Utah startup founder with support resources. Select the top 6 most relevant.

FOUNDER PROFILE:
- Stage: ${profile.stage}
- Industries: ${profile.industries.join(', ')}
- County: ${profile.county} County
- Needs: ${profile.needs.join(', ')}
- Urgency: ${profile.urgency}

CANDIDATE RESOURCES (${candidates.length} pre-filtered by tag match):
${candidateSummaries}

Return a JSON object with two fields:

1. "summary": A 2-3 sentence paragraph written directly to the founder. Reference their specific stage, location, industry, and needs. Explain what types of resources were prioritized for them and why. Be direct and personal — this is the first thing they read.

2. "recommendations": An array of exactly 6 objects. Assign tiers: "most-relevant" (2 resources), "worth-knowing" (2 resources), "save-for-later" (2 resources). Write a 1-2 sentence rationale referencing the founder's specific stage, county, or needs.

{"summary":"...","recommendations":[{"resourceId":"...","tier":"most-relevant","rationale":"..."},...]}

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
  let recommendations: IRecommendedResource[];

  try {
    const jsonText = responseContent.text.trim();
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : jsonText);

    summary = parsed.summary ?? '';
    recommendations = parsed.recommendations ?? parsed;
  } catch (parseError) {
    logger.error('Failed to parse Claude response', {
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
    kind: 'founder',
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

  logger.info('Recommend completed', {
    uid,
    sessionId: sessionRef.id,
    candidateCount: candidates.length
  });

  return { sessionId: sessionRef.id, summary, recommendations };
});
