import type { UserProfile } from '../types/game';

export interface MockScoreEntry {
  best: number;
  total: number;
  attempts: number;
}

export type RequiredSectionId =
  | 'simulator'
  | 'cartoon'
  | 'problem'
  | 'solutions'
  | 'tests'
  | 'dispenser'
  | 'interviews'
  | 'security';

export const REQUIRED_SECTION_DEFS: Array<{ id: RequiredSectionId; label: string }> = [
  { id: 'simulator', label: 'Real ATM Simulator' },
  { id: 'cartoon', label: 'Cartoon ATM Video' },
  { id: 'problem', label: 'Problem Statement' },
  { id: 'solutions', label: 'Code Solutions (4 Languages)' },
  { id: 'tests', label: 'Test Cases Suite' },
  { id: 'dispenser', label: 'Live Dispenser Calculator' },
  { id: 'interviews', label: 'Interview Questions' },
  { id: 'security', label: 'Security & Awareness Hub' },
];

export const MOCK_TEST_IDS = ['mock-1', 'mock-2', 'mock-3', 'mock-4', 'mock-5'] as const;

export interface LocalProgress {
  testsPassedAll: boolean;
  testsRunCount: number;
  languagesViewed: string[];
  completedSections: RequiredSectionId[];
  mockScores: Record<string, MockScoreEntry>;
  localScore: number;
  localMatches: number;
  localOptimalClears: number;
  localBestStreak: number;
  localDuelWins: number;
  certRecipientName: string;
}

const STORAGE_KEY = 'cashquest_progress_v1';
const MOCK_SCORES_KEY = 'cashquest_mock_scores_v1';

const DEFAULT_PROGRESS: LocalProgress = {
  testsPassedAll: false,
  testsRunCount: 0,
  languagesViewed: ['java'],
  completedSections: [],
  mockScores: {},
  localScore: 0,
  localMatches: 0,
  localOptimalClears: 0,
  localBestStreak: 0,
  localDuelWins: 0,
  certRecipientName: '',
};

const VALID_SECTION_IDS = new Set<string>(REQUIRED_SECTION_DEFS.map((d) => d.id));

function readLegacyMockScores(): Record<string, MockScoreEntry> {
  try {
    const raw = localStorage.getItem(MOCK_SCORES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, MockScoreEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadLocalProgress(): LocalProgress {
  try {
    const legacyMocks = readLegacyMockScores();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, mockScores: legacyMocks };
    const parsed = JSON.parse(raw) as Partial<LocalProgress>;
    const rawCompleted = Array.isArray(parsed.completedSections)
      ? parsed.completedSections.filter(
          (x): x is RequiredSectionId => typeof x === 'string' && VALID_SECTION_IDS.has(x),
        )
      : [];
    const mergedMocks: Record<string, MockScoreEntry> = {
      ...legacyMocks,
      ...(parsed.mockScores && typeof parsed.mockScores === 'object' ? parsed.mockScores : {}),
    };
    return {
      testsPassedAll: Boolean(parsed.testsPassedAll),
      testsRunCount: Math.max(0, Number(parsed.testsRunCount) || 0),
      languagesViewed: Array.isArray(parsed.languagesViewed)
        ? parsed.languagesViewed.filter((x): x is string => typeof x === 'string')
        : ['java'],
      completedSections: Array.from(new Set(rawCompleted)),
      mockScores: mergedMocks,
      localScore: Math.max(0, Number(parsed.localScore) || 0),
      localMatches: Math.max(0, Number(parsed.localMatches) || 0),
      localOptimalClears: Math.max(0, Number(parsed.localOptimalClears) || 0),
      localBestStreak: Math.max(0, Number(parsed.localBestStreak) || 0),
      localDuelWins: Math.max(0, Number(parsed.localDuelWins) || 0),
      certRecipientName:
        typeof parsed.certRecipientName === 'string' ? parsed.certRecipientName.slice(0, 48) : '',
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveLocalProgress(next: LocalProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(MOCK_SCORES_KEY, JSON.stringify(next.mockScores));
  } catch {
    // ignore storage quota errors
  }
}

export interface MockScoreSummaryRow {
  id: string;
  number: number;
  label: string;
  score: number;
  total: number;
  completed: boolean;
}

export interface CompletionGateStatus {
  allComplete: boolean;
  completedCount: number;
  totalRequired: number;
  sections: Array<{ id: RequiredSectionId; label: string; completed: boolean }>;
  mocks: MockScoreSummaryRow[];
  mockTotalScore: number;
  mockMaxScore: number;
}

export function evaluateCompletionGate(local: LocalProgress): CompletionGateStatus {
  const doneSet = new Set<RequiredSectionId>(local.completedSections);
  if (local.testsPassedAll) doneSet.add('tests');
  if (new Set(local.languagesViewed).size >= 4) doneSet.add('solutions');

  const sections = REQUIRED_SECTION_DEFS.map((def) => ({
    id: def.id,
    label: def.label,
    completed: doneSet.has(def.id),
  }));

  const mocks: MockScoreSummaryRow[] = MOCK_TEST_IDS.map((id, idx) => {
    const rec = local.mockScores[id];
    const completed = Boolean(rec && rec.attempts > 0);
    return {
      id,
      number: idx + 1,
      label: `Mock Test ${idx + 1}`,
      score: completed ? Math.min(rec.best, 10) : 0,
      total: 10,
      completed,
    };
  });

  const mockTotalScore = mocks.reduce((sum, m) => sum + m.score, 0);
  const completedCount =
    sections.filter((s) => s.completed).length + mocks.filter((m) => m.completed).length;
  const totalRequired = sections.length + mocks.length;

  return {
    allComplete: completedCount === totalRequired,
    completedCount,
    totalRequired,
    sections,
    mocks,
    mockTotalScore,
    mockMaxScore: 50,
  };
}

export interface CloudLearningProgress {
  completedSections: RequiredSectionId[];
  languagesViewed: string[];
  testsPassedAll: boolean;
  testsRunCount: number;
  mockScores: Record<string, MockScoreEntry>;
  certRecipientName?: string;
}

export function extractCloudLearningProgress(local: LocalProgress): CloudLearningProgress {
  return {
    completedSections: Array.from(new Set(local.completedSections)),
    languagesViewed: Array.from(new Set(local.languagesViewed)),
    testsPassedAll: local.testsPassedAll,
    testsRunCount: local.testsRunCount,
    mockScores: local.mockScores,
    certRecipientName: local.certRecipientName,
  };
}

export function mergeLocalAndCloudProgress(
  local: LocalProgress,
  cloud: Partial<CloudLearningProgress> | null | undefined,
): LocalProgress {
  if (!cloud) return local;
  const completedSet = new Set<RequiredSectionId>(local.completedSections);
  if (Array.isArray(cloud.completedSections)) {
    for (const id of cloud.completedSections) {
      if (typeof id === 'string' && VALID_SECTION_IDS.has(id)) {
        completedSet.add(id as RequiredSectionId);
      }
    }
  }

  const langsSet = new Set<string>(local.languagesViewed);
  if (Array.isArray(cloud.languagesViewed)) {
    for (const lang of cloud.languagesViewed) {
      if (typeof lang === 'string') langsSet.add(lang);
    }
  }

  const mergedMocks: Record<string, MockScoreEntry> = { ...local.mockScores };
  if (cloud.mockScores && typeof cloud.mockScores === 'object') {
    for (const [id, entry] of Object.entries(cloud.mockScores)) {
      if (!entry || typeof entry !== 'object') continue;
      const cur = mergedMocks[id];
      const best = Math.max(cur?.best ?? 0, Math.min(10, Math.max(0, Number(entry.best) || 0)));
      const total = Math.max(cur?.total ?? 10, Math.max(1, Number(entry.total) || 10));
      const attempts = Math.max(cur?.attempts ?? 0, Math.max(0, Number(entry.attempts) || 0));
      mergedMocks[id] = { best, total, attempts };
    }
  }

  return {
    ...local,
    completedSections: Array.from(completedSet),
    languagesViewed: Array.from(langsSet),
    testsPassedAll: local.testsPassedAll || Boolean(cloud.testsPassedAll),
    testsRunCount: Math.max(local.testsRunCount, Math.max(0, Number(cloud.testsRunCount) || 0)),
    mockScores: mergedMocks,
    certRecipientName: local.certRecipientName.trim()
      ? local.certRecipientName
      : typeof cloud.certRecipientName === 'string'
        ? cloud.certRecipientName.slice(0, 48)
        : '',
  };
}

export interface NextJourneyStep {
  kind: 'section' | 'mocktests' | 'complete';
  tab: RequiredSectionId | 'mocktests';
  label: string;
  subtitle: string;
  stepNumber: number;
  totalSteps: number;
}

export function getNextIncompleteStep(gate: CompletionGateStatus): NextJourneyStep {
  const firstSectionIdx = gate.sections.findIndex((s) => !s.completed);
  if (firstSectionIdx >= 0) {
    const target = gate.sections[firstSectionIdx];
    return {
      kind: 'section',
      tab: target.id,
      label: target.label,
      subtitle: 'Complete this required module and mark it done.',
      stepNumber: gate.completedCount + 1,
      totalSteps: gate.totalRequired,
    };
  }
  const firstMock = gate.mocks.find((m) => !m.completed);
  if (firstMock) {
    return {
      kind: 'mocktests',
      tab: 'mocktests',
      label: firstMock.label,
      subtitle: 'Submit all 10 MCQs to record your score on your Certificate & LOR.',
      stepNumber: gate.completedCount + 1,
      totalSteps: gate.totalRequired,
    };
  }
  return {
    kind: 'complete',
    tab: 'mocktests',
    label: 'All 13 Requirements Complete',
    subtitle: 'Your verified Badge, Certificate & LOR PNG downloads are unlocked.',
    stepNumber: gate.totalRequired,
    totalSteps: gate.totalRequired,
  };
}

export interface MergedStats {
  totalScore: number;
  matchesPlayed: number;
  optimalClears: number;
  bestStreak: number;
  duelWins: number;
  testsPassedAll: boolean;
  testsRunCount: number;
  languagesViewedCount: number;
  mockTotalScore: number;
  mockMaxScore: number;
  mocksCompletedCount: number;
  xp: number;
  level: number;
  levelTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  levelProgressPct: number;
}

const LEVEL_TIERS = [
  { level: 1, minXp: 0, title: 'Apprentice' },
  { level: 2, minXp: 250, title: 'Cashier' },
  { level: 3, minXp: 650, title: 'Dispenser' },
  { level: 4, minXp: 1200, title: 'Tactician' },
  { level: 5, minXp: 2000, title: 'Vault Analyst' },
  { level: 6, minXp: 3200, title: 'Greedy Architect' },
  { level: 7, minXp: 4800, title: 'Master Banker' },
  { level: 8, minXp: 7000, title: 'Grandmaster' },
];

export function computeMergedStats(profile: UserProfile | null, local: LocalProgress): MergedStats {
  const totalScore = Math.max(profile?.totalScore ?? 0, local.localScore);
  const matchesPlayed = Math.max(profile?.matchesPlayed ?? 0, local.localMatches);
  const optimalClears = Math.max(profile?.optimalClears ?? 0, local.localOptimalClears);
  const bestStreak = Math.max(profile?.bestStreak ?? 0, local.localBestStreak);
  const duelWins = Math.max(profile?.duelWins ?? 0, local.localDuelWins);
  const languagesViewedCount = new Set(local.languagesViewed).size;
  const gate = evaluateCompletionGate(local);
  const mocksCompletedCount = gate.mocks.filter((m) => m.completed).length;

  const xp =
    Math.round(totalScore * 0.25) +
    matchesPlayed * 40 +
    optimalClears * 20 +
    bestStreak * 30 +
    duelWins * 120 +
    (local.testsPassedAll ? 150 : 0) +
    Math.min(languagesViewedCount, 4) * 25 +
    gate.mockTotalScore * 10;

  let tierIdx = 0;
  for (let i = LEVEL_TIERS.length - 1; i >= 0; i -= 1) {
    if (xp >= LEVEL_TIERS[i].minXp) {
      tierIdx = i;
      break;
    }
  }
  const currentTier = LEVEL_TIERS[tierIdx];
  const nextTier = LEVEL_TIERS[tierIdx + 1];
  const currentLevelXp = xp - currentTier.minXp;
  const span = nextTier ? nextTier.minXp - currentTier.minXp : 1000;
  const levelProgressPct = nextTier ? Math.min(100, Math.round((currentLevelXp / span) * 100)) : 100;

  return {
    totalScore,
    matchesPlayed,
    optimalClears,
    bestStreak,
    duelWins,
    testsPassedAll: local.testsPassedAll,
    testsRunCount: local.testsRunCount,
    languagesViewedCount,
    mockTotalScore: gate.mockTotalScore,
    mockMaxScore: gate.mockMaxScore,
    mocksCompletedCount,
    xp,
    level: currentTier.level,
    levelTitle: currentTier.title,
    currentLevelXp,
    nextLevelXp: nextTier ? nextTier.minXp : currentTier.minXp,
    levelProgressPct,
  };
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  tier: 'bronze' | 'silver' | 'gold' | 'emerald';
  unlocked: boolean;
  progressText: string;
  xpBonus: number;
}

export function evaluateBadges(stats: MergedStats): BadgeItem[] {
  return [
    {
      id: 'first-dispense',
      title: 'First Dispense',
      description: 'Complete your first solo or multiplayer ATM match.',
      tier: 'bronze',
      unlocked: stats.matchesPlayed >= 1,
      progressText: `${Math.min(stats.matchesPlayed, 1)}/1 match`,
      xpBonus: 40,
    },
    {
      id: 'test-verifier',
      title: 'Test Suite Verifier',
      description: 'Run and pass all 8 ATM problem test cases.',
      tier: 'silver',
      unlocked: stats.testsPassedAll,
      progressText: stats.testsPassedAll ? '8/8 passed' : 'Run suite in Learn',
      xpBonus: 150,
    },
    {
      id: 'polyglot-reader',
      title: 'Polyglot Engineer',
      description: 'Inspect complete solutions in all 4 languages (C, C++, Java, Python).',
      tier: 'silver',
      unlocked: stats.languagesViewedCount >= 4,
      progressText: `${Math.min(stats.languagesViewedCount, 4)}/4 languages`,
      xpBonus: 100,
    },
    {
      id: 'optimal-streak-5',
      title: 'Greedy Tactician',
      description: 'Chain 5 consecutive optimal minimum-notes withdrawals.',
      tier: 'gold',
      unlocked: stats.bestStreak >= 5,
      progressText: `${Math.min(stats.bestStreak, 5)}/5 streak`,
      xpBonus: 150,
    },
    {
      id: 'optimal-15',
      title: 'Zero Waste Vault',
      description: 'Clear 15 total rounds using the exact minimum note count.',
      tier: 'gold',
      unlocked: stats.optimalClears >= 15,
      progressText: `${Math.min(stats.optimalClears, 15)}/15 clears`,
      xpBonus: 300,
    },
    {
      id: 'duel-winner',
      title: 'Arena Duelist',
      description: 'Win a live 1v1 multiplayer Speed Duel.',
      tier: 'emerald',
      unlocked: stats.duelWins >= 1,
      progressText: `${Math.min(stats.duelWins, 1)}/1 duel win`,
      xpBonus: 120,
    },
    {
      id: 'xp-thousand',
      title: 'Vault Master',
      description: 'Reach 1,200 total XP (Level 4 Tactician).',
      tier: 'emerald',
      unlocked: stats.xp >= 1200,
      progressText: `${Math.min(stats.xp, 1200)}/1200 XP`,
      xpBonus: 200,
    },
    {
      id: 'streak-10',
      title: 'Unstoppable Cascade',
      description: 'Achieve a 10-round optimal note streak.',
      tier: 'emerald',
      unlocked: stats.bestStreak >= 10,
      progressText: `${Math.min(stats.bestStreak, 10)}/10 streak`,
      xpBonus: 300,
    },
  ];
}

// Deterministic FNV-1a checksum so QR verification URLs can be validated client-side
export function computeCertChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const unsigned = hash >>> 0;
  return unsigned.toString(36).toUpperCase().padStart(7, '0').slice(0, 7);
}

export interface CertificateData {
  id: string;
  name: string;
  level: number;
  levelTitle: string;
  xp: number;
  optimalClears: number;
  badgesUnlocked: number;
  mockScores: number[];
  mockTotalScore: number;
  mockMaxScore: number;
  issuedOn: string;
  sig: string;
  verifyUrl: string;
}

export function buildCertificate(
  name: string,
  stats: MergedStats,
  badgesUnlocked: number,
  baseUrl: string,
  issuedOn?: string,
  mockScoresList?: number[],
): CertificateData {
  const safeName = (name.trim() || 'CashQuest Challenger').slice(0, 48);
  const dateStr = issuedOn ?? new Date().toISOString().slice(0, 10);
  const mockScores =
    mockScoresList && mockScoresList.length === 5
      ? mockScoresList.map((s) => Math.max(0, Math.min(10, Math.round(s))))
      : [0, 0, 0, 0, 0];
  const mockTotalScore = mockScores.reduce((sum, s) => sum + s, 0);
  const msParam = mockScores.join(',');

  const core = `${safeName}|${stats.level}|${stats.xp}|${stats.optimalClears}|${badgesUnlocked}|${msParam}|${dateStr}|KAPIL`;
  const sig = computeCertChecksum(core);
  const id = `CQ-${stats.level}${sig}`;

  const params = new URLSearchParams({
    verify: id,
    name: safeName,
    lvl: String(stats.level),
    xp: String(stats.xp),
    opt: String(stats.optimalClears),
    bdg: String(badgesUnlocked),
    ms: msParam,
    dt: dateStr,
    sig,
  });

  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    id,
    name: safeName,
    level: stats.level,
    levelTitle: stats.levelTitle,
    xp: stats.xp,
    optimalClears: stats.optimalClears,
    badgesUnlocked,
    mockScores,
    mockTotalScore,
    mockMaxScore: 50,
    issuedOn: dateStr,
    sig,
    verifyUrl: `${cleanBase}/?${params.toString()}`,
  };
}

export interface ParsedVerification {
  id: string;
  name: string;
  level: number;
  levelTitle: string;
  xp: number;
  optimalClears: number;
  badgesUnlocked: number;
  mockScores: number[] | null;
  mockTotalScore: number | null;
  issuedOn: string;
  sig: string;
  valid: boolean;
}

export function parseVerifyParams(search: string): ParsedVerification | null {
  const params = new URLSearchParams(search);
  const id = params.get('verify');
  if (!id) return null;

  const name = (params.get('name') ?? 'Unknown').slice(0, 48);
  const level = Math.max(1, Math.min(8, Number(params.get('lvl')) || 1));
  const xp = Math.max(0, Number(params.get('xp')) || 0);
  const optimalClears = Math.max(0, Number(params.get('opt')) || 0);
  const badgesUnlocked = Math.max(0, Number(params.get('bdg')) || 0);
  const issuedOn = (params.get('dt') ?? '').slice(0, 10);
  const sig = (params.get('sig') ?? '').toUpperCase();
  const rawMs = params.get('ms');

  let mockScores: number[] | null = null;
  let mockTotalScore: number | null = null;
  if (rawMs) {
    const parts = rawMs.split(',').map((p) => Math.max(0, Math.min(10, Math.round(Number(p) || 0))));
    if (parts.length === 5) {
      mockScores = parts;
      mockTotalScore = parts.reduce((sum, s) => sum + s, 0);
    }
  }

  // Validate new format (with mock scores) or legacy format (without mock scores)
  const expectedCoreV2 = rawMs
    ? `${name}|${level}|${xp}|${optimalClears}|${badgesUnlocked}|${rawMs}|${issuedOn}|KAPIL`
    : `${name}|${level}|${xp}|${optimalClears}|${badgesUnlocked}|${issuedOn}|KAPIL`;
  const expectedSig = computeCertChecksum(expectedCoreV2);
  const expectedId = `CQ-${level}${expectedSig}`;
  const valid = sig === expectedSig && id === expectedId;
  const tier = LEVEL_TIERS.find((t) => t.level === level) ?? LEVEL_TIERS[0];

  return {
    id,
    name,
    level,
    levelTitle: tier.title,
    xp,
    optimalClears,
    badgesUnlocked,
    mockScores,
    mockTotalScore,
    issuedOn,
    sig,
    valid,
  };
}

export function getShareBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://cashquest.app';
  return `${window.location.origin}${window.location.pathname.replace(/\/+$/, '')}`;
}
