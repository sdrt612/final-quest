import * as THREE from 'three';
import type { BuildingDef, DungeonRoomDef, PropPlacementDef, ZoneDef } from '@final-quest/schemas';

export interface BuiltZoneResult {
  root: THREE.Group;
  roofMeshes: THREE.Mesh[];
  colliderDebugGroup: THREE.Group;
  navMeshDebugGroup: THREE.Group;
  portalDebugGroup: THREE.Group;
  spawnDebugGroup: THREE.Group;
  colliders: Array<{ x: number; z: number; radius: number }>;
  getGroundHeight: (x: number, z: number) => number;
}

function sampleTerrainHeight(x: number, z: number, amp: number): number {
  if (amp <= 0) return 0;
  const distFromCenter = Math.hypot(x, z);
  const flatMask = Math.min(1, Math.max(0, (distFromCenter - 16) / 18));
  const wave = Math.sin(x * 0.07) * Math.cos(z * 0.07) + Math.sin((x + z) * 0.04) * 0.5;
  return wave * amp * 0.65 * flatMask;
}

export function buildZoneScene(zone: ZoneDef): BuiltZoneResult {
  const root = new THREE.Group();
  root.name = `zone_${zone.id}`;
  const roofMeshes: THREE.Mesh[] = [];
  const colliderDebugGroup = new THREE.Group();
  const navMeshDebugGroup = new THREE.Group();
  const portalDebugGroup = new THREE.Group();
  const spawnDebugGroup = new THREE.Group();
  const colliders: Array<{ x: number; z: number; radius: number }> = [];

  const getGroundHeight = (x: number, z: number) => sampleTerrainHeight(x, z, zone.terrainAmplitude);

  if (zone.zoneType === 'overworld') {
    const [w, d] = zone.bounds;
    const geo = new THREE.PlaneGeometry(w, d, 64, 64);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, getGroundHeight(vx, vz));
    }
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: zone.groundColor, roughness: 0.92, metalness: 0.04 })
    );
    ground.receiveShadow = true;
    root.add(ground);

    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(13, 32),
      new THREE.MeshStandardMaterial({ color: '#585c66', roughness: 0.85 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.04;
    plaza.receiveShadow = true;
    root.add(plaza);
  }

  for (const room of zone.rooms) {
    buildRoom(room, root, roofMeshes);
  }

  for (const bld of zone.buildings) {
    buildBuilding(bld, root, roofMeshes, colliders, colliderDebugGroup);
  }

  for (const prop of zone.props) {
    const y = getGroundHeight(prop.position[0], prop.position[2]) + prop.position[1];
    buildProp(prop, y, root, colliders, colliderDebugGroup);
  }

  for (const portal of zone.portals) {
    const py = getGroundHeight(portal.position[0], portal.position[2]) + portal.position[1];
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(portal.radius * 0.55, 0.14, 12, 32),
      new THREE.MeshStandardMaterial({
        color: portal.seamless ? '#38bdf8' : '#c084fc',
        emissive: portal.seamless ? '#0284c7' : '#9333ea',
        emissiveIntensity: 1.1,
      })
    );
    ring.position.set(portal.position[0], py + 1.5, portal.position[2]);
    root.add(ring);

    const floorPad = new THREE.Mesh(
      new THREE.RingGeometry(portal.radius * 0.65, portal.radius, 28),
      new THREE.MeshBasicMaterial({
        color: portal.seamless ? '#38bdf8' : '#c084fc',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    floorPad.rotation.x = -Math.PI / 2;
    floorPad.position.set(portal.position[0], py + 0.08, portal.position[2]);
    portalDebugGroup.add(floorPad);
  }

  const nodeMap = new Map(zone.navMesh.map((n) => [n.id, n]));
  const navNodeMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
  const linePoints: THREE.Vector3[] = [];
  for (const n of zone.navMesh) {
    const ny = getGroundHeight(n.position[0], n.position[2]) + 0.35;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), navNodeMat);
    sphere.position.set(n.position[0], ny, n.position[2]);
    navMeshDebugGroup.add(sphere);
    for (const nbId of n.neighbors) {
      const nb = nodeMap.get(nbId);
      if (!nb) continue;
      const nby = getGroundHeight(nb.position[0], nb.position[2]) + 0.35;
      linePoints.push(
        new THREE.Vector3(n.position[0], ny, n.position[2]),
        new THREE.Vector3(nb.position[0], nby, nb.position[2])
      );
    }
  }
  if (linePoints.length > 0) {
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    navMeshDebugGroup.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: '#06b6d4' })));
  }

  for (const sp of zone.spawns) {
    const sy = getGroundHeight(sp.position[0], sp.position[2]);
    const color = sp.entityType === 'boss' ? '#ef4444' : sp.entityType === 'npc' ? '#facc15' : '#fb923c';
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.45, 3.2, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5 })
    );
    beacon.position.set(sp.position[0], sy + 1.6, sp.position[2]);
    spawnDebugGroup.add(beacon);
  }

  colliderDebugGroup.visible = false;
  navMeshDebugGroup.visible = false;
  spawnDebugGroup.visible = false;

  root.add(colliderDebugGroup, navMeshDebugGroup, portalDebugGroup, spawnDebugGroup);

  return {
    root,
    roofMeshes,
    colliderDebugGroup,
    navMeshDebugGroup,
    portalDebugGroup,
    spawnDebugGroup,
    colliders,
    getGroundHeight,
  };
}

function buildRoom(room: DungeonRoomDef, root: THREE.Group, roofMeshes: THREE.Mesh[]) {
  const [w, h, d] = room.size;
  const [rx, ry, rz] = room.position;
  const g = new THREE.Group();
  g.position.set(rx, ry, rz);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.4, d),
    new THREE.MeshStandardMaterial({ color: room.floorColor, roughness: 0.85 })
  );
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  g.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: room.wallColor, roughness: 0.82 });
  const wallThick = 0.7;

  const addWall = (side: 'north' | 'south' | 'east' | 'west') => {
    const hasDoor = room.connectors.includes(side);
    const isNS = side === 'north' || side === 'south';
    const span = isNS ? w : d;
    const zOff = side === 'north' ? -d / 2 : side === 'south' ? d / 2 : 0;
    const xOff = side === 'east' ? w / 2 : side === 'west' ? -w / 2 : 0;

    if (!hasDoor) {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(isNS ? span : wallThick, h, isNS ? wallThick : span),
        wallMat
      );
      wall.position.set(xOff, h / 2, zOff);
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.add(wall);
    } else {
      const doorW = Math.min(5.8, span * 0.52);
      const segW = (span - doorW) / 2;
      if (segW > 0.3) {
        for (const dir of [-1, 1]) {
          const seg = new THREE.Mesh(
            new THREE.BoxGeometry(isNS ? segW : wallThick, h, isNS ? wallThick : segW),
            wallMat
          );
          const offset = dir * (doorW / 2 + segW / 2);
          seg.position.set(isNS ? offset : xOff, h / 2, isNS ? zOff : offset);
          seg.castShadow = true;
          g.add(seg);
        }
      }
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(isNS ? doorW : wallThick, h * 0.32, isNS ? wallThick : doorW),
        wallMat
      );
      lintel.position.set(xOff, h * 0.84, zOff);
      g.add(lintel);
    }
  };

  addWall('north');
  addWall('south');
  addWall('east');
  addWall('west');

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.5, d),
    new THREE.MeshStandardMaterial({
      color: room.wallColor,
      roughness: 0.9,
      transparent: true,
      opacity: 0.95,
    })
  );
  ceiling.position.y = h + 0.25;
  g.add(ceiling);
  roofMeshes.push(ceiling);

  const light = new THREE.PointLight(room.lightColor, room.lightIntensity * 14, Math.max(w, d) * 1.45, 1.45);
  light.position.set(0, h - 1.5, 0);
  g.add(light);

  root.add(g);
}

function buildBuilding(
  bld: BuildingDef,
  root: THREE.Group,
  roofMeshes: THREE.Mesh[],
  colliders: Array<{ x: number; z: number; radius: number }>,
  colliderDebug: THREE.Group
) {
  const [w, h, d] = bld.size;
  const g = new THREE.Group();
  g.position.set(bld.position[0], bld.position[1], bld.position[2]);
  g.rotation.y = bld.rotationY;

  const wallMat = new THREE.MeshStandardMaterial({ color: bld.wallColor, roughness: 0.8 });
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.3, d),
    new THREE.MeshStandardMaterial({ color: '#4c3829', roughness: 0.9 })
  );
  floor.position.y = 0.15;
  floor.receiveShadow = true;
  g.add(floor);

  const wallBack = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), wallMat);
  wallBack.position.set(0, h / 2, -d / 2);
  wallBack.castShadow = true;
  g.add(wallBack);

  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.5, h, d), wallMat);
  wallL.position.set(-w / 2, h / 2, 0);
  wallL.castShadow = true;
  g.add(wallL);

  const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.5, h, d), wallMat);
  wallR.position.set(w / 2, h / 2, 0);
  wallR.castShadow = true;
  g.add(wallR);

  const doorW = 3.2;
  const sideW = (w - doorW) / 2;
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, 0.5), wallMat);
  frontL.position.set(-(doorW / 2 + sideW / 2), h / 2, d / 2);
  const frontR = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, 0.5), wallMat);
  frontR.position.set(doorW / 2 + sideW / 2, h / 2, d / 2);
  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(doorW, h * 0.4, 0.5), wallMat);
  frontTop.position.set(0, h * 0.8, d / 2);
  g.add(frontL, frontR, frontTop);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.55, 4),
    new THREE.MeshStandardMaterial({
      color: bld.roofColor,
      roughness: 0.75,
      transparent: true,
      opacity: 0.98,
    })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = h + h * 0.27;
  roof.castShadow = true;
  g.add(roof);
  roofMeshes.push(roof);

  for (const prop of bld.interiorProps) {
    buildProp(prop, 0.3, g, [], colliderDebug);
  }

  root.add(g);

  const debugBox = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', wireframe: true })
  );
  debugBox.position.set(bld.position[0], h / 2, bld.position[2]);
  debugBox.rotation.y = bld.rotationY;
  colliderDebug.add(debugBox);
  if (!bld.enterable) {
    colliders.push({ x: bld.position[0], z: bld.position[2], radius: Math.max(w, d) * 0.5 });
  }
}

function buildProp(
  prop: PropPlacementDef,
  worldY: number,
  parent: THREE.Group,
  colliders: Array<{ x: number; z: number; radius: number }>,
  colliderDebug: THREE.Group
) {
  const g = new THREE.Group();
  g.position.set(prop.position[0], worldY, prop.position[2]);
  g.rotation.y = prop.rotationY;
  g.scale.setScalar(prop.scale);

  let colliderRadius = 0.8 * prop.scale;

  if (prop.kind === 'tree') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 })
    );
    trunk.position.y = 1.3;
    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(1.7, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: '#245232', roughness: 0.85 })
    );
    leaves.position.y = 3.8;
    trunk.castShadow = leaves.castShadow = true;
    g.add(trunk, leaves);
    colliderRadius = 0.7 * prop.scale;
  } else if (prop.kind === 'rock') {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({ color: '#5c6470', roughness: 0.92 })
    );
    rock.position.y = 0.55;
    rock.castShadow = true;
    g.add(rock);
    colliderRadius = 0.9 * prop.scale;
  } else if (prop.kind === 'crystal') {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: prop.color ?? '#38bdf8',
        emissive: prop.emissive ?? '#0284c7',
        emissiveIntensity: 1.2,
        roughness: 0.15,
      })
    );
    crystal.scale.set(0.7, 1.8, 0.7);
    crystal.position.y = 1.1;
    g.add(crystal);
  } else if (prop.kind === 'pillar') {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.65, 6.5, 10),
      new THREE.MeshStandardMaterial({ color: '#474359', roughness: 0.8 })
    );
    pillar.position.y = 3.25;
    pillar.castShadow = true;
    g.add(pillar);
    colliderRadius = 0.65 * prop.scale;
  } else if (prop.kind === 'torch' || prop.kind === 'campfire') {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.75, 7),
      new THREE.MeshBasicMaterial({ color: prop.emissive ?? '#ff8822' })
    );
    flame.position.y = prop.kind === 'campfire' ? 0.45 : 0.2;
    const pt = new THREE.PointLight(prop.emissive ?? '#ff8822', 12, 14, 1.6);
    pt.position.y = 0.8;
    g.add(flame, pt);
  } else if (prop.kind === 'brazier') {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.35, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: '#27272a', metalness: 0.7, roughness: 0.4 })
    );
    bowl.position.y = 0.5;
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.9, 7),
      new THREE.MeshBasicMaterial({ color: prop.emissive ?? '#ff5511' })
    );
    fire.position.y = 1.25;
    const pt = new THREE.PointLight(prop.emissive ?? '#ff5511', 15, 18, 1.5);
    pt.position.y = 1.6;
    g.add(bowl, fire, pt);
    colliderRadius = 0.65 * prop.scale;
  } else if (prop.kind === 'cage') {
    const ironMat = new THREE.MeshStandardMaterial({ color: '#3f3f46', metalness: 0.8, roughness: 0.4 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.4), ironMat);
    top.position.y = 2.4;
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.4), ironMat);
    bottom.position.y = 0.1;
    g.add(top, bottom);
    for (const bx of [-0.6, 0, 0.6]) {
      for (const bz of [-0.6, 0.6]) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), ironMat);
        bar.position.set(bx, 1.25, bz);
        g.add(bar);
      }
    }
    colliderRadius = 0.9 * prop.scale;
  } else if (prop.kind === 'bookshelf') {
    const woodMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.85 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.7), woodMat);
    frame.position.y = 1.8;
    const books = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 3.1, 0.55),
      new THREE.MeshStandardMaterial({ color: '#581c87', roughness: 0.7 })
    );
    books.position.set(0, 1.8, 0.12);
    g.add(frame, books);
    colliderRadius = 1.2 * prop.scale;
  } else if (prop.kind === 'throne') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#2b131c', metalness: 0.4, roughness: 0.55 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: prop.emissive ?? '#e11d48',
      emissive: prop.emissive ?? '#e11d48',
      emissiveIntensity: 1.1,
    });
    const dais = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 2.6), stoneMat);
    dais.position.y = 0.25;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.4), stoneMat);
    seat.position.y = 0.95;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.6, 0.4), stoneMat);
    back.position.set(0, 2.3, -0.55);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    crest.position.set(0, 4.3, -0.55);
    g.add(dais, seat, back, crest);
    colliderRadius = 1.6 * prop.scale;
  } else if (prop.kind === 'bone_pile') {
    const boneMat = new THREE.MeshStandardMaterial({ color: '#d6d3c4', roughness: 0.8 });
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), boneMat);
    mound.scale.set(1.4, 0.5, 1.3);
    mound.position.y = 0.25;
    g.add(mound);
  } else if (prop.kind === 'chain') {
    const chainMat = new THREE.MeshStandardMaterial({ color: '#52525b', metalness: 0.85, roughness: 0.35 });
    for (let i = 0; i < 6; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 12), chainMat);
      link.position.y = 2.8 + i * 0.55;
      link.rotation.y = (i % 2) * (Math.PI / 2);
      g.add(link);
    }
  } else if (prop.kind === 'table') {
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.16, 1.2),
      new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.8 })
    );
    top.position.y = 0.85;
    g.add(top);
    colliderRadius = 1.1 * prop.scale;
  } else if (prop.kind === 'anvil' || prop.kind === 'altar') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.0, 1.0),
      new THREE.MeshStandardMaterial({
        color: prop.kind === 'altar' ? '#3b2c4d' : '#334155',
        emissive: prop.emissive ?? '#000000',
        emissiveIntensity: prop.emissive ? 0.65 : 0,
      })
    );
    base.position.y = 0.5;
    g.add(base);
  } else if (prop.kind === 'stalactite') {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: '#3b485e', roughness: 0.9 })
    );
    cone.rotation.x = Math.PI;
    g.add(cone);
  } else if (prop.kind === 'banner') {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6),
      new THREE.MeshStandardMaterial({ color: '#64748b' })
    );
    pole.position.y = 1.8;
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.6, 0.06),
      new THREE.MeshStandardMaterial({ color: prop.color ?? '#dc2626' })
    );
    cloth.position.set(0.45, 2.5, 0);
    g.add(pole, cloth);
  } else {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.9, 0.9),
      new THREE.MeshStandardMaterial({ color: '#785a3a', roughness: 0.85 })
    );
    box.position.y = 0.45;
    g.add(box);
  }

  parent.add(g);

  if (prop.collidable && colliders) {
    colliders.push({ x: prop.position[0], z: prop.position[2], radius: colliderRadius });
    const dbg = new THREE.Mesh(
      new THREE.CylinderGeometry(colliderRadius, colliderRadius, 1.8, 12),
      new THREE.MeshBasicMaterial({ color: '#22c55e', wireframe: true })
    );
    dbg.position.set(prop.position[0], worldY + 0.9, prop.position[2]);
    colliderDebug.add(dbg);
  }
}
