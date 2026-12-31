import React, { useState } from 'react';
import { BatterPosition, GameState } from '../types/game';
import { PlayerRatingPatch, getClubReputation, getPlayerBattingMetrics, getPlayerPitchingMetrics, getStandings, getTeamPowerRatings, getTeamStatsSummary } from '../sim/engine';
import { REGIONS } from '../data/world';
import { Trophy, Award } from 'lucide-react';
import { PlayerModal } from './PlayerModal';
import { EmblemVector } from './TeamVisuals';
import { LeagueRankings } from './LeagueRankings';

interface Props {
  state: GameState;
  onClaimAchievement?: (id: string) => void;
  onGoTradePlayer?: (playerId: string) => void;
  onChangePrimaryPosition?: (playerId: string, pos: BatterPosition) => void;
  proUnlocked?: boolean;
  onOpenProStore?: () => void;
  onEditPlayerRatings?: (playerId: string, patch: PlayerRatingPatch) => void;
}

export const RecordsTab: React.FC<Props> = ({ state, onClaimAchievement, onGoTradePlayer, onChangePrimaryPosition, proUnlocked, onOpenProStore, onEditPlayerRatings }) => {
  const [sub, setSub] = useState<'standings' | 'team' | 'bat' | 'pit' | 'rank' | 'history'>('standings');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [teamSub, setTeamSub] = useState<'power' | 'stats'>('power');
  const [compareTeamId, setCompareTeamId] = useState<string>(state.teams.find((t) => !t.isUser)?.id ?? state.teams[0]?.id ?? '');
  const [powerSort, setPowerSort] = useState<{ key: 'overall' | 'batting' | 'pitching' | 'defense' | 'coaching'; dir: 'asc' | 'desc' }>({ key: 'overall', dir: 'desc' });
  const [standSort, setStandSort] = useState<{ key: 'wins' | 'losses' | 'draws' | 'pct' | 'gb'; dir: 'asc' | 'desc' }>({ key: 'pct', dir: 'desc' });
  const [teamSort, setTeamSort] = useState<{ key: 'avg' | 'hr' | 'diff' | 'era' | 'loyalty'; dir: 'asc' | 'desc' }>({ key: 'avg', dir: 'desc' });
  const [batSort, setBatSort] = useState<{ key: 'avg' | 'hr' | 'rbi' | 'ops'; dir: 'asc' | 'desc' }>({ key: 'ops', dir: 'desc' });
  const [pitSort, setPitSort] = useState<{ key: 'era' | 'wins' | 'saves' | 'holds' | 'so'; dir: 'asc' | 'desc' }>({ key: 'era', dir: 'asc' });

  const standings = getStandings(state.teams);
  const teamById = new Map(state.teams.map((t) => [t.id, t]));
  const leader = standings[0];

  const toggleStandSort = (key: typeof standSort.key) => {
    const defaultDir = key === 'losses' || key === 'gb' ? 'asc' : 'desc';
    setStandSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: defaultDir }));
  };
  const toggleTeamSort = (key: typeof teamSort.key) => {
    const defaultDir = key === 'era' ? 'asc' : 'desc';
    setTeamSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: defaultDir }));
  };
  const toggleBatSort = (key: typeof batSort.key) => {
    setBatSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }));
  };
  const togglePitSort = (key: typeof pitSort.key) => {
    const defaultDir = key === 'era' ? 'asc' : 'desc';
    setPitSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: defaultDir }));
  };
  const arrow = (active: boolean, dir: 'asc' | 'desc') => (active ? (dir === 'desc' ? '▼' : '▲') : '');

  const sortedStandings = [...standings].sort((a, b) => {
    const aG = a.record.wins + a.record.losses;
    const bG = b.record.wins + b.record.losses;
    const aPct = aG > 0 ? a.record.wins / aG : 0;
    const bPct = bG > 0 ? b.record.wins / bG : 0;
    const aGb = ((leader.record.wins - a.record.wins) + (a.record.losses - leader.record.losses)) / 2;
    const bGb = ((leader.record.wins - b.record.wins) + (b.record.losses - leader.record.losses)) / 2;
    const val = (t: typeof a, pct: number, gb: number) =>
      standSort.key === 'wins'
        ? t.record.wins
        : standSort.key === 'losses'
        ? t.record.losses
        : standSort.key === 'draws'
        ? t.record.draws
        : standSort.key === 'gb'
        ? gb
        : pct;
    const diff = val(a, aPct, aGb) - val(b, bPct, bGb);
    return standSort.dir === 'asc' ? diff : -diff;
  });

  const sortedTeamStats = [...standings]
    .map((t) => ({ team: t, ts: getTeamStatsSummary(state, t) }))
    .sort((a, b) => {
      const getV = (x: typeof a) =>
        teamSort.key === 'avg'
          ? x.ts.teamAvg
          : teamSort.key === 'hr'
          ? x.ts.teamHr
          : teamSort.key === 'diff'
          ? x.ts.runDiff
          : teamSort.key === 'era'
          ? x.ts.teamEra
          : x.team.fanLoyalty;
      const diff = getV(a) - getV(b);
      return teamSort.dir === 'asc' ? diff : -diff;
    });

  const batters = state.players
    .filter((p) => !p.isPitcher && p.stats.ab >= 20)
    .sort((a, b) => {
      const ma = getPlayerBattingMetrics(a.stats);
      const mb = getPlayerBattingMetrics(b.stats);
      const va = batSort.key === 'avg' ? ma.avg : batSort.key === 'hr' ? a.stats.hr : batSort.key === 'rbi' ? a.stats.rbi : ma.ops;
      const vb = batSort.key === 'avg' ? mb.avg : batSort.key === 'hr' ? b.stats.hr : batSort.key === 'rbi' ? b.stats.rbi : mb.ops;
      const diff = va - vb;
      return batSort.dir === 'asc' ? diff : -diff;
    })
    .slice(0, 15);

  const pitchers = state.players
    .filter((p) => p.isPitcher && p.stats.ipOuts >= 12)
    .sort((a, b) => {
      const eraA = (a.stats.er * 27) / a.stats.ipOuts;
      const eraB = (b.stats.er * 27) / b.stats.ipOuts;
      const va = pitSort.key === 'era' ? eraA : pitSort.key === 'wins' ? a.stats.wins : pitSort.key === 'saves' ? a.stats.saves : pitSort.key === 'holds' ? (a.stats.holds ?? 0) : a.stats.soPitched;
      const vb = pitSort.key === 'era' ? eraB : pitSort.key === 'wins' ? b.stats.wins : pitSort.key === 'saves' ? b.stats.saves : pitSort.key === 'holds' ? (b.stats.holds ?? 0) : b.stats.soPitched;
      const diff = va - vb;
      return pitSort.dir === 'asc' ? diff : -diff;
    })
    .slice(0, 15);

  const modalPlayer = selectedPlayerId ? state.players.find((p) => p.id === selectedPlayerId) : null;

  return (
    <div className="space-y-3">
      <div className="sticky-subbar grid grid-cols-6 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'standings', label: '순위표' },
          { id: 'team', label: '팀기록' },
          { id: 'bat', label: '타자' },
          { id: 'pit', label: '투수' },
          { id: 'rank', label: '랭킹' },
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
          <div className="grid grid-cols-[22px_1fr_32px_32px_28px_42px_34px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>#</span>
            <span>구단 (항목 클릭 정렬)</span>
            <button onClick={() => toggleStandSort('wins')} className={`text-right ${standSort.key === 'wins' ? 'text-emerald-300' : ''}`}>
              승{arrow(standSort.key === 'wins', standSort.dir)}
            </button>
            <button onClick={() => toggleStandSort('losses')} className={`text-right ${standSort.key === 'losses' ? 'text-emerald-300' : ''}`}>
              패{arrow(standSort.key === 'losses', standSort.dir)}
            </button>
            <button onClick={() => toggleStandSort('draws')} className={`text-right ${standSort.key === 'draws' ? 'text-emerald-300' : ''}`}>
              무{arrow(standSort.key === 'draws', standSort.dir)}
            </button>
            <button onClick={() => toggleStandSort('pct')} className={`text-right ${standSort.key === 'pct' ? 'text-emerald-300' : ''}`}>
              승률{arrow(standSort.key === 'pct', standSort.dir)}
            </button>
            <button onClick={() => toggleStandSort('gb')} className={`text-right ${standSort.key === 'gb' ? 'text-emerald-300' : ''}`}>
              차{arrow(standSort.key === 'gb', standSort.dir)}
            </button>
          </div>
          {sortedStandings.map((t, i) => {
            const g = t.record.wins + t.record.losses;
            const pct = g > 0 ? (t.record.wins / g).toFixed(3) : '.000';
            const gbVal = ((leader.record.wins - t.record.wins) + (t.record.losses - leader.record.losses)) / 2;
            const gb = gbVal <= 0 ? '-' : gbVal.toFixed(1);
            const rep = getClubReputation(state, t);
            const regInfo = REGIONS.find((r) => r.id === t.regionId);
            return (
              <div
                key={t.id}
                className={`grid grid-cols-[22px_1fr_32px_32px_28px_42px_34px] items-center px-3 py-2 text-xs border-t border-slate-800/80 ${
                  t.isUser ? 'bg-emerald-500/10 font-bold' : ''
                }`}
              >
                <span className={i < 5 ? 'text-amber-300 font-bold' : 'text-slate-500'}>{i + 1}</span>
                <div className="min-w-0">
                  <span className="truncate flex items-center gap-1.5">
                    <EmblemVector emblem={t.branding.emblem} accentColor={t.branding.secondaryColor} size={15} />
                    <span className="truncate">{t.branding.fullName}</span>
                  </span>
                  <div className="text-[9px] text-slate-400 font-normal truncate pl-5">
                    평판 {rep.grade} · {regInfo?.fanCultureLabel ?? '일반형'} · 충성 {Math.round(t.fanLoyalty)} / 열기 {Math.round(t.fanInterest ?? 55)}
                  </div>
                </div>
                <span className="text-right">{t.record.wins}</span>
                <span className="text-right text-slate-400">{t.record.losses}</span>
                <span className="text-right text-slate-500">{t.record.draws}</span>
                <span className="text-right">{pct}</span>
                <span className="text-right text-slate-400">{gb}</span>
              </div>
            );
          })}
        </section>
      )}

      {sub === 'team' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setTeamSub('power')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition ${teamSub === 'power' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'}`}
            >
              예상 전력 · 육각형 비교
            </button>
            <button
              onClick={() => setTeamSub('stats')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition ${teamSub === 'stats' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'}`}
            >
              시즌 팀 성적표
            </button>
          </div>

          {teamSub === 'power' && (() => {
            const userTeam = state.teams.find((t) => t.id === state.userTeamId) ?? state.teams[0];
            const rawComp = state.teams.find((t) => t.id === compareTeamId);
            const compTeam =
              rawComp && !rawComp.isUser
                ? rawComp
                : state.teams.find((t) => !t.isUser) ?? userTeam;
            const uPow = getTeamPowerRatings(state, userTeam);
            const cPow = getTeamPowerRatings(state, compTeam);
            const axes: { key: keyof typeof uPow; label: string }[] = [
              { key: 'overall', label: '종합' },
              { key: 'batting', label: '타격' },
              { key: 'pitching', label: '투수' },
              { key: 'defense', label: '수비' },
              { key: 'speed', label: '주루' },
              { key: 'coaching', label: '코치' },
            ];
            const cx = 110, cy = 100, rad = 68;
            const norm = (v: number) => Math.max(0.18, Math.min(1, (v - 40) / 45));
            const ptAt = (idx: number, ratio: number) => {
              const ang = -Math.PI / 2 + (idx * Math.PI) / 3;
              return `${(cx + Math.cos(ang) * rad * ratio).toFixed(1)},${(cy + Math.sin(ang) * rad * ratio).toFixed(1)}`;
            };
            const poly = (vals: typeof uPow) => axes.map((a, i) => ptAt(i, norm(vals[a.key]))).join(' ');
            const powerRows = [...state.teams]
              .map((t) => ({ team: t, pow: getTeamPowerRatings(state, t) }))
              .sort((a, b) => {
                const diff = a.pow[powerSort.key] - b.pow[powerSort.key];
                return powerSort.dir === 'asc' ? diff : -diff;
              });
            const togglePowerSort = (key: typeof powerSort.key) => {
              setPowerSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }));
            };
            return (
              <>
                <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-200">구단 전력 육각형 비교</span>
                    <select
                      value={compTeam.id}
                      onChange={(e) => setCompareTeamId(e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-sky-300 font-semibold"
                    >
                      {state.teams
                        .filter((t) => t.id !== userTeam.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            vs {t.branding.shortName} ({t.branding.baseName})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-center gap-4 text-[11px]">
                    <span className="flex items-center gap-1 text-emerald-300 font-bold">
                      <i className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" /> {userTeam.branding.shortName} (OVR {uPow.overall})
                    </span>
                    <span className="flex items-center gap-1 text-sky-300 font-bold">
                      <i className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" /> {compTeam.branding.shortName} (OVR {cPow.overall})
                    </span>
                  </div>
                  <div className="flex justify-center">
                    <svg viewBox="0 0 220 200" className="w-full max-w-[230px] h-auto">
                      {[0.33, 0.66, 1].map((lv) => (
                        <polygon
                          key={lv}
                          points={axes.map((_, i) => ptAt(i, lv)).join(' ')}
                          fill="none"
                          stroke="#334155"
                          strokeWidth="1"
                        />
                      ))}
                      {axes.map((a, i) => {
                        const [lx, ly] = ptAt(i, 1.22).split(',').map(Number);
                        return (
                          <g key={a.key}>
                            <line x1={cx} y1={cy} x2={ptAt(i, 1).split(',')[0]} y2={ptAt(i, 1).split(',')[1]} stroke="#334155" strokeWidth="1" />
                            <text x={lx} y={ly + 3} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
                              {a.label}
                            </text>
                          </g>
                        );
                      })}
                      <polygon points={poly(cPow)} fill="#38bdf8" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="2" />
                      <polygon points={poly(uPow)} fill="#34d399" fillOpacity="0.28" stroke="#34d399" strokeWidth="2" />
                    </svg>
                  </div>
                  <div className="grid grid-cols-6 gap-1 text-center text-[10px] bg-slate-950/60 rounded-xl p-2 border border-slate-800">
                    {axes.map((a) => (
                      <div key={a.key}>
                        <div className="text-slate-400">{a.label}</div>
                        <div className="font-bold text-emerald-300">{uPow[a.key]}</div>
                        <div className="text-sky-300">{cPow[a.key]}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                  <div className="grid grid-cols-[1fr_36px_36px_36px_36px_36px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
                    <span>구단 (탭하여 비교)</span>
                    <button onClick={() => togglePowerSort('overall')} className={`text-right ${powerSort.key === 'overall' ? 'text-emerald-300' : ''}`}>
                      총{arrow(powerSort.key === 'overall', powerSort.dir)}
                    </button>
                    <button onClick={() => togglePowerSort('batting')} className={`text-right ${powerSort.key === 'batting' ? 'text-emerald-300' : ''}`}>
                      타{arrow(powerSort.key === 'batting', powerSort.dir)}
                    </button>
                    <button onClick={() => togglePowerSort('pitching')} className={`text-right ${powerSort.key === 'pitching' ? 'text-emerald-300' : ''}`}>
                      투{arrow(powerSort.key === 'pitching', powerSort.dir)}
                    </button>
                    <button onClick={() => togglePowerSort('defense')} className={`text-right ${powerSort.key === 'defense' ? 'text-emerald-300' : ''}`}>
                      수{arrow(powerSort.key === 'defense', powerSort.dir)}
                    </button>
                    <button onClick={() => togglePowerSort('coaching')} className={`text-right ${powerSort.key === 'coaching' ? 'text-emerald-300' : ''}`}>
                      코{arrow(powerSort.key === 'coaching', powerSort.dir)}
                    </button>
                  </div>
                  {powerRows.map(({ team: t, pow }) => (
                    <button
                      key={t.id}
                      onClick={() => !t.isUser && setCompareTeamId(t.id)}
                      className={`w-full grid grid-cols-[1fr_36px_36px_36px_36px_36px] items-center px-3 py-2 text-[11px] border-t border-slate-800/80 text-left ${
                        t.isUser ? 'bg-emerald-500/10 font-bold' : t.id === compTeam.id ? 'bg-sky-500/10' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        <EmblemVector emblem={t.branding.emblem} accentColor={t.branding.secondaryColor} size={14} />
                        <span className="truncate">{t.branding.shortName}</span>
                      </span>
                      <span className="text-right font-bold text-amber-300">{pow.overall}</span>
                      <span className="text-right text-emerald-300">{pow.batting}</span>
                      <span className="text-right text-sky-300">{pow.pitching}</span>
                      <span className="text-right text-slate-300">{pow.defense}</span>
                      <span className="text-right text-slate-400">{pow.coaching}</span>
                    </button>
                  ))}
                </section>
              </>
            );
          })()}

          {teamSub === 'stats' && (
            <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="grid grid-cols-[1fr_44px_34px_40px_44px_36px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
                <span>구단 (클릭 정렬)</span>
                <button onClick={() => toggleTeamSort('avg')} className={`text-right ${teamSort.key === 'avg' ? 'text-emerald-300' : ''}`}>
                  타율{arrow(teamSort.key === 'avg', teamSort.dir)}
                </button>
                <button onClick={() => toggleTeamSort('hr')} className={`text-right ${teamSort.key === 'hr' ? 'text-emerald-300' : ''}`}>
                  HR{arrow(teamSort.key === 'hr', teamSort.dir)}
                </button>
                <button onClick={() => toggleTeamSort('diff')} className={`text-right ${teamSort.key === 'diff' ? 'text-emerald-300' : ''}`}>
                  득실{arrow(teamSort.key === 'diff', teamSort.dir)}
                </button>
                <button onClick={() => toggleTeamSort('era')} className={`text-right ${teamSort.key === 'era' ? 'text-emerald-300' : ''}`}>
                  ERA{arrow(teamSort.key === 'era', teamSort.dir)}
                </button>
                <button onClick={() => toggleTeamSort('loyalty')} className={`text-right ${teamSort.key === 'loyalty' ? 'text-emerald-300' : ''}`}>
                  팬심{arrow(teamSort.key === 'loyalty', teamSort.dir)}
                </button>
              </div>
              {sortedTeamStats.map(({ team: t, ts }) => (
                <div
                  key={t.id}
                  className={`grid grid-cols-[1fr_44px_34px_40px_44px_36px] items-center px-3 py-2.5 text-[11px] border-t border-slate-800/80 ${
                    t.isUser ? 'bg-emerald-500/10 font-bold' : ''
                  }`}
                >
                  <span className="truncate flex items-center gap-1.5">
                    <EmblemVector emblem={t.branding.emblem} accentColor={t.branding.secondaryColor} size={14} />
                    <span className="truncate">{t.branding.shortName}</span>
                  </span>
                  <span className="text-right text-emerald-300">{ts.teamAvg.toFixed(3)}</span>
                  <span className="text-right">{ts.teamHr}</span>
                  <span className={`text-right ${ts.runDiff >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {ts.runDiff >= 0 ? `+${ts.runDiff}` : ts.runDiff}
                  </span>
                  <span className="text-right text-sky-300">{ts.teamEra.toFixed(2)}</span>
                  <span className="text-right text-slate-300">{Math.round(t.fanLoyalty)}</span>
                </div>
              ))}
            </section>
          )}
        </div>
      )}

      {sub === 'bat' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_44px_34px_38px_46px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>선수 (항목 클릭 정렬)</span>
            <button onClick={() => toggleBatSort('avg')} className={`text-right ${batSort.key === 'avg' ? 'text-emerald-300' : ''}`}>
              타율{arrow(batSort.key === 'avg', batSort.dir)}
            </button>
            <button onClick={() => toggleBatSort('hr')} className={`text-right ${batSort.key === 'hr' ? 'text-emerald-300' : ''}`}>
              HR{arrow(batSort.key === 'hr', batSort.dir)}
            </button>
            <button onClick={() => toggleBatSort('rbi')} className={`text-right ${batSort.key === 'rbi' ? 'text-emerald-300' : ''}`}>
              타점{arrow(batSort.key === 'rbi', batSort.dir)}
            </button>
            <button onClick={() => toggleBatSort('ops')} className={`text-right ${batSort.key === 'ops' ? 'text-emerald-300' : ''}`}>
              OPS{arrow(batSort.key === 'ops', batSort.dir)}
            </button>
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
                  className="w-full grid grid-cols-[1fr_44px_34px_38px_46px] items-center px-3 py-2 text-xs border-t border-slate-800/80 text-left hover:bg-slate-800/50"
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
          <div className="grid grid-cols-[1fr_42px_26px_26px_26px_34px] text-[10px] text-slate-400 bg-slate-950/60 px-3 py-2 font-semibold">
            <span>선수 (항목 클릭 정렬)</span>
            <button onClick={() => togglePitSort('era')} className={`text-right ${pitSort.key === 'era' ? 'text-emerald-300' : ''}`}>
              ERA{arrow(pitSort.key === 'era', pitSort.dir)}
            </button>
            <button onClick={() => togglePitSort('wins')} className={`text-right ${pitSort.key === 'wins' ? 'text-emerald-300' : ''}`}>
              승{arrow(pitSort.key === 'wins', pitSort.dir)}
            </button>
            <button onClick={() => togglePitSort('saves')} className={`text-right ${pitSort.key === 'saves' ? 'text-emerald-300' : ''}`}>
              세{arrow(pitSort.key === 'saves', pitSort.dir)}
            </button>
            <button onClick={() => togglePitSort('holds')} className={`text-right ${pitSort.key === 'holds' ? 'text-emerald-300' : ''}`}>
              홀{arrow(pitSort.key === 'holds', pitSort.dir)}
            </button>
            <button onClick={() => togglePitSort('so')} className={`text-right ${pitSort.key === 'so' ? 'text-emerald-300' : ''}`}>
              SO{arrow(pitSort.key === 'so', pitSort.dir)}
            </button>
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
                  className="w-full grid grid-cols-[1fr_42px_26px_26px_26px_34px] items-center px-3 py-2 text-xs border-t border-slate-800/80 text-left hover:bg-slate-800/50"
                >
                  <div className="truncate">
                    <span className="font-bold">{p.name}</span>{' '}
                    <span className="text-[10px] text-slate-400">{teamById.get(p.teamId ?? '')?.branding.shortName}</span>
                  </div>
                  <span className="text-right text-sky-300 font-bold">{m.era.toFixed(2)}</span>
                  <span className="text-right">{p.stats.wins}</span>
                  <span className="text-right text-rose-300">{p.stats.saves}</span>
                  <span className="text-right text-amber-300">{p.stats.holds ?? 0}</span>
                  <span className="text-right text-slate-300">{p.stats.soPitched}</span>
                </button>
              );
            })
          )}
        </section>
      )}

      {sub === 'rank' && <LeagueRankings state={state} onSelectPlayer={setSelectedPlayerId} />}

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
                  const x = (i / Math.max(1, pts.length - 1)) * (w - 24) + 12;
                  const y = h - 10 - ((v - minV) / Math.max(1, maxV - minV)) * (h - 20);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
            const winPcts = pts.map((p) => (p.wins + p.losses > 0 ? (p.wins / (p.wins + p.losses)) * 100 : 50));
            const loyalties = pts.map((p) => p.fanLoyalty ?? 60);
            const cashes = pts.map((p) => p.cashEnd);
            const maxCash = Math.max(100, ...cashes);
            const bestRank = Math.min(...hist.map((p) => p.rank));
            const avgWinPct = (
              hist.reduce((acc, p) => acc + (p.wins + p.losses > 0 ? p.wins / (p.wins + p.losses) : 0.5), 0) / hist.length
            ).toFixed(3);
            const rankPts = pts.map((p, i) => {
              const x = (i / Math.max(1, pts.length - 1)) * (w - 28) + 14;
              const y = 12 + ((Math.max(1, Math.min(10, p.rank)) - 1) / 9) * (62 - 24);
              return { x, y, rank: p.rank, year: p.year };
            });
            return (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">구단 추이 ({pts[0].year}~{pts[pts.length - 1].year})</span>
                  <div className="flex gap-2 text-[10px]">
                    <span className="text-emerald-400">● 승률</span>
                    <span className="text-amber-300">● 자금</span>
                    <span className="text-sky-400">● 팬심</span>
                  </div>
                </div>

                {/* KPI Chips */}
                <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-1.5">
                    <div className="text-[9px] text-slate-400">최고 순위</div>
                    <b className="text-amber-300">{bestRank}위</b>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-1.5">
                    <div className="text-[9px] text-slate-400">평균 승률</div>
                    <b className="text-emerald-300">{avgWinPct}</b>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-1.5">
                    <div className="text-[9px] text-slate-400">통산 우승</div>
                    <b className="text-sky-300">{ut?.championships ?? 0}회</b>
                  </div>
                </div>

                {/* Season Rank Trend SVG (1위 top ~ 10위 bottom) */}
                <div className="bg-slate-950/70 rounded-xl border border-slate-800 p-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>시즌 순위 추이 (1위 상단)</span>
                    <span className="text-amber-300 font-semibold">최근 {pts[pts.length - 1].rank}위</span>
                  </div>
                  <svg viewBox={`0 0 ${w} 68`} className="w-full h-[68px]">
                    <line x1="14" y1="12" x2={w - 14} y2="12" stroke="#1e293b" strokeWidth="1" />
                    <line x1="14" y1="31" x2={w - 14} y2="31" stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
                    <line x1="14" y1="50" x2={w - 14} y2="50" stroke="#1e293b" strokeWidth="1" />
                    <polyline
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="2"
                      points={rankPts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ')}
                    />
                    {rankPts.map((pt) => (
                      <g key={pt.year}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={pt.rank === 1 ? 4 : 3}
                          fill={pt.rank <= 5 ? '#34d399' : '#fbbf24'}
                          stroke="#0f172a"
                          strokeWidth="1"
                        />
                        <text x={pt.x} y={Math.max(9, pt.y - 5)} textAnchor="middle" fill="#cbd5e1" fontSize="7.5" fontWeight="700">
                          {pt.rank}
                        </text>
                        <text x={pt.x} y="65" textAnchor="middle" fill="#64748b" fontSize="7">
                          {String(pt.year).slice(-2)}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Win% / Cash / Loyalty Multi-line Chart */}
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
                  {a.goldenGloves && a.goldenGloves.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-800/70">
                      <div className="text-[10px] font-bold text-yellow-300 mb-1">🧤 골든글러브 수상자</div>
                      <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-300">
                        {a.goldenGloves.map((gg) => (
                          <div key={gg.position} className="bg-slate-900/90 rounded px-2 py-1 truncate">
                            <span className="text-yellow-300 font-bold">{gg.position}</span> {gg.playerName}
                            <span className="text-slate-500">({gg.teamName})</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>

          {(() => {
            const ut = state.teams.find((t) => t.id === state.userTeamId);
            const retired = ut?.retiredNumbers ?? [];
            if (retired.length === 0) return null;
            const attPct = Math.min(12, Math.round(retired.length * 1.5 * 10) / 10);
            const famePts = Math.min(16, retired.length * 2);
            return (
              <section className="bg-slate-900 border border-yellow-500/35 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-yellow-300 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" /> 구단 영구결번 · 명예의 전당
                  </h3>
                  <span className="text-[9px] text-emerald-300 font-semibold">관중 +{attPct}% · 명성 +{famePts}</span>
                </div>
                <div className="space-y-1.5">
                  {retired.map((r) => (
                    <div key={r.id} className="bg-slate-950/70 border border-yellow-500/25 rounded-xl px-2.5 py-2 flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center font-black text-sm shrink-0 border-2"
                        style={{
                          backgroundColor: ut?.branding.primaryColor ?? '#1e293b',
                          borderColor: ut?.branding.secondaryColor ?? '#fbbf24',
                          color: '#fef3c7',
                        }}
                      >
                        {r.number}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {r.playerName} <span className="text-[10px] text-slate-400 font-normal">({r.position} · {r.retiredYear}년)</span>
                        </div>
                        <div className="text-[10px] text-amber-300 truncate">{r.careerLine}{r.awardsSummary ? ` · ${r.awardsSummary}` : ''}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })()}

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

      {modalPlayer && (() => {
        const isUserP = Boolean(state.teams.find((t) => t.id === modalPlayer.teamId)?.isUser);
        return (
          <PlayerModal
            player={modalPlayer}
            teamName={teamById.get(modalPlayer.teamId ?? '')?.branding.fullName ?? 'FA'}
            primaryColor={teamById.get(modalPlayer.teamId ?? '')?.branding.primaryColor}
            secondaryColor={teamById.get(modalPlayer.teamId ?? '')?.branding.secondaryColor}
            isUserPlayer={isUserP}
            onGoTrade={onGoTradePlayer}
            onChangePrimaryPosition={isUserP ? onChangePrimaryPosition : undefined}
            options={state.options}
            proUnlocked={proUnlocked}
            onOpenProStore={onOpenProStore}
            onEditPlayerRatings={onEditPlayerRatings}
            onClose={() => setSelectedPlayerId(null)}
          />
        );
      })()}
    </div>
  );
};
