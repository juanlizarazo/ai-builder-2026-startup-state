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
exports.chatSuggestions = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const logger = __importStar(require("firebase-functions/logger"));
exports.chatSuggestions = (0, https_1.onCall)({ secrets: ['ANTHROPIC_API_KEY'] }, async (request) => {
    var _a, _b, _c;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to get chat suggestions');
    }
    const { sessionId } = request.data;
    if (!sessionId) {
        throw new https_1.HttpsError('invalid-argument', 'Missing sessionId');
    }
    const db = (0, firestore_1.getFirestore)();
    const sessionSnap = await db.collection('sessions').doc(sessionId).get();
    if (!sessionSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Session not found');
    }
    const session = sessionSnap.data();
    const profile = session['profileSnapshot'];
    const sessionSummary = (_b = session['summary']) !== null && _b !== void 0 ? _b : '';
    const prompt = `A ${profile.stage} startup founder in ${profile.county} County, Utah just received a resource briefing. Their main needs are: ${profile.needs.join(', ')}. Their industry: ${profile.industries.join(', ')}.

Briefing summary: ${sessionSummary}

Generate exactly 3 short, specific follow-up questions this founder would naturally ask next. Each question should reference their specific context (stage, location, industry, or needs). Write them as if the founder is asking.

Return a JSON array of 3 strings only:
["question 1", "question 2", "question 3"]`;
    const anthropic = new sdk_1.default({ apiKey: process.env['ANTHROPIC_API_KEY'] });
    const message = await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 256,
        messages: [{ role: 'user', content: prompt }]
    });
    const responseContent = message.content[0];
    if (responseContent.type !== 'text') {
        throw new https_1.HttpsError('internal', 'Unexpected response from AI service');
    }
    let suggestions;
    try {
        const jsonMatch = responseContent.text.match(/\[[\s\S]*\]/);
        suggestions = JSON.parse(jsonMatch ? jsonMatch[0] : responseContent.text);
    }
    catch (parseError) {
        logger.error('Failed to parse suggestions', { error: String(parseError) });
        suggestions = [
            `What's the best first step for a ${profile.stage} startup in ${profile.county} County?`,
            `Which of these resources can help with ${(_c = profile.needs[0]) !== null && _c !== void 0 ? _c : 'funding'}?`,
            'How do I apply for the most relevant programs here?'
        ];
    }
    return { suggestions: suggestions.slice(0, 3) };
});
//# sourceMappingURL=chat-suggestions.function.js.map