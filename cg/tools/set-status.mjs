#!/usr/bin/env node
import { loadShot, saveShot, STATUSES } from './lib/shots.mjs';

const [id, status, ...rest] = process.argv.slice(2);
const noteIndex = rest.indexOf('--note');
const note = noteIndex >= 0 ? rest[noteIndex + 1] : '';
if (!/^SHOT_\d{3}$/.test(id ?? '') || !STATUSES.includes(status)) {
  console.error(`Usage: node cg/tools/set-status.mjs SHOT_001 <${STATUSES.join('|')}> [--note "..."]`);
  process.exit(1);
}
const shot = loadShot(id);
const previous = shot.status;
shot.status = status;
shot.updatedAt = new Date().toISOString();
shot.history = shot.history ?? [];
shot.history.push({ at: shot.updatedAt, event: 'status', from: previous, to: status, note });
saveShot(shot);
console.log(`${id}: ${previous} -> ${status}${note ? ` (${note})` : ''}`);
