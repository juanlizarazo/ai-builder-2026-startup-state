import { getFirestore } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import Anthropic from '@anthropic-ai/sdk';
import * as logger from 'firebase-functions/logger';

interface ISuggestionsRequest {
  sessionId: string;
}

interface ISuggestionsResponse {
  suggestions: string[];
}

interface ILocalProfile {
  stage: string;
  industries: string[];
  county: string;
  needs: string[];
}

export const chatSuggestions = onCall<ISuggestionsRequest, Promise<ISuggestionsResponse>>(
  { secrets: ['ANTHROPIC_API_KEY'] },
  async (request) => {
    if (!request.auth?.uid) {
      throw new HttpsError('unauthenticated', 'Sign in to get chat suggestions');
    }

    const { sessionId } = request.data;

    if (!sessionId) {
      throw new HttpsError('invalid-argument', 'Missing sessionId');
    }

    const db = getFirestore();
    const sessionSnap = await db.collection('sessions').doc(sessionId).get();

    if (!sessionSnap.exists) {
      throw new HttpsError('not-found', 'Session not found');
    }

    const session = sessionSnap.data()!;
    const profile = session['profileSnapshot'] as ILocalProfile;
    const sessionSummary = (session['summary'] as string) ?? '';

    const prompt = `A ${profile.stage} startup founder in ${profile.county} County, Utah just received a resource briefing. Their main needs are: ${profile.needs.join(', ')}. Their industry: ${profile.industries.join(', ')}.

Briefing summary: ${sessionSummary}

Generate exactly 3 short, specific follow-up questions this founder would naturally ask next. Each question should reference their specific context (stage, location, industry, or needs). Write them as if the founder is asking.

Return a JSON array of 3 strings only:
["question 1", "question 2", "question 3"]`;

    const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY'] });

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }]
    });

    const responseContent = message.content[0];

    if (responseContent.type !== 'text') {
      throw new HttpsError('internal', 'Unexpected response from AI service');
    }

    let suggestions: string[];

    try {
      const jsonMatch = responseContent.text.match(/\[[\s\S]*\]/);
      suggestions = JSON.parse(jsonMatch ? jsonMatch[0] : responseContent.text);
    } catch (parseError) {
      logger.error('Failed to parse suggestions', { error: String(parseError) });
      suggestions = [
        `What's the best first step for a ${profile.stage} startup in ${profile.county} County?`,
        `Which of these resources can help with ${profile.needs[0] ?? 'funding'}?`,
        'How do I apply for the most relevant programs here?'
      ];
    }

    return { suggestions: suggestions.slice(0, 3) };
  }
);
