import { useEffect, useState } from 'react';
import { Award, RefreshCw, Trophy } from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatCurrency } from '../lib/atmLogic';
import { fetchLeaderboard, fetchUserMatchHistory } from '../lib/firebase';
import type { CompletionGateStatus, MergedStats } from '../lib/progression';
import type { LeaderboardEntry, LeaderboardMode, MatchRecord, UserProfile } from '../types/game';
import { AwardsPanel } from './AwardsPanel';
import type { LabTab } from './DispenserLab';

interface LeaderboardViewProps {
  user: User | null;
  profile: UserProfile | null;
  stats: MergedStats;
  completionGate: CompletionGateStatus;
  recipientName: string;
  onChangeRecipientName: (name: string) => void;
  onOpenVerifyPreview: (verifySearch: string) => void;
  onOpenLearnTab: (tab: LabTab) => void;
  onSignIn: () => void;
}

const MODE_TABS: Array<{ id: LeaderboardMode; label: string }> = [
  { id: 'solo_sprint', label: '60s Sprint' },
  { id: 'solo_streak', label: 'Optimal Streak' },
  { id: 'multiplayer_duel', label: '1v1 Duels' },
];

export function LeaderboardView({
  user,
  profile,
  stats,
  completionGate,
  recipientName,
  onChangeRecipientName,
  onOpenVerifyPreview,
  onOpenLearnTab,
  onSignIn,
}: LeaderboardViewProps) {
  const [section, setSection] = useState<'ranks' | 'awards'>('ranks');
  const [mode, setMode] = useState<LeaderboardMode>('solo_sprint');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void fetchLeaderboard(mode)
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch((err) => {
        if (active) {
          let message = err instanceof Error ? err.message : 'Unable to load leaderboard.';
          try {
            const parsed = JSON.parse(message) as { error?: string };
            if (parsed.error) message = parsed.error;
          } catch {
            // plain message
          }
          setError(message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, refreshTick]);

  useEffect(() => {
    if (!user?.uid) {
      setHistory([]);
      return;
    }
    let active = true;
    void fetchUserMatchHistory(user.uid)
      .then((rows) => {
        if (active) setHistory(rows);
      })
      .catch(() => {
        if (active) setHistory([]);
      });
    return () => {
      active = false;
    };
  }, [user?.uid, refreshTick]);

  return (
    <div className="space-y-6 pb-10">
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-amber-300">
              Rankings, XP & verified credentials · Powered by Kapil
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              {section === 'ranks' ? 'Leaderboard' : 'XP, Badges & Certificate'}
            </h1>
            <p className="text-sm text-slate-400">
              {section === 'ranks'
                ? 'Personal best scores verified across solo challenges and live multiplayer duels.'
                : `Level ${stats.level} ${stats.levelTitle} · ${formatCurrency(stats.xp)} total XP`}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-950/70 border border-white/[0.08] w-fit">
            <button
              type="button"
              onClick={() => setSection('ranks')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[38px] whitespace-nowrap ${
                section === 'ranks'
                  ? 'bg-white/[0.12] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Global Ranks
            </button>
            <button
              type="button"
              onClick={() => setSection('awards')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[38px] whitespace-nowrap ${
                section === 'awards'
                  ? 'bg-white/[0.12] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Badges & Cert
            </button>
          </div>
        </div>
      </div>

      {section === 'awards' ? (
        <AwardsPanel
          user={user}
          stats={stats}
          completionGate={completionGate}
          recipientName={recipientName}
          onChangeRecipientName={onChangeRecipientName}
          onOpenVerifyPreview={onOpenVerifyPreview}
          onOpenLearnTab={onOpenLearnTab}
        />
      ) : (
        <>
          {/* Mode Filter & Refresh */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
              {MODE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] whitespace-nowrap ${
                    mode === tab.id
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              aria-label="Refresh leaderboard"
              className="w-10 h-10 rounded-xl glass-interactive flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Personal Stats Banner */}
          {user ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="glass-surface rounded-2xl p-5">
                <p className="text-xs text-slate-400">Total XP</p>
                <p className="font-mono text-2xl font-semibold text-emerald-300 tabular-nums mt-1">
                  {formatCurrency(stats.xp)}
                </p>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <p className="text-xs text-slate-400">Total score</p>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
                  {formatCurrency(profile?.totalScore ?? stats.totalScore)}
                </p>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <p className="text-xs text-slate-400">Best streak</p>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
                  {stats.bestStreak}
                </p>
              </div>
              <div className="glass-surface rounded-2xl p-5">
                <p className="text-xs text-slate-400">Duel wins</p>
                <p className="font-mono text-2xl font-semibold text-teal-300 tabular-nums mt-1">
                  {stats.duelWins}
                </p>
              </div>
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-display text-base font-semibold text-white">
                  Track your career stats
                </p>
                <p className="text-sm text-slate-400 mt-0.5">
                  Sign in with Google to save scores, climb global rankings, and sync your XP.
                </p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[44px] whitespace-nowrap cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          )}

          {/* Rankings Table */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 overflow-x-auto">
            {loading ? (
              <div className="py-16 text-center text-sm text-slate-400">Loading rankings...</div>
            ) : error ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-medium text-rose-300">{error}</p>
                <button
                  type="button"
                  onClick={() => setRefreshTick((t) => t + 1)}
                  className="px-4 py-2 rounded-xl glass-interactive text-xs font-medium text-slate-200 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : entries.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Trophy className="w-7 h-7 text-slate-500 mx-auto" />
                <p className="text-base font-display font-semibold text-white">No scores yet</p>
                <p className="text-sm text-slate-400">
                  Complete a match while signed in to claim the first spot on this board.
                </p>
              </div>
            ) : (
              <table className="w-full text-sm text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-slate-400 font-medium">
                    <th className="py-3 pr-4">Rank</th>
                    <th className="py-3 px-4">Player</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4 text-right">Optimal</th>
                    <th className="py-3 px-4 text-right">Streak</th>
                    <th className="py-3 pl-4 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {entries.map((entry, idx) => {
                    const isSelf = user?.uid === entry.uid;
                    return (
                      <tr
                        key={entry.id}
                        className={`${isSelf ? 'bg-emerald-500/[0.07]' : 'hover:bg-white/[0.02]'}`}
                      >
                        <td className="py-3.5 pr-4 font-mono text-slate-300 tabular-nums">
                          #{idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-white">{entry.displayName}</span>
                          {isSelf && (
                            <span className="ml-2 text-xs text-emerald-300 font-medium">You</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-400 capitalize">{entry.difficulty}</td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-300 tabular-nums">
                          {entry.optimalRate}%
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-300 tabular-nums">
                          {entry.bestStreak}
                        </td>
                        <td className="py-3.5 pl-4 text-right font-mono font-semibold text-emerald-300 tabular-nums">
                          {formatCurrency(entry.score)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Personal Match History */}
          {user && history.length > 0 && (
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 overflow-x-auto">
              <h2 className="font-display text-lg font-semibold text-white">Recent match history</h2>
              <table className="w-full text-sm text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-slate-400 font-medium">
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 px-4">Difficulty</th>
                    <th className="py-2.5 px-4">Outcome</th>
                    <th className="py-2.5 px-4 text-right">Rounds</th>
                    <th className="py-2.5 pl-4 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] tabular-nums">
                  {history.map((rec) => (
                    <tr key={rec.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 text-white capitalize">
                        {rec.mode.replace('_', ' ')}
                        {rec.opponentName && (
                          <span className="text-slate-400 text-xs ml-2">vs {rec.opponentName}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-400 capitalize">{rec.difficulty}</td>
                      <td className="py-3 px-4 capitalize text-slate-200">{rec.outcome}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        {rec.optimalRounds}/{rec.roundsCleared}
                      </td>
                      <td className="py-3 pl-4 text-right font-mono font-semibold text-emerald-300">
                        {formatCurrency(rec.score)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
