import React from 'react';
import { Player, Team } from '../types/game';
import {
  calcTradeValue,
  displayScoutPotential,
  getEffectiveDefense,
  getPlayerBattingMetrics,
  getPlayerPitchingMetrics,
} from '../sim/engine';
import { X } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { useBackHandler } from '../utils/backNav';

interface Props {
  left: Player;
  right: Player;
  leftTeamName: string;
  rightTeamName: string;
  leftPrimaryColor?: string;
  leftSecondaryColor?: string;
  rightPrimaryColor?: string;
  rightSecondaryColor?: string;
  aiMode?: Team['aiMode'];
  scoutRating?: number;
  scoutStyle?: string;
  onInspectPlayer?: (player: Player) => void;
  onClose: () => void;
}

interface CompareRow {
  label: string;
  leftVal: number;
  rightVal: number;
  leftText: string;
  rightText: string;
  maxVal?: number;
  lowerIsBetter?: boolean;
}

export const PlayerCompareCard: React.FC<Props> = ({
  left,
  right,
  leftTeamName,
  rightTeamName,
  leftPrimaryColor,
  leftSecondaryColor,
  rightPrimaryColor,
  rightSecondaryColor,
  aiMode = 'balanced',
  scoutRating = 60,
  scoutStyle,
  onInspectPlayer,
  onClose,
}) => {
  useBackHandler(true, onClose);
  const leftVal = calcTradeValue(left, aiMode);
  const rightVal = calcTradeValue(right, aiMode);

  const coreRows: CompareRow[] = [
    { label: 'OVR', leftVal: left.overall, rightVal: right.overall, leftText: `${left.overall}`, rightText: `${right.overall}`, maxVal: 95 },
    { label: '잠재력', leftVal: left.potential, rightVal: right.potential, leftText: `${displayScoutPotential(left, scoutRating, scoutStyle)}`, rightText: `${displayScoutPotential(right, scoutRating, scoutStyle)}`, maxVal: 95 },
    { label: '나이', leftVal: left.age, rightVal: right.age, leftText: `${left.age}세`, rightText: `${right.age}세`, maxVal: 42, lowerIsBetter: true },
    { label: '연봉(억)', leftVal: left.salary, rightVal: right.salary, leftText: `${left.salary}억`, rightText: `${right.salary}억`, maxVal: 25, lowerIsBetter: true },
    { label: '트레이드 가치', leftVal, rightVal, leftText: `${leftVal}`, rightText: `${rightVal}`, maxVal: Math.max(leftVal, rightVal, 50) },
  ];

  const ratingRows: CompareRow[] = [];
  if (!left.isPitcher && !right.isPitcher && left.batter && right.batter) {
    const ld = getEffectiveDefense(left).effective;
    const rd = getEffectiveDefense(right).effective;
    ratingRows.push(
      { label: '컨택', leftVal: left.batter.contact, rightVal: right.batter.contact, leftText: `${left.batter.contact}`, rightText: `${right.batter.contact}`, maxVal: 95 },
      { label: '파워', leftVal: left.batter.power, rightVal: right.batter.power, leftText: `${left.batter.power}`, rightText: `${right.batter.power}`, maxVal: 95 },
      { label: '선구안', leftVal: left.batter.eye, rightVal: right.batter.eye, leftText: `${left.batter.eye}`, rightText: `${right.batter.eye}`, maxVal: 95 },
      { label: '주루', leftVal: left.batter.speed, rightVal: right.batter.speed, leftText: `${left.batter.speed}`, rightText: `${right.batter.speed}`, maxVal: 95 },
      { label: '수비', leftVal: ld, rightVal: rd, leftText: `${ld}`, rightText: `${rd}`, maxVal: 95 },
    );
  } else if (left.isPitcher && right.isPitcher && left.pitcher && right.pitcher) {
    ratingRows.push(
      { label: '구위', leftVal: left.pitcher.stuff, rightVal: right.pitcher.stuff, leftText: `${left.pitcher.stuff}`, rightText: `${right.pitcher.stuff}`, maxVal: 95 },
      { label: '제구', leftVal: left.pitcher.control, rightVal: right.pitcher.control, leftText: `${left.pitcher.control}`, rightText: `${right.pitcher.control}`, maxVal: 95 },
      { label: '변화구', leftVal: left.pitcher.breaking, rightVal: right.pitcher.breaking, leftText: `${left.pitcher.breaking}`, rightText: `${right.pitcher.breaking}`, maxVal: 95 },
      { label: '체력', leftVal: left.pitcher.stamina, rightVal: right.pitcher.stamina, leftText: `${left.pitcher.stamina}`, rightText: `${right.pitcher.stamina}`, maxVal: 95 },
    );
  }

  const formatStatLine = (p: Player) => {
    if (p.isPitcher) {
      const m = getPlayerPitchingMetrics(p.stats);
      return `${p.stats.wins}승 ${p.stats.losses}패 ${p.stats.saves}세 · ${m.ip}이닝 · ERA ${m.era.toFixed(2)} · WHIP ${m.whip.toFixed(2)}`;
    }
    const m = getPlayerBattingMetrics(p.stats);
    return `타율 ${m.avg.toFixed(3)} · ${p.stats.hr}HR · ${p.stats.rbi}타점 · OPS ${m.ops.toFixed(3)}`;
  };

  const renderRow = (r: CompareRow) => {
    const leftBetter = r.lowerIsBetter ? r.leftVal < r.rightVal : r.leftVal > r.rightVal;
    const rightBetter = r.lowerIsBetter ? r.rightVal < r.leftVal : r.rightVal > r.leftVal;
    const max = r.maxVal ?? Math.max(r.leftVal, r.rightVal, 1);
    const lPct = Math.min(100, Math.max(4, (r.leftVal / max) * 100));
    const rPct = Math.min(100, Math.max(4, (r.rightVal / max) * 100));
    return (
      <div key={r.label} className="space-y-0.5">
        <div className="grid grid-cols-3 items-center text-[11px]">
          <span className={`font-bold ${leftBetter ? 'text-emerald-300' : rightBetter ? 'text-rose-300/90' : 'text-slate-200'}`}>
            {r.leftText}
          </span>
          <span className="text-center text-[10px] text-slate-400">{r.label}</span>
          <span className={`text-right font-bold ${rightBetter ? 'text-emerald-300' : leftBetter ? 'text-rose-300/90' : 'text-slate-200'}`}>
            {r.rightText}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 h-1.5">
          <div className="bg-slate-800 rounded-full overflow-hidden flex justify-end">
            <div
              className={`h-full rounded-full ${leftBetter ? 'bg-emerald-400' : rightBetter ? 'bg-rose-400/70' : 'bg-slate-500'}`}
              style={{ width: `${lPct}%` }}
            />
          </div>
          <div className="bg-slate-800 rounded-full overflow-hidden flex justify-start">
            <div
              className={`h-full rounded-full ${rightBetter ? 'bg-emerald-400' : leftBetter ? 'bg-rose-400/70' : 'bg-slate-500'}`}
              style={{ width: `${rPct}%` }}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-900 border border-sky-500/40 rounded-2xl p-3 space-y-2.5 shadow-lg">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-sky-300">1:1 선수 비교</span>
        <button
          onClick={onClose}
          className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
          aria-label="비교 닫기"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Header */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <button
          type="button"
          onClick={() => onInspectPlayer?.(left)}
          className="text-left bg-slate-950/70 border border-slate-800 rounded-xl p-2 hover:border-emerald-500/40 transition flex items-center gap-2 min-w-0"
        >
          <PlayerAvatar
            player={left}
            primaryColor={leftPrimaryColor}
            secondaryColor={leftSecondaryColor}
            size={34}
          />
          <div className="min-w-0">
            <div className="text-[10px] text-rose-300 truncate">{leftTeamName} (내 선수)</div>
            <div className="font-bold truncate">
              [{left.position}] {left.name}
            </div>
            <div className="text-[10px] text-slate-400">계약 {left.contractYears}년</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onInspectPlayer?.(right)}
          className="text-right bg-slate-950/70 border border-slate-800 rounded-xl p-2 hover:border-sky-500/40 transition flex items-center justify-end gap-2 min-w-0"
        >
          <div className="min-w-0">
            <div className="text-[10px] text-emerald-300 truncate">{rightTeamName} (상대)</div>
            <div className="font-bold truncate">
              {right.name} [{right.position}]
            </div>
            <div className="text-[10px] text-slate-400">계약 {right.contractYears}년</div>
          </div>
          <PlayerAvatar
            player={right}
            primaryColor={rightPrimaryColor}
            secondaryColor={rightSecondaryColor}
            size={34}
          />
        </button>
      </div>

      {/* Core Metrics */}
      <div className="space-y-1.5">{coreRows.map(renderRow)}</div>

      {/* Detailed Ratings */}
      {ratingRows.length > 0 ? (
        <div className="pt-2 border-t border-slate-800 space-y-1.5">
          <div className="text-[10px] font-semibold text-slate-400 text-center">세부 능력치 비교</div>
          {ratingRows.map(renderRow)}
        </div>
      ) : (
        <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400 text-center">
          투수 ↔ 타자 비교입니다. (이름을 눌러 세부 능력을 확인하세요)
        </div>
      )}

      {/* Season Stats */}
      <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2 text-[10px]">
        <div className="bg-slate-950/60 rounded-lg p-2 text-slate-300 leading-relaxed">
          <div className="text-slate-500 mb-0.5">올 시즌 ({left.name})</div>
          {formatStatLine(left)}
        </div>
        <div className="bg-slate-950/60 rounded-lg p-2 text-slate-300 leading-relaxed text-right">
          <div className="text-slate-500 mb-0.5">올 시즌 ({right.name})</div>
          {formatStatLine(right)}
        </div>
      </div>
    </div>
  );
};
