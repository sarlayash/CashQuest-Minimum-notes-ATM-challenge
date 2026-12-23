import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Calculator,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Play,
  PlayCircle,
  Smartphone,
  Trophy,
  Users,
} from 'lucide-react';
import { formatCurrency } from '../lib/atmLogic';
import {
  getNextIncompleteStep,
  getShareBaseUrl,
  type CompletionGateStatus,
} from '../lib/progression';
import { DENOMINATIONS, type AppView } from '../types/game';
import type { LabTab } from './DispenserLab';
import { FounderNote } from './FounderNote';
import { IntroVideoPlayer } from './IntroVideoPlayer';
import { LiveClock } from './LiveClock';
import { PWAInstallButton } from './PWAInstallButton';
import { QrCodeCanvas } from './QrCodeCanvas';
import heroVaultImg from '../assets/images/hero_atm_vault_1797945952689.jpg';
import appLogoImg from '../assets/images/cashquest_app_logo_1797946951670.jpg';

interface HeroLandingProps {
  onNavigate: (view: AppView) => void;
  onOpenLearnTab?: (tab: LabTab) => void;
  completionGate: CompletionGateStatus;
  bestSoloScore: number;
  matchesPlayed: number;
  level: number;
  xp: number;
}

const HERO_IMAGE = heroVaultImg;
const EMBLEM_IMAGE = appLogoImg;

export function HeroLanding({
  onNavigate,
  onOpenLearnTab,
  completionGate,
  bestSoloScore,
  matchesPlayed,
  level,
  xp,
}: HeroLandingProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const playUrl = getShareBaseUrl();
  const nextStep = getNextIncompleteStep(completionGate);
  const progressPct = Math.round(
    (completionGate.completedCount / Math.max(1, completionGate.totalRequired)) * 100,
  );

  const handleCopyPlayUrl = async () => {
    try {
      await navigator.clipboard.writeText(playUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-10 sm:space-y-14 pb-12">
      {/* Hero Split */}
      <section className="relative overflow-hidden rounded-[28px] border border-white/10 min-h-[460px] lg:min-h-[520px] flex items-stretch">
        {/* Background vault photography with measured scrim */}
        <img
          src={HERO_IMAGE}
          alt="Smoked glass modern vault interior"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#060A0F]/95 via-[#060A0F]/80 to-[#060A0F]/55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#060A0F]/90 via-transparent to-[#060A0F]/45"
        />

        <div className="relative z-10 w-full grid lg:grid-cols-12 gap-8 lg:gap-10 p-6 sm:p-10 lg:p-14 items-center">
          {/* Left copy column */}
          <div className="lg:col-span-7 space-y-6 max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-emerald-300">
              Powered by Kapil · Minimum-notes ATM challenge & live duels
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.06] tracking-tight text-white">
              Dispense exact cash in the fewest notes possible.
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Master the greedy denomination engine with full C, C++, Java, and Python solutions,
              solo sprints, live multiplayer rooms, badges, and QR-verified certificates.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('solo')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[48px] whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Solo Game
              </button>

              <button
                type="button"
                onClick={() => onNavigate('multiplayer')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white/[0.08] border border-white/15 text-white font-medium text-sm hover:bg-white/[0.14] transition-colors min-h-[48px] whitespace-nowrap backdrop-blur-md cursor-pointer"
              >
                <Users className="w-4 h-4" />
                Enter Multiplayer
              </button>

              <button
                type="button"
                onClick={() => document.getElementById('intro-video')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl glass-interactive text-emerald-200 font-medium text-sm min-h-[48px] whitespace-nowrap cursor-pointer"
              >
                <PlayCircle className="w-4 h-4" />
                Watch Intro Guide
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <LiveClock variant="panel" />
            </div>

            <div className="pt-2 text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
              <span>Level {level} · {formatCurrency(xp)} XP</span>
              <span aria-hidden="true">·</span>
              <span>10 denominations</span>
              {bestSoloScore > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Best {formatCurrency(bestSoloScore)} pts</span>
                </>
              )}
              {matchesPlayed > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{matchesPlayed} matches</span>
                </>
              )}
            </div>
          </div>

          {/* Right visual anchor card */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="glass-panel rounded-3xl p-5 sm:p-6 w-full max-w-sm space-y-5">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-950/90 border border-white/[0.08]">
                <img
                  src={EMBLEM_IMAGE}
                  alt="Abstract glass prism representing stacked banknotes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover animate-float-slow"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/95 to-transparent"
                />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] text-slate-400">Sample withdrawal</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums">2,753</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">Minimum notes</p>
                    <p className="font-mono text-2xl font-semibold text-emerald-300 tabular-nums">6</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
                {[
                  { d: 2000, c: 1 },
                  { d: 500, c: 1 },
                  { d: 200, c: 1 },
                  { d: 50, c: 1 },
                  { d: 2, c: 1 },
                  { d: 1, c: 1 },
                ].map((item) => (
                  <div
                    key={item.d}
                    className="glass-subtle rounded-xl py-2 px-2 flex items-center justify-between"
                  >
                    <span className="text-slate-300">{item.d}</span>
                    <span className="text-emerald-300 font-semibold">×{item.c}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Guided Continue Journey Stepper */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border border-emerald-400/20">
        <div className="space-y-2.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              {completionGate.allComplete ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Compass className="w-4 h-4" />
              )}
              {completionGate.allComplete ? 'Journey Complete' : 'Continue Your Journey'}
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {completionGate.completedCount}/{completionGate.totalRequired} required completed · Mock Score:{' '}
              {completionGate.mockTotalScore}/{completionGate.mockMaxScore}
            </span>
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              {completionGate.allComplete
                ? 'Your Badge, Certificate & LOR downloads are ready!'
                : `Next step (${nextStep.stepNumber}/${nextStep.totalSteps}): ${nextStep.label}`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">{nextStep.subtitle}</p>
          </div>
          <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden max-w-xl">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {completionGate.allComplete ? (
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[46px] cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Download Certificate &amp; LOR
            </button>
          ) : (
            onOpenLearnTab && (
              <button
                type="button"
                onClick={() => onOpenLearnTab(nextStep.tab)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[46px] cursor-pointer"
              >
                Resume: {nextStep.label}
                <ArrowRight className="w-4 h-4" />
              </button>
            )
          )}
        </div>
      </section>

      {/* 4-column Mode Overview Row */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <button
          type="button"
          onClick={() => onNavigate('solo')}
          className="glass-surface rounded-2xl p-5 sm:p-6 text-left flex flex-col justify-between gap-5 hover:border-white/20 transition-colors cursor-pointer group min-h-[176px]"
        >
          <div className="space-y-2.5">
            <Play className="w-5 h-5 text-emerald-300" />
            <h2 className="font-display text-lg font-semibold text-white">Solo Sprint & Streak</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Beat the clock over 60 seconds or push a flawless minimum-notes streak to earn XP.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 group-hover:translate-x-0.5 transition-transform">
            Launch solo <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('multiplayer')}
          className="glass-surface rounded-2xl p-5 sm:p-6 text-left flex flex-col justify-between gap-5 hover:border-white/20 transition-colors cursor-pointer group min-h-[176px]"
        >
          <div className="space-y-2.5">
            <Users className="w-5 h-5 text-teal-300" />
            <h2 className="font-display text-lg font-semibold text-white">1v1 Duels & Relay</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Create or scan a QR room code to race opponents live on mobile or laptop.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300 group-hover:translate-x-0.5 transition-transform">
            Open lobby <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dispenser')}
          className="glass-surface rounded-2xl p-5 sm:p-6 text-left flex flex-col justify-between gap-5 hover:border-white/20 transition-colors cursor-pointer group min-h-[176px]"
        >
          <div className="space-y-2.5">
            <Calculator className="w-5 h-5 text-sky-300" />
            <h2 className="font-display text-lg font-semibold text-white">Problem, Code & Tests</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Complete problem spec, C, C++, Java, and Python solutions, and 8 interactive test cases.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 group-hover:translate-x-0.5 transition-transform">
            Explore code <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('leaderboard')}
          className="glass-surface rounded-2xl p-5 sm:p-6 text-left flex flex-col justify-between gap-5 hover:border-white/20 transition-colors cursor-pointer group min-h-[176px]"
        >
          <div className="space-y-2.5">
            <Trophy className="w-5 h-5 text-amber-300" />
            <h2 className="font-display text-lg font-semibold text-white">XP, Badges & Cert</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Unlock 8 achievement badges, climb rankings, and download a QR-verified certificate.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 group-hover:translate-x-0.5 transition-transform">
            View awards <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </section>

      {/* Beyond DSA: Complete ATM Academy & Real-World Safety Quick Launch */}
      {onOpenLearnTab && (
        <section className="glass-panel rounded-3xl p-5 sm:p-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-emerald-300">Beyond DSA · World-class ATM academy</p>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                Simulators, Cartoon Journey, Interviews &amp; Safety
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              50 MCQs · 21 live problem links · Real dispensing audio
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {(
              [
                { tab: 'ide', title: 'Built-In Code IDE', desc: 'Write, compile & run Python, C, C++ & JS live.' },
                { tab: 'simulator', title: 'Real ATM Simulator', desc: 'Card, PIN 1234, cash dispensing sound & receipt.' },
                { tab: 'cartoon', title: 'Cartoon ATM Video', desc: '7-scene animated journey in English & Hindi.' },
                { tab: 'greedy', title: 'Greedy Links & Hints', desc: 'LeetCode, HackerRank & GFG (no full code).' },
                { tab: 'mocktests', title: '5 Mock Tests', desc: '50 MCQs with instant explanations & scores.' },
                { tab: 'security', title: 'Security & Awareness', desc: 'Skimmer checks, scam quiz & 1930 helpline.' },
              ] as const
            ).map((card) => (
              <button
                key={card.tab}
                type="button"
                onClick={() => onOpenLearnTab(card.tab)}
                className="text-left rounded-2xl p-4 bg-slate-950/60 hover:bg-slate-900/80 border border-white/[0.08] hover:border-emerald-400/35 transition-colors space-y-1.5 cursor-pointer"
              >
                <p className="font-display text-sm font-semibold text-white">{card.title}</p>
                <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Animated Bilingual Intro Video (Dynamic Full-Sentence Duration) */}
      <IntroVideoPlayer />

      {/* Founder Note from Kapil */}
      <FounderNote />

      {/* Scan to Play on Mobile & Laptop Section */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-4 max-w-xl text-center md:text-left">
          <p className="text-xs font-medium text-teal-300 inline-flex items-center gap-1.5">
            <Smartphone className="w-4 h-4" />
            Cross-device play
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Scan QR to play on mobile or laptop
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Point your phone camera at this QR code to launch CashQuest instantly on mobile, or copy
            the link to share with friends for live 1v1 ATM duels.
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
            <PWAInstallButton variant="button" label="Install Mobile App" />
            <button
              type="button"
              onClick={handleCopyPlayUrl}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-sm font-medium text-white hover:bg-white/[0.14] transition-colors min-h-[44px] cursor-pointer"
            >
              {copiedUrl ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              {copiedUrl ? 'Link Copied' : 'Copy Play Link'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl glass-interactive text-sm font-medium text-emerald-200 min-h-[44px] cursor-pointer"
            >
              Get Verified Certificate
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2.5 shrink-0">
          <QrCodeCanvas value={playUrl} size={160} label="Scan QR code to open CashQuest" />
          <span className="text-[11px] font-mono text-slate-400">CashQuest · Powered by Kapil</span>
        </div>
      </section>

      {/* Supported Denomination Strip */}
      <section className="glass-surface rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-white">Available ATM denominations</h2>
          <p className="text-sm text-slate-400">
            Unlimited supply sorted descending for optimal greedy note selection.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-sm tabular-nums text-slate-200">
          {DENOMINATIONS.map((d, idx) => (
            <span key={d} className="inline-flex items-center gap-2">
              <span className="font-medium text-white">{d}</span>
              {idx < DENOMINATIONS.length - 1 && (
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
