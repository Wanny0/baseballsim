import React, { useMemo, useState } from 'react';
import { GameState, LeagueRecordCategory, Player } from '../types/game';
import {
  displayScoutPotential,
  getAchievementStatuses,
  getAllTimeRecords,
  getEffectiveScoutRating,
  getStandings,
  getTeamPowerRatings,
} from '../sim/engine';
import { UNLOCK_MAP } from '../utils/unlocks';

interface Props {
  state: GameState;
  onSelectPlayer: (id: string) => void;
  onClaimAchievement?: (id: string) => void;
}

type Mode = 'pos' | 'prospect' | 'team' | 'alltime' | 'goals';
const POS_LIST = ['SP', 'RP', 'CL', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
const RECORD_CATS: { id: LeagueRecordCategory; label: string }[] = [
  { id: 'hits', label: '안타' },
  { id: 'hr', label: '홈런' },
  { id: 'rbi', label: '타점' },
  { id: 'sb', label: '도루' },
  { id: 'wins', label: '승' },
  { id: 'saves', label: '세이브' },
  { id: 'holds', label: '홀드' },
  { id: 'soPitched', label: '탈삼진' },
];

function keyRatings(p: Player): string {
  if (p.isPitcher && p.pitcher) return `구${p.pitcher.stuff} 제${p.pitcher.control} 변${p.pitcher.breaking} 체${p.pitcher.stamina}`;
  if (p.batter) return `컨${p.batter.contact} 파${p.batter.power} 선${p.batter.eye} 주${p.batter.speed} 수${p.batter.defense}`;
  return '';
}

export const LeagueRankings: React.FC<Props> = ({ state, onSelectPlayer, onClaimAchievement }) => {
  const [mode, setMode] = useState<Mode>('pos');
  const [pos, setPos] = useState('SP');
  const [prospectAge, setProspectAge] = useState(25);
  const [recordScope, setRecordScope] = useState<'career' | 'season'>('career');
  const [recordCat, setRecordCat] = useState<LeagueRecordCategory>('hr');
  const teamById = new Map(state.teams.map((t) => [t.id, t]));
  const userTeam = state.teams.find((t) => t.id === state.userTeamId)!;
  const scoutCoach = userTeam.coaches.find((c) => c.role === 'scout');
  const scoutRating = getEffectiveScoutRating(userTeam, state);
  const scoutStyle = scoutCoach?.style;

  const posList = useMemo(() => {
    return state.players
      .filter((p) => p.teamId !== null && p.position === pos)
      .sort((a, b) => b.overall - a.overall)
      .slice(0, 10);
  }, [state.players, pos]);

  const prospects = useMemo(() => {
    return state.players
      .filter((p) => p.teamId !== null && p.age <= prospectAge)
      .map((p) => ({ p, est: parseFloat(displayScoutPotential(p, scoutRating, scoutStyle).split('~').pop() ?? '0') }))
      .sort((a, b) => b.est - a.est || b.p.overall - a.p.overall)
      .slice(0, 12);
  }, [state.players, prospectAge, scoutRating, scoutStyle]);

  const teamRows = useMemo(() => {
    const standings = getStandings(state.teams);
    return state.teams
      .map((t) => {
        const r = getTeamPowerRatings(state, t);
        const payroll = state.players.filter((p) => p.teamId === t.id).reduce((a, p) => a + p.salary, 0);
        const rank = standings.findIndex((s) => s.id === t.id) + 1;
        const young = state.players.filter((p) => p.teamId === t.id && p.age <= 24).sort((a, b) => b.potential - a.potential).slice(0, 5);
        const farm = young.length ? Math.round(young.reduce((a, p) => a + p.potential, 0) / young.length) : 0;
        return { t, r, payroll: Math.round(payroll), rank, farm };
      })
      .sort((a, b) => b.r.overall - a.r.overall);
  }, [state]);

  const allTime = useMemo(() => getAllTimeRecords(state), [state]);
  const achievements = useMemo(() => getAchievementStatuses(state), [state]);
  const claimableCount = achievements.filter((a) => a.cur >= a.goal && !a.claimed).length;

  const chip = (active: boolean) => `px-2 py-1 rounded-lg text-[11px] font-bold border ${active ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-400 border-slate-800'}`;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-5 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {([
          ['pos', '포지션'],
          ['prospect', '유망주'],
          ['team', '전력'],
          ['alltime', '역대기록'],
          ['goals', `업적${claimableCount > 0 ? `(${claimableCount})` : ''}`],
        ] as const).map(([id, label]) => (
          <button key={id} onClick={() => setMode(id)} className={`py-1.5 rounded-lg text-[10px] font-bold ${mode === id ? 'bg-sky-500 text-slate-950' : 'text-slate-400'}`}>
            {label}
          </button>
        ))}
      </div>

      {mode === 'pos' && (
        <section className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {POS_LIST.map((p) => (
              <button key={p} onClick={() => setPos(p)} className={chip(pos === p)}>{p}</button>
            ))}
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            {posList.length === 0 && <div className="text-xs text-slate-500 text-center py-6">해당 포지션 선수가 없습니다.</div>}
            {posList.map((p, i) => (
              <button key={p.id} onClick={() => onSelectPlayer(p.id)} className="w-full text-left px-3 py-2 border-t first:border-t-0 border-slate-800/80 hover:bg-slate-800/50">
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-5 text-slate-500 font-bold">{i + 1}</span>
                  <span className="font-bold truncate flex-1">{p.name}</span>
                  <span className="text-[10px] text-slate-400">{teamById.get(p.teamId ?? '')?.branding.shortName}</span>
                  <span className="text-emerald-300 font-bold w-8 text-right">{p.overall}</span>
                </div>
                <div className="pl-7 text-[10px] text-slate-400">{p.age}세 · {keyRatings(p)}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {mode === 'prospect' && (
        <section className="space-y-2">
          <div className="flex gap-1 items-center text-[11px] text-slate-400">
            나이 상한
            {[21, 23, 25, 28].map((a) => (
              <button key={a} onClick={() => setProspectAge(a)} className={chip(prospectAge === a)}>{a}세 이하</button>
            ))}
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            {prospects.map(({ p }, i) => (
              <button key={p.id} onClick={() => onSelectPlayer(p.id)} className="w-full text-left px-3 py-2 border-t first:border-t-0 border-slate-800/80 hover:bg-slate-800/50">
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-5 text-slate-500 font-bold">{i + 1}</span>
                  <span className="font-bold truncate flex-1">{p.name} <span className="text-[10px] text-slate-500">{p.position}</span></span>
                  <span className="text-[10px] text-slate-400">{teamById.get(p.teamId ?? '')?.branding.shortName}</span>
                  <span className="text-slate-200 w-7 text-right">{p.overall}</span>
                  <span className="text-amber-300 font-bold w-14 text-right">/{displayScoutPotential(p, scoutRating, scoutStyle)}</span>
                </div>
                <div className="pl-7 text-[10px] text-slate-400">{p.age}세 · 현재 OVR/예상 잠재력 (스카우트 추정)</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {mode === 'team' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[22px_1fr_34px_34px_34px_34px_40px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>#</span><span>구단</span><span className="text-right">종합</span><span className="text-right">타선</span><span className="text-right">투수</span><span className="text-right">수비</span><span className="text-right">유망</span>
          </div>
          {teamRows.map((x, i) => (
            <div key={x.t.id} className={`grid grid-cols-[22px_1fr_34px_34px_34px_34px_40px] items-center px-3 py-2 text-xs border-t border-slate-800/80 ${x.t.isUser ? 'bg-emerald-500/10' : ''}`}>
              <span className="text-slate-500 font-bold">{i + 1}</span>
              <div className="truncate">
                <span className="font-bold">{x.t.branding.shortName}</span>
                <span className="text-[10px] text-slate-500"> 순위 {x.rank}위 · 연봉 {x.payroll}억</span>
              </div>
              <span className="text-right text-emerald-300 font-bold">{x.r.overall}</span>
              <span className="text-right">{x.r.batting}</span>
              <span className="text-right">{x.r.pitching}</span>
              <span className="text-right">{x.r.defense}</span>
              <span className="text-right text-amber-300">{x.farm}</span>
            </div>
          ))}
          <div className="px-3 py-1.5 text-[10px] text-slate-500 border-t border-slate-800">유망 = 24세 이하 상위 5명 평균 잠재력 · 샐러리캡 {state.salaryCap}억</div>
        </section>
      )}

      {mode === 'alltime' && (
        <section className="space-y-2">
          <div className="grid grid-cols-2 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button onClick={() => setRecordScope('career')} className={`py-1 rounded-lg text-[11px] font-bold ${recordScope === 'career' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'}`}>
              통산 기록 TOP 10
            </button>
            <button onClick={() => setRecordScope('season')} className={`py-1 rounded-lg text-[11px] font-bold ${recordScope === 'season' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'}`}>
              단일시즌 기록 TOP 10
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {RECORD_CATS.map((c) => (
              <button key={c.id} onClick={() => setRecordCat(c.id)} className={chip(recordCat === c.id)}>{c.label}</button>
            ))}
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            {allTime[recordScope][recordCat].length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-6">아직 집계된 기록이 없습니다.</div>
            ) : (
              allTime[recordScope][recordCat].map((e, i) => {
                const isActive = state.players.some((p) => p.id === e.playerId);
                return (
                  <button
                    key={`${e.playerId}-${e.year ?? 'c'}-${i}`}
                    disabled={!isActive}
                    onClick={() => isActive && onSelectPlayer(e.playerId)}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-xs border-t first:border-t-0 border-slate-800/80 text-left ${isActive ? 'hover:bg-slate-800/50' : 'opacity-90'}`}
                  >
                    <span className={`w-5 font-black ${i === 0 ? 'text-amber-300' : 'text-slate-500'}`}>{i + 1}</span>
                    <div className="flex-1 min-w-0 truncate">
                      <span className="font-bold">{e.playerName}</span>{' '}
                      <span className="text-[10px] text-slate-400">{e.position} · {e.teamName}{e.year ? ` (${e.year})` : ''}{!isActive ? ' · 은퇴/이적' : ''}</span>
                    </div>
                    <span className={`font-black text-right ${i === 0 ? 'text-amber-300' : 'text-emerald-300'}`}>{e.value}</span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      )}

      {mode === 'goals' && (
        <section className="space-y-2">
          {(userTeam.clubTitles ?? []).length > 0 && (
            <div className="bg-slate-900 border border-amber-500/35 rounded-xl p-2.5 space-y-1">
              <div className="text-[10px] font-bold text-amber-300">보유 구단 칭호</div>
              <div className="flex flex-wrap gap-1">
                {(userTeam.clubTitles ?? []).map((t) => (
                  <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold">
                    🏅 {t}
                  </span>
                ))}
              </div>
            </div>
          )}
          {achievements.map((g) => {
            const pct = Math.min(100, Math.round((g.cur / g.goal) * 100));
            const done = g.cur >= g.goal;
            return (
              <div key={g.id} className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 space-y-1.5">
                <div className="flex justify-between items-center text-xs gap-2">
                  <span className={done ? 'text-emerald-300 font-bold' : 'text-slate-200'}>{done ? '🏆 ' : ''}{g.name}</span>
                  <span className="text-slate-400 shrink-0">{Math.min(g.cur, g.goal)}/{g.goal}</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className={`h-full ${done ? 'bg-emerald-400' : 'bg-sky-500'}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between text-[10px] gap-2 flex-wrap">
                  <span className="text-slate-400">
                    보상: +{g.rewardCash}억 · <b className="text-amber-300">+{g.rewardAp} AP</b> · 충성 +{g.rewardLoyalty} · 칭호 "{g.title}"
                    {g.unlockId && UNLOCK_MAP.get(g.unlockId) && (
                      <span className="text-sky-300 font-bold"> · 🔓 {UNLOCK_MAP.get(g.unlockId)!.name}</span>
                    )}
                  </span>
                  {g.claimed ? (
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-bold shrink-0">수령 완료</span>
                  ) : done && onClaimAchievement ? (
                    <button
                      onClick={() => onClaimAchievement(g.id)}
                      className="px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black shrink-0"
                    >
                      보상 받기
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
