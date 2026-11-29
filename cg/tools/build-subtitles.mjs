#!/usr/bin/env node
import path from 'node:path';
import { CG_ROOT, listShotIds, loadShot } from './lib/shots.mjs';
import { writeSubtitleFiles } from './lib/subtitles.mjs';

const shots = listShotIds().map(loadShot);
const { srt, ass, events } = writeSubtitleFiles(shots, path.join(CG_ROOT, 'editing'));
console.log(`Wrote ${events.length} subtitle event(s):`);
for (const e of events) console.log(`  ${e.start.toFixed(2)}–${e.end.toFixed(2)}s  ${e.shotId}  ${e.text}`);
console.log(`  ${path.relative(process.cwd(), srt)}`);
console.log(`  ${path.relative(process.cwd(), ass)}`);
