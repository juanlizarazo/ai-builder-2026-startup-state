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
exports.recommendCompanies = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const logger = __importStar(require("firebase-functions/logger"));
exports.recommendCompanies = (0, https_1.onCall)({ secrets: ['ANTHROPIC_API_KEY'] }, async (request) => {
    var _a, _b, _c;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to get company recommendations');
    }
    const uid = request.auth.uid;
    const { profileId } = request.data;
    if (profileId !== uid) {
        throw new https_1.HttpsError('permission-denied', 'Can only generate recommendations for your own profile');
    }
    const db = (0, firestore_1.getFirestore)();
    const profileSnap = await db.collection('profiles').doc(profileId).get();
    if (!profileSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Profile not found. Please complete the investor intake first.');
    }
    const profile = profileSnap.data();
    if (profile.kind !== 'investor') {
        throw new https_1.HttpsError('invalid-argument', 'Profile is not an investor profile. Use the investor intake form.');
    }
    const companiesSnap = await db.collection('companies').get();
    const companies = companiesSnap.docs.map((docSnapshot) => (Object.assign({ id: docSnapshot.id }, docSnapshot.data())));
    const isAllUtah = profile.geoCounties.includes('All Utah');
    const scored = companies.map((company) => {
        let score = 0;
        if (company.sector && profile.sectors.some((sector) => {
            const sectorLower = sector.toLowerCase();
            const companySectorLower = company.sector.toLowerCase();
            return sectorLower.includes(companySectorLower) ||
                companySectorLower.includes(sectorLower) ||
                sectorLower === companySectorLower;
        })) {
            score += 3;
        }
        if (company.stage && profile.stages.some((stage) => stage.toLowerCase() === company.stage.toLowerCase() ||
            (stage === 'Series B+' && ['Series B', 'Series C', 'Series D+'].includes(company.stage)))) {
            score += 3;
        }
        if (isAllUtah || (company.county && profile.geoCounties.some((geo) => geo.toLowerCase() === company.county.toLowerCase()))) {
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
    const anthropic = new sdk_1.default({ apiKey: process.env['ANTHROPIC_API_KEY'] });
    const candidateSummaries = candidates
        .map((company, index) => { var _a; return `${index + 1}. [ID: ${company.id}] ${company.name}${company.sector ? ` (${company.sector})` : ''}${company.stage ? ` · ${company.stage}` : ''}${company.county ? ` · ${company.county} County` : ''}\n   ${((_a = company.description) !== null && _a !== void 0 ? _a : '').substring(0, 150)}`; })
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
        logger.error('Failed to parse Claude response for company recommendations', {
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
        kind: 'investor',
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
    logger.info('RecommendCompanies completed', {
        uid,
        sessionId: sessionRef.id,
        candidateCount: candidates.length
    });
    return { sessionId: sessionRef.id, summary, recommendations };
});
//# sourceMappingURL=recommend-companies.function.js.map