import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Code2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  INTRO_CHAPTERS,
  buildChapterQueue,
  formatSeconds,
  getChapterDuration,
  getChapterStartSec,
  getTotalDuration,
  pickVoice,
  stopSpeech,
  type IntroChapter,
  type VoiceLanguage,
} from '../lib/introScript';
import {
  downloadIntroSubtitlesSrt,
  exportIntroGuideVideo,
} from '../lib/videoExport';
import { getIntroVoiceoverUrl, getLangPairOrder } from '../lib/voiceoverAssets';
import { getShareBaseUrl } from '../lib/progression';
import { useLiveClock } from './LiveClock';
import { QrCodeCanvas } from './QrCodeCanvas';
import { VideoDownloadMenu } from './VideoDownloadMenu';
import appLogoImg from '../assets/images/cashquest_app_logo_1797946951670.jpg';
import heroVaultImg from '../assets/images/hero_atm_vault_1797945952689.jpg';

const EMBLEM_IMAGE = appLogoImg;
const VAULT_IMAGE = heroVaultImg;

function ChapterVisual({ chapter, localProgress }: { chapter: IntroChapter; localProgress: number }) {
  const step = Math.floor(localProgress * 6);
  const pct = Math.round(localProgress * 100);

  if (chapter.id === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center gap-5 h-full">
        <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-3xl overflow-hidden border border-emerald-400/35 shadow-[0_0_50px_-10px_rgba(16,185,129,0.5)] animate-float-slow">
          <img
            src={EMBLEM_IMAGE}
            alt="CashQuest logo"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs tracking-widest text-emerald-300 uppercase">
            Powered by Kapil
          </p>
          <h3 className="font-display text-3xl sm:text-5xl font-semibold text-white">CashQuest</h3>
          <p className="text-sm sm:text-base text-slate-300 max-w-md">
            Interactive guide · Sentence-by-sentence English &amp; Hindi narration
          </p>
        </div>
      </div>
    );
  }

  if (chapter.id === 1) {
    return (
      <div className="grid sm:grid-cols-2 gap-4 w-full max-w-2xl mx-auto items-center">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Top Bar</span>
            <span className="font-mono text-emerald-300">Step 1</span>
          </div>
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/80 border border-white/10">
            <span className="font-display text-sm font-semibold text-white">CashQuest</span>
            <span
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 ${
                step >= 1
                  ? 'bg-emerald-400 text-slate-950 scale-105 shadow-[0_0_20px_rgba(52,211,153,0.6)]'
                  : 'bg-emerald-500 text-slate-950'
              }`}
            >
              Sign In
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Tap Sign In to enroll with Google, or enter Solo Play immediately as a guest.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <p className="text-xs font-medium text-teal-300">Synced with your account</p>
          {[
            'Global leaderboard scores',
            'Cross-device XP & Level progress',
            'Personal match history log',
            'QR-verified certificates & LOR',
          ].map((item, idx) => (
            <div
              key={item}
              className={`flex items-center gap-2 text-xs transition-opacity duration-300 ${
                step >= idx ? 'opacity-100 text-white' : 'opacity-30 text-slate-400'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (chapter.id === 2) {
    const denoms = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
    return (
      <div className="w-full max-w-2xl mx-auto space-y-5 text-center">
        <div className="space-y-1">
          <p className="text-xs text-teal-300 font-mono">1 ≤ amount ≤ 1,000,000</p>
          <p className="font-mono text-4xl sm:text-5xl font-semibold text-white tabular-nums">
            {step >= 4 ? '0 → Error' : '2,753'}
          </p>
          <p className="text-xs text-slate-400">
            {step >= 4
              ? 'Validation: "Amount should be greater than 0"'
              : 'Unlimited currency notes across 10 descending denominations'}
          </p>
        </div>
        <div className="grid grid-cols-5 gap-2 sm:gap-2.5 font-mono tabular-nums">
          {denoms.map((d, idx) => {
            const active = Math.floor(localProgress * 12) >= idx;
            return (
              <div
                key={d}
                className={`rounded-xl py-2.5 px-2 border text-xs sm:text-sm font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 scale-105'
                    : 'bg-white/[0.03] border-white/10 text-slate-400'
                }`}
              >
                {d}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (chapter.id === 3) {
    const cascade = [
      { d: 2000, c: 1, rem: 753 },
      { d: 500, c: 1, rem: 253 },
      { d: 200, c: 1, rem: 53 },
      { d: 50, c: 1, rem: 3 },
      { d: 2, c: 1, rem: 1 },
      { d: 1, c: 1, rem: 0 },
    ];
    return (
      <div className="w-full max-w-xl mx-auto space-y-2.5 font-mono text-xs sm:text-sm tabular-nums">
        <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-white/10">
          <span>Greedy Cascade for 2,753</span>
          <span className="text-emerald-300 font-semibold">{Math.min(step + 1, 6)} / 6 notes</span>
        </div>
        {cascade.map((row, idx) => {
          const shown = idx <= step;
          return (
            <div
              key={row.d}
              className={`rounded-xl px-4 py-2.5 border flex items-center justify-between transition-all duration-300 ${
                shown
                  ? 'opacity-100 translate-y-0 bg-emerald-950/45 border-emerald-400/35 text-white'
                  : 'opacity-20 translate-y-2 bg-white/[0.02] border-white/10 text-slate-500'
              }`}
            >
              <span>
                {row.d} <span className="text-emerald-300 font-semibold">: {row.c}</span>
              </span>
              <span className="text-slate-300">rem = {row.rem}</span>
            </div>
          );
        })}
      </div>
    );
  }

  if (chapter.id === 4) {
    const selectedNotes = [2000, 500, 200, 50, 2, 1];
    const used = Math.min(selectedNotes.length, step + 1);
    const sum = selectedNotes.slice(0, used).reduce((a, b) => a + b, 0);
    return (
      <div className="w-full max-w-2xl mx-auto glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between font-mono tabular-nums">
          <div>
            <p className="font-sans text-xs text-slate-400">Solo Sprint · 60s</p>
            <p className="text-2xl sm:text-3xl font-semibold text-white">Target 2,753</p>
          </div>
          <div className="text-right">
            <p className="font-sans text-xs text-slate-400">Current Sum</p>
            <p className="text-2xl font-semibold text-emerald-300">{sum.toLocaleString()}</p>
          </div>
        </div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.round((sum / 2753) * 100))}%` }}
          />
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono text-xs tabular-nums">
          {selectedNotes.map((n, idx) => (
            <div
              key={n}
              className={`rounded-xl p-2.5 text-center border transition-all duration-200 ${
                idx < used
                  ? 'bg-emerald-500/25 border-emerald-400 text-white scale-105'
                  : 'bg-white/[0.03] border-white/10 text-slate-500'
              }`}
            >
              {n}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (chapter.id === 5) {
    const p1 = Math.min(100, Math.round(localProgress * 120));
    const p2 = Math.min(100, Math.round(localProgress * 92));
    return (
      <div className="w-full max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-center gap-2 text-xs font-mono text-teal-300">
          <Users className="w-4 h-4" />
          <span>Room Code: CQ7K2M · Live WebSocket Duel</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="glass-panel rounded-2xl p-5 space-y-3 border border-emerald-400/35">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-white text-sm">You</span>
              <span className="font-mono text-xs text-emerald-300">
                {p1 >= 100 ? 'Locked · Optimal' : `${Math.ceil(p1 / 17)} notes`}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-emerald-400 transition-all duration-200" style={{ width: `${p1}%` }} />
            </div>
          </div>
          <div className="glass-panel rounded-2xl p-5 space-y-3 border border-teal-400/25">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-white text-sm">Challenger</span>
              <span className="font-mono text-xs text-teal-300">
                {p2 >= 100 ? 'Locked' : `${Math.ceil(p2 / 19)} notes`}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-teal-400 transition-all duration-200" style={{ width: `${p2}%` }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chapter.id === 6) {
    return (
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8">
        <QrCodeCanvas value={getShareBaseUrl()} size={144} label="Scan to play CashQuest" />
        <div className="space-y-2.5 max-w-xs text-center sm:text-left">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300">
            <Smartphone className="w-4 h-4" />
            Instant cross-device join
          </p>
          <p className="font-display text-2xl font-semibold text-white">Scan on mobile or laptop</p>
          <p className="text-xs text-slate-300 leading-relaxed">
            Point any phone camera at the Home or Multiplayer QR code to jump directly into the live game.
          </p>
        </div>
      </div>
    );
  }

  if (chapter.id === 7) {
    const langs = ['C', 'C++', 'Java', 'Python'];
    const activeLang = langs[step % 4];
    return (
      <div className="w-full max-w-2xl mx-auto glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
            <Code2 className="w-4 h-4" />
            <span>Complete Solutions</span>
          </div>
          <div className="flex gap-1.5">
            {langs.map((l) => (
              <span
                key={l}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                  l === activeLang
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'bg-white/[0.06] text-slate-400'
                }`}
              >
                {l}
              </span>
            ))}
          </div>
        </div>
        <pre className="rounded-xl p-4 bg-slate-950/90 border border-white/10 font-mono text-xs text-emerald-200 leading-relaxed">
{`for denom in [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]:
    count = amount // denom
    if count > 0:
        print(f"{denom} : {count}")
        amount %= denom`}
        </pre>
        <div className="flex items-center justify-between text-xs font-mono text-emerald-300">
          <span>8/8 Test Cases Passed</span>
          <span>O(1) Time · O(1) Space</span>
        </div>
      </div>
    );
  }

  if (chapter.id === 8) {
    const displayXp = Math.round(250 + localProgress * 1250);
    const displayLvl = displayXp >= 1200 ? 4 : displayXp >= 650 ? 3 : 2;
    return (
      <div className="w-full max-w-2xl mx-auto space-y-5">
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-end justify-between font-mono tabular-nums">
            <div>
              <p className="font-sans text-xs text-emerald-300">Level climbing</p>
              <p className="font-display text-2xl font-semibold text-white">Level {displayLvl}</p>
            </div>
            <p className="text-2xl font-semibold text-emerald-300">{displayXp.toLocaleString()} XP</p>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {['First Dispense', 'Test Verifier', 'Polyglot', 'Arena Duelist'].map((name, idx) => (
            <div
              key={name}
              className={`rounded-xl p-3 border text-center space-y-1 transition-all duration-300 ${
                step >= idx
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-white'
                  : 'bg-white/[0.02] border-white/10 text-slate-500'
              }`}
            >
              <Award className="w-5 h-5 mx-auto text-emerald-300" />
              <p className="text-[11px] font-medium">{name}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-[#07111a] to-[#071813] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div className="space-y-2 text-center sm:text-left">
        <p className="font-mono text-[11px] text-emerald-300 uppercase tracking-widest">
          Verified Certificate &amp; LOR
        </p>
        <p className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Powered by Kapil
        </p>
        <p className="text-xs text-slate-300 max-w-sm">
          Download logo-enriched PNG badges, certificates, and your Letter of Recommendation with QR verification.
        </p>
      </div>
      <QrCodeCanvas value={getShareBaseUrl()} size={118} label="Verify certificate QR" />
    </div>
  );
}

export function IntroVideoPlayer() {
  const clock = useLiveClock();
  const [isPlaying, setIsPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState(0);
  const [activeLangSpeaking, setActiveLangSpeaking] = useState<'en' | 'hi' | null>(null);
  const [chapterProgress, setChapterProgress] = useState(0);

  const [voiceLang, setVoiceLang] = useState<VoiceLanguage>('both');
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const runTokenRef = useRef(0);
  const stepTimerRef = useRef<number | null>(null);
  const keepAliveRef = useRef<number | null>(null);
  const activeUtterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const activeChapter = INTRO_CHAPTERS[chapterIndex] ?? INTRO_CHAPTERS[0];
  const totalDuration = useMemo(() => getTotalDuration(voiceLang), [voiceLang]);
  const elapsedDisplay = useMemo(() => {
    const base = getChapterStartSec(chapterIndex, voiceLang);
    return base + chapterProgress * getChapterDuration(activeChapter, voiceLang);
  }, [activeChapter, chapterIndex, chapterProgress, voiceLang]);

  const clearTimers = useCallback(() => {
    if (stepTimerRef.current !== null) {
      window.clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (keepAliveRef.current !== null) {
      window.clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
  }, []);

  const cancelPlayback = useCallback(() => {
    runTokenRef.current += 1;
    clearTimers();
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = '';
      } catch {
        // ignore
      }
      activeAudioRef.current = null;
    }
    activeUtterRef.current = null;
    stopSpeech();
    setActiveLangSpeaking(null);
  }, [clearTimers]);

  // Preload voices cleanly on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      const handler = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', handler);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', handler);
        cancelPlayback();
      };
    }
    return () => cancelPlayback();
  }, [cancelPlayback]);

  // Speech-event-driven sentence sequencer: NEVER interrupts English or Hindi mid-sentence!
  const playChapterFrom = useCallback(
    (chapIdx: number, mode: VoiceLanguage, playbackRate: number, isMuted: boolean) => {
      cancelPlayback();
      const myToken = runTokenRef.current;
      const chapter = INTRO_CHAPTERS[chapIdx];
      if (!chapter) {
        setIsPlaying(false);
        setFinished(true);
        setChapterProgress(1);
        return;
      }

      setChapterIndex(chapIdx);
      setFinished(false);
      setChapterProgress(0);
      setActiveSegmentIdx(0);

      const langSequence = getLangPairOrder(mode);

      const advanceChapterAfterPause = () => {
        if (runTokenRef.current !== myToken) return;
        setChapterProgress(1);
        setActiveLangSpeaking(null);
        stepTimerRef.current = window.setTimeout(() => {
          if (runTokenRef.current !== myToken) return;
          if (chapIdx + 1 >= INTRO_CHAPTERS.length) {
            clearTimers();
            setIsPlaying(false);
            setFinished(true);
            setChapterIndex(INTRO_CHAPTERS.length - 1);
            setChapterProgress(1);
          } else {
            playChapterFrom(chapIdx + 1, mode, playbackRate, isMuted);
          }
        }, 550);
      };

      const runSpeechFallback = (langIdx: number) => {
        const queue = buildChapterQueue(chapter, langSequence[langIdx]);
        const canSpeak = !isMuted && typeof window !== 'undefined' && 'speechSynthesis' in window;
        if (canSpeak) {
          keepAliveRef.current = window.setInterval(() => {
            if (runTokenRef.current !== myToken) return;
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          }, 4000);
        }

        const runStep = (qIdx: number) => {
          if (runTokenRef.current !== myToken) return;
          if (qIdx >= queue.length) {
            if (langIdx + 1 < langSequence.length) {
              stepTimerRef.current = window.setTimeout(() => runStudioClip(langIdx + 1), 350);
            } else {
              advanceChapterAfterPause();
            }
            return;
          }

          const step = queue[qIdx];
          setActiveSegmentIdx(step.segmentIndex);
          setActiveLangSpeaking(step.lang);
          setChapterProgress(
            (langIdx + qIdx / Math.max(queue.length, 1)) / Math.max(langSequence.length, 1),
          );

          if (!canSpeak) {
            const words = step.text.split(/\s+/).length;
            const ms = Math.max(3200, Math.round(((words / 2.2) * 1000) / playbackRate));
            stepTimerRef.current = window.setTimeout(() => runStep(qIdx + 1), ms);
            return;
          }

          const utter = new SpeechSynthesisUtterance(step.text);
          const voice = pickVoice(step.lang);
          utter.lang = voice?.lang ?? (step.lang === 'hi' ? 'hi-IN' : 'en-IN');
          if (voice) utter.voice = voice;
          utter.rate = Math.max(0.75, Math.min(1.5, playbackRate * (step.lang === 'hi' ? 0.94 : 0.98)));
          utter.pitch = 1.0;
          activeUtterRef.current = utter;

          let settled = false;
          const finishStep = (extraPauseMs: number) => {
            if (settled || runTokenRef.current !== myToken) return;
            settled = true;
            activeUtterRef.current = null;
            if (stepTimerRef.current !== null) window.clearTimeout(stepTimerRef.current);
            stepTimerRef.current = window.setTimeout(() => runStep(qIdx + 1), extraPauseMs);
          };

          utter.onend = () => finishStep(350);
          utter.onerror = () => {
            const fallbackMs = Math.max(3500, Math.round((step.text.split(/\s+/).length / 2.4) * 1000));
            stepTimerRef.current = window.setTimeout(() => finishStep(250), fallbackMs);
          };

          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          window.speechSynthesis.speak(utter);
        };

        runStep(0);
      };

      const runStudioClip = (langIdx: number) => {
        if (runTokenRef.current !== myToken) return;
        if (langIdx >= langSequence.length) {
          advanceChapterAfterPause();
          return;
        }
        const curLang = langSequence[langIdx];
        setActiveLangSpeaking(curLang);
        setActiveSegmentIdx(0);

        if (isMuted) {
          runSpeechFallback(langIdx);
          return;
        }

        const audio = new Audio(getIntroVoiceoverUrl(chapIdx, curLang));
        audio.preload = 'auto';
        audio.playbackRate = Math.max(0.75, Math.min(1.5, playbackRate));
        activeAudioRef.current = audio;

        const segLengths = chapter.segments.map((s) =>
          Math.max(1, (curLang === 'hi' ? s.hi : s.en).length),
        );
        const totalChars = segLengths.reduce((a, b) => a + b, 0);

        audio.ontimeupdate = () => {
          if (runTokenRef.current !== myToken || !audio.duration) return;
          const localT = Math.min(1, audio.currentTime / audio.duration);
          setChapterProgress((langIdx + localT) / Math.max(langSequence.length, 1));
          let acc = 0;
          for (let i = 0; i < segLengths.length; i += 1) {
            acc += segLengths[i] / totalChars;
            if (localT <= acc || i === segLengths.length - 1) {
              setActiveSegmentIdx(i);
              break;
            }
          }
        };

        audio.onended = () => {
          if (runTokenRef.current !== myToken) return;
          activeAudioRef.current = null;
          setChapterProgress((langIdx + 1) / Math.max(langSequence.length, 1));
          stepTimerRef.current = window.setTimeout(() => runStudioClip(langIdx + 1), 400);
        };

        audio.onerror = () => {
          if (runTokenRef.current !== myToken) return;
          activeAudioRef.current = null;
          runSpeechFallback(langIdx);
        };

        void audio.play().catch(() => {
          if (runTokenRef.current !== myToken) return;
          activeAudioRef.current = null;
          runSpeechFallback(langIdx);
        });
      };

      runStudioClip(0);
    },
    [cancelPlayback, clearTimers],
  );

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      cancelPlayback();
      setIsPlaying(false);
    } else {
      const startIdx = finished ? 0 : chapterIndex;
      setIsPlaying(true);
      playChapterFrom(startIdx, voiceLang, rate, muted);
    }
  }, [cancelPlayback, chapterIndex, finished, isPlaying, muted, playChapterFrom, rate, voiceLang]);

  const handleRestart = () => {
    setIsPlaying(true);
    playChapterFrom(0, voiceLang, rate, muted);
  };

  const handleJumpChapter = (idx: number) => {
    const clamped = Math.max(0, Math.min(INTRO_CHAPTERS.length - 1, idx));
    if (isPlaying) {
      playChapterFrom(clamped, voiceLang, rate, muted);
    } else {
      cancelPlayback();
      setChapterIndex(clamped);
      setActiveSegmentIdx(0);
      setChapterProgress(0);
      setFinished(false);
    }
  };

  const handleLanguageChange = (nextLang: VoiceLanguage) => {
    setVoiceLang(nextLang);
    if (isPlaying) {
      playChapterFrom(chapterIndex, nextLang, rate, muted);
    } else {
      cancelPlayback();
      setActiveSegmentIdx(0);
      setChapterProgress(0);
    }
  };

  const handleRateChange = () => {
    const nextRate = rate === 1 ? 1.2 : rate === 1.2 ? 1.4 : 1;
    setRate(nextRate);
    if (isPlaying) {
      playChapterFrom(chapterIndex, voiceLang, nextRate, muted);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (isPlaying) {
      playChapterFrom(chapterIndex, voiceLang, rate, nextMuted);
    }
  };

  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      setExpanded(false);
    } else if (containerRef.current.requestFullscreen) {
      void containerRef.current.requestFullscreen().catch(() => {});
      setExpanded(true);
    } else {
      setExpanded((e) => !e);
    }
  };

  const activeSegment = activeChapter.segments[activeSegmentIdx] ?? activeChapter.segments[0];

  return (
    <section id="intro-video" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-300">
            Complete sentence-by-sentence walkthrough · English then हिन्दी
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            How to enroll &amp; play CashQuest
          </h2>
        </div>

        {/* Voice Language Selector */}
        <div className="inline-flex p-1 rounded-xl bg-slate-950/75 border border-white/[0.08] w-fit">
          {(
            [
              { id: 'en', label: 'English' },
              { id: 'hi', label: 'हिन्दी' },
              { id: 'both', label: 'EN → हिन्दी' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLanguageChange(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
                voiceLang === item.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={containerRef}
        className={`glass-panel rounded-3xl overflow-hidden border border-white/10 ${
          expanded ? 'fixed inset-4 z-50 flex flex-col' : ''
        }`}
      >
        {/* 16:9 Animated Stage */}
        <div className="relative min-h-[360px] sm:min-h-[430px] flex-1 bg-[#05090E] overflow-hidden flex flex-col justify-between p-5 sm:p-8">
          <img
            src={VAULT_IMAGE}
            alt="Vault studio backdrop"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#060A0F]/85 via-[#060A0F]/70 to-[#060A0F]/95 pointer-events-none"
          />

          {/* Top Stage Overlay */}
          <div className="relative z-10 flex items-center justify-between gap-4 text-xs font-mono tabular-nums">
            <span className="text-slate-300 truncate">
              {String(activeChapter.id + 1).padStart(2, '0')}/10 ·{' '}
              <span className="text-white font-sans font-medium">
                {voiceLang === 'hi' || activeLangSpeaking === 'hi'
                  ? activeChapter.titleHi
                  : activeChapter.titleEn}
              </span>
            </span>
            <span className="text-emerald-300 whitespace-nowrap shrink-0 hidden sm:inline">
              {clock.dateText} · {clock.timeText}
            </span>
          </div>

          {/* Center Animated Scene */}
          <div className="relative z-10 flex-1 flex items-center justify-center py-6">
            <ChapterVisual chapter={activeChapter} localProgress={chapterProgress} />
          </div>

          {/* Active Sentence Bilingual Subtitles */}
          <div className="relative z-10 max-w-3xl mx-auto w-full text-center space-y-2 bg-slate-950/80 backdrop-blur-md border border-white/[0.1] rounded-2xl px-4 sm:px-5 py-3.5">
            {isPlaying && activeLangSpeaking && (
              <p className="text-[11px] font-mono text-teal-300 tracking-wide">
                {activeLangSpeaking === 'en' ? 'Speaking English' : 'हिन्दी में बोल रहे हैं'} · Sentence{' '}
                {activeSegmentIdx + 1}/{activeChapter.segments.length}
              </p>
            )}

            {(voiceLang === 'en' || voiceLang === 'both') && (
              <p
                className={`text-xs sm:text-sm leading-relaxed transition-opacity duration-200 ${
                  activeLangSpeaking === 'hi' && voiceLang === 'both'
                    ? 'text-slate-400'
                    : 'text-white font-medium'
                }`}
              >
                {activeSegment.en}
              </p>
            )}

            {(voiceLang === 'hi' || voiceLang === 'both') && (
              <p
                className={`text-xs sm:text-sm leading-relaxed transition-opacity duration-200 ${
                  activeLangSpeaking === 'en' && voiceLang === 'both'
                    ? 'text-emerald-200/55'
                    : 'text-emerald-200 font-medium'
                }`}
              >
                {activeSegment.hi}
              </p>
            )}
          </div>
        </div>

        {/* Timeline & Controls Bar */}
        <div className="bg-slate-950/90 border-t border-white/[0.08] px-4 sm:px-6 py-4 space-y-3">
          {/* Interactive Chapter Progress Bar */}
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-slate-300 tabular-nums w-10">
              {formatSeconds(elapsedDisplay)}
            </span>
            <input
              type="range"
              min={0}
              max={INTRO_CHAPTERS.length - 1}
              step={1}
              value={chapterIndex}
              aria-label="Intro video chapter"
              onChange={(e) => handleJumpChapter(Number(e.target.value))}
              className="flex-1 h-1.5 accent-emerald-400 cursor-pointer"
            />
            <span className="font-mono text-xs text-slate-400 tabular-nums w-10 text-right">
              {formatSeconds(totalDuration)}
            </span>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-emerald-400 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                {isPlaying ? 'Pause' : finished ? 'Replay' : `Play (${formatSeconds(totalDuration)})`}
              </button>
              <button
                type="button"
                onClick={() => handleJumpChapter(chapterIndex - 1)}
                aria-label="Previous chapter"
                className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleJumpChapter(chapterIndex + 1)}
                aria-label="Next chapter"
                className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart video"
                className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <VideoDownloadMenu
                title="Download Intro Guide Video"
                onExportVideo={(l, onProgress, signal) => exportIntroGuideVideo(l, onProgress, signal)}
                onDownloadSrt={(l) => downloadIntroSubtitlesSrt(l)}
              />
              <button
                type="button"
                onClick={handleRateChange}
                className="px-3 py-2 rounded-xl glass-interactive font-mono text-xs text-slate-200 min-h-[40px] cursor-pointer"
              >
                {rate}x
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute voiceover' : 'Mute voiceover'}
                className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-200 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={expanded ? 'Exit fullscreen' : 'Expand video'}
                className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-200 cursor-pointer"
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Chapter Jump Rail */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {INTRO_CHAPTERS.map((chap, idx) => {
              const active = idx === chapterIndex;
              return (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => handleJumpChapter(idx)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/[0.14] text-white border border-emerald-400/40'
                      : 'bg-white/[0.03] text-slate-400 hover:text-slate-200 border border-white/[0.06]'
                  }`}
                >
                  <span className="font-mono text-emerald-300 mr-1.5">
                    {formatSeconds(getChapterStartSec(idx, voiceLang))}
                  </span>
                  {voiceLang === 'hi' ? chap.titleHi : chap.titleEn}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
