import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { SCAM_SCENARIOS, SECURITY_CHECKLIST } from '../lib/greedyAcademyData';

const CHECKLIST_KEY = 'cashquest_security_checklist_v1';

export function SecurityAwarenessHub() {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const [answers, setAnswers] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checked));
    } catch {
      // ignore storage errors
    }
  }, [checked]);

  const completedCount = SECURITY_CHECKLIST.filter((i) => checked[i.id]).length;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-emerald-400/25">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Financial security &amp; digital awareness
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Protect Your Money Beyond the Code
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Real-world ATM safety, UPI &amp; OTP fraud defense, skimmer detection, and emergency
            reporting protocols every modern citizen and engineer should master.
          </p>
        </div>

        <div className="rounded-2xl bg-rose-950/40 border border-rose-400/35 p-4 sm:p-5 shrink-0 space-y-1.5 min-w-[240px]">
          <p className="inline-flex items-center gap-1.5 text-xs font-mono text-rose-300 font-semibold">
            <PhoneCall className="w-3.5 h-3.5" />
            CYBER FRAUD HELPLINE (INDIA)
          </p>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">1930</p>
          <p className="text-[11px] text-slate-300">
            Report within the golden hour at{' '}
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-300 underline"
            >
              cybercrime.gov.in
            </a>
          </p>
        </div>
      </div>

      {/* Interactive ATM & Digital Safety Checklist */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-white">
              8-Point ATM &amp; Digital Banking Checklist
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tap items you practice every time you withdraw money or pay online.
            </p>
          </div>
          <span className="font-mono text-xs text-emerald-300 tabular-nums">
            {completedCount}/{SECURITY_CHECKLIST.length} habits checked
          </span>
        </div>

        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${Math.round((completedCount / SECURITY_CHECKLIST.length) * 100)}%` }}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {SECURITY_CHECKLIST.map((item) => {
            const done = !!checked[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                className={`text-left rounded-2xl p-4 border transition-colors flex items-start gap-3 cursor-pointer ${
                  done
                    ? 'bg-emerald-950/35 border-emerald-400/40'
                    : 'bg-slate-950/60 border-white/[0.08] hover:border-white/20'
                }`}
              >
                <CheckCircle2
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    done ? 'text-emerald-300' : 'text-slate-600'
                  }`}
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider">
                    <span className="text-teal-300">{item.stage}</span>
                  </div>
                  <p className="font-display text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Spot the Scam Quiz */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h3 className="font-display text-xl font-semibold text-white">
            Spot the Scam: Safe or Fraud?
          </h3>
          <p className="text-xs text-slate-400">
            Test your instincts against common SMS, UPI QR, ATM booth, and email scenarios.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {SCAM_SCENARIOS.map((sc) => {
            const chosen = answers[sc.id];
            const answered = chosen !== undefined;
            const correct = chosen === sc.isScam;
            return (
              <div
                key={sc.id}
                className={`rounded-2xl p-5 border space-y-4 ${
                  answered
                    ? correct
                      ? 'bg-emerald-950/25 border-emerald-400/35'
                      : 'bg-rose-950/25 border-rose-400/35'
                    : 'bg-slate-950/65 border-white/[0.08]'
                }`}
              >
                <div className="space-y-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                    {sc.channel}
                  </span>
                  <p className="text-sm text-white leading-relaxed">{sc.prompt}</p>
                </div>

                {!answered ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [sc.id]: true }))}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-xs font-semibold text-rose-200 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      It&apos;s a Scam
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [sc.id]: false }))}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-xs font-semibold text-emerald-200 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Looks Safe
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl p-3 bg-slate-950/80 border border-white/[0.08] space-y-1">
                    <p
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        correct ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {correct ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                      {correct ? 'Spot on!' : 'Watch out!'} · This scenario is{' '}
                      {sc.isScam ? 'a SCAM' : 'SAFE'}
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">{sc.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Golden Rules */}
      <div className="grid md:grid-cols-3 gap-4">
        {[
          {
            title: 'Zero OTP / PIN Sharing',
            text: 'No bank, government agency, or refund agent ever needs your OTP, CVV, ATM PIN, or UPI PIN.',
          },
          {
            title: 'QR = Pay Only',
            text: 'Scanning a QR code and entering your UPI PIN always sends money out — never to receive cashback or refunds.',
          },
          {
            title: 'Official Channels Only',
            text: 'Never call helpline numbers found in random SMS messages or search ads. Dial the number on the back of your card.',
          },
        ].map((rule) => (
          <div key={rule.title} className="glass-surface rounded-2xl p-5 space-y-2 border border-white/[0.07]">
            <h4 className="font-display text-base font-semibold text-white">{rule.title}</h4>
            <p className="text-xs text-slate-300 leading-relaxed">{rule.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
