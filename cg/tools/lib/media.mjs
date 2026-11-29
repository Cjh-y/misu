import { execFileSync } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';

export const FFMPEG = process.env.FFMPEG_PATH || ffmpegStatic;
export const FFPROBE = process.env.FFPROBE_PATH || ffprobeStatic.path;

export function run(bin, args, options = {}) {
  return execFileSync(bin, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, ...options }).toString();
}

export function probe(file) {
  const json = run(FFPROBE, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file]);
  const data = JSON.parse(json);
  const video = data.streams.find((s) => s.codec_type === 'video');
  const audio = data.streams.find((s) => s.codec_type === 'audio');
  return {
    format: data.format,
    video: video
      ? {
          codec: video.codec_name,
          width: video.width,
          height: video.height,
          fps: parseRate(video.r_frame_rate || video.avg_frame_rate),
          duration: Number(video.duration || data.format.duration || 0),
          frames: video.nb_frames ? Number(video.nb_frames) : undefined,
          pixelFormat: video.pix_fmt,
        }
      : null,
    audio: audio
      ? {
          codec: audio.codec_name,
          sampleRate: Number(audio.sample_rate),
          channels: audio.channels,
          duration: Number(audio.duration || data.format.duration || 0),
        }
      : null,
    duration: Number(data.format.duration || 0),
    size: Number(data.format.size || 0),
  };
}

function parseRate(value) {
  if (!value) return 0;
  const [n, d] = value.split('/').map(Number);
  return d ? n / d : n;
}
