import { ArrowRight, Calculator, Play, Trophy, Users } from 'lucide-react';
import { formatCurrency } from '../lib/atmLogic';
import { DENOMINATIONS, type AppView } from '../types/game';

interface HeroLandingProps {
  onNavigate: (view: AppView) => void;
  bestSoloScore: number;
  matchesPlayed: number;
}

const HERO_IMAGE = '/src/assets/images/hero_atm_vault_1797945952689.jpg';
const EMBLEM_IMAGE = '/src/assets/images/cashquest_emblem_1797945953626.jpg';

export function HeroLanding({ onNavigate, bestSoloScore, matchesPlayed }: HeroLandingProps) {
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
              Minimum-notes ATM challenge · Real-time duels
            </p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.06] tracking-tight text-white">
              Dispense exact cash in the fewest notes possible.
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Master the greedy denomination engine across solo sprints, live head-to-head
              multiplayer rooms, and an interactive step-by-step ATM trace lab.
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
            </div>

            <div className="pt-2 text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
              <span>10 denominations</span>
              <span aria-hidden="true">·</span>
              <span>Range 1 to 1,000,000</span>
              {bestSoloScore > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Your best {formatCurrency(bestSoloScore)} pts</span>
                </>
              )}
              {matchesPlayed > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{matchesPlayed} matches recorded</span>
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
              Beat the clock over 60 seconds or push a flawless minimum-notes streak with live hints.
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
              Create or join a live room code to race opponents on identical amounts with real-time progress.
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
            <h2 className="font-display text-lg font-semibold text-white">ATM Dispenser Lab</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Inspect exact formatted output, sample inputs, step-by-step division traces, and Java code.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 group-hover:translate-x-0.5 transition-transform">
            Open dispenser <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('leaderboard')}
          className="glass-surface rounded-2xl p-5 sm:p-6 text-left flex flex-col justify-between gap-5 hover:border-white/20 transition-colors cursor-pointer group min-h-[176px]"
        >
          <div className="space-y-2.5">
            <Trophy className="w-5 h-5 text-amber-300" />
            <h2 className="font-display text-lg font-semibold text-white">Global Leaderboard</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Compare top scores across sprint, streak, and duel modes and track your match history.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 group-hover:translate-x-0.5 transition-transform">
            View rankings <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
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
