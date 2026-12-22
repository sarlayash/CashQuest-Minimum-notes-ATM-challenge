import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatCurrency } from '../lib/atmLogic';
import {
  downloadBadgePng,
  downloadCertificatePng,
  downloadLorPng,
  type LorData,
} from '../lib/documentExport';
import {
  buildCertificate,
  computeCertChecksum,
  evaluateBadges,
  getShareBaseUrl,
  type MergedStats,
} from '../lib/progression';
import { CashQuestLogo, CASHQUEST_LOGO_URL } from './CashQuestLogo';
import { QrCodeCanvas } from './QrCodeCanvas';

interface AwardsPanelProps {
  stats: MergedStats;
  recipientName: string;
  onChangeRecipientName: (name: string) => void;
  onOpenVerifyPreview: (verifySearch: string) => void;
}

const TIER_STYLES = {
  bronze: 'border-amber-600/35 text-amber-300 bg-amber-950/25',
  silver: 'border-slate-300/30 text-slate-200 bg-slate-800/40',
  gold: 'border-amber-400/40 text-amber-200 bg-amber-900/25',
  emerald: 'border-emerald-400/40 text-emerald-300 bg-emerald-950/35',
};

export function AwardsPanel({
  stats,
  recipientName,
  onChangeRecipientName,
  onOpenVerifyPreview,
}: AwardsPanelProps) {
  const [subTab, setSubTab] = useState<'badges' | 'certificate' | 'lor' | 'demo'>('badges');
  const [copiedLink, setCopiedLink] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // LOR fields
  const [recipientRole, setRecipientRole] = useState('Student & Developer');
  const [organization, setOrganization] = useState('');

  const badges = useMemo(() => evaluateBadges(stats), [stats]);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const cert = useMemo(
    () => buildCertificate(recipientName, stats, unlockedCount, getShareBaseUrl()),
    [recipientName, stats, unlockedCount],
  );

  const lorData: LorData = useMemo(() => {
    const safeName = (recipientName.trim() || 'CashQuest Challenger').slice(0, 48);
    const sig = computeCertChecksum(`LOR|${safeName}|${stats.level}|${stats.xp}|${cert.issuedOn}|KAPIL`);
    const id = `CQ-LOR-${sig}`;
    return {
      id,
      recipientName: safeName,
      recipientRole: recipientRole.trim().slice(0, 48),
      organization: organization.trim().slice(0, 60),
      stats,
      badgesUnlocked: unlockedCount,
      totalBadges: badges.length,
      issuedOn: cert.issuedOn,
      verifyUrl: cert.verifyUrl,
      sig,
    };
  }, [badges.length, cert.issuedOn, cert.verifyUrl, organization, recipientName, recipientRole, stats, unlockedCount]);

  // Watermarked Demo Samples data for reviewers
  const demoStats: MergedStats = useMemo(
    () => ({
      ...stats,
      level: 6,
      levelTitle: 'Vault Tactician',
      xp: 3450,
      nextLevelXp: 4500,
      levelProgressPct: 68,
      totalScore: 18420,
      matchesPlayed: 24,
      optimalClears: 112,
      bestStreak: 17,
      duelWins: 9,
      languagesViewedCount: 4,
      testsPassedAll: true,
    }),
    [stats],
  );

  const demoBadges = useMemo(() => evaluateBadges(demoStats), [demoStats]);
  const demoBadgeSample = demoBadges.find((b) => b.tier === 'gold') ?? demoBadges[0];
  const demoUnlockedCount = demoBadges.filter((b) => b.unlocked).length;
  const demoCert = useMemo(
    () => buildCertificate('Aarav Sharma (Sample)', demoStats, demoUnlockedCount, getShareBaseUrl()),
    [demoStats, demoUnlockedCount],
  );
  const demoLor: LorData = useMemo(() => {
    const sig = 'DEMO-SAMPLE';
    return {
      id: 'CQ-LOR-SAMPLE',
      recipientName: 'Aarav Sharma',
      recipientRole: 'B.Tech CSE Final Year',
      organization: 'CashQuest Demo Academy',
      stats: demoStats,
      badgesUnlocked: demoUnlockedCount,
      totalBadges: demoBadges.length,
      issuedOn: demoCert.issuedOn,
      verifyUrl: demoCert.verifyUrl,
      sig,
    };
  }, [demoBadges.length, demoCert.issuedOn, demoCert.verifyUrl, demoStats, demoUnlockedCount]);

  const handleCopyVerifyLink = async () => {
    try {
      await navigator.clipboard.writeText(cert.verifyUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportBadge = async (badgeId: string) => {
    const target = badges.find((b) => b.id === badgeId);
    if (!target) return;
    setBusyId(badgeId);
    try {
      await downloadBadgePng(target, cert.name, stats, cert.verifyUrl);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCert = async () => {
    setBusyId('certificate');
    try {
      await downloadCertificatePng(cert, badges.length);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportLor = async () => {
    setBusyId('lor');
    try {
      await downloadLorPng(lorData);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportDemo = async (kind: 'badge' | 'cert' | 'lor') => {
    setBusyId(`demo-${kind}`);
    try {
      if (kind === 'badge') {
        await downloadBadgePng(demoBadgeSample, demoLor.recipientName, demoStats, demoCert.verifyUrl, true);
      } else if (kind === 'cert') {
        await downloadCertificatePng(demoCert, demoBadges.length, true);
      } else {
        await downloadLorPng(demoLor, true);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* XP & Level Summary Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <CashQuestLogo size={56} roundedClassName="rounded-2xl" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-emerald-300">Progression & XP · Powered by Kapil</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                Level {stats.level} · {stats.levelTitle}
              </h2>
            </div>
          </div>
          <div className="text-left sm:text-right font-mono tabular-nums">
            <p className="text-3xl font-semibold text-emerald-300">{formatCurrency(stats.xp)} XP</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {stats.level < 8
                ? `${formatCurrency(Math.max(0, stats.nextLevelXp - stats.xp))} XP to Level ${stats.level + 1}`
                : 'Max level reached'}
            </p>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-white/[0.07] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
            style={{ width: `${stats.levelProgressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
            <span>Optimal: {stats.optimalClears}</span>
            <span aria-hidden="true">·</span>
            <span>Streak: {stats.bestStreak}</span>
            <span aria-hidden="true">·</span>
            <span>Duels: {stats.duelWins}</span>
            <span aria-hidden="true">·</span>
            <span>
              Badges: {unlockedCount}/{badges.length}
            </span>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-950/75 border border-white/[0.08] gap-1">
            {(
              [
                { id: 'badges', label: 'Badges', Icon: Award },
                { id: 'certificate', label: 'Certificate', Icon: ShieldCheck },
                { id: 'lor', label: 'LOR Letter', Icon: FileText },
                { id: 'demo', label: 'Demo Samples', Icon: Sparkles },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] whitespace-nowrap ${
                  subTab === id
                    ? id === 'demo'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recipient Name Editor (shared across Badges PNG, Certificate, LOR) */}
      <div className="glass-surface rounded-2xl p-4 sm:p-5 grid sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label htmlFor="award-name" className="block text-[11px] font-medium text-slate-400">
            Full name on badge, certificate & LOR
          </label>
          <input
            id="award-name"
            type="text"
            maxLength={48}
            value={recipientName}
            onChange={(e) => onChangeRecipientName(e.target.value)}
            placeholder="Enter full name"
            className="w-full h-10 px-3 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-400"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="lor-role" className="block text-[11px] font-medium text-slate-400">
            Role / title (for LOR)
          </label>
          <input
            id="lor-role"
            type="text"
            maxLength={48}
            value={recipientRole}
            onChange={(e) => setRecipientRole(e.target.value)}
            placeholder="e.g. CS Student / Developer"
            className="w-full h-10 px-3 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-400"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="lor-org" className="block text-[11px] font-medium text-slate-400">
            College / organization (optional)
          </label>
          <input
            id="lor-org"
            type="text"
            maxLength={60}
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="e.g. IIT Delhi / Acme Labs"
            className="w-full h-10 px-3 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-400"
          />
        </div>
      </div>

      {/* SUBTAB 1: Badges with Official Logo + PNG Download */}
      {subTab === 'badges' && (
        <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold text-white">Achievement badges</h2>
            <span className="font-mono text-xs text-emerald-300 tabular-nums">
              {unlockedCount} of {badges.length} unlocked · PNG downloadable
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl p-4 border transition-colors flex flex-col justify-between gap-4 ${
                  badge.unlocked
                    ? TIER_STYLES[badge.tier]
                    : 'border-white/[0.07] bg-white/[0.02] text-slate-400'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <CashQuestLogo
                      size={42}
                      roundedClassName="rounded-xl"
                      className={badge.unlocked ? '' : 'opacity-45 grayscale'}
                    />
                    {badge.unlocked ? (
                      <span className="text-[11px] font-mono uppercase tracking-wide text-emerald-300">
                        {badge.tier}
                      </span>
                    ) : (
                      <Lock className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-sm font-semibold text-white">{badge.title}</p>
                    <p className="text-xs text-slate-300/85 leading-relaxed">{badge.description}</p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2.5 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span>{badge.unlocked ? 'Unlocked' : badge.progressText}</span>
                    <span className="text-emerald-300">+{badge.xpBonus} XP</span>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === badge.id}
                    onClick={() => void handleExportBadge(badge.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-xs font-medium text-white transition-colors min-h-[38px] cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {busyId === badge.id ? 'Exporting...' : 'Download PNG'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 2: Logo-Enriched QR-Verified Certificate */}
      {subTab === 'certificate' && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-[#071018] via-[#0B1724] to-[#061511] p-6 sm:p-10 relative overflow-hidden">
            <img
              src={CASHQUEST_LOGO_URL}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute right-6 top-6 w-72 h-72 object-cover opacity-[0.06] rounded-3xl"
            />
            <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-5">
                <div className="flex items-center gap-3.5">
                  <CashQuestLogo size={54} roundedClassName="rounded-xl" />
                  <div>
                    <p className="font-mono text-[11px] tracking-widest text-emerald-300 uppercase">
                      CashQuest · Verified Certificate
                    </p>
                    <p className="text-xs text-slate-400">
                      Minimum-Notes Greedy ATM Challenge
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-400">This certifies that</p>
                  <p className="font-display text-3xl sm:text-4xl font-semibold text-white break-words">
                    {cert.name}
                  </p>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                  Has demonstrated proficiency in greedy currency denomination optimization across{' '}
                  {stats.matchesPlayed} match{stats.matchesPlayed === 1 ? '' : 'es'} and earned{' '}
                  {unlockedCount} verified badge{unlockedCount === 1 ? '' : 's'}.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-white/10 font-mono tabular-nums">
                  <div>
                    <p className="font-sans text-[11px] text-slate-400">Level</p>
                    <p className="text-base font-semibold text-white mt-0.5">{cert.level}</p>
                  </div>
                  <div>
                    <p className="font-sans text-[11px] text-slate-400">XP</p>
                    <p className="text-base font-semibold text-emerald-300 mt-0.5">
                      {formatCurrency(cert.xp)}
                    </p>
                  </div>
                  <div>
                    <p className="font-sans text-[11px] text-slate-400">ID</p>
                    <p className="text-sm font-semibold text-slate-200 mt-0.5">{cert.id}</p>
                  </div>
                  <div>
                    <p className="font-sans text-[11px] text-slate-400">Issued</p>
                    <p className="text-sm font-semibold text-slate-200 mt-0.5">{cert.issuedOn}</p>
                  </div>
                </div>
                <div className="pt-1 flex items-end justify-between flex-wrap gap-3">
                  <div>
                    <p className="font-serif italic text-2xl text-white">Kapil</p>
                    <p className="text-xs text-slate-400">
                      Founder, CashQuest · <span className="text-emerald-300">Powered by Kapil</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 flex flex-col items-center gap-3">
                <QrCodeCanvas
                  value={cert.verifyUrl}
                  size={168}
                  label={`Verify certificate ${cert.id}`}
                />
                <span className="text-[11px] font-mono text-slate-400 tracking-wide">
                  Scan QR to verify
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busyId === 'certificate'}
              onClick={() => void handleExportCert()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[44px] cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {busyId === 'certificate' ? 'Rendering PNG...' : 'Download Certificate PNG'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-interactive text-sm font-medium text-slate-200 min-h-[44px] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              type="button"
              onClick={handleCopyVerifyLink}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-interactive text-sm font-medium text-slate-200 min-h-[44px] cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              {copiedLink ? 'Link Copied' : 'Copy Verify URL'}
            </button>
            <button
              type="button"
              onClick={() => onOpenVerifyPreview(`?${cert.verifyUrl.split('?')[1] ?? ''}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-interactive text-sm font-medium text-teal-200 min-h-[44px] cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Preview Verification
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 3: Official Letter of Recommendation (LOR) */}
      {subTab === 'lor' && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="max-w-3xl mx-auto rounded-3xl border border-emerald-400/25 bg-gradient-to-b from-[#070E16] via-[#0B1622] to-[#061310] p-6 sm:p-10 space-y-6">
            {/* Letterhead */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-emerald-400/25">
              <div className="flex items-center gap-4">
                <CashQuestLogo size={58} roundedClassName="rounded-2xl" />
                <div>
                  <h3 className="font-display text-2xl font-semibold text-white">CashQuest</h3>
                  <p className="font-mono text-[11px] text-emerald-300 tracking-wide">
                    LETTER OF RECOMMENDATION · POWERED BY KAPIL
                  </p>
                  <p className="font-mono text-[11px] text-slate-400 mt-0.5 tabular-nums">
                    Ref: {lorData.id} · Issued {lorData.issuedOn}
                  </p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="space-y-4 text-sm sm:text-[15px] text-slate-300 leading-relaxed">
              <p className="font-display text-lg font-semibold text-white">
                To Whom It May Concern,
              </p>
              <p>
                It is my genuine pleasure to recommend{' '}
                <span className="text-white font-semibold">{lorData.recipientName}</span>
                {lorData.recipientRole ? `, ${lorData.recipientRole}` : ''}
                {lorData.organization ? ` (${lorData.organization})` : ''} for their analytical
                discipline, problem-solving accuracy, and active mastery on CashQuest, our
                interactive greedy algorithms and real-time ATM optimization platform.
              </p>
              <p>
                Through competitive solo sprints, optimal-note streak challenges, live multiplayer
                duels, and multi-language code study (C, C++, Java, and Python),{' '}
                {lorData.recipientName} achieved{' '}
                <span className="text-emerald-300 font-medium">
                  Level {stats.level} ({stats.levelTitle})
                </span>{' '}
                with <span className="font-mono text-white">{formatCurrency(stats.xp)} XP</span>,{' '}
                <span className="font-mono text-white">{stats.optimalClears}</span> optimal clears,
                and <span className="font-mono text-white">{unlockedCount}/{badges.length}</span>{' '}
                verified badges.
              </p>
              <p>
                I wholeheartedly recommend {lorData.recipientName} for academic, internship, or
                software engineering opportunities requiring precision, algorithmic clarity, and
                calm execution under pressure.
              </p>
            </div>

            {/* Footer signature + QR */}
            <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-1">
                <p className="text-xs text-slate-400">Warm regards,</p>
                <p className="font-serif italic text-3xl text-white pt-1">Kapil</p>
                <div className="w-40 h-px bg-white/25 my-1.5" />
                <p className="font-display text-sm font-semibold text-white">
                  Kapil · Founder & Creator, CashQuest
                </p>
                <p className="font-mono text-[11px] text-emerald-300">
                  Powered by Kapil · Checksum {lorData.sig}
                </p>
              </div>

              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <QrCodeCanvas
                  value={lorData.verifyUrl}
                  size={112}
                  label={`Verify LOR ${lorData.id}`}
                />
                <span className="font-mono text-[10px] text-slate-400">Scan to verify LOR</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={busyId === 'lor'}
              onClick={() => void handleExportLor()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[46px] cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {busyId === 'lor' ? 'Rendering LOR PNG...' : 'Download LOR PNG (A4)'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl glass-interactive text-sm font-medium text-slate-200 min-h-[46px] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print LOR
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 4: Watermarked Demo Samples (Badge, Certificate, LOR) for Review */}
      {subTab === 'demo' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-amber-400/35 bg-amber-950/25 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-display text-sm font-semibold text-amber-200">
                Watermarked demo samples for review
              </p>
              <p className="text-xs text-slate-300">
                Preview how earned CashQuest credentials look. Every preview and downloaded PNG is
                permanently stamped with a diagonal review watermark.
              </p>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-amber-300 shrink-0">
              Not an issued credential
            </span>
          </div>

          <div className="grid xl:grid-cols-12 gap-5 items-stretch">
            {/* Demo Badge */}
            <div className="xl:col-span-4 glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 border border-amber-400/25">
              <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-b from-[#10202C] via-[#091119] to-[#05080D] p-6 text-center space-y-3">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                >
                  <span className="-rotate-24 font-mono text-2xl font-extrabold tracking-widest text-amber-300/25 border-y-2 border-amber-300/30 py-1.5 px-6 whitespace-nowrap select-none">
                    DEMO SAMPLE
                  </span>
                </div>
                <p className="font-mono text-[10px] tracking-widest text-amber-300 uppercase">
                  CashQuest · Gold Badge Sample
                </p>
                <div className="flex justify-center">
                  <CashQuestLogo size={76} roundedClassName="rounded-2xl" />
                </div>
                <p className="font-display text-xl font-semibold text-white">
                  {demoBadgeSample.title}
                </p>
                <p className="text-xs text-slate-300">{demoBadgeSample.description}</p>
                <p className="font-mono text-xs text-emerald-300">
                  UNLOCKED · +{demoBadgeSample.xpBonus} XP
                </p>
                <p className="text-[11px] text-slate-400 pt-2 border-t border-white/10">
                  Awarded to <span className="text-white font-medium">Aarav Sharma</span> · Lvl 6
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === 'demo-badge'}
                onClick={() => void handleExportDemo('badge')}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs hover:bg-amber-300 transition-colors min-h-[42px] cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {busyId === 'demo-badge' ? 'Exporting...' : 'Download Demo Badge PNG'}
              </button>
            </div>

            {/* Demo Certificate */}
            <div className="xl:col-span-8 glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 border border-amber-400/25">
              <div className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#060C14] via-[#0B1724] to-[#061511] p-6 sm:p-8 flex-1 flex flex-col justify-between gap-5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-8 overflow-hidden"
                >
                  <span className="-rotate-20 font-mono text-3xl sm:text-5xl font-extrabold tracking-widest text-amber-300/20 border-y-2 border-amber-300/30 py-2 px-8 whitespace-nowrap select-none">
                    SAMPLE · FOR REVIEW
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <CashQuestLogo size={46} roundedClassName="rounded-xl" />
                    <div>
                      <p className="font-mono text-[10px] tracking-widest text-emerald-300 uppercase">
                        Verified Certificate Preview
                      </p>
                      <p className="text-xs text-slate-400">Minimum-Notes Greedy ATM Challenge</p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] px-2.5 py-1 rounded-md bg-amber-400/20 border border-amber-400/40 text-amber-200 uppercase">
                    Demo Watermark
                  </span>
                </div>

                <div className="relative z-10 grid sm:grid-cols-12 gap-5 items-end">
                  <div className="sm:col-span-8 space-y-2.5">
                    <p className="text-xs text-slate-400">This certifies that</p>
                    <p className="font-display text-2xl sm:text-4xl font-semibold text-white">
                      Aarav Sharma
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Demonstrated mastery in greedy currency optimization across 24 matches,
                      112 optimal clears, and {demoUnlockedCount}/{demoBadges.length} badges.
                    </p>
                    <div className="flex flex-wrap gap-5 pt-2 font-mono text-xs tabular-nums">
                      <span className="text-emerald-300 font-semibold">Level 6 · 3,450 XP</span>
                      <span className="text-slate-300">ID: {demoCert.id}</span>
                      <span className="text-slate-400">Signed: Kapil</span>
                    </div>
                  </div>
                  <div className="sm:col-span-4 flex flex-col items-center sm:items-end gap-1.5">
                    <QrCodeCanvas value={demoCert.verifyUrl} size={104} label="Demo certificate QR" />
                    <span className="font-mono text-[10px] text-slate-400">Sample QR verify</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={busyId === 'demo-cert'}
                onClick={() => void handleExportDemo('cert')}
                className="w-full sm:w-auto sm:self-start inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs hover:bg-amber-300 transition-colors min-h-[42px] cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {busyId === 'demo-cert' ? 'Rendering PNG...' : 'Download Demo Certificate PNG'}
              </button>
            </div>
          </div>

          {/* Demo LOR */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5 border border-amber-400/25">
            <div className="relative max-w-3xl mx-auto overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-b from-[#070E16] via-[#0B1622] to-[#061310] p-6 sm:p-8 space-y-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
              >
                <span className="-rotate-22 font-mono text-3xl sm:text-5xl font-extrabold tracking-widest text-amber-300/20 border-y-2 border-amber-300/30 py-2 px-8 whitespace-nowrap select-none">
                  DEMO LOR SAMPLE
                </span>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-4 pb-4 border-b border-emerald-400/20 flex-wrap">
                <div className="flex items-center gap-3.5">
                  <CashQuestLogo size={48} roundedClassName="rounded-xl" />
                  <div>
                    <p className="font-display text-xl font-semibold text-white">CashQuest</p>
                    <p className="font-mono text-[10px] text-emerald-300 tracking-wide">
                      LETTER OF RECOMMENDATION · DEMO PREVIEW
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] text-amber-200 uppercase">
                  Ref: {demoLor.id}
                </span>
              </div>

              <div className="relative z-10 space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p className="font-display text-base font-semibold text-white">
                  To Whom It May Concern,
                </p>
                <p>
                  This watermarked sample illustrates the executive Letter of Recommendation issued
                  by CashQuest (Powered by Kapil) for <strong className="text-white">Aarav Sharma</strong>,
                  B.Tech CSE Final Year, highlighting Level 6 (Vault Tactician), 3,450 XP, 112
                  optimal clears, and {demoUnlockedCount}/{demoBadges.length} unlocked badges.
                </p>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-4 pt-3 border-t border-white/10">
                <div>
                  <p className="font-serif italic text-2xl text-white">Kapil</p>
                  <p className="text-xs text-slate-400">
                    Founder &amp; Creator, CashQuest · Powered by Kapil
                  </p>
                </div>
                <QrCodeCanvas value={demoLor.verifyUrl} size={86} label="Demo LOR QR" />
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                disabled={busyId === 'demo-lor'}
                onClick={() => void handleExportDemo('lor')}
                className="inline-flex items-center gap-2 py-2.5 px-6 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs hover:bg-amber-300 transition-colors min-h-[42px] cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {busyId === 'demo-lor' ? 'Rendering PNG...' : 'Download Demo LOR PNG (Watermarked)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
