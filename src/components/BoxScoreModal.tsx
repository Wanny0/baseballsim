import React from 'react';
import { GameLogSummary, Team } from '../types/game';
import { X, Trophy, Users } from 'lucide-react';

interface Props {
  log: GameLogSummary;
  home?: Team;
  away?: Team;
  onClose: () => void;
}

export const BoxScoreModal: React.FC<Props> = ({ log, home, away, onClose }) => {
  const awayInnings = log.inningScores?.away ?? [];
  const homeInnings = log.inningScores?.home ?? [];
  const totalInnings = Math.max(9, awayInnings.length, homeInnings.length);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] font-semibold text-emerald-400">
              {log.isPostseason ? log.seriesLabel ?? '포스트시즌' : `정규시즌 Day ${log.day}`}
            </div>
            <h3 className="text-lg font-bold mt-0.5">
              {away?.branding.shortName ?? '원정'} {log.awayScore} : {log.homeScore} {home?.branding.shortName ?? '홈'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300">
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
            <div key={idx} className="text-xs bg-slate-950/50 border border-slate-800/80 rounded-lg px-2.5 py-1.5 text-slate-200">
              • {h}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
