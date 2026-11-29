# 谜溯 CG · 资产索引

- 基准仓库：`https://github.com/Cjh-y/misu`
- 基准分支：`codex/rebuild`
- 审计 commit：`cbd97f155fbba041df1fe550a96f0ae2903e96b2`（2026-11-28）
- 审计日期：2026-11-29
- 规则：本地工作区存在未提交改动；本索引全部来自 `origin/codex/rebuild`，不使用本地实验产物。
- 机器可读版本：`cg/assets/asset-index.json`（由 `node cg/tools/build-asset-index.mjs` 生成，含 41 个远端 PNG 的路径、尺寸、类别、字节数与 alpha 信息）。

## 1. 角色素材

| 角色 | 头像来源 | 全身来源 | 头像格位 | 状态 |
|---|---|---|---:|---|
| Sherlock Holmes 福尔摩斯 | `public/assets/art/characters/portraits/cast-contact-sheet.png` | `public/assets/art/characters/sprites/holmes-phase16.png`（4×4） | 第 1 格 | 可用 |
| Dr. Watson 华生 | 同上 | `public/assets/art/characters/sprites/watson.png`（4×4） | 第 2 格 | 可用 |
| Irene Vale 艾琳·维尔 | 同上 | 无 | 第 3 格 | 头像可用，全身缺失 |
| Lydia 莉迪亚 | 同上 | 无 | 第 4 格 | 头像可用，全身缺失 |
| Dr. Grayson 格雷森医生 | 同上 | 无 | 第 5 格（下排左） | 头像可用，全身缺失 |
| Martha Reed 玛莎·里德 | 同上 | 无 | 第 6 格（下排中） | 头像可用，全身缺失 |
| Lestrade 莱斯特雷德 | 同上 | 无 | 第 7 格（下排右） | 头像可用，全身缺失 |

头像表尺寸：1774×887；游戏内以 `400% 200%` 背景定位，确认为 4 列 × 2 行布局。
- 第 3 格是艾琳（蓝裙、蕾丝高领），对应代码 `portraitIndex === 2`。
- 第 4 格是莉迪亚（酒红露肩裙、黑色颈饰），为姐姐角色，游戏对话未使用该格。

## 2. 场景素材

| 场景 | 文件 | 尺寸 | 世界尺寸 | 状态 |
|---|---|---:|---:|---|
| 贝克街 221B | `public/assets/art/environments/rooms/221b-room-base.png` | 1536×1024 | 480×320 | 可用 |
| 贝克街家具层 | `public/assets/art/props/221b-final-furniture.png` | 1536×1024 | — | 可用 |
| 贝克街雨窗 | `public/assets/art/props/baker-rain-window.png` | 1312×1199 | — | 可用 |
| 贝克街门叶 | `public/assets/art/environments/rooms/layers/221b-door-leaf.png` | 1024×1536 | — | 可用 |
| 庄园走廊 | `public/assets/art/environments/rooms/manor-corridor-room-base.png` | 1881×836 | 720×320 | 可用 |
| 走廊装饰图集 | `public/assets/art/props/manor-corridor-decor.png` | 1536×1024 | — | 可用 |
| 莉迪亚旧房 | `public/assets/art/environments/rooms/lydia-bedroom-room-base.png` | 1536×1024 | 480×320 | 可用 |
| 莉迪亚旧房（组合稿） | `public/assets/art/environments/rooms/lydia-bedroom-phase16.png` | 1536×1024 | 480×320 | 可用，与 room-base 视觉一致 |
| 莉迪亚门叶 | `public/assets/art/environments/rooms/layers/lydia-bedroom-door-leaf.png` | 105×280 | — | 可用 |
| 通用维多利亚室内 tile | `public/assets/art/tilesets/victorian-interior-tiles.png` | 1536×1024 | — | 可用 |

## 3. 道具素材

| 道具 | 文件 | 尺寸 |
|---|---|---:|
| 假铃绳 | `public/assets/art/props/fake-bell-rope.png` | 1024×1536 |
| 莉迪亚房间道具图集 | `public/assets/art/props/lydia-bedroom-props.png` | 1536×1024 |
| 莉迪亚洗手台 | `public/assets/art/props/lydia-washstand.png` | 746×1008 |
| 床 | `public/assets/art/props/lydia-world/camera-locked/bed.png` | 718×1295 |
| 床头柜 | `public/assets/art/props/lydia-world/camera-locked/nightstand.png` | 481×902 |
| 衣柜 | `public/assets/art/props/lydia-world/camera-locked/wardrobe.png` | 784×1343 |
| 书桌 | `public/assets/art/props/lydia-world/camera-locked/desk.png` | 1016×847 |
| 椅子 | `public/assets/art/props/lydia-world/camera-locked/chair.png` | 822×929 |
| 镜子 | `public/assets/art/props/lydia-world/camera-locked/mirror.png` | 402×981 |
| 保险箱 | `public/assets/art/props/lydia-world/camera-locked/safe.png` | 787×1107 |
| 地毯 | `public/assets/art/props/lydia-world/rug.png` | 613×297 |
| 通气孔 | `public/assets/art/props/lydia-world/vent.png` | 191×165 |

## 4. 证据素材

| 证据 | 内容 | 来源 | 独立图 |
|---|---|---|---|
| E01 | 委托证言与旧案卷宗（含婚书、旧调查图、封存物目录） | 221B · 艾琳 | 缺失 |
| E02 | 艾琳的睡前药（半瓶，未服用） | 221B · 艾琳 | 缺失 |
| E06 | 房门与窗锁（室内扣合、无撬痕） | 莉迪亚旧房 · 门窗 | `evidence-triptych.png` 左格 |
| E07 | 固定的床（锈迹、六年前维修标签） | 莉迪亚旧房 · 床脚 | 缺失 |
| E08 | 通气孔与细密铁网（网孔远小于绳） | 莉迪亚旧房 · 通气孔 | `evidence-triptych.png` 中格 |
| E09 | 床头假铃绳（新编织、未接机构、钩旁新划痕） | 莉迪亚旧房 · 床头 | `evidence-triptych.png` 右格 |
| E10 | 床头旧照片（莉迪亚发辫上的花斑织带） | 莉迪亚旧房 · 梳妆台 | 缺失 |

`public/assets/art/evidence/evidence-triptych.png`：1942×809，三格依次 E06 / E08 / E09。

## 5. 风格与标题素材

| 素材 | 文件 | 尺寸 | 用途 |
|---|---|---:|---|
| 伦敦雨夜标题图 | `public/assets/art/title/london-rain.png` | 1672×941 | 氛围与色彩参考；非像素风，接近 2D 数字绘景 |

## 6. CG 使用约定

- 所有镜头引用只读指向上述远端路径的派生裁切，不复制大图进 `cg/`。
- 角色参考优先使用「头像定义面部 + 精灵图正面帧定义服装/比例」。
- 场景参考使用 room base；镜头构图不得改变建筑结构、家具位置、门窗与证据空间关系。
- 像素美术是设定基准；概念 CG 采用 2D 日式悬疑剧场版动画转译，保留角色身份、服装、场景结构与道具语义，不改变设计。
- 缺失资产的替代方式与风险记录在 `MISSING_ASSETS.md`。
