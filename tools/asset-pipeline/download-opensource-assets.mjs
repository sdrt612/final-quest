#!/usr/bin/env node
/**
 * Final Quest v1.0.1 — Open-Source CC0 3D Asset Downloader
 * Downloads verified CC0-1.0 / MIT GLB models (KayKit Adventurers, KayKit Skeletons, Three.js Examples)
 * into apps/client/public/assets/opensource/ for offline/local fast loading.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const outDir = path.join(rootDir, 'apps/client/public/assets/opensource');

const ASSETS = [
  {
    file: 'Barbarian.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_adventurers/Barbarian.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Adventurers)',
  },
  {
    file: 'Knight.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_adventurers/Knight.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Adventurers)',
  },
  {
    file: 'Mage.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_adventurers/Mage.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Adventurers)',
  },
  {
    file: 'Rogue.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_adventurers/Rogue.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Adventurers)',
  },
  {
    file: 'Skeleton_Warrior.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_skeletons/Skeleton_Warrior.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Skeletons)',
  },
  {
    file: 'Skeleton_Mage.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_skeletons/Skeleton_Mage.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Skeletons)',
  },
  {
    file: 'Skeleton_Minion.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_skeletons/Skeleton_Minion.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Skeletons)',
  },
  {
    file: 'Skeleton_Rogue.glb',
    url: 'https://raw.githubusercontent.com/euuuuuuan/cairnfall-public/main/assets/vendor/kaykit_skeletons/Skeleton_Rogue.glb',
    license: 'CC0-1.0',
    author: 'Kay Lousberg (KayKit Character Pack: Skeletons)',
  },
  {
    file: 'Soldier.glb',
    url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb',
    license: 'MIT / Mixamo Sample',
    author: 'Three.js Examples',
  },
  {
    file: 'Xbot.glb',
    url: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb',
    license: 'MIT / Mixamo Sample',
    author: 'Three.js Examples',
  },
];

fs.mkdirSync(outDir, { recursive: true });

let downloaded = 0;
let skipped = 0;

for (const asset of ASSETS) {
  const dest = path.join(outDir, asset.file);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1024) {
    console.log(`[skip] ${asset.file} already exists`);
    skipped++;
    continue;
  }
  console.log(`[fetch] ${asset.file} <- ${asset.url}`);
  const res = await fetch(asset.url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${asset.file}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(`[ok]    ${asset.file} (${(buf.length / 1024).toFixed(1)} KB)`);
  downloaded++;
}

const licenseDoc = [
  '# Third-Party Open-Source 3D Assets (Final Quest v1.0.1)',
  '',
  'All downloaded `.glb` models in this directory are open-source and used under their respective licenses:',
  '',
  '| File | License | Attribution | Source URL |',
  '| :--- | :--- | :--- | :--- |',
  ...ASSETS.map((a) => `| \`${a.file}\` | ${a.license} | ${a.author} | ${a.url} |`),
  '',
].join('\n');

fs.writeFileSync(path.join(outDir, 'THIRD_PARTY_LICENSES.md'), licenseDoc);
console.log(`\nDone! Downloaded: ${downloaded}, Skipped: ${skipped}. Licenses written to THIRD_PARTY_LICENSES.md.`);
