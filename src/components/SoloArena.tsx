import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  AlertTriangle,
  XCircle,
  Sparkles,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  breakdownToSelection,
  computeSelectionCount,
  computeSelectionSum,
  createEmptySelection,
  evaluateSelection,
  formatCurrency,
  formatTimeMs,
  generateChallengeAmount,
  getNextOptimalDenomination,
  solveMinimumNotes,
} from '../lib/atmLogic';
import { soundEngine } from '../lib/sound';
import {
  DENOMINATIONS,
  type Denomination,
  type Difficulty,
  type NoteSelection,
  type SoloMode,
  type SubmissionEvaluation,
} from '../types/game';
import { BanknoteCard } from './BanknoteCard';

interface SoloArenaProps {
  user: User | null;
  muted: boolean;
  onToggleMute: () => void;
  onSaveResult: (result: {
    mode: 'solo_sprint' | 'solo_streak';
    difficulty: Difficulty;
    score: number;
    roundsCleared: number;
    optimalRounds: number;
    bestStreak: number;
    outcome: 'completed';
  }) => Promise<void>;
  onRequireSignIn: () => void;
}

type SoloPhase = 'ready' | 'playing' | 'summary';

const SPRINT_SECONDS = 60;

export function SoloArena({
  user,
  muted,
  onToggleMute,
  onSaveResult,
  onRequireSignIn,
}: SoloArenaProps) {
  const [mode, setMode] = useState<SoloMode>('sprint');
  const [difficulty, setDifficulty] = useState<Difficulty>('standard');
  const [phase, setPhase] = useState<SoloPhase>('ready');

  const [targetAmount, setTargetAmount] = useState<number>(() => generateChallengeAmount('standard'));
  const [selection, setSelection] = useState<NoteSelection>(() => createEmptySelection());
  const [actionStack, setActionStack] = useState<Denomination[]>([]);

  const [timeLeft, setTimeLeft] = useState(SPRINT_SECONDS);
  const [roundStartedAt, setRoundStartedAt] = useState<number>(Date.now());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [roundsCleared, setRoundsCleared] = useState(0);
  const [optimalRounds, setOptimalRounds] = useState(0);
  const [hintsEnabled, setHintsEnabled] = useState(false);

  const [feedback, setFeedback] = useState<SubmissionEvaluation | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const savedSessionRef = useRef(false);

  const currentSum = useMemo(() => computeSelectionSum(selection), [selection]);
  const noteCount = useMemo(() => computeSelectionCount(selection), [selection]);
  const remaining = targetAmount - currentSum;
  const optimalPlan = useMemo(() => solveMinimumNotes(targetAmount), [targetAmount]);
  const hintDenom = useMemo(
    () => (hintsEnabled && remaining > 0 ? getNextOptimalDenomination(remaining) : null),
    [hintsEnabled, remaining],
  );

  const endSession = useCallback(
    (finalScore: number, finalRounds: number, finalOptimal: number, finalBestStreak: number) => {
      setPhase('summary');
      soundEngine.victory();
      if (user && finalRounds > 0 && !savedSessionRef.current) {
        savedSessionRef.current = true;
        setSaving(true);
        setSaveError(null);
        void onSaveResult({
          mode: mode === 'sprint' ? 'solo_sprint' : 'solo_streak',
          difficulty,
          score: finalScore,
          roundsCleared: finalRounds,
          optimalRounds: finalOptimal,
          bestStreak: finalBestStreak,
          outcome: 'completed',
        })
          .then(() => setSavedFlag(true))
          .catch((err) => {
            setSaveError(err instanceof Error ? err.message : 'Unable to save score.');
          })
          .finally(() => setSaving(false));
      }
    },
    [difficulty, mode, onSaveResult, user],
  );

  // Sprint countdown
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'sprint') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        if (prev <= 6) {
          soundEngine.countdown();
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode]);

  useEffect(() => {
    if (phase === 'playing' && mode === 'sprint' && timeLeft === 0) {
      endSession(score, roundsCleared, optimalRounds, bestStreak);
    }
  }, [bestStreak, endSession, mode, optimalRounds, phase, roundsCleared, score, timeLeft]);

  const startNewGame = useCallback(() => {
    savedSessionRef.current = false;
    setSavedFlag(false);
    setSaveError(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setRoundsCleared(0);
    setOptimalRounds(0);
    setTimeLeft(SPRINT_SECONDS);
    setTargetAmount(generateChallengeAmount(difficulty));
    setSelection(createEmptySelection());
    setActionStack([]);
    setFeedback(null);
    setRoundStartedAt(Date.now());
    setPhase('playing');
  }, [difficulty]);

  const advanceRound = useCallback(() => {
    setTargetAmount(generateChallengeAmount(difficulty));
    setSelection(createEmptySelection());
    setActionStack([]);
    setFeedback(null);
    setRoundStartedAt(Date.now());
  }, [difficulty]);

  const handleAddNote = useCallback(
    (denom: Denomination) => {
      if (phase !== 'playing' || feedback?.status === 'optimal') return;
      soundEngine.noteAdd(denom);
      setSelection((prev) => ({ ...prev, [denom]: (prev[denom] ?? 0) + 1 }));
      setActionStack((prev) => [...prev, denom]);
      if (feedback?.status === 'mismatch') setFeedback(null);
    },
    [feedback?.status, phase],
  );

  const handleRemoveNote = useCallback(
    (denom: Denomination) => {
      if (phase !== 'playing') return;
      soundEngine.noteRemove();
      setSelection((prev) => ({
        ...prev,
        [denom]: Math.max(0, (prev[denom] ?? 0) - 1),
      }));
      setActionStack((prev) => {
        const idx = [...prev].reverse().findIndex((item) => item === denom);
        if (idx === -1) return prev;
        const removeAt = prev.length - 1 - idx;
        return prev.filter((_, i) => i !== removeAt);
      });
    },
    [phase],
  );

  const handleUndo = useCallback(() => {
    if (phase !== 'playing' || actionStack.length === 0) return;
    const last = actionStack[actionStack.length - 1];
    soundEngine.noteRemove();
    setActionStack((prev) => prev.slice(0, -1));
    setSelection((prev) => ({
      ...prev,
      [last]: Math.max(0, (prev[last] ?? 0) - 1),
    }));
  }, [actionStack, phase]);

  const handleClear = useCallback(() => {
    if (phase !== 'playing') return;
    soundEngine.clear();
    setSelection(createEmptySelection());
    setActionStack([]);
    setFeedback(null);
  }, [phase]);

  const handleAutoFill = useCallback(() => {
    if (phase !== 'playing' || !optimalPlan.valid) return;
    setSelection(breakdownToSelection(optimalPlan.breakdown));
    const expanded: Denomination[] = [];
    for (const item of optimalPlan.breakdown) {
      for (let i = 0; i < Math.min(item.count, 50); i += 1) {
        expanded.push(item.denomination);
      }
    }
    setActionStack(expanded);
    soundEngine.noteAdd(500);
  }, [optimalPlan, phase]);

  const handleSubmit = useCallback(() => {
    if (phase !== 'playing') return;
    const elapsed = Date.now() - roundStartedAt;
    const result = evaluateSelection(targetAmount, selection, elapsed, streak);
    setFeedback(result);

    if (result.status === 'mismatch') {
      soundEngine.error();
      setStreak(0);
      return;
    }

    if (result.status === 'optimal') {
      soundEngine.optimal();
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setScore((s) => s + result.pointsEarned);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setRoundsCleared((r) => r + 1);
      setOptimalRounds((o) => o + 1);
      window.setTimeout(() => {
        setPhase((curr) => {
          if (curr === 'playing') {
            advanceRound();
          }
          return curr;
        });
      }, 650);
      return;
    }

    // Suboptimal
    soundEngine.suboptimal();
    const nextScore = score + result.pointsEarned;
    const nextRounds = roundsCleared + 1;
    setScore(nextScore);
    setRoundsCleared(nextRounds);
    setStreak(0);

    if (mode === 'streak') {
      window.setTimeout(() => {
        endSession(nextScore, nextRounds, optimalRounds, bestStreak);
      }, 950);
    }
  }, [
    advanceRound,
    bestStreak,
    endSession,
    mode,
    optimalRounds,
    phase,
    roundStartedAt,
    roundsCleared,
    score,
    selection,
    streak,
    targetAmount,
  ]);

  // Keyboard shortcuts during active play
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const keyMap: Record<string, Denomination> = {
        '1': 2000,
        '2': 500,
        '3': 200,
        '4': 100,
        '5': 50,
        '6': 20,
        '7': 10,
        '8': 5,
        '9': 2,
        '0': 1,
      };
      if (keyMap[e.key] !== undefined) {
        e.preventDefault();
        handleAddNote(keyMap[e.key]);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAddNote, handleClear, handleSubmit, handleUndo, phase]);

  const activeSelectionRows = useMemo(
    () =>
      DENOMINATIONS.filter((d) => (selection[d] ?? 0) > 0).map((d) => ({
        denomination: d,
        count: selection[d] ?? 0,
        subtotal: d * (selection[d] ?? 0),
      })),
    [selection],
  );

  if (phase === 'ready') {
    return (
      <div className="max-w-4xl mx-auto py-4 sm:py-8 space-y-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-emerald-300">Solo challenge</p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Match each withdrawal with the fewest notes.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Select notes from the tray using clicks, taps, or number keys 1 through 0. Press
                Enter to dispense your stack.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-interactive text-xs font-medium text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {muted ? 'Sound off' : 'Sound on'}
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-slate-400">Mode</p>
              <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-950/60 border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setMode('sprint')}
                  className={`py-3 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                    mode === 'sprint'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  60s Sprint
                </button>
                <button
                  type="button"
                  onClick={() => setMode('streak')}
                  className={`py-3 px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                    mode === 'streak'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Optimal Streak
                </button>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {mode === 'sprint'
                  ? 'Solve as many amounts as possible before the 60-second clock expires.'
                  : 'Untimed precision run — ends on your first non-optimal note count.'}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-slate-400">Difficulty</p>
              <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-950/60 border border-white/[0.08]">
                {(
                  [
                    { id: 'standard', label: 'Standard' },
                    { id: 'vault', label: 'Vault' },
                    { id: 'central', label: 'Central' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDifficulty(item.id)}
                    className={`py-3 px-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[44px] whitespace-nowrap ${
                      difficulty === item.id
                        ? 'bg-white/[0.12] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {difficulty === 'standard'
                  ? 'Target range 15 to 500 — brisk warm-up combinations.'
                  : difficulty === 'vault'
                    ? 'Target range 510 to 7,000 — multi-tier greedy cascades.'
                    : 'Target range 4,250 to 23,000 — high-value reserve math.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/[0.08]">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer select-none min-h-[44px]">
              <input
                type="checkbox"
                checked={hintsEnabled}
                onChange={(e) => setHintsEnabled(e.target.checked)}
                className="w-4 h-4 accent-emerald-400 rounded"
              />
              Highlight next optimal note during play
            </label>

            <button
              type="button"
              onClick={startNewGame}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[48px] whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Game
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const optimalRate =
      roundsCleared > 0 ? Math.round((optimalRounds / roundsCleared) * 100) : 0;

    return (
      <div className="max-w-2xl mx-auto py-6 sm:py-10">
        <div className="glass-panel rounded-3xl p-6 sm:p-10 space-y-7 text-center">
          <div className="space-y-2">
            <p className="text-xs font-medium text-emerald-300">
              {mode === 'sprint' ? 'Sprint complete' : 'Streak ended'} · {difficulty}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tabular-nums">
              {formatCurrency(score)} pts
            </h1>
            <p className="text-sm text-slate-400">
              {user
                ? saving
                  ? 'Saving score to leaderboard...'
                  : savedFlag
                    ? 'Score saved to your profile and global leaderboard.'
                    : saveError
                      ? saveError
                      : 'Sign in to publish future scores.'
                : 'Sign in with Google to save scores to the global leaderboard.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-2 border-t border-white/[0.08]">
            <div className="py-4">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                {roundsCleared}
              </p>
              <p className="text-xs text-slate-400 mt-1">Cleared</p>
            </div>
            <div className="py-4 border-x border-white/[0.08]">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-emerald-300 tabular-nums">
                {optimalRate}%
              </p>
              <p className="text-xs text-slate-400 mt-1">Optimal rate</p>
            </div>
            <div className="py-4">
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-teal-300 tabular-nums">
                {bestStreak}
              </p>
              <p className="text-xs text-slate-400 mt-1">Best streak</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={startNewGame}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[48px] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('ready')}
              className="inline-flex items-center justify-center px-5 py-3 rounded-xl glass-interactive text-sm font-medium text-slate-200 min-h-[48px] whitespace-nowrap cursor-pointer"
            >
              Change Settings
            </button>
            {!user && (
              <button
                type="button"
                onClick={onRequireSignIn}
                className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white/[0.08] border border-white/15 text-sm font-medium text-white hover:bg-white/[0.14] min-h-[48px] whitespace-nowrap cursor-pointer"
              >
                Sign In to Save
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8">
      {/* Compact HUD strip */}
      <div className="glass-surface rounded-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm tabular-nums">
          <div>
            <span className="text-slate-400 text-xs mr-1.5">Score</span>
            <span className="font-mono font-semibold text-white">{formatCurrency(score)}</span>
          </div>
          <span aria-hidden="true" className="text-white/15 hidden sm:inline">|</span>
          <div>
            <span className="text-slate-400 text-xs mr-1.5">Streak</span>
            <span className="font-mono font-semibold text-emerald-300">{streak}</span>
          </div>
          <span aria-hidden="true" className="text-white/15 hidden sm:inline">|</span>
          <div>
            <span className="text-slate-400 text-xs mr-1.5">Cleared</span>
            <span className="font-mono font-semibold text-white">{roundsCleared}</span>
          </div>
          {mode === 'sprint' && (
            <>
              <span aria-hidden="true" className="text-white/15 hidden sm:inline">|</span>
              <div>
                <span className="text-slate-400 text-xs mr-1.5">Clock</span>
                <span
                  className={`font-mono font-semibold ${
                    timeLeft <= 10 ? 'text-amber-300' : 'text-teal-300'
                  }`}
                >
                  {timeLeft}s
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHintsEnabled((h) => !h)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] cursor-pointer whitespace-nowrap ${
              hintsEnabled
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                : 'glass-interactive text-slate-300'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {hintsEnabled ? 'Hint on' : 'Hint'}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Toggle sound"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg glass-interactive text-slate-300 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => endSession(score, roundsCleared, optimalRounds, bestStreak)}
            className="px-3 py-1.5 rounded-lg glass-interactive text-xs font-medium text-slate-300 min-h-[36px] cursor-pointer whitespace-nowrap"
          >
            Finish
          </button>
        </div>
      </div>

      {/* Main Play Workspace */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Target Vault + Banknote Tray */}
        <div className="lg:col-span-8 space-y-5">
          <div className="glass-panel rounded-3xl p-5 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-400">Withdrawal target</p>
                <p className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight text-white tabular-nums mt-1">
                  {formatCurrency(targetAmount)}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4 sm:gap-6 text-left sm:text-right font-mono tabular-nums">
                <div>
                  <p className="font-sans text-[11px] text-slate-400">Your sum</p>
                  <p
                    className={`text-lg sm:text-xl font-semibold ${
                      remaining === 0
                        ? 'text-emerald-300'
                        : remaining < 0
                          ? 'text-rose-300'
                          : 'text-white'
                    }`}
                  >
                    {formatCurrency(currentSum)}
                  </p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-slate-400">Remaining</p>
                  <p
                    className={`text-lg sm:text-xl font-semibold ${
                      remaining === 0
                        ? 'text-emerald-300'
                        : remaining < 0
                          ? 'text-rose-300'
                          : 'text-slate-200'
                    }`}
                  >
                    {remaining < 0 ? `+${formatCurrency(Math.abs(remaining))}` : formatCurrency(remaining)}
                  </p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-slate-400">Notes</p>
                  <p className="text-lg sm:text-xl font-semibold text-white">{noteCount}</p>
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  remaining === 0
                    ? 'bg-emerald-400'
                    : remaining < 0
                      ? 'bg-rose-400'
                      : 'bg-teal-400'
                }`}
                style={{ width: `${Math.min(100, (currentSum / Math.max(targetAmount, 1)) * 100)}%` }}
              />
            </div>

            {/* Tactile Denomination Tray */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
              {DENOMINATIONS.map((denom) => (
                <BanknoteCard
                  key={denom}
                  denomination={denom}
                  count={selection[denom] ?? 0}
                  highlighted={hintDenom === denom}
                  onAdd={handleAddNote}
                  onRemove={handleRemoveNote}
                />
              ))}
            </div>

            {/* Action row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={actionStack.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl glass-interactive text-xs sm:text-sm font-medium text-slate-200 disabled:opacity-40 min-h-[44px] cursor-pointer whitespace-nowrap"
                >
                  <Undo2 className="w-4 h-4" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={noteCount === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl glass-interactive text-xs sm:text-sm font-medium text-slate-200 disabled:opacity-40 min-h-[44px] cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleAutoFill}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl glass-interactive text-xs sm:text-sm font-medium text-teal-200 min-h-[44px] cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  Auto-fill
                </button>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={noteCount === 0}
                className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[48px] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Dispense Cash
              </button>
            </div>
          </div>

          {/* Feedback Panel */}
          {feedback && (
            <div
              className={`rounded-2xl p-5 border animate-note-in ${
                feedback.status === 'optimal'
                  ? 'bg-emerald-950/50 border-emerald-400/35 text-emerald-100'
                  : feedback.status === 'suboptimal'
                    ? 'bg-amber-950/45 border-amber-400/35 text-amber-100'
                    : 'bg-rose-950/45 border-rose-400/35 text-rose-100'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  {feedback.status === 'optimal' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  ) : feedback.status === 'suboptimal' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold">
                      {feedback.status === 'optimal'
                        ? `Optimal dispense · +${feedback.pointsEarned} pts`
                        : feedback.status === 'suboptimal'
                          ? `Valid sum, ${feedback.extraNotes} extra note${feedback.extraNotes > 1 ? 's' : ''}`
                          : `Sum mismatch (${formatCurrency(feedback.submittedAmount)} vs ${formatCurrency(feedback.targetAmount)})`}
                    </p>
                    <p className="text-xs opacity-90 font-mono tabular-nums">
                      {feedback.status === 'optimal'
                        ? `${feedback.submittedNotes} notes matched the minimum greedy breakdown in ${formatTimeMs(Date.now() - roundStartedAt)}.`
                        : feedback.status === 'suboptimal'
                          ? `You used ${feedback.submittedNotes} notes; minimum is ${feedback.optimalNotes}.`
                          : 'Adjust your notes so the total equals the withdrawal target.'}
                    </p>
                  </div>
                </div>

                {feedback.status === 'suboptimal' && mode === 'sprint' && (
                  <button
                    type="button"
                    onClick={advanceRound}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors min-h-[40px] whitespace-nowrap cursor-pointer"
                  >
                    Next Target
                  </button>
                )}
              </div>

              {feedback.status === 'suboptimal' && (
                <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-2 text-xs font-mono tabular-nums">
                  <span className="text-amber-200/80 font-sans mr-1">Optimal:</span>
                  {feedback.optimalBreakdown.map((item) => (
                    <span key={item.denomination} className="text-white">
                      {item.denomination} : {item.count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Active Dispense Tray Breakdown */}
        <aside className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">Selected stack</h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {noteCount} {noteCount === 1 ? 'note' : 'notes'}
            </span>
          </div>

          {activeSelectionRows.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-white/10 rounded-2xl">
              <p className="text-sm text-slate-300">Tray is empty</p>
              <p className="text-xs text-slate-500">
                Tap any denomination card to assemble your withdrawal.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-[340px] overflow-y-auto pr-1">
              {activeSelectionRows.map((row) => (
                <div
                  key={row.denomination}
                  className="py-2.5 flex items-center justify-between text-sm font-mono tabular-nums"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-white font-semibold">{row.denomination}</span>
                    <span className="text-slate-500">×</span>
                    <span className="text-emerald-300">{row.count}</span>
                  </div>
                  <span className="text-slate-300">{formatCurrency(row.subtotal)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-white/[0.08] space-y-2 text-xs text-slate-400">
            <div className="flex justify-between font-mono tabular-nums">
              <span>Output total</span>
              <span className="text-white font-semibold">{formatCurrency(currentSum)}</span>
            </div>
            <div className="flex justify-between font-mono tabular-nums">
              <span>Optimal note count</span>
              <span className="text-slate-200">{hintsEnabled ? optimalPlan.totalNotes : 'Hidden'}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
