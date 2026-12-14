import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AssetRegistry, MonsterAsset, QuestGraph, WorldManifest } from '@final-quest/schemas';
import {
  ACTION_SKILLS,
  BARBARIAN_COMBO_IDS,
  BARBARIAN_HOTBAR_IDS,
  RARITY_COLORS,
  SUPPORT_GEMS,
  calculateSkillDamage,
  isPointInHitbox,
  rollLootDrop,
  type CameraMode,
  type LootItem,
  type SkillId,
  type SupportGemId,
} from '@final-quest/shared';
import { CoreEngine } from '../engine/CoreEngine';
import { buildZoneScene, type BuiltZoneResult } from '../engine/WorldBuilder';
import {
  applyProceduralAnim,
  attachEquipment,
  attachOpenSourceGlbToRig,
  buildCharacterRig,
  buildMonsterRig,
  type ArticulatedRig,
} from '../engine/ProceduralModels';
import { VfxSystem } from '../engine/VfxSystem';
import { CameraRig } from '../camera/CameraRig';
import { NetworkClient, type ConnectionStatus } from '../net/NetworkClient';

interface GameViewProps {
  world: WorldManifest;
  assets: AssetRegistry;
  quest: QuestGraph;
}

interface LocalMob {
  id: string;
  def: MonsterAsset;
  rig: ArticulatedRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  phase: number;
  alive: boolean;
  anim: string;
  attackCd: number;
  telegraphMesh?: THREE.Mesh;
  telegraphTimer: number;
  telegraphX: number;
  telegraphZ: number;
  telegraphRadius: number;
}

interface GroundLoot {
  id: string;
  item: LootItem;
  mesh: THREE.Group;
  x: number;
  z: number;
}

const CRIMSON_BOSSES = [
  { id: 'boss_flayer_butcher', label: '① 裂肉屠夫 (西翼刑讯室)' },
  { id: 'boss_plague_broodmother', label: '② 瘟疫蛛母 (西翼巢穴)' },
  { id: 'boss_blood_lich', label: '③ 血咒巫妖 (东翼禁书库)' },
  { id: 'boss_hellforge_titan', label: '④ 熔炉泰坦 (东翼炼狱炉)' },
  { id: 'boss_crimson_lord', label: '⑤ 猩红领主 (终极王座厅)' },
] as const;

export const GameView: React.FC<GameViewProps> = ({ world, assets, quest }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [zoneId, setZoneId] = useState(
    world.zones.some((z) => z.id === 'dungeon_crimson_catacombs') ? 'dungeon_crimson_catacombs' : world.defaultZoneId
  );
  const [cameraMode, setCameraMode] = useState<CameraMode>('MMO_FREE');
  const [charId, setCharId] = useState(assets.characters[0]?.id ?? 'char_barbarian');
  const [hp, setHp] = useState(340);
  const [maxHp] = useState(340);
  const [mana, setMana] = useState(140);
  const [maxMana] = useState(140);
  const [berserkLeft, setBerserkLeft] = useState(0);
  const [activeGems, setActiveGems] = useState<SupportGemId[]>(['increased_aoe', 'life_leech']);
  const [inventory, setInventory] = useState<LootItem[]>([]);
  const [combatLog, setCombatLog] = useState<string[]>([
    'v1.0.1 野蛮人登场！左键3段狂怒连招，1-6 + R 释放10大技能，Space 翻滚无敌帧，Q 格挡，F1-F4 切换视角。',
  ]);
  const [bossHud, setBossHud] = useState<{ name: string; hp: number; maxHp: number; phase: number } | null>(null);
  const [portalHint, setPortalHint] = useState<string | null>(null);
  const [netStatus, setNetStatus] = useState<ConnectionStatus>('offline');
  const [killedTargets, setKilledTargets] = useState<Record<string, number>>({});

  const engineRef = useRef<CoreEngine | null>(null);
  const builtRef = useRef<BuiltZoneResult | null>(null);
  const vfxRef = useRef<VfxSystem | null>(null);
  const camRigRef = useRef(new CameraRig());
  const netRef = useRef(new NetworkClient());

  const playerRigRef = useRef<ArticulatedRig | null>(null);
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 99));
  const playerYawRef = useRef(Math.PI);
  const playerAnimRef = useRef('idle');
  const animLockUntilRef = useRef(0);
  const comboStepRef = useRef(0);
  const lastComboTimeRef = useRef(0);
  const dodgeUntilRef = useRef(0);
  const parryUntilRef = useRef(0);
  const berserkUntilRef = useRef(0);
  const hitstopUntilRef = useRef(0);
  const lockedMobIdRef = useRef<string | null>(null);
  const mouseNdcRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Set<string>>(new Set());

  const mobsRef = useRef<LocalMob[]>([]);
  const lootsRef = useRef<GroundLoot[]>([]);
  const remotePlayersRef = useRef<Map<string, ArticulatedRig>>(new Map());
  const activeGemsRef = useRef<SupportGemId[]>(activeGems);
  const charIdRef = useRef(charId);
  const hpRef = useRef(hp);
  const manaRef = useRef(mana);

  useEffect(() => {
    activeGemsRef.current = activeGems;
  }, [activeGems]);

  useEffect(() => {
    charIdRef.current = charId;
  }, [charId]);

  const activeZone = world.zones.find((z) => z.id === zoneId) ?? world.zones[0];
  const isBarbarian = charId === 'char_barbarian';

  const pushLog = (line: string) => {
    setCombatLog((prev) => [line, ...prev].slice(0, 6));
  };

  const castSkill = (skillId: SkillId) => {
    const skill = ACTION_SKILLS[skillId];
    const engine = engineRef.current;
    const vfxSys = vfxRef.current;
    const built = builtRef.current;
    if (!skill || !engine || !vfxSys) return;

    if (manaRef.current < skill.manaCost) {
      pushLog(`怒气/法力不足，无法释放 ${skill.name}`);
      return;
    }

    manaRef.current = Math.max(0, manaRef.current - skill.manaCost);
    setMana(Math.round(manaRef.current));

    let aimYaw = playerYawRef.current;
    let groundPoint: THREE.Vector3 | null = null;
    if (camRigRef.current.mode === 'ARPG_ISO') {
      groundPoint = camRigRef.current.raycastGround(
        mouseNdcRef.current.x,
        mouseNdcRef.current.y,
        engine.camera,
        playerPosRef.current.y
      );
      if (groundPoint) {
        aimYaw = Math.atan2(groundPoint.x - playerPosRef.current.x, groundPoint.z - playerPosRef.current.z);
        playerYawRef.current = aimYaw;
      }
    } else if (camRigRef.current.mode === 'FPP') {
      aimYaw = camRigRef.current.yaw + Math.PI;
      playerYawRef.current = aimYaw;
    }

    const now = performance.now();
    playerAnimRef.current = skill.animName;
    animLockUntilRef.current = now + skill.windupMs + skill.activeMs;

    // Leap Slam physical forward jump
    if (skill.leapDistance && skill.leapDistance > 0) {
      const targetX = playerPosRef.current.x + Math.sin(aimYaw) * skill.leapDistance;
      const targetZ = playerPosRef.current.z + Math.cos(aimYaw) * skill.leapDistance;
      let blocked = false;
      if (built) {
        for (const c of built.colliders) {
          if (Math.hypot(targetX - c.x, targetZ - c.z) < c.radius + 0.45) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        playerPosRef.current.x = targetX;
        playerPosRef.current.z = targetZ;
      }
    }

    // Wrath of the Berserker self buff
    if (skill.buffDurationMs && skill.buffDurationMs > 0) {
      berserkUntilRef.current = now + skill.buffDurationMs;
      setBerserkLeft(Math.ceil(skill.buffDurationMs / 1000));
      pushLog(`🔥 【狂战之怒】激活！10秒内全伤害 +65%、移速 +28%、体型巨化！`);
    }

    const isBerserk = now < berserkUntilRef.current;
    const baseAtk = isBerserk ? 76 : 48;
    const calc = calculateSkillDamage(skill, baseAtk, 42, isBerserk ? 0.38 : 0.24, activeGemsRef.current);
    const vfxDef = assets.vfx.find((v) => v.id === skill.vfxId);
    const vfxOrigin =
      skill.hitboxShape === 'ground_aoe' && groundPoint
        ? groundPoint
        : skill.hitboxShape === 'ground_aoe'
          ? playerPosRef.current
              .clone()
              .add(new THREE.Vector3(Math.sin(aimYaw) * 6.5, 0, Math.cos(aimYaw) * 6.5))
          : playerPosRef.current.clone();

    if (vfxDef) {
      vfxSys.spawnVfx(vfxDef, vfxOrigin, aimYaw, {
        radiusOverride: calc.effectiveRadius,
        projectileCount: calc.projectileCount,
      });
    }
    camRigRef.current.triggerShake(skill.cameraShake);

    if (netRef.current.status === 'online') {
      netRef.current.send({
        type: 'cast_skill',
        skillId,
        yaw: aimYaw,
        targetX: vfxOrigin.x,
        targetZ: vfxOrigin.z,
        supportGems: activeGemsRef.current,
      });
    }

    let hitAny = false;
    for (const mob of mobsRef.current) {
      if (!mob.alive) continue;
      const isHit =
        skill.hitboxShape === 'projectile'
          ? isPointInHitbox({
              originX: playerPosRef.current.x,
              originZ: playerPosRef.current.z,
              facingYaw: aimYaw,
              targetX: mob.x,
              targetZ: mob.z,
              radius: skill.range,
              angleDeg: Math.min(75, skill.angleDeg * calc.projectileCount),
              shape: 'cone',
            })
          : isPointInHitbox({
              originX: vfxOrigin.x,
              originZ: vfxOrigin.z,
              facingYaw: aimYaw,
              targetX: mob.x,
              targetZ: mob.z,
              radius: calc.effectiveRadius + 0.9,
              angleDeg: skill.angleDeg,
              shape: skill.hitboxShape === 'cone' ? 'cone' : 'sphere',
            });

      if (!isHit) continue;
      hitAny = true;
      mob.hp = Math.max(0, mob.hp - calc.damage);
      mob.anim = 'hit';

      // Ancient Spear pulls enemy slightly closer
      if (skillId === 'barb_ancient_spear') {
        mob.x = mob.x + (playerPosRef.current.x - mob.x) * 0.45;
        mob.z = mob.z + (playerPosRef.current.z - mob.z) * 0.45;
      }

      if (calc.leechHeal > 0) {
        hpRef.current = Math.min(maxHp, hpRef.current + calc.leechHeal);
        setHp(Math.round(hpRef.current));
      }

      pushLog(
        `${skill.name} 命中 ${mob.def.name} 造成 ${calc.damage}${calc.isCrit ? ' (暴击!)' : ''} 伤害`
      );

      if (mob.def.tier === 'boss') {
        const ratio = mob.hp / mob.maxHp;
        for (const ph of mob.def.phases) {
          if (ratio <= ph.hpThreshold && ph.phase > mob.phase) {
            mob.phase = ph.phase;
            if (mob.rig.auraRing) {
              (mob.rig.auraRing.material as THREE.MeshBasicMaterial).color.set(ph.auraColor);
            }
            pushLog(`【Boss 转换阶段】${mob.def.name} 进入 ${ph.name}！`);
          }
        }
        setBossHud(mob.hp > 0 ? { name: mob.def.name, hp: mob.hp, maxHp: mob.maxHp, phase: mob.phase } : null);
      }

      if (mob.hp <= 0) {
        mob.alive = false;
        mob.anim = 'death';
        setKilledTargets((prev) => ({ ...prev, [mob.def.id]: (prev[mob.def.id] ?? 0) + 1 }));
        spawnGroundLoot(mob.def.tier, mob.x, mob.z);
        pushLog(`⚔️ 击败 ${mob.def.name}！掉落了战利品光柱（按 E 拾取）`);
      }
    }

    if (hitAny && skill.hitstopMs > 0) {
      hitstopUntilRef.current = now + skill.hitstopMs;
    }
  };

  const spawnGroundLoot = (tier: 'normal' | 'elite' | 'boss', x: number, z: number) => {
    const engine = engineRef.current;
    const built = builtRef.current;
    if (!engine || !built) return;
    const item = rollLootDrop(tier);
    const color = RARITY_COLORS[item.rarity];
    const g = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.28, 4.5, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65 })
    );
    beam.position.y = 2.25;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 })
    );
    orb.position.y = 0.5;
    g.add(beam, orb);
    const y = built.getGroundHeight(x, z);
    g.position.set(x, y, z);
    engine.scene.add(g);
    lootsRef.current.push({ id: item.instanceId, item, mesh: g, x, z });
  };

  const pickupNearbyLoot = () => {
    const engine = engineRef.current;
    if (!engine) return;
    for (let i = lootsRef.current.length - 1; i >= 0; i--) {
      const loot = lootsRef.current[i];
      const d = Math.hypot(loot.x - playerPosRef.current.x, loot.z - playerPosRef.current.z);
      if (d <= 4.5) {
        engine.scene.remove(loot.mesh);
        lootsRef.current.splice(i, 1);
        setInventory((prev) => [loot.item, ...prev].slice(0, 12));
        const eqDef = assets.equipment.find((e) => e.id === loot.item.equipmentId);
        if (eqDef && playerRigRef.current) {
          attachEquipment(playerRigRef.current, eqDef);
        }
        pushLog(`拾取并装备 [${loot.item.rarity.toUpperCase()}] ${loot.item.name} (+${loot.item.attack}攻 / +${loot.item.spellPower}法)`);
        return;
      }
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new CoreEngine(container);
    engineRef.current = engine;
    const vfxSys = new VfxSystem(engine.scene);
    vfxRef.current = vfxSys;

    let rightDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        rightDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      } else if (e.button === 0) {
        const now = performance.now();
        if (now - lastComboTimeRef.current > 1100) comboStepRef.current = 0;
        const seq: SkillId[] =
          charIdRef.current === 'char_barbarian'
            ? [...BARBARIAN_COMBO_IDS]
            : ['combo_1', 'combo_2', 'combo_3'];
        const skillId = seq[comboStepRef.current % seq.length];
        comboStepRef.current++;
        lastComboTimeRef.current = now;
        castSkill(skillId);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = engine.renderer.domElement.getBoundingClientRect();
      mouseNdcRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdcRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (rightDragging) {
        camRigRef.current.onMouseDrag(e.clientX - lastX, e.clientY - lastY);
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) rightDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camRigRef.current.onWheel(e.deltaY);
      setCameraMode(camRigRef.current.mode);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      const barb = charIdRef.current === 'char_barbarian';
      if (e.code === 'F1') {
        e.preventDefault();
        camRigRef.current.setMode('FPP');
        setCameraMode('FPP');
      } else if (e.code === 'F2') {
        e.preventDefault();
        camRigRef.current.setMode('ACTION_TPS');
        setCameraMode('ACTION_TPS');
      } else if (e.code === 'F3') {
        e.preventDefault();
        camRigRef.current.setMode('MMO_FREE');
        setCameraMode('MMO_FREE');
      } else if (e.code === 'F4') {
        e.preventDefault();
        camRigRef.current.setMode('ARPG_ISO');
        setCameraMode('ARPG_ISO');
      } else if (e.code === 'KeyV') {
        const order: CameraMode[] = ['FPP', 'ACTION_TPS', 'MMO_FREE', 'ARPG_ISO'];
        const next = order[(order.indexOf(camRigRef.current.mode) + 1) % order.length];
        camRigRef.current.setMode(next);
        setCameraMode(next);
      } else if (e.code === 'Digit1') castSkill(barb ? 'barb_whirlwind' : 'whirlwind');
      else if (e.code === 'Digit2') castSkill(barb ? 'barb_leap_slam' : 'fireball');
      else if (e.code === 'Digit3') castSkill(barb ? 'barb_seismic_slam' : 'frost_nova');
      else if (e.code === 'Digit4') castSkill(barb ? 'barb_hammer_ancients' : 'meteor_strike');
      else if (e.code === 'Digit5' && barb) castSkill('barb_ancient_spear');
      else if (e.code === 'Digit6' && barb) castSkill('barb_earthquake');
      else if (e.code === 'KeyR' && barb) castSkill('barb_wrath_berserker');
      else if (e.code === 'Space') {
        e.preventDefault();
        const now = performance.now();
        dodgeUntilRef.current = now + 450;
        playerAnimRef.current = 'dodge';
        animLockUntilRef.current = now + 420;
        netRef.current.send({ type: 'dodge', yaw: playerYawRef.current });
      } else if (e.code === 'KeyQ') {
        const now = performance.now();
        parryUntilRef.current = now + 500;
        playerAnimRef.current = 'parry';
        animLockUntilRef.current = now + 450;
        netRef.current.send({ type: 'parry' });
      } else if (e.code === 'Tab') {
        e.preventDefault();
        const alive = mobsRef.current.filter((m) => m.alive);
        if (alive.length === 0) {
          lockedMobIdRef.current = null;
        } else {
          const idx = alive.findIndex((m) => m.id === lockedMobIdRef.current);
          lockedMobIdRef.current = alive[(idx + 1) % alive.length].id;
        }
      } else if (e.code === 'KeyE') {
        pickupNearbyLoot();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);

    const dom = engine.renderer.domElement;
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let netSyncAccum = 0;
    let hudTimer = 0;

    engine.startLoop((rawDt, elapsed) => {
      const now = performance.now();
      const dt = now < hitstopUntilRef.current ? rawDt * 0.12 : rawDt;
      const built = builtRef.current;

      if (manaRef.current < maxMana) {
        manaRef.current = Math.min(maxMana, manaRef.current + dt * 11);
        setMana(Math.round(manaRef.current));
      }

      const isBerserk = now < berserkUntilRef.current;
      hudTimer += rawDt;
      if (hudTimer >= 0.25) {
        hudTimer = 0;
        setBerserkLeft(isBerserk ? Math.ceil((berserkUntilRef.current - now) / 1000) : 0);
      }

      const keys = keysRef.current;
      let moveX = 0;
      let moveZ = 0;
      if (keys.has('KeyW')) moveZ -= 1;
      if (keys.has('KeyS')) moveZ += 1;
      if (keys.has('KeyA')) moveX -= 1;
      if (keys.has('KeyD')) moveX += 1;

      const isDodging = now < dodgeUntilRef.current;
      const baseSpeed = isBerserk ? 11.2 : 8.8;
      const moveSpeed = isDodging ? 15.0 : baseSpeed;

      if (moveX !== 0 || moveZ !== 0 || isDodging) {
        let dirX = 0;
        let dirZ = 0;
        if (moveX !== 0 || moveZ !== 0) {
          const len = Math.hypot(moveX, moveZ);
          const nx = moveX / len;
          const nz = moveZ / len;
          const cy = camRigRef.current.yaw;
          dirX = nx * Math.cos(cy) + nz * Math.sin(cy);
          dirZ = -nx * Math.sin(cy) + nz * Math.cos(cy);
          playerYawRef.current = Math.atan2(dirX, dirZ);
        } else {
          dirX = Math.sin(playerYawRef.current);
          dirZ = Math.cos(playerYawRef.current);
        }

        const nextX = playerPosRef.current.x + dirX * moveSpeed * dt;
        const nextZ = playerPosRef.current.z + dirZ * moveSpeed * dt;

        let blocked = false;
        if (built) {
          for (const c of built.colliders) {
            if (Math.hypot(nextX - c.x, nextZ - c.z) < c.radius + 0.45) {
              blocked = true;
              break;
            }
          }
        }
        if (!blocked) {
          playerPosRef.current.x = nextX;
          playerPosRef.current.z = nextZ;
        }
        if (now > animLockUntilRef.current) {
          playerAnimRef.current = 'run';
        }
      } else if (now > animLockUntilRef.current) {
        playerAnimRef.current = 'idle';
      }

      if (built) {
        playerPosRef.current.y = built.getGroundHeight(playerPosRef.current.x, playerPosRef.current.z);
      }

      if (playerRigRef.current) {
        playerRigRef.current.root.position.copy(playerPosRef.current);
        playerRigRef.current.root.rotation.y = playerYawRef.current;
        playerRigRef.current.head.visible = camRigRef.current.mode !== 'FPP';
        const targetScale = isBerserk ? 1.24 : 1.0;
        const charDef = assets.characters.find((c) => c.id === charIdRef.current);
        const baseScale = (charDef?.height ?? 2.0) / 1.8;
        playerRigRef.current.root.scale.setScalar(baseScale * targetScale);
        applyProceduralAnim(playerRigRef.current, playerAnimRef.current, elapsed);
      }

      let nearPortalLabel: string | null = null;
      const curZone = world.zones.find((z) => z.id === zoneId) ?? world.zones[0];
      for (const portal of curZone.portals) {
        const d = Math.hypot(
          playerPosRef.current.x - portal.position[0],
          playerPosRef.current.z - portal.position[2]
        );
        if (d <= portal.radius) {
          nearPortalLabel = `${portal.label}（靠近中心自动传送）`;
          if (d <= portal.radius * 0.55) {
            setZoneId(portal.targetZoneId);
            playerPosRef.current.set(...portal.targetSpawn);
            netRef.current.send({ type: 'switch_zone', zoneId: portal.targetZoneId, spawn: portal.targetSpawn });
            break;
          }
        }
      }
      setPortalHint(nearPortalLabel);

      let lockTargetPos: THREE.Vector3 | null = null;
      let nearestBoss: LocalMob | null = null;
      let nearestBossDist = 28;

      for (const mob of mobsRef.current) {
        if (!mob.alive) {
          applyProceduralAnim(mob.rig, 'death', elapsed);
          continue;
        }
        if (mob.id === lockedMobIdRef.current) {
          lockTargetPos = new THREE.Vector3(mob.x, mob.y + 1.3, mob.z);
        }

        const dx = playerPosRef.current.x - mob.x;
        const dz = playerPosRef.current.z - mob.z;
        const dist = Math.hypot(dx, dz);

        if (mob.def.tier === 'boss' && dist < nearestBossDist) {
          nearestBossDist = dist;
          nearestBoss = mob;
        }

        if (mob.telegraphTimer > 0) {
          mob.telegraphTimer -= dt;
          if (mob.telegraphTimer <= 0) {
            if (mob.telegraphMesh) {
              engine.scene.remove(mob.telegraphMesh);
              mob.telegraphMesh = undefined;
            }
            const hitDist = Math.hypot(
              playerPosRef.current.x - mob.telegraphX,
              playerPosRef.current.z - mob.telegraphZ
            );
            if (hitDist <= mob.telegraphRadius && now >= dodgeUntilRef.current) {
              const dmg = now < parryUntilRef.current ? Math.round(mob.def.attack * 0.25) : mob.def.attack;
              hpRef.current = Math.max(0, hpRef.current - dmg);
              setHp(Math.round(hpRef.current));
              camRigRef.current.triggerShake(0.45);
              pushLog(`${mob.def.name} 的重击对你造成 ${dmg} 伤害！`);
              if (hpRef.current <= 0) {
                hpRef.current = maxHp;
                setHp(maxHp);
                playerPosRef.current.set(...curZone.playerSpawn);
                pushLog('生命值归零，已在地牢入口复活点重生！');
              }
            }
          }
        } else if (dist <= mob.def.aggroRange) {
          mob.yaw = Math.atan2(dx, dz);
          if (dist > mob.def.attackRange) {
            const spMult = mob.def.phases[mob.phase - 1]?.speedMultiplier ?? 1;
            mob.x += (dx / dist) * mob.def.moveSpeed * spMult * dt;
            mob.z += (dz / dist) * mob.def.moveSpeed * spMult * dt;
            mob.anim = 'run';
          } else if (mob.attackCd <= 0) {
            mob.attackCd = mob.def.tier === 'boss' ? 3.2 : 1.9;
            if (mob.def.tier === 'boss') {
              mob.anim = 'boss_slam';
              mob.telegraphTimer = 1.25;
              mob.telegraphX = playerPosRef.current.x;
              mob.telegraphZ = playerPosRef.current.z;
              mob.telegraphRadius = 5.0 + mob.phase * 0.85;
              const ring = new THREE.Mesh(
                new THREE.RingGeometry(mob.telegraphRadius * 0.84, mob.telegraphRadius, 36),
                new THREE.MeshBasicMaterial({
                  color: '#ef4444',
                  side: THREE.DoubleSide,
                  transparent: true,
                  opacity: 0.75,
                })
              );
              ring.rotation.x = -Math.PI / 2;
              ring.position.set(
                mob.telegraphX,
                (built?.getGroundHeight(mob.telegraphX, mob.telegraphZ) ?? 0) + 0.12,
                mob.telegraphZ
              );
              engine.scene.add(ring);
              mob.telegraphMesh = ring;
            } else {
              mob.anim = 'combo1';
              if (now >= dodgeUntilRef.current) {
                const dmg = now < parryUntilRef.current ? Math.round(mob.def.attack * 0.2) : mob.def.attack;
                hpRef.current = Math.max(0, hpRef.current - dmg);
                setHp(Math.round(hpRef.current));
                if (hpRef.current <= 0) {
                  hpRef.current = maxHp;
                  setHp(maxHp);
                  playerPosRef.current.set(...curZone.playerSpawn);
                }
              }
            }
          }
        } else {
          mob.anim = 'idle';
        }

        mob.attackCd = Math.max(0, mob.attackCd - dt);
        mob.y = built ? built.getGroundHeight(mob.x, mob.z) : 0;
        mob.rig.root.position.set(mob.x, mob.y, mob.z);
        mob.rig.root.rotation.y = mob.yaw;
        applyProceduralAnim(mob.rig, mob.anim, elapsed);
      }

      if (nearestBoss) {
        setBossHud({
          name: nearestBoss.def.name,
          hp: nearestBoss.hp,
          maxHp: nearestBoss.maxHp,
          phase: nearestBoss.phase,
        });
      }

      vfxSys.update(dt);
      camRigRef.current.update(engine.camera, playerPosRef.current, lockTargetPos, built?.roofMeshes ?? [], dt);

      netSyncAccum += dt;
      if (netSyncAccum >= 0.05 && netRef.current.status === 'online') {
        netSyncAccum = 0;
        netRef.current.send({
          type: 'move',
          x: playerPosRef.current.x,
          y: playerPosRef.current.y,
          z: playerPosRef.current.z,
          yaw: playerYawRef.current,
          anim: playerAnimRef.current,
        });
      }
    });

    return () => {
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      netRef.current.disconnect();
      engine.dispose();
    };
  }, []);

  // Rebuild zone & entities whenever zoneId or selected character changes
  useEffect(() => {
    let cancelled = false;
    const engine = engineRef.current;
    if (!engine) return;

    if (builtRef.current) engine.scene.remove(builtRef.current.root);
    for (const m of mobsRef.current) {
      engine.scene.remove(m.rig.root);
      if (m.telegraphMesh) engine.scene.remove(m.telegraphMesh);
    }
    mobsRef.current = [];
    for (const l of lootsRef.current) engine.scene.remove(l.mesh);
    lootsRef.current = [];

    const built = buildZoneScene(activeZone);
    engine.scene.add(built.root);
    builtRef.current = built;
    engine.applyLighting(activeZone.lighting, activeZone.fogColor, activeZone.fogDensity);

    // Player rig + async CC0 GLB visual upgrade
    if (playerRigRef.current) engine.scene.remove(playerRigRef.current.root);
    const charDef = assets.characters.find((c) => c.id === charId) ?? assets.characters[0];
    if (charDef) {
      const rig = buildCharacterRig(charDef);
      for (const eqId of charDef.defaultEquipment) {
        const eq = assets.equipment.find((e) => e.id === eqId);
        if (eq) attachEquipment(rig, eq);
      }
      engine.scene.add(rig.root);
      playerRigRef.current = rig;

      if (charDef.localModelPath || charDef.modelUrl) {
        engine.loadOpenSourceModel(charDef.localModelPath, charDef.modelUrl, charDef.height).then((glb) => {
          if (!cancelled && glb) attachOpenSourceGlbToRig(rig, glb);
        });
      }
    }

    playerPosRef.current.set(...activeZone.playerSpawn);

    let activeBoss: LocalMob | null = null;
    for (const sp of activeZone.spawns) {
      if (sp.entityType === 'npc') {
        const npcDef = assets.characters.find((c) => c.id === sp.assetId);
        if (npcDef) {
          const rig = buildCharacterRig(npcDef);
          rig.root.position.set(sp.position[0], built.getGroundHeight(sp.position[0], sp.position[2]), sp.position[2]);
          rig.root.rotation.y = sp.rotationY;
          built.root.add(rig.root);
        }
      } else if (sp.entityType === 'monster' || sp.entityType === 'boss') {
        const mobDef = assets.monsters.find((m) => m.id === sp.assetId);
        if (!mobDef) continue;
        const rig = buildMonsterRig(mobDef);
        const y = built.getGroundHeight(sp.position[0], sp.position[2]);
        rig.root.position.set(sp.position[0], y, sp.position[2]);
        engine.scene.add(rig.root);

        if (mobDef.localModelPath || mobDef.modelUrl) {
          engine.loadOpenSourceModel(mobDef.localModelPath, mobDef.modelUrl, mobDef.height).then((glb) => {
            if (!cancelled && glb) attachOpenSourceGlbToRig(rig, glb);
          });
        }

        const localMob: LocalMob = {
          id: sp.id,
          def: mobDef,
          rig,
          x: sp.position[0],
          y,
          z: sp.position[2],
          yaw: sp.rotationY,
          hp: mobDef.maxHp,
          maxHp: mobDef.maxHp,
          phase: 1,
          alive: true,
          anim: 'idle',
          attackCd: 1.0,
          telegraphTimer: 0,
          telegraphX: 0,
          telegraphZ: 0,
          telegraphRadius: 0,
        };
        mobsRef.current.push(localMob);
        if (mobDef.tier === 'boss' && !activeBoss) activeBoss = localMob;
      }
    }

    setBossHud(
      activeBoss
        ? { name: activeBoss.def.name, hp: activeBoss.hp, maxHp: activeBoss.maxHp, phase: activeBoss.phase }
        : null
    );

    return () => {
      cancelled = true;
    };
  }, [activeZone, charId, assets]);

  const toggleMultiplayer = () => {
    const net = netRef.current;
    if (net.status === 'online') {
      net.disconnect();
      for (const rig of remotePlayersRef.current.values()) {
        engineRef.current?.scene.remove(rig.root);
      }
      remotePlayersRef.current.clear();
      pushLog('已切换回本地单机模拟模式');
      return;
    }

    net.onStatusChange = setNetStatus;
    net.onMessage = (msg) => {
      if (msg.type === 'welcome') {
        pushLog(`已连接多人服务器 (${msg.playerId})，当前区域 ${msg.zoneId}`);
      } else if (msg.type === 'snapshot') {
        const engine = engineRef.current;
        if (!engine) return;
        const seen = new Set<string>();
        for (const rp of msg.players) {
          if (rp.id === net.playerId) continue;
          seen.add(rp.id);
          let rig = remotePlayersRef.current.get(rp.id);
          if (!rig) {
            const def = assets.characters.find((c) => c.id === rp.characterAssetId) ?? assets.characters[0];
            rig = buildCharacterRig(def);
            engine.scene.add(rig.root);
            remotePlayersRef.current.set(rp.id, rig);
          }
          rig.root.position.set(rp.x, rp.y, rp.z);
          rig.root.rotation.y = rp.yaw;
        }
        for (const [id, rig] of remotePlayersRef.current) {
          if (!seen.has(id)) {
            engine.scene.remove(rig.root);
            remotePlayersRef.current.delete(id);
          }
        }
      }
    };
    net.connect('ws://localhost:3001', '野蛮人冒险者', charId, zoneId);
  };

  const toggleGem = (gemId: SupportGemId) => {
    setActiveGems((prev) => (prev.includes(gemId) ? prev.filter((g) => g !== gemId) : [...prev, gemId]));
  };

  const defeatedCrimsonCount = CRIMSON_BOSSES.filter((b) => (killedTargets[b.id] ?? 0) > 0).length;

  return (
    <div className="workspace-body">
      <div className="viewport-container" ref={mountRef}>
        <div className="hud-overlay">
          {cameraMode === 'FPP' && <div className="crosshair" />}

          {bossHud && (
            <div className="hud-boss-bar">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                <strong style={{ color: '#fecdd3' }}>{bossHud.name}</strong>
                <span style={{ color: '#fb923c' }}>
                  Phase {bossHud.phase} · {bossHud.hp} / {bossHud.maxHp}
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${(bossHud.hp / bossHud.maxHp) * 100}%`,
                    background: 'linear-gradient(90deg, #9f1239, #f97316)',
                  }}
                />
              </div>
            </div>
          )}

          {/* Top Left: Player Status, Class & Camera Switcher */}
          <div className="hud-top-left hud-interactive">
            <div className="panel-card" style={{ background: 'rgba(13, 18, 32, 0.88)' }}>
              <div className="panel-title">
                <span>{activeZone.name}</span>
                <button className="btn" style={{ padding: '2px 7px', fontSize: 11 }} onClick={toggleMultiplayer}>
                  {netStatus === 'online' ? '在线联机中' : '连入多人服'}
                </button>
              </div>
              <div>
                <div style={{ fontSize: 11, marginBottom: 3, display: 'flex', justifyContent: 'space-between' }}>
                  <span>HP {hp} / {maxHp}</span>
                  {berserkLeft > 0 && <span style={{ color: '#f97316', fontWeight: 700 }}>🔥 狂战之怒 {berserkLeft}s</span>}
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(hp / maxHp) * 100}%`, background: '#ef4444' }} />
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, marginBottom: 3 }}>
                  {isBarbarian ? '怒气 Fury' : '法力 MP'} {mana} / {maxMana}
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${(mana / maxMana) * 100}%`, background: isBarbarian ? '#f97316' : '#38bdf8' }}
                  />
                </div>
              </div>
              <div className="btn-row">
                {(['FPP', 'ACTION_TPS', 'MMO_FREE', 'ARPG_ISO'] as CameraMode[]).map((m) => (
                  <button
                    key={m}
                    className={`btn ${cameraMode === m ? 'active' : ''}`}
                    style={{ padding: '4px 7px', fontSize: 11 }}
                    onClick={() => {
                      camRigRef.current.setMode(m);
                      setCameraMode(m);
                    }}
                  >
                    {m === 'FPP' ? 'F1 第一人称' : m === 'ACTION_TPS' ? 'F2 流星' : m === 'MMO_FREE' ? 'F3 魔兽' : 'F4 暗黑'}
                  </button>
                ))}
              </div>
              <div className="btn-row">
                {assets.characters
                  .filter((c) => c.role !== 'npc')
                  .map((c) => (
                    <button
                      key={c.id}
                      className={`btn ${charId === c.id ? 'active' : ''}`}
                      style={{ padding: '3px 7px', fontSize: 11 }}
                      onClick={() => setCharId(c.id)}
                    >
                      {c.name.split(' ')[0]}
                    </button>
                  ))}
              </div>
            </div>

            <div className="panel-card" style={{ background: 'rgba(13, 18, 32, 0.82)', fontSize: 11, color: '#cbd5e1' }}>
              {combatLog.map((line, i) => (
                <div key={i} style={{ opacity: Math.max(0.45, 1 - i * 0.14) }}>
                  {line}
                </div>
              ))}
            </div>
          </div>

          {/* Top Right: Quick Zone Portals, 5-Boss Seal Tracker, Support Gems & Loot */}
          <div className="hud-top-right hud-interactive">
            <div className="panel-card" style={{ background: 'rgba(13, 18, 32, 0.88)' }}>
              <div className="panel-title">场景快速传送 (全图/室内/山洞/地牢)</div>
              <div className="btn-row">
                {world.zones.map((z) => (
                  <button
                    key={z.id}
                    className={`btn ${zoneId === z.id ? 'active' : ''}`}
                    style={{ padding: '4px 7px', fontSize: 11 }}
                    onClick={() => setZoneId(z.id)}
                  >
                    {z.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              {portalHint && <div style={{ fontSize: 11, color: '#38bdf8' }}>{portalHint}</div>}
            </div>

            <div className="panel-card" style={{ background: 'rgba(13, 18, 32, 0.88)' }}>
              <div className="panel-title">
                <span>{quest.title}</span>
                <span style={{ color: '#fb7185' }}>{defeatedCrimsonCount}/5 封印</span>
              </div>
              {CRIMSON_BOSSES.map((b) => {
                const done = (killedTargets[b.id] ?? 0) > 0;
                return (
                  <div
                    key={b.id}
                    style={{ fontSize: 11, color: done ? '#4ade80' : '#cbd5e1', textDecoration: done ? 'line-through' : 'none' }}
                  >
                    {done ? '✓' : '○'} {b.label}
                  </div>
                );
              })}
            </div>

            <div className="panel-card" style={{ background: 'rgba(13, 18, 32, 0.88)' }}>
              <div className="panel-title">PoE2 技能辅助石 (词缀联调)</div>
              <div className="btn-row">
                {(Object.keys(SUPPORT_GEMS) as SupportGemId[]).map((gid) => (
                  <button
                    key={gid}
                    className={`btn ${activeGems.includes(gid) ? 'active' : ''}`}
                    style={{ padding: '3px 6px', fontSize: 11 }}
                    onClick={() => toggleGem(gid)}
                    title={SUPPORT_GEMS[gid].description}
                  >
                    {SUPPORT_GEMS[gid].name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            {inventory.length > 0 && (
              <div className="panel-card" style={{ background: 'rgba(13, 18, 32, 0.88)' }}>
                <div className="panel-title">已拾取装备 ({inventory.length})</div>
                <div style={{ maxHeight: 86, overflowY: 'auto', fontSize: 11 }}>
                  {inventory.map((it) => (
                    <div key={it.instanceId} style={{ color: RARITY_COLORS[it.rarity] }}>
                      ★ {it.name} (+{it.attack}攻/+{it.spellPower}法)
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Center: Action Skill Bar (10-skill Barbarian Bar or Generic Bar) */}
          <div className="hud-bottom-center hud-interactive">
            {isBarbarian ? (
              <div className="skill-bar">
                <div className="skill-slot" onClick={() => castSkill('barb_cleave')} title="左键三段连招：狂怒顺劈 → 野蛮猛击 → 撕裂血斩">
                  <span className="skill-key">LMB×3</span>
                  <span>顺劈/猛击/撕裂</span>
                </div>
                {BARBARIAN_HOTBAR_IDS.map((sid, idx) => {
                  const sk = ACTION_SKILLS[sid];
                  const keyLabel = idx === 6 ? 'R' : String(idx + 1);
                  return (
                    <div
                      key={sid}
                      className="skill-slot"
                      onClick={() => castSkill(sid)}
                      style={
                        sid === 'barb_wrath_berserker' && berserkLeft > 0
                          ? { borderColor: '#f97316', boxShadow: '0 0 12px rgba(249,115,22,0.55)' }
                          : undefined
                      }
                    >
                      <span className="skill-key">{keyLabel}</span>
                      <span>{sk.name.split(' ')[0]}</span>
                    </div>
                  );
                })}
                <div className="skill-slot" onClick={pickupNearbyLoot}>
                  <span className="skill-key">E</span>
                  <span>拾取战利品</span>
                </div>
              </div>
            ) : (
              <div className="skill-bar">
                <div className="skill-slot" onClick={() => castSkill('combo_1')}>
                  <span className="skill-key">LMB</span>
                  <span>三段连招</span>
                </div>
                <div className="skill-slot" onClick={() => castSkill('whirlwind')}>
                  <span className="skill-key">1</span>
                  <span>旋风破</span>
                </div>
                <div className="skill-slot" onClick={() => castSkill('fireball')}>
                  <span className="skill-key">2</span>
                  <span>烈焰火球</span>
                </div>
                <div className="skill-slot" onClick={() => castSkill('frost_nova')}>
                  <span className="skill-key">3</span>
                  <span>冰霜新星</span>
                </div>
                <div className="skill-slot" onClick={() => castSkill('meteor_strike')}>
                  <span className="skill-key">4</span>
                  <span>天火陨落</span>
                </div>
                <div className="skill-slot" onClick={pickupNearbyLoot}>
                  <span className="skill-key">E</span>
                  <span>拾取战利品</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
