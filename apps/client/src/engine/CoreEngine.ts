import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { LightingPreset } from '@final-quest/schemas';

export interface EngineStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
}

export class CoreEngine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly gltfLoader = new GLTFLoader();

  private static glbTemplateCache = new Map<string, Promise<THREE.Object3D>>();

  private ambientLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private rafId = 0;
  private lastTime = 0;
  private frameCount = 0;
  private fpsAccum = 0;
  private currentFps = 60;
  private resizeObserver: ResizeObserver;
  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0c1220');

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 350);
    this.camera.position.set(0, 8, 16);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    this.ambientLight = new THREE.HemisphereLight('#b6d4ff', '#252130', 0.85);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight('#fff2db', 1.7);
    this.dirLight.position.set(28, 42, 22);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 160;
    const d = 56;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
  }

  applyLighting(preset: LightingPreset, fogColor?: string, fogDensity = 0.01) {
    const configs: Record<
      LightingPreset,
      { bg: string; sky: string; ground: string; dir: string; dirInt: number; ambInt: number }
    > = {
      dawn: { bg: '#1d293b', sky: '#ffd6a5', ground: '#2a3347', dir: '#ffbe76', dirInt: 1.8, ambInt: 0.9 },
      day: { bg: '#26466d', sky: '#cfe8ff', ground: '#374736', dir: '#ffffff', dirInt: 2.1, ambInt: 1.05 },
      dusk: { bg: '#27192d', sky: '#f97316', ground: '#1f162b', dir: '#fb923c', dirInt: 1.5, ambInt: 0.75 },
      night: { bg: '#090d1a', sky: '#475569', ground: '#0f172a', dir: '#93c5fd', dirInt: 0.9, ambInt: 0.55 },
      tavern: { bg: '#1c120d', sky: '#ffbe76', ground: '#2e1c13', dir: '#ff9f43', dirInt: 1.15, ambInt: 0.7 },
      cave_crystal: { bg: '#0b1626', sky: '#38bdf8', ground: '#101828', dir: '#67e8f9', dirInt: 0.95, ambInt: 0.65 },
      dungeon_obsidian: { bg: '#120b1a', sky: '#c084fc', ground: '#1b1326', dir: '#e879f9', dirInt: 0.9, ambInt: 0.6 },
      crimson_catacombs: { bg: '#12080d', sky: '#fb7185', ground: '#1c0d14', dir: '#f97316', dirInt: 0.85, ambInt: 0.58 },
    };

    const cfg = configs[preset] ?? configs.dawn;
    this.scene.background = new THREE.Color(fogColor ?? cfg.bg);
    this.scene.fog = new THREE.FogExp2(fogColor ?? cfg.bg, fogDensity);
    this.ambientLight.color.set(cfg.sky);
    this.ambientLight.groundColor.set(cfg.ground);
    this.ambientLight.intensity = cfg.ambInt;
    this.dirLight.color.set(cfg.dir);
    this.dirLight.intensity = cfg.dirInt;
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  startLoop(onUpdate: (dt: number, elapsed: number) => void) {
    this.lastTime = performance.now();
    const startTime = this.lastTime;
    const step = (now: number) => {
      this.rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.frameCount++;
      this.fpsAccum += dt;
      if (this.fpsAccum >= 0.4) {
        this.currentFps = Math.round(this.frameCount / this.fpsAccum);
        this.frameCount = 0;
        this.fpsAccum = 0;
      }

      onUpdate(dt, (now - startTime) / 1000);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(step);
  }

  getStats(): EngineStats {
    return {
      fps: this.currentFps,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
    };
  }

  async loadGlbFromFile(file: File): Promise<THREE.Group> {
    const buffer = await file.arrayBuffer();
    return new Promise((resolve, reject) => {
      this.gltfLoader.parse(
        buffer,
        '',
        (gltf) => {
          const group = gltf.scene;
          const box = new THREE.Box3().setFromObject(group);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 2.0 / maxDim;
          group.scale.setScalar(scale);
          const box2 = new THREE.Box3().setFromObject(group);
          group.position.y -= box2.min.y;
          resolve(group);
        },
        (err) => reject(err)
      );
    });
  }

  /**
   * Loads an open-source CC0 GLB model with local-first -> remote CC0 fallback and template caching.
   */
  async loadOpenSourceModel(
    localPath?: string,
    remoteUrl?: string,
    targetHeight = 2.0
  ): Promise<THREE.Group | null> {
    const candidates = [localPath, remoteUrl].filter((u): u is string => Boolean(u));
    if (candidates.length === 0) return null;

    for (const url of candidates) {
      try {
        let pending = CoreEngine.glbTemplateCache.get(url);
        if (!pending) {
          pending = new Promise<THREE.Object3D>((resolve, reject) => {
            this.gltfLoader.load(
              url,
              (gltf) => resolve(gltf.scene),
              undefined,
              (err) => reject(err)
            );
          });
          CoreEngine.glbTemplateCache.set(url, pending);
        }
        const template = await pending;
        const cloned = SkeletonUtils.clone(template);
        const wrapper = new THREE.Group();
        wrapper.add(cloned);

        const box = new THREE.Box3().setFromObject(wrapper);
        const size = box.getSize(new THREE.Vector3());
        const h = Math.max(size.y, 0.01);
        const scale = targetHeight / h;
        cloned.scale.setScalar(scale);

        const box2 = new THREE.Box3().setFromObject(wrapper);
        cloned.position.y -= box2.min.y;

        wrapper.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        return wrapper;
      } catch {
        CoreEngine.glbTemplateCache.delete(url);
      }
    }
    return null;
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
