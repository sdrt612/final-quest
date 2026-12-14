import * as THREE from 'three';
import type { CharacterAsset, EquipmentAsset, MonsterAsset, SocketName } from '@final-quest/schemas';

export interface ArticulatedRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  sockets: Record<SocketName, THREE.Group>;
  auraRing?: THREE.Mesh;
  glbVisual?: THREE.Group;
  proceduralParts: THREE.Object3D[];
  dispose?: () => void;
}

export function buildCharacterRig(asset: CharacterAsset): ArticulatedRig {
  const root = new THREE.Group();
  root.name = `char_${asset.id}`;
  const scaleFactor = asset.height / 1.8;
  const isBarbarian = asset.role === 'barbarian';

  const matPrimary = new THREE.MeshStandardMaterial({
    color: asset.primaryColor,
    roughness: 0.45,
    metalness: 0.25,
  });
  const matSecondary = new THREE.MeshStandardMaterial({
    color: asset.secondaryColor,
    roughness: 0.65,
    metalness: 0.15,
  });
  const matAccent = new THREE.MeshStandardMaterial({
    color: asset.accentColor,
    roughness: 0.3,
    metalness: 0.6,
    emissive: asset.accentColor,
    emissiveIntensity: 0.25,
  });
  const matSkin = new THREE.MeshStandardMaterial({ color: isBarbarian ? '#d9a47a' : '#e6c2a5', roughness: 0.7 });

  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  // Torso (wider & muscular for Barbarian)
  const torsoW = isBarbarian ? 0.64 : 0.52;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 0.68, isBarbarian ? 0.36 : 0.3), matPrimary);
  torso.castShadow = true;
  body.add(torso);

  // Chest trim & belt
  const belt = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.04, 0.11, isBarbarian ? 0.39 : 0.33), matAccent);
  belt.position.y = -0.25;
  body.add(belt);

  // Fur pauldrons for Barbarian
  if (isBarbarian) {
    const furMat = new THREE.MeshStandardMaterial({ color: '#4a3525', roughness: 0.95 });
    const pL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), furMat);
    pL.position.set(-0.4, 0.3, 0);
    const pR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), furMat);
    pR.position.set(0.4, 0.3, 0);
    body.add(pL, pR);
  }

  // Cape / back socket
  const spineBack = new THREE.Group();
  spineBack.position.set(0, 0.15, -0.2);
  body.add(spineBack);
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.74, 0.05), matSecondary);
  cape.position.set(0, -0.28, -0.04);
  cape.rotation.x = 0.14;
  cape.castShadow = true;
  spineBack.add(cape);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.49, 0);
  body.add(head);
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), matSkin);
  headMesh.castShadow = true;
  head.add(headMesh);
  const eyes = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.05, 0.04),
    new THREE.MeshBasicMaterial({ color: asset.accentColor })
  );
  eyes.position.set(0, 0.03, 0.16);
  head.add(eyes);

  const headSocket = new THREE.Group();
  head.add(headSocket);

  // Shoulders & Arms
  const armOffset = isBarbarian ? 0.42 : 0.36;
  const shoulderL = new THREE.Group();
  shoulderL.position.set(-armOffset, 0.24, 0);
  body.add(shoulderL);

  const shoulderR = new THREE.Group();
  shoulderR.position.set(armOffset, 0.24, 0);
  body.add(shoulderR);

  const armL = new THREE.Group();
  armL.position.set(-armOffset, 0.24, 0);
  body.add(armL);
  const armLMesh = new THREE.Mesh(
    new THREE.BoxGeometry(isBarbarian ? 0.2 : 0.16, 0.56, isBarbarian ? 0.2 : 0.16),
    isBarbarian ? matSkin : matSecondary
  );
  armLMesh.position.y = -0.24;
  armLMesh.castShadow = true;
  armL.add(armLMesh);
  const handL = new THREE.Group();
  handL.position.set(0, -0.52, 0.06);
  armL.add(handL);

  const armR = new THREE.Group();
  armR.position.set(armOffset, 0.24, 0);
  body.add(armR);
  const armRMesh = new THREE.Mesh(
    new THREE.BoxGeometry(isBarbarian ? 0.2 : 0.16, 0.56, isBarbarian ? 0.2 : 0.16),
    isBarbarian ? matSkin : matSecondary
  );
  armRMesh.position.y = -0.24;
  armRMesh.castShadow = true;
  armR.add(armRMesh);
  const handR = new THREE.Group();
  handR.position.set(0, -0.52, 0.06);
  armR.add(handR);

  // Legs
  const legL = new THREE.Group();
  legL.position.set(-0.16, 0.62, 0);
  root.add(legL);
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), matSecondary);
  legLMesh.position.y = -0.31;
  legLMesh.castShadow = true;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.16, 0.62, 0);
  root.add(legR);
  const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), matSecondary);
  legRMesh.position.y = -0.31;
  legRMesh.castShadow = true;
  legR.add(legRMesh);

  root.scale.setScalar(scaleFactor);

  return {
    root,
    body,
    head,
    armL,
    armR,
    legL,
    legR,
    proceduralParts: [body, legL, legR],
    sockets: {
      hand_r: handR,
      hand_l: handL,
      head: headSocket,
      spine_back: spineBack,
      shoulder_l: shoulderL,
      shoulder_r: shoulderR,
    },
  };
}

export function attachOpenSourceGlbToRig(rig: ArticulatedRig, glbVisual: THREE.Group) {
  if (rig.glbVisual) {
    rig.root.remove(rig.glbVisual);
  }
  // Compensate for root.scale so normalized targetHeight stays accurate
  const invScale = 1 / Math.max(0.01, rig.root.scale.x);
  glbVisual.scale.setScalar(invScale);
  rig.glbVisual = glbVisual;
  rig.root.add(glbVisual);
  for (const part of rig.proceduralParts) {
    part.visible = false;
  }
}

export function setRigVisualMode(rig: ArticulatedRig, useGlb: boolean) {
  const showGlb = useGlb && Boolean(rig.glbVisual);
  if (rig.glbVisual) rig.glbVisual.visible = showGlb;
  for (const part of rig.proceduralParts) {
    part.visible = !showGlb;
  }
}

export function buildEquipmentMesh(item: EquipmentAsset): THREE.Group {
  const g = new THREE.Group();
  g.name = `eq_${item.id}`;
  const mainMat = new THREE.MeshStandardMaterial({
    color: item.primaryColor,
    metalness: 0.72,
    roughness: 0.25,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: item.glowColor ?? '#fb923c',
    emissive: item.glowColor ?? '#fb923c',
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  if (item.weaponStyle === 'greataxe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.65, 8), mainMat);
    shaft.position.y = 0.65;
    const headCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.14), mainMat);
    headCore.position.y = 1.25;
    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.05), mainMat);
    bladeL.position.set(-0.28, 1.25, 0);
    bladeL.rotation.z = 0.15;
    const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.065), glowMat);
    edgeL.position.set(-0.48, 1.25, 0);
    const bladeR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.05), mainMat);
    bladeR.position.set(0.28, 1.25, 0);
    bladeR.rotation.z = -0.15;
    const edgeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.065), glowMat);
    edgeR.position.set(0.48, 1.25, 0);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 6), glowMat);
    spike.position.y = 1.6;
    g.add(shaft, headCore, bladeL, edgeL, bladeR, edgeR, spike);
  } else if (item.weaponStyle === 'greatsword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), mainMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.1), glowMat);
    guard.position.y = 0.18;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.045), mainMat);
    blade.position.y = 0.84;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 0.055), glowMat);
    rune.position.y = 0.82;
    g.add(hilt, guard, blade, rune);
  } else if (item.weaponStyle === 'twin_blades') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.03), mainMat);
    blade.position.y = 0.52;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.88, 0.04), glowMat);
    edge.position.set(0.035, 0.54, 0);
    g.add(blade, edge);
  } else if (item.weaponStyle === 'staff') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.75, 10), mainMat);
    pole.position.y = 0.6;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), glowMat);
    orb.position.y = 1.56;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 24), glowMat);
    ring.position.y = 1.56;
    g.add(pole, orb, ring);
  } else if (item.weaponStyle === 'shield') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.09), mainMat);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
    emblem.position.z = 0.07;
    g.add(body, emblem);
  } else {
    // Helmet (with barbarian twin horns if horned)
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.38), mainMat);
    const hornMat = new THREE.MeshStandardMaterial({ color: '#e5dcc5', roughness: 0.55 });
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 6), hornMat);
    hornL.position.set(-0.24, 0.14, 0);
    hornL.rotation.z = 0.75;
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 6), hornMat);
    hornR.position.set(0.24, 0.14, 0);
    hornR.rotation.z = -0.75;
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 6), glowMat);
    crest.position.set(0, 0.2, 0);
    g.add(crown, hornL, hornR, crest);
  }

  g.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.castShadow = true;
  });
  return g;
}

export function attachEquipment(rig: ArticulatedRig, item: EquipmentAsset, customTransform?: {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}) {
  const socket = rig.sockets[item.socket];
  if (!socket) return;
  const existing = socket.getObjectByName(`slot_${item.slot}`);
  if (existing) socket.remove(existing);

  const holder = new THREE.Group();
  holder.name = `slot_${item.slot}`;
  const t = customTransform ?? item.socketTransform;
  holder.position.set(t.position[0], t.position[1], t.position[2]);
  holder.rotation.set(t.rotation[0], t.rotation[1], t.rotation[2]);
  holder.scale.set(t.scale[0], t.scale[1], t.scale[2]);
  holder.add(buildEquipmentMesh(item));
  socket.add(holder);
}

export function buildMonsterRig(asset: MonsterAsset): ArticulatedRig {
  const baseChar: CharacterAsset = {
    id: asset.id,
    name: asset.name,
    role: asset.archetype === 'butcher_boss' || asset.archetype === 'forge_golem_boss' ? 'barbarian' : 'vanguard',
    source: asset.source,
    license: asset.license,
    height: asset.height,
    primaryColor: asset.primaryColor,
    secondaryColor: '#1e1b2e',
    accentColor: asset.accentColor,
    defaultEquipment: [],
    animations: ['idle', 'run', 'combo1', 'boss_slam', 'hit', 'death'],
  };
  const rig = buildCharacterRig(baseChar);

  if (asset.tier === 'boss') {
    const crownMat = new THREE.MeshStandardMaterial({
      color: asset.accentColor,
      emissive: asset.accentColor,
      emissiveIntensity: 1.35,
    });
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 24), crownMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.28;
    rig.head.add(crown);

    // Archetype signature visual accents
    if (asset.archetype === 'crimson_lord_boss') {
      const wingMat = new THREE.MeshStandardMaterial({
        color: '#881337',
        emissive: '#e11d48',
        emissiveIntensity: 0.7,
        side: THREE.DoubleSide,
      });
      const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 4), wingMat);
      wingL.position.set(-0.55, 0.35, -0.35);
      wingL.rotation.z = 0.65;
      const wingR = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 4), wingMat);
      wingR.position.set(0.55, 0.35, -0.35);
      wingR.rotation.z = -0.65;
      rig.body.add(wingL, wingR);
    } else if (asset.archetype === 'spider_queen_boss') {
      const legMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.6 });
      for (let i = -1; i <= 1; i += 2) {
        for (let k = 0; k < 3; k++) {
          const spLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1.1, 6), legMat);
          spLeg.position.set(i * 0.62, -0.1, (k - 1) * 0.28);
          spLeg.rotation.z = i * 0.75;
          rig.body.add(spLeg);
        }
      }
    }

    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.12, 36),
      new THREE.MeshBasicMaterial({
        color: asset.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.06;
    rig.root.add(auraRing);
    rig.auraRing = auraRing;
  }

  return rig;
}

export function applyProceduralAnim(rig: ArticulatedRig, anim: string, timeSec: number) {
  // Subtle bounce/spin on GLB visual when active
  if (rig.glbVisual && rig.glbVisual.visible) {
    rig.glbVisual.position.y = 0;
    rig.glbVisual.rotation.set(0, 0, 0);
    if (anim === 'run') {
      rig.glbVisual.position.y = Math.abs(Math.sin(timeSec * 10)) * 0.08;
    } else if (anim === 'combo3') {
      rig.glbVisual.rotation.y = (timeSec * 14) % (Math.PI * 2);
    } else if (anim === 'combo1' || anim === 'combo2' || anim === 'boss_slam') {
      rig.glbVisual.rotation.x = Math.sin(timeSec * 14) * 0.2;
    } else if (anim === 'dodge') {
      rig.glbVisual.rotation.x = 0.55;
    } else if (anim === 'death') {
      rig.glbVisual.rotation.x = -Math.PI / 2;
      rig.glbVisual.position.y = 0.25;
    }
  }

  // Reset procedural baseline
  rig.body.position.y = 0.92;
  rig.body.rotation.set(0, 0, 0);
  rig.armL.rotation.set(0, 0, 0);
  rig.armR.rotation.set(0, 0, 0);
  rig.legL.rotation.set(0, 0, 0);
  rig.legR.rotation.set(0, 0, 0);

  if (rig.auraRing) {
    rig.auraRing.rotation.z = timeSec * 1.2;
  }

  if (anim === 'idle') {
    const breathe = Math.sin(timeSec * 2.6) * 0.03;
    rig.body.position.y = 0.92 + breathe;
    rig.armL.rotation.z = 0.08 + breathe;
    rig.armR.rotation.z = -0.08 - breathe;
  } else if (anim === 'run') {
    const s = Math.sin(timeSec * 10);
    rig.body.position.y = 0.92 + Math.abs(s) * 0.06;
    rig.body.rotation.x = 0.12;
    rig.legL.rotation.x = s * 0.75;
    rig.legR.rotation.x = -s * 0.75;
    rig.armL.rotation.x = -s * 0.65;
    rig.armR.rotation.x = s * 0.65;
  } else if (anim === 'combo1') {
    const swing = Math.sin(timeSec * 14);
    rig.body.rotation.y = swing * 0.55;
    rig.armR.rotation.x = -1.4 + swing * 1.1;
    rig.armR.rotation.z = -0.45;
  } else if (anim === 'combo2') {
    const swing = Math.cos(timeSec * 15);
    rig.body.rotation.y = -swing * 0.65;
    rig.armR.rotation.x = -1.2;
    rig.armR.rotation.y = swing * 1.2;
    rig.armL.rotation.x = -0.7;
  } else if (anim === 'combo3') {
    const spin = (timeSec * 12) % (Math.PI * 2);
    rig.body.rotation.y = spin;
    rig.armR.rotation.x = -1.55;
    rig.armL.rotation.x = -1.1;
  } else if (anim === 'cast') {
    const pulse = Math.sin(timeSec * 8) * 0.15;
    rig.armL.rotation.x = -1.7 + pulse;
    rig.armR.rotation.x = -1.7 - pulse;
    rig.body.position.y = 0.96 + Math.abs(pulse) * 0.1;
  } else if (anim === 'dodge') {
    rig.body.rotation.x = 0.95;
    rig.body.position.y = 0.72;
    rig.legL.rotation.x = -0.6;
    rig.legR.rotation.x = 0.5;
  } else if (anim === 'parry') {
    rig.armL.rotation.x = -1.1;
    rig.armL.rotation.y = 0.5;
    rig.armR.rotation.x = -1.0;
    rig.armR.rotation.y = -0.4;
  } else if (anim === 'boss_slam') {
    const slam = Math.sin(timeSec * 6);
    rig.armL.rotation.x = -2.2 + Math.max(0, slam) * 1.8;
    rig.armR.rotation.x = -2.2 + Math.max(0, slam) * 1.8;
    rig.body.position.y = 0.96 + Math.max(0, -slam) * 0.22;
  } else if (anim === 'hit') {
    rig.body.rotation.x = -0.35;
  } else if (anim === 'death') {
    rig.body.rotation.x = -Math.PI / 2;
    rig.body.position.y = 0.22;
  }
}
