import * as THREE from 'three';
import type { CameraMode } from '@final-quest/shared';

export class CameraRig {
  mode: CameraMode = 'MMO_FREE';
  yaw = 0;
  pitch = 0.35;
  distance = 9.5;
  shakeAmount = 0;

  private targetPos = new THREE.Vector3();
  private desiredPos = new THREE.Vector3();
  private lookAtPos = new THREE.Vector3();
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  setMode(next: CameraMode) {
    this.mode = next;
    if (next === 'FPP') {
      this.distance = 0.05;
      this.pitch = 0.05;
    } else if (next === 'ACTION_TPS') {
      this.distance = 4.6;
      this.pitch = 0.25;
    } else if (next === 'MMO_FREE') {
      this.distance = 10.5;
      this.pitch = 0.42;
    } else if (next === 'ARPG_ISO') {
      this.distance = 19.5;
      this.pitch = 0.96;
    }
  }

  onWheel(deltaY: number) {
    if (this.mode === 'ARPG_ISO') {
      this.distance = Math.max(12, Math.min(28, this.distance + deltaY * 0.012));
      return;
    }
    this.distance = Math.max(0.05, Math.min(18, this.distance + deltaY * 0.01));
    if (this.distance < 0.8) {
      this.mode = 'FPP';
    } else if (this.distance < 6.5) {
      this.mode = 'ACTION_TPS';
    } else {
      this.mode = 'MMO_FREE';
    }
  }

  onMouseDrag(dx: number, dy: number) {
    const sens = 0.0055;
    this.yaw -= dx * sens;
    if (this.mode === 'ARPG_ISO') {
      this.pitch = Math.max(0.68, Math.min(1.22, this.pitch + dy * sens * 0.6));
    } else {
      this.pitch = Math.max(-0.45, Math.min(1.15, this.pitch + dy * sens));
    }
  }

  triggerShake(intensity: number) {
    this.shakeAmount = Math.max(this.shakeAmount, intensity);
  }

  raycastGround(ndcX: number, ndcY: number, camera: THREE.PerspectiveCamera, planeY = 0): THREE.Vector3 | null {
    this.groundPlane.constant = -planeY;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const out = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, out);
  }

  update(
    camera: THREE.PerspectiveCamera,
    playerPos: THREE.Vector3,
    lockTargetPos: THREE.Vector3 | null,
    roofMeshes: THREE.Mesh[],
    dt: number
  ) {
    const eyeHeight = this.mode === 'FPP' ? 1.62 : 1.45;
    this.targetPos.set(playerPos.x, playerPos.y + eyeHeight, playerPos.z);

    if (lockTargetPos && this.mode === 'ACTION_TPS') {
      const dx = lockTargetPos.x - playerPos.x;
      const dz = lockTargetPos.z - playerPos.z;
      const targetYaw = Math.atan2(dx, dz) + Math.PI;
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 8);
    }

    const targetFov = this.mode === 'ARPG_ISO' ? 42 : this.mode === 'FPP' ? 74 : 58;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    }

    if (this.mode === 'FPP') {
      this.desiredPos.copy(this.targetPos);
      this.lookAtPos.set(
        this.targetPos.x - Math.sin(this.yaw) * Math.cos(this.pitch) * 6,
        this.targetPos.y - Math.sin(this.pitch) * 6,
        this.targetPos.z - Math.cos(this.yaw) * Math.cos(this.pitch) * 6
      );
      camera.position.lerp(this.desiredPos, Math.min(1, dt * 20));
    } else {
      const horiz = Math.cos(this.pitch) * this.distance;
      const vert = Math.sin(this.pitch) * this.distance;
      const shoulderOffset = this.mode === 'ACTION_TPS' ? 0.65 : 0;
      const rightX = Math.cos(this.yaw) * shoulderOffset;
      const rightZ = -Math.sin(this.yaw) * shoulderOffset;

      this.desiredPos.set(
        this.targetPos.x + Math.sin(this.yaw) * horiz + rightX,
        Math.max(playerPos.y + 0.6, this.targetPos.y + vert),
        this.targetPos.z + Math.cos(this.yaw) * horiz + rightZ
      );
      camera.position.lerp(this.desiredPos, Math.min(1, dt * 11));

      if (lockTargetPos && this.mode === 'ACTION_TPS') {
        this.lookAtPos.lerpVectors(this.targetPos, lockTargetPos, 0.4);
      } else {
        this.lookAtPos.copy(this.targetPos);
      }
    }

    if (this.shakeAmount > 0.002) {
      camera.position.x += (Math.random() - 0.5) * this.shakeAmount;
      camera.position.y += (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 2.8);
    }

    camera.lookAt(this.lookAtPos);

    const targetRoofOpacity = this.mode === 'ARPG_ISO' ? 0.14 : 0.96;
    for (const roof of roofMeshes) {
      const mat = roof.material as THREE.MeshStandardMaterial;
      mat.opacity += (targetRoofOpacity - mat.opacity) * Math.min(1, dt * 10);
      roof.visible = mat.opacity > 0.16;
    }
  }
}
