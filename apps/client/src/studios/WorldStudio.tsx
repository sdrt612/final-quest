import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { WorldManifestSchema, type LightingPreset, type WorldManifest } from '@final-quest/schemas';
import type { CameraMode } from '@final-quest/shared';
import { CoreEngine, type EngineStats } from '../engine/CoreEngine';
import { buildZoneScene, type BuiltZoneResult } from '../engine/WorldBuilder';
import { CameraRig } from '../camera/CameraRig';

interface WorldStudioProps {
  manifest: WorldManifest;
  onUpdateManifest: (next: WorldManifest) => void;
}

const LIGHTING_OPTIONS: LightingPreset[] = [
  'dawn',
  'day',
  'dusk',
  'night',
  'tavern',
  'cave_crystal',
  'dungeon_obsidian',
];

export const WorldStudio: React.FC<WorldStudioProps> = ({ manifest, onUpdateManifest }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState(manifest.defaultZoneId);
  const [cameraMode, setCameraMode] = useState<CameraMode>('MMO_FREE');
  const [lighting, setLighting] = useState<LightingPreset>('dawn');
  const [showColliders, setShowColliders] = useState(true);
  const [showNavMesh, setShowNavMesh] = useState(true);
  const [showPortals, setShowPortals] = useState(true);
  const [showSpawns, setShowSpawns] = useState(true);
  const [jsonText, setJsonText] = useState(() => JSON.stringify(manifest, null, 2));
  const [validationMsg, setValidationMsg] = useState<string>('Zod Schema 校验通过');
  const [stats, setStats] = useState<EngineStats>({ fps: 60, drawCalls: 0, triangles: 0, geometries: 0 });

  const engineRef = useRef<CoreEngine | null>(null);
  const builtRef = useRef<BuiltZoneResult | null>(null);
  const rigRef = useRef<CameraRig>(new CameraRig());
  const focusPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 8));
  const keysRef = useRef<Set<string>>(new Set());

  const activeZone = manifest.zones.find((z) => z.id === selectedZoneId) ?? manifest.zones[0];

  useEffect(() => {
    setLighting(activeZone.lighting);
    focusPosRef.current.set(activeZone.playerSpawn[0], activeZone.playerSpawn[1], activeZone.playerSpawn[2]);
  }, [activeZone]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new CoreEngine(container);
    engineRef.current = engine;

    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 1.8, 12),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4 })
    );
    marker.name = 'preview_focus_marker';
    engine.scene.add(marker);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      rigRef.current.onMouseDrag(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      rigRef.current.onWheel(e.deltaY);
      setCameraMode(rigRef.current.mode);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'TEXTAREA') return;
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const dom = engine.renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let statsTimer = 0;
    engine.startLoop((dt) => {
      const keys = keysRef.current;
      const moveSpeed = keys.has('ShiftLeft') ? 22 : 12;
      const forward = new THREE.Vector3(-Math.sin(rigRef.current.yaw), 0, -Math.cos(rigRef.current.yaw));
      const right = new THREE.Vector3(Math.cos(rigRef.current.yaw), 0, -Math.sin(rigRef.current.yaw));

      if (keys.has('KeyW')) focusPosRef.current.addScaledVector(forward, moveSpeed * dt);
      if (keys.has('KeyS')) focusPosRef.current.addScaledVector(forward, -moveSpeed * dt);
      if (keys.has('KeyA')) focusPosRef.current.addScaledVector(right, -moveSpeed * dt);
      if (keys.has('KeyD')) focusPosRef.current.addScaledVector(right, moveSpeed * dt);

      const built = builtRef.current;
      if (built) {
        focusPosRef.current.y = built.getGroundHeight(focusPosRef.current.x, focusPosRef.current.z);
        marker.position.set(focusPosRef.current.x, focusPosRef.current.y + 0.9, focusPosRef.current.z);
        marker.visible = rigRef.current.mode !== 'FPP';
        rigRef.current.update(engine.camera, focusPosRef.current, null, built.roofMeshes, dt);
      }

      statsTimer += dt;
      if (statsTimer >= 0.4) {
        statsTimer = 0;
        setStats(engine.getStats());
      }
    });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engine.dispose();
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (builtRef.current) {
      engine.scene.remove(builtRef.current.root);
    }
    const built = buildZoneScene(activeZone);
    built.colliderDebugGroup.visible = showColliders;
    built.navMeshDebugGroup.visible = showNavMesh;
    built.portalDebugGroup.visible = showPortals;
    built.spawnDebugGroup.visible = showSpawns;
    engine.scene.add(built.root);
    builtRef.current = built;
    engine.applyLighting(lighting, activeZone.fogColor, activeZone.fogDensity);
  }, [activeZone, lighting]);

  useEffect(() => {
    const built = builtRef.current;
    if (!built) return;
    built.colliderDebugGroup.visible = showColliders;
    built.navMeshDebugGroup.visible = showNavMesh;
    built.portalDebugGroup.visible = showPortals;
    built.spawnDebugGroup.visible = showSpawns;
  }, [showColliders, showNavMesh, showPortals, showSpawns]);

  const handleCameraMode = (mode: CameraMode) => {
    rigRef.current.setMode(mode);
    setCameraMode(mode);
  };

  const handleApplyJson = () => {
    try {
      const parsed = WorldManifestSchema.parse(JSON.parse(jsonText));
      onUpdateManifest(parsed);
      setValidationMsg(`校验通过：已热重载 ${parsed.zones.length} 个场景分区`);
    } catch (err) {
      setValidationMsg(`Schema 校验失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="workspace-body">
      <aside className="studio-sidebar">
        <div className="panel-card">
          <div className="panel-title">
            <span>场景分区 (Zones)</span>
            <span className={`badge ${activeZone.source}`}>{activeZone.source}</span>
          </div>
          <div className="item-list">
            {manifest.zones.map((z) => (
              <div
                key={z.id}
                className={`list-item ${z.id === activeZone.id ? 'selected' : ''}`}
                onClick={() => setSelectedZoneId(z.id)}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{z.name}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>{z.zoneType}</div>
                </div>
                <span className={`badge ${z.source}`}>{z.rooms.length > 0 ? `${z.rooms.length}室` : '开放'}</span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.5 }}>{activeZone.description}</div>
        </div>

        <div className="panel-card">
          <div className="panel-title">视角模拟 (WASD 漫游 / 拖拽旋转)</div>
          <div className="btn-row">
            {(['FPP', 'ACTION_TPS', 'MMO_FREE', 'ARPG_ISO'] as CameraMode[]).map((m) => (
              <button
                key={m}
                className={`btn ${cameraMode === m ? 'active' : ''}`}
                onClick={() => handleCameraMode(m)}
              >
                {m === 'FPP' ? '第一人称' : m === 'ACTION_TPS' ? '流星越肩' : m === 'MMO_FREE' ? '魔兽自由' : '暗黑俯视'}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-title">调试图层与光照预设</div>
          <div className="btn-row">
            <button className={`btn ${showColliders ? 'active' : ''}`} onClick={() => setShowColliders((v) => !v)}>
              碰撞体
            </button>
            <button className={`btn ${showNavMesh ? 'active' : ''}`} onClick={() => setShowNavMesh((v) => !v)}>
              NavMesh
            </button>
            <button className={`btn ${showPortals ? 'active' : ''}`} onClick={() => setShowPortals((v) => !v)}>
              传送门
            </button>
            <button className={`btn ${showSpawns ? 'active' : ''}`} onClick={() => setShowSpawns((v) => !v)}>
              刷怪点
            </button>
          </div>
          <div className="btn-row">
            {LIGHTING_OPTIONS.map((lp) => (
              <button key={lp} className={`btn ${lighting === lp ? 'active' : ''}`} onClick={() => setLighting(lp)}>
                {lp}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-title">AI Subagent 场景 JSON 热重载</div>
          <textarea
            className="code-editor"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
          />
          <div className="btn-row">
            <button className="btn primary" onClick={handleApplyJson}>
              校验并热重载场景
            </button>
          </div>
          <div style={{ fontSize: 11, color: validationMsg.includes('失败') ? '#f87171' : '#86efac' }}>
            {validationMsg}
          </div>
        </div>
      </aside>

      <div className="viewport-container" ref={mountRef}>
        <div className="stats-pill">
          FPS: {stats.fps} | DrawCalls: {stats.drawCalls} | Tris: {stats.triangles} | Portal:{' '}
          {activeZone.portals.length} | Spawns: {activeZone.spawns.length}
        </div>
      </div>
    </div>
  );
};
