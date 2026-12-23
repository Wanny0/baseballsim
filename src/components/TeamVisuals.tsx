import React, { useId } from 'react';
import { TeamBranding } from '../types/game';

interface EmblemProps {
  emblem: string;
  accentColor?: string;
  size?: number;
}

function normalizeEmblemKey(emblem: string): string {
  const map: Record<string, string> = {
    '🐉': 'dragon',
    '🦖': 'dragon',
    '⚔️': 'knight',
    '🦅': 'falcon',
    '🔥': 'phoenix',
    '⚓': 'marine',
    '🦊': 'fox',
    '🐺': 'wolf',
    '⛈️': 'storm',
    '⭐': 'star',
    '🚀': 'pioneer',
    '⚡': 'spark',
    '🌊': 'wave',
    '🏰': 'guardian',
    '👑': 'king',
    '🐆': 'leopard',
  };
  return map[emblem] ?? emblem;
}

export const EmblemVector: React.FC<EmblemProps> = ({ emblem, accentColor = '#fbbf24', size = 28 }) => {
  const key = normalizeEmblemKey(emblem);
  const stroke = '#0f172a';

  const renderShape = () => {
    switch (key) {
      case 'dragon':
        return (
          <>
            <path d="M12 26 C11 16 17 9 27 8 L23 13 L29 14 L22 18 L27 22 C23 23 20 25 19 29 L14 27 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M15 24 C14.5 18 18 12.5 24.5 10.5 L21.5 14 L26 15 L20.5 18.5" fill="none" stroke="#94a3b8" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 26 L14 27 L19 29 L20 25 L15 23 Z" fill={accentColor} fillOpacity="0.85" stroke={stroke} strokeWidth="0.9" />
            <circle cx="21" cy="14" r="1.6" fill={accentColor} stroke={stroke} strokeWidth="0.6" />
          </>
        );
      case 'knight':
        return (
          <>
            <path d="M10 26 L26 10 L28 12 L12 28 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.3" />
            <path d="M26 26 L10 10 L8 12 L24 28 Z" fill={accentColor} stroke={stroke} strokeWidth="1.3" />
            <path d="M18 8.5 L24.5 12 V19 C24.5 23.2 21.3 26.2 18 28.2 C14.7 26.2 11.5 23.2 11.5 19 V12 Z" fill="#e2e8f0" stroke={stroke} strokeWidth="1.4" />
            <path d="M18 8.5 V28.2 C21.3 26.2 24.5 23.2 24.5 19 V12 Z" fill="#cbd5e1" fillOpacity="0.6" />
            <path d="M18 11.5 L22 13.8 V18.5 C22 21.5 20 23.6 18 25 C16 23.6 14 21.5 14 18.5 V13.8 Z" fill="none" stroke={accentColor} strokeWidth="1.2" />
          </>
        );
      case 'falcon':
        return (
          <>
            <path d="M7 13 L17 16 L29 10 L23 19 L27 24 L18 21 L12 27 L14 19 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M11 15.5 L18 17.5 L26 12.5 L21 19.5" fill="none" stroke={accentColor} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="19.5" cy="15.8" r="1.1" fill={stroke} />
          </>
        );
      case 'phoenix':
        return (
          <>
            <path d="M18 5.5 C23 10.5 27 13.5 25.5 20.5 C24.5 25.5 21 28.2 18 29.5 C15 28.2 11.5 25.5 10.5 20.5 C9 13.5 13 10.5 18 5.5 Z" fill={accentColor} stroke={stroke} strokeWidth="1.4" />
            <path d="M18 10.5 C20.5 14.5 22.5 17 21.5 22 C20.5 25 19 26.2 18 27.2 C17 26.2 15.5 25 14.5 22 C13.5 17 15.5 14.5 18 10.5 Z" fill="#f8fafc" />
            <path d="M18 15 C19.5 17.5 20 19.5 18 23.5 C16 19.5 16.5 17.5 18 15 Z" fill="#fef08a" />
          </>
        );
      case 'marine':
        return (
          <>
            <circle cx="18" cy="10" r="2.8" fill="none" stroke="#f8fafc" strokeWidth="2.3" />
            <path d="M18 12.5 V26.5 M12 16 H24 M9.5 21 C11 26.5 14 28.5 18 28.5 C22 28.5 25 26.5 26.5 21" fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
            <path d="M18 12.5 V26.5 M12 16 H24 M9.5 21 C11 26.5 14 28.5 18 28.5 C22 28.5 25 26.5 26.5 21" fill="none" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="18" cy="16" r="1.8" fill={accentColor} stroke={stroke} strokeWidth="0.7" />
          </>
        );
      case 'fox':
      case 'wolf':
        return (
          <>
            <path d="M8.5 9.5 L14 15 H22 L27.5 9.5 L26 21 L18 28.5 L10 21 Z" fill={key === 'fox' ? accentColor : '#e2e8f0'} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M18 15 H22 L27.5 9.5 L26 21 L18 28.5 Z" fill="#0f172a" fillOpacity="0.14" />
            <path d="M12.5 19.5 L18 25 L23.5 19.5" fill="#f8fafc" fillOpacity="0.85" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="14.2" cy="17.8" r="1.1" fill={stroke} />
            <circle cx="21.8" cy="17.8" r="1.1" fill={stroke} />
          </>
        );
      case 'storm':
      case 'spark':
        return (
          <>
            <path d="M20.5 6.5 L10.5 19 H17 L14.5 29.5 L26.5 15.8 H20 Z" fill={accentColor} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M19.5 10 L13.5 17.5 H18.2 L17.2 23.5" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.75" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'star':
        return (
          <>
            <path d="M18 6.5 L21.6 13.8 L29.5 14.9 L23.8 20.4 L25.1 28.5 L18 24.6 L10.9 28.5 L12.2 20.4 L6.5 14.9 L14.4 13.8 Z" fill={accentColor} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M18 6.5 L18 24.6 L10.9 28.5 L12.2 20.4 L6.5 14.9 L14.4 13.8 Z" fill="#ffffff" fillOpacity="0.22" />
          </>
        );
      case 'pioneer':
        return (
          <>
            <path d="M13 20 L8.5 24.5 L14 24.5 M23 20 L27.5 24.5 L22 24.5" fill={accentColor} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M18 5.5 C23.2 10.8 24.2 18 21.2 24.2 H14.8 C11.8 18 12.8 10.8 18 5.5 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" />
            <path d="M18 5.5 C23.2 10.8 24.2 18 21.2 24.2 H18 Z" fill="#cbd5e1" fillOpacity="0.45" />
            <circle cx="18" cy="14.2" r="2.2" fill={accentColor} stroke={stroke} strokeWidth="0.9" />
            <path d="M16 25.5 L18 29 L20 25.5 Z" fill="#fb923c" />
          </>
        );
      case 'shark':
        return (
          <>
            <path d="M8.5 24.5 C11.5 16.5 17 10 25.5 7.5 C22 14 22 19 25.5 24.5 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M11 22 C13.5 16.5 17.5 12 22.5 10" fill="none" stroke={accentColor} strokeWidth="1.4" strokeLinecap="round" />
          </>
        );
      case 'king':
        return (
          <>
            <path d="M7.5 24.5 L9.5 11.5 L15 16.5 L18 8.5 L21 16.5 L26.5 11.5 L28.5 24.5 Z" fill={accentColor} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="8.5" y="22" width="19" height="3" rx="1" fill="#f8fafc" stroke={stroke} strokeWidth="1" />
            <circle cx="18" cy="8.5" r="1.4" fill="#f8fafc" stroke={stroke} strokeWidth="0.8" />
          </>
        );
      case 'brave':
        return (
          <>
            <path d="M10 10 L26 26 M26 10 L10 26" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
            <path d="M10 10 L26 26 M26 10 L10 26" stroke="#f8fafc" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M10 10 C13 8 15 10 14 13 M26 10 C23 8 21 10 22 13" fill={accentColor} stroke={stroke} strokeWidth="1.2" />
          </>
        );
      case 'wave':
        return (
          <>
            <path d="M7 18 C11 11 17 10 21 14 C23 16 26 15 29 13 C27 21 21 24 14 23 C10 23 8 21 7 18 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" />
            <path d="M8 24.5 Q14 21 20 24.5 Q25 26.5 29 23.5" fill="none" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'guardian':
      case 'titan':
        return (
          <>
            <path d="M9.5 10.5 H14 V14 H16 V10.5 H20 V14 H22 V10.5 H26.5 V26.5 H9.5 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
            <rect x="15.2" y="18.5" width="5.6" height="8" rx="2.8" fill={accentColor} stroke={stroke} strokeWidth="1.2" />
          </>
        );
      case 'leopard':
        return (
          <>
            <path d="M9 12 L14 26 M16 9 L19 27 M23 11 L26 24" stroke={stroke} strokeWidth="4.6" strokeLinecap="round" />
            <path d="M9 12 L14 26 M16 9 L19 27 M23 11 L26 24" stroke={accentColor} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M9 12 L14 26 M16 9 L19 27 M23 11 L26 24" stroke="#f8fafc" strokeWidth="1" strokeLinecap="round" />
          </>
        );
      case 'bull':
        return (
          <>
            <path d="M7.5 9.5 C7.5 16 12 18 15 17 L18 26.5 L21 17 C24 18 28.5 16 28.5 9.5 C26 13.8 23 14 21 13 H15 C13 14 10 13.8 7.5 9.5 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="18" cy="24.5" r="2.3" fill="none" stroke={accentColor} strokeWidth="1.7" />
          </>
        );
      case 'archer':
        return (
          <>
            <path d="M12 7.5 C22.5 11 22.5 25 12 28.5" fill="none" stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" />
            <line x1="9" y1="18" x2="26.5" y2="18" stroke="#f8fafc" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M23.5 14.5 L28.5 18 L23.5 21.5 Z" fill="#f8fafc" stroke={stroke} strokeWidth="0.9" />
          </>
        );
      default:
        return (
          <>
            <circle cx="18" cy="18" r="10" fill="#f8fafc" stroke={stroke} strokeWidth="1.5" />
            <path d="M12 10.5 C15.2 15 15.2 21 12 25.5 M24 10.5 C20.8 15 20.8 21 24 25.5" fill="none" stroke={accentColor} strokeWidth="1.8" strokeDasharray="2.2 1.8" />
            <circle cx="15" cy="14" r="2.4" fill="#ffffff" fillOpacity="0.65" />
          </>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className="shrink-0">
      {renderShape()}
    </svg>
  );
};

interface LogoProps {
  branding: Pick<TeamBranding, 'primaryColor' | 'secondaryColor' | 'emblem' | 'shortName'>;
  size?: number;
}

export const TeamLogo: React.FC<LogoProps> = ({ branding, size = 48 }) => {
  const uid = useId().replace(/:/g, '');
  const shieldGrad = `lg-${uid}`;
  const rimGrad = `rg-${uid}`;
  const glossGrad = `gg-${uid}`;
  const clipId = `lc-${uid}`;
  const ribbonGrad = `rb-${uid}`;
  const medGlowId = `mg-${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="shrink-0 drop-shadow-[0_6px_12px_rgba(2,6,23,0.65)]">
      <defs>
        <linearGradient id={shieldGrad} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={branding.primaryColor} />
          <stop offset="52%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="32%" stopColor={branding.secondaryColor} />
          <stop offset="68%" stopColor="#e2e8f0" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.96" />
        </linearGradient>
        <linearGradient id={glossGrad} x1="0%" y1="0%" x2="68%" y2="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
          <stop offset="48%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ribbonGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.7" />
          <stop offset="15%" stopColor={branding.secondaryColor} />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="85%" stopColor={branding.secondaryColor} />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.7" />
        </linearGradient>
        <radialGradient id={medGlowId} cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor={branding.secondaryColor} stopOpacity="0.4" />
          <stop offset="65%" stopColor={branding.primaryColor} stopOpacity="0.16" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.85" />
        </radialGradient>
        <clipPath id={clipId}>
          <path d="M60 8 L106 23 V57 C106 87 83 103 60 113 C37 103 14 87 14 57 V23 Z" />
        </clipPath>
      </defs>

      {/* Outer Beveled Metallic Shield */}
      <path d="M60 5 L109 21.5 V57 C109 90 84.5 106 60 116 C35.5 106 11 90 11 57 V21.5 Z" fill="#020617" fillOpacity="0.55" />
      <path d="M60 6 L108 22 V57 C108 89 84 105 60 115 C36 105 12 89 12 57 V22 Z" fill={`url(#${rimGrad})`} />
      {/* Main Shield Body */}
      <path
        d="M60 10.5 L103.5 24.5 V57 C103.5 85.8 81.2 100.6 60 110 C38.8 100.6 16.5 85.8 16.5 57 V24.5 Z"
        fill={`url(#${shieldGrad})`}
        stroke={branding.secondaryColor}
        strokeWidth="2.1"
      />

      {/* Clipped Interior Details */}
      <g clipPath={`url(#${clipId})`}>
        {/* Subtle sunburst rays behind emblem */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <path
            key={deg}
            d="M60 49 L56 2 L64 2 Z"
            fill="#ffffff"
            fillOpacity="0.06"
            transform={`rotate(${deg} 60 49)`}
          />
        ))}
        {/* Lower chevron accent */}
        <path d="M14 48 L60 72 L106 48 V116 H14 Z" fill={branding.primaryColor} fillOpacity="0.28" />
        <path d="M14 53 L60 77 L106 53" fill="none" stroke={branding.secondaryColor} strokeOpacity="0.25" strokeWidth="1.4" />
        {/* Baseball seam stitch curves */}
        <path d="M24 21 Q44 54 24 88" fill="none" stroke={branding.secondaryColor} strokeOpacity="0.34" strokeWidth="1.9" strokeDasharray="3.2 3.2" />
        <path d="M96 21 Q76 54 96 88" fill="none" stroke={branding.secondaryColor} strokeOpacity="0.34" strokeWidth="1.9" strokeDasharray="3.2 3.2" />
        {/* Inner bevel line */}
        <path d="M60 15.5 L98.5 28 V56 C98.5 82 78.8 95.8 60 104.2 C41.2 95.8 21.5 82 21.5 56 V28 Z" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.4" />
        {/* Glass sheen sweep */}
        <path d="M12 6 H96 L30 92 H12 Z" fill={`url(#${glossGrad})`} />
      </g>

      {/* Center Emblem Medallion with radial glow */}
      <circle cx="60" cy="49" r="25.5" fill="rgba(2,6,23,0.45)" />
      <circle cx="60" cy="49" r="23.5" fill={`url(#${medGlowId})`} stroke={branding.secondaryColor} strokeOpacity="0.88" strokeWidth="2" />
      <circle cx="60" cy="49" r="20.5" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1" />
      <g transform="translate(39, 28) scale(1.16)">
        <EmblemVector emblem={branding.emblem} accentColor={branding.secondaryColor} size={36} />
      </g>

      {/* Sculpted 3D Bottom Ribbon Banner */}
      <path d="M18 81 L26 75 H94 L102 81 L94 97 H26 Z" fill="#020617" fillOpacity="0.78" />
      <path d="M19 79 L26 74 H28 V93 H26 L19 88 L22 83.5 Z" fill={branding.primaryColor} stroke="#0f172a" strokeWidth="1.2" />
      <path d="M101 79 L94 74 H92 V93 H94 L101 88 L98 83.5 Z" fill={branding.primaryColor} stroke="#0f172a" strokeWidth="1.2" />
      <rect x="24" y="74.5" width="72" height="19.5" rx="5" fill={`url(#${ribbonGrad})`} stroke="#0f172a" strokeWidth="1.6" />
      <rect x="26.5" y="76.8" width="67" height="14.9" rx="3.4" fill={branding.secondaryColor} />
      <line x1="29" y1="78.2" x2="91" y2="78.2" stroke="#ffffff" strokeOpacity="0.58" strokeWidth="1" />
      <text x="60" y="88.5" textAnchor="middle" fontSize="12" fontWeight="900" letterSpacing="0.8" fill="#0f172a">
        {branding.shortName.slice(0, 3)}
      </text>
    </svg>
  );
};

interface UniformProps {
  branding: Pick<TeamBranding, 'primaryColor' | 'secondaryColor' | 'shortName' | 'jerseyStyle'>;
  size?: number;
  variant?: 'home' | 'away';
}

export const TeamUniform: React.FC<UniformProps> = ({ branding, size = 64, variant = 'home' }) => {
  const uid = useId().replace(/:/g, '');
  const stripeId = `st-${uid}`;
  const shadeId = `sh-${uid}`;
  const bodyClipId = `bc-${uid}`;
  const style = branding.jerseyStyle ?? 'classic';

  const isAway = variant === 'away';
  const bodyFill = isAway
    ? style === 'vneck'
      ? '#1e293b'
      : '#cbd5e1'
    : style === 'vneck'
    ? branding.primaryColor
    : '#f8fafc';
  const textFill = isAway
    ? style === 'vneck'
      ? branding.secondaryColor
      : branding.primaryColor
    : style === 'vneck'
    ? '#f8fafc'
    : branding.primaryColor;
  const textStroke = isAway
    ? style === 'vneck'
      ? '#0f172a'
      : '#f8fafc'
    : style === 'vneck'
    ? '#0f172a'
    : '#ffffff';
  const sleeveFill = style === 'raglan' ? branding.primaryColor : bodyFill;
  const stripeStroke = isAway ? '#0f172a' : branding.primaryColor;

  return (
    <svg width={size} height={size} viewBox="0 0 140 140" className="shrink-0 drop-shadow-md">
      <defs>
        <pattern id={stripeId} width="8" height="8" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="8" stroke={stripeStroke} strokeWidth="1.5" strokeOpacity="0.35" />
        </pattern>
        <linearGradient id={shadeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.28" />
          <stop offset="22%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="52%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="82%" stopColor="#020617" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.3" />
        </linearGradient>
        <clipPath id={bodyClipId}>
          <path d="M40 28 L57 22 Q70 33 83 22 L100 28 L100 120 Q70 127 40 120 Z" />
        </clipPath>
      </defs>

      {/* Left & Right Sleeves */}
      <path d="M40 28 L12 49 L25 70 L42 56 Z" fill={sleeveFill} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M100 28 L128 49 L115 70 L98 56 Z" fill={sleeveFill} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />

      {/* Torso Silhouette */}
      <path d="M40 28 L57 22 Q70 33 83 22 L100 28 L100 120 Q70 127 40 120 Z" fill={bodyFill} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />

      {/* Torso Patterns & Cylindrical Fabric Shading */}
      <g clipPath={`url(#${bodyClipId})`}>
        {style === 'pinstripe' && <rect x="38" y="20" width="64" height="108" fill={`url(#${stripeId})`} />}
        {style === 'raglan' && (
          <>
            <path d="M40 28 L56 22 L42 56 Z" fill={branding.primaryColor} />
            <path d="M100 28 L84 22 L98 56 Z" fill={branding.primaryColor} />
          </>
        )}
        <path d="M41 30 L57 24 M99 30 L83 24" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" />
        <path d="M40 116 Q70 122 100 116" fill="none" stroke={branding.secondaryColor} strokeWidth="2.2" strokeOpacity="0.65" />
        <rect x="38" y="20" width="64" height="108" fill={`url(#${shadeId})`} />
      </g>

      {/* Neckline & Collar Piping */}
      <path d="M55 22 Q70 36 85 22" fill="none" stroke="#0f172a" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M56 22 Q70 35 84 22" fill="none" stroke={branding.secondaryColor} strokeWidth="2.2" strokeLinecap="round" />

      {/* Placket & Buttons */}
      {style !== 'vneck' ? (
        <>
          <line x1="70" y1="30" x2="70" y2="122" stroke={branding.primaryColor} strokeWidth="2" strokeOpacity="0.55" />
          <line x1="71.4" y1="30" x2="71.4" y2="122" stroke="rgba(255,255,255,0.35)" strokeWidth="0.9" />
          {[44, 62, 80, 98, 112].map((cy) => (
            <circle key={cy} cx="70" cy={cy} r="2" fill={branding.secondaryColor} stroke="#0f172a" strokeWidth="0.7" />
          ))}
        </>
      ) : (
        <path d="M57 23 L70 42 L83 23" fill="none" stroke={branding.secondaryColor} strokeWidth="2.4" strokeLinejoin="round" />
      )}

      {/* Double Sleeve Piping */}
      <line x1="14" y1="50" x2="26" y2="68" stroke={branding.primaryColor} strokeWidth="3.4" />
      <line x1="16.5" y1="48" x2="28" y2="66" stroke={branding.secondaryColor} strokeWidth="1.7" />
      <line x1="126" y1="50" x2="114" y2="68" stroke={branding.primaryColor} strokeWidth="3.4" />
      <line x1="123.5" y1="48" x2="112" y2="66" stroke={branding.secondaryColor} strokeWidth="1.7" />

      {/* Shoulder Patch */}
      <circle cx="29" cy="49" r="4.8" fill={branding.secondaryColor} stroke="#0f172a" strokeWidth="1.1" />
      <circle cx="29" cy="49" r="2.2" fill={branding.primaryColor} />
      <circle cx="111" cy="49" r="4.8" fill={branding.secondaryColor} stroke="#0f172a" strokeWidth="1.1" />
      <circle cx="111" cy="49" r="2.2" fill={branding.primaryColor} />

      {/* Subtle Chest Crest Accent */}
      <circle cx="52" cy="86" r="5" fill={branding.primaryColor} fillOpacity="0.85" stroke={branding.secondaryColor} strokeWidth="1.2" />
      <circle cx="52" cy="86" r="2" fill={branding.secondaryColor} />

      {/* Chest Wordmark & Front Number */}
      <text x="70" y="62" textAnchor="middle" fontSize="16.5" fontWeight="900" letterSpacing="0.7" fill={textFill} stroke={textStroke} strokeWidth="1" paintOrder="stroke">
        {branding.shortName.slice(0, 3)}
      </text>
      <text x="86" y="93" textAnchor="middle" fontSize="14.5" fontWeight="900" fill={textFill} stroke={textStroke} strokeWidth="0.8" paintOrder="stroke">
        01
      </text>
    </svg>
  );
};
