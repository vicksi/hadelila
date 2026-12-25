import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { HaDeBadge } from './HaDeLogo';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  showCenterLogo?: boolean;
  className?: string;
}

export function QrCodeSvg({ value, size = 160, showCenterLogo = true, className = '' }: QrCodeSvgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'HADE-INDONESIA', {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#0a0a0a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative bg-white rounded-xl p-1.5 shadow-inner border border-emerald-100 flex items-center justify-center ${className}`}
    >
      {dataUrl ? (
        <img src={dataUrl} alt={`QR Code ${value}`} className="w-full h-full object-contain rounded-lg" />
      ) : (
        <div className="w-full h-full bg-emerald-50 rounded-lg animate-pulse" />
      )}
      {showCenterLogo && dataUrl && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white p-1 rounded-lg shadow-sm">
            <HaDeBadge size={Math.round(size * 0.24)} />
          </div>
        </div>
      )}
    </div>
  );
}
