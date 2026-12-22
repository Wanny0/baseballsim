import React, { useState } from 'react';
import { GameState, Position, Team } from '../types/game';
import { getTeamPositionDepth, PositionDepthInfo } from '../sim/engine';
import { ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';

interface Props {
  state: GameState;
  userTeam: Team;
  onSelectPosition?: (filter: 'P' | 'C' | 'IF' | 'OF') => void;
}

const STATUS_STYLE: Record<PositionDepthInfo['status'], { badge: string; border: string; label: string }> = {
  shortage: {
    badge: 'bg-rose-500/20 text-rose-300',
    border: 'border-rose-500/50',
    label: '부족',
  },
  weak: {
    badge: 'bg-amber-500/20 text-amber-300',
    border: 'border-amber-500/40',
    label: '보강',
  },
  solid: {
    badge: 'bg-slate-800 text-slate-300',
    border: 'border-slate-800',
    label: '적정',
  },
  strong: {
    badge: 'bg-emerald-500/20 text-emerald-300',
    border: 'border-emerald-500/40',
    label: '강점',
  },
};

const toPosFilter = (pos: Position): 'P' | 'C' | 'IF' | 'OF' => {
  if (pos === 'SP' || pos === 'RP') return 'P';
  if (pos === 'C') return 'C';
  if (pos === 'LF' || pos === 'CF' || pos === 'RF') return 'OF';
  return 'IF';
};

export const DepthChartCard: React.FC<Props> = ({ state, userTeam, onSelectPosition }) => {
  const [open, setOpen] = useState(true);
  const depth = getTeamPositionDepth(state, userTeam.id);
  const byPos = new Map(depth.map((d) => [d.position, d]));
  const urgent = depth.filter((d) => d.status === 'shortage' || d.status === 'weak');

  const renderSlot = (pos: Position) => {
    const info = byPos.get(pos);
    if (!info) return null;
    const st = STATUS_STYLE[info.status];
    return (
      <button
        key={pos}
        type="button"
        onClick={() => onSelectPosition?.(toPosFilter(pos))}
        className={`bg-slate-950/80 border ${st.border} rounded-xl p-1.5 text-left transition active:scale-95 hover:bg-slate-900`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-black text-slate-100">{pos}</span>
          <span className={`text-[9px] font-bold px-1 py-0.2 rounded ${st.badge}`}>{st.label}</span>
        </div>
        <div className="text-[10px] text-slate-300 mt-0.5 truncate">
          OVR <b className="text-slate-100">{info.bestOvr || '-'}</b>
          <span className="text-slate-500 ml-0.5">({info.leagueAvgBestOvr.toFixed(0)})</span>
        </div>
        <div className="text-[9px] text-slate-400">
          1군 {info.firstCount} · 2군 {info.secondCount}
          {info.totalCount < info.minRecommended && (
            <span className="text-rose-300 ml-0.5">/{info.minRecommended}+</span>
          )}
        </div>
      </button>
    );
  };

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-slate-100">포지션별 뎁스 차트</span>
          {urgent.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">
              보강필요 {urgent.length}
            </span>
          )}
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>

      {open && (
        <div className="space-y-2">
          {/* Outfield Row */}
          <div className="bg-emerald-950/25 border border-emerald-500/20 rounded-xl p-2 space-y-1.5">
            <div className="text-[9px] font-semibold text-emerald-300/80 text-center">외야 (OF)</div>
            <div className="grid grid-cols-3 gap-1.5">{(['LF', 'CF', 'RF'] as Position[]).map(renderSlot)}</div>
          </div>

          {/* Infield Row */}
          <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-2 space-y-1.5">
            <div className="text-[9px] font-semibold text-amber-300/80 text-center">내야 (IF)</div>
            <div className="grid grid-cols-4 gap-1.5">{(['3B', 'SS', '2B', '1B'] as Position[]).map(renderSlot)}</div>
          </div>

          {/* Battery & DH Row */}
          <div className="bg-sky-950/20 border border-sky-500/20 rounded-xl p-2 space-y-1.5">
            <div className="text-[9px] font-semibold text-sky-300/80 text-center">투수 · 포수 · 지명타자</div>
            <div className="grid grid-cols-4 gap-1.5">{(['SP', 'RP', 'C', 'DH'] as Position[]).map(renderSlot)}</div>
          </div>

          {/* Urgent Summary Bar */}
          {urgent.length > 0 ? (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-2.5 py-1.5 text-[10px] text-rose-200 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-rose-300" />
              <span className="truncate">
                우선 보강: <b>{urgent.map((u) => `${u.position}(${u.status === 'shortage' ? '인원부족' : '전력열세'})`).join(', ')}</b>
              </span>
            </div>
          ) : (
            <div className="text-[10px] text-emerald-300 text-center bg-emerald-500/10 border border-emerald-500/20 rounded-xl py-1">
              전 포지션 뎁스가 안정적입니다. (괄호 안 숫자는 리그 평균 주전 OVR)
            </div>
          )}
        </div>
      )}
    </section>
  );
};
