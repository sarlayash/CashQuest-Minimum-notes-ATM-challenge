import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { getShareBaseUrl } from '../lib/progression';
import { usePWAInstall } from '../lib/usePWAInstall';
import { CashQuestLogo } from './CashQuestLogo';
import { QrCodeCanvas } from './QrCodeCanvas';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'button';
  label?: string;
}

export function PWAInstallButton({
  variant = 'navbar',
  label = 'Install App',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, swReady, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [activeOs, setActiveOs] = useState<'android' | 'ios' | 'desktop'>(
    isIOS ? 'ios' : isAndroid ? 'android' : 'android',
  );
  const [copied, setCopied] = useState(false);

  const installUrl = getShareBaseUrl();

  if (isInstalled && variant === 'navbar') return null;

  const handleTrigger = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) setShowGuide(true);
      return;
    }
    setActiveOs(isIOS ? 'ios' : isAndroid ? 'android' : 'desktop');
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      {variant === 'navbar' ? (
        <button
          type="button"
          onClick={() => void handleTrigger()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
          title="Install CashQuest mobile & desktop app"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{label}</span>
          <span className="sm:hidden">App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleTrigger()}
          disabled={isInstalled}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors min-h-[44px] disabled:opacity-70 cursor-pointer"
        >
          {isInstalled ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              App Installed
            </>
          ) : (
            <>
              <Smartphone className="w-4 h-4" />
              {isInstallable ? 'Install CashQuest App' : 'Get Mobile App'}
            </>
          )}
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="glass-panel rounded-3xl w-full max-w-lg max-h-[92dvh] overflow-y-auto p-6 space-y-5 border border-white/15 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <CashQuestLogo size={44} roundedClassName="rounded-xl" />
                <div>
                  <h3
                    id="pwa-install-title"
                    className="font-display text-xl font-semibold text-white"
                  >
                    Install CashQuest App
                  </h3>
                  <p className="text-xs text-emerald-300">
                    {swReady
                      ? 'Offline-ready PWA · Works on Android, iOS & Desktop'
                      : 'Installable Web App · Android, iOS & Desktop'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                aria-label="Close install dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInIframe && (
              <div className="rounded-2xl p-3.5 bg-amber-950/40 border border-amber-400/35 text-xs text-amber-100 leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>
                  Browser install prompts are blocked inside preview frames. Open CashQuest in its
                  own tab (or scan the QR below on your phone) to install it to your home screen.
                </span>
                <a
                  href={installUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 text-slate-950 font-semibold whitespace-nowrap shrink-0 hover:bg-amber-300 transition-colors"
                >
                  Open Tab
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Install Now (One Tap)
              </button>
            )}

            {/* OS Selector Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/70 border border-white/[0.08]">
              {(
                [
                  { id: 'android', label: 'Android', Icon: Smartphone },
                  { id: 'ios', label: 'iPhone / iPad', Icon: Share },
                  { id: 'desktop', label: 'Laptop / PC', Icon: Laptop },
                ] as const
              ).map(({ id, label: tabLabel, Icon }) => {
                const active = activeOs === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveOs(id)}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'bg-white/[0.12] text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="truncate">{tabLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-slate-950/60 border border-white/[0.08] p-4 text-sm text-slate-300 space-y-2 leading-relaxed">
              {activeOs === 'android' && (
                <>
                  <p className="font-semibold text-white">Install on Android (Chrome / Edge)</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
                    <li>Open CashQuest in Chrome using the QR code or link below.</li>
                    <li>
                      Tap the <strong className="text-white">⋮ Menu</strong> in the top-right corner.
                    </li>
                    <li>
                      Tap <strong className="text-emerald-300">Install app</strong> or{' '}
                      <strong className="text-emerald-300">Add to Home screen</strong>.
                    </li>
                    <li>Confirm — CashQuest appears on your home screen like a native app!</li>
                  </ol>
                </>
              )}

              {activeOs === 'ios' && (
                <>
                  <p className="font-semibold text-white">Install on iPhone / iPad (Safari)</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
                    <li>Open CashQuest in <strong className="text-white">Safari</strong> (not in-app browser).</li>
                    <li>
                      Tap the <strong className="text-white">Share</strong> icon in the toolbar.
                    </li>
                    <li>
                      Scroll down and tap{' '}
                      <strong className="text-emerald-300">Add to Home Screen</strong>.
                    </li>
                    <li>Tap <strong className="text-white">Add</strong> to launch CashQuest full-screen.</li>
                  </ol>
                </>
              )}

              {activeOs === 'desktop' && (
                <>
                  <p className="font-semibold text-white">Install on Windows / Mac (Chrome / Edge)</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm">
                    <li>Open CashQuest in its own Chrome or Edge browser tab.</li>
                    <li>
                      Click the <strong className="text-emerald-300">Install icon</strong> on the right
                      side of the address bar (or Menu → Save &amp; share → Install page as app).
                    </li>
                    <li>Launch CashQuest from your desktop, Dock, or Start Menu!</li>
                  </ol>
                </>
              )}
            </div>

            {/* Scan to Install on Phone */}
            <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-slate-950/60 border border-white/[0.08] p-4">
              <QrCodeCanvas value={installUrl} size={112} label="Scan to install CashQuest on phone" />
              <div className="space-y-2.5 text-center sm:text-left flex-1 min-w-0">
                <p className="font-display text-sm font-semibold text-white">
                  Scan on your phone to install
                </p>
                <p className="text-xs text-slate-400 break-all font-mono">{installUrl}</p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-medium text-white hover:bg-white/[0.14] transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Link Copied' : 'Copy Link'}
                  </button>
                  <a
                    href={installUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-interactive text-xs font-medium text-emerald-200 cursor-pointer"
                  >
                    Open Direct Link
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
