import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GameLogSummary, MatchPlayEvent, Team } from '../types/game';
import { TeamLogo } from './TeamVisuals';
import { useBackHandler } from '../utils/backNav';
import { playSound } from '../audio/sound';
import { X, Play, Pause, FastForward, Trophy, Users, Flame, SkipForward } from 'lucide-react';

interface Props {
  log: GameLogSummary;
  home?: Team;
  away?: Team;
  userTeamId: string;
  stadiumName: string;
  isReplay?: boolean;
  onClose: () => void;
  onPlayNext?: () => void;
  nextLabel?: string;
}

type SpeedMode = '1x' | '2x' | 'key';

const TACTIC_BADGE: Record<string, { label: string; cls: string }> = {
  allOut: { label: '총력전', cls: 'bg-rose-500/20 border-rose-400/50 text-rose-200' },
  power: { label: '강공', cls: 'bg-amber-500/20 border-amber-400/50 text-amber-200' },
  smallball: { label: '스몰볼', cls: 'bg-sky-500/20 border-sky-400/50 text-sky-200' },
};

const excitementStyle = (ex: MatchPlayEvent['excitement']): string => {
  if (ex === 'walkoff') return 'bg-gradient-to-r from-amber-500/25 via-emerald-500/20 to-amber-500/25 border-amber-400/60 text-amber-200 font-bold';
  if (ex === 'homerun') return 'bg-amber-500/15 border-amber-400/50 text-amber-200 font-bold';
  if (ex === 'clutch') return 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100 font-semibold';
  if (ex === 'key') return 'bg-sky-500/10 border-sky-400/30 text-sky-100';
  return 'bg-slate-950/60 border-slate-800/80 text-slate-300';
};

const excitementTag = (ev: MatchPlayEvent): string => {
  if (ev.excitement === 'walkoff') return '🏆';
  if (ev.result === 'HR') return '💣';
  if (ev.result === '3B' || ev.result === '2B') return '🔥';
  if (ev.result === '1B') return '⚾';
  if (ev.result === 'SO') return 'K';
  if (ev.result === 'GIDP') return '⚡';
  if (ev.result === 'SB') return '💨';
  if (ev.result === 'PITCH_CHANGE') return '🔄';
  if (ev.result === 'ERR') return '!';
  if (ev.result === 'SF') return '↗';
  return '•';
};

const centerBannerFor = (ev: MatchPlayEvent | null): { text: string; cls: string } | null => {
  if (!ev) return null;
  if (ev.excitement === 'walkoff') {
    return {
      text: '🏆 끝내기 승리!!',
      cls: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.75)]',
    };
  }
  if (ev.result === 'HR') {
    return {
      text: ev.runsScored >= 4 ? '💣 만루 홈런!!' : ev.runsScored >= 2 ? `💣 ${ev.runsScored}점 홈런!!` : '💣 HOME RUN!!',
      cls: 'bg-gradient-to-r from-amber-500 to-orange-400 text-slate-950 shadow-[0_0_22px_rgba(245,158,11,0.65)]',
    };
  }
  if (ev.result === 'GIDP') {
    return { text: '⚡ 병살타!', cls: 'bg-violet-500/90 text-white shadow-lg' };
  }
  if (ev.result === 'SO' && (ev.outs === 3 || ev.excitement === 'clutch' || ev.excitement === 'key')) {
    return { text: '🔥 삼진 아웃!', cls: 'bg-sky-500/90 text-slate-950 shadow-lg' };
  }
  if (ev.result === '3B') {
    return { text: '🔥 3루타!!', cls: 'bg-emerald-400 text-slate-950 shadow-lg' };
  }
  return null;
};

export const LiveMatchModal: React.FC<Props> = ({
  log,
  home,
  away,
  userTeamId,
  stadiumName,
  isReplay = false,
  onClose,
  onPlayNext,
  nextLabel,
}) => {
  useBackHandler(true, onClose);
  const events = log.playByPlay ?? [];
  const hasPbp = events.length > 0;

  const [cursor, setCursor] = useState<number>(hasPbp ? 0 : -1);
  const [speed, setSpeed] = useState<SpeedMode>('1x');
  const [paused, setPaused] = useState<boolean>(false);
  const [finished, setFinished] = useState<boolean>(!hasPbp);
  const [scorePopKey, setScorePopKey] = useState<{ away: number; home: number }>({ away: 0, home: 0 });
  const prevScoresRef = useRef<{ away: number; home: number }>({ away: 0, home: 0 });
  const finalSoundPlayedRef = useRef<boolean>(false);

  const userWon =
    (log.homeId === userTeamId && log.homeScore > log.awayScore) ||
    (log.awayId === userTeamId && log.awayScore > log.homeScore);
  const draw = log.homeScore === log.awayScore;

  // Reset when a brand-new log is fed (e.g. clicking "다음 경기 직관")
  useEffect(() => {
    const nextHasPbp = (log.playByPlay?.length ?? 0) > 0;
    setCursor(nextHasPbp ? 0 : -1);
    setPaused(false);
    setFinished(!nextHasPbp);
    prevScoresRef.current = { away: 0, home: 0 };
    finalSoundPlayedRef.current = false;
  }, [log]);

  const currentEvent = useMemo(() => {
    if (!hasPbp || cursor < 0) return null;
    return events[Math.min(cursor, events.length - 1)] ?? null;
  }, [events, hasPbp, cursor]);

  const revealedEvents = useMemo(() => {
    if (!hasPbp) return [];
    if (finished) return events;
    if (cursor < 0) return [];
    return events.slice(0, Math.min(cursor + 1, events.length));
  }, [events, hasPbp, cursor, finished]);

  // Play sound on current event transition
  useEffect(() => {
    if (!hasPbp || finished || !currentEvent) return;
    if (currentEvent.awayScore !== prevScoresRef.current.away) {
      setScorePopKey((k) => ({ ...k, away: k.away + 1 }));
    }
    if (currentEvent.homeScore !== prevScoresRef.current.home) {
      setScorePopKey((k) => ({ ...k, home: k.home + 1 }));
    }
    prevScoresRef.current = { away: currentEvent.awayScore, home: currentEvent.homeScore };

    if (currentEvent.excitement === 'homerun' || currentEvent.excitement === 'walkoff') {
      playSound('homerun');
    } else if (currentEvent.result === '2B' || currentEvent.result === '3B' || currentEvent.runsScored > 0) {
      playSound('bat');
    } else if (currentEvent.result === 'PITCH_CHANGE') {
      playSound('click');
    }
  }, [cursor, hasPbp, finished, currentEvent]);

  // Play final sound once when broadcast finishes
  useEffect(() => {
    if (!finished || finalSoundPlayedRef.current) return;
    finalSoundPlayedRef.current = true;
    if (log.isPostseason && userWon && log.seriesLabel?.includes('한국시리즈')) {
      playSound('champion');
    } else if (userWon) {
      playSound('win');
    } else if (!draw) {
      playSound('loss');
    }
  }, [finished, userWon, draw, log.isPostseason, log.seriesLabel]);

  // Playback timer
  useEffect(() => {
    if (!hasPbp || finished || paused) return;
    const ev = events[cursor];
    const isBig = ev && (ev.excitement === 'homerun' || ev.excitement === 'walkoff' || ev.excitement === 'clutch' || ev.runsScored > 0);
    const delay =
      speed === '2x'
        ? isBig
          ? 560
          : 340
        : speed === 'key'
        ? isBig
          ? 950
          : 620
        : isBig
        ? 1350
        : 780;

    const timer = window.setTimeout(() => {
      let nextIdx = cursor + 1;
      if (speed === 'key') {
        while (nextIdx < events.length) {
          const cand = events[nextIdx];
          if (cand.excitement !== 'normal' || cand.runsScored > 0 || cand.result === 'PITCH_CHANGE') break;
          nextIdx += 1;
        }
      }
      if (nextIdx >= events.length) {
        setCursor(events.length - 1);
        setFinished(true);
      } else {
        setCursor(nextIdx);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [cursor, events, finished, hasPbp, paused, speed]);

  // Live Scoreboard state
  const liveAwayScore = finished ? log.awayScore : currentEvent?.awayScore ?? 0;
  const liveHomeScore = finished ? log.homeScore : currentEvent?.homeScore ?? 0;
  const liveBases: [boolean, boolean, boolean] = finished ? [false, false, false] : currentEvent?.bases ?? [false, false, false];
  const liveOuts = finished ? 3 : currentEvent?.outs ?? 0;
  const liveInning = finished ? Math.max(9, log.inningScores?.away.length ?? 9) : currentEvent?.inning ?? 1;
  const liveHalf: 'top' | 'bot' = currentEvent?.half ?? 'top';

  // Live Hits & Errors tally
  const liveAwayHits = finished
    ? log.awayHits ?? 0
    : revealedEvents.filter((e) => e.half === 'top' && (e.result === '1B' || e.result === '2B' || e.result === '3B' || e.result === 'HR')).length;
  const liveHomeHits = finished
    ? log.homeHits ?? 0
    : revealedEvents.filter((e) => e.half === 'bot' && (e.result === '1B' || e.result === '2B' || e.result === '3B' || e.result === 'HR')).length;
  const liveAwayErr = finished
    ? log.awayErrors ?? 0
    : revealedEvents.filter((e) => e.half === 'bot' && e.result === 'ERR').length;
  const liveHomeErr = finished
    ? log.homeErrors ?? 0
    : revealedEvents.filter((e) => e.half === 'top' && e.result === 'ERR').length;

  // Inning-by-inning scores up to currently revealed half-inning
  const finalAwayInnings = log.inningScores?.away ?? [];
  const finalHomeInnings = log.inningScores?.home ?? [];
  const totalInnings = Math.max(9, finalAwayInnings.length, finalHomeInnings.length, liveInning);

  const revealedAwayInningRun = (inn: number): string => {
    if (finished) return finalAwayInnings[inn - 1] !== undefined ? String(finalAwayInnings[inn - 1]) : '-';
    if (inn > liveInning) return '';
    if (inn < liveInning) return finalAwayInnings[inn - 1] !== undefined ? String(finalAwayInnings[inn - 1]) : '0';
    return String(revealedEvents.filter((e) => e.inning === inn && e.half === 'top').reduce((acc, e) => acc + e.runsScored, 0));
  };
  const revealedHomeInningRun = (inn: number): string => {
    if (finished) return finalHomeInnings[inn - 1] !== undefined ? String(finalHomeInnings[inn - 1]) : '-';
    if (inn > liveInning) return '';
    if (inn === liveInning && liveHalf === 'top') return '';
    if (inn < liveInning) return finalHomeInnings[inn - 1] !== undefined ? String(finalHomeInnings[inn - 1]) : '0';
    return String(revealedEvents.filter((e) => e.inning === inn && e.half === 'bot').reduce((acc, e) => acc + e.runsScored, 0));
  };

  // Determine ball flight class
  const ballAnimClass = useMemo(() => {
    if (finished || !currentEvent) return '';
    if (currentEvent.result === 'HR') return 'ball-flight-hr';
    if (currentEvent.result === '3B' || currentEvent.result === '2B' || currentEvent.result === '1B') return 'ball-flight-hit';
    if (currentEvent.result === 'OUT' || currentEvent.result === 'SF' || currentEvent.result === 'GIDP') return 'ball-flight-out';
    return '';
  }, [currentEvent, finished]);

  const banner = finished ? null : centerBannerFor(currentEvent);
  const tacticInfo = log.tacticUsed && log.tacticUsed !== 'default' ? TACTIC_BADGE[log.tacticUsed] : null;
  const feedItems = [...revealedEvents].reverse().slice(0, 12);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-950 border border-slate-700/90 rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[94vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Broadcast Bar */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {finished ? (
              <span className="px-2 py-0.5 rounded-full bg-slate-700 text-slate-200 text-[10px] font-black tracking-wider shrink-0">
                FINAL
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-rose-600/25 border border-rose-500/60 text-rose-300 text-[10px] font-black tracking-wider flex items-center gap-1 shrink-0">
                <i className="w-1.5 h-1.5 rounded-full bg-rose-400 live-dot inline-block" />
                {isReplay ? 'REPLAY' : 'LIVE'}
              </span>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100 truncate flex items-center gap-1.5">
                <span>
                  {log.isPostseason ? log.seriesLabel ?? '포스트시즌' : `정규시즌 Day ${log.day}`}
                </span>
                {log.isDerby && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold shrink-0">
                    🔥 더비
                  </span>
                )}
                {tacticInfo && (
                  <span className={`text-[9px] px-1.5 py-0.2 rounded border font-bold shrink-0 ${tacticInfo.cls}`}>
                    {tacticInfo.label}
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-400 flex items-center gap-1.5 truncate">
                <span>{stadiumName}</span>
                <span>·</span>
                <span className="flex items-center gap-0.5 tnum">
                  <Users className="w-2.5 h-2.5" /> {log.attendance.toLocaleString()}명
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="중계 닫기"
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 space-y-2.5 flex-1">
          {/* KBO Electronic Scoreboard */}
          <section className="rounded-2xl border border-slate-700/80 bg-gradient-to-b from-[#0b1526] to-[#060c16] p-2.5 shadow-inner space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {away && <TeamLogo branding={away.branding} size={36} />}
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-100 truncate">{away?.branding.shortName ?? '원정'}</div>
                  <div className="text-[9px] text-slate-400 truncate">선발 {log.awayStarter ?? '-'}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  key={`a-${scorePopKey.away}`}
                  className={`text-2xl font-black text-amber-300 tnum ${scorePopKey.away > 0 ? 'score-pop' : ''}`}
                >
                  {liveAwayScore}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {finished ? '종료' : `${liveInning}회${liveHalf === 'top' ? '초' : '말'}`}
                </span>
                <span
                  key={`h-${scorePopKey.home}`}
                  className={`text-2xl font-black text-emerald-300 tnum ${scorePopKey.home > 0 ? 'score-pop' : ''}`}
                >
                  {liveHomeScore}
                </span>
              </div>
              <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-100 truncate">{home?.branding.shortName ?? '홈'}</div>
                  <div className="text-[9px] text-slate-400 truncate">선발 {log.homeStarter ?? '-'}</div>
                </div>
                {home && <TeamLogo branding={home.branding} size={36} />}
              </div>
            </div>

            {/* Inning Table R/H/E */}
            <div className="overflow-x-auto no-scrollbar rounded-lg bg-slate-950/90 border border-slate-800 px-1.5 py-1">
              <table className="w-full text-[10px] text-center tnum">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-800/80">
                    <th className="text-left py-0.5 pr-1.5 font-semibold w-10">팀</th>
                    {Array.from({ length: totalInnings }).map((_, i) => (
                      <th
                        key={i}
                        className={`px-0.5 font-semibold ${!finished && i + 1 === liveInning ? 'text-amber-300' : ''}`}
                      >
                        {i + 1}
                      </th>
                    ))}
                    <th className="pl-1.5 font-black text-amber-300">R</th>
                    <th className="px-1 font-bold text-slate-300">H</th>
                    <th className="px-0.5 font-bold text-slate-400">E</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-900">
                    <td className="text-left py-0.5 pr-1.5 font-bold text-slate-200 truncate">{away?.branding.shortName.slice(0, 2) ?? '원정'}</td>
                    {Array.from({ length: totalInnings }).map((_, i) => (
                      <td key={i} className="px-0.5 text-slate-300">{revealedAwayInningRun(i + 1)}</td>
                    ))}
                    <td className="pl-1.5 font-black text-amber-300">{liveAwayScore}</td>
                    <td className="px-1 font-bold text-slate-200">{liveAwayHits}</td>
                    <td className="px-0.5 text-slate-400">{liveAwayErr}</td>
                  </tr>
                  <tr>
                    <td className="text-left py-0.5 pr-1.5 font-bold text-slate-200 truncate">{home?.branding.shortName.slice(0, 2) ?? '홈'}</td>
                    {Array.from({ length: totalInnings }).map((_, i) => (
                      <td key={i} className="px-0.5 text-slate-300">{revealedHomeInningRun(i + 1)}</td>
                    ))}
                    <td className="pl-1.5 font-black text-emerald-300">{liveHomeScore}</td>
                    <td className="px-1 font-bold text-slate-200">{liveHomeHits}</td>
                    <td className="px-0.5 text-slate-400">{liveHomeErr}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Animated Night-Game SVG Baseball Diamond */}
          <section className="relative rounded-2xl overflow-hidden border border-emerald-500/35 bg-[#071a14] shadow-xl">
            <svg viewBox="0 0 360 198" className="w-full h-[182px] block">
              <defs>
                <radialGradient id="live-turf" cx="50%" cy="88%" r="92%">
                  <stop offset="0%" stopColor="#207a4d" />
                  <stop offset="55%" stopColor="#11492f" />
                  <stop offset="100%" stopColor="#061912" />
                </radialGradient>
                <radialGradient id="live-flood" cx="50%" cy="0%" r="80%">
                  <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="live-dirt" cx="50%" cy="85%" r="70%">
                  <stop offset="0%" stopColor="#9b6539" />
                  <stop offset="100%" stopColor="#6e4223" />
                </radialGradient>
                <linearGradient id="live-cone-l" x1="0" y1="0" x2="0.8" y2="1">
                  <stop offset="0%" stopColor="#fef08a" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="live-cone-r" x1="1" y1="0" x2="0.2" y2="1">
                  <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Night Outfield */}
              <rect x="0" y="0" width="360" height="198" fill="url(#live-turf)" />
              {/* Curved Upper-Deck Stands Backdrop + Crowd Illumination */}
              <path d="M 0 0 H 360 V 104 Q 180 -28 0 104 Z" fill="#0b1526" />
              <path d="M 0 88 Q 180 -44 360 88" fill="none" stroke={home?.branding.primaryColor ?? '#10b981'} strokeOpacity="0.4" strokeWidth="8" />
              <path d="M 8 78 Q 180 -46 352 78" fill="none" stroke="#fef08a" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="2 5" />
              <path d="M 12 96 Q 180 -36 348 96" fill="none" stroke="#f8fafc" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="1.8 4.2" />

              {/* Volumetric Floodlight Cones */}
              <polygon points="10,0 165,155 58,155" fill="url(#live-cone-l)" className="floodlight-shimmer" />
              <polygon points="350,0 195,155 302,155" fill="url(#live-cone-r)" className="floodlight-shimmer" />

              {/* Mowed grass stripes */}
              <g opacity="0.14">
                <polygon points="180,174 30,26 75,14 180,174" fill="#d1fae5" />
                <polygon points="180,174 128,12 175,12 180,174" fill="#d1fae5" />
                <polygon points="180,174 228,12 278,16 180,174" fill="#d1fae5" />
                <polygon points="180,174 328,30 360,65 180,174" fill="#d1fae5" />
              </g>
              <rect x="0" y="0" width="360" height="198" fill="url(#live-flood)" />

              {/* Outfield Warning Track & Team-Color Wall Fascia */}
              <path
                d="M 18 112 Q 180 -34 342 112"
                fill="none"
                stroke="#854d0e"
                strokeOpacity="0.48"
                strokeWidth="13"
              />
              <path
                d="M 18 112 Q 180 -34 342 112"
                fill="none"
                stroke={home?.branding.secondaryColor ?? '#f59e0b'}
                strokeOpacity="0.72"
                strokeWidth="3"
              />
              {/* Center Wall Stadium Micro-Banner */}
              <rect x="140" y="29" width="80" height="11" rx="2.5" fill="#020617" fillOpacity="0.88" stroke={home?.branding.secondaryColor ?? '#f59e0b'} strokeOpacity="0.7" strokeWidth="0.9" />
              <text x="180" y="37" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#f8fafc" opacity="0.92">
                {stadiumName.slice(0, 10)}
              </text>

              {/* Foul Lines */}
              <line x1="180" y1="168" x2="18" y2="112" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="1.2" />
              <line x1="180" y1="168" x2="342" y2="112" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="1.2" />

              {/* Dirt Infield Arc */}
              <path d="M 102 126 Q 180 62 258 126 L 180 178 Z" fill="url(#live-dirt)" opacity="0.94" />
              {/* Inner Grass Diamond */}
              <polygon points="180,162 224,126 180,94 136,126" fill="#166534" />

              {/* Subtle Defensive Fielder Dots */}
              <g fill={liveHalf === 'top' ? (home?.branding.secondaryColor ?? '#34d399') : (away?.branding.secondaryColor ?? '#fbbf24')} opacity="0.68" stroke="#020617" strokeWidth="0.6">
                <circle cx="88" cy="78" r="2.6" />
                <circle cx="180" cy="54" r="2.6" />
                <circle cx="272" cy="78" r="2.6" />
                <circle cx="142" cy="100" r="2.4" />
                <circle cx="218" cy="100" r="2.4" />
                <circle cx="122" cy="127" r="2.4" />
                <circle cx="238" cy="127" r="2.4" />
              </g>

              {/* Base Paths */}
              <polygon points="180,165 228,126 180,90 132,126" fill="none" stroke="#f8fafc" strokeOpacity="0.46" strokeWidth="1.3" />

              {/* Pitcher's Mound */}
              <circle cx="180" cy="127" r="9.5" fill="#9a643b" stroke="#6b4020" strokeWidth="1" />
              <rect x="176" y="126" width="8" height="2.4" rx="1" fill="#f8fafc" />

              {/* Home Plate */}
              <polygon points="180,170 185,166 185,161 175,161 175,166" fill="#f8fafc" />

              {/* 1B, 2B, 3B Bases with runner glow */}
              {/* 1B */}
              <g transform="translate(228,126) rotate(45)">
                {liveBases[0] && <rect x="-11" y="-11" width="22" height="22" rx="4" fill="#fbbf24" opacity="0.38" />}
                <rect
                  x="-6.5"
                  y="-6.5"
                  width="13"
                  height="13"
                  rx="2"
                  fill={liveBases[0] ? '#fbbf24' : '#f8fafc'}
                  stroke={liveBases[0] ? '#fef08a' : '#94a3b8'}
                  strokeWidth="1.5"
                />
              </g>
              {/* 2B */}
              <g transform="translate(180,90) rotate(45)">
                {liveBases[1] && <rect x="-11" y="-11" width="22" height="22" rx="4" fill="#fbbf24" opacity="0.38" />}
                <rect
                  x="-6.5"
                  y="-6.5"
                  width="13"
                  height="13"
                  rx="2"
                  fill={liveBases[1] ? '#fbbf24' : '#f8fafc'}
                  stroke={liveBases[1] ? '#fef08a' : '#94a3b8'}
                  strokeWidth="1.5"
                />
              </g>
              {/* 3B */}
              <g transform="translate(132,126) rotate(45)">
                {liveBases[2] && <rect x="-11" y="-11" width="22" height="22" rx="4" fill="#fbbf24" opacity="0.38" />}
                <rect
                  x="-6.5"
                  y="-6.5"
                  width="13"
                  height="13"
                  rx="2"
                  fill={liveBases[2] ? '#fbbf24' : '#f8fafc'}
                  stroke={liveBases[2] ? '#fef08a' : '#94a3b8'}
                  strokeWidth="1.5"
                />
              </g>

              {/* Runner dots */}
              {liveBases[0] && <circle cx="228" cy="126" r="3.4" fill="#0f172a" />}
              {liveBases[1] && <circle cx="180" cy="90" r="3.4" fill="#0f172a" />}
              {liveBases[2] && <circle cx="132" cy="126" r="3.4" fill="#0f172a" />}

              {/* Animated Baseball Dot */}
              {ballAnimClass && (
                <g key={`ball-${cursor}`} className={ballAnimClass}>
                  <circle cx="180" cy="162" r="5" fill="#ffffff" stroke="#ef4444" strokeWidth="1.4" />
                </g>
              )}
            </svg>

            {/* Center Dramatic Callout Banner */}
            {banner && (
              <div
                key={`banner-${cursor}`}
                className={`pointer-events-none absolute top-7 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-sm font-black tracking-wide hr-flash whitespace-nowrap ${banner.cls}`}
              >
                {banner.text}
              </div>
            )}

            {/* Bottom In-Field HUD */}
            <div className="bg-slate-950/85 border-t border-slate-800/80 px-3 py-1.5 flex items-center justify-between gap-2 text-[10px]">
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-black text-amber-300 tnum">
                  {finished ? '경기 종료' : `${liveInning}회${liveHalf === 'top' ? '초' : '말'}`}
                </span>
                <div className="flex items-center gap-1" aria-label={`아웃 ${liveOuts}`}>
                  <span className="text-slate-400 font-bold">O</span>
                  {[0, 1, 2].map((idx) => (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 rounded-full border ${
                        idx < liveOuts
                          ? 'bg-rose-500 border-rose-300 shadow-[0_0_6px_rgba(244,63,94,0.8)]'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="text-slate-200 truncate text-right">
                {finished ? (
                  <span className="text-emerald-300 font-bold">{log.topPerformer ?? '명승부 종료'}</span>
                ) : currentEvent ? (
                  <span>
                    투수 <b className="text-sky-300">{currentEvent.pitcherName}</b> vs 타자{' '}
                    <b className="text-amber-300">{currentEvent.batterName}</b>
                  </span>
                ) : (
                  <span className="text-slate-400">경기 시작 준비 중...</span>
                )}
              </div>
            </div>
          </section>

          {/* Playback Controls Strip */}
          {hasPbp && !finished && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] font-bold flex items-center gap-1 shrink-0"
              >
                {paused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                {paused ? '재생' : '일시정지'}
              </button>
              <div className="grid grid-cols-3 gap-1 flex-1 bg-slate-900 p-0.5 rounded-xl border border-slate-800">
                {([
                  { id: '1x' as const, label: '1x' },
                  { id: '2x' as const, label: '2x' },
                  { id: 'key' as const, label: '핵심만' },
                ]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSpeed(opt.id)}
                    className={`py-1 rounded-lg text-[10px] font-bold transition ${
                      speed === opt.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setCursor(events.length - 1);
                  setFinished(true);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold flex items-center gap-1 shrink-0"
              >
                <SkipForward className="w-3.5 h-3.5" /> 결과
              </button>
            </div>
          )}

          {/* FINAL Post-Match Broadcast Card */}
          {finished && (
            <section
              className={`rounded-2xl border p-3.5 space-y-2.5 slide-up-fade ${
                draw
                  ? 'bg-slate-900 border-slate-700'
                  : userWon
                  ? 'bg-gradient-to-br from-emerald-500/20 via-slate-900 to-amber-500/15 border-emerald-400/50'
                  : 'bg-gradient-to-br from-rose-500/20 via-slate-900 to-slate-950 border-rose-400/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black tracking-widest uppercase text-slate-300">
                    {draw ? 'DRAW GAME' : userWon ? 'VICTORY!' : 'DEFEAT'}
                  </div>
                  <div className="text-lg font-black text-white tnum">
                    {away?.branding.shortName} {log.awayScore} : {log.homeScore} {home?.branding.shortName}
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-black ${
                    draw ? 'bg-slate-700 text-slate-200' : userWon ? 'bg-emerald-400 text-slate-950' : 'bg-rose-500 text-white'
                  }`}
                >
                  {draw ? '무승부' : userWon ? '승리!' : '패배'}
                </span>
              </div>

              {(log.winningPitcher || log.losingPitcher || log.savePitcher) && (
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  {log.winningPitcher && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 font-bold">
                      승 {log.winningPitcher}
                    </span>
                  )}
                  {log.losingPitcher && (
                    <span className="px-2 py-0.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-200 font-bold">
                      패 {log.losingPitcher}
                    </span>
                  )}
                  {log.savePitcher && (
                    <span className="px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/35 text-sky-200 font-bold">
                      세 {log.savePitcher}
                    </span>
                  )}
                </div>
              )}

              {log.topPerformer && (
                <div className="flex items-center gap-1.5 text-xs text-amber-300 font-bold bg-slate-950/60 border border-amber-400/25 rounded-xl px-2.5 py-1.5">
                  <Trophy className="w-3.5 h-3.5 shrink-0" /> 수훈선수: {log.topPerformer}
                </div>
              )}
            </section>
          )}

          {/* Live Commentary Feed */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] px-0.5">
              <span className="font-bold text-slate-300 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                {hasPbp ? '실시간 문자 중계' : '주요 하이라이트'}
              </span>
              {hasPbp && (
                <span className="text-[10px] text-slate-500 tnum">
                  {revealedEvents.length} / {events.length} 플레이
                </span>
              )}
            </div>
            {hasPbp ? (
              <div className="space-y-1 max-h-[180px] overflow-y-auto pr-0.5">
                {feedItems.map((ev, idx) => (
                  <div
                    key={`${ev.inning}-${ev.half}-${revealedEvents.length - idx}`}
                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] flex items-start gap-2 ${
                      idx === 0 ? 'slide-up-fade' : ''
                    } ${excitementStyle(ev.excitement)}`}
                  >
                    <span className="shrink-0 w-4 text-center font-black">{excitementTag(ev)}</span>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] text-slate-400 mr-1.5 tnum">
                        {ev.inning}{ev.half === 'top' ? '초' : '말'}
                      </span>
                      <span>{ev.text}</span>
                    </div>
                    {ev.runsScored > 0 && (
                      <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 tnum">
                        {ev.awayScore}:{ev.homeScore}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {log.highlights.map((h, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-[11px] text-slate-200">
                    {h}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Bottom Action Bar */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/95 flex items-center gap-2 shrink-0 safe-pb">
          <button
            type="button"
            onClick={onClose}
            className={`${onPlayNext && finished ? 'px-4' : 'flex-1'} py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold`}
          >
            닫기
          </button>
          {onPlayNext && finished && (
            <button
              type="button"
              onClick={onPlayNext}
              className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1 active:scale-[0.99] transition"
            >
              <FastForward className="w-4 h-4" /> {nextLabel ?? '다음 경기 직관'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
