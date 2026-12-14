# Final Quest (`v1.0.1`)

基于 **Three.js + TypeScript + WebSocket** 开发的**多人在线无锁定动作 MMORPG (AMMORPG)** 框架与 **AI Subagent 3D 资产/场景/剧情可视化预览工作台**。

融合四套可无缝切换的视角与玩法：**魔兽世界 (MMO Free)** + **暗黑破坏神 / 流放之路 2 (ARPG Iso + 词缀辅助石)** + **流星蝴蝶剑 (动作越肩 + 连招/格挡/闪避无敌帧)** + **第一人称沉浸探索 (FPP)**。

## v1.0.1 更新内容

1. **首个完整可玩职业：狂怒野蛮人 (`char_barbarian` · 格罗姆什)**
   - 接入 KayKit CC0-1.0 开源 `Barbarian.glb` 实模，支持程序化骨架无缝回退与血牙双刃巨斧 / 狂怒角盔挂点。
   - 完整实装 **10 个差异化主动/连招技能与专属 3D 攻击特效 (VFX)**：

| 键位 | 技能 ID | 技能名称 | 攻击特效 (`kind`) | 核心机制 |
| :--- | :--- | :--- | :--- | :--- |
| `LMB-1` | `barb_cleave` | 狂怒顺劈 | `slash_trail` | 135° 宽幅血焰扇形横斩 |
| `LMB-2` | `barb_bash` | 野蛮猛击 | `leap_impact` | 重锤砸地冲击波 + 强顿帧 |
| `LMB-3` | `barb_rend` | 撕裂血斩 | `slash_trail` | 210° 大回旋血雾重斩 |
| `1` | `barb_whirlwind` | 狂怒旋风斩 | `slash_trail` | 360° 狂风斩击，清群怪核心 |
| `2` | `barb_leap_slam` | 英勇跃击 | `leap_impact` | 物理位移飞跃 9m + 落地震荡波 |
| `3` | `barb_seismic_slam` | 裂地猛击 | `ground_fissure` | 前方 11m 锥形熔岩岩刺喷发 |
| `4` | `barb_hammer_ancients` | 先祖之锤 | `hammer_smash` | 召唤巨型金焰先祖战锤重砸 |
| `5` | `barb_ancient_spear` | 上古之矛 | `chain_spear` | 16m 锁链穿透投矛并将敌人拽近 |
| `6` | `barb_earthquake` | 山崩地裂 | `meteor_strike` | 7.5m 范围陨石裂地熔岩爆发 |
| `R` | `barb_wrath_berserker` | 狂战之怒 | `rage_burst` | 10秒巨化状态（全伤 +65%、移速 +28%） |

2. **首个完整大型暗黑地下城：猩红哀嚎地牢 (`dungeon_crimson_catacombs`)**
   - **18 个几何精确联通的哥特暗黑房间**（占地 `220 × 240`），包含入口墓门、十字祭坛大厅、**西翼（刑讯室 → 瘟疫下水道 → 蛛母巢穴 → 西侧捷径）**、**东翼（禁书库 → 骸骨栈道 → 炼狱熔炉 → 秘密宝库 + 东侧捷径）**、**中央血祭主道（长桥 → 血之礼拜堂 → 试炼长廊 → 42×44m 猩红王座厅）**。
   - **62 个哥特暗黑道具**（新增铁笼 `cage`、火盆 `brazier`、禁书架 `bookshelf`、血王座 `throne`、骸骨堆 `bone_pile`、悬吊铁链 `chain`）与 **28 处刷怪/Boss点位**，完整探索通关时长 15–25 分钟。
   - **5 个多阶段 Boss**：① 剥皮屠夫·卡扎克、② 瘟疫织网母后·维丝拉、③ 血契大巫妖·马洛斯、④ 熔核铸魂者·伊格尼斯、⑤ 终极 Boss 猩红毁灭领主·巴尔萨泽（3阶段）。
   - **完整暗黑地牢分支剧本 (`quest-graph.json`)**：*《血月哀嚎：猩红地牢的五重封印》*，支持在 `Quest Studio` 交互演播分镜、分支路线选择与 3D 镜头预览。

3. **CC0 开源 3D 资产全量接入**
   - 整合 KayKit Adventurers (`Barbarian/Knight/Mage/Rogue.glb`)、KayKit Skeletons (`Skeleton_Warrior/Mage/Minion/Rogue.glb`) 及 Three.js 官方示例模型，运行时自动按 **本地 `/assets/opensource/*.glb` → 远程 CC0 CORS URL → 程序化骨架** 三级无缝加载。
   - 新增资产一键拉取工具：`npm run assets:download`（自动下载全部 10 个 `.glb` 并生成 `THIRD_PARTY_LICENSES.md`）。

## 快速启动

```bash
# 1. 安装依赖
npm install

# 2. (可选) 将 10 个 CC0 开源 .glb 模型下载到本地离线加速
npm run assets:download

# 3. 校验世界/资产/任务清单并构建全工作区
npm run validate:manifests
npm run build

# 4. 启动前端 (Vite) 与多人权威服务器 (WebSocket :3001)
npm run dev:server
npm run dev:client
```

## 工作区结构

- `packages/schemas`：Zod 清单契约（World / Asset / Quest）
- `packages/shared`：野蛮人 10 技能战斗数值、PoE2 辅助石、装备词缀掉落、多人协议
- `apps/client`：Three.js 渲染引擎、4-CameraRig、3 大预览工作台 (`WorldStudio` / `AssetStudio` / `QuestStudio`) 与 `GameView`
- `apps/server`：20Hz 多人权威状态同步与 Boss AI 服务器
- `tools/asset-pipeline`：清单校验器与开源 CC0 资产下载脚本
