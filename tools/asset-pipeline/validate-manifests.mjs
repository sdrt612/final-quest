import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AssetRegistrySchema, QuestGraphSchema, WorldManifestSchema } from '../../packages/schemas/dist/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../../apps/client/public/data');

const checks = [
  { file: 'world-manifest.json', schema: WorldManifestSchema, label: 'WorldManifest' },
  { file: 'asset-registry.json', schema: AssetRegistrySchema, label: 'AssetRegistry' },
  { file: 'quest-graph.json', schema: QuestGraphSchema, label: 'QuestGraph' },
];

let failed = false;
for (const c of checks) {
  const fullPath = path.join(dataDir, c.file);
  try {
    const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    c.schema.parse(raw);
    console.log(`[OK] ${c.label} (${c.file})`);
  } catch (err) {
    failed = true;
    console.error(`[FAIL] ${c.label} (${c.file}):`, err);
  }
}

if (failed) {
  process.exit(1);
}
console.log('All Final Quest manifests passed Zod schema validation.');
