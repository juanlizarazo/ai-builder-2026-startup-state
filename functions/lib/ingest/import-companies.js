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
const VALID_STAGES = [
    'Pre-Seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D+', 'Bootstrapped'
];
const BOGUS_EMPLOYEE_SERIAL = 45332;
function normalizeStage(raw) {
    const trimmed = (raw !== null && raw !== void 0 ? raw : '').trim();
    for (const stage of VALID_STAGES) {
        if (trimmed === stage) {
            return stage;
        }
    }
    return undefined;
}
function normalizeEmployeeCount(raw) {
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
function extractCity(address) {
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
async function geocodeAddress(address) {
    if (!MAPBOX_TOKEN || !address) {
        return undefined;
    }
    const encoded = encodeURIComponent(address);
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
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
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
        if (row['Display Type'] !== 'profile') {
            continue;
        }
        const name = String((_b = (_a = row['Startup Name ']) !== null && _a !== void 0 ? _a : row['Name']) !== null && _b !== void 0 ? _b : '').trim();
        if (!name) {
            continue;
        }
        const website = String((_c = row['Website']) !== null && _c !== void 0 ? _c : '').trim() || null;
        const linkedin = String((_d = row['LinkedIn Link (map it to Links to get the logo)']) !== null && _d !== void 0 ? _d : '').trim() || null;
        const description = String((_e = row['Description of startup']) !== null && _e !== void 0 ? _e : '').trim() || null;
        const rawAddress = String((_f = row['Full Address']) !== null && _f !== void 0 ? _f : '').trim();
        const address = rawAddress || null;
        const city = (_g = extractCity(rawAddress)) !== null && _g !== void 0 ? _g : null;
        const employeeCount = (_h = normalizeEmployeeCount(row['# of Employees '])) !== null && _h !== void 0 ? _h : null;
        const stage = (_k = normalizeStage(String((_j = row['Stage']) !== null && _j !== void 0 ? _j : ''))) !== null && _k !== void 0 ? _k : null;
        const sector = String((_l = row['Section']) !== null && _l !== void 0 ? _l : '').trim() || null;
        const geocodeKey = address !== null && address !== void 0 ? address : name;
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
            lat: (_m = geoResult === null || geoResult === void 0 ? void 0 : geoResult.lat) !== null && _m !== void 0 ? _m : null,
            lng: (_o = geoResult === null || geoResult === void 0 ? void 0 : geoResult.lng) !== null && _o !== void 0 ? _o : null,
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
run().catch((error) => {
    console.error('Ingest failed:', error.message);
    process.exit(1);
});
//# sourceMappingURL=import-companies.js.map