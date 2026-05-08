import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';

admin.initializeApp();

const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });

const CACHE_FILE = path.resolve(__dirname, '../../../resources/resources-cache.json');
const FIRESTORE_BATCH_SIZE = 400;

async function verifyConnection(): Promise<void> {
  console.log('Verifying Firestore connection...');

  const testRef = db.collection('_ingest_test').doc('ping');
  await testRef.set({ ts: admin.firestore.FieldValue.serverTimestamp() });
  const snap = await testRef.get();

  if (!snap.exists) {
    throw new Error('Test write succeeded but doc not found — check project config');
  }

  await testRef.delete();
  console.log(`✅ Connected to Firestore project: ${admin.app().options.projectId ?? 'unknown'}`);
}

async function run(): Promise<void> {
  if (!fs.existsSync(CACHE_FILE)) {
    console.error(`Cache file not found: ${CACHE_FILE}`);
    console.error('Run yarn ingest:resources:process first');
    process.exit(1);
  }

  await verifyConnection();

  const resources = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
  console.log(`Loaded ${resources.length} resources from cache`);

  let written = 0;

  for (let i = 0; i < resources.length; i += FIRESTORE_BATCH_SIZE) {
    const chunk = resources.slice(i, i + FIRESTORE_BATCH_SIZE);
    const batch = db.batch();

    for (const resource of chunk) {
      const docRef = db.collection('resources').doc();
      batch.set(docRef, {
        ...resource,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    await batch.commit();
    written += chunk.length;
    console.log(`Saved ${written}/${resources.length} to Firestore...`);
  }

  console.log(`✅ Done — wrote ${written} resources to Firestore`);
}

run().catch((error: Error) => {
  console.error('Save failed:', error.message);
  process.exit(1);
});
