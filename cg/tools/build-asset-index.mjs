#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const REF = 'origin/codex/rebuild';
const OUT = path.join(REPO_ROOT, 'cg/assets/asset-index.json');

const commit = execFileSync('git', ['rev-parse', REF], { cwd: REPO_ROOT }).toString().trim();
const files = execFileSync('git', ['ls-tree', '-r', '--name-only', REF, '--', 'public/assets/art'], { cwd: REPO_ROOT })
  .toString()
  .trim()
  .split('\n')
  .filter((f) => f.endsWith('.png'));

const assets = files.map((file) => {
  const buffer = execFileSync('git', ['show', `${REF}:${file}`], { cwd: REPO_ROOT, maxBuffer: 64 * 1024 * 1024 });
  const parts = file.split('/');
  const category = parts[3] || 'other';
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return {
    path: file,
    category,
    width,
    height,
    bytes: buffer.length,
    rgba: buffer[25] === 6 || buffer[25] === 4,
  };
});

const byCategory = {};
for (const asset of assets) byCategory[asset.category] = (byCategory[asset.category] || 0) + 1;

const index = {
  repository: 'https://github.com/Cjh-y/misu',
  ref: REF,
  commit,
  generatedAt: new Date().toISOString(),
  note: 'Only public/assets/art PNGs from the remote commit are listed. Local working-tree experiments are excluded.',
  categories: byCategory,
  assets,
};
writeFileSync(OUT, JSON.stringify(index, null, 2) + '\n');
console.log(`Indexed ${assets.length} remote art PNG(s) at ${commit.slice(0, 12)}`);
for (const [category, count] of Object.entries(byCategory)) console.log(`  ${category}: ${count}`);
console.log(`  ${path.relative(process.cwd(), OUT)}`);
