#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CG_ROOT, listShotIds, loadShot, shotDir } from './lib/shots.mjs';
import { FFMPEG, probe, run } from './lib/media.mjs';
import { writeSubtitleFiles } from './lib/subtitles.mjs';

const args = process.argv.slice(2);
const test = args.includes('--test');
const mode = args.includes('--final') ? 'final' : 'preview';
const allowPartial = args.includes('--allow-partial');
const fadeMode = args.includes('--fade');
const burnSubtitles = args.includes('--subtitles');
const transition = 0.4;

const shots = listShotIds().map(loadShot);
if (shots.length === 0) {
  console.error('No shots found.');
  process.exit(1);
}
if (mode === 'final') {
  const notApproved = shots.filter((s) => s.status !== 'APPROVED');
  if (notApproved.length) {
    console.error('Final assembly requires every shot to be APPROVED. Not approved:');
    for (const s of notApproved) console.error(`  - ${s.id} (${s.status})`);
    console.error('Preview assembly is still available without --final.');
    process.exit(1);
  }
}

const picks = shots.map((shot) => ({ shot, clip: test ? path.join(CG_ROOT, 'tests/pipeline-test-7s.mp4') : pickClip(shot) }));
const missing = picks.filter((p) => !p.clip || !existsSync(p.clip));
if (missing.length) {
  console.error('Missing clips for:');
  for (const p of missing) console.error(`  - ${p.shot.id}`);
  console.error('Generate the shots first. No video was assembled.');
  if (!allowPartial) process.exit(1);
}

const usable = picks.filter((p) => p.clip && existsSync(p.clip));
if (usable.length === 0) {
  console.error('No usable clips. No video was assembled.');
  process.exit(1);
}

const stamp = test ? 'tests' : 'editing';
const workDir = path.join(CG_ROOT, stamp, 'normalized');
const cardDir = path.join(CG_ROOT, stamp, 'cards');
mkdirSync(workDir, { recursive: true });
mkdirSync(cardDir, { recursive: true });
mkdirSync(path.join(CG_ROOT, 'output'), { recursive: true });

const titleCard = renderCard('title', 1.2, path.join(cardDir, 'title.mp4'), [
  ['Title', 0, 1.2, '谜溯'],
  ['Subtitle', 0.35, 1.2, '银哨之后 · 概念 CG'],
]);
const endCard = renderCard('end', 1.8, path.join(cardDir, 'end.mp4'), [
  ['Title', 0.1, 1.8, '谜溯 · 银哨之后'],
  ['Subtitle', 0.55, 1.8, 'CONCEPT CG'],
]);

const normalized = usable.map(({ shot, clip }) => normalizeClip(shot, clip, path.join(workDir, `${shot.id}.mp4`)));
const inputs = [titleCard, ...normalized.map((n) => n.file), endCard];
const durations = inputs.map((file) => probe(file).duration);

const outFile = test
  ? path.join(CG_ROOT, 'tests/assembly-test.mp4')
  : path.join(CG_ROOT, `output/misu-cg-${mode}.mp4`);

const subtitleFiles = burnSubtitles ? writeSubtitleFiles(shots, path.join(CG_ROOT, 'editing')) : null;
const { filter, offsets, total } = fadeMode
  ? buildFadeFilter(durations, transition, subtitleFiles?.ass)
  : buildHardFilter(durations, subtitleFiles?.ass);
run(FFMPEG, [
  '-y', '-v', 'error',
  ...inputs.flatMap((file) => ['-i', file]),
  '-filter_complex', filter,
  '-map', '[vout]', '-map', '[aout]',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  '-movflags', '+faststart',
  outFile,
]);

const bodyStart = fadeMode ? durations[0] - transition : durations[0] - 0.4;
let shotCursor = bodyStart;
const shotStarts = usable.map((_, i) => {
  const start = +shotCursor.toFixed(3);
  shotCursor += durations[i + 1] - (fadeMode ? transition : 0);
  return start;
});

const plan = {
  mode: test ? 'pipeline-test' : mode,
  testOnly: test,
  generatedAt: new Date().toISOString(),
  output: path.relative(CG_ROOT, outFile),
  transitionMode: fadeMode ? 'crossfade' : 'hard-cut',
  transitionSeconds: fadeMode ? transition : 0,
  subtitles: subtitleFiles ? path.relative(CG_ROOT, subtitleFiles.ass) : null,
  totalSeconds: total,
  titleCard: path.relative(CG_ROOT, titleCard),
  endCard: path.relative(CG_ROOT, endCard),
  shots: usable.map(({ shot }, i) => ({
    id: shot.id,
    title: shot.title,
    status: shot.status,
    clip: path.relative(CG_ROOT, normalized[i].file),
    source: path.relative(process.cwd(), usable[i].clip),
    start: shotStarts[i],
    duration: durations[i + 1],
    targetDuration: shot.duration,
    trimmed: normalized[i].trimmed,
  })),
  offsets,
};
writeFileSync(path.join(CG_ROOT, stamp, test ? 'assembly-test-plan.json' : 'edit-plan.json'), JSON.stringify(plan, null, 2) + '\n');

console.log(`Assembled ${usable.length} shot(s) into ${path.relative(process.cwd(), outFile)}`);
console.log(`  total: ${total.toFixed(2)}s · 1920x1080 · 24fps · 48kHz stereo`);
if (test) console.log('  TEST ONLY — synthetic test pattern, not generated content.');
if (usable.length !== shots.length) console.log(`  warning: ${shots.length - usable.length} shot(s) missing (partial assembly).`);
console.log(`  plan: ${path.relative(process.cwd(), path.join(CG_ROOT, stamp, test ? 'assembly-test-plan.json' : 'edit-plan.json'))}`);

function pickClip(shot) {
  const dir = shotDir(shot.id);
  if (!existsSync(dir)) return null;
  const selected = path.join(dir, 'selected.mp4');
  if (existsSync(selected)) return selected;
  const generations = readdirSync(dir).filter((n) => /^generation_\d+\.mp4$/.test(n)).sort();
  return generations.length ? path.join(dir, generations[generations.length - 1]) : null;
}

function normalizeClip(shot, clip, out) {
  const info = probe(clip);
  if (!info.video) throw new Error(`no video stream: ${clip}`);
  const target = Math.min(shot.duration, info.duration);
  const vf = 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,settb=1/24,eq=saturation=0.94:contrast=1.03:gamma=0.98,format=yuv420p';
  const common = ['-y', '-v', 'error', '-i', clip, '-t', String(target), '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p'];
  if (info.audio) {
    run(FFMPEG, [...common, '-af', 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', out]);
  } else {
    run(FFMPEG, [...common, '-f', 'lavfi', '-t', String(target), '-i', 'anullsrc=r=48000:cl=stereo', '-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', out]);
  }
  return { file: out, trimmed: target < shot.duration - 0.01, duration: target };
}

function renderCard(name, duration, out, lines) {
  const assFile = path.join(cardDir, `${name}.ass`);
  writeFileSync(assFile, assDocument(lines));
  run(FFMPEG, [
    '-y', '-v', 'error',
    '-f', 'lavfi', '-i', `color=c=0x0b0e12:s=1920x1080:r=24:d=${duration}`,
    '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
    '-t', String(duration),
    '-vf', `ass='${assFile.replace(/'/g, "'\\''")}',settb=1/24`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest',
    '-movflags', '+faststart', out,
  ]);
  return out;
}

function assDocument(lines) {
  const events = lines
    .map(([style, start, end, text]) => `Dialogue: 0,${time(start)},${time(end)},${style},,0,0,0,,${text}`)
    .join('\n');
  return `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Songti SC,110,&H00C6DDE8,&H00C6DDE8,&H0010141A,&H00000000,0,0,0,0,100,100,18,0,1,2,0,5,10,10,10,1
Style: Subtitle,Songti SC,44,&H009A8F7A,&H009A8F7A,&H0010141A,&H00000000,0,0,0,0,100,100,10,0,1,1,0,5,10,10,10,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${events}
`;
}

function time(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = (seconds % 60).toFixed(2).padStart(5, '0');
  return `${h}:${String(m).padStart(2, '0')}:${s}`;
}

function buildFadeFilter(durations, t, assPath) {
  const offsets = [];
  const parts = [];
  const sub = assPath ? `,ass='${filterPath(assPath)}'` : '';
  parts.push('[0:v]fade=t=in:st=0:d=0.6,settb=AVTB[v0]');
  parts.push('[0:a]afade=t=in:st=0:d=0.6[a0]');
  let acc = durations[0];
  let video = '[v0]';
  let audio = '[a0]';
  for (let i = 1; i < durations.length; i++) {
    const offset = +(acc - t).toFixed(3);
    offsets.push(offset);
    const nextV = i === durations.length - 1 ? '[vpre]' : `[v${i}]`;
    const nextA = i === durations.length - 1 ? '[apre]' : `[a${i}]`;
    parts.push(`[${i}:v]settb=AVTB[sv${i}]`);
    parts.push(`${video}[sv${i}]xfade=transition=fade:duration=${t}:offset=${offset}${nextV}`);
    parts.push(`${audio}[${i}:a]acrossfade=d=${t}:c1=tri:c2=tri${nextA}`);
    video = nextV;
    audio = nextA;
    acc = acc + durations[i] - t;
  }
  const total = +acc.toFixed(3);
  parts.push(`[vpre]fade=t=out:st=${Math.max(0, total - 1).toFixed(3)}:d=1,format=yuv420p${sub}[vout]`);
  parts.push(`[apre]afade=t=out:st=${Math.max(0, total - 1).toFixed(3)}:d=1,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`);
  return { filter: parts.join(';'), offsets, total };
}

function buildHardFilter(durations, assPath) {
  const titleDur = durations[0];
  const endDur = durations[durations.length - 1];
  const body = durations.slice(1, -1);
  const bodyCount = body.length;
  const bodyDur = body.reduce((a, b) => a + b, 0);
  const titleFade = 0.4;
  const endFade = 0.6;
  const sub = assPath ? `,ass='${filterPath(assPath)}'` : '';
  const parts = [];
  parts.push('[0:v]fade=t=in:st=0:d=0.5,settb=AVTB[v0]');
  parts.push('[0:a]afade=t=in:st=0:d=0.5[a0]');
  const vLabels = body.map((_, i) => `[${i + 1}:v]`).join('');
  const aLabels = body.map((_, i) => `[${i + 1}:a]`).join('');
  parts.push(`${vLabels}concat=n=${bodyCount}:v=1:a=0[bodyv]`);
  parts.push('[bodyv]settb=AVTB[bodyvs]');
  parts.push(`${aLabels}concat=n=${bodyCount}:v=0:a=1[bodya]`);
  const off1 = +(titleDur - titleFade).toFixed(3);
  parts.push(`[v0][bodyvs]xfade=transition=fade:duration=${titleFade}:offset=${off1}[v1]`);
  parts.push(`[a0][bodya]acrossfade=d=${titleFade}:c1=tri:c2=tri[a1]`);
  const off2 = +(titleDur + bodyDur - titleFade - endFade).toFixed(3);
  parts.push(`[${bodyCount + 1}:v]settb=AVTB[endv]`);
  parts.push(`[v1][endv]xfade=transition=fade:duration=${endFade}:offset=${off2}[v2]`);
  parts.push(`[a1][${bodyCount + 1}:a]acrossfade=d=${endFade}:c1=tri:c2=tri[a2]`);
  const total = +(titleDur + bodyDur + endDur - titleFade - endFade).toFixed(3);
  parts.push(`[v2]fade=t=out:st=${Math.max(0, total - 0.8).toFixed(3)}:d=0.8,format=yuv420p${sub}[vout]`);
  parts.push(`[a2]afade=t=out:st=${Math.max(0, total - 0.8).toFixed(3)}:d=0.8,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`);
  return { filter: parts.join(';'), offsets: [off1, off2], total };
}

function filterPath(p) {
  return p.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "'\\''");
}
