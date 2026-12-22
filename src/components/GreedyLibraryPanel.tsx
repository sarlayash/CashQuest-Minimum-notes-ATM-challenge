import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Lightbulb, Search } from 'lucide-react';
import {
  GREEDY_PROBLEMS,
  type ProblemDifficulty,
  type ProblemPlatform,
} from '../lib/greedyAcademyData';

const PLATFORM_STYLES: Record<ProblemPlatform, string> = {
  LeetCode: 'text-amber-300 border-amber-400/30 bg-amber-950/30',
  HackerRank: 'text-emerald-300 border-emerald-400/30 bg-emerald-950/30',
  GeeksforGeeks: 'text-teal-300 border-teal-400/30 bg-teal-950/30',
};

const DIFF_STYLES: Record<ProblemDifficulty, string> = {
  Easy: 'text-emerald-300',
  Medium: 'text-amber-300',
  Hard: 'text-rose-300',
};

export function GreedyLibraryPanel() {
  const [platform, setPlatform] = useState<'All' | ProblemPlatform>('All');
  const [difficulty, setDifficulty] = useState<'All' | ProblemDifficulty>('All');
  const [search, setSearch] = useState('');
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GREEDY_PROBLEMS.filter((p) => {
      if (platform !== 'All' && p.platform !== platform) return false;
      if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.pattern.toLowerCase().includes(q) &&
        !p.whySimilar.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [difficulty, platform, search]);

  const toggleHint = (id: string) => {
    setOpenHints((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      {/* Header & Filters */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-emerald-300">
              Practice library · Hints only, zero full solutions
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Similar Greedy Problems (LeetCode · HackerRank · GeeksforGeeks)
            </h2>
            <p className="text-sm text-slate-400">
              {GREEDY_PROBLEMS.length} hand-picked problems mapped to the CashQuest ATM greedy
              pattern. Open each live link to code yourself and reveal step-by-step hints if stuck.
            </p>
          </div>
          <p className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
            Showing {filtered.length} of {GREEDY_PROBLEMS.length}
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-950/75 border border-white/[0.08]">
              {(['All', 'LeetCode', 'HackerRank', 'GeeksforGeeks'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPlatform(item)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    platform === item
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="inline-flex p-1 rounded-xl bg-slate-950/75 border border-white/[0.08]">
              {(['All', 'Easy', 'Medium', 'Hard'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDifficulty(item)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    difficulty === item
                      ? 'bg-white/[0.16] text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search problem or pattern"
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-950/80 border border-white/12 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
            />
          </div>
        </div>
      </div>

      {/* Problem Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((problem) => {
          const hintVisible = !!openHints[problem.id];
          return (
            <article
              key={problem.id}
              className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border border-white/[0.08] hover:border-emerald-400/25 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className={`px-2 py-0.5 rounded-md border ${PLATFORM_STYLES[problem.platform]}`}>
                        {problem.platform}
                      </span>
                      <span className={DIFF_STYLES[problem.difficulty]}>{problem.difficulty}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400">{problem.pattern}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-white pt-1">
                      {problem.title}
                    </h3>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {problem.whySimilar}
                </p>

                {hintVisible && (
                  <div className="rounded-xl p-3.5 bg-slate-950/85 border border-emerald-400/25 space-y-2">
                    <p className="text-[11px] font-mono text-emerald-300 uppercase tracking-wide">
                      Hints (No Full Solution)
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed list-disc pl-4">
                      {problem.hints.map((hint, idx) => (
                        <li key={idx}>{hint}</li>
                      ))}
                    </ul>
                    <p className="text-[11px] font-mono text-slate-400 pt-1 border-t border-white/[0.06]">
                      Target: {problem.targetComplexity}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => toggleHint(problem.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-interactive text-xs font-medium text-emerald-200 min-h-[38px] cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {hintVisible ? 'Hide Hints' : 'Show Hints'}
                  {hintVisible ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                <a
                  href={problem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition-colors min-h-[38px]"
                >
                  Solve Live
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
          No matching greedy problems found. Clear your filters to view all {GREEDY_PROBLEMS.length}{' '}
          curated challenges.
        </div>
      )}
    </div>
  );
}
