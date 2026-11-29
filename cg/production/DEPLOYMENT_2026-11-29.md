# 部署记录 · 2026-11-29

## 服务器

- 地址：`38.76.190.30`
- 当前游戏端口：**8080**
- 进程：`python3 -m http.server 8080 --bind 0.0.0.0 --directory /opt/misu-8705375`
- Webroot：`/opt/misu-8705375`
- 旧校园版：端口 80 / `/var/www/misu`，已废弃，本次未改动。

## 远端

- 分支：`codex/rebuild`
- 本轮提交：
  - `204c966` 概念 CG 作为开场
  - `319f0a8` 加载进度条 + 移动端 Blob 播放
  - `010435f` 视频请求先于世界场景资源
  - `f4d8a63` CG 期间不加载世界场景
  - `6f68b31` 720p 网页版开场视频
- 剧情基准：`STORY_FINAL.md` 2026-11-28；审查见 `cg/production/REMOTE_STORY_REVIEW.md`

## 当前线上

- 构建目录：`/opt/misu-release-20261129-091022`
- JS：`index-EIieoF8S.js`（1.35MB，gzip 380KB）
- CSS：`index-BZGgeUDc.css`
- 开场视频：`/opt/misu-8705375/assets/video/opening-cg.mp4`
  - 1280×720，44.1s，**5.7MB**
  - 1080p 母版保留在 `cg/output/misu-cg-final.mp4`
- 海报：`opening-cg-poster.jpg`（143KB）
- 最新 webroot 备份：`/root/misu-webroot-backup-20261129-091602`

## 加载行为

- 点击“开始调查”后先显示 CG 舞台与海报。
- 桌面：原生 `<video>` 流式播放，顶部进度条按 `buffered` 增长。
- 触屏/移动：用 `fetch` 分块下载，顶部进度条按字节增长；完成后用 Blob 播放，不依赖服务器 Range。
- 跳过/结束后才启动 221B 世界场景，避免美术资源与视频抢连接。
- 跳过会中止下载并释放 Blob。

## 验证

```text
桌面 Chrome, ?cg=on
  -> 进度 0% → 3%，currentTime 0.254s，duration 44.1s，原生 src
  -> 跳过进入对白“福尔摩斯先生”
移动 Chrome 模拟 iPhone, ?cg=blob
  -> 进度 0% → 74%，currentTime 0.240s，duration 44.118s，blob: src
  -> 跳过进入对白“福尔摩斯先生”
  -> 404 仅为 /favicon.ico，无关键资源缺失
```

## 已知性能问题

首次点击“开始调查”后，进度条可能先停在 0% 约 12 秒，然后才开始增长。原因是 8080 的 Python `http.server` 被外部慢连接/机器人连接挤占，请求排队；视频已压到 5.7MB，传输本身很快，但首字节等待仍在。

已准备 nginx 配置：`cg/production/server/misu-8080.nginx`（支持 Range/206、gzip、更大的 backlog，端口和 webroot 不变）。切换需要停止当前 Python 服务，属于服务器进程变更，本次未擅自执行。若切换，移动端 0% 等待应显著缩短。

## 其他

- 旧 64s 开场已废弃；本地文件移到 `/tmp/misu-deprecated-opening/`，未进入仓库。
- 本次只提交概念 CG 开场相关文件；截图、`narrative-opening.spec.ts` 等无关闭本地改动仍未提交。
- 密码和 API Key 未写入仓库或提交。
