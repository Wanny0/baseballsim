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

      {/* Growing High-Detail SVG Stadium */}
      <svg viewBox="0 0 320 154" className="w-full h-auto rounded-xl border border-slate-700/80 overflow-hidden shadow-inner">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={superDome ? '#130d24' : dome ? '#091124' : '#060f26'} />
            <stop offset="60%" stopColor={superDome ? '#241a3e' : dome ? '#142038' : '#10244a'} />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="domeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={superDome ? '#fbbf24' : '#38bdf8'} stopOpacity={superDome ? '0.32' : '0.28'} />
            <stop offset="60%" stopColor={superDome ? '#38bdf8' : '#94a3b8'} stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#047857" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
          <linearGradient id="beamLeft" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beamRight" x1="1" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="320" height="154" fill="url(#skyGrad)" />

        {/* Distant City Skyline Silhouette */}
        {!dome && !superDome && (
          <g fill="#0f172a" opacity="0.62">
            <rect x="0" y="64" width="18" height="44" />
            <rect x="20" y="54" width="14" height="54" />
            <rect x="37" y="68" width="22" height="40" />
            <rect x="62" y="58" width="12" height="50" />
            <rect x="242" y="60" width="16" height="48" />
            <rect x="261" y="48" width="18" height="60" />
            <rect x="282" y="62" width="16" height="46" />
            <rect x="301" y="52" width="20" height="56" />
          </g>
        )}

        {/* Stars (outdoor) */}
        {!dome && !superDome && (
          <g fill="#f8fafc" opacity="0.68">
            <circle cx="34" cy="18" r="0.9" />
            <circle cx="78" cy="11" r="1.2" />
            <circle cx="118" cy="24" r="0.8" />
            <circle cx="156" cy="9" r="1" />
            <circle cx="204" cy="15" r="1.1" />
            <circle cx="246" cy="22" r="0.9" />
            <circle cx="288" cy="14" r="1.2" />
          </g>
        )}

        {/* Landmark Complex Spire */}
        {landmarkStage > 0 && (
          <g opacity="0.85">
            <rect x="18" y={76 - landmarkStage * 7} width={8 + landmarkStage * 3} height={28 + landmarkStage * 7} rx="1" fill="#334155" stroke={secondary} strokeOpacity="0.45" strokeWidth="0.7" />
            <circle cx={22 + landmarkStage * 1.5} cy={74 - landmarkStage * 7} r="2" fill="#fbbf24" />
          </g>
        )}

        {/* Dome / Super Dome Roof */}
        {(dome || superDome) && (
          <g>
            <path
              d="M 14 108 Q 160 -20 306 108 Z"
              fill="url(#domeGrad)"
              stroke={superDome ? '#fbbf24' : '#7dd3fc'}
              strokeOpacity={superDome ? '0.85' : '0.58'}
              strokeWidth={superDome ? '2.4' : '2'}
            />
            {superDome && (
              <path
                d="M 4 108 Q 160 -34 316 108"
                fill="none"
                stroke="#fde68a"
                strokeOpacity="0.52"
                strokeWidth="1.4"
                strokeDasharray="6 4"
              />
            )}
            {[72, 116, 160, 204, 248].map((rx) => (
              <path
                key={rx}
                d={`M ${rx} 102 Q 160 ${Math.max(12, 62 - Math.abs(rx - 160) * 0.45)} ${320 - rx} 102`}
                fill="none"
                stroke={superDome ? '#fde68a' : '#bae6fd'}
                strokeOpacity={superDome ? '0.35' : '0.24'}
                strokeWidth="1"
              />
            ))}
          </g>
        )}

        {/* Floodlight Towers + Volumetric Beams */}
        {!dome && !superDome && (
          <g>
            <polygon points={`${sideMargin + 8},${Math.max(16, standTopY - 18)} ${sideMargin + 132},142 ${sideMargin + 22},142`} fill="url(#beamLeft)" className="floodlight-shimmer" />
            <polygon points={`${320 - sideMargin - 8},${Math.max(16, standTopY - 18)} ${320 - sideMargin - 132},142 ${320 - sideMargin - 22},142`} fill="url(#beamRight)" className="floodlight-shimmer" />
            <line x1={sideMargin + 8} y1="98" x2={sideMargin + 8} y2={Math.max(14, standTopY - 18)} stroke="#94a3b8" strokeWidth="2.4" />
            <rect x={sideMargin} y={Math.max(10, standTopY - 23)} width="16" height="7" rx="1.5" fill="#fef08a" opacity={0.55 + amenitiesLevel * 0.09} />
            <circle cx={sideMargin + 8} cy={Math.max(13, standTopY - 20)} r={10 + amenitiesLevel * 2} fill="#fef08a" opacity="0.16" />

            <line x1={320 - sideMargin - 8} y1="98" x2={320 - sideMargin - 8} y2={Math.max(14, standTopY - 18)} stroke="#94a3b8" strokeWidth="2.4" />
            <rect x={320 - sideMargin - 16} y={Math.max(10, standTopY - 23)} width="16" height="7" rx="1.5" fill="#fef08a" opacity={0.55 + amenitiesLevel * 0.09} />
            <circle cx={320 - sideMargin - 8} cy={Math.max(13, standTopY - 20)} r={10 + amenitiesLevel * 2} fill="#fef08a" opacity="0.16" />
          </g>
        )}

        {/* Center-field High-Detail Scoreboard */}
        <g>
          <rect
            x={scoreboardX}
            y={Math.max(8, scoreboardY + 4)}
            width={scoreboardW}
            height={scoreboardH}
            rx="3"
            fill="#020617"
            stroke={superDome ? '#fbbf24' : secondary}
            strokeWidth="1.4"
          />
          <rect
            x={scoreboardX + 3}
            y={Math.max(8, scoreboardY + 4) + 2.5}
            width={scoreboardW - 6}
            height={Math.max(5, scoreboardH - 5)}
            rx="1.5"
            fill={superDome ? '#f59e0b' : amenitiesLevel >= 4 ? '#0ea5e9' : '#10b981'}
            fillOpacity={0.22 + amenitiesLevel * 0.06}
          />
          <text
            x="160"
            y={Math.max(8, scoreboardY + 4) + scoreboardH / 2 + 2.5}
            textAnchor="middle"
            fontSize="7"
            fontWeight="900"
            fill="#f8fafc"
            opacity="0.92"
          >
            {team.branding.shortName.slice(0, 3)}
          </text>
        </g>

        {/* Grandstand Tiers + Illuminated Crowd Rows */}
        <path
          d={`M ${sideMargin} 106 L ${sideMargin + 12} ${standTopY + 8} L ${320 - sideMargin - 12} ${standTopY + 8} L ${320 - sideMargin} 106 Z`}
          fill={primary}
          fillOpacity="0.92"
          stroke={secondary}
          strokeOpacity="0.72"
          strokeWidth="1.3"
        />
        {Array.from({ length: visualLv }).map((_, i) => {
          const y = 102 - (i + 1) * (standHeight / (visualLv + 0.5));
          return (
            <g key={i}>
              <line
                x1={sideMargin + 10}
                y1={y}
                x2={320 - sideMargin - 10}
                y2={y}
                stroke="#0f172a"
                strokeOpacity="0.48"
                strokeWidth={visualLv >= 8 ? '1.3' : '1.9'}
              />
              {occPct >= 30 + i * 7 && (
                <line
                  x1={sideMargin + 14}
                  y1={y - 1}
                  x2={320 - sideMargin - 14}
                  y2={y - 1}
                  stroke={i % 2 === 0 ? '#fef08a' : '#f8fafc'}
                  strokeOpacity="0.34"
                  strokeWidth="1"
                  strokeDasharray="1.8 4.2"
                />
              )}
            </g>
          );
        })}

        {/* Team-Color LED Fascia Ribbon */}
        <rect x={sideMargin + 8} y="96" width={304 - sideMargin * 2} height="3.2" rx="1" fill={superDome ? '#fbbf24' : secondary} opacity="0.88" />

        {/* Legend Statues Silhouettes */}
        {statuesCount > 0 && (
          <g fill="#fbbf24" opacity="0.9">
            {Array.from({ length: Math.min(5, statuesCount) }).map((_, idx) => (
              <g key={idx} transform={`translate(${24 + idx * 9}, 95)`}>
                <rect x="-1.2" y="2" width="2.4" height="5" rx="0.6" />
                <circle cx="0" cy="0.8" r="1.4" />
              </g>
            ))}
          </g>
        )}

        {/* Outfield Wall & Warning Track */}
        <rect x="0" y="102" width="320" height="7" fill="#0f172a" />
        <rect x="14" y="103" width="292" height="3.2" rx="1" fill={superDome ? '#fbbf24' : secondary} fillOpacity="0.82" />

        {/* Foreground Field, Mowed Stripes & Infield Diamond */}
        <rect x="0" y="109" width="320" height="45" fill="url(#grassGrad)" />
        <g opacity="0.12" fill="#d1fae5">
          <polygon points="160,150 28,109 68,109" />
          <polygon points="160,150 112,109 144,109" />
          <polygon points="160,150 180,109 214,109" />
          <polygon points="160,150 252,109 292,109" />
        </g>
        <path d="M 0 109 Q 160 115 320 109" fill="none" stroke="#92400e" strokeOpacity="0.45" strokeWidth="4" />
        <line x1="160" y1="150" x2="18" y2="109" stroke="#f8fafc" strokeOpacity="0.34" strokeWidth="1" />
        <line x1="160" y1="150" x2="302" y2="109" stroke="#f8fafc" strokeOpacity="0.34" strokeWidth="1" />
        <polygon points="160,115 202,131 160,147 118,131" fill="#92400e" fillOpacity="0.82" />
        <polygon points="160,119 187,131 160,143 133,131" fill="#059669" />
        <circle cx="160" cy="131" r="3.4" fill="#d97706" />
        <rect x="158" y="113" width="4" height="4" transform="rotate(45 160 115)" fill="#f8fafc" />
        <rect x="199" y="129" width="4" height="4" transform="rotate(45 201 131)" fill="#f8fafc" />
        <rect x="117" y="129" width="4" height="4" transform="rotate(45 119 131)" fill="#f8fafc" />
        <polygon points="157,145 163,145 163,148 160,150 157,148" fill="#f8fafc" />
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
