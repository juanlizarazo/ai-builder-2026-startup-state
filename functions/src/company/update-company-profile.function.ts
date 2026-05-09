import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';

export const updateCompanyProfile = onCall<
  StartupState.API.UpdateCompanyProfile.IRequest,
  Promise<StartupState.API.UpdateCompanyProfile.IResponse>
>(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in to edit your company');
  }

  const { companyId, description, isHiring, jobPostings, employeeCount, sector } = request.data;

  if (!companyId) {
    throw new HttpsError('invalid-argument', 'companyId is required');
  }

  const db = getFirestore();
  const companyRef = db.collection('companies').doc(companyId);
  const companySnap = await companyRef.get();

  if (!companySnap.exists) {
    throw new HttpsError('not-found', 'Company not found');
  }

  const company = companySnap.data()!;

  if (company['claimedBy'] !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'You can only edit a company you have claimed');
  }

  const updateData: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp()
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
