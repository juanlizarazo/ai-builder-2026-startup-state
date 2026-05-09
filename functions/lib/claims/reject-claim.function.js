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
exports.rejectClaim = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = __importStar(require("firebase-functions/logger"));
exports.rejectClaim = (0, https_1.onCall)(async (request) => {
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
    await claimRef.update({
        status: 'rejected',
        reviewedAt: firestore_1.FieldValue.serverTimestamp()
    });
    logger.info('Claim rejected', { claimId, adminUid: request.auth.uid });
    return { success: true };
});
//# sourceMappingURL=reject-claim.function.js.map