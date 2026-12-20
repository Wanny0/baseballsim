import React, { useState } from 'react';
import { BatterPosition, Coach, GameState, Player, Strategy, Team } from '../types/game';
import { getEffectiveStrategy, getPlayerBattingMetrics, getPlayerPitchingMetrics } from '../sim/engine';
import { ChevronUp, ChevronDown, Shield, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import { PlayerModal } from './PlayerModal';

interface Props {
  state: GameState;
  userTeam: Team;
  onToggleControlMode: (mode: 'delegated' | 'manual') => void;
  onUpdateStrategy: (patch: Partial<Strategy>) => void;
  onAutoLineup: () => void;
  onToggleRosterLevel: (playerId: string) => void;
  onHireCoach: (coach: Coach) => void;
  onMoveLineup: (index: number, dir: -1 | 1) => void;
  onSwapIntoLineup: (playerId: string) => void;
  onChangeBatterPosition: (playerId: string, pos: BatterPosition) => void;
  onSetPitcherRole: (playerId: string, role: 'SP' | 'RP' | 'CL') => void;
  onMoveRotation: (index: number, dir: -1 | 1) => void;
  onToggleTradeBlock: (playerId: string) => void;
}

const roleLabels: Record<Coach['role'], string> = {
  manager: '감독',
  hitting: '타격코치',
  pitching: '투수코치',
  development: '육성코치',
  scout: '수석 스카우트',
};

const BATTER_POSITIONS: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

export const RosterTab: React.FC<Props> = ({
  state,
  userTeam,
  onToggleControlMode,
  onUpdateStrategy,
  onAutoLineup,
  onToggleRosterLevel,
  onHireCoach,
  onMoveLineup,
  onSwapIntoLineup,
  onChangeBatterPosition,
  onSetPitcherRole,
  onMoveRotation,
  onToggleTradeBlock,
}) => {
  const [sub, setSub] = useState<'batters' | 'pitchers' | 'strategy' | 'coaches'>('batters');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const myPlayers = state.players.filter((p) => p.teamId === userTeam.id);
  const byId = new Map(myPlayers.map((p) => [p.id, p]));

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
      <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'batters', label: '타순/후보' },
          { id: 'pitchers', label: '투수/역할' },
          { id: 'strategy', label: '전략/감독' },
          { id: 'coaches', label: '코치진' },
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

      {sub === 'batters' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-emerald-300">선발 타순 (1~9번)</span>
            <button onClick={onAutoLineup} className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> 최적 정렬
            </button>
          </div>
          <section className="space-y-1.5">
            {lineupPlayers.map((p, idx) => {
              const m = getPlayerBattingMetrics(p.stats);
              return (
                <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex items-center gap-2 text-xs">
                  <div className="flex flex-col items-center w-6 shrink-0">
                    <button onClick={() => onMoveLineup(idx, -1)} disabled={idx === 0} className="text-slate-400 disabled:opacity-20"><ChevronUp className="w-3.5 h-3.5" /></button>
                    <span className="text-[11px] font-black text-emerald-400">{idx + 1}</span>
                    <button onClick={() => onMoveLineup(idx, 1)} disabled={idx === lineupPlayers.length - 1} className="text-slate-400 disabled:opacity-20"><ChevronDown className="w-3.5 h-3.5" /></button>
                  </div>
                  <select
                    value={p.position}
                    onChange={(e) => onChangeBatterPosition(p.id, e.target.value as BatterPosition)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] font-bold shrink-0"
                  >
                    {BATTER_POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>{pos}</option>
                    ))}
                  </select>
                  <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                    <div className="font-bold truncate flex items-center gap-1">
                      {p.name}
                      {p.isForeign && <span className="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300">외</span>}
                      {p.onTradeBlock && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">블록</span>}
                      {p.injuryDays > 0 && <span className="text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">부상</span>}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      OVR <b className="text-slate-200">{p.overall}</b> · {p.stats.ab > 0 ? `${m.avg.toFixed(3)} ${p.stats.hr}HR` : '기록없음'} · 피로 {Math.round(p.fatigue)}%
                    </div>
                  </button>
                </div>
              );
            })}
          </section>

          <div className="text-xs font-bold text-slate-300 px-1 pt-1">후보 / 2군 타자 ({benchBatters.length}명)</div>
          <section className="space-y-1.5">
            {benchBatters.map((p) => (
              <div key={p.id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2 text-xs">
                <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                  <div className="font-bold truncate flex items-center gap-1">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800">{p.position}</span>
                    {p.name}
                    {p.onTradeBlock && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">블록</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {p.age}세 · OVR <b className="text-slate-200">{p.overall}</b> · {p.rosterLevel === 1 ? '1군 후보' : '2군'}
                  </div>
                </button>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => onSwapIntoLineup(p.id)}
                    className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold"
                  >
                    선발투입
                  </button>
                  <button
                    onClick={() => onToggleRosterLevel(p.id)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold"
                  >
                    {p.rosterLevel === 1 ? '2군' : '1군'}
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {sub === 'pitchers' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-sky-300">선발 로테이션 (1~5선발)</span>
            <button onClick={onAutoLineup} className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> 최적 정렬
            </button>
          </div>
          <section className="space-y-1.5">
            {rotationPlayers.map((p, idx) => {
              const m = getPlayerPitchingMetrics(p.stats);
              return (
                <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2 flex items-center gap-2 text-xs">
                  <div className="flex flex-col items-center w-6 shrink-0">
                    <button onClick={() => onMoveRotation(idx, -1)} disabled={idx === 0} className="text-slate-400 disabled:opacity-20"><ChevronUp className="w-3.5 h-3.5" /></button>
                    <span className="text-[11px] font-black text-sky-400">{idx + 1}</span>
                    <button onClick={() => onMoveRotation(idx, 1)} disabled={idx === rotationPlayers.length - 1} className="text-slate-400 disabled:opacity-20"><ChevronDown className="w-3.5 h-3.5" /></button>
                  </div>
                  <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                    <div className="font-bold truncate flex items-center gap-1">
                      <span className="text-[10px] px-1 rounded bg-sky-500/20 text-sky-300">선발</span>
                      {p.name}
                      {p.isForeign && <span className="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300">외</span>}
                      {p.onTradeBlock && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">블록</span>}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      OVR <b>{p.overall}</b> · {p.stats.ipOuts > 0 ? `${p.stats.wins}승 ERA ${m.era.toFixed(2)}` : '기록없음'} · 피로 {Math.round(p.fatigue)}%
                    </div>
                  </button>
                  <select
                    value="SP"
                    onChange={(e) => onSetPitcherRole(p.id, e.target.value as 'SP' | 'RP' | 'CL')}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] font-bold"
                  >
                    <option value="SP">선발</option>
                    <option value="RP">중간</option>
                    <option value="CL">마무리</option>
                  </select>
                </div>
              );
            })}
          </section>

          <div className="text-xs font-bold text-rose-300 px-1 pt-1">마무리 투수 (CL)</div>
          {closerPlayer ? (
            <div className="bg-slate-900 border border-rose-500/30 rounded-xl p-2.5 flex items-center justify-between text-xs">
              <button className="text-left flex-1 min-w-0" onClick={() => setSelectedPlayerId(closerPlayer.id)}>
                <div className="font-bold flex items-center gap-1.5">
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">마무리</span>
                  {closerPlayer.name}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  OVR {closerPlayer.overall} · {closerPlayer.stats.saves}세이브 · ERA {getPlayerPitchingMetrics(closerPlayer.stats).era.toFixed(2)}
                </div>
              </button>
              <select
                value="CL"
                onChange={(e) => onSetPitcherRole(closerPlayer.id, e.target.value as 'SP' | 'RP' | 'CL')}
                className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] font-bold"
              >
                <option value="SP">선발</option>
                <option value="RP">중간</option>
                <option value="CL">마무리</option>
              </select>
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 px-1">지정된 마무리 투수가 없습니다. 아래 중간 투수에서 역할을 마무리로 변경하세요.</div>
          )}

          <div className="text-xs font-bold text-slate-300 px-1 pt-1">중간계투 / 2군 투수 ({bullpenPitchers.length}명)</div>
          <section className="space-y-1.5">
            {bullpenPitchers.map((p) => (
              <div key={p.id} className="bg-slate-900/70 border border-slate-800 rounded-xl p-2 flex items-center justify-between gap-2 text-xs">
                <button className="flex-1 min-w-0 text-left" onClick={() => setSelectedPlayerId(p.id)}>
                  <div className="font-bold truncate flex items-center gap-1">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800">중간</span>
                    {p.name}
                    {p.onTradeBlock && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">블록</span>}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {p.age}세 · OVR {p.overall} · {p.rosterLevel === 1 ? '1군' : '2군'} · 피로 {Math.round(p.fatigue)}%
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <select
                    value="RP"
                    onChange={(e) => onSetPitcherRole(p.id, e.target.value as 'SP' | 'RP' | 'CL')}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] font-bold"
                  >
                    <option value="SP">선발</option>
                    <option value="RP">중간</option>
                    <option value="CL">마무리</option>
                  </select>
                  <button
                    onClick={() => onToggleRosterLevel(p.id)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold"
                  >
                    {p.rosterLevel === 1 ? '2군' : '1군'}
                  </button>
                </div>
              </div>
            ))}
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
              <span className="text-[11px] text-emerald-300 font-semibold">
                감독 궁합 {Math.round(synergy * 100)}%
              </span>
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
              {
                key: 'offense' as const,
                label: '공격 성향',
                options: [
                  { v: 'bigball', l: '빅볼(장타)' },
                  { v: 'balanced', l: '밸런스' },
                  { v: 'smallball', l: '스몰볼' },
                ],
              },
              {
                key: 'baserunning' as const,
                label: '주루 성향',
                options: [
                  { v: 'aggressive', l: '적극 도루' },
                  { v: 'balanced', l: '표준' },
                  { v: 'conservative', l: '안정 주루' },
                ],
              },
              {
                key: 'starterHook' as const,
                label: '선발 교체 타이밍',
                options: [
                  { v: 'quick', l: '조기 강판' },
                  { v: 'normal', l: '표준' },
                  { v: 'long', l: '이닝 이터' },
                ],
              },
              {
                key: 'bullpen' as const,
                label: '불펜 운용',
                options: [
                  { v: 'fixed', l: '고정 보직' },
                  { v: 'situational', l: '상황별 투입' },
                ],
              },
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
                          active
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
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

      {sub === 'coaches' && (
        <div className="space-y-3">
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-emerald-400" /> 현재 코칭스태프
            </h3>
            {userTeam.coaches.map((c) => (
              <div key={c.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-emerald-400 font-semibold">{roleLabels[c.role]}</span>
                  <div className="font-bold flex items-center gap-1">
                    {c.name}
                    {c.formerPlayerId && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">레전드</span>}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    능력 {c.rating} · 연봉 {c.salary}억
                    {c.role === 'manager' && ` · 성향 ${c.tendency.offense}/${c.tendency.starterHook}`}
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-sky-400" /> 코치 영입 시장
            </h3>
            {state.coachPool.map((c) => (
              <div key={c.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">
                    [{roleLabels[c.role]}] {c.name}{' '}
                    {c.formerPlayerId && <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">은퇴스타</span>}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    능력 {c.rating} · 연봉 {c.salary}억
                    {c.role === 'manager' && ` · 성향 ${c.tendency.offense}/${c.tendency.starterHook}`}
                  </div>
                </div>
                <button
                  onClick={() => onHireCoach(c)}
                  className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-[11px]"
                >
                  선임
                </button>
              </div>
            ))}
          </section>
        </div>
      )}

      {modalPlayer && (
        <PlayerModal
          player={modalPlayer}
          teamName={userTeam.branding.fullName}
          isUserPlayer
          onClose={() => setSelectedPlayerId(null)}
          onToggleTradeBlock={onToggleTradeBlock}
        />
      )}
    </div>
  );
};
