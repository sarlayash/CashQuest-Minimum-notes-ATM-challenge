import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { runOnWandbox, runTestsOnWandbox } from '../src/lib/wandboxRunner.ts';

export type IdeLanguage = 'python' | 'c' | 'cpp' | 'javascript' | 'java';

export interface IdeTestCaseInput {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
}

export interface IdeRunRequest {
  language: IdeLanguage;
  code: string;
  stdin?: string;
  runTests?: boolean;
  testCases?: IdeTestCaseInput[];
}

export interface IdeTestResult {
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

export interface IdeCapabilities {
  python: boolean;
  c: boolean;
  cpp: boolean;
  javascript: boolean;
  java: boolean;
}

const MAX_CODE_BYTES = 32 * 1024;
const MAX_STDIN_BYTES = 4 * 1024;
const MAX_OUTPUT_BYTES = 32 * 1024;
const MAX_TEST_CASES = 16;
const COMPILE_TIMEOUT_MS = 8_000;
const RUN_TIMEOUT_MS = 3_000;

function hasBinary(cmd: string): boolean {
  try {
    const res = spawnSync(cmd, ['--version'], {
      stdio: 'ignore',
      timeout: 2000,
    });
    return res.status === 0;
  } catch {
    return false;
  }
}

function hasJavaJdk(): boolean {
  try {
    const c = spawnSync('javac', ['-version'], { stdio: 'ignore', timeout: 2000 });
    const j = spawnSync('java', ['-version'], { stdio: 'ignore', timeout: 2000 });
    return c.status === 0 && j.status === 0;
  } catch {
    return false;
  }
}

const cachedCapabilities: IdeCapabilities = {
  python: hasBinary('python3'),
  c: hasBinary('gcc'),
  cpp: hasBinary('g++'),
  javascript: hasBinary('node'),
  java: true, // Local JDK if installed, otherwise live OpenJDK 21 via Wandbox
};

export function getIdeCapabilities(): IdeCapabilities {
  return { ...cachedCapabilities };
}

function normalizeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  runtimeMs: number;
}

function runProcess(
  cmd: string,
  args: string[],
  options: { cwd: string; stdin?: string; timeoutMs: number },
): Promise<ExecResult> {
  return new Promise((resolve) => {
    const start = performance.now();
    let stdout = '';
    let stderr = '';
    let stdoutBytes = 0;
    let stderrBytes = 0;
    let timedOut = false;
    let settled = false;

    const child = spawn(cmd, args, {
      cwd: options.cwd,
      env: {
        PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
        HOME: options.cwd,
        TMPDIR: options.cwd,
        PYTHONDONTWRITEBYTECODE: '1',
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, options.timeoutMs);

    const finalize = (exitCode: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout,
        stderr,
        exitCode,
        timedOut,
        runtimeMs: Math.round((performance.now() - start) * 10) / 10,
      });
    };

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdoutBytes >= MAX_OUTPUT_BYTES) return;
      const slice = chunk.subarray(0, MAX_OUTPUT_BYTES - stdoutBytes);
      stdoutBytes += slice.length;
      stdout += slice.toString('utf8');
      if (stdoutBytes >= MAX_OUTPUT_BYTES) {
        stdout += '\n...[output truncated]';
        child.kill('SIGKILL');
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderrBytes >= MAX_OUTPUT_BYTES) return;
      const slice = chunk.subarray(0, MAX_OUTPUT_BYTES - stderrBytes);
      stderrBytes += slice.length;
      stderr += slice.toString('utf8');
      if (stderrBytes >= MAX_OUTPUT_BYTES) {
        stderr += '\n...[stderr truncated]';
        child.kill('SIGKILL');
      }
    });

    child.on('error', (err) => {
      stderr = err.message;
      finalize(1);
    });

    child.on('close', (code) => {
      finalize(code);
    });

    if (options.stdin !== undefined && child.stdin) {
      try {
        child.stdin.write(options.stdin);
        if (!options.stdin.endsWith('\n')) child.stdin.write('\n');
        child.stdin.end();
      } catch {
        // ignore broken pipe if process exited immediately
      }
    } else if (child.stdin) {
      child.stdin.end();
    }
  });
}

export async function executeIdeCode(req: IdeRunRequest) {
  const { language, code, stdin = '', runTests = false, testCases = [] } = req;
  const caps = getIdeCapabilities();

  if (!['python', 'c', 'cpp', 'javascript', 'java'].includes(language)) {
    return { ok: false, error: 'Unsupported language selected.' };
  }
  if (typeof code !== 'string' || !code.trim()) {
    return { ok: false, error: 'Editor is empty. Write or load code before running.' };
  }
  if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) {
    return { ok: false, error: 'Code exceeds the 32 KB sandbox limit.' };
  }
  if (typeof stdin !== 'string' || Buffer.byteLength(stdin, 'utf8') > MAX_STDIN_BYTES) {
    return { ok: false, error: 'Input exceeds the 4 KB limit.' };
  }

  // If Java JDK isn't installed locally, execute Java 21 cleanly via Wandbox
  const localJavaReady = hasJavaJdk();
  if ((language === 'java' && !localJavaReady) || (!caps[language] && language !== 'java')) {
    if (runTests) {
      const cases = Array.isArray(testCases)
        ? testCases.slice(0, MAX_TEST_CASES).map((tc) => ({
            id: String(tc.id),
            label: String(tc.label),
            input: String(tc.input ?? ''),
            expectedOutput: String(tc.expectedOutput ?? ''),
          }))
        : [];
      const batch = await runTestsOnWandbox(language, code, cases);
      if (batch.compileError) {
        return {
          ok: true,
          mode: 'tests',
          language,
          engine: 'wandbox',
          compileError: batch.compileError,
          compileMs: batch.totalRuntimeMs,
        };
      }

      return {
        ok: true,
        mode: 'tests',
        language,
        engine: 'wandbox',
        compileMs: 0,
        totalRuntimeMs: batch.totalRuntimeMs,
        passedCount: batch.results.filter((r) => r.passed).length,
        totalCount: batch.results.length,
        results: batch.results,
      };
    }

    const single = await runOnWandbox(language, code, stdin);
    return {
      ok: true,
      mode: 'single',
      language,
      engine: 'wandbox',
      compileMs: 0,
      stdout: single.stdout,
      stderr: single.stderr,
      compileError: single.compileError,
      exitCode: single.exitCode,
      timedOut: single.timedOut,
      runtimeMs: single.runtimeMs,
    };
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-ide-'));
  try {
    let runCmd = '';
    let runArgs: string[] = [];
    let compileMs = 0;

    if (language === 'python') {
      const file = path.join(tempDir, 'main.py');
      fs.writeFileSync(file, code, 'utf8');
      runCmd = 'python3';
      runArgs = ['-I', file];
    } else if (language === 'javascript') {
      const file = path.join(tempDir, 'main.cjs');
      const wrapped = `"use strict";\nconst __cq_fs = require("node:fs");\nglobalThis.input = __cq_fs.readFileSync(0, "utf8");\n${code}\n`;
      fs.writeFileSync(file, wrapped, 'utf8');
      runCmd = 'node';
      runArgs = [file];
    } else if (language === 'c') {
      const src = path.join(tempDir, 'main.c');
      const bin = path.join(tempDir, 'main');
      fs.writeFileSync(src, code, 'utf8');
      const compiled = await runProcess('gcc', ['-O2', '-std=c11', '-o', bin, src, '-lm'], {
        cwd: tempDir,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        return {
          ok: true,
          mode: runTests ? 'tests' : 'single',
          language,
          compileError: compiled.timedOut
            ? 'Compilation timed out.'
            : (compiled.stderr || 'Compilation failed.').trim(),
          compileMs,
        };
      }
      runCmd = bin;
      runArgs = [];
    } else if (language === 'cpp') {
      const src = path.join(tempDir, 'main.cpp');
      const bin = path.join(tempDir, 'main');
      fs.writeFileSync(src, code, 'utf8');
      const compiled = await runProcess('g++', ['-O2', '-std=c++17', '-o', bin, src], {
        cwd: tempDir,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        return {
          ok: true,
          mode: runTests ? 'tests' : 'single',
          language,
          compileError: compiled.timedOut
            ? 'Compilation timed out.'
            : (compiled.stderr || 'Compilation failed.').trim(),
          compileMs,
        };
      }
      runCmd = bin;
      runArgs = [];
    } else if (language === 'java') {
      const src = path.join(tempDir, 'Solution.java');
      fs.writeFileSync(src, code, 'utf8');
      const compiled = await runProcess('javac', [src], {
        cwd: tempDir,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      compileMs = compiled.runtimeMs;
      if (compiled.timedOut || compiled.exitCode !== 0) {
        return {
          ok: true,
          mode: runTests ? 'tests' : 'single',
          language,
          compileError: compiled.timedOut
            ? 'Compilation timed out.'
            : (compiled.stderr || 'Compilation failed.').trim(),
          compileMs,
        };
      }
      runCmd = 'java';
      runArgs = ['-cp', tempDir, 'Solution'];
    }

    if (runTests) {
      const cases = Array.isArray(testCases) ? testCases.slice(0, MAX_TEST_CASES) : [];
      const results: IdeTestResult[] = [];
      let totalRuntimeMs = 0;

      for (const tc of cases) {
        const res = await runProcess(runCmd, runArgs, {
          cwd: tempDir,
          stdin: String(tc.input ?? ''),
          timeoutMs: RUN_TIMEOUT_MS,
        });
        totalRuntimeMs += res.runtimeMs;
        const actualOutput = normalizeOutput(res.stdout);
        const expectedOutput = normalizeOutput(String(tc.expectedOutput ?? ''));
        const passed = !res.timedOut && res.exitCode === 0 && actualOutput === expectedOutput;
        results.push({
          id: String(tc.id),
          label: String(tc.label),
          input: String(tc.input ?? ''),
          expectedOutput,
          actualOutput,
          stderr: res.timedOut ? 'Execution timed out (3s limit).' : res.stderr.trim(),
          passed,
          runtimeMs: res.runtimeMs,
          exitCode: res.exitCode,
          timedOut: res.timedOut,
        });
      }

      return {
        ok: true,
        mode: 'tests',
        language,
        compileMs,
        totalRuntimeMs: Math.round(totalRuntimeMs * 10) / 10,
        passedCount: results.filter((r) => r.passed).length,
        totalCount: results.length,
        results,
      };
    }

    const single = await runProcess(runCmd, runArgs, {
      cwd: tempDir,
      stdin,
      timeoutMs: RUN_TIMEOUT_MS,
    });

    return {
      ok: true,
      mode: 'single',
      language,
      compileMs,
      stdout: single.stdout.replace(/\r\n/g, '\n'),
      stderr: single.timedOut ? 'Execution timed out (3s limit).' : single.stderr.trim(),
      exitCode: single.exitCode,
      timedOut: single.timedOut,
      runtimeMs: single.runtimeMs,
    };
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors
    }
  }
}
