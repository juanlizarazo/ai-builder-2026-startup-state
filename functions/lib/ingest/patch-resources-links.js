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
const fs = __importStar(require("fs"));
const XLSX = __importStar(require("xlsx"));
admin.initializeApp({ projectId: 'ai-builder-2026-startup-state' });
const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });
const RESOURCES_XLSX = path.resolve(__dirname, '../../../resources/Resources List - Builder Day.xlsx');
const CACHE_FILE = path.resolve(__dirname, '../../../resources/resources-cache.json');
const FIRESTORE_BATCH_SIZE = 400;
async function patchFirestore(updated) {
    var _a, _b;
    console.log('Querying Firestore for existing resources...');
    const snapshot = await db.collection('resources').get();
    console.log(`Found ${snapshot.size} docs in Firestore`);
    const docsByTitle = new Map();
    for (const doc of snapshot.docs) {
        const title = doc.data()['title'];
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
                link: (_a = updates === null || updates === void 0 ? void 0 : updates.link) !== null && _a !== void 0 ? _a : null,
                email: (_b = updates === null || updates === void 0 ? void 0 : updates.email) !== null && _b !== void 0 ? _b : null,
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
async function run() {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    if (!fs.existsSync(CACHE_FILE)) {
        console.error(`Cache file not found: ${CACHE_FILE}`);
        process.exit(1);
    }
    const workbook = XLSX.readFile(RESOURCES_XLSX);
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    console.log(`Read ${rows.length} rows from spreadsheet`);
    const titleToLink = new Map();
    for (const row of rows) {
        const title = String((_b = (_a = row['Title']) !== null && _a !== void 0 ? _a : row['Name']) !== null && _b !== void 0 ? _b : '').trim();
        const link = String((_f = (_e = (_d = (_c = row['link']) !== null && _c !== void 0 ? _c : row['Link']) !== null && _d !== void 0 ? _d : row['URL']) !== null && _e !== void 0 ? _e : row['Website']) !== null && _f !== void 0 ? _f : '').trim() || null;
        const email = String((_h = (_g = row['email']) !== null && _g !== void 0 ? _g : row['Email']) !== null && _h !== void 0 ? _h : '').trim() || null;
        if (title) {
            titleToLink.set(title, { link, email });
        }
    }
    const cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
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
run().catch((error) => {
    console.error('Patch failed:', error.message);
    process.exit(1);
});
//# sourceMappingURL=patch-resources-links.js.map