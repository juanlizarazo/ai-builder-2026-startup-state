"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommend = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const logger = __importStar(require("firebase-functions/logger"));
exports.recommend = (0, https_1.onCall)({ secrets: ['ANTHROPIC_API_KEY'] }, async (request) => {
    var _a, _b, _c;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to get recommendations');
    }
    const uid = request.auth.uid;
    const { profileId } = request.data;
    if (profileId !== uid) {
        throw new https_1.HttpsError('permission-denied', 'Can only generate recommendations for your own profile');
    }
    const db = (0, firestore_1.getFirestore)();
    const profileSnap = await db.collection('profiles').doc(profileId).get();
    if (!profileSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Profile not found. Please complete the intake form first.');
    }
    const profile = profileSnap.data();
    const resourcesSnap = await db.collection('resources').where('status', '==', 'published').get();
    const resources = resourcesSnap.docs.map((docSnapshot) => (Object.assign({ id: docSnapshot.id }, docSnapshot.data())));
    const scored = resources.map((resource) => {
        let score = 0;
        if (resource.stage === profile.stage || resource.stage === 'All Stages') {
            score += 3;
        }
        if (profile.industries.some((ind) => resource.industries.includes(ind))) {
            score += 2;
        }
        if (resource.locations.some((loc) => {
            const locLower = loc.toLowerCase();
            const countyLower = profile.county.toLowerCase();
            return locLower.includes(countyLower) || countyLower.includes(locLower);
        })) {
            score += 2;
        }
        const needsOverlap = profile.needs.filter((need) => resource.needs.includes(need)).length;
        score += Math.min(needsOverlap, 3);
        return { resource, score };
    });
    const candidates = scored
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 15)
        .map((s) => s.resource);
    if (candidates.length === 0) {
        throw new https_1.HttpsError('not-found', 'No matching resources found. Try broadening your industry or county selection.');
    }
    const anthropic = new sdk_1.default({ apiKey: process.env['ANTHROPIC_API_KEY'] });
    const candidateSummaries = candidates
        .map((resource, index) => `${index + 1}. [ID: ${resource.id}] ${resource.title}\n   ${resource.description.substring(0, 200)}`)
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
        throw new https_1.HttpsError('internal', 'Unexpected response format from AI service');
    }
    let summary;
    let recommendations;
    try {
        const jsonText = responseContent.text.trim();
        const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : jsonText);
        summary = (_b = parsed.summary) !== null && _b !== void 0 ? _b : '';
        recommendations = (_c = parsed.recommendations) !== null && _c !== void 0 ? _c : parsed;
    }
    catch (parseError) {
        logger.error('Failed to parse Claude response', {
            response: responseContent.text,
            error: String(parseError)
        });
        throw new https_1.HttpsError('internal', 'Failed to process recommendations. Please try again.');
    }
    if (!Array.isArray(recommendations) || recommendations.length === 0) {
        throw new https_1.HttpsError('internal', 'Received invalid recommendations from AI service');
    }
    const sessionRef = db.collection('sessions').doc();
    await sessionRef.set({
        uid,
        kind: 'founder',
        profileSnapshot: profile,
        recommendations,
        summary,
        createdAt: firestore_1.FieldValue.serverTimestamp()
    });
    await db
        .collection('metrics')
        .doc('briefings')
        .set({
        briefingsCount: firestore_1.FieldValue.increment(1),
        updatedAt: firestore_1.FieldValue.serverTimestamp()
    }, { merge: true });
    logger.info('Recommend completed', {
        uid,
        sessionId: sessionRef.id,
        candidateCount: candidates.length
    });
    return { sessionId: sessionRef.id, summary, recommendations };
});
//# sourceMappingURL=recommend.function.js.map