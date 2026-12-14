export type SkillId =
  | 'combo_1'
  | 'combo_2'
  | 'combo_3'
  | 'whirlwind'
  | 'fireball'
  | 'frost_nova'
  | 'meteor_strike'
  | 'barb_cleave'
  | 'barb_bash'
  | 'barb_rend'
  | 'barb_whirlwind'
  | 'barb_leap_slam'
  | 'barb_seismic_slam'
  | 'barb_hammer_ancients'
  | 'barb_ancient_spear'
  | 'barb_earthquake'
  | 'barb_wrath_berserker';

export type SupportGemId = 'multi_proj' | 'increased_aoe' | 'chain_lightning' | 'life_leech';

export interface SupportGemDef {
  id: SupportGemId;
  name: string;
  description: string;
  projectileDelta?: number;
  radiusMultiplier?: number;
  damageMultiplier?: number;
  leechRatio?: number;
}

export interface ActionSkillDef {
  id: SkillId;
  name: string;
  hotkey: string;
  style: 'meteor_melee' | 'wow_spell' | 'poe_arpg';
  vfxId: string;
  animName: string;
  cooldownMs: number;
  manaCost: number;
  windupMs: number;
  activeMs: number;
  recoveryMs: number;
  baseDamage: number;
  range: number;
  radius: number;
  angleDeg: number;
  hitboxShape: 'cone' | 'sphere' | 'projectile' | 'ground_aoe' | 'self_buff';
  projectileCount?: number;
  projectileSpeed?: number;
  leapDistance?: number;
  buffDurationMs?: number;
  hitstopMs: number;
  cameraShake: number;
}

export const BARBARIAN_COMBO_IDS: SkillId[] = ['barb_cleave', 'barb_bash', 'barb_rend'];

export const BARBARIAN_HOTBAR_IDS: SkillId[] = [
  'barb_whirlwind',
  'barb_leap_slam',
  'barb_seismic_slam',
  'barb_hammer_ancients',
  'barb_ancient_spear',
  'barb_earthquake',
  'barb_wrath_berserker',
];

export const BARBARIAN_ALL_SKILLS: SkillId[] = [...BARBARIAN_COMBO_IDS, ...BARBARIAN_HOTBAR_IDS];

export const SUPPORT_GEMS: Record<SupportGemId, SupportGemDef> = {
  multi_proj: {
    id: 'multi_proj',
    name: '多重投射 (Multiple Projectiles)',
    description: '投射物数量 +2，单发伤害 0.85x',
    projectileDelta: 2,
    damageMultiplier: 0.85,
  },
  increased_aoe: {
    id: 'increased_aoe',
    name: '范围扩大 (Increased AoE)',
    description: '技能判定半径 +35%',
    radiusMultiplier: 1.35,
  },
  chain_lightning: {
    id: 'chain_lightning',
    name: '狂暴增幅 (Fury Surge)',
    description: '最终伤害 +25%',
    damageMultiplier: 1.25,
  },
  life_leech: {
    id: 'life_leech',
    name: '生命偷取 (Life Leech)',
    description: '造成伤害的 12% 转化为生命恢复',
    leechRatio: 0.12,
  },
};

export const ACTION_SKILLS: Record<SkillId, ActionSkillDef> = {
  // === 野蛮人 10 大专属技能 (Barbarian 10-Skill Kit) ===
  barb_cleave: {
    id: 'barb_cleave',
    name: '顺劈斩 (Cleave)',
    hotkey: 'LMB·1',
    style: 'meteor_melee',
    vfxId: 'vfx_barb_cleave',
    animName: 'combo1',
    cooldownMs: 300,
    manaCost: 0,
    windupMs: 85,
    activeMs: 140,
    recoveryMs: 150,
    baseDamage: 38,
    range: 3.8,
    radius: 3.8,
    angleDeg: 145,
    hitboxShape: 'cone',
    hitstopMs: 45,
    cameraShake: 0.2,
  },
  barb_bash: {
    id: 'barb_bash',
    name: '重击震荡 (Furious Bash)',
    hotkey: 'LMB·2',
    style: 'meteor_melee',
    vfxId: 'vfx_barb_bash',
    animName: 'combo2',
    cooldownMs: 340,
    manaCost: 0,
    windupMs: 95,
    activeMs: 160,
    recoveryMs: 170,
    baseDamage: 52,
    range: 3.6,
    radius: 3.6,
    angleDeg: 110,
    hitboxShape: 'cone',
    hitstopMs: 65,
    cameraShake: 0.32,
  },
  barb_rend: {
    id: 'barb_rend',
    name: '撕裂血斩 (Blood Rend)',
    hotkey: 'LMB·3',
    style: 'meteor_melee',
    vfxId: 'vfx_barb_rend',
    animName: 'combo3',
    cooldownMs: 480,
    manaCost: 0,
    windupMs: 120,
    activeMs: 190,
    recoveryMs: 220,
    baseDamage: 74,
    range: 4.5,
    radius: 4.5,
    angleDeg: 360,
    hitboxShape: 'sphere',
    hitstopMs: 75,
    cameraShake: 0.38,
  },
  barb_whirlwind: {
    id: 'barb_whirlwind',
    name: '狂怒旋风斩 (Whirlwind)',
    hotkey: '1',
    style: 'poe_arpg',
    vfxId: 'vfx_barb_whirlwind',
    animName: 'combo3',
    cooldownMs: 2600,
    manaCost: 14,
    windupMs: 60,
    activeMs: 520,
    recoveryMs: 160,
    baseDamage: 88,
    range: 4.8,
    radius: 4.8,
    angleDeg: 360,
    hitboxShape: 'sphere',
    hitstopMs: 45,
    cameraShake: 0.3,
  },
  barb_leap_slam: {
    id: 'barb_leap_slam',
    name: '英勇跃击 (Leap Slam)',
    hotkey: '2',
    style: 'poe_arpg',
    vfxId: 'vfx_barb_leap_slam',
    animName: 'boss_slam',
    cooldownMs: 4000,
    manaCost: 16,
    windupMs: 140,
    activeMs: 240,
    recoveryMs: 180,
    baseDamage: 96,
    range: 9.0,
    radius: 4.6,
    angleDeg: 360,
    hitboxShape: 'sphere',
    leapDistance: 7.5,
    hitstopMs: 70,
    cameraShake: 0.48,
  },
  barb_seismic_slam: {
    id: 'barb_seismic_slam',
    name: '裂地猛击 (Seismic Slam)',
    hotkey: '3',
    style: 'poe_arpg',
    vfxId: 'vfx_barb_seismic_slam',
    animName: 'boss_slam',
    cooldownMs: 3600,
    manaCost: 18,
    windupMs: 140,
    activeMs: 200,
    recoveryMs: 210,
    baseDamage: 108,
    range: 9.5,
    radius: 9.5,
    angleDeg: 65,
    hitboxShape: 'cone',
    hitstopMs: 65,
    cameraShake: 0.45,
  },
  barb_hammer_ancients: {
    id: 'barb_hammer_ancients',
    name: '先祖之锤 (Hammer of Ancients)',
    hotkey: '4',
    style: 'meteor_melee',
    vfxId: 'vfx_barb_hota',
    animName: 'boss_slam',
    cooldownMs: 4800,
    manaCost: 24,
    windupMs: 160,
    activeMs: 200,
    recoveryMs: 220,
    baseDamage: 148,
    range: 5.0,
    radius: 4.2,
    angleDeg: 140,
    hitboxShape: 'cone',
    hitstopMs: 90,
    cameraShake: 0.58,
  },
  barb_ancient_spear: {
    id: 'barb_ancient_spear',
    name: '上古之矛 (Ancient Spear)',
    hotkey: '5',
    style: 'poe_arpg',
    vfxId: 'vfx_barb_spear',
    animName: 'cast',
    cooldownMs: 2200,
    manaCost: 12,
    windupMs: 100,
    activeMs: 140,
    recoveryMs: 140,
    baseDamage: 78,
    range: 24,
    radius: 1.8,
    angleDeg: 24,
    hitboxShape: 'projectile',
    projectileCount: 1,
    projectileSpeed: 28,
    hitstopMs: 35,
    cameraShake: 0.2,
  },
  barb_earthquake: {
    id: 'barb_earthquake',
    name: '山崩地裂 (Earthquake)',
    hotkey: '6',
    style: 'wow_spell',
    vfxId: 'vfx_barb_earthquake',
    animName: 'boss_slam',
    cooldownMs: 8500,
    manaCost: 34,
    windupMs: 220,
    activeMs: 360,
    recoveryMs: 240,
    baseDamage: 185,
    range: 14,
    radius: 7.2,
    angleDeg: 360,
    hitboxShape: 'ground_aoe',
    hitstopMs: 95,
    cameraShake: 0.7,
  },
  barb_wrath_berserker: {
    id: 'barb_wrath_berserker',
    name: '狂战之怒 (Wrath of Berserker)',
    hotkey: 'R',
    style: 'wow_spell',
    vfxId: 'vfx_barb_wrath',
    animName: 'cast',
    cooldownMs: 14000,
    manaCost: 28,
    windupMs: 120,
    activeMs: 240,
    recoveryMs: 140,
    baseDamage: 65,
    range: 6.5,
    radius: 6.5,
    angleDeg: 360,
    hitboxShape: 'self_buff',
    buffDurationMs: 10000,
    hitstopMs: 60,
    cameraShake: 0.5,
  },

  // === 通用基础技能 ===
  combo_1: {
    id: 'combo_1',
    name: '流云斩·一段',
    hotkey: 'LMB',
    style: 'meteor_melee',
    vfxId: 'vfx_flame_slash',
    animName: 'combo1',
    cooldownMs: 320,
    manaCost: 0,
    windupMs: 90,
    activeMs: 140,
    recoveryMs: 160,
    baseDamage: 28,
    range: 3.2,
    radius: 3.2,
    angleDeg: 115,
    hitboxShape: 'cone',
    hitstopMs: 40,
    cameraShake: 0.16,
  },
  combo_2: {
    id: 'combo_2',
    name: '回风斩·二段',
    hotkey: 'LMB',
    style: 'meteor_melee',
    vfxId: 'vfx_twin_trail',
    animName: 'combo2',
    cooldownMs: 340,
    manaCost: 0,
    windupMs: 85,
    activeMs: 150,
    recoveryMs: 170,
    baseDamage: 36,
    range: 3.4,
    radius: 3.4,
    angleDeg: 135,
    hitboxShape: 'cone',
    hitstopMs: 50,
    cameraShake: 0.22,
  },
  combo_3: {
    id: 'combo_3',
    name: '破军重劈·三段',
    hotkey: 'LMB',
    style: 'meteor_melee',
    vfxId: 'vfx_flame_slash',
    animName: 'combo3',
    cooldownMs: 520,
    manaCost: 0,
    windupMs: 140,
    activeMs: 180,
    recoveryMs: 240,
    baseDamage: 58,
    range: 4.0,
    radius: 4.0,
    angleDeg: 160,
    hitboxShape: 'cone',
    hitstopMs: 75,
    cameraShake: 0.35,
  },
  whirlwind: {
    id: 'whirlwind',
    name: '旋风破 (Whirlwind)',
    hotkey: '1',
    style: 'poe_arpg',
    vfxId: 'vfx_twin_trail',
    animName: 'combo3',
    cooldownMs: 3200,
    manaCost: 15,
    windupMs: 80,
    activeMs: 420,
    recoveryMs: 180,
    baseDamage: 68,
    range: 4.2,
    radius: 4.2,
    angleDeg: 360,
    hitboxShape: 'sphere',
    hitstopMs: 45,
    cameraShake: 0.28,
  },
  fireball: {
    id: 'fireball',
    name: '烈焰火球 (Fireball)',
    hotkey: '2',
    style: 'poe_arpg',
    vfxId: 'vfx_fireball',
    animName: 'cast',
    cooldownMs: 1400,
    manaCost: 12,
    windupMs: 120,
    activeMs: 120,
    recoveryMs: 160,
    baseDamage: 52,
    range: 24,
    radius: 1.5,
    angleDeg: 25,
    hitboxShape: 'projectile',
    projectileCount: 1,
    projectileSpeed: 24,
    hitstopMs: 25,
    cameraShake: 0.14,
  },
  frost_nova: {
    id: 'frost_nova',
    name: '冰霜新星 (Frost Nova)',
    hotkey: '3',
    style: 'wow_spell',
    vfxId: 'vfx_arcane_nova',
    animName: 'cast',
    cooldownMs: 5000,
    manaCost: 22,
    windupMs: 140,
    activeMs: 220,
    recoveryMs: 200,
    baseDamage: 74,
    range: 6.0,
    radius: 6.0,
    angleDeg: 360,
    hitboxShape: 'sphere',
    hitstopMs: 55,
    cameraShake: 0.3,
  },
  meteor_strike: {
    id: 'meteor_strike',
    name: '天火陨落 (Meteor Strike)',
    hotkey: '4',
    style: 'wow_spell',
    vfxId: 'vfx_meteor_impact',
    animName: 'cast',
    cooldownMs: 8000,
    manaCost: 35,
    windupMs: 450,
    activeMs: 260,
    recoveryMs: 250,
    baseDamage: 145,
    range: 20,
    radius: 4.8,
    angleDeg: 360,
    hitboxShape: 'ground_aoe',
    hitstopMs: 85,
    cameraShake: 0.55,
  },
};

export interface HitCheckInput {
  originX: number;
  originZ: number;
  facingYaw: number;
  targetX: number;
  targetZ: number;
  radius: number;
  angleDeg: number;
  shape: 'cone' | 'sphere';
}

export function isPointInHitbox(input: HitCheckInput): boolean {
  const dx = input.targetX - input.originX;
  const dz = input.targetZ - input.originZ;
  const distSq = dx * dx + dz * dz;
  if (distSq > input.radius * input.radius) return false;
  if (input.shape === 'sphere' || input.angleDeg >= 360) return true;
  if (distSq < 0.0001) return true;

  const forwardX = Math.sin(input.facingYaw);
  const forwardZ = Math.cos(input.facingYaw);
  const dist = Math.sqrt(distSq);
  const dot = (dx / dist) * forwardX + (dz / dist) * forwardZ;
  const halfAngleRad = ((input.angleDeg * 0.5) * Math.PI) / 180;
  return dot >= Math.cos(halfAngleRad);
}

export interface DamageCalcResult {
  damage: number;
  isCrit: boolean;
  leechHeal: number;
  effectiveRadius: number;
  projectileCount: number;
}

export function calculateSkillDamage(
  skill: ActionSkillDef,
  attackPower: number,
  spellPower: number,
  critRate: number,
  supportGems: SupportGemId[],
  rng: () => number = Math.random,
  damageBonusMultiplier = 1.0
): DamageCalcResult {
  let dmgMult = damageBonusMultiplier;
  let radiusMult = 1;
  let projCount = skill.projectileCount ?? 1;
  let leechRatio = 0;

  for (const gemId of supportGems) {
    const gem = SUPPORT_GEMS[gemId];
    if (!gem) continue;
    if (gem.damageMultiplier) dmgMult *= gem.damageMultiplier;
    if (gem.radiusMultiplier) radiusMult *= gem.radiusMultiplier;
    if (gem.projectileDelta) projCount += gem.projectileDelta;
    if (gem.leechRatio) leechRatio += gem.leechRatio;
  }

  const statBonus = skill.style === 'meteor_melee' ? attackPower * 1.15 : spellPower * 1.25 + attackPower * 0.35;
  const isCrit = rng() < Math.min(0.85, critRate);
  const critMult = isCrit ? 1.75 : 1.0;
  const variance = 0.92 + rng() * 0.16;
  const damage = Math.max(1, Math.round((skill.baseDamage + statBonus) * dmgMult * critMult * variance));
  const leechHeal = Math.round(damage * leechRatio);

  return {
    damage,
    isCrit,
    leechHeal,
    effectiveRadius: Number((skill.radius * radiusMult).toFixed(2)),
    projectileCount: projCount,
  };
}
