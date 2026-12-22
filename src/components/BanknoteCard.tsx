import { Minus } from 'lucide-react';
import { DENOMINATION_STYLES } from '../lib/atmLogic';
import type { Denomination } from '../types/game';

interface BanknoteCardProps {
  denomination: Denomination;
  count: number;
  highlighted?: boolean;
  disabled?: boolean;
  onAdd: (denomination: Denomination) => void;
  onRemove: (denomination: Denomination) => void;
}

export function BanknoteCard({
  denomination,
  count,
  highlighted = false,
  disabled = false,
  onAdd,
  onRemove,
}: BanknoteCardProps) {
  const style = DENOMINATION_STYLES[denomination];

  return (
    <div className="relative group">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onAdd(denomination)}
        className={`relative w-full min-h-[76px] sm:min-h-[86px] rounded-2xl overflow-hidden text-left p-3 sm:p-3.5 bg-gradient-to-br ${style.surfaceClass} border transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] ${
          highlighted
            ? 'border-emerald-400 ring-2 ring-emerald-400/40 shadow-[0_0_24px_-6px_rgba(52,211,153,0.5)]'
            : count > 0
              ? 'border-white/25'
              : `${style.borderClass} hover:border-white/25`
        }`}
      >
        {/* Subtle engraved guilloché SVG linework */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 90"
          className="pointer-events-none absolute -right-4 -bottom-3 w-28 h-16 opacity-[0.16]"
        >
          <path
            d="M0 70 Q45 10 90 50 T180 25"
            fill="none"
            stroke={style.strokeHex}
            strokeWidth="1.2"
          />
          <path
            d="M0 80 Q50 20 95 60 T180 35"
            fill="none"
            stroke={style.strokeHex}
            strokeWidth="0.9"
          />
          <circle cx="132" cy="52" r="24" fill="none" stroke={style.strokeHex} strokeWidth="0.9" />
          <circle cx="132" cy="52" r="16" fill="none" stroke={style.strokeHex} strokeWidth="0.7" />
        </svg>

        <div className="relative flex flex-col justify-between h-full gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className={`font-mono text-lg sm:text-xl font-semibold tracking-tight tabular-nums ${style.accentText}`}>
              {style.label}
            </span>
            {count > 0 && (
              <span className="font-mono text-xs font-semibold text-white tabular-nums">
                ×{count}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{highlighted ? 'Optimal next' : style.tier}</span>
            <span className="hidden sm:inline font-mono text-slate-500">{style.keyHint}</span>
          </div>
        </div>
      </button>

      {count > 0 && !disabled && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(denomination);
          }}
          aria-label={`Remove one ${denomination} note`}
          className="absolute -top-1.5 -right-1.5 w-7 h-7 rounded-full bg-slate-900 border border-white/20 text-slate-200 hover:bg-rose-500 hover:border-rose-400 hover:text-white flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
