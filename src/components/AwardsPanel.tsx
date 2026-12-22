import { useMemo, useState } from 'react';
import { Award, Check, Copy, Download, ExternalLink, Lock, Printer, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import { formatCurrency } from '../lib/atmLogic';
import {
  buildCertificate,
  evaluateBadges,
  getShareBaseUrl,
  type MergedStats,
} from '../lib/progression';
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
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const badges = useMemo(() => evaluateBadges(stats), [stats]);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const cert = useMemo(
    () => buildCertificate(recipientName, stats, unlockedCount, getShareBaseUrl()),
    [recipientName, stats, unlockedCount],
  );

  const handleCopyVerifyLink = async () => {
    try {
      await navigator.clipboard.writeText(cert.verifyUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadCertificatePng = async () => {
    setDownloading(true);
    try {
      const width = 1600;
      const height = 1000;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Dark glassmorphic luxury background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#070D14');
      bgGrad.addColorStop(0.55, '#0B1622');
      bgGrad.addColorStop(1, '#061311');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural radial highlight
      const glow = ctx.createRadialGradient(280, 180, 40, 280, 180, 620);
      glow.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
      glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Outer border
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 3;
      ctx.strokeRect(48, 48, width - 96, height - 96);

      ctx.strokeStyle = 'rgba(52,211,153,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(64, 64, width - 128, height - 128);

      // Brand header
      ctx.fillStyle = '#34D399';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('CASHQUEST  ·  VERIFIED CERTIFICATE OF ACHIEVEMENT', 110, 150);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Minimum-Notes Greedy ATM Challenge', 110, 190);

      // Recipient
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Awarded to', 110, 320);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 68px "Outfit", sans-serif';
      ctx.fillText(cert.name, 110, 405);

      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(110, 438, 860, 2);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        `For demonstrating mastery in greedy currency denomination optimization`,
        110,
        498,
      );
      ctx.fillText(
        `across solo speed sprints, optimal streaks, and live multiplayer challenges.`,
        110,
        536,
      );

      // Metrics row
      const metrics = [
        { label: 'LEVEL', value: `${cert.level} · ${cert.levelTitle}` },
        { label: 'TOTAL XP', value: `${formatCurrency(cert.xp)} XP` },
        { label: 'OPTIMAL CLEARS', value: String(cert.optimalClears) },
        { label: 'BADGES', value: `${cert.badgesUnlocked}/${badges.length}` },
      ];
      metrics.forEach((m, idx) => {
        const x = 110 + idx * 265;
        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 16px "JetBrains Mono", monospace';
        ctx.fillText(m.label, x, 650);
        ctx.fillStyle = '#34D399';
        ctx.font = '700 32px "JetBrains Mono", monospace';
        ctx.fillText(m.value, x, 696);
      });

      // QR code
      const qrDataUrl = await QRCode.toDataURL(cert.verifyUrl, {
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#060A0F', light: '#F8FAFC' },
      });
      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error('QR load failed'));
        qrImg.src = qrDataUrl;
      });
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(1188, 560, 270, 270);
      ctx.drawImage(qrImg, 1200, 572, 246, 246);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 16px "JetBrains Mono", monospace';
      ctx.fillText('SCAN TO VERIFY', 1244, 862);

      // Footer signatures
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 26px "Outfit", sans-serif';
      ctx.fillText('Powered by Kapil', 110, 825);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '400 18px "JetBrains Mono", monospace';
      ctx.fillText(`Certificate ID: ${cert.id}  ·  Issued ${cert.issuedOn}`, 110, 864);

      const link = document.createElement('a');
      link.download = `CashQuest-Certificate-${cert.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* XP & Level Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-300">Progression & XP</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Level {stats.level} · {stats.levelTitle}
            </h2>
            <p className="text-sm text-slate-400">
              Earn XP from optimal withdrawals, multiplayer duel wins, reading all 4 language
              solutions, and passing the full test suite.
            </p>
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

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
          <span>Optimal clears: {stats.optimalClears}</span>
          <span aria-hidden="true">·</span>
          <span>Best streak: {stats.bestStreak}</span>
          <span aria-hidden="true">·</span>
          <span>Duel wins: {stats.duelWins}</span>
          <span aria-hidden="true">·</span>
          <span>
            Badges: {unlockedCount}/{badges.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>Languages viewed: {stats.languagesViewedCount}/4</span>
        </div>
      </div>

      {/* Achievement Badges Grid */}
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-white">Achievement badges</h2>
          <span className="font-mono text-xs text-emerald-300 tabular-nums">
            {unlockedCount} of {badges.length} unlocked
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-2xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                badge.unlocked
                  ? TIER_STYLES[badge.tier]
                  : 'border-white/[0.07] bg-white/[0.02] text-slate-400 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="font-display text-sm font-semibold text-white">{badge.title}</p>
                  <p className="text-xs text-slate-300/85 leading-relaxed">{badge.description}</p>
                </div>
                {badge.unlocked ? (
                  <Award className="w-5 h-5 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 shrink-0 text-slate-500" />
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-2 border-t border-white/[0.08]">
                <span>{badge.unlocked ? 'Unlocked' : badge.progressText}</span>
                <span className="text-emerald-300">+{badge.xpBonus} XP</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* QR Verified Certificate */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-medium text-teal-300 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              QR code verified credential
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              CashQuest certificate
            </h2>
            <p className="text-sm text-slate-400">
              Generate a personalized certificate with a scannable QR verification code signed with
              your live XP, level, and badge count.
            </p>
          </div>
          <div className="w-full sm:w-64 space-y-1.5">
            <label htmlFor="cert-name" className="block text-xs text-slate-400">
              Recipient name
            </label>
            <input
              id="cert-name"
              type="text"
              maxLength={48}
              value={recipientName}
              onChange={(e) => onChangeRecipientName(e.target.value)}
              placeholder="Enter full name"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {/* Certificate Preview Card */}
        <div className="rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#081018] via-[#0B1723] to-[#071512] p-6 sm:p-10 relative overflow-hidden">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              <p className="font-mono text-[11px] tracking-widest text-emerald-300 uppercase">
                CashQuest · Verified Achievement Certificate
              </p>
              <div className="space-y-1.5">
                <p className="text-xs text-slate-400">Awarded to</p>
                <p className="font-display text-3xl sm:text-4xl font-semibold text-white break-words">
                  {cert.name}
                </p>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                Recognized for completing CashQuest minimum-notes ATM challenges using the optimal
                greedy denomination algorithm across {stats.matchesPlayed} match
                {stats.matchesPlayed === 1 ? '' : 'es'} and {unlockedCount} earned badge
                {unlockedCount === 1 ? '' : 's'}.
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
                  <p className="font-sans text-[11px] text-slate-400">Certificate ID</p>
                  <p className="text-sm font-semibold text-slate-200 mt-0.5">{cert.id}</p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-slate-400">Issued</p>
                  <p className="text-sm font-semibold text-slate-200 mt-0.5">{cert.issuedOn}</p>
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Issued by <span className="font-semibold text-white">Powered by Kapil</span> ·
                Checksum <span className="font-mono text-emerald-300">{cert.sig}</span>
              </p>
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

        {/* Certificate Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadCertificatePng()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[44px] cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Rendering PNG...' : 'Download PNG'}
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
    </div>
  );
}
