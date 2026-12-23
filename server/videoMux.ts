import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface Mp4ConvertResult {
  ok: true;
  buffer: Buffer;
}

export interface Mp4ConvertError {
  ok: false;
  error: string;
}

const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
const CONVERT_TIMEOUT_MS = 90_000;

function runFfmpeg(args: string[]): Promise<{ code: number | null; stderr: string }> {
  return new Promise((resolve) => {
    let stderr = '';
    const child = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
    }, CONVERT_TIMEOUT_MS);

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < 8192) {
        stderr += chunk.toString('utf8');
      }
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: 1, stderr: err.message });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stderr });
    });
  });
}

// Transcode browser-recorded WebM/MP4 into universal H.264 + AAC MP4 (+faststart) so
// voiceovers play cleanly across iPhone, Android, WhatsApp, Windows, Mac, and LinkedIn.
export async function convertVideoToUniversalMp4(
  inputBuffer: Buffer,
): Promise<Mp4ConvertResult | Mp4ConvertError> {
  if (!inputBuffer || inputBuffer.length < 1024) {
    return { ok: false, error: 'Recorded video payload is empty.' };
  }
  if (inputBuffer.length > MAX_VIDEO_BYTES) {
    return { ok: false, error: 'Recorded video exceeds the 60 MB limit.' };
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-mp4-'));
  const inFile = path.join(tempDir, 'input.webm');
  const outFile = path.join(tempDir, 'output.mp4');

  try {
    fs.writeFileSync(inFile, inputBuffer);

    const { code, stderr } = await runFfmpeg([
      '-y',
      '-loglevel',
      'error',
      '-fflags',
      '+genpts',
      '-i',
      inFile,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      '-r',
      '30',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-ar',
      '44100',
      '-ac',
      '2',
      '-movflags',
      '+faststart',
      '-shortest',
      outFile,
    ]);

    if (code !== 0 || !fs.existsSync(outFile)) {
      return {
        ok: false,
        error: stderr.trim() || 'FFmpeg could not convert video to MP4.',
      };
    }

    return { ok: true, buffer: fs.readFileSync(outFile) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected MP4 conversion error.',
    };
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors
    }
  }
}
