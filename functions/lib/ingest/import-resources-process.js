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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const admin = __importStar(require("firebase-admin"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const XLSX = __importStar(require("xlsx"));
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
admin.initializeApp({ projectId: 'ai-builder-2026-startup-state' });
const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });
const anthropic = new sdk_1.default({ apiKey: process.env['ANTHROPIC_API_KEY'] });
const RESOURCES_XLSX = path.resolve(__dirname, '../../../resources/Resources List - Builder Day.xlsx');
const CACHE_FILE = path.resolve(__dirname, '../../../resources/resources-cache.json');
const PARALLEL_BATCH_SIZE = 3;
const DELAY_MS = 2000;
function splitPipeList(value) {
    if (!value) {
        return [];
    }
    return String(value)
        .split('|')
        .map((item) => item.trim())
        .filter(Boolean);
}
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
    return 'All Stages';
}
function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
async function classifyNeeds(title, description, topics) {
    const needOptions = ['capital', 'mentorship', 'customers', 'hiring', 'legal', 'space', 'technical', 'marketing'];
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
            return parsed.filter((need) => needOptions.includes(need));
        }
    }
    catch (_a) {
        // fall through
    }
    return [];
}
async function processRow(row) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q;
    const title = String((_b = (_a = row['Name']) !== null && _a !== void 0 ? _a : row['Title']) !== null && _b !== void 0 ? _b : '').trim();
    if (!title) {
        return null;
    }
    const description = String((_c = row['Description']) !== null && _c !== void 0 ? _c : '').trim();
    const link = String((_g = (_f = (_e = (_d = row['link']) !== null && _d !== void 0 ? _d : row['Link']) !== null && _e !== void 0 ? _e : row['URL']) !== null && _f !== void 0 ? _f : row['Website']) !== null && _g !== void 0 ? _g : '').trim() || null;
    const email = String((_j = (_h = row['email']) !== null && _h !== void 0 ? _h : row['Email']) !== null && _j !== void 0 ? _j : '').trim() || null;
    const industries = splitPipeList(String((_k = row['Industries']) !== null && _k !== void 0 ? _k : ''));
    const locations = splitPipeList(String((_m = (_l = row['Locations']) !== null && _l !== void 0 ? _l : row['Counties']) !== null && _m !== void 0 ? _m : ''));
    const communities = splitPipeList(String((_o = row['Communities']) !== null && _o !== void 0 ? _o : ''));
    const topics = splitPipeList(String((_p = row['Topics']) !== null && _p !== void 0 ? _p : ''));
    const stage = normalizeStage(String((_q = row['Stage']) !== null && _q !== void 0 ? _q : ''));
    const needs = await classifyNeeds(title, description, topics);
    return { title, description, link, email, industries, locations, communities, topics, stage, needs, status: 'published' };
}
async function verifyConnection() {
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
async function saveToFirestore(resources) {
    const batch = db.batch();
    for (const resource of resources) {
        const docRef = db.collection('resources').doc();
        batch.set(docRef, Object.assign(Object.assign({}, resource), { createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() }));
    }
    await batch.commit();
}
async function run() {
    if (!process.env['ANTHROPIC_API_KEY']) {
        console.error('ANTHROPIC_API_KEY is not set');
        process.exit(1);
    }
    await verifyConnection();
    const workbook = XLSX.readFile(RESOURCES_XLSX);
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    console.log(`Read ${rows.length} rows from spreadsheet`);
    const cache = fs.existsSync(CACHE_FILE)
        ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'))
        : [];
    const cachedTitles = new Set(cache.map((r) => r.title));
    const pending = rows.filter((row) => {
        var _a, _b;
        const title = String((_b = (_a = row['Name']) !== null && _a !== void 0 ? _a : row['Title']) !== null && _b !== void 0 ? _b : '').trim();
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
        const valid = batchResults.filter((r) => r !== null);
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
run().catch((error) => {
    console.error('Failed:', error.message);
    process.exit(1);
});
//# sourceMappingURL=import-resources-process.js.map