# 部署记录 · 2026-11-29

## 服务器

- 地址：`38.76.190.30`
- 当前游戏端口：**8080**
- 进程：`python3 -m http.server 8080 --bind 0.0.0.0 --directory /opt/misu-8705375`
- Webroot：`/opt/misu-8705375`
- 旧校园版：端口 80 / `/var/www/misu`，已废弃，本次未改动。

## 远端

- 分支：`codex/rebuild`
- 远端 HEAD：`204c966`（概念 CG 开场接入）
- 之前推送：`620e690`（CG 工程 + 成片）、`1066ebb`（清理 QA 中间帧）、`e9ba5a8`（部署记录）
- 剧情基准：`STORY_FINAL.md` 2026-11-28；审查见 `cg/production/REMOTE_STORY_REVIEW.md`

## 发布 1：无 CG 的远端游戏

- 构建目录：`/opt/misu-release-20261129-081554`
- 产物：`index-5DZKftNK.js` + `index-CGfX2KNN.css`
- 旧 webroot 备份：`/root/misu-webroot-backup-20261129-082251`（47MB）
- 结果：线上可玩，但 `OPENING_CG` 仍是 `pending-art`，无开场 CG。

## 发布 2：概念 CG 作为开场（当前线上）

- 接入 commit：`204c966`
- 视频：`public/assets/video/opening-cg.mp4` = 概念 CG 44.1s / 22MB
- 海报：`public/assets/video/opening-cg-poster.jpg`（概念 CG 3.5s 帧）
- 构建目录：`/opt/misu-release-20261129-083247`
- 产物：`index-DHRkYpDB.js`（1.35MB，gzip 379KB）+ `index-CMlHJXJ9.css`
- 线上视频：`http://38.76.190.30:8080/assets/video/opening-cg.mp4`（22MB）
- 旧 webroot 备份：`/root/misu-webroot-backup-20261129-083938`
- Webroot 大小：71MB

## 验证

```text
curl -sI http://127.0.0.1:8080/                       -> 200
curl -s  http://127.0.0.1:8080/                       -> index-DHRkYpDB.js，标题“谜溯：银哨之后”
curl -sI .../assets/video/opening-cg.mp4              -> 200, video/mp4, 22,919,119 bytes
Playwright + Chrome, ?cg=on, 点击“开始调查”             -> .cg-stage 可见
video.currentTime                                     -> 0.239s, duration 44.1s, paused=false
点击“跳过开场 CG”                                      -> .cg-stage 移除，进入 221B 对白“福尔摩斯先生”
404 检查                                               -> 仅 /favicon.ico，无关键资源缺失
```

## 注意

- 8080 使用 Python `http.server`，**不提供 gzip**；JS 原始 1.35MB，视频 22MB。若首屏仍慢，可把 8080 换成 nginx + gzip，或把开场视频压到 720p/更低码率；本次未擅自改服务器结构。
- 旧 64s 开场已废弃；本地文件移到 `/tmp/misu-deprecated-opening/`，未进入仓库。
- 本次只提交了概念 CG 开场相关文件：`src/main.ts`、`src/styles.css`、`dialogues.ts`、`public/assets/video/opening-cg.*`、CG 测试与 README。截图、`narrative-opening.spec.ts` 等无关闭本地改动仍未提交。
- 密码和 API Key 未写入仓库或提交。
