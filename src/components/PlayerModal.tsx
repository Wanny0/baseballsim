import React from 'react';
import { Player } from '../types/game';
import { displayScoutPotential, formatIP, formatPersonalityGrade, getEffectiveDefense, getEmergencyRehabCost, getPlayerBattingMetrics, getPlayerPitchingMetrics, getRegionName, getScoutReport, isSameProvince } from '../sim/engine';
import { X, ArrowLeftRight, Star, Megaphone } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';

interface Props {
  player: Player;
  teamName: string;
  primaryColor?: string;
  secondaryColor?: string;
  userRegionId?: string;
  isUserPlayer?: boolean;
  scoutRating?: number;
  scoutStyle?: string;
  isForcedStarter?: boolean;
  teamCash?: number;
  onClose: () => void;
  onToggleTradeBlock?: (playerId: string) => void;
  onToggleFavorite?: (playerId: string) => void;
  onReleasePlayer?: (playerId: string) => void;
  onRetirePlayer?: (playerId: string) => void;
  onToggleForcedStarter?: (playerId: string) => void;
  onEmergencyRehab?: (playerId: string) => void;
}

export const PlayerModal: React.FC<Props> = ({
  player,
  teamName,
  primaryColor,
  secondaryColor,
  userRegionId,
  isUserPlayer,
  scoutRating = 60,
  scoutStyle,
  isForcedStarter,
  teamCash,
  onClose,
  onToggleTradeBlock,
  onToggleFavorite,
  onReleasePlayer,
  onRetirePlayer,
  onToggleForcedStarter,
  onEmergencyRehab,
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
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 min-w-0">
            <PlayerAvatar
              player={player}
              primaryColor={primaryColor}
              secondaryColor={secondaryColor}
              size={56}
            />
            <div className="min-w-0">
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
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                    {player.nationality} · KBO {player.kboForeignSeasons ?? 0}/5년
                  </span>
                ) : (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${isLocal ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'bg-slate-800 text-slate-300'}`}>
                    출신: {getRegionName(player.hometownRegionId)}{isLocal ? ' (로컬)' : ''}
                  </span>
                )}
                {player.naturalizedDomestic && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                    {player.nationality} → 국내전환(5년+)
                  </span>
                )}
                {player.overseasReturn && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 font-bold">
                    {player.overseasReturn} 해외파 리턴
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
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300 shrink-0">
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

        {!isUserPlayer && (() => {
          const sr = getScoutReport(player, scoutRating, scoutStyle);
          return (
            <section className="bg-sky-500/10 border border-sky-500/30 rounded-xl p-2.5 text-[11px] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sky-300">
                  스카우트 리포트 · {sr.archetype}
                </span>
                <span className="text-[10px] text-sky-200/80">
                  신뢰도 {sr.accuracyPct}% · OVR {sr.ovrRange}
                </span>
              </div>
              <div className="text-[10px] text-slate-200 flex items-center justify-between gap-2 flex-wrap">
                <span>{sr.isEstimatedStat ? '📊 ' : '📈 '}{sr.statLine}</span>
                {!player.isPitcher && player.secondaryPositions && player.secondaryPositions.length > 0 && (
                  <span className="text-slate-400">부포지션: {player.secondaryPositions.join('/')}</span>
                )}
              </div>
            </section>
          );
        })()}

        {/* Ratings: Radar + Bars + Grades + Aging Curve */}
        <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-300">능력치 · 레이더 · 성장 곡선</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              player.age <= 24 ? 'bg-emerald-500/20 text-emerald-300' : player.age <= player.peakAge + 2 ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
            }`}>
              {player.age <= 24 ? '성장기' : player.age <= player.peakAge + 2 ? '전성기' : '하락기'} (정점 {player.peakAge}세)
            </span>
          </div>

          {(() => {
            const gradeOf = (v: number) =>
              v >= 80
                ? { g: 'S', text: 'text-amber-300', bg: 'bg-amber-500/20', bar: 'bg-amber-400' }
                : v >= 70
                ? { g: 'A', text: 'text-emerald-300', bg: 'bg-emerald-500/20', bar: 'bg-emerald-400' }
                : v >= 60
                ? { g: 'B', text: 'text-sky-300', bg: 'bg-sky-500/20', bar: 'bg-sky-400' }
                : v >= 50
                ? { g: 'C', text: 'text-slate-300', bg: 'bg-slate-800', bar: 'bg-slate-400' }
                : { g: 'D', text: 'text-rose-300', bg: 'bg-rose-500/20', bar: 'bg-rose-400' };

            const items = player.isPitcher && player.pitcher
              ? [
                  { label: '구위', val: player.pitcher.stuff, disp: `${player.pitcher.stuff}` },
                  { label: '제구', val: player.pitcher.control, disp: `${player.pitcher.control}` },
                  { label: '변화', val: player.pitcher.breaking, disp: `${player.pitcher.breaking}` },
                  { label: '체력', val: player.pitcher.stamina, disp: `${player.pitcher.stamina}` },
                ]
              : player.batter
              ? [
                  { label: '컨택', val: player.batter.contact, disp: `${player.batter.contact}` },
                  { label: '파워', val: player.batter.power, disp: `${player.batter.power}` },
                  { label: '선구', val: player.batter.eye, disp: `${player.batter.eye}` },
                  { label: '주력', val: player.batter.speed, disp: `${player.batter.speed}` },
                  {
                    label: '수비',
                    val: def.effective,
                    disp: def.kind === 'primary' ? `${def.base}` : `${def.base}(${def.effective})`,
                  },
                ]
              : [];

            if (items.length === 0) return null;
            const n = items.length;
            const cx = 62, cy = 62, rad = 42;
            const pt = (idx: number, ratio: number) => {
              const ang = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
              return `${(cx + Math.cos(ang) * rad * ratio).toFixed(1)},${(cy + Math.sin(ang) * rad * ratio).toFixed(1)}`;
            };
            const norm = (v: number) => Math.max(0.18, Math.min(1, (v - 20) / 72));
            const radarPoints = items.map((it, i) => pt(i, norm(it.val))).join(' ');

            return (
              <div className="grid grid-cols-[124px_1fr] gap-3 items-center">
                <svg viewBox="0 0 124 124" className="w-[124px] h-[124px] shrink-0">
                  {[0.33, 0.66, 1].map((r) => (
                    <polygon
                      key={r}
                      points={items.map((_, i) => pt(i, r)).join(' ')}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="0.9"
                    />
                  ))}
                  {items.map((_, i) => {
                    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                    return (
                      <line
                        key={i}
                        x1={cx}
                        y1={cy}
                        x2={(cx + Math.cos(ang) * rad).toFixed(1)}
                        y2={(cy + Math.sin(ang) * rad).toFixed(1)}
                        stroke="#334155"
                        strokeWidth="0.8"
                      />
                    );
                  })}
                  <polygon
                    points={radarPoints}
                    fill={player.isPitcher ? '#38bdf8' : '#34d399'}
                    fillOpacity="0.28"
                    stroke={player.isPitcher ? '#38bdf8' : '#34d399'}
                    strokeWidth="1.8"
                  />
                  {items.map((it, i) => {
                    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                    const lx = cx + Math.cos(ang) * (rad + 14);
                    const ly = cy + Math.sin(ang) * (rad + 12) + 3;
                    return (
                      <text key={it.label} x={lx.toFixed(1)} y={ly.toFixed(1)} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">
                        {it.label}
                      </text>
                    );
                  })}
                </svg>

                <div className="space-y-1.5">
                  {items.map((it) => {
                    const g = gradeOf(it.val);
                    const pct = Math.max(8, Math.min(100, ((it.val - 20) / 75) * 100));
                    return (
                      <div key={it.label} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300 font-semibold">{it.label}</span>
                          <span className="flex items-center gap-1">
                            <b className={it.label === '수비' && def.kind !== 'primary' ? 'text-amber-300' : 'text-slate-100'}>
                              {it.disp}
                            </b>
                            <span className={`text-[9px] font-black px-1 rounded ${g.bg} ${g.text}`}>{g.g}</span>
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${g.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Compact Growth / Aging Curve SVG */}
          {(() => {
            const minAge = 18, maxAge = 40;
            const w = 260, h = 56;
            const peak = Math.max(22, Math.min(35, player.peakAge));
            const curveVal = (age: number) => {
              if (age <= peak) return Math.max(0.32, 1 - Math.pow((peak - age) / Math.max(1, peak - 17), 1.6) * 0.55);
              return Math.max(0.18, 1 - Math.pow((age - peak) / Math.max(1, 41 - peak), 1.45) * 0.72);
            };
            const toX = (age: number) => 12 + ((Math.max(minAge, Math.min(maxAge, age)) - minAge) / (maxAge - minAge)) * (w - 24);
            const toY = (v: number) => h - 14 - v * (h - 22);
            const pts = Array.from({ length: maxAge - minAge + 1 }, (_, idx) => {
              const a = minAge + idx;
              return `${toX(a).toFixed(1)},${toY(curveVal(a)).toFixed(1)}`;
            }).join(' ');
            const curX = toX(player.age);
            const curY = toY(curveVal(player.age));
            const peakStartX = toX(peak - 1.5);
            const peakEndX = toX(peak + 2);
            return (
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1.5">
                <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-14">
                  <rect x={peakStartX} y="4" width={Math.max(6, peakEndX - peakStartX)} height={h - 16} rx="3" fill="#fbbf24" fillOpacity="0.14" />
                  <polyline fill="none" stroke="#64748b" strokeWidth="2" points={pts} />
                  <circle cx={curX} cy={curY} r="4.5" fill={player.age <= 24 ? '#34d399' : player.age <= peak + 2 ? '#fbbf24' : '#fb7185'} stroke="#0f172a" strokeWidth="1.5" />
                  <text x="12" y={h - 2} fill="#64748b" fontSize="8">18세</text>
                  <text x={toX(peak)} y={h - 2} textAnchor="middle" fill="#fbbf24" fontSize="8">정점 {peak}</text>
                  <text x={w - 12} y={h - 2} textAnchor="end" fill="#64748b" fontSize="8">40세</text>
                </svg>
              </div>
            );
          })()}

          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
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
              <table className="w-full text-[11px] text-right whitespace-nowrap">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="text-left py-1">구분</th>
                    <th>경기</th><th>타석</th><th>타율</th><th>안타</th><th>2루</th><th>3루</th><th>HR</th>
                    <th>타점</th><th>득점</th><th>BB</th><th>SO</th><th>도루</th><th>도실</th><th>출루</th><th>장타</th><th>OPS</th>
                  </tr>
                </thead>
                <tbody>
                  {([['시즌', player.stats, bSeason, 'text-emerald-300'], ['통산', player.careerStats, bCareer, 'text-slate-300']] as const).map(([label, st, m, color]) => (
                    <tr key={label} className="border-b border-slate-800/60">
                      <td className={`text-left py-1.5 font-semibold ${color}`}>{label}</td>
                      <td>{st.games}</td><td>{st.pa}</td><td>{m.avg.toFixed(3)}</td><td>{st.hits}</td><td>{st.doubles}</td><td>{st.triples}</td><td>{st.hr}</td>
                      <td>{st.rbi}</td><td>{st.runs}</td><td>{st.bb}</td><td>{st.so}</td><td>{st.sb}</td><td>{st.cs ?? 0}</td>
                      <td>{st.pa > 0 ? ((st.hits + st.bb) / st.pa).toFixed(3) : '.000'}</td>
                      <td>{st.ab > 0 ? ((st.hits + st.doubles + st.triples * 2 + st.hr * 3) / st.ab).toFixed(3) : '.000'}</td>
                      <td className="font-bold">{m.ops.toFixed(3)}</td>
                    </tr>
                  ))}
                  {player.farmStats && player.farmStats.games > 0 && (
                    <tr className="border-b border-slate-800/60 text-amber-200/90">
                      <td className="text-left py-1.5 font-semibold text-amber-300">[2군]</td>
                      <td>{player.farmStats.games}</td><td>-</td>
                      <td>{player.farmStats.ab > 0 ? (player.farmStats.hits / player.farmStats.ab).toFixed(3) : '.000'}</td>
                      <td>{player.farmStats.hits}</td><td>-</td><td>-</td><td>{player.farmStats.hr}</td>
                      <td>{player.farmStats.rbi}</td><td>-</td><td>-</td><td>{player.farmStats.so}</td><td>-</td><td>-</td><td>-</td><td>-</td><td>-</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="mt-2 text-[11px] text-slate-400 font-semibold">수비 기록</div>
              <table className="w-full text-[11px] text-right whitespace-nowrap">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr><th className="text-left py-1">구분</th><th>포지션</th><th>자살(PO)</th><th>보살(A)</th><th>실책(E)</th><th>수비율</th></tr>
                </thead>
                <tbody>
                  {([['시즌', player.stats], ['통산', player.careerStats]] as const).map(([label, st]) => {
                    const po = st.po ?? 0, a = st.assists ?? 0, e = st.errors ?? 0;
                    const tc = po + a + e;
                    return (
                      <tr key={label} className="border-b border-slate-800/60">
                        <td className="text-left py-1.5 font-semibold">{label}</td>
                        <td>{player.position}</td><td>{po}</td><td>{a}</td>
                        <td className={e > 0 ? 'text-rose-300' : ''}>{e}</td>
                        <td className="font-bold">{tc > 0 ? ((po + a) / tc).toFixed(3) : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-right whitespace-nowrap">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="text-left py-1">구분</th>
                    <th>경기</th><th>선발</th><th>이닝</th><th>승</th><th>패</th><th>세</th><th>홀</th>
                    <th>ERA</th><th>WHIP</th><th>피안타</th><th>피HR</th><th>BB</th><th>SO</th><th>K/9</th><th>BB/9</th>
                  </tr>
                </thead>
                <tbody>
                  {([['시즌', player.stats, pSeason, 'text-sky-300'], ['통산', player.careerStats, pCareer, 'text-slate-300']] as const).map(([label, st, m, color]) => (
                    <tr key={label} className="border-b border-slate-800/60">
                      <td className={`text-left py-1.5 font-semibold ${color}`}>{label}</td>
                      <td>{st.games}</td><td>{st.gs}</td><td>{m.ip}</td><td>{st.wins}</td><td>{st.losses}</td><td>{st.saves}</td><td>{st.holds ?? 0}</td>
                      <td className="font-bold">{m.era.toFixed(2)}</td><td>{m.whip.toFixed(2)}</td>
                      <td>{st.hitsAllowed}</td><td>{st.hrAllowed}</td><td>{st.bbAllowed}</td><td>{st.soPitched}</td>
                      <td>{st.ipOuts > 0 ? ((st.soPitched * 27) / st.ipOuts).toFixed(1) : '-'}</td>
                      <td>{st.ipOuts > 0 ? ((st.bbAllowed * 27) / st.ipOuts).toFixed(1) : '-'}</td>
                    </tr>
                  ))}
                  {player.farmStats && player.farmStats.games > 0 && (
                    <tr className="border-b border-slate-800/60 text-amber-200/90">
                      <td className="text-left py-1.5 font-semibold text-amber-300">[2군]</td>
                      <td>{player.farmStats.games}</td><td>-</td><td>{formatIP(player.farmStats.ipOuts)}</td>
                      <td>-</td><td>-</td><td>-</td><td>-</td>
                      <td className="font-bold">{player.farmStats.ipOuts > 0 ? ((player.farmStats.er * 27) / player.farmStats.ipOuts).toFixed(2) : '0.00'}</td>
                      <td>-</td><td>-</td><td>-</td><td>-</td><td>{player.farmStats.so}</td><td>-</td><td>-</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 연도별 기록 & 성장 */}
        <section className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
          <div className="text-[11px] font-bold text-slate-300">연도별 기록 · 능력치/잠재력 변화</div>
          {(player.seasonHistory ?? []).length === 0 ? (
            <div className="text-slate-500 text-[11px]">시즌이 끝나면 연도별 기록이 쌓입니다.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-right whitespace-nowrap">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="text-left py-1">연도</th><th>나이</th><th className="text-left">팀</th>
                    {player.isPitcher ? (<><th>경기</th><th>승-패</th><th>세</th><th>홀</th><th>ERA</th><th>이닝</th><th>SO</th></>) : (<><th>경기</th><th>타율</th><th>HR</th><th>타점</th><th>도루</th><th>실책</th><th>OPS</th></>)}
                    <th>OVR</th><th>POT</th>
                  </tr>
                </thead>
                <tbody>
                  {[...(player.seasonHistory ?? [])].reverse().map((h) => {
                    const st = h.stats;
                    const dO = h.ovrEnd - h.ovrStart;
                    const potE = displayScoutPotential({ ...player, potential: h.potEnd }, scoutRating, scoutStyle);
                    const dP = isUserPlayer ? h.potEnd - h.potStart : 0;
                    const fmtD = (d: number) => (d === 0 ? <span className="text-slate-500">±0</span> : d > 0 ? <span className="text-emerald-400">▲{d}</span> : <span className="text-rose-400">▼{-d}</span>);
                    const ab = st.ab || 0;
                    const avg = ab > 0 ? st.hits / ab : 0;
                    const obp = st.pa > 0 ? (st.hits + st.bb) / st.pa : 0;
                    const slg = ab > 0 ? (st.hits + st.doubles + st.triples * 2 + st.hr * 3) / ab : 0;
                    return (
                      <tr key={h.year} className="border-b border-slate-800/60">
                        <td className="text-left py-1.5 font-semibold text-slate-200">{h.year}</td>
                        <td>{h.age}</td>
                        <td className="text-left text-slate-400">{h.teamName ?? '-'}</td>
                        {player.isPitcher ? (
                          <>
                            <td>{st.games}</td><td>{st.wins}-{st.losses}</td><td>{st.saves}</td><td>{st.holds ?? 0}</td>
                            <td className="font-bold">{st.ipOuts > 0 ? ((st.er * 27) / st.ipOuts).toFixed(2) : '-'}</td>
                            <td>{formatIP(st.ipOuts)}</td><td>{st.soPitched}</td>
                          </>
                        ) : (
                          <>
                            <td>{st.games}</td><td>{avg.toFixed(3)}</td><td>{st.hr}</td><td>{st.rbi}</td><td>{st.sb}</td><td>{st.errors ?? 0}</td>
                            <td className="font-bold">{(obp + slg).toFixed(3)}</td>
                          </>
                        )}
                        <td>{h.ovrEnd} {fmtD(dO)}</td>
                        <td>{potE} {isUserPlayer ? fmtD(dP) : ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {isUserPlayer && (
          <div className="space-y-2">
            {onEmergencyRehab && player.injuryDays >= 4 && !player.emergencyRehabUsed && (() => {
              const rehabCost = getEmergencyRehabCost(player.injuryDays);
              const canRehab = (teamCash ?? 0) >= rehabCost;
              const afterDays = Math.max(1, Math.floor(player.injuryDays * 0.5));
              return (
                <button
                  disabled={!canRehab}
                  onClick={() => {
                    if (window.confirm(`${player.name} 선수에게 긴급 해외 재활을 지원할까요?\n비용: ${rehabCost}억 · 복귀일 ${player.injuryDays}일 → ${afterDays}일`)) {
                      onEmergencyRehab(player.id);
                      onClose();
                    }
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold border transition ${
                    canRehab
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 hover:bg-sky-500/30'
                      : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  긴급 해외 재활 ({rehabCost}억 · {player.injuryDays}일 → {afterDays}일)
                </button>
              );
            })()}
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
