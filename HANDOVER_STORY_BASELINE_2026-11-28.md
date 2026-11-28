# 剧情基线交接 · 2026-11-28

## 本轮结论

- 基准剧情已切换为用户提供的《剧情(1).pdf》，完整文本落库为 [`STORY_FINAL.md`](STORY_FINAL.md)。
- 本轮只做剧情、数据与文档，**未改动任何美术资源**，也未新增可进入的新场景。
- 当前可玩范围仍是 Phase 1.5 切片：贝克街 221B → 庄园走廊 → 莉迪亚旧房（E06–E10）。
- 开场 CG 只预留了接入点，等用户补充具体规格后再实现。

## 回滚点

- 本地 tag：`freeze-phase1-5-20261128-221013`（冻结时的 HEAD：`8705375`）。
- 本轮改动全部在 `codex/rebuild` 分支上，提交后可用该 tag 对比或回滚。

## 本轮改动

### 剧情文本

- `src/data/cases/silver-whistle/dialogues.ts`
  - 开场对白替换为终稿 9 句（艾琳问候/身世、继父养蛇、未服药、福尔摩斯决定出发）。
  - 保留 `opening-decision`（发放 E01）与 `opening-evidence-handover`（发放 E02）两个 id，现有测试与存档兼容。
  - 新增 `OPENING_CG` 占位：`insertBefore: 'opening-greeting'`，状态 `pending-art`。

### 证据

- `src/core/ids.ts`：补齐 `E03–E05`、`E11–E21` 的稳定 ID，并新增 7 个终稿假设 ID。
- `src/data/cases/silver-whistle/evidence.ts`：证据库扩展为 **E01–E21 共 21 条**。
  - `availableInSlice: true` 的仍是 7 条：E01、E02、E06、E07、E08、E09、E10。
  - E09 删除“绳身夹花斑织带”；E10 改为“床头旧照片”，删除药杯残液。
  - E17、E21 标记 `provisional: true`，按旧版参考稿补全（见下方“待确认”）。
- `src/data/cases/silver-whistle/interactables.ts`：莉迪亚旧房 E09/E10 的标题、描述与观察文本同步终稿。
- `src/data/cases/silver-whistle/relations.ts`：假设从 4 条扩展到 11 条，新增药物、婚前查账、管家、遗产、维修借口、蛇与发带、哨声致死等关系目标。

### 全案蓝图

- 新增 `src/data/cases/silver-whistle/storyFinal.ts`：
  - `FINAL_SCENES`：8 个场景（3 个可玩 + 5 个 `awaiting-art`）及各自美术需求。
  - `FINAL_INTERACTABLES`：艾琳原房、医生房、配膳间、阁楼的 12 个交互点，含证据、前置条件与特殊交互（试鸣、点选收据、开保险箱）。
  - `ARRIVAL_DIALOGUE`、`DOCTOR_RETURN_DIALOGUE`、`MARTHA_QUESTIONING`、`NIGHT_CONFRONTATION_DIALOGUE`、`ENDING_DIALOGUE`。
  - `FINAL_REASONING`：终稿 5 个推理问题。
  - `ACCUSATION_EVIDENCE_GROUPS`：送药机会 / 旧案与动机 / 现场布置三组证据。
  - `NIGHT_WATCH_PLANS`：A/B/C 三条守夜路线。
  - `CASE_CLOSURE`：结案总结。
  - `SCRIPT_GAPS`：终稿自身待确认项。

### 运行时

- `src/main.ts`
  - 案件笔记页脚只统计当前切片可发现的证据，避免把 21 条全案证据都算成“当前区域未发现”。
  - 在 New Game 入口加注释，标明开场 CG 的插入位置。
  - 从 221B 出发进入庄园走廊后，自动播放终稿「到达庄园」对白并发放 E03；Continue 若停在走廊且尚未完成该段，也会续播。
  - 对白运行器支持 `arrival` 类型，统一应用每句 evidence effect。
  - 首次调查 E10「床头旧照片」并关闭详情后，触发终稿的局部推理“密室里的危险”，三选一后写入案件假设；Continue 停在莉迪亚旧房时会续上未完成的局部推理。
- 未新增场景、未新增 NPC 世界角色、未接入守夜/结案流程。

### 测试与文档

- 新增 `tests/unit/story-final.test.ts`：校验 E01–E21 完整、场景/推理/守夜/结局数据一致、开场 9 句与 CG 钩子、到达对白 E03、局部推理三选项。
- 更新 `tests/browser/world-migration.spec.ts` 中 E10 的旧标题与旧观察文本，并覆盖 E10 后的局部推理。
- 更新 `tests/browser/narrative-opening.spec.ts` 与 `tests/browser/lydia-investigation.spec.ts`，覆盖到达庄园对白与 E03。
- 新增/更新文档：`STORY_FINAL.md`、`README.md`、`STORY_REFERENCE.md`、`NARRATIVE_RUNTIME_AUDIT.md`、`ART_ASSET_REQUESTS.md`。

## 当前可玩路径

```text
Title
  → New Game
  → 221B 场景上的 9 句开场对白（锁定输入）
  → 221B 自由移动 / 与华生交谈
  → 东南出口离开，切换庄园走廊
  → 到达庄园对白（玛莎 / 艾琳 / 华生），获得 E03
  → 走廊中段进入莉迪亚旧房
  → E06 / E07 / E08 / E09 / E10
  → E10 后局部推理：孔道假设 / 预先带入假设 / 记录造假假设
  → 案件笔记 / 推理板（3 条切片推演）
```

开场后仍保留 221B 自由探索，与终稿“剧情结束直接切换庄园走廊”不同，待 CG 与流程一起调整。

## 待确认（终稿内部矛盾）

| 项 | 问题 | 当前处理 |
|---|---|---|
| E02 | 艾琳说“没碰那瓶药”，证据名却是“半瓶睡前药” | 显示名改为“艾琳的睡前药”，描述明确“没有服用” |
| E11 / E13 | 两条都叫“保险箱”；E11 是箱外牛奶碟+蛇，E13 是箱内文件 | 数据中 E11 名为“保险箱、牛奶碟与蛇”，E13 名为“信托摘要” |
| E17 | 推理引用，但正文未定义 | 按旧版参考稿补为“旧封存药杯”，标记 provisional |
| E21 | 推理/守夜引用，但正文未定义 | 按旧版参考稿补为“对照检验报告”，标记 provisional |
| 人名 | “玛莎/玛琳”“莉迪亚/迪莉娅”混用 | 数据统一为“玛莎”“莉迪亚” |
| 蛇 | 结局称蛇出现在通风管道，又称管道不足以让蛇进出 | 暂按“制造恐惧、不能通行”处理，需定稿明确放置方式 |
| E09 / 发带 | 终稿删去“发带缝进假铃绳”，但 E10/E11 仍靠花纹相似建立联想 | 已删除绳上织带，仅保留照片与蛇的纹样对照 |
| 开场流程 | 终稿写“剧情结束切换庄园走廊”，现实现保留 221B 自由探索 | 暂不删除现有内容，待 CG 流程确定后统一 |

## 验证与工作区状态

- 本轮早期（到达对白接入前）已通过：`npm test` 30 项单元测试、`npm run build`。
- 到达对白、局部推理、计划交互点接入后，按用户要求**未再本地运行测试或浏览器服务**；只执行了 `npx tsc -b`，类型检查通过。
- 浏览器回归尚未覆盖本轮新增的到达对白、局部推理与计划交互点数据；下次恢复测试时优先跑：
  - `tests/browser/narrative-opening.spec.ts`
  - `tests/browser/lydia-investigation.spec.ts`
  - `tests/browser/world-migration.spec.ts`
  - `tests/unit/story-final.test.ts`
- 工作区仍有被中断的 Playwright 运行留下的截图改动/未跟踪文件；它们**没有**进入本轮提交。提交前请先将截图恢复或确认是否需要更新，避免误提交测试产物。

## 下一步

1. **开场 CG**：用户提供规格后，在 `OPENING_CG` 钩子处插入；同时决定是否移除 221B 自由探索、改为直接切走廊。
2. **新场景与美术**：艾琳原房、医生房、配膳间、阁楼、庄园客厅；走廊增加门口与钥匙板。美术清单见下。
3. **叙事运行时**：通用 NPC 对话、锁区条件、证据解锁、特殊交互（试鸣、点选收据、守夜计划）、检查点存档。
4. **守夜与结案**：A/B/C 路线、夜间演出、次日复盘、回主页。
5. **音频**：银哨、金属挡片、钟声、夜间环境、结局音乐。

## 完整剧情所需美术（本轮未创建）

- 场景：艾琳原房、格雷森医生房、配膳间、阁楼检修间、庄园客厅；走廊扩建与钥匙板。
- 道具：施工围栏、封墙、维修单、蛇笼与蛇、药架、处方签、信托文件、送药托盘、登记簿、账簿、便条、旧封存盒、气囊报时器、传声管、工单、维修篮、铺被假人床、提灯。
- 证据插画：除 E06/E08/E09 三格图集外，其余 18 条均无独立插画。
- UI/转场：对白面板、案件笔记框、推理纸、守夜计划/指认/结案界面、时间卡、两张转场图。
- 角色：艾琳、玛莎、格雷森、莱斯特雷德的世界精灵；蛇的独立精灵。现有 7 人立绘可继续使用，但需确认立绘格子映射。
- 声音：银哨、金属声、钟声、夜间环境、结局音乐。

## 关键文件

- `STORY_FINAL.md`：最终剧情全文。
- `src/data/cases/silver-whistle/storyFinal.ts`：全案结构化蓝图。
- `src/data/cases/silver-whistle/evidence.ts`：E01–E21 证据库。
- `src/data/cases/silver-whistle/dialogues.ts`：终稿开场与 CG 钩子。
- `src/data/cases/silver-whistle/relations.ts`：终稿假设与证据关系。
- `src/main.ts`：案件笔记页脚与 CG 插入注释。
- `tests/unit/story-final.test.ts`：剧情基线回归测试。
