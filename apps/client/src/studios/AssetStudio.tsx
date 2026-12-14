import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AssetRegistry } from '@final-quest/schemas';
import { CoreEngine, type EngineStats } from '../engine/CoreEngine';
import {
  applyProceduralAnim,
  attachEquipment,
  attachOpenSourceGlbToRig,
  buildCharacterRig,
  buildEquipmentMesh,
  buildMonsterRig,
  setRigVisualMode,
  type ArticulatedRig,
} from '../engine/ProceduralModels';
import { VfxSystem } from '../engine/VfxSystem';

interface AssetStudioProps {
  registry: AssetRegistry;
}

type AssetTab = 'characters' | 'equipment' | 'vfx' | 'monsters';

export const AssetStudio: React.FC<AssetStudioProps> = ({ registry }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [tab, setTab] = useState<AssetTab>('characters');
  const [selectedCharId, setSelectedCharId] = useState(registry.characters[0]?.id ?? '');
  const [selectedEqId, setSelectedEqId] = useState(registry.equipment[0]?.id ?? '');
  const [selectedVfxId, setSelectedVfxId] = useState(registry.vfx[0]?.id ?? '');
  const [selectedMobId, setSelectedMobId] = useState(registry.monsters[0]?.id ?? '');

  const [animName, setAnimName] = useState('idle');
  const [animSpeed, setAnimSpeed] = useState(1.0);
  const [playing, setPlaying] = useState(true);
  const [showHitboxes, setShowHitboxes] = useState(true);
  const [showScaleRef, setShowScaleRef] = useState(true);
  const [useOpenSourceGlb, setUseOpenSourceGlb] = useState(true);
  const [bossPhase, setBossPhase] = useState(1);
  const [socketOffset, setSocketOffset] = useState<[number, number, number]>([0, 0.05, 0.25]);
  const [socketRotX, setSocketRotX] = useState(1.3);
  const [glbStatus, setGlbStatus] = useState<string>('支持 CC0 开源 GLB 实模预览或上传外部 .glb 模型');
  const [stats, setStats] = useState<EngineStats>({ fps: 60, drawCalls: 0, triangles: 0, geometries: 0 });

  const engineRef = useRef<CoreEngine | null>(null);
  const vfxRef = useRef<VfxSystem | null>(null);
  const stageGroupRef = useRef<THREE.Group>(new THREE.Group());
  const activeRigRef = useRef<ArticulatedRig | null>(null);
  const scaleRefMeshRef = useRef<THREE.Mesh | null>(null);
  const orbitYawRef = useRef(0.5);
  const orbitDistRef = useRef(5.8);
  const animRef = useRef({ name: 'idle', speed: 1.0, playing: true, time: 0 });

  useEffect(() => {
    animRef.current.name = animName;
    animRef.current.speed = animSpeed;
    animRef.current.playing = playing;
  }, [animName, animSpeed, playing]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new CoreEngine(container);
    engine.applyLighting('day', '#101624', 0.014);
    engineRef.current = engine;

    const vfx = new VfxSystem(engine.scene);
    vfx.showHitboxes = true;
    vfxRef.current = vfx;

    const grid = new THREE.GridHelper(16, 16, '#334155', '#1e293b');
    engine.scene.add(grid);
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.7, 0.2, 32),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6, metalness: 0.3 })
    );
    pedestal.position.y = -0.1;
    pedestal.receiveShadow = true;
    engine.scene.add(pedestal);

    const refMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 1.8, 12),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.55 })
    );
    refMesh.position.set(-2.2, 0.9, 0);
    engine.scene.add(refMesh);
    scaleRefMeshRef.current = refMesh;

    engine.scene.add(stageGroupRef.current);

    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      orbitYawRef.current -= (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitDistRef.current = Math.max(2.5, Math.min(14, orbitDistRef.current + e.deltaY * 0.008));
    };

    const dom = engine.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let statsTimer = 0;
    engine.startLoop((dt) => {
      if (animRef.current.playing) {
        animRef.current.time += dt * animRef.current.speed;
      }
      if (activeRigRef.current) {
        applyProceduralAnim(activeRigRef.current, animRef.current.name, animRef.current.time);
      }
      vfx.update(dt);

      const d = orbitDistRef.current;
      engine.camera.position.set(Math.sin(orbitYawRef.current) * d, d * 0.42 + 0.6, Math.cos(orbitYawRef.current) * d);
      engine.camera.lookAt(0, 1.2, 0);

      statsTimer += dt;
      if (statsTimer >= 0.4) {
        statsTimer = 0;
        setStats(engine.getStats());
      }
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
      engine.dispose();
    };
  }, []);

  useEffect(() => {
    if (vfxRef.current) vfxRef.current.showHitboxes = showHitboxes;
  }, [showHitboxes]);

  useEffect(() => {
    if (scaleRefMeshRef.current) scaleRefMeshRef.current.visible = showScaleRef;
  }, [showScaleRef]);

  useEffect(() => {
    if (activeRigRef.current) {
      setRigVisualMode(activeRigRef.current, useOpenSourceGlb);
    }
  }, [useOpenSourceGlb]);

  useEffect(() => {
    let cancelled = false;
    const stage = stageGroupRef.current;
    const engine = engineRef.current;
    stage.clear();
    activeRigRef.current = null;

    if (tab === 'characters' || tab === 'vfx') {
      const charDef = registry.characters.find((c) => c.id === selectedCharId) ?? registry.characters[0];
      if (!charDef) return;
      const rig = buildCharacterRig(charDef);
      for (const eqId of charDef.defaultEquipment) {
        const eq = registry.equipment.find((e) => e.id === eqId);
        if (eq) attachEquipment(rig, eq);
      }
      const eqSelected = registry.equipment.find((e) => e.id === selectedEqId);
      if (eqSelected && tab === 'characters') {
        attachEquipment(rig, eqSelected, {
          position: socketOffset,
          rotation: [socketRotX, 0, 0],
          scale: [1, 1, 1],
        });
      }
      stage.add(rig.root);
      activeRigRef.current = rig;

      if (engine && (charDef.localModelPath || charDef.modelUrl)) {
        setGlbStatus(`正在加载开源 CC0 模型：${charDef.name}...`);
        engine.loadOpenSourceModel(charDef.localModelPath, charDef.modelUrl, charDef.height).then((glb) => {
          if (cancelled) return;
          if (glb) {
            attachOpenSourceGlbToRig(rig, glb);
            setRigVisualMode(rig, useOpenSourceGlb);
            setGlbStatus(`已加载 CC0 开源 GLB (${charDef.license})：${charDef.name}`);
          } else {
            setGlbStatus(`开源 GLB 离线回退：当前展示程序化骨架 (${charDef.name})`);
          }
        });
      }
    } else if (tab === 'equipment') {
      const eq = registry.equipment.find((e) => e.id === selectedEqId) ?? registry.equipment[0];
      if (!eq) return;
      const mesh = buildEquipmentMesh(eq);
      mesh.position.y = 0.8;
      mesh.scale.setScalar(1.4);
      stage.add(mesh);
    } else if (tab === 'monsters') {
      const mob = registry.monsters.find((m) => m.id === selectedMobId) ?? registry.monsters[0];
      if (!mob) return;
      const rig = buildMonsterRig(mob);
      if (mob.phases.length > 0 && rig.auraRing) {
        const ph = mob.phases.find((p) => p.phase === bossPhase) ?? mob.phases[0];
        if (ph) {
          (rig.auraRing.material as THREE.MeshBasicMaterial).color.set(ph.auraColor);
        }
      }
      stage.add(rig.root);
      activeRigRef.current = rig;

      if (engine && (mob.localModelPath || mob.modelUrl)) {
        setGlbStatus(`正在加载怪物开源 CC0 模型：${mob.name}...`);
        engine.loadOpenSourceModel(mob.localModelPath, mob.modelUrl, mob.height).then((glb) => {
          if (cancelled) return;
          if (glb) {
            attachOpenSourceGlbToRig(rig, glb);
            setRigVisualMode(rig, useOpenSourceGlb);
            setGlbStatus(`已加载 CC0 开源 GLB (${mob.license})：${mob.name}`);
          } else {
            setGlbStatus(`开源 GLB 离线回退：当前展示程序化骨架 (${mob.name})`);
          }
        });
      }
    }

    return () => {
      cancelled = true;
    };
  }, [tab, selectedCharId, selectedEqId, selectedMobId, bossPhase, socketOffset, socketRotX, registry]);

  const triggerSelectedVfx = () => {
    const vfxDef = registry.vfx.find((v) => v.id === selectedVfxId) ?? registry.vfx[0];
    if (!vfxDef || !vfxRef.current) return;
    vfxRef.current.spawnVfx(vfxDef, new THREE.Vector3(0, 0, 0), 0);
  };

  const handleGlbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !engineRef.current) return;
    try {
      const group = await engineRef.current.loadGlbFromFile(file);
      stageGroupRef.current.clear();
      activeRigRef.current = null;
      stageGroupRef.current.add(group);
      setGlbStatus(`已加载外部 GLB：${file.name}（自动归一化至 2m 高度）`);
    } catch (err) {
      setGlbStatus(`GLB 解析失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const currentMob = registry.monsters.find((m) => m.id === selectedMobId);

  return (
    <div className="workspace-body">
      <aside className="studio-sidebar">
        <div className="panel-card">
          <div className="panel-title">资产分类 (Asset Studio v1.0.1)</div>
          <div className="btn-row">
            <button className={`btn ${tab === 'characters' ? 'active' : ''}`} onClick={() => setTab('characters')}>
              人物/换装
            </button>
            <button className={`btn ${tab === 'equipment' ? 'active' : ''}`} onClick={() => setTab('equipment')}>
              装备
            </button>
            <button className={`btn ${tab === 'vfx' ? 'active' : ''}`} onClick={() => setTab('vfx')}>
              法术特效 ({registry.vfx.length})
            </button>
            <button className={`btn ${tab === 'monsters' ? 'active' : ''}`} onClick={() => setTab('monsters')}>
              怪物/Boss ({registry.monsters.length})
            </button>
          </div>
          <div className="btn-row">
            <button
              className={`btn ${useOpenSourceGlb ? 'active' : ''}`}
              onClick={() => setUseOpenSourceGlb((v) => !v)}
            >
              {useOpenSourceGlb ? '✓ 开源 CC0 GLB 实模' : '程序化骨架模式'}
            </button>
          </div>
        </div>

        {tab === 'characters' && (
          <div className="panel-card">
            <div className="panel-title">人物列表</div>
            <div className="item-list">
              {registry.characters.map((c) => (
                <div
                  key={c.id}
                  className={`list-item ${c.id === selectedCharId ? 'selected' : ''}`}
                  onClick={() => setSelectedCharId(c.id)}
                >
                  <span>{c.name}</span>
                  <span className={`badge ${c.source}`}>{c.source}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {(tab === 'characters' || tab === 'equipment') && (
          <div className="panel-card">
            <div className="panel-title">装备与挂点 Socket 微调</div>
            <div className="item-list">
              {registry.equipment.map((eq) => (
                <div
                  key={eq.id}
                  className={`list-item ${eq.id === selectedEqId ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedEqId(eq.id);
                    setSocketOffset([...eq.socketTransform.position]);
                    setSocketRotX(eq.socketTransform.rotation[0]);
                  }}
                >
                  <span>
                    {eq.name} ({eq.socket})
                  </span>
                  <span className={`badge ${eq.source}`}>{eq.source}</span>
                </div>
              ))}
            </div>
            <div className="field-row">
              <span>Z 偏移 {socketOffset[2].toFixed(2)}</span>
              <input
                type="range"
                min={-0.6}
                max={0.8}
                step={0.02}
                value={socketOffset[2]}
                onChange={(e) => setSocketOffset([socketOffset[0], socketOffset[1], Number(e.target.value)])}
              />
            </div>
            <div className="field-row">
              <span>X 旋转 {socketRotX.toFixed(2)}</span>
              <input
                type="range"
                min={-3.14}
                max={3.14}
                step={0.05}
                value={socketRotX}
                onChange={(e) => setSocketRotX(Number(e.target.value))}
              />
            </div>
          </div>
        )}

        {tab === 'vfx' && (
          <div className="panel-card">
            <div className="panel-title">法术与攻击特效 (含野蛮人 10 技能 VFX)</div>
            <div className="item-list">
              {registry.vfx.map((v) => (
                <div
                  key={v.id}
                  className={`list-item ${v.id === selectedVfxId ? 'selected' : ''}`}
                  onClick={() => setSelectedVfxId(v.id)}
                >
                  <span>{v.name}</span>
                  <span className={`badge ${v.source}`}>{v.kind}</span>
                </div>
              ))}
            </div>
            <div className="btn-row">
              <button className="btn primary" onClick={triggerSelectedVfx}>
                释放特效预览
              </button>
              <button className={`btn ${showHitboxes ? 'active' : ''}`} onClick={() => setShowHitboxes((v) => !v)}>
                Hitbox 线框
              </button>
            </div>
          </div>
        )}

        {tab === 'monsters' && (
          <div className="panel-card">
            <div className="panel-title">怪物 & 5大猩红地牢 Boss</div>
            <div className="item-list">
              {registry.monsters.map((m) => (
                <div
                  key={m.id}
                  className={`list-item ${m.id === selectedMobId ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedMobId(m.id);
                    setBossPhase(1);
                  }}
                >
                  <span>{m.name}</span>
                  <span className={`badge ${m.source}`}>{m.tier}</span>
                </div>
              ))}
            </div>
            {currentMob && currentMob.phases.length > 0 && (
              <div className="btn-row">
                {currentMob.phases.map((ph) => (
                  <button
                    key={ph.phase}
                    className={`btn ${bossPhase === ph.phase ? 'active' : ''}`}
                    onClick={() => setBossPhase(ph.phase)}
                  >
                    P{ph.phase} {ph.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="panel-card">
          <div className="panel-title">动画播放器与 1.8m 比例标尺</div>
          <div className="btn-row">
            {['idle', 'run', 'combo1', 'combo2', 'combo3', 'cast', 'dodge', 'parry', 'boss_slam', 'death'].map((a) => (
              <button key={a} className={`btn ${animName === a ? 'active' : ''}`} onClick={() => setAnimName(a)}>
                {a}
              </button>
            ))}
          </div>
          <div className="field-row">
            <span>倍速 {animSpeed.toFixed(1)}x</span>
            <input
              type="range"
              min={0.1}
              max={2.0}
              step={0.1}
              value={animSpeed}
              onChange={(e) => setAnimSpeed(Number(e.target.value))}
            />
            <button className="btn" onClick={() => setPlaying((p) => !p)}>
              {playing ? '暂停' : '播放'}
            </button>
          </div>
          <button className={`btn ${showScaleRef ? 'active' : ''}`} onClick={() => setShowScaleRef((v) => !v)}>
            {showScaleRef ? '隐藏' : '显示'} 1.8m 人形参照标尺
          </button>
        </div>

        <div className="panel-card">
          <div className="panel-title">本地 / AI 生成 GLB 即时预览</div>
          <input type="file" accept=".glb,.gltf" onChange={handleGlbUpload} style={{ color: '#cbd5e1', fontSize: 11 }} />
          <div style={{ fontSize: 11, color: '#94a3b8' }}>{glbStatus}</div>
        </div>
      </aside>

      <div className="viewport-container" ref={mountRef}>
        <div className="stats-pill">
          FPS: {stats.fps} | DrawCalls: {stats.drawCalls} | Tris: {stats.triangles} | 拖拽旋转 · 滚轮缩放
        </div>
      </div>
    </div>
  );
};
