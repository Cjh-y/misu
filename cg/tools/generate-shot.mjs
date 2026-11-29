#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { CG_ROOT, loadShot, saveShot, shotDir, resolveReference, validateShot } from './lib/shots.mjs';
import { estimateCost, generateShot, hasApiKey, baseUrl, MODEL, queryVideoTask } from './lib/h3.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => /^SHOT_\d{3}$/.test(a));
if (!id) {
  console.error('Usage: node cg/tools/generate-shot.mjs SHOT_001 [--dry-run] [--count 1] [--retries 2] [--interval 10] [--timeout 45]');
  process.exit(1);
}
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const dryRun = args.includes('--dry-run');
const count = Number(flag('--count', '1'));
const retries = Number(flag('--retries', '2'));
const intervalMs = Number(flag('--interval', '10')) * 1000;
const timeoutMs = Number(flag('--timeout', '45')) * 60 * 1000;

const shot = loadShot(id);
const validation = validateShot(shot);
if (validation.errors.length) {
  console.error(`${id} failed validation:`);
  for (const error of validation.errors) console.error(`  - ${error}`);
  process.exit(1);
}

const cost = estimateCost(shot);
console.log(`${id} · ${shot.title}`);
console.log(`  ${shot.duration}s · ${shot.resolution} · ${shot.ratio} · ${shot.mode} · ${shot.references.length} refs`);
console.log(`  prompt: ${validation.promptLength} chars`);
console.log(`  estimated cost: $${cost.estimatedTotalUsd} (${shot.duration}s × $${cost.rateUsdPerSecond}/s${cost.extraImageUsd ? ` + $${cost.extraImageUsd} extra images` : ''})`);

if (args.includes('--auth-check')) {
  if (!hasApiKey()) {
    console.error('MINIMAX_API_KEY is not set.');
    process.exit(2);
  }
  try {
    const task = await queryVideoTask('0');
    console.log(`AUTH OK · ${baseUrl()} · ${JSON.stringify(task).slice(0, 300)}`);
    process.exit(0);
  } catch (error) {
    console.error(`AUTH FAIL · ${baseUrl()} · ${error.message}`);
    process.exit(4);
  }
}

if (dryRun) {
  console.log('\nDRY RUN — request summary (references are not inlined):');
  console.log(JSON.stringify({
    endpoint: `${baseUrl()}/v2/video_generation`,
    model: MODEL,
    resolution: shot.resolution,
    duration: shot.duration,
    ratio: shot.ratio,
    generate_audio: shot.generateAudio !== false,
    content: [
      { type: 'text', text: `<${validation.promptLength} characters; see production/shots/${id}/prompt.md>` },
      ...shot.references.map((ref, i) => ({ type: 'image_url', role: ref.role, picture: i + 1, file: ref.file, resolved: resolveReference(ref) })),
    ],
  }, null, 2));
  console.log('\nDry run only; no task submitted.');
  process.exit(0);
}

if (!hasApiKey()) {
  console.error('\nMINIMAX_API_KEY is not set. Nothing was submitted and no video was created.');
  console.error('Configure it in your shell (never commit it):');
  console.error('  export MINIMAX_API_KEY="your-key"');
  console.error('  # optional for the China site: export MINIMAX_API_BASE="https://api.minimaxi.com"');
  console.error('\nThen re-run this command. You can validate everything offline with --dry-run.');
  process.exit(2);
}

const dir = shotDir(id);
mkdirSync(dir, { recursive: true });
const logFile = path.join(CG_ROOT, 'production/manifests/generation-log.jsonl');
const costFile = path.join(CG_ROOT, 'production/manifests/cost-log.json');

shot.status = 'GENERATING';
shot.updatedAt = new Date().toISOString();
saveShot(shot);

let completed = 0;
for (let n = 0; n < count; n++) {
  let attempt = 0;
  while (true) {
    try {
      const result = await generateShot({
        shot,
        resolveReference,
        outDir: dir,
        intervalMs,
        timeoutMs,
        onStatus: (status, task) => {
          console.log(`  [${id}] attempt ${attempt + 1}/${retries + 1}: ${status}${task?.status ? ` (${task.status})` : ''}`);
        },
      });
      completed++;
      const entry = {
        at: new Date().toISOString(),
        shotId: id,
        generation: result.index,
        taskId: result.taskId,
        file: path.basename(result.videoFile),
        estimatedUsd: result.cost.estimatedTotalUsd,
      };
      appendFileSync(logFile, JSON.stringify(entry) + '\n');
      appendCost(costFile, entry);
      shot.status = 'GENERATED';
      shot.updatedAt = entry.at;
      shot.history = shot.history ?? [];
      shot.history.push({ ...entry, event: 'generated' });
      saveShot(shot);
      console.log(`  saved ${path.relative(process.cwd(), result.videoFile)}`);
      break;
    } catch (error) {
      attempt++;
      const entry = { at: new Date().toISOString(), shotId: id, event: 'failed', attempt, message: error.message };
      appendFileSync(logFile, JSON.stringify(entry) + '\n');
      console.error(`  generation failed (attempt ${attempt}/${retries + 1}): ${error.message}`);
      if (attempt > retries) {
        shot.status = 'PENDING';
        shot.updatedAt = new Date().toISOString();
        shot.history = shot.history ?? [];
        shot.history.push(entry);
        saveShot(shot);
        process.exit(3);
      }
      console.error('  retrying...');
    }
  }
}

console.log(`\n${id}: ${completed} generation(s) completed. Review the clips, then run QA.`);
console.log(`Next: node cg/tools/qa-shot.mjs ${id}`);

function appendCost(file, entry) {
  let entries = [];
  if (existsSync(file)) {
    try {
      entries = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      entries = [];
    }
  }
  entries.push(entry);
  writeFileSync(file, JSON.stringify(entries, null, 2) + '\n');
}
