import { getAuth } from 'firebase-admin/auth';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';

export const setAdminRole = onCall<
  StartupState.API.SetAdminRole.IRequest,
  Promise<StartupState.API.SetAdminRole.IResponse>
>(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Must be signed in');
  }

  const callerTokenResult = await getAuth().getUser(request.auth.uid);
  const callerClaims = callerTokenResult.customClaims ?? {};

  if (callerClaims['admin'] !== true) {
    throw new HttpsError('permission-denied', 'Only admins can grant admin access');
  }

  const { uid } = request.data;

  if (!uid) {
    throw new HttpsError('invalid-argument', 'Missing uid');
  }

  await getAuth().setCustomUserClaims(uid, { admin: true });

  logger.info('Admin claim granted', { grantedBy: request.auth.uid, grantedTo: uid });

  return { success: true };
});
