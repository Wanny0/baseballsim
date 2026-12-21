import React, { useId } from 'react';
import { TeamBranding } from '../types/game';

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
          <stop offset="65%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="45%" stopColor={branding.secondaryColor} />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={glossGrad} x1="0%" y1="0%" x2="70%" y2="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ribbonGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={branding.secondaryColor} />
          <stop offset="50%" stopColor="#f8fafc" stopOpacity="0.85" />
          <stop offset="100%" stopColor={branding.secondaryColor} />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M60 8 L106 23 V57 C106 87 83 103 60 113 C37 103 14 87 14 57 V23 Z" />
        </clipPath>
      </defs>

      {/* Outer Metallic Shield */}
      <path
        d="M60 6 L108 22 V57 C108 89 84 105 60 115 C36 105 12 89 12 57 V22 Z"
        fill={`url(#${rimGrad})`}
      />
      {/* Main Shield Body */}
      <path
        d="M60 10 L104 24.5 V57 C104 86 81.5 101 60 110.5 C38.5 101 16 86 16 57 V24.5 Z"
        fill={`url(#${shieldGrad})`}
        stroke={branding.secondaryColor}
        strokeWidth="2"
      />

      {/* Clipped Interior Details: Chevron + Baseball Seams + Glass Gloss */}
      <g clipPath={`url(#${clipId})`}>
        <path
          d="M14 48 L60 72 L106 48 V116 H14 Z"
          fill={branding.primaryColor}
          fillOpacity="0.22"
        />
        {/* Baseball Stitch Arcs */}
        <path
          d="M25 22 Q44 54 25 88"
          fill="none"
          stroke={branding.secondaryColor}
          strokeOpacity="0.25"
          strokeWidth="1.8"
          strokeDasharray="3.5 3.5"
        />
        <path
          d="M95 22 Q76 54 95 88"
          fill="none"
          stroke={branding.secondaryColor}
          strokeOpacity="0.25"
          strokeWidth="1.8"
          strokeDasharray="3.5 3.5"
        />
        {/* Inner Bevel Ring */}
        <path
          d="M60 16 L98 28.5 V56 C98 82 78.5 95.5 60 104 C41.5 95.5 22 82 22 56 V28.5 Z"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        {/* Diagonal Glass Gloss */}
        <path d="M12 6 H96 L30 92 H12 Z" fill={`url(#${glossGrad})`} />
      </g>

      {/* Center Emblem */}
      <circle cx="60" cy="52" r="22" fill="rgba(2,6,23,0.45)" stroke={branding.secondaryColor} strokeOpacity="0.45" strokeWidth="1.4" />
      <text x="60" y="61" textAnchor="middle" fontSize="34">
        {branding.emblem}
      </text>

      {/* 3D Bottom Ribbon Banner */}
      <path d="M22 83 L28 77 H92 L98 83 L92 96 H28 Z" fill="#020617" fillOpacity="0.7" />
      <rect x="24" y="75" width="72" height="19" rx="5" fill={`url(#${ribbonGrad})`} stroke="#0f172a" strokeWidth="1.6" />
      <rect x="26.5" y="77.2" width="67" height="14.6" rx="3.5" fill={branding.secondaryColor} />
      <text
        x="60"
        y="88.5"
        textAnchor="middle"
        fontSize="12"
        fontWeight="900"
        letterSpacing="0.5"
        fill="#0f172a"
      >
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
      <path
        d="M40 28 L12 49 L25 70 L42 56 Z"
        fill={sleeveFill}
        stroke="#1e293b"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M100 28 L128 49 L115 70 L98 56 Z"
        fill={sleeveFill}
        stroke="#1e293b"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Torso Silhouette */}
      <path
        d="M40 28 L57 22 Q70 33 83 22 L100 28 L100 120 Q70 127 40 120 Z"
        fill={bodyFill}
        stroke="#1e293b"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Torso Patterns & Cylindrical Fabric Shading */}
      <g clipPath={`url(#${bodyClipId})`}>
        {style === 'pinstripe' && <rect x="38" y="20" width="64" height="108" fill={`url(#${stripeId})`} />}
        {style === 'raglan' && (
          <>
            <path d="M40 28 L56 22 L42 56 Z" fill={branding.primaryColor} />
            <path d="M100 28 L84 22 L98 56 Z" fill={branding.primaryColor} />
          </>
        )}
        {/* Shoulder Seam Highlight */}
        <path d="M41 30 L57 24 M99 30 L83 24" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4" />
        {/* Bottom Hem */}
        <path d="M40 116 Q70 122 100 116" fill="none" stroke={branding.secondaryColor} strokeWidth="2.2" strokeOpacity="0.65" />
        {/* Fabric Shading Overlay */}
        <rect x="38" y="20" width="64" height="108" fill={`url(#${shadeId})`} />
      </g>

      {/* Neckline & Collar Piping */}
      <path d="M55 22 Q70 36 85 22" fill="none" stroke="#0f172a" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M56 22 Q70 35 84 22" fill="none" stroke={branding.secondaryColor} strokeWidth="2.2" strokeLinecap="round" />

      {/* Placket & Buttons (except V-neck) */}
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
      <text
        x="70"
        y="62"
        textAnchor="middle"
        fontSize="16"
        fontWeight="900"
        letterSpacing="0.5"
        fill={textFill}
        stroke={textStroke}
        strokeWidth="0.9"
        paintOrder="stroke"
      >
        {branding.shortName.slice(0, 3)}
      </text>
      <text
        x="84"
        y="92"
        textAnchor="middle"
        fontSize="14"
        fontWeight="900"
        fill={textFill}
        stroke={textStroke}
        strokeWidth="0.7"
        paintOrder="stroke"
      >
        01
      </text>
    </svg>
  );
};
