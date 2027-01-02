import React, { useEffect, useState } from 'react';
import { BatterPosition, DraftPickAsset, GameState, Player, Position, Team } from '../types/game';
import {
  ASIAN_QUOTA_MAX_SALARY,
  CAP_DIET_PRESETS,
  FOREIGN_MAX_SALARY,
  FOREIGN_RENEWAL_MAX_RAISE_RATE,
  INTL_AMATEUR_SCOUT_COST,
  calcCapDietTerms,
  calcDraftPickValue,
  calcFaCompAmounts,
  calcFaGrade,
  calcPayrollAndTax,
  calcShortTermTradePenalty,
  calcSigningBonus,
  calcTradeValue,
  displayScoutOverall,
  displayScoutPotential,
  evaluateTradePackage,
  formatCash,
  getCuratedMarketHighlights,
  getDraftSlotOwner,
  getEffectiveScoutRating,
  getIntlScoutCost,
  getPlayerTeamPreference,
  getRegionName,
  getRegionProvince,
  getScoutRecommendationScore,
  getScoutReport,
  getTeamPositionDepth,
  getTradeUntouchableReason,
  getYouthAcademyLevel,
  hasUnlock,
  PlayerRatingPatch,
  isSameProvince,
  listTradableTeamPicks,
} from '../sim/engine';
import { PlayerModal } from './PlayerModal';
import { PlayerCompareCard } from './PlayerCompareCard';

interface Props {
  state: GameState;
  userTeam: Team;
  onDraftPlayer: (playerId: string) => void;
  onRegionalFirstPick: (playerId: string) => void;
  onRunDraftLottery: () => void;
  onSignFA: (
    playerId: string,
    bidSalary?: number,
    bidYears?: number,
    compMode?: 'player' | 'cash',
    extraUpfrontBonus?: number,
  ) => void;
  onSignForeign: (playerId: string, finalSalary?: number) => void;
  onReleasePlayer: (playerId: string) => void;
  onTrade: (myPlayerId: string, aiTeamId: string, aiPlayerId: string) => void;
  onMultiTrade: (
    myPlayerIds: string[],
    aiTeamId: string,
    aiPlayerIds: string[],
    cashOffer?: number,
    aiCashOffer?: number,
    myPickIds?: string[],
    aiPickIds?: string[],
  ) => void;
  onToggleTradeBlock: (playerId: string) => void;
  onRespondOffer: (offerId: string, accept: boolean) => void;
  onEmergencyRehab?: (playerId: string) => void;
  onGoTradePlayer?: (playerId: string) => void;
  onChangePrimaryPosition?: (playerId: string, pos: BatterPosition) => void;
  tradePreset?: { playerId: string; nonce: number } | null;
  onClearTradePreset?: () => void;
  onScoutIntlAmateurs: () => void;
  onSignIntlAmateur: (playerId: string) => void;
  onBidVipOverseas: (bidAmount: number) => void;
  onRespondOverseasReturn?: (offerId: string, accept: boolean) => void;
  proUnlocked?: boolean;
  onOpenProStore?: () => void;
  onEditPlayerRatings?: (playerId: string, patch: PlayerRatingPatch) => void;
}

export const MarketTab: React.FC<Props> = ({
  state,
  userTeam,
  onDraftPlayer,
  onRegionalFirstPick,
  onRunDraftLottery,
  onSignFA,
  onSignForeign,
  onReleasePlayer,
  onTrade,
  onMultiTrade,
  onToggleTradeBlock,
  onRespondOffer,
  onEmergencyRehab,
  onGoTradePlayer,
  onChangePrimaryPosition,
  tradePreset,
  onClearTradePreset,
  onScoutIntlAmateurs,
  onSignIntlAmateur,
  onBidVipOverseas,
  onRespondOverseasReturn,
  proUnlocked,
  onOpenProStore,
  onEditPlayerRatings,
}) => {
  const tradeLocked = (state.phase === 'regular' && state.tradeDeadlinePassed) || state.phase === 'postseason';
  const [sub, setSub] = useState<'draft' | 'fa' | 'foreign' | 'block' | 'trade'>(
    state.phase === 'offseason' && state.draftPool.length > 0 ? 'draft' : 'block',
  );
  const [selectedMyId, setSelectedMyId] = useState<string>('');
  const [targetTeamId, setTargetTeamId] = useState<string>('ALL');
  const [draftFilter, setDraftFilter] = useState<'all' | 'local' | 'P' | 'B'>('all');
  const [foreignFilter, setForeignFilter] = useState<'all' | 'reg' | 'asia' | 'P' | 'B'>('all');
  const [foreignTierFilter, setForeignTierFilter] = useState<'all' | 'budget' | 'standard' | 'elite'>('all');
  const [foreignSort, setForeignSort] = useState<'ovr' | 'cheap'>('ovr');
  const [faSearch, setFaSearch] = useState('');
  const [faPos, setFaPos] = useState<'all' | 'P' | 'C' | 'IF' | 'OF'>('all');
  const [faMinOvr, setFaMinOvr] = useState<number>(0);
  const [faReturnOnly, setFaReturnOnly] = useState<boolean>(false);
  const [faExtraBonus, setFaExtraBonus] = useState<number>(0);
  const [vipBid, setVipBid] = useState<number>(state.vipOverseasAuction?.minBid ?? 45);
  const [showVipAuction, setShowVipAuction] = useState<boolean>(!state.vipOverseasAuction?.resolved);
  const [showIntlScout, setShowIntlScout] = useState<boolean>(true);
  const [faShowCount, setFaShowCount] = useState<number>(12);
  const [foreignShowCount, setForeignShowCount] = useState<number>(12);
  const [trSearch, setTrSearch] = useState('');
  const [trPos, setTrPos] = useState<'all' | 'P' | 'C' | 'IF' | 'OF'>('all');
  const [trMinOvr, setTrMinOvr] = useState<number>(0);
  const [trMaxAge, setTrMaxAge] = useState<number>(99);
  const [needFilter, setNeedFilter] = useState<'none' | 'urgent' | 'req'>('none');
  const [pkgMyIds, setPkgMyIds] = useState<string[]>([]);
  const [pkgAiTeamId, setPkgAiTeamId] = useState<string | null>(null);
  const [pkgAiIds, setPkgAiIds] = useState<string[]>([]);
  const [pkgMyPickIds, setPkgMyPickIds] = useState<string[]>([]);
  const [pkgAiPickIds, setPkgAiPickIds] = useState<string[]>([]);
  const [pkgCashOffer, setPkgCashOffer] = useState<number>(0);
  const [pkgAiCashOffer, setPkgAiCashOffer] = useState<number>(0);
  const [addMyId, setAddMyId] = useState<string>('');
  const [inspectPlayer, setInspectPlayer] = useState<Player | null>(null);
  const [comparePair, setComparePair] = useState<{
    left: Player;
    right: Player;
    rightTeamName: string;
    aiMode: Team['aiMode'];
  } | null>(null);

  const toggleAiPkg = (aiP: Player) => {
    if (!aiP.teamId) return;
    if (pkgAiTeamId && pkgAiTeamId !== aiP.teamId) {
      setPkgAiTeamId(aiP.teamId);
      setPkgAiIds([aiP.id]);
      setPkgAiPickIds([]);
      return;
    }
    if (pkgAiIds.includes(aiP.id)) {
      const nextIds = pkgAiIds.filter((id) => id !== aiP.id);
      setPkgAiIds(nextIds);
      if (nextIds.length === 0 && pkgAiPickIds.length === 0) setPkgAiTeamId(null);
    } else if (pkgAiIds.length < 3) {
      setPkgAiTeamId(aiP.teamId);
      setPkgAiIds([...pkgAiIds, aiP.id]);
    }
  };

  const scoutCoach = userTeam.coaches.find((c) => c.role === 'scout');
  const scoutRating = getEffectiveScoutRating(userTeam, state);
  const scoutStyle = scoutCoach?.style;
  const [firstPickScope, setFirstPickScope] = useState<'national' | 'local'>('national');
  const myForeign = state.players.filter((p) => p.teamId === userTeam.id && p.isForeign);
  const myRegForeign = myForeign.filter((p) => !p.isAsianQuota);
  const myAsiaForeign = myForeign.filter((p) => p.isAsianQuota);
  const myPlayers = state.players.filter((p) => p.teamId === userTeam.id).sort((a, b) => b.overall - a.overall);
  const myBlock = myPlayers.filter((p) => p.onTradeBlock);

  useEffect(() => {
    if (!tradePreset) return;
    const p = state.players.find((x) => x.id === tradePreset.playerId);
    setSub('trade');
    if (p) {
      if (p.teamId === userTeam.id) {
        setPkgMyIds((prev) => (prev.includes(p.id) ? prev : [...prev, p.id].slice(0, 3)));
      } else if (p.teamId) {
        const owner = teamById.get(p.teamId);
        setPkgAiTeamId(p.teamId);
        setTargetTeamId(p.teamId);
        setPkgAiCashOffer(0);
        if (!getTradeUntouchableReason(p, owner, state.players)) {
          setPkgAiIds([p.id]);
        } else {
          setPkgAiIds([]);
        }
      }
    }
    onClearTradePreset?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tradePreset?.nonce]);
  const leagueBlock = state.players
    .filter((p) => p.teamId && p.teamId !== userTeam.id && p.onTradeBlock)
    .sort((a, b) => b.overall - a.overall);
  const depthInfo = getTeamPositionDepth(state, userTeam.id);
  const urgentPositions = new Set<Position>(
    depthInfo.filter((d) => d.status === 'shortage' || d.status === 'weak').map((d) => d.position),
  );
  const activeReq = state.managerRequest?.status === 'active' ? state.managerRequest : null;
  const activeReqPos = activeReq?.position ?? null;
  const matchesNeedFilter = (p: Player) => {
    if (needFilter === 'none') return true;
    if (needFilter === 'urgent') return urgentPositions.has(p.position);
    return activeReqPos ? p.position === activeReqPos : true;
  };
  const renderNeedChips = () => (
    <div className="flex gap-1 flex-wrap">
      <button
        type="button"
        onClick={() => setNeedFilter((v) => (v === 'urgent' ? 'none' : 'urgent'))}
        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
          needFilter === 'urgent' ? 'bg-rose-500/20 border-rose-400 text-rose-300' : 'bg-slate-950 border-slate-800 text-slate-400'
        }`}
      >
        부족 포지션만 ({urgentPositions.size})
      </button>
      {activeReqPos && (
        <button
          type="button"
          onClick={() => setNeedFilter((v) => (v === 'req' ? 'none' : 'req'))}
          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
            needFilter === 'req' ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-950 border-slate-800 text-slate-400'
          }`}
        >
          감독 요청 ({activeReqPos})
        </button>
      )}
    </div>
  );
  const renderScoutBrief = (p: Player) => {
    const sr = getScoutReport(p, scoutRating, scoutStyle);
    return (
      <div className="mt-1 space-y-0.5">
        <div className="flex items-center gap-1 flex-wrap text-[9px]">
          <span className="px-1 py-0.2 rounded bg-sky-500/15 border border-sky-500/25 text-sky-300 font-bold">
            {sr.archetype}
          </span>
          {!p.isPitcher && p.secondaryPositions && p.secondaryPositions.length > 0 && (
            <span className="px-1 py-0.2 rounded bg-slate-800 text-slate-300">
              부: {p.secondaryPositions.join('/')}
            </span>
          )}
          <span className="text-slate-400">{sr.statLine}</span>
        </div>
        <div className="flex items-center gap-1 flex-wrap text-[9px]">
          {sr.toolGrades.slice(0, 4).map((t) => (
            <span key={t.label} className="text-slate-400">
              {t.label} <b className={t.textClass}>{t.grade}</b>
            </span>
          ))}
        </div>
      </div>
    );
  };
  const matchPosFilter = (p: Player, pos: 'all' | 'P' | 'C' | 'IF' | 'OF') => {
    if (pos === 'all') return true;
    if (pos === 'P') return p.isPitcher;
    if (pos === 'C') return p.position === 'C';
    if (pos === 'IF') return ['1B', '2B', '3B', 'SS', 'DH'].includes(p.position);
    return ['LF', 'CF', 'RF'].includes(p.position);
  };
  const effectiveTargetTeamId = pkgAiTeamId ?? targetTeamId;
  const targetPlayers = state.players
    .filter((p) => (effectiveTargetTeamId === 'ALL' ? Boolean(p.teamId && p.teamId !== userTeam.id) : p.teamId === effectiveTargetTeamId))
    .filter((p) => matchPosFilter(p, trPos))
    .filter((p) => matchesNeedFilter(p))
    .filter((p) => p.overall >= trMinOvr && p.age <= trMaxAge)
    .filter((p) => !trSearch.trim() || p.name.includes(trSearch.trim()))
    .sort((a, b) => b.overall - a.overall);
  const mySel = myPlayers.find((p) => p.id === selectedMyId) ?? myPlayers[0];
  const teamById = new Map(state.teams.map((t) => [t.id, t]));
  const incoming = state.incomingOffers ?? [];

  return (
    <div className="space-y-3">
      {activeReq && (
        <div className="bg-sky-500/10 border border-sky-500/35 rounded-xl px-3 py-2 text-[11px] text-sky-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-bold text-sky-300 mr-1">[감독 요청]</span>
            <span>{activeReq.position} OVR {activeReq.targetOvr}+ 보강</span>
          </div>
          <span className="shrink-0 text-[10px] text-sky-300/80">D-{Math.max(0, activeReq.deadlineDay - state.day)}</span>
        </div>
      )}

      <div className="sticky-subbar grid grid-cols-5 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'block', label: `블록${incoming.length > 0 ? `(${incoming.length})` : ''}` },
          { id: 'trade', label: '트레이드' },
          { id: 'draft', label: '드래프트' },
          { id: 'fa', label: `FA` },
          { id: 'foreign', label: `외${myRegForeign.length}/3·아${myAsiaForeign.length}/1` },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSub(item.id as typeof sub)}
            className={`py-2 rounded-lg text-[10px] font-semibold transition ${
              sub === item.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {comparePair && (
        <PlayerCompareCard
          left={comparePair.left}
          right={comparePair.right}
          leftTeamName={userTeam.branding.shortName}
          rightTeamName={comparePair.rightTeamName}
          leftPrimaryColor={userTeam.branding.primaryColor}
          leftSecondaryColor={userTeam.branding.secondaryColor}
          rightPrimaryColor={teamById.get(comparePair.right.teamId ?? '')?.branding.primaryColor}
          rightSecondaryColor={teamById.get(comparePair.right.teamId ?? '')?.branding.secondaryColor}
          aiMode={comparePair.aiMode}
          scoutRating={scoutRating}
          scoutStyle={scoutStyle}
          onInspectPlayer={(p) => setInspectPlayer(p)}
          onClose={() => setComparePair(null)}
        />
      )}

      {sub === 'block' && (
        <div className="space-y-3">
          {/* Incoming AI Offers */}
          {incoming.length > 0 && (
            <section className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-3 space-y-2">
              <div className="text-xs font-bold text-amber-300">도착한 타팀 트레이드 오퍼 ({incoming.length}건)</div>
              {incoming.map((o) => {
                const aiTeam = teamById.get(o.fromTeamId);
                const giveP = state.players.find((p) => p.id === o.givePlayerId);
                const wantP = state.players.find((p) => p.id === o.wantPlayerId);
                if (!giveP || !wantP) return null;
                const offerPenalty = calcShortTermTradePenalty(wantP, state.year);
                return (
                  <div key={o.id} className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 text-xs space-y-2">
                    <div className="text-[11px] text-slate-300 leading-relaxed">
                      <b>{aiTeam?.branding.fullName}</b> 제안: 내{' '}
                      <button type="button" onClick={() => setInspectPlayer(wantP)} className="text-rose-300 font-bold underline decoration-rose-400/50">
                        {wantP.name}
                      </button>
                      (OVR {wantP.overall}) ↔ 상대{' '}
                      <button type="button" onClick={() => setInspectPlayer(giveP)} className="text-emerald-300 font-bold underline decoration-emerald-400/50">
                        {giveP.name}
                      </button>
                      (OVR {giveP.overall})
                    </div>
                    {offerPenalty > 0 && (
                      <div className="text-[10px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2 py-1">
                        ⚠️ 단기 이적 위약금: 수락 시 <b>-{offerPenalty}억</b> (팀 케미 -4 · 팬심 -3)
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() =>
                          setComparePair({
                            left: wantP,
                            right: giveP,
                            rightTeamName: aiTeam?.branding.shortName ?? '상대팀',
                            aiMode: aiTeam?.aiMode ?? 'balanced',
                          })
                        }
                        className="py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold text-[11px]"
                      >
                        비교
                      </button>
                      <button
                        onClick={() => onRespondOffer(o.id, true)}
                        className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[11px]"
                      >
                        수락
                      </button>
                      <button
                        onClick={() => onRespondOffer(o.id, false)}
                        className="py-1.5 rounded-lg bg-slate-800 text-slate-300 font-bold text-[11px]"
                      >
                        거절
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* My Trade Block */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200">내 트레이드 블록 ({myBlock.length}명)</h3>
              <span className="text-[10px] text-slate-400">등록 시 경기 진행 중 타팀 오퍼 도착</span>
            </div>
            {myBlock.length === 0 ? (
              <div className="text-[11px] text-slate-500">아래 선수나 선수단 탭에서 블록에 등록해 보세요.</div>
            ) : (
              myBlock.map((p) => (
                <div key={p.id} className="bg-slate-950/70 border border-amber-500/30 rounded-xl p-2 flex items-center justify-between text-xs">
                  <button type="button" onClick={() => setInspectPlayer(p)} className="text-left hover:text-amber-200 transition">
                    <b className="text-amber-300">[{p.position}]</b> {p.name} · OVR {p.overall} · {p.salary}억
                  </button>
                  <button
                    onClick={() => onToggleTradeBlock(p.id)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px]"
                  >
                    해제
                  </button>
                </div>
              ))
            )}
          </section>

          {/* League Trade Block */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <h3 className="text-xs font-bold text-sky-300">타팀 트레이드 매물 (쉽게 영입 가능)</h3>
            {!mySel && <div className="text-[11px] text-slate-500">내 선수가 없습니다.</div>}
            <div className="flex gap-1.5">
              <select
                value={mySel?.id ?? ''}
                onChange={(e) => setSelectedMyId(e.target.value)}
                className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs"
              >
                {myPlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.onTradeBlock ? '[블록] ' : ''}[{p.position}] {p.name} ({p.age}세 · OVR {p.overall} · 잠{displayScoutPotential(p, scoutRating)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!mySel}
                onClick={() => mySel && setInspectPlayer(mySel)}
                className="shrink-0 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-bold text-[11px] disabled:opacity-40"
              >
                정보
              </button>
            </div>
            {mySel && calcShortTermTradePenalty(mySel, state.year) > 0 && (
              <div className="text-[10px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2 py-1">
                ⚠️ {mySel.name} 단기 트레이드 위약금: <b>-{calcShortTermTradePenalty(mySel, state.year)}억</b> (케미 -4 · 팬심 -3)
              </div>
            )}
            <div className="space-y-1.5 pt-1">
              {leagueBlock.map((aiP) => {
                const t = teamById.get(aiP.teamId ?? '');
                const myVal = mySel ? calcTradeValue(mySel, t?.aiMode ?? 'balanced') : 0;
                const aiVal = Math.round(calcTradeValue(aiP, t?.aiMode ?? 'balanced') * 0.85); // trade block discount!
                const accepted = !tradeLocked && myVal >= aiVal;
                return (
                  <div key={aiP.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs gap-2">
                    <button type="button" onClick={() => setInspectPlayer(aiP)} className="min-w-0 text-left flex-1">
                      <div className="font-bold truncate">
                        <span className="text-[10px] text-sky-300 mr-1">{t?.branding.shortName}</span>
                        [{aiP.position}] {aiP.name} ({aiP.age}세)
                      </div>
                      <div className="text-[10px] text-slate-400">
                        OVR {aiP.overall} · {aiP.salary}억 · 할인가치 <b className={accepted ? 'text-emerald-300' : 'text-rose-300'}>{aiVal}</b>
                      </div>
                      {renderScoutBrief(aiP)}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {mySel && (
                        <button
                          onClick={() =>
                            setComparePair({
                              left: mySel,
                              right: aiP,
                              rightTeamName: t?.branding.shortName ?? '상대팀',
                              aiMode: t?.aiMode ?? 'balanced',
                            })
                          }
                          className="px-2 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold"
                        >
                          비교
                        </button>
                      )}
                      <button
                        disabled={!accepted || !mySel}
                        onClick={() => mySel && aiP.teamId && onTrade(mySel.id, aiP.teamId, aiP.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold ${
                          accepted ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {tradeLocked ? '마감' : accepted ? '영입' : '부족'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {sub === 'draft' && (
        <section className="space-y-2">
          <div className="text-[11px] text-slate-400 bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
            <span>수석 스카우트 능력: <b className="text-emerald-300">{scoutRating}</b></span>
            {state.draftOrder && (
              <span className="text-amber-300 font-bold">{state.draftRound}라운드 · {(state.draftPicksMade % 10) + 1}순위</span>
            )}
          </div>
          {(state.options?.regionalFirstPick ?? true) && !state.regionalPickUsed && state.draftPool.length > 0 && (() => {
            const academyLv = getYouthAcademyLevel(userTeam.facilities);
            const firstPickLimit = academyLv >= 3 ? 5 : academyLv === 2 ? 4 : 3;
            const hasNationalPick = hasUnlock(state, 'national_first_pick');
            const effectiveScope = hasNationalPick ? firstPickScope : 'local';
            const candidates = (effectiveScope === 'national'
              ? state.draftPool
              : state.draftPool.filter((p) => isSameProvince(p, userTeam.regionId))
            ).slice(0, firstPickLimit);
            return (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs font-bold text-emerald-300">
                  {effectiveScope === 'national'
                    ? `전국 슈퍼리그 1차 우선 지명 (최대 ${firstPickLimit}명)`
                    : `연고지 1차 우선 지명 (${getRegionProvince(userTeam.regionId)} 도내 출신 · 아카데미 Lv.${academyLv} 최대 ${firstPickLimit}명)`}
                </div>
                {hasNationalPick && (
                  <div className="flex gap-1 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setFirstPickScope('national')}
                      className={`px-2 py-0.5 rounded font-bold ${effectiveScope === 'national' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                    >
                      전국
                    </button>
                    <button
                      type="button"
                      onClick={() => setFirstPickScope('local')}
                      className={`px-2 py-0.5 rounded font-bold ${effectiveScope === 'local' ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                    >
                      연고 도내
                    </button>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-slate-300">
                {effectiveScope === 'national'
                  ? '전국 1차 지명 해금 적용: 도 제한 없이 전국 최상위 유망주 중 1명을 우선 지명할 수 있습니다.'
                  : `추첨 전에 같은 도(${getRegionProvince(userTeam.regionId)}) 출신 유망주 1명을 우선 지명할 수 있습니다.`}
              </p>
              {candidates.map((p) => (
                <div key={p.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2 flex items-center justify-between text-xs gap-2">
                  <button type="button" onClick={() => setInspectPlayer(p)} className="text-left flex-1 min-w-0">
                    <div className="font-bold flex items-center gap-1 flex-wrap">
                      <span className="truncate">[{p.position}] {p.name} ({getRegionName(p.hometownRegionId)})</span>
                      {p.isSuperstarProspect && <span className="text-[9px] px-1.5 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-400/50 text-fuchsia-200 font-black">⚡ 슈퍼스타</span>}
                      {p.isLegendProspect && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/50 text-amber-200 font-black">🌟 레전드</span>}
                    </div>
                    <div className="text-[10px] text-slate-400">OVR {p.overall} · 잠재 {displayScoutPotential(p, scoutRating)}</div>
                  </button>
                  <button
                    onClick={() => onRegionalFirstPick(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px] shrink-0"
                  >
                    1차 지명
                  </button>
                </div>
              ))}
            </div>
            );
          })()}
          {state.draftPool.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6 bg-slate-900 rounded-2xl border border-slate-800">
              신인 드래프트는 시즌 종료 후 스토브리그에서 열립니다.
            </div>
          ) : !state.draftOrder ? (
            <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 text-center space-y-2.5">
              <div className="text-sm font-bold text-amber-300">신인 드래프트 추첨볼 로터리</div>
              <p className="text-[11px] text-slate-400">
                순위 역순으로 편차 큰 추첨볼(10위 52볼 · 9위 40볼 · 8위 30볼 … 2위 2볼 · 1위 1볼)을 배정해 1~10순위 지명 순서를 정합니다.
              </p>
              <button
                onClick={onRunDraftLottery}
                className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs active:scale-[0.99]"
              >
                추첨볼 로터리 진행하기
              </button>
            </div>
          ) : (
            <>
              {(() => {
                const maxPicks = state.draftOrder!.length * 5;
                const draftDone = state.draftPicksMade >= maxPicks || state.draftPool.length === 0;
                const activeSlot = getDraftSlotOwner(state, state.draftPicksMade);
                const isUserTurn = !draftDone && activeSlot.ownerTeamId === userTeam.id;
                const curRound = Math.floor(state.draftPicksMade / state.draftOrder!.length) + 1;
                return (
                  <>
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400 font-semibold">로터리 지명 순서 ({curRound}라운드 기준)</span>
                        {draftDone ? (
                          <span className="text-emerald-300 font-bold">올해 드래프트 완료</span>
                        ) : isUserTurn ? (
                          <span className="text-emerald-300 font-bold">내 지명 차례!</span>
                        ) : (
                          <span className="text-amber-300 font-bold">
                            대기 ({teamById.get(activeSlot.ownerTeamId)?.branding.shortName})
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1 overflow-x-auto no-scrollbar">
                        {state.draftOrder!.map((tid, idx) => {
                          const slotIdx = (curRound - 1) * state.draftOrder!.length + idx;
                          const ownerInfo = getDraftSlotOwner(state, slotIdx);
                          const origTm = teamById.get(tid);
                          const ownerTm = teamById.get(ownerInfo.ownerTeamId);
                          const isTraded = ownerInfo.ownerTeamId !== tid;
                          const isTurn = !draftDone && idx === state.draftPicksMade % state.draftOrder!.length;
                          const balls = state.draftLotteryBalls?.find((b) => b.teamId === tid)?.balls ?? 0;
                          return (
                            <div
                              key={tid}
                              className={`shrink-0 px-2 py-1 rounded-lg text-[10px] border ${
                                isTurn
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                                  : isTraded
                                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                                  : 'bg-slate-950 border-slate-800 text-slate-400'
                              }`}
                            >
                              {idx + 1}.{ownerTm?.branding.shortName}
                              {isTraded ? `(←${origTm?.branding.shortName})` : `(${balls}볼)`}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {draftDone ? (
                      <div className="text-xs text-slate-400 text-center py-4 bg-slate-900 rounded-xl border border-slate-800">
                        올해 신인 드래프트(5라운드)가 모두 완료되었습니다.
                      </div>
                    ) : null}
                  </>
                );
              })()}
              <div className="flex gap-1 flex-wrap items-center">
                {[
                  { id: 'all', label: '전체' },
                  { id: 'local', label: '연고지' },
                  { id: 'P', label: '투수' },
                  { id: 'B', label: '타자' },
                ].map((df) => (
                  <button
                    key={df.id}
                    onClick={() => setDraftFilter(df.id as typeof draftFilter)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                      draftFilter === df.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {df.label}
                  </button>
                ))}
                {renderNeedChips()}
              </div>
              {state.draftPool
                .filter((p) => {
                  if (draftFilter === 'local') return isSameProvince(p, userTeam.regionId);
                  if (draftFilter === 'P') return p.isPitcher;
                  if (draftFilter === 'B') return !p.isPitcher;
                  return true;
                })
                .filter((p) => matchesNeedFilter(p))
                .sort((a, b) => getScoutRecommendationScore(b, scoutRating, scoutStyle) - getScoutRecommendationScore(a, scoutRating, scoutStyle))
                .slice(0, 25)
                .map((p: Player, idx: number) => {
                  const isLocal = isSameProvince(p, userTeam.regionId);
                  const recScore = getScoutRecommendationScore(p, scoutRating, scoutStyle);
                  const canPick =
                    state.draftPicksMade < state.draftOrder!.length * 5 &&
                    getDraftSlotOwner(state, state.draftPicksMade).ownerTeamId === userTeam.id;
                  return (
                    <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs gap-2">
                      <button type="button" onClick={() => setInspectPlayer(p)} className="text-left flex-1 min-w-0">
                        <div className="font-bold flex items-center gap-1 flex-wrap">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800">{p.position}</span>
                          <span>{p.name}</span>
                          <span className="text-slate-400 font-normal">({p.age}세 · {getRegionName(p.hometownRegionId)})</span>
                          {p.isSuperstarProspect && <span className="text-[9px] px-1.5 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-400/50 text-fuchsia-200 font-black">⚡ 슈퍼스타</span>}
                          {p.isLegendProspect && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/50 text-amber-200 font-black">🌟 레전드</span>}
                          {idx < 3 && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">추천 #{idx + 1}</span>}
                          {isLocal && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">연고</span>}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          현재 OVR <b className="text-slate-100">{p.overall}</b> · 예상 잠재력{' '}
                          <b className="text-amber-300">{displayScoutPotential(p, scoutRating, scoutStyle)}</b> · 추천점수 <b className="text-sky-300">{recScore}</b>
                        </div>
                      </button>
                      <button
                        disabled={!canPick}
                        onClick={() => onDraftPlayer(p.id)}
                        className={`px-3 py-1.5 rounded-lg font-bold text-[11px] shrink-0 ${
                          canPick ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canPick ? '지명' : '대기'}
                      </button>
                    </div>
                  );
                })}
            </>
          )}
        </section>
      )}

      {sub === 'fa' && (
        <section className="space-y-2">
          {(() => {
            const cap = calcPayrollAndTax(state, userTeam.id);
            const capSpace = Math.round((cap.cap - cap.taxablePayroll) * 10) / 10;
            return (
              <div className={`text-[11px] rounded-xl p-2.5 border ${cap.overCap ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' : 'bg-slate-900 border-slate-800 text-amber-300/90'}`}>
                <div>
                  과세 연봉 <b>{cap.taxablePayroll}억</b> / 캡 {cap.cap}억{' '}
                  {cap.overCap ? (
                    <>
                      ({cap.bracketLabel} +{cap.overPct}%{cap.repeatMult > 1 ? ` · 연속 ×${cap.repeatMult}` : ''} · 예상 사치세 <b>{cap.tax}억</b>)
                    </>
                  ) : (
                    <span className="text-emerald-300">(잔여 +{capSpace.toFixed(1)}억)</span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  총 연봉 {cap.currentPayroll}억
                  {cap.exemptPlayer ? ` · 1명 제외: ${cap.exemptPlayer.name}(${cap.exemptPlayer.salary}억)` : ''}
                  {' '}· 원소속/충성도 할인 10%
                </div>
              </div>
            );
          })()}
          {(state.overseasReturnOffers?.length ?? 0) > 0 && (
            <div className="bg-indigo-500/10 border border-indigo-400/45 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-indigo-200">
                  시즌 전 해외파 리턴 원소속 결정 ({state.overseasReturnOffers!.length}명)
                </span>
                <span className="text-[10px] text-indigo-300/90">미결정 시 개막과 함께 FA 방출</span>
              </div>
              {state.overseasReturnOffers!.map((offer) => {
                const p = offer.player;
                const cantPay = offer.signingBonus > 0 && userTeam.finances.cash < offer.signingBonus;
                return (
                  <div key={offer.id} className="bg-slate-950/75 border border-indigo-400/35 rounded-xl p-2.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectPlayer(p)}
                        className="font-bold text-slate-100 underline decoration-indigo-400/50 text-left"
                      >
                        [{p.position}] {p.name} ({p.age}세 · OVR {p.overall})
                      </button>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 font-bold shrink-0">
                        {offer.sourceLeague} {offer.source === 'posted' ? '포스팅 복귀' : '리턴'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-300 leading-snug">
                      원소속 복귀(10%↓): <b className="text-emerald-300">연 {offer.offerSalary}억 · {offer.contractYears}년</b>
                      {offer.signingBonus > 0 ? ` (계약금 ${offer.signingBonus}억)` : ' (계약금 없음)'}
                      <span className="text-slate-400"> · FA 방출 시 기준가 {offer.marketSalary}억</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={cantPay || !onRespondOverseasReturn}
                        onClick={() => onRespondOverseasReturn?.(offer.id, true)}
                        className={`py-1.5 rounded-lg font-bold text-[10px] ${
                          cantPay || !onRespondOverseasReturn
                            ? 'bg-slate-800 text-slate-500'
                            : 'bg-emerald-500 text-slate-950'
                        }`}
                      >
                        {cantPay ? `계약금 부족 (${offer.signingBonus}억)` : '원소속팀 복귀 영입'}
                      </button>
                      <button
                        type="button"
                        disabled={!onRespondOverseasReturn}
                        onClick={() => onRespondOverseasReturn?.(offer.id, false)}
                        className="py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                      >
                        보류권 포기 · FA 방출
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {state.faPool.length > 0 && (() => {
            const { candidates, rep } = getCuratedMarketHighlights(state, userTeam, 'fa');
            if (candidates.length === 0) return null;
            return (
              <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-300">
                    우리 구단 평판 맞춤 관심 후보 (평판 {rep.grade} · {candidates.length}명)
                  </span>
                  <span className="text-[9px] text-slate-400">평판 {rep.score}점 기준</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {candidates.map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => setInspectPlayer(cp)}
                      className="text-left bg-slate-950/80 border border-slate-800 hover:border-amber-400/50 rounded-lg px-2 py-1.5 transition"
                    >
                      <div className="text-[10px] font-bold text-slate-100 truncate">
                        [{cp.position}] {cp.name}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">
                        {cp.age}세 · OVR {displayScoutOverall(cp, scoutRating, scoutStyle)} · {cp.salary}억
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
          {state.faPool.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6 bg-slate-900 rounded-2xl border border-slate-800">
              현재 영입 가능한 FA 선수가 없습니다. (오프시즌에 갱신)
            </div>
          ) : (
            <>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-2 space-y-1.5">
                <div className="flex gap-1.5">
                  <input
                    value={faSearch}
                    onChange={(e) => setFaSearch(e.target.value)}
                    placeholder="FA 선수 이름 검색..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px]"
                  />
                  <select
                    value={faMinOvr}
                    onChange={(e) => setFaMinOvr(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[10px]"
                  >
                    <option value={0}>OVR 전체</option>
                    <option value={55}>OVR 55+</option>
                    <option value={60}>OVR 60+</option>
                    <option value={65}>OVR 65+</option>
                  </select>
                </div>
                <div className="flex gap-1 flex-wrap items-center">
                  {[
                    { id: 'all', l: '전체' },
                    { id: 'P', l: '투수' },
                    { id: 'C', l: '포수' },
                    { id: 'IF', l: '내야' },
                    { id: 'OF', l: '외야' },
                  ].map((pf) => (
                    <button
                      key={pf.id}
                      onClick={() => setFaPos(pf.id as typeof faPos)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        faPos === pf.id ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {pf.l}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setFaReturnOnly((v) => !v)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      faReturnOnly ? 'bg-indigo-500/25 border-indigo-400 text-indigo-200' : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    해외파 리턴 ({state.faPool.filter((x) => Boolean(x.overseasReturn)).length})
                  </button>
                </div>
                {renderNeedChips()}
                <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-slate-800/70">
                  <span className="text-[10px] text-amber-300 font-bold shrink-0">계약금 선지급(캡↓):</span>
                  {CAP_DIET_PRESETS.map((amt) => {
                    const pctLabel = amt === 0 ? '기본' : amt === 15 ? '-20%' : amt === 30 ? '-28%' : '-35%';
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setFaExtraBonus(amt)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          faExtraBonus === amt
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
              {(() => {
                const filteredFa = state.faPool
                  .filter((p) => matchPosFilter(p, faPos))
                  .filter((p) => matchesNeedFilter(p))
                  .filter((p) => !faReturnOnly || Boolean(p.overseasReturn))
                  .filter((p) => p.overall >= faMinOvr)
                  .filter((p) => !faSearch.trim() || p.name.includes(faSearch.trim()));
                const faFiltering = Boolean(faSearch.trim()) || faPos !== 'all' || faMinOvr > 0 || faReturnOnly || needFilter !== 'none';
                const visibleFa = faFiltering ? filteredFa : filteredFa.slice(0, faShowCount);
                return (
                  <>
                  {visibleFa.map((p) => {
              const aiBidder = p.aiBidTeamId ? teamById.get(p.aiBidTeamId) : undefined;
              const minBid = p.aiBidSalary ? Math.round((p.aiBidSalary + 0.4) * 10) / 10 : p.salary;
              const isOriginReturn = Boolean(p.overseasReturn && (p.loyaltyTeamId === userTeam.id || p.postedFromTeamId === userTeam.id));
              const loyalDiscount = isOriginReturn || (p.loyaltyTeamId === userTeam.id && p.personality.loyalty >= 65) ? 0.9 : 1;
              const pref = getPlayerTeamPreference(p, userTeam, state);
              const finalAsk = Math.round(minBid * loyalDiscount * pref.askMultiplier * 10) / 10;
              const bidYears = p.aiBidYears ?? 3;
              const baseBonus = calcSigningBonus(finalAsk, bidYears, false);
              const capDiet = calcCapDietTerms(finalAsk, bidYears, faExtraBonus);
              const bonus = Math.round((baseBonus + capDiet.extraBonus) * 10) / 10;
              const effAnnual = capDiet.reducedSalary;
              const faGrade = p.faGrade ?? calcFaGrade(p);
              const needsComp = Boolean(p.faPrevTeamId && p.faPrevTeamId !== userTeam.id && (faGrade === 'A' || faGrade === 'B'));
              const comp = needsComp ? calcFaCompAmounts(p.salary, faGrade) : { cashOnly: 0, cashWithPlayer: 0 };
              const cantAffordBonus = userTeam.finances.cash < bonus + comp.cashWithPlayer;
              const cantAffordCashOnly = userTeam.finances.cash < bonus + comp.cashOnly;
              const capAfter = calcPayrollAndTax(state, userTeam.id, effAnnual);
              const scoutOvr = displayScoutOverall(p, scoutRating, scoutStyle);
              return (
                <div
                  key={p.id}
                  className={`rounded-xl p-2.5 space-y-1.5 text-xs border ${
                    p.overseasReturn
                      ? 'bg-gradient-to-r from-indigo-500/15 to-slate-900 border-indigo-400/50'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" onClick={() => setInspectPlayer(p)} className="text-left flex-1 min-w-0">
                      <div className="font-bold flex items-center gap-1 flex-wrap">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800">{p.position}</span>
                        <span
                          className={`text-[9px] px-1 rounded font-bold ${
                            faGrade === 'A'
                              ? 'bg-rose-500/20 text-rose-300'
                              : faGrade === 'B'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {faGrade}등급
                        </span>
                        <span>{p.name} ({p.age}세)</span>
                        {p.overseasReturn && (
                          <span className="text-[9px] px-1 rounded bg-indigo-500/25 text-indigo-200 font-bold">
                            {p.overseasReturn} 리턴
                          </span>
                        )}
                        {p.overseasReturn && (
                          <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300">국내선수</span>
                        )}
                        {p.naturalizedDomestic && (
                          <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300">국내전환</span>
                        )}
                        {p.overall >= 68 && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">스타</span>}
                        {isOriginReturn ? (
                          <span className="text-[9px] px-1 rounded bg-emerald-500/25 text-emerald-200 font-bold">친정 10%↓</span>
                        ) : loyalDiscount < 1 ? (
                          <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300">원소속 10%↓</span>
                        ) : p.overseasReturn && p.loyaltyTeamId && p.loyaltyTeamId !== userTeam.id ? (
                          <span className="text-[9px] px-1 rounded bg-slate-800 text-slate-400">
                            원구단 {teamById.get(p.loyaltyTeamId)?.branding.shortName}
                          </span>
                        ) : null}
                        <span className={`text-[9px] px-1 rounded ${pref.level === '높음' ? 'bg-emerald-500/20 text-emerald-300' : pref.level === '보통' ? 'bg-slate-800 text-slate-300' : 'bg-rose-500/20 text-rose-300'}`}>
                          선호 {pref.level}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        스카우트 OVR <b className="text-slate-100">{scoutOvr}</b> · 유명 {p.fame ?? 30} · 연봉{' '}
                        <b className={capDiet.discountPct > 0 ? 'text-emerald-300' : 'text-slate-200'}>
                          {effAnnual}억
                        </b>
                        {capDiet.discountPct > 0 && (
                          <span className="text-emerald-300"> (캡-{capDiet.discountPct}%)</span>
                        )}{' '}
                        · <b className="text-amber-300">총 계약금 {bonus}억</b>
                        {aiBidder && (
                          <span className="text-rose-300"> · 경쟁: {aiBidder.branding.shortName} {p.aiBidSalary}억({p.aiBidYears}년)</span>
                        )}
                        {capAfter.overCap && (
                          <span className="text-amber-300">
                            {' '}· 영입시 {capAfter.bracketLabel}{capAfter.repeatMult > 1 ? ` ×${capAfter.repeatMult}` : ''} · 사치세 {capAfter.tax}억
                          </span>
                        )}
                      </div>
                      {needsComp && (
                        <div className="text-[10px] text-sky-300 mt-0.5">
                          원소속 보상: 보호외 1명+{comp.cashWithPlayer}억 또는 보상금만 {comp.cashOnly}억
                        </div>
                      )}
                    </button>
                    {!needsComp ? (
                      <button
                        disabled={cantAffordBonus}
                        onClick={() => onSignFA(p.id, finalAsk, bidYears, 'cash', faExtraBonus)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg font-bold text-[11px] ${
                          cantAffordBonus ? 'bg-slate-800 text-slate-500' : 'bg-sky-500 text-slate-950'
                        }`}
                      >
                        {cantAffordBonus ? '자금부족' : `연${effAnnual}억 입찰`}
                      </button>
                    ) : (
                      <div className="shrink-0 flex flex-col gap-1">
                        <button
                          disabled={cantAffordCashOnly}
                          onClick={() => onSignFA(p.id, finalAsk, bidYears, 'cash', faExtraBonus)}
                          className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${
                            cantAffordCashOnly ? 'bg-slate-800 text-slate-500' : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {cantAffordCashOnly ? '보상금부족' : `보상금+연${effAnnual}억`}
                        </button>
                        <button
                          disabled={cantAffordBonus}
                          onClick={() => onSignFA(p.id, finalAsk, bidYears, 'player', faExtraBonus)}
                          className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${
                            cantAffordBonus ? 'bg-slate-800 text-slate-500' : 'bg-sky-500 text-slate-950'
                          }`}
                        >
                          {cantAffordBonus ? '자금부족' : `보상선수+연${effAnnual}억`}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
                  {!faFiltering && filteredFa.length > faShowCount && (
                    <button
                      type="button"
                      onClick={() => setFaShowCount((c) => c + 15)}
                      className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300"
                    >
                      FA 더 보기 ({visibleFa.length} / {filteredFa.length}명)
                    </button>
                  )}
                  </>
                );
              })()}
            </>
          )}
        </section>
      )}

      {sub === 'foreign' && (
        <div className="space-y-3">
          {/* VIP Overseas Star Sealed Auction */}
          {state.vipOverseasAuction && (() => {
            const auc = state.vipOverseasAuction;
            const star = auc.player;
            const winnerTeam = auc.winnerTeamId ? teamById.get(auc.winnerTeamId) : undefined;
            const effectiveBid = Math.max(auc.minBid, Math.round(vipBid));
            const regFull = auc.kind === 'vip_foreign' && myRegForeign.length >= 3;
            const cantAfford = userTeam.finances.cash < effectiveBid;
            return (
              <section className="bg-gradient-to-r from-amber-500/15 via-slate-900 to-indigo-500/15 border border-amber-400/45 rounded-2xl p-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowVipAuction((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left"
                >
                  <h3 className="text-xs font-bold text-amber-300">
                    VIP 해외 특급 스타 입찰전 {auc.resolved ? '(종료)' : ''}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/35 font-bold shrink-0">
                    {showVipAuction ? '접기 ▲' : '펼쳐보기 ▼'}
                  </span>
                </button>
                {showVipAuction && (
                <>
                <button
                  type="button"
                  onClick={() => setInspectPlayer(star)}
                  className="w-full text-left bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">{star.position}</span>
                      <span className="text-slate-100">{star.name} ({star.age}세)</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200">{star.nationality}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      OVR <b className="text-amber-300">{star.overall}</b> · 잠재 {star.potential} · 연봉 {star.salary}억 · 경쟁 {auc.rivalCount}개 구단 · 최소 입찰 {auc.minBid}억
                    </div>
                  </div>
                  <span className="text-[10px] text-sky-300 shrink-0 font-bold">상세 ▸</span>
                </button>
                {auc.resolved ? (
                  <div className="text-[11px] bg-slate-950/70 border border-slate-800 rounded-xl px-2.5 py-2 text-slate-300">
                    입찰 종료 · 낙찰 구단: <b className={auc.winnerTeamId === userTeam.id ? 'text-emerald-300' : 'text-rose-300'}>
                      {winnerTeam?.branding.fullName ?? '타구단'}
                    </b> ({auc.winningBid}억)
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[0, 15, 35, 60].map((add) => {
                        const val = auc.minBid + add;
                        return (
                          <button
                            key={add}
                            type="button"
                            onClick={() => setVipBid(val)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                              effectiveBid === val
                                ? 'bg-amber-400 border-amber-300 text-slate-950'
                                : 'bg-slate-950 border-slate-800 text-slate-300'
                            }`}
                          >
                            {add === 0 ? `최소 ${val}억` : `${val}억`}
                          </button>
                        );
                      })}
                      <input
                        type="number"
                        min={auc.minBid}
                        max={500}
                        value={vipBid}
                        onChange={(e) => setVipBid(Number(e.target.value))}
                        className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-right font-bold"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={cantAfford || regFull}
                      onClick={() => onBidVipOverseas(effectiveBid)}
                      className={`w-full py-2 rounded-xl text-xs font-bold ${
                        cantAfford || regFull ? 'bg-slate-800 text-slate-500' : 'bg-amber-400 text-slate-950 active:scale-[0.99]'
                      }`}
                    >
                      {regFull
                        ? '일반 외인 슬롯(3/3) 만석'
                        : cantAfford
                        ? `자금 부족 (${effectiveBid}억 필요)`
                        : `${effectiveBid}억 비공개 입찰 제출 (패배시 미차감)`}
                    </button>
                  </div>
                )}
                </>
                )}
              </section>
            );
          })()}

          {/* International Amateur Direct Scout */}
          {(() => {
            const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
            const scoutedThisYear = state.intlScoutYear === targetYear;
            const signedThisYear = state.intlSignedYear === targetYear;
            const pool = state.intlAmateurPool ?? [];
            return (
              <section className="bg-slate-900 border border-cyan-500/35 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowIntlScout((v) => !v)}
                    className="text-left flex-1 min-w-0"
                  >
                    <h3 className="text-xs font-bold text-cyan-300">
                      국제 아마추어 직영 스카우트 {signedThisYear ? '(완료)' : ''} {showIntlScout ? '▲' : '▼'}
                    </h3>
                    <div className="text-[10px] text-slate-400 truncate">
                      해외 원석 3명 발굴 · 1명 2군 계약 (외인 슬롯 미차감)
                    </div>
                  </button>
                  {!scoutedThisYear && (() => {
                    const intlCost = getIntlScoutCost(state);
                    const discounted = intlCost < INTL_AMATEUR_SCOUT_COST;
                    return (
                    <button
                      type="button"
                      disabled={userTeam.finances.cash < intlCost}
                      onClick={onScoutIntlAmateurs}
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-bold ${
                        userTeam.finances.cash >= intlCost
                          ? 'bg-cyan-400 text-slate-950 active:scale-95'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      파견 ({intlCost}억{discounted ? ' · 네트워크 할인' : ''})
                    </button>
                    );
                  })()}
                </div>
                {showIntlScout && (signedThisYear ? (
                  <div className="text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-1.5">
                    올해 국제 아마추어 2군 직영 영입을 완료했습니다.
                  </div>
                ) : pool.length > 0 ? (
                  <div className="space-y-1.5">
                    {pool.map((p) => (
                      <div key={p.id} className="bg-slate-950/75 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2 text-xs">
                        <button type="button" onClick={() => setInspectPlayer(p)} className="text-left flex-1 min-w-0">
                          <div className="font-bold flex items-center gap-1 flex-wrap">
                            <span className="text-[10px] px-1 rounded bg-slate-800">{p.position}</span>
                            <span>{p.name} ({p.age}세 · {p.nationality})</span>
                            <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300">원석</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            OVR {p.overall} · 잠재 {displayScoutPotential(p, scoutRating)} · 계약금 없음 · 연 0.5억(4년)
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSignIntlAmateur(p.id)}
                          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-bold text-[10px]"
                        >
                          2군 영입
                        </button>
                      </div>
                    ))}
                  </div>
                ) : scoutedThisYear ? (
                  <div className="text-[10px] text-slate-400">발굴된 해외 유망주가 없습니다.</div>
                ) : null)}
              </section>
            );
          })()}

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-300">보유 외국인 ({myRegForeign.length}/3) · 아시아쿼터 ({myAsiaForeign.length}/1)</h3>
              <span className="text-[10px] text-slate-400">시즌 중 방출·교체 가능</span>
            </div>
            <div className="text-[10px] text-cyan-300/90 bg-cyan-500/10 border border-cyan-500/25 rounded-lg px-2 py-1">
              아시아쿼터 만석 시 <b>일반 외인 슬롯</b> 계약 가능 · KBO <b>5시즌</b> 시 국내전환 · 재계약 시 인상률 최대 <b>+{Math.round(FOREIGN_RENEWAL_MAX_RAISE_RATE * 100)}%</b> (상한 일반 {FOREIGN_MAX_SALARY}억 / 아시아 {ASIAN_QUOTA_MAX_SALARY}억)
            </div>
            {myForeign.length === 0 ? (
              <div className="text-[11px] text-slate-500">보유 중인 외국인·아시아쿼터 선수가 없습니다.</div>
            ) : (
              myForeign.map((p) => (
                <div key={p.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold flex items-center gap-1 flex-wrap">
                      <span>[{p.position}] {p.name} ({p.nationality})</span>
                      {p.isAsianQuota && <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300">아시아</span>}
                      <span className="text-[9px] px-1 rounded bg-emerald-500/15 text-emerald-300">
                        KBO {p.kboForeignSeasons ?? 0}/5년
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">OVR {p.overall} · {p.salary}억 · 잔여 {p.contractYears}년</div>
                  </div>
                  <button
                    onClick={() => onReleasePlayer(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-[10px] font-bold"
                  >
                    방출/교체
                  </button>
                </div>
              ))
            )}
          </section>

          {state.foreignPool.length > 0 && (() => {
            const { candidates, rep } = getCuratedMarketHighlights(state, userTeam, 'foreign');
            if (candidates.length === 0) return null;
            return (
              <div className="bg-slate-900 border border-cyan-500/30 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-cyan-300">
                    우리 구단 평판 맞춤 외인 추천 (평판 {rep.grade} · {candidates.length}명)
                  </span>
                  <span className="text-[9px] text-slate-400">평판 {rep.score}점 기준</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {candidates.map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => setInspectPlayer(cp)}
                      className="text-left bg-slate-950/80 border border-slate-800 hover:border-cyan-400/50 rounded-lg px-2 py-1.5 transition"
                    >
                      <div className="text-[10px] font-bold text-slate-100 truncate">
                        [{cp.position}] {cp.name}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">
                        {cp.nationality} · OVR {displayScoutOverall(cp, scoutRating, scoutStyle)} · {cp.salary}억
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold text-slate-300">영입 후보 ({state.foreignPool.length}명)</h3>
              <button
                type="button"
                onClick={() => setForeignSort((s) => (s === 'ovr' ? 'cheap' : 'ovr'))}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold"
              >
                정렬: {foreignSort === 'ovr' ? '능력치순' : '저연봉순'}
              </button>
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: '전체' },
                { id: 'reg', label: '일반 외인' },
                { id: 'asia', label: '아시아쿼터' },
                { id: 'P', label: '투수' },
                { id: 'B', label: '타자' },
              ].map((ff) => (
                <button
                  key={ff.id}
                  onClick={() => setForeignFilter(ff.id as typeof foreignFilter)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                    foreignFilter === ff.id ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {ff.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1 flex-wrap items-center">
              {[
                { id: 'all', label: '전체 등급', cls: 'bg-slate-800 border-slate-600 text-slate-200' },
                { id: 'budget', label: '가성비', cls: 'bg-emerald-500/20 border-emerald-400 text-emerald-300' },
                { id: 'standard', label: '주전급', cls: 'bg-sky-500/20 border-sky-400 text-sky-300' },
                { id: 'elite', label: '특급', cls: 'bg-amber-500/20 border-amber-400 text-amber-300' },
              ].map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setForeignTierFilter(tf.id as typeof foreignTierFilter)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    foreignTierFilter === tf.id ? tf.cls : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
            {renderNeedChips()}
            {(() => {
              const filteredForeign = state.foreignPool
                .filter((p) => {
                  if (foreignFilter === 'reg') return !p.isAsianQuota;
                  if (foreignFilter === 'asia') return Boolean(p.isAsianQuota);
                  if (foreignFilter === 'P') return p.isPitcher;
                  if (foreignFilter === 'B') return !p.isPitcher;
                  return true;
                })
                .filter((p) => {
                  if (foreignTierFilter === 'all') return true;
                  return (p.foreignTier ?? (p.salary < 6 ? 'budget' : p.salary >= 13 ? 'elite' : 'standard')) === foreignTierFilter;
                })
                .filter((p) => matchesNeedFilter(p))
                .sort((a, b) => (foreignSort === 'cheap' ? a.salary - b.salary : b.overall - a.overall));
              const fFiltering = foreignFilter !== 'all' || foreignTierFilter !== 'all' || needFilter !== 'none';
              const visibleForeign = fFiltering ? filteredForeign : filteredForeign.slice(0, foreignShowCount);
              return (
                <>
            {visibleForeign.map((p) => {
                const useRegSlotForAsia = Boolean(p.isAsianQuota && myAsiaForeign.length >= 1 && myRegForeign.length < 3);
                const slotFull = p.isAsianQuota ? (myAsiaForeign.length >= 1 && myRegForeign.length >= 3) : myRegForeign.length >= 3;
                const pref = getPlayerTeamPreference(p, userTeam, state);
                const maxCapSal = p.isAsianQuota ? ASIAN_QUOTA_MAX_SALARY + 0.5 : FOREIGN_MAX_SALARY + 0.5;
                const finalSal = Math.min(maxCapSal, Math.round(p.salary * pref.askMultiplier * 10) / 10);
                const bonus = calcSigningBonus(finalSal, 1, true);
                const cantAffordBonus = userTeam.finances.cash < bonus;
                const scoutOvr = displayScoutOverall(p, scoutRating, scoutStyle);
                const tier = p.foreignTier ?? (p.salary < 6 ? 'budget' : p.salary >= 13 ? 'elite' : 'standard');
                const tierBadge =
                  tier === 'budget'
                    ? { label: '가성비', cls: 'bg-emerald-500/20 text-emerald-300' }
                    : tier === 'elite'
                    ? { label: '특급', cls: 'bg-amber-500/20 text-amber-300' }
                    : { label: '주전급', cls: 'bg-sky-500/20 text-sky-300' };
                return (
                  <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs gap-2">
                    <button type="button" onClick={() => setInspectPlayer(p)} className="text-left flex-1 min-w-0">
                      <div className="font-bold flex items-center gap-1 flex-wrap">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">{p.position}</span>
                        <span>{p.name}</span>
                        <span className="text-slate-400 font-normal">({p.age}세·{p.nationality})</span>
                        {p.isAsianQuota && <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300">아시아쿼터</span>}
                        <span className={`text-[9px] px-1 rounded font-bold ${tierBadge.cls}`}>{tierBadge.label}</span>
                        {p.overall >= 68 && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">스타</span>}
                        <span className={`text-[9px] px-1 rounded ${pref.level === '높음' ? 'bg-emerald-500/20 text-emerald-300' : pref.level === '보통' ? 'bg-slate-800 text-slate-300' : 'bg-rose-500/20 text-rose-300'}`}>
                          선호 {pref.level}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        스카우트 OVR <b className="text-slate-100">{scoutOvr}</b> · 요구 연봉 <b className="text-emerald-300">{finalSal}억</b> · <b className="text-amber-300">계약금 {bonus}억</b>
                      </div>
                      {renderScoutBrief(p)}
                    </button>
                    <button
                      disabled={slotFull || cantAffordBonus}
                      onClick={() => onSignForeign(p.id, finalSal)}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold ${
                        slotFull || cantAffordBonus
                          ? 'bg-slate-800 text-slate-500'
                          : useRegSlotForAsia
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-emerald-500 text-slate-950'
                      }`}
                    >
                      {slotFull ? '한도초과' : cantAffordBonus ? '자금부족' : useRegSlotForAsia ? '일반외인 계약' : '계약'}
                    </button>
                  </div>
                );
              })}
            {!fFiltering && filteredForeign.length > foreignShowCount && (
              <button
                type="button"
                onClick={() => setForeignShowCount((c) => c + 15)}
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-cyan-300"
              >
                외국인 더 보기 ({visibleForeign.length} / {filteredForeign.length}명)
              </button>
            )}
                </>
              );
            })()}
          </section>
        </div>
      )}

      {sub === 'trade' && (() => {
        const pkgTeam = pkgAiTeamId ? teamById.get(pkgAiTeamId) : undefined;
        const aiModeForPkg = pkgTeam?.aiMode ?? 'balanced';
        const pkgMyPlayers = pkgMyIds
          .map((id) => myPlayers.find((p) => p.id === id))
          .filter((p): p is Player => Boolean(p));
        const pkgAiPlayers = pkgAiIds
          .map((id) => state.players.find((p) => p.id === id && p.teamId === pkgAiTeamId))
          .filter((p): p is Player => Boolean(p));
        const myTradablePicks = listTradableTeamPicks(state, userTeam.id);
        const aiTradablePicks = pkgAiTeamId ? listTradableTeamPicks(state, pkgAiTeamId) : [];
        const pkgMyPicks = pkgMyPickIds
          .map((id) => myTradablePicks.find((pk) => pk.id === id))
          .filter((pk): pk is DraftPickAsset => Boolean(pk));
        const pkgAiPicks = pkgAiPickIds
          .map((id) => aiTradablePicks.find((pk) => pk.id === id))
          .filter((pk): pk is DraftPickAsset => Boolean(pk));

        const pickShortLabel = (pk: DraftPickAsset) => {
          const orig = teamById.get(pk.originalTeamId)?.branding.shortName ?? '';
          return `${pk.year} ${pk.round}R(${orig})`;
        };
        const toggleMyPick = (pickId: string) => {
          setPkgMyPickIds((prev) =>
            prev.includes(pickId) ? prev.filter((id) => id !== pickId) : prev.length < 2 ? [...prev, pickId] : prev,
          );
        };
        const toggleAiPick = (pickId: string) => {
          setPkgAiPickIds((prev) =>
            prev.includes(pickId) ? prev.filter((id) => id !== pickId) : prev.length < 2 ? [...prev, pickId] : prev,
          );
        };

        const maxCashOffer = Math.min(80, Math.floor(Math.max(0, userTeam.finances.cash)));
        const clampedCash = Math.min(pkgCashOffer, maxCashOffer);
        const maxAiCashAvail = pkgTeam ? Math.min(80, Math.floor(Math.max(0, pkgTeam.finances.cash - 10))) : 0;
        const clampedAiCash = Math.min(pkgAiCashOffer, maxAiCashAvail);
        const pkgEval = evaluateTradePackage(
          pkgMyPlayers,
          pkgAiPlayers,
          pkgTeam,
          clampedCash,
          state.players,
          clampedAiCash,
          pkgMyPicks,
          pkgAiPicks,
          state,
        );
        const cashValBonus = pkgEval.cashBonus;
        const totalMyPkgVal = pkgEval.totalMyVal;
        const aiReqVal = pkgEval.aiReqVal;
        const ratio = pkgEval.ratio;
        const pkgAccepted = pkgEval.accepted;

        const handleAutoFill = () => {
          if ((pkgAiPlayers.length === 0 && pkgAiPicks.length === 0 && clampedAiCash <= 0) || !pkgAiTeamId) return;
          const remainingSlots = 3 - pkgMyPlayers.length;
          if (remainingSlots <= 0) return;
          if (pkgEval.accepted) return;
          const cands = myPlayers
            .filter((p) => !p.favorite && !pkgMyIds.includes(p.id) && (p.overall >= 45 || p.potential >= 65))
            .map((p) => ({ p, val: calcTradeValue(p, aiModeForPkg) }))
            .sort((a, b) => b.val - a.val);
          const picked: Player[] = [];
          while (picked.length < remainingSlots) {
            const avail = cands.filter((c) => !picked.some((x) => x.id === c.p.id));
            if (avail.length === 0) break;
            const curEval = evaluateTradePackage(
              [...pkgMyPlayers, ...picked],
              pkgAiPlayers,
              pkgTeam,
              clampedCash,
              state.players,
              clampedAiCash,
              pkgMyPicks,
              pkgAiPicks,
              state,
            );
            if (curEval.accepted) break;
            const finishing = [...avail]
              .reverse()
              .find((c) =>
                evaluateTradePackage(
                  [...pkgMyPlayers, ...picked, c.p],
                  pkgAiPlayers,
                  pkgTeam,
                  clampedCash,
                  state.players,
                  clampedAiCash,
                  pkgMyPicks,
                  pkgAiPicks,
                  state,
                ).accepted,
              );
            if (finishing) {
              picked.push(finishing.p);
              break;
            }
            const best = avail[0];
            const nextEval = evaluateTradePackage(
              [...pkgMyPlayers, ...picked, best.p],
              pkgAiPlayers,
              pkgTeam,
              clampedCash,
              state.players,
              clampedAiCash,
              pkgMyPicks,
              pkgAiPicks,
              state,
            );
            if (nextEval.totalMyVal <= curEval.totalMyVal && !nextEval.accepted) break;
            picked.push(best.p);
          }
          if (picked.length > 0) {
            setPkgMyIds((prev) => [...prev, ...picked.map((p) => p.id)].slice(0, 3));
          }
        };

        const availMyAdd = myPlayers.filter((p) => !pkgMyIds.includes(p.id));
        const selectedAddId = availMyAdd.some((p) => p.id === addMyId) ? addMyId : availMyAdd[0]?.id ?? '';
        const primaryLeft = pkgMyPlayers[0] ?? mySel;
        const pkgShortTermPenalty = Math.round(pkgMyPlayers.reduce((sum, p) => sum + calcShortTermTradePenalty(p, state.year), 0) * 10) / 10;

        return (
        <div className="space-y-3">
          {tradeLocked ? (
            <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center">
              7월 말 트레이드 마감 — 포스트시즌 종료 후 스토브리그에서 트레이드가 재개됩니다.
            </div>
          ) : (
            <>
              {/* 3:3 Package Builder */}
              <section className="bg-slate-900 border border-slate-700/80 rounded-2xl p-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-100">다대다 패키지 트레이드 (최대 3:3 · 지명권 · 현금)</div>
                    <div className="text-[10px] text-slate-400">선수 클릭 시 능력치·상세 정보 확인</div>
                  </div>
                  {(pkgMyIds.length > 0 ||
                    pkgAiIds.length > 0 ||
                    pkgMyPickIds.length > 0 ||
                    pkgAiPickIds.length > 0 ||
                    pkgCashOffer > 0 ||
                    pkgAiCashOffer > 0 ||
                    Boolean(pkgAiTeamId)) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPkgMyIds([]);
                        setPkgAiIds([]);
                        setPkgMyPickIds([]);
                        setPkgAiPickIds([]);
                        setPkgAiTeamId(null);
                        setPkgCashOffer(0);
                        setPkgAiCashOffer(0);
                      }}
                      className="shrink-0 text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                    >
                      초기화
                    </button>
                  )}
                </div>
                {pkgShortTermPenalty > 0 && (
                  <div className="text-[10px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2 py-1.5">
                    ⚠️ 단기 트레이드 위약금 발생: 영입 직후 이적으로 <b>-{pkgShortTermPenalty}억</b> (팀 케미 -4 · 팬심 -3)
                  </div>
                )}

                {/* My package */}
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-rose-300">
                      내 패키지 (선수 {pkgMyPlayers.length}/3 · 지명권 {pkgMyPicks.length}/2)
                    </span>
                    <span className="text-slate-400">
                      총 가치 <b className="text-emerald-300">{totalMyPkgVal}</b>
                      {pkgEval.myPickVal > 0 && <span className="text-amber-300"> (권+{pkgEval.myPickVal})</span>}
                      {clampedCash > 0 && <span className="text-amber-300"> (현+{cashValBonus})</span>}
                    </span>
                  </div>
                  {(pkgMyPlayers.length > 0 || pkgMyPicks.length > 0) && (
                    <div className="flex flex-wrap gap-1">
                      {pkgMyPlayers.map((p) => {
                        const bd = pkgEval.myBreakdown.find((b) => b.playerId === p.id);
                        const label =
                          bd && bd.weighted < bd.raw
                            ? `${bd.raw}→${bd.weighted}`
                            : `${bd?.weighted ?? calcTradeValue(p, aiModeForPkg)}`;
                        return (
                          <div
                            key={p.id}
                            className="text-[10px] rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-200 flex items-center overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => setInspectPlayer(p)}
                              className="pl-2 pr-1.5 py-0.5 hover:bg-rose-500/20 transition"
                            >
                              [{p.position}] {p.name} {p.onTradeBlock ? '[블록] ' : ''}({p.age}세 · OVR {p.overall} · 잠{displayScoutPotential(p, scoutRating)} · {label})
                            </button>
                            <button
                              type="button"
                              aria-label={`${p.name} 제외`}
                              onClick={() => setPkgMyIds((prev) => prev.filter((id) => id !== p.id))}
                              className="pr-2 pl-1 py-0.5 border-l border-rose-400/30 hover:bg-rose-500/30 transition font-bold"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                      {pkgMyPicks.map((pk) => {
                        const val = calcDraftPickValue(pk, state, aiModeForPkg);
                        return (
                          <button
                            key={pk.id}
                            type="button"
                            onClick={() => toggleMyPick(pk.id)}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 font-semibold"
                          >
                            🎟️ {pickShortLabel(pk)} · 가치 {val} ×
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {pkgMyPlayers.length < 3 && availMyAdd.length > 0 && (
                    <div className="flex gap-1.5">
                      <select
                        value={selectedAddId}
                        onChange={(e) => setAddMyId(e.target.value)}
                        className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px]"
                      >
                        {availMyAdd.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.onTradeBlock ? '[블록] ' : ''}[{p.position}] {p.name} ({p.age}세 · OVR {p.overall} · 잠{displayScoutPotential(p, scoutRating)} · 가치 {calcTradeValue(p, aiModeForPkg)})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!selectedAddId}
                        onClick={() => {
                          const target = availMyAdd.find((p) => p.id === selectedAddId);
                          if (target) setInspectPlayer(target);
                        }}
                        className="shrink-0 px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] border border-slate-700 disabled:opacity-40"
                      >
                        정보
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedAddId && !pkgMyIds.includes(selectedAddId)) {
                            setPkgMyIds((prev) => [...prev, selectedAddId].slice(0, 3));
                          }
                        }}
                        className="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-[10px]"
                      >
                        + 추가
                      </button>
                    </div>
                  )}
                  {/* My Draft Pick Cards */}
                  {myTradablePicks.length > 0 && (
                    <div className="pt-1 border-t border-slate-800/80 space-y-1">
                      <div className="text-[10px] text-amber-300 font-semibold">내 신인 드래프트 지명권 추가 (최대 2장)</div>
                      <div className="flex gap-1 overflow-x-auto no-scrollbar pb-0.5">
                        {myTradablePicks.map((pk) => {
                          const selected = pkgMyPickIds.includes(pk.id);
                          const disabled = !selected && pkgMyPickIds.length >= 2;
                          const val = calcDraftPickValue(pk, state, aiModeForPkg);
                          return (
                            <button
                              key={pk.id}
                              type="button"
                              disabled={disabled}
                              onClick={() => toggleMyPick(pk.id)}
                              className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                selected
                                  ? 'bg-amber-400 border-amber-300 text-slate-950'
                                  : disabled
                                  ? 'bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed'
                                  : 'bg-slate-900 border-slate-700 text-amber-200 hover:border-amber-400/60'
                              }`}
                            >
                              🎟️ {pickShortLabel(pk)} <span className={selected ? 'text-slate-800' : 'text-slate-400'}>{val}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {/* Cash sweetener presets */}
                  <div className="pt-1 border-t border-slate-800/80 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-amber-300 font-semibold">현금 추가 (보유 {formatCash(userTeam.finances.cash, 1)})</span>
                      <span className="text-slate-400">{clampedCash > 0 ? `+${clampedCash}억 (가치 +${cashValBonus})` : '미포함'}</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {[0, 10, 25, 50, 80].map((amt) => {
                        const affordable = amt <= maxCashOffer;
                        const active = clampedCash === amt;
                        return (
                          <button
                            key={amt}
                            type="button"
                            disabled={!affordable}
                            onClick={() => {
                              setPkgCashOffer(amt);
                              if (amt > 0) setPkgAiCashOffer(0);
                            }}
                            className={`py-1 rounded-lg text-[10px] font-bold border transition ${
                              active
                                ? 'bg-amber-400 border-amber-300 text-slate-950'
                                : affordable
                                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400/50'
                                : 'bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed'
                            }`}
                          >
                            {amt === 0 ? '0억' : `+${amt}억`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Opponent package */}
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-sky-300">
                      상대 패키지 (선수 {pkgAiPlayers.length}/3 · 지명권 {pkgAiPicks.length}/2){pkgTeam ? ` · ${pkgTeam.branding.shortName}` : ''}
                    </span>
                    <span className="text-slate-400">
                      요구가치 <b className="text-amber-300">{aiReqVal}</b>
                      {pkgEval.aiPickVal > 0 && <span className="text-sky-300"> (권+{pkgEval.aiPickVal})</span>}
                      {clampedAiCash > 0 && <span className="text-emerald-300"> (현+{pkgEval.aiCashVal})</span>}
                    </span>
                  </div>
                  {!pkgAiTeamId && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          setPkgAiTeamId(e.target.value);
                          setTargetTeamId(e.target.value);
                          setPkgAiCashOffer(0);
                          setPkgAiPickIds([]);
                        }
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px]"
                    >
                      <option value="">상대 구단 선택 (지명권 · 현금 트레이드)...</option>
                      {state.teams
                        .filter((t) => !t.isUser)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.branding.fullName} (자금 {formatCash(t.finances.cash, 0, true)})
                          </option>
                        ))}
                    </select>
                  )}
                  {pkgAiPlayers.length === 0 && pkgAiPicks.length === 0 ? (
                    <div className="text-[10px] text-slate-500">아래 목록에서 <b>+ 담기</b>하거나 지명권/현금을 요구해 트레이드할 수 있습니다.</div>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {pkgAiPlayers.map((p) => {
                        const rawVal = calcTradeValue(p, aiModeForPkg);
                        const bd = pkgEval.aiBreakdown.find((b) => b.playerId === p.id);
                        const dispVal = bd?.weighted ?? (p.onTradeBlock ? Math.max(1, Math.round(rawVal * 0.85)) : rawVal);
                        return (
                          <div
                            key={p.id}
                            className="text-[10px] rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-200 flex items-center overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => setInspectPlayer(p)}
                              className="pl-2 pr-1.5 py-0.5 hover:bg-sky-500/20 transition"
                            >
                              [{p.position}] {p.name} (OVR {p.overall} · {dispVal < rawVal ? `${rawVal}→${dispVal}` : dispVal})
                            </button>
                            <button
                              type="button"
                              aria-label={`${p.name} 제외`}
                              onClick={() => toggleAiPkg(p)}
                              className="pr-2 pl-1 py-0.5 border-l border-sky-400/30 hover:bg-sky-500/30 transition font-bold"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                      {pkgAiPicks.map((pk) => {
                        const val = calcDraftPickValue(pk, state, aiModeForPkg);
                        return (
                          <button
                            key={pk.id}
                            type="button"
                            onClick={() => toggleAiPick(pk.id)}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 border border-amber-400/50 text-amber-200 font-semibold"
                          >
                            🎟️ {pickShortLabel(pk)} · 가치 {val} ×
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {pkgTeam && aiTradablePicks.length > 0 && (
                    <div className="pt-1 border-t border-slate-800/80 space-y-1">
                      <div className="text-[10px] text-sky-300 font-semibold">
                        상대 드래프트 지명권 요구 (최대 2장)
                      </div>
                      <div className="flex gap-1 overflow-x-auto no-scrollbar pb-0.5">
                        {aiTradablePicks.map((pk) => {
                          const selected = pkgAiPickIds.includes(pk.id);
                          const disabled = !selected && pkgAiPickIds.length >= 2;
                          const val = calcDraftPickValue(pk, state, aiModeForPkg);
                          return (
                            <button
                              key={pk.id}
                              type="button"
                              disabled={disabled}
                              onClick={() => toggleAiPick(pk.id)}
                              className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                selected
                                  ? 'bg-sky-400 border-sky-300 text-slate-950'
                                  : disabled
                                  ? 'bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed'
                                  : 'bg-slate-900 border-slate-700 text-sky-200 hover:border-sky-400/60'
                              }`}
                            >
                              🎟️ {pickShortLabel(pk)} <span className={selected ? 'text-slate-800' : 'text-slate-400'}>{val}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {pkgTeam && (
                    <div className="pt-1 border-t border-slate-800/80 space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-emerald-300 font-semibold">상대 현금 요구 (가용 {pkgEval.maxAiCash}억)</span>
                        <span className="text-slate-400">{clampedAiCash > 0 ? `+${clampedAiCash}억 수령 (요구 +${pkgEval.aiCashVal})` : '미포함'}</span>
                      </div>
                      <div className="grid grid-cols-6 gap-1">
                        {[0, 5, 10, 25, 50, 80].map((amt) => {
                          const affordable = amt <= pkgEval.maxAiCash;
                          const active = clampedAiCash === amt;
                          return (
                            <button
                              key={amt}
                              type="button"
                              disabled={!affordable}
                              onClick={() => {
                                setPkgAiCashOffer(amt);
                                if (amt > 0) setPkgCashOffer(0);
                              }}
                              className={`py-1 rounded-lg text-[10px] font-bold border transition ${
                                active
                                  ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                                  : affordable
                                  ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-emerald-400/50'
                                  : 'bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed'
                              }`}
                            >
                              {amt === 0 ? '0억' : `${amt}억`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Value Gauge Bar */}
                {(pkgAiPlayers.length > 0 || pkgAiPicks.length > 0 || clampedAiCash > 0) && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={pkgAccepted ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                        {pkgAccepted ? '성사 가능 (가치 충족!)' : (pkgEval.rejectReason ?? '가치 부족')}
                      </span>
                      <span className="text-slate-400">{ratio}%</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${pkgAccepted ? 'bg-emerald-400' : 'bg-amber-400'}`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={pkgAccepted || pkgMyPlayers.length >= 3}
                        onClick={handleAutoFill}
                        className="py-2 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold text-[11px] disabled:opacity-40"
                      >
                        AI 자동 맞추기
                      </button>
                      <button
                        type="button"
                        disabled={!pkgAccepted}
                        onClick={() => {
                          if (pkgAiTeamId && pkgAccepted) {
                            onMultiTrade(
                              pkgMyIds,
                              pkgAiTeamId,
                              pkgAiIds,
                              clampedCash > 0 ? clampedCash : undefined,
                              clampedAiCash > 0 ? clampedAiCash : undefined,
                              pkgMyPickIds,
                              pkgAiPickIds,
                            );
                            setPkgMyIds([]);
                            setPkgAiIds([]);
                            setPkgMyPickIds([]);
                            setPkgAiPickIds([]);
                            setPkgAiTeamId(null);
                            setPkgCashOffer(0);
                            setPkgAiCashOffer(0);
                          }
                        }}
                        className={`py-2 rounded-xl font-bold text-[11px] ${
                          pkgAccepted ? 'bg-emerald-500 text-slate-950 active:scale-[0.99]' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {pkgAiPlayers.length === 0 && pkgAiPicks.length === 0 && clampedAiCash > 0
                          ? `현금 매각 (+${clampedAiCash}억)`
                          : pkgAiPicks.length > 0 && pkgAiPlayers.length === 0
                          ? `지명권 트레이드 제안`
                          : clampedAiCash > 0
                          ? `트레이드 (+${clampedAiCash}억 수령)`
                          : clampedCash > 0
                          ? `트레이드 (+${clampedCash}억)`
                          : '패키지 트레이드 제안'}
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Filters */}
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2 text-xs">
                <label className="text-[11px] text-slate-400 block">상대 구단 · 조건 검색</label>
                <select
                  value={effectiveTargetTeamId}
                  disabled={Boolean(pkgAiTeamId)}
                  onChange={(e) => setTargetTeamId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs disabled:opacity-70"
                >
                  <option value="ALL">전체 타구단 검색 ({targetPlayers.length}명)</option>
                  {state.teams
                    .filter((t) => !t.isUser)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.branding.fullName} ({t.aiMode})
                      </option>
                    ))}
                </select>
                {pkgAiTeamId && (
                  <div className="text-[10px] text-sky-300">
                    ※ 현재 {pkgTeam?.branding.shortName} 선수만 패키지에 추가할 수 있습니다. (초기화 시 전체 검색 가능)
                  </div>
                )}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <input
                    value={trSearch}
                    onChange={(e) => setTrSearch(e.target.value)}
                    placeholder="이름 검색..."
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px]"
                  />
                  <select
                    value={trMinOvr}
                    onChange={(e) => setTrMinOvr(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px]"
                  >
                    <option value={0}>OVR 전체</option>
                    <option value={50}>OVR 50+</option>
                    <option value={55}>OVR 55+</option>
                    <option value={60}>OVR 60+</option>
                    <option value={65}>OVR 65+</option>
                  </select>
                  <select
                    value={trMaxAge}
                    onChange={(e) => setTrMaxAge(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px]"
                  >
                    <option value={99}>나이 전체</option>
                    <option value={25}>25세 이하</option>
                    <option value={28}>28세 이하</option>
                    <option value={32}>32세 이하</option>
                  </select>
                </div>
                <div className="flex gap-1 flex-wrap items-center">
                  {[
                    { id: 'all', l: '전체' },
                    { id: 'P', l: '투수' },
                    { id: 'C', l: '포수' },
                    { id: 'IF', l: '내야' },
                    { id: 'OF', l: '외야' },
                  ].map((pf) => (
                    <button
                      key={pf.id}
                      onClick={() => setTrPos(pf.id as typeof trPos)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        trPos === pf.id ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {pf.l}
                    </button>
                  ))}
                  {renderNeedChips()}
                </div>
              </section>

              <section className="space-y-1.5">
                {targetPlayers.slice(0, 25).map((aiP) => {
                  const aiOwner = teamById.get(aiP.teamId ?? '');
                  const aiRawVal = calcTradeValue(aiP, aiOwner?.aiMode ?? 'balanced');
                  const aiVal = aiP.onTradeBlock ? Math.max(1, Math.round(aiRawVal * 0.85)) : aiRawVal;
                  const untouchableReason = getTradeUntouchableReason(aiP, aiOwner, state.players);
                  const isExpiring = aiP.contractYears <= 1;
                  const isUnhappy = Boolean(aiP.tradeRequested || aiP.morale < 52);
                  const inPkg = pkgAiIds.includes(aiP.id);
                  const pkgFull = !inPkg && pkgAiTeamId === aiP.teamId && pkgAiIds.length >= 3;
                  return (
                    <div
                      key={aiP.id}
                      className={`bg-slate-900 border rounded-xl p-2.5 flex items-center justify-between text-xs gap-2 ${
                        inPkg ? 'border-sky-400/60 bg-sky-500/5' : untouchableReason ? 'border-rose-500/30 opacity-85' : 'border-slate-800'
                      }`}
                    >
                      <button type="button" onClick={() => setInspectPlayer(aiP)} className="text-left flex-1 min-w-0">
                        <div className="font-bold truncate">
                          <span className="text-[10px] text-sky-300 mr-1">{aiOwner?.branding.shortName}</span>
                          [{aiP.position}] {aiP.name} ({aiP.age}세)
                          {aiP.onTradeBlock && <span className="ml-1 text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">블록 -15%</span>}
                          {aiP.onTradeBlock && isExpiring && <span className="ml-1 text-[9px] px-1 rounded bg-slate-800 text-slate-300">계약1년</span>}
                          {aiP.onTradeBlock && isUnhappy && <span className="ml-1 text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">불만</span>}
                          {untouchableReason && (
                            <span className="ml-1 text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">🔒 핵심</span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          OVR {aiP.overall} · {aiP.salary}억 · 가치{' '}
                          <b className={aiP.onTradeBlock ? 'text-emerald-300' : 'text-amber-300'}>{aiVal}</b>
                          {aiP.onTradeBlock && <span className="text-slate-500 line-through ml-0.5">{aiRawVal}</span>}
                          {untouchableReason && <span className="text-rose-300"> · {untouchableReason}</span>}
                        </div>
                        {renderScoutBrief(aiP)}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        {primaryLeft && (
                          <button
                            onClick={() =>
                              setComparePair({
                                left: primaryLeft,
                                right: aiP,
                                rightTeamName: aiOwner?.branding.shortName ?? '상대팀',
                                aiMode: aiOwner?.aiMode ?? 'balanced',
                              })
                            }
                            className="px-2 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold"
                          >
                            비교
                          </button>
                        )}
                        <button
                          disabled={pkgFull || Boolean(untouchableReason)}
                          onClick={() => toggleAiPkg(aiP)}
                          className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold ${
                            inPkg
                              ? 'bg-sky-500 text-slate-950'
                              : pkgFull || untouchableReason
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-emerald-500 text-slate-950'
                          }`}
                        >
                          {inPkg ? '담김' : untouchableReason ? '핵심불가' : '+ 담기'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </section>
            </>
          )}
        </div>
        );
      })()}

      {inspectPlayer && (() => {
        const liveInspect =
          state.players.find((x) => x.id === inspectPlayer.id) ??
          state.faPool.find((x) => x.id === inspectPlayer.id) ??
          state.draftPool.find((x) => x.id === inspectPlayer.id) ??
          state.foreignPool.find((x) => x.id === inspectPlayer.id) ??
          inspectPlayer;
        const isOppPlayer = Boolean(liveInspect.teamId && liveInspect.teamId !== userTeam.id);
        const oppOwner = liveInspect.teamId ? teamById.get(liveInspect.teamId) : undefined;
        const untouchReason = isOppPlayer ? getTradeUntouchableReason(liveInspect, oppOwner, state.players) : null;
        const inOppPkg = pkgAiIds.includes(liveInspect.id);
        const oppPkgFull = !inOppPkg && pkgAiTeamId === liveInspect.teamId && pkgAiIds.length >= 3;
        return (
          <PlayerModal
            player={liveInspect}
            teamName={
              liveInspect.teamId
                ? oppOwner?.branding.fullName ?? '소속 미정'
                : state.faPool.some((x) => x.id === liveInspect.id)
                ? 'FA 시장'
                : state.draftPool.some((x) => x.id === liveInspect.id)
                ? '신인 드래프트'
                : '외국인 후보'
            }
            primaryColor={liveInspect.teamId ? oppOwner?.branding.primaryColor : undefined}
            secondaryColor={liveInspect.teamId ? oppOwner?.branding.secondaryColor : undefined}
            userRegionId={userTeam.regionId}
            isUserPlayer={liveInspect.teamId === userTeam.id}
            scoutRating={scoutRating}
            scoutStyle={scoutStyle}
            isForcedStarter={userTeam.forcedStarterIds?.includes(liveInspect.id)}
            teamCash={userTeam.finances.cash}
            onClose={() => setInspectPlayer(null)}
            onToggleTradeBlock={liveInspect.teamId === userTeam.id ? onToggleTradeBlock : undefined}
            onReleasePlayer={liveInspect.teamId === userTeam.id ? onReleasePlayer : undefined}
            onEmergencyRehab={liveInspect.teamId === userTeam.id ? onEmergencyRehab : undefined}
            onChangePrimaryPosition={liveInspect.teamId === userTeam.id ? onChangePrimaryPosition : undefined}
            onGoTrade={onGoTradePlayer}
            options={state.options}
            proUnlocked={proUnlocked}
            onOpenProStore={onOpenProStore}
            onEditPlayerRatings={onEditPlayerRatings}
            tradeTargetAction={
              isOppPlayer && !tradeLocked
                ? {
                    inPackage: inOppPkg,
                    disabled: oppPkgFull || Boolean(untouchReason),
                    disabledReason: untouchReason ? `핵심 선수 (${untouchReason})` : '상대 패키지 정원(3명) 초과',
                    onToggle: () => {
                      setSub('trade');
                      toggleAiPkg(liveInspect);
                    },
                  }
                : undefined
            }
          />
        );
      })()}
    </div>
  );
};
