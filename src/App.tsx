import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { DispenserLab, type LabTab } from './components/DispenserLab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroLanding } from './components/HeroLanding';
import { LeaderboardView } from './components/LeaderboardView';
import { LiveClock } from './components/LiveClock';
import { MultiplayerArena } from './components/MultiplayerArena';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SoloArena } from './components/SoloArena';
import { VerifyCertificateView } from './components/VerifyCertificateView';
import type { CodeLanguage } from './lib/codeSolutions';
import {
  auth,
  ensureUserProfile,
  fetchUserLearningProgress,
  fetchUserProfile,
  formatAuthError,
  recordMatchResult,
  saveUserLearningProgress,
  signOutUser,
} from './lib/firebase';
import {
  computeMergedStats,
  evaluateCompletionGate,
  extractCloudLearningProgress,
  loadLocalProgress,
  mergeLocalAndCloudProgress,
  parseVerifyParams,
  saveLocalProgress,
  type LocalProgress,
  type ParsedVerification,
  type RequiredSectionId,
} from './lib/progression';
import { soundEngine } from './lib/sound';
import type { AppView, Difficulty, UserProfile } from './types/game';

export default function App() {
  const [verification, setVerification] = useState<ParsedVerification | null>(() => {
    if (typeof window !== 'undefined') {
      return parseVerifyParams(window.location.search);
    }
    return null;
  });

  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('room')) return 'multiplayer';
    }
    return 'home';
  });

  const [initialRoomCode] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('room');
      return code ? code.trim().toUpperCase().slice(0, 6) : null;
    }
    return null;
  });

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [localProgress, setLocalProgress] = useState<LocalProgress>(() => loadLocalProgress());
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [initialLabTab, setInitialLabTab] = useState<LabTab>('simulator');
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());

  const stats = useMemo(
    () => computeMergedStats(profile, localProgress),
    [localProgress, profile],
  );

  const completionGate = useMemo(
    () => evaluateCompletionGate(localProgress),
    [localProgress],
  );

  const recipientName = useMemo(() => {
    if (localProgress.certRecipientName.trim()) return localProgress.certRecipientName;
    if (user?.displayName) return user.displayName;
    return 'CashQuest Challenger';
  }, [localProgress.certRecipientName, user?.displayName]);

  const cloudHydratedUidRef = useRef<string | null>(null);

  const updateLocalProgress = useCallback((updater: (prev: LocalProgress) => LocalProgress) => {
    setLocalProgress((prev) => {
      const next = updater(prev);
      saveLocalProgress(next);
      return next;
    });
  }, []);

  // Merge cloud learning progress (completed sections + 5 mock test scores) when signed in
  const hydrateCloudProgress = useCallback(async (uid: string) => {
    if (cloudHydratedUidRef.current === uid) return;
    const cloud = await fetchUserLearningProgress(uid);
    cloudHydratedUidRef.current = uid;
    if (cloud) {
      setLocalProgress((prev) => {
        const merged = mergeLocalAndCloudProgress(prev, cloud);
        saveLocalProgress(merged);
        return merged;
      });
    }
  }, []);

  // Debounced background sync of learning progress to Firestore when signed in
  useEffect(() => {
    if (!user?.uid || cloudHydratedUidRef.current !== user.uid) return;
    const timer = window.setTimeout(() => {
      void saveUserLearningProgress(user.uid, extractCloudLearningProgress(localProgress));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [localProgress, user?.uid]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        try {
          const loaded =
            (await ensureUserProfile(nextUser)) ?? (await fetchUserProfile(nextUser.uid));
          setProfile(loaded);
        } catch {
          setProfile(null);
        }
        await hydrateCloudProgress(nextUser.uid);
      } else {
        cloudHydratedUidRef.current = null;
        setProfile(null);
      }
    });
    return unsubscribe;
  }, [hydrateCloudProgress]);

  const openAuthModal = useCallback(() => {
    setAuthError(null);
    setAuthModalOpen(true);
  }, []);

  const handleAuthenticated = useCallback(async (signedInUser: User) => {
    setUser(signedInUser);
    setAuthError(null);
    try {
      const loaded =
        (await ensureUserProfile(signedInUser)) ?? (await fetchUserProfile(signedInUser.uid));
      setProfile(loaded);
    } catch {
      setProfile(null);
    }
    await hydrateCloudProgress(signedInUser.uid);
  }, [hydrateCloudProgress]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      setProfile(null);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted(soundEngine.toggleMute());
  }, []);

  const handleLanguageViewed = useCallback(
    (lang: CodeLanguage) => {
      updateLocalProgress((prev) =>
        prev.languagesViewed.includes(lang)
          ? prev
          : { ...prev, languagesViewed: [...prev.languagesViewed, lang] },
      );
    },
    [updateLocalProgress],
  );

  const handleAllTestsPassed = useCallback(() => {
    updateLocalProgress((prev) => ({
      ...prev,
      testsPassedAll: true,
      testsRunCount: prev.testsRunCount + 1,
      completedSections: prev.completedSections.includes('tests')
        ? prev.completedSections
        : [...prev.completedSections, 'tests'],
    }));
  }, [updateLocalProgress]);

  const handleToggleSectionComplete = useCallback(
    (sectionId: RequiredSectionId, completed?: boolean) => {
      updateLocalProgress((prev) => {
        const has = prev.completedSections.includes(sectionId);
        const target = completed !== undefined ? completed : !has;
        const nextSections = target
          ? has
            ? prev.completedSections
            : [...prev.completedSections, sectionId]
          : prev.completedSections.filter((s) => s !== sectionId);
        return { ...prev, completedSections: nextSections };
      });
    },
    [updateLocalProgress],
  );

  const handleMockScoreUpdate = useCallback(
    (testId: string, correct: number, total: number) => {
      updateLocalProgress((prev) => {
        const existing = prev.mockScores[testId];
        return {
          ...prev,
          mockScores: {
            ...prev.mockScores,
            [testId]: {
              best: Math.max(existing?.best ?? 0, correct),
              total,
              attempts: (existing?.attempts ?? 0) + 1,
            },
          },
        };
      });
    },
    [updateLocalProgress],
  );

  const handleChangeRecipientName = useCallback(
    (name: string) => {
      updateLocalProgress((prev) => ({
        ...prev,
        certRecipientName: name.slice(0, 48),
      }));
    },
    [updateLocalProgress],
  );

  const handleSaveSoloResult = useCallback(
    async (result: {
      mode: 'solo_sprint' | 'solo_streak';
      difficulty: Difficulty;
      score: number;
      roundsCleared: number;
      optimalRounds: number;
      bestStreak: number;
      outcome: 'completed';
    }) => {
      updateLocalProgress((prev) => ({
        ...prev,
        localScore: prev.localScore + result.score,
        localMatches: prev.localMatches + 1,
        localOptimalClears: prev.localOptimalClears + result.optimalRounds,
        localBestStreak: Math.max(prev.localBestStreak, result.bestStreak),
      }));
      if (!user) return;
      await recordMatchResult({ user, ...result });
      const refreshed = await fetchUserProfile(user.uid);
      setProfile(refreshed);
    },
    [updateLocalProgress, user],
  );

  const handleSaveDuelResult = useCallback(
    async (result: {
      mode: 'multiplayer_duel';
      difficulty: Difficulty;
      score: number;
      roundsCleared: number;
      optimalRounds: number;
      bestStreak: number;
      outcome: 'victory' | 'defeat' | 'draw';
      opponentName: string | null;
    }) => {
      updateLocalProgress((prev) => ({
        ...prev,
        localScore: prev.localScore + result.score,
        localMatches: prev.localMatches + 1,
        localOptimalClears: prev.localOptimalClears + result.optimalRounds,
        localBestStreak: Math.max(prev.localBestStreak, result.bestStreak),
        localDuelWins: result.outcome === 'victory' ? prev.localDuelWins + 1 : prev.localDuelWins,
      }));
      if (!user) return;
      await recordMatchResult({ user, ...result });
      const refreshed = await fetchUserProfile(user.uid);
      setProfile(refreshed);
    },
    [updateLocalProgress, user],
  );

  const handleCloseVerification = useCallback(() => {
    setVerification(null);
    if (typeof window !== 'undefined' && window.location.search.includes('verify=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleOpenVerifyPreview = useCallback((verifySearch: string) => {
    const parsed = parseVerifyParams(verifySearch);
    if (parsed) setVerification(parsed);
  }, []);

  return (
    <ErrorBoundary>
      <div className="min-h-dvh bg-[#060A0F] text-slate-100 relative overflow-x-hidden">
        {/* Subtle atmospheric refraction canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.09),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(45,212,191,0.07),transparent_50%)]"
        />

        <div className="relative z-10 flex flex-col min-h-dvh">
          <Navbar
            activeView={activeView}
            onNavigate={(view) => {
              setVerification(null);
              setActiveView(view);
            }}
            user={user}
            authLoading={authLoading}
            onSignIn={openAuthModal}
            onSignOut={() => void handleSignOut()}
            muted={muted}
            onToggleMute={handleToggleMute}
          />

          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-12">
            {authError && (
              <div className="mb-5 rounded-2xl px-4 py-3 bg-rose-950/50 border border-rose-400/30 text-sm text-rose-200 flex items-center justify-between gap-4">
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={() => setAuthError(null)}
                  className="text-xs underline underline-offset-2 text-rose-100 cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {verification ? (
              <VerifyCertificateView
                verification={verification}
                onClose={handleCloseVerification}
              />
            ) : (
              <>
                {activeView === 'home' && (
                  <HeroLanding
                    onNavigate={setActiveView}
                    onOpenLearnTab={(tab) => {
                      setInitialLabTab(tab);
                      setActiveView('dispenser');
                    }}
                    completionGate={completionGate}
                    bestSoloScore={stats.totalScore}
                    matchesPlayed={stats.matchesPlayed}
                    level={stats.level}
                    xp={stats.xp}
                  />
                )}

                {activeView === 'solo' && (
                  <SoloArena
                    user={user}
                    muted={muted}
                    onToggleMute={handleToggleMute}
                    onSaveResult={handleSaveSoloResult}
                    onRequireSignIn={openAuthModal}
                  />
                )}

                {activeView === 'multiplayer' && (
                  <MultiplayerArena
                    user={user}
                    initialRoomCode={initialRoomCode}
                    onSaveDuelResult={handleSaveDuelResult}
                  />
                )}

                {activeView === 'dispenser' && (
                  <DispenserLab
                    initialTab={initialLabTab}
                    completionGate={completionGate}
                    mockScores={localProgress.mockScores}
                    onToggleSectionComplete={handleToggleSectionComplete}
                    onMockScoreUpdate={handleMockScoreUpdate}
                    onLanguageViewed={handleLanguageViewed}
                    onAllTestsPassed={handleAllTestsPassed}
                  />
                )}

                {activeView === 'leaderboard' && (
                  <LeaderboardView
                    user={user}
                    profile={profile}
                    stats={stats}
                    completionGate={completionGate}
                    recipientName={recipientName}
                    onChangeRecipientName={handleChangeRecipientName}
                    onOpenVerifyPreview={handleOpenVerifyPreview}
                    onOpenLearnTab={(tab) => {
                      setInitialLabTab(tab);
                      setActiveView('dispenser');
                    }}
                    onSignIn={openAuthModal}
                  />
                )}
              </>
            )}
          </main>

          <footer className="hidden md:block border-t border-white/[0.06] py-6 text-xs text-slate-400">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
              <span>
                CashQuest · <span className="text-white font-medium">Powered by Kapil</span>
              </span>
              <LiveClock variant="inline" />
              <span className="font-mono tabular-nums text-slate-500">
                2000 · 500 · 200 · 100 · 50 · 20 · 10 · 5 · 2 · 1
              </span>
            </div>
          </footer>
        </div>

        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={(signedInUser) => void handleAuthenticated(signedInUser)}
        />
        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
