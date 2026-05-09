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
exports.updateCompanyProfile = void 0;
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
const logger = __importStar(require("firebase-functions/logger"));
exports.updateCompanyProfile = (0, https_1.onCall)(async (request) => {
    var _a;
    if (!((_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid)) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in to edit your company');
    }
    const { companyId, description, isHiring, jobPostings, employeeCount, sector } = request.data;
    if (!companyId) {
        throw new https_1.HttpsError('invalid-argument', 'companyId is required');
    }
    const db = (0, firestore_1.getFirestore)();
    const companyRef = db.collection('companies').doc(companyId);
    const companySnap = await companyRef.get();
    if (!companySnap.exists) {
        throw new https_1.HttpsError('not-found', 'Company not found');
    }
    const company = companySnap.data();
    if (company['claimedBy'] !== request.auth.uid) {
        throw new https_1.HttpsError('permission-denied', 'You can only edit a company you have claimed');
    }
    const updateData = {
        updatedAt: firestore_1.FieldValue.serverTimestamp()
    };
    if (description !== undefined) {
        updateData['description'] = description;
    }
    if (isHiring !== undefined) {
        updateData['isHiring'] = isHiring;
        if (!isHiring) {
            updateData['jobPostings'] = [];
        }
    }
    if (jobPostings !== undefined) {
        updateData['jobPostings'] = jobPostings;
    }
    if (employeeCount !== undefined) {
        updateData['employeeCount'] = employeeCount;
    }
    if (sector !== undefined) {
        updateData['sector'] = sector;
    }
    await companyRef.update(updateData);
    logger.info('Company profile updated', { uid: request.auth.uid, companyId });
    return { success: true };
});
//# sourceMappingURL=update-company-profile.function.js.map