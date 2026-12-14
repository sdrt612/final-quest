import { z } from 'zod';

export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const LightingPresetSchema = z.enum([
  'dawn',
  'day',
  'dusk',
  'night',
  'tavern',
  'cave_crystal',
  'dungeon_obsidian',
  'crimson_catacombs',
]);

export const PortalSchema = z.object({
  id: z.string(),
  label: z.string(),
  position: Vec3Schema,
  radius: z.number().positive(),
  targetZoneId: z.string(),
  targetSpawn: Vec3Schema,
  seamless: z.boolean().default(false),
});

export const SpawnPointSchema = z.object({
  id: z.string(),
  entityType: z.enum(['player', 'npc', 'monster', 'boss', 'loot_chest']),
  assetId: z.string(),
  position: Vec3Schema,
  rotationY: z.number().default(0),
  patrolRadius: z.number().min(0).default(0),
  questId: z.string().optional(),
});

export const PropPlacementSchema = z.object({
  id: z.string(),
  kind: z.enum([
    'tree',
    'rock',
    'crystal',
    'pillar',
    'torch',
    'table',
    'barrel',
    'anvil',
    'altar',
    'stalactite',
    'banner',
    'crate',
    'campfire',
    'cage',
    'brazier',
    'bookshelf',
    'throne',
    'bone_pile',
    'chain',
  ]),
  position: Vec3Schema,
  rotationY: z.number().default(0),
  scale: z.number().positive().default(1),
  color: z.string().optional(),
  emissive: z.string().optional(),
  collidable: z.boolean().default(true),
});

export const BuildingSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: Vec3Schema,
  size: Vec3Schema,
  rotationY: z.number().default(0),
  wallColor: z.string().default('#7c6d5c'),
  roofColor: z.string().default('#5a2d24'),
  enterable: z.boolean().default(true),
  doorSide: z.enum(['north', 'south', 'east', 'west']).default('south'),
  interiorZoneId: z.string().optional(),
  interiorProps: z.array(PropPlacementSchema).default([]),
});

export const DungeonRoomSchema = z.object({
  id: z.string(),
  kind: z.enum(['entry', 'corridor', 'hall', 'chamber', 'trap_room', 'boss_arena', 'cave_chamber']),
  position: Vec3Schema,
  size: Vec3Schema,
  connectors: z.array(z.enum(['north', 'south', 'east', 'west'])).default([]),
  floorColor: z.string().default('#2c2a35'),
  wallColor: z.string().default('#3f3b4d'),
  lightColor: z.string().default('#ff9248'),
  lightIntensity: z.number().default(2.2),
});

export const NavNodeSchema = z.object({
  id: z.string(),
  position: Vec3Schema,
  neighbors: z.array(z.string()),
});

export const ZoneSchema = z.object({
  id: z.string(),
  name: z.string(),
  zoneType: z.enum(['overworld', 'building_interior', 'cave', 'dungeon']),
  description: z.string(),
  source: z.enum(['opensource', 'ai-generated', 'procedural']).default('ai-generated'),
  lighting: LightingPresetSchema.default('day'),
  fogColor: z.string().default('#1b2434'),
  fogDensity: z.number().min(0).max(0.15).default(0.012),
  groundColor: z.string().default('#3a5937'),
  bounds: z.tuple([z.number(), z.number()]).default([120, 120]),
  terrainAmplitude: z.number().min(0).default(2.5),
  playerSpawn: Vec3Schema,
  buildings: z.array(BuildingSchema).default([]),
  rooms: z.array(DungeonRoomSchema).default([]),
  props: z.array(PropPlacementSchema).default([]),
  portals: z.array(PortalSchema).default([]),
  spawns: z.array(SpawnPointSchema).default([]),
  navMesh: z.array(NavNodeSchema).default([]),
});

export const WorldManifestSchema = z.object({
  version: z.string().default('1.0.1'),
  worldName: z.string(),
  defaultZoneId: z.string(),
  zones: z.array(ZoneSchema).min(1),
});

export type Vec3 = z.infer<typeof Vec3Schema>;
export type LightingPreset = z.infer<typeof LightingPresetSchema>;
export type PortalDef = z.infer<typeof PortalSchema>;
export type SpawnPointDef = z.infer<typeof SpawnPointSchema>;
export type PropPlacementDef = z.infer<typeof PropPlacementSchema>;
export type BuildingDef = z.infer<typeof BuildingSchema>;
export type DungeonRoomDef = z.infer<typeof DungeonRoomSchema>;
export type NavNodeDef = z.infer<typeof NavNodeSchema>;
export type ZoneDef = z.infer<typeof ZoneSchema>;
export type WorldManifest = z.infer<typeof WorldManifestSchema>;
