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
  { label: '狂怒的', attack: 16, critRate: 0.06 },
  { label: '血月之', attack: 18, defense: 8 },
  { label: '先祖的', attack: 14, spellPower: 10, critRate: 0.05 },
  { label: '泰坦的', defense: 16, attack: 8 },
  { label: '流星的', attack: 12, critRate: 0.08 },
];

const SUFFIXES: LootAffix[] = [
  { label: '之斩首', attack: 16, critRate: 0.06 },
  { label: '之嗜血', attack: 14, defense: 6 },
  { label: '之壁垒', defense: 18 },
  { label: '之狂潮', critRate: 0.09, attack: 8 },
];

const BASE_TEMPLATES: Array<{
  equipmentId: string;
  baseName: string;
  slot: LootItem['slot'];
  attack: number;
  spellPower: number;
  defense: number;
}> = [
  { equipmentId: 'eq_greataxe_bloodfang', baseName: '血牙狂怒巨斧', slot: 'weapon_main', attack: 34, spellPower: 4, defense: 4 },
  { equipmentId: 'eq_horned_helm_fury', baseName: '不朽狂战角盔', slot: 'helmet', attack: 12, spellPower: 4, defense: 22 },
  { equipmentId: 'eq_greatsword_dawn', baseName: '晨曦巨剑', slot: 'weapon_main', attack: 28, spellPower: 4, defense: 2 },
  { equipmentId: 'eq_twin_blades_meteor', baseName: '流星双刃', slot: 'weapon_main', attack: 24, spellPower: 8, defense: 0 },
  { equipmentId: 'eq_staff_obsidian', baseName: '黑曜法杖', slot: 'weapon_main', attack: 8, spellPower: 32, defense: 0 },
  { equipmentId: 'eq_shield_bastion', baseName: '圣盾壁垒', slot: 'shield', attack: 4, spellPower: 4, defense: 26 },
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
    rarity = r > 0.3 ? 'legendary' : 'epic';
  } else if (tier === 'elite') {
    rarity = r > 0.75 ? 'legendary' : r > 0.4 ? 'epic' : 'rare';
  } else {
    rarity = r > 0.9 ? 'epic' : r > 0.62 ? 'rare' : r > 0.28 ? 'magic' : 'common';
  }

  const tpl = BASE_TEMPLATES[Math.floor(rng() * BASE_TEMPLATES.length)] ?? BASE_TEMPLATES[0];
  const affixes: LootAffix[] = [];
  const rarityMult =
    rarity === 'legendary' ? 1.75 : rarity === 'epic' ? 1.45 : rarity === 'rare' ? 1.22 : rarity === 'magic' ? 1.1 : 1.0;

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
  let critRate = rarity === 'legendary' ? 0.14 : rarity === 'epic' ? 0.08 : 0.03;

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
