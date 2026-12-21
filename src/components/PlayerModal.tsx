import React from 'react';
import { Player } from '../types/game';
import { displayScoutPotential, formatIP, formatPersonalityGrade, getEffectiveDefense, getPlayerBattingMetrics, getPlayerPitchingMetrics, getRegionName, isSameProvince } from '../sim/engine';
import { X, ArrowLeftRight, Star, Megaphone } from 'lucide-react';

interface Props {
  player: Player;
  teamName: string;
  userRegionId?: string;
  isUserPlayer?: boolean;
  scoutRating?: number;
  scoutStyle?: string;
  isForcedStarter?: boolean;
  onClose: () => void;
  onToggleTradeBlock?: (playerId: string) => void;
  onToggleFavorite?: (playerId: string) => void;
  onReleasePlayer?: (playerId: string) => void;
  onRetirePlayer?: (playerId: string) => void;
  onToggleForcedStarter?: (playerId: string) => void;
}

export const PlayerModal: React.FC<Props> = ({
  player,
  teamName,
  userRegionId,
  isUserPlayer,
  scoutRating = 60,
  scoutStyle,
  isForcedStarter,
  onClose,
  onToggleTradeBlock,
  onToggleFavorite,
  onReleasePlayer,
  onRetirePlayer,
  onToggleForcedStarter,
}) => {
  const grades = formatPersonalityGrade(player);
  const isLocal = Boolean(userRegionId && isSameProvince(player, userRegionId));
  const bSeason = getPlayerBattingMetrics(player.stats);
  const bCareer = getPlayerBattingMetrics(player.careerStats);
  const pSeason = getPlayerPitchingMetrics(player.stats);
  const pCareer = getPlayerPitchingMetrics(player.careerStats);
  const def = getEffectiveDefense(player);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                {player.preferredRole ?? player.position}
              </span>
              {!player.isPitcher && player.secondaryPositions && player.secondaryPositions.length > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                  부포지션: {player.secondaryPositions.join('/')}
                </span>
              )}
              {player.isForeign ? (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">{player.nationality}</span>
              ) : (
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${isLocal ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'bg-slate-800 text-slate-300'}`}>
                  출신: {getRegionName(player.hometownRegionId)}{isLocal ? ' (로컬)' : ''}
                </span>
              )}
              {player.retiringAfterSeason && <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">은퇴예고</span>}
              {player.retirementRefused && <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">미계약예정</span>}
              {player.onTradeBlock && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">트레이드 블록</span>}
              {player.injuryDays > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                  부상: {player.injuryType ?? '회복중'} ({player.injuryDays}일)
                </span>
              )}
              {player.age >= 36 && <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">은퇴 검토 대상</span>}
            </div>
            <h3 className="text-xl font-bold mt-1 flex items-center gap-1.5">
              {player.name}
              {onToggleFavorite && (
                <button
                  onClick={() => onToggleFavorite(player.id)}
                  className={player.favorite ? 'text-amber-300' : 'text-slate-600 hover:text-amber-300'}
                >
                  <Star className={`w-4 h-4 ${player.favorite ? 'fill-current' : ''}`} />
                </button>
              )}
            </h3>
            <p className="text-xs text-slate-400">
              {teamName} · {player.age}세 · OVR <b className="text-slate-100">{player.overall}</b> · 예상 잠재력{' '}
              <b className="text-amber-300">{displayScoutPotential(player, scoutRating, scoutStyle)}</b>
            </p>
            <p className="text-[11px] text-emerald-300 mt-0.5">
              계약: 연 <b>{player.salary}억</b> × <b>{player.contractYears}년</b> (잔여 총액 <b>{(player.salary * player.contractYears).toFixed(1)}억</b>)
              {player.isPitcher && player.preferredRole && ` · 선호역할: ${player.preferredRole === 'SP' ? '선발' : player.preferredRole === 'CL' ? '마무리' : '중간'}`}
              {!player.isPitcher && player.primaryPosition && ` · 주포지션: ${player.primaryPosition}`}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar: Fame, Condition, Morale, Fatigue */}
        <section className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">유명도</div>
            <b className="text-amber-300">{player.fame ?? 30}</b>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">컨디션</div>
            <b className="text-emerald-300">{Math.round(player.condition ?? 70)}</b>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">사기</div>
            <b className="text-sky-300">{Math.round(player.morale)}</b>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl py-2">
            <div className="text-[10px] text-slate-400">피로도</div>
            <b className={player.fatigue > 70 ? 'text-rose-400' : 'text-slate-200'}>{Math.round(player.fatigue)}%</b>
          </div>
        </section>

        {/* Ratings */}
        <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
          <div className="text-[11px] font-bold text-slate-300 mb-2">능력치 / 성격</div>
          {player.isPitcher && player.pitcher ? (
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">구위</div><b>{player.pitcher.stuff}</b></div>
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">제구</div><b>{player.pitcher.control}</b></div>
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">변화구</div><b>{player.pitcher.breaking}</b></div>
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">체력</div><b>{player.pitcher.stamina}</b></div>
            </div>
          ) : player.batter ? (
            <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">컨택</div><b>{player.batter.contact}</b></div>
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">파워</div><b>{player.batter.power}</b></div>
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">선구</div><b>{player.batter.eye}</b></div>
              <div className="bg-slate-900 rounded-lg p-2"><div className="text-[10px] text-slate-400">주력</div><b>{player.batter.speed}</b></div>
              <div className="bg-slate-900 rounded-lg p-2">
                <div className="text-[10px] text-slate-400">수비</div>
                <b className={def.kind !== 'primary' ? 'text-amber-300' : ''}>
                  {def.kind === 'primary' ? def.base : `${def.base}(${def.effective})`}
                </b>
              </div>
            </div>
          ) : null}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] mt-2">
            <div className="bg-slate-900 rounded-lg py-1.5">훈련: <b className="text-emerald-300">{grades.ethic}</b></div>
            <div className="bg-slate-900 rounded-lg py-1.5">큰경기: <b className="text-amber-300">{grades.clutch}</b></div>
            <div className="bg-slate-900 rounded-lg py-1.5">성향: <b className="text-sky-300">{grades.loyalty}</b></div>
          </div>
        </section>

        {/* Season & Career Stats */}
        <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
          <div className="text-[11px] font-bold text-slate-300">기록 (시즌 / 통산)</div>
          {!player.isPitcher ? (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-right">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="text-left py-1">구분</th>
                    <th>경기</th>
                    <th>타율</th>
                    <th>안타</th>
                    <th>HR</th>
                    <th>타점</th>
                    <th>득점</th>
                    <th>BB</th>
                    <th>SO</th>
                    <th>OPS</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-800/60">
                    <td className="text-left py-1.5 font-semibold text-emerald-300">시즌</td>
                    <td>{player.stats.games}</td>
                    <td>{bSeason.avg.toFixed(3)}</td>
                    <td>{player.stats.hits}</td>
                    <td>{player.stats.hr}</td>
                    <td>{player.stats.rbi}</td>
                    <td>{player.stats.runs}</td>
                    <td>{player.stats.bb}</td>
                    <td>{player.stats.so}</td>
                    <td className="font-bold">{bSeason.ops.toFixed(3)}</td>
                  </tr>
                  {player.farmStats && player.farmStats.games > 0 && (
                    <tr className="border-b border-slate-800/60 text-amber-200/90">
                      <td className="text-left py-1.5 font-semibold text-amber-300">[2군]</td>
                      <td>{player.farmStats.games}</td>
                      <td>{player.farmStats.ab > 0 ? (player.farmStats.hits / player.farmStats.ab).toFixed(3) : '.000'}</td>
                      <td>{player.farmStats.hits}</td>
                      <td>{player.farmStats.hr}</td>
                      <td>{player.farmStats.rbi}</td>
                      <td>-</td>
                      <td>-</td>
                      <td>{player.farmStats.so}</td>
                      <td>-</td>
                    </tr>
                  )}
                  <tr className="text-slate-300">
                    <td className="text-left py-1.5 font-semibold">통산</td>
                    <td>{player.careerStats.games}</td>
                    <td>{bCareer.avg.toFixed(3)}</td>
                    <td>{player.careerStats.hits}</td>
                    <td>{player.careerStats.hr}</td>
                    <td>{player.careerStats.rbi}</td>
                    <td>{player.careerStats.runs}</td>
                    <td>{player.careerStats.bb}</td>
                    <td>{player.careerStats.so}</td>
                    <td className="font-bold">{bCareer.ops.toFixed(3)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-right">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="text-left py-1">구분</th>
                    <th>경기</th>
                    <th>이닝</th>
                    <th>승</th>
                    <th>패</th>
                    <th>세</th>
                    <th>홀</th>
                    <th>ERA</th>
                    <th>WHIP</th>
                    <th>SO</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-800/60">
                    <td className="text-left py-1.5 font-semibold text-sky-300">시즌</td>
                    <td>{player.stats.games}</td>
                    <td>{pSeason.ip}</td>
                    <td>{player.stats.wins}</td>
                    <td>{player.stats.losses}</td>
                    <td>{player.stats.saves}</td>
                    <td>{player.stats.holds ?? 0}</td>
                    <td className="font-bold">{pSeason.era.toFixed(2)}</td>
                    <td>{pSeason.whip.toFixed(2)}</td>
                    <td>{player.stats.soPitched}</td>
                  </tr>
                  {player.farmStats && player.farmStats.games > 0 && (
                    <tr className="border-b border-slate-800/60 text-amber-200/90">
                      <td className="text-left py-1.5 font-semibold text-amber-300">[2군]</td>
                      <td>{player.farmStats.games}</td>
                      <td>{formatIP(player.farmStats.ipOuts)}</td>
                      <td>-</td>
                      <td>-</td>
                      <td>-</td>
                      <td>-</td>
                      <td className="font-bold">{player.farmStats.ipOuts > 0 ? ((player.farmStats.er * 27) / player.farmStats.ipOuts).toFixed(2) : '0.00'}</td>
                      <td>-</td>
                      <td>{player.farmStats.so}</td>
                    </tr>
                  )}
                  <tr className="text-slate-300">
                    <td className="text-left py-1.5 font-semibold">통산</td>
                    <td>{player.careerStats.games}</td>
                    <td>{pCareer.ip}</td>
                    <td>{player.careerStats.wins}</td>
                    <td>{player.careerStats.losses}</td>
                    <td>{player.careerStats.saves}</td>
                    <td className="font-bold">{pCareer.era.toFixed(2)}</td>
                    <td>{pCareer.whip.toFixed(2)}</td>
                    <td>{player.careerStats.soPitched}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {isUserPlayer && (
          <div className="space-y-2">
            {onToggleForcedStarter && (
              <button
                onClick={() => onToggleForcedStarter(player.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                  isForcedStarter
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                {isForcedStarter ? '감독 선발 지시 해제' : '감독에게 선발 지시 (최대 2명)'}
              </button>
            )}
            {onToggleTradeBlock && (
              <button
                onClick={() => onToggleTradeBlock(player.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                  player.onTradeBlock
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {player.onTradeBlock ? '트레이드 블록 해제' : '트레이드 블록 등록 (타팀 오퍼 받기)'}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              {onReleasePlayer && (
                <button
                  onClick={() => {
                    if (window.confirm(`${player.name} 선수를 방출할까요?\n올해 남은 연봉 ${player.salary}억은 그대로 지급(지출 처리)됩니다.`)) {
                      onReleasePlayer(player.id);
                      onClose();
                    }
                  }}
                  className="py-2 rounded-xl text-[11px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-300"
                >
                  방출 (연봉 {player.salary}억 지급)
                </button>
              )}
              {onRetirePlayer && (
                <button
                  disabled={player.age < 32 || Boolean(player.retiringAfterSeason) || Boolean(player.retirementRefused)}
                  onClick={() => {
                    if (window.confirm(`${player.name} 선수에게 은퇴를 제안할까요?\n거절할 경우 시즌 후(오프시즌엔 즉시) 미계약 FA로 풀립니다.`)) {
                      onRetirePlayer(player.id);
                      onClose();
                    }
                  }}
                  className={`py-2 rounded-xl text-[11px] font-bold border ${
                    player.retiringAfterSeason || player.retirementRefused
                      ? 'bg-slate-800 border-slate-700 text-slate-400'
                      : player.age >= 32
                      ? 'bg-purple-500/15 border-purple-500/30 text-purple-300'
                      : 'bg-slate-800/50 border-slate-800 text-slate-500'
                  }`}
                >
                  {player.retiringAfterSeason
                    ? '시즌 후 은퇴 예정'
                    : player.retirementRefused
                    ? '은퇴 거부(FA 예정)'
                    : player.age >= 32
                    ? '은퇴 제안 (32세+)'
                    : '은퇴 불가 (32세 미만)'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
