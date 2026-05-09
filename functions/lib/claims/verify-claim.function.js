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
exports.verifyCompanyClaim = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = __importStar(require("firebase-functions/logger"));
function _extractDomain(url) {
    try {
        const normalized = url.startsWith('http') ? url : `https://${url}`;
        return new URL(normalized).hostname.replace(/^www\./, '').toLowerCase();
    }
    catch (_a) {
        return null;
    }
}
exports.verifyCompanyClaim = (0, https_1.onCall)(async (request) => {
    var _a, _b;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to verify your claim');
    }
    const { token } = request.data;
    if (!token) {
        throw new https_1.HttpsError('invalid-argument', 'Verification token is required');
    }
    const db = (0, firestore_1.getFirestore)();
    const claimsSnap = await db.collection('claims')
        .where('verificationToken', '==', token)
        .limit(1)
        .get();
    if (claimsSnap.empty) {
        throw new https_1.HttpsError('not-found', 'Invalid or already-used verification link');
    }
    const claimDoc = claimsSnap.docs[0];
    const claim = claimDoc.data();
    if (claim['status'] === 'approved') {
        return { status: 'approved', companyId: claim['companyId'] };
    }
    if (claim['status'] === 'rejected') {
        throw new https_1.HttpsError('permission-denied', 'This claim was rejected');
    }
    const expiresAt = claim['tokenExpiresAt'].toDate();
    if (new Date() > expiresAt) {
        throw new https_1.HttpsError('deadline-exceeded', 'This verification link has expired');
    }
    if (claim['uid'] !== request.auth.uid) {
        throw new https_1.HttpsError('permission-denied', 'This verification link belongs to a different account');
    }
    const companySnap = await db.collection('companies').doc(claim['companyId']).get();
    if (!companySnap.exists) {
        throw new https_1.HttpsError('not-found', 'Company not found');
    }
    const company = companySnap.data();
    const companyWebsite = company['website'];
    const claimerEmail = claim['claimerEmail'];
    const emailDomain = (_b = claimerEmail.split('@')[1]) === null || _b === void 0 ? void 0 : _b.toLowerCase();
    let status = 'pending_review';
    let pendingReviewReason = 'Company has no website to verify against';
    if (companyWebsite) {
        const companyDomain = _extractDomain(companyWebsite);
        if (companyDomain && emailDomain && emailDomain === companyDomain) {
            status = 'approved';
        }
        else {
            pendingReviewReason = `Email domain (${emailDomain}) does not match company website (${companyDomain !== null && companyDomain !== void 0 ? companyDomain : companyWebsite})`;
        }
    }
    const batch = db.batch();
    batch.update(claimDoc.ref, Object.assign({ status }, (status === 'approved'
        ? { reviewedAt: firestore_1.FieldValue.serverTimestamp() }
        : { pendingReviewReason })));
    if (status === 'approved') {
        batch.update(companySnap.ref, { claimedBy: request.auth.uid });
        batch.set(db.collection('users').doc(request.auth.uid), { claimed: firestore_1.FieldValue.arrayUnion(claim['companyId']) }, { merge: true });
    }
    await batch.commit();
    logger.info('Company claim verified', {
        uid: request.auth.uid,
        companyId: claim['companyId'],
        status
    });
    return { status, companyId: claim['companyId'] };
});
//# sourceMappingURL=verify-claim.function.js.map