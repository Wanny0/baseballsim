import React, { useState } from 'react';
import { BatterPosition, Coach, CoachRole, GameState, Player, Strategy, Team } from '../types/game';
import {
  CAP_DIET_PRESETS,
  COACH_EFFECT_TIPS,
  COACH_MLB_TRAINING_COST,
  PRE_FA_MAX_SALARY_MULT,
  calcCapDietTerms,
  calcCoachBuyoutFee,
  calcExtensionSalary,
  calcPayrollAndTax,
  calcSigningBonus,
  displayScoutPotential,
  formatIP,
  formatPersonalityGrade,
  getAiRosterRecommendations,
  getCoachEffectSummary,
  getCoachTier,
  getContractPersonalityProfile,
  getCuratedCoachOffers,
  getEffectiveDefense,
  getEffectiveScoutRating,
  getEffectiveStrategy,
  getFaEligibilityInfo,
  getPlayerBattingMetrics,
  getPlayerPitchingMetrics,
  getRegionName,
  isSameProvince,
  PlayerRatingPatch,
  sortCoachesByRole,
} from '../sim/engine';
import { ChevronUp, ChevronDown, GripVertical, Shield, SlidersHorizontal, Sparkles, Star, Users } from 'lucide-react';
import { PlayerModal } from './PlayerModal';
import { DepthChartCard } from './DepthChartCard';

interface Props {
  state: GameState;
  userTeam: Team;
  onToggleControlMode: (mode: 'delegated' | 'manual') => void;
  onUpdateStrategy: (patch: Partial<Strategy>) => void;
  onAutoLineup: () => void;
  onAutoFixRoster: () => void;
  onToggleRosterLevel: (playerId: string) => void;
  onHireCoach: (coach: Coach) => void;
  onMoveLineup: (index: number, dir: -1 | 1) => void;
  onMoveLineupTo?: (fromIndex: number, toIndex: number) => void;
  onReplaceLineupSlot?: (slotIndex: number, benchPlayerId: string) => void;
  onSwapIntoLineup: (playerId: string) => void;
  onChangeBatterPosition: (playerId: string, pos: BatterPosition) => void;
  onSetPitcherRole: (playerId: string, role: 'SP' | 'RP' | 'CL') => void;
  onSetBullpenRole?: (playerId: string, bullpenRole: 'AUTO' | 'SU' | 'HI' | 'LR') => void;
  onMoveRotation: (index: number, dir: -1 | 1) => void;
  onToggleTradeBlock: (playerId: string) => void;
  onToggleFavorite: (playerId: string) => void;
  onReleasePlayer: (playerId: string) => void;
  onRetirePlayer: (playerId: string) => void;
  onToggleForcedStarter: (playerId: string) => void;
  onExtendContract: (playerId: string, extraUpfrontBonus?: number, mode?: 'annual' | 'multi', multiYears?: number) => void;
  onBulkExtend: (playerIds: string[]) => void;
  onBulkRetire: (playerIds: string[]) => void;
  onBulkRelease: (playerIds: string[]) => void;
  onEmergencyRehab?: (playerId: string) => void;
  onGoTradePlayer?: (playerId: string) => void;
  onChangePrimaryPosition?: (playerId: string, pos: BatterPosition) => void;
  onRefreshCoachPool: () => void;
  onRespondRetiredCoach: (offerId: string, hire: boolean) => void;
  onRespondCoachDemand: (demandId: string, accept: boolean) => void;
  onRespondContractDemand: (demandId: string, action: 'accept' | 'negotiate' | 'reject') => void;
  onTrainCoachOverseas: (coachId: string) => void;
  onBuyoutAiCoach: (fromTeamId: string, coachId: string) => void;
  onSpecialTraining?: (playerId: string, mode: 'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential', target: string) => void;
  onMentalCare?: (playerId: string, trait: 'clutch' | 'workEthic' | 'loyalty') => void;
  proUnlocked?: boolean;
  onOpenProStore?: () => void;
  onEditPlayerRatings?: (playerId: string, patch: PlayerRatingPatch) => void;
}

const roleLabels: Record<Coach['role'], string> = {
  manager: '감독',
  hitting: '타격코치',
  pitching: '투수코치',
  development: '육성코치',
  scout: '수석 스카우트',
  medical: '의료진(팀닥터)',
};

const BATTER_POSITIONS: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

function renderPlayerSubline(p: Player, view: 'ratings' | 'traits' | 'stats', scoutRating: number, scoutStyle?: string): string {
  if (view === 'traits') {
    const g = formatPersonalityGrade(p);
    return `훈련:${g.ethic} · 큰경기:${g.clutch} · 성향:${g.loyalty} · 유명${p.fame ?? 30} · 사기${Math.round(p.morale)} · 컨디션${Math.round(p.condition ?? 70)}`;
  }
  if (view === 'stats') {
    if (p.rosterLevel === 2 && p.farmStats && p.farmStats.games > 0) {
      const fs = p.farmStats;
      if (p.isPitcher) {
        const era = fs.ipOuts > 0 ? ((fs.er * 27) / fs.ipOuts).toFixed(2) : '0.00';
        return `[2군] ${fs.games}G ${formatIP(fs.ipOuts)}이닝 ERA ${era} ${fs.so}SO`;
      }
      const avg = fs.ab > 0 ? (fs.hits / fs.ab).toFixed(3) : '.000';
      return `[2군] ${fs.games}G ${avg} ${fs.hits}안타 ${fs.hr}HR ${fs.rbi}타점`;
    }
    if (p.isPitcher) {
      const m = getPlayerPitchingMetrics(p.stats);
      return p.stats.ipOuts > 0
        ? `${p.stats.games}G ${m.ip}이닝 ${p.stats.wins}승${p.stats.losses}패 ${p.stats.saves}세 ERA ${m.era.toFixed(2)} WHIP ${m.whip.toFixed(2)}`
        : '시즌 투구 기록 없음';
    }
    const m = getPlayerBattingMetrics(p.stats);
    return p.stats.ab > 0
      ? `${p.stats.games}G ${m.avg.toFixed(3)} ${p.stats.hits}안타 ${p.stats.hr}HR ${p.stats.rbi}타점 OPS ${m.ops.toFixed(3)}`
      : '시즌 타격 기록 없음';
  }
  const potText = displayScoutPotential(p, scoutRating, scoutStyle);
  const faRem = getFaEligibilityInfo(p).label;
  if (p.isPitcher && p.pitcher) {
    const pref = p.preferredRole === 'SP' ? '선발' : p.preferredRole === 'CL' ? '마무리' : '중간';
    return `OVR ${p.overall}/잠${potText} · 구${p.pitcher.stuff} 제${p.pitcher.control} 변${p.pitcher.breaking} 체${p.pitcher.stamina} · ${pref} · ${p.salary}억/${p.contractYears}년(${faRem})`;
  }
  if (p.batter) {
    const def = getEffectiveDefense(p);
    const defText = def.kind === 'primary' ? `수${def.base}` : `수${def.base}(${def.effective})`;
    const pref = p.primaryPosition ?? p.position;
    return `OVR ${p.overall}/잠${potText} · 컨${p.batter.contact} 파${p.batter.power} 선${p.batter.eye} 주${p.batter.speed} ${defText} · 주:${pref} · ${p.salary}억/${p.contractYears}년(${faRem})`;
  }
  return `OVR ${p.overall}`;
}

function renderQuickStatus(p: Player) {
  const cond = Math.round(p.condition ?? 70);
  const fat = Math.round(p.fatigue);
  const condLabel = cond >= 80 ? '최상' : cond >= 65 ? '좋음' : cond >= 45 ? '보통' : '저조';
  const condCls =
    cond >= 80
      ? 'bg-emerald-500/20 text-emerald-300'
      : cond >= 65
      ? 'bg-sky-500/20 text-sky-300'
      : cond >= 45
      ? 'bg-slate-800 text-slate-300'
      : 'bg-rose-500/20 text-rose-300';
  const fatCls = fat >= 75 ? 'text-rose-300' : fat >= 50 ? 'text-amber-300' : 'text-slate-400';
  return (
    <>
      <span className="text-[10px] font-normal text-slate-400">({p.age}세)</span>
      <span className={`text-[9px] px-1 rounded ${condCls}`}>{condLabel}</span>
      <span className={`text-[9px] font-normal ${fatCls}`}>피로{fat}%</span>
    </>
  );
}

export const RosterTab: React.FC<Props> = ({
  state,
  userTeam,
  onToggleControlMode,
  onUpdateStrategy,
  onAutoLineup,
  onAutoFixRoster,
  onToggleRosterLevel,
  onHireCoach,
  onMoveLineup,
  onMoveLineupTo,
  onReplaceLineupSlot,
  onSwapIntoLineup,
  onChangeBatterPosition,
  onSetPitcherRole,
  onSetBullpenRole,
  onMoveRotation,
  onToggleTradeBlock,
  onToggleFavorite,
  onReleasePlayer,
  onRetirePlayer,
  onToggleForcedStarter,
  onExtendContract,
  onBulkExtend,
  onBulkRetire,
  onBulkRelease,
  onEmergencyRehab,
  onGoTradePlayer,
  onChangePrimaryPosition,
  onRefreshCoachPool,
  onRespondRetiredCoach,
  onRespondCoachDemand,
  onRespondContractDemand,
  onTrainCoachOverseas,
  onBuyoutAiCoach,
  onSpecialTraining,
  onMentalCare,
  proUnlocked,
  onOpenProStore,
  onEditPlayerRatings,
}) => {
  const scoutCoach = userTeam.coaches.find((c) => c.role === 'scout');
  const scoutRating = getEffectiveScoutRating(userTeam, state);
  const scoutStyle = scoutCoach?.style;
  const forcedIds = userTeam.forcedStarterIds ?? [];
  const [sub, setSub] = useState<'all' | 'batters' | 'pitchers' | 'strategy' | 'coaches'>('all');
  const [viewMode, setViewMode] = useState<'ratings' | 'traits' | 'stats'>('ratings');
  const [favOnly, setFavOnly] = useState(false);
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [extendBonus, setExtendBonus] = useState<number>(0);
  const [searchText, setSearchText] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | 1 | 2>('all');
  const [posFilter, setPosFilter] = useState<'all' | 'P' | 'C' | 'IF' | 'OF'>('all');
  const [coachRoleFilter, setCoachRoleFilter] = useState<CoachRole | 'all'>('all');
  const [showAiBuyout, setShowAiBuyout] = useState(false);
  const [showCoachGuide, setShowCoachGuide] = useState(false);
  const [multiOfferPlayerId, setMultiOfferPlayerId] = useState<string | null>(null);
  const [showAiRecs, setShowAiRecs] = useState(false);
  const [rosterShowCount, setRosterShowCount] = useState(20);
  const [sortBy, setSortBy] = useState<'default' | 'ovr' | 'pot' | 'pos' | 'ethic' | 'salary' | 'age' | 'contract'>('default');
  const [contractMode, setContractMode] = useState(false);
  const [compactView, setCompactView] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [modalInitialPanel, setModalInitialPanel] = useState<'training' | 'mental' | null>(null);
  const [dragPayload, setDragPayload] = useState<{ kind: 'starter'; index: number } | { kind: 'bench'; playerId: string } | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const myPlayers = state.players.filter((p) => p.teamId === userTeam.id);
  const byId = new Map(myPlayers.map((p) => [p.id, p]));
  const firstTeamCount = myPlayers.filter((p) => p.rosterLevel === 1).length;
  const firstBatCount = myPlayers.filter((p) => p.rosterLevel === 1 && !p.isPitcher).length;
  const firstPitCount = myPlayers.filter((p) => p.rosterLevel === 1 && p.isPitcher).length;
  const secondTeamCount = myPlayers.filter((p) => p.rosterLevel === 2).length;
  const expiringCount = myPlayers.filter((p) => p.contractYears <= 1).length;

  const posOrder: Record<string, number> = { SP: 1, RP: 2, C: 3, '1B': 4, '2B': 5, '3B': 6, SS: 7, LF: 8, CF: 9, RF: 10, DH: 11 };
  const filteredAll = [...myPlayers]
    .filter((p) => !favOnly || p.favorite)
    .filter((p) => !expiringOnly || p.contractYears <= 1)
    .filter((p) => levelFilter === 'all' || p.rosterLevel === levelFilter)
    .filter((p) => !searchText.trim() || p.name.includes(searchText.trim()))
    .filter((p) => {
      if (posFilter === 'all') return true;
      if (posFilter === 'P') return p.isPitcher;
      if (posFilter === 'C') return p.position === 'C';
      if (posFilter === 'IF') return ['1B', '2B', '3B', 'SS', 'DH'].includes(p.position);
      if (posFilter === 'OF') return ['LF', 'CF', 'RF'].includes(p.position);
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'ovr') return b.overall - a.overall;
      if (sortBy === 'pot') return b.potential - a.potential;
      if (sortBy === 'pos') return (posOrder[a.position] ?? 99) - (posOrder[b.position] ?? 99) || b.overall - a.overall;
      if (sortBy === 'ethic') return b.personality.workEthic - a.personality.workEthic;
      if (sortBy === 'salary') return b.salary - a.salary;
      if (sortBy === 'age') return a.age - b.age;
      if (sortBy === 'contract') return a.contractYears - b.contractYears || b.overall - a.overall;
      return a.rosterLevel - b.rosterLevel || Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) || b.overall - a.overall;
    });

  const lineupPlayers = userTeam.lineupIds.map((id) => byId.get(id)).filter((p): p is Player => Boolean(p && !p.isPitcher));
  const benchBatters = myPlayers
    .filter((p) => !p.isPitcher && !userTeam.lineupIds.includes(p.id))
    .sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);

  const rotationPlayers = userTeam.rotationIds.map((id) => byId.get(id)).filter((p): p is Player => Boolean(p && p.isPitcher));
  const closerPlayer = userTeam.closerId ? byId.get(userTeam.closerId) : undefined;
  const bullpenPitchers = myPlayers
    .filter((p) => p.isPitcher && !userTeam.rotationIds.includes(p.id) && p.id !== userTeam.closerId)
    .sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);

  const { strategy, synergy } = getEffectiveStrategy(userTeam);
  const manager = userTeam.coaches.find((c) => c.role === 'manager');
  const modalPlayer = selectedPlayerId ? state.players.find((p) => p.id === selectedPlayerId) : null;

  return (
    <div className="space-y-3">
      <div className="sticky-subbar grid grid-cols-5 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'all', label: `전체`, badge: (state.contractDemands?.length ?? 0) },
          { id: 'batters', label: '타순', badge: 0 },
          { id: 'pitchers', label: '투수', badge: 0 },
          { id: 'strategy', label: '전략', badge: 0 },
          { id: 'coaches', label: '코치', badge: (state.coachDemands?.length ?? 0) },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSub(item.id as typeof sub)}
            className={`relative py-2 rounded-lg text-[10px] font-semibold transition ${
              sub === item.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            {item.label}
            {item.badge > 0 && (
              <span className="ml-1 inline-flex items-center justify-center min-w-[14px] h-[14px] px-1 rounded-full bg-amber-400 text-slate-950 text-[8px] font-black">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* View Mode Bar for All/Batters/Pitchers */}
      {(sub === 'all' || sub === 'batters' || sub === 'pitchers') && (
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1">
            {[
              { id: 'ratings', label: '능력치' },
              { id: 'traits', label: '성격·상태' },
              { id: 'stats', label: '기록' },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id as typeof viewMode)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  viewMode === v.id ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {sub === 'all' && (
              <button
                onClick={() => setFavOnly((v) => !v)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-0.5 ${
                  favOnly ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                <Star className={`w-3 h-3 ${favOnly ? 'fill-current' : ''}`} />
              </button>
            )}
            <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${firstTeamCount > 28 ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-900 text-emerald-300'}`}>
              1군 {firstTeamCount}/28 (타{firstBatCount}·투{firstPitCount}) · 2군 {secondTeamCount}
            </span>
          </div>
        </div>
      )}

      {sub === 'all' && (
        <section className="space-y-2">
          {/* Multi-year Player Contract Renegotiation Demands */}
          {(state.contractDemands?.length ?? 0) > 0 && (
            <div className="bg-amber-500/12 border border-amber-400/45 rounded-2xl p-3 space-y-2">
              <div className="text-xs font-bold text-amber-300">
                다년계약 재협상 요청 ({state.contractDemands!.length}명)
              </div>
              {state.contractDemands!.map((cd) => (
                <div key={cd.id} className="bg-slate-950/75 border border-amber-400/30 rounded-xl p-2.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPlayerId(cd.playerId)}
                      className="font-bold text-amber-200 underline decoration-amber-400/50 text-left"
                    >
                      [{cd.position}] {cd.playerName} (OVR {cd.overall})
                    </button>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-100 font-bold shrink-0">
                      잔여 {cd.remainingYears}년
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    <b>{cd.reasonSummary}</b> · 연 {cd.currentSalary}억 → <b className="text-emerald-300">{cd.requestedSalary}억</b> ({cd.newContractYears}년 · 계약금 {cd.signingBonus}억)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => onRespondContractDemand(cd.id, 'accept')}
                      className="py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                    >
                      수락(-{cd.signingBonus}억)
                    </button>
                    <button
                      onClick={() => onRespondContractDemand(cd.id, 'negotiate')}
                      className="py-1 rounded-lg bg-sky-500/25 border border-sky-400/40 text-sky-200 font-bold text-[10px]"
                    >
                      절충 협상
                    </button>
                    <button
                      onClick={() => onRespondContractDemand(cd.id, 'reject')}
                      className="py-1 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                    >
                      거절(유지)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* AI Callup / Demotion Recommendations (Collapsible) */}
          {(() => {
            const rec = getAiRosterRecommendations(state, userTeam.id);
            if (rec.demotions.length === 0 && rec.callups.length === 0 && rec.firstCount <= 28) return null;
            const expanded = showAiRecs || rec.firstCount > 28;
            return (
              <div className={`rounded-2xl p-2.5 border space-y-2 ${rec.firstCount > 28 ? 'bg-rose-500/10 border-rose-500/40' : 'bg-slate-900 border-slate-800'}`}>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAiRecs((v) => !v)}
                    className="flex items-center gap-1 text-xs font-bold text-amber-300 text-left flex-1 min-w-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">AI 콜업/말소 추천 ({rec.demotions.length + rec.callups.length}명)</span>
                    {rec.firstCount > 28 && <span className="text-rose-300 shrink-0">({rec.firstCount}/28 초과!)</span>}
                    {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                  </button>
                  <button
                    onClick={onAutoFixRoster}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                  >
                    AI 정리
                  </button>
                </div>
                {expanded && (
                <>
                {rec.demotions.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] text-rose-300 font-semibold">말소 추천 (1군 → 2군)</div>
                    <div className="flex flex-wrap gap-1">
                      {rec.demotions.map((d) => (
                        <button
                          key={d.player.id}
                          onClick={() => onToggleRosterLevel(d.player.id)}
                          className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[10px] text-rose-200 hover:bg-rose-500/25"
                        >
                          [{d.player.position}] {d.player.name} · {d.reason} (말소)
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {rec.callups.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] text-emerald-300 font-semibold">콜업 추천 (2군 → 1군)</div>
                    <div className="flex flex-wrap gap-1">
                      {rec.callups.map((c) => (
                        <button
                          key={c.player.id}
                          onClick={() => onToggleRosterLevel(c.player.id)}
                          className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] text-emerald-200 hover:bg-emerald-500/25"
                        >
                          [{c.player.position}] {c.player.name} · {c.reason} (콜업)
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                </>
                )}
              </div>
            );
          })()}

          {/* Position Depth Chart */}
          <DepthChartCard
            state={state}
            userTeam={userTeam}
            onSelectPosition={(pf) => setPosFilter(pf)}
            onInspectPlayer={(id) => setSelectedPlayerId(id)}
          />

          {/* Salary Cap & Luxury Tax Banner */}
          {(() => {
            const capInfo = calcPayrollAndTax(state, userTeam.id);
            return (
              <div className={`text-[11px] px-3 py-2 rounded-xl border flex flex-col gap-0.5 ${capInfo.overCap ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span>
                    과세 연봉: <b>{capInfo.taxablePayroll}억</b> / 캡 {capInfo.cap}억
                  </span>
                  <span>
                    {capInfo.overCap
                      ? `${capInfo.bracketLabel} (+${capInfo.overPct}%${capInfo.repeatMult > 1 ? ` · 연속 ×${capInfo.repeatMult}` : ''}) · 예상 사치세 ${capInfo.tax}억`
                      : '사치세 없음'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400">
                  총 연봉 {capInfo.currentPayroll}억
                  {capInfo.exemptPlayer
                    ? ` · 최고연봉 1명 제외: ${capInfo.exemptPlayer.name}(${capInfo.exemptPlayer.salary}억)`
                    : ''}
                </div>
              </div>
            );
          })()}
          {/* Search & 1군/2군 Filter Row */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="선수 이름 검색..."
              className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            {[
              { id: 'all', l: '전체' },
              { id: 1, l: '1군' },
              { id: 2, l: '2군' },
            ].map((lf) => (
              <button
                key={String(lf.id)}
                onClick={() => setLevelFilter(lf.id as 'all' | 1 | 2)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border shrink-0 ${
                  levelFilter === lf.id ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {lf.l}
              </button>
            ))}
          </div>
          {/* Position Filter Chips & Sort Selector */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', l: '전체' },
                { id: 'P', l: '투수' },
                { id: 'C', l: '포수' },
                { id: 'IF', l: '내야' },
                { id: 'OF', l: '외야' },
              ].map((pf) => (
                <button
                  key={pf.id}
                  onClick={() => setPosFilter(pf.id as typeof posFilter)}
                  className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold border ${
                    posFilter === pf.id ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {pf.l}
                </button>
              ))}
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[10px] font-semibold text-slate-200 shrink-0"
            >
              <option value="default">기본(1·2군)</option>
              <option value="ovr">OVR순</option>
              <option value="pot">잠재력순</option>
              <option value="pos">포지션순</option>
              <option value="contract">계약잔여순</option>
              <option value="ethic">성격(성실)순</option>
              <option value="salary">연봉순</option>
              <option value="age">나이순</option>
            </select>
            <button
              onClick={() => setCompactView((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border shrink-0 ${
                compactView ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-slate-900 border-slate-700 text-sky-300'
              }`}
            >
              {compactView ? '카드' : '컴팩트'}
            </button>
            <button
              onClick={() => {
                setContractMode((v) => !v);
                setSelectedIds([]);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border shrink-0 ${
                contractMode ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 border-slate-700 text-amber-300'
              }`}
            >
              계약관리
            </button>
          </div>

          {/* 1-Year Expiring Contract Quick Filter Pill */}
          <div className="flex items-center gap-1.5 px-0.5">
            <button
              type="button"
              onClick={() => setExpiringOnly((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                expiringOnly
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : expiringCount > 0
                  ? 'bg-amber-500/15 border-amber-400/50 text-amber-300 hover:bg-amber-500/25'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              계약 1년 남음 ({expiringCount})
            </button>
            {expiringOnly && (
              <span className="text-[10px] text-amber-300/80">만료 임박 선수만 표시 중</span>
            )}
          </div>

          {contractMode && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-amber-300">일괄 계약관리 ({selectedIds.length}명 선택)</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setSelectedIds(filteredAll.filter((x) => x.contractYears <= 1).map((x) => x.id))}
                    className="px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10px] font-bold"
                  >
                    1년 만료 선택
                  </button>
                  <button
                    onClick={() => setSelectedIds(filteredAll.map((x) => x.id))}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px]"
                  >
                    전체선택
                  </button>
                  <button
                    onClick={() => setSelectedIds([])}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]"
                  >
                    해제
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    const selPs = myPlayers.filter((x) => selectedIds.includes(x.id));
                    const totalSal = Math.round(selPs.reduce((sum, x) => sum + calcExtensionSalary(x, 'annual', userTeam), 0) * 10) / 10;
                    if (window.confirm(`${selPs.length}명 계약을 1년 일괄 연장할까요?\n(FA 이전 선수는 연봉 최대 200% 상한 적용)\n예상 연봉 합계: 연 ${totalSal}억`)) {
                      onBulkExtend(selectedIds);
                      setSelectedIds([]);
                    }
                  }}
                  className="py-1.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[10px] font-bold disabled:opacity-40"
                >
                  {selectedIds.length > 0
                    ? `1년연장(연 ${Math.round(myPlayers.filter((x) => selectedIds.includes(x.id)).reduce((sum, x) => sum + calcExtensionSalary(x, 'annual', userTeam), 0) * 10) / 10}억)`
                    : '일괄 1년연장'}
                </button>
                <button
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    onBulkRetire(selectedIds);
                    setSelectedIds([]);
                  }}
                  className="py-1.5 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 text-[10px] font-bold disabled:opacity-40"
                >
                  일괄 은퇴요청
                </button>
                <button
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    if (window.confirm(`선택한 ${selectedIds.length}명을 일괄 방출할까요? 올해 잔여 연봉이 지급됩니다.`)) {
                      onBulkRelease(selectedIds);
                      setSelectedIds([]);
                    }
                  }}
                  className="py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold disabled:opacity-40"
                >
                  일괄 방출
                </button>
              </div>
              <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-slate-800/70">
                <span className="text-[10px] text-amber-300 font-bold shrink-0">연장 선지급(캡↓):</span>
                {CAP_DIET_PRESETS.map((amt) => {
                  const pctLabel = amt === 0 ? '기본' : amt === 15 ? '-20%' : amt === 30 ? '-28%' : '-35%';
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setExtendBonus(amt)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        extendBonus === amt
                          ? 'bg-amber-400 border-amber-300 text-slate-950'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      +{amt}억({pctLabel})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(() => {
            const isFiltered = Boolean(searchText.trim()) || favOnly || expiringOnly || levelFilter !== 'all' || posFilter !== 'all';
            const visibleList = isFiltered ? filteredAll : filteredAll.slice(0, rosterShowCount);
            const hasMore = !isFiltered && filteredAll.length > rosterShowCount;
            return (
              <>
          {visibleList.map((p) => {
            const checked = selectedIds.includes(p.id);
            const isExpiring = p.contractYears <= 1;
            const cond = p.condition ?? 70;
            const statusIcons = [
              cond >= 82 ? '🔥' : cond <= 45 ? '❄️' : '',
              p.fatigue >= 75 ? '🔋' : '',
              p.age <= 23 ? '⬆️' : p.age > p.peakAge + 2 ? '⬇️' : '',
            ]
              .filter(Boolean)
              .join('');
            if (compactView) {
              return (
                <div
                  key={p.id}
                  className={`bg-slate-900 border rounded-lg px-2 py-1.5 flex items-center gap-1.5 text-[11px] ${
                    checked ? 'border-amber-400/60' : isExpiring ? 'border-amber-500/40' : 'border-slate-800'
                  }`}
                >
                  {contractMode && (
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)))
                      }
                      className="w-3.5 h-3.5 accent-amber-400 shrink-0"
                    />
                  )}
                  <span
                    className={`shrink-0 text-[9px] px-1 py-0.5 rounded font-bold ${
                      p.rosterLevel === 1 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {p.rosterLevel}
                  </span>
                  <span className="shrink-0 text-[9px] px-1 py-0.5 rounded bg-slate-800 text-slate-200 font-bold w-7 text-center">
                    {p.preferredRole ?? p.position}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPlayerId(p.id)}
                    className="flex-1 min-w-0 text-left truncate font-semibold text-slate-100"
                  >
                    {p.name}
                    {statusIcons && <span className="ml-1 text-[10px]">{statusIcons}</span>}
                    {isExpiring && <span className="ml-1 text-[9px] px-1 rounded bg-amber-500/20 text-amber-300 font-bold">1년</span>}
                    {p.injuryDays > 0 && <span className="ml-1 text-[9px] text-rose-400">부상</span>}
                    {p.tradeRequested && <span className="ml-1 text-[9px] text-rose-300">요청</span>}
                  </button>
                  <span className="shrink-0 text-[10px] font-bold text-slate-200">
                    {p.overall}<span className="text-slate-500 font-normal">/{displayScoutPotential(p, scoutRating, scoutStyle)}</span>
                  </span>
                  <span className="shrink-0 text-[10px] text-emerald-300 w-9 text-right">{p.salary}억</span>
                  <button
                    type="button"
                    onClick={() => onToggleRosterLevel(p.id)}
                    className="shrink-0 px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[9px] font-bold"
                  >
                    {p.rosterLevel === 1 ? '말소' : '콜업'}
                  </button>
                </div>
              );
            }
            return (
            <div key={p.id} className={`bg-slate-900 border rounded-xl p-2 space-y-1.5 text-xs ${checked ? 'border-amber-400/60' : isExpiring ? 'border-amber-500/40' : 'border-slate-800'}`}>
              <div className="flex items-center justify-between gap-1.5">
                {contractMode && (
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setSelectedIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)))
                    }
                    className="w-4 h-4 accent-amber-400 shrink-0"
                  />
                )}
                <button onClick={() => onToggleFavorite(p.id)} className={`p-1 ${p.favorite ? 'text-amber-300' : 'text-slate-600'}`}>
                  <Star className={`w-3.5 h-3.5 ${p.favorite ? 'fill-current' : ''}`} />
                </button>
                <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                  <div className="font-bold flex items-center gap-1 flex-wrap">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${p.rosterLevel === 1 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                      {p.rosterLevel}군
                    </span>
                    <span className="text-[10px] px-1 rounded bg-slate-800 text-slate-200">{p.preferredRole ?? p.position}</span>
                    <span>{p.name}</span>
                    {statusIcons && <span className="text-[10px]">{statusIcons}</span>}
                    <span className="text-[10px] font-normal text-slate-400">
                      ({p.age}세·{p.isForeign ? p.nationality : getRegionName(p.hometownRegionId)})
                    </span>
                    {isExpiring && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold">
                        계약 1년 남음
                      </span>
                    )}
                    {p.isAsianQuota && <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300">아시아</span>}
                    {p.isForeign && !p.isAsianQuota && <span className="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300">외인</span>}
                    {!p.isForeign && (() => {
                      const cp = getContractPersonalityProfile(p, userTeam);
                      return (
                        <span className={`text-[9px] px-1 rounded font-semibold ${cp.badge}`} title={cp.desc}>
                          {cp.label}
                        </span>
                      );
                    })()}
                    {p.naturalizedDomestic && <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300">국내전환</span>}
                    {p.overseasReturn && <span className="text-[9px] px-1 rounded bg-indigo-500/25 text-indigo-200">{p.overseasReturn}리턴</span>}
                    {p.isSuperstarProspect && <span className="text-[9px] px-1.5 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-400/50 text-fuchsia-200 font-black">⚡ 슈퍼스타</span>}
                    {p.onTradeBlock && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">블록</span>}
                    {isSameProvince(p, userTeam.regionId) && <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300">연고</span>}
                    {p.retiringAfterSeason && <span className="text-[9px] px-1 rounded bg-purple-500/20 text-purple-300">은퇴예고</span>}
                    {p.retirementRefused && <span className="text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">FA예정</span>}
                    {p.injuryDays > 0 && <span className="text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">{p.injuryType ?? '부상'} {p.injuryDays}일</span>}
                    {forcedIds.includes(p.id) && <span className="text-[9px] px-1 rounded bg-sky-500/25 text-sky-300">선발지시</span>}
                    {p.tradeRequested && <span className="text-[9px] px-1 rounded bg-rose-500/25 text-rose-300">이적요청</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{renderPlayerSubline(p, viewMode, scoutRating, scoutStyle)}</div>
                </button>
              </div>
              <div className="flex items-center justify-end gap-1 flex-wrap pt-0.5 border-t border-slate-800/60">
                {(onSpecialTraining || onMentalCare) && (
                  <button
                    type="button"
                    onClick={() => {
                      const needsMental = p.personality.clutch < 45 || p.personality.workEthic < 45;
                      setModalInitialPanel(needsMental && onMentalCare ? 'mental' : 'training');
                      setSelectedPlayerId(p.id);
                    }}
                    className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold"
                  >
                    특훈·멘탈
                  </button>
                )}
                {(() => {
                  const faInfo = getFaEligibilityInfo(p);
                  const extBase = calcExtensionSalary(p, 'annual', userTeam);
                  const capped200 =
                    !p.isForeign &&
                    faInfo.isPreFa &&
                    extBase >= Math.max(0.5, Math.round(p.salary * PRE_FA_MAX_SALARY_MULT * 10) / 10);
                  const diet = calcCapDietTerms(extBase, 1, extendBonus);
                  const cantAffordBonus = extendBonus > 0 && userTeam.finances.cash < extendBonus;
                  const multiOpen = multiOfferPlayerId === p.id;
                  return (
                    <>
                      <button
                        disabled={cantAffordBonus}
                        onClick={() => onExtendContract(p.id, extendBonus, 'annual')}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-bold ${
                          cantAffordBonus
                            ? 'bg-slate-800 border-slate-700 text-slate-500'
                            : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                        }`}
                      >
                        {p.isForeign
                          ? `재계약(+1년 · 연${diet.reducedSalary}억${diet.discountPct > 0 ? '↓' : ''})`
                          : `1년연장(연${diet.reducedSalary}억${capped200 ? '·200%상한' : ''}${diet.discountPct > 0 ? '↓' : ''})`}
                      </button>
                      {!p.isForeign && (
                        <button
                          type="button"
                          onClick={() => setMultiOfferPlayerId(multiOpen ? null : p.id)}
                          className={`px-2 py-1 rounded-lg border text-[10px] font-bold ${
                            multiOpen
                              ? 'bg-amber-400 border-amber-300 text-slate-950'
                              : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                          }`}
                        >
                          다년계약
                        </button>
                      )}
                    </>
                  );
                })()}
                <button
                  onClick={() => {
                    if (window.confirm(`${p.name} 선수를 방출할까요? 올해 연봉 ${p.salary}억이 지급됩니다.`)) {
                      onReleasePlayer(p.id);
                    }
                  }}
                  className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-bold"
                >
                  방출
                </button>
                <button
                  onClick={() => onToggleRosterLevel(p.id)}
                  className="px-2 py-1 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-bold"
                >
                  {p.rosterLevel === 1 ? '2군말소' : '1군콜업'}
                </button>
              </div>
              {!p.isForeign && multiOfferPlayerId === p.id && (() => {
                const faInfo = getFaEligibilityInfo(p);
                const cp = getContractPersonalityProfile(p, userTeam);
                const mBase = calcExtensionSalary(p, 'multi', userTeam);
                const willRefuse =
                  (cp.type === 'fa_seeker' && (faInfo.eligible || faInfo.yearsUntilFa <= 1)) ||
                  (cp.type === 'contender_hunter' && cp.mustTestFa && faInfo.eligible) ||
                  (p.morale < 35 && cp.type !== 'franchise_loyal');
                return (
                  <div className="bg-slate-950/85 border border-amber-500/35 rounded-xl p-2 space-y-1.5 text-[10px]">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold text-amber-300">
                        별도 다년계약 ({cp.label} · {faInfo.label})
                      </span>
                      <span className="text-slate-400">{cp.desc}</span>
                    </div>
                    {willRefuse && (
                      <div className="text-rose-300 font-semibold">
                        ⚠ 현재 성향/사기 상태에서는 다년계약을 거절할 가능성이 높습니다.
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-1.5">
                      {[3, 4, 5].map((yrs) => {
                        const diet = calcCapDietTerms(mBase, yrs, extendBonus);
                        const sigBonus = calcSigningBonus(mBase, yrs, false);
                        const totalUp = Math.round((sigBonus + diet.extraBonus) * 10) / 10;
                        const cantPay = userTeam.finances.cash < totalUp;
                        return (
                          <button
                            key={yrs}
                            type="button"
                            disabled={cantPay}
                            onClick={() => {
                              onExtendContract(p.id, extendBonus, 'multi', yrs);
                              setMultiOfferPlayerId(null);
                            }}
                            className={`p-1.5 rounded-lg border text-center leading-tight ${
                              cantPay
                                ? 'bg-slate-900 border-slate-800 text-slate-500'
                                : willRefuse
                                ? 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                                : 'bg-amber-500/15 border-amber-400/40 text-amber-100'
                            }`}
                          >
                            <div className="font-bold">+{yrs}년 · 연 {diet.reducedSalary}억</div>
                            <div className="text-[9px] opacity-85">계약금 {totalUp}억</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
            );
          })}
          {hasMore && (
            <button
              type="button"
              onClick={() => setRosterShowCount((c) => c + 25)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300"
            >
              더 보기 ({visibleList.length} / {filteredAll.length}명)
            </button>
          )}
              </>
            );
          })()}
        </section>
      )}

      {sub === 'batters' && (() => {
        const applyDropToSlot = (targetIdx: number) => {
          if (!dragPayload) return;
          if (dragPayload.kind === 'starter') {
            onMoveLineupTo?.(dragPayload.index, targetIdx);
          } else if (dragPayload.kind === 'bench') {
            onReplaceLineupSlot?.(targetIdx, dragPayload.playerId);
          }
          setDragPayload(null);
          setDragOverIdx(null);
        };
        const handleTouchMoveDrag = (e: React.TouchEvent) => {
          if (!dragPayload) return;
          const touch = e.touches[0];
          const el = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('[data-lineup-slot]') as HTMLElement | null;
          if (el) {
            const idxVal = Number(el.dataset.lineupSlot);
            if (!Number.isNaN(idxVal)) setDragOverIdx(idxVal);
          } else {
            setDragOverIdx(null);
          }
        };
        const handleTouchEndDrag = () => {
          if (dragPayload && dragOverIdx !== null) {
            applyDropToSlot(dragOverIdx);
          } else {
            setDragPayload(null);
            setDragOverIdx(null);
          }
        };
        return (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1 gap-2">
            <div>
              <span className="text-xs font-bold text-emerald-300">
                선발 타순 (1~9번 · {state.options?.allowManualLineup ? '드래그/직접 수정' : '감독 전권'})
              </span>
              {state.options?.allowManualLineup && (
                <div className="text-[10px] text-slate-400">핸들(⋮⋮)을 드래그해 타순 변경 및 1군 후보↔선발 교체 가능</div>
              )}
            </div>
            {state.options?.allowManualLineup ? (
              <button onClick={onAutoLineup} className="shrink-0 text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> 최적 정렬
              </button>
            ) : (
              <span className="text-[10px] text-slate-400">옵션(⚙️)에서 직접 수정 허용 가능</span>
            )}
          </div>
          <section className="space-y-1.5">
            {lineupPlayers.map((p, idx) => {
              const dupCount = lineupPlayers.filter((x) => x.position === p.position).length;
              const defInfo = getEffectiveDefense(p);
              const isDropTarget = dragOverIdx === idx;
              return (
                <div
                  key={p.id}
                  data-lineup-slot={idx}
                  draggable={Boolean(state.options?.allowManualLineup)}
                  onDragStart={() => setDragPayload({ kind: 'starter', index: idx })}
                  onDragOver={(e) => {
                    if (!state.options?.allowManualLineup || !dragPayload) return;
                    e.preventDefault();
                    setDragOverIdx(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIdx === idx) setDragOverIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    applyDropToSlot(idx);
                  }}
                  onDragEnd={() => {
                    setDragPayload(null);
                    setDragOverIdx(null);
                  }}
                  className={`bg-slate-900 border rounded-xl p-2 flex items-center gap-2 text-xs transition ${
                    isDropTarget
                      ? 'border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50'
                      : dupCount > 1
                      ? 'border-rose-500/60'
                      : 'border-slate-800'
                  }`}
                >
                  {state.options?.allowManualLineup ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        onTouchStart={() => setDragPayload({ kind: 'starter', index: idx })}
                        onTouchMove={handleTouchMoveDrag}
                        onTouchEnd={handleTouchEndDrag}
                        className="touch-none cursor-grab active:cursor-grabbing text-slate-500 hover:text-emerald-300 p-0.5"
                        title="드래그하여 순번 이동"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                      <div className="flex flex-col items-center w-4">
                        <button onClick={() => onMoveLineup(idx, -1)} disabled={idx === 0} className="text-slate-400 disabled:opacity-20"><ChevronUp className="w-3.5 h-3.5" /></button>
                        <span className="text-[11px] font-black text-emerald-400">{idx + 1}</span>
                        <button onClick={() => onMoveLineup(idx, 1)} disabled={idx === lineupPlayers.length - 1} className="text-slate-400 disabled:opacity-20"><ChevronDown className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ) : (
                    <span className="w-5 text-center text-[11px] font-black text-emerald-400 shrink-0">{idx + 1}</span>
                  )}
                  {state.options?.allowManualLineup ? (
                    <select
                      value={p.position}
                      onChange={(e) => onChangeBatterPosition(p.id, e.target.value as BatterPosition)}
                      className={`bg-slate-950 border rounded-lg px-1 py-1 text-[10px] font-bold shrink-0 ${dupCount > 1 ? 'border-rose-400 text-rose-300' : 'border-slate-700'}`}
                    >
                      {BATTER_POSITIONS.map((pos) => (
                        <option key={pos} value={pos}>{pos}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] font-bold shrink-0 text-slate-200">
                      {p.position}
                    </span>
                  )}
                  <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                    <div className="font-bold flex items-center gap-1 flex-wrap">
                      {p.favorite && <Star className="w-3 h-3 text-amber-300 fill-current shrink-0" />}
                      <span>{p.name}</span>
                      {renderQuickStatus(p)}
                      {dupCount > 1 && <span className="text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">중복</span>}
                      {defInfo.kind === 'converted' && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">전환</span>}
                      {defInfo.kind === 'secondary' && <span className="text-[9px] px-1 rounded bg-amber-500/15 text-amber-200">부</span>}
                      {defInfo.kind === 'out' && <span className="text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">비적성</span>}
                      {forcedIds.includes(p.id) && <span className="text-[9px] px-1 rounded bg-sky-500/25 text-sky-300">선발지시</span>}
                      {p.isForeign && <span className="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300">외</span>}
                      {p.onTradeBlock && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">블록</span>}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug break-words">{renderPlayerSubline(p, viewMode, scoutRating, scoutStyle)}</div>
                  </button>
                </div>
              );
            })}
          </section>

          <div className="text-xs font-bold text-slate-300 px-1 pt-1">후보 / 2군 타자 ({benchBatters.length}명)</div>
          <section className="space-y-1.5">
            {benchBatters.map((p) => {
              const canDragBench = Boolean(state.options?.allowManualLineup && p.rosterLevel === 1);
              return (
              <div
                key={p.id}
                draggable={canDragBench}
                onDragStart={() => canDragBench && setDragPayload({ kind: 'bench', playerId: p.id })}
                onDragEnd={() => {
                  setDragPayload(null);
                  setDragOverIdx(null);
                }}
                className="bg-slate-900/70 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2 text-xs"
              >
                {canDragBench && (
                  <span
                    onTouchStart={() => setDragPayload({ kind: 'bench', playerId: p.id })}
                    onTouchMove={handleTouchMoveDrag}
                    onTouchEnd={handleTouchEndDrag}
                    className="touch-none cursor-grab active:cursor-grabbing text-slate-500 hover:text-emerald-300 p-0.5 shrink-0"
                    title="선발 타순으로 드래그하여 교체"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                )}
                <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                  <div className="font-bold flex items-center gap-1 flex-wrap">
                    <span className="text-[9px] px-1 py-0.5 rounded bg-slate-800">{p.rosterLevel}군</span>
                    <span className="text-[10px] px-1 rounded bg-slate-800">{p.position}</span>
                    <span>{p.name}</span>
                    {renderQuickStatus(p)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{renderPlayerSubline(p, viewMode, scoutRating, scoutStyle)}</div>
                </button>
                <div className="flex gap-1 shrink-0">
                  {state.options?.allowManualLineup && (
                    <button
                      onClick={() => onSwapIntoLineup(p.id)}
                      className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold"
                    >
                      선발
                    </button>
                  )}
                  <button
                    onClick={() => onToggleRosterLevel(p.id)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold"
                  >
                    {p.rosterLevel === 1 ? '말소' : '콜업'}
                  </button>
                </div>
              </div>
              );
            })}
          </section>
        </div>
        );
      })()}

      {sub === 'pitchers' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-sky-300">
              선발 로테이션 (1~5선발 · {state.options?.allowManualLineup ? '직접 수정' : '감독 전권'})
            </span>
            {state.options?.allowManualLineup ? (
              <button onClick={onAutoLineup} className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> 최적 정렬
              </button>
            ) : (
              <span className="text-[10px] text-slate-400">옵션(⚙️)에서 직접 수정 허용 가능</span>
            )}
          </div>
          <section className="space-y-1.5">
            {rotationPlayers.map((p, idx) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex items-center gap-2 text-xs">
                {state.options?.allowManualLineup ? (
                  <div className="flex flex-col items-center w-5 shrink-0">
                    <button onClick={() => onMoveRotation(idx, -1)} disabled={idx === 0} className="text-slate-400 disabled:opacity-20"><ChevronUp className="w-3.5 h-3.5" /></button>
                    <span className="text-[11px] font-black text-sky-400">{idx + 1}</span>
                    <button onClick={() => onMoveRotation(idx, 1)} disabled={idx === rotationPlayers.length - 1} className="text-slate-400 disabled:opacity-20"><ChevronDown className="w-3.5 h-3.5" /></button>
                  </div>
                ) : (
                  <span className="w-5 text-center text-[11px] font-black text-sky-400 shrink-0">{idx + 1}</span>
                )}
                <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                  <div className="font-bold flex items-center gap-1 flex-wrap">
                    {p.favorite && <Star className="w-3 h-3 text-amber-300 fill-current shrink-0" />}
                    <span className="text-[10px] px-1 rounded bg-sky-500/20 text-sky-300">선발</span>
                    <span>{p.name}</span>
                    {renderQuickStatus(p)}
                    {forcedIds.includes(p.id) && <span className="text-[9px] px-1 rounded bg-sky-500/25 text-sky-300">선발지시</span>}
                    {p.isForeign && <span className="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300">외</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{renderPlayerSubline(p, viewMode, scoutRating, scoutStyle)}</div>
                </button>
                {state.options?.allowManualLineup && (
                  <select
                    value="SP"
                    onChange={(e) => onSetPitcherRole(p.id, e.target.value as 'SP' | 'RP' | 'CL')}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] font-bold"
                  >
                    <option value="SP">선발</option>
                    <option value="RP">중간</option>
                    <option value="CL">마무리</option>
                  </select>
                )}
              </div>
            ))}
          </section>

          <div className="text-xs font-bold text-rose-300 px-1 pt-1">마무리 투수 (CL)</div>
          {closerPlayer ? (
            <div className="bg-slate-900 border border-rose-500/30 rounded-xl p-2.5 flex items-center justify-between text-xs gap-2">
              <button className="text-left flex-1 min-w-0" onClick={() => setSelectedPlayerId(closerPlayer.id)}>
                <div className="font-bold flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">마무리</span>
                  <span>{closerPlayer.name}</span>
                  {renderQuickStatus(closerPlayer)}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{renderPlayerSubline(closerPlayer, viewMode, scoutRating, scoutStyle)}</div>
              </button>
              {state.options?.allowManualLineup && (
                <select
                  value="CL"
                  onChange={(e) => onSetPitcherRole(closerPlayer.id, e.target.value as 'SP' | 'RP' | 'CL')}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] font-bold"
                >
                  <option value="SP">선발</option>
                  <option value="RP">중간</option>
                  <option value="CL">마무리</option>
                </select>
              )}
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 px-1">지정된 마무리 투수가 없습니다.</div>
          )}

          <div className="flex items-center justify-between px-1 pt-1">
            <span className="text-xs font-bold text-slate-300">중간계투 / 2군 투수 ({bullpenPitchers.length}명)</span>
            <span className="text-[10px] text-slate-400">하이브리드: 핵심만 셋업/필승/추격 지정</span>
          </div>
          <section className="space-y-1.5">
            {bullpenPitchers.map((p) => {
              const bRole = p.bullpenRole ?? 'AUTO';
              return (
              <div key={p.id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2 text-xs">
                <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                  <div className="font-bold flex items-center gap-1 flex-wrap">
                    <span className="text-[9px] px-1 py-0.5 rounded bg-slate-800">{p.rosterLevel}군</span>
                    {bRole !== 'AUTO' && (
                      <span className={`text-[9px] px-1 py-0.5 rounded font-bold ${
                        bRole === 'SU' ? 'bg-amber-500/20 text-amber-300' : bRole === 'HI' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-300'
                      }`}>
                        {bRole === 'SU' ? '셋업' : bRole === 'HI' ? '필승' : '추격'}
                      </span>
                    )}
                    <span>{p.name}</span>
                    {renderQuickStatus(p)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug break-words">{renderPlayerSubline(p, viewMode, scoutRating, scoutStyle)}</div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  {p.rosterLevel === 1 && (
                    <select
                      value={bRole}
                      onChange={(e) => onSetBullpenRole?.(p.id, e.target.value as 'AUTO' | 'SU' | 'HI' | 'LR')}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-1 py-1 text-[10px] font-bold text-amber-200"
                      title="불펜 보직 지정"
                    >
                      <option value="AUTO">감독판단</option>
                      <option value="SU">셋업(8회)</option>
                      <option value="HI">필승조</option>
                      <option value="LR">추격조</option>
                    </select>
                  )}
                  {state.options?.allowManualLineup && (
                    <select
                      value="RP"
                      onChange={(e) => onSetPitcherRole(p.id, e.target.value as 'SP' | 'RP' | 'CL')}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-1 py-1 text-[10px] font-bold"
                    >
                      <option value="SP">선발</option>
                      <option value="RP">중간</option>
                      <option value="CL">마무리</option>
                    </select>
                  )}
                  <button
                    onClick={() => onToggleRosterLevel(p.id)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold"
                  >
                    {p.rosterLevel === 1 ? '말소' : '콜업'}
                  </button>
                </div>
              </div>
              );
            })}
          </section>
        </div>
      )}

      {sub === 'strategy' && (
        <div className="space-y-3">
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" /> 지휘 방식 (하이브리드)
              </h3>
              <span className="text-[11px] text-emerald-300 font-semibold">감독 궁합 {Math.round(synergy * 100)}%</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onToggleControlMode('delegated')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  userTeam.controlMode === 'delegated' ? 'bg-emerald-500/15 border-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-xs font-bold text-slate-100">감독 위임 (단장 모드)</div>
                <div className="text-[10px] mt-0.5 text-slate-400">감독 성향으로 자동 운용</div>
              </button>
              <button
                onClick={() => onToggleControlMode('manual')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  userTeam.controlMode === 'manual' ? 'bg-sky-500/15 border-sky-400' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-xs font-bold text-slate-100">직접 지휘 (전략 설정)</div>
                <div className="text-[10px] mt-0.5 text-slate-400">아래 전술을 직접 덮어씀</div>
              </button>
            </div>
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">팀 전략 파라미터</span>
              {manager && (
                <span className="text-[10px] text-slate-400">
                  감독({manager.name}): {manager.tendency.offense} / {manager.tendency.starterHook}
                </span>
              )}
            </div>
            {[
              { key: 'offense' as const, label: '공격 성향', options: [{ v: 'bigball', l: '빅볼(장타)' }, { v: 'balanced', l: '밸런스' }, { v: 'smallball', l: '스몰볼' }] },
              { key: 'baserunning' as const, label: '주루 성향', options: [{ v: 'aggressive', l: '적극 도루' }, { v: 'balanced', l: '표준' }, { v: 'conservative', l: '안정 주루' }] },
              { key: 'starterHook' as const, label: '선발 교체 타이밍', options: [{ v: 'quick', l: '조기 강판' }, { v: 'normal', l: '표준' }, { v: 'long', l: '이닝 이터' }] },
              { key: 'bullpen' as const, label: '불펜 운용', options: [{ v: 'fixed', l: '고정 보직' }, { v: 'situational', l: '상황별 투입' }] },
            ].map((row) => (
              <div key={row.key} className="space-y-1">
                <div className="text-[11px] text-slate-400">{row.label}</div>
                <div className={`grid gap-1.5 ${row.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {row.options.map((opt) => {
                    const active = strategy[row.key] === opt.v;
                    return (
                      <button
                        key={opt.v}
                        disabled={userTeam.controlMode === 'delegated'}
                        onClick={() => onUpdateStrategy({ [row.key]: opt.v } as Partial<Strategy>)}
                        className={`py-2 rounded-lg text-[11px] font-semibold border transition ${
                          active ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-slate-950 border-slate-800 text-slate-400'
                        } ${userTeam.controlMode === 'delegated' ? 'opacity-65' : ''}`}
                      >
                        {opt.l}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {sub === 'coaches' && (() => {
        const ratingBarClass = (r: number) =>
          r >= 75 ? 'bg-amber-400' : r >= 65 ? 'bg-emerald-400' : r >= 55 ? 'bg-sky-400' : 'bg-slate-500';
        const roleBadgeClass = (role: Coach['role']) =>
          role === 'manager'
            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
        const sortedTeamCoaches = sortCoachesByRole(userTeam.coaches);
        const curatedCoaches = getCuratedCoachOffers(state, userTeam, coachRoleFilter);
        const rep = curatedCoaches.rep;
        const retiredOffers = state.retiredCoachOffers ?? [];
        const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
        const mlbTrainedThisYear = userTeam.coachTrainingUsedYear === targetYear;
        const allAiElite = state.teams
          .filter((t) => !t.isUser)
          .flatMap((t) =>
            t.coaches
              .filter((c) => c.rating >= 75)
              .map((c) => ({ team: t, coach: c, fee: calcCoachBuyoutFee(c) })),
          )
          .sort((a, b) => b.coach.rating - a.coach.rating);
        const aiEliteCoaches = allAiElite
          .filter((x) => x.coach.rating <= curatedCoaches.maxRating)
          .slice(0, 3);
        const hiddenBuyoutCount = allAiElite.filter((x) => x.coach.rating > curatedCoaches.maxRating).length;
        const roleFilterItems: { id: CoachRole | 'all'; label: string }[] = [
          { id: 'all', label: '전체' },
          { id: 'manager', label: '감독' },
          { id: 'hitting', label: '타격' },
          { id: 'pitching', label: '투수' },
          { id: 'development', label: '육성' },
          { id: 'scout', label: '스카우트' },
          { id: 'medical', label: '의료' },
        ];
        return (
        <div className="space-y-3">
          {(state.coachDemands?.length ?? 0) > 0 && (
            <section className="bg-violet-500/12 border border-violet-400/45 rounded-2xl p-3 space-y-2">
              <h3 className="text-xs font-bold text-violet-200">코치 재계약 · 연봉 인상 요구 ({state.coachDemands!.length}명)</h3>
              {state.coachDemands!.map((cd) => (
                <div key={cd.id} className="bg-slate-950/75 border border-violet-400/35 rounded-xl p-2.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-100">
                      {cd.coachName} ({roleLabels[cd.coachRole]} · 능력 {cd.coachRating})
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-violet-500/25 text-violet-100 shrink-0">
                      {cd.reason === 'champion' ? '우승보상' : cd.reason === 'tenure' ? '장기근속' : '계약만료'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    {cd.message} (연 {cd.currentSalary}억 → <b className="text-amber-300">{cd.requestedSalary}억</b> · 계약금 {cd.signingBonus}억)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => onRespondCoachDemand(cd.id, true)}
                      className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                    >
                      수락 (계약금 -{cd.signingBonus}억)
                    </button>
                    <button
                      onClick={() => onRespondCoachDemand(cd.id, false)}
                      className="py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                    >
                      거절 (결별·교체)
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}
          {retiredOffers.length > 0 && (
            <section className="bg-amber-500/10 border border-amber-400/40 rounded-2xl p-3 space-y-2">
              <h3 className="text-xs font-bold text-amber-300">은퇴 선수 코치 제의 ({retiredOffers.length}명)</h3>
              {retiredOffers.map((ro) => (
                <div key={ro.id} className="bg-slate-950/75 border border-amber-400/30 rounded-xl p-2.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-100">{ro.playerName} ({ro.careerLine})</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                      {roleLabels[ro.coach.role]} · {ro.coach.rating}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {ro.coach.styleLabel ?? '기본'} · {ro.coach.styleEffect ?? '팀 전력 지원'} · 연 {ro.coach.salary}억
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => onRespondRetiredCoach(ro.id, true)}
                      className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                    >
                      코치로 영입
                    </button>
                    <button
                      onClick={() => onRespondRetiredCoach(ro.id, false)}
                      className="py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                    >
                      시장으로 보내기
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}
          <section className="bg-slate-900 border border-sky-500/35 rounded-2xl p-3 space-y-2">
            <button
              type="button"
              onClick={() => setShowCoachGuide((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left"
            >
              <h3 className="text-xs font-bold text-sky-300 flex items-center gap-1.5 flex-wrap">
                <span>코치 능력치·직군별 보정 가이드 & 팁</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                  60 기준 · S급(88+) 3~4배 체감
                </span>
              </h3>
              <span className="flex items-center gap-0.5 text-[10px] text-sky-200 shrink-0">
                <span>{showCoachGuide ? '접기' : '펼쳐보기'}</span>
                {showCoachGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>
            {showCoachGuide && (
              <div className="space-y-2 pt-1 border-t border-slate-800/80">
                <div className="grid grid-cols-5 gap-1 text-[10px] text-center">
                  {[
                    { tier: 'S', range: '88+', bonus: '+6.4~+9.3', cls: 'text-amber-300 border-amber-400/40 bg-amber-500/10' },
                    { tier: 'A', range: '80~87', bonus: '+4.1~+6.2', cls: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/10' },
                    { tier: 'B', range: '70~79', bonus: '+1.8~+3.8', cls: 'text-sky-300 border-sky-400/40 bg-sky-500/10' },
                    { tier: 'C', range: '60~69', bonus: '0.0~+1.6', cls: 'text-slate-300 border-slate-600/50 bg-slate-800/50' },
                    { tier: 'D', range: '59↓', bonus: '-0.2~-4.5', cls: 'text-rose-300 border-rose-400/40 bg-rose-500/10' },
                  ].map((item) => (
                    <div key={item.tier} className={`rounded-lg border py-1 px-0.5 ${item.cls}`}>
                      <div className="font-bold">{item.tier}급 ({item.range})</div>
                      <div className="text-[9px] opacity-90">{item.bonus}</div>
                    </div>
                  ))}
                </div>
                <ul className="space-y-1 text-[10px] text-slate-300 list-disc list-inside leading-relaxed">
                  {COACH_EFFECT_TIPS.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-emerald-400" /> 현재 코칭스태프
              </h3>
              <span className="text-[10px] text-slate-400">
                MLB 연수: {mlbTrainedThisYear ? '올해 완료' : `가능(${COACH_MLB_TRAINING_COST}억)`}
              </span>
            </div>
            {sortedTeamCoaches.map((c) => {
              const canTrain = !mlbTrainedThisYear && c.rating < 95 && userTeam.finances.cash >= COACH_MLB_TRAINING_COST;
              const tier = getCoachTier(c.rating);
              return (
              <div key={c.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${roleBadgeClass(c.role)}`}>
                      {roleLabels[c.role]}
                    </span>
                    {c.styleLabel && <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">{c.styleLabel}</span>}
                    {c.formerPlayerId && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">레전드</span>}
                    {(c.championships ?? 0) > 0 && <span className="text-[9px] px-1 rounded bg-yellow-500/20 text-yellow-200 font-bold">🏆{c.championships}</span>}
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">능력 <b className="text-slate-100">{c.rating}</b> <span className={`font-bold ${tier.cls}`}>[{tier.tier}]</span> · {c.salary}억</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold shrink-0">{c.name}</span>
                  <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ratingBarClass(c.rating)}`}
                      style={{ width: `${Math.max(12, Math.min(100, ((c.rating - 30) / 60) * 100))}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!canTrain}
                    onClick={() => onTrainCoachOverseas(c.id)}
                    className={`shrink-0 px-2 py-0.5 rounded-lg text-[9px] font-bold border ${
                      canTrain
                        ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                        : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {c.rating >= 95 ? 'MAX' : `MLB연수(${COACH_MLB_TRAINING_COST}억)`}
                  </button>
                </div>
                <div className="text-[10px] text-amber-200/90 truncate">능력 보정: {getCoachEffectSummary(c)}</div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 gap-2">
                  <span>{c.age ?? 48}세 · 근속 {c.tenureYears ?? 0}년 · 잔여 {c.contractYears ?? 2}년</span>
                  {c.styleEffect && <span className="text-emerald-300/90 truncate">{c.styleEffect}</span>}
                </div>
                {c.role === 'manager' && (
                  <div className="text-[10px] text-slate-400">
                    만족도 {Math.round(c.satisfaction)}% · 전술 {c.tendency.offense}/{c.tendency.starterHook}
                  </div>
                )}
              </div>
              );
            })}
          </section>

          {/* AI Team Coaches Buyout — Collapsed by default to reduce scroll */}
          <section className="bg-slate-900 border border-amber-500/35 rounded-2xl p-3 space-y-2">
            <button
              type="button"
              onClick={() => setShowAiBuyout((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left"
            >
              <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <span>타구단 S급 코치 · 명장 바이아웃</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                  평판 {rep.grade} · 협상 {aiEliteCoaches.length}명
                </span>
              </h3>
              <span className="flex items-center gap-0.5 text-[10px] text-amber-200 shrink-0">
                <span>{showAiBuyout ? '접기' : '펼쳐보기'}</span>
                {showAiBuyout ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>
            {showAiBuyout && (
              aiEliteCoaches.length === 0 ? (
                <div className="text-[11px] text-slate-500">
                  현재 구단 평판({rep.grade} · 최대 능력 {curatedCoaches.maxRating}까지 협상 가능)으로 접촉할 수 있는 S급 코치가 없습니다.
                  {hiddenBuyoutCount > 0 ? ` (상위 ${hiddenBuyoutCount}명 협상 거절)` : ''}
                </div>
              ) : (
                <>
                  {aiEliteCoaches.map(({ team, coach, fee }) => {
                    const canBuy = userTeam.finances.cash >= fee;
                    const tier = getCoachTier(coach.rating);
                    return (
                      <div key={`${team.id}_${coach.id}`} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-bold flex items-center gap-1 flex-wrap">
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${roleBadgeClass(coach.role)}`}>
                              {roleLabels[coach.role]}
                            </span>
                            <span>{coach.name}</span>
                            <span className="text-[9px] px-1 rounded bg-slate-800 text-slate-300">{team.branding.shortName}</span>
                            <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">능력 {coach.rating} <span className={tier.cls}>[{tier.tier}]</span></span>
                          </div>
                          <div className="text-[10px] text-amber-200/90 truncate">능력 보정: {getCoachEffectSummary(coach)}</div>
                          <div className="text-[10px] text-slate-400">
                            {coach.styleLabel ?? '기본'} · {coach.styleEffect ?? '팀 전력 강화'} · 연 {coach.salary}억
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => {
                            if (window.confirm(`${team.branding.fullName}의 ${coach.name}(${roleLabels[coach.role]} · ${coach.rating})를 이적료 ${fee}억에 바이아웃 영입할까요?`)) {
                              onBuyoutAiCoach(team.id, coach.id);
                            }
                          }}
                          className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[10px] font-bold ${
                            canBuy ? 'bg-amber-400 text-slate-950 active:scale-95' : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {fee}억 영입
                        </button>
                      </div>
                    );
                  })}
                  {hiddenBuyoutCount > 0 && (
                    <div className="text-[10px] text-amber-300/80">
                      ※ 구단 평판({rep.grade}) 제한으로 상위 명장 {hiddenBuyoutCount}명은 협상 명단에서 제외되었습니다.
                    </div>
                  )}
                </>
              )
            )}
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1 flex-wrap">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  <span>코치 영입 시장</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-bold">
                    평판 {rep.grade} ({rep.score}) · 추천 {curatedCoaches.offered.length}명
                  </span>
                </h3>
                <div className="text-[10px] text-slate-500">구단 평판에 맞춰 엄선된 최대 3명 노출 · 매 오프시즌 자동 갱신</div>
              </div>
              <button
                type="button"
                disabled={userTeam.finances.cash < 5}
                onClick={onRefreshCoachPool}
                className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[10px] font-bold border ${
                  userTeam.finances.cash >= 5
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-300 hover:bg-sky-500/30'
                    : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                시장 갱신 (5억)
              </button>
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {roleFilterItems.map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => setCoachRoleFilter(rf.id)}
                  className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold border ${
                    coachRoleFilter === rf.id
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400'
                  }`}
                >
                  {rf.label}
                </button>
              ))}
            </div>
            {curatedCoaches.hiddenEliteCount > 0 && (
              <div className="text-[10px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                {curatedCoaches.hiddenEliteCount}명의 최상위 코치가 구단 평판 부족({rep.grade} · 최대 {curatedCoaches.maxRating})으로 면접을 거절했습니다.
              </div>
            )}
            {curatedCoaches.offered.length === 0 ? (
              <div className="text-[11px] text-slate-500 text-center py-3">
                조건에 맞는 영입 가능 코치가 없습니다.
              </div>
            ) : curatedCoaches.offered.map((c) => {
              const tier = getCoachTier(c.rating);
              return (
              <div key={c.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-bold flex items-center gap-1 flex-wrap">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${roleBadgeClass(c.role)}`}>
                      {roleLabels[c.role]}
                    </span>
                    <span>{c.name}</span>
                    {c.styleLabel && <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">{c.styleLabel}</span>}
                    {c.formerPlayerId && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">은퇴스타</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 shrink-0">능력 <b className="text-slate-100">{c.rating}</b> <span className={`font-bold ${tier.cls}`}>[{tier.tier}]</span> · {c.salary}억</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${ratingBarClass(c.rating)}`}
                        style={{ width: `${Math.max(12, Math.min(100, ((c.rating - 30) / 60) * 100))}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-[10px] text-amber-200/90 truncate">능력 보정: {getCoachEffectSummary(c)}</div>
                  {c.styleEffect && <div className="text-[10px] text-slate-400">{c.styleEffect}</div>}
                </div>
                <button
                  onClick={() => onHireCoach(c)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-[11px]"
                >
                  선임
                </button>
              </div>
              );
            })}
          </section>
        </div>
        );
      })()}

      {modalPlayer && (
        <PlayerModal
          player={modalPlayer}
          teamName={userTeam.branding.fullName}
          primaryColor={userTeam.branding.primaryColor}
          secondaryColor={userTeam.branding.secondaryColor}
          userRegionId={userTeam.regionId}
          isUserPlayer
          scoutRating={scoutRating}
          scoutStyle={scoutStyle}
          isForcedStarter={forcedIds.includes(modalPlayer.id)}
          teamCash={userTeam.finances.cash}
          userTeam={userTeam}
          targetYear={state.phase === 'offseason' ? state.year + 1 : state.year}
          initialPanel={modalInitialPanel}
          onClose={() => {
            setSelectedPlayerId(null);
            setModalInitialPanel(null);
          }}
          onToggleTradeBlock={onToggleTradeBlock}
          onToggleFavorite={onToggleFavorite}
          onReleasePlayer={onReleasePlayer}
          onRetirePlayer={onRetirePlayer}
          onToggleForcedStarter={onToggleForcedStarter}
          onEmergencyRehab={onEmergencyRehab}
          onGoTrade={onGoTradePlayer}
          onChangePrimaryPosition={onChangePrimaryPosition}
          onSpecialTraining={onSpecialTraining}
          onMentalCare={onMentalCare}
          options={state.options}
          proUnlocked={proUnlocked}
          onOpenProStore={onOpenProStore}
          onEditPlayerRatings={onEditPlayerRatings}
        />
      )}
    </div>
  );
};
