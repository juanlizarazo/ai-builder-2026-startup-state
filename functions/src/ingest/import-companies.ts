import * as admin from 'firebase-admin';
import * as path from 'path';
import * as XLSX from 'xlsx';

admin.initializeApp();

const db = admin.firestore();

const COMPANIES_XLSX = path.resolve(__dirname, '../../../resources/Map Data for Builder Day .xlsx');
const MAPBOX_TOKEN = process.env['MAPBOX_TOKEN'];

type CompanyStage = 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' | 'Series C' | 'Series D+' | 'Bootstrapped';

interface RawRow {
  [key: string]: string | number | undefined;
}

interface GeoResult {
  lat: number;
  lng: number;
}

const VALID_STAGES: CompanyStage[] = [
  'Pre-Seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D+', 'Bootstrapped'
];

const BOGUS_EMPLOYEE_SERIAL = 45332;

function normalizeStage(raw: string | undefined): CompanyStage | undefined {
  const trimmed = (raw ?? '').trim();

  for (const stage of VALID_STAGES) {
    if (trimmed === stage) {
      return stage;
    }
  }

  return undefined;
}

function normalizeEmployeeCount(raw: string | number | undefined): string | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }

  if (typeof raw === 'number' && raw === BOGUS_EMPLOYEE_SERIAL) {
    return undefined;
  }

  const str = String(raw).trim();

  if (!str || str === String(BOGUS_EMPLOYEE_SERIAL)) {
    return undefined;
  }

  return str || undefined;
}

function extractCity(address: string | undefined): string | undefined {
  if (!address) {
    return undefined;
  }

  const parts = address.split(',').map((part) => part.trim());

  if (parts.length >= 3) {
    return parts[parts.length - 2];
  }

  if (parts.length >= 2) {
    return parts[parts.length - 1].replace(/\s+UT$/i, '').trim();
  }

  return undefined;
}

async function geocodeAddress(address: string): Promise<GeoResult | undefined> {
  if (!MAPBOX_TOKEN || !address) {
    return undefined;
  }

  const encoded = encodeURIComponent(address);
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?access_token=${MAPBOX_TOKEN}&country=US&limit=1`;

  try {
    const response = await fetch(url);
    const data = await response.json() as { features: Array<{ center: [number, number] }> };

    if (data.features && data.features.length > 0) {
      const [lng, lat] = data.features[0].center;

      return { lat, lng };
    }
  } catch {
    // geocoding is best-effort
  }

  return undefined;
}

async function run(): Promise<void> {
  const workbook = XLSX.readFile(COMPANIES_XLSX);
  const sheetName = workbook.SheetNames[0];
  const rows: RawRow[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

  console.log(`Read ${rows.length} rows from spreadsheet`);

  if (!MAPBOX_TOKEN) {
    console.warn('MAPBOX_TOKEN not set — companies will be written without coordinates');
  }

  const geoCache = new Map<string, GeoResult | undefined>();
  let count = 0;

  for (const row of rows) {
    if (row['Display Type'] !== 'profile') {
      continue;
    }

    const name = String(row['Startup Name '] ?? row['Name'] ?? '').trim();

    if (!name) {
      continue;
    }

    const website = String(row['Website'] ?? '').trim() || null;
    const linkedin = String(row['LinkedIn Link (map it to Links to get the logo)'] ?? '').trim() || null;
    const description = String(row['Description of startup'] ?? '').trim() || null;
    const rawAddress = String(row['Full Address'] ?? '').trim();
    const address = rawAddress || null;
    const city = extractCity(rawAddress) ?? null;

    const employeeCount = normalizeEmployeeCount(row['# of Employees ']) ?? null;

    const stage = normalizeStage(String(row['Stage'] ?? '')) ?? null;
    const sector = String(row['Section'] ?? '').trim() || null;

    const geocodeKey = address ?? name;
    let geoResult = geoCache.get(geocodeKey);

    if (geoResult === undefined && rawAddress) {
      geoResult = await geocodeAddress(rawAddress);
      geoCache.set(geocodeKey, geoResult);
    }

    const docRef = db.collection('companies').doc();

    await docRef.set({
      name,
      website,
      linkedin,
      description,
      address,
      city,
      county: null,
      state: 'UT',
      lat: geoResult?.lat ?? null,
      lng: geoResult?.lng ?? null,
      stage,
      sector,
      employeeCount,
      yearFounded: null,
      isHiring: false,
      jobPostings: [],
      photoUrls: [],
      claimedBy: null,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    count++;

    if (count % 20 === 0) {
      console.log(`Processed ${count} companies...`);
    }
  }

  console.log(`Done — wrote ${count} companies to Firestore`);
}

run().catch((error: Error) => {
  console.error('Ingest failed:', error.message);
  process.exit(1);
});
