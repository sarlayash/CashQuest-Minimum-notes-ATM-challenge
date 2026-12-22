import { CashQuestLogo } from './CashQuestLogo';
import { LiveClock } from './LiveClock';

export function FounderNote() {
  return (
    <section className="glass-panel rounded-3xl p-6 sm:p-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 w-72 h-72 rounded-full bg-emerald-500/[0.08] blur-3xl"
      />
      <div className="relative z-10 grid lg:grid-cols-12 gap-7 items-center">
        <div className="lg:col-span-3 flex flex-col items-center lg:items-start gap-3">
          <CashQuestLogo size={84} roundedClassName="rounded-2xl" />
          <div className="text-center lg:text-left">
            <p className="font-display text-lg font-semibold text-white">Kapil</p>
            <p className="text-xs text-emerald-300">Founder & Creator · CashQuest</p>
          </div>
        </div>

        <div className="lg:col-span-9 space-y-4">
          <p className="text-xs font-medium text-emerald-300">Founder&apos;s note</p>
          <blockquote className="font-display text-xl sm:text-2xl font-medium text-white leading-snug">
            &ldquo;Great algorithms shouldn&apos;t stay trapped inside static textbooks or exam
            sheets — they deserve to be felt, played, raced, and mastered together.&rdquo;
          </blockquote>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
            I created CashQuest so learners, students, and engineers across web and mobile can
            internalize greedy optimization in minutes — comparing C, C++, Java, and Python
            solutions side by side, challenging friends live via QR rooms, learning in both English
            and Hindi, and walking away with verifiable badges, certificates, and a letter of
            recommendation.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08]">
            <div className="flex items-center gap-3">
              <span className="font-serif italic text-2xl text-white">Kapil</span>
              <span className="text-xs text-slate-400">Powered by Kapil</span>
            </div>
            <LiveClock variant="inline" />
          </div>
        </div>
      </div>
    </section>
  );
}
