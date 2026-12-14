import * as THREE from 'three';
import type { VfxAsset } from '@final-quest/schemas';

interface ActiveVfx {
  mesh: THREE.Object3D;
  age: number;
  duration: number;
  velocity?: THREE.Vector3;
  kind: VfxAsset['kind'];
  targetRadius: number;
}

export class VfxSystem {
  private scene: THREE.Scene;
  private active: ActiveVfx[] = [];
  private hitboxDebugGroup = new THREE.Group();
  showHitboxes = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.hitboxDebugGroup.name = 'vfx_hitbox_debug';
    this.scene.add(this.hitboxDebugGroup);
  }

  spawnVfx(
    vfx: VfxAsset,
    origin: THREE.Vector3,
    yaw: number,
    options?: { radiusOverride?: number; projectileCount?: number }
  ) {
    const radius = options?.radiusOverride ?? vfx.radius;
    const duration = vfx.durationMs / 1000;

    if (vfx.kind === 'slash_trail') {
      const arcAngle = (vfx.hitboxAngleDeg * Math.PI) / 180;
      const geo = new THREE.RingGeometry(Math.max(0.4, radius * 0.42), radius, 32, 1, -arcAngle / 2, arcAngle);
      const mat = new THREE.MeshBasicMaterial({
        color: vfx.primaryColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -yaw + Math.PI / 2;
      mesh.position.set(origin.x, origin.y + 1.15, origin.z);
      this.scene.add(mesh);
      this.active.push({ mesh, age: 0, duration, kind: vfx.kind, targetRadius: radius });
    } else if (vfx.kind === 'projectile') {
      const count = options?.projectileCount ?? 1;
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.22;
        const shotYaw = yaw + spread;
        const group = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 12, 12),
          new THREE.MeshBasicMaterial({ color: vfx.secondaryColor })
        );
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.52, 12, 12),
          new THREE.MeshBasicMaterial({ color: vfx.primaryColor, transparent: true, opacity: 0.45 })
        );
        group.add(core, halo);
        group.position.set(origin.x, origin.y + 1.25, origin.z);
        this.scene.add(group);
        const vel = new THREE.Vector3(Math.sin(shotYaw) * 24, 0, Math.cos(shotYaw) * 24);
        this.active.push({ mesh: group, age: 0, duration, velocity: vel, kind: vfx.kind, targetRadius: radius });
      }
    } else if (vfx.kind === 'aoe_nova' || vfx.kind === 'telegraph_ring') {
      const group = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.88, radius, 40),
        new THREE.MeshBasicMaterial({
          color: vfx.primaryColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        })
      );
      outer.rotation.x = -Math.PI / 2;
      const inner = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 36),
        new THREE.MeshBasicMaterial({
          color: vfx.secondaryColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.24,
        })
      );
      inner.rotation.x = -Math.PI / 2;
      group.add(outer, inner);
      group.position.set(origin.x, origin.y + 0.12, origin.z);
      this.scene.add(group);
      this.active.push({ mesh: group, age: 0, duration, kind: vfx.kind, targetRadius: radius });
    } else if (vfx.kind === 'meteor_strike') {
      const group = new THREE.Group();
      const meteor = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.1, 0),
        new THREE.MeshStandardMaterial({
          color: vfx.primaryColor,
          emissive: vfx.secondaryColor,
          emissiveIntensity: 1.5,
        })
      );
      meteor.position.y = 14;
      meteor.name = 'meteor_rock';
      const warning = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.85, radius, 40),
        new THREE.MeshBasicMaterial({
          color: vfx.secondaryColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      warning.rotation.x = -Math.PI / 2;
      warning.position.y = 0.1;
      group.add(meteor, warning);
      group.position.set(origin.x, origin.y, origin.z);
      this.scene.add(group);
      this.active.push({ mesh: group, age: 0, duration, kind: vfx.kind, targetRadius: radius });
    } else if (vfx.kind === 'ground_fissure') {
      // Barbarian Seismic Slam: expanding cone of molten rock spikes
      const group = new THREE.Group();
      group.position.set(origin.x, origin.y + 0.05, origin.z);
      group.rotation.y = yaw;
      const spikeMat = new THREE.MeshStandardMaterial({
        color: vfx.primaryColor,
        emissive: vfx.secondaryColor,
        emissiveIntensity: 1.4,
        transparent: true,
        opacity: 0.92,
      });
      for (let i = 1; i <= 7; i++) {
        const dist = (radius * i) / 7;
        for (const side of [-0.32, 0, 0.32]) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32 + i * 0.04, 1.3 + i * 0.16, 5), spikeMat);
          spike.position.set(Math.sin(side) * dist, 0.55, Math.cos(side) * dist);
          spike.rotation.x = 0.22;
          group.add(spike);
        }
      }
      this.scene.add(group);
      this.active.push({ mesh: group, age: 0, duration, kind: vfx.kind, targetRadius: radius });
    } else if (vfx.kind === 'hammer_smash') {
      // Barbarian Hammer of the Ancients: giant spectral warhammer crashing down + shockwave
      const group = new THREE.Group();
      group.position.set(origin.x + Math.sin(yaw) * 2.2, origin.y, origin.z + Math.cos(yaw) * 2.2);
      group.rotation.y = yaw;
      const hammerPivot = new THREE.Group();
      hammerPivot.name = 'hammer_pivot';
      hammerPivot.position.y = 2.6;
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.95, 2.1),
        new THREE.MeshStandardMaterial({
          color: vfx.primaryColor,
          emissive: vfx.secondaryColor,
          emissiveIntensity: 1.6,
          transparent: true,
          opacity: 0.9,
        })
      );
      head.position.set(0, 1.4, 0);
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8),
        new THREE.MeshBasicMaterial({ color: vfx.secondaryColor, transparent: true, opacity: 0.85 })
      );
      hammerPivot.add(handle, head);
      const shock = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.4, radius, 32),
        new THREE.MeshBasicMaterial({
          color: vfx.secondaryColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        })
      );
      shock.rotation.x = -Math.PI / 2;
      shock.position.y = 0.14;
      group.add(hammerPivot, shock);
      this.scene.add(group);
      this.active.push({ mesh: group, age: 0, duration, kind: vfx.kind, targetRadius: radius });
    } else if (vfx.kind === 'chain_spear') {
      // Barbarian Ancient Spear: harpoon lance + chain segments shooting forward
      const group = new THREE.Group();
      group.position.set(origin.x, origin.y + 1.25, origin.z);
      group.rotation.y = yaw;
      const spear = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.6, 6),
        new THREE.MeshStandardMaterial({
          color: vfx.secondaryColor,
          emissive: vfx.primaryColor,
          emissiveIntensity: 1.5,
          transparent: true,
          opacity: 0.95,
        })
      );
      spear.rotation.x = Math.PI / 2;
      spear.position.z = 1.0;
      const chain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 4.0, 6),
        new THREE.MeshBasicMaterial({ color: vfx.primaryColor, transparent: true, opacity: 0.85 })
      );
      chain.rotation.x = Math.PI / 2;
      chain.position.z = -1.4;
      group.add(spear, chain);
      this.scene.add(group);
      const vel = new THREE.Vector3(Math.sin(yaw) * 32, 0, Math.cos(yaw) * 32);
      this.active.push({ mesh: group, age: 0, duration, velocity: vel, kind: vfx.kind, targetRadius: radius });
    } else if (vfx.kind === 'rage_burst') {
      // Barbarian Wrath of the Berserker: crimson flame pillar + rising energy rings
      const group = new THREE.Group();
      group.position.set(origin.x, origin.y, origin.z);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.45, radius * 0.65, 5.2, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: vfx.primaryColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      );
      pillar.position.y = 2.6;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.75, 0.14, 10, 32),
        new THREE.MeshBasicMaterial({ color: vfx.secondaryColor, transparent: true, opacity: 0.95 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.2;
      ring.name = 'rage_ring';
      group.add(pillar, ring);
      this.scene.add(group);
      this.active.push({ mesh: group, age: 0, duration, kind: vfx.kind, targetRadius: radius });
    } else if (vfx.kind === 'leap_impact') {
      // Barbarian Leap Slam / Bash: double shockwave ring + crater flash
      const group = new THREE.Group();
      group.position.set(origin.x, origin.y + 0.14, origin.z);
      const ring1 = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.68, radius, 36),
        new THREE.MeshBasicMaterial({
          color: vfx.primaryColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
        })
      );
      ring1.rotation.x = -Math.PI / 2;
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.55, 0.16, 8, 28),
        new THREE.MeshBasicMaterial({ color: vfx.secondaryColor, transparent: true, opacity: 0.85 })
      );
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = 0.25;
      group.add(ring1, ring2);
      this.scene.add(group);
      this.active.push({ mesh: group, age: 0, duration, kind: vfx.kind, targetRadius: radius });
    }

    if (this.showHitboxes) {
      this.spawnHitboxDebug(vfx, origin, yaw, radius, duration);
    }
  }

  private spawnHitboxDebug(
    vfx: VfxAsset,
    origin: THREE.Vector3,
    yaw: number,
    radius: number,
    duration: number
  ) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#22c55e',
      wireframe: true,
      transparent: true,
      opacity: 0.8,
    });
    const mesh =
      vfx.hitboxShape === 'cone'
        ? new THREE.Mesh(
            new THREE.CylinderGeometry(
              radius,
              radius,
              1.6,
              14,
              1,
              false,
              yaw - (vfx.hitboxAngleDeg * Math.PI) / 360,
              (vfx.hitboxAngleDeg * Math.PI) / 180
            ),
            mat
          )
        : new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), mat);

    mesh.position.set(origin.x, origin.y + 0.9, origin.z);
    this.hitboxDebugGroup.add(mesh);
    this.active.push({ mesh, age: 0, duration, kind: 'buff_aura', targetRadius: radius });
  }

  update(dt: number) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const item = this.active[i];
      item.age += dt;
      const t = Math.min(1, item.age / item.duration);

      if (item.velocity) {
        item.mesh.position.addScaledVector(item.velocity, dt);
      }

      if (item.kind === 'slash_trail') {
        item.mesh.rotation.z += dt * 4.5;
        const s = 0.85 + t * 0.35;
        item.mesh.scale.setScalar(s);
      } else if (item.kind === 'aoe_nova' || item.kind === 'leap_impact') {
        const s = 0.3 + t * 0.95;
        item.mesh.scale.set(s, 1, s);
      } else if (item.kind === 'ground_fissure') {
        item.mesh.scale.set(1, Math.min(1.25, 0.25 + t * 1.4), Math.min(1.1, 0.4 + t * 1.1));
      } else if (item.kind === 'hammer_smash') {
        const pivot = item.mesh.getObjectByName('hammer_pivot');
        if (pivot) {
          pivot.rotation.x = Math.min(Math.PI / 2, t * 2.4 * (Math.PI / 2));
        }
      } else if (item.kind === 'rage_burst') {
        item.mesh.rotation.y += dt * 5;
        const ring = item.mesh.getObjectByName('rage_ring');
        if (ring) ring.position.y = 0.5 + t * 4.2;
      } else if (item.kind === 'meteor_strike') {
        const rock = item.mesh.getObjectByName('meteor_rock');
        if (rock) {
          rock.position.y = Math.max(0.6, 14 * (1 - t * 1.45));
          rock.rotation.x += dt * 5;
          rock.rotation.y += dt * 4;
        }
      }

      item.mesh.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material && 'opacity' in obj.material) {
          const mat = obj.material as THREE.MeshBasicMaterial;
          if (mat.transparent) {
            mat.opacity = Math.max(0.05, (1 - t) * 0.88);
          }
        }
      });

      if (item.age >= item.duration) {
        item.mesh.parent?.remove(item.mesh);
        this.active.splice(i, 1);
      }
    }
  }

  clear() {
    for (const item of this.active) {
      item.mesh.parent?.remove(item.mesh);
    }
    this.active = [];
  }
}
