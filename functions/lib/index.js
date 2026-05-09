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
exports.updateCompanyProfile = exports.rejectClaim = exports.approveClaim = exports.verifyCompanyClaim = exports.requestCompanyClaim = exports.setAdminRole = exports.sendBriefingEmail = exports.chatSuggestions = exports.chat = exports.recommendCompanies = exports.recommend = void 0;
const admin = __importStar(require("firebase-admin"));
admin.initializeApp();
var recommend_function_1 = require("./recommend/recommend.function");
Object.defineProperty(exports, "recommend", { enumerable: true, get: function () { return recommend_function_1.recommend; } });
var recommend_companies_function_1 = require("./recommend/recommend-companies.function");
Object.defineProperty(exports, "recommendCompanies", { enumerable: true, get: function () { return recommend_companies_function_1.recommendCompanies; } });
var chat_function_1 = require("./ai/chat.function");
Object.defineProperty(exports, "chat", { enumerable: true, get: function () { return chat_function_1.chat; } });
var chat_suggestions_function_1 = require("./ai/chat-suggestions.function");
Object.defineProperty(exports, "chatSuggestions", { enumerable: true, get: function () { return chat_suggestions_function_1.chatSuggestions; } });
var send_briefing_function_1 = require("./email/send-briefing.function");
Object.defineProperty(exports, "sendBriefingEmail", { enumerable: true, get: function () { return send_briefing_function_1.sendBriefingEmail; } });
var set_role_function_1 = require("./admin/set-role.function");
Object.defineProperty(exports, "setAdminRole", { enumerable: true, get: function () { return set_role_function_1.setAdminRole; } });
var request_claim_function_1 = require("./claims/request-claim.function");
Object.defineProperty(exports, "requestCompanyClaim", { enumerable: true, get: function () { return request_claim_function_1.requestCompanyClaim; } });
var verify_claim_function_1 = require("./claims/verify-claim.function");
Object.defineProperty(exports, "verifyCompanyClaim", { enumerable: true, get: function () { return verify_claim_function_1.verifyCompanyClaim; } });
var approve_claim_function_1 = require("./claims/approve-claim.function");
Object.defineProperty(exports, "approveClaim", { enumerable: true, get: function () { return approve_claim_function_1.approveClaim; } });
var reject_claim_function_1 = require("./claims/reject-claim.function");
Object.defineProperty(exports, "rejectClaim", { enumerable: true, get: function () { return reject_claim_function_1.rejectClaim; } });
var update_company_profile_function_1 = require("./company/update-company-profile.function");
Object.defineProperty(exports, "updateCompanyProfile", { enumerable: true, get: function () { return update_company_profile_function_1.updateCompanyProfile; } });
//# sourceMappingURL=index.js.map