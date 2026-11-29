#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { CG_ROOT, listShotIds, loadShot, shotDir } from './lib/shots.mjs';

const rows = listShotIds().map((id) => {
  const shot = loadShot(id);
  const dir = shotDir(id);
  const files = existsSync(dir) ? readdirSync(dir) : [];
  const generations = files.filter((n) => /^generation_\d+\.mp4$/.test(n)).length;
  const twoK = files.filter((n) => /_2k\.mp4$/.test(n)).length;
  const selected = existsSync(path.join(dir, 'selected.mp4'));
  const evaluation = path.join(dir, 'evaluation.md');
  let auto = '—';
  if (existsSync(evaluation)) {
    const text = readFileSync(evaluation, 'utf8');
    auto = text.includes('自动检查：全部通过') ? 'PASS' : 'CHECK';
  }
  return { id, title: shot.title, status: shot.status, duration: shot.duration, generations, twoK, selected, auto };
});

console.log('Shot     Status       Gen  2K  Sel  Auto   Title');
for (const r of rows) {
  console.log(
    `${r.id}  ${r.status.padEnd(11)}  ${String(r.generations).padEnd(3)} ${String(r.twoK).padEnd(2)}  ${(r.selected ? 'yes' : 'no ').padEnd(4)} ${r.auto.padEnd(5)}  ${r.title}`,
  );
}

const costFile = path.join(CG_ROOT, 'production/manifests/cost-log.json');
if (existsSync(costFile)) {
  const entries = JSON.parse(readFileSync(costFile, 'utf8'));
  const total = entries.reduce((sum, e) => sum + (e.estimatedUsd || 0), 0);
  console.log(`\nRecorded generations: ${entries.length}; estimated spend: $${total.toFixed(2)}`);
} else {
  console.log('\nNo generations recorded yet (cost-log.json is empty).');
}

const approved = rows.filter((r) => r.status === 'APPROVED').length;
console.log(`Approved: ${approved}/${rows.length}. Final assembly requires all shots APPROVED.`);
