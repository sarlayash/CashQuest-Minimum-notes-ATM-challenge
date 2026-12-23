import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Copy,
  CreditCard,
  Film,
  FlaskConical,
  Link2,
  MessageSquareText,
  Play,
  Plus,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import {
  DENOMINATION_STYLES,
  formatCurrency,
  solveMinimumNotes,
} from '../lib/atmLogic';
import {
  LANGUAGE_SOLUTIONS,
  PROBLEM_STATEMENT,
  TEST_CASES,
  type CodeLanguage,
  type TestCaseDefinition,
} from '../lib/codeSolutions';
import type {
  CompletionGateStatus,
  MockScoreEntry,
  RequiredSectionId,
} from '../lib/progression';
import { AtmJourneyVideo } from './AtmJourneyVideo';
import { CodeIdePanel } from './CodeIdePanel';
import { GreedyLibraryPanel } from './GreedyLibraryPanel';
import { InterviewPrepPanel } from './InterviewPrepPanel';
import { MockTestsPanel } from './MockTestsPanel';
import { RealAtmSimulator } from './RealAtmSimulator';
import { SecurityAwarenessHub } from './SecurityAwarenessHub';
import noteTextureImg from '../assets/images/note_texture_abstract_1797945958172.jpg';

export type LabTab =
  | 'simulator'
  | 'cartoon'
  | 'problem'
  | 'solutions'
  | 'ide'
  | 'tests'
  | 'dispenser'
  | 'greedy'
  | 'interviews'
  | 'mocktests'
  | 'security';

interface DispenserLabProps {
  initialTab?: LabTab;
  completionGate: CompletionGateStatus;
  mockScores: Record<string, MockScoreEntry>;
  onToggleSectionComplete: (sectionId: RequiredSectionId, completed?: boolean) => void;
  onMockScoreUpdate: (testId: string, correct: number, total: number) => void;
  onLanguageViewed: (lang: CodeLanguage) => void;
  onAllTestsPassed: () => void;
}

const SAMPLES = [
  { label: 'Sample 0', value: '2753', note: '6 notes' },
  { label: 'Sample 1', value: '49', note: '5 notes' },
  { label: 'Sample 2', value: '0', note: 'Validation check' },
  { label: 'Max Edge', value: '1000000', note: '500 notes' },
];

const TEXTURE_IMG = noteTextureImg;

export function DispenserLab({
  initialTab = 'problem',
  completionGate,
  mockScores,
  onToggleSectionComplete,
  onMockScoreUpdate,
  onLanguageViewed,
  onAllTestsPassed,
}: DispenserLabProps) {
  const [activeTab, setActiveTab] = useState<LabTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [inputValue, setInputValue] = useState('2753');
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [codeLang, setCodeLang] = useState<CodeLanguage>('java');
  const [copiedCode, setCopiedCode] = useState(false);

  // Test cases state
  const [testResults, setTestResults] = useState<
    Record<string, { passed: boolean; actual: string; totalNotes: number }>
  >({});
  const [customInput, setCustomInput] = useState('');
  const [customCases, setCustomCases] = useState<TestCaseDefinition[]>([]);

  const parsedAmount = useMemo(() => {
    const trimmed = inputValue.trim();
    if (trimmed === '' || !/^-?\d+$/.test(trimmed)) return NaN;
    return Number(trimmed);
  }, [inputValue]);

  const result = useMemo(() => solveMinimumNotes(parsedAmount), [parsedAmount]);
  const currentLang = LANGUAGE_SOLUTIONS.find((l) => l.id === codeLang) ?? LANGUAGE_SOLUTIONS[2];

  const handleSelectLang = (lang: CodeLanguage) => {
    setCodeLang(lang);
    onLanguageViewed(lang);
  };

  const handleCopyOutput = async () => {
    try {
      await navigator.clipboard.writeText(result.formattedOutput);
      setCopiedOutput(true);
      window.setTimeout(() => setCopiedOutput(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentLang.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const runSingleTest = (tc: TestCaseDefinition) => {
    const res = solveMinimumNotes(tc.input);
    const actual = res.formattedOutput;
    const passed = actual === tc.expectedOutput;
    setTestResults((prev) => ({
      ...prev,
      [tc.id]: { passed, actual, totalNotes: res.totalNotes },
    }));
  };

  const runAllTests = () => {
    const all = [...TEST_CASES, ...customCases];
    const next: Record<string, { passed: boolean; actual: string; totalNotes: number }> = {};
    let allCorePassed = true;
    for (const tc of all) {
      const res = solveMinimumNotes(tc.input);
      const passed = res.formattedOutput === tc.expectedOutput;
      next[tc.id] = { passed, actual: res.formattedOutput, totalNotes: res.totalNotes };
      if (tc.category !== 'stress' || tc.id === 'all-notes' || tc.id === 'near-limit') {
        if (!passed) allCorePassed = false;
      }
    }
    setTestResults(next);
    if (allCorePassed && TEST_CASES.every((tc) => next[tc.id]?.passed)) {
      onAllTestsPassed();
    }
  };

  const handleAddCustomTest = () => {
    const trimmed = customInput.trim();
    if (!/^-?\d+$/.test(trimmed)) return;
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num) || num > 1_000_000) return;
    const expected = solveMinimumNotes(num).formattedOutput;
    const id = `custom-${Date.now()}`;
    const tc: TestCaseDefinition = {
      id,
      label: `Custom (${num})`,
      category: num <= 0 ? 'validation' : 'sample',
      input: num,
      expectedOutput: expected,
      explanation: 'User-added verification case.',
    };
    setCustomCases((prev) => [tc, ...prev]);
    setCustomInput('');
    runSingleTest(tc);
  };

  const allCases = [...TEST_CASES, ...customCases];
  const passedCount = allCases.filter((tc) => testResults[tc.id]?.passed).length;

  return (
    <div className="space-y-6 pb-10">
      {/* Header + Sub-tabs */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-sky-300">
              Problem, code solutions & ATM lab · Powered by Kapil
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {PROBLEM_STATEMENT.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Master the full journey — from the real ATM simulator, animated cartoon withdrawal
              video, and financial security hub to C/C++/Java/Python code, LeetCode/HackerRank/GFG
              hints, interview questions, and 5 MCQ mock tests.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-emerald-300">
              Credential Progress: {completionGate.completedCount}/{completionGate.totalRequired}{' '}
              required completed
            </span>
            <span className="text-slate-400">
              LeetCode / HackerRank / GFG links are optional practice (excluded)
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
              style={{
                width: `${Math.round(
                  (completionGate.completedCount / completionGate.totalRequired) * 100,
                )}%`,
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-950/65 border border-white/[0.08]">
          {(
            [
              { id: 'simulator', label: 'ATM Simulator', Icon: CreditCard },
              { id: 'cartoon', label: 'Cartoon Video', Icon: Film },
              { id: 'problem', label: 'Problem', Icon: BookOpen },
              { id: 'solutions', label: 'Code (4 Langs)', Icon: Code2 },
              { id: 'ide', label: 'Code IDE', Icon: Terminal },
              { id: 'tests', label: 'Test Cases', Icon: FlaskConical },
              { id: 'dispenser', label: 'Calculator', Icon: Calculator },
              { id: 'greedy', label: 'Greedy Links (Opt)', Icon: Link2 },
              { id: 'interviews', label: 'Interviews', Icon: MessageSquareText },
              { id: 'mocktests', label: '5 Mock Tests', Icon: ClipboardCheck },
              { id: 'security', label: 'Security Hub', Icon: ShieldCheck },
            ] as const
          ).map(({ id, label, Icon }) => {
            const isSectionDone =
              id === 'mocktests'
                ? completionGate.mocks.every((m) => m.completed)
                : id === 'greedy' || id === 'ide'
                  ? false
                  : Boolean(completionGate.sections.find((s) => s.id === id)?.completed);
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors min-h-[38px] whitespace-nowrap cursor-pointer ${
                  activeTab === id
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {label}
                {isSectionDone && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      activeTab === id ? 'text-slate-950' : 'text-emerald-300'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* NEW WORLD-CLASS MODULES */}
      {activeTab === 'simulator' && <RealAtmSimulator />}
      {activeTab === 'cartoon' && <AtmJourneyVideo />}
      {activeTab === 'greedy' && <GreedyLibraryPanel />}
      {activeTab === 'interviews' && <InterviewPrepPanel />}
      {activeTab === 'mocktests' && (
        <MockTestsPanel mockScores={mockScores} onMockScoreUpdate={onMockScoreUpdate} />
      )}
      {activeTab === 'security' && <SecurityAwarenessHub />}
      {activeTab === 'ide' && <CodeIdePanel onAllTestsPassed={onAllTestsPassed} />}

      {/* TAB 1: Real Problem Statement */}
      {activeTab === 'problem' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-emerald-300">{PROBLEM_STATEMENT.difficulty}</p>
              <h2 className="font-display text-2xl font-semibold text-white">Problem statement</h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
                {PROBLEM_STATEMENT.summary}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">Available denominations (unlimited supply)</p>
              <div className="flex flex-wrap items-center gap-2 font-mono text-sm text-white tabular-nums">
                {PROBLEM_STATEMENT.denominations.map((d, idx) => (
                  <span key={d} className="inline-flex items-center gap-2">
                    <span className="glass-subtle px-3 py-1.5 rounded-lg">{d}</span>
                    {idx < PROBLEM_STATEMENT.denominations.length - 1 && (
                      <span aria-hidden="true" className="text-slate-600">·</span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4 pt-2 border-t border-white/[0.08]">
              <div className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">Input format</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {PROBLEM_STATEMENT.inputFormat}
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">Constraints</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {PROBLEM_STATEMENT.constraints}
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">Output format</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {PROBLEM_STATEMENT.outputFormat}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400 pt-2 border-t border-white/[0.08] font-mono">
              <span>Time: {PROBLEM_STATEMENT.timeComplexity}</span>
              <span>Space: {PROBLEM_STATEMENT.spaceComplexity}</span>
            </div>
          </div>

          {/* Sample Inputs & Outputs */}
          <div className="grid lg:grid-cols-3 gap-4">
            {PROBLEM_STATEMENT.samples.map((sample) => (
              <div key={sample.index} className="glass-panel rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-white">
                    Sample {sample.index}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setInputValue(sample.input);
                      setActiveTab('dispenser');
                    }}
                    className="text-xs font-medium text-emerald-300 hover:text-emerald-200 cursor-pointer"
                  >
                    Try in lab
                  </button>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-slate-400">Input</p>
                  <pre className="rounded-xl p-3 bg-slate-950/85 border border-white/[0.08] font-mono text-sm text-white tabular-nums">
                    {sample.input}
                  </pre>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-slate-400">Output</p>
                  <pre className="rounded-xl p-3 bg-slate-950/85 border border-white/[0.08] font-mono text-xs sm:text-sm text-emerald-200 tabular-nums whitespace-pre-wrap">
                    {sample.output}
                  </pre>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{sample.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Full Code Solutions in C, C++, Java, Python */}
      {activeTab === 'solutions' && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-950/75 border border-white/[0.08] w-fit">
              {LANGUAGE_SOLUTIONS.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => handleSelectLang(lang.id)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors min-h-[38px] cursor-pointer whitespace-nowrap ${
                    codeLang === lang.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                {currentLang.fileName} · {currentLang.complexity}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl glass-interactive text-xs font-medium text-white min-h-[38px] cursor-pointer whitespace-nowrap"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copied' : 'Copy Solution'}
              </button>
            </div>
          </div>

          <pre className="rounded-2xl p-5 sm:p-6 bg-slate-950/90 border border-white/[0.08] font-mono text-xs sm:text-[13px] leading-relaxed text-slate-200 overflow-x-auto">
            {currentLang.code}
          </pre>

          <p className="text-xs text-slate-400">
            View all 4 languages (C, C++, Java, Python) to unlock the Polyglot Engineer badge and
            +100 XP.
          </p>
        </div>
      )}

      {/* TAB 3: Interactive Test Cases */}
      {activeTab === 'tests' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-white">
                Interactive test suite
              </h2>
              <p className="text-sm text-slate-400 tabular-nums">
                {Object.keys(testResults).length > 0
                  ? `${passedCount}/${allCases.length} test cases passed`
                  : `${allCases.length} sample, validation, boundary, and stress test cases ready`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                inputMode="numeric"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Custom amount"
                className="w-40 h-11 px-3.5 rounded-xl bg-slate-950/80 border border-white/15 font-mono text-sm text-white tabular-nums focus:outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={handleAddCustomTest}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl glass-interactive text-xs sm:text-sm font-medium text-white min-h-[44px] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add & Run
              </button>
              <button
                type="button"
                onClick={runAllTests}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-emerald-400 transition-colors min-h-[44px] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Run All Tests
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {allCases.map((tc) => {
              const res = testResults[tc.id];
              return (
                <div
                  key={tc.id}
                  className={`glass-panel rounded-2xl p-5 space-y-3 border ${
                    res
                      ? res.passed
                        ? 'border-emerald-400/35'
                        : 'border-rose-400/35'
                      : 'border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-base font-semibold text-white">{tc.label}</p>
                      <p className="text-xs text-slate-400 capitalize">
                        {tc.category} · Input{' '}
                        <span className="font-mono text-slate-200 tabular-nums">{tc.input}</span>
                      </p>
                    </div>
                    {res ? (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                          res.passed ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {res.passed ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        {res.passed ? 'Pass' : 'Fail'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => runSingleTest(tc)}
                        className="px-3 py-1.5 rounded-lg glass-interactive text-xs font-medium text-slate-200 cursor-pointer"
                      >
                        Run
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{tc.explanation}</p>

                  <pre className="rounded-xl p-3 bg-slate-950/85 border border-white/[0.07] font-mono text-xs text-emerald-200 tabular-nums whitespace-pre-wrap">
                    {res ? res.actual : tc.expectedOutput}
                  </pre>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Live Interactive Dispenser & Greedy Trace */}
      {activeTab === 'dispenser' && (
        <div className="space-y-5">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="space-y-1.5 max-w-xl">
                <h2 className="font-display text-2xl font-semibold text-white">
                  Live withdrawal calculator
                </h2>
                <p className="text-sm text-slate-400">
                  Test any integer from 1 to 1,000,000 and see the exact console output and division
                  trace.
                </p>
              </div>
              <div className="w-full lg:w-72 space-y-1.5">
                <label htmlFor="atm-amount-input" className="block text-xs text-slate-400">
                  Withdrawal amount
                </label>
                <input
                  id="atm-amount-input"
                  type="text"
                  inputMode="numeric"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="e.g. 2753"
                  className="w-full h-12 px-4 rounded-xl bg-slate-950/80 border border-white/15 text-white font-mono text-lg tabular-nums focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 mr-1">Samples:</span>
              {SAMPLES.map((sample) => (
                <button
                  key={sample.value}
                  type="button"
                  onClick={() => setInputValue(sample.value)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors min-h-[38px] whitespace-nowrap cursor-pointer ${
                    inputValue.trim() === sample.value
                      ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                      : 'glass-interactive text-slate-300'
                  }`}
                >
                  <span className="font-mono font-semibold mr-1.5">{sample.value}</span>
                  <span className="text-slate-400">{sample.note}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-white">Console output</h3>
                  <button
                    type="button"
                    onClick={handleCopyOutput}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-interactive text-xs font-medium text-slate-200 min-h-[36px] cursor-pointer"
                  >
                    {copiedOutput ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedOutput ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre
                  className={`rounded-2xl p-5 font-mono text-sm sm:text-base leading-relaxed tabular-nums border overflow-x-auto ${
                    result.valid
                      ? 'bg-slate-950/90 border-white/[0.08] text-emerald-200'
                      : 'bg-rose-950/40 border-rose-400/30 text-rose-200'
                  }`}
                >
                  {result.formattedOutput}
                </pre>
              </div>
              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                <span>Input: {Number.isFinite(parsedAmount) ? formatCurrency(parsedAmount) : 'Invalid'}</span>
                <span className="text-white font-semibold">
                  {result.valid ? `Total = ${result.totalNotes} notes` : 'Validation error'}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-5 relative overflow-hidden">
              <img
                src={TEXTURE_IMG}
                alt="Engraved currency security pattern"
                referrerPolicy="no-referrer"
                className="absolute right-0 top-0 w-72 h-full object-cover opacity-[0.06] pointer-events-none"
              />
              <div className="relative space-y-4">
                <h3 className="font-display text-lg font-semibold text-white">Visual note stack</h3>
                {!result.valid ? (
                  <div className="py-12 text-center space-y-2 rounded-2xl border border-dashed border-rose-400/25 bg-rose-950/20">
                    <p className="font-display text-lg font-semibold text-rose-200">
                      {result.error ?? 'Amount should be greater than 0'}
                    </p>
                    <p className="text-xs text-slate-400">
                      Please provide a positive integer between 1 and 1,000,000.
                    </p>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {result.breakdown.map((item) => {
                      const style = DENOMINATION_STYLES[item.denomination];
                      return (
                        <div
                          key={item.denomination}
                          className={`rounded-2xl p-4 bg-gradient-to-br ${style.surfaceClass} border ${style.borderClass} flex items-center justify-between gap-3`}
                        >
                          <div>
                            <p className={`font-mono text-xl font-semibold tabular-nums ${style.accentText}`}>
                              {item.denomination}
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                              Subtotal {formatCurrency(item.subtotal)}
                            </p>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="text-lg font-semibold text-white">×{item.count}</p>
                            <p className="text-[11px] text-slate-400">
                              {item.count === 1 ? 'note' : 'notes'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {result.valid && (
            <div className="glass-panel rounded-3xl p-6 space-y-4 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-white">Greedy execution trace</h3>
                <p className="text-xs text-slate-400 font-mono">
                  count = floor(amount / d) · amount = amount % d
                </p>
              </div>
              <table className="w-full text-sm text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-slate-400 font-medium">
                    <th className="py-2.5 pr-4">Step</th>
                    <th className="py-2.5 px-4">Denomination</th>
                    <th className="py-2.5 px-4">Before</th>
                    <th className="py-2.5 px-4">Count</th>
                    <th className="py-2.5 px-4">Remainder</th>
                    <th className="py-2.5 pl-4 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] font-mono tabular-nums">
                  {result.breakdown.map((step, index) => (
                    <tr key={step.denomination} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 text-slate-400">{index + 1}</td>
                      <td className="py-3 px-4 text-white font-semibold">{step.denomination}</td>
                      <td className="py-3 px-4 text-slate-300">{formatCurrency(step.beforeAmount)}</td>
                      <td className="py-3 px-4 text-emerald-300 font-semibold">{step.count}</td>
                      <td className="py-3 px-4 text-slate-300">{formatCurrency(step.afterAmount)}</td>
                      <td className="py-3 pl-4 text-right text-slate-200">
                        {formatCurrency(step.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Mark Section Complete Footer (shown on all 8 required Learn sections; practice links, IDE & mock tests excluded) */}
      {activeTab !== 'greedy' && activeTab !== 'mocktests' && activeTab !== 'ide' && (() => {
        const meta = completionGate.sections.find((s) => s.id === activeTab);
        if (!meta) return null;
        return (
          <div className="glass-surface rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-emerald-400/20">
            <div className="space-y-0.5">
              <p className="text-xs font-mono text-emerald-300 uppercase tracking-wide">
                Required for Badges, Certificate &amp; LOR
              </p>
              <p className="text-sm text-white font-medium">
                {meta.completed
                  ? `${meta.label} is marked complete!`
                  : `Finished exploring ${meta.label}? Mark it complete to unlock your credentials.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleSectionComplete(meta.id, !meta.completed)}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm min-h-[42px] whitespace-nowrap cursor-pointer transition-colors ${
                meta.completed
                  ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/30'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {meta.completed ? 'Completed ✓' : 'Mark as Complete'}
            </button>
          </div>
        );
      })()}
    </div>
  );
}
