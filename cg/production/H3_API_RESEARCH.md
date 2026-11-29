# MiniMax H3 API 研究报告

- 调研日期：2026-11-29
- 目的：确认《谜溯》CG 流水线可实际调用的模型、端点、参数与限制。
- 原则：只记录官方文档、官方仓库与官方定价页可核实的内容；不根据宣传页推测参数。

## 1. 官方来源

- 官方仓库：<https://github.com/MiniMax-AI/MiniMax-H3>
- 官方 Prompt Skill：<https://github.com/MiniMax-AI/MiniMax-H3/tree/main/skills/h3-prompt-writing>
- 平台文档（视频生成）：<https://platform.minimax.io/docs/guides/video-generation>
- 创建任务 API：<https://platform.minimax.io/docs/api-reference/video-generation-v2-create>
- 2K Regeneration API：<https://platform.minimax.io/docs/api-reference/video-generation-v2-regeneration>
- 定价：<https://platform.minimax.io/docs/guides/pricing>
- Hugging Face 权重：<https://huggingface.co/MiniMaxAI/MiniMax-H3>

## 2. 认证与基础地址

- 认证：`Authorization: Bearer <MINIMAX_API_KEY>`
- 国际站：`https://api.minimax.io`
- 中国站：`https://api.minimaxi.com`
- 本项目默认使用国际站；可通过 `MINIMAX_API_BASE` 覆盖。

## 3. 模型 ID

平台创建任务的 `model` 字段当前列出：

- `MiniMax-H3`（本项目使用）
- `MiniMax-H3-Highspeed`
- `MiniMax-H3-Lite`
- `MiniMax-H3-Max`
- `MiniMax-H3-Max-Turbo`
- `MiniMax-H3-MG`
- `MiniMax-H3-NC`

开源权重为 `MiniMaxAI/MiniMax-H3`，分为 `FL2VA` 与 `Ref2VA` 两个任务分支。2K 增强模块为 `H3-Regenerate-2K`，仅通过平台 API 使用，未开源。

## 4. 端点与任务流

### 4.1 创建视频任务

`POST https://api.minimax.io/v2/video_generation`

请求体核心字段：

| 字段 | 必填 | 取值/说明 |
|---|---|---|
| `model` | 是 | 上列模型 ID |
| `content` | 是 | 至少一个非空 `text` 项；可带图像/视频/音频项 |
| `resolution` | 是 | `480P` / `768P` / `2K`；`MiniMax-H3` 支持三者 |
| `duration` | 是 | 4–15 的整数秒 |
| `ratio` | 条件 | `adaptive` / `21:9` / `16:9` / `4:3` / `1:1` / `3:4` / `9:16`；纯文生视频必须给具体比例 |
| `generate_audio` | 否 | 默认 `true`；`false` 输出静音 |
| `callback_url` | 否 | 状态回调；验证时需 3 秒内回显 `challenge` |
| `response_format` | 否 | `task`（默认）或 `flat` |

响应：`{"task_id":"..."}`。

### 4.2 查询任务

`GET https://api.minimax.io/v2/query/video_generation/{task_id}`

响应核心：

```json
{"task":{"id":"...","model":"MiniMax-H3","status":"succeeded","content":{"url":"https://..."},"resolution":"768P","duration":7,"ratio":"16:9","usage":{"total_seconds":7,"output_seconds":7},"task_type":"generation","modality":"video"}}
```

状态：`queued` / `running` / `succeeded` / `failed` / `cancelled`。

官方建议每 10 秒轮询一次。成功后 `task.content.url` 是可直接下载的视频地址。

### 4.3 2K 增强

`POST https://api.minimax.io/v2/video_regeneration`

两种模式，二选一：

**A. 按 `source_task_id`**

```json
{"model":"MiniMax-H3","source_task_id":"424010985738629","resolution":"2K"}
```

条件：
- 源任务必须是 `/v2/video_generation` 成功生成的 768P 任务；
- **需要白名单权限**；
- 源任务属于当前账号，状态为 `succeeded`；
- 在 7 天查询窗口内。

**B. 按 `base_video`**

```json
{"model":"MiniMax-H3","content":[
  {"type":"text","text":"<与 768P 生成时完全相同的最终提示词>"},
  {"type":"video_url","video_url":{"url":"https://..."},"role":"base_video"}
],"resolution":"2K"}
```

`base_video` 要求：
- 必须有音轨，无音轨会被异步校验拒绝；
- 24fps；
- 宽、高都能被 32 整除；
- 面积在 768×768 到 768×1344 之间；
- 总帧数 107–362，且为 17 的增量；
- 文本必须是 H3-Context-IR 处理后的最终提示词，不是原始简写。

## 5. 输入限制

| 类型 | 限制 |
|---|---|
| 参考图片 | ≤9 张；单边 256–5760px；宽高比 2:5–5:2；单张 ≤30MB；JPG/PNG/WEBP/HEIC/HEIF |
| 参考视频 | ≤3 段；每段 2–15s；总时长 ≤15s；单段 ≤50MB；MP4/MOV，H.264/H.265 + AAC/MP3 |
| 参考音频 | ≤3 段；每段 2–15s；总时长 ≤15s；单个 ≤15MB；WAV/MP3 |
| 混合输入 | 最多 12 个文件 |
| 请求体 | ≤64MB；推荐使用公网 URL，而不是 Base64 |
| 提示词 | ≤7000 字符（创建任务） |

模式组合：
- **FL2VA**：`first_frame` / `last_frame`，0–2 张图；纯文生视频为 0 张。
- **Ref2VA**：`reference_image` / `reference_video` / `reference_audio` 混合。
- 图生视频与参考生成不能在同一请求中混用。

## 6. 输出规格

- 时长：4–15 秒。
- 分辨率：短边默认 768px；2K 通过 Regeneration 获得。
- 帧率：24fps（官方 README）。
- 音频：32kHz 立体声；`generate_audio` 默认开启。
- 画幅：21:9、16:9、4:3、1:1、3:4、9:16 等。
- 对白语言：官方 README 称稳定支持 11 种，包括中文、英语、日语等。

## 7. 费用（官方定价页，2026-11-29）

| 模型/档位 | 价格 |
|---|---:|
| `MiniMax-H3` 768P | $0.08 / 秒输出 |
| `MiniMax-H3` 2K | $0.13 / 秒输出 |
| `MiniMax-H3` 480P | $0.04 / 秒输出（由 RunningHub 提供） |
| 图片输入 | 每个任务前 5 张免费；第 6 张起 $0.04/张 |
| 视频输入 | 按输入时长计费，费率与所选输出档位相同 |
| 音频输入 | 免费 |

本项目 6 镜 42 秒的估算：
- 768P：42 × $0.08 = **$3.36**；SHOT_001 与 SHOT_003 各 6 张图，各多 1 张 $0.04，合计 **$3.44**。
- 全部 2K 增强：42 × $0.13 = **$5.46**；图片附加费另计（若再生按同一组图计费）。
- 实际账单以平台为准；`cost-log.json` 会按每次成功生成记录估算值。

## 8. 官方提示词结构

官方 `h3-prompt-writing` Skill 要求：

### Ref2VA（本项目的默认模式）

六个字段，顺序固定：

```text
subject_definitions:
summary:
retention_analysis:
detailed_description:
overall_soundscape:
non_diegetic_music:
```

要点：
- `<Subject N>` 定义可复用的角色/场景/道具；`<Picture N>` 定义具体参考图本身。
- 参考标签在所有 section 中保持一致。
- `summary` 以方括号任务类型开头，例如 `[reference generation]`。
- `retention_analysis` 每项用 `fully_preserved` / `partially_preserved` / `attribute_transfer` / `weak_reference` 标记。
- `detailed_description` 按播放顺序写 `[Shot 1]`、`[Shot 2] At 00:03.500, ...`。
- 摄影机运动写成自然英语：类型 + 幅度 + 速度。
- 对白用 `<d>[Chinese] 原句</d>`；画外音必须写明 `says in an off-screen voiceover`，并说明角色嘴唇闭合。
- `overall_soundscape` 只写环境声、动作声、非语言人声；对白不重复。
- `non_diegetic_music` 只写角色听不到的配乐；没有则 `N/A`。

### FL2VA

首行必须是：

```text
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.
```

本项目当前 6 镜均使用 Ref2VA；FL2VA 预留给需要精确首尾帧的补拍镜头。

## 9. 实际验证记录

- 2026-11-29 对 `POST https://api.minimax.io/v2/video_generation` 发起未授权请求，返回 **HTTP 401**：
  `login fail: Please carry the API secret key in the 'Authorization' field of the request header (1004)`。
  → 端点存在且要求 Bearer 认证。
- 本机 `MINIMAX_API_KEY` **未设置**。
- 因此：未提交任何生成任务，未产生任何视频；所有镜头状态保持 `PENDING`。
- 已离线验证：6 镜提示词全部 ≤7000 字符；每个请求体 0.2–5.7MB，低于 64MB；所有参考图 256–5760px；FFmpeg 片头/片尾/交叉淡化/音频标准化链路在合成测试片段上跑通。

## 10. 不确定项与兼容方案

| 不确定项 | 现状 | 兼容方案 |
|---|---|---|
| 2K `source_task_id` 需要白名单 | 官方文档明确要求 | 若被拒，改用 `base_video` 模式，提交同一提示词与 768P 成片 |
| 480P 由 RunningHub 提供 | 官方文档注明 | 本项目统一使用 768P，不依赖 480P |
| 单页文档未写 fps | README 写 24fps | QA 以 24fps 为验收目标；若实际不同，按 `qc.json` 记录调整 |
| 参考图风格为像素画 | 项目原始资产是像素美术 | 提示词明确“仅保留设计/结构，转译为手绘 2D 动画”；retention 用 `partially_preserved` 管理风格差异 |
| 中文对白口型 | H3 支持中文语音 | QA 必须人工检查口型与台词是否同步 |
