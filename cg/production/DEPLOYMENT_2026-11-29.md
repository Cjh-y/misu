# 部署记录 · 2026-11-29

## 服务器

- 地址：`38.76.190.30`
- 当前游戏端口：**8080**
- 进程：`python3 -m http.server 8080 --bind 0.0.0.0 --directory /opt/misu-8705375`
- Webroot：`/opt/misu-8705375`
- 旧校园版：端口 80 / `/var/www/misu`，已废弃，本次未改动。

## 远端

- 分支：`codex/rebuild`
- 本次推送：`620e690`（CG 工程 + 成片）、`1066ebb`（清理 QA 中间帧）
- 远端剧情基准：`STORY_FINAL.md` 2026-11-28；审查见 `cg/production/REMOTE_STORY_REVIEW.md`

## 本次发布

- 构建目录：`/opt/misu-release-20261129-081554`
- 构建命令：`npm ci && npm run build`
- 产物：`dist/index.html` + `dist/assets/index-5DZKftNK.js`（1.34MB，gzip 378KB）+ `dist/assets/index-CGfX2KNN.css`
- 发布方式：备份 webroot → 复制 `dist/assets/.` → 替换 `index.html`
- 旧 webroot 备份：`/root/misu-webroot-backup-20261129-082251`（47MB）

## 验证

```text
curl -sI http://127.0.0.1:8080/        -> 200
curl -s  http://127.0.0.1:8080/        -> 引用 index-5DZKftNK.js，标题“谜溯：银哨之后”
curl -sI http://38.76.190.30:8080/     -> 200
Playwright 无头浏览器                   -> canvas 1，无 console/page errors
点击“开始调查”                          -> 出现 1 个 dialogue-box，含“福尔摩斯先生”“银哨”
```

## 注意

- 8080 使用 Python `http.server`，**不提供 gzip**；构建产物本身已 minify，JS 原始 1.34MB / gzip 378KB。若需要更快的首屏，可把 8080 换成 nginx + gzip，但这会改变服务器当前部署方式，本次未做。
- 远端 `dialogues.ts` 的 `OPENING_CG` 仍是 `pending-art`；本次部署的是远端当前游戏流程，不包含本地未提交的“开场 CG 接入”改动。
- 本次只推送了 `cg/`；`src/main.ts`、`styles.css`、`public/assets/video/` 等本地未提交改动未进入远端，也未部署。
