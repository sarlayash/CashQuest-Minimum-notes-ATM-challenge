import { ArrowLeft, CheckCircle2, ShieldAlert, Award } from 'lucide-react';
import { formatCurrency } from '../lib/atmLogic';
import type { ParsedVerification } from '../lib/progression';
import { CashQuestLogo } from './CashQuestLogo';
import { LiveClock } from './LiveClock';

interface VerifyCertificateViewProps {
  verification: ParsedVerification;
  onClose: () => void;
}

export function VerifyCertificateView({ verification, onClose }: VerifyCertificateViewProps) {
  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-14 space-y-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-10 space-y-7 text-center">
        <div className="flex flex-col items-center gap-3">
          <CashQuestLogo size={64} roundedClassName="rounded-2xl" />
          <LiveClock variant="inline" />
        </div>
        <div className="space-y-3">
          {verification.valid ? (
            <CheckCircle2 className="w-10 h-10 text-emerald-300 mx-auto" />
          ) : (
            <ShieldAlert className="w-10 h-10 text-rose-300 mx-auto" />
          )}
          <p
            className={`text-xs font-semibold tracking-wide ${
              verification.valid ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {verification.valid ? 'QR Certificate Verified' : 'Signature Mismatch'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            {verification.name}
          </h1>
          <p className="text-sm text-slate-400">
            {verification.valid
              ? 'This CashQuest achievement record matches its cryptographic checksum.'
              : 'This verification link appears altered or incomplete.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.08] font-mono tabular-nums">
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Level</p>
            <p className="text-xl font-semibold text-white mt-1">{verification.level}</p>
            <p className="font-sans text-[11px] text-emerald-300 mt-0.5">{verification.levelTitle}</p>
          </div>
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Total XP</p>
            <p className="text-xl font-semibold text-emerald-300 mt-1">
              {formatCurrency(verification.xp)}
            </p>
          </div>
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Optimal</p>
            <p className="text-xl font-semibold text-white mt-1">{verification.optimalClears}</p>
          </div>
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Badges</p>
            <p className="text-xl font-semibold text-teal-300 mt-1">{verification.badgesUnlocked}</p>
          </div>
        </div>

        <div className="text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono">
          <span>ID: {verification.id}</span>
          <span aria-hidden="true">·</span>
          <span>Issued: {verification.issuedOn || 'N/A'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans text-slate-300 inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-emerald-300" />
            Powered by Kapil
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[46px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Open CashQuest
        </button>
      </div>
    </div>
  );
}
