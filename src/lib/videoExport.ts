import { INTRO_CHAPTERS, type VoiceLanguage } from './introScript';
import {
  getIntroVoiceoverUrl,
  getJourneyVoiceoverUrl,
  getLangPairOrder,
  type AudioLang,
} from './voiceoverAssets';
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
  hasVoiceover: boolean;
}

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;
const GAP_BETWEEN_CLIPS_SEC = 0.45;
const TAIL_PADDING_SEC = 0.6;

function pickSupportedMime(): { mimeType: string; extension: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; extension: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
    { mimeType: 'video/mp4', extension: 'mp4' },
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

interface TimelineClip {
  itemIndex: number; // chapter index or scene index
  lang: AudioLang;
  startSec: number;
  endSec: number;
  buffer: AudioBuffer | null;
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

// Create and immediately resume an AudioContext piped strictly into MediaRecorder's audio track
async function createRecordingAudioRig() {
  const AudioCtx = getAudioContextCtor();
  if (!AudioCtx) return null;
  try {
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const dest = ctx.createMediaStreamDestination();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 1.0;
    masterGain.connect(dest);

    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.24; // subtle hardware cues sitting comfortably under speech
    sfxGain.connect(masterGain);

    return {
      ctx,
      stream: dest.stream,
      masterGain,
      scheduleVoiceover: (buffer: AudioBuffer, whenSec: number) => {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(masterGain);
        src.start(whenSec);
        return src;
      },
      scheduleTone: (
        whenSec: number,
        freq: number,
        dur = 0.14,
        gainLevel = 0.2,
        type: OscillatorType = 'sine',
      ) => {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, whenSec);
          gain.gain.setValueAtTime(0.0001, whenSec);
          gain.gain.exponentialRampToValueAtTime(gainLevel, whenSec + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, whenSec + dur);
          osc.connect(gain);
          gain.connect(sfxGain);
          osc.start(whenSec);
          osc.stop(whenSec + dur + 0.03);
        } catch {
          // ignore
        }
      },
      scheduleDispense: (whenSec: number) => {
        try {
          for (let i = 0; i < 6; i += 1) {
            const t = whenSec + i * 0.13;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(140 + (i % 2) * 35, t);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
            osc.connect(gain);
            gain.connect(sfxGain);
            osc.start(t);
            osc.stop(t + 0.11);
          }
        } catch {
          // ignore
        }
      },
      // Tiny silent carrier keeps the recorded audio track continuous across pauses
      startSilenceKeepalive: () => {
        try {
          const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          const g = ctx.createGain();
          g.gain.value = 0.0001;
          src.connect(g);
          g.connect(dest);
          src.start();
          return src;
        } catch {
          return null;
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

type AudioRig = NonNullable<Awaited<ReturnType<typeof createRecordingAudioRig>>>;

async function fetchAndDecodeClip(
  ctx: AudioContext,
  url: string,
  signal?: AbortSignal,
): Promise<AudioBuffer | null> {
  try {
    const res = await fetch(url, { signal, cache: 'force-cache' });
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    // Copy buffer so Safari/Chrome decodeAudioData never trips on detached buffers
    return await ctx.decodeAudioData(arr.slice(0));
  } catch {
    return null;
  }
}

async function tryConvertToUniversalMp4(
  blob: Blob,
  currentExt: 'mp4' | 'webm',
  onProgress?: (p: VideoExportProgress) => void,
  signal?: AbortSignal,
): Promise<{ blob: Blob; extension: 'mp4' | 'webm'; mimeType: string }> {
  // On static mirrors (GitHub Pages), keep the recorded file directly (already has baked-in audio)
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io')) {
    return { blob, extension: currentExt, mimeType: blob.type || `video/${currentExt}` };
  }

  try {
    onProgress?.({
      percent: 96,
      status: 'Finalizing universal MP4 with English/Hindi voiceover...',
    });
    const res = await fetch('/api/video/to-mp4', {
      method: 'POST',
      headers: { 'Content-Type': blob.type || 'video/webm' },
      body: blob,
      signal,
    });
    if (!res.ok) {
      return { blob, extension: currentExt, mimeType: blob.type || `video/${currentExt}` };
    }
    const mp4Blob = await res.blob();
    if (mp4Blob.size > 1024) {
      return { blob: mp4Blob, extension: 'mp4', mimeType: 'video/mp4' };
    }
  } catch {
    // Fallback cleanly to recorded blob (still contains real baked-in voiceover track)
  }
  return { blob, extension: currentExt, mimeType: blob.type || `video/${currentExt}` };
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

async function buildVoiceoverTimeline(
  audio: AudioRig | null,
  itemCount: number,
  lang: VoiceLanguage,
  urlFor: (itemIndex: number, audioLang: AudioLang) => string,
  fallbackDurationSec: number,
  onProgress?: (p: VideoExportProgress) => void,
  signal?: AbortSignal,
): Promise<{ timeline: TimelineClip[]; totalDurationSec: number; loadedCount: number }> {
  const langs = getLangPairOrder(lang);
  const requests: Array<{ itemIndex: number; audioLang: AudioLang; url: string }> = [];
  for (let i = 0; i < itemCount; i += 1) {
    for (const l of langs) {
      requests.push({ itemIndex: i, audioLang: l, url: urlFor(i, l) });
    }
  }

  const decoded: Array<{ itemIndex: number; audioLang: AudioLang; buffer: AudioBuffer | null }> =
    new Array(requests.length);
  let done = 0;

  if (audio) {
    const concurrency = 4;
    let cursor = 0;
    const worker = async () => {
      while (cursor < requests.length) {
        if (signal?.aborted) throw new Error('Export cancelled.');
        const idx = cursor++;
        const req = requests[idx];
        const buffer = await fetchAndDecodeClip(audio.ctx, req.url, signal);
        decoded[idx] = { itemIndex: req.itemIndex, audioLang: req.audioLang, buffer };
        done += 1;
        const pct = Math.round((done / requests.length) * 18);
        onProgress?.({
          percent: pct,
          status: `Loading studio voiceover (${done}/${requests.length})...`,
        });
      }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  } else {
    requests.forEach((req, idx) => {
      decoded[idx] = { itemIndex: req.itemIndex, audioLang: req.audioLang, buffer: null };
    });
  }

  const timeline: TimelineClip[] = [];
  let cursorSec = 0.25; // tiny lead-in so first syllable is never clipped
  let loadedCount = 0;

  for (const item of decoded) {
    if (item.buffer) loadedCount += 1;
    const durSec = item.buffer ? item.buffer.duration : fallbackDurationSec;
    timeline.push({
      itemIndex: item.itemIndex,
      lang: item.audioLang,
      startSec: cursorSec,
      endSec: cursorSec + durSec,
      buffer: item.buffer,
    });
    cursorSec += durSec + GAP_BETWEEN_CLIPS_SEC;
  }

  const totalDurationSec = Math.max(2, cursorSec + TAIL_PADDING_SEC);
  return { timeline, totalDurationSec, loadedCount };
}

function findActiveClip(timeline: TimelineClip[], elapsedSec: number): TimelineClip {
  for (let i = timeline.length - 1; i >= 0; i -= 1) {
    if (elapsedSec >= timeline[i].startSec) return timeline[i];
  }
  return timeline[0];
}

async function recordCanvasVideoWithVoiceover(options: {
  fileBase: string;
  lang: VoiceLanguage;
  itemCount: number;
  urlFor: (itemIndex: number, audioLang: AudioLang) => string;
  fallbackClipSec: number;
  renderFrame: (
    ctx: CanvasRenderingContext2D,
    clip: TimelineClip,
    elapsedSec: number,
    clipLocalT: number,
    overallProgress: number,
  ) => void;
  scheduleSfx?: (audio: AudioRig, timeline: TimelineClip[], startCtxTime: number) => void;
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

  // Create & resume AudioContext immediately while user gesture context is fresh
  const audio = await createRecordingAudioRig();
  if (audio && audio.ctx.state === 'suspended') {
    await audio.ctx.resume().catch(() => {});
  }

  const { timeline, totalDurationSec, loadedCount } = await buildVoiceoverTimeline(
    audio,
    options.itemCount,
    options.lang,
    options.urlFor,
    options.fallbackClipSec,
    options.onProgress,
    options.signal,
  );
  const hasVoiceover = loadedCount > 0;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    audio?.close();
    throw new Error('Unable to initialize canvas video renderer.');
  }

  const videoStream = canvas.captureStream(FPS);
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  if (audio) {
    combinedTracks.push(...audio.stream.getAudioTracks());
  }
  const stream = new MediaStream(combinedTracks);

  const { mimeType, extension } = pickSupportedMime();
  const recorder = mimeType
    ? new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 2_600_000,
        audioBitsPerSecond: 128_000,
      })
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

  // Paint frame 0 before starting recorder so thumbnails & first frame are crisp
  options.renderFrame(ctx, timeline[0], 0, 0, 0);

  recorder.start(250);

  let silenceNode: AudioBufferSourceNode | null = null;
  let scheduledSources: AudioBufferSourceNode[] = [];
  const audioStartCtxTime = audio ? audio.ctx.currentTime + 0.05 : 0;

  if (audio) {
    if (audio.ctx.state === 'suspended') {
      await audio.ctx.resume().catch(() => {});
    }
    silenceNode = audio.startSilenceKeepalive();
    options.scheduleSfx?.(audio, timeline, audioStartCtxTime);
    for (const clip of timeline) {
      if (clip.buffer) {
        scheduledSources.push(audio.scheduleVoiceover(clip.buffer, audioStartCtxTime + clip.startSec));
      }
    }
  }

  const wallStartMs = performance.now();

  try {
    await new Promise<void>((resolve, reject) => {
      const tick = () => {
        if (options.signal?.aborted) {
          reject(new Error('Export cancelled.'));
          return;
        }
        const elapsedSec =
          audio && audio.ctx.state === 'running'
            ? Math.max(0, audio.ctx.currentTime - audioStartCtxTime)
            : (performance.now() - wallStartMs) / 1000;
        const progress = Math.min(1, elapsedSec / totalDurationSec);
        const clip = findActiveClip(timeline, elapsedSec);
        const clipSpan = Math.max(0.1, clip.endSec - clip.startSec);
        const clipLocalT = Math.min(1, Math.max(0, (elapsedSec - clip.startSec) / clipSpan));

        options.renderFrame(ctx, clip, elapsedSec, clipLocalT, progress);

        const uiPct = 18 + Math.round(progress * 76);
        const langName =
          options.lang === 'en' ? 'EN' : options.lang === 'hi' ? 'HI' : 'EN+HI';
        options.onProgress?.({
          percent: Math.min(94, uiPct),
          status: hasVoiceover
            ? `Recording HD video + ${langName} voiceover · ${Math.round(progress * 100)}%`
            : `Recording HD video (${langName}) · ${Math.round(progress * 100)}%`,
        });

        if (elapsedSec >= totalDurationSec) {
          resolve();
          return;
        }

        window.setTimeout(tick, Math.round(1000 / FPS));
      };
      tick();
    });
  } catch (err) {
    try {
      for (const s of scheduledSources) s.stop();
      silenceNode?.stop();
    } catch {
      // ignore stop errors
    }
    if (recorder.state !== 'inactive') recorder.stop();
    audio?.close();
    throw err;
  }

  // Wait briefly for MediaRecorder to flush final audio/video samples
  await new Promise((r) => window.setTimeout(r, 220));
  if (recorder.state !== 'inactive') recorder.stop();
  try {
    silenceNode?.stop();
  } catch {
    // ignore
  }
  const rawBlob = await stopPromise;
  audio?.close();

  // Convert to universal H.264 + AAC MP4 on live server for iPhone/Android/WhatsApp/Windows/Mac
  const finalized = await tryConvertToUniversalMp4(
    rawBlob,
    extension,
    options.onProgress,
    options.signal,
  );

  const suffix = options.lang === 'both' ? 'en-hi' : options.lang;
  const fileName = `${options.fileBase}-${suffix}.${finalized.extension}`;
  triggerDownload(finalized.blob, fileName);

  return {
    blob: finalized.blob,
    extension: finalized.extension,
    mimeType: finalized.mimeType,
    fileName,
    hasVoiceover,
  };
}

export async function exportIntroGuideVideo(
  lang: VoiceLanguage,
  onProgress?: (p: VideoExportProgress) => void,
  signal?: AbortSignal,
): Promise<VideoExportResult> {
  const logo = await loadImage(appLogoImg);
  let lastChimeChap = -1;

  return recordCanvasVideoWithVoiceover({
    fileBase: 'cashquest-intro-guide',
    lang,
    itemCount: INTRO_CHAPTERS.length,
    urlFor: getIntroVoiceoverUrl,
    fallbackClipSec: 5.2,
    onProgress,
    signal,
    scheduleSfx: (audio, timeline, startCtxTime) => {
      for (const clip of timeline) {
        if (clip.itemIndex !== lastChimeChap) {
          lastChimeChap = clip.itemIndex;
          audio.scheduleTone(
            startCtxTime + Math.max(0, clip.startSec - 0.12),
            523.25 + clip.itemIndex * 28,
            0.22,
            0.16,
            'triangle',
          );
        }
      }
    },
    renderFrame: (ctx, clip, _elapsedSec, localT, progress) => {
      const chapIdx = clip.itemIndex;
      const chap = INTRO_CHAPTERS[chapIdx];

      // Pick active sentence proportionally by text length so captions flip naturally with speech
      const segLengths = chap.segments.map((s) =>
        Math.max(1, (clip.lang === 'hi' ? s.hi : s.en).length),
      );
      const totalChars = segLengths.reduce((a, b) => a + b, 0);
      let acc = 0;
      let segIdx = 0;
      for (let i = 0; i < segLengths.length; i += 1) {
        acc += segLengths[i] / totalChars;
        if (localT <= acc || i === segLengths.length - 1) {
          segIdx = i;
          break;
        }
      }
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
        clip.lang === 'hi' ? chap.titleHi : chap.titleEn,
        chap.keyPoint,
        localT,
      );
      drawSubtitleBox(
        ctx,
        lang,
        seg.en,
        seg.hi,
        clip.lang === 'hi'
          ? `हिन्दी वॉइसओवर · वाक्य ${segIdx + 1}/${chap.segments.length}`
          : `English Voiceover · Sentence ${segIdx + 1}/${chap.segments.length}`,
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
  let lastSfxScene = -1;

  return recordCanvasVideoWithVoiceover({
    fileBase: 'cashquest-atm-cartoon-journey',
    lang,
    itemCount: scenes.length,
    urlFor: getJourneyVoiceoverUrl,
    fallbackClipSec: 6.2,
    onProgress,
    signal,
    scheduleSfx: (audio, timeline, startCtxTime) => {
      for (const clip of timeline) {
        if (clip.itemIndex === lastSfxScene) continue;
        lastSfxScene = clip.itemIndex;
        const t = startCtxTime + Math.max(0, clip.startSec - 0.08);
        if (clip.itemIndex === 1) audio.scheduleTone(t, 660, 0.16, 0.22, 'sine');
        else if (clip.itemIndex === 2) audio.scheduleTone(t, 880, 0.1, 0.14, 'square');
        else if (clip.itemIndex === 4) audio.scheduleTone(t, 440, 0.25, 0.16, 'triangle');
        else if (clip.itemIndex === 5) audio.scheduleDispense(t);
        else audio.scheduleTone(t, 520, 0.16, 0.14, 'sine');
      }
    },
    renderFrame: (ctx, clip, _elapsedSec, localT, progress) => {
      const sceneIdx = clip.itemIndex;
      const scene = scenes[sceneIdx];

      drawChrome(
        ctx,
        logo,
        'ANIMATED ATM WITHDRAWAL JOURNEY',
        `Scene ${sceneIdx + 1}/${scenes.length}`,
        progress,
        lang,
      );
      drawCartoonAtmFrame(ctx, scene, sceneIdx, localT, clip.lang);
      const voiceBadge =
        clip.lang === 'hi' ? `हिन्दी वॉइसओवर · ${scene.tip}` : `English Voiceover · ${scene.tip}`;
      drawSubtitleBox(ctx, lang, scene.en, scene.hi, voiceBadge);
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
