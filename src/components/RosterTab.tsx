import React, { useState } from 'react';
import { Coach, GameState, Player, Strategy, Team } from '../types/game';
import { getEffectiveStrategy } from '../sim/engine';
import { Shield, SlidersHorizontal, Sparkles, Users } from 'lucide-react';

interface Props {
  state: GameState;
  userTeam: Team;
  onToggleControlMode: (mode: 'delegated' | 'manual') => void;
  onUpdateStrategy: (patch: Partial<Strategy>) => void;
  onAutoLineup: () => void;
  onToggleRosterLevel: (playerId: string) => void;
  onHireCoach: (coach: Coach) => void;
}

const roleLabels: Record<Coach['role'], string> = {
  manager: '감독',
  hitting: '타격코치',
  pitching: '투수코치',
  development: '육성코치',
  scout: '수석 스카우트',
};

export const RosterTab: React.FC<Props> = ({
  state,
  userTeam,
  onToggleControlMode,
  onUpdateStrategy,
  onAutoLineup,
  onToggleRosterLevel,
  onHireCoach,
}) => {
  const [sub, setSub] = useState<'batters' | 'pitchers' | 'strategy' | 'coaches'>('strategy');
  const myPlayers = state.players.filter((p) => p.teamId === userTeam.id);
  const batters = myPlayers.filter((p) => !p.isPitcher).sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);
  const pitchers = myPlayers.filter((p) => p.isPitcher).sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);
  const { strategy, synergy } = getEffectiveStrategy(userTeam);
  const manager = userTeam.coaches.find((c) => c.role === 'manager');

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'strategy', label: '전략/감독' },
          { id: 'batters', label: `타자 (${batters.length})` },
          { id: 'pitchers', label: `투수 (${pitchers.length})` },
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

      {sub === 'strategy' && (
        <div className="space-y-3">
          {/* Hybrid Control Mode */}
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

            <button
              onClick={onAutoLineup}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> AI 최적 라인업 · 선발 로테이션 자동 정렬
            </button>
          </section>

          {/* 4 Strategy Buttons */}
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

      {(sub === 'batters' || sub === 'pitchers') && (
        <section className="space-y-1.5">
          {(sub === 'batters' ? batters : pitchers).map((p: Player) => (
            <div
              key={p.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">{p.position}</span>
                  <span className="font-bold truncate">{p.name}</span>
                  {p.isForeign && <span className="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300">외</span>}
                  {p.injuryDays > 0 && <span className="text-[9px] px-1 rounded bg-rose-500/20 text-rose-300">부상 {p.injuryDays}일</span>}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  {p.age}세 · OVR <b className="text-slate-100">{p.overall}</b> · 피로 {Math.round(p.fatigue)}% · {p.salary}억({p.contractYears}년)
                  {p.isPitcher && p.pitcher
                    ? ` · 구${p.pitcher.stuff}/제${p.pitcher.control}/변${p.pitcher.breaking}`
                    : p.batter
                    ? ` · 컨${p.batter.contact}/파${p.batter.power}/선${p.batter.eye}`
                    : ''}
                </div>
              </div>
              <button
                onClick={() => onToggleRosterLevel(p.id)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  p.rosterLevel === 1
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {p.rosterLevel === 1 ? '1군' : '2군'}
              </button>
            </div>
          ))}
        </section>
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
    </div>
  );
};
