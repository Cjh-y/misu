#!/usr/bin/env node
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { buildPrompt, listShotIds, loadShot, resolveReference, shotDir, validateShot } from './lib/shots.mjs';

const ids = process.argv.slice(2).filter((a) => /^SHOT_\d{3}$/.test(a));
const targets = ids.length ? ids : listShotIds();
let failed = 0;

for (const id of targets) {
  const shot = loadShot(id);
  const { errors, warnings, prompt, promptLength } = validateShot(shot);
  if (errors.length) {
    failed++;
    console.error(`\n${id}: ${errors.length} error(s)`);
    for (const e of errors) console.error(`  - ${e}`);
  }
  for (const w of warnings) console.warn(`${id}: warning: ${w}`);
  mkdirSync(shotDir(id), { recursive: true });
  const file = path.join(shotDir(id), 'prompt.md');
  writeFileSync(file, prompt + '\n');
  const references = {
    shotId: id,
    mode: shot.mode,
    referenceImageLimit: 9,
    count: shot.references.length,
    references: shot.references.map((ref, i) => ({
      picture: i + 1,
      label: `<Picture ${i + 1}>`,
      file: ref.file,
      resolved: path.relative(process.cwd(), resolveReference(ref)),
      role: ref.role,
      subject: ref.subject,
      purpose: ref.purpose,
    })),
  };
  writeFileSync(path.join(shotDir(id), 'references.json'), JSON.stringify(references, null, 2) + '\n');
  if (!errors.length) {
    console.log(`${id}: OK  ${promptLength} chars  ${shot.references.length} refs  ${shot.duration}s ${shot.resolution} ${shot.ratio}`);
  }
}

if (failed) {
  console.error(`\n${failed} shot(s) failed validation`);
  process.exit(1);
}
console.log(`\nValidated ${targets.length} shot(s); prompt.md written for each.`);
