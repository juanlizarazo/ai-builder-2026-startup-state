import * as admin from 'firebase-admin';

const FIREBASE_PROJECT_ID = 'ai-builder-2026-startup-state';

async function grantAdmin(uid: string): Promise<void> {
  admin.initializeApp({ projectId: FIREBASE_PROJECT_ID });

  await admin.auth().setCustomUserClaims(uid, { admin: true });

  const user = await admin.auth().getUser(uid);
  console.log(`✅ Admin claim granted to ${user.email ?? user.uid}`);
  console.log('   The user must sign out and sign back in for the claim to take effect.');
}

const uid = process.argv[2];

if (!uid) {
  console.error('Usage: npx ts-node grant-admin.ts <uid>');
  console.error('Example: npx ts-node grant-admin.ts abc123xyz');
  process.exit(1);
}

grantAdmin(uid).catch((error: unknown) => {
  console.error('Failed to grant admin:', error);
  process.exit(1);
});
