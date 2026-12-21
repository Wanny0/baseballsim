import React, { useId } from 'react';
import { TeamBranding } from '../types/game';

interface LogoProps {
  branding: Pick<TeamBranding, 'primaryColor' | 'secondaryColor' | 'emblem' | 'shortName'>;
  size?: number;
}

export const TeamLogo: React.FC<LogoProps> = ({ branding, size = 48 }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `lg-${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0 drop-shadow-md">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={branding.primaryColor} />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      {/* Outer Shield */}
      <path
        d="M32 4 L56 12 V30 C56 46 44 55 32 60 C20 55 8 46 8 30 V12 Z"
        fill={`url(#${gradId})`}
        stroke={branding.secondaryColor}
        strokeWidth="2.5"
      />
      {/* Inner Bevel Ring */}
      <path
        d="M32 9 L51 15.5 V29.5 C51 42.5 41.5 50 32 54.5 C22.5 50 13 42.5 13 29.5 V15.5 Z"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.2"
      />
      {/* Emblem */}
      <text x="32" y="34" textAnchor="middle" fontSize="22">
        {branding.emblem}
      </text>
      {/* Bottom Ribbon */}
      <rect x="16" y="42" width="32" height="10" rx="4" fill={branding.secondaryColor} />
      <text
        x="32"
        y="49.5"
        textAnchor="middle"
        fontSize="7"
        fontWeight="900"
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
}

export const TeamUniform: React.FC<UniformProps> = ({ branding, size = 64 }) => {
  const uid = useId().replace(/:/g, '');
  const stripeId = `st-${uid}`;
  const style = branding.jerseyStyle ?? 'classic';
  const bodyFill = style === 'vneck' ? branding.primaryColor : '#f8fafc';
  const textFill = style === 'vneck' ? '#f8fafc' : branding.primaryColor;
  const sleeveFill = style === 'raglan' ? branding.primaryColor : bodyFill;

  return (
    <svg width={size} height={size} viewBox="0 0 80 80" className="shrink-0 drop-shadow">
      <defs>
        <pattern id={stripeId} width="6" height="6" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke={branding.primaryColor} strokeWidth="1.2" strokeOpacity="0.4" />
        </pattern>
      </defs>
      {/* Sleeves */}
      <path d="M24 16 L8 28 L15 40 L25 32 Z" fill={sleeveFill} stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M56 16 L72 28 L65 40 L55 32 Z" fill={sleeveFill} stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Torso */}
      <path
        d="M24 16 L33 14 Q40 21 47 14 L56 16 L56 68 Q40 71 24 68 Z"
        fill={bodyFill}
        stroke="#334155"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Pinstripe overlay */}
      {style === 'pinstripe' && (
        <path d="M24 16 L33 14 Q40 21 47 14 L56 16 L56 68 Q40 71 24 68 Z" fill={`url(#${stripeId})`} />
      )}
      {/* Collar & Placket */}
      <path d="M33 14 Q40 22 47 14" fill="none" stroke={branding.secondaryColor} strokeWidth="2.5" />
      {style !== 'vneck' && (
        <>
          <line x1="40" y1="19" x2="40" y2="68" stroke={branding.primaryColor} strokeWidth="1.4" strokeOpacity="0.55" />
          {[28, 38, 48, 58].map((cy) => (
            <circle key={cy} cx="40" cy={cy} r="1.2" fill={branding.secondaryColor} />
          ))}
        </>
      )}
      {/* Sleeve Trim */}
      <line x1="9" y1="29" x2="15" y2="39" stroke={branding.secondaryColor} strokeWidth="2.5" />
      <line x1="71" y1="29" x2="65" y2="39" stroke={branding.secondaryColor} strokeWidth="2.5" />
      {/* Chest Team Text */}
      <text x="40" y="37" textAnchor="middle" fontSize="9.5" fontWeight="900" fill={textFill} stroke={style === 'vneck' ? 'none' : '#ffffff'} strokeWidth="0.4">
        {branding.shortName.slice(0, 3)}
      </text>
    </svg>
  );
};
