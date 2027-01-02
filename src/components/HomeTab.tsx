import React, { useState } from 'react';
import { BatterPosition, GameLogSummary, GameState, LiveMatchTactic, Player, Team } from '../types/game';
import { PlayerRatingPatch, formatCash, getClubReputation, getEffectiveScoutRating, getOwnerMissionProgress, getSeasonQuestProgress, getStandings, getTeamStarter } from '../sim/engine';
import { REGIONS } from '../data/world';
import {
  Play,
  FastForward,
  Trophy,
  Heart,
  Wallet,
  Building2,
  Calendar,
  Newspaper,
  ShieldCheck,
  AlertTriangle,
  ClipboardList,
  UserMinus,
  HelpCircle,
  CheckCircle2,
  Circle,
  Radio,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { BoxScoreModal } from './BoxScoreModal';
import { PlayerModal } from './PlayerModal';
import { EmblemVector, TeamLogo, TeamUniform } from './TeamVisuals';

const LIVE_TACTIC_OPTIONS: { id: LiveMatchTactic; label: string; desc: string; activeCls: string }[] = [
  { id: 'default', label: '기본', desc: '기존 전략', activeCls: 'bg-emerald-500 text-slate-950 border-emerald-400' },
  { id: 'allOut', label: '🔥 총력전', desc: '투·타 +1.4 / 불펜 피로↑', activeCls: 'bg-rose-500 text-white border-rose-400' },
  { id: 'power', label: '💣 강공', desc: '장타·홈런 노림수', activeCls: 'bg-amber-400 text-slate-950 border-amber-300' },
  { id: 'smallball', label: '⚡ 스몰볼', desc: '도루·진루타 적극', activeCls: 'bg-sky-400 text-slate-950 border-sky-300' },
];

interface Props {
  state: GameState;
  userTeam: Team;
  onSimDays: (days: number) => void;
  onPlayLiveDay: (tactic: LiveMatchTactic) => void;
  onAdvancePostseason: () => void;
  onPlayPostseasonGame: (tactic: LiveMatchTactic) => void;
  onAdvanceOffseasonMonth: () => void;
  onStartNextSeason: () => void;
  onGoTab: (tab: 'home' | 'manage' | 'roster' | 'market' | 'records') => void;
  onAutoFixRoster: () => void;
  onRespondCoachPoach: (offerId: string, retain: boolean) => void;
  onRespondCoachDemand: (demandId: string, accept: boolean) => void;
  onRespondContractDemand: (demandId: string, action: 'accept' | 'negotiate' | 'reject') => void;
  onRespondRetiredCoach: (offerId: string, hire: boolean) => void;
  onRespondPlayerDemand: (demandId: string, action: 'tradeBlock' | 'promisePlay' | 'persuade') => void;
  onRespondPosting: (reqId: string, approve: boolean) => void;
  onRetireNumber: (candId: string, customNumber?: number) => void;
  onDismissHof: (candId: string) => void;
  onResolveFaComp: (offerId: string, pickedPlayerId: string | null) => void;
  onRespondOverseasReturn?: (offerId: string, accept: boolean) => void;
  onGoTradePlayer?: (playerId: string) => void;
  onEmergencyRehab?: (playerId: string) => void;
  onChangePrimaryPosition?: (playerId: string, pos: BatterPosition) => void;
  onOpenOnboarding: () => void;
  onDismissQuickstart: () => void;
  onReplayLog: (log: GameLogSummary) => void;
  proUnlocked?: boolean;
  onOpenProStore?: () => void;
  onEditPlayerRatings?: (playerId: string, patch: PlayerRatingPatch) => void;
  metaAp?: number;
  onClaimSeasonQuest?: (questId: string) => void;
  onOpenQuestHub?: () => void;
}

export const HomeTab: React.FC<Props> = ({
  state,
  userTeam,
  onSimDays,
  onPlayLiveDay,
  onAdvancePostseason,
  onPlayPostseasonGame,
  onAdvanceOffseasonMonth,
  onStartNextSeason,
  onGoTab,
  onAutoFixRoster,
  onRespondCoachPoach,
  onRespondCoachDemand,
  onRespondContractDemand,
  onRespondRetiredCoach,
  onRespondPlayerDemand,
  onRespondPosting,
  onRetireNumber,
  onDismissHof,
  onResolveFaComp,
  onRespondOverseasReturn,
  onGoTradePlayer,
  onEmergencyRehab,
  onChangePrimaryPosition,
  onOpenOnboarding,
  onDismissQuickstart,
  onReplayLog,
  proUnlocked,
  onOpenProStore,
  onEditPlayerRatings,
  metaAp = 0,
  onClaimSeasonQuest,
  onOpenQuestHub,
}) => {
  const standings = getStandings(state.teams);
  const rank = standings.findIndex((t) => t.id === userTeam.id) + 1;
  const gamesPlayed = userTeam.record.wins + userTeam.record.losses + userTeam.record.draws;
  const pct =
    userTeam.record.wins + userTeam.record.losses > 0
      ? (userTeam.record.wins / (userTeam.record.wins + userTeam.record.losses)).toFixed(3)
      : '.000';
  const stadiumName = userTeam.stadiumDeal ? userTeam.stadiumDeal.stadiumFullName : userTeam.stadiumBaseName;
  const teamById = new Map(state.teams.map((t) => [t.id, t]));
  const [selectedLog, setSelectedLog] = useState<GameLogSummary | null>(null);
  const [inspectPlayer, setInspectPlayer] = useState<Player | null>(null);
  const [jerseyVariant, setJerseyVariant] = useState<'home' | 'away'>('home');
  const [hofNums, setHofNums] = useState<Record<string, string>>({});
  const [liveTactic, setLiveTactic] = useState<LiveMatchTactic>('default');
  const [showUrgent, setShowUrgent] = useState(true);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [feedTab, setFeedTab] = useState<'logs' | 'standings' | 'media' | 'news'>('logs');
  const firstCount = state.players.filter((p) => p.teamId === userTeam.id && p.rosterLevel === 1).length;
  const injuredCount = state.players.filter((p) => p.teamId === userTeam.id && p.injuryDays > 0).length;
  const offerCount = state.incomingOffers?.length ?? 0;
  const activeReq = state.managerRequest?.status === 'active' ? state.managerRequest : null;
  const poachOffers = state.coachPoachOffers ?? [];
  const coachDemands = state.coachDemands ?? [];
  const contractDemands = state.contractDemands ?? [];
  const demands = state.playerDemands ?? [];
  const scoutCoach = userTeam.coaches.find((c) => c.role === 'scout');
  const goalLabels: Record<Team['ownerGoal'], string> = {
    profit: '시즌 흑자 달성',
    fiveHundred: '5할 승률 (72승+)',
    postseason: '가을야구 (5위+)',
    top3: '정규시즌 3위 이내 (PO 직행)',
    champion: '한국시리즈 우승',
  };
  const boardTrust = userTeam.boardTrust ?? 65;

  const isHotStreak = userTeam.record.streak >= 4;
  const isChampCelebration =
    state.phase === 'offseason' && state.archives[0]?.championName === userTeam.branding.fullName;
  const trophySrc = `${import.meta.env.BASE_URL}trophy.png`;

  return (
    <div className="space-y-4">
      {/* Championship Celebration Banner */}
      {isChampCelebration && (
        <section className="relative overflow-hidden rounded-2xl border border-amber-400/70 bg-gradient-to-br from-amber-500/25 via-slate-900 to-amber-900/30 p-4 shadow-[0_0_28px_rgba(251,191,36,0.3)]">
          {[
            { left: '6%', delay: '0s', color: '#fbbf24' },
            { left: '16%', delay: '0.5s', color: '#f8fafc' },
            { left: '28%', delay: '1.1s', color: '#34d399' },
            { left: '42%', delay: '0.2s', color: '#fbbf24' },
            { left: '55%', delay: '1.5s', color: '#38bdf8' },
            { left: '68%', delay: '0.8s', color: '#fb7185' },
            { left: '80%', delay: '0.3s', color: '#fbbf24' },
            { left: '92%', delay: '1.2s', color: '#f8fafc' },
          ].map((c, idx) => (
            <span
              key={idx}
              className="confetti-piece"
              style={{ left: c.left, animationDelay: c.delay, backgroundColor: c.color }}
            />
          ))}
          <div className="relative z-10 flex items-center gap-3">
            <img
              src={trophySrc}
              alt="우승 트로피"
              className="w-16 h-16 rounded-xl object-cover shadow-lg border border-amber-300/60 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-black tracking-wider text-amber-300 uppercase">
                {state.year} KOREAN SERIES CHAMPION
              </div>
              <h3 className="text-lg font-black text-white leading-tight truncate">
                {userTeam.branding.fullName} 우승!
              </h3>
              <p className="text-[11px] text-amber-100/85 mt-0.5 leading-snug">
                통산 {userTeam.championships}회 우승 위업 달성 · 팬심과 구단 가치가 크게 상승했습니다.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Hero Team Card */}
      {(() => {
        const mood: 'champion' | 'postseason' | 'hot' | 'slump' | 'steady' = isChampCelebration
          ? 'champion'
          : state.phase === 'postseason'
          ? 'postseason'
          : userTeam.record.streak >= 3
          ? 'hot'
          : userTeam.record.streak <= -3
          ? 'slump'
          : 'steady';
        const heroBg =
          mood === 'champion'
            ? `linear-gradient(135deg, ${userTeam.branding.primaryColor}70, rgba(245,158,11,0.28) 52%, #0f172a 95%)`
            : mood === 'postseason'
            ? `linear-gradient(135deg, ${userTeam.branding.primaryColor}62, rgba(217,119,6,0.24) 55%, #0f172a 96%)`
            : mood === 'hot'
            ? `linear-gradient(135deg, ${userTeam.branding.primaryColor}68, rgba(16,185,129,0.2) 55%, #0f172a 95%)`
            : mood === 'slump'
            ? `linear-gradient(135deg, ${userTeam.branding.primaryColor}30, rgba(51,65,85,0.45) 55%, #090e1a 96%)`
            : `linear-gradient(135deg, ${userTeam.branding.primaryColor}58, #0f172a 80%)`;
        const moodBadge =
          mood === 'champion'
            ? { text: '🏆 우승 분위기', cls: 'bg-amber-400/20 border-amber-300/60 text-amber-200' }
            : mood === 'postseason'
            ? { text: '⚾ 가을야구', cls: 'bg-amber-500/20 border-amber-400/50 text-amber-200' }
            : mood === 'hot'
            ? { text: `🔥 ${userTeam.record.streak}연승 상승세`, cls: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' }
            : mood === 'slump'
            ? { text: `🌧️ ${Math.abs(userTeam.record.streak)}연패 반전 필요`, cls: 'bg-slate-700/50 border-slate-500/50 text-slate-200' }
            : null;
        return (
      <section
        className={`relative overflow-hidden rounded-2xl p-4 border shadow-xl transition-all duration-500 ${isHotStreak ? 'streak-glow' : ''}`}
        style={{
          background: heroBg,
          borderColor: mood === 'champion' || mood === 'postseason' ? 'rgba(251,191,36,0.5)' : `${userTeam.branding.primaryColor}66`,
        }}
      >
        {/* Subtle SVG Stadium Floodlight Beams */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
        >
          <defs>
            <radialGradient id="fl-left" cx="8%" cy="0%" r="75%">
              <stop offset="0%" stopColor={mood === 'slump' ? '#94a3b8' : '#fef08a'} stopOpacity={mood === 'slump' ? '0.28' : '0.45'} />
              <stop offset="55%" stopColor={userTeam.branding.secondaryColor} stopOpacity="0.1" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="fl-right" cx="92%" cy="0%" r="70%">
              <stop offset="0%" stopColor={mood === 'hot' ? '#6ee7b7' : '#e0f2fe'} stopOpacity="0.35" />
              <stop offset="55%" stopColor={userTeam.branding.primaryColor} stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="0" y="0" width="400" height="180" fill="url(#fl-left)" />
          <rect x="0" y="0" width="400" height="180" fill="url(#fl-right)" />
          <path d="M10 0 L170 180 L90 180 Z" fill="#fef9c3" fillOpacity={mood === 'slump' ? '0.03' : '0.07'} />
          <path d="M390 0 L230 180 L310 180 Z" fill="#e0f2fe" fillOpacity={mood === 'slump' ? '0.03' : '0.07'} />
        </svg>

        <div className="relative z-10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <TeamLogo branding={userTeam.branding} size={76} />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1 flex-wrap">
                <Calendar className="w-3 h-3 shrink-0" /> {state.year} 시즌 ·{' '}
                {state.phase === 'regular' ? `${gamesPlayed} / 144경기` : state.phase === 'postseason' ? '포스트시즌' : '오프시즌'}
              </div>
              <h2 className="text-lg font-black leading-tight truncate mt-0.5">{userTeam.branding.fullName}</h2>
              <div className="text-[11px] text-slate-300 mt-0.5 flex items-center gap-1 truncate">
                <Building2 className="w-3 h-3 shrink-0" /> {stadiumName}
                {userTeam.facilities.dome && <span className="text-[9px] px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 shrink-0">돔</span>}
              </div>
              {(() => {
                const rep = getClubReputation(state, userTeam);
                const regInfo = REGIONS.find((r) => r.id === userTeam.regionId) ?? REGIONS[0];
                return (
                  <div className="flex items-center gap-1 flex-wrap mt-1">
                    {moodBadge && (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[9px] font-bold ${moodBadge.cls}`}>
                        {moodBadge.text}
                      </span>
                    )}
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full border text-[9px] font-bold bg-amber-500/15 border-amber-400/40 text-amber-200">
                      평판 {rep.grade} ({rep.score})
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full border text-[9px] font-bold bg-rose-500/15 border-rose-400/35 text-rose-200">
                      {regInfo.fanCultureLabel}
                    </span>
                  </div>
                );
              })()}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setJerseyVariant((v) => (v === 'home' ? 'away' : 'home'))}
              title="홈/원정 유니폼 전환"
              className="flex flex-col items-center active:scale-95 transition"
            >
              <TeamUniform branding={userTeam.branding} size={58} variant={jerseyVariant} />
              <span className="text-[9px] text-slate-300 bg-slate-950/75 px-1.5 rounded -mt-1 border border-slate-700/70">
                {jerseyVariant === 'home' ? '홈' : '원정'}
              </span>
            </button>
            <div className="text-right pl-0.5">
              <div className="text-[10px] text-slate-400">순위</div>
              <div className="text-2xl font-black text-amber-300 leading-none mt-0.5">{rank}위</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mt-4">
          <div className="bg-slate-950/60 rounded-xl p-2 text-center border border-slate-800/80">
            <div className="text-[10px] text-slate-400">성적</div>
            <div className="text-xs font-bold mt-0.5">
              {userTeam.record.wins}승 {userTeam.record.losses}패
            </div>
            <div className="text-[10px] text-slate-400">{pct}</div>
          </div>
          <div className="bg-slate-950/60 rounded-xl p-2 text-center border border-slate-800/80">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
              <Wallet className="w-3 h-3 text-emerald-400" /> 자금
            </div>
            <div className="text-xs font-bold mt-0.5">{formatCash(userTeam.finances.cash, 1)}</div>
            <div className="text-[10px] text-slate-400">
              {userTeam.namingSponsor.isOwnCorp
                ? `자체 기업 Lv.${userTeam.ownCorporation?.level ?? 1}`
                : `Tier ${userTeam.namingSponsor.tier}`}
            </div>
          </div>
          <div className="bg-slate-950/60 rounded-xl p-2 text-center border border-slate-800/80">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
              <Heart className="w-3 h-3 text-rose-400" /> 팬심
            </div>
            <div className="text-xs font-bold mt-0.5">{Math.round(userTeam.fanLoyalty)}</div>
            <div className="text-[10px] text-rose-300/90">
              열기 {Math.round(userTeam.fanInterest ?? 55)}
            </div>
          </div>
          <div className="bg-slate-950/60 rounded-xl p-2 text-center border border-slate-800/80">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
              <img src={trophySrc} alt="" className="w-3 h-3 rounded-sm object-cover" /> 우승
            </div>
            <div className="text-xs font-bold mt-0.5">{userTeam.championships}회</div>
            <div className="text-[10px] text-slate-400">{userTeam.controlMode === 'delegated' ? '위임중' : '직접지휘'}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
          <button
            onClick={() => onGoTab('roster')}
            className="px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-800 text-[10px] text-slate-300 hover:text-white"
          >
            1군 <b className="text-emerald-300">{firstCount}/28</b>
          </button>
          <button
            onClick={() => onGoTab('roster')}
            className={`px-2.5 py-1 rounded-lg border text-[10px] ${
              injuredCount > 0 ? 'bg-rose-500/15 border-rose-500/30 text-rose-300' : 'bg-slate-950/70 border-slate-800 text-slate-400'
            }`}
          >
            부상 <b>{injuredCount}명</b>
          </button>
          <button
            onClick={() => onGoTab('market')}
            className={`px-2.5 py-1 rounded-lg border text-[10px] ${
              offerCount > 0 ? 'bg-amber-500/20 border-amber-400/50 text-amber-300 font-bold' : 'bg-slate-950/70 border-slate-800 text-slate-400'
            }`}
          >
            트레이드 오퍼 <b>{offerCount}건</b>
          </button>
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="ml-auto px-2.5 py-1 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-700/80 text-[10px] text-sky-300 font-semibold flex items-center gap-1"
          >
            <HelpCircle className="w-3 h-3" /> 가이드
          </button>
        </div>
        </div>
      </section>
        );
      })()}

      {/* First-Season Quickstart Checklist */}
      {state.archives.length === 0 && !state.quickstartDismissed && state.day <= 20 && (() => {
        const qs = state.quickstartSteps ?? {};
        const items = [
          { key: 'roster', done: Boolean(qs.roster), label: '① 선수단 확인', sub: '1군 28명 · 라인업 점검', action: () => onGoTab('roster') },
          {
            key: 'liveMatch',
            done: Boolean(qs.liveMatch),
            label: '② 경기 라이브 직관',
            sub: '작전 지시 & 중계 시청',
            action: () => onPlayLiveDay(liveTactic),
          },
          { key: 'manage', done: Boolean(qs.manage), label: '③ 경영·스폰서 점검', sub: '스폰서 · 시설 확인', action: () => onGoTab('manage') },
        ];
        const doneCount = items.filter((i) => i.done).length;
        return (
          <section className="bg-gradient-to-br from-sky-500/10 via-slate-900 to-emerald-500/10 border border-sky-500/35 rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-sky-200 flex items-center gap-1.5">
                🚀 첫 시즌 빠른 시작 <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/20 text-sky-200 tnum">{doneCount}/3</span>
              </div>
              <button
                type="button"
                onClick={onDismissQuickstart}
                aria-label="체크리스트 닫기"
                className="text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-0.5"
              >
                닫기 <X className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {items.map((it) => (
                <button
                  key={it.key}
                  type="button"
                  onClick={it.action}
                  className={`rounded-xl border p-2 text-left transition active:scale-[0.98] ${
                    it.done
                      ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                      : 'bg-slate-950/70 border-slate-800 hover:border-sky-400/50 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1 text-[10px] font-bold">
                    {it.done ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-3 h-3 text-slate-500 shrink-0" />
                    )}
                    <span className="truncate">{it.label}</span>
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">{it.sub}</div>
                </button>
              ))}
            </div>
          </section>
        );
      })()}

      {(() => {
        const retiredOffers = state.retiredCoachOffers ?? [];
        const postingReqs = state.postingRequests ?? [];
        const overseasReturns = state.overseasReturnOffers ?? [];
        const hofCands = state.hofCandidates ?? [];
        const faComps = state.faCompOffers ?? [];
        const totalItems =
          (activeReq ? 1 : 0) +
          poachOffers.length +
          coachDemands.length +
          contractDemands.length +
          demands.length +
          retiredOffers.length +
          postingReqs.length +
          overseasReturns.length +
          hofCands.length +
          faComps.length;
        if (totalItems === 0) return null;
        return (
        <section className="bg-slate-900 border border-amber-500/35 rounded-2xl p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowUrgent((v) => !v)}
            className="w-full flex items-center justify-between text-left"
          >
            <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> 구단 현안 · 요청
            </h3>
            <span className="flex items-center gap-1 text-[10px] text-amber-200 font-bold">
              <span>{totalItems}건</span>
              {showUrgent ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </span>
          </button>

          {showUrgent && (
          <div className="space-y-2.5">
          {coachDemands.map((cd) => (
            <div key={cd.id} className="bg-violet-500/12 border border-violet-400/40 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-violet-200">
                  코치 재계약 요구 · {cd.coachName} (능력 {cd.coachRating})
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/25 text-violet-100 font-bold shrink-0">
                  {cd.reason === 'champion' ? '우승보상' : cd.reason === 'tenure' ? '장기근속' : '계약만료'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {cd.message} (연 {cd.currentSalary}억 → <b className="text-amber-300">{cd.requestedSalary}억</b> · 계약금 {cd.signingBonus}억)
              </p>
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

          {contractDemands.map((cd) => {
            const targetP = state.players.find((x) => x.id === cd.playerId);
            return (
              <div key={cd.id} className="bg-amber-500/12 border border-amber-400/45 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => targetP && setInspectPlayer(targetP)}
                    className="font-bold text-amber-200 underline decoration-amber-400/50 text-left"
                  >
                    [{cd.position}] {cd.playerName} (OVR {cd.overall}) 계약 갱신 요구
                  </button>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-100 font-bold shrink-0">
                    잔여 {cd.remainingYears}년
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  <b>{cd.reasonSummary}</b> — 연 {cd.currentSalary}억 → <b className="text-emerald-300">{cd.requestedSalary}억</b> ({cd.newContractYears}년 · 계약금 {cd.signingBonus}억)
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => onRespondContractDemand(cd.id, 'accept')}
                    className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                  >
                    수락(-{cd.signingBonus}억)
                  </button>
                  <button
                    onClick={() => onRespondContractDemand(cd.id, 'negotiate')}
                    className="py-1.5 rounded-lg bg-sky-500/25 border border-sky-400/40 text-sky-200 font-bold text-[10px]"
                  >
                    절충 협상
                  </button>
                  <button
                    onClick={() => onRespondContractDemand(cd.id, 'reject')}
                    className="py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                  >
                    거절(유지)
                  </button>
                </div>
              </div>
            );
          })}

          {postingReqs.map((pr) => (
            <div key={pr.id} className="bg-indigo-500/10 border border-indigo-400/40 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-indigo-200">해외 포스팅 요청 · {pr.playerName}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-100 font-bold">
                  {pr.targetLeague} · 예상 +{pr.postingFee}억
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {pr.position} · {pr.age}세 · OVR {pr.overall} — 승인 시 포스팅비 +{pr.postingFee}억 수령 (3~5년 뒤 리턴 예정)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => onRespondPosting(pr.id, true)}
                  className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                >
                  포스팅 승인 (+{pr.postingFee}억)
                </button>
                <button
                  onClick={() => onRespondPosting(pr.id, false)}
                  className="py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                >
                  보류 (사기↓)
                </button>
              </div>
            </div>
          ))}

          {overseasReturns.map((offer) => {
            const p = offer.player;
            const cantPay = offer.signingBonus > 0 && userTeam.finances.cash < offer.signingBonus;
            return (
              <div key={offer.id} className="bg-indigo-500/12 border border-indigo-400/45 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setInspectPlayer(p)}
                    className="font-bold text-indigo-200 underline decoration-indigo-400/50 text-left"
                  >
                    [{p.position}] {p.name} ({p.age}세 · OVR {p.overall}) 복귀 결정
                  </button>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-100 font-bold shrink-0">
                    {offer.sourceLeague} {offer.source === 'posted' ? '포스팅 복귀' : '해외파 리턴'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  원소속 복귀(10%↓): <b className="text-emerald-300">연 {offer.offerSalary}억 · {offer.contractYears}년</b>
                  {offer.signingBonus > 0 ? ` (계약금 ${offer.signingBonus}억)` : ' (계약금 없음)'}
                  {' '}· FA 방출 시 기준가 {offer.marketSalary}억 (미결정 시 개막 시 자동 FA 방출)
                </p>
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

          {faComps.map((fc) => {
            const cands = fc.candidatePlayerIds
              .map((id) => state.players.find((x) => x.id === id && x.teamId === fc.signingTeamId))
              .filter((x): x is Player => Boolean(x));
            return (
              <div key={fc.id} className="bg-sky-500/10 border border-sky-400/40 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-sky-200">FA 보상 선택 · {fc.faPlayerName} ({fc.faGrade}등급)</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-100 font-bold">
                    {fc.signingTeamName} 이적
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  20인 보호외 선수 1명 + 보상금 {fc.cashWithPlayerAmount}억, 또는 보상금만 {fc.cashOnlyAmount}억 수령
                </p>
                {cands.length > 0 && (
                  <div className="grid grid-cols-2 gap-1">
                    {cands.map((cp) => (
                      <button
                        key={cp.id}
                        onClick={() => onResolveFaComp(fc.id, cp.id)}
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500/25 border border-slate-700 text-left text-[10px]"
                      >
                        <div className="font-bold text-slate-100 truncate">{cp.name} ({cp.position})</div>
                        <div className="text-[9px] text-slate-400">{cp.age}세 · OVR {cp.overall} · +{fc.cashWithPlayerAmount}억</div>
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => onResolveFaComp(fc.id, null)}
                  className="w-full py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold text-[10px]"
                >
                  보상금만 수령 (+{fc.cashOnlyAmount}억)
                </button>
              </div>
            );
          })}

          {hofCands.map((hc) => {
            const val = hofNums[hc.id] ?? String(hc.suggestedNumber);
            return (
              <div key={hc.id} className="bg-yellow-500/10 border border-yellow-400/40 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-yellow-200">영구결번 후보 · {hc.playerName} ({hc.position})</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-100 font-bold">
                    {hc.retiredYear}년 은퇴
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 leading-snug">
                  {hc.careerLine}{hc.awardsSummary ? ` · ${hc.awardsSummary}` : ''} (헌액 시 관중·명성 영구 버프)
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 shrink-0">등번호 #</span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={val}
                    onChange={(e) => setHofNums((prev) => ({ ...prev, [hc.id]: e.target.value }))}
                    className="w-14 px-1.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-center font-bold text-amber-300"
                  />
                  <button
                    onClick={() => onRetireNumber(hc.id, Number(val) || hc.suggestedNumber)}
                    className="flex-1 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold text-[10px]"
                  >
                    영구결번 지정
                  </button>
                  <button
                    onClick={() => onDismissHof(hc.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-bold text-[10px]"
                  >
                    보류
                  </button>
                </div>
              </div>
            );
          })}

          {retiredOffers.map((ro) => (
            <div key={ro.id} className="bg-amber-500/10 border border-amber-400/35 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-amber-300">은퇴 선수 코치 제의 · {ro.playerName}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">
                  추천 {ro.coach.role === 'manager' ? '감독' : ro.coach.role === 'pitching' ? '투수코치' : ro.coach.role === 'hitting' ? '타격코치' : '육성코치'} · 능력 {ro.coach.rating}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {ro.careerLine} · {ro.coach.styleLabel ?? '기본'} (연봉 {ro.coach.salary}억)
              </p>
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

          {activeReq && (
            <div className="bg-sky-500/10 border border-sky-500/30 rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-sky-300 flex items-center gap-1">
                  <ClipboardList className="w-3.5 h-3.5" /> 감독 보강 요청 ({activeReq.position} · OVR {activeReq.targetOvr}+)
                </span>
                <span className="text-[10px] text-sky-200/80">D-{Math.max(0, activeReq.deadlineDay - state.day)}</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{activeReq.message}</p>
              <div className="flex gap-1.5">
                <button
                  onClick={() => onGoTab('market')}
                  className="px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold text-[10px]"
                >
                  이적시장 이동
                </button>
                <button
                  onClick={() => onGoTab('roster')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                >
                  뎁스 차트 확인
                </button>
              </div>
            </div>
          )}

          {poachOffers.map((o) => {
            const fromTeam = teamById.get(o.fromTeamId);
            return (
              <div key={o.id} className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-2.5 space-y-2">
                <div className="text-[11px] font-bold text-violet-300 flex items-center gap-1">
                  <UserMinus className="w-3.5 h-3.5" /> 코치 타팀 이적 오퍼 ({fromTeam?.branding.shortName ?? '타 구단'})
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">{o.note}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => onRespondCoachPoach(o.id, true)}
                    className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                  >
                    연봉 {o.offerSalary}억 잔류 설득
                  </button>
                  <button
                    onClick={() => onRespondCoachPoach(o.id, false)}
                    className="py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                  >
                    이적 허용 (+{o.buyoutCompensation}억)
                  </button>
                </div>
              </div>
            );
          })}

          {demands.map((d) => {
            const p = state.players.find((x) => x.id === d.playerId);
            if (!p) return null;
            return (
              <div key={d.id} className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setInspectPlayer(p)}
                    className="font-bold text-rose-300 underline decoration-rose-400/50 text-left"
                  >
                    [{p.position}] {p.name} (OVR {p.overall}) 이적 요청
                  </button>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200">
                    {d.reasonType === 'playingTime' ? '출전불만' : d.reasonType === 'contender' ? '우승열망' : '사기저하'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">{d.message}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => onRespondPlayerDemand(d.id, 'tradeBlock')}
                    className="py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 font-bold text-[10px]"
                  >
                    블록 등록
                  </button>
                  <button
                    onClick={() => onRespondPlayerDemand(d.id, 'promisePlay')}
                    className="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[10px]"
                  >
                    1군 기용약속
                  </button>
                  <button
                    onClick={() => onRespondPlayerDemand(d.id, 'persuade')}
                    className="py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold text-[10px]"
                  >
                    면담 설득
                  </button>
                </div>
              </div>
            );
          })}
          </div>
          )}
        </section>
        );
      })()}

      {/* Season Calendar & Milestones (Collapsible) */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
        {(() => {
          const d = state.day;
          const monthLabel =
            state.phase === 'postseason'
              ? '10월 (포스트시즌)'
              : state.phase === 'offseason'
              ? '11~2월 (스토브리그)'
              : d <= 20
              ? '3~4월 (개막)'
              : d <= 55
              ? '5월 (전반기)'
              : d <= 80
              ? '6~7월 (전반기 말)'
              : d <= 115
              ? '8월 (후반기)'
              : '9월 (순위 싸움)';
          const nextMilestone =
            state.phase === 'postseason'
              ? '한국시리즈 우승 도전'
              : state.phase === 'offseason'
              ? '드래프트 · FA · 개막 준비'
              : d < 72
              ? `올스타까지 D-${72 - d}`
              : d < 90
              ? `트레이드 마감 D-${90 - d}`
              : `시즌 종료 D-${Math.max(0, 145 - d)}`;
          const pctProg = state.phase === 'regular' ? Math.min(100, Math.round((d / 144) * 100)) : state.phase === 'postseason' ? 100 : 0;
          const stages = [
            { label: '개막', active: state.phase === 'regular' && d < 72 },
            { label: '올스타(72)', active: state.phase === 'regular' && d >= 72 && d < 90 },
            { label: '마감(90)', active: state.phase === 'regular' && d >= 90 },
            { label: '가을야구', active: state.phase === 'postseason' },
            { label: '스토브리그', active: state.phase === 'offseason' },
          ];
          return (
            <>
              <button
                type="button"
                onClick={() => setShowCalendar((v) => !v)}
                className="w-full flex items-center justify-between text-xs"
              >
                <span className="font-bold text-slate-200 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-sky-400" /> {monthLabel} <span className="text-[10px] text-slate-400 font-normal">({pctProg}%)</span>
                </span>
                <span className="flex items-center gap-1 text-[11px] text-amber-300 font-semibold">
                  <span>{nextMilestone}</span>
                  {showCalendar ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                </span>
              </button>
              {showCalendar && (
                <div className="space-y-2 pt-0.5">
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-sky-400 transition-all" style={{ width: `${pctProg}%` }} />
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-center text-[9px]">
                    {stages.map((st) => (
                      <div
                        key={st.label}
                        className={`py-1 rounded font-semibold ${st.active ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' : 'bg-slate-950/60 text-slate-500'}`}
                      >
                        {st.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </section>

      {/* Board Annual Goal & Trust (Collapsible) */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
        <button
          type="button"
          onClick={() => setShowMissions((v) => !v)}
          className="w-full flex items-center justify-between text-xs gap-2"
        >
          <span className="font-bold text-slate-200 flex items-center gap-1.5 truncate">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            이사회: <span className="text-amber-300">{goalLabels[userTeam.ownerGoal]}</span>
          </span>
          <span className="flex items-center gap-1 shrink-0">
            <span className={`text-[11px] font-bold ${boardTrust <= 30 ? 'text-rose-400' : 'text-emerald-300'}`}>
              신뢰 {boardTrust}%
            </span>
            {showMissions ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
          </span>
        </button>
        {showMissions && (
        <div className="space-y-2 pt-0.5">
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${boardTrust <= 30 ? 'bg-rose-500' : boardTrust >= 70 ? 'bg-emerald-400' : 'bg-amber-400'}`}
            style={{ width: `${boardTrust}%` }}
          />
        </div>
        {userTeam.ownerMission && (() => {
          const mp = getOwnerMissionProgress(state, userTeam);
          if (!mp) return null;
          return (
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2 space-y-1">
              <div className="flex items-center justify-between text-[11px] gap-2">
                <span className={`font-semibold truncate ${mp.achieved ? 'text-emerald-300' : 'text-slate-200'}`}>
                  {mp.achieved ? '✅ ' : '🎯 '}{userTeam.ownerMission.title}
                </span>
                <span className="text-[10px] text-slate-400 shrink-0">{mp.currentText} / {mp.targetText}</span>
              </div>
              <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${mp.achieved ? 'bg-emerald-400' : 'bg-sky-400'}`}
                  style={{ width: `${Math.round(mp.ratio * 100)}%` }}
                />
              </div>
              <div className="text-[9px] text-slate-500">
                보상: 자금 +{userTeam.ownerMission.rewardCash}억 · 충성도 +{userTeam.ownerMission.rewardLoyalty} · 신뢰도 +{userTeam.ownerMission.rewardTrust}
              </div>
            </div>
          );
        })()}
        {(userTeam.clubTitles ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {(userTeam.clubTitles ?? []).map((t) => (
              <span key={t} className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold">
                🏅 {t}
              </span>
            ))}
          </div>
        )}
        {(state.seasonQuests ?? []).length > 0 && (
          <div className="bg-slate-950/75 border border-amber-500/25 rounded-xl p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-amber-300">🎯 시즌 퀘스트 ({state.year})</span>
              {onOpenQuestHub && (
                <button
                  type="button"
                  onClick={onOpenQuestHub}
                  className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 font-bold"
                >
                  해금 상점 · {metaAp} AP
                </button>
              )}
            </div>
            {(state.seasonQuests ?? []).map((q) => {
              const qp = getSeasonQuestProgress(state, q);
              return (
                <div key={q.id} className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className={`truncate ${q.claimed ? 'text-slate-500 line-through' : qp.completed ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}>
                      {q.claimed ? '✓ ' : qp.completed ? '🎉 ' : ''}{q.title}
                    </span>
                    {q.claimed ? (
                      <span className="text-[9px] text-slate-500 shrink-0">완료</span>
                    ) : qp.completed && onClaimSeasonQuest ? (
                      <button
                        type="button"
                        onClick={() => onClaimSeasonQuest(q.id)}
                        className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black shrink-0"
                      >
                        +{q.rewardAp}AP 수령
                      </button>
                    ) : (
                      <span className="text-[9px] text-slate-400 shrink-0">{qp.currentText}/{qp.targetText}</span>
                    )}
                  </div>
                  <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${q.claimed || qp.completed ? 'bg-emerald-400' : 'bg-sky-400'}`}
                      style={{ width: `${Math.round(qp.ratio * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {(userTeam.goalMissStreak ?? 0) > 0 && (
          <div className="text-[10px] text-rose-300">
            주의: 연속 목표 미달 {userTeam.goalMissStreak}회 (5회 연속 미달 또는 신뢰도 5% 이하 시 해임)
          </div>
        )}
        </div>
        )}
      </section>

      {/* 28-man Roster Excess Blocker */}
      {firstCount > 28 && (
        <section className="bg-rose-500/15 border border-rose-500/40 rounded-2xl p-3 space-y-2">
          <div className="text-xs font-bold text-rose-300">
            1군 엔트리 초과 ({firstCount} / 28명) — 경기 진행 불가
          </div>
          <p className="text-[11px] text-slate-300">
            KBO 규정상 1군 등록 정원은 28명입니다. 2군으로 말소하거나 AI 자동 정리를 실행해 주세요.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onAutoFixRoster}
              className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
            >
              AI 28명 자동 정리
            </button>
            <button
              onClick={() => onGoTab('roster')}
              className="py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
            >
              선수단에서 직접 조정
            </button>
          </div>
        </section>
      )}

      {/* Simulation Controls & Today's Matchup Preview */}
      {state.phase === 'regular' && (() => {
        const nextGame = state.schedule.find(
          (g) => g.day === state.day && !g.played && (g.homeId === userTeam.id || g.awayId === userTeam.id),
        );
        const mHome = nextGame ? teamById.get(nextGame.homeId) : undefined;
        const mAway = nextGame ? teamById.get(nextGame.awayId) : undefined;
        const mHomeSp = mHome ? getTeamStarter(mHome, state.players, mHome.record.wins + mHome.record.losses + mHome.record.draws) : null;
        const mAwaySp = mAway ? getTeamStarter(mAway, state.players, mAway.record.wins + mAway.record.losses + mAway.record.draws) : null;
        const isHomeToday = nextGame?.homeId === userTeam.id;
        return (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              오늘의 경기 (Day {state.day})
            </span>
            <span className="text-[10px] text-slate-400">
              {state.tradeDeadlinePassed ? '트레이드 마감' : '트레이드 가능'}
            </span>
          </div>

          {nextGame && mHome && mAway && (
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <TeamLogo branding={mAway.branding} size={34} />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-100 truncate">{mAway.branding.shortName}</div>
                    <div className="text-[9px] text-slate-400 truncate">
                      선발 {mAwaySp?.name ?? '-'} {mAwaySp ? `(${mAwaySp.overall})` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-center shrink-0">
                  <span className="text-[10px] font-black text-amber-300">VS</span>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${isHomeToday ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'}`}>
                      {isHomeToday ? '홈' : '원정'}
                    </span>
                    {nextGame.isDerby && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 font-bold">
                        🔥 더비
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1 text-right">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-100 truncate">{mHome.branding.shortName}</div>
                    <div className="text-[9px] text-slate-400 truncate">
                      선발 {mHomeSp?.name ?? '-'} {mHomeSp ? `(${mHomeSp.overall})` : ''}
                    </div>
                  </div>
                  <TeamLogo branding={mHome.branding} size={34} />
                </div>
              </div>

              {/* Single-Game Tactic Picker */}
              <div className="grid grid-cols-4 gap-1 pt-1 border-t border-slate-800/80">
                {LIVE_TACTIC_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLiveTactic(opt.id)}
                    title={opt.desc}
                    className={`py-1 rounded-lg text-[10px] font-bold border transition ${
                      liveTactic === opt.id
                        ? opt.activeCls
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="text-[9px] text-slate-400 text-center">
                선택 작전: <b className="text-slate-200">{LIVE_TACTIC_OPTIONS.find((o) => o.id === liveTactic)?.desc}</b>
              </div>
            </div>
          )}

          {nextGame && (
            <button
              type="button"
              disabled={firstCount > 28}
              onClick={() => onPlayLiveDay(liveTactic)}
              className={`w-full py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition ${
                firstCount > 28
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 text-slate-950 shadow-lg active:scale-[0.99]'
              }`}
            >
              <Play className="w-4 h-4 fill-current" /> ⚾ 오늘 경기 직관 (라이브 중계)
            </button>
          )}

          <div className="grid grid-cols-4 gap-1.5">
            <button
              disabled={firstCount > 28}
              onClick={() => onSimDays(1)}
              className={`py-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-0.5 transition ${firstCount > 28 ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700 text-slate-100 active:scale-95'}`}
            >
              <Play className="w-3.5 h-3.5 fill-current" /> 1일
            </button>
            <button
              disabled={firstCount > 28}
              onClick={() => onSimDays(7)}
              className={`py-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-0.5 transition ${firstCount > 28 ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700 text-slate-100 active:scale-95'}`}
            >
              <FastForward className="w-3.5 h-3.5" /> 1주
            </button>
            <button
              disabled={firstCount > 28}
              onClick={() => onSimDays(30)}
              className={`py-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-0.5 transition ${firstCount > 28 ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700 text-slate-100 active:scale-95'}`}
            >
              <FastForward className="w-3.5 h-3.5" /> 1달
            </button>
            <button
              disabled={firstCount > 28}
              onClick={() => onSimDays(150)}
              className={`py-2 rounded-xl font-bold text-[11px] flex flex-col items-center gap-0.5 transition ${firstCount > 28 ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-indigo-500/85 hover:bg-indigo-400 text-white active:scale-95'}`}
            >
              <Trophy className="w-3.5 h-3.5" /> 시즌끝
            </button>
          </div>
        </section>
        );
      })()}

      {/* Postseason Panel */}
      {state.phase === 'postseason' && (() => {
        const activeSeries = state.postseason[state.postseason.length - 1];
        const userInActive = Boolean(activeSeries && (activeSeries.higherSeedId === userTeam.id || activeSeries.lowerSeedId === userTeam.id));
        return (
        <section className="bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-500/45 rounded-2xl p-4 space-y-3 shadow-lg">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-amber-300 flex items-center gap-1.5">
              <img src={trophySrc} alt="트로피" className="w-5 h-5 rounded object-cover border border-amber-300/50" /> 포스트시즌 진행 중
            </h3>
            <span className="text-[11px] text-amber-200/80 font-semibold">KBO 스텝래더</span>
          </div>
          <div className="space-y-2">
            {state.postseason.map((s) => {
              const h = teamById.get(s.higherSeedId);
              const l = teamById.get(s.lowerSeedId);
              return (
                <div key={s.round} className="bg-slate-950/75 rounded-xl p-2.5 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-amber-300 font-bold">{s.label}</span>
                    <span className="text-slate-400">
                      {s.winnerId ? `${teamById.get(s.winnerId)?.branding.shortName} 진출` : `${s.targetWins}선승제`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {h && <TeamLogo branding={h.branding} size={26} />}
                      <div className="min-w-0">
                        <div className="font-bold truncate">{h?.branding.shortName}</div>
                        <div className="flex items-center gap-0.5 mt-0.5">
                          {Array.from({ length: s.targetWins }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`w-2 h-2 rounded-full ${idx < s.higherWins ? 'bg-amber-400 shadow-[0_0_5px_rgba(251,191,36,0.7)]' : 'bg-slate-700'}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="font-black text-base text-slate-100 tnum shrink-0">
                      {s.higherWins} : {s.lowerWins}
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0 justify-end text-right">
                      <div className="min-w-0">
                        <div className="font-bold truncate">{l?.branding.shortName}</div>
                        <div className="flex items-center gap-0.5 mt-0.5 justify-end">
                          {Array.from({ length: s.targetWins }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`w-2 h-2 rounded-full ${idx < s.lowerWins ? 'bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.7)]' : 'bg-slate-700'}`}
                            />
                          ))}
                        </div>
                      </div>
                      {l && <TeamLogo branding={l.branding} size={26} />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {userInActive && activeSeries && !activeSeries.winnerId && (
            <div className="grid grid-cols-4 gap-1">
              {LIVE_TACTIC_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLiveTactic(opt.id)}
                  title={opt.desc}
                  className={`py-1 rounded-lg text-[10px] font-bold border transition ${
                    liveTactic === opt.id
                      ? opt.activeCls
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPlayPostseasonGame(liveTactic)}
              className="py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs active:scale-[0.99] transition"
            >
              ⚾ 1경기 라이브 직관
            </button>
            <button
              type="button"
              onClick={onAdvancePostseason}
              className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs active:scale-[0.99] transition"
            >
              라운드 빠른 진행
            </button>
          </div>
        </section>
        );
      })()}

      {/* Offseason Panel */}
      {state.phase === 'offseason' && (() => {
        const monthsDone = state.offseasonMonthsDone ?? 0;
        return (
        <section className="bg-gradient-to-br from-emerald-500/20 to-slate-900 border border-emerald-500/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-emerald-300">{state.year} 스토브리그 (오프시즌)</h3>
              <p className="text-xs text-slate-300 mt-1">
                {state.archives[0]?.summary}
              </p>
            </div>
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200">
              {monthsDone} / 2개월
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => onGoTab('manage')}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold"
            >
              1. 스폰서 · 캠프 · 특훈
            </button>
            <button
              onClick={() => onGoTab('market')}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold"
            >
              2. 드래프트 · FA 영입
            </button>
          </div>
          {monthsDone < 2 ? (
            <button
              onClick={onAdvanceOffseasonMonth}
              className="w-full py-3 rounded-xl bg-sky-400 text-slate-950 font-bold text-sm active:scale-[0.99] transition"
            >
              스토브리그 1달 진행 ({monthsDone + 1}/2개월)
            </button>
          ) : (
            <button
              onClick={onStartNextSeason}
              className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm active:scale-[0.99] transition"
            >
              {state.year + 1} 시즌 개막하기
            </button>
          )}
        </section>
        );
      })()}

      {/* Consolidated 4-Tab Feed Panel (Logs | Standings | Media | News) */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5 broadcast-card">
        <div className="grid grid-cols-4 gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
          {([
            { id: 'logs', label: '최근 경기' },
            { id: 'standings', label: '상위 순위' },
            { id: 'media', label: `언론${(state.mediaFeed?.length ?? 0) > 0 ? `(${Math.min(4, state.mediaFeed?.length ?? 0)})` : ''}` },
            { id: 'news', label: `소식${state.notifications.length > 0 ? `(${Math.min(4, state.notifications.length)})` : ''}` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFeedTab(t.id)}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition ${
                feedTab === t.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {feedTab === 'logs' && (
          state.recentLogs.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-4">아직 진행된 경기가 없습니다.</div>
          ) : (
            <div className="space-y-1.5">
              {state.recentLogs.slice(0, 5).map((log, i) => {
                const home = teamById.get(log.homeId);
                const away = teamById.get(log.awayId);
                const userWon =
                  (log.homeId === userTeam.id && log.homeScore > log.awayScore) ||
                  (log.awayId === userTeam.id && log.awayScore > log.homeScore);
                const draw = log.homeScore === log.awayScore;
                return (
                  <button
                    key={`${log.day}-${i}`}
                    onClick={() => setSelectedLog(log)}
                    className="w-full text-left bg-slate-950/70 hover:bg-slate-800/60 border border-slate-800/80 rounded-xl p-2.5 text-xs transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold tnum">
                        {away?.branding.shortName} {log.awayScore} : {log.homeScore} {home?.branding.shortName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {log.playByPlay && log.playByPlay.length > 0 && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/35">
                            ▶ 중계
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            draw
                              ? 'bg-slate-700 text-slate-200'
                              : userWon
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {draw ? '무승부' : userWon ? '승리' : '패배'}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between gap-2">
                      <span className="truncate max-w-[205px]">{log.topPerformer ?? log.highlights[0]}</span>
                      <span className="shrink-0 tnum">
                        {log.awayHits !== undefined && log.homeHits !== undefined ? `H ${log.awayHits}:${log.homeHits} · ` : ''}상세보기 →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )
        )}

        {feedTab === 'standings' && (
          <div className="space-y-1.5">
            <div className="flex justify-end px-1">
              <button onClick={() => onGoTab('records')} className="text-[11px] text-emerald-400 font-semibold">
                전체보기 →
              </button>
            </div>
            {standings.slice(0, 5).map((t, i) => (
              <div
                key={t.id}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${
                  t.isUser ? 'bg-emerald-500/15 border border-emerald-500/30 font-bold' : 'bg-slate-950/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-4 text-slate-400">{i + 1}</span>
                  <EmblemVector emblem={t.branding.emblem} accentColor={t.branding.secondaryColor} size={15} />
                  <span>{t.branding.fullName}</span>
                </div>
                <span className="text-slate-300 tnum">
                  {t.record.wins}-{t.record.losses}
                </span>
              </div>
            ))}
          </div>
        )}

        {feedTab === 'media' && (
          (state.mediaFeed?.length ?? 0) === 0 ? (
            <div className="text-xs text-slate-500 text-center py-4">언론 보도가 없습니다.</div>
          ) : (
            <div className="space-y-1.5">
              {(state.mediaFeed ?? []).slice(0, 5).map((m) => (
                <div key={m.id} className="text-[11px] bg-slate-950/60 border border-slate-800/80 rounded-lg px-2.5 py-1.5 flex items-center gap-2">
                  <Newspaper className="w-3 h-3 text-amber-300 shrink-0" />
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.sentiment === 'pos' ? 'bg-emerald-400' : m.sentiment === 'neg' ? 'bg-rose-400' : 'bg-sky-400'}`} />
                  <span className="text-slate-200 truncate">{m.headline}</span>
                </div>
              ))}
            </div>
          )
        )}

        {feedTab === 'news' && (
          state.notifications.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-4">리그 소식이 없습니다.</div>
          ) : (
            <div className="space-y-1.5">
              {state.notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="text-[11px] bg-slate-950/60 border border-slate-800/80 rounded-lg px-2.5 py-1.5 text-slate-300">
                  {n.text}
                </div>
              ))}
            </div>
          )
        )}
      </section>

      {selectedLog && (
        <BoxScoreModal
          log={selectedLog}
          home={teamById.get(selectedLog.homeId)}
          away={teamById.get(selectedLog.awayId)}
          onReplay={
            selectedLog.playByPlay && selectedLog.playByPlay.length > 0
              ? () => {
                  const target = selectedLog;
                  setSelectedLog(null);
                  onReplayLog(target);
                }
              : undefined
          }
          onClose={() => setSelectedLog(null)}
        />
      )}

      {inspectPlayer && (() => {
        const liveInspect = state.players.find((x) => x.id === inspectPlayer.id) ?? inspectPlayer;
        return (
          <PlayerModal
            player={liveInspect}
            teamName={userTeam.branding.fullName}
            primaryColor={userTeam.branding.primaryColor}
            secondaryColor={userTeam.branding.secondaryColor}
            userRegionId={userTeam.regionId}
            isUserPlayer
            scoutRating={getEffectiveScoutRating(userTeam, state)}
            scoutStyle={scoutCoach?.style}
            isForcedStarter={userTeam.forcedStarterIds?.includes(liveInspect.id)}
            teamCash={userTeam.finances.cash}
            onEmergencyRehab={onEmergencyRehab}
            onGoTrade={onGoTradePlayer}
            onChangePrimaryPosition={onChangePrimaryPosition}
            options={state.options}
            proUnlocked={proUnlocked}
            onOpenProStore={onOpenProStore}
            onEditPlayerRatings={onEditPlayerRatings}
            onClose={() => setInspectPlayer(null)}
          />
        );
      })()}
    </div>
  );
};
