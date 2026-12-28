import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { parseFile } from 'music-metadata';

const execFileAsync = promisify(execFile);

export interface AudioInspection {
  durationSeconds: number;
  bitrateKbps: number | null;
  sampleRate: number | null;
  codec: string | null;
  isLossless: boolean;
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  embeddedCover?: {
    data: Uint8Array;
    format: string;
  };
  waveform: number[];
}

const LOSSLESS_CODECS = new Set(['flac', 'alac', 'pcm', 'wav', 'aiff', 'ape', 'wavpack']);

async function probeDurationWithFfprobe(filePath: string): Promise<number | null> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-protocol_whitelist', 'file',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ], { timeout: 15000 });
    const parsed = parseFloat(stdout.trim());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export async function generateWaveform(filePath: string, bars = 72): Promise<number[]> {
  // Try fast ffmpeg downsampled mono PCM extraction
  try {
    const { stdout } = await execFileAsync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-protocol_whitelist', 'file,pipe',
        '-i',
        filePath,
        '-ac',
        '1',
        '-ar',
        '2000',
        '-f',
        's16le',
        'pipe:1',
      ],
      { encoding: 'buffer', timeout: 90000, maxBuffer: 25 * 1024 * 1024 }
    );

    const buf = stdout as unknown as Buffer;
    const totalSamples = Math.floor(buf.length / 2);
    if (totalSamples >= bars) {
      const samplesPerBar = Math.floor(totalSamples / bars);
      const rawPeaks: number[] = [];
      let maxPeak = 0.00001;
      for (let i = 0; i < bars; i++) {
        let sumSq = 0;
        const start = i * samplesPerBar;
        const step = Math.max(1, Math.floor(samplesPerBar / 64));
        let count = 0;
        for (let j = start; j < start + samplesPerBar && j < totalSamples; j += step) {
          const val = buf.readInt16LE(j * 2) / 32768;
          sumSq += val * val;
          count++;
        }
        const rms = Math.sqrt(sumSq / Math.max(1, count));
        rawPeaks.push(rms);
        if (rms > maxPeak) maxPeak = rms;
      }
      return rawPeaks.map((p) => Math.max(0.12, Math.min(1, Number((p / maxPeak).toFixed(3)))));
    }
  } catch {
    // Fallback deterministic waveform from file bytes
  }

  try {
    const stat = fs.statSync(filePath);
    const fd = fs.openSync(filePath, 'r');
    const chunk = Buffer.alloc(Math.min(stat.size, 65536));
    fs.readSync(fd, chunk, 0, chunk.length, Math.min(4096, Math.max(0, stat.size - chunk.length)));
    fs.closeSync(fd);
    const result: number[] = [];
    const stride = Math.max(1, Math.floor(chunk.length / bars));
    for (let i = 0; i < bars; i++) {
      let acc = 0;
      for (let k = 0; k < Math.min(16, stride); k++) {
        acc += chunk[(i * stride + k) % chunk.length];
      }
      const norm = 0.2 + ((acc / (Math.min(16, stride) * 255)) * 0.78);
      result.push(Number(norm.toFixed(3)));
    }
    return result;
  } catch {
    return Array.from({ length: bars }, (_, i) =>
      Number((0.35 + 0.5 * Math.abs(Math.sin(i * 0.45))).toFixed(3))
    );
  }
}

export async function inspectAudioFile(filePath: string): Promise<AudioInspection> {
  let durationSeconds = 0;
  let bitrateKbps: number | null = null;
  let sampleRate: number | null = null;
  let codec: string | null = null;
  let isLossless = false;
  let title: string | undefined;
  let artist: string | undefined;
  let album: string | undefined;
  let genre: string | undefined;
  let embeddedCover: { data: Uint8Array; format: string } | undefined;

  try {
    const metadata = await parseFile(filePath, { duration: true });
    if (metadata.format.duration && metadata.format.duration > 0) {
      durationSeconds = metadata.format.duration;
    }
    if (metadata.format.bitrate) {
      bitrateKbps = Math.round(metadata.format.bitrate / 1000);
    }
    if (metadata.format.sampleRate) {
      sampleRate = metadata.format.sampleRate;
    }
    codec = metadata.format.codec || metadata.format.container || null;
    const ext = path.extname(filePath).replace('.', '').toLowerCase();
    isLossless =
      Boolean(metadata.format.lossless) ||
      LOSSLESS_CODECS.has((codec || '').toLowerCase()) ||
      LOSSLESS_CODECS.has(ext);

    title = metadata.common.title?.trim() || undefined;
    artist = metadata.common.artist?.trim() || undefined;
    album = metadata.common.album?.trim() || undefined;
    genre = metadata.common.genres?.[0]?.trim() || undefined;

    const pic = metadata.common.picture?.[0];
    if (pic && pic.data?.length) {
      embeddedCover = {
        data: pic.data,
        format: pic.format || 'image/jpeg',
      };
    }
  } catch {
    // Continue with ffprobe fallback
  }

  if (!durationSeconds || !Number.isFinite(durationSeconds)) {
    const probed = await probeDurationWithFfprobe(filePath);
    if (probed) {
      durationSeconds = probed;
    }
  }

  if (!durationSeconds || durationSeconds <= 0) {
    throw new Error('Impossible de déterminer la durée du fichier audio. Vérifiez que le fichier est valide.');
  }

  const waveform = await generateWaveform(filePath);

  return {
    durationSeconds: Math.round(durationSeconds * 10) / 10,
    bitrateKbps,
    sampleRate,
    codec,
    isLossless,
    title,
    artist,
    album,
    genre,
    embeddedCover,
    waveform,
  };
}

const APPLE_ACCENTS = [
  '#FA243C',
  '#FF375F',
  '#AF52DE',
  '#5E5CE6',
  '#0A84FF',
  '#30D158',
  '#FF9F0A',
  '#FF453A',
  '#64D2FF',
  '#BF5AF2',
];

export function pickAccentColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return APPLE_ACCENTS[hash % APPLE_ACCENTS.length];
}
