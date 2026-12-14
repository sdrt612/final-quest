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
      const geo = new THREE.RingGeometry(Math.max(0.4, radius * 0.45), radius, 28, 1, -arcAngle / 2, arcAngle);
      const mat = new THREE.MeshBasicMaterial({
        color: vfx.primaryColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -yaw + Math.PI / 2;
      mesh.position.set(origin.x, origin.y + 1.1, origin.z);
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
        new THREE.DodecahedronGeometry(1.05, 0),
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
              yaw - ((vfx.hitboxAngleDeg * Math.PI) / 360),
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
      } else if (item.kind === 'aoe_nova') {
        const s = 0.25 + t * 0.9;
        item.mesh.scale.set(s, 1, s);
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
            mat.opacity = Math.max(0.05, (1 - t) * 0.85);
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
