import { BarChart3, Calculator, Home, Play, Users, Volume2, VolumeX } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types/game';
import { CashQuestLogo } from './CashQuestLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'solo', label: 'Solo Play' },
  { id: 'multiplayer', label: 'Multiplayer' },
  { id: 'dispenser', label: 'Learn' },
  { id: 'leaderboard', label: 'Ranks & XP' },
];

export function Navbar({
  activeView,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  muted,
  onToggleMute,
}: NavbarProps) {
  return (
    <>
      {/* Top Bar Contract: exactly 3 zones (Wordmark — Nav Links — Primary Action) */}
      <header className="sticky top-0 z-40 h-14 sm:h-16 border-b border-white/[0.07] bg-[#060A0F]/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-6 lg:gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-white hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CashQuestLogo size={30} roundedClassName="rounded-lg" />
            <span>CashQuest</span>
          </button>

          {/* Zone 2: Clean single-line typography nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-emerald-400 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary actions (install button + account/sign-in) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="md:hidden w-10 h-10 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 rounded-xl bg-white/[0.07] border border-white/10 text-xs sm:text-sm font-medium text-slate-100 hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
                title={`Signed in as ${user.displayName ?? user.email ?? 'Player'} — click to sign out`}
              >
                {user.displayName?.split(' ')[0] ?? user.email?.split('@')[0] ?? 'Account'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 min-h-[40px] disabled:opacity-60 cursor-pointer"
              >
                {authLoading ? 'Loading' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (56px high; combined with 56px top bar = 112px <= 15% on standard phones) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#060A0F]/90 backdrop-blur-xl pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {(
            [
              { id: 'home', label: 'Home', Icon: Home },
              { id: 'solo', label: 'Solo', Icon: Play },
              { id: 'multiplayer', label: 'Duel', Icon: Users },
              { id: 'dispenser', label: 'ATM', Icon: Calculator },
              { id: 'leaderboard', label: 'Ranks', Icon: BarChart3 },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
                  active ? 'text-emerald-300' : 'text-slate-400'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.4 : 1.8} />
                <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
