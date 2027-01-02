import React, { useState } from 'react';
import { BatterPosition, GameOptions, Player, Team } from '../types/game';
import {
  MENTAL_CARE_COSTS,
  PlayerRatingPatch,
  SPECIAL_TRAINING_POS_COST,
  SPECIAL_TRAINING_POT_COST,
  SPECIAL_TRAINING_STAT_COST,
  calcScaledTrainingRange,
  displayScoutPotential,
  formatCash,
  formatIP,
  formatPersonalityGrade,
  getEffectiveDefense,
  getEmergencyRehabCost,
  getMentalCareProfile,
  getPlayerBattingMetrics,
  getPlayerJerseyNumber,
  getPlayerPitchingMetrics,
  getRegionName,
  getRegionProvince,
  getScoutReport,
  getSpecialTrainingProfile,
  isSameProvince,
  previewPrimaryPositionChange,
} from '../sim/engine';
import { X, ArrowLeftRight, Star, Megaphone, Shuffle, Sparkles, Brain, Crown, SlidersHorizontal } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { useBackHandler } from '../utils/backNav';

const BATTER_POSITION_LIST: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

interface Props {
  player: Player;
  teamName: string;
  primaryColor?: string;
  secondaryColor?: string;
  userRegionId?: string;
  isUserPlayer?: boolean;
  scoutRating?: number;
  scoutStyle?: string;
  isForcedStarter?: boolean;
  teamCash?: number;
  userTeam?: Team;
  targetYear?: number;
  initialPanel?: 'training' | 'mental' | null;
  options?: GameOptions;
  proUnlocked?: boolean;
  onOpenProStore?: () => void;
  onEditPlayerRatings?: (playerId: string, patch: PlayerRatingPatch) => void;
  onClose: () => void;
  onToggleTradeBlock?: (playerId: string) => void;
  onToggleFavorite?: (playerId: string) => void;
  onReleasePlayer?: (playerId: string) => void;
  onRetirePlayer?: (playerId: string) => void;
  onToggleForcedStarter?: (playerId: string) => void;
  onEmergencyRehab?: (playerId: string) => void;
  onGoTrade?: (playerId: string) => void;
  onChangePrimaryPosition?: (playerId: string, pos: BatterPosition) => void;
  onSpecialTraining?: (playerId: string, mode: 'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential', target: string) => void;
  onMentalCare?: (playerId: string, trait: 'clutch' | 'workEthic' | 'loyalty') => void;
  tradeTargetAction?: {
    inPackage: boolean;
    disabled?: boolean;
    disabledReason?: string;
    onToggle: () => void;
  };
}

export const PlayerModal: React.FC<Props> = ({
  player,
  teamName,
  primaryColor,
  secondaryColor,
  userRegionId,
  isUserPlayer,
  scoutRating = 60,
  scoutStyle,
  isForcedStarter,
  teamCash,
  userTeam,
  targetYear,
  initialPanel,
  options,
  proUnlocked,
  onOpenProStore,
  onEditPlayerRatings,
  onClose,
  onToggleTradeBlock,
  onToggleFavorite,
  onReleasePlayer,
  onRetirePlayer,
  onToggleForcedStarter,
  onEmergencyRehab,
  onGoTrade,
  onChangePrimaryPosition,
  onSpecialTraining,
  onMentalCare,
  tradeTargetAction,
}) => {
  useBackHandler(true, onClose);
  const grades = formatPersonalityGrade(player);
  const isLocal = Boolean(userRegionId && isSameProvince(player, userRegionId));
  const [statView, setStatView] = useState<'season' | 'career' | 'farm'>('season');
  const [posPanelOpen, setPosPanelOpen] = useState(false);
  const [selectedPos, setSelectedPos] = useState<BatterPosition>(
    ((player.primaryPosition ?? player.position) as BatterPosition) || 'DH',
  );
  const [activeCarePanel, setActiveCarePanel] = useState<'none' | 'training' | 'mental'>(initialPanel ?? 'none');
  const [trainMode, setTrainMode] = useState<'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential'>('stat');
  const [trainTarget, setTrainTarget] = useState<string>('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editAge, setEditAge] = useState(player.age);
  const [editPot, setEditPot] = useState(player.potential);
  const [editPeak, setEditPeak] = useState(player.peakAge);
  const [editCon, setEditCon] = useState(player.batter?.contact ?? 50);
  const [editPow, setEditPow] = useState(player.batter?.power ?? 50);
  const [editEye, setEditEye] = useState(player.batter?.eye ?? 50);
  const [editSpd, setEditSpd] = useState(player.batter?.speed ?? 50);
  const [editDef, setEditDef] = useState(player.batter?.defense ?? 50);
  const [editStuff, setEditStuff] = useState(player.pitcher?.stuff ?? 50);
  const [editCtrl, setEditCtrl] = useState(player.pitcher?.control ?? 50);
  const [editBrk, setEditBrk] = useState(player.pitcher?.breaking ?? 50);
  const [editStam, setEditStam] = useState(player.pitcher?.stamina ?? 50);
  const [editClutch, setEditClutch] = useState(player.personality.clutch);
  const [editEthic, setEditEthic] = useState(player.personality.workEthic);
  const [editLoyalty, setEditLoyalty] = useState(player.personality.loyalty);
  const bSeason = getPlayerBattingMetrics(player.stats);
  const bCareer = getPlayerBattingMetrics(player.careerStats);
  const pSeason = getPlayerPitchingMetrics(player.stats);
  const pCareer = getPlayerPitchingMetrics(player.careerStats);
  const def = getEffectiveDefense(player);
  const curPrimary = (player.primaryPosition ?? player.position) as BatterPosition;
  const natPos = (player.naturalPosition ?? curPrimary) as BatterPosition;
  const natSec = player.naturalSecondaries ?? player.secondaryPositions ?? [];
  const isConverted = Boolean(!player.isPitcher && player.naturalPosition && player.naturalPosition !== curPrimary);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 min-w-0">
            <PlayerAvatar
              player={player}
              primaryColor={primaryColor}
              secondaryColor={secondaryColor}
              size={56}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                  {player.preferredRole ?? player.position}
                </span>
                {isConverted && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                    원: {player.naturalPosition} · 전환
                  </span>
                )}
                {!player.isPitcher && player.secondaryPositions && player.secondaryPositions.length > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                    부포지션: {player.secondaryPositions.join('/')}
                  </span>
                )}
                {player.isForeign ? (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                    {player.nationality} · KBO {player.kboForeignSeasons ?? 0}/5년
                  </span>
                ) : (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${isLocal ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'bg-slate-800 text-slate-300'}`}>
                    출신: {getRegionName(player.hometownRegionId)}
                    {getRegionProvince(player.hometownRegionId)
                      ? ` (${getRegionProvince(player.hometownRegionId)}${isLocal ? ' · 로컬' : ''})`
                      : isLocal
                      ? ' (로컬)'
                      : ''}
                  </span>
                )}
                {player.naturalizedDomestic && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                    {player.nationality} → 국내전환(5년+)
                  </span>
                )}
                {player.overseasReturn && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 font-bold">
                    {player.overseasReturn} 해외파 리턴
                  </span>
                )}
                {player.isSuperstarProspect && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-400/50 text-fuchsia-200 font-black">
                    ⚡ 세대급 슈퍼스타
                  </span>
                )}
                {player.retiringAfterSeason && <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">은퇴예고</span>}
                {player.retirementRefused && <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">미계약예정</span>}
                {player.onTradeBlock && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">트레이드 블록</span>}
                {player.injuryDays > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                    부상: {player.injuryType ?? '회복중'} ({player.injuryDays}일)
                  </span>
                )}
                {player.age >= 36 && <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">은퇴 검토 대상</span>}
              </div>
              <h3 className="text-xl font-bold mt-1 flex items-center gap-1.5">
                <span className="text-xs px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-black">#{getPlayerJerseyNumber(player)}</span>
                {player.name}
                {onToggleFavorite && (
                  <button
                    onClick={() => onToggleFavorite(player.id)}
                    className={player.favorite ? 'text-amber-300' : 'text-slate-600 hover:text-amber-300'}
                  >
                    <Star className={`w-4 h-4 ${player.favorite ? 'fill-current' : ''}`} />
                  </button>
                )}
              </h3>
              <p className="text-xs text-slate-400">
                {teamName} · {player.age}세 · OVR <b className="text-slate-100">{player.overall}</b> · 예상 잠재력{' '}
                <b className="text-amber-300">{displayScoutPotential(player, scoutRating, scoutStyle)}</b>
              </p>
              <p className="text-[11px] text-emerald-300 mt-0.5">
                계약: 연 <b>{player.salary}억</b> × <b>{player.contractYears}년</b> (잔여 총액 <b>{(player.salary * player.contractYears).toFixed(1)}억</b>)
                {player.isPitcher && player.preferredRole && ` · 선호역할: ${player.preferredRole === 'SP' ? '선발' : player.preferredRole === 'CL' ? '마무리' : '중간'}`}
                {player.isPitcher && player.bullpenRole && player.bullpenRole !== 'AUTO' && ` (${player.bullpenRole === 'SU' ? '셋업맨' : player.bullpenRole === 'HI' ? '필승조' : '추격조'})`}
                {!player.isPitcher && (player.primaryPositions?.length || player.primaryPosition) && (
                  ` · 주포지션: ${(player.primaryPositions ?? [player.primaryPosition!]).join(', ')}`
                )}
              </p>
              {(player.awards ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[...(player.awards ?? [])].reverse().slice(0, 8).map((aw, i) => (
                    <span
                      key={`${aw.year}-${aw.label}-${i}`}
                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${
                        aw.type === 'MVP'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                          : aw.type === 'GG'
                          ? 'bg-yellow-500/15 text-yellow-200 border-yellow-400/40'
                          : aw.type === 'ROOKIE'
                          ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                          : 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35'
                      }`}
                    >
                      {aw.type === 'MVP' ? '🏆 ' : aw.type === 'GG' ? '🧤 ' : aw.type === 'ROOKIE' ? '⭐ ' : '👑 '}
                      {aw.label} {String(aw.year).slice(-2)}
                    </span>
                  ))}
                  {(player.awards ?? []).length > 8 && (
                    <span className="text-[9px] px-1 py-0.5 text-slate-400">+{(player.awards ?? []).length - 8}</span>
                  )}
                </div>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar: Fame, Condition, Morale, Fatigue */}
        <section className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">유명도</div>
            <b className="text-amber-300">{player.fame ?? 30}</b>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">컨디션</div>
            <b className="text-emerald-300">{Math.round(player.condition ?? 70)}</b>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">사기</div>
            <b className="text-sky-300">{Math.round(player.morale)}</b>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">피로도</div>
            <b className={player.fatigue > 70 ? 'text-rose-400' : 'text-slate-200'}>{Math.round(player.fatigue)}%</b>
          </div>
        </section>

        {!isUserPlayer && (() => {
          const sr = getScoutReport(player, scoutRating, scoutStyle);
          return (
            <section className="bg-sky-500/10 border border-sky-500/30 rounded-xl p-2.5 text-[11px] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sky-300">
                  스카우트 리포트 · {sr.archetype}
                </span>
                <span className="text-[10px] text-sky-200/80">
                  신뢰도 {sr.accuracyPct}% · OVR {sr.ovrRange}
                </span>
              </div>
              <div className="text-[10px] text-slate-200 flex items-center justify-between gap-2 flex-wrap">
                <span>{sr.isEstimatedStat ? '📊 ' : '📈 '}{sr.statLine}</span>
                {!player.isPitcher && player.secondaryPositions && player.secondaryPositions.length > 0 && (
                  <span className="text-slate-400">
                    부포지션: {player.secondaryPositions.map((sp) => `${sp}(${player.posInnings?.[sp] ?? 0}/500이닝)`).join(', ')}
                  </span>
                )}
              </div>
            </section>
          );
        })()}

        {/* Ratings: Radar + Bars + Grades + Aging Curve */}
        <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-300">능력치 · 레이더 · 성장 곡선</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              player.age <= 24 ? 'bg-emerald-500/20 text-emerald-300' : player.age <= player.peakAge + 2 ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
            }`}>
              {player.age <= 24 ? '성장기' : player.age <= player.peakAge + 2 ? '전성기' : '하락기'} (정점 {player.peakAge}세)
            </span>
          </div>

          {(() => {
            const gradeOf = (v: number) =>
              v >= 80
                ? { g: 'S', text: 'text-amber-300', bg: 'bg-amber-500/20', bar: 'bg-amber-400' }
                : v >= 70
                ? { g: 'A', text: 'text-emerald-300', bg: 'bg-emerald-500/20', bar: 'bg-emerald-400' }
                : v >= 60
                ? { g: 'B', text: 'text-sky-300', bg: 'bg-sky-500/20', bar: 'bg-sky-400' }
                : v >= 50
                ? { g: 'C', text: 'text-slate-300', bg: 'bg-slate-800', bar: 'bg-slate-400' }
                : { g: 'D', text: 'text-rose-300', bg: 'bg-rose-500/20', bar: 'bg-rose-400' };

            const items = player.isPitcher && player.pitcher
              ? [
                  { label: '구위', val: player.pitcher.stuff, disp: `${player.pitcher.stuff}` },
                  { label: '제구', val: player.pitcher.control, disp: `${player.pitcher.control}` },
                  { label: '변화', val: player.pitcher.breaking, disp: `${player.pitcher.breaking}` },
                  { label: '체력', val: player.pitcher.stamina, disp: `${player.pitcher.stamina}` },
                ]
              : player.batter
              ? [
                  { label: '컨택', val: player.batter.contact, disp: `${player.batter.contact}` },
                  { label: '파워', val: player.batter.power, disp: `${player.batter.power}` },
                  { label: '선구', val: player.batter.eye, disp: `${player.batter.eye}` },
                  { label: '주력', val: player.batter.speed, disp: `${player.batter.speed}` },
                  {
                    label: '수비',
                    val: def.effective,
                    disp: def.kind === 'primary' ? `${def.base}` : `${def.base}(${def.effective})`,
                  },
                ]
              : [];

            if (items.length === 0) return null;
            const n = items.length;
            const cx = 62, cy = 62, rad = 42;
            const pt = (idx: number, ratio: number) => {
              const ang = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
              return `${(cx + Math.cos(ang) * rad * ratio).toFixed(1)},${(cy + Math.sin(ang) * rad * ratio).toFixed(1)}`;
            };
            const norm = (v: number) => Math.max(0.18, Math.min(1, (v - 20) / 72));
            const radarPoints = items.map((it, i) => pt(i, norm(it.val))).join(' ');

            return (
              <div className="grid grid-cols-[124px_1fr] gap-3 items-center">
                <svg viewBox="0 0 124 124" className="w-[124px] h-[124px] shrink-0">
                  {[0.33, 0.66, 1].map((r) => (
                    <polygon
                      key={r}
                      points={items.map((_, i) => pt(i, r)).join(' ')}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="0.9"
                    />
                  ))}
                  {items.map((_, i) => {
                    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                    return (
                      <line
                        key={i}
                        x1={cx}
                        y1={cy}
                        x2={(cx + Math.cos(ang) * rad).toFixed(1)}
                        y2={(cy + Math.sin(ang) * rad).toFixed(1)}
                        stroke="#334155"
                        strokeWidth="0.8"
                      />
                    );
                  })}
                  <polygon
                    points={radarPoints}
                    fill={player.isPitcher ? '#38bdf8' : '#34d399'}
                    fillOpacity="0.28"
                    stroke={player.isPitcher ? '#38bdf8' : '#34d399'}
                    strokeWidth="1.8"
                  />
                  {items.map((it, i) => {
                    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                    const lx = cx + Math.cos(ang) * (rad + 14);
                    const ly = cy + Math.sin(ang) * (rad + 12) + 3;
                    return (
                      <text key={it.label} x={lx.toFixed(1)} y={ly.toFixed(1)} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">
                        {it.label}
                      </text>
                    );
                  })}
                </svg>

                <div className="space-y-1.5">
                  {items.map((it) => {
                    const g = gradeOf(it.val);
                    const pct = Math.max(8, Math.min(100, ((it.val - 20) / 75) * 100));
                    return (
                      <div key={it.label} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300 font-semibold">{it.label}</span>
                          <span className="flex items-center gap-1">
                            <b className={it.label === '수비' && def.kind !== 'primary' ? 'text-amber-300' : 'text-slate-100'}>
                              {it.disp}
                            </b>
                            <span className={`text-[9px] font-black px-1 rounded ${g.bg} ${g.text}`}>{g.g}</span>
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${g.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                        {it.label === '수비' && def.kind !== 'primary' && def.note && (
                          <div className="text-[9px] text-amber-300/90 text-right">{def.note}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Compact Growth / Aging Curve SVG */}
          {(() => {
            const minAge = 18, maxAge = 40;
            const w = 260, h = 56;
            const peak = Math.max(22, Math.min(35, player.peakAge));
            const curveVal = (age: number) => {
              if (age <= peak) return Math.max(0.32, 1 - Math.pow((peak - age) / Math.max(1, peak - 17), 1.6) * 0.55);
              return Math.max(0.18, 1 - Math.pow((age - peak) / Math.max(1, 41 - peak), 1.45) * 0.72);
            };
            const toX = (age: number) => 12 + ((Math.max(minAge, Math.min(maxAge, age)) - minAge) / (maxAge - minAge)) * (w - 24);
            const toY = (v: number) => h - 14 - v * (h - 22);
            const pts = Array.from({ length: maxAge - minAge + 1 }, (_, idx) => {
              const a = minAge + idx;
              return `${toX(a).toFixed(1)},${toY(curveVal(a)).toFixed(1)}`;
            }).join(' ');
            const curX = toX(player.age);
            const curY = toY(curveVal(player.age));
            const peakStartX = toX(peak - 1.5);
            const peakEndX = toX(peak + 2);
            return (
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1.5">
                <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-14">
                  <rect x={peakStartX} y="4" width={Math.max(6, peakEndX - peakStartX)} height={h - 16} rx="3" fill="#fbbf24" fillOpacity="0.14" />
                  <polyline fill="none" stroke="#64748b" strokeWidth="2" points={pts} />
                  <circle cx={curX} cy={curY} r="4.5" fill={player.age <= 24 ? '#34d399' : player.age <= peak + 2 ? '#fbbf24' : '#fb7185'} stroke="#0f172a" strokeWidth="1.5" />
                  <text x="12" y={h - 2} fill="#64748b" fontSize="8">18세</text>
                  <text x={toX(peak)} y={h - 2} textAnchor="middle" fill="#fbbf24" fontSize="8">정점 {peak}</text>
                  <text x={w - 12} y={h - 2} textAnchor="end" fill="#64748b" fontSize="8">40세</text>
                </svg>
              </div>
            );
          })()}

          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="bg-slate-900 rounded-lg py-1.5">훈련: <b className="text-emerald-300">{grades.ethic}</b></div>
            <div className="bg-slate-900 rounded-lg py-1.5">큰경기: <b className="text-amber-300">{grades.clutch}</b></div>
            <div className="bg-slate-900 rounded-lg py-1.5">성향: <b className="text-sky-300">{grades.loyalty}</b></div>
          </div>

          {isUserPlayer && userTeam && (onSpecialTraining || onMentalCare) && (() => {
            const effYear = targetYear ?? 0;
            const trainProfile = getSpecialTrainingProfile(userTeam, options);
            const mentalProfile = getMentalCareProfile(userTeam, options);
            const specialUsed = userTeam.specialTrainingsUsedYear === effYear ? (userTeam.specialTrainingsCount ?? 0) : 0;
            const mentalUsed = userTeam.mentalCareUsedYear === effYear ? (userTeam.mentalCareCount ?? 0) : 0;
            const cash = teamCash ?? userTeam.finances.cash;
            const alreadyTrained = !trainProfile.allowRepeat && player.specialTrainedYear === effYear;
            const isPitcher = player.isPitcher;
            const statOpts = isPitcher
              ? [
                  { id: 'stuff', label: '구위' },
                  { id: 'control', label: '제구' },
                  { id: 'breaking', label: '변화' },
                  { id: 'stamina', label: '체력' },
                ]
              : [
                  { id: 'contact', label: '컨택' },
                  { id: 'power', label: '파워' },
                  { id: 'eye', label: '선구' },
                  { id: 'speed', label: '주력' },
                  { id: 'defense', label: '수비' },
                ];
            const allPos: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
            const primList =
              player.primaryPositions ??
              ((player.primaryPosition ?? player.position)
                ? [(player.primaryPosition ?? player.position) as BatterPosition]
                : []);
            const posOpts = !isPitcher
              ? allPos.filter((pos) => !primList.includes(pos) && !(player.secondaryPositions ?? []).includes(pos))
              : [];
            const promoteOpts = !isPitcher
              ? (player.secondaryPositions ?? []).filter((pos) => !primList.includes(pos))
              : [];
            const effMode: 'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential' =
              trainMode === 'potential'
                ? 'potential'
                : isPitcher
                ? trainMode === 'pitcherRole'
                  ? 'pitcherRole'
                  : 'stat'
                : trainMode === 'position' && posOpts.length > 0
                ? 'position'
                : trainMode === 'promotePrimary' && promoteOpts.length > 0
                ? 'promotePrimary'
                : 'stat';
            const effTarget =
              effMode === 'potential'
                ? 'potential'
                : effMode === 'stat'
                ? statOpts.some((s) => s.id === trainTarget)
                  ? trainTarget
                  : statOpts[0].id
                : effMode === 'position'
                ? posOpts.includes(trainTarget as BatterPosition)
                  ? trainTarget
                  : posOpts[0] ?? ''
                : effMode === 'promotePrimary'
                ? promoteOpts.includes(trainTarget as BatterPosition)
                  ? trainTarget
                  : promoteOpts[0] ?? ''
                : player.position === 'SP' || player.preferredRole === 'SP'
                ? 'RP'
                : 'SP';
            const trainCost =
              effMode === 'stat'
                ? SPECIAL_TRAINING_STAT_COST
                : effMode === 'potential'
                ? SPECIAL_TRAINING_POT_COST
                : SPECIAL_TRAINING_POS_COST;
            const canTrain =
              Boolean(onSpecialTraining) &&
              (effMode !== 'potential' || Boolean(proUnlocked)) &&
              !alreadyTrained &&
              specialUsed < trainProfile.maxPerYear &&
              cash >= trainCost &&
              Boolean(effTarget);

            return (
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  {onSpecialTraining && (
                    <button
                      type="button"
                      onClick={() => setActiveCarePanel((p) => (p === 'training' ? 'none' : 'training'))}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 transition ${
                        activeCarePanel === 'training'
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-emerald-300'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      개인 특훈 ({specialUsed}/{trainProfile.maxPerYear})
                    </button>
                  )}
                  {onMentalCare && (
                    <button
                      type="button"
                      onClick={() => setActiveCarePanel((p) => (p === 'mental' ? 'none' : 'mental'))}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 transition ${
                        activeCarePanel === 'mental'
                          ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200'
                          : 'bg-slate-900 border-slate-700 text-fuchsia-300'
                      }`}
                    >
                      <Brain className="w-3.5 h-3.5" />
                      멘탈 케어 ({mentalUsed}/{mentalProfile.maxPerYear})
                    </button>
                  )}
                </div>

                {activeCarePanel === 'training' && onSpecialTraining && (() => {
                  const getStatVal = (id: string) =>
                    player.isPitcher && player.pitcher
                      ? (player.pitcher[id as 'stuff' | 'control' | 'breaking' | 'stamina'] ?? 50)
                      : player.batter
                      ? (player.batter[id as 'contact' | 'power' | 'eye' | 'speed' | 'defense'] ?? 50)
                      : 50;
                  const curStatVal = effMode === 'potential' ? player.potential : getStatVal(effTarget);
                  const scaled =
                    effMode === 'potential'
                      ? calcScaledTrainingRange(curStatVal, 2, 4)
                      : calcScaledTrainingRange(curStatVal, trainProfile.minGain, trainProfile.maxGain);
                  return (
                  <div className="bg-slate-900/90 border border-emerald-500/35 rounded-xl p-2.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[10px] gap-1 flex-wrap">
                      <span className="font-bold text-emerald-300">
                        {effMode === 'stat' || effMode === 'potential'
                          ? `예상 +${scaled.min}~${scaled.max} (현재 ${curStatVal} · 효율 ${scaled.pctLabel})`
                          : `상승폭 +${trainProfile.minGain}~${trainProfile.maxGain}`}
                        {effMode === 'stat' ? ` · 상한 ${trainProfile.statCap}` : ''}
                      </span>
                      <span className="text-slate-400">보유 {formatCash(cash, 1)}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setTrainMode('stat');
                          setTrainTarget('');
                        }}
                        className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                          effMode === 'stat'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        능력치 특훈 ({SPECIAL_TRAINING_STAT_COST}억)
                      </button>
                      {!isPitcher ? (
                        <button
                          type="button"
                          disabled={posOpts.length === 0}
                          onClick={() => {
                            setTrainMode('position');
                            setTrainTarget('');
                          }}
                          className={`py-1.5 rounded-lg text-[10px] font-bold border disabled:opacity-40 ${
                            effMode === 'position'
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          부포지션 ({SPECIAL_TRAINING_POS_COST}억)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setTrainMode('pitcherRole');
                            setTrainTarget('');
                          }}
                          className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                            effMode === 'pitcherRole'
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          {player.position === 'SP' || player.preferredRole === 'SP'
                            ? `선발→불펜 (${SPECIAL_TRAINING_POS_COST}억)`
                            : `불펜→선발 (${SPECIAL_TRAINING_POS_COST}억)`}
                        </button>
                      )}
                    </div>
                    {!isPitcher && promoteOpts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setTrainMode('promotePrimary');
                          setTrainTarget('');
                        }}
                        className={`w-full py-1.5 rounded-lg text-[10px] font-bold border ${
                          effMode === 'promotePrimary'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        보조→주포지션 승격 ({SPECIAL_TRAINING_POS_COST}억)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!proUnlocked) {
                          onOpenProStore?.();
                          return;
                        }
                        setTrainMode('potential');
                        setTrainTarget('potential');
                      }}
                      className={`w-full py-1.5 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 ${
                        effMode === 'potential'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : proUnlocked
                          ? 'bg-slate-950 border-amber-500/40 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <Crown className="w-3 h-3" />
                      잠재력 돌파 ({SPECIAL_TRAINING_POT_COST}억 · PRO)
                    </button>
                    <div className="flex gap-1 flex-wrap">
                      {effMode === 'potential' ? (
                        <span className="text-[10px] text-amber-300">
                          잠재력 +2~4 (최대 99) · 전성기 정점 +1세 (최대 34세)
                        </span>
                      ) : effMode === 'stat'
                        ? statOpts.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setTrainTarget(s.id)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                                effTarget === s.id
                                  ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                                  : 'bg-slate-950 border-slate-800 text-slate-300'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))
                        : effMode === 'position'
                        ? posOpts.map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => setTrainTarget(pos)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                                effTarget === pos
                                  ? 'bg-sky-400 border-sky-300 text-slate-950'
                                  : 'bg-slate-950 border-slate-800 text-slate-300'
                              }`}
                            >
                              {pos}
                            </button>
                          ))
                        : effMode === 'promotePrimary'
                        ? promoteOpts.map((pos) => (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => setTrainTarget(pos)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                                effTarget === pos
                                  ? 'bg-amber-400 border-amber-300 text-slate-950'
                                  : 'bg-slate-950 border-slate-800 text-slate-300'
                              }`}
                            >
                              {pos} 승격
                            </button>
                          ))
                        : (
                            <span className="text-[10px] text-amber-300">
                              {effTarget === 'SP' ? '체력 +14 · 선발 투수(SP)로 전환됩니다.' : '구위+2·변화+1 · 불펜 투수(RP)로 전환됩니다.'}
                            </span>
                          )}
                    </div>
                    <button
                      type="button"
                      disabled={!canTrain}
                      onClick={() => onSpecialTraining(player.id, effMode, effTarget)}
                      className={`w-full py-2 rounded-lg text-[11px] font-bold transition ${
                        canTrain
                          ? 'bg-emerald-500 text-slate-950 active:scale-[0.99]'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {effMode === 'potential' && !proUnlocked
                        ? 'PRO 에디션 해제 필요'
                        : alreadyTrained
                        ? '이 선수는 올해 특훈 완료'
                        : specialUsed >= trainProfile.maxPerYear
                        ? `올해 팀 특훈 한도(${trainProfile.maxPerYear}회) 도달`
                        : cash < trainCost
                        ? `자금 부족 (${trainCost}억 필요)`
                        : `특훈 실행 (${trainCost}억)`}
                    </button>
                  </div>
                  );
                })()}

                {activeCarePanel === 'mental' && onMentalCare && (
                  <div className="bg-slate-900/90 border border-fuchsia-500/35 rounded-xl p-2.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-fuchsia-300">
                        +{mentalProfile.minGain}~{mentalProfile.maxGain} 상승 · 상한 {mentalProfile.maxCap} · 사기 +{mentalProfile.moraleGain}
                      </span>
                      <span className="text-slate-400">보유 {formatCash(cash, 1)}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'clutch' as const, label: '강심장 케어', val: player.personality.clutch, grade: grades.clutch },
                        { id: 'workEthic' as const, label: '성실도 케어', val: player.personality.workEthic, grade: grades.ethic },
                        { id: 'loyalty' as const, label: '충성심 케어', val: player.personality.loyalty, grade: grades.loyalty },
                      ]).map((tr) => {
                        const cost = MENTAL_CARE_COSTS[tr.id];
                        const maxed = tr.val >= mentalProfile.maxCap - 3;
                        const limitHit = mentalUsed >= mentalProfile.maxPerYear;
                        const canCare = !maxed && !limitHit && cash >= cost;
                        const sc = calcScaledTrainingRange(tr.val, mentalProfile.minGain, mentalProfile.maxGain);
                        return (
                          <button
                            key={tr.id}
                            type="button"
                            disabled={!canCare}
                            onClick={() => onMentalCare(player.id, tr.id)}
                            className={`p-2 rounded-lg border text-left transition ${
                              canCare
                                ? 'bg-fuchsia-500/15 border-fuchsia-400/50 text-fuchsia-100 active:scale-95'
                                : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <div className="text-[10px] font-bold">{tr.label}</div>
                            <div className="text-[9px] text-slate-300 mt-0.5">{tr.grade} ({tr.val})</div>
                            <div className="text-[9px] text-emerald-300 mt-0.5">
                              {maxed ? '-' : `+${sc.min}~${sc.max}${sc.mult < 1 ? ` (${sc.pctLabel})` : ''}`}
                            </div>
                            <div className="text-[9px] text-fuchsia-300 font-bold mt-0.5">
                              {maxed ? 'MAX' : limitHit ? '한도' : `${cost}억`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {onEditPlayerRatings && (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => {
                  if (!proUnlocked) {
                    onOpenProStore?.();
                    return;
                  }
                  if (!editorOpen) {
                    setEditAge(player.age);
                    setEditPot(player.potential);
                    setEditPeak(player.peakAge);
                    setEditCon(player.batter?.contact ?? 50);
                    setEditPow(player.batter?.power ?? 50);
                    setEditEye(player.batter?.eye ?? 50);
                    setEditSpd(player.batter?.speed ?? 50);
                    setEditDef(player.batter?.defense ?? 50);
                    setEditStuff(player.pitcher?.stuff ?? 50);
                    setEditCtrl(player.pitcher?.control ?? 50);
                    setEditBrk(player.pitcher?.breaking ?? 50);
                    setEditStam(player.pitcher?.stamina ?? 50);
                    setEditClutch(player.personality.clutch);
                    setEditEthic(player.personality.workEthic);
                    setEditLoyalty(player.personality.loyalty);
                  }
                  setEditorOpen((v) => !v);
                }}
                className={`w-full py-1.5 px-2.5 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1.5 transition ${
                  editorOpen && proUnlocked
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : proUnlocked
                    ? 'bg-slate-900 border-amber-500/40 text-amber-300 hover:bg-slate-800'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-500/50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>선수 수치 조정 (PRO)</span>
                {!proUnlocked && <Crown className="w-3 h-3 text-amber-400" />}
              </button>

              {proUnlocked && editorOpen && (
                <div className="bg-slate-900/95 border border-amber-500/40 rounded-xl p-3 space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300">커스텀 수치 편집기</span>
                    <span className="text-[10px] text-slate-400">적용 시 OVR 자동 재계산</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: '나이', val: editAge, set: setEditAge, min: 17, max: 45 },
                      { label: '잠재력', val: editPot, set: setEditPot, min: 30, max: 99 },
                      { label: '전성기', val: editPeak, set: setEditPeak, min: 22, max: 38 },
                    ].map((f) => (
                      <label key={f.label} className="space-y-0.5 block">
                        <div className="flex justify-between text-[10px] text-slate-300">
                          <span>{f.label}</span>
                          <span className="font-bold text-amber-200">{f.val}</span>
                        </div>
                        <input
                          type="range"
                          min={f.min}
                          max={f.max}
                          value={f.val}
                          onChange={(e) => f.set(Number(e.target.value))}
                          className="w-full accent-amber-400"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1 border-t border-slate-800">
                    {(player.isPitcher
                      ? [
                          { label: '구위', val: editStuff, set: setEditStuff },
                          { label: '제구', val: editCtrl, set: setEditCtrl },
                          { label: '변화', val: editBrk, set: setEditBrk },
                          { label: '체력', val: editStam, set: setEditStam },
                        ]
                      : [
                          { label: '컨택', val: editCon, set: setEditCon },
                          { label: '파워', val: editPow, set: setEditPow },
                          { label: '선구', val: editEye, set: setEditEye },
                          { label: '주력', val: editSpd, set: setEditSpd },
                          { label: '수비', val: editDef, set: setEditDef },
                        ]
                    ).map((f) => (
                      <label key={f.label} className="space-y-0.5 block">
                        <div className="flex justify-between text-[10px] text-slate-300">
                          <span>{f.label}</span>
                          <span className="font-bold text-emerald-300">{f.val}</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={99}
                          value={f.val}
                          onChange={(e) => f.set(Number(e.target.value))}
                          className="w-full accent-emerald-400"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800">
                    {[
                      { label: '강심장', val: editClutch, set: setEditClutch },
                      { label: '성실도', val: editEthic, set: setEditEthic },
                      { label: '충성심', val: editLoyalty, set: setEditLoyalty },
                    ].map((f) => (
                      <label key={f.label} className="space-y-0.5 block">
                        <div className="flex justify-between text-[10px] text-slate-300">
                          <span>{f.label}</span>
                          <span className="font-bold text-fuchsia-300">{f.val}</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={99}
                          value={f.val}
                          onChange={(e) => f.set(Number(e.target.value))}
                          className="w-full accent-fuchsia-400"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditPlayerRatings(player.id, { clearInjury: true })}
                      className="py-1.5 rounded-lg text-[10px] font-bold bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-500/30"
                    >
                      부상 즉시 회복
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditPlayerRatings(player.id, { clearFatigue: true })}
                      className="py-1.5 rounded-lg text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30"
                    >
                      피로 0% 회복
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const patch: PlayerRatingPatch = {
                        age: editAge,
                        potential: editPot,
                        peakAge: editPeak,
                        personality: {
                          clutch: editClutch,
                          workEthic: editEthic,
                          loyalty: editLoyalty,
                        },
                        ...(player.isPitcher
                          ? {
                              pitcher: {
                                stuff: editStuff,
                                control: editCtrl,
                                breaking: editBrk,
                                stamina: editStam,
                              },
                            }
                          : {
                              batter: {
                                contact: editCon,
                                power: editPow,
                                eye: editEye,
                                speed: editSpd,
                                defense: editDef,
                              },
                            }),
                      };
                      onEditPlayerRatings(player.id, patch);
                      setEditorOpen(false);
                    }}
                    className="w-full py-2 rounded-lg text-[11px] font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 active:scale-[0.99]"
                  >
                    능력치 적용
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Season & Career Stats (compact grid) */}
        <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold text-slate-300">기록</div>
            <div className="flex gap-1">
              {([['season', '시즌'], ['career', '통산'], ...(player.farmStats && player.farmStats.games > 0 ? [['farm', '2군']] : [])] as [string, string][]).map(([id, label]) => (
                <button key={id} onClick={() => setStatView(id as 'season' | 'career' | 'farm')} className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${statView === id ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {(() => {
            const cell = (label: string, value: React.ReactNode, hi = false) => (
              <div key={label} className="bg-slate-900 rounded-lg py-1.5 px-1 text-center">
                <div className="text-[9px] text-slate-500">{label}</div>
                <div className={`text-[12px] font-bold ${hi ? 'text-emerald-300' : 'text-slate-100'}`}>{value}</div>
              </div>
            );
            if (statView === 'farm' && player.farmStats) {
              const f = player.farmStats;
              return (
                <div className="grid grid-cols-4 gap-1.5">
                  {player.isPitcher
                    ? [cell('경기', f.games), cell('이닝', formatIP(f.ipOuts)), cell('ERA', f.ipOuts > 0 ? ((f.er * 27) / f.ipOuts).toFixed(2) : '0.00', true), cell('SO', f.so)]
                    : [cell('경기', f.games), cell('타율', f.ab > 0 ? (f.hits / f.ab).toFixed(3) : '.000', true), cell('HR', f.hr), cell('타점', f.rbi)]}
                </div>
              );
            }
            const st = statView === 'career' ? player.careerStats : player.stats;
            if (player.isPitcher) {
              const m = statView === 'career' ? pCareer : pSeason;
              return (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[cell('ERA', m.era.toFixed(2), true), cell('WHIP', m.whip.toFixed(2)), cell('이닝', m.ip), cell('경기', st.games)]}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[cell('승', st.wins), cell('패', st.losses), cell('세', st.saves), cell('홀', st.holds ?? 0)]}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[cell('SO', st.soPitched), cell('BB', st.bbAllowed), cell('피안타', st.hitsAllowed), cell('피HR', st.hrAllowed)]}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[cell('선발', st.gs), cell('K/9', st.ipOuts > 0 ? ((st.soPitched * 27) / st.ipOuts).toFixed(1) : '-'), cell('BB/9', st.ipOuts > 0 ? ((st.bbAllowed * 27) / st.ipOuts).toFixed(1) : '-'), cell('실점', st.runsAllowed)]}
                  </div>
                </div>
              );
            }
            const m = statView === 'career' ? bCareer : bSeason;
            const po = st.po ?? 0, a = st.assists ?? 0, e = st.errors ?? 0;
            return (
              <div className="space-y-1.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {[cell('타율', m.avg.toFixed(3), true), cell('OPS', m.ops.toFixed(3), true), cell('출루', st.pa > 0 ? ((st.hits + st.bb) / st.pa).toFixed(3) : '.000'), cell('장타', st.ab > 0 ? ((st.hits + st.doubles + st.triples * 2 + st.hr * 3) / st.ab).toFixed(3) : '.000')]}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[cell('경기', st.games), cell('타석', st.pa), cell('안타', st.hits), cell('HR', st.hr)]}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[cell('타점', st.rbi), cell('득점', st.runs), cell('BB', st.bb), cell('SO', st.so)]}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[cell('2루타', st.doubles), cell('3루타', st.triples), cell('도루', st.sb), cell('도실', st.cs ?? 0)]}
                </div>
                <div className="text-[10px] text-slate-500 pt-0.5">수비 ({player.position})</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[cell('자살', po), cell('보살', a), cell('실책', e), cell('수비율', po + a + e > 0 ? ((po + a) / (po + a + e)).toFixed(3) : '-', true)]}
                </div>
              </div>
            );
          })()}
        </section>

        {/* 연도별 기록 & 성장 */}
        <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
          <div className="text-[11px] font-bold text-slate-300">연도별 기록 · 능력치/잠재력 변화</div>
          {(player.seasonHistory ?? []).length === 0 ? (
            <div className="text-slate-500 text-[11px]">시즌이 끝나면 연도별 기록이 쌓입니다.</div>
          ) : (
            <div className="space-y-1.5">
              {[...(player.seasonHistory ?? [])].reverse().map((h) => {
                const st = h.stats;
                const dO = h.ovrEnd - h.ovrStart;
                const dP = isUserPlayer ? h.potEnd - h.potStart : 0;
                const potE = displayScoutPotential({ ...player, potential: h.potEnd }, scoutRating, scoutStyle);
                const fmtD = (d: number) => (d === 0 ? <span className="text-slate-500">±0</span> : d > 0 ? <span className="text-emerald-400">▲{d}</span> : <span className="text-rose-400">▼{-d}</span>);
                const ab = st.ab || 0;
                const avg = ab > 0 ? st.hits / ab : 0;
                const obp = st.pa > 0 ? (st.hits + st.bb) / st.pa : 0;
                const slg = ab > 0 ? (st.hits + st.doubles + st.triples * 2 + st.hr * 3) / ab : 0;
                const hasFirst = st.games > 0 || st.ipOuts > 0;
                const f = h.farmStats;
                const hasFarm = Boolean(f && f.games > 0);
                let detailLine: React.ReactNode;
                if (hasFirst) {
                  const line = player.isPitcher
                    ? `${st.wins}승 ${st.losses}패 ${st.saves}세 ${st.holds ?? 0}홀 · ERA ${st.ipOuts > 0 ? ((st.er * 27) / st.ipOuts).toFixed(2) : '-'} · ${formatIP(st.ipOuts)}이닝 ${st.soPitched}K`
                    : `${avg.toFixed(3)} ${st.hr}HR ${st.rbi}타점 ${st.sb}도루 · OPS ${(obp + slg).toFixed(3)} · 실책 ${st.errors ?? 0}`;
                  detailLine = `${st.games}경기 · ${line}${hasFarm ? ` · [2군 ${f!.games}G]` : ''}`;
                } else if (hasFarm) {
                  const fLine = player.isPitcher
                    ? `[2군] ${f!.games}경기 · ${formatIP(f!.ipOuts)}이닝 · ERA ${f!.ipOuts > 0 ? ((f!.er * 27) / f!.ipOuts).toFixed(2) : '-'} · ${f!.so}K`
                    : `[2군] ${f!.games}경기 · 타율 ${f!.ab > 0 ? (f!.hits / f!.ab).toFixed(3) : '.000'} · ${f!.hr}HR · ${f!.rbi}타점`;
                  detailLine = <span className="text-amber-300/90">{fLine}</span>;
                } else {
                  detailLine = (
                    <span className="text-slate-500">
                      [{h.rosterLevel === 2 ? '2군' : '1군'}] 출장 기록 없음 (육성/재활)
                    </span>
                  );
                }
                return (
                  <div key={h.year} className="bg-slate-900 rounded-lg px-2.5 py-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-200">{h.year} <span className="text-slate-500 font-normal">{h.age}세 · {h.teamName ?? '-'}</span></span>
                      <span className="text-slate-300">OVR {h.ovrEnd} {fmtD(dO)} <span className="text-slate-600">|</span> POT {potE} {isUserPlayer ? fmtD(dP) : ''}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{detailLine}</div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {tradeTargetAction && !isUserPlayer && (
          <button
            type="button"
            disabled={!tradeTargetAction.inPackage && Boolean(tradeTargetAction.disabled)}
            onClick={() => {
              tradeTargetAction.onToggle();
              if (!tradeTargetAction.inPackage) onClose();
            }}
            className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
              tradeTargetAction.inPackage
                ? 'bg-sky-500/20 border-sky-400 text-sky-200 hover:bg-sky-500/30'
                : tradeTargetAction.disabled
                ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-sky-500 text-slate-950 border-sky-400 hover:bg-sky-400'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {tradeTargetAction.inPackage
              ? '트레이드 대상 해제 (패키지에서 빼기)'
              : tradeTargetAction.disabled
              ? tradeTargetAction.disabledReason ?? '트레이드 대상 지정 불가'
              : '트레이드 대상 지목 (+ 패키지에 담기)'}
          </button>
        )}

        {onGoTrade && player.teamId !== null && !tradeTargetAction && (
          <button
            onClick={() => {
              onGoTrade(player.id);
              onClose();
            }}
            className="w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30 transition"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {isUserPlayer ? '이 선수로 트레이드 제안하기' : '이 선수 트레이드 영입 시도'}
          </button>
        )}

        {isUserPlayer && !player.isPitcher && onChangePrimaryPosition && (
          <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 space-y-2">
            <button
              type="button"
              onClick={() => {
                setSelectedPos(curPrimary);
                setPosPanelOpen((v) => !v);
              }}
              className="w-full flex items-center justify-between text-xs font-bold text-slate-200"
            >
              <span className="flex items-center gap-1.5">
                <Shuffle className="w-3.5 h-3.5 text-amber-300" />
                주포지션 변경 (수비 보정)
              </span>
              <span className="text-[10px] text-amber-300">
                현재 {curPrimary} {posPanelOpen ? '▲' : '▼'}
              </span>
            </button>

            {posPanelOpen && (() => {
              const preview = previewPrimaryPositionChange(player, selectedPos);
              const changed = selectedPos !== curPrimary;
              const defDelta = preview.nextEffectiveDefense - preview.currentEffectiveDefense;
              const ovrDelta = preview.nextOvr - preview.currentOvr;
              return (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-5 gap-1">
                    {BATTER_POSITION_LIST.map((pos) => {
                      const isCur = pos === curPrimary;
                      const isNat = pos === natPos;
                      const isNatSec = natSec.includes(pos) && !isNat;
                      const isSel = pos === selectedPos;
                      return (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => setSelectedPos(pos)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold border transition flex flex-col items-center justify-center leading-tight ${
                            isSel
                              ? 'bg-amber-400 border-amber-300 text-slate-950'
                              : isCur
                              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <span>{pos}</span>
                          <span className={`text-[8px] ${isSel ? 'text-slate-800' : 'text-slate-400'}`}>
                            {isCur ? '현재' : isNat ? '원' : isNatSec ? '부' : '전환'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {changed && (
                    <div className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-[11px] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-amber-300 font-bold">
                          {curPrimary} → {selectedPos} · {preview.isRevertToNatural ? '원포지션 복귀' : preview.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-slate-300">
                        <span>
                          실효 수비:{' '}
                          <b className={defDelta < 0 ? 'text-rose-300' : defDelta > 0 ? 'text-emerald-300' : 'text-slate-100'}>
                            {selectedPos === 'DH' ? '없음' : `${preview.currentEffectiveDefense} → ${preview.nextEffectiveDefense} (${defDelta >= 0 ? `+${defDelta}` : defDelta})`}
                          </b>
                        </span>
                        <span>
                          OVR:{' '}
                          <b className={ovrDelta < 0 ? 'text-rose-300' : ovrDelta > 0 ? 'text-emerald-300' : 'text-slate-100'}>
                            {preview.currentOvr} → {preview.nextOvr} ({ovrDelta >= 0 ? `+${ovrDelta}` : ovrDelta})
                          </b>
                        </span>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!changed}
                    onClick={() => {
                      onChangePrimaryPosition(player.id, selectedPos);
                      setPosPanelOpen(false);
                    }}
                    className={`w-full py-2 rounded-lg text-[11px] font-bold transition ${
                      changed
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {changed ? `주포지션 ${selectedPos}(으)로 변경 적용` : '변경할 포지션을 선택하세요'}
                  </button>
                </div>
              );
            })()}
          </section>
        )}

        {isUserPlayer && (
          <div className="space-y-2">
            {onEmergencyRehab && player.injuryDays >= 4 && !player.emergencyRehabUsed && (() => {
              const rehabCost = getEmergencyRehabCost(player.injuryDays);
              const canRehab = (teamCash ?? 0) >= rehabCost;
              const afterDays = Math.max(1, Math.floor(player.injuryDays * 0.5));
              return (
                <button
                  disabled={!canRehab}
                  onClick={() => {
                    if (window.confirm(`${player.name} 선수에게 긴급 해외 재활을 지원할까요?\n비용: ${rehabCost}억 · 복귀일 ${player.injuryDays}일 → ${afterDays}일`)) {
                      onEmergencyRehab(player.id);
                      onClose();
                    }
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold border transition ${
                    canRehab
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 hover:bg-sky-500/30'
                      : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  긴급 해외 재활 ({rehabCost}억 · {player.injuryDays}일 → {afterDays}일)
                </button>
              );
            })()}
            {onToggleForcedStarter && (
              <button
                onClick={() => onToggleForcedStarter(player.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                  isForcedStarter
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                {isForcedStarter ? '감독 선발 지시 해제' : '감독에게 선발 지시 (최대 2명)'}
              </button>
            )}
            {onToggleTradeBlock && (
              <button
                onClick={() => onToggleTradeBlock(player.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                  player.onTradeBlock
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {player.onTradeBlock ? '트레이드 블록 해제' : '트레이드 블록 등록 (타팀 오퍼 받기)'}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              {onReleasePlayer && (
                <button
                  onClick={() => {
                    if (window.confirm(`${player.name} 선수를 방출할까요?\n올해 남은 연봉 ${player.salary}억은 그대로 지급(지출 처리)됩니다.`)) {
                      onReleasePlayer(player.id);
                      onClose();
                    }
                  }}
                  className="py-2 rounded-xl text-[11px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-300"
                >
                  방출 (연봉 {player.salary}억 지급)
                </button>
              )}
              {onRetirePlayer && (
                <button
                  disabled={player.age < 32 || Boolean(player.retiringAfterSeason) || Boolean(player.retirementRefused)}
                  onClick={() => {
                    if (window.confirm(`${player.name} 선수에게 은퇴를 제안할까요?\n거절할 경우 시즌 후(오프시즌엔 즉시) 미계약 FA로 풀립니다.`)) {
                      onRetirePlayer(player.id);
                      onClose();
                    }
                  }}
                  className={`py-2 rounded-xl text-[11px] font-bold border ${
                    player.retiringAfterSeason || player.retirementRefused
                      ? 'bg-slate-800 border-slate-700 text-slate-400'
                      : player.age >= 32
                      ? 'bg-purple-500/15 border-purple-500/30 text-purple-300'
                      : 'bg-slate-800/50 border-slate-800 text-slate-500'
                  }`}
                >
                  {player.retiringAfterSeason
                    ? '시즌 후 은퇴 예정'
                    : player.retirementRefused
                    ? '은퇴 거부(FA 예정)'
                    : player.age >= 32
                    ? '은퇴 제안 (32세+)'
                    : '은퇴 불가 (32세 미만)'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
