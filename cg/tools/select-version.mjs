#!/usr/bin/env node
import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { loadShot, saveShot, shotDir } from './lib/shots.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => /^SHOT_\d{3}$/.test(a));
const genIndex = args.indexOf('--generation');
const generation = genIndex >= 0 ? Number(args[genIndex + 1]) : null;
const twoK = args.includes('--2k');
if (!id || !Number.isInteger(generation) || generation < 1) {
  console.error('Usage: node cg/tools/select-version.mjs SHOT_001 --generation 1 [--2k]');
  process.exit(1);
}

const dir = shotDir(id);
const stem = `generation_${String(generation).padStart(3, '0')}${twoK ? '_2k' : ''}`;
const source = path.join(dir, `${stem}.mp4`);
if (!existsSync(source)) {
  console.error(`Not found: ${path.relative(process.cwd(), source)}`);
  process.exit(1);
}
const target = path.join(dir, 'selected.mp4');
copyFileSync(source, target);
const shot = loadShot(id);
shot.selected = { generation, twoK, source: path.basename(source), file: 'selected.mp4', at: new Date().toISOString() };
shot.updatedAt = shot.selected.at;
shot.history = shot.history ?? [];
shot.history.push({ at: shot.selected.at, event: 'selected', generation, twoK, file: 'selected.mp4' });
saveShot(shot);
console.log(`${id}: selected ${path.basename(source)} -> selected.mp4`);
