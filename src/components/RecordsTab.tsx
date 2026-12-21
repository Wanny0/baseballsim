import React, { useState } from 'react';
import { GameState } from '../types/game';
import { getPlayerBattingMetrics, getPlayerPitchingMetrics, getStandings, getTeamStatsSummary } from '../sim/engine';
import { Trophy, Award } from 'lucide-react';
import { PlayerModal } from './PlayerModal';

interface Props {
  state: GameState;
}

export const RecordsTab: React.FC<Props> = ({ state }) => {
  const [sub, setSub] = useState<'standings' | 'team' | 'bat' | 'pit' | 'history'>('standings');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const standings = getStandings(state.teams);
  const teamById = new Map(state.teams.map((t) => [t.id, t]));
  const leader = standings[0];

  const batters = state.players
    .filter((p) => !p.isPitcher && p.stats.ab >= 20)
    .sort((a, b) => getPlayerBattingMetrics(b.stats).ops - getPlayerBattingMetrics(a.stats).ops)
    .slice(0, 15);

  const pitchers = state.players
    .filter((p) => p.isPitcher && p.stats.ipOuts >= 12)
    .sort((a, b) => (a.stats.er * 27) / a.stats.ipOuts - (b.stats.er * 27) / b.stats.ipOuts)
    .slice(0, 15);

  const modalPlayer = selectedPlayerId ? state.players.find((p) => p.id === selectedPlayerId) : null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-5 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'standings', label: '순위표' },
          { id: 'team', label: '팀기록' },
          { id: 'bat', label: '타자' },
          { id: 'pit', label: '투수' },
          { id: 'history', label: '연대기' },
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

      {sub === 'standings' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[24px_1fr_34px_34px_42px_34px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>#</span>
            <span>구단</span>
            <span className="text-right">승</span>
            <span className="text-right">패</span>
            <span className="text-right">승률</span>
            <span className="text-right">차</span>
          </div>
          {standings.map((t, i) => {
            const g = t.record.wins + t.record.losses;
            const pct = g > 0 ? (t.record.wins / g).toFixed(3) : '.000';
            const gb =
              i === 0 ? '-' : (((leader.record.wins - t.record.wins) + (t.record.losses - leader.record.losses)) / 2).toFixed(1);
            return (
              <div
                key={t.id}
                className={`grid grid-cols-[24px_1fr_34px_34px_42px_34px] items-center px-3 py-2.5 text-xs border-t border-slate-800/80 ${
                  t.isUser ? 'bg-emerald-500/10 font-bold' : ''
                }`}
              >
                <span className={i < 5 ? 'text-amber-300 font-bold' : 'text-slate-500'}>{i + 1}</span>
                <span className="truncate flex items-center gap-1.5">
                  <span>{t.branding.emblem}</span>
                  <span className="truncate">{t.branding.fullName}</span>
                </span>
                <span className="text-right">{t.record.wins}</span>
                <span className="text-right text-slate-400">{t.record.losses}</span>
                <span className="text-right">{pct}</span>
                <span className="text-right text-slate-400">{gb}</span>
              </div>
            );
          })}
        </section>
      )}

      {sub === 'team' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_42px_34px_38px_42px_36px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>구단</span>
            <span className="text-right">타율</span>
            <span className="text-right">HR</span>
            <span className="text-right">득실</span>
            <span className="text-right">ERA</span>
            <span className="text-right">팬심</span>
          </div>
          {standings.map((t) => {
            const ts = getTeamStatsSummary(state, t);
            return (
              <div
                key={t.id}
                className={`grid grid-cols-[1fr_42px_34px_38px_42px_36px] items-center px-3 py-2.5 text-[11px] border-t border-slate-800/80 ${
                  t.isUser ? 'bg-emerald-500/10 font-bold' : ''
                }`}
              >
                <span className="truncate">{t.branding.emblem} {t.branding.shortName}</span>
                <span className="text-right text-emerald-300">{ts.teamAvg.toFixed(3)}</span>
                <span className="text-right">{ts.teamHr}</span>
                <span className={`text-right ${ts.runDiff >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {ts.runDiff >= 0 ? `+${ts.runDiff}` : ts.runDiff}
                </span>
                <span className="text-right text-sky-300">{ts.teamEra.toFixed(2)}</span>
                <span className="text-right text-slate-300">{Math.round(t.fanLoyalty)}</span>
              </div>
            );
          })}
        </section>
      )}

      {sub === 'bat' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_42px_34px_34px_44px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>선수 (탭하여 상세)</span>
            <span className="text-right">타율</span>
            <span className="text-right">HR</span>
            <span className="text-right">타점</span>
            <span className="text-right">OPS</span>
          </div>
          {batters.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">경기 진행 후 집계됩니다.</div>
          ) : (
            batters.map((p) => {
              const m = getPlayerBattingMetrics(p.stats);
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPlayerId(p.id)}
                  className="w-full grid grid-cols-[1fr_42px_34px_34px_44px] items-center px-3 py-2 text-xs border-t border-slate-800/80 text-left hover:bg-slate-800/50"
                >
                  <div className="truncate">
                    <span className="font-bold">{p.name}</span>{' '}
                    <span className="text-[10px] text-slate-400">{teamById.get(p.teamId ?? '')?.branding.shortName}</span>
                  </div>
                  <span className="text-right">{m.avg.toFixed(3)}</span>
                  <span className="text-right">{p.stats.hr}</span>
                  <span className="text-right text-slate-300">{p.stats.rbi}</span>
                  <span className="text-right text-emerald-300 font-bold">{m.ops.toFixed(3)}</span>
                </button>
              );
            })
          )}
        </section>
      )}

      {sub === 'pit' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_42px_28px_28px_36px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>선수 (탭하여 상세)</span>
            <span className="text-right">ERA</span>
            <span className="text-right">승</span>
            <span className="text-right">세</span>
            <span className="text-right">SO</span>
          </div>
          {pitchers.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">경기 진행 후 집계됩니다.</div>
          ) : (
            pitchers.map((p) => {
              const m = getPlayerPitchingMetrics(p.stats);
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPlayerId(p.id)}
                  className="w-full grid grid-cols-[1fr_42px_28px_28px_36px] items-center px-3 py-2 text-xs border-t border-slate-800/80 text-left hover:bg-slate-800/50"
                >
                  <div className="truncate">
                    <span className="font-bold">{p.name}</span>{' '}
                    <span className="text-[10px] text-slate-400">{teamById.get(p.teamId ?? '')?.branding.shortName}</span>
                  </div>
                  <span className="text-right text-sky-300 font-bold">{m.era.toFixed(2)}</span>
                  <span className="text-right">{p.stats.wins}</span>
                  <span className="text-right text-rose-300">{p.stats.saves}</span>
                  <span className="text-right text-slate-300">{p.stats.soPitched}</span>
                </button>
              );
            })
          )}
        </section>
      )}

      {sub === 'history' && (
        <div className="space-y-3">
          {/* Yearly Mini SVG Chart for User Team */}
          {(() => {
            const ut = state.teams.find((t) => t.id === state.userTeamId);
            const hist = ut?.history ?? [];
            if (hist.length < 2) return null;
            const pts = hist.slice(-12);
            const w = 280;
            const h = 72;
            const toLine = (vals: number[], minV: number, maxV: number) =>
              vals
                .map((v, i) => {
                  const x = (i / Math.max(1, pts.length - 1)) * (w - 16) + 8;
                  const y = h - 8 - ((v - minV) / Math.max(1, maxV - minV)) * (h - 16);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
            const winPcts = pts.map((p) => (p.wins + p.losses > 0 ? (p.wins / (p.wins + p.losses)) * 100 : 50));
            const loyalties = pts.map((p) => p.fanLoyalty ?? 60);
            const cashes = pts.map((p) => p.cashEnd);
            const maxCash = Math.max(100, ...cashes);
            return (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">구단 추이 ({pts[0].year}~{pts[pts.length - 1].year})</span>
                  <div className="flex gap-2 text-[10px]">
                    <span className="text-emerald-400">● 승률</span>
                    <span className="text-amber-300">● 자금</span>
                    <span className="text-sky-400">● 팬심</span>
                  </div>
                </div>
                <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-20 bg-slate-950/70 rounded-xl border border-slate-800">
                  <polyline fill="none" stroke="#34d399" strokeWidth="2" points={toLine(winPcts, 20, 80)} />
                  <polyline fill="none" stroke="#fbbf24" strokeWidth="2" points={toLine(cashes, -30, maxCash)} />
                  <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={toLine(loyalties, 10, 100)} />
                </svg>
              </section>
            );
          })()}

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" /> 역대 시즌 우승 & 요약
            </h3>
            {state.archives.length === 0 ? (
              <div className="text-xs text-slate-500 py-3">아직 완료된 시즌이 없습니다.</div>
            ) : (
              state.archives.map((a) => (
                <div key={a.year} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300">{a.year}년 우승: {a.championName}</span>
                    <span className="text-[10px] text-slate-400">AVG {a.leagueAvg.toFixed(3)} · ERA {a.leagueEra.toFixed(2)}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    MVP {a.mvpName}({a.mvpTeam}) · {a.mvpLine}
                  </div>
                  {a.awards && (
                    <div className="grid grid-cols-2 gap-1 mt-2 text-[10px] text-slate-300">
                      {a.awards.battingTitle && <div className="bg-slate-900 rounded px-2 py-1">타격왕: <b>{a.awards.battingTitle}</b></div>}
                      {a.awards.hrLeader && <div className="bg-slate-900 rounded px-2 py-1">홈런왕: <b>{a.awards.hrLeader}</b></div>}
                      {a.awards.rbiLeader && <div className="bg-slate-900 rounded px-2 py-1">타점왕: <b>{a.awards.rbiLeader}</b></div>}
                      {a.awards.winsLeader && <div className="bg-slate-900 rounded px-2 py-1">다승왕: <b>{a.awards.winsLeader}</b></div>}
                      {a.awards.eraLeader && <div className="bg-slate-900 rounded px-2 py-1">방어율왕: <b>{a.awards.eraLeader}</b></div>}
                      {a.awards.savesLeader && <div className="bg-slate-900 rounded px-2 py-1">세이브왕: <b>{a.awards.savesLeader}</b></div>}
                    </div>
                  )}
                </div>
              ))
            )}
          </section>

          {state.retiredLegends.length > 0 && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
              <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-300" /> 은퇴 레전드
              </h3>
              {state.retiredLegends.slice(0, 15).map((l, i) => (
                <div key={`${l.name}-${i}`} className="text-xs bg-slate-950/60 border border-slate-800 rounded-lg px-2.5 py-2 flex justify-between">
                  <span><b>{l.name}</b> <span className="text-slate-400 text-[10px]">({l.teamName}, {l.year})</span></span>
                  <span className="text-amber-300 text-[11px]">{l.line}</span>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {modalPlayer && (
        <PlayerModal
          player={modalPlayer}
          teamName={teamById.get(modalPlayer.teamId ?? '')?.branding.fullName ?? 'FA'}
          onClose={() => setSelectedPlayerId(null)}
        />
      )}
    </div>
  );
};
