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
            <path d="M12 26 C11 16 17 9 27 8 L23 13 L29 14 L22 18 L27 22 C23 23 20 25 19 29 L14 27 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="21" cy="14" r="1.4" fill={accentColor} />
          </>
        );
      case 'knight':
        return (
          <>
            <path d="M10 26 L26 10 L28 12 L12 28 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.2" />
            <path d="M26 26 L10 10 L8 12 L24 28 Z" fill={accentColor} stroke={stroke} strokeWidth="1.2" />
            <path d="M18 9 L24 12 V19 C24 23 21 26 18 28 C15 26 12 23 12 19 V12 Z" fill="#e2e8f0" stroke={stroke} strokeWidth="1.3" />
          </>
        );
      case 'falcon':
        return (
          <path d="M7 13 L17 16 L29 10 L23 19 L27 24 L18 21 L12 27 L14 19 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        );
      case 'phoenix':
        return (
          <>
            <path d="M18 6 C22 11 26 13 25 20 C24 25 21 28 18 29 C15 28 12 25 11 20 C10 13 14 11 18 6 Z" fill={accentColor} stroke={stroke} strokeWidth="1.3" />
            <path d="M18 11 C20 15 22 17 21 22 C20 25 19 26 18 27 C17 26 16 25 15 22 C14 17 16 15 18 11 Z" fill="#f8fafc" />
          </>
        );
      case 'marine':
        return (
          <>
            <circle cx="18" cy="10" r="2.6" fill="none" stroke="#f8fafc" strokeWidth="2.1" />
            <path d="M18 12.5 V26 M12 16 H24 M10 21 C11 26 14 28 18 28 C22 28 25 26 26 21" fill="none" stroke="#f8fafc" strokeWidth="2.3" strokeLinecap="round" />
          </>
        );
      case 'fox':
      case 'wolf':
        return (
          <>
            <path d="M9 10 L14 15 H22 L27 10 L26 21 L18 28 L10 21 Z" fill={key === 'fox' ? accentColor : '#e2e8f0'} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M13 19 L18 25 L23 19" fill="none" stroke={stroke} strokeWidth="1.3" />
          </>
        );
      case 'storm':
      case 'spark':
        return (
          <path d="M20 7 L11 19 H17 L15 29 L26 16 H20 Z" fill={accentColor} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        );
      case 'star':
        return (
          <path d="M18 7 L21.4 14 L29 15 L23.5 20.3 L24.8 28 L18 24.3 L11.2 28 L12.5 20.3 L7 15 L14.6 14 Z" fill={accentColor} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
        );
      case 'pioneer':
        return (
          <>
            <path d="M18 6 C23 11 24 18 21 24 H15 C12 18 13 11 18 6 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.3" />
            <path d="M13 20 L9 24 L14 24 M23 20 L27 24 L22 24" fill={accentColor} stroke={stroke} strokeWidth="1.2" />
            <circle cx="18" cy="14" r="2" fill={accentColor} />
          </>
        );
      case 'shark':
        return (
          <path d="M9 24 C12 17 17 11 25 8 C22 14 22 19 25 24 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        );
      case 'king':
        return (
          <path d="M8 24 L10 12 L15 17 L18 9 L21 17 L26 12 L28 24 Z" fill={accentColor} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        );
      case 'brave':
        return (
          <>
            <path d="M10 10 L26 26 M26 10 L10 26" stroke="#f8fafc" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M10 10 C13 8 15 10 14 13 M26 10 C23 8 21 10 22 13" fill={accentColor} stroke={stroke} strokeWidth="1.2" />
          </>
        );
      case 'wave':
        return (
          <>
            <path d="M7 18 C11 11 17 10 21 14 C23 16 26 15 29 13 C27 21 21 24 14 23 C10 23 8 21 7 18 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.3" />
            <path d="M8 24 Q14 21 20 24 Q25 26 29 23" fill="none" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'guardian':
      case 'titan':
        return (
          <>
            <path d="M10 11 H14 V14 H16 V11 H20 V14 H22 V11 H26 V26 H10 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
            <rect x="15.5" y="19" width="5" height="7" rx="2.5" fill={accentColor} stroke={stroke} strokeWidth="1.1" />
          </>
        );
      case 'leopard':
        return (
          <>
            <path d="M9 12 L14 26 M16 9 L19 27 M23 11 L26 24" stroke={accentColor} strokeWidth="3" strokeLinecap="round" />
            <path d="M9 12 L14 26 M16 9 L19 27 M23 11 L26 24" stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round" />
          </>
        );
      case 'bull':
        return (
          <>
            <path d="M8 10 C8 16 12 18 15 17 L18 26 L21 17 C24 18 28 16 28 10 C26 14 23 14 21 13 H15 C13 14 10 14 8 10 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
            <circle cx="18" cy="24" r="2.2" fill="none" stroke={accentColor} strokeWidth="1.6" />
          </>
        );
      case 'archer':
        return (
          <>
            <path d="M12 8 C22 11 22 25 12 28" fill="none" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="9" y1="18" x2="27" y2="18" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
            <path d="M24 15 L28 18 L24 21 Z" fill="#f8fafc" />
          </>
        );
      default:
        return (
          <>
            <circle cx="18" cy="18" r="9.5" fill="#f8fafc" stroke={stroke} strokeWidth="1.4" />
            <path d="M12 11 C15 15 15 21 12 25 M24 11 C21 15 21 21 24 25" fill="none" stroke={accentColor} strokeWidth="1.6" strokeDasharray="2 1.8" />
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

  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="shrink-0 drop-shadow-lg">
      <defs>
        <linearGradient id={shieldGrad} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={branding.primaryColor} />
          <stop offset="62%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="45%" stopColor={branding.secondaryColor} />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={glossGrad} x1="0%" y1="0%" x2="70%" y2="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ribbonGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={branding.secondaryColor} />
          <stop offset="50%" stopColor="#f8fafc" stopOpacity="0.9" />
          <stop offset="100%" stopColor={branding.secondaryColor} />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M60 8 L106 23 V57 C106 87 83 103 60 113 C37 103 14 87 14 57 V23 Z" />
        </clipPath>
      </defs>

      {/* Outer Metallic Shield */}
      <path d="M60 6 L108 22 V57 C108 89 84 105 60 115 C36 105 12 89 12 57 V22 Z" fill={`url(#${rimGrad})`} />
      {/* Main Shield Body */}
      <path
        d="M60 10 L104 24.5 V57 C104 86 81.5 101 60 110.5 C38.5 101 16 86 16 57 V24.5 Z"
        fill={`url(#${shieldGrad})`}
        stroke={branding.secondaryColor}
        strokeWidth="2"
      />

      {/* Clipped Interior Details */}
      <g clipPath={`url(#${clipId})`}>
        <path d="M14 48 L60 72 L106 48 V116 H14 Z" fill={branding.primaryColor} fillOpacity="0.24" />
        <path d="M25 22 Q44 54 25 88" fill="none" stroke={branding.secondaryColor} strokeOpacity="0.26" strokeWidth="1.8" strokeDasharray="3.5 3.5" />
        <path d="M95 22 Q76 54 95 88" fill="none" stroke={branding.secondaryColor} strokeOpacity="0.26" strokeWidth="1.8" strokeDasharray="3.5 3.5" />
        <path d="M60 16 L98 28.5 V56 C98 82 78.5 95.5 60 104 C41.5 95.5 22 82 22 56 V28.5 Z" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
        <path d="M12 6 H96 L30 92 H12 Z" fill={`url(#${glossGrad})`} />
      </g>

      {/* Center Emblem Medallion */}
      <circle cx="60" cy="49" r="24" fill="rgba(2,6,23,0.62)" stroke={branding.secondaryColor} strokeOpacity="0.65" strokeWidth="1.8" />
      <g transform="translate(39, 28) scale(1.16)">
        <EmblemVector emblem={branding.emblem} accentColor={branding.secondaryColor} size={36} />
      </g>

      {/* 3D Bottom Ribbon Banner */}
      <path d="M22 83 L28 77 H92 L98 83 L92 96 H28 Z" fill="#020617" fillOpacity="0.72" />
      <rect x="24" y="75" width="72" height="19" rx="5" fill={`url(#${ribbonGrad})`} stroke="#0f172a" strokeWidth="1.6" />
      <rect x="26.5" y="77.2" width="67" height="14.6" rx="3.5" fill={branding.secondaryColor} />
      <text x="60" y="88.5" textAnchor="middle" fontSize="12" fontWeight="900" letterSpacing="0.5" fill="#0f172a">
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
      <line x1="14" y1="50" x2="26" y2="68" stroke={branding.primaryColor} strokeWidth="3.2" />
      <line x1="16.5" y1="48" x2="28" y2="66" stroke={branding.secondaryColor} strokeWidth="1.6" />
      <line x1="126" y1="50" x2="114" y2="68" stroke={branding.primaryColor} strokeWidth="3.2" />
      <line x1="123.5" y1="48" x2="112" y2="66" stroke={branding.secondaryColor} strokeWidth="1.6" />

      {/* Shoulder Patch */}
      <circle cx="29" cy="49" r="4.5" fill={branding.secondaryColor} stroke="#0f172a" strokeWidth="1" />
      <circle cx="111" cy="49" r="4.5" fill={branding.secondaryColor} stroke="#0f172a" strokeWidth="1" />

      {/* Chest Wordmark & Front Number */}
      <text x="70" y="62" textAnchor="middle" fontSize="16" fontWeight="900" letterSpacing="0.5" fill={textFill} stroke={textStroke} strokeWidth="0.9" paintOrder="stroke">
        {branding.shortName.slice(0, 3)}
      </text>
      <text x="84" y="92" textAnchor="middle" fontSize="14" fontWeight="900" fill={textFill} stroke={textStroke} strokeWidth="0.7" paintOrder="stroke">
        01
      </text>
    </svg>
  );
};
