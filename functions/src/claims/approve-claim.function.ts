import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { sendEmail } from '../shared/email';

const BASE_URL = 'http://startup.juanlizarazo.com';

export const approveClaim = onCall<
  StartupState.API.ApproveClaim.IRequest,
  Promise<StartupState.API.ApproveClaim.IResponse>
>({ secrets: ['RESEND_API_KEY'] }, async (request) => {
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

  const claim = claimSnap.data()!;

  if (claim['status'] === 'approved') {
    return { success: true };
  }

  const companyRef = db.collection('companies').doc(claim['companyId'] as string);
  const companySnap = await companyRef.get();

  const batch = db.batch();

  batch.update(claimRef, {
    status: 'approved',
    reviewedAt: FieldValue.serverTimestamp()
  });

  batch.update(companyRef, { claimedBy: claim['uid'] });

  batch.set(
    db.collection('users').doc(claim['uid'] as string),
    { claimed: FieldValue.arrayUnion(claim['companyId']) },
    { merge: true }
  );

  await batch.commit();

  const companyName = companySnap.exists ? (companySnap.data()!['name'] as string) : 'your company';
  const editUrl = `${BASE_URL}/companies/${claim['companyId']}/edit`;

  try {
    await sendEmail({
      to: claim['claimerEmail'] as string,
      subject: `You're verified — start editing ${companyName} on Startup State`,
      html: _renderApprovalEmail(claim['claimerName'] as string, companyName, editUrl),
      text: `Hi ${claim['claimerName']},\n\nYour claim for ${companyName} has been approved.\nEdit your profile: ${editUrl}`
    });
  } catch (emailError) {
    logger.error('Failed to send claim approval email', { claimId, error: emailError });
  }

  logger.info('Claim approved', { claimId, companyId: claim['companyId'], adminUid: request.auth.uid });

  return { success: true };
});

function _renderApprovalEmail(claimerName: string, companyName: string, editUrl: string): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:'Helvetica Neue',sans-serif;">
<div style="max-width:580px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 24px rgba(0,0,0,0.06);">
  <div style="padding:32px 40px 24px;border-bottom:1px solid #f3f4f6;">
    <span style="font-family:Georgia,serif;font-size:15px;font-weight:700;color:#111827;">Startup State</span>
  </div>
  <div style="padding:40px 40px 32px;">
    <h1 style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:#0f172a;margin:0 0 16px;">You're verified ✓</h1>
    <p style="font-size:15px;color:#4b5563;line-height:1.75;margin:0 0 24px;">
      Hi ${claimerName}, your claim for <strong>${companyName}</strong> has been approved. You can now edit the listing and add photos.
    </p>
    <a href="${editUrl}" style="display:inline-block;padding:14px 28px;background:#0f172a;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">
      Edit company profile →
    </a>
  </div>
</div>
</body></html>`;
}
