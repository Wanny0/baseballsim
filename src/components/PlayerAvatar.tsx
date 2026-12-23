import React, { useId } from 'react';
import { Player } from '../types/game';

interface PlayerAvatarProps {
  player: Player;
  primaryColor?: string;
  secondaryColor?: string;
  size?: number;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const LOCAL_SKIN_TONES = ['#f5d0b5', '#efc4a3', '#e7b58e', '#dfa77d'];
const FOREIGN_SKIN_TONES = ['#f4cfb6', '#e0ac84', '#c98e62', '#a86f47', '#8a5634'];
const HAIR_COLORS = ['#18181b', '#27272a', '#2c2019', '#3f2e21', '#1f2937'];
const FOREIGN_HAIR_COLORS = ['#1c1917', '#3f2a1d', '#5c3c24', '#78502c', '#292524'];

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  primaryColor = '#10b981',
  secondaryColor = '#f8fafc',
  size = 48,
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `pa-bg-${uid}`;
  const clipId = `pa-cl-${uid}`;
  const capId = `pa-cp-${uid}`;
  const jerseyId = `pa-jr-${uid}`;

  const h = hashString(player.id || player.name);
  const skins = player.isForeign ? FOREIGN_SKIN_TONES : LOCAL_SKIN_TONES;
  const hairs = player.isForeign ? FOREIGN_HAIR_COLORS : HAIR_COLORS;

  const skin = skins[h % skins.length];
  const hair = hairs[(h >>> 4) % hairs.length];
  const browStyle = (h >>> 8) % 3;
  const eyeBlack = (h >>> 10) % 5 === 0 && !player.isPitcher;
  const facialHair = (h >>> 13) % 4; // 0: none, 1: stubble, 2: mustache, 3: goatee
  const hairStyle = (h >>> 15) % 3;
  const isStar = player.overall >= 68;
  const isCatcher = !player.isPitcher && player.position === 'C';
  const showSilverHair = player.age >= 36 && (h >>> 17) % 2 === 0;
  const resolvedHair = showSilverHair ? '#64748b' : hair;

  const ringStroke = isStar ? '#fbbf24' : secondaryColor;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        boxShadow: isStar
          ? '0 0 12px rgba(251, 191, 36, 0.45), inset 0 0 0 1.5px rgba(251, 191, 36, 0.85)'
          : '0 4px 10px rgba(2, 6, 23, 0.5)',
      }}
    >
      <svg width={size} height={size} viewBox="0 0 80 80" className="block rounded-full">
        <defs>
          <radialGradient id={bgId} cx="50%" cy="32%" r="72%">
            <stop offset="0%" stopColor={primaryColor} stopOpacity="0.62" />
            <stop offset="68%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
          <linearGradient id={capId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primaryColor} />
            <stop offset="65%" stopColor={primaryColor} />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id={jerseyId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={primaryColor} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <clipPath id={clipId}>
            <circle cx="40" cy="40" r="36.5" />
          </clipPath>
        </defs>

        {/* Background circle */}
        <circle cx="40" cy="40" r="37" fill={`url(#${bgId})`} />

        <g clipPath={`url(#${clipId})`}>
          {/* Subtle stadium spotlight halo */}
          <ellipse cx="40" cy="24" rx="28" ry="18" fill="#ffffff" fillOpacity="0.06" />

          {/* Shoulders / Jersey */}
          <path
            d="M10 82 Q15 61 31 57 L40 60 L49 57 Q65 61 70 82 Z"
            fill={`url(#${jerseyId})`}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          {/* Jersey inner collar & piping */}
          <path
            d="M30 57 L40 70 L50 57"
            fill="#f8fafc"
            fillOpacity="0.92"
            stroke={secondaryColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M40 65 V82" stroke={secondaryColor} strokeWidth="1.6" strokeOpacity="0.85" />
          {/* Shoulder piping */}
          <path d="M16 66 Q24 60 32 59" fill="none" stroke={secondaryColor} strokeWidth="1.6" strokeOpacity="0.7" />
          <path d="M64 66 Q56 60 48 59" fill="none" stroke={secondaryColor} strokeWidth="1.6" strokeOpacity="0.7" />

          {/* Neck */}
          <rect x="34.5" y="49" width="11" height="12" rx="3" fill={skin} />
          <path d="M34.5 51 Q40 55 45.5 51 V49 H34.5 Z" fill="#0f172a" fillOpacity="0.18" />

          {/* Ears */}
          <circle cx="24.5" cy="40.5" r="3.4" fill={skin} stroke="#0f172a" strokeOpacity="0.18" strokeWidth="1" />
          <circle cx="55.5" cy="40.5" r="3.4" fill={skin} stroke="#0f172a" strokeOpacity="0.18" strokeWidth="1" />

          {/* Head */}
          <path
            d="M25 34 C25 24 55 24 55 34 V41 C55 50 48 55.5 40 55.5 C32 55.5 25 50 25 41 Z"
            fill={skin}
            stroke="#0f172a"
            strokeOpacity="0.15"
            strokeWidth="1"
          />
          {/* Subtle cheek shading */}
          <ellipse cx="30" cy="44" rx="3" ry="1.6" fill="#be123c" fillOpacity="0.09" />
          <ellipse cx="50" cy="44" rx="3" ry="1.6" fill="#be123c" fillOpacity="0.09" />

          {/* Side hair / bangs */}
          {hairStyle === 0 && (
            <>
              <path d="M24.5 31 L27 38 L25.5 39 L24 33 Z" fill={resolvedHair} />
              <path d="M55.5 31 L53 38 L54.5 39 L56 33 Z" fill={resolvedHair} />
            </>
          )}
          {hairStyle === 1 && (
            <>
              <path d="M24 30 C25 35 26 39 27 41 L24.5 41 Z" fill={resolvedHair} />
              <path d="M56 30 C55 35 54 39 53 41 L55.5 41 Z" fill={resolvedHair} />
              <path d="M26 29 Q34 32 42 29" stroke={resolvedHair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </>
          )}
          {hairStyle === 2 && (
            <>
              <path d="M24 31 Q27 37 25 40" stroke={resolvedHair} strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <path d="M56 31 Q53 37 55 40" stroke={resolvedHair} strokeWidth="2.8" fill="none" strokeLinecap="round" />
            </>
          )}

          {/* Eyes */}
          <circle cx="33.5" cy="39.5" r="1.8" fill="#0f172a" />
          <circle cx="46.5" cy="39.5" r="1.8" fill="#0f172a" />
          <circle cx="34" cy="39" r="0.55" fill="#ffffff" />
          <circle cx="47" cy="39" r="0.55" fill="#ffffff" />

          {/* Eyebrows */}
          {browStyle === 0 && (
            <>
              <path d="M29.5 35.8 Q33.5 34.4 37 35.8" stroke={resolvedHair} strokeWidth="1.9" fill="none" strokeLinecap="round" />
              <path d="M43 35.8 Q46.5 34.4 50.5 35.8" stroke={resolvedHair} strokeWidth="1.9" fill="none" strokeLinecap="round" />
            </>
          )}
          {browStyle === 1 && (
            <>
              <path d="M29.5 35.2 L37 36.2" stroke={resolvedHair} strokeWidth="2.1" strokeLinecap="round" />
              <path d="M50.5 35.2 L43 36.2" stroke={resolvedHair} strokeWidth="2.1" strokeLinecap="round" />
            </>
          )}
          {browStyle === 2 && (
            <>
              <path d="M30 36 L36.5 35.5" stroke={resolvedHair} strokeWidth="1.7" strokeLinecap="round" />
              <path d="M43.5 35.5 L50 36" stroke={resolvedHair} strokeWidth="1.7" strokeLinecap="round" />
            </>
          )}

          {/* Optional eye-black strips */}
          {eyeBlack && (
            <>
              <rect x="30.8" y="42.4" width="5.2" height="1.5" rx="0.7" fill="#0f172a" fillOpacity="0.72" />
              <rect x="44" y="42.4" width="5.2" height="1.5" rx="0.7" fill="#0f172a" fillOpacity="0.72" />
            </>
          )}

          {/* Nose */}
          <path d="M40 39.5 L39 45 Q40 46 41.2 45" fill="none" stroke="#0f172a" strokeOpacity="0.28" strokeWidth="1.1" strokeLinecap="round" />

          {/* Facial hair */}
          {facialHair === 1 && (
            <path
              d="M32 49 Q40 53 48 49"
              fill="none"
              stroke={resolvedHair}
              strokeWidth="2.2"
              strokeOpacity="0.24"
              strokeLinecap="round"
            />
          )}
          {facialHair === 2 && (
            <path
              d="M35 47.4 Q40 46 45 47.4"
              fill="none"
              stroke={resolvedHair}
              strokeWidth="1.9"
              strokeOpacity="0.78"
              strokeLinecap="round"
            />
          )}
          {facialHair === 3 && (
            <>
              <path d="M36 47.5 Q40 46.2 44 47.5" fill="none" stroke={resolvedHair} strokeWidth="1.6" strokeOpacity="0.72" strokeLinecap="round" />
              <path d="M37.5 51.6 Q40 54.4 42.5 51.6" fill={resolvedHair} fillOpacity="0.6" />
            </>
          )}

          {/* Mouth (confident slight smile) */}
          <path
            d="M35.5 49 Q40 51.2 44.5 49"
            fill="none"
            stroke="#7c2d12"
            strokeOpacity="0.65"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Baseball Cap / Catcher Mask */}
          <path
            d="M22.5 30 C22.5 16.5 31 12.5 40 12.5 C49 12.5 57.5 16.5 57.5 30 Z"
            fill={`url(#${capId})`}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          {/* Cap seams & button */}
          <path d="M40 12.8 Q33 21 31 29.5" fill="none" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1" />
          <path d="M40 12.8 Q47 21 49 29.5" fill="none" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1" />
          <circle cx="40" cy="12.5" r="1.8" fill={secondaryColor} stroke="#0f172a" strokeWidth="0.7" />
          {/* Cap emblem bar / letter */}
          <rect x="35.5" y="18.2" width="9" height="7.5" rx="2.5" fill={secondaryColor} fillOpacity="0.95" stroke="#0f172a" strokeWidth="0.7" />
          <circle cx="40" cy="22" r="1.9" fill={primaryColor} />
          {/* Cap Brim */}
          <path
            d="M21 29.5 Q40 24.5 59 29.5 Q53 33.8 40 33.2 Q27 33.8 21 29.5 Z"
            fill="#020617"
            fillOpacity="0.88"
            stroke={secondaryColor}
            strokeOpacity="0.45"
            strokeWidth="0.8"
          />

          {/* Catcher mask frame accent */}
          {isCatcher && (
            <g opacity="0.72">
              <path d="M27 35 Q40 30 53 35 V47 Q40 56 27 47 Z" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
              <line x1="27" y1="42" x2="53" y2="42" stroke="#94a3b8" strokeWidth="1.1" />
              <line x1="28.5" y1="47" x2="51.5" y2="47" stroke="#94a3b8" strokeWidth="1.1" />
              <line x1="40" y1="33" x2="40" y2="52" stroke="#94a3b8" strokeWidth="0.9" />
            </g>
          )}
        </g>

        {/* Outer circular border ring */}
        <circle
          cx="40"
          cy="40"
          r="37"
          fill="none"
          stroke={ringStroke}
          strokeWidth={isStar ? '2.6' : '1.9'}
          strokeOpacity={isStar ? '0.95' : '0.68'}
        />
        {isStar && (
          <path
            d="M65 10 L66.7 13.8 L70.8 14.2 L67.6 16.9 L68.6 21 L65 18.8 L61.4 21 L62.4 16.9 L59.2 14.2 L63.3 13.8 Z"
            fill="#fbbf24"
            stroke="#0f172a"
            strokeWidth="0.9"
          />
        )}
      </svg>
    </div>
  );
};
