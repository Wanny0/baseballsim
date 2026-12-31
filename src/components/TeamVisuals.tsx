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
  branding: Pick<TeamBranding, 'primaryColor' | 'secondaryColor' | 'emblem' | 'shortName' | 'jerseyStyle'>;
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
  const meshId = `ms-${uid}`;
  const isGold = branding.jerseyStyle === 'gold';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="shrink-0"
      style={{
        filter: isGold
          ? `drop-shadow(0 7px 16px rgba(0,0,0,0.78)) drop-shadow(0 0 14px rgba(251,191,36,0.62))`
          : `drop-shadow(0 7px 15px rgba(0,0,0,0.7)) drop-shadow(0 0 10px ${branding.primaryColor}66)`,
      }}
    >
      <defs>
        <linearGradient id={shieldGrad} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={branding.primaryColor} />
          <stop offset="48%" stopColor={branding.primaryColor} stopOpacity="0.94" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          {isGold ? (
            <>
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="28%" stopColor="#f59e0b" />
              <stop offset="56%" stopColor="#fef08a" />
              <stop offset="82%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.99" />
              <stop offset="25%" stopColor={branding.secondaryColor} />
              <stop offset="52%" stopColor="#f8fafc" stopOpacity="0.95" />
              <stop offset="78%" stopColor={branding.secondaryColor} stopOpacity="0.88" />
              <stop offset="100%" stopColor="#475569" />
            </>
          )}
        </linearGradient>
        <linearGradient id={glossGrad} x1="0%" y1="0%" x2="65%" y2="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ribbonGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="25%" stopColor={isGold ? '#fbbf24' : branding.secondaryColor} />
          <stop offset="100%" stopColor={isGold ? '#b45309' : branding.secondaryColor} />
        </linearGradient>
        <radialGradient id={medGlowId} cx="50%" cy="34%" r="62%">
          <stop offset="0%" stopColor={branding.primaryColor} stopOpacity="0.38" />
          <stop offset="45%" stopColor="#1e293b" />
          <stop offset="85%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
        <pattern id={meshId} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6 L6 0 M-1 1 L1 -1 M5 7 L7 5" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="0.7" />
        </pattern>
        <clipPath id={clipId}>
          <path d="M60 7 L109 21 V58 C109 89 85 106 60 115 C35 106 11 89 11 58 V21 Z" />
        </clipPath>
      </defs>

      {/* Outer Shadow + Triple-Beveled Metallic Sports Crest */}
      <path d="M60 3.5 L112.5 19 V58 C112.5 92 86.5 108.5 60 118.5 C33.5 108.5 7.5 92 7.5 58 V19 Z" fill="#020617" fillOpacity="0.78" />
      <path d="M60 5.5 L110.5 20.5 V58 C110.5 90 85 106.5 60 116 C35 106.5 9.5 90 9.5 58 V20.5 Z" fill={`url(#${rimGrad})`} />

      {/* Vibrant Team-Color Shield Body */}
      <path
        d="M60 10 L106 24 V58 C106 87 82.5 102 60 111 C37.5 102 14 87 14 58 V24 Z"
        fill={`url(#${shieldGrad})`}
        stroke={isGold ? '#fbbf24' : branding.secondaryColor}
        strokeWidth={isGold ? '3' : '2.4'}
      />

      {/* Clipped Interior Highlights & Carbon Mesh */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="8" y="4" width="104" height="114" fill={`url(#${meshId})`} />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <path
            key={deg}
            d="M60 46 L54 -2 L66 -2 Z"
            fill={isGold ? '#fef08a' : '#ffffff'}
            fillOpacity={isGold ? '0.2' : '0.13'}
            transform={`rotate(${deg} 60 46)`}
          />
        ))}
        <path d="M8 62 L60 80 L112 62 V118 H8 Z" fill="#020617" fillOpacity="0.4" />
        {/* Inner metallic bevel line + stitched accent */}
        <path d="M60 14.5 L101.5 27.5 V57 C101.5 83.5 80.5 97.5 60 106 C39.5 97.5 18.5 83.5 18.5 57 V27.5 Z" fill="none" stroke={isGold ? 'rgba(254,240,138,0.68)' : 'rgba(255,255,255,0.45)'} strokeWidth="1.5" />
        <path d="M60 17.5 L98.5 29.5 V56.5 C98.5 81.5 79 94.5 60 103 C41 94.5 21.5 81.5 21.5 56.5 V29.5 Z" fill="none" stroke={isGold ? '#fbbf24' : branding.secondaryColor} strokeOpacity="0.35" strokeWidth="0.9" strokeDasharray="2.5 2" />
        <path d="M8 4 H102 L26 92 H8 Z" fill={`url(#${glossGrad})`} />
      </g>

      {/* Large High-Contrast Center Emblem Medallion */}
      <circle cx="60" cy="46" r="33" fill="rgba(2,6,23,0.62)" />
      <circle cx="60" cy="46" r="30.8" fill={`url(#${medGlowId})`} stroke={isGold ? '#fbbf24' : branding.secondaryColor} strokeWidth="2.8" />
      <circle cx="60" cy="46" r="27.2" fill="none" stroke={isGold ? '#fef08a' : '#ffffff'} strokeOpacity={isGold ? '0.52' : '0.3'} strokeWidth="1" strokeDasharray="3 2" />
      <g transform="translate(33.4, 19.4) scale(1.48)">
        <EmblemVector emblem={branding.emblem} accentColor={isGold ? '#fbbf24' : branding.secondaryColor} size={36} />
      </g>
      {isGold && (
        <>
          <path
            d="M60 5 L62.6 10.4 L68.4 11.2 L64.2 15.2 L65.2 20.9 L60 18.1 L54.8 20.9 L55.8 15.2 L51.6 11.2 L57.4 10.4 Z"
            fill="#fef08a"
            stroke="#92400e"
            strokeWidth="1.2"
          />
          <circle cx="44" cy="13.5" r="2" fill="#fef08a" />
          <circle cx="76" cy="13.5" r="2" fill="#fef08a" />
        </>
      )}

      {/* Bold Modern Nameplate Banner */}
      <path d="M12 81 L18 77 H102 L108 81 L104 103.5 H16 Z" fill="#020617" fillOpacity="0.78" />
      <rect x="13.5" y="78.8" width="93" height="23.4" rx="5.8" fill="#0f172a" stroke={isGold ? '#fef08a' : '#f8fafc'} strokeOpacity="0.88" strokeWidth="1.6" />
      <rect x="16.5" y="81.3" width="87" height="18.4" rx="4" fill={isGold ? '#fbbf24' : branding.secondaryColor} />
      <rect x="16.5" y="81.3" width="87" height="7.5" rx="3.5" fill={`url(#${ribbonGrad})`} fillOpacity="0.72" />
      <text x="60" y="96.2" textAnchor="middle" fontSize="15" fontWeight="900" letterSpacing="1.1" fill="#0f172a">
        {branding.shortName.slice(0, 3)}
      </text>
    </svg>
  );
};

interface UniformProps {
  branding: Pick<TeamBranding, 'primaryColor' | 'secondaryColor' | 'shortName' | 'jerseyStyle'> & { emblem?: string };
  size?: number;
  variant?: 'home' | 'away';
}

export const TeamUniform: React.FC<UniformProps> = ({ branding, size = 64, variant = 'home' }) => {
  const uid = useId().replace(/:/g, '');
  const stripeId = `st-${uid}`;
  const shadeId = `sh-${uid}`;
  const meshId = `um-${uid}`;
  const bodyClipId = `bc-${uid}`;
  const style = branding.jerseyStyle ?? 'classic';
  const isGold = style === 'gold';
  const isRetro = style === 'retro';

  const isAway = variant === 'away';
  const bodyFill = isGold
    ? isAway
      ? '#111827'
      : branding.primaryColor
    : isRetro
    ? isAway
      ? '#bae6fd'
      : '#fef3c7'
    : isAway
    ? style === 'vneck'
      ? '#1e293b'
      : '#cbd5e1'
    : style === 'vneck'
    ? branding.primaryColor
    : '#f8fafc';
  const accentColor = isGold ? '#fbbf24' : branding.secondaryColor;
  const textFill = isGold
    ? '#fef08a'
    : isRetro
    ? '#7f1d1d'
    : isAway
    ? style === 'vneck'
      ? branding.secondaryColor
      : branding.primaryColor
    : style === 'vneck'
    ? '#f8fafc'
    : branding.primaryColor;
  const textStroke = isGold
    ? '#451a03'
    : isRetro
    ? '#fffbeb'
    : isAway
    ? style === 'vneck'
      ? '#0f172a'
      : '#f8fafc'
    : style === 'vneck'
    ? '#0f172a'
    : '#ffffff';
  const sleeveFill = style === 'raglan' ? branding.primaryColor : bodyFill;
  const stripeStroke = isGold ? '#fbbf24' : isAway ? '#0f172a' : branding.primaryColor;

  return (
    <svg width={size} height={size} viewBox="0 0 140 140" className="shrink-0" style={{ filter: 'drop-shadow(0 6px 12px rgba(2,6,23,0.62))' }}>
      <defs>
        <pattern id={stripeId} width="8" height="8" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="8" stroke={stripeStroke} strokeWidth={isGold ? '1.2' : '1.5'} strokeOpacity={isGold ? '0.28' : '0.35'} />
        </pattern>
        <pattern id={meshId} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.45" fill="#0f172a" fillOpacity="0.1" />
        </pattern>
        <linearGradient id={shadeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.32" />
          <stop offset="18%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="48%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="80%" stopColor="#020617" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.34" />
        </linearGradient>
        <clipPath id={bodyClipId}>
          <path d="M40 28 L57 22 Q70 33 83 22 L100 28 L100 120 Q70 127 40 120 Z" />
        </clipPath>
      </defs>

      {/* Left & Right Sleeves with crease shadows */}
      <path d="M40 28 L12 49 L25 70 L42 56 Z" fill={sleeveFill} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M40 28 L12 49 L25 70 L42 56 Z" fill={`url(#${meshId})`} />
      <path d="M100 28 L128 49 L115 70 L98 56 Z" fill={sleeveFill} stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M100 28 L128 49 L115 70 L98 56 Z" fill={`url(#${meshId})`} />
      <path d="M40 53 L34 45 M100 53 L106 45" stroke="#020617" strokeOpacity="0.25" strokeWidth="1.4" strokeLinecap="round" />

      {/* Torso Silhouette */}
      <path d="M40 28 L57 22 Q70 33 83 22 L100 28 L100 120 Q70 127 40 120 Z" fill={bodyFill} stroke={isGold ? '#f59e0b' : '#1e293b'} strokeWidth={isGold ? '2.6' : '2.2'} strokeLinejoin="round" />

      {/* Torso Patterns, Mesh Texture & Cylindrical Fabric Shading */}
      <g clipPath={`url(#${bodyClipId})`}>
        <rect x="38" y="20" width="64" height="108" fill={`url(#${meshId})`} />
        {(style === 'pinstripe' || isGold) && <rect x="38" y="20" width="64" height="108" fill={`url(#${stripeId})`} />}
        {isRetro && (
          <>
            <rect x="38" y="70" width="64" height="5" fill={branding.primaryColor} opacity="0.88" />
            <rect x="38" y="76" width="64" height="3" fill={branding.secondaryColor} opacity="0.9" />
          </>
        )}
        {style === 'raglan' && (
          <>
            <path d="M40 28 L56 22 L42 56 Z" fill={branding.primaryColor} />
            <path d="M100 28 L84 22 L98 56 Z" fill={branding.primaryColor} />
          </>
        )}
        <path d="M41 30 L57 24 M99 30 L83 24" stroke="rgba(255,255,255,0.42)" strokeWidth="1.4" />
        <path d="M40 116 Q70 122 100 116" fill="none" stroke={accentColor} strokeWidth={isGold ? '3.2' : '2.4'} strokeOpacity={isGold ? '0.95' : '0.72'} />
        <path d="M40 112 Q70 118 100 112" fill="none" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="0.9" strokeDasharray="2 2" />
        <rect x="38" y="20" width="64" height="108" fill={`url(#${shadeId})`} />
      </g>

      {/* Ribbed Neckline & Collar Piping */}
      <path d="M55 22 Q70 36 85 22" fill="none" stroke="#0f172a" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M56 22 Q70 35 84 22" fill="none" stroke={accentColor} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M57 22 Q70 33.5 83 22" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />

      {/* Placket & Buttons */}
      {style !== 'vneck' ? (
        <>
          <line x1="70" y1="30" x2="70" y2="122" stroke={isGold ? '#fbbf24' : branding.primaryColor} strokeWidth="2" strokeOpacity="0.65" />
          <line x1="71.4" y1="30" x2="71.4" y2="122" stroke="rgba(255,255,255,0.38)" strokeWidth="0.9" />
          {[44, 62, 80, 98, 112].map((cy) => (
            <circle key={cy} cx="70" cy={cy} r="2.1" fill={accentColor} stroke="#0f172a" strokeWidth="0.7" />
          ))}
        </>
      ) : (
        <path d="M57 23 L70 42 L83 23" fill="none" stroke={accentColor} strokeWidth="2.6" strokeLinejoin="round" />
      )}

      {/* Double Sleeve Piping */}
      <line x1="14" y1="50" x2="26" y2="68" stroke={isGold ? '#fbbf24' : branding.primaryColor} strokeWidth="3.6" />
      <line x1="16.5" y1="48" x2="28" y2="66" stroke={accentColor} strokeWidth="1.8" />
      <line x1="126" y1="50" x2="114" y2="68" stroke={isGold ? '#fbbf24' : branding.primaryColor} strokeWidth="3.6" />
      <line x1="123.5" y1="48" x2="112" y2="66" stroke={accentColor} strokeWidth="1.8" />

      {/* Shoulder Patch */}
      <circle cx="29" cy="49" r="5" fill={accentColor} stroke="#0f172a" strokeWidth="1.1" />
      <circle cx="29" cy="49" r="2.4" fill={branding.primaryColor} />
      <circle cx="111" cy="49" r="5" fill={accentColor} stroke="#0f172a" strokeWidth="1.1" />
      <circle cx="111" cy="49" r="2.4" fill={branding.primaryColor} />

      {/* Chest Crest Accent (mini EmblemVector when provided) */}
      {isGold ? (
        <path d="M52 79 L53.6 82.6 L57.5 83 L54.6 85.7 L55.4 89.5 L52 87.5 L48.6 89.5 L49.4 85.7 L46.5 83 L50.4 82.6 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="0.9" />
      ) : branding.emblem ? (
        <g transform="translate(45, 79)">
          <circle cx="7" cy="7" r="7.5" fill="#0f172a" stroke={accentColor} strokeWidth="1" />
          <g transform="translate(0.5, 0.5)">
            <EmblemVector emblem={branding.emblem} accentColor={accentColor} size={13} />
          </g>
        </g>
      ) : (
        <>
          <circle cx="52" cy="86" r="5" fill={branding.primaryColor} fillOpacity="0.88" stroke={accentColor} strokeWidth="1.2" />
          <circle cx="52" cy="86" r="2" fill={accentColor} />
        </>
      )}

      {/* Embroidered Lower-Left Jock Tag */}
      <rect x="44" y="106" width="11" height="6.5" rx="1.2" fill="#0f172a" stroke={accentColor} strokeWidth="0.7" />
      <line x1="46" y1="108.3" x2="53" y2="108.3" stroke={accentColor} strokeWidth="0.8" />
      <line x1="46" y1="110.5" x2="51" y2="110.5" stroke="#f8fafc" strokeOpacity="0.6" strokeWidth="0.7" />

      {/* Chest Wordmark & Front Number */}
      <text x="70" y="62" textAnchor="middle" fontSize="16.5" fontWeight="900" letterSpacing="0.8" fill={textFill} stroke={textStroke} strokeWidth="1.1" paintOrder="stroke">
        {branding.shortName.slice(0, 3)}
      </text>
      <text x="86" y="93" textAnchor="middle" fontSize="14.5" fontWeight="900" fill={textFill} stroke={textStroke} strokeWidth="0.9" paintOrder="stroke">
        01
      </text>
    </svg>
  );
};
