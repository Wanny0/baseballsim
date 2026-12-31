import React, { useState } from 'react';
import { GameState, Position, Team } from '../types/game';
import { getTeamPositionDepth, PositionDepthInfo } from '../sim/engine';
import { ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';

interface Props {
  state: GameState;
  userTeam: Team;
  onSelectPosition?: (filter: 'P' | 'C' | 'IF' | 'OF') => void;
  onInspectPlayer?: (playerId: string) => void;
}

const STATUS_STYLE: Record<PositionDepthInfo['status'], { badge: string; border: string; stroke: string; label: string }> = {
  shortage: {
    badge: 'bg-rose-500/20 text-rose-300',
    border: 'border-rose-500/50',
    stroke: '#fb7185',
    label: '부족',
  },
  weak: {
    badge: 'bg-amber-500/20 text-amber-300',
    border: 'border-amber-500/40',
    stroke: '#fbbf24',
    label: '보강',
  },
  solid: {
    badge: 'bg-slate-800 text-slate-300',
    border: 'border-slate-800',
    stroke: '#64748b',
    label: '적정',
  },
  strong: {
    badge: 'bg-emerald-500/20 text-emerald-300',
    border: 'border-emerald-500/40',
    stroke: '#34d399',
    label: '강점',
  },
};

const toPosFilter = (pos: Position): 'P' | 'C' | 'IF' | 'OF' => {
  if (pos === 'SP' || pos === 'RP') return 'P';
  if (pos === 'C') return 'C';
  if (pos === 'LF' || pos === 'CF' || pos === 'RF') return 'OF';
  return 'IF';
};

const FIELD_COORDS: Partial<Record<Position, { x: number; y: number }>> = {
  LF: { x: 64, y: 66 },
  CF: { x: 170, y: 38 },
  RF: { x: 276, y: 66 },
  '3B': { x: 86, y: 146 },
  SS: { x: 128, y: 108 },
  '2B': { x: 212, y: 108 },
  '1B': { x: 254, y: 146 },
  SP: { x: 170, y: 152 },
  C: { x: 170, y: 212 },
};

export const DepthChartCard: React.FC<Props> = ({ state, userTeam, onSelectPosition, onInspectPlayer }) => {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'field' | 'grid'>('field');
  const [selectedPos, setSelectedPos] = useState<Position | null>(null);

  const depth = getTeamPositionDepth(state, userTeam.id);
  const byPos = new Map(depth.map((d) => [d.position, d]));
  const urgent = depth.filter((d) => d.status === 'shortage' || d.status === 'weak');

  const getStarter = (pos: Position) => {
    const candidates = state.players
      .filter((p) => p.teamId === userTeam.id && p.position === pos)
      .sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);
    return candidates[0];
  };

  const renderSlot = (pos: Position) => {
    const info = byPos.get(pos);
    if (!info) return null;
    const st = STATUS_STYLE[info.status];
    return (
      <button
        key={pos}
        type="button"
        onClick={() => {
          setSelectedPos(pos);
          onSelectPosition?.(toPosFilter(pos));
        }}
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

  const activeInfo = selectedPos ? byPos.get(selectedPos) : null;
  const activeStarter = selectedPos ? getStarter(selectedPos) : null;

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 text-left min-w-0"
        >
          <span className="text-xs font-bold text-slate-100">포지션별 뎁스 차트</span>
          {urgent.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold shrink-0">
              보강필요 {urgent.length}
            </span>
          )}
          {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {open && (
          <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-[10px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setView('field')}
              className={`px-2 py-0.5 rounded ${view === 'field' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
            >
              필드
            </button>
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`px-2 py-0.5 rounded ${view === 'grid' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'}`}
            >
              표
            </button>
          </div>
        )}
      </div>

      {open && (
        <div className="space-y-2">
          {view === 'field' ? (
            <div className="space-y-2">
              <div className="rounded-xl overflow-hidden border border-emerald-500/25 bg-slate-950">
                <svg viewBox="0 0 340 245" className="w-full h-auto block select-none">
                  <defs>
                    <radialGradient id="fieldGrass" cx="50%" cy="88%" r="92%">
                      <stop offset="0%" stopColor="#059669" />
                      <stop offset="65%" stopColor="#047857" />
                      <stop offset="100%" stopColor="#064e3b" />
                    </radialGradient>
                  </defs>
                  <rect x="0" y="0" width="340" height="245" fill="#091512" />
                  {/* Outfield Fan */}
                  <path d="M 170 232 L 16 78 Q 170 -26 324 78 Z" fill="url(#fieldGrass)" stroke="#065f46" strokeWidth="2" />
                  {/* Mowed stripes */}
                  <path d="M 170 232 L 62 34 Q 112 10 156 6 Z" fill="#10b981" fillOpacity="0.08" />
                  <path d="M 170 232 L 222 10 Q 270 26 296 50 Z" fill="#10b981" fillOpacity="0.08" />
                  {/* Foul Lines */}
                  <line x1="170" y1="226" x2="22" y2="78" stroke="#e2e8f0" strokeOpacity="0.55" strokeWidth="1.4" />
                  <line x1="170" y1="226" x2="318" y2="78" stroke="#e2e8f0" strokeOpacity="0.55" strokeWidth="1.4" />
                  {/* Infield Dirt Diamond */}
                  <path d="M 170 90 L 254 156 L 170 226 L 86 156 Z" fill="#92400e" fillOpacity="0.68" stroke="#b45309" strokeOpacity="0.5" strokeWidth="1.5" />
                  {/* Infield Grass */}
                  <polygon points="170,114 226,156 170,198 114,156" fill="#059669" />
                  {/* Bases */}
                  <rect x="166" y="106" width="8" height="8" transform="rotate(45 170 110)" fill="#f8fafc" />
                  <rect x="242" y="152" width="8" height="8" transform="rotate(45 246 156)" fill="#f8fafc" />
                  <rect x="90" y="152" width="8" height="8" transform="rotate(45 94 156)" fill="#f8fafc" />
                  <polygon points="165,220 175,220 175,226 170,231 165,226" fill="#f8fafc" />
                  {/* Pitcher's Mound */}
                  <circle cx="170" cy="156" r="10" fill="#92400e" fillOpacity="0.9" />
                  <rect x="166" y="155" width="8" height="2" fill="#f8fafc" />

                  {/* Position Pins */}
                  {(Object.keys(FIELD_COORDS) as Position[]).map((pos) => {
                    const coord = FIELD_COORDS[pos]!;
                    const info = byPos.get(pos);
                    if (!info) return null;
                    const st = STATUS_STYLE[info.status];
                    const isSel = selectedPos === pos;
                    return (
                      <g
                        key={pos}
                        transform={`translate(${coord.x}, ${coord.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedPos(pos);
                          onSelectPosition?.(toPosFilter(pos));
                        }}
                      >
                        {(info.status === 'shortage' || isSel) && (
                          <rect
                            x="-30"
                            y="-20"
                            width="60"
                            height="40"
                            rx="10"
                            fill="none"
                            stroke={isSel ? '#e2e8f0' : st.stroke}
                            strokeOpacity={isSel ? 0.9 : 0.55}
                            strokeWidth={isSel ? 2.4 : 1.6}
                          />
                        )}
                        <rect
                          x="-27"
                          y="-17"
                          width="54"
                          height="34"
                          rx="8"
                          fill="#0f172a"
                          fillOpacity="0.9"
                          stroke={st.stroke}
                          strokeWidth="1.8"
                        />
                        <text x="0" y="-4" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="800">
                          {pos} · {info.bestOvr || '-'}
                        </text>
                        <text x="0" y="9" textAnchor="middle" fill="#cbd5e1" fontSize="7.8">
                          1군{info.firstCount}/2군{info.secondCount}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* RP & DH compact row */}
              <div className="grid grid-cols-2 gap-1.5">
                {renderSlot('RP')}
                {renderSlot('DH')}
              </div>

              {/* Selected Starter Quick Info Pill */}
              {activeInfo && (
                <div className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[11px] gap-2">
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-emerald-300 mr-1">[{activeInfo.position}]</span>
                    <span className="text-slate-200">
                      {activeStarter ? `${activeStarter.name} (OVR ${activeStarter.overall})` : '선수 없음'}
                    </span>
                    <span className="text-slate-500 text-[10px] ml-1">· 리그평균 {activeInfo.leagueAvgBestOvr.toFixed(0)}</span>
                  </div>
                  {activeStarter && onInspectPlayer && (
                    <button
                      type="button"
                      onClick={() => onInspectPlayer(activeStarter.id)}
                      className="shrink-0 px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold"
                    >
                      상세
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="bg-emerald-950/25 border border-emerald-500/20 rounded-xl p-2 space-y-1.5">
                <div className="text-[9px] font-semibold text-emerald-300/80 text-center">외야 (OF)</div>
                <div className="grid grid-cols-3 gap-1.5">{(['LF', 'CF', 'RF'] as Position[]).map(renderSlot)}</div>
              </div>
              <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-2 space-y-1.5">
                <div className="text-[9px] font-semibold text-amber-300/80 text-center">내야 (IF)</div>
                <div className="grid grid-cols-4 gap-1.5">{(['3B', 'SS', '2B', '1B'] as Position[]).map(renderSlot)}</div>
              </div>
              <div className="bg-sky-950/20 border border-sky-500/20 rounded-xl p-2 space-y-1.5">
                <div className="text-[9px] font-semibold text-sky-300/80 text-center">투수 · 포수 · 지명타자</div>
                <div className="grid grid-cols-4 gap-1.5">{(['SP', 'RP', 'C', 'DH'] as Position[]).map(renderSlot)}</div>
              </div>
            </>
          )}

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
              전 포지션 뎁스가 안정적입니다. (괄호/우측 숫자는 리그 평균 주전 OVR)
            </div>
          )}
        </div>
      )}
    </section>
  );
};
