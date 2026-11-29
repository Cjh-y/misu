#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { loadShot, shotDir } from './lib/shots.mjs';
import { hasApiKey, regenerate2k } from './lib/h3.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => /^SHOT_\d{3}$/.test(a));
if (!id) {
  console.error('Usage: node cg/tools/regenerate-2k.mjs SHOT_001 (--source-task-id 123 | --generation 1)');
  process.exit(1);
}
const taskIdIndex = args.indexOf('--source-task-id');
const genIndex = args.indexOf('--generation');
const sourceTaskId = taskIdIndex >= 0 ? args[taskIdIndex + 1] : undefined;
const generation = genIndex >= 0 ? Number(args[genIndex + 1]) : undefined;

if (!sourceTaskId && !generation) {
  console.error('Provide --source-task-id <id> or --generation <n>.');
  process.exit(1);
}
if (!hasApiKey()) {
  console.error('MINIMAX_API_KEY is not set. Nothing was submitted and no video was created.');
  process.exit(2);
}

const shot = loadShot(id);
const dir = shotDir(id);
let taskId = sourceTaskId;
if (!taskId) {
  const meta = path.join(dir, `generation_${String(generation).padStart(3, '0')}.json`);
  if (!existsSync(meta)) {
    console.error(`Missing metadata: ${path.relative(process.cwd(), meta)}`);
    process.exit(1);
  }
  taskId = JSON.parse(readFileSync(meta, 'utf8')).taskId;
}
const outputFile = path.join(dir, `generation_${String(generation ?? 1).padStart(3, '0')}_2k.mp4`);

console.log(`${id}: requesting 2K regeneration from task ${taskId}`);
console.log('Note: the source_task_id path requires MiniMax whitelist access; if refused, use --base-video instead.');
try {
  const result = await regenerate2k({ sourceTaskId: taskId, outputFile });
  console.log(`  done: ${path.relative(process.cwd(), result.outputFile)}`);
  console.log(`  task: ${result.taskId}`);
} catch (error) {
  console.error(`  failed: ${error.message}`);
  process.exit(3);
}
