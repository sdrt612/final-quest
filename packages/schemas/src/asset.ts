import { z } from 'zod';
import { Vec3Schema } from './world.js';

export const AssetSourceSchema = z.enum(['opensource', 'ai-generated', 'procedural']);

export const SocketNameSchema = z.enum([
  'hand_r',
  'hand_l',
  'head',
  'spine_back',
  'shoulder_l',
  'shoulder_r',
]);

export const TransformSchema = z.object({
  position: Vec3Schema.default([0, 0, 0]),
  rotation: Vec3Schema.default([0, 0, 0]),
  scale: Vec3Schema.default([1, 1, 1]),
});

export const CharacterAssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(['barbarian', 'vanguard', 'arcanist', 'shadow_blade', 'npc']),
  source: AssetSourceSchema,
  license: z.string().default('CC0'),
  modelUrl: z.string().optional(),
  localModelPath: z.string().optional(),
  height: z.number().positive().default(1.8),
  primaryColor: z.string(),
  secondaryColor: z.string(),
  accentColor: z.string(),
  defaultEquipment: z.array(z.string()).default([]),
  animations: z.array(z.string()).default([
    'idle',
    'run',
    'combo1',
    'combo2',
    'combo3',
    'cast',
    'dodge',
    'parry',
    'hit',
    'death',
  ]),
});

export const EquipmentAssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  slot: z.enum(['weapon_main', 'weapon_off', 'helmet', 'shield', 'pauldron']),
  socket: SocketNameSchema,
  weaponStyle: z.enum(['greataxe', 'greatsword', 'twin_blades', 'staff', 'shield', 'armor']).default('greatsword'),
  source: AssetSourceSchema,
  license: z.string().default('CC0'),
  modelUrl: z.string().optional(),
  localModelPath: z.string().optional(),
  primaryColor: z.string(),
  glowColor: z.string().optional(),
  rarity: z.enum(['common', 'magic', 'rare', 'epic', 'legendary']).default('rare'),
  stats: z.object({
    attack: z.number().default(0),
    spellPower: z.number().default(0),
    defense: z.number().default(0),
    critRate: z.number().default(0),
  }),
  socketTransform: TransformSchema.default({
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  }),
});

export const VfxAssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum([
    'slash_trail',
    'projectile',
    'aoe_nova',
    'meteor_strike',
    'telegraph_ring',
    'buff_aura',
    'ground_fissure',
    'hammer_smash',
    'chain_spear',
    'rage_burst',
    'leap_impact',
  ]),
  source: AssetSourceSchema,
  primaryColor: z.string(),
  secondaryColor: z.string(),
  durationMs: z.number().positive().default(700),
  radius: z.number().positive().default(2.5),
  particleCount: z.number().int().positive().default(48),
  hitstopMs: z.number().min(0).default(50),
  cameraShake: z.number().min(0).max(1).default(0.25),
  hitboxShape: z.enum(['cone', 'sphere', 'capsule', 'line']).default('cone'),
  hitboxAngleDeg: z.number().min(10).max(360).default(120),
});

export const BossPhaseSchema = z.object({
  phase: z.number().int().positive(),
  name: z.string(),
  hpThreshold: z.number().min(0).max(1),
  auraColor: z.string(),
  speedMultiplier: z.number().positive().default(1),
  skills: z.array(z.string()),
});

export const MonsterAssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: z.enum(['normal', 'elite', 'boss']),
  archetype: z.enum([
    'goblin',
    'skeleton',
    'golem',
    'warden_boss',
    'butcher_boss',
    'spider_queen_boss',
    'lich_boss',
    'forge_golem_boss',
    'crimson_lord_boss',
  ]),
  source: AssetSourceSchema,
  license: z.string().default('CC0'),
  modelUrl: z.string().optional(),
  localModelPath: z.string().optional(),
  height: z.number().positive().default(1.7),
  maxHp: z.number().positive(),
  attack: z.number().positive(),
  moveSpeed: z.number().positive(),
  aggroRange: z.number().positive().default(14),
  attackRange: z.number().positive().default(2.4),
  primaryColor: z.string(),
  accentColor: z.string(),
  vfxIds: z.array(z.string()).default([]),
  phases: z.array(BossPhaseSchema).default([]),
});

export const AssetRegistrySchema = z.object({
  version: z.string().default('1.0.1'),
  characters: z.array(CharacterAssetSchema),
  equipment: z.array(EquipmentAssetSchema),
  vfx: z.array(VfxAssetSchema),
  monsters: z.array(MonsterAssetSchema),
});

export type AssetSource = z.infer<typeof AssetSourceSchema>;
export type SocketName = z.infer<typeof SocketNameSchema>;
export type CharacterAsset = z.infer<typeof CharacterAssetSchema>;
export type EquipmentAsset = z.infer<typeof EquipmentAssetSchema>;
export type VfxAsset = z.infer<typeof VfxAssetSchema>;
export type BossPhase = z.infer<typeof BossPhaseSchema>;
export type MonsterAsset = z.infer<typeof MonsterAssetSchema>;
export type AssetRegistry = z.infer<typeof AssetRegistrySchema>;
