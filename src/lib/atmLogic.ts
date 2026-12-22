import {
  DENOMINATIONS,
  type ATMResult,
  type Denomination,
  type Difficulty,
  type NoteBreakdownItem,
  type NoteSelection,
  type SubmissionEvaluation,
} from '../types/game';

export const MIN_ATM_AMOUNT = 1;
export const MAX_ATM_AMOUNT = 1_000_000;

export function createEmptySelection(): NoteSelection {
  return DENOMINATIONS.reduce<NoteSelection>((acc, d) => {
    acc[d] = 0;
    return acc;
  }, {});
}

export function selectionToMap(selection: NoteSelection): Record<number, number> {
  const result: Record<number, number> = {};
  for (const denom of DENOMINATIONS) {
    const raw = Number(selection[denom] ?? 0);
    result[denom] = Number.isFinite(raw) && raw > 0 ? Math.min(Math.floor(raw), 1000) : 0;
  }
  return result;
}

export function computeSelectionSum(selection: NoteSelection): number {
  let total = 0;
  for (const denom of DENOMINATIONS) {
    const count = Math.max(0, Math.floor(Number(selection[denom] ?? 0)));
    total += denom * count;
  }
  return total;
}

export function computeSelectionCount(selection: NoteSelection): number {
  let notes = 0;
  for (const denom of DENOMINATIONS) {
    notes += Math.max(0, Math.floor(Number(selection[denom] ?? 0)));
  }
  return notes;
}

export function solveMinimumNotes(rawAmount: number): ATMResult {
  if (!Number.isFinite(rawAmount) || !Number.isInteger(rawAmount)) {
    return {
      valid: false,
      amount: 0,
      error: 'Enter a valid whole number amount.',
      breakdown: [],
      totalNotes: 0,
      formattedOutput: 'Amount should be greater than 0',
    };
  }

  if (rawAmount <= 0) {
    return {
      valid: false,
      amount: rawAmount,
      error: 'Amount should be greater than 0',
      breakdown: [],
      totalNotes: 0,
      formattedOutput: 'Amount should be greater than 0',
    };
  }

  if (rawAmount > MAX_ATM_AMOUNT) {
    return {
      valid: false,
      amount: rawAmount,
      error: `Amount must not exceed ${MAX_ATM_AMOUNT.toLocaleString()}.`,
      breakdown: [],
      totalNotes: 0,
      formattedOutput: `Amount must not exceed ${MAX_ATM_AMOUNT.toLocaleString()}`,
    };
  }

  let remaining = rawAmount;
  let totalNotes = 0;
  const breakdown: NoteBreakdownItem[] = [];
  const lines: string[] = [];

  for (const denomination of DENOMINATIONS) {
    const beforeAmount = remaining;
    const count = Math.floor(remaining / denomination);
    if (count > 0) {
      const subtotal = denomination * count;
      remaining %= denomination;
      totalNotes += count;
      breakdown.push({
        denomination,
        count,
        subtotal,
        beforeAmount,
        afterAmount: remaining,
      });
      lines.push(`${denomination} : ${count}`);
    }
  }

  lines.push(String(totalNotes));

  return {
    valid: true,
    amount: rawAmount,
    breakdown,
    totalNotes,
    formattedOutput: lines.join('\n'),
  };
}

export function breakdownToSelection(breakdown: NoteBreakdownItem[]): NoteSelection {
  const selection = createEmptySelection();
  for (const item of breakdown) {
    selection[item.denomination] = item.count;
  }
  return selection;
}

export function getNextOptimalDenomination(remaining: number): Denomination | null {
  if (remaining <= 0) return null;
  for (const denom of DENOMINATIONS) {
    if (denom <= remaining) return denom;
  }
  return null;
}

export function evaluateSelection(
  targetAmount: number,
  selection: NoteSelection,
  timeMs: number,
  streak = 0,
): SubmissionEvaluation {
  const normalized = selectionToMap(selection);
  const submittedAmount = computeSelectionSum(normalized);
  const submittedNotes = computeSelectionCount(normalized);
  const optimal = solveMinimumNotes(targetAmount);

  if (submittedAmount !== targetAmount || !optimal.valid) {
    return {
      status: 'mismatch',
      submittedAmount,
      targetAmount,
      submittedNotes,
      optimalNotes: optimal.totalNotes,
      extraNotes: 0,
      optimalBreakdown: optimal.breakdown,
      pointsEarned: 0,
    };
  }

  if (submittedNotes === optimal.totalNotes) {
    const speedBonus = Math.max(0, Math.round((15000 - Math.min(timeMs, 15000)) / 150));
    const streakBonus = Math.min(streak, 10) * 25;
    const complexityBonus = Math.min(optimal.totalNotes * 10, 120);
    return {
      status: 'optimal',
      submittedAmount,
      targetAmount,
      submittedNotes,
      optimalNotes: optimal.totalNotes,
      extraNotes: 0,
      optimalBreakdown: optimal.breakdown,
      pointsEarned: 150 + speedBonus + streakBonus + complexityBonus,
    };
  }

  const extraNotes = Math.max(1, submittedNotes - optimal.totalNotes);
  const penaltyPoints = Math.max(20, 80 - extraNotes * 15);
  return {
    status: 'suboptimal',
    submittedAmount,
    targetAmount,
    submittedNotes,
    optimalNotes: optimal.totalNotes,
    extraNotes,
    optimalBreakdown: optimal.breakdown,
    pointsEarned: penaltyPoints,
  };
}

export function generateChallengeAmount(difficulty: Difficulty, seedOffset = 0): number {
  const rng = Math.random();
  let amount: number;
  if (difficulty === 'standard') {
    amount = 15 + Math.floor(rng * 485);
    // Avoid ultra-trivial single-note round amounts
    if (amount % 100 === 0 && seedOffset >= 0) amount += 27;
  } else if (difficulty === 'vault') {
    amount = 510 + Math.floor(rng * 6490);
    if (amount % 500 === 0) amount += 173;
  } else {
    amount = 4250 + Math.floor(rng * 18750);
    if (amount % 1000 === 0) amount += 384;
  }
  return Math.min(Math.max(amount, MIN_ATM_AMOUNT), MAX_ATM_AMOUNT);
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatTimeMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const seconds = clamped / 1000;
  return `${seconds.toFixed(1)}s`;
}

export interface DenominationStyle {
  label: string;
  tier: string;
  surfaceClass: string;
  accentText: string;
  borderClass: string;
  strokeHex: string;
  keyHint: string;
}

export const DENOMINATION_STYLES: Record<Denomination, DenominationStyle> = {
  2000: {
    label: '2000',
    tier: 'Reserve',
    surfaceClass: 'from-emerald-950/70 via-slate-900/75 to-slate-950/85',
    accentText: 'text-emerald-300',
    borderClass: 'border-emerald-400/25',
    strokeHex: '#34d399',
    keyHint: '1',
  },
  500: {
    label: '500',
    tier: 'High',
    surfaceClass: 'from-teal-950/70 via-slate-900/75 to-slate-950/85',
    accentText: 'text-teal-300',
    borderClass: 'border-teal-400/25',
    strokeHex: '#2dd4bf',
    keyHint: '2',
  },
  200: {
    label: '200',
    tier: 'Mid',
    surfaceClass: 'from-cyan-950/65 via-slate-900/75 to-slate-950/85',
    accentText: 'text-cyan-300',
    borderClass: 'border-cyan-400/22',
    strokeHex: '#22d3ee',
    keyHint: '3',
  },
  100: {
    label: '100',
    tier: 'Core',
    surfaceClass: 'from-sky-950/65 via-slate-900/75 to-slate-950/85',
    accentText: 'text-sky-300',
    borderClass: 'border-sky-400/22',
    strokeHex: '#38bdf8',
    keyHint: '4',
  },
  50: {
    label: '50',
    tier: 'Base',
    surfaceClass: 'from-slate-800/70 via-slate-900/75 to-slate-950/85',
    accentText: 'text-slate-200',
    borderClass: 'border-slate-300/20',
    strokeHex: '#94a3b8',
    keyHint: '5',
  },
  20: {
    label: '20',
    tier: 'Small',
    surfaceClass: 'from-emerald-950/45 via-slate-900/75 to-slate-950/85',
    accentText: 'text-emerald-200',
    borderClass: 'border-emerald-300/16',
    strokeHex: '#6ee7b7',
    keyHint: '6',
  },
  10: {
    label: '10',
    tier: 'Unit',
    surfaceClass: 'from-teal-950/45 via-slate-900/75 to-slate-950/85',
    accentText: 'text-teal-200',
    borderClass: 'border-teal-300/16',
    strokeHex: '#5eead4',
    keyHint: '7',
  },
  5: {
    label: '5',
    tier: 'Micro',
    surfaceClass: 'from-amber-950/45 via-slate-900/75 to-slate-950/85',
    accentText: 'text-amber-200',
    borderClass: 'border-amber-300/18',
    strokeHex: '#fcd34d',
    keyHint: '8',
  },
  2: {
    label: '2',
    tier: 'Coin',
    surfaceClass: 'from-slate-800/60 via-slate-900/75 to-slate-950/85',
    accentText: 'text-slate-300',
    borderClass: 'border-slate-300/14',
    strokeHex: '#cbd5e1',
    keyHint: '9',
  },
  1: {
    label: '1',
    tier: 'Coin',
    surfaceClass: 'from-slate-800/50 via-slate-900/75 to-slate-950/85',
    accentText: 'text-slate-300',
    borderClass: 'border-slate-300/12',
    strokeHex: '#94a3b8',
    keyHint: '0',
  },
};

export const JAVA_REFERENCE_SOLUTION = `import java.io.*;
import java.util.*;

public class Solution {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(
            new InputStreamReader(System.in)
        );
        int amount = Integer.parseInt(br.readLine().trim());

        if (amount <= 0) {
            System.out.println("Amount should be greater than 0");
            return;
        }

        int[] denominations = {
            2000, 500, 200, 100, 50,
            20, 10, 5, 2, 1
        };

        int totalNotes = 0;
        StringBuilder output = new StringBuilder();

        for (int denomination : denominations) {
            int count = amount / denomination;
            if (count > 0) {
                output.append(denomination)
                      .append(" : ")
                      .append(count)
                      .append("\\n");
                totalNotes += count;
                amount %= denomination;
            }
        }

        output.append(totalNotes);
        System.out.println(output);
    }
}`;

export const TS_REFERENCE_SOLUTION = `const DENOMINATIONS = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

export function dispenseMinimumNotes(amount: number): string {
  if (amount <= 0) {
    return "Amount should be greater than 0";
  }

  let remaining = amount;
  let totalNotes = 0;
  const lines: string[] = [];

  for (const denomination of DENOMINATIONS) {
    const count = Math.floor(remaining / denomination);
    if (count > 0) {
      lines.push(\`\${denomination} : \${count}\`);
      totalNotes += count;
      remaining %= denomination;
    }
  }

  lines.push(String(totalNotes));
  return lines.join("\\n");
}`;
