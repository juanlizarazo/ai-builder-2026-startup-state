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
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBriefingEmail = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = __importStar(require("firebase-functions/logger"));
const email_1 = require("../shared/email");
function renderTierSection(label, recs) {
    if (recs.length === 0) {
        return '';
    }
    const cards = recs
        .map(({ rec, resource }) => {
        const actionLink = resource.link
            ? `<a href="${resource.link}" style="display:inline-block;margin-top:10px;padding:8px 16px;background:#111827;color:#fff;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">Visit website →</a>`
            : resource.email
                ? `<a href="mailto:${resource.email}" style="display:inline-block;margin-top:10px;padding:8px 16px;border:1px solid #e5e7eb;color:#6b7280;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">Get in touch</a>`
                : '';
        return `<div style="border:1px solid #e5e7eb;border-radius:12px;padding:20px 22px;margin-bottom:10px;background:#ffffff;">
  <div style="margin-bottom:10px;">
    <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#6b7280;background:#f3f4f6;padding:3px 8px;border-radius:5px;">${resource.stage}</span>
  </div>
  <h3 style="margin:0 0 8px;font-size:17px;font-weight:600;color:#111827;font-family:'Georgia',serif;">${resource.title}</h3>
  <p style="margin:0 0 12px;font-size:14px;color:#4b5563;line-height:1.6;">${resource.description}</p>
  <div style="padding:10px 12px;background:#f8fafc;border-left:3px solid #bae6fd;border-radius:0 6px 6px 0;margin-bottom:4px;">
    <span style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#9ca3af;margin-bottom:4px;">Why this fits you</span>
    <p style="margin:0;font-size:13px;color:#6b7280;font-style:italic;line-height:1.55;">${rec.rationale}</p>
  </div>
  ${actionLink}
</div>`;
    })
        .join('');
    return `<h2 style="font-family:'Georgia',serif;font-size:15px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9ca3af;margin:32px 0 14px;">${label}</h2>${cards}`;
}
exports.sendBriefingEmail = (0, https_1.onCall)({ secrets: ['RESEND_API_KEY'] }, async (request) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to email your briefing');
    }
    const { sessionId, toEmail } = request.data;
    if (!sessionId || !toEmail) {
        throw new https_1.HttpsError('invalid-argument', 'Missing sessionId or toEmail');
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(toEmail)) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid email address');
    }
    const db = (0, firestore_1.getFirestore)();
    const sessionSnap = await db.collection('sessions').doc(sessionId).get();
    if (!sessionSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Session not found');
    }
    const session = sessionSnap.data();
    if (session['uid'] !== request.auth.uid) {
        throw new https_1.HttpsError('permission-denied', 'Can only email your own briefing');
    }
    const profile = {
        stage: (_c = (_b = session['profileSnapshot']) === null || _b === void 0 ? void 0 : _b.stage) !== null && _c !== void 0 ? _c : '',
        industries: (_e = (_d = session['profileSnapshot']) === null || _d === void 0 ? void 0 : _d.industries) !== null && _e !== void 0 ? _e : [],
        county: (_g = (_f = session['profileSnapshot']) === null || _f === void 0 ? void 0 : _f.county) !== null && _g !== void 0 ? _g : '',
        needs: (_j = (_h = session['profileSnapshot']) === null || _h === void 0 ? void 0 : _h.needs) !== null && _j !== void 0 ? _j : []
    };
    const recommendations = (_k = session['recommendations']) !== null && _k !== void 0 ? _k : [];
    const sessionSummary = (_l = session['summary']) !== null && _l !== void 0 ? _l : '';
    const shortId = sessionId.substring(0, 6).toUpperCase();
    const resourceIds = recommendations.map((r) => r.resourceId).filter(Boolean);
    const resourceMap = new Map();
    await Promise.all(resourceIds.map(async (resourceId) => {
        const resourceSnap = await db.collection('resources').doc(resourceId).get();
        if (resourceSnap.exists) {
            resourceMap.set(resourceId, resourceSnap.data());
        }
    }));
    const mostRelevant = recommendations
        .filter((r) => r.tier === 'most-relevant')
        .map((rec) => ({ rec, resource: resourceMap.get(rec.resourceId) }))
        .filter((r) => r.resource);
    const worthKnowing = recommendations
        .filter((r) => r.tier === 'worth-knowing')
        .map((rec) => ({ rec, resource: resourceMap.get(rec.resourceId) }))
        .filter((r) => r.resource);
    const saveForLater = recommendations
        .filter((r) => r.tier === 'save-for-later')
        .map((rec) => ({ rec, resource: resourceMap.get(rec.resourceId) }))
        .filter((r) => r.resource);
    const htmlBody = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Inter Tight','Helvetica Neue',sans-serif;">
<div style="max-width:680px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 24px rgba(0,0,0,0.06);">
  <div style="padding:32px 40px 24px;border-bottom:1px solid #f3f4f6;">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;">
      <span style="font-family:'Georgia',serif;font-size:15px;font-weight:700;color:#111827;">Startup State</span>
      <span style="color:#9ca3af;">|</span>
      <span style="font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.14em;font-weight:600;">Founder Blueprint</span>
    </div>
    <p style="margin:0;font-size:12px;color:#9ca3af;font-family:'Courier New',monospace;letter-spacing:0.08em;">BLUEPRINT N°${shortId}</p>
  </div>

  <div style="padding:40px 40px 32px;">
    <h1 style="font-family:'Georgia',serif;font-size:28px;font-weight:700;color:#0f172a;margin:0 0 20px;line-height:1.2;letter-spacing:-0.02em;">
      Your blueprint for a ${profile.stage ? profile.stage.toLowerCase() : 'early-stage'} startup${profile.county ? ` in ${profile.county} County` : ''}.
    </h1>

    ${sessionSummary ? `<p style="font-size:14px;color:#6b7280;line-height:1.75;margin:0 0 32px;padding:14px 16px;background:#f8fafc;border-radius:8px;">${sessionSummary}</p>` : ''}

    <div style="padding:16px 18px;background:#f8fafc;border-radius:8px;margin-bottom:32px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#9ca3af;">Based on what you told us</p>
      <p style="margin:0;font-size:14px;color:#374151;line-height:1.6;">
        <strong>Stage:</strong> ${profile.stage || '—'} &nbsp;·&nbsp;
        <strong>Sectors:</strong> ${profile.industries.length ? profile.industries.join(', ') : '—'} &nbsp;·&nbsp;
        <strong>County:</strong> ${profile.county || '—'} &nbsp;·&nbsp;
        <strong>Needs:</strong> ${profile.needs.length ? profile.needs.join(', ') : '—'}
      </p>
    </div>

    <h2 style="font-family:'Georgia',serif;font-size:18px;font-weight:600;color:#111827;margin:0 0 20px;letter-spacing:-0.01em;">Your Recommended Resources</h2>

    ${renderTierSection('Most Relevant', mostRelevant)}
    ${renderTierSection('Worth Knowing', worthKnowing)}
    ${renderTierSection('Save for Later', saveForLater)}
  </div>

  <div style="padding:24px 40px;border-top:1px solid #f3f4f6;text-align:center;">
    <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.6;">
      Sent from <a href="http://startup.juanlizarazo.com" style="color:#6b7280;">startup.juanlizarazo.com</a> · Utah's founder briefing platform
    </p>
  </div>
</div>
</body>
</html>`;
    await (0, email_1.sendEmail)({
        to: toEmail,
        subject: `Your Startup State Blueprint — N°${shortId}`,
        html: htmlBody,
        text: `Your Startup State Blueprint N°${shortId}\n\nStage: ${profile.stage} | County: ${profile.county}\n\nView your full blueprint at: http://startup.juanlizarazo.com/b/${sessionId}`
    });
    logger.info('Briefing email sent', { uid: request.auth.uid, sessionId, toEmail });
    return { success: true };
});
//# sourceMappingURL=send-briefing.function.js.map