import React from 'react';
import { GameLogSummary, Team } from '../types/game';
import { X, Trophy, Users } from 'lucide-react';
import { TeamLogo } from './TeamVisuals';
import { useBackHandler } from '../utils/backNav';

interface Props {
  log: GameLogSummary;
  home?: Team;
  away?: Team;
  onClose: () => void;
}

const highlightIcon = (text: string): string => {
  if (text.includes('홈런') || text.includes('HR')) return '💣';
  if (text.includes('삼진') || text.includes('완투') || text.includes('무실점') || text.includes('호투')) return '🔥';
  if (text.includes('끝내기') || text.includes('역전') || text.includes('결승')) return '⭐';
  return '•';
};

export const BoxScoreModal: React.FC<Props> = ({ log, home, away, onClose }) => {
  useBackHandler(true, onClose);
  const awayInnings = log.inningScores?.away ?? [];
  const homeInnings = log.inningScores?.home ?? [];
  const totalInnings = Math.max(9, awayInnings.length, homeInnings.length);

  // Build cumulative scoring flow data for SVG chart
  const cumAway: number[] = [];
  const cumHome: number[] = [];
  let sumA = 0;
  let sumH = 0;
  for (let i = 0; i < Math.max(awayInnings.length, homeInnings.length); i++) {
    sumA += awayInnings[i] ?? 0;
    sumH += homeInnings[i] ?? 0;
    cumAway.push(sumA);
    cumHome.push(sumH);
  }
  const maxRuns = Math.max(4, sumA, sumH, log.awayScore, log.homeScore);
  const chartW = 280;
  const chartH = 76;
  const toX = (idx: number, len: number) => 16 + (idx / Math.max(1, len - 1)) * (chartW - 32);
  const toY = (runs: number) => chartH - 16 - (runs / maxRuns) * (chartH - 28);
  const awayLine = cumAway.map((r, i) => `${toX(i, cumAway.length).toFixed(1)},${toY(r).toFixed(1)}`).join(' ');
  const homeLine = cumHome.map((r, i) => `${toX(i, cumHome.length).toFixed(1)},${toY(r).toFixed(1)}`).join(' ');

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-3.5 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="text-[11px] font-semibold text-emerald-400">
              {log.isPostseason ? log.seriesLabel ?? '포스트시즌' : `정규시즌 Day ${log.day}`}
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-1.5">
                {away && <TeamLogo branding={away.branding} size={38} />}
                <span className="font-bold text-sm">{away?.branding.shortName ?? '원정'}</span>
                <span className="text-xl font-black text-amber-300">{log.awayScore}</span>
              </div>
              <span className="text-slate-500 font-bold">:</span>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black text-emerald-300">{log.homeScore}</span>
                <span className="font-bold text-sm">{home?.branding.shortName ?? '홈'}</span>
                {home && <TeamLogo branding={home.branding} size={38} />}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inning-by-inning Scoreboard */}
        {awayInnings.length > 0 && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 overflow-x-auto">
            <table className="w-full text-[11px] text-center">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="text-left py-1 pr-2">팀</th>
                  {Array.from({ length: totalInnings }).map((_, i) => (
                    <th key={i} className="px-1">{i + 1}</th>
                  ))}
                  <th className="pl-2 font-bold text-slate-200">R</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-800/60">
                  <td className="text-left py-1.5 pr-2 font-bold text-slate-200">{away?.branding.shortName}</td>
                  {Array.from({ length: totalInnings }).map((_, i) => (
                    <td key={i} className="px-1 text-slate-300">{awayInnings[i] ?? '-'}</td>
                  ))}
                  <td className="pl-2 font-black text-amber-300">{log.awayScore}</td>
                </tr>
                <tr>
                  <td className="text-left py-1.5 pr-2 font-bold text-slate-200">{home?.branding.shortName}</td>
                  {Array.from({ length: totalInnings }).map((_, i) => (
                    <td key={i} className="px-1 text-slate-300">{homeInnings[i] ?? '-'}</td>
                  ))}
                  <td className="pl-2 font-black text-emerald-300">{log.homeScore}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Cumulative Inning Scoring Flow Chart */}
        {cumAway.length > 1 && (
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-slate-300">이닝별 득점 흐름</span>
              <div className="flex items-center gap-2.5">
                <span className="text-amber-300">● {away?.branding.shortName ?? '원정'}</span>
                <span className="text-emerald-300">● {home?.branding.shortName ?? '홈'}</span>
              </div>
            </div>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-[76px]">
              {[0, 0.5, 1].map((t) => {
                const y = chartH - 16 - t * (chartH - 28);
                return <line key={t} x1="16" y1={y} x2={chartW - 16} y2={y} stroke="#1e293b" strokeWidth="1" />;
              })}
              <polyline fill="none" stroke="#fbbf24" strokeWidth="2" points={awayLine} />
              <polyline fill="none" stroke="#34d399" strokeWidth="2" points={homeLine} />
              {cumAway.map((r, i) => (
                <circle key={`a-${i}`} cx={toX(i, cumAway.length)} cy={toY(r)} r="2.4" fill="#fbbf24" />
              ))}
              {cumHome.map((r, i) => (
                <circle key={`h-${i}`} cx={toX(i, cumHome.length)} cy={toY(r)} r="2.4" fill="#34d399" />
              ))}
              {cumAway.map((_, i) => (
                <text key={`lbl-${i}`} x={toX(i, cumAway.length)} y={chartH - 3} textAnchor="middle" fill="#64748b" fontSize="8">
                  {i + 1}회
                </text>
              ))}
            </svg>
          </div>
        )}

        <div className="flex items-center justify-between text-xs bg-slate-950/60 border border-slate-800 rounded-xl p-3">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Users className="w-3.5 h-3.5 text-sky-400" /> 관중 {log.attendance.toLocaleString()}명
          </span>
          {log.topPerformer && (
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Trophy className="w-3.5 h-3.5" /> {log.topPerformer}
            </span>
          )}
        </div>

        <div className="space-y-1">
          <div className="text-[11px] font-bold text-slate-400">주요 하이라이트</div>
          {log.highlights.map((h, idx) => (
            <div key={idx} className="text-xs bg-slate-950/50 border border-slate-800/80 rounded-lg px-2.5 py-1.5 text-slate-200 flex items-start gap-1.5">
              <span className="shrink-0">{highlightIcon(h)}</span>
              <span>{h}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
