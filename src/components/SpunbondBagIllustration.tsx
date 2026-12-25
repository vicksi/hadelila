import React from 'react';
import { BagModelCode } from '../types/hade';

interface SpunbondBagProps {
  model: BagModelCode;
  colorHex?: string;
  printStyle?: 'none' | 'hade' | 'your-logo' | 'company' | 'event';
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

function adjustBrightness(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function isVeryLight(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 > 215;
}

/**
 * Crisp realistic vector spunbond bag illustrations matching the exact HADE mockups:
 * HBPA (Box Press), HLS (Lipat Samping), Oval (D-Cut), Thermal Bag (zipper & insulated body), Custom Sablon
 */
export function SpunbondBagIllustration({
  model,
  colorHex = '#13a10e',
  printStyle = 'none',
  className = '',
  size = 'md',
}: SpunbondBagProps) {
  const frontColor = colorHex;
  const sideColor = adjustBrightness(colorHex, 0.78);
  const innerColor = adjustBrightness(colorHex, 0.62);
  const handleColor = adjustBrightness(colorHex, 0.92);
  const strokeColor = isVeryLight(colorHex) ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0.08)';
  const sizeClass =
    size === 'xs'
      ? 'w-12 h-12'
      : size === 'sm'
      ? 'w-20 h-20'
      : size === 'lg'
      ? 'w-44 h-44'
      : size === 'xl'
      ? 'w-56 h-56'
      : 'w-28 h-28';

  const renderPrint = (cx: number, cy: number, boxW = 54) => {
    if (printStyle === 'none') return null;
    if (printStyle === 'hade') {
      const x = cx - boxW / 2;
      const y = cy - boxW / 2;
      return (
        <g>
          <rect x={x} y={y} width={boxW} height={boxW} rx={boxW * 0.22} fill="#080808" />
          <text
            x={cx - boxW * 0.2}
            y={cy - boxW * 0.04}
            fill="#ff1d1d"
            fontWeight="900"
            fontSize={boxW * 0.42}
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            H
          </text>
          <text
            x={cx + boxW * 0.21}
            y={cy - boxW * 0.04}
            fill="#ffcc00"
            fontWeight="900"
            fontSize={boxW * 0.42}
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            a
          </text>
          <text
            x={cx - boxW * 0.2}
            y={cy + boxW * 0.35}
            fill="#13b10a"
            fontWeight="900"
            fontSize={boxW * 0.42}
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            D
          </text>
          <text
            x={cx + boxW * 0.21}
            y={cy + boxW * 0.35}
            fill="#1e90ff"
            fontWeight="900"
            fontSize={boxW * 0.42}
            textAnchor="middle"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            e
          </text>
        </g>
      );
    }
    if (printStyle === 'your-logo') {
      return (
        <g>
          <rect
            x={cx - 28}
            y={cy - 22}
            width="56"
            height="44"
            rx="6"
            fill="rgba(255,255,255,0.12)"
            stroke={isVeryLight(colorHex) ? '#374151' : '#ffffff'}
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <text
            x={cx}
            y={cy - 3}
            fill={isVeryLight(colorHex) ? '#111827' : '#ffffff'}
            fontWeight="800"
            fontSize="13"
            textAnchor="middle"
          >
            Your
          </text>
          <text
            x={cx}
            y={cy + 13}
            fill={isVeryLight(colorHex) ? '#111827' : '#ffffff'}
            fontWeight="800"
            fontSize="13"
            textAnchor="middle"
          >
            Logo
          </text>
        </g>
      );
    }
    if (printStyle === 'company') {
      return (
        <g>
          <path
            d={`M${cx - 12} ${cy - 6} C${cx - 12} ${cy - 18}, ${cx} ${cy - 24}, ${cx} ${cy - 12} C${cx} ${cy - 24}, ${cx + 14} ${cy - 18}, ${cx + 14} ${cy - 6} C${cx + 4} ${cy + 2}, ${cx - 4} ${cy + 2}, ${cx - 12} ${cy - 6}Z`}
            fill={isVeryLight(colorHex) ? '#15803d' : '#ffffff'}
          />
          <text
            x={cx}
            y={cy + 12}
            fill={isVeryLight(colorHex) ? '#111827' : '#ffffff'}
            fontWeight="800"
            fontSize="10"
            textAnchor="middle"
            letterSpacing="0.5"
          >
            COMPANY
          </text>
          <text
            x={cx}
            y={cy + 22}
            fill={isVeryLight(colorHex) ? '#4b5563' : 'rgba(255,255,255,0.8)'}
            fontWeight="600"
            fontSize="6.5"
            textAnchor="middle"
          >
            Your Tagline
          </text>
        </g>
      );
    }
    return (
      <g>
        <circle cx={cx - 10} cy={cy - 12} r="4" fill="#ef4444" />
        <circle cx={cx} cy={cy - 16} r="4" fill="#22c55e" />
        <circle cx={cx + 10} cy={cy - 12} r="4" fill="#f59e0b" />
        <path d={`M${cx - 14} ${cy - 2} Q${cx} ${cy - 12} ${cx + 14} ${cy - 2}`} stroke="#16a34a" strokeWidth="3" fill="none" />
        <text
          x={cx}
          y={cy + 11}
          fill={isVeryLight(colorHex) ? '#111827' : '#ffffff'}
          fontWeight="800"
          fontSize="11"
          textAnchor="middle"
        >
          EVENT
        </text>
        <text
          x={cx}
          y={cy + 21}
          fill={isVeryLight(colorHex) ? '#374151' : 'rgba(255,255,255,0.85)'}
          fontWeight="600"
          fontSize="7"
          textAnchor="middle"
        >
          COMPANY
        </text>
      </g>
    );
  };

  if (model === 'OVAL') {
    return (
      <svg viewBox="0 0 180 180" className={`${sizeClass} drop-shadow-sm ${className}`}>
        <ellipse cx="90" cy="164" rx="46" ry="7" fill="rgba(0,0,0,0.12)" />
        {/* Back edge */}
        <path d="M40 24 L136 22 L144 156 L46 160 Z" fill={sideColor} stroke={strokeColor} strokeWidth="1" />
        {/* Front panel */}
        <path d="M44 26 L142 24 L144 158 L46 160 Z" fill={frontColor} stroke={strokeColor} strokeWidth="1" />
        {/* Top subtle crease */}
        <line x1="45" y1="32" x2="142" y2="30" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
        {/* Oval D-cut handle hole */}
        <rect x="74" y="42" width="38" height="11" rx="5.5" fill="#f1f5f9" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />
        {/* Soft highlight */}
        <rect x="46" y="34" width="16" height="120" fill="rgba(255,255,255,0.08)" />
        {renderPrint(94, 102, 48)}
      </svg>
    );
  }

  if (model === 'THERMAL') {
    return (
      <svg viewBox="0 0 180 180" className={`${sizeClass} drop-shadow-md ${className}`}>
        <ellipse cx="92" cy="158" rx="64" ry="9" fill="rgba(0,0,0,0.16)" />
        {/* Back handle */}
        <path d="M62 66 C60 22, 118 22, 122 64" fill="none" stroke={innerColor} strokeWidth="8" strokeLinecap="round" />
        {/* Side gusset */}
        <path d="M24 72 L52 60 L54 142 L24 148 Z" fill={sideColor} stroke={strokeColor} strokeWidth="1" />
        {/* Top lid */}
        <path d="M24 72 L52 60 L154 64 L144 78 Z" fill={adjustBrightness(colorHex, 1.12)} stroke={strokeColor} strokeWidth="1" />
        {/* Front insulated body */}
        <path d="M52 78 L154 64 L154 144 L54 156 Z" fill={frontColor} stroke={strokeColor} strokeWidth="1" />
        {/* Side fold correction */}
        <path d="M24 72 L54 78 L54 156 L24 144 Z" fill={sideColor} stroke={strokeColor} strokeWidth="1" />
        {/* Zipper seam */}
        <path d="M24 80 L54 87 L154 74" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="2.2" strokeDasharray="3 2" />
        {/* Metal zipper pull */}
        <rect x="20" y="79" width="5" height="10" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
        {/* Front handle */}
        <path d="M68 82 C66 28, 128 24, 134 74" fill="none" stroke={handleColor} strokeWidth="9" strokeLinecap="round" />
        <path d="M68 82 C66 28, 128 24, 134 74" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="9" strokeLinecap="round" strokeDasharray="2 4" opacity="0.25" />
        {/* Stitching lines */}
        <line x1="60" y1="88" x2="60" y2="152" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
        <line x1="148" y1="76" x2="148" y2="140" stroke="rgba(0,0,0,0.18)" strokeWidth="1" />
        {renderPrint(104, 118, 42)}
      </svg>
    );
  }

  // HBPA (Box Press) & HLS (Lipat Samping) & SABLON
  const isHBPA = model === 'HBPA';
  return (
    <svg viewBox="0 0 180 180" className={`${sizeClass} drop-shadow-sm ${className}`}>
      <ellipse cx="92" cy="160" rx="58" ry="8" fill="rgba(0,0,0,0.14)" />
      {/* Back handle */}
      <path
        d={isHBPA ? 'M64 62 C62 12, 116 12, 120 60' : 'M66 64 C66 14, 114 14, 118 62'}
        fill="none"
        stroke={innerColor}
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Left gusset side panel */}
      <path d="M32 62 L52 56 L54 152 L32 146 Z" fill={sideColor} stroke={strokeColor} strokeWidth="1" />
      {/* Diagonal bottom gusset crease */}
      {isHBPA && <line x1="32" y1="146" x2="52" y2="132" stroke="rgba(0,0,0,0.16)" strokeWidth="1.2" />}
      {/* Front panel */}
      <path d="M52 56 L146 60 L146 154 L52 152 Z" fill={frontColor} stroke={strokeColor} strokeWidth="1" />
      {/* Inner top mouth lip */}
      <path d="M32 62 L52 56 L146 60 L128 65 Z" fill={innerColor} opacity="0.22" />
      {/* Press seam lines on top edge */}
      <line x1="52" y1="64" x2="146" y2="67" stroke="rgba(0,0,0,0.12)" strokeWidth="1" strokeDasharray="3 2" />
      {/* Box press side seam dots */}
      {isHBPA && (
        <>
          <rect x="65" y="56" width="10" height="12" fill="rgba(0,0,0,0.08)" rx="1" />
          <rect x="115" y="58" width="10" height="12" fill="rgba(0,0,0,0.08)" rx="1" />
        </>
      )}
      {/* Front handle */}
      <path
        d={isHBPA ? 'M70 66 C68 18, 122 16, 126 68' : 'M72 68 C70 20, 120 18, 124 68'}
        fill="none"
        stroke={handleColor}
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      {/* Highlight strip on left front edge */}
      <path d="M52 56 L72 57 L72 152 L52 152 Z" fill="rgba(255,255,255,0.09)" />
      {/* Printed artwork */}
      {renderPrint(99, 108, 52)}
    </svg>
  );
}
