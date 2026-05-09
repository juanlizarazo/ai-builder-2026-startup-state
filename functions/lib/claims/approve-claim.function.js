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
exports.approveClaim = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = __importStar(require("firebase-functions/logger"));
const email_1 = require("../shared/email");
const BASE_URL = 'http://startup.juanlizarazo.com';
exports.approveClaim = (0, https_1.onCall)({ secrets: ['RESEND_API_KEY'] }, async (request) => {
    var _a;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    }
    if (request.auth.token['admin'] !== true) {
        throw new https_1.HttpsError('permission-denied', 'Admin access required');
    }
    const { claimId } = request.data;
    if (!claimId) {
        throw new https_1.HttpsError('invalid-argument', 'claimId is required');
    }
    const db = (0, firestore_1.getFirestore)();
    const claimRef = db.collection('claims').doc(claimId);
    const claimSnap = await claimRef.get();
    if (!claimSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Claim not found');
    }
    const claim = claimSnap.data();
    if (claim['status'] === 'approved') {
        return { success: true };
    }
    const companyRef = db.collection('companies').doc(claim['companyId']);
    const companySnap = await companyRef.get();
    const batch = db.batch();
    batch.update(claimRef, {
        status: 'approved',
        reviewedAt: firestore_1.FieldValue.serverTimestamp()
    });
    batch.update(companyRef, { claimedBy: claim['uid'] });
    batch.set(db.collection('users').doc(claim['uid']), { claimed: firestore_1.FieldValue.arrayUnion(claim['companyId']) }, { merge: true });
    await batch.commit();
    const companyName = companySnap.exists ? companySnap.data()['name'] : 'your company';
    const editUrl = `${BASE_URL}/companies/${claim['companyId']}/edit`;
    try {
        await (0, email_1.sendEmail)({
            to: claim['claimerEmail'],
            subject: `You're verified — start editing ${companyName} on Startup State`,
            html: _renderApprovalEmail(claim['claimerName'], companyName, editUrl),
            text: `Hi ${claim['claimerName']},\n\nYour claim for ${companyName} has been approved.\nEdit your profile: ${editUrl}`
        });
    }
    catch (emailError) {
        logger.error('Failed to send claim approval email', { claimId, error: emailError });
    }
    logger.info('Claim approved', { claimId, companyId: claim['companyId'], adminUid: request.auth.uid });
    return { success: true };
});
function _renderApprovalEmail(claimerName, companyName, editUrl) {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Helvetica Neue',sans-serif;">
<div style="max-width:580px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 24px rgba(0,0,0,0.06);">
  <div style="padding:32px 40px 24px;border-bottom:1px solid #f3f4f6;">
    <span style="font-family:Georgia,serif;font-size:15px;font-weight:700;color:#111827;">Startup State</span>
  </div>
  <div style="padding:40px 40px 32px;">
    <h1 style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:#0f172a;margin:0 0 16px;">You're verified ✓</h1>
    <p style="font-size:15px;color:#4b5563;line-height:1.75;margin:0 0 24px;">
      Hi ${claimerName}, your claim for <strong>${companyName}</strong> has been approved. You can now edit the listing and add photos.
    </p>
    <a href="${editUrl}" style="display:inline-block;padding:14px 28px;background:#0f172a;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">
      Edit company profile →
    </a>
  </div>
</div>
</body></html>`;
}
//# sourceMappingURL=approve-claim.function.js.map