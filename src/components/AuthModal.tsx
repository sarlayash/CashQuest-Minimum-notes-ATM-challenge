import { useEffect, useState } from 'react';
import { Loader2, ShieldCheck, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { CashQuestLogo } from './CashQuestLogo';
import { formatAuthError, signInWithGoogle } from '../lib/firebase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open, submitting]);

  if (!open) return null;

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await signInWithGoogle();
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-white/12 bg-[#080E16]/95 shadow-2xl p-6 sm:p-8 space-y-6 relative text-center">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-xl glass-interactive flex items-center justify-center text-slate-300 hover:text-white cursor-pointer disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center gap-3.5">
          <CashQuestLogo size={56} roundedClassName="rounded-2xl" />
          <div className="space-y-1.5">
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-white">
              Sign in with Google
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xs mx-auto leading-relaxed">
              CashQuest uses verified Google Sign-In exclusively to secure your XP, mock test
              scores, badges, certificates, and LOR.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={submitting}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white text-slate-950 font-semibold text-sm flex items-center justify-center gap-2.5 hover:bg-slate-100 transition-colors disabled:opacity-60 cursor-pointer shadow-lg"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
          )}
          <span>{submitting ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        {error && (
          <div className="rounded-xl px-4 py-3 bg-rose-950/55 border border-rose-400/35 text-xs text-rose-200 leading-relaxed text-left">
            {error}
          </div>
        )}

        <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span>Google accounts only · No password stored by CashQuest</span>
        </p>
      </div>
    </div>
  );
}
