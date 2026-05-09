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
exports.chat = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const logger = __importStar(require("firebase-functions/logger"));
exports.chat = (0, https_1.onCall)({ secrets: ['ANTHROPIC_API_KEY'] }, async (request) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to use Navigator chat');
    }
    const { sessionId, messages } = request.data;
    if (!sessionId || !Array.isArray(messages)) {
        throw new https_1.HttpsError('invalid-argument', 'Missing sessionId or messages');
    }
    const db = (0, firestore_1.getFirestore)();
    const sessionSnap = await db.collection('sessions').doc(sessionId).get();
    if (!sessionSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Session not found');
    }
    const session = sessionSnap.data();
    if (session['uid'] !== request.auth.uid) {
        throw new https_1.HttpsError('permission-denied', 'Cannot chat with another user\'s briefing');
    }
    const isInvestorSession = session['kind'] === 'investor';
    const sessionSummary = (_b = session['summary']) !== null && _b !== void 0 ? _b : '';
    const latestUserMessage = (_d = (_c = [...messages].reverse().find((m) => m.role === 'user')) === null || _c === void 0 ? void 0 : _c.content) !== null && _d !== void 0 ? _d : '';
    const queryLower = latestUserMessage.toLowerCase();
    const anthropic = new sdk_1.default({ apiKey: process.env['ANTHROPIC_API_KEY'] });
    let systemPrompt;
    if (isInvestorSession) {
        const profile = session['profileSnapshot'];
        const existingRecs = session['recommendations'] || [];
        const existingCompanyIds = existingRecs.map((r) => r.companyId);
        const companiesSnap = await db.collection('companies').get();
        const allCompanies = companiesSnap.docs.map((docSnap) => (Object.assign({ id: docSnap.id }, docSnap.data())));
        const scored = allCompanies.map((company) => {
            var _a;
            let score = 0;
            if (company.sector && profile.sectors.includes(company.sector)) {
                score += 2;
            }
            if (company.stage && profile.stages.includes(company.stage)) {
                score += 2;
            }
            const textLower = `${company.name} ${(_a = company.description) !== null && _a !== void 0 ? _a : ''}`.toLowerCase();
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
            .map((c) => { var _a; return `[ID: ${c.id}] ${c.name}${c.sector ? ` (${c.sector})` : ''}${c.stage ? ` — ${c.stage}` : ''}\n${((_a = c.description) !== null && _a !== void 0 ? _a : '').substring(0, 200)}`; })
            .join('\n\n');
        const checkSizeLabels = {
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
- Check size: ${(_e = checkSizeLabels[profile.checkSize]) !== null && _e !== void 0 ? _e : profile.checkSize}
- Looking for: ${profile.lookingFor.join(', ')}

Shortlist summary: ${sessionSummary}

Relevant companies:
${companyContext}

Instructions:
- Be direct, specific, and helpful — 2-3 paragraphs max
- When referencing a company, use [RESOURCE:id] notation (e.g., [RESOURCE:${(_g = (_f = topCompanies[0]) === null || _f === void 0 ? void 0 : _f.id) !== null && _g !== void 0 ? _g : 'abc123'}])
- Focus on actionable deal-flow advice for this investor's specific thesis`;
    }
    else {
        const profile = session['profileSnapshot'];
        const existingRecs = session['recommendations'] || [];
        const existingResourceIds = existingRecs.map((r) => r.resourceId);
        const resourcesSnap = await db.collection('resources').where('status', '==', 'published').get();
        const allResources = resourcesSnap.docs.map((docSnap) => (Object.assign({ id: docSnap.id }, docSnap.data())));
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
- When referencing a resource, use [RESOURCE:id] notation (e.g., [RESOURCE:${(_j = (_h = topResources[0]) === null || _h === void 0 ? void 0 : _h.id) !== null && _j !== void 0 ? _j : 'abc123'}])
- Focus on actionable advice for this founder's specific context`;
    }
    const message = await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        system: systemPrompt,
        messages: messages
    });
    const responseContent = message.content[0];
    if (responseContent.type !== 'text') {
        throw new https_1.HttpsError('internal', 'Unexpected response from AI service');
    }
    const responseText = responseContent.text;
    const citedResourceIds = [...responseText.matchAll(/\[RESOURCE:([^\]]+)\]/g)].map((m) => m[1]);
    logger.info('Chat completed', { uid: request.auth.uid, sessionId, citationCount: citedResourceIds.length });
    return { text: responseText, citedResourceIds };
});
//# sourceMappingURL=chat.function.js.map