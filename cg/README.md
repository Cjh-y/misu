# 谜溯 CG 制作系统

基于 MiniMax H3 的电影级动画 CG 工作流。独立于游戏运行，不修改 `src/` 主流程。

## 当前状态

- 资产基准：`origin/codex/rebuild` @ `cbd97f1`（2026-11-28）
- 概念 CG：6 镜，**44.1 秒**，1920×1080，24fps，48kHz 立体声，中文字幕，片头/片尾
- 镜头状态：**SHOT_001–SHOT_006 全部 `APPROVED`**
- 成片：`output/misu-cg-final.mp4`、`output/misu-cg-preview.mp4`
- H3 调用：9 次生成（含重试/选片），估算 **$5.24**（约 ¥37.7），使用中国站 `https://api.minimaxi.com`
- 未做 Regenerate-2K：预算优先保证 6 镜完整成片；2K 约需额外 $5.46（约 ¥39）
- 已完成：资产索引、角色/场景/证据档案、剧本、分镜、6 份 H3 Ref2VA 提示词、生成客户端、成本/状态记录、QA、FFmpeg 剪辑

## 目录

```text
cg/
├── assets/
│   ├── ASSET_INDEX.md            远端资产索引
│   ├── asset-index.json          机器可读资产索引（41 个 PNG）
│   ├── MISSING_ASSETS.md         缺失资产与替代方案
│   ├── characters/               7 份角色档案
│   ├── environments/             221B / 走廊 / 莉迪亚旧房
│   ├── evidence/                 E01/E02/E06/E07/E08/E09/E10
│   ├── props/                    药托盘与配膳间
│   └── references/               从远端 commit 派生的参考裁切
├── story/
│   ├── synopsis.md
│   ├── screenplay.md
│   └── storyboard.md
├── production/
│   ├── H3_API_RESEARCH.md        官方 API 核实记录
│   ├── shots/SHOT_001..006/
│   │   ├── shot.json             配置、状态、历史
│   │   ├── references.json       逐镜 Reference Manifest
│   │   ├── prompt.md             官方六段式 Ref2VA 提示词
│   │   ├── generation_NNN.mp4    生成片段（有 key 后产生）
│   │   ├── generation_NNN.json   任务与成本元数据
│   │   ├── selected.mp4          人工选片
│   │   ├── evaluation.md         自动 + 人工验收
│   │   └── qc.json               ffprobe 结果
│   ├── manifests/
│   │   ├── STATE.md              可恢复工作状态
│   │   ├── cost-log.json         成本记录
│   │   └── generation-log.jsonl  任务流水
│   └── reports/                  制作报告
├── editing/                      ASS 字卡、归一化片段、剪辑计划
├── output/                       misu-cg-preview.mp4 / misu-cg-final.mp4
└── tools/                        Node 工具链
```

## 安装工具依赖

```bash
cd cg/tools && npm install
```

依赖只有 `ffmpeg-static`、`ffprobe-static`、`pngjs`，不会修改系统 FFmpeg。

## 1. 自检

```bash
node cg/tools/doctor.mjs
```

检查：6 镜配置、提示词长度、参考图尺寸、请求体大小、FFmpeg/ffprobe、API Key 状态。

## 2. 重新生成参考裁切（可选）

```bash
node cg/tools/extract-references.mjs
```

全部通过 `git show origin/codex/rebuild:<path>` 读取远端内容，不读取本地实验目录。

## 3. 构建/校验提示词

```bash
node cg/tools/build-prompts.mjs
```

会写入每个镜头的 `prompt.md`，并校验：
- 时长 4–15 秒；
- 分辨率/画幅合法；
- Ref2VA 参考图 ≤9；
- 参考图 256–5760px；
- 提示词 ≤7000 字符；
- 请求体 ≤64MB（doctor 进一步检查）。

## 4. 配置 API Key

```bash
export MINIMAX_API_KEY="your-key"
# 可选：中国站
export MINIMAX_API_BASE="https://api.minimaxi.com"
```

**不要**把密钥写入 `shot.json`、脚本或 Git。工具只从环境变量读取。配置模板见 `cg/.env.example`。

## 5. 首次生成测试镜头

建议先用 SHOT_004（绳与网）做最低成本测试：4 张参考、6 秒、无对白，能最快验证模型是否理解“绳是织物、网孔远小于绳”。

```bash
node cg/tools/generate-shot.mjs SHOT_004 --dry-run
node cg/tools/generate-shot.mjs SHOT_004
```

`--dry-run` 不需要 Key，只打印将提交的参考与参数。

生成成功后：
- `generation_001.mp4`
- `generation_001.json`
- `shot.json` 状态变为 `GENERATED`
- `manifests/cost-log.json` 追加估算成本
- `manifests/generation-log.jsonl` 追加任务流水

失败会自动重试（默认 2 次），成功后永不覆盖已生成文件。

## 6. 验收

```bash
node cg/tools/qa-shot.mjs SHOT_004
```

自动检查时长、帧率、分辨率、画幅、音频、抽帧是否成功；写入：
- `evaluation.md`（含 10 项人工检查清单）
- `qc.json`
- `frames_contact.png`（6 帧联络图）

人工确认后：

```bash
node cg/tools/set-status.mjs SHOT_004 APPROVED --note "身份/道具/表演通过"
```

状态机：`PENDING → GENERATING → GENERATED → REVIEW → APPROVED | REJECTED`。

## 7. 选片

```bash
node cg/tools/select-version.mjs SHOT_004 --generation 2
```

会把 `generation_002.mp4` 复制为 `selected.mp4`，并在 `shot.json` 记录选择。原始 generation 文件全部保留。

## 8. 2K 增强

```bash
node cg/tools/regenerate-2k.mjs SHOT_004 --generation 2
```

优先使用 `source_task_id`；若平台要求白名单且被拒，改用 `base_video` 模式（需在 `lib/h3.mjs` 的 `regenerate2k` 中传入 `baseVideo` 与 `shot`）。

## 9. 剪辑

仅预览（可使用未 APPROVED 的镜头）：

```bash
node cg/tools/assemble.mjs
```

最终成片（要求全部镜头 APPROVED）：

```bash
node cg/tools/assemble.mjs --final
```

可选：

```bash
node cg/tools/build-subtitles.mjs          # 生成 editing/subtitles.srt + .ass
node cg/tools/assemble.mjs --subtitles     # 烧录中文字幕
node cg/tools/assemble.mjs --fade          # 用 0.4s 交叉淡化替代默认硬切
```

输出：
- `cg/output/misu-cg-preview.mp4`
- `cg/output/misu-cg-final.mp4`

规格：1920×1080、24fps、48kHz 立体声；默认按分镜做硬切，仅在片头/片尾使用淡化；逐镜统一 `eq=saturation=0.94:contrast=1.03` 的色彩基调；`loudnorm` 标准化到 -16 LUFS。

没有片段时脚本会拒绝出片，不会生成占位假视频。

## 10. 状态总览

```bash
node cg/tools/status.mjs
```

显示每个镜头的状态、生成次数、是否有 2K/选片、自动验收结果、累计估算成本。

## 完整流程

```bash
node cg/tools/doctor.mjs
export MINIMAX_API_KEY="your-key"
node cg/tools/generate-shot.mjs SHOT_004
node cg/tools/qa-shot.mjs SHOT_004
node cg/tools/set-status.mjs SHOT_004 APPROVED --note "通过"
# 逐镜重复；全部 APPROVED 后：
node cg/tools/assemble.mjs --final
```

## 已知限制

- 未做 2K 增强；当前成片为 768P 生成后上采样的 1080p 剪辑版。
- 人物面部是“同设定转译”而非逐像素复刻；Holmes 比头像更年轻，Watson 胡须更浓。
- SHOT_002 的走廊构图比原分镜更正面，缺少长横向跟拍；SHOT_003 的通气孔/铃绳比参考稍远离床头；SHOT_005 的钟面不是精确的 22:30。
- 仓库没有配膳间、艾琳全身、莉迪亚全身、E01/E02/E07/E10 独立美术；概念 CG 用文字 + 现有参考补足，风险记录在 `assets/MISSING_ASSETS.md`。
- 原始资产是像素美术；概念 CG 按任务要求转译为 2D 日式悬疑动画，保留设计而非像素颗粒。
- 2K `source_task_id` 可能需要平台白名单；本次未实测。
- 自动 QA 只验证技术规格；身份、服装、表演、剧情已逐镜人工确认，记录在各镜头 `evaluation.md`。
