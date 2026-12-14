export type SkillId =
  | 'combo_1'
  | 'combo_2'
  | 'combo_3'
  | 'whirlwind'
  | 'fireball'
  | 'frost_nova'
  | 'meteor_strike';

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
  hitboxShape: 'cone' | 'sphere' | 'projectile' | 'ground_aoe';
  projectileCount?: number;
  projectileSpeed?: number;
  hitstopMs: number;
  cameraShake: number;
}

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
  rng: () => number = Math.random
): DamageCalcResult {
  let dmgMult = 1;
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
