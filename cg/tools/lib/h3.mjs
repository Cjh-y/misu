import { createWriteStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { buildPrompt } from './shots.mjs';

export const DEFAULT_BASE_URL = 'https://api.minimax.io';
export const MODEL = 'MiniMax-H3';
export const RATES_USD_PER_SECOND = { '480P': 0.04, '768P': 0.08, '2K': 0.13 };

export function apiKey() {
  const key = process.env.MINIMAX_API_KEY;
  if (!key) {
    throw new Error(
      'MINIMAX_API_KEY is not set. Export it before generating: `export MINIMAX_API_KEY=...` (never commit it).',
    );
  }
  return key;
}

export function hasApiKey() {
  return Boolean(process.env.MINIMAX_API_KEY);
}

export function baseUrl() {
  return (process.env.MINIMAX_API_BASE || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

export function estimateCost(shot) {
  const seconds = RATES_USD_PER_SECOND[shot.resolution] ?? 0;
  const extraImages = Math.max(0, shot.references.length - 5);
  return {
    outputSeconds: shot.duration,
    rateUsdPerSecond: seconds,
    outputUsd: +(seconds * shot.duration).toFixed(4),
    extraImageUsd: +(extraImages * 0.04).toFixed(4),
    estimatedTotalUsd: +(seconds * shot.duration + extraImages * 0.04).toFixed(4),
    note: 'Estimate from MiniMax public pricing; the platform invoice is authoritative.',
  };
}

function mimeFor(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.heic') return 'image/heic';
  if (ext === '.heif') return 'image/heif';
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.wav') return 'audio/wav';
  return 'image/png';
}

export async function fileToDataUri(file, { maxMb = 30 } = {}) {
  const info = await stat(file);
  if (info.size > maxMb * 1024 * 1024) throw new Error(`input file exceeds ${maxMb} MB: ${file}`);
  const data = await readFile(file);
  return `data:${mimeFor(file)};base64,${data.toString('base64')}`;
}

export async function buildContent(shot, resolveReference, { inline = true } = {}) {
  const content = [{ type: 'text', text: buildPrompt(shot) }];
  for (const ref of shot.references) {
    const file = resolveReference(ref);
    const url = inline ? await fileToDataUri(file) : file;
    content.push({ type: 'image_url', image_url: { url }, role: ref.role });
  }
  return content;
}

export async function createVideoTask(shot, resolveReference, { inline = true } = {}) {
  const body = {
    model: MODEL,
    content: await buildContent(shot, resolveReference, { inline }),
    resolution: shot.resolution,
    duration: shot.duration,
    ratio: shot.ratio,
    generate_audio: shot.generateAudio !== false,
  };
  const response = await fetch(`${baseUrl()}/v2/video_generation`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const payload = await parseJson(response);
  if (!response.ok) throw apiError(response.status, payload);
  const taskId = payload.task_id ?? payload.task?.id;
  if (!taskId) throw new Error(`H3 create response missing task_id: ${JSON.stringify(payload).slice(0, 500)}`);
  return { taskId, response: payload };
}

export async function queryVideoTask(taskId) {
  const response = await fetch(`${baseUrl()}/v2/query/video_generation/${encodeURIComponent(taskId)}`, {
    headers: { Authorization: `Bearer ${apiKey()}` },
  });
  const payload = await parseJson(response);
  if (!response.ok) throw apiError(response.status, payload);
  return payload.task ?? payload;
}

export async function waitForVideo(taskId, { intervalMs = 10_000, timeoutMs = 45 * 60 * 1000, onStatus } = {}) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    last = await queryVideoTask(taskId);
    const status = last.status ?? 'unknown';
    onStatus?.(status, last);
    if (status === 'succeeded') return last;
    if (status === 'failed' || status === 'cancelled') {
      throw new Error(`H3 task ${taskId} ended with status ${status}: ${JSON.stringify(last).slice(0, 800)}`);
    }
    await sleep(intervalMs);
  }
  throw new Error(`H3 task ${taskId} timed out after ${Math.round(timeoutMs / 1000)}s; last status: ${last?.status}`);
}

export async function downloadVideo(url, destination) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`download failed: HTTP ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(destination));
  return destination;
}

export async function regenerate2k({ sourceTaskId, baseVideo, shot, resolveReference, outputFile }) {
  let body;
  if (sourceTaskId) {
    body = { model: MODEL, source_task_id: sourceTaskId, resolution: '2K' };
  } else {
    if (!baseVideo) throw new Error('regenerate2k needs sourceTaskId or baseVideo');
    const content = await buildContent(shot, resolveReference, { inline: true });
    content.push({ type: 'video_url', video_url: { url: await fileToDataUri(baseVideo, { maxMb: 50 }) }, role: 'base_video' });
    body = { model: MODEL, content, resolution: '2K', generate_audio: shot.generateAudio !== false };
  }
  const response = await fetch(`${baseUrl()}/v2/video_regeneration`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const payload = await parseJson(response);
  if (!response.ok) throw apiError(response.status, payload);
  const taskId = payload.task_id ?? payload.task?.id;
  if (!taskId) throw new Error(`H3 regeneration response missing task_id`);
  const task = await waitForVideo(taskId);
  if (task.content?.url) await downloadVideo(task.content.url, outputFile);
  return { taskId, task, outputFile };
}

export async function generateShot({ shot, resolveReference, outDir, onStatus, intervalMs, timeoutMs }) {
  if (!hasApiKey()) throw new Error('MINIMAX_API_KEY is not set; refusing to submit a generation task.');
  const index = await nextGenerationIndex(outDir);
  const stem = `generation_${String(index).padStart(3, '0')}`;
  const videoFile = path.join(outDir, `${stem}.mp4`);
  const metaFile = path.join(outDir, `${stem}.json`);
  const startedAt = new Date().toISOString();
  const cost = estimateCost(shot);

  const { taskId, response } = await createVideoTask(shot, resolveReference);
  onStatus?.('submitted', { taskId });
  const task = await waitForVideo(taskId, { intervalMs, timeoutMs, onStatus });
  const url = task.content?.url;
  if (!url) throw new Error(`H3 task ${taskId} succeeded without content.url`);

  await downloadVideo(url, videoFile);
  const metadata = {
    shotId: shot.id,
    generation: index,
    model: MODEL,
    taskId,
    startedAt,
    finishedAt: new Date().toISOString(),
    request: {
      resolution: shot.resolution,
      duration: shot.duration,
      ratio: shot.ratio,
      generateAudio: shot.generateAudio !== false,
      mode: shot.mode,
      references: shot.references.map((r, i) => ({ picture: i + 1, file: r.file, role: r.role, purpose: r.purpose })),
      promptLength: buildPrompt(shot).length,
    },
    response,
    task,
    output: path.basename(videoFile),
    cost,
  };
  await import('node:fs/promises').then(({ writeFile }) => writeFile(metaFile, JSON.stringify(metadata, null, 2) + '\n'));
  return { taskId, task, videoFile, metaFile, index, cost };
}

async function nextGenerationIndex(outDir) {
  const { readdir } = await import('node:fs/promises');
  let entries = [];
  try {
    entries = await readdir(outDir);
  } catch {
    return 1;
  }
  const numbers = entries
    .map((name) => /^generation_(\d+)\.(mp4|json)$/.exec(name))
    .filter(Boolean)
    .map((m) => Number(m[1]));
  return (numbers.length ? Math.max(...numbers) : 0) + 1;
}

async function parseJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { raw: text };
  }
}

function apiError(status, payload) {
  const error = payload?.error;
  const message = error?.message || payload?.message || JSON.stringify(payload).slice(0, 500);
  return new Error(`MiniMax API HTTP ${status}: ${message}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
