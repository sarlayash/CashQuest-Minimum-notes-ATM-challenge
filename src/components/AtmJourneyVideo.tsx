import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { pickVoice, stopSpeech, type VoiceLanguage } from '../lib/introScript';
import {
  downloadCartoonSubtitlesSrt,
  exportCartoonAtmVideo,
} from '../lib/videoExport';
import { soundEngine } from '../lib/sound';
import {
  JOURNEY_SCENES,
  getJourneyVoiceoverUrl,
  getLangPairOrder,
} from '../lib/voiceoverAssets';
import { VideoDownloadMenu } from './VideoDownloadMenu';

function CartoonSceneSvg({ sceneIdx, stepActive }: { sceneIdx: number; stepActive: boolean }) {
  // Coordinates animate smoothly via CSS transitions based on active sceneIdx
  const customerX = sceneIdx === 0 ? 115 : sceneIdx >= 6 ? 195 : 165;
  const cardInSlot = sceneIdx >= 1 && sceneIdx <= 5;
  const shieldHandUp = sceneIdx === 2;
  const shutterOpen = sceneIdx === 5;
  const notesOut = sceneIdx === 5;
  const holdingCash = sceneIdx === 6;
  const vaultXray = sceneIdx === 4;

  return (
    <svg
      viewBox="0 0 800 390"
      className="w-full h-auto max-h-[370px] rounded-2xl border border-white/[0.08] bg-[#07131d]"
      role="img"
      aria-label={`Animated cartoon ATM withdrawal step ${sceneIdx + 1}`}
    >
      <defs>
        <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b1f2e" />
          <stop offset="100%" stopColor="#07111a" />
        </linearGradient>
        <linearGradient id="screenGlow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id="kioskGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="60%" stopColor="#334155" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <radialGradient id="lampGlow" cx="50%" cy="20%" r="60%">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Bank booth interior background */}
      <rect width="800" height="390" fill="url(#wallGrad)" />
      <rect x="0" y="328" width="800" height="62" fill="#0f1b26" />
      <line x1="0" y1="328" x2="800" y2="328" stroke="#1e3a4a" strokeWidth="2" />
      <ellipse cx="480" cy="40" rx="280" ry="180" fill="url(#lampGlow)" />

      {/* Overhead safety lamp + sign */}
      <rect x="370" y="14" width="260" height="34" rx="10" fill="#064e3b" stroke="#34d399" strokeWidth="1.5" />
      <text x="500" y="36" textAnchor="middle" fill="#a7f3d0" fontSize="14" fontWeight="700" fontFamily="monospace">
        CASHQUEST · 24×7 SMART ATM
      </text>

      {/* Subtle wall tile grid */}
      {[120, 220, 320, 660, 740].map((x) => (
        <line key={x} x1={x} y1="60" x2={x} y2="328" stroke="#132939" strokeWidth="1" />
      ))}

      {/* Cute Security Guardian Owl/Drone Badge floating upper-left */}
      <g className="transition-transform duration-500" style={{ transform: `translate(0, ${stepActive ? -4 : 2}px)` }}>
        <circle cx="96" cy="96" r="28" fill="#0a2e2c" stroke="#34d399" strokeWidth="2" />
        <rect x="80" y="88" width="32" height="18" rx="9" fill="#064e3b" />
        <circle cx="90" cy="97" r="4" fill="#6ee7b7" />
        <circle cx="102" cy="97" r="4" fill="#6ee7b7" />
        <path d="M92 106 L96 111 L100 106" fill="#fbbf24" />
        <rect x="132" y="76" width="166" height="40" rx="10" fill="#0b1f2e" stroke="#34d399" strokeOpacity="0.45" />
        <text x="144" y="94" fill="#6ee7b7" fontSize="10" fontWeight="700" fontFamily="monospace">
          {sceneIdx === 0
            ? 'TIP: CHECK SLOT'
            : sceneIdx === 2
              ? 'GREAT: PIN SHIELDED'
              : sceneIdx === 4
                ? 'GREEDY: 6 NOTES'
                : sceneIdx === 5
                  ? 'DISPENSING CASH'
                  : sceneIdx === 6
                    ? 'SAFE EXIT CHECK'
                    : 'SMART GUARD ACTIVE'}
        </text>
        <text x="144" y="108" fill="#cbd5e1" fontSize="10">
          {sceneIdx === 2 ? 'No camera can peek' : sceneIdx === 5 ? 'Count discreetly!' : 'Stay alert & secure'}
        </text>
      </g>

      {/* ATM Machine Kiosk */}
      <g transform="translate(390, 68)">
        <rect x="0" y="0" width="248" height="270" rx="18" fill="url(#kioskGrad)" stroke="#475569" strokeWidth="3" />
        {/* Top bezel highlight */}
        <rect x="12" y="12" width="224" height="20" rx="8" fill="#0f172a" />
        <circle cx="30" cy="22" r="4" fill="#34d399" />
        <text x="44" y="26" fill="#94a3b8" fontSize="10" fontFamily="monospace">
          EMV · NFC · ENCRYPTED
        </text>

        {/* ATM Screen */}
        <rect x="20" y="42" width="150" height="98" rx="8" fill="url(#screenGlow)" stroke="#34d399" strokeWidth="2" />
        {!vaultXray ? (
          <>
            <text x="95" y="68" textAnchor="middle" fill="#ecfdf5" fontSize="11" fontWeight="700" fontFamily="monospace">
              {sceneIdx === 0 && 'WELCOME'}
              {sceneIdx === 1 && 'CARD DETECTED'}
              {sceneIdx === 2 && 'ENTER PIN'}
              {sceneIdx === 3 && 'WITHDRAW'}
              {sceneIdx === 5 && 'TAKE CASH'}
              {sceneIdx === 6 && 'THANK YOU!'}
            </text>
            <text x="95" y="92" textAnchor="middle" fill="#a7f3d0" fontSize="14" fontWeight="700" fontFamily="monospace">
              {sceneIdx === 0 && 'INSERT CARD'}
              {sceneIdx === 1 && 'READING CHIP'}
              {sceneIdx === 2 && '• • • •'}
              {sceneIdx === 3 && '₹ 2,753'}
              {sceneIdx === 5 && '6 NOTES'}
              {sceneIdx === 6 && 'WELCOME'}
            </text>
            <rect x="34" y="108" width="122" height="18" rx="4" fill="#022c22" />
            <text x="95" y="121" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
              {sceneIdx === 0 && 'READY · SECURE'}
              {sceneIdx === 1 && 'CHIP VERIFIED ✓'}
              {sceneIdx === 2 && 'COVER KEYPAD ✓'}
              {sceneIdx === 3 && 'SAVINGS A/C → OK'}
              {sceneIdx === 5 && 'SHUTTER OPEN ▼'}
              {sceneIdx === 6 && 'SESSION CLOSED'}
            </text>
          </>
        ) : (
          /* X-Ray Greedy Vault View */
          <g>
            <text x="95" y="58" textAnchor="middle" fill="#fef08a" fontSize="9" fontWeight="700" fontFamily="monospace">
              VAULT X-RAY: 2753
            </text>
            {[
              { lbl: '2000×1', color: '#a855f7', x: 28, y: 68 },
              { lbl: '500×1', color: '#10b981', x: 98, y: 68 },
              { lbl: '200×1', color: '#f59e0b', x: 28, y: 92 },
              { lbl: '50×1', color: '#06b6d4', x: 98, y: 92 },
              { lbl: '2×1', color: '#64748b', x: 28, y: 114 },
              { lbl: '1×1', color: '#475569', x: 98, y: 114 },
            ].map((c) => (
              <g key={c.lbl}>
                <rect x={c.x} y={c.y} width="62" height="18" rx="4" fill={c.color} fillOpacity="0.85" />
                <text x={c.x + 31} y={c.y + 13} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700" fontFamily="monospace">
                  {c.lbl}
                </text>
              </g>
            ))}
          </g>
        )}

        {/* Card Reader Slot (right of screen) */}
        <rect x="184" y="54" width="44" height="22" rx="5" fill="#0f172a" stroke="#34d399" strokeWidth={sceneIdx === 1 ? 2.5 : 1} />
        <rect x="192" y="62" width="28" height="6" rx="2" fill="#020617" />
        {/* Animated Card Sliding In */}
        {cardInSlot && (
          <g className="transition-all duration-700" style={{ transform: sceneIdx === 1 ? 'translate(0, 6px)' : 'translate(0, -2px)' }}>
            <rect x="190" y="65" width="32" height="20" rx="3" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1" />
            <rect x="194" y="70" width="8" height="6" rx="1" fill="#fbbf24" />
          </g>
        )}

        {/* Receipt slot */}
        <rect x="184" y="96" width="44" height="12" rx="3" fill="#0f172a" stroke="#64748b" />
        {sceneIdx === 6 && (
          <rect x="194" y="102" width="24" height="22" rx="2" fill="#f8fafc" stroke="#cbd5e1" />
        )}

        {/* Physical Keypad */}
        <rect x="24" y="152" width="142" height="50" rx="8" fill="#0f172a" stroke="#475569" />
        {[0, 1, 2, 3].map((col) =>
          [0, 1, 2].map((row) => (
            <rect
              key={`${col}-${row}`}
              x={34 + col * 32}
              y={160 + row * 12}
              width="24"
              height="9"
              rx="2"
              fill={col === 3 ? (row === 0 ? '#ef4444' : row === 1 ? '#f59e0b' : '#22c55e') : '#334155'}
            />
          )),
        )}

        {/* Cash Dispenser Shutter Slot */}
        <rect x="28" y="218" width="192" height="28" rx="6" fill="#020617" stroke={shutterOpen ? '#34d399' : '#475569'} strokeWidth="2" />
        <rect
          x="36"
          y="224"
          width="176"
          height={shutterOpen ? 16 : 6}
          rx="3"
          fill="#064e3b"
          className="transition-all duration-300"
        />

        {/* Dispensing animated notes! */}
        {notesOut && (
          <g className="transition-all duration-700">
            {[
              { color: '#a855f7', dx: 0, label: '₹2000' },
              { color: '#10b981', dx: 12, label: '₹500' },
              { color: '#f59e0b', dx: 24, label: '₹200' },
            ].map((note, idx) => (
              <g
                key={note.label}
                style={{
                  transform: `translate(${60 + note.dx}px, ${234 + idx * 9}px)`,
                }}
              >
                <rect width="92" height="32" rx="4" fill={note.color} stroke="#ecfdf5" strokeWidth="1.5" />
                <text x="46" y="20" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700" fontFamily="monospace">
                  {note.label}
                </text>
              </g>
            ))}
          </g>
        )}
      </g>

      {/* Cartoon Customer Character (Aarav) */}
      <g
        className="transition-transform duration-700 ease-out"
        style={{ transform: `translate(${customerX}px, 148px)` }}
      >
        {/* Ground shadow */}
        <ellipse cx="48" cy="186" rx="44" ry="8" fill="#020617" opacity="0.55" />

        {/* Backpack */}
        <rect x="0" y="76" width="28" height="62" rx="10" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2" />

        {/* Legs */}
        <rect x="28" y="138" width="16" height="44" rx="7" fill="#1e293b" />
        <rect x="52" y="138" width="16" height="44" rx="7" fill="#1e293b" />
        {/* Shoes */}
        <ellipse cx="40" cy="182" rx="14" ry="6" fill="#34d399" />
        <ellipse cx="66" cy="182" rx="14" ry="6" fill="#34d399" />

        {/* Hoodie Torso */}
        <rect x="20" y="68" width="56" height="76" rx="22" fill="#059669" stroke="#6ee7b7" strokeWidth="2" />
        <text x="48" y="114" textAnchor="middle" fill="#ecfdf5" fontSize="14" fontWeight="800" fontFamily="monospace">
          CQ
        </text>

        {/* Head */}
        <circle cx="48" cy="36" r="28" fill="#f6c49b" stroke="#0f172a" strokeWidth="2" />
        {/* Hair */}
        <path d="M20 34 C22 4, 74 4, 76 34 C66 20, 32 18, 20 34 Z" fill="#1e293b" />
        {/* Eyes */}
        <circle cx="42" cy="34" r="3.2" fill="#0f172a" />
        <circle cx="58" cy="34" r="3.2" fill="#0f172a" />
        {/* Smile */}
        <path
          d={sceneIdx === 6 ? 'M39 46 Q50 56 61 46' : 'M41 47 Q50 52 59 47'}
          fill="none"
          stroke="#0f172a"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Right Reaching Arm */}
        <path
          d={
            sceneIdx === 0
              ? 'M72 86 Q104 98 118 112'
              : sceneIdx === 1
                ? 'M72 86 Q135 58 214 38'
                : sceneIdx === 2
                  ? 'M72 86 Q130 98 205 100'
                  : sceneIdx === 3
                    ? 'M72 86 Q128 50 202 36'
                    : sceneIdx === 5
                      ? 'M72 86 Q128 118 190 148'
                      : 'M72 86 Q105 90 120 76'
          }
          fill="none"
          stroke="#059669"
          strokeWidth="15"
          strokeLinecap="round"
          className="transition-all duration-500"
        />

        {/* Shield Hand covering keypad on Scene 2 */}
        {shieldHandUp && (
          <g transform="translate(184, 72)">
            <rect width="42" height="32" rx="10" fill="#f6c49b" stroke="#34d399" strokeWidth="2" />
            <text x="21" y="20" textAnchor="middle" fill="#065f46" fontSize="9" fontWeight="700">
              SHIELD
            </text>
          </g>
        )}

        {/* Cash fan in hand on Scene 6 */}
        {holdingCash && (
          <g transform="translate(106, 56)">
            <rect x="0" y="6" width="38" height="20" rx="3" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.5" transform="rotate(-12)" />
            <rect x="6" y="0" width="38" height="20" rx="3" fill="#a855f7" stroke="#ecfdf5" strokeWidth="1.5" transform="rotate(6)" />
            <rect x="2" y="18" width="26" height="16" rx="2" fill="#0ea5e9" stroke="#ecfdf5" strokeWidth="1.2" />
          </g>
        )}
      </g>

      {/* Progress dots bottom-right */}
      <g transform="translate(652, 356)">
        {JOURNEY_SCENES.map((s) => (
          <circle
            key={s.id}
            cx={s.id * 18}
            cy={0}
            r={s.id === sceneIdx ? 5.5 : 3.5}
            fill={s.id <= sceneIdx ? '#34d399' : '#334155'}
          />
        ))}
      </g>
    </svg>
  );
}

export function AtmJourneyVideo() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceMode, setVoiceMode] = useState<VoiceLanguage>('both');
  const [speakingLang, setSpeakingLang] = useState<'en' | 'hi' | null>(null);
  const [muted, setMuted] = useState(false);

  const runTokenRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const activeUtterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  const scene = JOURNEY_SCENES[sceneIdx] ?? JOURNEY_SCENES[0];

  const stopAll = useCallback(() => {
    runTokenRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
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
    setSpeakingLang(null);
  }, []);

  useEffect(() => {
    // Preload speech synthesis voice list (especially Hindi voice packs on Chrome/Android)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      const onVoices = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoices);
        stopAll();
      };
    }
    return () => stopAll();
  }, [stopAll]);

  const playScene = useCallback(
    (idx: number, mode: VoiceLanguage, isMuted: boolean) => {
      stopAll();
      const myToken = runTokenRef.current;
      const current = JOURNEY_SCENES[idx];
      if (!current) {
        setIsPlaying(false);
        return;
      }

      setSceneIdx(idx);

      // Authentic hardware cue sounds for key scenes!
      if (!isMuted) {
        if (idx === 1) soundEngine.atmCardInsert();
        else if (idx === 2) soundEngine.atmBeep(5);
        else if (idx === 4) soundEngine.atmProcessing();
        else if (idx === 5) soundEngine.atmCashDispense(6);
        else if (idx === 6) soundEngine.atmCardReturn();
      }

      const langSequence = getLangPairOrder(mode);

      const advanceScene = () => {
        if (runTokenRef.current !== myToken) return;
        setSpeakingLang(null);
        timerRef.current = window.setTimeout(() => {
          if (runTokenRef.current !== myToken) return;
          if (idx + 1 < JOURNEY_SCENES.length) {
            playScene(idx + 1, mode, isMuted);
          } else {
            setIsPlaying(false);
          }
        }, 650);
      };

      const runSpeechFallback = (qIdx: number) => {
        if (runTokenRef.current !== myToken) return;
        const lang = langSequence[qIdx];
        const text = lang === 'en' ? current.en : current.hi;
        const canSpeak = !isMuted && typeof window !== 'undefined' && 'speechSynthesis' in window;
        setSpeakingLang(lang);

        if (!canSpeak) {
          const ms = Math.max(3600, text.split(/\s+/).length * 380);
          timerRef.current = window.setTimeout(() => runStudioClip(qIdx + 1), ms);
          return;
        }

        const utter = new SpeechSynthesisUtterance(text);
        const voice = pickVoice(lang);
        utter.lang = voice?.lang ?? (lang === 'hi' ? 'hi-IN' : 'en-IN');
        if (voice) utter.voice = voice;
        utter.rate = lang === 'hi' ? 0.94 : 0.98;
        activeUtterRef.current = utter;

        let settled = false;
        const done = () => {
          if (settled || runTokenRef.current !== myToken) return;
          settled = true;
          activeUtterRef.current = null;
          if (timerRef.current !== null) window.clearTimeout(timerRef.current);
          timerRef.current = window.setTimeout(() => runStudioClip(qIdx + 1), 350);
        };
        utter.onend = done;
        utter.onerror = () => {
          timerRef.current = window.setTimeout(done, 4200);
        };
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        window.speechSynthesis.speak(utter);

        timerRef.current = window.setTimeout(() => {
          if (!settled && runTokenRef.current === myToken && !window.speechSynthesis.speaking) {
            done();
          }
        }, Math.max(12000, text.split(/\s+/).length * 800));
      };

      const runStudioClip = (qIdx: number) => {
        if (runTokenRef.current !== myToken) return;
        if (qIdx >= langSequence.length) {
          advanceScene();
          return;
        }
        const curLang = langSequence[qIdx];
        setSpeakingLang(curLang);

        if (isMuted) {
          runSpeechFallback(qIdx);
          return;
        }

        const audio = new Audio(getJourneyVoiceoverUrl(idx, curLang));
        audio.preload = 'auto';
        activeAudioRef.current = audio;

        audio.onended = () => {
          if (runTokenRef.current !== myToken) return;
          activeAudioRef.current = null;
          timerRef.current = window.setTimeout(() => runStudioClip(qIdx + 1), 350);
        };
        audio.onerror = () => {
          if (runTokenRef.current !== myToken) return;
          activeAudioRef.current = null;
          runSpeechFallback(qIdx);
        };
        void audio.play().catch(() => {
          if (runTokenRef.current !== myToken) return;
          activeAudioRef.current = null;
          runSpeechFallback(qIdx);
        });
      };

      // Give dispensing sound a short lead before narration starts on Scene 5
      const leadDelay = idx === 5 && !isMuted ? 1100 : 80;
      timerRef.current = window.setTimeout(() => runStudioClip(0), leadDelay);
    },
    [stopAll],
  );

  const togglePlay = () => {
    if (isPlaying) {
      stopAll();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      playScene(sceneIdx, voiceMode, muted);
    }
  };

  const jumpTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(JOURNEY_SCENES.length - 1, nextIdx));
    if (isPlaying) {
      playScene(clamped, voiceMode, muted);
    } else {
      stopAll();
      setSceneIdx(clamped);
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-300">
            Animated cartoon user journey · With real ATM sound effects
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            How to Withdraw Cash Safely from an ATM
          </h2>
        </div>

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
              onClick={() => {
                setVoiceMode(item.id);
                if (isPlaying) playScene(sceneIdx, item.id, muted);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                voiceMode === item.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cartoon Animated Stage */}
      <CartoonSceneSvg sceneIdx={sceneIdx} stepActive={isPlaying} />

      {/* Caption & Security Tip */}
      <div className="rounded-2xl bg-slate-950/80 border border-white/[0.09] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-white font-semibold">
            {voiceMode === 'hi' ? scene.titleHi : scene.titleEn}
          </span>
          <span className="text-teal-300">{scene.tip}</span>
        </div>

        {(voiceMode === 'en' || voiceMode === 'both') && (
          <p
            className={`text-xs sm:text-sm leading-relaxed ${
              speakingLang === 'hi' && voiceMode === 'both' ? 'text-slate-400' : 'text-white'
            }`}
          >
            {scene.en}
          </p>
        )}
        {(voiceMode === 'hi' || voiceMode === 'both') && (
          <p
            className={`text-xs sm:text-sm leading-relaxed ${
              speakingLang === 'en' && voiceMode === 'both'
                ? 'text-emerald-200/55'
                : 'text-emerald-200'
            }`}
          >
            {scene.hi}
          </p>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-emerald-400 min-h-[42px] cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            {isPlaying ? 'Pause Journey' : 'Play Cartoon Video'}
          </button>
          <button
            type="button"
            onClick={() => jumpTo(sceneIdx - 1)}
            aria-label="Previous scene"
            className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => jumpTo(sceneIdx + 1)}
            aria-label="Next scene"
            className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(true);
              playScene(0, voiceMode, muted);
            }}
            aria-label="Restart cartoon video"
            className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <VideoDownloadMenu
            title="Download Cartoon ATM Journey"
            onExportVideo={(l, onProgress, signal) =>
              exportCartoonAtmVideo(JOURNEY_SCENES, l, onProgress, signal)
            }
            onDownloadSrt={(l) => downloadCartoonSubtitlesSrt(JOURNEY_SCENES, l)}
          />
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (isPlaying) playScene(sceneIdx, voiceMode, next);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-interactive text-xs text-slate-200 min-h-[40px] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {muted ? 'Sound Off' : 'Sound On'}
          </button>
        </div>
      </div>

      {/* Scene Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {JOURNEY_SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => jumpTo(s.id)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              s.id === sceneIdx
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : 'bg-white/[0.03] text-slate-400 border border-white/[0.07] hover:text-white'
            }`}
          >
            {s.titleEn}
          </button>
        ))}
      </div>
    </div>
  );
}
