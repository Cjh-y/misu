import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

export const REPO_ROOT = path.resolve(import.meta.dirname, '../../..');
export const CG_ROOT = path.join(REPO_ROOT, 'cg');
export const SHOTS_ROOT = path.join(CG_ROOT, 'production/shots');
export const REFERENCES_ROOT = path.join(CG_ROOT, 'assets/references');

export const STATUSES = ['PENDING', 'GENERATING', 'GENERATED', 'REVIEW', 'APPROVED', 'REJECTED'];
export const RATIOS = ['adaptive', '21:9', '16:9', '4:3', '1:1', '3:4', '9:16'];
export const RESOLUTIONS = ['480P', '768P', '2K'];
export const MODES = ['ref2va', 'fl2va', 't2va'];

export function shotDir(id) {
  return path.join(SHOTS_ROOT, id);
}

export function listShotIds() {
  if (!existsSync(SHOTS_ROOT)) return [];
  return readdirSync(SHOTS_ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^SHOT_\d{3}$/.test(d.name))
    .map((d) => d.name)
    .sort();
}

export function loadShot(id) {
  const file = path.join(shotDir(id), 'shot.json');
  if (!existsSync(file)) throw new Error(`Shot config not found: ${file}`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function saveShot(shot) {
  const file = path.join(shotDir(shot.id), 'shot.json');
  writeJson(file, shot);
}

export function writeJson(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

export function buildPrompt(shot) {
  return [
    'subject_definitions:',
    shot.subjectDefinitions.join('\n'),
    '',
    'summary:',
    shot.summary,
    '',
    'retention_analysis:',
    shot.retention.join('\n'),
    '',
    'detailed_description:',
    shot.detailedDescription,
    '',
    'overall_soundscape:',
    shot.soundscape,
    '',
    'non_diegetic_music:',
    shot.music,
  ].join('\n');
}

export function resolveReference(ref) {
  return path.join(REFERENCES_ROOT, ref.file);
}

export function validateShot(shot) {
  const errors = [];
  const warnings = [];
  if (!/^SHOT_\d{3}$/.test(shot.id ?? '')) errors.push('id must look like SHOT_001');
  if (!Number.isInteger(shot.duration) || shot.duration < 4 || shot.duration > 15) {
    errors.push('duration must be an integer from 4 to 15 seconds');
  }
  if (!RESOLUTIONS.includes(shot.resolution)) errors.push(`resolution must be one of ${RESOLUTIONS.join(', ')}`);
  if (!RATIOS.includes(shot.ratio)) errors.push(`ratio must be one of ${RATIOS.join(', ')}`);
  if (!MODES.includes(shot.mode)) errors.push(`mode must be one of ${MODES.join(', ')}`);
  if (!STATUSES.includes(shot.status)) errors.push(`status must be one of ${STATUSES.join(', ')}`);
  for (const key of ['subjectDefinitions', 'retention']) {
    if (!Array.isArray(shot[key]) || shot[key].length === 0) errors.push(`${key} must be a non-empty array`);
  }
  for (const key of ['summary', 'detailedDescription', 'soundscape', 'music']) {
    if (typeof shot[key] !== 'string' || shot[key].trim() === '') errors.push(`${key} is required`);
  }
  if (!Array.isArray(shot.references) || shot.references.length === 0) errors.push('references must be non-empty');

  const refs = shot.references ?? [];
  const images = refs.filter((r) => r.role === 'reference_image');
  const keyframes = refs.filter((r) => r.role === 'first_frame' || r.role === 'last_frame');
  if (shot.mode === 'ref2va') {
    if (images.length === 0) errors.push('ref2va requires at least one reference_image');
    if (images.length > 9) errors.push('ref2va supports at most 9 reference images');
    if (keyframes.length > 0) errors.push('ref2va cannot mix first_frame/last_frame with reference images');
  }
  if (shot.mode === 'fl2va') {
    if (keyframes.length === 0) errors.push('fl2va requires first_frame or last_frame');
    if (keyframes.length > 2) errors.push('fl2va supports at most two keyframes');
    if (images.length > 0) errors.push('fl2va cannot mix reference images with keyframes');
  }
  if (refs.length > 12) errors.push('the platform caps mixed inputs at 12 files');

  let totalBytes = 0;
  refs.forEach((ref, i) => {
    const file = resolveReference(ref);
    if (!existsSync(file)) {
      errors.push(`reference ${i + 1} missing: ${ref.file}`);
      return;
    }
    if (!['reference_image', 'first_frame', 'last_frame'].includes(ref.role)) {
      errors.push(`reference ${i + 1} has unsupported role: ${ref.role}`);
    }
    if (ref.file.endsWith('.png')) {
      try {
        const png = PNG.sync.read(readFileSync(file));
        if (png.width < 256 || png.height < 256) errors.push(`reference ${ref.file} is smaller than 256px on a side`);
        if (png.width > 5760 || png.height > 5760) errors.push(`reference ${ref.file} exceeds 5760px on a side`);
        const ratio = png.width / png.height;
        if (ratio < 0.4 || ratio > 2.5) errors.push(`reference ${ref.file} aspect ratio must be within 2:5–5:2`);
      } catch (error) {
        errors.push(`reference ${ref.file} is not a readable PNG: ${error.message}`);
      }
    }
    totalBytes += readFileSync(file).length;
  });
  if (totalBytes * 1.34 > 60 * 1024 * 1024) warnings.push('base64 references approach the 64 MB request limit');

  const prompt = buildPrompt(shot);
  if (prompt.length > 7000) errors.push(`prompt is ${prompt.length} characters; the platform limit is 7000`);
  return { errors, warnings, prompt, promptLength: prompt.length };
}
