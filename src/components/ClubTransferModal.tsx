import React from 'react';
import { GameState, Team } from '../types/game';
import { formatCash, getStandings } from '../sim/engine';
import { TeamLogo } from './TeamVisuals';
import { useBackHandler } from '../utils/backNav';
import { X, ArrowRightLeft, Trophy, Briefcase } from 'lucide-react';

interface Props {
  state: GameState;
  userTeam: Team;
  onTransfer: (targetTeamId: string) => void;
  onClose: () => void;
}

export const ClubTransferModal: React.FC<Props> = ({ state, userTeam, onTransfer, onClose }) => {
  useBackHandler(true, onClose);
  const standings = getStandings(state.teams);
  const stints = state.gmCareer?.stints ?? [];

  const getTeamAvgOvr = (teamId: string): number => {
    const l1 = state.players.filter((p) => p.teamId === teamId && p.rosterLevel === 1);
    if (l1.length === 0) return 50;
    return Math.round(l1.reduce((acc, p) => acc + p.overall, 0) / l1.length);
  };

  const targets = standings
    .map((t, idx) => ({ team: t, rank: idx + 1, avgOvr: getTeamAvgOvr(t.id) }))
    .filter((x) => x.team.id !== userTeam.id);

  const challengeBadge = (rank: number, avgOvr: number) => {
    if (rank >= 8 || avgOvr <= 56) {
      return { label: '리빌딩 도전', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
    }
    if (rank <= 3 || avgOvr >= 63) {
      return { label: '강팀 계승', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    }
    return { label: '중위권 도약', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-3.5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold flex items-center gap-1.5">
              <ArrowRightLeft className="w-4 h-4 text-amber-300" /> 감독·단장 사퇴 및 타구단 이적
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              현재 시즌(<b>{state.year}년 {state.day}일차</b>)과 리그 기록을 그대로 유지한 채 다른 구단으로 부임합니다.
              기존 구단은 AI가 이어받아 운영합니다.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current club & career stints */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <TeamLogo branding={userTeam.branding} size={32} />
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">현재 소속: {userTeam.branding.fullName}</div>
                <div className="text-[10px] text-slate-400">
                  통산 우승 <b className="text-amber-300">{userTeam.championships}회</b> · 운영 {userTeam.history.length}시즌 · 자금 {formatCash(userTeam.finances.cash, 1)}
                </div>
              </div>
            </div>
            <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              이적 가능
            </span>
          </div>

          {stints.length > 0 && (
            <div className="pt-2 border-t border-slate-800/80 space-y-1">
              <div className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                <Briefcase className="w-3 h-3 text-sky-300" /> 이전 경력 ({stints.length}개 구단)
              </div>
              <div className="space-y-1">
                {stints.map((st, idx) => (
                  <div key={`${st.teamId}-${idx}`} className="text-[10px] text-slate-400 flex items-center justify-between">
                    <span>
                      {st.teamName} ({st.startYear}~{st.endYear}, {st.seasons}시즌)
                    </span>
                    <span className="text-amber-300 font-semibold">우승 {st.championships}회</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Target clubs */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-300 px-0.5">부임 가능한 구단 선택 ({targets.length}팀)</div>
          {targets.map(({ team, rank, avgOvr }) => {
            const badge = challengeBadge(rank, avgOvr);
            return (
              <div
                key={team.id}
                className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <TeamLogo branding={team.branding} size={36} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-black text-slate-100 truncate">{team.branding.fullName}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>현재 <b className="text-slate-200">{rank}위</b> ({team.record.wins}승 {team.record.losses}패)</span>
                      <span>평균 OVR <b className="text-emerald-300">{avgOvr}</b></span>
                      <span>자금 <b className="text-amber-300">{formatCash(team.finances.cash, 0, true)}</b></span>
                      {team.championships > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold">
                          <Trophy className="w-2.5 h-2.5" /> {team.championships}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `${userTeam.branding.fullName}에서 사퇴하고 ${team.branding.fullName} 단장으로 이동할까요?\n\n· 현재 시즌(${state.year}년 ${state.day}일차)과 리그 기록은 그대로 유지됩니다.\n· 기존 구단은 AI 감독이 이어받아 운영합니다.`,
                      )
                    ) {
                      onTransfer(team.id);
                    }
                  }}
                  className="shrink-0 px-2.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[10px] transition active:scale-95"
                >
                  사퇴 후 이동
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
