# Final Quest · v1.0

基于 **Three.js + TypeScript + WebSocket** 的多人在线无锁定 **AMMORPG** 框架与完整 v1.0 实现，内置三大面向 **AI Subagent 协同生产** 的实时 3D 预览器（场景预览器、资产与特效预览器、任务剧情呈现器）。

## 核心特性（P0 – P4 完整交付）

1. **四合一可切换视角融合系统 (`CameraRig`)**
   - **F1 第一人称 (`FPP`)**：准星无锁定瞄准、隐藏自身头部模型、沉浸探索建筑室内与山洞。
   - **F2 流星蝴蝶剑式动作越肩 (`ACTION_TPS`)**：近距越肩、支持 `Tab` 目标锁定、翻滚无敌帧 (`Space`)、格挡 (`Q`)、三段轻重连招 (`LMB`)。
   - **F3 魔兽世界式自由环绕 (`MMO_FREE`)**：右键环视、滚轮无级缩放（拉近无缝切入第一人称）。
   - **F4 暗黑破坏神 / 流放之路 2 俯视角 (`ARPG_ISO`)**：鼠标地面射线指向施法与挥砍，建筑屋顶与地下城天花板自动半透明淡出。
2. **三大内置 3D Studio 预览器（与正式游戏共用同一渲染内核）**
   - **🗺️ 场景预览器 (`World Studio`)**：支持全地图大世界（晨曦谷地）+ 可进入建筑内部（铁炉酒馆）+ 语晶山洞 + 模块化黑曜地下城切换；提供碰撞体、NavMesh 寻路图、Portal 传送门、刷怪/Boss 点调试图层、7 种光照预设以及 **AI Subagent `WorldManifest` JSON Zod 校验热重载**。
   - **🛡️ 资产预览器 (`Asset Studio`)**：支持人物、装备（实时 Socket 挂点偏移/旋转微调）、法术与攻击特效（联动 Hitbox 线框）、怪物与三阶段 Boss 预览、1.8m 人形比例标尺、来源标签（`opensource` / `ai-generated` / `procedural`），以及**本地/AI 生成 `.glb/.gltf` 文件即拖即看**。
   - **📜 任务剧情呈现器 (`Quest Studio`)**：可视化任务有向图（DAG）、玩家状态变量模拟（测试分支条件）、3D 实景分镜机位切换、打字机对话演出与 `QuestGraph` JSON 热重载。
3. **无锁定动作战斗、词缀与掉落系统 (`@final-quest/shared`)**
   - 前后端同构的命中判定（扇形/球体/弹道/地面 AOE）、顿帧（Hitstop）与相机震动。
   - PoE2 风格技能辅助石实时生效（多重投射、范围扩大、狂暴增幅、生命偷取）。
   - 暗黑风格随机词缀装备掉落光柱（普通/魔法/稀有/史诗/传说）与三阶段 Boss 预警圈机制战。
4. **权威多人在线服务端 (`@final-quest/server`)**
   - 按区域与副本隔离的 `ZoneRoom`（20Hz 固定 Tick 权威模拟、玩家同步、怪物/Boss 状态机、掉落拾取、`/health` 健康检查），客户端支持一键连入多人服或自动降级为单机本地模拟。

## 目录结构

```text
final-quest/
├── packages/
│   ├── schemas/     # Zod 强校验协议 (WorldManifest / AssetRegistry / QuestGraph)
│   └── shared/      # 前后端共享战斗公式、辅助石词缀、掉落生成与联机协议
├── apps/
│   ├── client/      # Three.js 游戏客户端 + 三大 Studio 预览器 + 默认清单数据
│   └── server/      # Node.js + WebSocket 权威多人分区/副本服务端
└── tools/
    └── asset-pipeline/  # 清单校验脚本 & CC0 开源素材目录工具
```

## 快速启动

```bash
# 1. 安装依赖（Node.js 18+）
npm install

# 2. 构建共享包并校验全部 JSON 清单
npm run build
npm run validate:manifests

# 3. 启动客户端（游戏模式 + 三大预览器）
npm run dev:client

# 4. 可选：另开终端启动多人在线服务端 (ws://localhost:3001)
npm run dev:server
```

## 操控说明

| 按键 | 功能 |
| :--- | :--- |
| `W / A / S / D` | 相对相机方向移动 |
| `鼠标右键拖拽` | 旋转视角 |
| `鼠标滚轮` | 缩放距离（在 FPP / 流星越肩 / 魔兽自由间无缝过渡） |
| `F1` / `F2` / `F3` / `F4` / `V` | 切换 第一人称 / 流星越肩 / 魔兽自由 / 暗黑俯视角 |
| `鼠标左键 (LMB)` | 流星式三段近战连招 |
| `1` / `2` / `3` / `4` | 旋风破 / 烈焰火球 / 冰霜新星 / 天火陨落 |
| `Space` / `Q` / `Tab` / `E` | 翻滚无敌帧 / 格挡 / 锁定目标 / 拾取战利品 |

## 开源免费素材目录

运行 `npm run assets:catalog` 可查看推荐的 CC0/商用友好开源素材来源（KayKit、Quaternius、Kenney、Mixamo、Poly Haven、OpenGameArt），下载的 `.glb` 模型可直接拖入「资产预览器」校验缩放与挂点。
