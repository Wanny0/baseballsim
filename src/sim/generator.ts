import {
  BatterPosition,
  Coach,
  CoachRole,
  CoachStyle,
  GameState,
  JerseyStyle,
  NamingSponsor,
  OfferPool,
  Player,
  PlayerSeasonStats,
  Position,
  Province,
  RegionInfo,
  StadiumNamingDeal,
  Strategy,
  SubSponsorDeal,
  Team,
} from '../types/game';
import {
  AI_TEAM_PRESETS,
  ANGLO_FIRST_NAMES,
  ANGLO_LAST_NAMES,
  ASIAN_NAMES,
  ASIAN_NAME_PARTS,
  ASIAN_NATION_WEIGHTS,
  ASIAN_NATIONALITIES,
  DUTCH_FIRST_NAMES,
  DUTCH_LAST_NAMES,
  FOREIGN_FIRST_NAMES,
  FOREIGN_LAST_NAMES,
  FOREIGN_NATION_WEIGHTS,
  INTL_AMATEUR_NATION_WEIGHTS,
  KOR_FIRST_NAMES,
  KOR_LAST_NAMES,
  LATIN_FIRST_NAMES,
  LATIN_LAST_NAMES,
  NAMING_SPONSOR_POOL,
  REGIONS,
  STADIUM_BRAND_POOL,
  SUB_SPONSOR_BRANDS,
  formatTeamFullName,
} from '../data/world';
import { pickWeightedHometown } from '../data/hometowns';

let idCounter = 1;
export function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

export function gaussian(mean: number, stdDev: number): number {
  const u1 = Math.max(1e-7, Math.random());
  const u2 = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return mean + z * stdDev;
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function emptyStats(): PlayerSeasonStats {
  return {
    games: 0,
    pa: 0,
    ab: 0,
    hits: 0,
    doubles: 0,
    triples: 0,
    hr: 0,
    bb: 0,
    so: 0,
    rbi: 0,
    runs: 0,
    sb: 0,
    ipOuts: 0,
    er: 0,
    runsAllowed: 0,
    hitsAllowed: 0,
    bbAllowed: 0,
    soPitched: 0,
    hrAllowed: 0,
    wins: 0,
    losses: 0,
    saves: 0,
    holds: 0,
    gs: 0,
    errors: 0,
    po: 0,
    assists: 0,
    cs: 0,
  };
}

const POS_DIFFICULTY: Record<BatterPosition, number> = {
  C: 92,
  SS: 86,
  CF: 78,
  '2B': 72,
  '3B': 68,
  RF: 60,
  LF: 54,
  '1B': 45,
  DH: 0,
};

function posGroup(pos: BatterPosition): 'C' | 'DH' | 'OF' | 'IF' {
  if (pos === 'C') return 'C';
  if (pos === 'DH') return 'DH';
  if (pos === 'LF' || pos === 'CF' || pos === 'RF') return 'OF';
  return 'IF';
}

export function calcPositionConversionAdjustment(
  naturalPos: BatterPosition,
  targetPos: BatterPosition,
  isNaturalSecondary: boolean,
): { multiplier: number; label: string } {
  if (targetPos === 'DH' || targetPos === naturalPos) {
    return {
      multiplier: 1.0,
      label: targetPos === 'DH' ? '지명타자 (수비 없음)' : '원포지션 (보정 없음)',
    };
  }
  const diff = POS_DIFFICULTY[targetPos] - POS_DIFFICULTY[naturalPos];
  if (isNaturalSecondary) {
    return diff <= 0
      ? { multiplier: 0.96, label: '부포지션 전환 (수비 -4%)' }
      : { multiplier: 0.91, label: '부포지션 상향 전환 (수비 -9%)' };
  }
  const crossGroup = posGroup(naturalPos) !== posGroup(targetPos);
  if (diff <= -15) {
    const multiplier = crossGroup ? 0.84 : 0.88;
    return {
      multiplier,
      label: crossGroup ? '하향 포지션 전환 (수비 -16%)' : '하향 포지션 전환 (수비 -12%)',
    };
  }
  if (diff <= 10) {
    const multiplier = crossGroup ? 0.78 : 0.84;
    return {
      multiplier,
      label: crossGroup ? '타포지션 전환 (수비 -22%)' : '유사 포지션 전환 (수비 -16%)',
    };
  }
  const hardStep = Math.min(0.16, (diff - 10) * 0.004);
  const catcherPenalty = targetPos === 'C' ? 0.08 : 0;
  const multiplier = clamp(0.82 - hardStep - (crossGroup ? 0.05 : 0) - catcherPenalty, 0.55, 0.84);
  const pct = Math.round((1 - multiplier) * 100);
  return {
    multiplier,
    label: targetPos === 'C' ? `포수 전환 (수비 -${pct}%)` : `상향 포지션 전환 (수비 -${pct}%)`,
  };
}

export function getEffectiveDefense(
  p: Pick<
    Player,
    'isPitcher' | 'batter' | 'position' | 'primaryPosition' | 'primaryPositions' | 'secondaryPositions' | 'naturalPosition' | 'naturalSecondaries'
  >,
  overridePos?: BatterPosition,
): { base: number; effective: number; kind: 'primary' | 'converted' | 'secondary' | 'out'; note?: string } {
  const base = p.batter?.defense ?? 50;
  const pos = (overridePos ?? p.position) as BatterPosition;
  if (p.isPitcher || pos === 'DH') return { base, effective: base, kind: 'primary' };
  const natPos = (p.naturalPosition ?? p.primaryPosition ?? pos) as BatterPosition;
  const natSec = p.naturalSecondaries ?? p.secondaryPositions ?? [];
  if (pos === natPos || p.primaryPositions?.includes(pos)) return { base, effective: base, kind: 'primary' };
  if (overridePos !== undefined || pos === p.primaryPosition) {
    const conv = calcPositionConversionAdjustment(natPos, pos, natSec.includes(pos));
    return {
      base,
      effective: clamp(Math.round(base * conv.multiplier), 20, 95),
      kind: 'converted',
      note: conv.label,
    };
  }
  if (p.secondaryPositions?.includes(pos)) {
    return {
      base,
      effective: clamp(Math.round(base * 0.88), 20, 95),
      kind: 'secondary',
      note: '부포지션 출전 (-12%)',
    };
  }
  return {
    base,
    effective: clamp(Math.round(base * 0.68), 20, 95),
    kind: 'out',
    note: '비적성 포지션 (-32%)',
  };
}

export function calcOverall(
  p: Pick<
    Player,
    'isPitcher' | 'batter' | 'pitcher' | 'position' | 'primaryPosition' | 'secondaryPositions' | 'naturalPosition' | 'naturalSecondaries'
  >,
): number {
  if (p.isPitcher && p.pitcher) {
    const { stuff, control, breaking, stamina } = p.pitcher;
    if (p.position === 'SP') {
      return Math.round(stuff * 0.34 + control * 0.3 + breaking * 0.22 + stamina * 0.14);
    }
    return Math.round(stuff * 0.42 + control * 0.28 + breaking * 0.24 + stamina * 0.06);
  }
  if (p.batter) {
    const { contact, power, eye, speed } = p.batter;
    const primaryPos = (p.primaryPosition ?? p.position) as BatterPosition;
    const effDef = getEffectiveDefense(p, primaryPos).effective;
    const defWeight = primaryPos === 'C' || primaryPos === 'SS' || primaryPos === 'CF' ? 0.2 : 0.1;
    const powWeight = primaryPos === 'DH' || primaryPos === '1B' ? 0.32 : 0.24;
    const conWeight = 0.36;
    const eyeWeight = 0.2;
    const spdWeight = Math.max(0.05, 1 - (defWeight + powWeight + conWeight + eyeWeight));
    return Math.round(contact * conWeight + power * powWeight + eye * eyeWeight + speed * spdWeight + effDef * defWeight);
  }
  return 50;
}

export function calcSuggestedSalary(overall: number, age: number, isForeign: boolean): number {
  const base = Math.max(0.3, Math.pow(Math.max(1, overall - 35) / 15, 2.2) * 1.4);
  const ageFactor = age <= 23 ? 0.55 : age <= 26 ? 0.85 : 1.0;
  const foreignFactor = isForeign ? 1.35 : 1.0;
  return Math.round(clamp(base * ageFactor * foreignFactor, 0.3, isForeign ? 16.0 : 25) * 10) / 10;
}

export function randomKoreanName(): string {
  return `${pick(KOR_LAST_NAMES)}${pick(KOR_FIRST_NAMES)}`;
}

function pickWeightedNation(list: readonly { nation: string; weight: number }[]): string {
  const total = list.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * total;
  for (const item of list) {
    r -= item.weight;
    if (r <= 0) return item.nation;
  }
  return list[0].nation;
}

export function pickWeightedForeignNationality(): string {
  return pickWeightedNation(FOREIGN_NATION_WEIGHTS);
}

export function pickWeightedAsianNationality(): (typeof ASIAN_NATIONALITIES)[number] {
  return pickWeightedNation(ASIAN_NATION_WEIGHTS) as (typeof ASIAN_NATIONALITIES)[number];
}

export function pickWeightedIntlAmateurNationality(): string {
  return pickWeightedNation(INTL_AMATEUR_NATION_WEIGHTS);
}

export function randomForeignName(): string {
  return `${pick(FOREIGN_FIRST_NAMES)} ${pick(FOREIGN_LAST_NAMES)}`;
}

export function randomAsianName(nat: (typeof ASIAN_NATIONALITIES)[number]): string {
  const parts = ASIAN_NAME_PARTS[nat];
  if (!parts) return pick(ASIAN_NAMES[nat]);
  if (nat === '대만') return `${pick(parts.last)}${pick(parts.first)}`;
  if (nat === '호주') return `${pick(parts.first)} ${pick(parts.last)}`;
  return `${pick(parts.last)} ${pick(parts.first)}`;
}

export function randomNameByNationality(nat: string): string {
  if (nat === '대한민국') return randomKoreanName();
  if (nat === '일본' || nat === '대만' || nat === '호주') return randomAsianName(nat);
  if (nat === '미국' || nat === '캐나다') return `${pick(ANGLO_FIRST_NAMES)} ${pick(ANGLO_LAST_NAMES)}`;
  if (nat === '네덜란드') return `${pick(DUTCH_FIRST_NAMES)} ${pick(DUTCH_LAST_NAMES)}`;
  return `${pick(LATIN_FIRST_NAMES)} ${pick(LATIN_LAST_NAMES)}`;
}

const recentUsedNames = new Set<string>();
function rememberName(name: string): void {
  if (recentUsedNames.size > 1500) {
    recentUsedNames.clear();
  }
  recentUsedNames.add(name);
}

export function generatePlayer(opts: {
  teamId: string | null;
  position: Position;
  age?: number;
  meanOvr?: number;
  stdOvr?: number;
  isForeign?: boolean;
  isAsianQuota?: boolean;
  nationality?: string;
  rosterLevel?: 1 | 2;
  salary?: number;
  usedNames?: Set<string>;
}): Player {
  const isPitcher = opts.position === 'SP' || opts.position === 'RP';
  const isAsianQuota = Boolean(opts.isAsianQuota);
  const isForeign = Boolean(opts.isForeign) || isAsianQuota;
  const age = opts.age ?? randInt(19, 34);
  const targetMean = opts.meanOvr ?? 58;
  const targetStd = opts.stdOvr ?? 7.5;
  const baseAbility = clamp(gaussian(targetMean, targetStd), 34, 88);
  const chosenNationality =
    opts.nationality ??
    (isAsianQuota
      ? pickWeightedAsianNationality()
      : isForeign
      ? pickWeightedForeignNationality()
      : '대한민국');
  const pickOneName = () => randomNameByNationality(chosenNationality);
  let playerName = pickOneName();
  for (let tries = 0; tries < 30; tries += 1) {
    const taken = recentUsedNames.has(playerName) || Boolean(opts.usedNames?.has(playerName));
    if (!taken) break;
    playerName = pickOneName();
  }
  rememberName(playerName);
  opts.usedNames?.add(playerName);

  const player: Player = {
    id: uid('p'),
    name: playerName,
    age,
    position: opts.position,
    isPitcher,
    isForeign,
    isAsianQuota,
    kboForeignSeasons: isForeign ? 0 : undefined,
    nationality: chosenNationality,
    teamId: opts.teamId,
    rosterLevel: opts.rosterLevel ?? 1,
    salary: 1,
    contractYears: isForeign ? 1 : randInt(1, 3),
    overall: 50,
    potential: 55,
    scoutNoise: randInt(-9, 9),
    fatigue: 0,
    injuryDays: 0,
    morale: randInt(60, 82),
    peakAge: randInt(26, 30),
    personality: {
      workEthic: clamp(Math.round(gaussian(58, 16)), 20, 98),
      clutch: clamp(Math.round(gaussian(55, 16)), 20, 98),
      loyalty: clamp(Math.round(gaussian(55, 18)), 15, 98),
    },
    stats: emptyStats(),
    careerStats: emptyStats(),
    serviceYears: Math.max(0, age - 19),
    loyaltyTeamId: opts.teamId,
  };

  if (isPitcher) {
    player.pitcher = {
      stuff: clamp(Math.round(baseAbility + gaussian(0, 5.5)), 28, 95),
      control: clamp(Math.round(baseAbility + gaussian(0, 5.5)), 28, 95),
      breaking: clamp(Math.round(baseAbility + gaussian(0, 5.5)), 28, 95),
      stamina:
        opts.position === 'SP'
          ? clamp(Math.round(gaussian(68, 8)), 45, 94)
          : clamp(Math.round(gaussian(42, 8)), 25, 68),
    };
  } else {
    player.batter = {
      contact: clamp(Math.round(baseAbility + gaussian(0, 5.5)), 28, 95),
      power: clamp(Math.round(baseAbility + gaussian(0, 7)), 25, 96),
      eye: clamp(Math.round(baseAbility + gaussian(0, 6)), 25, 95),
      speed: clamp(Math.round(gaussian(56, 12)), 25, 95),
      defense: clamp(Math.round(gaussian(58, 9)), 30, 94),
    };
  }

  player.overall = calcOverall(player);
  const upside = age <= 24 ? randInt(5, 22) : age <= 28 ? randInt(1, 8) : 0;
  player.potential = clamp(player.overall + upside, player.overall, 93);
  player.salary =
    opts.salary ??
    (isAsianQuota
      ? Math.round(clamp(calcSuggestedSalary(player.overall, age, false) * 1.15, 1.8, 7.5) * 10) / 10
      : calcSuggestedSalary(player.overall, age, isForeign));
  player.fame = clamp(Math.round((player.overall - 36) * 1.45 + (isForeign ? 14 : 0) + (age >= 26 ? 6 : 0) + rand(-8, 12)), 5, 96);
  player.condition = randInt(55, 85);
  player.favorite = false;
  if (!isPitcher) {
    const bp = opts.position as BatterPosition;
    player.primaryPosition = bp;
    const secondaryMap: Record<BatterPosition, BatterPosition[]> = {
      C: ['DH', '1B'],
      '1B': ['DH', '3B'],
      '2B': ['SS', '3B'],
      '3B': ['1B', '2B'],
      SS: ['2B', '3B'],
      LF: ['RF', 'CF', 'DH'],
      CF: ['LF', 'RF'],
      RF: ['LF', 'CF', 'DH'],
      DH: ['1B', 'LF'],
    };
    const candidates = secondaryMap[bp] ?? ['DH'];
    const count = Math.random() < 0.65 ? 1 : 2;
    player.secondaryPositions = candidates.slice(0, count);
  } else {
    player.preferredRole = opts.position === 'SP' ? 'SP' : player.overall >= 60 && Math.random() < 0.35 ? 'CL' : 'RP';
  }
  if (!isForeign) {
    const homeReg = pickWeightedHometown();
    player.hometownRegionId = homeReg.id;
    player.hometownProvince = homeReg.province;
  }
  player.teamTenureYears = opts.teamId ? Math.min(player.serviceYears, randInt(1, 8)) : 0;
  if ((player.teamTenureYears ?? 0) >= 7) {
    player.personality.loyalty = Math.max(player.personality.loyalty, 82);
    player.isFranchiseStar = true;
  }
  return player;
}

const COACH_STYLE_POOL: Record<CoachRole, { style: CoachStyle; label: string; effect: string }[]> = {
  manager: [
    { style: 'playersManager', label: '덕장', effect: '선수 사기 회복 +30%, 감독 갈등 완화' },
    { style: 'clutchMaster', label: '승부사', effect: '포스트시즌 클러치 타격/투구 보정' },
    { style: 'developer', label: '육성형', effect: '23세 이하 유망주 연간 성장 속도 상승' },
    { style: 'analytics', label: '데이터형', effect: '정규시즌 전반적 팀 공격·투구 효율 소폭 상승' },
  ],
  hitting: [
    { style: 'powerHit', label: '장타 지향', effect: '팀 타자 장타·홈런 확률 보정' },
    { style: 'contactEye', label: '교타·선구', effect: '팀 타자 컨택·볼넷 확률 보정' },
    { style: 'speedBall', label: '기동력', effect: '도루 성공률·주루 진루 보정' },
  ],
  pitching: [
    { style: 'velocity', label: '강속구', effect: '투수 구위(삼진) 능력 보정' },
    { style: 'controlMaster', label: '제구 마스터', effect: '투수 제구(볼넷 억제) 보정' },
    { style: 'breakingMaster', label: '변화구 장인', effect: '투수 변화구(장타 억제) 보정' },
  ],
  development: [
    { style: 'youthFocus', label: '조기 완성', effect: '23세 이하 유망주 성장 속도 +35%' },
    { style: 'longevity', label: '노쇠 완화', effect: '30세 이상 베테랑 기량 하락 둔화' },
  ],
  scout: [
    { style: 'prospectEye', label: '원석 발굴', effect: '신인/유망주 잠재력 예측 정확도 +10' },
    { style: 'proScout', label: '즉시전력', effect: 'FA/트레이드 선수 스카우트 정확도 +10' },
  ],
  medical: [
    { style: 'preventive', label: '예방 전문', effect: '경기 중 부상 발생 확률 추가 -20%' },
    { style: 'rehab', label: '재활 전문', effect: '일일 부상 회복 속도 대폭 증가' },
  ],
};

export function randomStrategy(): Strategy {
  return {
    offense: pick(['bigball', 'balanced', 'smallball']),
    baserunning: pick(['aggressive', 'balanced', 'conservative']),
    starterHook: pick(['quick', 'normal', 'long']),
    bullpen: pick(['fixed', 'situational']),
  };
}

export function generateCoach(role: CoachRole, meanRating = 60, formerPlayer?: Player): Coach {
  const rating = clamp(Math.round(gaussian(meanRating, 9)), 42, 92);
  const salary = Math.round(clamp((rating - 30) * 0.14, 1.5, 9) * 10) / 10;
  const pickedStyle = pick(COACH_STYLE_POOL[role]);
  return {
    id: uid('c'),
    name: formerPlayer ? formerPlayer.name : randomKoreanName(),
    role,
    rating,
    salary,
    tendency: randomStrategy(),
    satisfaction: 75,
    formerPlayerId: formerPlayer?.id,
    style: pickedStyle.style,
    styleLabel: pickedStyle.label,
    styleEffect: pickedStyle.effect,
    age: formerPlayer ? clamp(formerPlayer.age + 1, 36, 52) : randInt(41, 61),
    tenureYears: 0,
    championships: 0,
    contractYears: randInt(2, 3),
  };
}

export function generateTeamCoaches(): Coach[] {
  return [
    generateCoach('manager', 62),
    generateCoach('hitting', 60),
    generateCoach('pitching', 60),
    generateCoach('development', 58),
    generateCoach('scout', 58),
    generateCoach('medical', 60),
  ];
}

export function generateCoachPool(existingLegends: Coach[] = []): Coach[] {
  const roles: CoachRole[] = ['manager', 'hitting', 'pitching', 'development', 'scout', 'medical'];
  const seen = new Set<string>();
  const pool: Coach[] = [];
  for (const c of existingLegends) {
    if (!c.formerPlayerId || seen.has(c.id)) continue;
    seen.add(c.id);
    pool.push(c);
    if (pool.length >= 4) break;
  }
  for (const role of roles) {
    const solid = generateCoach(role, 62);
    const high = generateCoach(role, 72);
    for (const c of [solid, high]) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        pool.push(c);
      }
    }
  }
  return pool;
}

export function generateRosterForTeam(teamId: string, meanOvr = 58): Player[] {
  const roster: Player[] = [];
  const batterPositions: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

  // Starting 9 + 6 realistic bench batters (1군 타자 15명: 제2포수, 내야 유틸/백업, 코너/대타, 대주자/외야)
  for (const pos of batterPositions) {
    roster.push(generatePlayer({ teamId, position: pos, age: randInt(22, 33), meanOvr: meanOvr + 2, rosterLevel: 1 }));
  }
  const benchPos: BatterPosition[] = ['C', 'SS', '2B', '3B', 'CF', 'LF'];
  for (const pos of benchPos) {
    roster.push(generatePlayer({ teamId, position: pos, age: randInt(20, 31), meanOvr: meanOvr - 4, rosterLevel: 1 }));
  }

  // Starting 5 + 8 relievers (1군 투수 13명 → KBO 1군 등록 정원 28명!)
  for (let i = 0; i < 5; i++) {
    roster.push(generatePlayer({ teamId, position: 'SP', age: randInt(22, 33), meanOvr: meanOvr + (i < 2 ? 4 : -1), rosterLevel: 1 }));
  }
  for (let i = 0; i < 8; i++) {
    const rp = generatePlayer({ teamId, position: 'RP', age: randInt(21, 33), meanOvr: meanOvr + (i === 0 ? 4 : -2), rosterLevel: 1 });
    if (i === 0) rp.preferredRole = 'CL';
    roster.push(rp);
  }

  // 2군 / 퓨처스 17명 (전 포지션 백업 + 대체 선발 3 + 불펜 5 → 구단 총원 45명)
  const farmBatPos: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
  for (const pos of farmBatPos) {
    roster.push(generatePlayer({ teamId, position: pos, age: randInt(19, 25), meanOvr: meanOvr - 10, rosterLevel: 2, salary: 0.4 }));
  }
  const farmPitPos: Position[] = ['SP', 'SP', 'SP', 'RP', 'RP', 'RP', 'RP', 'RP'];
  for (const pos of farmPitPos) {
    roster.push(generatePlayer({ teamId, position: pos, age: randInt(19, 25), meanOvr: meanOvr - 10, rosterLevel: 2, salary: 0.4 }));
  }

  return roster;
}

export function generateDraftPool(
  year: number,
  userProvince?: string,
  academyLevel = 0,
  includeLegendProspect = false,
  includeSuperstar = false,
): Player[] {
  const positions: Position[] = ['SP', 'SP', 'RP', 'RP', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
  const pool: Player[] = [];
  const targetProv = userProvince as Province | undefined;
  for (let i = 0; i < 50; i++) {
    const pos = pick(positions);
    const p = generatePlayer({
      teamId: null,
      position: pos,
      age: randInt(19, 22),
      meanOvr: 41,
      stdOvr: 4.5,
      rosterLevel: 2,
      salary: 0.4,
    });
    if (p.overall > 55) {
      const ratio = 55 / p.overall;
      if (p.isPitcher && p.pitcher) {
        p.pitcher.stuff = clamp(Math.round(p.pitcher.stuff * ratio), 28, 70);
        p.pitcher.control = clamp(Math.round(p.pitcher.control * ratio), 28, 70);
        p.pitcher.breaking = clamp(Math.round(p.pitcher.breaking * ratio), 28, 70);
      } else if (p.batter) {
        p.batter.contact = clamp(Math.round(p.batter.contact * ratio), 28, 70);
        p.batter.power = clamp(Math.round(p.batter.power * ratio), 25, 70);
        p.batter.eye = clamp(Math.round(p.batter.eye * ratio), 25, 70);
      }
      p.overall = calcOverall(p);
    }
    if (!p.hometownRegionId || !p.hometownProvince) {
      const fallbackReg = pickWeightedHometown();
      p.hometownRegionId = fallbackReg.id;
      p.hometownProvince = fallbackReg.province;
    }
    if (i < 6 && targetProv) {
      const reg = pickWeightedHometown(targetProv);
      p.hometownRegionId = reg.id;
      p.hometownProvince = reg.province;
      const acPotBoost = academyLevel >= 3 ? 4 : academyLevel >= 2 ? 2 : 0;
      const acPotCap = academyLevel >= 3 ? 95 : academyLevel >= 2 ? 93 : 91;
      p.potential = clamp(p.overall + randInt(16, 34) + acPotBoost, 58, acPotCap);
      if (academyLevel >= 3) {
        p.peakAge = clamp(p.peakAge + 2, 28, 33);
      } else if (academyLevel >= 2) {
        p.peakAge = clamp(p.peakAge + 1, 27, 32);
      }
    } else {
      p.potential = clamp(p.overall + randInt(10, 28), 52, 88);
    }
    p.contractYears = 3;
    p.scoutNoise = randInt(-11, 11);
    pool.push(p);
  }
  if (includeLegendProspect) {
    const legPos = pick(['SP', 'SS', 'CF', '3B', '1B', 'RF'] as Position[]);
    const lp = generatePlayer({
      teamId: null,
      position: legPos,
      age: 19,
      meanOvr: 53,
      stdOvr: 2,
      rosterLevel: 2,
      salary: 0.5,
    });
    const h = pickWeightedHometown();
    lp.hometownRegionId = h.id;
    lp.hometownProvince = h.province;
    lp.overall = clamp(lp.overall, 51, 56);
    lp.potential = randInt(92, 97);
    lp.peakAge = randInt(30, 33);
    lp.personality.workEthic = clamp(Math.max(lp.personality.workEthic, 80), 80, 96);
    lp.personality.clutch = clamp(Math.max(lp.personality.clutch, 78), 78, 96);
    lp.contractYears = 3;
    lp.scoutNoise = randInt(-5, 5);
    lp.isLegendProspect = true;
    pool.push(lp);
  }
  if (includeSuperstar) {
    const ssPos = pick(['SP', 'SP', 'SS', 'CF', '3B', '1B', 'RF', 'C'] as Position[]);
    const sp = generatePlayer({
      teamId: null,
      position: ssPos,
      age: randInt(18, 19),
      meanOvr: 62,
      stdOvr: 2.5,
      rosterLevel: 2,
      salary: 0.5,
    });
    const h = pickWeightedHometown();
    sp.hometownRegionId = h.id;
    sp.hometownProvince = h.province;
    if (sp.overall < 58 || sp.overall > 66) {
      const target = sp.overall < 58 ? 58 : 66;
      const ratio = target / Math.max(1, sp.overall);
      if (sp.isPitcher && sp.pitcher) {
        sp.pitcher.stuff = clamp(Math.round(sp.pitcher.stuff * ratio), 45, 78);
        sp.pitcher.control = clamp(Math.round(sp.pitcher.control * ratio), 45, 78);
        sp.pitcher.breaking = clamp(Math.round(sp.pitcher.breaking * ratio), 45, 78);
        sp.pitcher.stamina = clamp(Math.round(sp.pitcher.stamina * ratio), 45, 78);
      } else if (sp.batter) {
        sp.batter.contact = clamp(Math.round(sp.batter.contact * ratio), 45, 78);
        sp.batter.power = clamp(Math.round(sp.batter.power * ratio), 45, 78);
        sp.batter.eye = clamp(Math.round(sp.batter.eye * ratio), 45, 78);
        sp.batter.speed = clamp(Math.round(sp.batter.speed * ratio), 45, 78);
        sp.batter.defense = clamp(Math.round(sp.batter.defense * ratio), 45, 78);
      }
      sp.overall = calcOverall(sp);
    }
    sp.potential = randInt(93, 99);
    sp.peakAge = randInt(30, 33);
    sp.personality.workEthic = randInt(78, 95);
    sp.personality.clutch = randInt(78, 95);
    sp.fame = randInt(64, 80);
    sp.scoutNoise = randInt(-4, 4);
    sp.contractYears = 3;
    sp.isSuperstarProspect = true;
    pool.push(sp);
  }
  return pool.sort(
    (a, b) =>
      (b.isSuperstarProspect ? 2 : b.isLegendProspect ? 1 : 0) -
        (a.isSuperstarProspect ? 2 : a.isLegendProspect ? 1 : 0) || b.potential - a.potential,
  );
}

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function generateForeignPool(): Player[] {
  const pool: Player[] = [];
  // 일반 외국인 18명 (budget 6 / standard 7 / elite 5)
  const regPositions: Position[] = shuffleArray([
    'SP', 'SP', 'SP', 'SP', 'SP',
    'RP', 'RP', 'RP',
    'C',
    '1B', '2B', '3B', 'SS',
    'LF', 'CF', 'RF',
    pick(['SP', 'RP', '1B', '3B', 'LF', 'CF', 'RF', 'DH']),
    pick(['SP', 'RP', '1B', '3B', 'LF', 'CF', 'RF', 'DH']),
  ]);
  const regTiers: Array<'budget' | 'standard' | 'elite'> = [
    ...Array(6).fill('budget'),
    ...Array(7).fill('standard'),
    ...Array(5).fill('elite'),
  ];
  for (let i = 0; i < regPositions.length; i++) {
    const pos = regPositions[i];
    const tier = regTiers[i];
    const cfg =
      tier === 'budget'
        ? { age: randInt(23, 28), meanOvr: 59, stdOvr: 3.5, salary: Math.round(clamp(rand(2.0, 4.5), 2.0, 4.8) * 10) / 10 }
        : tier === 'elite'
        ? { age: randInt(27, 33), meanOvr: 75, stdOvr: 3.5, salary: Math.round(clamp(rand(10.5, 15.0), 10.0, 15.5) * 10) / 10 }
        : { age: randInt(26, 31), meanOvr: 67, stdOvr: 3.5, salary: Math.round(clamp(rand(5.5, 9.5), 5.2, 10.0) * 10) / 10 };
    const p = generatePlayer({
      teamId: null,
      position: pos,
      age: cfg.age,
      meanOvr: cfg.meanOvr,
      stdOvr: cfg.stdOvr,
      isForeign: true,
      rosterLevel: 1,
      salary: cfg.salary,
    });
    p.foreignTier = tier;
    p.kboForeignSeasons = 0;
    if (tier === 'elite') p.fame = clamp((p.fame ?? 60) + 10, 40, 96);
    pool.push(p);
  }

  // 아시아쿼터 8명 (budget 3 / standard 3 / elite 2)
  const asiaBatterPool = shuffleArray<Position>(['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']);
  const asiaPositions: Position[] = shuffleArray([
    'SP', 'SP', 'RP', 'RP',
    asiaBatterPool[0], asiaBatterPool[1], asiaBatterPool[2], asiaBatterPool[3],
  ]);
  const asiaTiers: Array<'budget' | 'standard' | 'elite'> = [
    ...Array(3).fill('budget'),
    ...Array(3).fill('standard'),
    ...Array(2).fill('elite'),
  ];
  for (let i = 0; i < asiaPositions.length; i++) {
    const pos = asiaPositions[i];
    const tier = asiaTiers[i];
    const cfg =
      tier === 'budget'
        ? { age: randInt(22, 26), meanOvr: 56, stdOvr: 3.0, salary: Math.round(clamp(rand(1.2, 2.5), 1.2, 2.8) * 10) / 10 }
        : tier === 'elite'
        ? { age: randInt(26, 31), meanOvr: 69, stdOvr: 3.0, salary: Math.round(clamp(rand(5.5, 8.0), 5.2, 8.5) * 10) / 10 }
        : { age: randInt(24, 29), meanOvr: 62, stdOvr: 3.0, salary: Math.round(clamp(rand(3.0, 5.0), 2.8, 5.4) * 10) / 10 };
    const p = generatePlayer({
      teamId: null,
      position: pos,
      age: cfg.age,
      meanOvr: cfg.meanOvr,
      stdOvr: cfg.stdOvr,
      isForeign: true,
      isAsianQuota: true,
      rosterLevel: 1,
      salary: cfg.salary,
    });
    p.foreignTier = tier;
    p.kboForeignSeasons = 0;
    if (tier === 'elite') p.fame = clamp((p.fame ?? 50) + 8, 35, 92);
    pool.push(p);
  }
  return pool.sort((a, b) => b.overall - a.overall);
}

export function generateOverseasReturnees(count = randInt(2, 3), teamIds?: string[]): Player[] {
  const positions: Position[] = ['SP', 'RP', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
  const list: Player[] = [];
  for (let i = 0; i < count; i++) {
    const pos = pick(positions);
    const r = Math.random();
    const league: 'MLB' | 'NPB' | 'MiLB' = r < 0.35 ? 'MLB' : r < 0.7 ? 'NPB' : 'MiLB';
    const cfg =
      league === 'MLB'
        ? { age: randInt(28, 34), meanOvr: 74, stdOvr: 3.5, salary: Math.round(clamp(rand(14.0, 23.0), 13.5, 24.0) * 10) / 10, fame: randInt(80, 96) }
        : league === 'NPB'
        ? { age: randInt(27, 33), meanOvr: 69, stdOvr: 3.5, salary: Math.round(clamp(rand(9.0, 15.5), 8.5, 16.5) * 10) / 10, fame: randInt(68, 88) }
        : { age: randInt(24, 27), meanOvr: 63, stdOvr: 3.8, salary: Math.round(clamp(rand(4.5, 9.0), 4.0, 9.5) * 10) / 10, fame: randInt(52, 72) };
    const p = generatePlayer({
      teamId: null,
      position: pos,
      age: cfg.age,
      meanOvr: cfg.meanOvr,
      stdOvr: cfg.stdOvr,
      isForeign: false,
      isAsianQuota: false,
      rosterLevel: 1,
      salary: cfg.salary,
    });
    const reg = pickWeightedHometown();
    p.nationality = '대한민국';
    p.isForeign = false;
    p.isAsianQuota = false;
    p.teamId = null;
    p.loyaltyTeamId = teamIds && teamIds.length > 0 ? pick(teamIds) : null;
    p.contractYears = 3;
    p.hometownRegionId = reg.id;
    p.hometownProvince = reg.province;
    p.fame = cfg.fame;
    p.overseasReturn = league;
    if (league === 'MiLB') {
      p.potential = clamp(p.overall + randInt(10, 22), 74, 91);
    }
    list.push(p);
  }
  return list.sort((a, b) => b.overall - a.overall);
}

export function generateSponsorOffers(
  team: Team,
  region: RegionInfo,
  seasonsPlayed = 0,
  hasLegendSponsorUnlock = false,
  reputationScore?: number,
): OfferPool {
  const estRep =
    reputationScore ??
    clamp(
      Math.round(
        (team.lastRank <= 2 ? 22 : team.lastRank <= 5 ? 15 : 8) +
          Math.min(12, team.championships * 4) +
          (team.fanLoyalty * 0.6 + (team.fanInterest ?? Math.round(region.baseballInterest * 50)) * 0.4) * 0.25 +
          Math.min(14, team.facilities.stadiumLevel * 2 + (team.facilities.dome ? 3 : 0) + Math.min(4, seasonsPlayed)) +
          (region.marketScore - 0.85) * 10 +
          (region.baseballInterest - 0.8) * 5,
      ),
      10,
      100,
    );
  const repTier: 1 | 2 | 3 | 4 | 5 =
    estRep >= 82 ? 5 : estRep >= 68 ? 4 : estRep >= 52 ? 3 : estRep >= 36 ? 2 : 1;

  const rankFactor = team.lastRank <= 2 ? 1.22 : team.lastRank <= 5 ? 1.06 : 0.9;
  const loyaltyFactor = 0.72 + team.fanLoyalty / 240;
  const marketFactor = 0.85 + (region.marketScore - 0.9) * 0.75;
  const interestFactor = 0.85 + region.baseballInterest * 0.16;
  const power = rankFactor * loyaltyFactor * marketFactor * interestFactor;
  const bonusMarket = 0.82 + marketFactor * 0.18;

  // Rich catalog of naming sponsors across tiers 1..5 — curated down to 3 offers matching repTier
  const namingCatalog: NamingSponsor[] = [
    {
      id: uid('ns'),
      name: `${region.shortName}시민`,
      tier: 1,
      industry: '공공/안정형',
      annualSupport: Math.round(14 * (0.9 + region.marketScore * 0.08) * 10) / 10,
      bonusTarget: 'none',
      bonusGoalType: 'none',
      bonusAmount: 0,
      yearsLeft: 99,
      pressure: 15,
      description: '보장 위주 안정 계약 (압박 없음)',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '로컬푸드',
      tier: 1,
      industry: '식품/지역형',
      annualSupport: Math.round(13.5 * power * 10) / 10,
      bonusTarget: 'fiveHundred',
      bonusGoalType: 'loyalty70',
      bonusAmount: Math.round(10 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 25,
      description: '지역 밀착 중견 브랜드 · 팬심 상승 시 보너스',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '한빛제약',
      tier: 2,
      industry: '제약/안정형',
      annualSupport: Math.round(16 * power * 10) / 10,
      bonusTarget: 'fiveHundred',
      bonusGoalType: 'none',
      bonusAmount: Math.round(10 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 35,
      description: '꾸준한 기본금 + 5할 승률 달성 인센티브',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '새벽바이오',
      tier: 2,
      industry: '바이오/균형형',
      annualSupport: Math.round(15.5 * power * 10) / 10,
      bonusTarget: 'fiveHundred',
      bonusGoalType: 'none',
      bonusAmount: Math.round(11 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 35,
      description: '5할 승률(72승) 달성 시 안정적인 추가 지원',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '오빗모바일',
      tier: 2,
      industry: 'IT/팬덤형',
      annualSupport: Math.round(14.5 * power * 10) / 10,
      bonusTarget: 'fiveHundred',
      bonusGoalType: 'loyalty70',
      bonusAmount: Math.round(16 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 42,
      description: '낮은 기본금 · 팬 충성도 70↑ 달성 시 고액 보너스',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '넥스트뱅크',
      tier: 3,
      industry: '금융/성적형',
      annualSupport: Math.round(21 * power * 10) / 10,
      bonusTarget: 'postseason',
      bonusGoalType: 'rank5',
      bonusAmount: Math.round(19 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 58,
      description: '가을야구(5위 이상) 진출 시 대폭 추가 지원',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '태양에너지',
      tier: 3,
      industry: '에너지/타격형',
      annualSupport: Math.round(19.5 * power * 10) / 10,
      bonusTarget: 'fiveHundred',
      bonusGoalType: 'teamHr120',
      bonusAmount: Math.round(18 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 52,
      description: '팀 홈런 120개↑ 달성 시 빅볼 인센티브',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '퍼스트카드',
      tier: 3,
      industry: '금융/흥행형',
      annualSupport: Math.round(19 * power * 10) / 10,
      bonusTarget: 'none',
      bonusGoalType: 'starSigning',
      bonusAmount: Math.round(17 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 50,
      description: '유명 선수 영입 및 흥행 달성 시 추가 지원',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '글로벌스타',
      tier: 3,
      industry: '엔터/흥행형',
      annualSupport: Math.round(18.5 * power * 10) / 10,
      bonusTarget: 'none',
      bonusGoalType: 'starSigning',
      bonusAmount: Math.round(16 * bonusMarket * 10) / 10,
      yearsLeft: 2,
      pressure: 48,
      description: '스타 플레이어 영입 시 홍보 보너스',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '대한모빌리티',
      tier: 4,
      industry: '자동차/강팀형',
      annualSupport: Math.round(28 * power * 10) / 10,
      bonusTarget: 'postseason',
      bonusGoalType: 'rank3',
      bonusAmount: Math.round(26 * bonusMarket * 10) / 10,
      yearsLeft: 3,
      pressure: 72,
      description: '정규시즌 3위 이내 진입 시 대형 성과 보너스',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '하이테크전자',
      tier: 4,
      industry: '전자/명문형',
      annualSupport: Math.round(27 * power * 10) / 10,
      bonusTarget: 'postseason',
      bonusGoalType: 'loyalty80',
      bonusAmount: Math.round(24 * bonusMarket * 10) / 10,
      yearsLeft: 3,
      pressure: 68,
      description: '팬 충성도 80+ 유지 시 프리미엄 마케팅 보너스',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '코리아그룹',
      tier: 4,
      industry: '대기업/우승도전형',
      annualSupport: Math.round(31 * power * 10) / 10,
      bonusTarget: 'champion',
      bonusGoalType: 'champion',
      bonusAmount: Math.round(38 * bonusMarket * 10) / 10,
      yearsLeft: 3,
      pressure: 82,
      description: '기본금 우수 + 우승 시 초대형 프리미엄 보너스',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '넥서스 글로벌',
      tier: 5,
      industry: '글로벌 테크/왕조형',
      annualSupport: Math.round(36 * power * 10) / 10,
      bonusTarget: 'champion',
      bonusGoalType: 'champion',
      bonusAmount: Math.round(48 * bonusMarket * 10) / 10,
      yearsLeft: 3,
      pressure: 90,
      description: '명문 왕조 전용 최상위 타이틀 스폰서',
      unlocked: true,
    },
    {
      id: uid('ns'),
      name: '태평양물산',
      tier: 5,
      industry: '글로벌 상사/왕조형',
      annualSupport: Math.round(35 * power * 10) / 10,
      bonusTarget: 'postseason',
      bonusGoalType: 'rank3',
      bonusAmount: Math.round(34 * bonusMarket * 10) / 10,
      yearsLeft: 3,
      pressure: 84,
      description: '상위권 유지 시 안정적 대형 글로벌 지원',
      unlocked: true,
    },
  ];

  // 추가 네이밍 스폰서 (다양한 산업군) — 구단 평판 티어 기준으로 2~3개만 노출됨
  const extraNaming: [string, NamingSponsor['tier'], string, number, NamingSponsor['bonusTarget'], NonNullable<NamingSponsor['bonusGoalType']>, number, number, number, string][] = [
    ['도담식품', 1, '식품/지역형', 13, 'fiveHundred', 'none', 8, 2, 22, '지역 향토 식품 기업 · 5할 달성 소액 보너스'],
    ['한마음상호금융', 1, '금융/안정형', 14, 'none', 'none', 0, 3, 12, '조합형 금융 · 압박 없는 안정 지원'],
    ['청람생수', 1, '음료/팬덤형', 12.5, 'none', 'loyalty70', 9, 2, 20, '지역 생수 브랜드 · 팬심 70↑ 보너스'],
    ['바로택배', 2, '물류/균형형', 15.5, 'fiveHundred', 'none', 11, 2, 34, '전국 택배망 · 5할 승률 인센티브'],
    ['미르게임즈', 2, '게임/팬덤형', 14, 'none', 'starSigning', 15, 2, 40, '게임사 · 스타 영입 시 콜라보 보너스'],
    ['라온페이', 2, '핀테크/흥행형', 15, 'none', 'attendance600k', 14, 2, 38, '간편결제 · 관중 60만 돌파 시 보너스'],
    ['코코뷰티', 2, '뷰티/팬덤형', 14.5, 'none', 'loyalty70', 14, 2, 36, 'K-뷰티 · 여성 팬덤 확대 마케팅'],
    ['스카이텔레콤', 3, '통신/흥행형', 20, 'none', 'attendance600k', 18, 2, 50, '이동통신 · 흥행 연동형 대형 마케팅'],
    ['누리항공', 3, '항공/성적형', 20.5, 'postseason', 'rank5', 18, 2, 54, '항공사 · 가을야구 진출 시 보너스'],
    ['알파AI', 3, 'AI·클라우드/타격형', 19, 'none', 'teamHr120', 19, 2, 52, 'AI 스타트업 유니콘 · 데이터 야구 홍보'],
    ['빅웨이브엔터', 3, 'K-엔터/흥행형', 18.5, 'none', 'starSigning', 18, 2, 46, '엔터사 · 스타 마케팅 시너지'],
    ['한결화재', 3, '보험/안정형', 21, 'fiveHundred', 'none', 14, 3, 44, '손해보험 · 기본금 높고 압박 적음'],
    ['동방해운', 4, '조선·해운/강팀형', 28.5, 'postseason', 'rank3', 25, 3, 70, '해운 대기업 · 3위 이내 대형 보너스'],
    ['에코배터리', 4, '이차전지/명문형', 29, 'none', 'loyalty80', 24, 3, 66, '배터리 소재 · 팬 충성도 80+ 프리미엄'],
    ['파란증권', 4, '증권/성적형', 27.5, 'postseason', 'rank3', 24, 3, 68, '증권사 · 상위권 유지 시 성과급'],
    ['한누리방산', 4, '방산·항공/강팀형', 30, 'postseason', 'teamHr150', 26, 3, 74, '방산 그룹 · 팀 홈런 150↑ 파워 보너스'],
    ['오리온테크', 5, '반도체/왕조형', 37, 'champion', 'champion', 46, 3, 88, '글로벌 반도체 · 우승 시 초대형 보너스'],
    ['K-모빌리티그룹', 5, '모빌리티/왕조형', 36.5, 'postseason', 'rank3', 36, 3, 82, '글로벌 완성차 · 상위권 안정 대형 지원'],
    ['셀트리온스', 5, '바이오/명문형', 35.5, 'none', 'loyalty80', 34, 3, 78, '글로벌 바이오 · 명문 이미지 프리미엄'],
  ];
  extraNaming.forEach(([name, tier, industry, base, target, goal, bonus, years, pressure, description]) => {
    namingCatalog.push({
      id: uid('ns'),
      name,
      tier,
      industry,
      annualSupport: Math.round(base * (tier === 1 && target === 'none' && goal === 'none' ? 0.9 + region.marketScore * 0.08 : power) * 10) / 10,
      bonusTarget: target,
      bonusGoalType: goal,
      bonusAmount: Math.round(bonus * bonusMarket * 10) / 10,
      yearsLeft: years,
      pressure,
      description,
      unlocked: true,
    });
  });

  const legendOffer: NamingSponsor | null = hasLegendSponsorUnlock
    ? {
        id: uid('ns'),
        name: '글로벌 아펙스',
        tier: 5,
        industry: '초특급/전설해금',
        annualSupport: Math.round(38 * power * 10) / 10,
        bonusTarget: 'champion',
        bonusGoalType: 'champion',
        bonusAmount: Math.round(36 * bonusMarket * 10) / 10,
        yearsLeft: 3,
        pressure: 62,
        description: '전설 해금 전용 초특급 스폰서 · 우승 시 초대형 보너스',
        unlocked: true,
      }
    : null;

  // Pick exactly 3 naming offers matching club reputation tier (repTier - 1 .. repTier + 1)
  const pickFromTier = (tier: number, exclude: Set<string>): NamingSponsor | undefined => {
    const cands = namingCatalog.filter((n) => n.tier === tier && !exclude.has(n.name));
    if (cands.length === 0) return undefined;
    return pick(cands);
  };
  const namingOffers: NamingSponsor[] = [];
  const usedNames = new Set<string>();
  const addOffer = (o?: NamingSponsor | null) => {
    if (!o || usedNames.has(o.name) || namingOffers.length >= 3) return;
    usedNames.add(o.name);
    namingOffers.push(o);
  };
  if (repTier === 1) {
    addOffer(namingCatalog[0]); // 지역 시민 구단 항상 포함
    addOffer(pickFromTier(1, usedNames));
    addOffer(pickFromTier(2, usedNames));
  } else {
    if (legendOffer && repTier >= 3) addOffer(legendOffer);
    addOffer(pickFromTier(Math.min(5, repTier + (repTier <= 3 ? 0 : 1)), usedNames));
    addOffer(pickFromTier(repTier, usedNames));
    addOffer(pickFromTier(Math.max(1, repTier - 1), usedNames));
    addOffer(pickFromTier(Math.min(5, repTier + 1), usedNames));
    addOffer(pickFromTier(Math.max(1, repTier - 1), usedNames));
  }
  while (namingOffers.length < 3) {
    const fb = namingCatalog.find((n) => !usedNames.has(n.name) && Math.abs(n.tier - repTier) <= 1);
    if (!fb) break;
    addOffer(fb);
  }
  namingOffers.sort((a, b) => a.tier - b.tier || a.annualSupport - b.annualSupport);

  // Rich stadium deal catalog -> curate 2~3 offers matched to repTier & stadium level
  const fixedStadiumBrand = pick(STADIUM_BRAND_POOL).name;
  const stLv = team.facilities.stadiumLevel;
  const domeAdd = team.facilities.dome ? 9 : 0;
  const stadiumCatalog: { minTier: number; deal: StadiumNamingDeal }[] = [
    {
      minTier: 1,
      deal: {
        id: uid('std'),
        sponsorName: fixedStadiumBrand,
        stadiumFullName: `${fixedStadiumBrand} ${team.facilities.dome ? '돔' : '파크'}`,
        annualFee: Math.round((7 + stLv * 2.6 + domeAdd) * bonusMarket * 10) / 10,
        yearsLeft: 4,
        contractType: 'fixed',
        bonusGoalType: 'none',
        bonusAmount: 0,
        unlocked: true,
      },
    },
    {
      minTier: 1,
      deal: {
        id: uid('std'),
        sponsorName: `${region.shortName}뱅크`,
        stadiumFullName: `${region.shortName}뱅크 ${team.facilities.dome ? '돔' : '필드'}`,
        annualFee: Math.round((5.5 + stLv * 2.2 + domeAdd * 0.8) * bonusMarket * 10) / 10,
        yearsLeft: 3,
        contractType: 'performance',
        bonusGoalType: 'loyalty70',
        bonusAmount: Math.round((9 + stLv * 2.2) * 10) / 10,
        unlocked: true,
      },
    },
    {
      minTier: 2,
      deal: {
        id: uid('std'),
        sponsorName: '메가쇼핑',
        stadiumFullName: team.facilities.dome ? '메가쇼핑 돔' : '메가쇼핑 아레나',
        annualFee: Math.round((5 + stLv * 2.1 + domeAdd * 0.8) * bonusMarket * 10) / 10,
        yearsLeft: 2,
        contractType: 'performance',
        bonusGoalType: 'attendance600k',
        bonusAmount: Math.round((12 + stLv * 3.0) * 10) / 10,
        unlocked: true,
      },
    },
    {
      minTier: 3,
      deal: {
        id: uid('std'),
        sponsorName: '솔라에너지',
        stadiumFullName: team.facilities.dome ? '솔라 돔' : '솔라 볼파크',
        annualFee: Math.round((5.5 + stLv * 2.4 + domeAdd * 0.9) * bonusMarket * 10) / 10,
        yearsLeft: 2,
        contractType: 'performance',
        bonusGoalType: 'rank3',
        bonusAmount: Math.round((16 + stLv * 3.2) * 10) / 10,
        unlocked: true,
      },
    },
    {
      minTier: 3,
      deal: {
        id: uid('std'),
        sponsorName: '넥스트클라우드',
        stadiumFullName: team.facilities.dome ? '넥스트클라우드 돔' : '넥스트클라우드 파크',
        annualFee: Math.round((8.5 + stLv * 2.8 + domeAdd) * bonusMarket * 10) / 10,
        yearsLeft: 3,
        contractType: 'fixed',
        bonusGoalType: 'none',
        bonusAmount: 0,
        unlocked: true,
      },
    },
    {
      minTier: 4,
      deal: {
        id: uid('std'),
        sponsorName: '하이퍼모터스',
        stadiumFullName: team.facilities.dome ? '하이퍼 돔' : '하이퍼 스타디움',
        annualFee: Math.round((10 + stLv * 3.2 + domeAdd * 1.1) * bonusMarket * 10) / 10,
        yearsLeft: 3,
        contractType: 'performance',
        bonusGoalType: 'champion',
        bonusAmount: Math.round((22 + stLv * 3.5) * 10) / 10,
        unlocked: true,
      },
    },
  ];
  // 추가 구장 네이밍 후보 (다양한 산업군)
  const extraStadiums: [number, string, string, string, number, number, StadiumNamingDeal['contractType'], NonNullable<StadiumNamingDeal['bonusGoalType']>, number][] = [
    [1, '청람생수', '그린필드', '돔', 5, 2.2, 'performance', 'loyalty70', 8],
    [1, '바삭치킨', '볼파크', '돔', 6, 2.3, 'fixed', 'none', 0],
    [2, '라온페이', '스타디움', '돔', 6.5, 2.4, 'performance', 'attendance600k', 11],
    [2, '한결화재', '필드', '돔', 7.5, 2.5, 'fixed', 'none', 0],
    [3, '스카이텔레콤', '파크', '돔', 7, 2.6, 'performance', 'rank5', 14],
    [3, '미르게임즈', '아레나', '돔', 6.5, 2.5, 'performance', 'starSigning', 15],
    [4, '동방해운', '하버파크', '돔', 10, 3.0, 'fixed', 'none', 0],
    [4, '에코배터리', '에너지파크', '돔', 9, 3.0, 'performance', 'loyalty80', 20],
    [5, '오리온테크', '스타디움', '돔', 11, 3.4, 'performance', 'champion', 26],
    [5, '누리항공', '에어파크', '돔', 12, 3.4, 'fixed', 'none', 0],
  ];
  extraStadiums.forEach(([minTier, name, suffix, domeSuffix, base, perLv, contractType, goal, bonus]) => {
    stadiumCatalog.push({
      minTier,
      deal: {
        id: uid('std'),
        sponsorName: name,
        stadiumFullName: `${name} ${team.facilities.dome ? domeSuffix : suffix}`,
        annualFee: Math.round((base + stLv * perLv + domeAdd * (contractType === 'fixed' ? 1 : 0.85)) * bonusMarket * 10) / 10,
        yearsLeft: contractType === 'fixed' ? randInt(3, 4) : randInt(2, 3),
        contractType,
        bonusGoalType: goal,
        bonusAmount: bonus > 0 ? Math.round((bonus + stLv * 2.8) * 10) / 10 : 0,
        unlocked: true,
      },
    });
  });
  const eligibleStadiums = stadiumCatalog.filter((x) => x.minTier <= Math.max(1, repTier));
  const stadiumSeen = new Set<string>();
  const stadiumOffers = shuffleArray(eligibleStadiums)
    .sort((a, b) => Math.abs(a.minTier - repTier) - Math.abs(b.minTier - repTier))
    .filter((x) => (stadiumSeen.has(x.deal.sponsorName) ? false : (stadiumSeen.add(x.deal.sponsorName), true)))
    .slice(0, repTier >= 3 ? 3 : 2)
    .map((x) => x.deal);

  // Rich sub-sponsor catalog -> curate 2~3 offers matching repTier across varied slots
  const subCatalog: {
    slot: SubSponsorDeal['slot'];
    minTier: number;
    goal: SubSponsorDeal['bonusGoalType'];
    cond: SubSponsorDeal['bonusCondition'];
    risk: SubSponsorDeal['riskProfile'];
  }[] = [
    { slot: 'uniform', minTier: 1, goal: 'rank5', cond: 'postseason', risk: 'balanced' },
    { slot: 'fence', minTier: 1, goal: 'loyalty70', cond: 'attendance', risk: 'safe' },
    { slot: 'scoreboard', minTier: 2, goal: 'teamHr120', cond: 'hrTop3', risk: 'balanced' },
    { slot: 'digital', minTier: 2, goal: 'starSigning', cond: 'none', risk: 'safe' },
    { slot: 'uniform', minTier: 3, goal: 'rank3', cond: 'postseason', risk: 'highBonus' },
    { slot: 'scoreboard', minTier: 3, goal: 'teamHr150', cond: 'hrTop3', risk: 'highBonus' },
    { slot: 'fence', minTier: 4, goal: 'loyalty80', cond: 'attendance', risk: 'highBonus' },
    { slot: 'digital', minTier: 4, goal: 'champion', cond: 'postseason', risk: 'highBonus' },
  ];
  const eligibleSubs = shuffleArray(subCatalog.filter((s) => s.minTier <= repTier));
  const chosenSlots = new Set<SubSponsorDeal['slot']>();
  const pickedSubs: typeof subCatalog = [];
  for (const s of eligibleSubs) {
    if (pickedSubs.length >= (repTier >= 2 ? 3 : 2)) break;
    if (chosenSlots.has(s.slot)) continue;
    chosenSlots.add(s.slot);
    pickedSubs.push(s);
  }
  const usedSubBrands = new Set<string>(team.subSponsors.map((x) => x.sponsorName));
  const subOffers: SubSponsorDeal[] = pickedSubs.map(({ slot, minTier, goal, cond, risk }) => {
    const brand = pick(SUB_SPONSOR_BRANDS.filter((b) => !usedSubBrands.has(b))) ?? pick(SUB_SPONSOR_BRANDS);
    usedSubBrands.add(brand);
    const tierBoost = 0.85 + minTier * 0.14;
    const base = (slot === 'uniform' ? 8 : slot === 'scoreboard' ? 6 : 5) * (0.72 + power * 0.22) * tierBoost;
    const annualFee = Math.round(base * (risk === 'highBonus' ? 0.52 : risk === 'balanced' ? 0.74 : 0.88) * 10) / 10;
    const bonusAmount = Math.round(base * (risk === 'highBonus' ? 1.4 : risk === 'balanced' ? 0.9 : 0.65) * 10) / 10;
    return {
      id: uid('sub'),
      slot,
      sponsorName: brand,
      annualFee,
      bonusCondition: cond,
      bonusGoalType: goal,
      bonusAmount,
      yearsLeft: randInt(1, 2),
      riskProfile: risk,
      unlocked: true,
    };
  });

  return { namingOffers, stadiumOffers, subOffers };
}

export function generateSchedule(teams: Team[]): GameState['schedule'] {
  const ids = teams.map((t) => t.id);
  const n = ids.length; // 10
  // Standard circle method: 9 rounds for 1 full cycle = 144 / 9 = 16 cycles
  const schedule: GameState['schedule'] = [];
  const rotation = [...ids];
  let day = 1;

  for (let cycle = 0; cycle < 16; cycle++) {
    for (let r = 0; r < n - 1; r++) {
      for (let i = 0; i < n / 2; i++) {
        const a = rotation[i];
        const b = rotation[n - 1 - i];
        const homeId = (cycle + r + i) % 2 === 0 ? a : b;
        const awayId = homeId === a ? b : a;
        const homeTeam = teams.find((t) => t.id === homeId)!;
        const awayTeam = teams.find((t) => t.id === awayId)!;
        const homeRegion = REGIONS.find((rg) => rg.id === homeTeam.regionId);
        const isDerby = Boolean(homeRegion?.rivals.includes(awayTeam.regionId));
        schedule.push({
          id: `g-${day}-${i}`,
          day,
          homeId,
          awayId,
          played: false,
          isDerby,
        });
      }
      day += 1;
      // Rotate keeping index 0 fixed
      const last = rotation.pop()!;
      rotation.splice(1, 0, last);
    }
  }
  return schedule;
}

export function autoSetLineupAndRotation(team: Team, players: Player[]): void {
  const teamPlayers = players.filter((p) => p.teamId === team.id && p.rosterLevel === 1 && p.injuryDays === 0);
  const allTeamPlayers = players.filter((p) => p.teamId === team.id && p.injuryDays === 0);
  const batterPool = teamPlayers.filter((p) => !p.isPitcher);
  const fallbackBatters = allTeamPlayers.filter((p) => !p.isPitcher);
  const bPool = batterPool.length >= 9 ? batterPool : fallbackBatters;

  // 4-pass defensive assignment: keep primary-position players at their natural positions
  // (avoiding swaps like 2B ↔ 3B), and only promote unused bench players to upgrade clearly weak slots.
  const defensivePositions: BatterPosition[] = ['C', 'SS', 'CF', '2B', '3B', '1B', 'LF', 'RF'];
  const forcedIds = new Set(team.forcedStarterIds ?? []);
  const slotPlayer = new Map<BatterPosition, Player>();
  const usedIds = new Set<string>();

  // Pass 1: Primary positions first (forced starters win ties / within 4 OVR)
  for (const reqPos of defensivePositions) {
    const primaryMatch = bPool
      .filter((p) => !usedIds.has(p.id) && (p.primaryPosition ?? p.position) === reqPos)
      .sort((a, b) => {
        const aScore = a.overall + (forcedIds.has(a.id) ? 4.5 : 0);
        const bScore = b.overall + (forcedIds.has(b.id) ? 4.5 : 0);
        return bScore - aScore;
      })[0];
    if (primaryMatch) {
      slotPlayer.set(reqPos, primaryMatch);
      usedIds.add(primaryMatch.id);
    }
  }

  // Pass 2: Fill empty defensive positions using effective defense and position groups
  for (const reqPos of defensivePositions) {
    if (slotPlayer.has(reqPos)) continue;
    const secondaryMatch = bPool
      .filter((p) => !usedIds.has(p.id) && p.secondaryPositions?.includes(reqPos))
      .sort((a, b) => {
        const aDhPen = (a.primaryPosition ?? a.position) === 'DH' ? -15 : 0;
        const bDhPen = (b.primaryPosition ?? b.position) === 'DH' ? -15 : 0;
        const aScore = a.overall + aDhPen + (getEffectiveDefense(a, reqPos).effective - 55) * 0.25;
        const bScore = b.overall + bDhPen + (getEffectiveDefense(b, reqPos).effective - 55) * 0.25;
        return bScore - aScore;
      })[0];
    const reqGroup = posGroup(reqPos);
    const fallbackScore = (p: Player) => {
      const prim = (p.primaryPosition ?? p.position) as BatterPosition;
      const sameGrp = posGroup(prim) === reqGroup ? 6 : 0;
      const dhPen = prim === 'DH' ? -15 : 0;
      return p.overall + sameGrp + dhPen + (getEffectiveDefense(p, reqPos).effective - 55) * 0.25;
    };
    const fallbackMatch = bPool
      .filter((p) => !usedIds.has(p.id))
      .sort((a, b) => fallbackScore(b) - fallbackScore(a))[0];
    const chosen = secondaryMatch ?? fallbackMatch;
    if (chosen) {
      slotPlayer.set(reqPos, chosen);
      usedIds.add(chosen.id);
    }
  }

  // Pass 3: Upgrade clearly weak primary starters ONLY from unused bench players with secondary position (never pull primary DH)
  for (const reqPos of defensivePositions) {
    const cur = slotPlayer.get(reqPos);
    if (!cur || forcedIds.has(cur.id)) continue;
    const cand = bPool
      .filter(
        (p) =>
          !usedIds.has(p.id) &&
          (p.primaryPosition ?? p.position) !== 'DH' &&
          p.secondaryPositions?.includes(reqPos),
      )
      .sort((a, b) => b.overall - a.overall)[0];
    const penalty = reqPos === 'C' || reqPos === 'SS' ? 8 : reqPos === 'CF' || reqPos === '2B' || reqPos === '3B' ? 6 : 5;
    if (cand && cand.overall - penalty > cur.overall) {
      slotPlayer.set(reqPos, cand);
      usedIds.add(cand.id);
      usedIds.delete(cur.id);
    }
  }

  // Pass 4: Finalize defensive positions, assign DH from remaining batters (preferring primary DH), and restore bench positions
  const assigned: Player[] = [];
  for (const [reqPos, p] of slotPlayer.entries()) {
    p.position = reqPos;
    assigned.push(p);
  }

  const offScore = (p: Player) => {
    const base = p.batter ? p.batter.contact * 0.35 + p.batter.power * 0.4 + p.batter.eye * 0.25 : p.overall;
    return base + ((p.primaryPosition ?? p.position) === 'DH' ? 12 : 0);
  };
  const dhCandidate = bPool
    .filter((p) => !usedIds.has(p.id))
    .sort((a, b) => offScore(b) - offScore(a))[0];
  if (dhCandidate) {
    usedIds.add(dhCandidate.id);
    dhCandidate.position = 'DH';
    assigned.push(dhCandidate);
  }

  for (const p of allTeamPlayers) {
    if (!p.isPitcher && !usedIds.has(p.id) && p.primaryPosition) {
      p.position = p.primaryPosition;
    }
  }

  // Order the 9 unique starters (1-2 contact/speed, 3-4-5 power)
  if (assigned.length >= 9) {
    const byContact = [...assigned].sort(
      (a, b) => (b.batter!.contact + b.batter!.speed * 0.5 + b.batter!.eye * 0.5) - (a.batter!.contact + a.batter!.speed * 0.5 + a.batter!.eye * 0.5),
    );
    const byPower = [...assigned].sort((a, b) => b.batter!.power - a.batter!.power);
    const order: Player[] = [];
    const addUnique = (p: Player) => {
      if (!order.find((x) => x.id === p.id)) order.push(p);
    };
    addUnique(byContact[0]);
    addUnique(byContact[1]);
    addUnique(byPower[0]);
    addUnique(byPower[1]);
    addUnique(byPower[2]);
    for (const p of assigned) addUnique(p);
    team.lineupIds = order.slice(0, 9).map((p) => p.id);
  } else {
    team.lineupIds = assigned.map((p) => p.id);
  }

  const l1Pitchers = teamPlayers.filter((p) => p.isPitcher);
  const allHealthyPitchers = allTeamPlayers.filter((p) => p.isPitcher);
  const pPool = l1Pitchers.length >= 6 ? l1Pitchers : allHealthyPitchers;
  const spPool = pPool.filter((p) => p.position === 'SP');
  const chosenSP = [...spPool].sort((a, b) => b.overall - a.overall).slice(0, 5);
  if (chosenSP.length < 5) {
    const rest = [...pPool]
      .filter((p) => !chosenSP.some((x) => x.id === p.id))
      .sort((a, b) => (b.pitcher?.stamina ?? 55) * 0.4 + b.overall - ((a.pitcher?.stamina ?? 55) * 0.4 + a.overall));
    for (const p of rest) {
      if (chosenSP.length >= 5) break;
      chosenSP.push(p);
    }
  }
  team.rotationIds = chosenSP.map((p) => p.id);
  const rotSet = new Set(team.rotationIds);
  const nonRot = pPool.filter((p) => !rotSet.has(p.id));
  const nonRotRp = nonRot.filter((p) => p.position === 'RP');
  const bestRP =
    [...nonRotRp].sort((a, b) => b.overall - a.overall)[0] ??
    [...nonRot].sort((a, b) => b.overall - a.overall)[0] ??
    null;
  team.closerId = bestRP ? bestRP.id : null;
}

/**
 * 유저가 지정한 타순·포지션·선발 로테이션·마무리 순번을 절대 초기화하지 않고,
 * 부상/방출/트레이드 등으로 비어 있는 슬롯만 최소한으로 보충한다.
 */
export function preserveAndPatchLineupAndRotation(team: Team, players: Player[]): void {
  const tp = players.filter((p) => p.teamId === team.id);
  const byId = new Map(tp.map((p) => [p.id, p]));
  const healthyL1Batters = tp.filter((p) => !p.isPitcher && p.rosterLevel === 1 && p.injuryDays === 0);
  const fallbackBatters = tp.filter((p) => !p.isPitcher && p.injuryDays === 0);
  const bPool = healthyL1Batters.length >= 9 ? healthyL1Batters : fallbackBatters;

  if ((team.lineupIds ?? []).length === 0) {
    autoSetLineupAndRotation(team, players);
    return;
  }

  // 1) Preserve valid healthy 1군 batters in their exact batting order & field position
  const nextLineup: string[] = [];
  const usedBat = new Set<string>();
  const missingPositions: { idx: number; pos?: BatterPosition }[] = [];

  for (let i = 0; i < Math.min(9, team.lineupIds.length); i++) {
    const id = team.lineupIds[i];
    const p = byId.get(id);
    if (p && !p.isPitcher && p.injuryDays === 0 && (p.rosterLevel === 1 || healthyL1Batters.length < 9) && !usedBat.has(id)) {
      nextLineup.push(id);
      usedBat.add(id);
    } else {
      nextLineup.push('');
      missingPositions.push({ idx: i, pos: p && !p.isPitcher ? (p.position as BatterPosition) : undefined });
    }
  }
  while (nextLineup.length < 9) {
    missingPositions.push({ idx: nextLineup.length, pos: undefined });
    nextLineup.push('');
  }

  for (const miss of missingPositions) {
    const repl = bPool
      .filter((x) => !usedBat.has(x.id))
      .sort((a, b) => {
        const aFit = miss.pos && (a.primaryPositions?.includes(miss.pos) || a.primaryPosition === miss.pos) ? 10 : miss.pos && a.secondaryPositions?.includes(miss.pos) ? 5 : 0;
        const bFit = miss.pos && (b.primaryPositions?.includes(miss.pos) || b.primaryPosition === miss.pos) ? 10 : miss.pos && b.secondaryPositions?.includes(miss.pos) ? 5 : 0;
        return b.overall + bFit - (a.overall + aFit);
      })[0];
    if (repl) {
      if (miss.pos) repl.position = miss.pos;
      usedBat.add(repl.id);
      nextLineup[miss.idx] = repl.id;
    }
  }
  team.lineupIds = nextLineup.filter(Boolean);

  // 2) Preserve valid healthy 1군 starters in exact rotation order
  const healthyL1Pitchers = tp.filter((p) => p.isPitcher && p.rosterLevel === 1 && p.injuryDays === 0);
  const fallbackPitchers = tp.filter((p) => p.isPitcher && p.injuryDays === 0);
  const pPool = healthyL1Pitchers.length >= 5 ? healthyL1Pitchers : fallbackPitchers;

  const nextRot: string[] = [];
  const usedPit = new Set<string>();
  const oldRot = team.rotationIds ?? [];
  for (let i = 0; i < Math.min(5, oldRot.length); i++) {
    const id = oldRot[i];
    const p = byId.get(id);
    if (p && p.isPitcher && p.injuryDays === 0 && (p.rosterLevel === 1 || healthyL1Pitchers.length < 5) && !usedPit.has(id)) {
      nextRot.push(id);
      usedPit.add(id);
    } else {
      nextRot.push('');
    }
  }
  while (nextRot.length < 5) nextRot.push('');
  for (let i = 0; i < 5; i++) {
    if (nextRot[i]) continue;
    const repl = pPool
      .filter((x) => !usedPit.has(x.id) && x.id !== team.closerId)
      .sort((a, b) => (b.preferredRole === 'SP' ? 6 : 0) + b.overall - ((a.preferredRole === 'SP' ? 6 : 0) + a.overall))[0];
    if (repl) {
      usedPit.add(repl.id);
      nextRot[i] = repl.id;
    }
  }
  team.rotationIds = nextRot.filter(Boolean);

  // 3) Preserve closer if valid and not in rotation
  const curCloser = team.closerId ? byId.get(team.closerId) : undefined;
  if (
    !curCloser ||
    !curCloser.isPitcher ||
    curCloser.injuryDays > 0 ||
    usedPit.has(curCloser.id) ||
    (curCloser.rosterLevel !== 1 && healthyL1Pitchers.length >= 6)
  ) {
    const bestRP = pPool
      .filter((p) => !usedPit.has(p.id))
      .sort((a, b) => b.overall - a.overall)[0];
    team.closerId = bestRP ? bestRP.id : null;
  }
}

export function createNewGame(config: {
  regionId: string;
  baseName: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  emblem: string;
  jerseyStyle?: JerseyStyle;
  startTier: 1 | 2;
}): GameState {
  recentUsedNames.clear();
  const userRegion = REGIONS.find((r) => r.id === config.regionId) ?? REGIONS[0];
  const namingBase: NamingSponsor =
    config.startTier === 1
      ? {
          id: uid('ns'),
          name: '시민',
          tier: 1,
          industry: '공공/시민',
          annualSupport: 24,
          bonusTarget: 'none',
          bonusAmount: 0,
          yearsLeft: 99,
          pressure: 15,
        }
      : {
          id: uid('ns'),
          name: '새벽바이오',
          tier: 2,
          industry: '바이오',
          annualSupport: 42,
          bonusTarget: 'fiveHundred',
          bonusAmount: 10,
          yearsLeft: 2,
          pressure: 45,
        };

  const userTeamId = 'team-user';
  const userTeam: Team = {
    id: userTeamId,
    regionId: userRegion.id,
    isUser: true,
    branding: {
      baseName: config.baseName || '드래곤즈',
      fullName: formatTeamFullName(userRegion.shortName, namingBase.name, config.baseName || '드래곤즈'),
      shortName: config.shortName || userRegion.shortName.slice(0, 2),
      primaryColor: config.primaryColor,
      secondaryColor: config.secondaryColor,
      emblem: config.emblem,
      jerseyStyle: config.jerseyStyle ?? 'classic',
    },
    stadiumBaseName: userRegion.defaultStadium,
    aiMode: 'balanced',
    fanLoyalty: clamp(userRegion.fanBaseLoyalty + randInt(-4, 4), 28, 78),
    fanInterest: clamp(Math.round(userRegion.baseballInterest * 50) + randInt(-5, 5), 25, 82),
    luxuryTaxStreak: 0,
    chemistry: 72,
    facilities: {
      stadiumLevel: config.startTier === 1 ? 1 : 2,
      dome: false,
      amenitiesLevel: 1,
      trainingLevel: 1,
      farmLevel: 1,
    },
    namingSponsor: namingBase,
    stadiumDeal: null,
    subSponsors: [],
    coaches: generateTeamCoaches(),
    controlMode: 'delegated',
    strategy: { offense: 'balanced', baserunning: 'balanced', starterHook: 'normal', bullpen: 'fixed' },
    lineupIds: [],
    rotationIds: [],
    closerId: null,
    record: { wins: 0, losses: 0, draws: 0, runsScored: 0, runsAllowed: 0, streak: 0, last10: [] },
    finances: {
      cash: config.startTier === 1 ? 45 : 70,
      ticketIncome: 0,
      tvIncome: 0,
      sponsorIncome: 0,
      goodsIncome: 0,
      businessIncome: 0,
      postseasonIncome: 0,
      payrollExpense: 0,
      coachExpense: 0,
      upkeepExpense: 0,
      luxuryTaxExpense: 0,
      totalAttendance: 0,
      avgAttendance: 0,
    },
    ownerGoal: config.startTier === 1 ? 'profit' : 'fiveHundred',
    championships: 0,
    lastRank: 6,
    history: [],
    boardTrust: 65,
    goalMissStreak: 0,
    businessUpgrades: { goodsShop: 0, foodCourt: 0, vipLounge: 0, ottChannel: 0 },
    campaignCooldowns: { cfDay: -30, varietyDay: -30, fanEventDay: -30 },
  };

  const teams: Team[] = [userTeam];
  const players: Player[] = [...generateRosterForTeam(userTeamId, 57)];

  // Pick 9 KBO opponent teams (exclude matching region first, or Kiwoom if user picks non-KBO city so 9 remain)
  const nonMatching = AI_TEAM_PRESETS.filter((p) => p.regionId !== userRegion.id);
  const availablePresets = (nonMatching.length >= 9 ? nonMatching : AI_TEAM_PRESETS).slice(0, 9);
  availablePresets.forEach((preset, idx) => {
    const region = REGIONS.find((r) => r.id === preset.regionId) ?? REGIONS[0];
    const teamId = `team-ai-${idx + 1}`;
    const aiTeam: Team = {
      id: teamId,
      regionId: preset.regionId,
      isUser: false,
      branding: {
        baseName: preset.baseName,
        fullName: formatTeamFullName(region.shortName, preset.sponsor, preset.baseName),
        shortName: preset.shortName,
        primaryColor: preset.primary,
        secondaryColor: preset.secondary,
        emblem: preset.emblem,
        jerseyStyle: preset.jerseyStyle,
      },
      stadiumBaseName: region.defaultStadium,
      aiMode: idx < 3 ? 'winNow' : idx < 7 ? 'balanced' : 'rebuild',
      fanLoyalty: clamp(region.fanBaseLoyalty + randInt(-6, 6), 30, 78),
      fanInterest: clamp(Math.round(region.baseballInterest * 52) + randInt(-6, 6), 28, 86),
      luxuryTaxStreak: 0,
      chemistry: randInt(60, 82),
      facilities: {
        stadiumLevel: preset.tier === 4 ? 3 : 2,
        dome: preset.regionId === 'seoul' ? false : false,
        amenitiesLevel: preset.tier === 4 ? 3 : 2,
        trainingLevel: preset.tier === 4 ? 3 : 2,
        farmLevel: 2,
      },
      namingSponsor: {
        id: uid('ns'),
        name: preset.sponsor,
        tier: preset.tier,
        industry: '기업',
        annualSupport: preset.tier === 4 ? 36 : preset.tier === 3 ? 26 : 18,
        bonusTarget: 'postseason',
        bonusAmount: 18,
        yearsLeft: randInt(2, 4),
        pressure: preset.tier === 4 ? 75 : 50,
      },
      stadiumDeal: null,
      subSponsors: [],
      coaches: generateTeamCoaches(),
      controlMode: 'delegated',
      strategy: randomStrategy(),
      lineupIds: [],
      rotationIds: [],
      closerId: null,
      record: { wins: 0, losses: 0, draws: 0, runsScored: 0, runsAllowed: 0, streak: 0, last10: [] },
      finances: {
        cash: preset.tier === 4 ? 120 : 80,
        ticketIncome: 0,
        tvIncome: 0,
        sponsorIncome: 0,
        goodsIncome: 0,
        postseasonIncome: 0,
        payrollExpense: 0,
        coachExpense: 0,
        upkeepExpense: 0,
        luxuryTaxExpense: 0,
        totalAttendance: 0,
        avgAttendance: 0,
      },
      ownerGoal: 'fiveHundred',
      championships: 0,
      lastRank: idx + 1,
      history: [],
    };
    teams.push(aiTeam);
    players.push(...generateRosterForTeam(teamId, 56 + (preset.tier === 4 ? 3 : preset.tier === 3 ? 1 : -1)));
  });

  // Auto set lineup & rotation for every team + AI foreign players
  for (const t of teams) {
    if (!t.isUser) {
      // AI teams start with 2 foreign players (1 SP + 1 hitter) so they feel competitive!
      const fSp = generatePlayer({ teamId: t.id, position: 'SP', age: randInt(25, 31), meanOvr: 66, stdOvr: 4.5, isForeign: true, rosterLevel: 1 });
      const fBat = generatePlayer({ teamId: t.id, position: pick(['LF', 'RF', '1B', '3B']), age: randInt(25, 31), meanOvr: 66, stdOvr: 4.5, isForeign: true, rosterLevel: 1 });
      players.push(fSp, fBat);
      // Mark 2 surplus AI players on trade block
      const candidates = players
        .filter((p) => p.teamId === t.id && !p.isForeign && (p.age >= 29 || p.rosterLevel === 2 || p.overall < 56))
        .sort((a, b) => a.overall - b.overall);
      candidates.slice(0, 2).forEach((p) => {
        p.onTradeBlock = true;
      });
    }
    autoSetLineupAndRotation(t, players);
  }

  const offers = generateSponsorOffers(userTeam, userRegion);

  return {
    version: 2,
    year: 2026,
    day: 1,
    phase: 'regular',
    offseasonStep: 'summary',
    userTeamId,
    teams,
    players,
    schedule: generateSchedule(teams),
    recentLogs: [],
    postseason: [],
    archives: [],
    draftPool: [],
    draftRound: 1,
    draftPicksMade: 0,
    faPool: generateOverseasReturnees(2, teams.map((t) => t.id)),
    foreignPool: generateForeignPool(),
    coachPool: generateCoachPool(),
    offers,
    notifications: [
      {
        id: uid('n'),
        day: 1,
        text: `${userTeam.branding.fullName} 창단을 축하합니다! 첫 시즌 144경기가 시작됩니다.`,
        type: 'good',
      },
    ],
    salaryCap: 165,
    leagueAvgHistory: [],
    retiredLegends: [],
    tradeDeadlinePassed: false,
    incomingOffers: [],
    managerRequest: null,
    coachPoachOffers: [],
    playerDemands: [],
    starSigningsThisYear: 0,
    starBuzzBoost: 0,
    mediaFeed: [
      {
        id: uid('m'),
        day: 1,
        year: 2026,
        category: 'board',
        headline: `[창단 특집] ${userTeam.branding.fullName}, K-BASEBALL 리그 합류 공식 발표`,
        sentiment: 'pos',
      },
    ],
    options: {
      allowManualLineup: false,
      regionalFirstPick: true,
      cannotBeFired: false,
    },
    regionalPickUsed: false,
  };
}
