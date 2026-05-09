import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';

function _extractDomain(url: string): string | null {
  try {
    const normalized = url.startsWith('http') ? url : `https://${url}`;

    return new URL(normalized).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

export const verifyCompanyClaim = onCall<
  StartupState.API.VerifyCompanyClaim.IRequest,
  Promise<StartupState.API.VerifyCompanyClaim.IResponse>
>(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in to verify your claim');
  }

  const { token } = request.data;

  if (!token) {
    throw new HttpsError('invalid-argument', 'Verification token is required');
  }

  const db = getFirestore();
  const claimsSnap = await db.collection('claims')
    .where('verificationToken', '==', token)
    .limit(1)
    .get();

  if (claimsSnap.empty) {
    throw new HttpsError('not-found', 'Invalid or already-used verification link');
  }

  const claimDoc = claimsSnap.docs[0];
  const claim = claimDoc.data();

  if (claim['status'] === 'approved') {
    return { status: 'approved', companyId: claim['companyId'] as string };
  }

  if (claim['status'] === 'rejected') {
    throw new HttpsError('permission-denied', 'This claim was rejected');
  }

  const expiresAt = claim['tokenExpiresAt'].toDate() as Date;

  if (new Date() > expiresAt) {
    throw new HttpsError('deadline-exceeded', 'This verification link has expired');
  }

  if (claim['uid'] !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'This verification link belongs to a different account');
  }

  const companySnap = await db.collection('companies').doc(claim['companyId'] as string).get();

  if (!companySnap.exists) {
    throw new HttpsError('not-found', 'Company not found');
  }

  const company = companySnap.data()!;
  const companyWebsite = company['website'] as string | undefined;
  const claimerEmail = claim['claimerEmail'] as string;
  const emailDomain = claimerEmail.split('@')[1]?.toLowerCase();

  let status: 'approved' | 'pending_review' = 'pending_review';
  let pendingReviewReason = 'Company has no website to verify against';

  if (companyWebsite) {
    const companyDomain = _extractDomain(companyWebsite);

    if (companyDomain && emailDomain && emailDomain === companyDomain) {
      status = 'approved';
    } else {
      pendingReviewReason = `Email domain (${emailDomain}) does not match company website (${companyDomain ?? companyWebsite})`;
    }
  }

  const batch = db.batch();

  batch.update(claimDoc.ref, {
    status,
    ...(status === 'approved'
      ? { reviewedAt: FieldValue.serverTimestamp() }
      : { pendingReviewReason })
  });

  if (status === 'approved') {
    batch.update(companySnap.ref, { claimedBy: request.auth.uid });
    batch.set(
      db.collection('users').doc(request.auth.uid),
      { claimed: FieldValue.arrayUnion(claim['companyId']) },
      { merge: true }
    );
  }

  await batch.commit();

  logger.info('Company claim verified', {
    uid: request.auth.uid,
    companyId: claim['companyId'],
    status
  });

  return { status, companyId: claim['companyId'] as string };
});
