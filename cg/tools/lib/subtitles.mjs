import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function collectSubtitles(shots, { titleDuration = 1.2, titleTransition = 0.4 } = {}) {
  let cursor = titleDuration - titleTransition;
  const events = [];
  for (const shot of shots) {
    if (shot.subtitle?.text) {
      events.push({
        shotId: shot.id,
        text: shot.subtitle.text,
        start: +(cursor + (shot.subtitle.start ?? 0.5)).toFixed(3),
        end: +(cursor + (shot.subtitle.end ?? shot.duration - 0.5)).toFixed(3),
      });
    }
    cursor += shot.duration;
  }
  return events;
}

export function writeSubtitleFiles(shots, outDir) {
  mkdirSync(outDir, { recursive: true });
  const events = collectSubtitles(shots);
  const srt = path.join(outDir, 'subtitles.srt');
  const ass = path.join(outDir, 'subtitles.ass');
  writeFileSync(srt, renderSrt(events));
  writeFileSync(ass, renderAss(events));
  return { srt, ass, events };
}

function renderSrt(events) {
  return events
    .map((e, i) => `${i + 1}\n${srtTime(e.start)} --> ${srtTime(e.end)}\n${e.text}\n`)
    .join('\n');
}

function renderAss(events) {
  const lines = events
    .map((e) => `Dialogue: 0,${assTime(e.start)},${assTime(e.end)},Dialogue,,0,0,0,,${e.text}`)
    .join('\n');
  return `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Dialogue,Songti SC,46,&H00E8DDC6,&H00E8DDC6,&H0010141A,&H64000000,0,0,0,0,100,100,2,0,1,2,0,2,60,60,72,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${lines}
`;
}

function srtTime(seconds) {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const millis = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

function assTime(seconds) {
  const cs = Math.round(seconds * 100);
  const h = Math.floor(cs / 360_000);
  const m = Math.floor((cs % 360_000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const centis = cs % 100;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}
