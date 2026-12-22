import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  CloudCheck,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { formatCurrency } from '../lib/atmLogic';
import {
  verifyCertificateInCloud,
  type CloudCertificateRecord,
} from '../lib/firebase';
import type { ParsedVerification } from '../lib/progression';
import { CashQuestLogo } from './CashQuestLogo';
import { LiveClock } from './LiveClock';

interface VerifyCertificateViewProps {
  verification: ParsedVerification;
  onClose: () => void;
}

export function VerifyCertificateView({ verification, onClose }: VerifyCertificateViewProps) {
  const [cloudRecord, setCloudRecord] = useState<CloudCertificateRecord | null>(null);
  const [checkingCloud, setCheckingCloud] = useState(true);

  useEffect(() => {
    let active = true;
    setCheckingCloud(true);
    void verifyCertificateInCloud(verification.id)
      .then((rec) => {
        if (active) setCloudRecord(rec);
      })
      .finally(() => {
        if (active) setCheckingCloud(false);
      });
    return () => {
      active = false;
    };
  }, [verification.id]);

  const cloudMatched = Boolean(cloudRecord && cloudRecord.sig === verification.sig);
  const isValid = cloudMatched || verification.valid;
  const displayName = cloudMatched ? cloudRecord!.name : verification.name;
  const displayLevel = cloudMatched ? cloudRecord!.level : verification.level;
  const displayTitle = cloudMatched ? cloudRecord!.levelTitle : verification.levelTitle;
  const displayXp = cloudMatched ? cloudRecord!.xp : verification.xp;
  const displayOptimal = cloudMatched ? cloudRecord!.optimalClears : verification.optimalClears;
  const displayBadges = cloudMatched ? cloudRecord!.badgesUnlocked : verification.badgesUnlocked;
  const displayIssuedOn = cloudMatched ? cloudRecord!.issuedOn : verification.issuedOn;
  const mockScores = cloudMatched
    ? cloudRecord!.mockScores
    : verification.mockScores;
  const mockTotal = cloudMatched
    ? cloudRecord!.mockTotalScore
    : verification.mockTotalScore;

  return (
    <div className="max-w-2xl mx-auto py-8 sm:py-14 space-y-6">
      <div className="glass-panel rounded-3xl p-6 sm:p-10 space-y-7 text-center">
        <div className="flex flex-col items-center gap-3">
          <CashQuestLogo size={64} roundedClassName="rounded-2xl" />
          <LiveClock variant="inline" />
        </div>

        <div className="space-y-3">
          {isValid ? (
            cloudMatched ? (
              <CloudCheck className="w-11 h-11 text-emerald-300 mx-auto" />
            ) : (
              <CheckCircle2 className="w-10 h-10 text-emerald-300 mx-auto" />
            )
          ) : (
            <ShieldAlert className="w-10 h-10 text-rose-300 mx-auto" />
          )}

          <div className="flex items-center justify-center gap-2">
            <p
              className={`text-xs font-semibold tracking-wide ${
                isValid ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {cloudMatched
                ? 'Cloud Registry & QR Verified'
                : isValid
                  ? 'QR Signature Verified'
                  : 'Signature Mismatch'}
            </p>
            {checkingCloud && (
              <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin" aria-label="Checking cloud registry" />
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
            {displayName}
          </h1>
          <p className="text-sm text-slate-400">
            {cloudMatched
              ? 'Confirmed in the CashQuest Firestore certificate registry with matching signature and recorded mock assessment scores.'
              : isValid
                ? 'This CashQuest achievement record matches its cryptographic checksum.'
                : 'This verification link appears altered or incomplete.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.08] font-mono tabular-nums">
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Level</p>
            <p className="text-xl font-semibold text-white mt-1">{displayLevel}</p>
            <p className="font-sans text-[11px] text-emerald-300 mt-0.5">{displayTitle}</p>
          </div>
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Total XP</p>
            <p className="text-xl font-semibold text-emerald-300 mt-1">
              {formatCurrency(displayXp)}
            </p>
          </div>
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Optimal</p>
            <p className="text-xl font-semibold text-white mt-1">{displayOptimal}</p>
          </div>
          <div className="glass-subtle rounded-2xl p-4">
            <p className="font-sans text-[11px] text-slate-400">Badges</p>
            <p className="text-xl font-semibold text-teal-300 mt-1">{displayBadges}</p>
          </div>
        </div>

        {mockScores && mockScores.length === 5 && (
          <div className="rounded-2xl border border-emerald-400/20 bg-emerald-950/20 p-4 sm:p-5 space-y-3 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <ClipboardCheck className="w-4 h-4" />
                Mock Assessment Results (5 Tests × 10 MCQs)
              </p>
              <span className="font-mono text-sm font-semibold text-white tabular-nums">
                Total: {mockTotal ?? mockScores.reduce((a, b) => a + b, 0)} / 50
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2 font-mono tabular-nums text-center">
              {mockScores.map((score, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-slate-950/70 border border-white/[0.08] py-2 px-1"
                >
                  <p className="text-[10px] text-slate-400">T{idx + 1}</p>
                  <p className="text-sm font-semibold text-emerald-300">{score}/10</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono">
          <span>ID: {verification.id}</span>
          <span aria-hidden="true">·</span>
          <span>Issued: {displayIssuedOn || 'N/A'}</span>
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
