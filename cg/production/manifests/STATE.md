# 制作状态 / 恢复点

- 最后更新：2026-11-29
- 基准：`origin/codex/rebuild` @ `cbd97f155fbba041df1fe550a96f0ae2903e96b2`
- 当前阶段：**概念 CG 完成**（6/6 镜头 APPROVED，成片已输出）

## 检查点

| # | 阶段 | 状态 | 产物 |
|---:|---|---|---|
| 1 | 远端仓库同步与资产审计 | DONE | `assets/ASSET_INDEX.md`、`assets/asset-index.json`、`assets/MISSING_ASSETS.md` |
| 2 | MiniMax H3 API 研究 | DONE | `production/H3_API_RESEARCH.md` |
| 3 | 角色/场景/道具/证据档案 | DONE | `assets/characters/*`、`environments/*`、`evidence/*` |
| 4 | 概念 CG 剧本与分镜 | DONE | `story/synopsis.md`、`screenplay.md`、`storyboard.md` |
| 5 | 6 镜配置与提示词 | DONE | `production/shots/SHOT_001..006/{shot.json,prompt.md,references.json}` |
| 6 | 参考素材裁切 | DONE | `assets/references/`（含完整房间稿、床头局部、围巾近景） |
| 7 | H3 生成模块 | DONE | 9 次真实生成；`generation_001..003` 与 `selected.mp4` 均保留 |
| 8 | 镜头验收系统 | DONE | 每镜 `evaluation.md`、`qc.json`、`frames_contact.png` |
| 9 | FFmpeg 剪辑系统 | DONE | 硬切、字幕、片头片尾、loudnorm |
| 10 | 概念 CG 实际生成 | DONE | 6 镜全部 APPROVED |
| 11 | 预览/最终成片 | DONE | `output/misu-cg-preview.mp4`、`output/misu-cg-final.mp4` |

## 最终成片

- `cg/output/misu-cg-final.mp4`
- `cg/output/misu-cg-preview.mp4`
- 44.1 秒 · 1920×1080 · 24fps · 48kHz stereo · 中文字幕 · 硬切 · 片头/片尾
- 镜头顺序：SHOT_001 → 002 → 003 → 004 → 005 → 006

## 生成与成本

| 镜头 | 生成版本 | 结果 | 估算 |
|---|---|---|---:|
| SHOT_001 | gen001 | APPROVED | $0.60 |
| SHOT_002 | gen001 | APPROVED | $0.56 |
| SHOT_003 | gen001 | REJECTED（围巾丢失） | $0.60 |
| SHOT_003 | gen002 | REJECTED（通气孔/铃绳移墙、红墙纸） | $0.64 |
| SHOT_003 | gen003 | APPROVED | $0.68 |
| SHOT_004 | gen001 | REJECTED（红墙纸、非参考铜件） | $0.48 |
| SHOT_004 | gen002 | APPROVED | $0.48 |
| SHOT_005 | gen001 | APPROVED | $0.56 |
| SHOT_006 | gen001 | APPROVED | $0.64 |
| **合计** | 9 次 | 6 镜通过 | **$5.24**（约 ¥37.7） |

- 平台：MiniMax 中国站 `https://api.minimaxi.com`
- 未做 Regenerate-2K；2K 约需额外 $5.46（约 ¥39），为控制预算未执行。

## 实际运行的验证

```text
node cg/tools/doctor.mjs          -> 6 镜配置/提示词/请求体全部通过
node cg/tools/build-prompts.mjs   -> 6 镜提示词生成，4301–6837 字符
node --test cg/tests/h3-client.test.mjs -> 2 tests passed
未授权端点探测                    -> HTTP 401；中国站有效
node cg/tools/qa-shot.mjs SHOT_00x -> 6 镜自动检查全部通过
node cg/tools/assemble.mjs --final --subtitles -> 44.1s 成片
```

## 已知偏差

- 人物面部为同设定转译：Holmes 比头像年轻，Watson 胡须更浓。
- SHOT_002 更正面，缺少原分镜的长横向跟拍。
- SHOT_003 通气孔/铃绳比参考稍远离床头，但仍在同一面北墙。
- SHOT_005 钟面约 10:10，不是精确的 22:30。
- SHOT_006 旧照片为单人头像式，发辫与花斑织带清晰。

## 恢复/继续方式

```bash
cd /Users/cjh/Desktop/谜溯
export MINIMAX_API_KEY="your-key"
export MINIMAX_API_BASE="https://api.minimaxi.com"
node cg/tools/status.mjs
node cg/tools/assemble.mjs --final
```

如果继续做 2K：

```bash
node cg/tools/regenerate-2k.mjs SHOT_001 --generation 1
# 其余镜头同理；完成后重新剪辑
```

## 不做的事

- 不读取或复用本地废弃实验目录。
- 不覆盖任何已成功的 `generation_NNN.mp4`。
- 未 APPROVED 的镜头不进入 `misu-cg-final.mp4`。
