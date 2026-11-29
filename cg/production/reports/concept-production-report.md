# 《谜溯：银哨之后》概念 CG 制作报告（最终版）

- 日期：2026-11-29
- 基准仓库：<https://github.com/Cjh-y/misu>
- 基准分支：`codex/rebuild`
- 审计 commit：`cbd97f155fbba041df1fe550a96f0ae2903e96b2`
- 视频引擎：MiniMax-H3（Ref2VA）
- 成片：`cg/output/misu-cg-final.mp4` / `misu-cg-preview.mp4`
- 规格：44.1 秒，1920×1080，24fps，48kHz 立体声，中文字幕，片头/片尾

---

## 1. 执行摘要

概念 CG 已完成：6 个独立 H3 镜头全部通过自动检查与人工验收，状态均为 `APPROVED`，剪辑为 44.1 秒成片。

- 使用 MiniMax H3 `MiniMax-H3` 模型，Ref2VA 参考生成模式，768P / 24fps / 32kHz 原始输出。
- 共发起 **9 次**生成（含 3 次重生成），估算成本 **$5.24**（约 ¥37.7）。
- 使用中国站 `https://api.minimaxi.com`；国际站对该密钥返回 401。
- 未做 Regenerate-2K：2K 约需额外 $5.46（约 ¥39），为控制预算优先保证 6 镜完整成片。
- 所有原始 `generation_NNN.mp4` 均保留；每个镜头有 `selected.mp4`、`evaluation.md`、`qc.json`、抽帧图。

---

## 2. 远端资产审计

- 同步 `origin/codex/rebuild`，审计 41 个远端美术 PNG、剧情文档、空间布局与证据数据。
- 角色：Holmes、Watson、Irene、Lydia、Grayson、Martha、Lestrade。
- 场景：221B、庄园走廊、莉迪亚旧房。
- 证据：E01、E02、E06、E07、E08、E09、E10。
- 关键发现：
  - `lydia-bedroom-room-base.png` 是**空房间壳**（无家具），`lydia-bedroom-phase16.png` 才是包含床、通气孔、铃绳、衣柜、书桌的**完整房间稿**。概念 CG 的 SHOT_003/006 后期改用完整稿，空间关系才成立。
  - 证据图 E08/E09 的局部裁切带有红色墙纸；直接使用会把旧房墙纸带成红色。后期改用「床头局部稿 + 去墙纸的 E08 紧裁 + 透明铃绳道具」解决。
  - `holmes-phase16.png` 包含酒红围巾，但全身精灵图的 chibi 比例会诱导 H3 丢围巾或改比例；新增 `holmes_scarf.png` 近景参考后，SHOT_003/006 围巾恢复。

资产索引：`cg/assets/ASSET_INDEX.md`、`asset-index.json`；缺失清单：`cg/assets/MISSING_ASSETS.md`。

---

## 3. H3 API 核实

详见 `cg/production/H3_API_RESEARCH.md`。核心结论：

| 项目 | 结果 |
|---|---|
| 创建任务 | `POST /v2/video_generation` |
| 查询 | `GET /v2/query/video_generation/{task_id}` |
| 2K | `POST /v2/video_regeneration`（本次未用） |
| 模型 | `MiniMax-H3` |
| 时长 | 4–15 秒整数 |
| 分辨率 | 480P / 768P / 2K |
| 帧率 | 24fps |
| 音频 | 32kHz 立体声 |
| 参考图 | ≤9 张 |
| 提示词 | ≤7000 字符 |
| 768P 价格 | $0.08/秒 |
| 2K 价格 | $0.13/秒 |

实际验证：
- 未授权请求返回 HTTP 401；
- 同一密钥在国际站 401，在中国站返回 400（task 不存在），确认密钥属于中国站；
- 9 次真实生成均通过 `generate-submit → poll → download` 流程。

---

## 4. 概念 CG 结构

| Shot | 内容 | 时长 | 结果 |
|---|---|---:|---|
| SHOT_001 | 221B 雨夜，艾琳委托与银哨钩子 | 7s | APPROVED（gen001） |
| SHOT_002 | 庄园走廊，Holmes/Watson 走向旧房 | 7s | APPROVED（gen001） |
| SHOT_003 | 进入莉迪亚旧房，床、通气孔、假铃绳 | 7s | APPROVED（gen003） |
| SHOT_004 | 绳与铁网微距，焦点拉动 | 6s | APPROVED（gen002） |
| SHOT_005 | 配膳间，玛莎的手把药杯放上托盘 | 7s | APPROVED（gen001） |
| SHOT_006 | 旧照片、莉迪亚遗言、银哨 | 8s | APPROVED（gen001） |

叙事保持：密室确实锁着，但危险在锁门前随药进入；银哨是定时误导；假铃绳把嫌疑引向医生；真凶仍是玛莎。台词仅使用原稿/证据原文。

---

## 5. 参考与提示词

每镜独立 `references.json`，最多 8 张，均在平台 9 张限制内：

- 角色：头像定面部 + 精灵正面帧定服装/比例 + `holmes_scarf` 定围巾连续性。
- 场景：完整房间稿定布局 + 床头局部稿定“床—通气孔—铃绳”关系。
- 证据：E08 紧裁去墙纸、E09 透明道具。
- 提示词：官方六段式 Ref2VA（`subject_definitions / summary / retention_analysis / detailed_description / overall_soundscape / non_diegetic_music`），4301–6837 字符。

关键提示词修正：
- SHOT_004：去掉 E09 证据图红墙纸，改用透明绳道具 + 紧裁铁网 + 房间墙色；明确“绳从圆形铜挂钩垂下，无钟形铜件”。
- SHOT_003：加入完整房间稿与床头局部稿；明确“通气孔/铃绳与床头在同一面北墙”；明确围巾“每一帧都必须保留”。
- SHOT_006：加入 `holmes_scarf` 参考，明确画外音时嘴唇闭合。

---

## 6. 生成结果与质量

### 通过项
- 角色身份与服装：Irene 蓝裙/蕾丝领/蓝缎带；Holmes 炭灰外套/酒红围巾/棕马甲/金怀表链；Watson 橄榄绿军装外套/皮革斜挎带/棕胡须；Lydia 赤褐发/花斑发带；Martha 深灰袖口/奶油围裙。
- 场景：221B 壁炉/雨窗/书桌；庄园走廊护墙板/壁灯/门龛；莉迪亚旧房橄榄墙纸/床/床头灯/通气孔/假铃绳/衣柜。
- 道具：E08 细密铁网、E09 编织铃绳、E10 旧照片花斑织带。
- 表演：艾琳交握双手说话；Holmes 侧听/抬手；Martha 放杯；Holmes 看照片后抬眼。
- 技术：全部 1344×768 / 24fps / 32kHz stereo；时长 6.58–8.00s；自动 QA 全过。

### 已知偏差
- Holmes 面部比头像年轻；Watson 胡须更浓。
- SHOT_002 构图更正面，缺少原分镜的长横向跟拍。
- SHOT_003 通气孔/铃绳比参考稍远离床头，但在同一面北墙。
- SHOT_005 钟面约 10:10，不是精确 22:30。
- SHOT_006 旧照片为单人头像式，而非家庭合影；发辫与花斑织带清晰。
- 未做 2K，因此最终为 768P 上采样到 1080p 的剪辑版。

---

## 7. 成本

| 镜头 | 版本 | 结果 | 估算 |
|---|---|---|---:|
| SHOT_001 | gen001 | APPROVED | $0.60 |
| SHOT_002 | gen001 | APPROVED | $0.56 |
| SHOT_003 | gen001 | REJECTED | $0.60 |
| SHOT_003 | gen002 | REJECTED | $0.64 |
| SHOT_003 | gen003 | APPROVED | $0.68 |
| SHOT_004 | gen001 | REJECTED | $0.48 |
| SHOT_004 | gen002 | APPROVED | $0.48 |
| SHOT_005 | gen001 | APPROVED | $0.56 |
| SHOT_006 | gen001 | APPROVED | $0.64 |
| **合计** | 9 次 | 6 镜通过 | **$5.24（约 ¥37.7）** |

平台账单为准；`cost-log.json` 记录每次成功生成的估算值。

---

## 8. 验证记录

| 验证 | 结果 |
|---|---|
| `node cg/tools/doctor.mjs` | 6 镜配置/提示词/请求体全部通过 |
| `node cg/tools/build-prompts.mjs` | 6 镜提示词 4301–6837 字符 |
| `node --test cg/tests/h3-client.test.mjs` | 2 tests passed（请求体/不覆盖） |
| 6 镜 QA | 自动检查全部通过 |
| `node cg/tools/assemble.mjs --final --subtitles` | 44.1s / 1080p / 24fps / 48kHz |
| 成片抽帧 | 6 镜、片头、片尾、字幕均正常 |

---

## 9. 交付文件

| 类别 | 路径 |
|---|---|
| 成片 | `cg/output/misu-cg-final.mp4`、`misu-cg-preview.mp4` |
| 剪辑计划 | `cg/editing/edit-plan.json` |
| 字幕 | `cg/editing/subtitles.ass`、`subtitles.srt` |
| 镜头配置 | `cg/production/shots/SHOT_001..006/shot.json` |
| 提示词 | `.../prompt.md` |
| 参考清单 | `.../references.json` |
| 生成片段 | `.../generation_NNN.mp4`、`selected.mp4` |
| 验收 | `.../evaluation.md`、`qc.json`、`frames_contact.png` |
| 资产索引 | `cg/assets/ASSET_INDEX.md`、`asset-index.json` |
| 角色/场景/证据档案 | `cg/assets/characters|environments|evidence/*` |
| 剧本/分镜 | `cg/story/*` |
| H3 研究 | `cg/production/H3_API_RESEARCH.md` |
| 状态/成本 | `cg/production/manifests/STATE.md`、`cost-log.json` |
| 运行手册 | `cg/README.md` |

---

## 10. 后续建议

1. 若预算允许，对 6 个 `selected.mp4` 做 Regenerate-2K，再重新剪辑 2K 最终版；预计额外约 $5.46（约 ¥39）。
2. 若追求更强电影感，可单独补拍 SHOT_002 的侧向长跟拍，以及 SHOT_003 的床头更近关系；这是两个主要构图偏差。
3. 若要求 Holmes 更贴近头像年龄感，可只重生成 SHOT_001/002/003/006 的 Holmes 近景，不必重做全部。
4. 完整长片可沿用同一套 `cg/` 流水线：新增镜头只需复制 `shot.json`、分配参考、生成、QA、选片、组装。
