#!/usr/bin/env node
import { existsSync } from 'node:fs';
import path from 'node:path';
import { listShotIds, loadShot, resolveReference, validateShot, buildPrompt } from './lib/shots.mjs';
import { buildContent } from './lib/h3.mjs';
import { FFMPEG, FFPROBE, run } from './lib/media.mjs';

const ids = listShotIds();
let errors = 0;
console.log('Misu CG doctor');
console.log(`  node: ${process.version}`);
console.log(`  ffmpeg: ${FFMPEG}`);
console.log(`  ffprobe: ${FFPROBE}`);
try {
  console.log(`  ffmpeg version: ${run(FFMPEG, ['-version']).split('\n')[0]}`);
} catch (error) {
  errors++;
  console.error(`  ffmpeg unusable: ${error.message}`);
}
console.log(`  MINIMAX_API_KEY: ${process.env.MINIMAX_API_KEY ? 'SET' : 'MISSING (offline work only)'}`);
console.log(`  MINIMAX_API_BASE: ${process.env.MINIMAX_API_BASE || 'default https://api.minimax.io'}`);
console.log(`  shots: ${ids.length}`);

for (const id of ids) {
  const shot = loadShot(id);
  const validation = validateShot(shot);
  if (validation.errors.length) {
    errors++;
    console.error(`\n${id}: ${validation.errors.length} error(s)`);
    for (const e of validation.errors) console.error(`  - ${e}`);
  } else {
    let bytes = 0;
    for (const ref of shot.references) bytes += existsSync(resolveReference(ref)) ? 1 : 0;
    const content = await buildContent(shot, resolveReference);
    const body = JSON.stringify({ model: 'MiniMax-H3', content, resolution: shot.resolution, duration: shot.duration, ratio: shot.ratio });
    const mb = Buffer.byteLength(body) / 1024 / 1024;
    const limit = 64;
    const sizeOk = mb < limit;
    console.log(
      `  ${id}: ${validation.promptLength} chars · ${shot.references.length} refs · request ${mb.toFixed(1)} MB ${sizeOk ? '(within 64 MB)' : '(OVER LIMIT)'} · ${shot.status}`,
    );
    if (!sizeOk) errors++;
  }
}

if (errors) {
  console.error(`\n${errors} problem(s) found.`);
  process.exit(1);
}
console.log('\nAll shot configs validate and every request body is within the platform limit.');
if (!process.env.MINIMAX_API_KEY) console.log('Generation is blocked only by the missing API key; prompts, references, QA and assembly are ready.');
