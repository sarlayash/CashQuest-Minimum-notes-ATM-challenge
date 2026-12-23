export type IdeLang = 'python' | 'c' | 'cpp' | 'javascript' | 'java';

export interface RemoteRunResult {
  stdout: string;
  stderr: string;
  compileError?: string;
  exitCode: number | null;
  runtimeMs: number;
  timedOut: boolean;
}

export interface BatchTestCase {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
}

export interface BatchTestResult {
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

export interface BatchRunResponse {
  compileError?: string;
  totalRuntimeMs: number;
  results: BatchTestResult[];
}

const WANDBOX_ENDPOINT = 'https://wandbox.org/api/compile.json';
const CASE_MARKER_PREFIX = '<<<CQ_CASE_';
const CASE_MARKER_END = '<<<CQ_END>>>';

export const WANDBOX_COMPILERS: Record<IdeLang, { compiler: string; options?: string }> = {
  python: { compiler: 'cpython-3.13.18' },
  c: { compiler: 'gcc-13.2.0-c', options: 'c11,warning' },
  cpp: { compiler: 'gcc-13.2.0', options: 'c++17,warning' },
  javascript: { compiler: 'nodejs-20.17.0' },
  java: { compiler: 'openjdk-jdk-21+35' },
};

export function normalizeIdeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

export function prepareCodeForWandbox(language: IdeLang, code: string): string {
  if (language === 'java') {
    // Wandbox saves Java source as prog.java, so drop `public` from the top-level class declaration
    return code.replace(/\bpublic\s+(class|interface|enum|record)\s+([A-Za-z_]\w*)/, '$1 $2');
  }
  return code;
}

export async function runOnWandbox(
  language: IdeLang,
  code: string,
  stdin: string,
  timeoutMs = 20_000,
): Promise<RemoteRunResult> {
  const cfg = WANDBOX_COMPILERS[language];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const res = await fetch(WANDBOX_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler: cfg.compiler,
        ...(cfg.options ? { options: cfg.options } : {}),
        code: prepareCodeForWandbox(language, code),
        stdin: stdin.endsWith('\n') ? stdin : `${stdin}\n`,
      }),
      signal: controller.signal,
    });

    const elapsed =
      Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start) * 10) / 10;

    if (!res.ok) {
      throw new Error(
        res.status === 429
          ? 'Compiler is briefly busy (rate limit). Wait 2 seconds and click Run again.'
          : `Compiler service returned HTTP ${res.status}.`,
      );
    }

    const data = (await res.json()) as {
      status?: string;
      signal?: string;
      compiler_error?: string;
      program_output?: string;
      program_error?: string;
    };

    const compileErr = (data.compiler_error ?? '').trim();
    const exitCode = data.status !== undefined && data.status !== '' ? Number(data.status) : 0;

    if (compileErr && !data.program_output && !data.program_error) {
      return {
        stdout: '',
        stderr: '',
        compileError: compileErr,
        exitCode: Number.isFinite(exitCode) ? exitCode : 1,
        runtimeMs: elapsed,
        timedOut: false,
      };
    }

    return {
      stdout: (data.program_output ?? '').replace(/\r\n/g, '\n'),
      stderr: (data.program_error ?? '').trim(),
      exitCode: Number.isFinite(exitCode) ? exitCode : 0,
      runtimeMs: elapsed,
      timedOut: Boolean(data.signal && data.signal.includes('KILL')),
    };
  } catch (err) {
    const elapsed =
      Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start) * 10) / 10;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      stdout: '',
      stderr: isAbort
        ? 'Execution timed out.'
        : err instanceof Error
          ? err.message
          : 'Unable to reach compiler service.',
      exitCode: 1,
      runtimeMs: elapsed,
      timedOut: isAbort,
    };
  } finally {
    clearTimeout(timer);
  }
}

function escapeCString(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '');
}

// Wrap user source so ALL test cases run in ONE single Wandbox compile+execute call (fast, zero 429s)
function buildBatchHarness(language: IdeLang, userCode: string, testCases: BatchTestCase[]): string | null {
  if (language === 'python') {
    const encodedInputs = JSON.stringify(testCases.map((tc) => String(tc.input ?? '')));
    const encodedCode = JSON.stringify(userCode);
    return `import io, sys, contextlib, traceback
__cq_inputs = ${encodedInputs}
__cq_code = ${encodedCode}
for __i, __inp in enumerate(__cq_inputs):
    __buf = io.StringIO()
    __err = ""
    sys.stdin = io.StringIO(__inp + "\\n")
    try:
        with contextlib.redirect_stdout(__buf):
            exec(compile(__cq_code, "solution.py", "exec"), {"__name__": "__main__"})
    except SystemExit:
        pass
    except Exception:
        __err = traceback.format_exc()
    sys.stdout.write(f"${CASE_MARKER_PREFIX}{__i}>>>\\n")
    sys.stdout.write(__buf.getvalue())
    if __err:
        sys.stdout.write("\\n__CQ_ERR__:" + __err)
    sys.stdout.write("\\n${CASE_MARKER_END}\\n")
`;
  }

  if (language === 'c') {
    const mainMatch = userCode.match(/\bint\s+main\s*\(([^)]*)\)/);
    if (!mainMatch) return null;
    const hasArgs = mainMatch[1].trim() !== '' && mainMatch[1].trim() !== 'void';
    const callExpr = hasArgs ? '__cq_user_main(0, NULL)' : '__cq_user_main()';
    const renamed = userCode.replace(/\bint\s+main\s*\(([^)]*)\)/, 'int __cq_user_main($1)');
    const arrEntries = testCases.map((tc) => `"${escapeCString(String(tc.input ?? ''))}\\n"`).join(', ');
    return `${renamed}

#include <stdio.h>
int main(void) {
    const char *__cq_inputs[] = { ${arrEntries} };
    int __cq_n = ${testCases.length};
    for (int __i = 0; __i < __cq_n; __i++) {
        FILE *__f = fopen("__cq_in.txt", "w");
        if (__f) { fputs(__cq_inputs[__i], __f); fclose(__f); }
        freopen("__cq_in.txt", "r", stdin);
        fflush(stdout);
        printf("${CASE_MARKER_PREFIX}%d>>>\\n", __i);
        fflush(stdout);
        ${callExpr};
        fflush(stdout);
        printf("\\n${CASE_MARKER_END}\\n");
        fflush(stdout);
    }
    return 0;
}
`;
  }

  if (language === 'cpp') {
    const mainMatch = userCode.match(/\bint\s+main\s*\(([^)]*)\)/);
    if (!mainMatch) return null;
    const hasArgs = mainMatch[1].trim() !== '' && mainMatch[1].trim() !== 'void';
    const callExpr = hasArgs ? '__cq_user_main(0, nullptr)' : '__cq_user_main()';
    const renamed = userCode.replace(/\bint\s+main\s*\(([^)]*)\)/, 'int __cq_user_main($1)');
    const arrEntries = testCases.map((tc) => `"${escapeCString(String(tc.input ?? ''))}\\n"`).join(', ');
    return `#include <cstdio>
#include <iostream>
${renamed}

int main() {
    const char *__cq_inputs[] = { ${arrEntries} };
    int __cq_n = ${testCases.length};
    for (int __i = 0; __i < __cq_n; ++__i) {
        FILE *__f = std::fopen("__cq_in.txt", "w");
        if (__f) { std::fputs(__cq_inputs[__i], __f); std::fclose(__f); }
        std::freopen("__cq_in.txt", "r", stdin);
        std::cin.clear();
        std::cout.flush();
        std::printf("${CASE_MARKER_PREFIX}%d>>>\\n", __i);
        std::fflush(stdout);
        ${callExpr};
        std::cout.flush();
        std::fflush(stdout);
        std::printf("\\n${CASE_MARKER_END}\\n");
        std::fflush(stdout);
    }
    return 0;
}
`;
  }

  if (language === 'java') {
    const clean = prepareCodeForWandbox('java', userCode);
    const classMatch = clean.match(/\bclass\s+([A-Za-z_]\w*)/);
    if (!classMatch || !/public\s+static\s+void\s+main\s*\(/.test(clean)) return null;
    const className = classMatch[1];
    const renamed = clean.replace(
      /\bpublic\s+static\s+void\s+main\s*\(/,
      'public static void __cq_user_main(',
    );
    const arrEntries = testCases.map((tc) => `"${escapeCString(String(tc.input ?? ''))}\\n"`).join(', ');
    return `import java.io.*;
import java.nio.charset.StandardCharsets;
${renamed}
class __CqRunner {
    public static void main(String[] args) throws Exception {
        String[] inputs = new String[] { ${arrEntries} };
        PrintStream origOut = System.out;
        InputStream origIn = System.in;
        for (int i = 0; i < inputs.length; i++) {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            PrintStream ps = new PrintStream(baos, true, StandardCharsets.UTF_8);
            System.setIn(new ByteArrayInputStream(inputs[i].getBytes(StandardCharsets.UTF_8)));
            System.setOut(ps);
            String err = "";
            try {
                ${className}.__cq_user_main(new String[0]);
            } catch (Throwable t) {
                err = t.toString();
            } finally {
                ps.flush();
                System.setOut(origOut);
                System.setIn(origIn);
            }
            origOut.println("${CASE_MARKER_PREFIX}" + i + ">>>");
            origOut.print(baos.toString(StandardCharsets.UTF_8));
            if (!err.isEmpty()) origOut.println("\\n__CQ_ERR__:" + err);
            origOut.println("\\n${CASE_MARKER_END}");
        }
    }
}
`;
  }

  return null;
}

function parseBatchOutput(rawStdout: string, testCases: BatchTestCase[], totalMs: number): BatchTestResult[] {
  const perCaseMs = Math.round((totalMs / Math.max(1, testCases.length)) * 10) / 10;
  return testCases.map((tc, idx) => {
    const startTag = `${CASE_MARKER_PREFIX}${idx}>>>\n`;
    const sIdx = rawStdout.indexOf(startTag);
    let actual = '';
    let stderr = '';
    if (sIdx >= 0) {
      const contentStart = sIdx + startTag.length;
      const eIdx = rawStdout.indexOf(CASE_MARKER_END, contentStart);
      const chunk = eIdx >= 0 ? rawStdout.slice(contentStart, eIdx) : rawStdout.slice(contentStart);
      const errPos = chunk.indexOf('__CQ_ERR__:');
      if (errPos >= 0) {
        actual = normalizeIdeOutput(chunk.slice(0, errPos));
        stderr = chunk.slice(errPos + '__CQ_ERR__:'.length).trim();
      } else {
        actual = normalizeIdeOutput(chunk);
      }
    }
    const expected = normalizeIdeOutput(tc.expectedOutput);
    const passed = !stderr && actual === expected;
    return {
      id: tc.id,
      label: tc.label,
      input: tc.input,
      expectedOutput: expected,
      actualOutput: actual,
      stderr,
      passed,
      runtimeMs: perCaseMs,
      exitCode: stderr ? 1 : 0,
      timedOut: false,
    };
  });
}

export async function runTestsOnWandbox(
  language: IdeLang,
  code: string,
  testCases: BatchTestCase[],
): Promise<BatchRunResponse> {
  const harness = buildBatchHarness(language, code, testCases);
  if (harness) {
    // Java class __CqRunner must be the first/main class? On Wandbox `java` launches whichever class has main()!
    const single = await runOnWandbox(language, harness, '', 25_000);
    if (single.compileError) {
      return {
        compileError: single.compileError,
        totalRuntimeMs: single.runtimeMs,
        results: [],
      };
    }
    if (single.exitCode !== 0 && !single.stdout.includes(CASE_MARKER_PREFIX)) {
      return {
        compileError: single.stderr || 'Runtime error while executing test suite.',
        totalRuntimeMs: single.runtimeMs,
        results: [],
      };
    }
    return {
      totalRuntimeMs: single.runtimeMs,
      results: parseBatchOutput(single.stdout, testCases, single.runtimeMs),
    };
  }

  // Fallback for custom main signatures: run sequentially with polite spacing
  const results: BatchTestResult[] = [];
  let totalRuntimeMs = 0;
  for (const tc of testCases) {
    const r = await runOnWandbox(language, code, tc.input);
    if (r.compileError) {
      return { compileError: r.compileError, totalRuntimeMs: r.runtimeMs, results: [] };
    }
    totalRuntimeMs += r.runtimeMs;
    const actual = normalizeIdeOutput(r.stdout);
    const expected = normalizeIdeOutput(tc.expectedOutput);
    results.push({
      id: tc.id,
      label: tc.label,
      input: tc.input,
      expectedOutput: expected,
      actualOutput: actual,
      stderr: r.stderr,
      passed: !r.timedOut && r.exitCode === 0 && actual === expected,
      runtimeMs: r.runtimeMs,
      exitCode: r.exitCode,
      timedOut: r.timedOut,
    });
  }
  return { totalRuntimeMs: Math.round(totalRuntimeMs * 10) / 10, results };
}
