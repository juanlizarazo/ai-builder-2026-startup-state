import * as admin from 'firebase-admin';

admin.initializeApp();

export { recommend } from './recommend/recommend.function';
export { recommendCompanies } from './recommend/recommend-companies.function';
export { chat } from './ai/chat.function';
export { chatSuggestions } from './ai/chat-suggestions.function';
export { sendBriefingEmail } from './email/send-briefing.function';
export { setAdminRole } from './admin/set-role.function';
