import React, { useState } from 'react';
import { GameState } from '../types/game';
import { getStandings } from '../sim/engine';
import { Trophy, Award } from 'lucide-react';

interface Props {
  state: GameState;
}

export const RecordsTab: React.FC<Props> = ({ state }) => {
  const [sub, setSub] = useState<'standings' | 'bat' | 'pit' | 'history'>('standings');
  const standings = getStandings(state.teams);
  const teamById = new Map(state.teams.map((t) => [t.id, t]));
  const leader = standings[0];

  const batters = state.players
    .filter((p) => !p.isPitcher && p.stats.ab >= 20)
    .sort((a, b) => b.stats.hits / b.stats.ab - a.stats.hits / a.stats.ab)
    .slice(0, 12);

  const pitchers = state.players
    .filter((p) => p.isPitcher && p.stats.ipOuts >= 15)
    .sort((a, b) => (a.stats.er * 27) / a.stats.ipOuts - (b.stats.er * 27) / b.stats.ipOuts)
    .slice(0, 12);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'standings', label: '순위표' },
          { id: 'bat', label: '타자 TOP' },
          { id: 'pit', label: '투수 TOP' },
          { id: 'history', label: '연대기' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSub(item.id as typeof sub)}
            className={`py-2 rounded-lg text-[11px] font-semibold transition ${
              sub === item.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {sub === 'standings' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[24px_1fr_36px_36px_42px_34px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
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
                className={`grid grid-cols-[24px_1fr_36px_36px_42px_34px] items-center px-3 py-2.5 text-xs border-t border-slate-800/80 ${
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

      {sub === 'bat' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_42px_38px_38px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>선수</span>
            <span className="text-right">타율</span>
            <span className="text-right">HR</span>
            <span className="text-right">타점</span>
          </div>
          {batters.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">경기 진행 후 집계됩니다.</div>
          ) : (
            batters.map((p) => (
              <div key={p.id} className="grid grid-cols-[1fr_42px_38px_38px] items-center px-3 py-2 text-xs border-t border-slate-800/80">
                <div className="truncate">
                  <span className="font-bold">{p.name}</span>{' '}
                  <span className="text-[10px] text-slate-400">{teamById.get(p.teamId ?? '')?.branding.shortName}</span>
                </div>
                <span className="text-right text-emerald-300 font-semibold">{(p.stats.hits / p.stats.ab).toFixed(3)}</span>
                <span className="text-right">{p.stats.hr}</span>
                <span className="text-right text-slate-300">{p.stats.rbi}</span>
              </div>
            ))
          )}
        </section>
      )}

      {sub === 'pit' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_44px_34px_38px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>선수</span>
            <span className="text-right">ERA</span>
            <span className="text-right">승</span>
            <span className="text-right">탈삼진</span>
          </div>
          {pitchers.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6">경기 진행 후 집계됩니다.</div>
          ) : (
            pitchers.map((p) => (
              <div key={p.id} className="grid grid-cols-[1fr_44px_34px_38px] items-center px-3 py-2 text-xs border-t border-slate-800/80">
                <div className="truncate">
                  <span className="font-bold">{p.name}</span>{' '}
                  <span className="text-[10px] text-slate-400">{teamById.get(p.teamId ?? '')?.branding.shortName}</span>
                </div>
                <span className="text-right text-sky-300 font-semibold">{((p.stats.er * 27) / p.stats.ipOuts).toFixed(2)}</span>
                <span className="text-right">{p.stats.wins}</span>
                <span className="text-right text-slate-300">{p.stats.soPitched}</span>
              </div>
            ))
          )}
        </section>
      )}

      {sub === 'history' && (
        <div className="space-y-3">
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
    </div>
  );
};
