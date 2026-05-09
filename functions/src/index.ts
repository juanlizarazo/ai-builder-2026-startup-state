import * as admin from 'firebase-admin';

admin.initializeApp();

export { recommend } from './recommend/recommend.function';
export { recommendCompanies } from './recommend/recommend-companies.function';
export { chat } from './ai/chat.function';
export { chatSuggestions } from './ai/chat-suggestions.function';
export { sendBriefingEmail } from './email/send-briefing.function';
export { setAdminRole } from './admin/set-role.function';
export { requestCompanyClaim } from './claims/request-claim.function';
export { verifyCompanyClaim } from './claims/verify-claim.function';
export { approveClaim } from './claims/approve-claim.function';
export { rejectClaim } from './claims/reject-claim.function';
export { updateCompanyProfile } from './company/update-company-profile.function';
