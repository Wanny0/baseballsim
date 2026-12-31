import React from 'react';
import { Team } from '../types/game';
import { clamp } from '../sim/generator';
import { getStadiumCapacity, getYouthAcademyLevel } from '../sim/engine';

interface Props {
  team: Team;
}

export const StadiumVisualCard: React.FC<Props> = ({ team }) => {
  const {
    stadiumLevel,
    dome,
    amenitiesLevel,
    trainingLevel,
    farmLevel,
    superDome,
    parkFactor,
    travelLevel = 0,
    sportsScienceLevel = 0,
    futuresComplexLevel = 0,
    museumLevel = 0,
    statuesCount = 0,
    landmarkStage = 0,
  } = team.facilities;
  const capacity = getStadiumCapacity(team.facilities);
  const academyLv = getYouthAcademyLevel(team.facilities);
  const avgAtt = team.finances.avgAttendance ?? 0;
  const estOccupancy =
    avgAtt > 0 ? clamp(avgAtt / capacity, 0.15, 1) : clamp(0.35 + team.fanLoyalty * 0.0045, 0.3, 0.98);
  const occPct = Math.round(estOccupancy * 100);
  const stadiumName = team.stadiumDeal ? team.stadiumDeal.stadiumFullName : team.stadiumBaseName;
  const primary = team.branding.primaryColor;
  const secondary = team.branding.secondaryColor;
  const pfLabel = parkFactor === 'hitter' ? '타자친화' : parkFactor === 'pitcher' ? '투수친화' : '밸런스';
  const travelLabel = travelLevel >= 2 ? '구단 전용기' : travelLevel === 1 ? '리무진 버스' : '일반 버스';

  // Grandstand height grows visibly with stadiumLevel (1..10) without clipping
  const visualLv = Math.min(10, Math.max(1, stadiumLevel));
  const standHeight = 14 + visualLv * 4.2;
  const standTopY = 92 - standHeight;
  const sideMargin = Math.max(8, 44 - visualLv * 3.6);
  const scoreboardW = 36 + amenitiesLevel * 8;
  const scoreboardH = 12 + amenitiesLevel * 2;
  const scoreboardX = 160 - scoreboardW / 2;
  const scoreboardY = standTopY - scoreboardH - (dome || superDome ? 2 : 5);

  const isDynastyTheme = team.branding.jerseyStyle === 'gold' || team.championships >= 3;

  return (
    <div className={`bg-slate-950/80 border rounded-2xl p-3 space-y-2.5 ${superDome || isDynastyTheme ? 'border-amber-400/60 shadow-[0_0_24px_rgba(251,191,36,0.18)]' : 'border-slate-800'}`}>
      <div className="flex items-center justify-between text-xs gap-2">
        <div className="min-w-0">
          <div className="font-bold text-slate-100 truncate flex items-center gap-1.5">
            <span>{stadiumName}</span>
            {superDome && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 shrink-0">슈퍼돔</span>}
            {isDynastyTheme && <span className="text-[9px] px-1.5 py-0.5 rounded bg-yellow-400/20 text-yellow-200 border border-yellow-300/50 shrink-0">🏆 왕조 테마</span>}
          </div>
          <div className="text-[10px] text-slate-400">
            수용 {capacity.toLocaleString()}석 · {superDome ? 'MLB급 복합 돔구장' : dome ? '돔구장 (전천후)' : '야외구장'}
          </div>
        </div>
        <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
          점유율 {occPct}%
        </span>
      </div>

      {/* Growing SVG Stadium */}
      <svg viewBox="0 0 320 140" className="w-full h-auto rounded-xl border border-slate-800/80 overflow-hidden">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={superDome ? '#171128' : dome ? '#0f172a' : '#0b1530'} />
            <stop offset="100%" stopColor={superDome ? '#1e293b' : dome ? '#1e293b' : '#172554'} />
          </linearGradient>
          <linearGradient id="domeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={superDome ? '#fbbf24' : '#38bdf8'} stopOpacity={superDome ? '0.28' : '0.26'} />
            <stop offset="65%" stopColor={superDome ? '#38bdf8' : '#94a3b8'} stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="320" height="140" fill="url(#skyGrad)" />

        {/* Stars (outdoor) */}
        {!dome && !superDome && (
          <g fill="#e2e8f0" opacity="0.55">
            <circle cx="38" cy="18" r="1" />
            <circle cx="82" cy="12" r="1.2" />
            <circle cx="128" cy="22" r="0.8" />
            <circle cx="204" cy="15" r="1.1" />
            <circle cx="246" cy="26" r="0.9" />
            <circle cx="288" cy="14" r="1.2" />
          </g>
        )}

        {/* Dome / Super Dome Roof */}
        {(dome || superDome) && (
          <g>
            <path
              d="M 16 102 Q 160 -20 304 102 Z"
              fill="url(#domeGrad)"
              stroke={superDome ? '#fbbf24' : '#7dd3fc'}
              strokeOpacity={superDome ? '0.78' : '0.5'}
              strokeWidth={superDome ? '2.4' : '2'}
            />
            {superDome && (
              <path
                d="M 6 102 Q 160 -34 314 102"
                fill="none"
                stroke="#fde68a"
                strokeOpacity="0.45"
                strokeWidth="1.4"
                strokeDasharray="6 4"
              />
            )}
            {[75, 118, 160, 202, 245].map((rx) => (
              <path
                key={rx}
                d={`M ${rx} 98 Q 160 ${Math.max(12, 58 - Math.abs(rx - 160) * 0.45)} ${320 - rx} 98`}
                fill="none"
                stroke={superDome ? '#fde68a' : '#bae6fd'}
                strokeOpacity={superDome ? '0.32' : '0.22'}
                strokeWidth="1"
              />
            ))}
          </g>
        )}

        {/* Floodlight Towers (outdoor & scales with amenities) */}
        {!dome && !superDome && (
          <g>
            <line x1={sideMargin + 8} y1="92" x2={sideMargin + 8} y2={standTopY - 18} stroke="#64748b" strokeWidth="2.5" />
            <rect x={sideMargin + 1} y={standTopY - 23} width="14" height="7" rx="1.5" fill="#fef08a" opacity={0.45 + amenitiesLevel * 0.11} />
            <circle cx={sideMargin + 8} cy={standTopY - 20} r={8 + amenitiesLevel * 2} fill="#fef08a" opacity="0.12" />

            <line x1={320 - sideMargin - 8} y1="92" x2={320 - sideMargin - 8} y2={standTopY - 18} stroke="#64748b" strokeWidth="2.5" />
            <rect x={320 - sideMargin - 15} y={standTopY - 23} width="14" height="7" rx="1.5" fill="#fef08a" opacity={0.45 + amenitiesLevel * 0.11} />
            <circle cx={320 - sideMargin - 8} cy={standTopY - 20} r={8 + amenitiesLevel * 2} fill="#fef08a" opacity="0.12" />
          </g>
        )}

        {/* Center-field Scoreboard (scales with amenitiesLevel) */}
        <g>
          <rect
            x={scoreboardX}
            y={Math.max(8, scoreboardY)}
            width={scoreboardW}
            height={scoreboardH}
            rx="2.5"
            fill="#0f172a"
            stroke={secondary}
            strokeWidth="1.2"
          />
          <rect
            x={scoreboardX + 3}
            y={Math.max(8, scoreboardY) + 3}
            width={scoreboardW - 6}
            height={Math.max(4, scoreboardH - 6)}
            rx="1"
            fill={superDome ? '#f59e0b' : amenitiesLevel >= 4 ? '#0ea5e9' : '#10b981'}
            fillOpacity={0.3 + amenitiesLevel * 0.08}
          />
        </g>

        {/* Grandstand Tiers (grows with stadiumLevel 1..10) */}
        <path
          d={`M ${sideMargin} 98 L ${sideMargin + 12} ${standTopY} L ${320 - sideMargin - 12} ${standTopY} L ${320 - sideMargin} 98 Z`}
          fill={primary}
          fillOpacity="0.88"
          stroke={secondary}
          strokeOpacity="0.6"
          strokeWidth="1.2"
        />
        {Array.from({ length: visualLv }).map((_, i) => {
          const y = 94 - (i + 1) * (standHeight / (visualLv + 0.5));
          return (
            <line
              key={i}
              x1={sideMargin + 10}
              y1={y}
              x2={320 - sideMargin - 10}
              y2={y}
              stroke="#0f172a"
              strokeOpacity="0.45"
              strokeWidth={visualLv >= 8 ? '1.4' : '2'}
            />
          );
        })}

        {/* Outfield Wall */}
        <rect x="0" y="96" width="320" height="6" fill="#0f172a" />
        <rect x="18" y="96.5" width="284" height="3" fill={superDome ? '#fbbf24' : secondary} fillOpacity="0.75" />

        {/* Foreground Field & Infield Diamond */}
        <rect x="0" y="102" width="320" height="38" fill="url(#grassGrad)" />
        <polygon points="160,108 198,123 160,137 122,123" fill="#92400e" fillOpacity="0.75" />
        <polygon points="160,112 184,123 160,133 136,123" fill="#059669" />
        <circle cx="160" cy="123" r="3" fill="#d97706" />
        <rect x="158" y="106" width="4" height="4" transform="rotate(45 160 108)" fill="#f8fafc" />
        <rect x="195" y="121" width="4" height="4" transform="rotate(45 197 123)" fill="#f8fafc" />
        <rect x="121" y="121" width="4" height="4" transform="rotate(45 123 123)" fill="#f8fafc" />
        <polygon points="157,135 163,135 163,138 160,140 157,138" fill="#f8fafc" />
      </svg>

      {/* Occupancy Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] text-slate-400">
          <span>{avgAtt > 0 ? `평균 관중 ${avgAtt.toLocaleString()}명` : '예상 관중 점유율'}</span>
          <span className="text-slate-200 font-semibold">{occPct}%</span>
        </div>
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all"
            style={{ width: `${occPct}%` }}
          />
        </div>
      </div>

      {/* Facility Level Pills */}
      <div className="flex flex-wrap gap-1">
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300">좌석 Lv.{stadiumLevel}/10</span>
        {capacity >= 100000 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 font-bold">10만 초대형</span>
        )}
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300">편의 Lv.{amenitiesLevel}</span>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300">트레이닝 Lv.{trainingLevel}</span>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300">2군 Lv.{farmLevel}</span>
        {dome && !superDome && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold">돔구장</span>
        )}
        {superDome && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold">
            슈퍼돔 · {pfLabel}
          </span>
        )}
        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${
          travelLevel >= 2
            ? 'bg-sky-500/20 border-sky-400/40 text-sky-300'
            : travelLevel === 1
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
            : 'bg-slate-900 border-slate-700 text-slate-400'
        }`}>
          {travelLabel}
        </span>
        {academyLv > 0 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold">
            아카데미 Lv.{academyLv}/3
          </span>
        )}
        {futuresComplexLevel > 0 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold">
            2군 돔 Lv.{futuresComplexLevel}
          </span>
        )}
        {museumLevel > 0 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 font-bold">
            박물관 Lv.{museumLevel}
          </span>
        )}
        {statuesCount > 0 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold">
            동상 {statuesCount}기
          </span>
        )}
        {landmarkStage >= 3 ? (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/30 to-yellow-400/30 border border-amber-300/60 text-amber-200 font-bold">
            리그 최고 명문
          </span>
        ) : landmarkStage > 0 ? (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 font-bold">
            랜드마크 Lv.{landmarkStage}
          </span>
        ) : null}
        {sportsScienceLevel > 0 && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-300 font-bold">
            안티에이징 Lv.{sportsScienceLevel}
          </span>
        )}
      </div>
    </div>
  );
};
