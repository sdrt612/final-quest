import React, { useEffect, useState } from 'react';
import { loadInitialGameData, type LoadedGameData } from './engine/DataLoader';
import { GameView } from './game/GameView';
import { WorldStudio } from './studios/WorldStudio';
import { AssetStudio } from './studios/AssetStudio';
import { QuestStudio } from './studios/QuestStudio';

type AppMode = 'play' | 'world_studio' | 'asset_studio' | 'quest_studio';

export const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('play');
  const [data, setData] = useState<LoadedGameData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadInitialGameData()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  if (error) {
    return (
      <div style={{ padding: 32, color: '#f87171' }}>
        <h2>初始化游戏清单失败</h2>
        <pre>{error}</pre>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#94a3b8' }}>
        正在加载 Final Quest v1.0.1 世界、资产与任务清单...
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand">
          <span>FINAL QUEST</span>
          <span className="brand-badge">v1.0.1 AMMORPG</span>
        </div>

        <nav className="nav-tabs">
          <button className={`nav-tab ${mode === 'play' ? 'active' : ''}`} onClick={() => setMode('play')}>
            ⚔️ 正式游玩 (Play)
          </button>
          <button
            className={`nav-tab ${mode === 'world_studio' ? 'active' : ''}`}
            onClick={() => setMode('world_studio')}
          >
            🗺️ 场景预览器 (全图/室内/山洞/地下城)
          </button>
          <button
            className={`nav-tab ${mode === 'asset_studio' ? 'active' : ''}`}
            onClick={() => setMode('asset_studio')}
          >
            🛡️ 资产预览器 (人物/装备/特效/怪物/Boss)
          </button>
          <button
            className={`nav-tab ${mode === 'quest_studio' ? 'active' : ''}`}
            onClick={() => setMode('quest_studio')}
          >
            📜 任务剧情呈现器 (Quest Studio)
          </button>
        </nav>

        <div style={{ fontSize: 11, color: '#94a3b8' }}>Three.js · Barbarian + 5-Boss Dungeon</div>
      </header>

      {mode === 'play' && <GameView world={data.world} assets={data.assets} quest={data.quest} />}
      {mode === 'world_studio' && (
        <WorldStudio manifest={data.world} onUpdateManifest={(world) => setData({ ...data, world })} />
      )}
      {mode === 'asset_studio' && <AssetStudio registry={data.assets} />}
      {mode === 'quest_studio' && (
        <QuestStudio quest={data.quest} assets={data.assets} onUpdateQuest={(quest) => setData({ ...data, quest })} />
      )}
    </div>
  );
};
