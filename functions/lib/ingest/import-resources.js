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
const XLSX = __importStar(require("xlsx"));
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
admin.initializeApp();
const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });
const anthropic = new sdk_1.default({ apiKey: process.env['ANTHROPIC_API_KEY'] });
const RESOURCES_XLSX = path.resolve(__dirname, '../../../resources/Resources List - Builder Day.xlsx');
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
async function classifyNeeds(title, description, topics) {
    const needOptions = ['capital', 'mentorship', 'customers', 'hiring', 'legal', 'space', 'technical', 'marketing'];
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
            return parsed.filter((need) => needOptions.includes(need));
        }
    }
    catch (_a) {
        // fall through to empty
    }
    return [];
}
async function run() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
    const workbook = XLSX.readFile(RESOURCES_XLSX);
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    console.log(`Read ${rows.length} rows from spreadsheet`);
    const batch = db.batch();
    let count = 0;
    for (const row of rows) {
        const title = String((_b = (_a = row['Name']) !== null && _a !== void 0 ? _a : row['Title']) !== null && _b !== void 0 ? _b : '').trim();
        if (!title) {
            continue;
        }
        const description = String((_c = row['Description']) !== null && _c !== void 0 ? _c : '').trim();
        const link = String((_f = (_e = (_d = row['Link']) !== null && _d !== void 0 ? _d : row['URL']) !== null && _e !== void 0 ? _e : row['Website']) !== null && _f !== void 0 ? _f : '').trim() || undefined;
        const email = String((_g = row['Email']) !== null && _g !== void 0 ? _g : '').trim() || undefined;
        const industries = splitPipeList(String((_h = row['Industries']) !== null && _h !== void 0 ? _h : ''));
        const locations = splitPipeList(String((_k = (_j = row['Locations']) !== null && _j !== void 0 ? _j : row['Counties']) !== null && _k !== void 0 ? _k : ''));
        const communities = splitPipeList(String((_l = row['Communities']) !== null && _l !== void 0 ? _l : ''));
        const topics = splitPipeList(String((_m = row['Topics']) !== null && _m !== void 0 ? _m : ''));
        const stage = normalizeStage(String((_o = row['Stage']) !== null && _o !== void 0 ? _o : ''));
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
run().catch((error) => {
    console.error('Ingest failed:', error.message);
    process.exit(1);
});
//# sourceMappingURL=import-resources.js.map