import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createVideoTask, generateShot, estimateCost } from '../tools/lib/h3.mjs';
import { loadShot, resolveReference } from '../tools/lib/shots.mjs';

process.env.MINIMAX_API_KEY = 'test-key-not-real';

const shot = loadShot('SHOT_004');
const calls = [];

function jsonResponse(value) {
  return new Response(JSON.stringify(value), { status: 200, headers: { 'content-type': 'application/json' } });
}

globalThis.fetch = async (url, options = {}) => {
  const href = String(url);
  calls.push({ href, options });
  if (href.endsWith('/v2/video_generation')) {
    return jsonResponse({ task_id: `task-${calls.length}` });
  }
  if (href.includes('/v2/query/video_generation/')) {
    const okay = true;
    return jsonResponse({
      task: {
        id: 'task',
        model: 'MiniMax-H3',
        status: okay ? 'succeeded' : 'running',
        content: { url: 'https://example.test/fake.mp4' },
        resolution: shot.resolution,
        duration: shot.duration,
        usage: { total_seconds: shot.duration, output_seconds: shot.duration },
      },
    });
  }
  if (href === 'https://example.test/fake.mp4') {
    return new Response(new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]), { status: 200 });
  }
  throw new Error(`unexpected fetch: ${href}`);
};

test('createVideoTask builds the documented H3 Ref2VA request', async () => {
  calls.length = 0;
  const { taskId } = await createVideoTask(shot, resolveReference);
  assert.equal(taskId, 'task-1');
  const call = calls[0];
  assert.equal(call.href, 'https://api.minimax.io/v2/video_generation');
  assert.equal(call.options.headers.Authorization, 'Bearer test-key-not-real');
  const body = JSON.parse(call.options.body);
  assert.equal(body.model, 'MiniMax-H3');
  assert.equal(body.resolution, '768P');
  assert.equal(body.duration, 6);
  assert.equal(body.ratio, '16:9');
  assert.equal(body.generate_audio, true);
  assert.equal(body.content.length, shot.references.length + 1);
  assert.equal(body.content[0].type, 'text');
  assert.match(body.content[0].text, /^subject_definitions:/);
  assert.match(body.content[0].text, /overall_soundscape:/);
  for (let i = 1; i < body.content.length; i++) {
    assert.equal(body.content[i].type, 'image_url');
    assert.equal(body.content[i].role, 'reference_image');
    assert.match(body.content[i].image_url.url, /^data:image\/png;base64,/);
  }
});

test('generateShot keeps every successful generation and never overwrites', async () => {
  const outDir = mkdtempSync(path.join(os.tmpdir(), 'misu-h3-test-'));
  try {
    const first = await generateShot({ shot, resolveReference, outDir, intervalMs: 10, timeoutMs: 5000 });
    const second = await generateShot({ shot, resolveReference, outDir, intervalMs: 10, timeoutMs: 5000 });
    assert.equal(first.index, 1);
    assert.equal(second.index, 2);
    const files = readdirSync(outDir).sort();
    assert.deepEqual(files, [
      'generation_001.json',
      'generation_001.mp4',
      'generation_002.json',
      'generation_002.mp4',
    ]);
    const meta = JSON.parse(readFileSync(path.join(outDir, 'generation_001.json'), 'utf8'));
    assert.equal(meta.shotId, 'SHOT_004');
    assert.equal(meta.request.references.length, shot.references.length);
    assert.equal(meta.cost.estimatedTotalUsd, estimateCost(shot).estimatedTotalUsd);
    assert.ok(readFileSync(path.join(outDir, 'generation_001.mp4')).length > 0);
    assert.ok(readFileSync(path.join(outDir, 'generation_002.mp4')).length > 0);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
