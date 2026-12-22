import QRCode from 'qrcode';
import { CASHQUEST_LOGO_URL } from '../components/CashQuestLogo';
import { formatCurrency } from './atmLogic';
import type { BadgeItem, CertificateData, MergedStats } from './progression';

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function triggerDownload(canvas: HTMLCanvasElement, fileName: string): void {
  const link = document.createElement('a');
  link.download = fileName;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function drawDemoWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  label = 'SAMPLE  ·  DEMO ONLY',
): void {
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-24 * Math.PI) / 180);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
  ctx.lineWidth = 3;
  const fontSize = Math.round(Math.min(width, height) * 0.068);
  ctx.font = `800 ${fontSize}px "JetBrains Mono", monospace`;

  const rowGap = fontSize * 3.1;
  for (let row = -2; row <= 2; row += 1) {
    const y = row * rowGap;
    if (row === 0) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.fillText(label, 0, y);
      ctx.strokeText(label, 0, y);
    } else {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.fillText(label, 0, y);
    }
  }
  ctx.restore();

  // Top amber banner
  ctx.save();
  ctx.fillStyle = 'rgba(245, 158, 11, 0.92)';
  ctx.fillRect(0, 0, width, 42);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#060A0F';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('DEMO SAMPLE PREVIEW  —  NOT AN ISSUED CREDENTIAL  —  FOR REVIEW ONLY', width / 2, 27);
  ctx.restore();
}

export async function downloadBadgePng(
  badge: BadgeItem,
  recipientName: string,
  stats: MergedStats,
  verifyUrl: string,
  isDemo = false,
): Promise<void> {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const accentMap = {
    bronze: '#F59E0B',
    silver: '#CBD5E1',
    gold: '#FACC15',
    emerald: '#34D399',
  };
  const accent = accentMap[badge.tier];

  // Background
  const bg = ctx.createRadialGradient(540, 320, 60, 540, 540, 760);
  bg.addColorStop(0, '#10202C');
  bg.addColorStop(0.55, '#091119');
  bg.addColorStop(1, '#05080D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Outer card frame
  drawRoundedRect(ctx, 56, 56, size - 112, size - 112, 48);
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 4;
  ctx.stroke();

  drawRoundedRect(ctx, 76, 76, size - 152, size - 152, 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`CASHQUEST  ·  ${badge.tier.toUpperCase()} BADGE`, 540, 148);

  // Logo emblem
  const logo = await loadImage(CASHQUEST_LOGO_URL);
  if (logo) {
    ctx.save();
    drawRoundedRect(ctx, 410, 198, 260, 260, 48);
    ctx.clip();
    ctx.drawImage(logo, 410, 198, 260, 260);
    ctx.restore();
    drawRoundedRect(ctx, 410, 198, 260, 260, 48);
    ctx.strokeStyle = `${accent}99`;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // Badge Title & Description
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 56px "Outfit", sans-serif';
  ctx.fillText(badge.title, 540, 548);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
  wrapText(ctx, badge.description, 540, 610, 760, 40);

  // Status + Recipient
  ctx.fillStyle = accent;
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(
    badge.unlocked ? `UNLOCKED  ·  +${badge.xpBonus} XP` : `${badge.progressText.toUpperCase()}  ·  +${badge.xpBonus} XP`,
    540,
    720,
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Awarded to`, 540, 790);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 34px "Outfit", sans-serif';
  ctx.fillText(recipientName.slice(0, 40), 540, 838);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(`Level ${stats.level} · ${formatCurrency(stats.xp)} XP`, 540, 882);

  // Mini QR bottom right
  const qrUrl = await QRCode.toDataURL(verifyUrl, {
    width: 180,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#060A0F', light: '#F8FAFC' },
  });
  const qrImg = await loadImage(qrUrl);
  if (qrImg) {
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRect(ctx, 845, 845, 130, 130, 14);
    ctx.fill();
    ctx.drawImage(qrImg, 853, 853, 114, 114);
  }

  // Footer
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 24px "Outfit", sans-serif';
  ctx.fillText('Powered by Kapil', 112, 932);
  ctx.fillStyle = '#64748B';
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillText(new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }), 112, 962);

  if (isDemo) {
    drawDemoWatermark(ctx, size, size, 'DEMO BADGE SAMPLE');
  }

  triggerDownload(canvas, `${isDemo ? 'DEMO-' : ''}CashQuest-Badge-${badge.id}.png`);
}

export interface MockScorePrintRow {
  label: string;
  score: number;
  total: number;
}

export async function downloadCertificatePng(
  cert: CertificateData,
  totalBadges: number,
  isDemo = false,
  mockRows?: MockScorePrintRow[],
): Promise<void> {
  const width = 1600;
  const height = 1000;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#060C14');
  bgGrad.addColorStop(0.55, '#0B1724');
  bgGrad.addColorStop(1, '#061511');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(280, 180, 40, 280, 180, 680);
  glow.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
  glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Borders
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  ctx.strokeStyle = 'rgba(52,211,153,0.48)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Official Logo top-left
  const logo = await loadImage(CASHQUEST_LOGO_URL);
  if (logo) {
    ctx.save();
    drawRoundedRect(ctx, 110, 108, 96, 96, 20);
    ctx.clip();
    ctx.drawImage(logo, 110, 108, 96, 96);
    ctx.restore();
    drawRoundedRect(ctx, 110, 108, 96, 96, 20);
    ctx.strokeStyle = 'rgba(52,211,153,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Watermark logo subtle center-right
  if (logo) {
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.drawImage(logo, 1080, 120, 420, 420);
    ctx.restore();
  }

  // Header
  ctx.fillStyle = '#34D399';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('CASHQUEST  ·  VERIFIED CERTIFICATE OF ACHIEVEMENT', 230, 148);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Minimum-Notes Greedy ATM Challenge · Web & Mobile Edition', 230, 186);

  // Recipient
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('This certifies that', 110, 326);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 70px "Outfit", sans-serif';
  ctx.fillText(cert.name, 110, 412);

  ctx.fillStyle = 'rgba(52,211,153,0.35)';
  ctx.fillRect(110, 444, 880, 2);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('has demonstrated proficiency in greedy currency denomination optimization,', 110, 502);
  ctx.fillText('algorithmic problem-solving, and live multiplayer challenges on CashQuest.', 110, 540);

  // Metrics
  const metrics = [
    { label: 'LEVEL', value: `${cert.level} · ${cert.levelTitle}` },
    { label: 'TOTAL XP', value: `${formatCurrency(cert.xp)} XP` },
    { label: 'OPTIMAL CLEARS', value: String(cert.optimalClears) },
    { label: 'BADGES', value: `${cert.badgesUnlocked}/${totalBadges}` },
  ];
  metrics.forEach((m, idx) => {
    const x = 110 + idx * 260;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(m.label, x, 622);
    ctx.fillStyle = '#34D399';
    ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.fillText(m.value, x, 665);
  });

  // 5 Mock Tests real score strip
  if (mockRows && mockRows.length > 0) {
    const totalGot = mockRows.reduce((s, r) => s + r.score, 0);
    const totalMax = mockRows.reduce((s, r) => s + r.total, 0);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(
      `MOCK ASSESSMENTS:  ${mockRows.map((r, i) => `T${i + 1}: ${r.score}/${r.total}`).join('  ·  ')}  ·  TOTAL: ${totalGot}/${totalMax}`,
      110,
      726,
    );
  }

  // QR Code
  const qrDataUrl = await QRCode.toDataURL(cert.verifyUrl, {
    width: 300,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#060A0F', light: '#F8FAFC' },
  });
  const qrImg = await loadImage(qrDataUrl);
  if (qrImg) {
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRect(ctx, 1188, 560, 270, 270, 20);
    ctx.fill();
    ctx.drawImage(qrImg, 1200, 572, 246, 246);
  }
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText('SCAN QR TO VERIFY', 1236, 862);

  // Founder Signature Block
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 42px Georgia, serif';
  ctx.fillText('Kapil', 110, 810);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(110, 822, 280, 1.5);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 20px "Outfit", sans-serif';
  ctx.fillText('Kapil · Founder, CashQuest', 110, 852);
  ctx.fillStyle = '#64748B';
  ctx.font = '400 16px "JetBrains Mono", monospace';
  ctx.fillText(`Powered by Kapil · Certificate ID: ${cert.id} · Issued ${cert.issuedOn}`, 110, 886);

  if (isDemo) {
    drawDemoWatermark(ctx, width, height, 'DEMO CERTIFICATE SAMPLE');
  }

  triggerDownload(canvas, `${isDemo ? 'DEMO-' : ''}CashQuest-Certificate-${cert.id}.png`);
}

export interface LorData {
  id: string;
  recipientName: string;
  recipientRole: string;
  organization: string;
  stats: MergedStats;
  badgesUnlocked: number;
  totalBadges: number;
  issuedOn: string;
  verifyUrl: string;
  sig: string;
  mockRows?: MockScorePrintRow[];
}

export async function downloadLorPng(lor: LorData, isDemo = false): Promise<void> {
  // Portrait A4 proportion 1240 x 1754
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Executive dark obsidian letterhead
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#070E16');
  bg.addColorStop(0.5, '#0B1622');
  bg.addColorStop(1, '#061310');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Borders
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = 'rgba(52,211,153,0.42)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Header Logo
  const logo = await loadImage(CASHQUEST_LOGO_URL);
  if (logo) {
    ctx.save();
    drawRoundedRect(ctx, 110, 108, 108, 108, 24);
    ctx.clip();
    ctx.drawImage(logo, 110, 108, 108, 108);
    ctx.restore();
    drawRoundedRect(ctx, 110, 108, 108, 108, 24);
    ctx.strokeStyle = 'rgba(52,211,153,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle background watermark
    ctx.save();
    ctx.globalAlpha = 0.04;
    ctx.drawImage(logo, 320, 560, 600, 600);
    ctx.restore();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px "Outfit", sans-serif';
  ctx.fillText('CashQuest', 244, 154);

  ctx.fillStyle = '#34D399';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('LETTER OF RECOMMENDATION  ·  POWERED BY KAPIL', 244, 188);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillText(`Ref: ${lor.id}   ·   Date: ${lor.issuedOn}`, 244, 214);

  // Divider
  ctx.fillStyle = 'rgba(52,211,153,0.35)';
  ctx.fillRect(110, 260, width - 220, 2);

  // Salutation
  let y = 338;
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 28px "Outfit", sans-serif';
  ctx.fillText('To Whom It May Concern,', 110, y);
  y += 62;

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 25px "Plus Jakarta Sans", sans-serif';
  const roleClause = lor.recipientRole ? `, ${lor.recipientRole}` : '';
  const orgClause = lor.organization ? ` (${lor.organization})` : '';

  const p1 = `It is my genuine pleasure to recommend ${lor.recipientName}${roleClause}${orgClause} for their analytical discipline, problem-solving accuracy, and active mastery on CashQuest, our interactive greedy algorithms and real-time ATM optimization platform.`;
  y = wrapText(ctx, p1, 110, y, width - 220, 42) + 28;

  const p2 = `Through competitive solo sprints, optimal-note streak challenges, live WebSocket multiplayer duels, and structured multi-language algorithm practice (C, C++, Java, and Python), ${lor.recipientName} achieved Level ${lor.stats.level} (${lor.stats.levelTitle}) with ${formatCurrency(lor.stats.xp)} total XP.`;
  y = wrapText(ctx, p2, 110, y, width - 220, 42) + 28;

  // Highlighted verified stats box
  drawRoundedRect(ctx, 110, y, width - 220, 170, 24);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const statsRow = [
    { label: 'LEVEL / XP', val: `L${lor.stats.level} · ${formatCurrency(lor.stats.xp)}` },
    { label: 'OPTIMAL CLEARS', val: String(lor.stats.optimalClears) },
    { label: 'BEST STREAK', val: String(lor.stats.bestStreak) },
    { label: 'BADGES', val: `${lor.badgesUnlocked}/${lor.totalBadges}` },
  ];
  statsRow.forEach((item, idx) => {
    const sx = 152 + idx * 245;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(item.label, sx, y + 66);
    ctx.fillStyle = '#34D399';
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillText(item.val, sx, y + 116);
  });

  y += 210;

  // Real 5 Mock Tests scorecard on LOR
  if (lor.mockRows && lor.mockRows.length > 0) {
    const totalGot = lor.mockRows.reduce((s, r) => s + r.score, 0);
    const totalMax = lor.mockRows.reduce((s, r) => s + r.total, 0);
    const pct = totalMax > 0 ? Math.round((totalGot / totalMax) * 100) : 0;

    drawRoundedRect(ctx, 110, y, width - 220, 128, 20);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#2DD4BF';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(`MOCK ASSESSMENT RESULTS (5 TESTS × 10 MCQs)  ·  TOTAL ${totalGot}/${totalMax} (${pct}%)`, 144, y + 38);

    lor.mockRows.forEach((row, idx) => {
      const mx = 144 + idx * 195;
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText(`TEST ${idx + 1}`, mx, y + 72);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(`${row.score}/${row.total}`, mx, y + 104);
    });

    y += 168;
  }

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  const p3 = `They consistently demonstrated sound computational thinking: evaluating constraints up to 1,000,000, validating edge cases, and selecting optimal minimum-note breakdowns under live time pressure. ${lor.recipientName} also unlocked ${lor.badgesUnlocked} of ${lor.totalBadges} verified achievement badges and reviewed ${lor.stats.languagesViewedCount} of 4 language implementations.`;
  y = wrapText(ctx, p3, 110, y, width - 220, 39) + 24;

  const p4 = `I wholeheartedly recommend ${lor.recipientName} for academic, internship, or software engineering opportunities requiring precision, algorithmic clarity, and calm execution under pressure.`;
  y = wrapText(ctx, p4, 110, y, width - 220, 39) + 44;

  // Closing & Signature
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Warm regards,', 110, y);
  y += 74;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 54px Georgia, serif';
  ctx.fillText('Kapil', 110, y);
  y += 20;
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(110, y, 320, 2);
  y += 34;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 26px "Outfit", sans-serif';
  ctx.fillText('Kapil', 110, y);
  y += 32;
  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Founder & Creator, CashQuest', 110, y);
  y += 30;
  ctx.fillStyle = '#34D399';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(`Powered by Kapil · Checksum ${lor.sig}`, 110, y);

  // Bottom-right QR code
  const qrDataUrl = await QRCode.toDataURL(lor.verifyUrl, {
    width: 280,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#060A0F', light: '#F8FAFC' },
  });
  const qrImg = await loadImage(qrDataUrl);
  if (qrImg) {
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRect(ctx, width - 350, height - 360, 240, 240, 20);
    ctx.fill();
    ctx.drawImage(qrImg, width - 338, height - 348, 216, 216);
  }
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('SCAN QR TO VERIFY LOR', width - 334, height - 92);

  if (isDemo) {
    drawDemoWatermark(ctx, width, height, 'DEMO LOR SAMPLE');
  }

  triggerDownload(canvas, `${isDemo ? 'DEMO-' : ''}CashQuest-LOR-${lor.id}.png`);
}
