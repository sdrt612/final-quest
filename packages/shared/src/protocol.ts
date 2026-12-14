import type { SkillId, SupportGemId } from './combat.js';
import type { LootItem } from './loot.js';

export type CameraMode = 'FPP' | 'ACTION_TPS' | 'MMO_FREE' | 'ARPG_ISO';

export interface NetPlayerState {
  id: string;
  name: string;
  characterAssetId: string;
  zoneId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  anim: string;
  dodging: boolean;
  parrying: boolean;
  equippedIds: string[];
}

export interface NetMonsterState {
  id: string;
  assetId: string;
  name: string;
  tier: 'normal' | 'elite' | 'boss';
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  phase: number;
  anim: string;
  alive: boolean;
  telegraph?: {
    x: number;
    z: number;
    radius: number;
    remainingMs: number;
  };
}

export interface NetLootEntity {
  id: string;
  x: number;
  y: number;
  z: number;
  item: LootItem;
}

export type ClientMessage =
  | { type: 'join'; name: string; characterAssetId: string; zoneId: string }
  | { type: 'switch_zone'; zoneId: string; spawn?: [number, number, number] }
  | { type: 'move'; x: number; y: number; z: number; yaw: number; anim: string }
  | {
      type: 'cast_skill';
      skillId: SkillId;
      yaw: number;
      targetX?: number;
      targetZ?: number;
      supportGems: SupportGemId[];
    }
  | { type: 'dodge'; yaw: number }
  | { type: 'parry' }
  | { type: 'pickup_loot'; lootId: string }
  | { type: 'chat'; text: string };

export type ServerMessage =
  | { type: 'welcome'; playerId: string; zoneId: string; tickRate: number }
  | {
      type: 'snapshot';
      zoneId: string;
      serverTime: number;
      players: NetPlayerState[];
      monsters: NetMonsterState[];
      loots: NetLootEntity[];
    }
  | {
      type: 'combat_event';
      attackerId: string;
      targetId: string;
      skillId: string;
      vfxId: string;
      damage: number;
      isCrit: boolean;
      x: number;
      y: number;
      z: number;
    }
  | { type: 'boss_phase'; bossId: string; phase: number; phaseName: string; auraColor: string }
  | { type: 'loot_claimed'; playerId: string; item: LootItem }
  | { type: 'chat_broadcast'; sender: string; text: string; timestamp: number };
