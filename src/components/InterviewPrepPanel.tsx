import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, MessageSquareText } from 'lucide-react';
import { INTERVIEW_QUESTIONS, type InterviewCategory } from '../lib/greedyAcademyData';

const CATEGORIES: Array<'All' | InterviewCategory> = [
  'All',
  'Greedy Theory',
  'ATM System Design',
  'Coding Follow-ups',
  'Security & Reliability',
];

export function InterviewPrepPanel() {
  const [category, setCategory] = useState<'All' | InterviewCategory>('All');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ 'iq-1': true });

  const filtered = useMemo(
    () =>
      category === 'All'
        ? INTERVIEW_QUESTIONS
        : INTERVIEW_QUESTIONS.filter((q) => q.category === category),
    [category],
  );

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-teal-300">
            DSA · System Design · Security &amp; Reliability
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            ATM &amp; Greedy Interview Questions
          </h2>
          <p className="text-sm text-slate-400">
            Prepare for coding rounds, backend design interviews, and banking security follow-ups
            asked at product companies and fintechs.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-950/75 border border-white/[0.08] w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((item, idx) => {
          const isOpen = !!expanded[item.id];
          return (
            <div
              key={item.id}
              className={`glass-panel rounded-2xl border transition-colors overflow-hidden ${
                isOpen ? 'border-emerald-400/35' : 'border-white/[0.08]'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                className="w-full p-5 text-left flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="text-emerald-300">Q{idx + 1}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400">{item.category}</span>
                    <span className="text-slate-500">·</span>
                    <span
                      className={
                        item.level === 'Senior'
                          ? 'text-amber-300'
                          : item.level === 'Intermediate'
                            ? 'text-sky-300'
                            : 'text-emerald-300'
                      }
                    >
                      {item.level}
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-white">
                    {item.question}
                  </h3>
                </div>
                <span className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center text-slate-300 shrink-0 mt-1">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 border-t border-white/[0.07] space-y-4">
                  <div className="space-y-2">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-mono text-teal-300 uppercase tracking-wide">
                      <MessageSquareText className="w-3.5 h-3.5" />
                      Key talking points
                    </p>
                    <ul className="grid sm:grid-cols-3 gap-2">
                      {item.keyPoints.map((pt) => (
                        <li
                          key={pt}
                          className="rounded-xl bg-slate-950/75 border border-white/[0.07] px-3 py-2 text-xs text-slate-200"
                        >
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-emerald-950/25 border border-emerald-400/20 p-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {item.sampleAnswer}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
