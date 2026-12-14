import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { QuestGraphSchema, type AssetRegistry, type QuestChoice, type QuestGraph } from '@final-quest/schemas';
import { CoreEngine } from '../engine/CoreEngine';
import {
  applyProceduralAnim,
  attachEquipment,
  buildCharacterRig,
  buildMonsterRig,
  type ArticulatedRig,
} from '../engine/ProceduralModels';

interface QuestStudioProps {
  quest: QuestGraph;
  assets: AssetRegistry;
  onUpdateQuest: (next: QuestGraph) => void;
}

export const QuestStudio: React.FC<QuestStudioProps> = ({ quest, assets, onUpdateQuest }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState(quest.startNodeId);
  const [flags, setFlags] = useState<Record<string, string | number | boolean>>({
    playerLevel: 5,
    crystalBuff: false,
  });
  const [typedText, setTypedText] = useState('');
  const [jsonText, setJsonText] = useState(() => JSON.stringify(quest, null, 2));
  const [validationMsg, setValidationMsg] = useState('QuestGraph DAG 校验通过');

  const engineRef = useRef<CoreEngine | null>(null);
  const actorGroupRef = useRef<THREE.Group>(new THREE.Group());
  const actorRigRef = useRef<ArticulatedRig | null>(null);
  const animNameRef = useRef('idle');
  const camTargetRef = useRef({
    pos: new THREE.Vector3(3, 2, 4),
    lookAt: new THREE.Vector3(0, 1.35, 0),
    fov: 46,
  });

  const currentNode = quest.nodes.find((n) => n.id === currentNodeId) ?? quest.nodes[0];

  useEffect(() => {
    setTypedText('');
    let idx = 0;
    const full = currentNode.text;
    const timer = window.setInterval(() => {
      idx += 2;
      setTypedText(full.slice(0, idx));
      if (idx >= full.length) window.clearInterval(timer);
    }, 20);
    return () => window.clearInterval(timer);
  }, [currentNode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const engine = new CoreEngine(container);
    engine.applyLighting('dusk', '#141122', 0.016);
    engineRef.current = engine;

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 36),
      new THREE.MeshStandardMaterial({ color: '#272438', roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    engine.scene.add(floor);
    engine.scene.add(actorGroupRef.current);

    engine.startLoop((dt, elapsed) => {
      if (actorRigRef.current) {
        applyProceduralAnim(actorRigRef.current, animNameRef.current, elapsed);
      }
      engine.camera.position.lerp(camTargetRef.current.pos, Math.min(1, dt * 4.5));
      engine.camera.fov += (camTargetRef.current.fov - engine.camera.fov) * Math.min(1, dt * 4.5);
      engine.camera.updateProjectionMatrix();
      engine.camera.lookAt(camTargetRef.current.lookAt);
    });

    return () => engine.dispose();
  }, []);

  useEffect(() => {
    const group = actorGroupRef.current;
    group.clear();
    actorRigRef.current = null;
    animNameRef.current = currentNode.speakerAnim ?? 'idle';

    if (currentNode.cameraShot) {
      camTargetRef.current.pos.set(...currentNode.cameraShot.position);
      camTargetRef.current.lookAt.set(...currentNode.cameraShot.lookAt);
      camTargetRef.current.fov = currentNode.cameraShot.fov;
    } else {
      camTargetRef.current.pos.set(2.8, 2.0, 4.2);
      camTargetRef.current.lookAt.set(0, 1.3, 0);
      camTargetRef.current.fov = 46;
    }

    const speakerId = currentNode.speakerAssetId ?? 'char_elder_aldric';
    const charDef = assets.characters.find((c) => c.id === speakerId);
    if (charDef) {
      const rig = buildCharacterRig(charDef);
      for (const eqId of charDef.defaultEquipment) {
        const eq = assets.equipment.find((e) => e.id === eqId);
        if (eq) attachEquipment(rig, eq);
      }
      group.add(rig.root);
      actorRigRef.current = rig;
      return;
    }
    const mobDef = assets.monsters.find((m) => m.id === speakerId);
    if (mobDef) {
      const rig = buildMonsterRig(mobDef);
      group.add(rig.root);
      actorRigRef.current = rig;
    }
  }, [currentNode, assets]);

  const checkChoiceAvailable = (choice: QuestChoice): boolean => {
    return choice.conditions.every((cond) => {
      const val = flags[cond.key];
      if (cond.op === 'eq') return val === cond.value;
      if (cond.op === 'gte') return Number(val ?? 0) >= Number(cond.value);
      if (cond.op === 'lte') return Number(val ?? 0) <= Number(cond.value);
      if (cond.op === 'has') return Boolean(val);
      return true;
    });
  };

  const handleSelectChoice = (choice: QuestChoice) => {
    setFlags((prev) => ({ ...prev, ...choice.setFlags }));
    setCurrentNodeId(choice.nextNodeId);
  };

  const handleApplyJson = () => {
    try {
      const parsed = QuestGraphSchema.parse(JSON.parse(jsonText));
      onUpdateQuest(parsed);
      setCurrentNodeId(parsed.startNodeId);
      setValidationMsg(`校验通过：已加载任务「${parsed.title}」(${parsed.nodes.length} 节点)`);
    } catch (err) {
      setValidationMsg(`校验失败：${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="workspace-body">
      <aside className="studio-sidebar">
        <div className="panel-card">
          <div className="panel-title">
            <span>任务节点拓扑 (DAG)</span>
            <span className={`badge ${quest.source}`}>{quest.source}</span>
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#fbbf24' }}>{quest.title}</div>
          <div className="item-list">
            {quest.nodes.map((node, i) => (
              <div
                key={node.id}
                className={`list-item ${node.id === currentNode.id ? 'selected' : ''}`}
                onClick={() => setCurrentNodeId(node.id)}
              >
                <span>
                  {i + 1}. {node.title}
                </span>
                <span className="badge procedural">{node.type}</span>
              </div>
            ))}
          </div>
          <button className="btn" onClick={() => setCurrentNodeId(quest.startNodeId)}>
            重置到剧情起点
          </button>
        </div>

        <div className="panel-card">
          <div className="panel-title">模拟玩家状态变量 (分支条件测试)</div>
          <div className="field-row">
            <span>playerLevel: {String(flags.playerLevel)}</span>
            <input
              type="range"
              min={1}
              max={60}
              value={Number(flags.playerLevel ?? 1)}
              onChange={(e) => setFlags((f) => ({ ...f, playerLevel: Number(e.target.value) }))}
            />
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8' }}>当前 Flags: {JSON.stringify(flags)}</div>
        </div>

        <div className="panel-card">
          <div className="panel-title">AI Subagent 剧情 JSON 热重载</div>
          <textarea
            className="code-editor"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
          />
          <button className="btn primary" onClick={handleApplyJson}>
            校验并热重载剧情
          </button>
          <div style={{ fontSize: 11, color: validationMsg.includes('失败') ? '#f87171' : '#86efac' }}>
            {validationMsg}
          </div>
        </div>
      </aside>

      <div className="viewport-container" ref={mountRef}>
        <div className="dialogue-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ color: '#fbbf24', fontSize: 14 }}>
              {currentNode.speaker ?? currentNode.title}
            </strong>
            <span className="badge ai-generated">{currentNode.type}</span>
          </div>

          <div style={{ fontSize: 14, lineHeight: 1.65, color: '#f1f5f9', minHeight: 44 }}>{typedText}</div>

          {currentNode.objective && (
            <div
              style={{
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                borderRadius: 8,
                padding: '8px 12px',
                fontSize: 12,
              }}
            >
              任务目标：{currentNode.objective.targetLabel} (0 / {currentNode.objective.requiredCount})
            </div>
          )}

          {currentNode.reward && (
            <div
              style={{
                background: 'rgba(245, 158, 11, 0.15)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                borderRadius: 8,
                padding: '8px 12px',
                fontSize: 12,
              }}
            >
              任务奖励：{currentNode.reward.xp} XP · {currentNode.reward.gold} 金币 · 装备{' '}
              {currentNode.reward.equipmentIds.join(', ')}
            </div>
          )}

          <div className="btn-row">
            {currentNode.choices.length > 0 ? (
              currentNode.choices.map((ch) => {
                const ok = checkChoiceAvailable(ch);
                return (
                  <button
                    key={ch.id}
                    className="btn primary"
                    disabled={!ok}
                    style={{ opacity: ok ? 1 : 0.45 }}
                    onClick={() => handleSelectChoice(ch)}
                  >
                    {ch.label}
                  </button>
                );
              })
            ) : currentNode.nextNodeId ? (
              <button className="btn primary" onClick={() => setCurrentNodeId(currentNode.nextNodeId!)}>
                继续下一幕 →
              </button>
            ) : (
              <button className="btn" onClick={() => setCurrentNodeId(quest.startNodeId)}>
                剧情演示结束 · 重新播放
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
