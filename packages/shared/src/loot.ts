export type LootRarity = 'common' | 'magic' | 'rare' | 'epic' | 'legendary';

export interface LootAffix {
  label: string;
  attack?: number;
  spellPower?: number;
  defense?: number;
  critRate?: number;
}

export interface LootItem {
  instanceId: string;
  equipmentId: string;
  name: string;
  slot: 'weapon_main' | 'weapon_off' | 'helmet' | 'shield' | 'pauldron';
  rarity: LootRarity;
  attack: number;
  spellPower: number;
  defense: number;
  critRate: number;
  affixes: LootAffix[];
}

const PREFIXES: LootAffix[] = [
  { label: '烈焰的', attack: 8, spellPower: 10 },
  { label: '破军的', attack: 14, critRate: 0.04 },
  { label: '奥术的', spellPower: 16, critRate: 0.03 },
  { label: '泰坦的', defense: 14, attack: 6 },
  { label: '流星的', attack: 11, critRate: 0.07 },
];

const SUFFIXES: LootAffix[] = [
  { label: '之屠龙', attack: 12, critRate: 0.05 },
  { label: '之秘法', spellPower: 14 },
  { label: '之壁垒', defense: 16 },
  { label: '之迅影', critRate: 0.08, attack: 5 },
];

const BASE_TEMPLATES: Array<{
  equipmentId: string;
  baseName: string;
  slot: LootItem['slot'];
  attack: number;
  spellPower: number;
  defense: number;
}> = [
  { equipmentId: 'eq_greatsword_dawn', baseName: '晨曦巨剑', slot: 'weapon_main', attack: 26, spellPower: 4, defense: 2 },
  { equipmentId: 'eq_twin_blades_meteor', baseName: '流星双刃', slot: 'weapon_main', attack: 22, spellPower: 8, defense: 0 },
  { equipmentId: 'eq_staff_obsidian', baseName: '黑曜法杖', slot: 'weapon_main', attack: 8, spellPower: 30, defense: 0 },
  { equipmentId: 'eq_shield_bastion', baseName: '圣盾壁垒', slot: 'shield', attack: 4, spellPower: 4, defense: 24 },
  { equipmentId: 'eq_helm_valkyrie', baseName: '炽翼战盔', slot: 'helmet', attack: 6, spellPower: 6, defense: 16 },
];

export const RARITY_COLORS: Record<LootRarity, string> = {
  common: '#cbd5e1',
  magic: '#60a5fa',
  rare: '#facc15',
  epic: '#c084fc',
  legendary: '#fb923c',
};

export function rollLootDrop(tier: 'normal' | 'elite' | 'boss', rng: () => number = Math.random): LootItem {
  const r = rng();
  let rarity: LootRarity = 'common';
  if (tier === 'boss') {
    rarity = r > 0.35 ? 'legendary' : 'epic';
  } else if (tier === 'elite') {
    rarity = r > 0.8 ? 'legendary' : r > 0.45 ? 'epic' : 'rare';
  } else {
    rarity = r > 0.92 ? 'epic' : r > 0.65 ? 'rare' : r > 0.3 ? 'magic' : 'common';
  }

  const tpl = BASE_TEMPLATES[Math.floor(rng() * BASE_TEMPLATES.length)] ?? BASE_TEMPLATES[0];
  const affixes: LootAffix[] = [];
  const rarityMult =
    rarity === 'legendary' ? 1.7 : rarity === 'epic' ? 1.4 : rarity === 'rare' ? 1.2 : rarity === 'magic' ? 1.08 : 1.0;

  let displayName = tpl.baseName;
  if (rarity !== 'common') {
    const pre = PREFIXES[Math.floor(rng() * PREFIXES.length)];
    if (pre) {
      affixes.push(pre);
      displayName = `${pre.label}${displayName}`;
    }
  }
  if (rarity === 'rare' || rarity === 'epic' || rarity === 'legendary') {
    const suf = SUFFIXES[Math.floor(rng() * SUFFIXES.length)];
    if (suf) {
      affixes.push(suf);
      displayName = `${displayName}${suf.label}`;
    }
  }

  let attack = Math.round(tpl.attack * rarityMult);
  let spellPower = Math.round(tpl.spellPower * rarityMult);
  let defense = Math.round(tpl.defense * rarityMult);
  let critRate = rarity === 'legendary' ? 0.12 : rarity === 'epic' ? 0.07 : 0.03;

  for (const a of affixes) {
    attack += a.attack ?? 0;
    spellPower += a.spellPower ?? 0;
    defense += a.defense ?? 0;
    critRate += a.critRate ?? 0;
  }

  return {
    instanceId: `loot_${Date.now().toString(36)}_${Math.floor(rng() * 1e6).toString(36)}`,
    equipmentId: tpl.equipmentId,
    name: displayName,
    slot: tpl.slot,
    rarity,
    attack,
    spellPower,
    defense,
    critRate: Number(critRate.toFixed(2)),
    affixes,
  };
}
