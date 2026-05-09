import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';

export const rejectClaim = onCall<
  StartupState.API.RejectClaim.IRequest,
  Promise<StartupState.API.RejectClaim.IResponse>
>(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Authentication required');
  }

  if (request.auth.token['admin'] !== true) {
    throw new HttpsError('permission-denied', 'Admin access required');
  }

  const { claimId } = request.data;

  if (!claimId) {
    throw new HttpsError('invalid-argument', 'claimId is required');
  }

  const db = getFirestore();
  const claimRef = db.collection('claims').doc(claimId);
  const claimSnap = await claimRef.get();

  if (!claimSnap.exists) {
    throw new HttpsError('not-found', 'Claim not found');
  }

  await claimRef.update({
    status: 'rejected',
    reviewedAt: FieldValue.serverTimestamp()
  });

  logger.info('Claim rejected', { claimId, adminUid: request.auth.uid });

  return { success: true };
});
