import * as admin from 'firebase-admin';
import * as path from 'path';
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import Anthropic from '@anthropic-ai/sdk';

admin.initializeApp({ projectId: 'ai-builder-2026-startup-state' });
const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });

const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY'] });

const RESOURCES_XLSX = path.resolve(__dirname, '../../../resources/Resources List - Builder Day.xlsx');
const CACHE_FILE = path.resolve(__dirname, '../../../resources/resources-cache.json');
const PARALLEL_BATCH_SIZE = 3;
const DELAY_MS = 2000;

type ResourceNeed = 'capital' | 'mentorship' | 'customers' | 'hiring' | 'legal' | 'space' | 'technical' | 'marketing';
type ResourceStage = 'Pre-Revenue' | 'Early Stage Growth' | 'Late Stage Growth' | 'All Stages';

interface ProcessedResource {
  title: string;
  description: string;
  link: string | null;
  email: string | null;
  industries: string[];
  locations: string[];
  communities: string[];
  topics: string[];
  stage: ResourceStage;
  needs: ResourceNeed[];
  status: 'published';
}

interface RawRow {
  [key: string]: string | number | undefined;
}

function splitPipeList(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return String(value)
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeStage(raw: string | undefined): ResourceStage {
  const trimmed = (raw ?? '').trim();

  if (trimmed === 'Pre-Revenue') { return 'Pre-Revenue'; }
  if (trimmed === 'Early Stage Growth') { return 'Early Stage Growth'; }
  if (trimmed === 'Late Stage Growth') { return 'Late Stage Growth'; }

  return 'All Stages';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function classifyNeeds(title: string, description: string, topics: string[]): Promise<ResourceNeed[]> {
  const needOptions: ResourceNeed[] = ['capital', 'mentorship', 'customers', 'hiring', 'legal', 'space', 'technical', 'marketing'];

  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 128,
    messages: [
      {
        role: 'user',
        content: `Classify this Utah startup resource. Return ONLY a JSON array of strings from: ${needOptions.join(', ')}.

Title: ${title}
Description: ${description}
Topics: ${topics.join(', ')}

JSON array only, no explanation.`
      }
    ]
  });

  const content = message.content[0];

  if (content.type !== 'text') {
    return [];
  }

  try {
    const parsed = JSON.parse(content.text.trim());

    if (Array.isArray(parsed)) {
      return parsed.filter((need): need is ResourceNeed => needOptions.includes(need));
    }
  } catch {
    // fall through
  }

  return [];
}

async function processRow(row: RawRow): Promise<ProcessedResource | null> {
  const title = String(row['Name'] ?? row['Title'] ?? '').trim();

  if (!title) {
    return null;
  }

  const description = String(row['Description'] ?? '').trim();
  const link = String(row['link'] ?? row['Link'] ?? row['URL'] ?? row['Website'] ?? '').trim() || null;
  const email = String(row['email'] ?? row['Email'] ?? '').trim() || null;
  const industries = splitPipeList(String(row['Industries'] ?? ''));
  const locations = splitPipeList(String(row['Locations'] ?? row['Counties'] ?? ''));
  const communities = splitPipeList(String(row['Communities'] ?? ''));
  const topics = splitPipeList(String(row['Topics'] ?? ''));
  const stage = normalizeStage(String(row['Stage'] ?? ''));
  const needs = await classifyNeeds(title, description, topics);

  return { title, description, link, email, industries, locations, communities, topics, stage, needs, status: 'published' };
}

async function verifyConnection(): Promise<void> {
  const expectedProject = 'ai-builder-2026-startup-state';
  const actualProject = admin.app().options.projectId;

  if (actualProject !== expectedProject) {
    throw new Error(`Wrong project! Expected "${expectedProject}" but connected to "${actualProject}". Check your GOOGLE_APPLICATION_CREDENTIALS.`);
  }

  const testRef = db.collection('_ingest_test').doc('ping');
  await testRef.set({ ts: admin.firestore.FieldValue.serverTimestamp() });
  const snap = await testRef.get();

  if (!snap.exists) {
    throw new Error('Test write succeeded but doc not found — check project config');
  }

  await testRef.delete();
  console.log(`✅ Firestore connected — project: ${actualProject}`);
}

async function saveToFirestore(resources: ProcessedResource[]): Promise<void> {
  const batch = db.batch();

  for (const resource of resources) {
    const docRef = db.collection('resources').doc();
    batch.set(docRef, {
      ...resource,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }

  await batch.commit();
}

async function run(): Promise<void> {
  if (!process.env['ANTHROPIC_API_KEY']) {
    console.error('ANTHROPIC_API_KEY is not set');
    process.exit(1);
  }

  await verifyConnection();

  const workbook = XLSX.readFile(RESOURCES_XLSX);
  const sheetName = workbook.SheetNames[0];
  const rows: RawRow[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

  console.log(`Read ${rows.length} rows from spreadsheet`);

  const cache: ProcessedResource[] = fs.existsSync(CACHE_FILE)
    ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'))
    : [];

  const cachedTitles = new Set(cache.map((r) => r.title));
  const pending = rows.filter((row) => {
    const title = String(row['Name'] ?? row['Title'] ?? '').trim();

    return title && !cachedTitles.has(title);
  });

  console.log(`Already saved: ${cache.length} — remaining: ${pending.length}`);

  if (pending.length === 0) {
    console.log('Nothing to process — all resources already in Firestore');

    return;
  }

  let totalSaved = cache.length;

  for (let i = 0; i < pending.length; i += PARALLEL_BATCH_SIZE) {
    const batch = pending.slice(i, i + PARALLEL_BATCH_SIZE);
    const batchResults = await Promise.all(batch.map((row) => processRow(row)));
    const valid = batchResults.filter((r): r is ProcessedResource => r !== null);

    await saveToFirestore(valid);

    for (const r of valid) {
      cache.push(r);
    }

    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));

    totalSaved += valid.length;
    console.log(`✅ Saved batch — ${totalSaved}/${rows.length} in Firestore`);

    if (i + PARALLEL_BATCH_SIZE < pending.length) {
      await delay(DELAY_MS);
    }
  }

  console.log(`Done — ${totalSaved} resources written to Firestore`);
}

run().catch((error: Error) => {
  console.error('Failed:', error.message);
  process.exit(1);
});
