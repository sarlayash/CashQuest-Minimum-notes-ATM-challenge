import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FlaskConical,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { solveMinimumNotes } from '../lib/atmLogic';
import { LANGUAGE_SOLUTIONS, TEST_CASES, type TestCaseDefinition } from '../lib/codeSolutions';

export type IdeLang = 'python' | 'c' | 'cpp' | 'javascript' | 'java';

interface IdeCapabilities {
  python: boolean;
  c: boolean;
  cpp: boolean;
  javascript: boolean;
  java: boolean;
}

interface IdeTestResult {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  stderr: string;
  passed: boolean;
  runtimeMs: number;
  exitCode: number | null;
  timedOut: boolean;
}

interface CodeIdePanelProps {
  onAllTestsPassed?: () => void;
}

const DRAFTS_KEY = 'cashquest_ide_drafts_v1';
const LIVE_SERVER_URL = 'https://ais-pre-hmbittwi5woz3ji6fmfue7-252756721792.asia-east1.run.app';

const JS_SOLUTION = `// Read integer withdrawal amount from stdin (variable: input)
const raw = String(input).trim();
const amount = Number.parseInt(raw, 10);

if (!raw || Number.isNaN(amount) || amount <= 0) {
  console.log("Amount should be greater than 0");
} else {
  const denominations = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
  let remaining = amount;
  let totalNotes = 0;

  for (const denom of denominations) {
    const count = Math.floor(remaining / denom);
    if (count > 0) {
      console.log(\`\${denom} : \${count}\`);
      totalNotes += count;
      remaining %= denom;
    }
  }
  console.log(totalNotes);
}`;

const STARTER_TEMPLATES: Record<IdeLang, string> = {
  python: `import sys

def solve(amount: int) -> None:
    if amount <= 0:
        print("Amount should be greater than 0")
        return

    denominations = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]
    total_notes = 0
    # TODO: loop through denominations and print "denom : count"
    # Example:
    for denom in denominations:
        count = amount // denom
        if count > 0:
            print(f"{denom} : {count}")
            total_notes += count
            amount %= denom
    print(total_notes)

raw = sys.stdin.read().strip()
if not raw:
    print("Amount should be greater than 0")
else:
    solve(int(raw))
`,
  c: `#include <stdio.h>

int main(void) {
    int amount;
    if (scanf("%d", &amount) != 1 || amount <= 0) {
        printf("Amount should be greater than 0\\n");
        return 0;
    }

    int denoms[] = {2000, 500, 200, 100, 50, 20, 10, 5, 2, 1};
    int n = 10;
    int totalNotes = 0;

    for (int i = 0; i < n; i++) {
        int count = amount / denoms[i];
        if (count > 0) {
            printf("%d : %d\\n", denoms[i], count);
            totalNotes += count;
            amount %= denoms[i];
        }
    }

    printf("%d\\n", totalNotes);
    return 0;
}
`,
  cpp: `#include <iostream>
#include <array>

int main() {
    long long amount;
    if (!(std::cin >> amount) || amount <= 0) {
        std::cout << "Amount should be greater than 0\\n";
        return 0;
    }

    constexpr std::array<int, 10> denoms = {
        2000, 500, 200, 100, 50, 20, 10, 5, 2, 1
    };
    long long totalNotes = 0;

    for (int d : denoms) {
        long long count = amount / d;
        if (count > 0) {
            std::cout << d << " : " << count << "\\n";
            totalNotes += count;
            amount %= d;
        }
    }

    std::cout << totalNotes << "\\n";
    return 0;
}
`,
  javascript: `// 'input' holds the stdin string. Print output with console.log(...)
const raw = String(input).trim();
const amount = Number.parseInt(raw, 10);

if (!raw || Number.isNaN(amount) || amount <= 0) {
  console.log("Amount should be greater than 0");
} else {
  const denoms = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
  let rem = amount;
  let total = 0;
  for (const d of denoms) {
    const count = Math.floor(rem / d);
    if (count > 0) {
      console.log(d + " : " + count);
      total += count;
      rem %= d;
    }
  }
  console.log(total);
}
`,
  java: `import java.io.*;

public class Solution {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int amount = Integer.parseInt(br.readLine().trim());
        if (amount <= 0) {
            System.out.println("Amount should be greater than 0");
            return;
        }
        int[] denoms = {2000, 500, 200, 100, 50, 20, 10, 5, 2, 1};
        int totalNotes = 0;
        for (int d : denoms) {
            int count = amount / d;
            if (count > 0) {
                System.out.println(d + " : " + count);
                totalNotes += count;
                amount %= d;
            }
        }
        System.out.println(totalNotes);
    }
}
`,
};

const LANG_META: Record<IdeLang, { label: string; fileName: string; ext: string }> = {
  python: { label: 'Python 3', fileName: 'solution.py', ext: 'py' },
  c: { label: 'C (GCC)', fileName: 'solution.c', ext: 'c' },
  cpp: { label: 'C++17 (G++)', fileName: 'solution.cpp', ext: 'cpp' },
  javascript: { label: 'JavaScript', fileName: 'solution.js', ext: 'js' },
  java: { label: 'Java', fileName: 'Solution.java', ext: 'java' },
};

const QUICK_INPUTS = ['2753', '49', '0', '-250', '2888', '1000000'];

function getOfficialSolution(lang: IdeLang): string {
  if (lang === 'javascript') return JS_SOLUTION;
  return LANGUAGE_SOLUTIONS.find((l) => l.id === lang)?.code ?? STARTER_TEMPLATES[lang];
}

function loadDrafts(): Record<IdeLang, string> {
  const defaults: Record<IdeLang, string> = {
    python: STARTER_TEMPLATES.python,
    c: STARTER_TEMPLATES.c,
    cpp: STARTER_TEMPLATES.cpp,
    javascript: STARTER_TEMPLATES.javascript,
    java: STARTER_TEMPLATES.java,
  };
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<IdeLang, string>>;
    return {
      python: typeof parsed.python === 'string' ? parsed.python : defaults.python,
      c: typeof parsed.c === 'string' ? parsed.c : defaults.c,
      cpp: typeof parsed.cpp === 'string' ? parsed.cpp : defaults.cpp,
      javascript: typeof parsed.javascript === 'string' ? parsed.javascript : defaults.javascript,
      java: typeof parsed.java === 'string' ? parsed.java : defaults.java,
    };
  } catch {
    return defaults;
  }
}

function normalizeOut(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

// Local browser fallback for JavaScript when server API is unavailable (e.g., static GitHub Pages)
function runJsInBrowser(code: string, stdin: string): {
  stdout: string;
  stderr: string;
  exitCode: number;
  runtimeMs: number;
} {
  const logs: string[] = [];
  const fakeConsole = {
    log: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    info: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    warn: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    error: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
  };
  const start = performance.now();
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('input', 'console', `"use strict";\n${code}`);
    fn(stdin, fakeConsole);
    return {
      stdout: logs.join('\n'),
      stderr: '',
      exitCode: 0,
      runtimeMs: Math.round((performance.now() - start) * 10) / 10,
    };
  } catch (err) {
    return {
      stdout: logs.join('\n'),
      stderr: err instanceof Error ? err.message : String(err),
      exitCode: 1,
      runtimeMs: Math.round((performance.now() - start) * 10) / 10,
    };
  }
}

export function CodeIdePanel({ onAllTestsPassed }: CodeIdePanelProps) {
  const [lang, setLang] = useState<IdeLang>('python');
  const [drafts, setDrafts] = useState<Record<IdeLang, string>>(() => loadDrafts());
  const [caps, setCaps] = useState<IdeCapabilities | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);
  const [outputTab, setOutputTab] = useState<'console' | 'tests'>('console');
  const [stdinValue, setStdinValue] = useState('2753');
  const [running, setRunning] = useState<'single' | 'tests' | null>(null);
  const [copied, setCopied] = useState(false);

  // Execution results
  const [singleOut, setSingleOut] = useState<{
    stdout: string;
    stderr: string;
    compileError?: string;
    exitCode: number | null;
    runtimeMs: number;
    compileMs?: number;
    timedOut?: boolean;
    engine: string;
  } | null>(null);
  const [testResults, setTestResults] = useState<IdeTestResult[] | null>(null);
  const [testCompileError, setTestCompileError] = useState<string | null>(null);
  const [testTotalMs, setTestTotalMs] = useState<number>(0);
  const [customTestInput, setCustomTestInput] = useState('');
  const [customCases, setCustomCases] = useState<TestCaseDefinition[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const code = drafts[lang];
  const lineCount = useMemo(() => Math.max(12, code.split('\n').length), [code]);
  const allTestCases = useMemo(() => [...TEST_CASES, ...customCases], [customCases]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // ignore storage errors
    }
  }, [drafts]);

  useEffect(() => {
    let active = true;
    fetch('./api/ide/capabilities')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('No IDE API'))))
      .then((data: { ok?: boolean; capabilities?: IdeCapabilities }) => {
        if (!active) return;
        if (data.ok && data.capabilities) {
          setCaps(data.capabilities);
          setServerOnline(true);
        } else {
          setServerOnline(false);
        }
      })
      .catch(() => {
        // Retry absolute root path in case of SPA base mismatch
        fetch('/api/ide/capabilities')
          .then((res) => (res.ok ? res.json() : Promise.reject(new Error('No IDE API'))))
          .then((data: { ok?: boolean; capabilities?: IdeCapabilities }) => {
            if (!active) return;
            if (data.ok && data.capabilities) {
              setCaps(data.capabilities);
              setServerOnline(true);
            } else {
              setServerOnline(false);
            }
          })
          .catch(() => {
            if (active) {
              setServerOnline(false);
              setCaps({ python: false, c: false, cpp: false, javascript: true, java: false });
            }
          });
      });
    return () => {
      active = false;
    };
  }, []);

  const canRunCurrentLang = useMemo(() => {
    if (lang === 'javascript') return true; // server or browser fallback
    if (serverOnline === false) return false;
    if (!caps) return true;
    return caps[lang];
  }, [caps, lang, serverOnline]);

  const setCurrentCode = (next: string) => {
    setDrafts((prev) => ({ ...prev, [lang]: next }));
  };

  const syncScroll = () => {
    if (editorRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = editorRef.current.scrollTop;
    }
  };

  const handleRun = async (mode: 'single' | 'tests') => {
    setErrorBanner(null);
    setOutputTab(mode === 'single' ? 'console' : 'tests');

    if (mode === 'single') {
      setSingleOut(null);
    } else {
      setTestResults(null);
      setTestCompileError(null);
    }

    // Browser JS fallback when backend sandbox isn't reachable (e.g. GitHub Pages)
    if (lang === 'javascript' && serverOnline === false) {
      setRunning(mode);
      if (mode === 'single') {
        const res = runJsInBrowser(code, stdinValue);
        setSingleOut({ ...res, engine: 'Browser JS Sandbox' });
      } else {
        const results: IdeTestResult[] = allTestCases.map((tc) => {
          const r = runJsInBrowser(code, String(tc.input));
          const actual = normalizeOut(r.stdout);
          const expected = normalizeOut(tc.expectedOutput);
          return {
            id: tc.id,
            label: tc.label,
            input: String(tc.input),
            expectedOutput: expected,
            actualOutput: actual,
            stderr: r.stderr,
            passed: r.exitCode === 0 && actual === expected,
            runtimeMs: r.runtimeMs,
            exitCode: r.exitCode,
            timedOut: false,
          };
        });
        setTestResults(results);
        setTestTotalMs(
          Math.round(results.reduce((sum, r) => sum + r.runtimeMs, 0) * 10) / 10,
        );
        if (TEST_CASES.every((tc) => results.find((r) => r.id === tc.id)?.passed)) {
          onAllTestsPassed?.();
        }
      }
      setRunning(null);
      return;
    }

    if (!canRunCurrentLang) {
      setErrorBanner(
        lang === 'java'
          ? 'Java JDK (javac/java) is not installed on this sandbox container. Switch to Python 3, C, C++, or JavaScript to execute live against all 8 test cases.'
          : `${LANG_META[lang].label} requires the live CashQuest compiler server. Open the live server link below or switch to JavaScript for in-browser execution.`,
      );
      return;
    }

    setRunning(mode);
    try {
      const endpoint = '/api/ide/run';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: lang,
          code,
          stdin: stdinValue,
          runTests: mode === 'tests',
          testCases:
            mode === 'tests'
              ? allTestCases.map((tc) => ({
                  id: tc.id,
                  label: tc.label,
                  input: String(tc.input),
                  expectedOutput: tc.expectedOutput,
                }))
              : undefined,
        }),
      });
      const data = await resp.json();
      if (!data.ok) {
        setErrorBanner(data.error || 'Execution failed.');
        return;
      }

      if (mode === 'single') {
        setSingleOut({
          stdout: data.stdout ?? '',
          stderr: data.stderr ?? '',
          compileError: data.compileError,
          exitCode: data.exitCode ?? 0,
          runtimeMs: data.runtimeMs ?? 0,
          compileMs: data.compileMs,
          timedOut: data.timedOut,
          engine: `Live ${LANG_META[lang].label} Server`,
        });
      } else {
        if (data.compileError) {
          setTestCompileError(data.compileError);
        } else {
          const results: IdeTestResult[] = Array.isArray(data.results) ? data.results : [];
          setTestResults(results);
          setTestTotalMs(data.totalRuntimeMs ?? 0);
          if (TEST_CASES.every((tc) => results.find((r) => r.id === tc.id)?.passed)) {
            onAllTestsPassed?.();
          }
        }
      }
    } catch {
      if (lang === 'javascript') {
        setServerOnline(false);
        const res = runJsInBrowser(code, stdinValue);
        setSingleOut({ ...res, engine: 'Browser JS Sandbox' });
      } else {
        setErrorBanner(
          'Unable to reach the compiler server. Switch to JavaScript to run in your browser or open the live CashQuest server.',
        );
      }
    } finally {
      setRunning(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleRun(outputTab === 'tests' ? 'tests' : 'single');
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.slice(0, start)}    ${code.slice(end)}`;
      setCurrentCode(updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = LANG_META[lang].fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddCustomCase = () => {
    const trimmed = customTestInput.trim();
    if (!/^-?\d+$/.test(trimmed)) return;
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num) || num > 1_000_000) return;
    const tc: TestCaseDefinition = {
      id: `ide-custom-${Date.now()}`,
      label: `Custom (${num})`,
      category: num <= 0 ? 'validation' : 'sample',
      input: num,
      expectedOutput: solveMinimumNotes(num).formattedOutput,
      explanation: 'Custom IDE test case.',
    };
    setCustomCases((prev) => [tc, ...prev]);
    setCustomTestInput('');
  };

  const passedCount = testResults ? testResults.filter((r) => r.passed).length : 0;

  return (
    <div className="space-y-5">
      {/* Top IDE Bar */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              CashQuest Built-In Code IDE &amp; Automated Test Judge
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Write, Run &amp; Test Your Solution Live
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Compile and execute real <strong className="text-slate-200">Python 3</strong>,{' '}
              <strong className="text-slate-200">C (GCC)</strong>,{' '}
              <strong className="text-slate-200">C++17 (G++)</strong>, and{' '}
              <strong className="text-slate-200">JavaScript</strong> code against custom stdin or
              all 8 official ATM test cases. Press{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[11px] font-mono text-white">
                Ctrl+Enter
              </kbd>{' '}
              to run.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRun('single')}
              disabled={running !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.1] border border-white/15 text-white font-semibold text-xs sm:text-sm hover:bg-white/[0.16] transition-colors min-h-[42px] disabled:opacity-50 cursor-pointer"
            >
              {running === 'single' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current text-emerald-300" />
              )}
              Run Code
            </button>

            <button
              type="button"
              onClick={() => void handleRun('tests')}
              disabled={running !== null}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-emerald-400 transition-colors min-h-[42px] disabled:opacity-50 cursor-pointer"
            >
              {running === 'tests' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FlaskConical className="w-4 h-4" />
              )}
              Run All Tests ({allTestCases.length})
            </button>
          </div>
        </div>

        {/* Language Tabs + Utility Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
          <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
            {(['python', 'c', 'cpp', 'javascript', 'java'] as const).map((id) => {
              const active = lang === id;
              const live =
                id === 'javascript'
                  ? true
                  : serverOnline === false
                    ? false
                    : caps
                      ? caps[id]
                      : true;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setLang(id);
                    setErrorBanner(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      live ? (active ? 'bg-slate-950' : 'bg-emerald-400') : 'bg-amber-400'
                    }`}
                  />
                  {LANG_META[id].label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setCurrentCode(STARTER_TEMPLATES[lang])}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Starter
            </button>
            <button
              type="button"
              onClick={() => setCurrentCode(getOfficialSolution(lang))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200 hover:bg-sky-500/25 cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              Load Solution
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {LANG_META[lang].fileName}
            </button>
          </div>
        </div>

        {/* Java / Static Host Honest Notice */}
        {(lang === 'java' && caps && !caps.java) || (serverOnline === false && lang !== 'javascript') ? (
          <div className="rounded-2xl p-3.5 bg-amber-950/35 border border-amber-400/35 text-xs text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="inline-flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              {lang === 'java'
                ? 'Java JDK (javac/java) is not installed on this sandbox container — you can edit, copy, and download Solution.java here, or switch to Python 3, C, C++17, or JavaScript to compile and run live.'
                : 'You are on a static mirror (no compiler backend). JavaScript runs directly in your browser here, or open the live CashQuest server for C, C++, and Python compilation.'}
            </span>
            {serverOnline === false && (
              <a
                href={LIVE_SERVER_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-semibold whitespace-nowrap shrink-0 hover:bg-amber-300"
              >
                Live IDE Server <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ) : null}

        {errorBanner && (
          <div className="rounded-2xl p-3.5 bg-rose-950/50 border border-rose-400/35 text-xs sm:text-sm text-rose-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}
      </div>

      {/* Main Split Workspace: Editor + Console/Test Bench */}
      <div className="grid xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Line-Numbered Code Editor */}
        <div className="xl:col-span-7 glass-panel rounded-3xl overflow-hidden flex flex-col min-h-[460px] border border-white/10">
          <div className="px-4 py-2.5 bg-slate-950/90 border-b border-white/[0.08] flex items-center justify-between text-xs font-mono text-slate-400">
            <span className="text-slate-200">{LANG_META[lang].fileName}</span>
            <span>
              {code.split('\n').length} lines · Draft autosaved
            </span>
          </div>

          <div className="relative flex-1 flex bg-[#05080D] overflow-hidden font-mono text-[13px] leading-6">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="select-none py-4 px-3 text-right text-slate-600 bg-slate-950/60 border-r border-white/[0.06] overflow-hidden tabular-nums min-w-[44px]"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <textarea
              ref={editorRef}
              value={code}
              onChange={(e) => setCurrentCode(e.target.value)}
              onScroll={syncScroll}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label={`${LANG_META[lang].label} code editor`}
              className="flex-1 w-full p-4 bg-transparent text-emerald-100 placeholder:text-slate-600 resize-none focus:outline-none overflow-auto whitespace-pre"
            />
          </div>
        </div>

        {/* Right: Output Console & Test Judge */}
        <div className="xl:col-span-5 glass-panel rounded-3xl overflow-hidden flex flex-col min-h-[460px] border border-white/10">
          <div className="px-3 py-2 bg-slate-950/90 border-b border-white/[0.08] flex items-center justify-between gap-2">
            <div className="inline-flex p-0.5 rounded-lg bg-white/[0.05]">
              <button
                type="button"
                onClick={() => setOutputTab('console')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  outputTab === 'console'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Console I/O
              </button>
              <button
                type="button"
                onClick={() => setOutputTab('tests')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                  outputTab === 'tests'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Test Judge
                {testResults && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                      passedCount === testResults.length
                        ? 'bg-slate-950/30 text-current'
                        : 'bg-rose-500/30 text-rose-100'
                    }`}
                  >
                    {passedCount}/{testResults.length}
                  </span>
                )}
              </button>
            </div>
            {singleOut && outputTab === 'console' && (
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {singleOut.runtimeMs} ms
              </span>
            )}
            {testResults && outputTab === 'tests' && (
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {testTotalMs} ms total
              </span>
            )}
          </div>

          {outputTab === 'console' ? (
            <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="ide-stdin" className="text-xs font-medium text-slate-300">
                    Custom Input (stdin)
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {QUICK_INPUTS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setStdinValue(val)}
                        className="px-2 py-0.5 rounded bg-white/[0.06] hover:bg-emerald-500/20 text-[10px] font-mono text-slate-300 hover:text-emerald-200 cursor-pointer"
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  id="ide-stdin"
                  rows={2}
                  value={stdinValue}
                  onChange={(e) => setStdinValue(e.target.value)}
                  placeholder="Enter integer amount, e.g. 2753"
                  className="w-full rounded-xl bg-slate-950/90 border border-white/10 px-3 py-2 font-mono text-sm text-white focus:outline-none focus:border-emerald-400 resize-none"
                />
              </div>

              <div className="flex-1 flex flex-col space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">Output</span>
                  {singleOut && (
                    <span
                      className={`font-mono text-[11px] ${
                        singleOut.compileError || singleOut.exitCode !== 0
                          ? 'text-rose-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {singleOut.engine} · exit {singleOut.exitCode ?? '?'}
                    </span>
                  )}
                </div>

                {!singleOut && !running && (
                  <div className="flex-1 rounded-2xl bg-[#05080D] border border-white/[0.08] p-4 flex items-center justify-center text-center text-xs text-slate-500">
                    Click <strong className="text-slate-300 mx-1">Run Code</strong> or press{' '}
                    <kbd className="mx-1 px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                      Ctrl+Enter
                    </kbd>{' '}
                    to execute your program.
                  </div>
                )}

                {running === 'single' && (
                  <div className="flex-1 rounded-2xl bg-[#05080D] border border-white/[0.08] p-4 flex items-center justify-center gap-2 text-xs text-emerald-300">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Compiling &amp; executing {LANG_META[lang].label}...
                  </div>
                )}

                {singleOut && (
                  <div className="flex-1 rounded-2xl bg-[#05080D] border border-white/[0.08] p-4 font-mono text-xs sm:text-sm space-y-3 overflow-auto">
                    {singleOut.compileError && (
                      <div className="space-y-1">
                        <p className="text-rose-300 font-semibold">Compilation Error:</p>
                        <pre className="text-rose-200 whitespace-pre-wrap break-words">
                          {singleOut.compileError}
                        </pre>
                      </div>
                    )}
                    {!singleOut.compileError && (
                      <>
                        {singleOut.stdout ? (
                          <pre className="text-emerald-200 whitespace-pre-wrap break-words">
                            {singleOut.stdout}
                          </pre>
                        ) : (
                          <p className="text-slate-500 italic">(no stdout output)</p>
                        )}
                        {singleOut.stderr && (
                          <div className="pt-2 border-t border-white/[0.08] space-y-1">
                            <p className="text-rose-300 font-semibold">stderr:</p>
                            <pre className="text-rose-200 whitespace-pre-wrap break-words">
                              {singleOut.stderr}
                            </pre>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 flex-1 flex flex-col gap-3 overflow-y-auto">
              {/* Add custom test case */}
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={customTestInput}
                  onChange={(e) => setCustomTestInput(e.target.value)}
                  placeholder="Add custom amount (e.g. 3888)"
                  className="flex-1 h-9 px-3 rounded-lg bg-slate-950/90 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  onClick={handleAddCustomCase}
                  className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-xs font-medium text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              {running === 'tests' && (
                <div className="flex-1 rounded-2xl bg-[#05080D] border border-white/[0.08] p-6 flex items-center justify-center gap-2 text-xs text-emerald-300">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running {allTestCases.length} test cases against your {LANG_META[lang].label} code...
                </div>
              )}

              {testCompileError && (
                <div className="rounded-2xl bg-rose-950/40 border border-rose-400/35 p-4 font-mono text-xs space-y-1.5">
                  <p className="text-rose-300 font-semibold">Compilation Error:</p>
                  <pre className="text-rose-200 whitespace-pre-wrap break-words">
                    {testCompileError}
                  </pre>
                </div>
              )}

              {!testResults && !testCompileError && running !== 'tests' && (
                <div className="flex-1 rounded-2xl bg-[#05080D] border border-white/[0.08] p-6 flex flex-col items-center justify-center text-center gap-3 text-xs text-slate-400">
                  <FlaskConical className="w-6 h-6 text-emerald-300" />
                  <p>
                    Click <strong className="text-white">Run All Tests</strong> to execute your code
                    against all 8 official CashQuest cases (plus any custom cases you add).
                  </p>
                </div>
              )}

              {testResults && (
                <div className="space-y-2.5">
                  <div
                    className={`rounded-xl p-3 border text-xs font-semibold flex items-center justify-between ${
                      passedCount === testResults.length
                        ? 'bg-emerald-950/40 border-emerald-400/40 text-emerald-200'
                        : 'bg-amber-950/35 border-amber-400/35 text-amber-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {passedCount === testResults.length ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-300" />
                      )}
                      {passedCount === testResults.length
                        ? `Accepted — ${passedCount}/${testResults.length} test cases passed!`
                        : `${passedCount}/${testResults.length} passed — inspect failing cases below`}
                    </span>
                  </div>

                  {testResults.map((res) => (
                    <div
                      key={res.id}
                      className={`rounded-xl border p-3 text-xs space-y-2 ${
                        res.passed
                          ? 'bg-emerald-950/15 border-emerald-400/25'
                          : 'bg-rose-950/20 border-rose-400/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                          {res.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                          )}
                          {res.label}
                          <span className="font-mono text-[11px] font-normal text-slate-400">
                            in={res.input}
                          </span>
                        </span>
                        <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                          <span>{res.runtimeMs}ms</span>
                          {res.id.startsWith('ide-custom-') && (
                            <button
                              type="button"
                              onClick={() =>
                                setCustomCases((prev) => prev.filter((c) => c.id !== res.id))
                              }
                              className="text-slate-500 hover:text-rose-300 cursor-pointer"
                              aria-label="Remove custom test case"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {!res.passed && (
                        <div className="grid sm:grid-cols-2 gap-2 font-mono text-[11px]">
                          <div className="rounded-lg bg-slate-950/75 p-2 border border-white/[0.06]">
                            <p className="text-[10px] text-slate-400 mb-1">Expected</p>
                            <pre className="text-emerald-200 whitespace-pre-wrap break-words">
                              {res.expectedOutput}
                            </pre>
                          </div>
                          <div className="rounded-lg bg-slate-950/75 p-2 border border-rose-400/20">
                            <p className="text-[10px] text-rose-300 mb-1">Your Output</p>
                            <pre className="text-rose-200 whitespace-pre-wrap break-words">
                              {res.stderr || res.actualOutput || '(empty)'}
                            </pre>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
