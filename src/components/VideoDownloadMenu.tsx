import { useRef, useState } from 'react';
import { CheckCircle2, Download, FileText, Loader2, X } from 'lucide-react';
import type { VoiceLanguage } from '../lib/introScript';
import type { VideoExportProgress, VideoExportResult } from '../lib/videoExport';

interface VideoDownloadMenuProps {
  title: string;
  onExportVideo: (
    lang: VoiceLanguage,
    onProgress: (p: VideoExportProgress) => void,
    signal: AbortSignal,
  ) => Promise<VideoExportResult>;
  onDownloadSrt: (lang: VoiceLanguage) => void;
}

const LANG_OPTIONS: Array<{ id: VoiceLanguage; label: string; sub: string }> = [
  { id: 'en', label: 'English Video', sub: '1280×720 HD · Real EN voiceover, captions & SFX' },
  { id: 'hi', label: 'Hindi Video (हिन्दी)', sub: '1280×720 HD · Real हिन्दी voiceover, captions & SFX' },
  { id: 'both', label: 'Bilingual (EN + हिन्दी)', sub: '1280×720 HD · Full EN + HI voiceovers & dual captions' },
];

export function VideoDownloadMenu({
  title,
  onExportVideo,
  onDownloadSrt,
}: VideoDownloadMenuProps) {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<VideoExportProgress | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const busy = progress !== null;

  const handleStartExport = async (lang: VoiceLanguage) => {
    setErrorMsg(null);
    setDoneMsg(null);
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress({ percent: 0, status: `Preparing ${lang.toUpperCase()} video...` });
    try {
      const result = await onExportVideo(lang, setProgress, controller.signal);
      setDoneMsg(
        result.hasVoiceover
          ? `Downloaded ${result.fileName} with embedded voiceover audio`
          : `Downloaded ${result.fileName}`,
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'Export cancelled.') {
        setErrorMsg('Video export cancelled.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to export video in this browser.');
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] border border-emerald-400/35 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        {busy ? `${progress.percent}%` : 'Download Video'}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setOpen(false);
          }}
        >
          <div className="glass-panel rounded-3xl w-full max-w-md p-6 space-y-5 border border-white/15 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-emerald-300">HD Offline Export</p>
                <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] disabled:opacity-40 cursor-pointer"
                aria-label="Close download menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {progress && (
              <div className="rounded-2xl bg-emerald-950/35 border border-emerald-400/35 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-emerald-200 font-medium">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {progress.status}
                  </span>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-150"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Keep this tab visible while the video and real voiceover track are rendered.
                </p>
              </div>
            )}

            {doneMsg && (
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-400/35 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="break-all">{doneMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl bg-rose-950/40 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">Download Animated Video</p>
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStartExport(opt.id)}
                  className="w-full text-left rounded-2xl p-3.5 bg-slate-950/75 hover:bg-emerald-950/35 border border-white/10 hover:border-emerald-400/40 transition-colors flex items-center justify-between gap-3 disabled:opacity-50 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{opt.label}</p>
                    <p className="text-[11px] text-slate-400">{opt.sub}</p>
                  </div>
                  <Download className="w-4 h-4 text-emerald-300 shrink-0" />
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <p className="text-xs font-medium text-slate-300">
                Timed Subtitles / Script (.SRT)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['en', 'hi', 'both'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onDownloadSrt(l)}
                    className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-teal-300" />
                    {l === 'en' ? 'EN .srt' : l === 'hi' ? 'HI .srt' : 'Both .srt'}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Exports a playable HD video (`.mp4`/`.webm`) with real studio English/Hindi
              voiceovers, burned-in captions, and ATM sound effects baked directly into the file.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
