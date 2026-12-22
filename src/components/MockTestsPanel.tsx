import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { MOCK_TESTS, type MockTest } from '../lib/greedyAcademyData';
import type { MockScoreEntry } from '../lib/progression';

const STORAGE_KEY = 'cashquest_mock_scores_v1';

type SavedMockScores = Record<string, MockScoreEntry>;

interface MockTestsPanelProps {
  mockScores?: SavedMockScores;
  onMockScoreUpdate?: (testId: string, correct: number, total: number) => void;
}

function loadScores(): SavedMockScores {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedMockScores) : {};
  } catch {
    return {};
  }
}

export function MockTestsPanel({ mockScores, onMockScoreUpdate }: MockTestsPanelProps) {
  const [localScores, setLocalScores] = useState<SavedMockScores>(() => mockScores ?? loadScores());
  const scores = mockScores ?? localScores;
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (onMockScoreUpdate) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localScores));
    } catch {
      // ignore storage errors
    }
  }, [localScores, onMockScoreUpdate]);

  const startTest = (test: MockTest) => {
    setActiveTest(test);
    setQIndex(0);
    setAnswers({});
    setSubmitted(false);
  };

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmit = () => {
    if (!activeTest) return;
    let correct = 0;
    for (const q of activeTest.questions) {
      if (answers[q.id] === q.correctIndex) correct += 1;
    }
    setSubmitted(true);
    if (onMockScoreUpdate) {
      onMockScoreUpdate(activeTest.id, correct, activeTest.questions.length);
    } else {
      setLocalScores((prev) => {
        const existing = prev[activeTest.id];
        return {
          ...prev,
          [activeTest.id]: {
            best: Math.max(existing?.best ?? 0, correct),
            total: activeTest.questions.length,
            attempts: (existing?.attempts ?? 0) + 1,
          },
        };
      });
    }
  };

  // List of all 5 mock tests
  if (!activeTest) {
    const totalBest = MOCK_TESTS.reduce((sum, t) => sum + (scores[t.id]?.best ?? 0), 0);
    return (
      <div className="space-y-5">
        <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-emerald-300">
              5 mock tests · 10 MCQs each · 50 total questions
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Mock Test Series
            </h2>
            <p className="text-sm text-slate-400">
              Assess your mastery across greedy algorithms, DP contrasts, edge cases, ATM system
              architecture, and real-world financial security. Best scores save automatically.
            </p>
          </div>
          <div className="font-mono tabular-nums text-left sm:text-right">
            <p className="text-2xl font-semibold text-emerald-300">{totalBest} / 50</p>
            <p className="text-xs text-slate-400">Combined best score</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {MOCK_TESTS.map((test) => {
            const record = scores[test.id];
            const pct = record ? Math.round((record.best / test.questions.length) * 100) : 0;
            return (
              <div
                key={test.id}
                className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-5 border border-white/[0.08] hover:border-emerald-400/35 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-300 font-semibold">Mock Test {test.number}</span>
                    <span className="text-slate-400">
                      {test.questions.length} MCQs · ~{test.durationMin}m
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white leading-snug">
                    {test.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{test.subtitle}</p>
                </div>

                <div className="space-y-3">
                  {record && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-slate-400">Best ({record.attempts} run{record.attempts === 1 ? '' : 's'})</span>
                        <span className={pct >= 80 ? 'text-emerald-300' : 'text-amber-300'}>
                          {record.best}/{record.total} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full transition-all ${pct >= 80 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => startTest(test)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition-colors min-h-[42px] cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    {record ? 'Retake Test' : 'Start Test'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Results & detailed review view
  if (submitted) {
    const correctCount = activeTest.questions.filter((q) => answers[q.id] === q.correctIndex).length;
    const pct = Math.round((correctCount / activeTest.questions.length) * 100);
    return (
      <div className="space-y-5">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border border-emerald-400/30">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <p className="font-mono text-xs text-emerald-300">
                Mock Test {activeTest.number} Completed
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {correctCount} / {activeTest.questions.length} ({pct}%)
              </h2>
              <p className="text-xs text-slate-400">
                {pct >= 80
                  ? 'Excellent mastery! You are ready for interviews and live duels.'
                  : pct >= 50
                    ? 'Solid progress — review the highlighted explanations below.'
                    : 'Good warm-up! Check every explanation and try again.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => startTest(activeTest)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl glass-interactive text-xs font-medium text-white min-h-[42px] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 min-h-[42px] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              All 5 Tests
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {activeTest.questions.map((q, idx) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctIndex;
            return (
              <div
                key={q.id}
                className={`glass-panel rounded-2xl p-5 border space-y-2.5 ${
                  isCorrect ? 'border-emerald-400/35' : 'border-rose-400/35'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-sm sm:text-base font-semibold text-white">
                    {idx + 1}. {q.prompt}
                  </p>
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-300 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-300">
                  Your answer:{' '}
                  <span className={isCorrect ? 'text-emerald-300 font-medium' : 'text-rose-300 font-medium'}>
                    {picked !== undefined ? q.options[picked] : 'Not answered'}
                  </span>
                  {!isCorrect && (
                    <>
                      {' · '}Correct:{' '}
                      <span className="text-emerald-300 font-medium">
                        {q.options[q.correctIndex]}
                      </span>
                    </>
                  )}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-white/[0.07]">
                  {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Active MCQ quiz screen
  const question = activeTest.questions[qIndex];
  const answeredCount = activeTest.questions.filter((q) => answers[q.id] !== undefined).length;
  const selectedIdx = answers[question.id];

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-xs text-emerald-300">
            Mock Test {activeTest.number}: {activeTest.title}
          </p>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            Question {qIndex + 1} of {activeTest.questions.length} · {answeredCount}/10 answered
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTest(null)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-interactive text-xs text-slate-300 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Exit
        </button>
      </div>

      {/* Question jump pills */}
      <div className="flex flex-wrap gap-1.5">
        {activeTest.questions.map((q, idx) => {
          const isCurrent = idx === qIndex;
          const isAnswered = answers[q.id] !== undefined;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setQIndex(idx)}
              className={`w-9 h-9 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-emerald-500 text-slate-950'
                  : isAnswered
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                    : 'bg-white/[0.04] text-slate-400 border border-white/[0.08]'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        <h3 className="font-display text-lg sm:text-xl font-semibold text-white leading-snug">
          {qIndex + 1}. {question.prompt}
        </h3>

        <div className="grid gap-2.5">
          {question.options.map((opt, idx) => {
            const active = selectedIdx === idx;
            const letter = ['A', 'B', 'C', 'D'][idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectOption(question.id, idx)}
                className={`w-full text-left px-4 py-3.5 rounded-2xl border transition-all flex items-center gap-3.5 min-h-[52px] cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : 'bg-slate-950/60 border-white/10 text-slate-200 hover:border-white/25'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                    active ? 'bg-emerald-400 text-slate-950' : 'bg-white/[0.07] text-slate-300'
                  }`}
                >
                  {letter}
                </span>
                <span className="text-sm leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
        <button
          type="button"
          disabled={qIndex === 0}
          onClick={() => setQIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl glass-interactive text-xs font-medium text-white min-h-[42px] disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Previous
        </button>

        {qIndex < activeTest.questions.length - 1 ? (
          <button
            type="button"
            onClick={() => setQIndex((i) => Math.min(activeTest.questions.length - 1, i + 1))}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 min-h-[42px] cursor-pointer"
          >
            Next Question
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 min-h-[42px] cursor-pointer"
          >
            Submit Test ({answeredCount}/10)
          </button>
        )}
      </div>
    </div>
  );
}
