"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const admin = __importStar(require("firebase-admin"));
const path = __importStar(require("path"));
const XLSX = __importStar(require("xlsx"));
admin.initializeApp();
const db = admin.firestore();
const COMPANIES_XLSX = path.resolve(__dirname, '../../../resources/Map Data for Builder Day .xlsx');
const MAPBOX_TOKEN = process.env['MAPBOX_TOKEN'];
function normalizeStage(raw) {
    const trimmed = (raw !== null && raw !== void 0 ? raw : '').trim();
    if (trimmed === 'Pre-Revenue') {
        return 'Pre-Revenue';
    }
    if (trimmed === 'Early Stage Growth') {
        return 'Early Stage Growth';
    }
    if (trimmed === 'Late Stage Growth') {
        return 'Late Stage Growth';
    }
    return undefined;
}
async function geocodeAddress(address) {
    if (!MAPBOX_TOKEN || !address) {
        return undefined;
    }
    const encoded = encodeURIComponent(`${address}, Utah, USA`);
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?access_token=${MAPBOX_TOKEN}&country=US&limit=1`;
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (data.features && data.features.length > 0) {
            const [lng, lat] = data.features[0].center;
            return { lat, lng };
        }
    }
    catch (_a) {
        // geocoding is best-effort
    }
    return undefined;
}
async function run() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u;
    const workbook = XLSX.readFile(COMPANIES_XLSX);
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    console.log(`Read ${rows.length} rows from spreadsheet`);
    if (!MAPBOX_TOKEN) {
        console.warn('MAPBOX_TOKEN not set — companies will be written without coordinates');
    }
    const geoCache = new Map();
    let count = 0;
    for (const row of rows) {
        const name = String((_b = (_a = row['Company Name']) !== null && _a !== void 0 ? _a : row['Name']) !== null && _b !== void 0 ? _b : '').trim();
        if (!name) {
            continue;
        }
        const website = String((_c = row['Website']) !== null && _c !== void 0 ? _c : '').trim() || undefined;
        const linkedin = String((_d = row['LinkedIn']) !== null && _d !== void 0 ? _d : '').trim() || undefined;
        const description = String((_e = row['Description']) !== null && _e !== void 0 ? _e : '').trim() || undefined;
        const address = String((_f = row['Address']) !== null && _f !== void 0 ? _f : '').trim() || undefined;
        const city = String((_g = row['City']) !== null && _g !== void 0 ? _g : '').trim() || undefined;
        const county = String((_h = row['County']) !== null && _h !== void 0 ? _h : '').trim() || undefined;
        const employeeRaw = (_k = (_j = row['# of Employees']) !== null && _j !== void 0 ? _j : row['Employees']) !== null && _k !== void 0 ? _k : row['Employee Count'];
        const employeeCount = employeeRaw ? String(employeeRaw).trim() : undefined;
        const stage = normalizeStage(String((_m = (_l = row['Stage']) !== null && _l !== void 0 ? _l : row['Section']) !== null && _m !== void 0 ? _m : ''));
        const sector = String((_p = (_o = row['Sector']) !== null && _o !== void 0 ? _o : row['Industry']) !== null && _p !== void 0 ? _p : '').trim() || undefined;
        const yearRaw = (_q = row['Year Founded']) !== null && _q !== void 0 ? _q : row['Founded'];
        const yearFounded = yearRaw ? Number(yearRaw) : undefined;
        const hiringRaw = String((_s = (_r = row['Hiring?']) !== null && _r !== void 0 ? _r : row['Hiring']) !== null && _s !== void 0 ? _s : '').trim().toLowerCase();
        const isHiring = hiringRaw === 'yes' || hiringRaw === 'true' || hiringRaw === '1';
        const geocodeKey = address !== null && address !== void 0 ? address : name;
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
            lat: (_t = geoResult === null || geoResult === void 0 ? void 0 : geoResult.lat) !== null && _t !== void 0 ? _t : null,
            lng: (_u = geoResult === null || geoResult === void 0 ? void 0 : geoResult.lng) !== null && _u !== void 0 ? _u : null,
            stage: stage !== null && stage !== void 0 ? stage : null,
            sector,
            employeeCount,
            yearFounded: yearFounded !== null && yearFounded !== void 0 ? yearFounded : null,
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
run().catch((error) => {
    console.error('Ingest failed:', error.message);
    process.exit(1);
});
//# sourceMappingURL=import-companies.js.map