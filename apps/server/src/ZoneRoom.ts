import type { WebSocket } from 'ws';
import type { AssetRegistry, MonsterAsset, ZoneDef } from '@final-quest/schemas';
import {
  ACTION_SKILLS,
  calculateSkillDamage,
  isPointInHitbox,
  rollLootDrop,
  type NetLootEntity,
  type NetMonsterState,
  type NetPlayerState,
  type ServerMessage,
  type SkillId,
  type SupportGemId,
} from '@final-quest/shared';

interface ConnectedPlayer {
  socket: WebSocket;
  state: NetPlayerState;
  dodgeUntil: number;
  parryUntil: number;
  cooldowns: Record<string, number>;
}

interface ActiveMonster {
  state: NetMonsterState;
  def: MonsterAsset;
  spawnX: number;
  spawnZ: number;
  patrolRadius: number;
  attackCooldownUntil: number;
  respawnAt: number;
  telegraphEndsAt: number;
  telegraphX: number;
  telegraphZ: number;
  telegraphRadius: number;
}

export class ZoneRoom {
  readonly zone: ZoneDef;
  private players = new Map<string, ConnectedPlayer>();
  private monsters = new Map<string, ActiveMonster>();
  private loots = new Map<string, NetLootEntity>();
  private monsterCatalog: Map<string, MonsterAsset>;

  constructor(zone: ZoneDef, assets: AssetRegistry) {
    this.zone = zone;
    this.monsterCatalog = new Map(assets.monsters.map((m) => [m.id, m]));
    this.spawnInitialMonsters();
  }

  private spawnInitialMonsters() {
    for (const sp of this.zone.spawns) {
      if (sp.entityType !== 'monster' && sp.entityType !== 'boss') continue;
      const def = this.monsterCatalog.get(sp.assetId);
      if (!def) continue;
      this.monsters.set(sp.id, {
        state: {
          id: sp.id,
          assetId: def.id,
          name: def.name,
          tier: def.tier,
          x: sp.position[0],
          y: sp.position[1],
          z: sp.position[2],
          yaw: sp.rotationY,
          hp: def.maxHp,
          maxHp: def.maxHp,
          phase: 1,
          anim: 'idle',
          alive: true,
        },
        def,
        spawnX: sp.position[0],
        spawnZ: sp.position[2],
        patrolRadius: sp.patrolRadius,
        attackCooldownUntil: 0,
        respawnAt: 0,
        telegraphEndsAt: 0,
        telegraphX: 0,
        telegraphZ: 0,
        telegraphRadius: 0,
      });
    }
  }

  addPlayer(
    id: string,
    socket: WebSocket,
    name: string,
    characterAssetId: string,
    spawnOverride?: [number, number, number]
  ) {
    const spawn = spawnOverride ?? this.zone.playerSpawn;
    this.players.set(id, {
      socket,
      state: {
        id,
        name,
        characterAssetId,
        zoneId: this.zone.id,
        x: spawn[0],
        y: spawn[1],
        z: spawn[2],
        yaw: 0,
        hp: 250,
        maxHp: 250,
        mana: 120,
        maxMana: 120,
        anim: 'idle',
        dodging: false,
        parrying: false,
        equippedIds: ['eq_greatsword_dawn'],
      },
      dodgeUntil: 0,
      parryUntil: 0,
      cooldowns: {},
    });
  }

  removePlayer(id: string) {
    this.players.delete(id);
  }

  get playerCount(): number {
    return this.players.size;
  }

  updatePlayerMove(id: string, x: number, y: number, z: number, yaw: number, anim: string) {
    const p = this.players.get(id);
    if (!p) return;
    const halfX = this.zone.bounds[0] * 0.5;
    const halfZ = this.zone.bounds[1] * 0.5;
    p.state.x = Math.max(-halfX, Math.min(halfX, x));
    p.state.y = y;
    p.state.z = Math.max(-halfZ, Math.min(halfZ, z));
    p.state.yaw = yaw;
    p.state.anim = anim;
  }

  handleDodge(id: string, yaw: number, now: number) {
    const p = this.players.get(id);
    if (!p) return;
    p.dodgeUntil = now + 450;
    p.state.dodging = true;
    p.state.yaw = yaw;
    p.state.anim = 'dodge';
  }

  handleParry(id: string, now: number) {
    const p = this.players.get(id);
    if (!p) return;
    p.parryUntil = now + 500;
    p.state.parrying = true;
    p.state.anim = 'parry';
  }

  handleCastSkill(
    id: string,
    skillId: SkillId,
    yaw: number,
    supportGems: SupportGemId[],
    now: number,
    targetX?: number,
    targetZ?: number
  ) {
    const p = this.players.get(id);
    const skill = ACTION_SKILLS[skillId];
    if (!p || !skill) return;

    const readyAt = p.cooldowns[skillId] ?? 0;
    if (now < readyAt || p.state.mana < skill.manaCost) return;

    p.cooldowns[skillId] = now + skill.cooldownMs;
    p.state.mana = Math.max(0, p.state.mana - skill.manaCost);
    p.state.yaw = yaw;
    p.state.anim = skill.animName;

    const originX = skill.hitboxShape === 'ground_aoe' && targetX !== undefined ? targetX : p.state.x;
    const originZ = skill.hitboxShape === 'ground_aoe' && targetZ !== undefined ? targetZ : p.state.z;

    for (const mob of this.monsters.values()) {
      if (!mob.state.alive) continue;
      const calc = calculateSkillDamage(skill, 38, 34, 0.2, supportGems);
      const hit =
        skill.hitboxShape === 'projectile'
          ? isPointInHitbox({
              originX: p.state.x,
              originZ: p.state.z,
              facingYaw: yaw,
              targetX: mob.state.x,
              targetZ: mob.state.z,
              radius: skill.range,
              angleDeg: Math.min(70, skill.angleDeg * calc.projectileCount),
              shape: 'cone',
            })
          : isPointInHitbox({
              originX,
              originZ,
              facingYaw: yaw,
              targetX: mob.state.x,
              targetZ: mob.state.z,
              radius: calc.effectiveRadius,
              angleDeg: skill.angleDeg,
              shape: skill.hitboxShape === 'cone' ? 'cone' : 'sphere',
            });

      if (!hit) continue;

      mob.state.hp = Math.max(0, mob.state.hp - calc.damage);
      mob.state.anim = 'hit';
      if (calc.leechHeal > 0) {
        p.state.hp = Math.min(p.state.maxHp, p.state.hp + calc.leechHeal);
      }

      this.broadcast({
        type: 'combat_event',
        attackerId: p.state.id,
        targetId: mob.state.id,
        skillId,
        vfxId: skill.vfxId,
        damage: calc.damage,
        isCrit: calc.isCrit,
        x: mob.state.x,
        y: mob.state.y + 1.4,
        z: mob.state.z,
      });

      this.checkBossPhase(mob);

      if (mob.state.hp <= 0) {
        mob.state.alive = false;
        mob.state.anim = 'death';
        mob.respawnAt = now + (mob.def.tier === 'boss' ? 25000 : 12000);
        const item = rollLootDrop(mob.def.tier);
        this.loots.set(item.instanceId, {
          id: item.instanceId,
          x: mob.state.x + (Math.random() - 0.5) * 1.4,
          y: 0.2,
          z: mob.state.z + (Math.random() - 0.5) * 1.4,
          item,
        });
      }
    }
  }

  private checkBossPhase(mob: ActiveMonster) {
    if (mob.def.phases.length === 0) return;
    const hpRatio = mob.state.hp / mob.state.maxHp;
    let nextPhase = mob.def.phases[0];
    for (const ph of mob.def.phases) {
      if (hpRatio <= ph.hpThreshold) {
        nextPhase = ph;
      }
    }
    if (nextPhase && nextPhase.phase > mob.state.phase) {
      mob.state.phase = nextPhase.phase;
      this.broadcast({
        type: 'boss_phase',
        bossId: mob.state.id,
        phase: nextPhase.phase,
        phaseName: nextPhase.name,
        auraColor: nextPhase.auraColor,
      });
    }
  }

  handlePickupLoot(playerId: string, lootId: string) {
    const loot = this.loots.get(lootId);
    const p = this.players.get(playerId);
    if (!loot || !p) return;
    this.loots.delete(lootId);
    if (!p.state.equippedIds.includes(loot.item.equipmentId)) {
      p.state.equippedIds.push(loot.item.equipmentId);
    }
    this.broadcast({
      type: 'loot_claimed',
      playerId,
      item: loot.item,
    });
  }

  broadcastChat(sender: string, text: string) {
    this.broadcast({
      type: 'chat_broadcast',
      sender,
      text: text.slice(0, 240),
      timestamp: Date.now(),
    });
  }

  tick(dtSec: number, now: number) {
    if (this.players.size === 0) return;

    for (const p of this.players.values()) {
      p.state.dodging = now < p.dodgeUntil;
      p.state.parrying = now < p.parryUntil;
      p.state.mana = Math.min(p.state.maxMana, p.state.mana + dtSec * 8);
      if (p.state.hp <= 0) {
        p.state.hp = p.state.maxHp;
        p.state.x = this.zone.playerSpawn[0];
        p.state.z = this.zone.playerSpawn[2];
      }
    }

    for (const mob of this.monsters.values()) {
      if (!mob.state.alive) {
        if (now >= mob.respawnAt) {
          mob.state.alive = true;
          mob.state.hp = mob.state.maxHp;
          mob.state.phase = 1;
          mob.state.x = mob.spawnX;
          mob.state.z = mob.spawnZ;
          mob.state.anim = 'idle';
          mob.state.telegraph = undefined;
        }
        continue;
      }

      if (mob.telegraphEndsAt > 0) {
        const rem = mob.telegraphEndsAt - now;
        if (rem > 0) {
          mob.state.telegraph = {
            x: mob.telegraphX,
            z: mob.telegraphZ,
            radius: mob.telegraphRadius,
            remainingMs: rem,
          };
          continue;
        }
        mob.telegraphEndsAt = 0;
        mob.state.telegraph = undefined;
        for (const p of this.players.values()) {
          const d = Math.hypot(p.state.x - mob.telegraphX, p.state.z - mob.telegraphZ);
          if (d <= mob.telegraphRadius && !p.state.dodging) {
            const dmg = p.state.parrying ? Math.round(mob.def.attack * 0.25) : mob.def.attack;
            p.state.hp = Math.max(0, p.state.hp - dmg);
            this.broadcast({
              type: 'combat_event',
              attackerId: mob.state.id,
              targetId: p.state.id,
              skillId: 'boss_void_slam',
              vfxId: 'vfx_boss_void_slam',
              damage: dmg,
              isCrit: false,
              x: p.state.x,
              y: p.state.y + 1.2,
              z: p.state.z,
            });
          }
        }
        continue;
      }

      let nearest: ConnectedPlayer | null = null;
      let nearestDist = Infinity;
      for (const p of this.players.values()) {
        const d = Math.hypot(p.state.x - mob.state.x, p.state.z - mob.state.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = p;
        }
      }

      if (nearest && nearestDist <= mob.def.aggroRange) {
        const dx = nearest.state.x - mob.state.x;
        const dz = nearest.state.z - mob.state.z;
        mob.state.yaw = Math.atan2(dx, dz);

        if (nearestDist > mob.def.attackRange) {
          const speedMult = mob.def.phases[mob.state.phase - 1]?.speedMultiplier ?? 1;
          const step = mob.def.moveSpeed * speedMult * dtSec;
          mob.state.x += (dx / nearestDist) * step;
          mob.state.z += (dz / nearestDist) * step;
          mob.state.anim = 'run';
        } else if (now >= mob.attackCooldownUntil) {
          mob.attackCooldownUntil = now + (mob.def.tier === 'boss' ? 3000 : 1800);
          if (mob.def.tier === 'boss') {
            mob.telegraphEndsAt = now + 1350;
            mob.telegraphX = nearest.state.x;
            mob.telegraphZ = nearest.state.z;
            mob.telegraphRadius = 5.5 + mob.state.phase * 0.8;
            mob.state.anim = 'boss_slam';
          } else {
            mob.state.anim = 'combo1';
            if (!nearest.state.dodging) {
              const dmg = nearest.state.parrying ? Math.round(mob.def.attack * 0.2) : mob.def.attack;
              nearest.state.hp = Math.max(0, nearest.state.hp - dmg);
              this.broadcast({
                type: 'combat_event',
                attackerId: mob.state.id,
                targetId: nearest.state.id,
                skillId: 'mob_melee',
                vfxId: 'vfx_flame_slash',
                damage: dmg,
                isCrit: false,
                x: nearest.state.x,
                y: nearest.state.y + 1.2,
                z: nearest.state.z,
              });
            }
          }
        }
      } else {
        mob.state.anim = 'idle';
      }
    }

    this.broadcast({
      type: 'snapshot',
      zoneId: this.zone.id,
      serverTime: now,
      players: Array.from(this.players.values()).map((p) => p.state),
      monsters: Array.from(this.monsters.values()).map((m) => m.state),
      loots: Array.from(this.loots.values()),
    });
  }

  broadcast(msg: ServerMessage) {
    const payload = JSON.stringify(msg);
    for (const p of this.players.values()) {
      if (p.socket.readyState === 1) {
        p.socket.send(payload);
      }
    }
  }
}
