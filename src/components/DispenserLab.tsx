import { useMemo, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import {
  DENOMINATION_STYLES,
  JAVA_REFERENCE_SOLUTION,
  TS_REFERENCE_SOLUTION,
  formatCurrency,
  solveMinimumNotes,
} from '../lib/atmLogic';

const SAMPLES = [
  { label: 'Sample 0', value: '2753', note: '6 notes' },
  { label: 'Sample 1', value: '49', note: '5 notes' },
  { label: 'Sample 2', value: '0', note: 'Validation check' },
  { label: 'Max Edge', value: '999999', note: 'High value' },
];

const TEXTURE_IMG = '/src/assets/images/note_texture_abstract_1797945958172.jpg';

export function DispenserLab() {
  const [inputValue, setInputValue] = useState('2753');
  const [copied, setCopied] = useState(false);
  const [codeTab, setCodeTab] = useState<'java' | 'ts'>('java');

  const parsedAmount = useMemo(() => {
    const trimmed = inputValue.trim();
    if (trimmed === '' || !/^-?\d+$/.test(trimmed)) return NaN;
    return Number(trimmed);
  }, [inputValue]);

  const result = useMemo(() => solveMinimumNotes(parsedAmount), [parsedAmount]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.formattedOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-sky-300">ATM Dispenser & Greedy Trace</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Exact minimum-notes breakdown
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Enter any withdrawal integer between 1 and 1,000,000 to inspect the exact stdout
              format and step-by-step division cascade across all 10 denominations.
            </p>
          </div>

          <div className="w-full lg:w-80 space-y-2">
            <label htmlFor="atm-amount-input" className="block text-xs font-medium text-slate-400">
              Withdrawal amount
            </label>
            <input
              id="atm-amount-input"
              type="text"
              inputMode="numeric"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g. 2753"
              className="w-full h-12 px-4 rounded-xl bg-slate-950/80 border border-white/15 text-white font-mono text-lg tabular-nums focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/25"
            />
          </div>
        </div>

        {/* Sample inputs */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-400 mr-1">Try sample inputs:</span>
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

      {/* Exact Output + Visual Breakdown */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">Console output</h2>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-interactive text-xs font-medium text-slate-200 min-h-[36px] cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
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
            <h2 className="font-display text-lg font-semibold text-white">Visual note stack</h2>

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

      {/* Step-by-step greedy execution trace */}
      {result.valid && (
        <div className="glass-panel rounded-3xl p-6 space-y-4 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-white">Greedy execution trace</h2>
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

      {/* Reference Implementation */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-emerald-300" />
            <h2 className="font-display text-lg font-semibold text-white">Reference implementation</h2>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setCodeTab('java')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[34px] ${
                codeTab === 'java' ? 'bg-white/[0.12] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Java
            </button>
            <button
              type="button"
              onClick={() => setCodeTab('ts')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[34px] ${
                codeTab === 'ts' ? 'bg-white/[0.12] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              TypeScript
            </button>
          </div>
        </div>
        <pre className="rounded-2xl p-5 bg-slate-950/90 border border-white/[0.08] font-mono text-xs sm:text-[13px] leading-relaxed text-slate-200 overflow-x-auto">
          {codeTab === 'java' ? JAVA_REFERENCE_SOLUTION : TS_REFERENCE_SOLUTION}
        </pre>
      </div>
    </div>
  );
}
