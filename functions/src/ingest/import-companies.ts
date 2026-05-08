import * as admin from 'firebase-admin';
import * as path from 'path';
import * as XLSX from 'xlsx';

admin.initializeApp();

const db = admin.firestore();

const COMPANIES_XLSX = path.resolve(__dirname, '../../../resources/Map Data for Builder Day .xlsx');
const MAPBOX_TOKEN = process.env['MAPBOX_TOKEN'];

type CompanyStage = 'Pre-Revenue' | 'Early Stage Growth' | 'Late Stage Growth';

interface RawRow {
  [key: string]: string | number | undefined;
}

interface GeoResult {
  lat: number;
  lng: number;
}

function normalizeStage(raw: string | undefined): CompanyStage | undefined {
  const trimmed = (raw ?? '').trim();

  if (trimmed === 'Pre-Revenue') { return 'Pre-Revenue'; }
  if (trimmed === 'Early Stage Growth') { return 'Early Stage Growth'; }
  if (trimmed === 'Late Stage Growth') { return 'Late Stage Growth'; }

  return undefined;
}

async function geocodeAddress(address: string): Promise<GeoResult | undefined> {
  if (!MAPBOX_TOKEN || !address) {
    return undefined;
  }

  const encoded = encodeURIComponent(`${address}, Utah, USA`);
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
    const name = String(row['Company Name'] ?? row['Name'] ?? '').trim();

    if (!name) {
      continue;
    }

    const website = String(row['Website'] ?? '').trim() || undefined;
    const linkedin = String(row['LinkedIn'] ?? '').trim() || undefined;
    const description = String(row['Description'] ?? '').trim() || undefined;
    const address = String(row['Address'] ?? '').trim() || undefined;
    const city = String(row['City'] ?? '').trim() || undefined;
    const county = String(row['County'] ?? '').trim() || undefined;

    const employeeRaw = row['# of Employees'] ?? row['Employees'] ?? row['Employee Count'];
    const employeeCount = employeeRaw ? String(employeeRaw).trim() : undefined;

    const stage = normalizeStage(String(row['Stage'] ?? row['Section'] ?? ''));
    const sector = String(row['Sector'] ?? row['Industry'] ?? '').trim() || undefined;

    const yearRaw = row['Year Founded'] ?? row['Founded'];
    const yearFounded = yearRaw ? Number(yearRaw) : undefined;

    const hiringRaw = String(row['Hiring?'] ?? row['Hiring'] ?? '').trim().toLowerCase();
    const isHiring = hiringRaw === 'yes' || hiringRaw === 'true' || hiringRaw === '1';

    const geocodeKey = address ?? name;
    let geoResult = geoCache.get(geocodeKey);

    if (geoResult === undefined && address) {
      geoResult = await geocodeAddress(address);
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
      county,
      state: 'UT',
      lat: geoResult?.lat ?? null,
      lng: geoResult?.lng ?? null,
      stage: stage ?? null,
      sector,
      employeeCount,
      yearFounded: yearFounded ?? null,
      isHiring,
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
