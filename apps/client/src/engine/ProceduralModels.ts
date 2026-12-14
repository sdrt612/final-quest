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
  dispose?: () => void;
}

export function buildCharacterRig(asset: CharacterAsset): ArticulatedRig {
  const root = new THREE.Group();
  root.name = `char_${asset.id}`;
  const scaleFactor = asset.height / 1.8;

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
    emissiveIntensity: 0.2,
  });
  const matSkin = new THREE.MeshStandardMaterial({ color: '#e6c2a5', roughness: 0.7 });

  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.66, 0.3), matPrimary);
  torso.castShadow = true;
  body.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.33), matAccent);
  belt.position.y = -0.25;
  body.add(belt);

  const spineBack = new THREE.Group();
  spineBack.position.set(0, 0.15, -0.18);
  body.add(spineBack);
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.05), matSecondary);
  cape.position.set(0, -0.28, -0.04);
  cape.rotation.x = 0.14;
  cape.castShadow = true;
  spineBack.add(cape);

  const head = new THREE.Group();
  head.position.set(0, 0.48, 0);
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

  const shoulderL = new THREE.Group();
  shoulderL.position.set(-0.36, 0.24, 0);
  body.add(shoulderL);

  const shoulderR = new THREE.Group();
  shoulderR.position.set(0.36, 0.24, 0);
  body.add(shoulderR);

  const armL = new THREE.Group();
  armL.position.set(-0.36, 0.24, 0);
  body.add(armL);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), matSecondary);
  armLMesh.position.y = -0.24;
  armLMesh.castShadow = true;
  armL.add(armLMesh);
  const handL = new THREE.Group();
  handL.position.set(0, -0.52, 0.06);
  armL.add(handL);

  const armR = new THREE.Group();
  armR.position.set(0.36, 0.24, 0);
  body.add(armR);
  const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), matSecondary);
  armRMesh.position.y = -0.24;
  armRMesh.castShadow = true;
  armR.add(armRMesh);
  const handR = new THREE.Group();
  handR.position.set(0, -0.52, 0.06);
  armR.add(handR);

  const legL = new THREE.Group();
  legL.position.set(-0.15, 0.62, 0);
  root.add(legL);
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.2), matSecondary);
  legLMesh.position.y = -0.31;
  legLMesh.castShadow = true;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.15, 0.62, 0);
  root.add(legR);
  const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.2), matSecondary);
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
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  if (item.weaponStyle === 'greatsword') {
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
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.22, 0.37), mainMat);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 6), glowMat);
    crest.position.set(0, 0.22, 0);
    g.add(crown, crest);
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
    role: 'vanguard',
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
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.045, 8, 24),
      new THREE.MeshStandardMaterial({
        color: asset.accentColor,
        emissive: asset.accentColor,
        emissiveIntensity: 1.2,
      })
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.28;
    rig.head.add(crown);

    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.05, 36),
      new THREE.MeshBasicMaterial({
        color: asset.accentColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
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
    const spin = (timeSec * 10) % (Math.PI * 2);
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
