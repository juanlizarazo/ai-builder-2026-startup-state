import * as admin from 'firebase-admin';
import * as path from 'path';
import * as XLSX from 'xlsx';
import Anthropic from '@anthropic-ai/sdk';

admin.initializeApp();

const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });
const anthropic = new Anthropic({ apiKey: process.env['ANTHROPIC_API_KEY'] });

const RESOURCES_XLSX = path.resolve(__dirname, '../../../resources/Resources List - Builder Day.xlsx');

type ResourceNeed = 'capital' | 'mentorship' | 'customers' | 'hiring' | 'legal' | 'space' | 'technical' | 'marketing';
type ResourceStage = 'Pre-Revenue' | 'Early Stage Growth' | 'Late Stage Growth' | 'All Stages';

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

async function classifyNeeds(title: string, description: string, topics: string[]): Promise<ResourceNeed[]> {
  const needOptions: ResourceNeed[] = ['capital', 'mentorship', 'customers', 'hiring', 'legal', 'space', 'technical', 'marketing'];

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `Classify this Utah startup resource into one or more needs. Return ONLY a JSON array of strings from this exact list: ${needOptions.join(', ')}.

Title: ${title}
Description: ${description}
Topics: ${topics.join(', ')}

Return only the JSON array, no explanation.`
      }
    ]
  });

  const content = message.content[0];

  if (content.type !== 'text') {
    return [];
  }

  try {
    const parsed = JSON.parse(content.text);

    if (Array.isArray(parsed)) {
      return parsed.filter((need): need is ResourceNeed => needOptions.includes(need));
    }
  } catch {
    // fall through to empty
  }

  return [];
}

async function run(): Promise<void> {
  const workbook = XLSX.readFile(RESOURCES_XLSX);
  const sheetName = workbook.SheetNames[0];
  const rows: RawRow[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

  console.log(`Read ${rows.length} rows from spreadsheet`);

  const batch = db.batch();
  let count = 0;

  for (const row of rows) {
    const title = String(row['Name'] ?? row['Title'] ?? '').trim();

    if (!title) {
      continue;
    }

    const description = String(row['Description'] ?? '').trim();
    const link = String(row['Link'] ?? row['URL'] ?? row['Website'] ?? '').trim() || undefined;
    const email = String(row['Email'] ?? '').trim() || undefined;
    const industries = splitPipeList(String(row['Industries'] ?? ''));
    const locations = splitPipeList(String(row['Locations'] ?? row['Counties'] ?? ''));
    const communities = splitPipeList(String(row['Communities'] ?? ''));
    const topics = splitPipeList(String(row['Topics'] ?? ''));
    const stage = normalizeStage(String(row['Stage'] ?? ''));

    const needs = await classifyNeeds(title, description, topics);

    const docRef = db.collection('resources').doc();

    batch.set(docRef, {
      title,
      description,
      link,
      email,
      industries,
      locations,
      communities,
      topics,
      stage,
      needs,
      status: 'published',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    count++;

    if (count % 10 === 0) {
      console.log(`Processed ${count} resources...`);
    }
  }

  await batch.commit();
  console.log(`Done — wrote ${count} resources to Firestore`);
}

run().catch((error: Error) => {
  console.error('Ingest failed:', error.message);
  process.exit(1);
});
