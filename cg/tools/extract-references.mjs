#!/usr/bin/env node
/**
 * Extract clean reference crops from the authoritative remote art assets.
 * Sources are read with `git show origin/codex/rebuild:<path>` — never from the
 * local working tree, which may contain abandoned experiments.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const REF = 'origin/codex/rebuild';
const OUT = path.join(REPO_ROOT, 'cg/assets/references');

function readRemote(rel) {
  return execFileSync('git', ['show', `${REF}:${rel}`], {
    cwd: REPO_ROOT,
    maxBuffer: 64 * 1024 * 1024,
  });
}

function crop(png, x, y, w, h, pad = 6) {
  const x0 = Math.max(0, Math.floor(x - pad));
  const y0 = Math.max(0, Math.floor(y - pad));
  const x1 = Math.min(png.width, Math.ceil(x + w + pad));
  const y1 = Math.min(png.height, Math.ceil(y + h + pad));
  const out = new PNG({ width: x1 - x0, height: y1 - y0 });
  PNG.bitblt(png, out, x0, y0, out.width, out.height, 0, 0);
  return out;
}

function upscaleNearest(png, factor) {
  const out = new PNG({ width: png.width * factor, height: png.height * factor });
  for (let y = 0; y < out.height; y++) {
    const sy = Math.floor(y / factor);
    for (let x = 0; x < out.width; x++) {
      const sx = Math.floor(x / factor);
      const si = (sy * png.width + sx) * 4;
      const di = (y * out.width + x) * 4;
      out.data[di] = png.data[si];
      out.data[di + 1] = png.data[si + 1];
      out.data[di + 2] = png.data[si + 2];
      out.data[di + 3] = png.data[si + 3];
    }
  }
  return out;
}

function ensureMinSide(png, minSide = 320) {
  if (Math.min(png.width, png.height) >= minSide) return png;
  const factor = Math.ceil(minSide / Math.min(png.width, png.height));
  return upscaleNearest(png, factor);
}

function write(name, png) {
  png = ensureMinSide(png);
  const file = path.join(OUT, name);
  mkdirSync(path.dirname(file), { recursive: true });
  const data = PNG.sync.write(png);
  writeFileSync(file, data);
  return {
    file: path.relative(REPO_ROOT, file),
    width: png.width,
    height: png.height,
    sha256: createHash('sha256').update(data).digest('hex').slice(0, 16),
  };
}

function bboxInCell(png, cx, cy, cw, ch, { alpha = false, threshold = 26 } = {}) {
  let minX = cx + cw, minY = cy + ch, maxX = cx, maxY = cy;
  for (let y = cy; y < cy + ch; y++) {
    for (let x = cx; x < cx + cw; x++) {
      const i = (y * png.width + x) * 4;
      const a = png.data[i + 3];
      const bright = png.data[i] + png.data[i + 1] + png.data[i + 2];
      const on = alpha ? a > 16 : bright > threshold;
      if (!on) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX || maxY < minY) throw new Error('empty cell');
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function alphaComponents(png) {
  const { width, height, data } = png;
  const visited = new Uint8Array(width * height);
  const out = [];
  for (let start = 0; start < visited.length; start++) {
    if (visited[start] || data[start * 4 + 3] <= 8) continue;
    const queue = [start];
    visited[start] = 1;
    let x = width, y = height, right = 0, bottom = 0;
    for (let q = 0; q < queue.length; q++) {
      const p = queue[q];
      const px = p % width;
      const py = Math.floor(p / width);
      if (px < x) x = px;
      if (py < y) y = py;
      if (px > right) right = px;
      if (py > bottom) bottom = py;
      const neighbors = [
        px > 0 ? p - 1 : -1,
        px < width - 1 ? p + 1 : -1,
        py > 0 ? p - width : -1,
        py < height - 1 ? p + width : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !visited[n] && data[n * 4 + 3] > 8) {
          visited[n] = 1;
          queue.push(n);
        }
      }
    }
    out.push({ x, y, w: right - x + 1, h: bottom - y + 1, area: queue.length });
  }
  return out;
}

function gridCell(png, cols, rows, col, row) {
  const cw = Math.floor(png.width / cols);
  const ch = Math.floor(png.height / rows);
  return { cx: col * cw, cy: row * ch, cw, ch };
}

const manifest = [];

// --- cast portraits: hand-tuned row regions, then alpha bbox inside each ---
{
  const src = 'public/assets/art/characters/portraits/cast-contact-sheet.png';
  const png = PNG.sync.read(readRemote(src));
  const regions = [
    ['holmes_face.png', 0, 0, 440, 444],
    ['watson_face.png', 440, 0, 450, 444],
    ['irene_face.png', 890, 0, 440, 444],
    ['lydia_face.png', 1330, 0, 444, 444],
    ['grayson_face.png', 180, 456, 450, 431],
    ['martha_face.png', 660, 456, 430, 431],
    ['lestrade_face.png', 1120, 456, 600, 431],
  ];
  for (const [name, rx, ry, rw, rh] of regions) {
    const b = bboxInCell(png, rx, ry, rw, rh, { alpha: true });
    manifest.push({ name, source: src, kind: 'portrait', ...write(`characters/${name}`, crop(png, b.x, b.y, b.w, b.h, 8)) });
  }
  // Costume-only crop for Martha: no face, just collar, apron and sleeve.
  {
    const [rx, ry, rw, rh] = [660, 456, 430, 431];
    const b = bboxInCell(png, rx, ry, rw, rh, { alpha: true });
    const top = b.y + Math.floor(b.h * 0.52);
    const costume = crop(png, b.x, top, b.w, b.y + b.h - top, 6);
    manifest.push({ name: 'martha_costume.png', source: src, kind: 'costume', ...write('characters/martha_costume.png', costume) });
  }
}

// --- Holmes sprite: 4x4 transparent sheet, front idle = row 0 col 1 ---
{
  const src = 'public/assets/art/characters/sprites/holmes-phase16.png';
  const png = PNG.sync.read(readRemote(src));
  const { cx, cy, cw, ch } = gridCell(png, 4, 4, 1, 0);
  const b = bboxInCell(png, cx, cy, cw, ch, { alpha: true });
  manifest.push({ name: 'holmes_body.png', source: src, kind: 'sprite-front', ...write('characters/holmes_body.png', crop(png, b.x, b.y, b.w, b.h, 8)) });
  const scarf = crop(
    png,
    b.x + Math.floor(b.w * 0.18),
    b.y + Math.floor(b.h * 0.28),
    Math.floor(b.w * 0.64),
    Math.floor(b.h * 0.36),
    6,
  );
  manifest.push({ name: 'holmes_scarf.png', source: src, kind: 'costume-detail', ...write('characters/holmes_scarf.png', scarf) });
}

// --- Watson sprite: 4x4 transparent sheet, front idle = row 0 col 0 ---
{
  const src = 'public/assets/art/characters/sprites/watson.png';
  const png = PNG.sync.read(readRemote(src));
  const { cx, cy, cw, ch } = gridCell(png, 4, 4, 0, 0);
  const b = bboxInCell(png, cx, cy, cw, ch, { alpha: true });
  manifest.push({ name: 'watson_body.png', source: src, kind: 'sprite-front', ...write('characters/watson_body.png', crop(png, b.x, b.y, b.w, b.h, 8)) });
}

// --- evidence triptych: three equal panels ---
{
  const src = 'public/assets/art/evidence/evidence-triptych.png';
  const png = PNG.sync.read(readRemote(src));
  const names = ['E06_door_window_lock.png', 'E08_vent_mesh.png', 'E09_bell_rope.png'];
  const cw = Math.floor(png.width / 3);
  names.forEach((name, i) => {
    manifest.push({ name, source: src, kind: 'evidence-panel', ...write(`evidence/${name}`, crop(png, i * cw, 0, cw, png.height, 2)) });
  });
  // Tight crops remove the red evidence-sheet wallpaper so the room reference controls wall color.
  manifest.push({
    name: 'E08_vent_mesh_tight.png',
    source: src,
    kind: 'evidence-tight',
    ...write('evidence/E08_vent_mesh_tight.png', crop(png, cw + 150, 115, 380, 320, 2)),
  });
  manifest.push({
    name: 'E09_bell_rope_tight.png',
    source: src,
    kind: 'evidence-tight',
    ...write('evidence/E09_bell_rope_tight.png', crop(png, cw * 2 + 180, 20, 240, 760, 4)),
  });
}

// --- complete room composition: furniture included (phase16) ---
{
  const src = 'public/assets/art/environments/rooms/lydia-bedroom-phase16.png';
  const png = PNG.sync.read(readRemote(src));
  manifest.push({
    name: 'ref_lydia_bedroom_complete.png',
    source: src,
    kind: 'room-complete',
    ...write('environments/ref_lydia_bedroom_complete.png', png),
  });
  manifest.push({
    name: 'ref_lydia_bed_head.png',
    source: src,
    kind: 'spatial-detail',
    ...write('environments/ref_lydia_bed_head.png', crop(png, 600, 20, 560, 480, 2)),
  });
}

// --- full-scene and mood plates: copied, not cropped ---
{
  const plates = [
    ['environments/ref_221b.png', 'public/assets/art/environments/rooms/221b-room-base.png'],
    ['environments/ref_manor_corridor.png', 'public/assets/art/environments/rooms/manor-corridor-room-base.png'],
    ['environments/ref_lydia_bedroom.png', 'public/assets/art/environments/rooms/lydia-bedroom-room-base.png'],
    ['props/ref_fake_bell_rope.png', 'public/assets/art/props/fake-bell-rope.png'],
    ['mood/ref_london_rain.png', 'public/assets/art/title/london-rain.png'],
  ];
  for (const [name, src] of plates) {
    const png = PNG.sync.read(readRemote(src));
    manifest.push({ name: path.basename(name), source: src, kind: 'plate', ...write(name, png) });
  }
}

writeFileSync(
  path.join(OUT, 'references.manifest.json'),
  JSON.stringify({ ref: REF, generatedAt: new Date().toISOString(), files: manifest }, null, 2) + '\n',
);

console.log(`Wrote ${manifest.length} reference files to cg/assets/references`);
for (const m of manifest) console.log(`${m.width}x${m.height}  ${m.name}  <- ${m.source}`);
