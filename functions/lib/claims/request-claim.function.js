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
exports.requestCompanyClaim = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const crypto = __importStar(require("crypto"));
const logger = __importStar(require("firebase-functions/logger"));
const email_1 = require("../shared/email");
const BASE_URL = 'https://ai-builder-2026-startup-state.web.app';
const TOKEN_TTL_HOURS = 24;
exports.requestCompanyClaim = (0, https_1.onCall)({ secrets: ['RESEND_API_KEY'] }, async (request) => {
    var _a;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to claim a company');
    }
    const { companyId, claimerName, claimerRole, claimerEmail } = request.data;
    if (!companyId || !claimerName || !claimerRole || !claimerEmail) {
        throw new https_1.HttpsError('invalid-argument', 'All fields are required');
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(claimerEmail)) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid email address');
    }
    const db = (0, firestore_1.getFirestore)();
    const companySnap = await db.collection('companies').doc(companyId).get();
    if (!companySnap.exists) {
        throw new https_1.HttpsError('not-found', 'Company not found');
    }
    const company = companySnap.data();
    if (company['claimedBy']) {
        throw new https_1.HttpsError('already-exists', 'This company has already been claimed');
    }
    const isAdmin = request.auth.token['admin'] === true;
    if (isAdmin) {
        const claimRef = db.collection('claims').doc();
        const batch = db.batch();
        batch.set(claimRef, {
            uid: request.auth.uid,
            companyId,
            claimerName,
            claimerRole,
            claimerEmail,
            verificationToken: '',
            tokenExpiresAt: firestore_1.Timestamp.fromDate(new Date()),
            status: 'approved',
            createdAt: firestore_1.FieldValue.serverTimestamp(),
            reviewedAt: firestore_1.FieldValue.serverTimestamp()
        });
        batch.update(db.collection('companies').doc(companyId), { claimedBy: request.auth.uid });
        batch.set(db.collection('users').doc(request.auth.uid), { claimed: firestore_1.FieldValue.arrayUnion(companyId) }, { merge: true });
        await batch.commit();
        logger.info('Admin direct claim approved', { uid: request.auth.uid, companyId, claimId: claimRef.id });
        return { claimId: claimRef.id, autoApproved: true, companyId };
    }
    const existingSnap = await db.collection('claims')
        .where('companyId', '==', companyId)
        .where('uid', '==', request.auth.uid)
        .where('status', 'in', ['pending', 'pending_review'])
        .limit(1)
        .get();
    if (!existingSnap.empty) {
        throw new https_1.HttpsError('already-exists', 'You already have a pending claim for this company. Check your email for the verification link.');
    }
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + TOKEN_TTL_HOURS * 60 * 60 * 1000);
    const claimRef = db.collection('claims').doc();
    await claimRef.set({
        uid: request.auth.uid,
        companyId,
        claimerName,
        claimerRole,
        claimerEmail,
        verificationToken,
        tokenExpiresAt: firestore_1.Timestamp.fromDate(expiresAt),
        status: 'pending',
        createdAt: firestore_1.FieldValue.serverTimestamp()
    });
    const verifyUrl = `${BASE_URL}/claim/verify?token=${verificationToken}`;
    await (0, email_1.sendEmail)({
        to: claimerEmail,
        subject: `Verify your claim for ${company['name']} on Startup State`,
        html: _renderVerificationEmail(claimerName, company['name'], verifyUrl),
        text: `Hi ${claimerName},\n\nVerify your claim for ${company['name']}:\n${verifyUrl}\n\nThis link expires in 24 hours.`
    });
    logger.info('Company claim requested', { uid: request.auth.uid, companyId, claimId: claimRef.id });
    return { claimId: claimRef.id };
});
function _renderVerificationEmail(claimerName, companyName, verifyUrl) {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Helvetica Neue',sans-serif;">
<div style="max-width:580px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 24px rgba(0,0,0,0.06);">
  <div style="padding:32px 40px 24px;border-bottom:1px solid #f3f4f6;">
    <span style="font-family:Georgia,serif;font-size:15px;font-weight:700;color:#111827;">Startup State</span>
    <span style="color:#9ca3af;margin:0 8px;">|</span>
    <span style="font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.14em;font-weight:600;">Company Claim</span>
  </div>
  <div style="padding:40px 40px 32px;">
    <h1 style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:#0f172a;margin:0 0 16px;line-height:1.3;">
      Verify your claim for ${companyName}
    </h1>
    <p style="font-size:15px;color:#4b5563;line-height:1.75;margin:0 0 24px;">
      Hi ${claimerName}, click below to verify your work email and claim the listing for <strong>${companyName}</strong>. This link expires in 24 hours.
    </p>
    <a href="${verifyUrl}" style="display:inline-block;padding:14px 28px;background:#0f172a;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">
      Verify &amp; Claim Company →
    </a>
    <p style="font-size:12px;color:#9ca3af;line-height:1.6;margin:24px 0 0;">
      If you didn't request this, you can safely ignore this email.
    </p>
  </div>
</div>
</body></html>`;
}
//# sourceMappingURL=request-claim.function.js.map