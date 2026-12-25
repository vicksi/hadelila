import React from 'react';

interface HaDeLogoProps {
  variant?: 'dark' | 'light' | 'icon-only';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

/**
 * Exact HaDe Logo from HADE INDONESIA mockups:
 * Rounded black square containing 2x2 grid: H (#ff1d1d), a (#ffcc00), D (#13b10a), e (#1e90ff)
 */
export function HaDeBadge({ size = 44, className = '' }: { size?: number; className?: string }) {
  const fontSize = Math.round(size * 0.44);
  return (
    <div
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-[22%] bg-black shadow-md flex items-center justify-center select-none overflow-hidden ${className}`}
      aria-label="Logo HaDe"
    >
      <div
        className="grid grid-cols-2 grid-rows-2 w-full h-full items-center justify-items-center font-extrabold leading-none tracking-tight p-[6%]"
        style={{ fontSize }}
      >
        <span style={{ color: '#ff1d1d' }} className="translate-y-[2%]">H</span>
        <span style={{ color: '#ffcc00' }} className="translate-y-[2%]">a</span>
        <span style={{ color: '#13b10a' }} className="-translate-y-[3%]">D</span>
        <span style={{ color: '#1e90ff' }} className="-translate-y-[3%]">e</span>
      </div>
    </div>
  );
}

export function LeafAccent({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 22" fill="none" className={className} aria-hidden="true">
      <path
        d="M2 19C8 19 14 14 19 8C23 3.5 29 1.5 34 2C32 9 27 16 18 19C12 21 6 21 2 19Z"
        fill="url(#leafGrad)"
      />
      <path
        d="M4 18C12 15 21 10 29 4"
        stroke="rgba(255,255,255,0.65)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="leafGrad" x1="2" y1="20" x2="34" y2="2" gradientUnits="userSpaceOnUse">
          <stop stopColor="#15803d" />
          <stop offset="1" stopColor="#4ade80" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function HaDeLogo({ variant = 'dark', size = 'md', showTagline = true, className = '' }: HaDeLogoProps) {
  const iconPx = size === 'sm' ? 36 : size === 'lg' ? 54 : 44;
  if (variant === 'icon-only') {
    return <HaDeBadge size={iconPx} className={className} />;
  }

  const isLight = variant === 'light';
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <HaDeBadge size={iconPx} />
      <div className="leading-none">
        <div
          className={`font-extrabold tracking-tight ${
            size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-[18px]'
          } ${isLight ? 'text-white' : 'text-neutral-950'}`}
        >
          HADE
        </div>
        <div
          className={`font-extrabold tracking-tight ${
            size === 'sm' ? 'text-[11px]' : size === 'lg' ? 'text-[15px]' : 'text-[13px]'
          } ${isLight ? 'text-white/95' : 'text-neutral-900'}`}
        >
          INDONESIA
        </div>
        {showTagline && (
          <div className="flex items-center gap-1 mt-0.5">
            <span
              className={`italic font-semibold ${
                size === 'sm' ? 'text-[9px]' : 'text-[10.5px]'
              } ${isLight ? 'text-emerald-200' : 'text-green-700'}`}
            >
              Spunbond bag center
            </span>
            <LeafAccent className="w-4 h-3 -mt-0.5" />
          </div>
        )}
      </div>
    </div>
  );
}
