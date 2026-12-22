import { useState } from 'react';
import logoImg from '../assets/images/cashquest_app_logo_1797946951670.jpg';

export const CASHQUEST_LOGO_URL = logoImg;

interface CashQuestLogoProps {
  size?: number;
  className?: string;
  roundedClassName?: string;
  alt?: string;
}

export function CashQuestLogo({
  size = 40,
  className = '',
  roundedClassName = 'rounded-xl',
  alt = 'CashQuest logo',
}: CashQuestLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`${roundedClassName} bg-gradient-to-br from-emerald-500/30 to-slate-800 border border-emerald-400/40 flex items-center justify-center font-display font-bold text-white shrink-0 ${className}`}
      >
        <span style={{ fontSize: Math.max(10, Math.round(size * 0.36)) }}>CQ</span>
      </div>
    );
  }

  return (
    <img
      src={CASHQUEST_LOGO_URL}
      alt={alt}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`${roundedClassName} object-cover shrink-0 border border-white/15 shadow-md ${className}`}
    />
  );
}
