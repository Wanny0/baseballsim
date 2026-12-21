import React, { useState } from 'react';
import { GameLogSummary, GameState, Team } from '../types/game';
import { getStandings } from '../sim/engine';
import { Play, FastForward, Trophy, TrendingUp, Heart, Wallet, Building2, Calendar, Newspaper, ShieldCheck } from 'lucide-react';
import { BoxScoreModal } from './BoxScoreModal';

interface Props {
  state: GameState;
  userTeam: Team;
  onSimDays: (days: number) => void;
  onAdvancePostseason: () => void;
  onStartNextSeason: () => void;
  onGoTab: (tab: 'home' | 'manage' | 'roster' | 'market' | 'records') => void;
}

export const HomeTab: React.FC<Props> = ({
  state,
  userTeam,
  onSimDays,
  onAdvancePostseason,
  onStartNextSeason,
  onGoTab,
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
  const goalLabels: Record<Team['ownerGoal'], string> = {
    profit: '시즌 흑자 달성',
    fiveHundred: '5할 승률 (72승+)',
    postseason: '가을야구 (5위+)',
    champion: '한국시리즈 우승',
  };
  const boardTrust = userTeam.boardTrust ?? 65;

  return (
    <div className="space-y-4">
      {/* Hero Team Card */}
      <section
        className="rounded-2xl p-4 border border-slate-700/70 shadow-xl"
        style={{
          background: `linear-gradient(135deg, ${userTeam.branding.primaryColor}40, #0f172a 75%)`,
        }}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg border border-white/15 shrink-0"
              style={{ backgroundColor: userTeam.branding.primaryColor }}
            >
              {userTeam.branding.emblem}
            </div>
            <div>
              <div className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> {state.year} 시즌 ·{' '}
                {state.phase === 'regular' ? `${gamesPlayed} / 144경기` : state.phase === 'postseason' ? '포스트시즌' : '오프시즌'}
              </div>
              <h2 className="text-xl font-bold leading-tight">{userTeam.branding.fullName}</h2>
              <div className="text-xs text-slate-300 mt-0.5 flex items-center gap-1">
                <Building2 className="w-3 h-3" /> {stadiumName}
                {userTeam.facilities.dome && <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300">돔</span>}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-400">현재 순위</div>
            <div className="text-2xl font-black text-amber-300">{rank}위</div>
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
            <div className="text-xs font-bold mt-0.5">{userTeam.finances.cash.toFixed(1)}억</div>
            <div className="text-[10px] text-slate-400">Tier {userTeam.namingSponsor.tier}</div>
          </div>
          <div className="bg-slate-950/60 rounded-xl p-2 text-center border border-slate-800/80">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
              <Heart className="w-3 h-3 text-rose-400" /> 팬심
            </div>
            <div className="text-xs font-bold mt-0.5">{Math.round(userTeam.fanLoyalty)}</div>
            <div className="text-[10px] text-slate-400">/ 100</div>
          </div>
          <div className="bg-slate-950/60 rounded-xl p-2 text-center border border-slate-800/80">
            <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
              <TrendingUp className="w-3 h-3 text-sky-400" /> 우승
            </div>
            <div className="text-xs font-bold mt-0.5">{userTeam.championships}회</div>
            <div className="text-[10px] text-slate-400">{userTeam.controlMode === 'delegated' ? '위임중' : '직접지휘'}</div>
          </div>
        </div>
      </section>

      {/* Board Annual Goal & Trust */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-200 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            이사회 목표: <span className="text-amber-300">{goalLabels[userTeam.ownerGoal]}</span>
          </span>
          <span className={`text-[11px] font-bold ${boardTrust <= 30 ? 'text-rose-400' : 'text-emerald-300'}`}>
            신뢰도 {boardTrust}%
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${boardTrust <= 30 ? 'bg-rose-500' : boardTrust >= 70 ? 'bg-emerald-400' : 'bg-amber-400'}`}
            style={{ width: `${boardTrust}%` }}
          />
        </div>
        {(userTeam.goalMissStreak ?? 0) > 0 && (
          <div className="text-[10px] text-rose-300">
            주의: 연속 목표 미달 {userTeam.goalMissStreak}회 (3회 또는 신뢰도 15% 이하 시 해임)
          </div>
        )}
      </section>

      {/* Simulation Controls */}
      {state.phase === 'regular' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-slate-300">경기 진행</span>
            <span className="text-[11px] text-slate-400">
              {state.tradeDeadlinePassed ? '트레이드 마감' : '트레이드 가능'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => onSimDays(1)}
              className="py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs flex flex-col items-center gap-0.5 active:scale-95 transition"
            >
              <Play className="w-4 h-4 fill-current" /> 1일
            </button>
            <button
              onClick={() => onSimDays(7)}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs flex flex-col items-center gap-0.5 active:scale-95 transition"
            >
              <FastForward className="w-4 h-4" /> 1주
            </button>
            <button
              onClick={() => onSimDays(30)}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs flex flex-col items-center gap-0.5 active:scale-95 transition"
            >
              <FastForward className="w-4 h-4" /> 1달
            </button>
            <button
              onClick={() => onSimDays(150)}
              className="py-2.5 rounded-xl bg-indigo-500/90 hover:bg-indigo-400 text-white font-bold text-xs flex flex-col items-center gap-0.5 active:scale-95 transition"
            >
              <Trophy className="w-4 h-4" /> 시즌끝
            </button>
          </div>
        </section>
      )}

      {/* Postseason Panel */}
      {state.phase === 'postseason' && (
        <section className="bg-gradient-to-br from-amber-500/20 to-slate-900 border border-amber-500/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-amber-300 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" /> 포스트시즌 진행 중
            </h3>
            <span className="text-[11px] text-slate-300">KBO 스텝래더</span>
          </div>
          <div className="space-y-2">
            {state.postseason.map((s) => {
              const h = teamById.get(s.higherSeedId);
              const l = teamById.get(s.lowerSeedId);
              return (
                <div key={s.round} className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800 text-xs flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-amber-300 font-semibold">{s.label}</div>
                    <div className="font-bold mt-0.5">
                      {h?.branding.shortName} {s.higherWins} : {s.lowerWins} {l?.branding.shortName}
                    </div>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {s.winnerId ? `${teamById.get(s.winnerId)?.branding.shortName} 진출` : `${s.targetWins}선승`}
                  </span>
                </div>
              );
            })}
          </div>
          <button
            onClick={onAdvancePostseason}
            className="w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm active:scale-[0.99] transition"
          >
            다음 포스트시즌 라운드 진행
          </button>
        </section>
      )}

      {/* Offseason Panel */}
      {state.phase === 'offseason' && (
        <section className="bg-gradient-to-br from-emerald-500/20 to-slate-900 border border-emerald-500/40 rounded-2xl p-4 space-y-3">
          <div>
            <h3 className="font-bold text-emerald-300">{state.year} 스토브리그 (오프시즌)</h3>
            <p className="text-xs text-slate-300 mt-1">
              {state.archives[0]?.summary}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => onGoTab('manage')}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold"
            >
              1. 스폰서 · 시설 계약
            </button>
            <button
              onClick={() => onGoTab('market')}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold"
            >
              2. 드래프트 · FA 영입
            </button>
          </div>
          <button
            onClick={onStartNextSeason}
            className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm active:scale-[0.99] transition"
          >
            {state.year + 1} 시즌 개막하기
          </button>
        </section>
      )}

      {/* Mini Standings Top 5 */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-semibold text-slate-300">상위권 순위</span>
          <button onClick={() => onGoTab('records')} className="text-[11px] text-emerald-400">
            전체보기 →
          </button>
        </div>
        <div className="space-y-1">
          {standings.slice(0, 5).map((t, i) => (
            <div
              key={t.id}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${
                t.isUser ? 'bg-emerald-500/15 border border-emerald-500/30 font-bold' : 'bg-slate-950/50'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="w-4 text-slate-400">{i + 1}</span>
                <span>{t.branding.emblem}</span>
                <span>{t.branding.fullName}</span>
              </div>
              <span className="text-slate-300">
                {t.record.wins}-{t.record.losses}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Media & Fan Feed */}
      {(state.mediaFeed?.length ?? 0) > 0 && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-1.5">
          <div className="text-xs font-semibold text-amber-300 px-1 flex items-center gap-1">
            <Newspaper className="w-3.5 h-3.5" /> 언론 · 팬 여론 피드
          </div>
          {(state.mediaFeed ?? []).slice(0, 4).map((m) => (
            <div key={m.id} className="text-[11px] bg-slate-950/60 border border-slate-800/80 rounded-lg px-2.5 py-1.5 flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${m.sentiment === 'pos' ? 'bg-emerald-400' : m.sentiment === 'neg' ? 'bg-rose-400' : 'bg-sky-400'}`} />
              <span className="text-slate-200 truncate">{m.headline}</span>
            </div>
          ))}
        </section>
      )}

      {/* Recent League News (AI trades, coach changes, offers) */}
      {state.notifications.length > 0 && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-1.5">
          <div className="text-xs font-semibold text-slate-300 px-1">리그 소식</div>
          {state.notifications.slice(0, 4).map((n) => (
            <div key={n.id} className="text-[11px] bg-slate-950/60 border border-slate-800/80 rounded-lg px-2.5 py-1.5 text-slate-300">
              {n.text}
            </div>
          ))}
        </section>
      )}

      {/* Recent Game Logs */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
        <div className="text-xs font-semibold text-slate-300 px-1">최근 우리 팀 경기</div>
        {state.recentLogs.length === 0 ? (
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
                    <span className="font-bold">
                      {away?.branding.shortName} {log.awayScore} : {log.homeScore} {home?.branding.shortName}
                    </span>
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
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
                    <span className="truncate max-w-[205px]">{log.topPerformer ?? log.highlights[0]}</span>
                    <span>상세보기 →</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selectedLog && (
        <BoxScoreModal
          log={selectedLog}
          home={teamById.get(selectedLog.homeId)}
          away={teamById.get(selectedLog.awayId)}
          onClose={() => setSelectedLog(null)}
        />
      )}
    </div>
  );
};
