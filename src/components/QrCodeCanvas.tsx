import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeCanvasProps {
  value: string;
  size?: number;
  label?: string;
  darkColor?: string;
  lightColor?: string;
  className?: string;
}

export function QrCodeCanvas({
  value,
  size = 180,
  label = 'QR code',
  darkColor = '#060A0F',
  lightColor = '#F8FAFC',
  className = '',
}: QrCodeCanvasProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setError(false);
    void QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: darkColor,
        light: lightColor,
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value, size, darkColor, lightColor]);

  if (error) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-2xl border border-white/15 bg-slate-900/80 flex items-center justify-center p-4 text-center text-xs text-slate-400 ${className}`}
      >
        QR unavailable
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-2xl border border-white/10 bg-slate-900/60 flex items-center justify-center text-xs text-slate-500 ${className}`}
      >
        Generating...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={label}
      width={size}
      height={size}
      className={`rounded-2xl bg-slate-50 p-1.5 shadow-xl ${className}`}
    />
  );
}
