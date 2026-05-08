import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';
import * as XLSX from 'xlsx';

admin.initializeApp({ projectId: 'ai-builder-2026-startup-state' });
const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });

const RESOURCES_XLSX = path.resolve(__dirname, '../../../resources/Resources List - Builder Day.xlsx');
const CACHE_FILE = path.resolve(__dirname, '../../../resources/resources-cache.json');
const FIRESTORE_BATCH_SIZE = 400;

interface CachedResource {
  title: string;
  description: string;
  link: string | null;
  email: string | null;
  industries: string[];
  locations: string[];
  communities: string[];
  topics: string[];
  stage: string;
  needs: string[];
  status: string;
}

interface RawRow {
  [key: string]: string | number | undefined;
}

async function patchFirestore(updated: CachedResource[]): Promise<void> {
  console.log('Querying Firestore for existing resources...');
  const snapshot = await db.collection('resources').get();
  console.log(`Found ${snapshot.size} docs in Firestore`);

  const docsByTitle = new Map<string, FirebaseFirestore.DocumentReference>();

  for (const doc of snapshot.docs) {
    const title = doc.data()['title'] as string | undefined;

    if (title) {
      docsByTitle.set(title, doc.ref);
    }
  }

  const linkMap = new Map(updated.map((r) => [r.title, { link: r.link, email: r.email }]));

  let patched = 0;
  let notFound = 0;

  for (let i = 0; i < updated.length; i += FIRESTORE_BATCH_SIZE) {
    const chunk = updated.slice(i, i + FIRESTORE_BATCH_SIZE);
    const batch = db.batch();
    let batchHasWrites = false;

    for (const resource of chunk) {
      const ref = docsByTitle.get(resource.title);

      if (!ref) {
        notFound++;
        continue;
      }

      const updates = linkMap.get(resource.title);
      batch.update(ref, {
        link: updates?.link ?? null,
        email: updates?.email ?? null,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      batchHasWrites = true;
      patched++;
    }

    if (batchHasWrites) {
      await batch.commit();
    }
  }

  console.log(`✅ Patched ${patched} Firestore docs`);

  if (notFound > 0) {
    console.log(`⚠️  ${notFound} cache entries had no matching Firestore doc (title mismatch)`);
  }
}

async function run(): Promise<void> {
  if (!fs.existsSync(CACHE_FILE)) {
    console.error(`Cache file not found: ${CACHE_FILE}`);
    process.exit(1);
  }

  const workbook = XLSX.readFile(RESOURCES_XLSX);
  const sheetName = workbook.SheetNames[0];
  const rows: RawRow[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
  console.log(`Read ${rows.length} rows from spreadsheet`);

  const titleToLink = new Map<string, { link: string | null; email: string | null }>();

  for (const row of rows) {
    const title = String(row['Title'] ?? row['Name'] ?? '').trim();
    const link = String(row['link'] ?? row['Link'] ?? row['URL'] ?? row['Website'] ?? '').trim() || null;
    const email = String(row['email'] ?? row['Email'] ?? '').trim() || null;

    if (title) {
      titleToLink.set(title, { link, email });
    }
  }

  const cache: CachedResource[] = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
  console.log(`Loaded ${cache.length} entries from cache`);

  let patchedInCache = 0;

  for (const entry of cache) {
    const updates = titleToLink.get(entry.title);

    if (updates) {
      entry.link = updates.link;
      entry.email = updates.email;
      patchedInCache++;
    }
  }

  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
  console.log(`✅ Updated ${patchedInCache} entries in cache`);

  await patchFirestore(cache);
  console.log('Done');
}

run().catch((error: Error) => {
  console.error('Patch failed:', error.message);
  process.exit(1);
});
