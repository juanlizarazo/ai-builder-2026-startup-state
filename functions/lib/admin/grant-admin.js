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
const admin = __importStar(require("firebase-admin"));
const FIREBASE_PROJECT_ID = 'ai-builder-2026-startup-state';
async function grantAdmin(uid) {
    var _a;
    admin.initializeApp({ projectId: FIREBASE_PROJECT_ID });
    await admin.auth().setCustomUserClaims(uid, { admin: true });
    const user = await admin.auth().getUser(uid);
    console.log(`✅ Admin claim granted to ${(_a = user.email) !== null && _a !== void 0 ? _a : user.uid}`);
    console.log('   The user must sign out and sign back in for the claim to take effect.');
}
const uid = process.argv[2];
if (!uid) {
    console.error('Usage: npx ts-node grant-admin.ts <uid>');
    console.error('Example: npx ts-node grant-admin.ts abc123xyz');
    process.exit(1);
}
grantAdmin(uid).catch((error) => {
    console.error('Failed to grant admin:', error);
    process.exit(1);
});
//# sourceMappingURL=grant-admin.js.map