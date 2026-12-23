import { INTRO_CHAPTERS, type VoiceLanguage } from './introScript';
import appLogoImg from '../assets/images/cashquest_app_logo_1797946951670.jpg';

export interface JourneySceneExport {
  id: number;
  titleEn: string;
  titleHi: string;
  en: string;
  hi: string;
  tip: string;
}

export interface VideoExportProgress {
  percent: number;
  status: string;
}

export interface VideoExportResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
  fileName: string;
}

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;

function pickSupportedMime(): { mimeType: string; extension: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', extension: 'webm' };
  }
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', extension: 'webm' };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// Create gentle Web Audio synth cues piped into the MediaRecorder stream
function createAudioRig() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const dest = ctx.createMediaStreamDestination();
    return {
      ctx,
      stream: dest.stream,
      playTone: (freq: number, dur = 0.14, gainLevel = 0.08, type: OscillatorType = 'sine') => {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(gainLevel, ctx.currentTime + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
          osc.connect(gain);
          gain.connect(dest);
          osc.start();
          osc.stop(ctx.currentTime + dur + 0.02);
        } catch {
          // ignore
        }
      },
      playDispense: () => {
        try {
          for (let i = 0; i < 6; i += 1) {
            const t = ctx.currentTime + i * 0.14;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(140 + (i % 2) * 35, t);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
            osc.connect(gain);
            gain.connect(dest);
            osc.start(t);
            osc.stop(t + 0.11);
          }
        } catch {
          // ignore
        }
      },
      close: () => {
        void ctx.close().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}

function drawChrome(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement | null,
  headerLabel: string,
  chapterProgressText: string,
  overallProgress: number,
  lang: VoiceLanguage,
) {
  // Deep glassmorphic dark canvas background
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, '#05090F');
  bg.addColorStop(0.5, '#071421');
  bg.addColorStop(1, '#040B12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Atmospheric emerald glow
  const glow1 = ctx.createRadialGradient(220, 120, 10, 220, 120, 420);
  glow1.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
  glow1.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow2 = ctx.createRadialGradient(1080, 580, 10, 1080, 580, 440);
  glow2.addColorStop(0, 'rgba(45, 212, 191, 0.12)');
  glow2.addColorStop(1, 'rgba(45, 212, 191, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Top Header Bar
  ctx.fillStyle = 'rgba(6, 10, 15, 0.78)';
  ctx.fillRect(0, 0, WIDTH, 68);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(WIDTH, 68);
  ctx.stroke();

  if (logo) {
    ctx.save();
    roundRect(ctx, 36, 14, 40, 40, 10);
    ctx.clip();
    ctx.drawImage(logo, 36, 14, 40, 40);
    ctx.restore();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CashQuest', 88, 41);

  ctx.fillStyle = '#6EE7B7';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('· Powered by Kapil', 208, 40);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(headerLabel, WIDTH / 2 + 40, 40);

  const langTag = lang === 'en' ? 'ENGLISH' : lang === 'hi' ? 'हिन्दी' : 'EN + हिन्दी';
  ctx.fillStyle = '#34D399';
  ctx.textAlign = 'right';
  ctx.font = '600 13px "JetBrains Mono", "Noto Sans Devanagari", monospace';
  ctx.fillText(`${langTag} · ${chapterProgressText}`, WIDTH - 36, 40);

  // Bottom progress bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(0, HEIGHT - 8, WIDTH, 8);
  const grad = ctx.createLinearGradient(0, 0, WIDTH, 0);
  grad.addColorStop(0, '#10B981');
  grad.addColorStop(1, '#2DD4BF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, HEIGHT - 8, Math.max(8, WIDTH * overallProgress), 8);
}

function drawSubtitleBox(
  ctx: CanvasRenderingContext2D,
  lang: VoiceLanguage,
  enText: string,
  hiText: string,
  badgeText?: string,
) {
  const boxX = 64;
  const boxW = WIDTH - 128;
  const boxH = lang === 'both' ? 148 : 112;
  const boxY = HEIGHT - 28 - boxH;

  ctx.fillStyle = 'rgba(3, 8, 16, 0.88)';
  roundRect(ctx, boxX, boxY, boxW, boxH, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let cursorY = boxY + 28;
  ctx.textAlign = 'center';

  if (badgeText) {
    ctx.fillStyle = '#5EEAD4';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(badgeText, WIDTH / 2, cursorY);
    cursorY += 28;
  }

  if (lang === 'en' || lang === 'both') {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    const enLines = wrapLines(ctx, enText, boxW - 56, lang === 'both' ? 2 : 3);
    for (const line of enLines) {
      ctx.fillText(line, WIDTH / 2, cursorY);
      cursorY += 27;
    }
  }

  if (lang === 'hi' || lang === 'both') {
    if (lang === 'both') cursorY += 4;
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 20px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
    const hiLines = wrapLines(ctx, hiText, boxW - 56, lang === 'both' ? 2 : 3);
    for (const line of hiLines) {
      ctx.fillText(line, WIDTH / 2, cursorY);
      cursorY += 29;
    }
  }
}

function drawIntroCenterVisual(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement | null,
  chapIdx: number,
  title: string,
  keyPoint: string,
  localT: number,
) {
  const cx = WIDTH / 2;
  const panelY = 98;
  const panelH = 408;

  // Slide card
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  roundRect(ctx, 84, panelY, WIDTH - 168, panelH, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Animated chapter badge + title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#34D399';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(`CHAPTER ${String(chapIdx + 1).padStart(2, '0')} / 10`, cx, panelY + 52);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 40px "Outfit", "Noto Sans Devanagari", sans-serif';
  const tLines = wrapLines(ctx, title, WIDTH - 260, 2);
  let ty = panelY + 104;
  for (const line of tLines) {
    ctx.fillText(line, cx, ty);
    ty += 46;
  }

  // Animated chapter-specific centerpiece
  if (chapIdx === 0 && logo) {
    const floatY = Math.sin(localT * Math.PI * 2) * 8;
    ctx.save();
    roundRect(ctx, cx - 68, ty + 6 + floatY, 136, 136, 28);
    ctx.clip();
    ctx.drawImage(logo, cx - 68, ty + 6 + floatY, 136, 136);
    ctx.restore();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
    ctx.lineWidth = 3;
    roundRect(ctx, cx - 68, ty + 6 + floatY, 136, 136, 28);
    ctx.stroke();
  } else if (chapIdx === 2 || chapIdx === 3) {
    // Animated denominations cascade
    const items =
      chapIdx === 2
        ? [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]
        : [
            '2000 : 1 (rem 753)',
            '500 : 1 (rem 253)',
            '200 : 1 (rem 53)',
            '50 : 1 (rem 3)',
            '2 : 1 (rem 1)',
            '1 : 1 (rem 0) → 6 notes',
          ];
    if (chapIdx === 2) {
      const startX = cx - 420;
      items.forEach((d, idx) => {
        const row = Math.floor(idx / 5);
        const col = idx % 5;
        const active = localT * 12 >= idx;
        const x = startX + col * 172;
        const y = ty + 20 + row * 68;
        ctx.fillStyle = active ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255,255,255,0.04)';
        roundRect(ctx, x, y, 152, 52, 12);
        ctx.fill();
        ctx.strokeStyle = active ? '#34D399' : 'rgba(255,255,255,0.12)';
        ctx.stroke();
        ctx.fillStyle = active ? '#ECFDF5' : '#64748B';
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillText(String(d), x + 76, y + 34);
      });
    } else {
      items.forEach((text, idx) => {
        const shown = localT * 7 >= idx;
        const y = ty + 4 + idx * 31;
        ctx.fillStyle = shown ? '#6EE7B7' : 'rgba(148,163,184,0.28)';
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.fillText(String(text), cx, y + 18);
      });
    }
  } else {
    // Sleek feature highlight card for other chapters
    const cardW = 680;
    const cardH = 128;
    const cardX = cx - cardW / 2;
    const cardY = ty + 18;
    ctx.fillStyle = 'rgba(6, 78, 59, 0.28)';
    roundRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated pulse dot bar
    const barW = (cardW - 80) * Math.min(1, localT * 1.15);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, cardX + 40, cardY + 86, cardW - 80, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#34D399';
    roundRect(ctx, cardX + 40, cardY + 86, Math.max(12, barW), 10, 5);
    ctx.fill();

    ctx.fillStyle = '#D1FAE5';
    ctx.font = '600 22px "JetBrains Mono", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(keyPoint, cx, cardY + 56);
  }

  // Bottom key point strip
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(keyPoint, cx, panelY + panelH - 26);
}

function drawCartoonAtmFrame(
  ctx: CanvasRenderingContext2D,
  scene: JourneySceneExport,
  sceneIdx: number,
  localT: number,
  lang: VoiceLanguage,
) {
  // Stage backdrop
  const stageX = 84;
  const stageY = 88;
  const stageW = WIDTH - 168;
  const stageH = 426;

  ctx.save();
  roundRect(ctx, stageX, stageY, stageW, stageH, 26);
  ctx.clip();

  const wall = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
  wall.addColorStop(0, '#0B1F2E');
  wall.addColorStop(1, '#07111A');
  ctx.fillStyle = wall;
  ctx.fillRect(stageX, stageY, stageW, stageH);

  // Floor
  ctx.fillStyle = '#0F1B26';
  ctx.fillRect(stageX, stageY + 356, stageW, 70);
  ctx.strokeStyle = '#1E3A4A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(stageX, stageY + 356);
  ctx.lineTo(stageX + stageW, stageY + 356);
  ctx.stroke();

  // Top bank sign
  ctx.fillStyle = '#064E3B';
  roundRect(ctx, WIDTH / 2 - 190, stageY + 18, 380, 38, 12);
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#A7F3D0';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CASHQUEST · 24×7 SMART ATM', WIDTH / 2, stageY + 43);

  // Scene title pill
  ctx.fillStyle = '#6EE7B7';
  ctx.font = '700 20px "Outfit", "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(lang === 'hi' ? scene.titleHi : scene.titleEn, stageX + 34, stageY + 96);

  // Security Owl/Drone Companion
  const floatY = Math.sin(localT * Math.PI * 2) * 6;
  ctx.fillStyle = '#0A2E2C';
  ctx.beginPath();
  ctx.arc(stageX + 96, stageY + 150 + floatY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#6EE7B7';
  ctx.beginPath();
  ctx.arc(stageX + 86, stageY + 148 + floatY, 4.5, 0, Math.PI * 2);
  ctx.arc(stageX + 106, stageY + 148 + floatY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.moveTo(stageX + 91, stageY + 158 + floatY);
  ctx.lineTo(stageX + 96, stageY + 165 + floatY);
  ctx.lineTo(stageX + 101, stageY + 158 + floatY);
  ctx.fill();

  // ATM Machine Kiosk
  const atmX = stageX + 610;
  const atmY = stageY + 86;
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, atmX, atmY, 320, 290, 20);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.stroke();

  // ATM Screen
  ctx.fillStyle = '#065F46';
  roundRect(ctx, atmX + 26, atmY + 34, 190, 114, 10);
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ECFDF5';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  const screenText = [
    'WELCOME',
    'CARD INSERTED',
    'ENTER PIN ••••',
    'WITHDRAW ₹2,753',
    'GREEDY: 6 NOTES',
    'DISPENSING CASH',
    'THANK YOU!',
  ][sceneIdx] ?? 'CASHQUEST ATM';
  ctx.fillText(screenText, atmX + 121, atmY + 86);

  if (sceneIdx === 4) {
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText('2000·500·200·50·2·1', atmX + 121, atmY + 114);
  }

  // Card Slot
  ctx.fillStyle = '#020617';
  roundRect(ctx, atmX + 234, atmY + 62, 62, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#34D399';
  ctx.stroke();
  if (sceneIdx >= 1 && sceneIdx <= 5) {
    ctx.fillStyle = '#F59E0B';
    roundRect(ctx, atmX + 240, atmY + 68, 48, 28, 5);
    ctx.fill();
  }

  // Cash Dispenser Shutter + Animated Cash Notes
  ctx.fillStyle = '#020617';
  roundRect(ctx, atmX + 36, atmY + 206, 174, 34, 8);
  ctx.fill();
  ctx.strokeStyle = sceneIdx === 5 ? '#34D399' : '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (sceneIdx === 5) {
    const glide = Math.min(1, localT * 1.6);
    for (let i = 0; i < 4; i += 1) {
      const ny = atmY + 214 + glide * (26 + i * 7);
      ctx.fillStyle = i % 2 === 0 ? '#10B981' : '#34D399';
      roundRect(ctx, atmX + 54 + i * 8, ny, 120, 28, 4);
      ctx.fill();
      ctx.strokeStyle = '#064E3B';
      ctx.stroke();
    }
  }

  // Cute Cartoon Customer (Aarav)
  const targetX = sceneIdx === 0 ? stageX + 210 + localT * 90 : sceneIdx === 6 ? stageX + 340 + localT * 40 : stageX + 350;
  const footY = stageY + 356;

  // Body
  ctx.fillStyle = '#0EA5E9';
  roundRect(ctx, targetX - 30, footY - 120, 60, 82, 18);
  ctx.fill();
  // Legs
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(targetX - 22, footY - 40, 16, 40);
  ctx.fillRect(targetX + 6, footY - 40, 16, 40);
  // Head
  ctx.fillStyle = '#FCD34D';
  ctx.beginPath();
  ctx.arc(targetX, footY - 150, 30, 0, Math.PI * 2);
  ctx.fill();
  // Hair
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(targetX, footY - 158, 30, Math.PI, 0);
  ctx.fill();
  // Eyes & smile
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(targetX - 10, footY - 150, 3.5, 0, Math.PI * 2);
  ctx.arc(targetX + 10, footY - 150, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(targetX, footY - 142, 9, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  // Cash stack in hand on Scene 7
  if (sceneIdx === 6) {
    ctx.fillStyle = '#10B981';
    roundRect(ctx, targetX + 34, footY - 106, 42, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#A7F3D0';
    ctx.stroke();
  }

  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, stageX, stageY, stageW, stageH, 26);
  ctx.stroke();
}

async function recordCanvasVideo(options: {
  fileBase: string;
  lang: VoiceLanguage;
  totalDurationMs: number;
  renderFrame: (ctx: CanvasRenderingContext2D, elapsedMs: number, progress: number) => void;
  onSceneAudio?: (elapsedMs: number, audio: ReturnType<typeof createAudioRig>) => void;
  onProgress?: (p: VideoExportProgress) => void;
  signal?: AbortSignal;
}): Promise<VideoExportResult> {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  // Ensure webfonts (including Hindi Devanagari) are ready before drawing
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 2500)),
      ]);
    } catch {
      // continue with fallback fonts
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize canvas video renderer.');

  const videoStream = canvas.captureStream(FPS);
  const audio = createAudioRig();
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  if (audio) {
    combinedTracks.push(...audio.stream.getAudioTracks());
  }
  const stream = new MediaStream(combinedTracks);

  const { mimeType, extension } = pickSupportedMime();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_800_000 })
    : new MediaRecorder(stream);

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    };
    recorder.onerror = () => reject(new Error('Failed while recording video.'));
  });

  recorder.start(250);
  const startedAt = performance.now();

  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (options.signal?.aborted) {
        recorder.stop();
        audio?.close();
        reject(new Error('Export cancelled.'));
        return;
      }
      const elapsed = performance.now() - startedAt;
      const progress = Math.min(1, elapsed / options.totalDurationMs);

      options.renderFrame(ctx, elapsed, progress);
      options.onSceneAudio?.(elapsed, audio);

      options.onProgress?.({
        percent: Math.round(progress * 100),
        status: `Recording HD video (${options.lang.toUpperCase()}) · ${Math.round(progress * 100)}%`,
      });

      if (elapsed >= options.totalDurationMs) {
        window.setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
          audio?.close();
          resolve();
        }, 120);
        return;
      }

      window.setTimeout(tick, Math.round(1000 / FPS));
    };
    tick();
  });

  const blob = await stopPromise;
  const suffix = options.lang === 'both' ? 'en-hi' : options.lang;
  const fileName = `${options.fileBase}-${suffix}.${extension}`;
  triggerDownload(blob, fileName);

  return { blob, extension, mimeType: blob.type, fileName };
}

export async function exportIntroGuideVideo(
  lang: VoiceLanguage,
  onProgress?: (p: VideoExportProgress) => void,
  signal?: AbortSignal,
): Promise<VideoExportResult> {
  const logo = await loadImage(appLogoImg);
  const perChapterMs = lang === 'both' ? 5600 : 4200;
  const totalDurationMs = INTRO_CHAPTERS.length * perChapterMs;
  let lastChap = -1;

  return recordCanvasVideo({
    fileBase: 'cashquest-intro-guide',
    lang,
    totalDurationMs,
    onProgress,
    signal,
    onSceneAudio: (elapsed, audio) => {
      const chapIdx = Math.min(INTRO_CHAPTERS.length - 1, Math.floor(elapsed / perChapterMs));
      if (chapIdx !== lastChap) {
        lastChap = chapIdx;
        audio?.playTone(523.25 + chapIdx * 28, 0.22, 0.06, 'triangle');
      }
    },
    renderFrame: (ctx, elapsed, progress) => {
      const chapIdx = Math.min(INTRO_CHAPTERS.length - 1, Math.floor(elapsed / perChapterMs));
      const localT = (elapsed % perChapterMs) / perChapterMs;
      const chap = INTRO_CHAPTERS[chapIdx];
      const segIdx = Math.min(chap.segments.length - 1, Math.floor(localT * chap.segments.length));
      const seg = chap.segments[segIdx];

      drawChrome(
        ctx,
        logo,
        'INTRO & ENROLLMENT GUIDE',
        `${chapIdx + 1}/${INTRO_CHAPTERS.length}`,
        progress,
        lang,
      );
      drawIntroCenterVisual(
        ctx,
        logo,
        chapIdx,
        lang === 'hi' ? chap.titleHi : chap.titleEn,
        chap.keyPoint,
        localT,
      );
      drawSubtitleBox(
        ctx,
        lang,
        seg.en,
        seg.hi,
        `Sentence ${segIdx + 1}/${chap.segments.length}`,
      );
    },
  });
}

export async function exportCartoonAtmVideo(
  scenes: JourneySceneExport[],
  lang: VoiceLanguage,
  onProgress?: (p: VideoExportProgress) => void,
  signal?: AbortSignal,
): Promise<VideoExportResult> {
  const logo = await loadImage(appLogoImg);
  const perSceneMs = lang === 'both' ? 6200 : 4800;
  const totalDurationMs = scenes.length * perSceneMs;
  let lastScene = -1;

  return recordCanvasVideo({
    fileBase: 'cashquest-atm-cartoon-journey',
    lang,
    totalDurationMs,
    onProgress,
    signal,
    onSceneAudio: (elapsed, audio) => {
      const sceneIdx = Math.min(scenes.length - 1, Math.floor(elapsed / perSceneMs));
      if (sceneIdx !== lastScene) {
        lastScene = sceneIdx;
        if (sceneIdx === 1) audio?.playTone(660, 0.16, 0.08, 'sine');
        else if (sceneIdx === 2) audio?.playTone(880, 0.1, 0.06, 'square');
        else if (sceneIdx === 4) audio?.playTone(440, 0.25, 0.06, 'triangle');
        else if (sceneIdx === 5) audio?.playDispense();
        else audio?.playTone(520, 0.16, 0.05, 'sine');
      }
    },
    renderFrame: (ctx, elapsed, progress) => {
      const sceneIdx = Math.min(scenes.length - 1, Math.floor(elapsed / perSceneMs));
      const localT = (elapsed % perSceneMs) / perSceneMs;
      const scene = scenes[sceneIdx];

      drawChrome(
        ctx,
        logo,
        'ANIMATED ATM WITHDRAWAL JOURNEY',
        `Scene ${sceneIdx + 1}/${scenes.length}`,
        progress,
        lang,
      );
      drawCartoonAtmFrame(ctx, scene, sceneIdx, localT, lang);
      drawSubtitleBox(ctx, lang, scene.en, scene.hi, `Safety Tip: ${scene.tip}`);
    },
  });
}

function toSrtTimestamp(sec: number): string {
  const ms = Math.round((sec % 1) * 1000);
  const whole = Math.floor(sec);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function downloadIntroSubtitlesSrt(lang: VoiceLanguage) {
  const blocks: string[] = [];
  let cursor = 0;
  let counter = 1;
  for (const chap of INTRO_CHAPTERS) {
    for (const seg of chap.segments) {
      const dur = lang === 'both' ? 7 : 4.5;
      const text =
        lang === 'en' ? seg.en : lang === 'hi' ? seg.hi : `${seg.en}\n${seg.hi}`;
      blocks.push(
        `${counter}\n${toSrtTimestamp(cursor)} --> ${toSrtTimestamp(cursor + dur - 0.2)}\n${text}`,
      );
      cursor += dur;
      counter += 1;
    }
  }
  const suffix = lang === 'both' ? 'en-hi' : lang;
  triggerDownload(
    new Blob([blocks.join('\n\n') + '\n'], { type: 'text/plain;charset=utf-8' }),
    `cashquest-intro-guide-${suffix}.srt`,
  );
}

export function downloadCartoonSubtitlesSrt(scenes: JourneySceneExport[], lang: VoiceLanguage) {
  const blocks: string[] = [];
  let cursor = 0;
  scenes.forEach((scene, idx) => {
    const dur = lang === 'both' ? 8 : 5;
    const text =
      lang === 'en' ? scene.en : lang === 'hi' ? scene.hi : `${scene.en}\n${scene.hi}`;
    blocks.push(
      `${idx + 1}\n${toSrtTimestamp(cursor)} --> ${toSrtTimestamp(cursor + dur - 0.2)}\n${text}`,
    );
    cursor += dur;
  });
  const suffix = lang === 'both' ? 'en-hi' : lang;
  triggerDownload(
    new Blob([blocks.join('\n\n') + '\n'], { type: 'text/plain;charset=utf-8' }),
    `cashquest-atm-cartoon-journey-${suffix}.srt`,
  );
}
