#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CG_ROOT, loadShot, saveShot, shotDir } from './lib/shots.mjs';
import { FFMPEG, run, probe } from './lib/media.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => /^SHOT_\d{3}$/.test(a));
if (!id) {
  console.error('Usage: node cg/tools/qa-shot.mjs SHOT_001 [--file generation_001.mp4]');
  process.exit(1);
}
const fileFlagIndex = args.indexOf('--file');
const explicit = fileFlagIndex >= 0 ? args[fileFlagIndex + 1] : null;
const noWrite = args.includes('--no-write');

const shot = loadShot(id);
const dir = shotDir(id);
const clip = explicit ? path.resolve(explicit) : findClip(dir);
if (!clip) {
  console.error(`${id}: no clip found in ${path.relative(process.cwd(), dir)}`);
  console.error('Generate a clip first, or pass --file <path>.');
  process.exit(1);
}

const info = probe(clip);
const checks = [];
const add = (name, pass, detail) => checks.push({ name, pass, detail });

const v = info.video;
const a = info.audio;
add('video stream', Boolean(v), v ? `${v.codec} ${v.width}x${v.height} @ ${v.fps.toFixed(3)}fps` : 'missing');
add('audio stream', Boolean(a), a ? `${a.codec} ${a.sampleRate}Hz ${a.channels}ch` : 'missing');
add('duration', Math.abs(info.duration - shot.duration) <= 1.0, `${info.duration.toFixed(2)}s (target ${shot.duration}s ±1.0s)`);
add('frame rate', v && Math.abs(v.fps - 24) <= 0.2, v ? `${v.fps.toFixed(3)}fps (target 24)` : 'n/a');
add('resolution', v && shortEdge(v) >= 720 && shortEdge(v) <= 1080, v ? `${v.width}x${v.height} (short edge ${shortEdge(v)})` : 'n/a');
add('aspect ratio', v && Math.abs(v.width / v.height - 16 / 9) <= 0.03, v ? (v.width / v.height).toFixed(3) : 'n/a');
add('audio sample rate', a && a.sampleRate >= 32000, a ? `${a.sampleRate}Hz` : 'n/a');

const contact = noWrite ? path.join(CG_ROOT, 'tests', `${id}_qa_contact.png`) : path.join(dir, 'frames_contact.png');
try {
  extractContactSheet(clip, info.duration, contact);
  add('frame extraction', true, path.basename(contact));
} catch (error) {
  add('frame extraction', false, error.message);
}

const allAutoPass = checks.every((c) => c.pass);
const statusNote = allAutoPass ? 'automatic checks passed' : 'automatic checks reported issues';
if (!noWrite) {
  if (!['APPROVED', 'REJECTED'].includes(shot.status)) shot.status = 'REVIEW';
  shot.updatedAt = new Date().toISOString();
  shot.review = { file: path.basename(clip), at: shot.updatedAt, automaticPass: allAutoPass };
  saveShot(shot);

  const qc = { shotId: id, clip: path.basename(clip), generatedAt: shot.updatedAt, info, checks, status: shot.status };
  writeFileSync(path.join(dir, 'qc.json'), JSON.stringify(qc, null, 2) + '\n');
  writeFileSync(path.join(dir, 'evaluation.md'), renderEvaluation(shot, clip, info, checks, contact));
}

console.log(`${id}: ${statusNote}`);
for (const c of checks) console.log(`  ${c.pass ? 'PASS' : 'FAIL'}  ${c.name}: ${c.detail}`);
console.log(`  frames: ${path.relative(process.cwd(), contact)}`);
console.log(`  status: ${shot.status}`);
console.log('Manual identity/story review is still required before APPROVED.');

function findClip(dir) {
  if (!existsSync(dir)) return null;
  const entries = readdirSync(dir).filter((n) => n.endsWith('.mp4'));
  if (entries.includes('selected.mp4')) return path.join(dir, 'selected.mp4');
  const generations = entries.filter((n) => /^generation_\d+\.mp4$/.test(n)).sort();
  if (generations.length) return path.join(dir, generations[generations.length - 1]);
  return entries.length ? path.join(dir, entries.sort()[entries.length - 1]) : null;
}

function shortEdge(v) {
  return Math.min(v.width, v.height);
}

function extractContactSheet(clip, duration, out) {
  const times = [0.05, 0.22, 0.4, 0.58, 0.76, 0.95].map((p) => Math.max(0, duration * p));
  const tmp = path.join(path.dirname(out), '.frames');
  mkdirSync(tmp, { recursive: true });
  const frames = times.map((t, i) => {
    const frame = path.join(tmp, `f${i}.png`);
    run(FFMPEG, ['-y', '-v', 'error', '-ss', String(t), '-i', clip, '-frames:v', '1', '-vf', 'scale=480:270:flags=lanczos', frame]);
    return frame;
  });
  const filter = frames.map((_, i) => `[${i}:v]`).join('') + 'xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0[out]';
  run(FFMPEG, ['-y', '-v', 'error', ...frames.flatMap((f) => ['-i', f]), '-filter_complex', filter, '-map', '[out]', '-frames:v', '1', out]);
}

function renderEvaluation(shot, clip, info, checks, contact) {
  const v = info.video;
  const a = info.audio;
  const auto = checks.map((c) => `| ${c.name} | ${c.pass ? 'PASS' : 'FAIL'} | ${c.detail} |`).join('\n');
  return `# ${shot.id} · ${shot.title} — 镜头验收

- 片段：\`${path.basename(clip)}\`
- 状态：**${shot.status}**
- 自动检查：${checks.every((c) => c.pass) ? '全部通过' : '存在问题'}
- 生成规格：${shot.duration}s · ${shot.resolution} · ${shot.ratio} · ${shot.mode}
- 实际规格：${v ? `${v.width}×${v.height} · ${v.fps.toFixed(3)}fps · ${v.codec}` : '无视频流'}；${a ? `${a.sampleRate}Hz · ${a.channels}ch · ${a.codec}` : '无音频流'}
- 抽帧图：\`${path.basename(contact)}\`

## 自动检查

| 项目 | 结果 | 详情 |
|---|---|---|
${auto}

> 自动检查只验证容器、时长、帧率、分辨率、音频与抽帧是否成功，不能判断角色身份、表演与剧情正确性。

## 人工验收（必须逐项确认）

- [ ] 1. 角色身份是否正确（脸、发型、年龄感与参考一致）
- [ ] 2. 服装是否一致（颜色、领口、配饰、外套结构）
- [ ] 3. 场景结构是否正确（门窗、家具、证据点的空间关系）
- [ ] 4. 道具是否正确（E06/E08/E09/E10 的形态与位置）
- [ ] 5. 人物动作是否自然（步态、手部、重心、接触阴影）
- [ ] 6. 镜头运动是否合理（类型、幅度、速度与分镜一致）
- [ ] 7. 是否出现严重画面畸变（手、脸、肢体、物体融化）
- [ ] 8. 是否符合剧情（不增加/删改案件事实）
- [ ] 9. 是否存在无意义对白（只允许剧本中的台词）
- [ ] 10. 是否能够与前后镜头衔接（光线、服装、位置、动作方向）

## 验收结论

- [ ] APPROVED — 可进入最终成片
- [ ] REJECTED — 需要重生成
- 备注：
`;
}
