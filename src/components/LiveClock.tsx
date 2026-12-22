import { useEffect, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';

export interface LiveDateTime {
  dateText: string;
  timeText: string;
  fullText: string;
  isoDate: string;
  timezone: string;
}

function formatNow(date: Date): LiveDateTime {
  const dateText = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  const timeText = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Local';
  return {
    dateText,
    timeText,
    fullText: `${dateText} · ${timeText}`,
    isoDate: date.toISOString(),
    timezone: tz,
  };
}

export function useLiveClock(): LiveDateTime {
  const [now, setNow] = useState<LiveDateTime>(() => formatNow(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(formatNow(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return now;
}

interface LiveClockProps {
  variant?: 'inline' | 'panel';
  className?: string;
}

export function LiveClock({ variant = 'inline', className = '' }: LiveClockProps) {
  const now = useLiveClock();

  if (variant === 'panel') {
    return (
      <div
        className={`glass-subtle rounded-2xl px-4 py-2.5 flex items-center gap-3 text-xs font-mono tabular-nums ${className}`}
      >
        <span className="inline-flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
          <Calendar className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          {now.dateText}
        </span>
        <span aria-hidden="true" className="text-white/20">
          |
        </span>
        <span className="inline-flex items-center gap-1.5 text-white font-semibold whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-teal-300 shrink-0" />
          {now.timeText}
        </span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 font-mono tabular-nums text-xs ${className}`}>
      <span className="text-slate-300">{now.dateText}</span>
      <span aria-hidden="true" className="text-slate-600">
        ·
      </span>
      <span className="text-emerald-300 font-medium">{now.timeText}</span>
    </span>
  );
}
