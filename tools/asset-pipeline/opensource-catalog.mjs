import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const modelsDir = path.resolve(__dirname, '../../apps/client/public/models');

export const OPENSOURCE_ASSET_SOURCES = [
  {
    name: 'KayKit (Dungeon, Adventurers, Skeletons)',
    license: 'CC0 1.0',
    url: 'https://kaylousberg.com/game-assets',
    format: 'GLTF / GLB',
    usage: '角色、骷髅/地下城模块化房间与基础骨骼动画',
  },
  {
    name: 'Quaternius (Ultimate Fantasy, Monsters, Modular Dungeon)',
    license: 'CC0 1.0',
    url: 'https://quaternius.com/',
    format: 'GLTF / FBX',
    usage: '低多边形奇幻人物、哥布林/魔像/Boss、建筑与武器',
  },
  {
    name: 'Kenney.nl (Fantasy Town, Castle, UI Pack)',
    license: 'CC0 1.0',
    url: 'https://kenney.nl/assets',
    format: 'GLTF / PNG',
    usage: '城镇建筑外景、山洞岩石道具、技能图标与 HUD',
  },
  {
    name: 'Mixamo',
    license: 'Free for Commercial Use',
    url: 'https://www.mixamo.com/',
    format: 'FBX -> GLB',
    usage: '流星蝴蝶剑式挥砍连招、翻滚、格挡、受击与倒地动画',
  },
  {
    name: 'Poly Haven / ambientCG',
    license: 'CC0 1.0',
    url: 'https://polyhaven.com/',
    format: 'KTX2 / PNG / HDR',
    usage: '地表草地/岩石/地砖 PBR 贴图与昼夜/洞穴 HDRI 环境光',
  },
  {
    name: 'OpenGameArt / Freesound (CC0)',
    license: 'CC0 / CC-BY',
    url: 'https://opengameart.org/',
    format: 'OGG / WAV',
    usage: '刀剑打击音、法术释放、地下城环境混响',
  },
];

console.log('=== Final Quest 开源免费游戏素材目录 (CC0 / 商用友好) ===');
for (const src of OPENSOURCE_ASSET_SOURCES) {
  console.log(`- ${src.name} [${src.license}] -> ${src.url}`);
  console.log(`  格式: ${src.format} | 用途: ${src.usage}`);
}

if (fs.existsSync(modelsDir)) {
  const files = fs.readdirSync(modelsDir).filter((f) => f.endsWith('.glb') || f.endsWith('.gltf'));
  console.log(`\n本地模型目录 (${modelsDir}) 已发现 ${files.length} 个 GLB/GLTF 模型:`, files);
} else {
  console.log(`\n提示: 将下载或 AI 生成的 .glb 放入 apps/client/public/models/，或在「资产预览器」中直接上传本地 .glb 实时检视。`);
}
