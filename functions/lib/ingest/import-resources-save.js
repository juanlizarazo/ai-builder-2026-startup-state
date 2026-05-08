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
admin.initializeApp();
const db = admin.firestore();
db.settings({ ignoreUndefinedProperties: true });
const CACHE_FILE = path.resolve(__dirname, '../../../resources/resources-cache.json');
const FIRESTORE_BATCH_SIZE = 400;
async function verifyConnection() {
    var _a;
    console.log('Verifying Firestore connection...');
    const testRef = db.collection('_ingest_test').doc('ping');
    await testRef.set({ ts: admin.firestore.FieldValue.serverTimestamp() });
    const snap = await testRef.get();
    if (!snap.exists) {
        throw new Error('Test write succeeded but doc not found — check project config');
    }
    await testRef.delete();
    console.log(`✅ Connected to Firestore project: ${(_a = admin.app().options.projectId) !== null && _a !== void 0 ? _a : 'unknown'}`);
}
async function run() {
    if (!fs.existsSync(CACHE_FILE)) {
        console.error(`Cache file not found: ${CACHE_FILE}`);
        console.error('Run yarn ingest:resources:process first');
        process.exit(1);
    }
    await verifyConnection();
    const resources = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
    console.log(`Loaded ${resources.length} resources from cache`);
    let written = 0;
    for (let i = 0; i < resources.length; i += FIRESTORE_BATCH_SIZE) {
        const chunk = resources.slice(i, i + FIRESTORE_BATCH_SIZE);
        const batch = db.batch();
        for (const resource of chunk) {
            const docRef = db.collection('resources').doc();
            batch.set(docRef, Object.assign(Object.assign({}, resource), { createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() }));
        }
        await batch.commit();
        written += chunk.length;
        console.log(`Saved ${written}/${resources.length} to Firestore...`);
    }
    console.log(`✅ Done — wrote ${written} resources to Firestore`);
}
run().catch((error) => {
    console.error('Save failed:', error.message);
    process.exit(1);
});
//# sourceMappingURL=import-resources-save.js.map