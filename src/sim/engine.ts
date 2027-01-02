import {
  BatterPosition,
  Coach,
  CoachPoachOffer,
  CoachRenewalDemand,
  CoachRole,
  ContractPersonalityType,
  ContractRenegotiationDemand,
  CorpSpecialty,
  DraftPickAsset,
  Facilities,
  FaCompOffer,
  GameLogSummary,
  GameOptions,
  GameState,
  HofCandidate,
  LeagueAllTimeRecords,
  LeagueRecordCategory,
  LeagueRecordEntry,
  LiveMatchTactic,
  ManagerRequest,
  MatchPlayEvent,
  MediaArticle,
  NamingSponsor,
  OverseasReturnOffer,
  OwnCorporation,
  OwnerSeasonMission,
  Player,
  PlayerAward,
  PlayerDemand,
  PlayerSeasonStats,
  Position,
  PostingRequest,
  PostseasonSeries,
  RetiredCoachOffer,
  RetiredNumberEntry,
  SeasonArchive,
  SeasonQuest,
  SeasonQuestType,
  SponsorGoalType,
  Strategy,
  Team,
  UnlockId,
  VipOverseasAuction,
} from '../types/game';
import { REGIONS, formatTeamFullName } from '../data/world';
import { HOMETOWN_MAP } from '../data/hometowns';
import {
  addAchievementPoints,
  grantUnlock,
  loadMetaProgress,
  recordHallOfFameClub,
  spendAchievementPoints,
} from '../utils/unlocks';
import {
  autoSetLineupAndRotation,
  calcOverall,
  calcPositionConversionAdjustment,
  calcSuggestedSalary,
  clamp,
  emptyStats,
  generateCoach,
  generateCoachPool,
  generateDraftPool,
  generateForeignPool,
  generateOverseasReturnees,
  generatePlayer,
  generateSchedule,
  generateSponsorOffers,
  getEffectiveDefense,
  pickWeightedIntlAmateurNationality,
  preserveAndPatchLineupAndRotation,
  rand,
  randInt,
  randomNameByNationality,
  uid,
} from './generator';

export { calcPositionConversionAdjustment, getEffectiveDefense };

export const LUXURY_TAX_RATE = 0.4;
export const MAX_TEAM_CASH = 100_000; // 10조 원 (단위: 억 원)

export function formatCash(eok: number, decimals = 1, compact = false): string {
  if (Math.abs(eok) < 10000) return `${eok.toFixed(decimals)}억`;
  if (compact) return `${Number((eok / 10000).toFixed(2))}조`;
  const sign = eok < 0 ? '-' : '';
  const abs = Math.abs(eok);
  const rounded = decimals === 0 ? Math.round(abs) : Math.round(abs * 10) / 10;
  const jo = Math.floor(rounded / 10000);
  const rem = Math.round((rounded - jo * 10000) * 10) / 10;
  if (rem === 0) return `${sign}${jo}조`;
  return `${sign}${jo}조 ${decimals === 0 ? Math.round(rem).toLocaleString() : rem.toFixed(decimals)}억`;
}
/** 창단(Lv.1) 비용 + Lv.2~7 승급 비용 (6단계 레벨업) */
export const CORP_LEVEL_COSTS = [250, 300, 380, 480, 620, 800, 1050] as const;
export const CORP_MAX_LEVEL = 7;
export const CORP_ANNUAL_SUPPORT = [0, 30, 40, 52, 66, 82, 100, 122] as const;
export const CORP_LEVEL_NAMES = [
  '미창단',
  'Lv.1 스타트업',
  'Lv.2 지방 소기업',
  'Lv.3 중소기업',
  'Lv.4 중견기업',
  'Lv.5 대기업 계열사',
  'Lv.6 대기업',
  'Lv.7 글로벌 기업',
] as const;
export const CORP_LEVEL_TITLES: Record<number, string> = {
  4: '중견그룹 구단',
  6: '재계 대표 구단',
  7: '글로벌 그룹 구단',
};
export const CORP_RENAME_COST = 10;
export const CORP_INDUSTRIES = [
  'IT·AI',
  '금융·투자',
  '유통·엔터',
  '반도체·제조',
  '바이오·헬스',
  '게임·콘텐츠',
  '모빌리티·자동차',
  '에너지·화학',
  '식품·외식',
  '조선·해운',
  '건설·부동산',
  '글로벌 홀딩스',
] as const;

export const CORP_SPECIALTY_INFO: Record<CorpSpecialty, { label: string; icon: string; desc: string }> = {
  ad_boost: { label: '광고·중계 극대화', icon: '📺', desc: '중계·광고 수입 대폭↑, 굿즈↑' },
  cost_cut: { label: '비용·사치세 절감', icon: '🧾', desc: '코치·시설 유지비↓, 사치세 감면' },
  youth_dev: { label: '유망주 육성 투자', icon: '🌱', desc: '전 선수 시즌 성장↑, 스카우트↑' },
  fan_media: { label: '팬덤·마케팅', icon: '📣', desc: '관중 동원↑, 굿즈·사업수익↑' },
  global_scout: { label: '글로벌 스카우트', icon: '🌏', desc: '스카우트 정확도↑, 국제 스카우트 비용↓' },
  balanced: { label: '균형 종합 경영', icon: '⚖️', desc: '모든 혜택을 고르게 (각각은 약함)' },
};

/** 레벨별 그룹 전용 활동 (시즌당 1회) */
export type CorpActionKind = 'staffDay' | 'trainingCamp' | 'groupSponsor' | 'globalCampaign';
export const CORP_ACTIONS: Record<
  CorpActionKind,
  { label: string; icon: string; minLevel: number; cost: number; desc: string }
> = {
  staffDay: { label: '임직원 단체 관람', icon: '🎟️', minLevel: 2, cost: 5, desc: '팬심 +3 · 열기 +5' },
  trainingCamp: { label: '그룹 연수원 합숙', icon: '🏕️', minLevel: 3, cost: 8, desc: '케미 +5 · 1군 피로 -15' },
  groupSponsor: { label: '계열사 특별 협찬', icon: '💼', minLevel: 4, cost: 0, desc: '즉시 현금 지원 (레벨 비례) · 팬심 -1' },
  globalCampaign: { label: '글로벌 그룹 캠페인', icon: '🌐', minLevel: 6, cost: 20, desc: '팬심 +5 · 열기 +8 · 주전 유명도 +3' },
};
export function getCorpGroupSponsorAmount(level: number): number {
  return 8 + clamp(level, 1, CORP_MAX_LEVEL) * 3;
}

export interface OwnCorpModifiers {
  active: boolean;
  level: number;
  adRevMult: number;
  goodsBizMult: number;
  costCutMult: number;
  luxuryTaxMult: number;
  attendMult: number;
  devBoost: number;
  scoutBonus: number;
  intlDiscountPct: number;
  adBoostPct: number;
  goodsBoostPct: number;
  costCutPct: number;
  taxCutPct: number;
  attendBoostPct: number;
}

/** 특화 전략별 Lv.7 최대치 (Lv.1은 최대치의 25%, 레벨당 선형 증가) */
const CORP_SPECIALTY_MAX: Record<
  CorpSpecialty,
  { ad: number; goods: number; cut: number; tax: number; attend: number; dev: number; scout: number; intl: number }
> = {
  ad_boost: { ad: 0.65, goods: 0.3, cut: 0.12, tax: 0, attend: 0.03, dev: 0, scout: 0, intl: 0 },
  cost_cut: { ad: 0.22, goods: 0, cut: 0.5, tax: 0.3, attend: 0, dev: 0, scout: 0, intl: 0 },
  youth_dev: { ad: 0.2, goods: 0.05, cut: 0.12, tax: 0.05, attend: 0, dev: 0.9, scout: 6, intl: 10 },
  fan_media: { ad: 0.3, goods: 0.55, cut: 0.08, tax: 0, attend: 0.12, dev: 0, scout: 0, intl: 0 },
  global_scout: { ad: 0.2, goods: 0.08, cut: 0.12, tax: 0.05, attend: 0.02, dev: 0.25, scout: 14, intl: 40 },
  balanced: { ad: 0.38, goods: 0.2, cut: 0.28, tax: 0.18, attend: 0.04, dev: 0.3, scout: 4, intl: 10 },
};

export function getOwnCorpModifiersFor(level: number, specialty: CorpSpecialty): OwnCorpModifiers {
  const lv = clamp(Math.round(level), 1, CORP_MAX_LEVEL);
  const f = 0.25 + (0.75 * (lv - 1)) / (CORP_MAX_LEVEL - 1);
  const m = CORP_SPECIALTY_MAX[specialty] ?? CORP_SPECIALTY_MAX.balanced;
  const ad = m.ad * f;
  const goods = m.goods * f;
  const cut = m.cut * f;
  const tax = m.tax * f;
  const attend = m.attend * f;
  return {
    active: true,
    level: lv,
    adRevMult: 1 + ad,
    goodsBizMult: 1 + goods,
    costCutMult: 1 - cut,
    luxuryTaxMult: 1 - tax,
    attendMult: 1 + attend,
    devBoost: Math.round(m.dev * f * 100) / 100,
    scoutBonus: Math.round(m.scout * f),
    intlDiscountPct: Math.round(m.intl * f),
    adBoostPct: Math.round(ad * 100),
    goodsBoostPct: Math.round(goods * 100),
    costCutPct: Math.round(cut * 100),
    taxCutPct: Math.round(tax * 100),
    attendBoostPct: Math.round(attend * 100),
  };
}

export function getOwnCorpModifiers(team: Team): OwnCorpModifiers {
  const corp = team.ownCorporation;
  if (!corp || !team.namingSponsor?.isOwnCorp) {
    return {
      active: false,
      level: corp?.level ?? 0,
      adRevMult: 1,
      goodsBizMult: 1,
      costCutMult: 1,
      luxuryTaxMult: 1,
      attendMult: 1,
      devBoost: 0,
      scoutBonus: 0,
      intlDiscountPct: 0,
      adBoostPct: 0,
      goodsBoostPct: 0,
      costCutPct: 0,
      taxCutPct: 0,
      attendBoostPct: 0,
    };
  }
  return getOwnCorpModifiersFor(corp.level, corp.specialty);
}

function buildOwnCorpNamingSponsor(corp: OwnCorporation): NamingSponsor {
  return {
    id: 'own_corp',
    name: corp.name,
    tier: 5,
    industry: corp.industry,
    annualSupport: CORP_ANNUAL_SUPPORT[clamp(corp.level, 1, CORP_MAX_LEVEL)],
    bonusTarget: 'none',
    bonusGoalType: 'none',
    bonusAmount: 0,
    yearsLeft: 99,
    pressure: 0,
    isOwnCorp: true,
    unlocked: true,
    description: `구단 자체 모기업 직영 (${CORP_LEVEL_NAMES[clamp(corp.level, 1, CORP_MAX_LEVEL)]} · ${CORP_SPECIALTY_INFO[corp.specialty]?.label ?? '균형'})`,
  };
}
export const YOUTH_ACADEMY_COSTS = [180, 110, 190] as const;
export const FUTURES_COMPLEX_COSTS = [120, 220] as const;
export const MUSEUM_COSTS = [60, 120] as const;
export const STATUE_COST = 50;
export const MAX_STATUES = 5;
export const LANDMARK_COSTS = [120, 160, 200] as const;
export const LANDMARK_ANNUAL_INCOME = [0, 12, 26, 46] as const;
export const LANDMARK_STAGE_NAMES = ['미건립', '1단계: 호텔·쇼핑몰', '2단계: 복합 문화센터', '3단계: 야구 테마파크'] as const;
export const INTL_AMATEUR_SCOUT_COST = 45;
export const COACH_MLB_TRAINING_COST = 35;
export const SPECIAL_TRAINING_POT_COST = 25; // PRO 잠재력 돌파 특훈 비용(억)
export const MENTAL_CARE_COSTS = { clutch: 20, workEthic: 18, loyalty: 15 } as const;
export const MENTAL_CARE_MAX_PER_YEAR = 5;
export const CAP_DIET_PRESETS = [0, 15, 30, 50] as const;

export function getDifficultyModifiers(options?: GameOptions): {
  userPerf: number;
  aiPerf: number;
  revMult: number;
  tradeAiMarkup: number;
  missLimit: number;
} {
  const diff = options?.difficulty ?? 'normal';
  if (diff === 'rookie') return { userPerf: 1.4, aiPerf: -0.8, revMult: 1.18, tradeAiMarkup: 0.9, missLimit: 6 };
  if (diff === 'veteran') return { userPerf: -0.4, aiPerf: 0.9, revMult: 0.92, tradeAiMarkup: 1.1, missLimit: 5 };
  if (diff === 'legend') return { userPerf: -0.9, aiPerf: 1.7, revMult: 0.84, tradeAiMarkup: 1.22, missLimit: 4 };
  return { userPerf: 0, aiPerf: 0, revMult: 1.0, tradeAiMarkup: 1.0, missLimit: 5 };
}

export function getSpecialTrainingProfile(
  team: Team,
  options?: GameOptions,
): {
  maxPerYear: number;
  minGain: number;
  maxGain: number;
  statCap: number;
  hasFacilityBonus: boolean;
  allowRepeat: boolean;
} {
  const trLv = team.facilities.trainingLevel;
  const sciLv = team.facilities.sportsScienceLevel ?? 0;
  const futLv = team.facilities.futuresComplexLevel ?? 0;
  const farmLv = team.facilities.farmLevel;
  const extraSessions =
    (trLv >= 5 ? 2 : trLv >= 3 ? 1 : 0) +
    (sciLv >= 3 ? 2 : sciLv >= 2 ? 1 : 0) +
    (futLv >= 2 ? 2 : futLv >= 1 ? 1 : 0);
  const extraOpt = options?.extraTrainingSessions ?? 0;
  const maxPerYear = extraOpt >= 99 ? 99 : 5 + extraSessions + extraOpt;
  const minGain = 3 + (trLv >= 5 ? 2 : trLv >= 3 ? 1 : 0) + (sciLv >= 2 ? 1 : 0) + (futLv >= 2 ? 1 : 0);
  const maxGain =
    5 +
    (trLv >= 5 ? 2 : trLv >= 3 ? 1 : 0) +
    (sciLv >= 3 ? 2 : sciLv >= 1 ? 1 : 0) +
    (futLv >= 2 ? 1 : 0) +
    (farmLv >= 4 ? 1 : 0);
  const statCap = clamp(92 + (trLv >= 5 ? 2 : 0) + (sciLv >= 3 ? 4 : sciLv >= 2 ? 2 : 0), 92, 98);
  return {
    maxPerYear,
    minGain,
    maxGain,
    statCap,
    hasFacilityBonus: extraSessions > 0 || minGain > 3 || maxGain > 5,
    allowRepeat: Boolean(options?.allowRepeatTraining),
  };
}

export function getMentalCareProfile(
  team: Team,
  options?: GameOptions,
): {
  maxPerYear: number;
  minGain: number;
  maxGain: number;
  maxCap: number;
  moraleGain: number;
  hasFacilityBonus: boolean;
} {
  const trLv = team.facilities.trainingLevel;
  const sciLv = team.facilities.sportsScienceLevel ?? 0;
  const amLv = team.facilities.amenitiesLevel;
  const musLv = team.facilities.museumLevel ?? 0;
  const extraSessions =
    (trLv >= 5 ? 2 : trLv >= 3 ? 1 : 0) +
    (sciLv >= 3 ? 2 : sciLv >= 1 ? 1 : 0) +
    (amLv >= 4 || musLv >= 1 ? 1 : 0);
  const extraOpt = options?.extraTrainingSessions ?? 0;
  const maxPerYear = extraOpt >= 99 ? 99 : MENTAL_CARE_MAX_PER_YEAR + extraSessions + extraOpt;
  const minGain = 12 + (trLv >= 5 ? 4 : trLv >= 3 ? 2 : 0) + (sciLv >= 3 ? 5 : sciLv >= 1 ? 2 : 0);
  const maxGain = 18 + (trLv >= 5 ? 6 : trLv >= 3 ? 3 : 0) + (sciLv >= 3 ? 8 : sciLv >= 1 ? 3 : 0);
  const maxCap = sciLv >= 3 ? 99 : 95;
  const moraleGain = 8 + (amLv >= 4 || musLv >= 1 ? 4 : 0);
  return {
    maxPerYear,
    minGain,
    maxGain,
    maxCap,
    moraleGain,
    hasFacilityBonus: extraSessions > 0 || minGain > 12 || maxGain > 18,
  };
}

/** 특훈/멘탈케어 현재 능력치 구간별 상승 효율 (<70: 100%, 70~: 50%, 80~: 25%, 90~: 15%) */
export function getTrainingDiminishingFactor(currentValue: number): { mult: number; pctLabel: string } {
  if (currentValue >= 90) return { mult: 0.15, pctLabel: '15%' };
  if (currentValue >= 80) return { mult: 0.25, pctLabel: '25%' };
  if (currentValue >= 70) return { mult: 0.5, pctLabel: '50%' };
  return { mult: 1.0, pctLabel: '100%' };
}

export function calcScaledTrainingRange(
  currentValue: number,
  minGain: number,
  maxGain: number,
): { min: number; max: number; mult: number; pctLabel: string } {
  const { mult, pctLabel } = getTrainingDiminishingFactor(currentValue);
  const min = Math.max(1, Math.round(minGain * mult));
  const max = Math.max(min, Math.round(maxGain * mult));
  return { min, max, mult, pctLabel };
}

export function getStadiumCapacity(f: Facilities): number {
  const lv = clamp(f.stadiumLevel, 1, 10);
  const base = lv <= 5 ? 12000 + (lv - 1) * 4500 : 30000 + (lv - 5) * 11200;
  return base + (f.dome ? 5000 : 0) + (f.superDome ? 9000 : 0);
}

export function getYouthAcademyLevel(f: Facilities): number {
  return clamp(f.youthAcademyLevel ?? (f.youthAcademy ? 1 : 0), 0, 3);
}

export function getFanLoyaltyFloor(team: Team): number {
  const mus = team.facilities.museumLevel ?? 0;
  const st = team.facilities.statuesCount ?? 0;
  if (mus === 0 && st === 0) return 10;
  return Math.min(52, 22 + mus * 7 + st * 2);
}

export function calcFacilityUpkeep(f: Facilities, biz?: Team['businessUpgrades']): number {
  const stLv = clamp(f.stadiumLevel, 1, 10);
  const stadiumUpkeep = stLv <= 5 ? stLv * 8.5 : 42.5 + (stLv - 5) * 11.5;
  const academyLv = getYouthAcademyLevel(f);
  const travelLv = f.travelLevel ?? 0;
  const travelUpkeep = travelLv >= 2 ? 11 : travelLv === 1 ? 2.5 : 0;
  const bizUpkeep = biz ? (biz.goodsShop + biz.foodCourt + biz.vipLounge + biz.ottChannel) * 2.2 : 0;
  return (
    stadiumUpkeep +
    (f.dome ? 15 : 0) +
    (f.superDome ? 18 : 0) +
    academyLv * 6 +
    (f.sportsScienceLevel ?? 0) * 3.5 +
    (f.futuresComplexLevel ?? 0) * 5 +
    (f.museumLevel ?? 0) * 2.5 +
    (f.statuesCount ?? 0) * 0.8 +
    (f.landmarkStage ?? 0) * 6 +
    travelUpkeep +
    f.amenitiesLevel * 4.2 +
    f.trainingLevel * 4.0 +
    f.farmLevel * 3.0 +
    bizUpkeep
  );
}

export interface LuxuryTaxSlice {
  label: string; // e.g. '0~10%'
  rate: number; // 0.3 = 30%
  amount: number; // 해당 구간 초과금 (억)
  tax: number; // 해당 구간 세액 (억)
}

export interface LuxuryTaxBreakdown {
  overAmount: number;
  overPct: number;
  bracketLabel: string;
  baseTax: number;
  repeatMult: number;
  corpCutPct: number;
  slices: LuxuryTaxSlice[];
  totalTax: number;
}

/** 사치세 누진 구간: 캡 대비 초과율 10%p 단위 (마지막 구간은 무제한) */
export const LUXURY_TAX_BRACKETS: { from: number; to: number | null; rate: number }[] = [
  { from: 0, to: 0.1, rate: 0.3 },
  { from: 0.1, to: 0.2, rate: 0.5 },
  { from: 0.2, to: 0.3, rate: 1.0 },
  { from: 0.3, to: 0.4, rate: 2.0 },
  { from: 0.4, to: null, rate: 4.0 },
];
/** 연속 초과 배수: 1년차 ×1, 연속 2년 ×2, 연속 3년 ×4, 연속 4년+ ×8 */
export const LUXURY_REPEAT_MULTS = [1, 2, 4, 8] as const;
export function getLuxuryRepeatMult(priorConsecutiveYears: number): number {
  return LUXURY_REPEAT_MULTS[clamp(Math.floor(priorConsecutiveYears), 0, 3)];
}

export interface TeamTaxablePayroll {
  totalPayroll: number;
  exemptPlayer: { id: string; name: string; position: Position; salary: number } | null;
  taxablePayroll: number;
}

/** 사치세 과세 기준 연봉 계산 — 팀 내 최고 연봉 1명 제외 (extraSalary 입찰 시 최고액 1명 자동 제외) */
export function calcTeamTaxablePayroll(teamPlayers: Player[], extraSalary = 0): TeamTaxablePayroll {
  const sorted = [...teamPlayers].sort((a, b) => b.salary - a.salary || b.overall - a.overall);
  const totalPayroll = Math.round(sorted.reduce((acc, p) => acc + p.salary, 0) * 10) / 10;
  const top = sorted[0] ?? null;
  const exemptPlayer = top
    ? { id: top.id, name: top.name, position: top.position, salary: top.salary }
    : null;
  const exemptSalary = Math.max(top?.salary ?? 0, extraSalary > 0 ? extraSalary : 0);
  const taxablePayroll = Math.max(0, Math.round((totalPayroll + extraSalary - exemptSalary) * 10) / 10);
  return { totalPayroll, exemptPlayer, taxablePayroll };
}

export function calcProgressiveLuxuryTax(
  payroll: number,
  salaryCap: number,
  consecutiveOverYears = 0,
  corpTaxMult = 1.0,
): LuxuryTaxBreakdown {
  const repeatMult = getLuxuryRepeatMult(consecutiveOverYears);
  if (payroll <= salaryCap || salaryCap <= 0) {
    return {
      overAmount: 0,
      overPct: 0,
      bracketLabel: '캡 이내',
      baseTax: 0,
      repeatMult: 1,
      corpCutPct: 0,
      slices: [],
      totalTax: 0,
    };
  }
  const overRaw = payroll - salaryCap;
  const overAmount = Math.round(overRaw * 10) / 10;
  const overPct = Math.round((overRaw / salaryCap) * 1000) / 10;

  const slices: LuxuryTaxSlice[] = [];
  let baseTax = 0;
  let topIdx = 0;
  LUXURY_TAX_BRACKETS.forEach((b, idx) => {
    const lo = salaryCap * b.from;
    const hi = b.to === null ? Infinity : salaryCap * b.to;
    const amt = Math.max(0, Math.min(overRaw, hi) - lo);
    if (amt <= 0) return;
    topIdx = idx;
    const tax = amt * b.rate;
    baseTax += tax;
    slices.push({
      label: b.to === null ? `${Math.round(b.from * 100)}%+` : `${Math.round(b.from * 100)}~${Math.round(b.to * 100)}%`,
      rate: b.rate,
      amount: Math.round(amt * 10) / 10,
      tax: Math.round(tax * 10) / 10,
    });
  });
  const topRate = LUXURY_TAX_BRACKETS[topIdx].rate;
  const bracketLabel = `${topIdx + 1}구간 (최고 ${Math.round(topRate * 100)}%)`;

  // 자체 모기업 사치세 감면 (최대 30%까지만 인정)
  const effCorpCut = clamp(corpTaxMult, 0.7, 1);
  const corpCutPct = Math.round((1 - effCorpCut) * 100);
  const totalTax = Math.round(baseTax * repeatMult * effCorpCut * 10) / 10;
  return {
    overAmount,
    overPct,
    bracketLabel,
    baseTax: Math.round(baseTax * 10) / 10,
    repeatMult,
    corpCutPct,
    slices,
    totalTax,
  };
}

export function calcCorporateProfitTax(
  operatingNet: number,
  currentCash: number,
): { profitTax: number; reserveLevy: number; total: number } {
  let profitTax = 0;
  if (operatingNet > 0) {
    let rem = operatingNet;
    const t1 = Math.min(rem, 30);
    profitTax += t1 * 0.15;
    rem -= t1;
    if (rem > 0) {
      const t2 = Math.min(rem, 50);
      profitTax += t2 * 0.28;
      rem -= t2;
    }
    if (rem > 0) {
      const t3 = Math.min(rem, 80);
      profitTax += t3 * 0.42;
      rem -= t3;
    }
    if (rem > 0) {
      profitTax += rem * 0.55;
    }
  }
  const reserveLevy = currentCash > 300 ? (currentCash - 300) * 0.045 : 0;
  const pt = Math.round(profitTax * 10) / 10;
  const rl = Math.round(reserveLevy * 10) / 10;
  return { profitTax: pt, reserveLevy: rl, total: Math.round((pt + rl) * 10) / 10 };
}

export function adjustFanLoyalty(team: Team, region: { fanBaseLoyalty: number; fanVolatility: number }, rawDelta: number): void {
  const floor = getFanLoyaltyFloor(team);
  if (rawDelta >= 0) {
    const dim = team.fanLoyalty >= 82 ? 0.35 : team.fanLoyalty >= 68 ? 0.62 : team.fanLoyalty >= 55 ? 0.82 : 1.0;
    const baseBonus = team.fanLoyalty < region.fanBaseLoyalty ? 1.15 : 0.92;
    team.fanLoyalty = clamp(team.fanLoyalty + rawDelta * dim * baseBonus, floor, 100);
  } else {
    team.fanLoyalty = clamp(team.fanLoyalty + rawDelta * region.fanVolatility, floor, 100);
  }
}

export interface ClubReputation {
  score: number;
  grade: 'D' | 'C' | 'B' | 'A' | 'S';
  tier: 1 | 2 | 3 | 4 | 5;
  label: string;
  factors: { performance: number; fandom: number; starFame: number; heritage: number; market: number };
}

export function getClubReputation(state: GameState, team: Team): ClubReputation {
  const region = REGIONS.find((r) => r.id === team.regionId) ?? REGIONS[0];
  const gamesPlayed = team.record.wins + team.record.losses;
  const winPct = gamesPlayed > 10 ? team.record.wins / gamesPlayed : team.lastRank <= 2 ? 0.6 : team.lastRank <= 5 ? 0.52 : 0.44;
  const perf = clamp(
    Math.round((winPct - 0.3) * 45 + Math.min(12, team.championships * 4) + (team.lastRank <= 3 ? 4 : team.lastRank <= 5 ? 2 : 0)),
    2,
    30,
  );
  const fanInt = team.fanInterest ?? Math.round(clamp(region.baseballInterest * 50, 25, 85));
  const fandom = clamp(Math.round((team.fanLoyalty * 0.6 + fanInt * 0.4) * 0.25), 2, 25);
  const starFame = clamp(Math.round(getTeamFame(team, state.players) * 0.2), 2, 20);
  const heritage = clamp(
    Math.round(
      team.facilities.stadiumLevel * 0.9 +
        (team.facilities.dome ? 2 : 0) +
        (team.facilities.superDome ? 2 : 0) +
        (team.retiredNumbers?.length ?? 0) * 1.1 +
        (team.facilities.museumLevel ?? 0) * 1.2 +
        (team.facilities.statuesCount ?? 0) * 0.6 +
        Math.min(3, state.archives.length * 0.3),
    ),
    1,
    15,
  );
  const market = clamp(
    Math.round((region.marketScore - 0.85) * 9.5 + (region.baseballInterest - 0.8) * 5),
    1,
    10,
  );
  const score = clamp(perf + fandom + starFame + heritage + market, 10, 100);
  const grade: ClubReputation['grade'] =
    score >= 82 ? 'S' : score >= 68 ? 'A' : score >= 52 ? 'B' : score >= 36 ? 'C' : 'D';
  const tier: ClubReputation['tier'] =
    grade === 'S' ? 5 : grade === 'A' ? 4 : grade === 'B' ? 3 : grade === 'C' ? 2 : 1;
  const label =
    grade === 'S'
      ? '대한민국 최고 명문'
      : grade === 'A'
      ? '인기 우승후보'
      : grade === 'B'
      ? '중견 인기구단'
      : grade === 'C'
      ? '성장 도약구단'
      : '신생/재건 구단';
  return { score, grade, tier, label, factors: { performance: perf, fandom, starFame, heritage, market } };
}

export function getCuratedCoachOffers(
  state: GameState,
  team: Team,
  roleFilter: CoachRole | 'all' = 'all',
): { offered: Coach[]; hiddenEliteCount: number; maxRating: number; rep: ClubReputation } {
  const rep = getClubReputation(state, team);
  const maxRating =
    rep.tier === 5 ? 99 : rep.tier === 4 ? 86 : rep.tier === 3 ? 76 : rep.tier === 2 ? 68 : 61;
  const pool = state.coachPool.filter((c) => roleFilter === 'all' || c.role === roleFilter);
  const willing = pool.filter((c) => c.rating <= maxRating || Boolean(c.formerPlayerId));
  const hiddenEliteCount = pool.length - willing.length;
  const sorted = [...willing].sort((a, b) => (b.formerPlayerId ? 1 : 0) - (a.formerPlayerId ? 1 : 0) || b.rating - a.rating);
  return { offered: sorted.slice(0, 3), hiddenEliteCount, maxRating, rep };
}

export function getCuratedMarketHighlights(
  state: GameState,
  team: Team,
  kind: 'fa' | 'foreign',
): { candidates: Player[]; rep: ClubReputation } {
  const rep = getClubReputation(state, team);
  const pool = kind === 'fa' ? state.faPool : state.foreignPool;
  const maxOvr = rep.tier === 5 ? 99 : rep.tier === 4 ? 80 : rep.tier === 3 ? 72 : rep.tier === 2 ? 66 : 62;
  const fit = pool.filter(
    (p) => p.overall <= maxOvr || p.loyaltyTeamId === team.id || (Boolean(p.hometownRegionId) && isSameProvince(p, team.regionId)),
  );
  const base = fit.length >= 2 ? fit : pool;
  const sorted = [...base].sort((a, b) => {
    const aBonus = (a.loyaltyTeamId === team.id ? 6 : 0) + (isSameProvince(a, team.regionId) ? 3 : 0);
    const bBonus = (b.loyaltyTeamId === team.id ? 6 : 0) + (isSameProvince(b, team.regionId) ? 3 : 0);
    return b.overall + bBonus - (a.overall + aBonus);
  });
  return { candidates: sorted.slice(0, 3), rep };
}

export function calcCapDietTerms(
  baseSalary: number,
  years: number,
  extraBonus: number,
): { reducedSalary: number; discountPct: number; extraBonus: number } {
  const bonus = Math.max(0, Math.round(extraBonus * 10) / 10);
  if (bonus <= 0) {
    return { reducedSalary: baseSalary, discountPct: 0, extraBonus: 0 };
  }
  const pct =
    bonus >= 50
      ? 0.35
      : bonus >= 30
      ? 0.28
      : bonus >= 15
      ? 0.20
      : clamp(bonus / Math.max(15, baseSalary * Math.max(1, years) * 1.4), 0, 0.35);
  const reducedSalary = Math.max(0.5, Math.round(baseSalary * (1 - pct) * 10) / 10);
  return { reducedSalary, discountPct: Math.round(pct * 100), extraBonus: bonus };
}

export function calcCoachBuyoutFee(coach: Coach): number {
  return Math.round(clamp(25 + Math.max(0, coach.rating - 75) * 2.4 + (coach.role === 'manager' ? 8 : 0), 25, 65));
}

export const COACH_ROLE_ORDER: Record<CoachRole, number> = {
  manager: 0,
  hitting: 1,
  pitching: 2,
  development: 3,
  scout: 4,
  medical: 5,
};

export function sortCoachesByRole(coaches: Coach[]): Coach[] {
  return [...coaches].sort((a, b) => {
    const diff = (COACH_ROLE_ORDER[a.role] ?? 99) - (COACH_ROLE_ORDER[b.role] ?? 99);
    return diff !== 0 ? diff : b.rating - a.rating;
  });
}

/** AI 구단 스폰서(네이밍·구장명·서브) 자동 갱신 */
function refreshAiSponsors(state: GameState, t: Team): void {
  if (t.isUser) return;
  const reg = REGIONS.find((r) => r.id === t.regionId) ?? REGIONS[0];
  const offers = generateSponsorOffers(
    t,
    reg,
    state.archives?.length ?? 0,
    false,
    getClubReputation(state, t).score,
  );
  if (t.namingSponsor.yearsLeft <= 0 && !t.namingSponsor.isOwnCorp && offers.namingOffers.length > 0) {
    const best = [...offers.namingOffers].sort((a, b) => b.annualSupport - a.annualSupport)[0];
    t.namingSponsor = {
      ...t.namingSponsor,
      tier: best.tier,
      industry: best.industry,
      annualSupport: best.annualSupport,
      bonusTarget: best.bonusTarget,
      bonusGoalType: best.bonusGoalType,
      bonusAmount: best.bonusAmount,
      yearsLeft: 3,
      pressure: best.pressure,
    };
  }
  if (!t.stadiumDeal && offers.stadiumOffers.length > 0) {
    const bestStd = [...offers.stadiumOffers].sort((a, b) => b.annualFee - a.annualFee)[0];
    t.stadiumDeal = { ...bestStd };
  }
  const usedSlots = new Set(t.subSponsors.map((s) => s.slot));
  for (const sub of offers.subOffers) {
    if (t.subSponsors.length >= 3) break;
    if (usedSlots.has(sub.slot)) continue;
    t.subSponsors.push({ ...sub });
    usedSlots.add(sub.slot);
  }
}

export function sanitizeGameState(state: GameState): GameState {
  // 1. Deduplicate state.players by id, preferring an entry with teamId !== null
  const playerMap = new Map<string, Player>();
  for (const p of state.players) {
    const existing = playerMap.get(p.id);
    if (!existing) {
      playerMap.set(p.id, p);
    } else if (existing.teamId === null && p.teamId !== null) {
      playerMap.set(p.id, p);
    }
  }

  const rosteredPlayers: Player[] = [];
  const strayFAs: Player[] = [];
  for (const p of playerMap.values()) {
    if (p.teamId === null) {
      strayFAs.push(p);
    } else {
      rosteredPlayers.push(p);
    }
  }
  state.players = rosteredPlayers;
  const activeIds = new Set(rosteredPlayers.map((p) => p.id));

  // 2. Deduplicate pools and strip any player already rostered in state.players
  const dedupePool = (pool: Player[]): Player[] => {
    const seen = new Set<string>();
    const out: Player[] = [];
    for (const p of pool) {
      if (activeIds.has(p.id) || seen.has(p.id)) continue;
      seen.add(p.id);
      out.push(p);
    }
    return out;
  };
  state.faPool = dedupePool([...(state.faPool ?? []), ...strayFAs]);
  state.draftPool = dedupePool(state.draftPool ?? []);
  state.foreignPool = dedupePool(state.foreignPool ?? []);

  // 2a. Migrate domestic hometownProvince to the 9-province (도 단위) mapping across all 161 municipalities
  const migrateProvince = (list: Player[]) => {
    for (const p of list) {
      if (p.isForeign || !p.hometownRegionId) continue;
      const reg = HOMETOWN_MAP.get(p.hometownRegionId) ?? REGIONS.find((r) => r.id === p.hometownRegionId);
      if (reg) p.hometownProvince = reg.province;
    }
  };
  migrateProvince(state.players);
  migrateProvince(state.faPool);
  migrateProvince(state.draftPool);

  // 2b. Unlock offseason trades & replenish sparse coach market for existing saves
  if (state.phase === 'offseason') {
    state.tradeDeadlinePassed = false;
  }
  if ((state.coachPool?.length ?? 0) < 6) {
    state.coachPool = generateCoachPool((state.coachPool ?? []).filter((c) => Boolean(c.formerPlayerId)));
  }
  if (state.onboardingDone === undefined && ((state.archives?.length ?? 0) > 0 || state.day > 1)) {
    state.onboardingDone = true;
    state.quickstartDismissed = true;
  }

  // 3. Migrate salaryCap floor for existing saves
  const seasonsPlayed = state.archives?.length ?? 0;
  const minCap = 165 + Math.min(seasonsPlayed, 6) * 3;
  if (!state.salaryCap || state.salaryCap < minCap) {
    state.salaryCap = minCap;
  }

  // 4. Refresh unmigrated sponsor offers without touching active contracts
  state.coachDemands = state.coachDemands ?? [];
  state.contractDemands = state.contractDemands ?? [];
  const backfillCoach = (c: Coach, idx: number) => {
    if (c.age === undefined) c.age = 44 + ((idx * 3) % 18);
    if (c.tenureYears === undefined) c.tenureYears = 0;
    if (c.championships === undefined) c.championships = 0;
    if (c.contractYears === undefined) c.contractYears = 2;
  };
  (state.coachPool ?? []).forEach(backfillCoach);
  for (const tm of state.teams) {
    tm.coaches.forEach(backfillCoach);
    if (tm.fanInterest === undefined) {
      const reg = REGIONS.find((r) => r.id === tm.regionId) ?? REGIONS[0];
      tm.fanInterest = Math.round(clamp(reg.baseballInterest * 50 + (tm.fanLoyalty - 50) * 0.35, 22, 92));
    }
    if (!tm.isUser) {
      if (!tm.stadiumDeal || tm.subSponsors.length < 2 || (tm.namingSponsor.yearsLeft <= 0 && !tm.namingSponsor.isOwnCorp)) {
        refreshAiSponsors(state, tm);
      }
      if (tm.finances.cash < 10) {
        tm.finances.cash = 40;
      }
      const l1P = state.players.filter((p) => p.teamId === tm.id && p.isPitcher && p.rosterLevel === 1 && p.injuryDays === 0).length;
      const l1B = state.players.filter((p) => p.teamId === tm.id && !p.isPitcher && p.rosterLevel === 1 && p.injuryDays === 0).length;
      const closerOverlap = Boolean(tm.closerId && (tm.rotationIds ?? []).includes(tm.closerId));
      if (l1P < 10 || l1B < 12 || (tm.rotationIds?.length ?? 0) < 4 || closerOverlap) {
        balanceAiFirstTeamRoster(tm, state.players);
      }
    }
  }
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (userTeam) {
    const userRegion = REGIONS.find((r) => r.id === userTeam.regionId) ?? REGIONS[0];
    if (
      state.offers?.namingOffers?.some((o) => o.unlocked === undefined) ||
      (state.offers?.namingOffers?.length ?? 0) > 3
    ) {
      state.offers = generateSponsorOffers(
        userTeam,
        userRegion,
        seasonsPlayed,
        hasUnlock(state, 'legend_sponsor_slot'),
        getClubReputation(state, userTeam).score,
      );
    }

    // 5. Re-run lineup/rotation if missing or duplicate IDs exist
    const myIds = new Set(state.players.filter((p) => p.teamId === userTeam.id).map((p) => p.id));
    if (userTeam.forcedStarterIds) {
      userTeam.forcedStarterIds = userTeam.forcedStarterIds.filter((id) => myIds.has(id));
    }
    const lineup = userTeam.lineupIds ?? [];
    const rotation = userTeam.rotationIds ?? [];
    const hasInvalidLineup =
      lineup.some((id) => !myIds.has(id)) || new Set(lineup).size !== lineup.length;
    const hasInvalidRotation =
      rotation.some((id) => !myIds.has(id)) || new Set(rotation).size !== rotation.length;
    const hasInvalidCloser = Boolean(userTeam.closerId && !myIds.has(userTeam.closerId));
    if (hasInvalidLineup || hasInvalidRotation || hasInvalidCloser) {
      preserveAndPatchLineupAndRotation(userTeam, state.players);
    }

    // 6. Prune stale player demands & coach poaching offers
    if (state.playerDemands) {
      state.playerDemands = state.playerDemands.filter((d) => myIds.has(d.playerId));
    }
    if (state.coachPoachOffers) {
      const coachIds = new Set(userTeam.coaches.map((c) => c.id));
      state.coachPoachOffers = state.coachPoachOffers.filter((o) => coachIds.has(o.coachId));
    }
    userTeam.coaches = sortCoachesByRole(userTeam.coaches);
    if (!userTeam.ownerMission) {
      userTeam.ownerMission = generateOwnerMission(state, userTeam);
    }
  }

  if (!state.seasonQuests || state.seasonQuests.length === 0 || state.seasonQuests[0]?.year !== state.year) {
    state.seasonQuests = generateSeasonQuests(state);
  }
  const metaUnlocks = loadMetaProgress().unlockedIds;
  if (metaUnlocks.length > 0) {
    const merged = new Set<UnlockId>([...(state.unlockedPerks ?? []), ...metaUnlocks]);
    state.unlockedPerks = [...merged];
  }

  ensureDraftPicks(state);
  return state;
}

export function getEffectiveStrategy(team: Team): { strategy: Strategy; synergy: number } {
  const manager = team.coaches.find((c) => c.role === 'manager');
  if (!manager || team.controlMode === 'delegated') {
    return { strategy: manager ? manager.tendency : team.strategy, synergy: 1.0 };
  }
  let mismatch = 0;
  if (manager.tendency.offense !== team.strategy.offense) mismatch += 1;
  if (manager.tendency.baserunning !== team.strategy.baserunning) mismatch += 1;
  if (manager.tendency.starterHook !== team.strategy.starterHook) mismatch += 1;
  if (manager.tendency.bullpen !== team.strategy.bullpen) mismatch += 1;
  const synergy = mismatch === 0 ? 1.02 : mismatch === 1 ? 1.0 : mismatch === 2 ? 0.985 : 0.97;
  return { strategy: team.strategy, synergy };
}

/**
 * 코치 능력치 → 보정 곡선 (비선형). 60 = 0 기준.
 * 40: -4.5 · 50: -2.1 · 60: 0 · 70: +1.8 · 80: +4.1 · 85: +5.5 · 90: +7.4 · 95: +9.3
 */
export function getCoachRatingCurve(rating: number): number {
  const r = clamp(rating, 30, 99);
  return (
    (r - 60) * 0.18 +
    Math.max(0, r - 75) * 0.1 +
    Math.max(0, r - 85) * 0.1 -
    Math.max(0, 55 - r) * 0.06
  );
}

export function getCoachTier(rating: number): { tier: 'S' | 'A' | 'B' | 'C' | 'D'; cls: string } {
  if (rating >= 88) return { tier: 'S', cls: 'text-amber-300' };
  if (rating >= 80) return { tier: 'A', cls: 'text-emerald-300' };
  if (rating >= 70) return { tier: 'B', cls: 'text-sky-300' };
  if (rating >= 60) return { tier: 'C', cls: 'text-slate-300' };
  return { tier: 'D', cls: 'text-rose-300' };
}

export function getMedicalInjuryFactor(rating: number): number {
  return clamp(1 - getCoachRatingCurve(rating) * 0.045, 0.6, 1.2);
}
export function getMedicalRehabChance(rating: number, style?: string): number {
  const base = clamp((rating - 62) * 0.022, 0, 0.6);
  return style === 'rehab' ? Math.max(0.65, base + 0.2) : base;
}
export function getScoutAccuracyPct(rating: number, style?: string): number {
  const eff = style === 'proScout' ? rating + 10 : rating;
  return Math.round(clamp((eff - 40) / 55, 0.15, 0.96) * 100);
}

export function getCoachBonus(team: Team, role: 'manager' | 'hitting' | 'pitching' | 'development' | 'scout' | 'medical'): number {
  const c = team.coaches.find((x) => x.role === role);
  if (!c) return -1.5;
  return getCoachRatingCurve(c.rating);
}

/** 코치 1명의 현재 능력치 기반 실제 보정 요약 (UI 표시용) */
export function getCoachEffectSummary(coach: Pick<Coach, 'role' | 'rating' | 'style'>): string {
  const curve = getCoachRatingCurve(coach.rating);
  const sgn = (v: number, d = 1) => `${v >= 0 ? '+' : ''}${v.toFixed(d)}`;
  switch (coach.role) {
    case 'manager':
      return `경기력 타·투 ${sgn(curve * 0.3)} · 팀 케미 관리`;
    case 'hitting':
      return `팀 타격 보정 ${sgn(curve)}`;
    case 'pitching':
      return `팀 투구 보정 ${sgn(curve)}`;
    case 'development':
      return `시즌 성장 ${sgn(curve * 0.15, 2)} (전 선수)`;
    case 'scout':
      return `스카우트 정확도 ${getScoutAccuracyPct(coach.rating, coach.style)}%`;
    case 'medical':
      return `부상률 ×${getMedicalInjuryFactor(coach.rating).toFixed(2)} · 추가회복 ${Math.round(
        getMedicalRehabChance(coach.rating, coach.style) * 100,
      )}%`;
    default:
      return '';
  }
}

export const COACH_EFFECT_TIPS: string[] = [
  '능력치 60이 기준(보정 0)이며, 75·85를 넘을 때마다 보정 폭이 가파르게 커집니다 (S급 88+ ≈ 평균 코치의 3~4배).',
  '55 미만 코치는 오히려 마이너스 보정이 붙습니다. 공석이면 -1.5 패널티가 적용됩니다.',
  '감독: 타격·투구 양쪽에 보정의 30%를 동시 적용 + 스타일(분석/승부사/육성) 효과.',
  '타격·투수 코치: 매 경기 팀 타격/투구 수치에 직접 가산 (80 → +4.1, 90 → +7.4).',
  '육성 코치: 시즌 종료 성장치에 가산 — 젊은 선수 많은 팀일수록 체감이 큽니다.',
  '스카우트: 드래프트·외인·트레이드 대상 정보 정확도 (40 → 15%, 95 → 96%).',
  '의료 코치: 부상 발생률 감소 + 부상 중 하루 추가 회복 확률 (재활 스타일은 최소 65%).',
];

export function getStandings(teams: Team[]): Team[] {
  return [...teams].sort((a, b) => {
    const aGames = a.record.wins + a.record.losses;
    const bGames = b.record.wins + b.record.losses;
    const aPct = aGames > 0 ? a.record.wins / aGames : 0;
    const bPct = bGames > 0 ? b.record.wins / bGames : 0;
    if (bPct !== aPct) return bPct - aPct;
    return b.record.runsScored - b.record.runsAllowed - (a.record.runsScored - a.record.runsAllowed);
  });
}


const FIELD_WEIGHTS: Record<string, number> = { C: 1, '1B': 3.2, '2B': 2.6, '3B': 2.4, SS: 3, LF: 1.4, CF: 1.8, RF: 1.4, DH: 0 };
function pickFielder(defenders: Player[], errorBias = false): Player | null {
  if (!defenders.length) return null;
  const w = defenders.map((d) => {
    const base = FIELD_WEIGHTS[d.position] ?? 1;
    if (!errorBias) return base;
    const def = d.batter?.defense ?? 55;
    return Math.max(0.1, base * (1 + (60 - def) * 0.03)) * (d.position === 'C' ? 0.4 : 1) * (d.position === '1B' ? 0.5 : 1);
  });
  const tot = w.reduce((a, b) => a + b, 0);
  if (tot <= 0) return null;
  let r = Math.random() * tot;
  for (let i = 0; i < defenders.length; i++) { r -= w[i]; if (r <= 0) return defenders[i]; }
  return defenders[defenders.length - 1];
}
function addField(pl: Player, key: 'po' | 'assists' | 'errors' | 'cs', n = 1): void {
  pl.stats[key] = (pl.stats[key] ?? 0) + n;
  pl.careerStats[key] = (pl.careerStats[key] ?? 0) + n;
}
function creditFielding(defenders: Player[], kind: 'SO' | 'OUT' | 'GIDP' | 'ERR' | 'CS', rec: boolean): void {
  if (!rec) return;
  const catcher = defenders.find((d) => d.position === 'C') ?? defenders[0];
  if (kind === 'SO') { if (catcher) addField(catcher, 'po'); return; }
  if (kind === 'CS') { if (catcher) addField(catcher, 'assists'); const f = pickFielder(defenders.filter((d) => d.position === '2B' || d.position === 'SS' || d.position === '3B')); if (f) addField(f, 'po'); return; }
  if (kind === 'ERR') { const f = pickFielder(defenders, true); if (f) addField(f, 'errors'); return; }
  const f = pickFielder(defenders);
  if (!f) return;
  const isOF = f.position === 'LF' || f.position === 'CF' || f.position === 'RF';
  const unassisted = f.position === '1B' || isOF || f.position === 'C';
  if (kind === 'GIDP') {
    addField(f, 'po');
    const g = pickFielder(defenders.filter((d) => d.position === '1B' || d.position === '2B' || d.position === 'SS'));
    if (g && g !== f) addField(g, 'po'); else if (g) addField(g, 'assists');
    if (f.position !== '1B') addField(f, 'assists');
    return;
  }
  addField(f, 'po');
  if (!unassisted || (f.position !== '1B' && !isOF && Math.random() < 0.3)) {
    const first = defenders.find((d) => d.position === '1B');
    if (first && first !== f) { addField(f, 'assists'); addField(first, 'po'); }
  }
}

export function addStats(target: PlayerSeasonStats, delta: PlayerSeasonStats): void {
  target.games += delta.games;
  target.pa += delta.pa;
  target.ab += delta.ab;
  target.hits += delta.hits;
  target.doubles += delta.doubles;
  target.triples += delta.triples;
  target.hr += delta.hr;
  target.bb += delta.bb;
  target.so += delta.so;
  target.rbi += delta.rbi;
  target.runs += delta.runs;
  target.sb += delta.sb;
  target.ipOuts += delta.ipOuts;
  target.er += delta.er;
  target.runsAllowed += delta.runsAllowed;
  target.hitsAllowed += delta.hitsAllowed;
  target.bbAllowed += delta.bbAllowed;
  target.soPitched += delta.soPitched;
  target.hrAllowed += delta.hrAllowed;
  target.wins += delta.wins;
  target.losses += delta.losses;
  target.saves += delta.saves;
  target.holds = (target.holds ?? 0) + (delta.holds ?? 0);
  target.gs += delta.gs;
  target.errors = (target.errors ?? 0) + (delta.errors ?? 0);
  target.po = (target.po ?? 0) + (delta.po ?? 0);
  target.assists = (target.assists ?? 0) + (delta.assists ?? 0);
  target.cs = (target.cs ?? 0) + (delta.cs ?? 0);
}

export function getTeamLineup(team: Team, players: Player[]): Player[] {
  const byId = new Map(players.map((p) => [p.id, p]));
  const res: Player[] = [];
  for (const id of team.lineupIds) {
    const p = byId.get(id);
    if (p && p.teamId === team.id && !p.isPitcher && p.injuryDays === 0) res.push(p);
  }
  if (res.length < 9) {
    const extra = players
      .filter((p) => p.teamId === team.id && !p.isPitcher && p.injuryDays === 0 && !res.find((x) => x.id === p.id))
      .sort((a, b) => b.overall - a.overall);
    for (const p of extra) {
      if (res.length >= 9) break;
      res.push(p);
    }
  }
  return res;
}

export function getTeamStarter(team: Team, players: Player[], gameNum: number): Player | null {
  const byId = new Map(players.map((p) => [p.id, p]));
  const rot = team.rotationIds
    .map((id) => byId.get(id))
    .filter((p): p is Player => Boolean(p && p.teamId === team.id && p.isPitcher && p.injuryDays === 0));
  if (rot.length < 3) {
    const usedIds = new Set(rot.map((p) => p.id));
    const extras = players
      .filter((p) => p.teamId === team.id && p.isPitcher && p.injuryDays === 0 && !usedIds.has(p.id))
      .sort(
        (a, b) =>
          (b.rosterLevel === 1 ? 10 : 0) +
          (b.position === 'SP' ? 8 : 0) -
          b.fatigue * 0.25 +
          b.overall * 0.2 -
          ((a.rosterLevel === 1 ? 10 : 0) + (a.position === 'SP' ? 8 : 0) - a.fatigue * 0.25 + a.overall * 0.2),
      );
    for (const ex of extras) {
      if (rot.length >= 5) break;
      rot.push(ex);
    }
  }
  if (rot.length > 0) return rot[gameNum % rot.length];
  return players.find((p) => p.teamId === team.id && p.isPitcher && p.injuryDays === 0) ?? null;
}

export function getTeamRelievers(team: Team, players: Player[], starterId: string | null): Player[] {
  const rotSet = new Set(team.rotationIds);
  const byRest = (a: Player, b: Player) => a.fatigue - b.fatigue || b.overall - a.overall;
  const bullpen = players.filter(
    (p) => p.teamId === team.id && p.isPitcher && p.id !== starterId && p.injuryDays === 0 && p.rosterLevel === 1 && !rotSet.has(p.id),
  );
  if (bullpen.length > 0) return bullpen.sort(byRest);
  const l1Any = players.filter(
    (p) => p.teamId === team.id && p.isPitcher && p.id !== starterId && p.injuryDays === 0 && p.rosterLevel === 1,
  );
  if (l1Any.length > 0) return l1Any.sort(byRest);
  return players
    .filter((p) => p.teamId === team.id && p.isPitcher && p.id !== starterId && p.injuryDays === 0)
    .sort(byRest);
}

function pickBullpenPitcher(
  relievers: Player[],
  closer: Player | undefined,
  usedIds: Set<string>,
  inning: number,
  leadDiff: number,
): Player | undefined {
  if (inning >= 9 && leadDiff >= 1 && leadDiff <= 3 && closer && !usedIds.has(closer.id) && closer.fatigue < 75) {
    return closer;
  }
  const avail = relievers.filter((p) => !usedIds.has(p.id) && p.id !== closer?.id);
  const pool = avail.length > 0 ? avail : relievers.filter((p) => !usedIds.has(p.id));
  if (pool.length === 0) return undefined;

  // Hybrid bullpen roles: respect user-tagged Setup(SU), High-Leverage(HI), Long/Mop-up(LR), fallback to AUTO manager judgment
  if (Math.abs(leadDiff) <= 3 && inning >= 7) {
    if (inning === 8) {
      const su = pool.filter((p) => p.bullpenRole === 'SU' && p.fatigue < 75);
      if (su.length > 0) return [...su].sort((a, b) => (b.overall - b.fatigue * 0.5) - (a.overall - a.fatigue * 0.5))[0];
    }
    const hi = pool.filter((p) => (p.bullpenRole === 'HI' || p.bullpenRole === 'SU') && p.fatigue < 75);
    if (hi.length > 0) return [...hi].sort((a, b) => (b.overall - b.fatigue * 0.5) - (a.overall - a.fatigue * 0.5))[0];
    const nonLr = pool.filter((p) => p.bullpenRole !== 'LR');
    const levPool = nonLr.length > 0 ? nonLr : pool;
    return [...levPool].sort((a, b) => (b.overall - b.fatigue * 0.6) - (a.overall - a.fatigue * 0.6))[0];
  }

  // Early/blowout situations -> protect SU/HI arms, prefer LR or rested AUTO relievers
  const lr = pool.filter((p) => p.bullpenRole === 'LR');
  if (lr.length > 0) {
    return [...lr].sort((a, b) => (a.fatigue + a.stats.ipOuts * 0.25) - (b.fatigue + b.stats.ipOuts * 0.25))[0];
  }
  const nonHigh = pool.filter((p) => p.bullpenRole !== 'SU' && p.bullpenRole !== 'HI');
  const mopPool = nonHigh.length > 0 ? nonHigh : pool;
  return [...mopPool].sort((a, b) => (a.fatigue + a.stats.ipOuts * 0.25) - (b.fatigue + b.stats.ipOuts * 0.25))[0];
}

interface BaseRunner {
  runner: Player;
  pitcher: Player;
  earned: boolean;
}

interface PAOutcome {
  type: 'SO' | 'BB' | '1B' | '2B' | '3B' | 'HR' | 'ERR' | 'OUT';
  pitches: number;
}

function getTeamDefenseAvg(lineup: Player[]): number {
  const fielders = lineup.filter((p) => p.position !== 'DH');
  if (fielders.length === 0) return 58;
  return fielders.reduce((sum, p) => sum + getEffectiveDefense(p).effective, 0) / fielders.length;
}

function getCatcherDefense(lineup: Player[]): number {
  const catcher = lineup.find((p) => p.position === 'C');
  return catcher ? getEffectiveDefense(catcher).effective : 56;
}

function resolvePlateAppearance(
  batter: Player,
  pitcher: Player,
  offStrat: Strategy,
  pitStrat: Strategy,
  hitBonus: number,
  pitBonus: number,
  synHit: number,
  synPit: number,
  isPostseason: boolean,
  defAvg: number,
  inGamePitchWear: number,
  parkFactor: 'balanced' | 'hitter' | 'pitcher' = 'balanced',
): PAOutcome {
  const b = batter.batter!;
  const pt = pitcher.pitcher!;

  const bFatiguePenalty = batter.fatigue * 0.05;
  const pFatiguePenalty = pitcher.fatigue * 0.08 + inGamePitchWear;
  const bCondBonus = (((batter.condition ?? 70) - 65) * 0.06) + ((batter.morale - 65) * 0.04);
  const pCondBonus = (((pitcher.condition ?? 70) - 65) * 0.06) + ((pitcher.morale - 65) * 0.04);
  const clutchMod = isPostseason ? (batter.personality.clutch - pitcher.personality.clutch) * 0.06 : 0;

  const bCon = (b.contact + hitBonus + bCondBonus - bFatiguePenalty + clutchMod) * synHit;
  const bPow = (b.power + hitBonus + bCondBonus - bFatiguePenalty + clutchMod) * synHit;
  const bEye = (b.eye + hitBonus + bCondBonus - bFatiguePenalty * 0.5) * synHit;

  const pStu = (pt.stuff + pitBonus + pCondBonus - pFatiguePenalty) * synPit;
  const pCtl = (pt.control + pitBonus + pCondBonus - pFatiguePenalty) * synPit;
  const pBrk = (pt.breaking + pitBonus + pCondBonus - pFatiguePenalty) * synPit;

  const contactDiff = bCon - (pStu * 0.55 + pBrk * 0.45);
  const powerDiff = bPow - (pStu * 0.5 + pBrk * 0.5);
  const eyeDiff = bEye - pCtl;

  const smallBallOff = offStrat.offense === 'smallball' ? 1 : offStrat.offense === 'bigball' ? -1 : 0;
  const defFactor = (defAvg - 58) * 0.0011;
  const pfHr = parkFactor === 'hitter' ? 0.0045 : parkFactor === 'pitcher' ? -0.0045 : 0;
  const pfHit = parkFactor === 'hitter' ? 0.008 : parkFactor === 'pitcher' ? -0.008 : 0;

  const pSO = clamp(0.195 - contactDiff * 0.0022 - smallBallOff * 0.02 + pStu * 0.0005 - 0.029, 0.08, 0.36);
  const pBB = clamp(0.082 + eyeDiff * 0.0018 + smallBallOff * 0.006, 0.03, 0.18);
  const pHR = clamp(0.024 + powerDiff * 0.00075 - smallBallOff * 0.0055 + pfHr, 0.005, 0.075);
  const pHitTotal = clamp(0.244 + contactDiff * 0.0022 + smallBallOff * 0.012 - defFactor + pfHit, 0.15, 0.36);
  const p3B = clamp(0.0035 + (b.speed - 55) * 0.00009, 0.001, 0.01);
  const p2B = clamp(0.044 + (powerDiff + (b.speed - 55) * 0.4) * 0.0005, 0.02, 0.08);
  const p1B = Math.max(0.08, pHitTotal - pHR - p2B - p3B);
  const pErr = clamp(0.016 - (defAvg - 55) * 0.00035, 0.007, 0.027);

  const r = Math.random();
  let acc = pSO;
  if (r < acc) return { type: 'SO', pitches: randInt(4, 6) };
  acc += pBB;
  if (r < acc) return { type: 'BB', pitches: randInt(5, 7) };
  acc += pHR;
  if (r < acc) return { type: 'HR', pitches: randInt(2, 5) };
  acc += p3B;
  if (r < acc) return { type: '3B', pitches: randInt(2, 5) };
  acc += p2B;
  if (r < acc) return { type: '2B', pitches: randInt(2, 5) };
  acc += p1B;
  if (r < acc) return { type: '1B', pitches: randInt(2, 5) };
  acc += pErr;
  if (r < acc) return { type: 'ERR', pitches: randInt(2, 4) };
  return { type: 'OUT', pitches: randInt(2, 5) };
}

function advanceBasesWithRunners(
  bases: [BaseRunner | null, BaseRunner | null, BaseRunner | null],
  type: PAOutcome['type'],
  batter: Player,
  pitcher: Player,
  recordStats: boolean,
): { runs: number; scorerPitchers: Player[] } {
  const scored: BaseRunner[] = [];
  if (type === 'BB' || type === 'ERR') {
    const earned = type === 'BB';
    if (bases[0] && bases[1] && bases[2]) scored.push(bases[2]);
    if (bases[0] && bases[1]) bases[2] = bases[1];
    if (bases[0]) bases[1] = bases[0];
    bases[0] = { runner: batter, pitcher, earned };
  } else if (type === '1B') {
    if (bases[2]) {
      scored.push(bases[2]);
      bases[2] = null;
    }
    if (bases[1]) {
      if (Math.random() < 0.62) scored.push(bases[1]);
      else bases[2] = bases[1];
      bases[1] = null;
    }
    if (bases[0]) {
      if (Math.random() < 0.28 && !bases[2]) bases[2] = bases[0];
      else bases[1] = bases[0];
    }
    bases[0] = { runner: batter, pitcher, earned: true };
  } else if (type === '2B') {
    if (bases[2]) { scored.push(bases[2]); bases[2] = null; }
    if (bases[1]) { scored.push(bases[1]); bases[1] = null; }
    if (bases[0]) {
      if (Math.random() < 0.48) scored.push(bases[0]);
      else bases[2] = bases[0];
      bases[0] = null;
    }
    bases[1] = { runner: batter, pitcher, earned: true };
  } else if (type === '3B') {
    if (bases[2]) scored.push(bases[2]);
    if (bases[1]) scored.push(bases[1]);
    if (bases[0]) scored.push(bases[0]);
    bases[0] = null;
    bases[1] = null;
    bases[2] = { runner: batter, pitcher, earned: true };
  } else if (type === 'HR') {
    if (bases[2]) scored.push(bases[2]);
    if (bases[1]) scored.push(bases[1]);
    if (bases[0]) scored.push(bases[0]);
    scored.push({ runner: batter, pitcher, earned: true });
    bases[0] = null;
    bases[1] = null;
    bases[2] = null;
  }

  for (const br of scored) {
    if (recordStats) {
      br.runner.stats.runs += 1;
      br.runner.careerStats.runs += 1;
      if (type !== 'ERR') {
        batter.stats.rbi += 1;
        batter.careerStats.rbi += 1;
      }
      br.pitcher.stats.runsAllowed += 1;
      br.pitcher.careerStats.runsAllowed += 1;
      if (br.earned) {
        br.pitcher.stats.er += 1;
        br.pitcher.careerStats.er += 1;
      }
    }
  }
  return { runs: scored.length, scorerPitchers: scored.map((s) => s.pitcher) };
}

function getMatchLineupWithBench(
  team: Team,
  players: Player[],
  mgrStyle?: string,
): { lineup: Player[]; bench: Player[] } {
  const baseLineup = getTeamLineup(team, players);
  const baseIds = new Set(baseLineup.map((p) => p.id));
  let bench = players
    .filter((p) => p.teamId === team.id && !p.isPitcher && p.rosterLevel === 1 && p.injuryDays === 0 && !baseIds.has(p.id))
    .sort((a, b) => b.overall - a.overall);

  if (bench.length === 0 || baseLineup.length < 9) {
    return { lineup: baseLineup, bench };
  }

  const fatThresh = mgrStyle === 'playersManager' ? 44 : mgrStyle === 'developer' ? 48 : mgrStyle === 'clutchMaster' ? 62 : 54;
  const condThresh = mgrStyle === 'analytics' ? 56 : mgrStyle === 'playersManager' ? 52 : 48;
  const lineup = [...baseLineup];
  const forcedIds = new Set(team.forcedStarterIds ?? []);
  let swaps = 0;

  for (let i = 0; i < lineup.length && swaps < 2 && bench.length > 0; i++) {
    const starter = lineup[i];
    if (forcedIds.has(starter.id)) continue;
    const needRest = starter.fatigue >= fatThresh || (starter.condition ?? 70) <= condThresh;
    const devTry = mgrStyle === 'developer' && starter.fatigue >= 36 && Math.random() < 0.25;
    if (!needRest && !devTry) continue;

    const reqPos = starter.position as BatterPosition;
    const cand = bench
      .filter((b) => b.fatigue < 50 && (b.condition ?? 70) >= 55)
      .sort((a, b) => {
        const aPosFit = (a.primaryPositions?.includes(reqPos) || a.primaryPosition === reqPos) ? 14 : a.secondaryPositions?.includes(reqPos) ? 8 : reqPos === 'DH' ? 6 : 0;
        const bPosFit = (b.primaryPositions?.includes(reqPos) || b.primaryPosition === reqPos) ? 14 : b.secondaryPositions?.includes(reqPos) ? 8 : reqPos === 'DH' ? 6 : 0;
        const aDev = mgrStyle === 'developer' && a.age <= 24 ? 10 : 0;
        const bDev = mgrStyle === 'developer' && b.age <= 24 ? 10 : 0;
        return (b.overall + bPosFit + bDev + ((b.condition ?? 70) - 65) * 0.25) - (a.overall + aPosFit + aDev + ((a.condition ?? 70) - 65) * 0.25);
      })[0];

    if (cand && (cand.overall + 8 >= starter.overall || needRest)) {
      lineup[i] = cand;
      bench = [...bench.filter((x) => x.id !== cand.id), starter];
      swaps += 1;
    }
  }
  return { lineup, bench };
}

function tryPinchRunner(
  bases: [BaseRunner | null, BaseRunner | null, BaseRunner | null],
  lineup: Player[],
  bench: Player[],
  usedBench: Set<string>,
  inning: number,
  scoreDiff: number,
  outs: number,
  mgrStyle: string | undefined,
  offStrat: Strategy,
  recordStats: boolean,
): void {
  if (inning < 7 || outs >= 2 || Math.abs(scoreDiff) > 2) return;
  const prob =
    (mgrStyle === 'clutchMaster' ? 0.55 : mgrStyle === 'playersManager' ? 0.4 : 0.35) +
    (offStrat.baserunning === 'aggressive' ? 0.15 : 0);
  if (Math.random() > prob) return;
  const baseIdx: 0 | 1 | null = bases[1] ? 1 : bases[0] ? 0 : null;
  if (baseIdx === null) return;
  const targetBase = bases[baseIdx];
  if (!targetBase) return;
  const curRunner = targetBase.runner;
  const curSpd = curRunner.batter?.speed ?? 55;
  if (curSpd >= 64) return;
  const pr = bench
    .filter((b) => !usedBench.has(b.id) && (b.batter?.speed ?? 50) >= curSpd + 10)
    .sort((a, b) => (b.batter?.speed ?? 50) - (a.batter?.speed ?? 50))[0];
  if (!pr) return;
  usedBench.add(pr.id);
  targetBase.runner = pr;
  const lIdx = lineup.findIndex((x) => x.id === curRunner.id);
  if (lIdx >= 0) lineup[lIdx] = pr;
  if (recordStats) {
    pr.stats.games += 1;
    pr.careerStats.games += 1;
  }
}

function tryPinchHitter(
  batter: Player,
  slotIdx: number,
  lineup: Player[],
  bench: Player[],
  usedBench: Set<string>,
  inning: number,
  scoreDiff: number,
  bases: [BaseRunner | null, BaseRunner | null, BaseRunner | null],
  mgrStyle: string | undefined,
  recordStats: boolean,
): Player {
  if (inning < 7 || scoreDiff > 3 || scoreDiff < -5) return batter;
  const risp = Boolean(bases[1] || bases[2]);
  if (!risp && slotIdx < 5 && batter.fatigue < 60 && (batter.condition ?? 70) >= 55) return batter;
  const phChance =
    mgrStyle === 'clutchMaster'
      ? 0.65
      : mgrStyle === 'developer'
      ? 0.5
      : mgrStyle === 'analytics'
      ? 0.48
      : 0.4;
  if (Math.random() > phChance) return batter;

  const ph = bench
    .filter((b) => !usedBench.has(b.id))
    .sort((a, b) => {
      const aScore =
        a.overall +
        ((a.condition ?? 70) - 65) * 0.35 +
        (mgrStyle === 'clutchMaster' ? (a.personality.clutch - 55) * 0.25 : 0) +
        (mgrStyle === 'developer' && a.age <= 24 ? 6 : 0) +
        (mgrStyle === 'analytics' ? ((a.batter?.power ?? 50) + (a.batter?.eye ?? 50) - 100) * 0.2 : 0);
      const bScore =
        b.overall +
        ((b.condition ?? 70) - 65) * 0.35 +
        (mgrStyle === 'clutchMaster' ? (b.personality.clutch - 55) * 0.25 : 0) +
        (mgrStyle === 'developer' && b.age <= 24 ? 6 : 0) +
        (mgrStyle === 'analytics' ? ((b.batter?.power ?? 50) + (b.batter?.eye ?? 50) - 100) * 0.2 : 0);
      return bScore - aScore;
    })[0];

  if (!ph) return batter;
  const batterEff = batter.overall - batter.fatigue * 0.25 + ((batter.condition ?? 70) - 65) * 0.3;
  const phEff = ph.overall + ((ph.condition ?? 70) - 65) * 0.35 + (mgrStyle === 'developer' && ph.age <= 24 ? 4 : 0);
  if (phEff < batterEff - 2) return batter;

  usedBench.add(ph.id);
  lineup[slotIdx] = ph;
  if (recordStats) {
    ph.stats.games += 1;
    ph.careerStats.games += 1;
  }
  return ph;
}

export function simulateMatch(
  home: Team,
  away: Team,
  players: Player[],
  opts: {
    day: number;
    isDerby?: boolean;
    isPostseason?: boolean;
    seriesLabel?: string;
    recordStats?: boolean;
    capturePlayByPlay?: boolean;
    userTacticOverride?: LiveMatchTactic;
    options?: GameOptions;
  },
): GameLogSummary {
  const recordStats = opts.recordStats !== false;
  const diffMod = getDifficultyModifiers(opts.options);
  const userTactic = opts.userTacticOverride && opts.userTacticOverride !== 'default' ? opts.userTacticOverride : undefined;
  const hMgrStyleInit = home.coaches.find((c) => c.role === 'manager')?.style;
  const aMgrStyleInit = away.coaches.find((c) => c.role === 'manager')?.style;
  const { lineup: hLineup, bench: hBench } = getMatchLineupWithBench(home, players, hMgrStyleInit);
  const { lineup: aLineup, bench: aBench } = getMatchLineupWithBench(away, players, aMgrStyleInit);
  const hUsedBench = new Set<string>();
  const aUsedBench = new Set<string>();
  const hNum = home.record.wins + home.record.losses + home.record.draws;
  const aNum = away.record.wins + away.record.losses + away.record.draws;
  const hStarter = getTeamStarter(home, players, hNum);
  const aStarter = getTeamStarter(away, players, aNum);
  const hRelievers = getTeamRelievers(home, players, hStarter?.id ?? null);
  const aRelievers = getTeamRelievers(away, players, aStarter?.id ?? null);
  const hCloser = home.closerId ? players.find((p) => p.id === home.closerId && p.teamId === home.id && p.injuryDays === 0) : undefined;
  const aCloser = away.closerId ? players.find((p) => p.id === away.closerId && p.teamId === away.id && p.injuryDays === 0) : undefined;
  let hCloserUsed = Boolean(hCloser && hStarter && hCloser.id === hStarter.id);
  let aCloserUsed = Boolean(aCloser && aStarter && aCloser.id === aStarter.id);

  const hStratBase = getEffectiveStrategy(home);
  const aStratBase = getEffectiveStrategy(away);
  const applyTactic = (eff: ReturnType<typeof getEffectiveStrategy>, isTarget: boolean): ReturnType<typeof getEffectiveStrategy> => {
    if (!isTarget || !userTactic) return eff;
    if (userTactic === 'power') return { ...eff, strategy: { ...eff.strategy, offense: 'bigball' } };
    if (userTactic === 'smallball') return { ...eff, strategy: { ...eff.strategy, offense: 'smallball', baserunning: 'aggressive' } };
    if (userTactic === 'allOut') return { ...eff, strategy: { ...eff.strategy, starterHook: 'quick' } };
    return eff;
  };
  const hStrat = applyTactic(hStratBase, home.isUser);
  const aStrat = applyTactic(aStratBase, away.isUser);
  const hAllOutBoost = home.isUser && userTactic === 'allOut' ? 1.4 : 0;
  const aAllOutBoost = away.isUser && userTactic === 'allOut' ? 1.4 : 0;
  const hDiffBoost = home.isUser ? diffMod.userPerf : diffMod.aiPerf;
  const aDiffBoost = away.isUser ? diffMod.userPerf : diffMod.aiPerf;
  const hMgrStyle = home.coaches.find((c) => c.role === 'manager')?.style;
  const aMgrStyle = away.coaches.find((c) => c.role === 'manager')?.style;
  const hHitStyle = home.coaches.find((c) => c.role === 'hitting')?.style;
  const aHitStyle = away.coaches.find((c) => c.role === 'hitting')?.style;
  const hPitStyle = home.coaches.find((c) => c.role === 'pitching')?.style;
  const aPitStyle = away.coaches.find((c) => c.role === 'pitching')?.style;

  const hHitB =
    getCoachBonus(home, 'hitting') +
    getCoachBonus(home, 'manager') * 0.3 +
    (home.chemistry - 65) * 0.05 +
    1.2 +
    hAllOutBoost +
    hDiffBoost +
    (hMgrStyle === 'analytics' ? 1.2 : 0) +
    (opts.isPostseason && hMgrStyle === 'clutchMaster' ? 2.2 : 0) +
    (hHitStyle === 'contactEye' || hHitStyle === 'powerHit' ? 1.3 : 0);
  const aHitB =
    getCoachBonus(away, 'hitting') +
    getCoachBonus(away, 'manager') * 0.3 +
    (away.chemistry - 65) * 0.05 +
    aAllOutBoost +
    aDiffBoost +
    (aMgrStyle === 'analytics' ? 1.2 : 0) +
    (opts.isPostseason && aMgrStyle === 'clutchMaster' ? 2.2 : 0) +
    (aHitStyle === 'contactEye' || aHitStyle === 'powerHit' ? 1.3 : 0);
  const hPitB =
    getCoachBonus(home, 'pitching') +
    getCoachBonus(home, 'manager') * 0.3 +
    (home.chemistry - 65) * 0.04 +
    hAllOutBoost +
    hDiffBoost +
    (hMgrStyle === 'analytics' ? 1.0 : 0) +
    (opts.isPostseason && hMgrStyle === 'clutchMaster' ? 1.8 : 0) +
    (hPitStyle === 'velocity' || hPitStyle === 'controlMaster' || hPitStyle === 'breakingMaster' ? 1.4 : 0);
  const aPitB =
    getCoachBonus(away, 'pitching') +
    getCoachBonus(away, 'manager') * 0.3 +
    (away.chemistry - 65) * 0.04 +
    aAllOutBoost +
    aDiffBoost +
    (aMgrStyle === 'analytics' ? 1.0 : 0) +
    (opts.isPostseason && aMgrStyle === 'clutchMaster' ? 1.8 : 0) +
    (aPitStyle === 'velocity' || aPitStyle === 'controlMaster' || aPitStyle === 'breakingMaster' ? 1.4 : 0);

  const hHookOuts = hStrat.strategy.starterHook === 'quick' ? 14 : hStrat.strategy.starterHook === 'long' ? 21 : 17;
  const aHookOuts = aStrat.strategy.starterHook === 'quick' ? 14 : aStrat.strategy.starterHook === 'long' ? 21 : 17;

  const hDefAvg = getTeamDefenseAvg(hLineup);
  const aDefAvg = getTeamDefenseAvg(aLineup);
  const hCatcherDef = getCatcherDefense(hLineup);
  const aCatcherDef = getCatcherDefense(aLineup);

  let hScore = 0;
  let aScore = 0;
  let hIdx = 0;
  let aIdx = 0;
  let hCurrentP = hStarter ?? hRelievers[0];
  let aCurrentP = aStarter ?? aRelievers[0];
  let hCurrentOuts = 0;
  let aCurrentOuts = 0;
  let hPitchCount = 0;
  let aPitchCount = 0;
  const hUsedPitchers = new Set<string>(hCurrentP ? [hCurrentP.id] : []);
  const aUsedPitchers = new Set<string>(aCurrentP ? [aCurrentP.id] : []);
  type PitchApp = { player: Player; outs: number; runs: number; isStarter: boolean; entryLead: number; eligibleHold: boolean };
  const hApps = new Map<string, PitchApp>();
  const aApps = new Map<string, PitchApp>();
  const ensureApp = (map: Map<string, PitchApp>, p: Player | undefined, isStarter: boolean, entryLead: number) => {
    if (!p) return;
    if (!map.has(p.id)) map.set(p.id, { player: p, outs: 0, runs: 0, isStarter, entryLead, eligibleHold: !isStarter && entryLead >= 1 && entryLead <= 3 });
  };
  ensureApp(hApps, hCurrentP, Boolean(hStarter && hCurrentP?.id === hStarter.id), 0);
  ensureApp(aApps, aCurrentP, Boolean(aStarter && aCurrentP?.id === aStarter.id), 0);

  let winCandidate: Player | null = null;
  let loseCandidate: Player | null = null;
  const onHomeRuns = (runs: number, scorerPitchers: Player[]) => {
    if (runs <= 0) return;
    const prevH = hScore;
    hScore += runs;
    for (const sp of scorerPitchers) {
      const app = aApps.get(sp.id);
      if (app) { app.runs += 1; app.eligibleHold = false; }
    }
    if (prevH <= aScore && hScore > aScore) {
      winCandidate = hCurrentP ?? null;
      loseCandidate = scorerPitchers[scorerPitchers.length - 1] ?? aCurrentP ?? null;
    } else if (prevH < aScore && hScore === aScore) {
      winCandidate = null;
      loseCandidate = null;
      if (aCurrentP) { const curApp = aApps.get(aCurrentP.id); if (curApp) curApp.eligibleHold = false; }
    }
  };
  const onAwayRuns = (runs: number, scorerPitchers: Player[]) => {
    if (runs <= 0) return;
    const prevA = aScore;
    aScore += runs;
    for (const sp of scorerPitchers) {
      const app = hApps.get(sp.id);
      if (app) { app.runs += 1; app.eligibleHold = false; }
    }
    if (prevA <= hScore && aScore > hScore) {
      winCandidate = aCurrentP ?? null;
      loseCandidate = scorerPitchers[scorerPitchers.length - 1] ?? hCurrentP ?? null;
    } else if (prevA < hScore && aScore === hScore) {
      winCandidate = null;
      loseCandidate = null;
      if (hCurrentP) { const curApp = hApps.get(hCurrentP.id); if (curApp) curApp.eligibleHold = false; }
    }
  };

  const getMaxPitches = (p: Player | undefined, isStart: boolean) => {
    const stam = p?.pitcher?.stamina ?? 55;
    return isStart ? 76 + stam * 0.42 : 24 + stam * 0.25;
  };
  const getPitchWear = (p: Player | undefined, count: number, isStart: boolean) => {
    const maxP = getMaxPitches(p, isStart);
    return count > maxP * 0.82 ? (count - maxP * 0.82) * 0.35 : 0;
  };

  const highlights: string[] = [];
  const awayInningRuns: number[] = [];
  const homeInningRuns: number[] = [];
  const capturePbp = Boolean(opts.capturePlayByPlay);
  const playByPlay: MatchPlayEvent[] = [];
  let homeHits = 0;
  let awayHits = 0;
  let homeErrors = 0;
  let awayErrors = 0;
  const pushPlay = (
    inning: number,
    half: 'top' | 'bot',
    outsAfter: number,
    basesAfter: [BaseRunner | null, BaseRunner | null, BaseRunner | null],
    batterName: string,
    pitcherName: string,
    result: MatchPlayEvent['result'],
    runsScored: number,
    text: string,
    excitementOverride?: MatchPlayEvent['excitement'],
  ) => {
    if (!capturePbp) return;
    let excitement: MatchPlayEvent['excitement'] = excitementOverride ?? 'normal';
    if (!excitementOverride) {
      if (result === 'HR') excitement = 'homerun';
      else if (runsScored > 0 && inning >= 7) excitement = 'clutch';
      else if (runsScored > 0 || result === '2B' || result === '3B' || result === 'GIDP' || result === 'SB' || result === 'ERR' || result === 'PITCH_CHANGE') {
        excitement = 'key';
      }
    }
    playByPlay.push({
      inning,
      half,
      outs: outsAfter,
      bases: [Boolean(basesAfter[0]), Boolean(basesAfter[1]), Boolean(basesAfter[2])],
      awayScore: aScore,
      homeScore: hScore,
      batterName,
      pitcherName,
      result,
      runsScored,
      text,
      excitement,
    });
  };
  let topBatter: { name: string; score: number; line: string } | null = null;
  const batHitsMap = new Map<string, { name: string; h: number; hr: number }>();
  const bumpBat = (b: Player, isHr: boolean) => {
    const prev = batHitsMap.get(b.id) ?? { name: b.name, h: 0, hr: 0 };
    prev.h += 1;
    if (isHr) prev.hr += 1;
    batHitsMap.set(b.id, prev);
    const sc = prev.h + prev.hr * 2;
    if (!topBatter || sc > topBatter.score) {
      topBatter = { name: prev.name, score: sc, line: `${prev.name} ${prev.h}안타${prev.hr > 0 ? ` ${prev.hr}홈런` : ''}` };
    }
  };

  if (hCurrentP && recordStats) {
    hCurrentP.stats.games += 1;
    hCurrentP.stats.gs += 1;
    hCurrentP.careerStats.games += 1;
    hCurrentP.careerStats.gs += 1;
  }
  if (aCurrentP && recordStats) {
    aCurrentP.stats.games += 1;
    aCurrentP.stats.gs += 1;
    aCurrentP.careerStats.games += 1;
    aCurrentP.careerStats.gs += 1;
  }
  if (recordStats) {
    for (const b of hLineup) { b.stats.games += 1; b.careerStats.games += 1; }
    for (const b of aLineup) { b.stats.games += 1; b.careerStats.games += 1; }
  }

  const maxInnings = opts.isPostseason ? 15 : 12;

  for (let inning = 1; inning <= maxInnings; inning++) {
    const inningStartAway = aScore;
    const inningStartHome = hScore;
    // Top half: away bats vs home pitcher
    let outs = 0;
    let bases: [BaseRunner | null, BaseRunner | null, BaseRunner | null] = [null, null, null];
    const hStarterDone =
      hCurrentP === hStarter &&
      ((inning >= 6 && (hCurrentOuts >= hHookOuts || hPitchCount >= getMaxPitches(hCurrentP, true))) ||
        (inning >= 4 && (hApps.get(hCurrentP?.id ?? '')?.runs ?? 0) >= 5));
    const hRelieverDone = hCurrentP !== hStarter && (hCurrentOuts >= (inning >= 9 ? 3 : 4) || hPitchCount >= getMaxPitches(hCurrentP, false));
    if (inning >= 9 && hScore > aScore && hScore - aScore <= 3 && hCloser && !hCloserUsed && !hUsedPitchers.has(hCloser.id)) {
      hCurrentP = hCloser;
      hCloserUsed = true;
      hCurrentOuts = 0;
      hPitchCount = 0;
      hUsedPitchers.add(hCurrentP.id);
      ensureApp(hApps, hCurrentP, false, hScore - aScore);
      if (recordStats) { hCurrentP.stats.games += 1; hCurrentP.careerStats.games += 1; }
      pushPlay(inning, 'top', outs, bases, '-', hCurrentP.name, 'PITCH_CHANGE', 0, `${home.branding.shortName} 마무리 ${hCurrentP.name} 등판!`, 'key');
    } else if (hStarterDone || hRelieverDone) {
      const nextP = pickBullpenPitcher(hRelievers, hCloser, hUsedPitchers, inning, hScore - aScore);
      if (nextP && !hUsedPitchers.has(nextP.id)) {
        hCurrentP = nextP;
        if (nextP.id === hCloser?.id) hCloserUsed = true;
        hCurrentOuts = 0;
        hPitchCount = 0;
        hUsedPitchers.add(nextP.id);
        ensureApp(hApps, nextP, false, hScore - aScore);
        if (recordStats) { nextP.stats.games += 1; nextP.careerStats.games += 1; }
        pushPlay(inning, 'top', outs, bases, '-', nextP.name, 'PITCH_CHANGE', 0, `${home.branding.shortName} 투수 교체 → ${nextP.name} 마운드에 오릅니다.`);
      }
    }
    while (outs < 3) {
      // Mid-inning relief if pitch count exceeded or shelled for 3+ runs in this inning
      const hLimit = getMaxPitches(hCurrentP, hCurrentP === hStarter);
      if (hPitchCount >= hLimit || (aScore - inningStartAway >= 3 && hCurrentOuts >= 1)) {
        const nextP = pickBullpenPitcher(hRelievers, hCloser, hUsedPitchers, inning, hScore - aScore);
        if (nextP && !hUsedPitchers.has(nextP.id)) {
          hCurrentP = nextP;
          if (nextP.id === hCloser?.id) hCloserUsed = true;
          hCurrentOuts = 0;
          hPitchCount = 0;
          hUsedPitchers.add(nextP.id);
          ensureApp(hApps, nextP, false, hScore - aScore);
          if (recordStats) { nextP.stats.games += 1; nextP.careerStats.games += 1; }
          pushPlay(inning, 'top', outs, bases, '-', nextP.name, 'PITCH_CHANGE', 0, `${home.branding.shortName}, 불펜 가동! ${nextP.name} 구원 등판.`);
        }
      }
      // Pre-PA Steal attempt
      if (outs < 2 && bases[0] && !bases[1] && hCurrentP) {
        const rSpd = bases[0].runner.batter?.speed ?? 55;
        const aggMod = aStrat.strategy.baserunning === 'aggressive' ? 0.055 : aStrat.strategy.baserunning === 'conservative' ? -0.02 : 0;
        const stealTry = clamp(0.03 + (rSpd - 58) * 0.002 + aggMod, 0.01, 0.14);
        if (Math.random() < stealTry) {
          const runnerName = bases[0].runner.name;
          const successProb = clamp(0.68 + (rSpd - hCatcherDef) * 0.004, 0.48, 0.86);
          if (Math.random() < successProb) {
            if (recordStats) { bases[0].runner.stats.sb += 1; bases[0].runner.careerStats.sb += 1; }
            bases[1] = bases[0];
            bases[0] = null;
            pushPlay(inning, 'top', outs, bases, runnerName, hCurrentP.name, 'SB', 0, `${runnerName}, 2루 도루 성공! 득점권 찬스!`);
          } else {
            if (recordStats) { bases[0].runner.stats.cs = (bases[0].runner.stats.cs ?? 0) + 1; bases[0].runner.careerStats.cs = (bases[0].runner.careerStats.cs ?? 0) + 1; }
            creditFielding(hLineup, 'CS', recordStats);
            bases[0] = null;
            outs += 1; hCurrentOuts += 1;
            const app = hApps.get(hCurrentP.id); if (app) app.outs += 1;
            if (recordStats) { hCurrentP.stats.ipOuts += 1; hCurrentP.careerStats.ipOuts += 1; }
            pushPlay(inning, 'top', outs, bases, runnerName, hCurrentP.name, 'CS', 0, `${runnerName} 도루 저지! 포수 정확한 송구로 아웃.`);
            if (outs >= 3) break;
          }
        }
      }

      tryPinchRunner(bases, aLineup, aBench, aUsedBench, inning, aScore - hScore, outs, aMgrStyle, aStrat.strategy, recordStats);
      const aSlotIdx = aIdx % aLineup.length;
      const baseBatter = aLineup[aSlotIdx];
      aIdx += 1;
      if (!baseBatter || !hCurrentP) break;
      const batter = tryPinchHitter(baseBatter, aSlotIdx, aLineup, aBench, aUsedBench, inning, aScore - hScore, bases, aMgrStyle, recordStats);
      const wear = getPitchWear(hCurrentP, hPitchCount, hCurrentP === hStarter);
      const out = resolvePlateAppearance(batter, hCurrentP, aStrat.strategy, hStrat.strategy, aHitB, hPitB, aStrat.synergy, hStrat.synergy, Boolean(opts.isPostseason), hDefAvg, wear, home.facilities.parkFactor ?? 'balanced');
      hPitchCount += out.pitches;
      if (recordStats) {
        batter.stats.pa += 1;
        batter.careerStats.pa += 1;
      }
      if (out.type === 'SO') {
        creditFielding(hLineup, 'SO', recordStats);
        outs += 1; hCurrentOuts += 1;
        const app = hApps.get(hCurrentP.id); if (app) app.outs += 1;
        if (recordStats) {
          batter.stats.ab += 1; batter.stats.so += 1; batter.careerStats.ab += 1; batter.careerStats.so += 1;
          hCurrentP.stats.ipOuts += 1; hCurrentP.stats.soPitched += 1; hCurrentP.careerStats.ipOuts += 1; hCurrentP.careerStats.soPitched += 1;
        }
        pushPlay(inning, 'top', outs, bases, batter.name, hCurrentP.name, 'SO', 0, `${hCurrentP.name}, ${batter.name} 상대로 헛스윙 삼진!`);
      } else if (out.type === 'OUT') {
        const bSpd = batter.batter?.speed ?? 55;
        // GIDP
        if (outs < 2 && bases[0] && Math.random() < clamp(0.11 + (hDefAvg - 55) * 0.002 - (bSpd - 55) * 0.0015, 0.05, 0.18)) {
          creditFielding(hLineup, 'GIDP', recordStats);
          bases[0] = null;
          outs += 2; hCurrentOuts += 2;
          const app = hApps.get(hCurrentP.id); if (app) app.outs += 2;
          if (recordStats) {
            batter.stats.ab += 1; batter.careerStats.ab += 1;
            hCurrentP.stats.ipOuts += 2; hCurrentP.careerStats.ipOuts += 2;
          }
          pushPlay(inning, 'top', outs, bases, batter.name, hCurrentP.name, 'GIDP', 0, `${batter.name} 내야 땅볼, 6-4-3 병살타로 이닝 급브레이크!`);
        } else if (outs < 2 && bases[2] && Math.random() < 0.26) {
          creditFielding(hLineup, 'OUT', recordStats);
          // Sacrifice Fly (no AB charged!)
          outs += 1; hCurrentOuts += 1;
          const app = hApps.get(hCurrentP.id); if (app) app.outs += 1;
          const sacRunner = bases[2];
          bases[2] = null;
          if (recordStats) {
            hCurrentP.stats.ipOuts += 1; hCurrentP.careerStats.ipOuts += 1;
            sacRunner.runner.stats.runs += 1; sacRunner.runner.careerStats.runs += 1;
            batter.stats.rbi += 1; batter.careerStats.rbi += 1;
            sacRunner.pitcher.stats.runsAllowed += 1; sacRunner.pitcher.careerStats.runsAllowed += 1;
            if (sacRunner.earned) { sacRunner.pitcher.stats.er += 1; sacRunner.pitcher.careerStats.er += 1; }
          }
          const prevLead = aScore - hScore;
          onAwayRuns(1, [sacRunner.pitcher]);
          const leadFlip = prevLead <= 0 && aScore > hScore;
          pushPlay(
            inning,
            'top',
            outs,
            bases,
            batter.name,
            hCurrentP.name,
            'SF',
            1,
            `${batter.name} 희생플라이! ${away.branding.shortName} 1점 추가 (${aScore}:${hScore})`,
            leadFlip || inning >= 7 ? 'clutch' : 'key',
          );
        } else {
          creditFielding(hLineup, 'OUT', recordStats);
          outs += 1; hCurrentOuts += 1;
          const app = hApps.get(hCurrentP.id); if (app) app.outs += 1;
          if (recordStats) {
            batter.stats.ab += 1; batter.careerStats.ab += 1;
            hCurrentP.stats.ipOuts += 1; hCurrentP.careerStats.ipOuts += 1;
          }
          if (aStrat.strategy.offense === 'smallball' && bases[1] && !bases[2] && outs < 3 && Math.random() < 0.22) {
            bases[2] = bases[1]; bases[1] = null;
            pushPlay(inning, 'top', outs, bases, batter.name, hCurrentP.name, 'OUT', 0, `${batter.name} 진루타 아웃! 주자 3루까지 이동.`);
          } else {
            pushPlay(inning, 'top', outs, bases, batter.name, hCurrentP.name, 'OUT', 0, `${batter.name} 범타 처리 (${outs}아웃).`);
          }
        }
      } else if (out.type === 'BB' || out.type === 'ERR') {
        if (out.type === 'ERR') {
          creditFielding(hLineup, 'ERR', recordStats);
          homeErrors += 1;
        }
        if (recordStats) {
          if (out.type === 'BB') {
            batter.stats.bb += 1; batter.careerStats.bb += 1;
            hCurrentP.stats.bbAllowed += 1; hCurrentP.careerStats.bbAllowed += 1;
          } else {
            batter.stats.ab += 1; batter.careerStats.ab += 1;
          }
        }
        const prevLead = aScore - hScore;
        const res = advanceBasesWithRunners(bases, out.type, batter, hCurrentP, recordStats);
        onAwayRuns(res.runs, res.scorerPitchers);
        const leadFlip = prevLead <= 0 && aScore > hScore;
        if (out.type === 'ERR') {
          pushPlay(inning, 'top', outs, bases, batter.name, hCurrentP.name, 'ERR', res.runs, `${home.branding.shortName} 수비 실책! ${batter.name} 출루${res.runs > 0 ? ` (${res.runs}득점)` : ''}.`, res.runs > 0 && (leadFlip || inning >= 7) ? 'clutch' : 'key');
        } else {
          pushPlay(inning, 'top', outs, bases, batter.name, hCurrentP.name, 'BB', res.runs, `${batter.name} 볼넷 출루${res.runs > 0 ? ` · 밀어내기 ${res.runs}득점!` : '.'}`, res.runs > 0 && (leadFlip || inning >= 7) ? 'clutch' : undefined);
        }
      } else {
        awayHits += 1;
        if (recordStats) {
          batter.stats.ab += 1; batter.stats.hits += 1; batter.careerStats.ab += 1; batter.careerStats.hits += 1;
          hCurrentP.stats.hitsAllowed += 1; hCurrentP.careerStats.hitsAllowed += 1;
          if (out.type === '2B') { batter.stats.doubles += 1; batter.careerStats.doubles += 1; }
          if (out.type === '3B') { batter.stats.triples += 1; batter.careerStats.triples += 1; }
          if (out.type === 'HR') {
            batter.stats.hr += 1; batter.careerStats.hr += 1;
            hCurrentP.stats.hrAllowed += 1; hCurrentP.careerStats.hrAllowed += 1;
          }
        }
        if (out.type === 'HR' && highlights.length < 4) {
          highlights.push(`${inning}회초 ${batter.name} 홈런! (${away.branding.shortName})`);
        }
        const prevLead = aScore - hScore;
        const res = advanceBasesWithRunners(bases, out.type, batter, hCurrentP, recordStats);
        onAwayRuns(res.runs, res.scorerPitchers);
        bumpBat(batter, out.type === 'HR');
        const leadFlip = prevLead <= 0 && aScore > hScore;
        const scoreTag = res.runs > 0 ? ` (${res.runs}득점 · ${aScore}:${hScore})` : '';
        const text =
          out.type === 'HR'
            ? `${batter.name} 담장 넘기는 ${res.runs >= 4 ? '만루' : res.runs >= 2 ? `${res.runs}점` : '솔로'} 홈런!!${scoreTag}`
            : out.type === '3B'
            ? `${batter.name} 외야 깊숙한 3루타!!${scoreTag}`
            : out.type === '2B'
            ? `${batter.name} 좌중간을 가르는 2루타!${scoreTag}`
            : `${batter.name} 깔끔한 안타!${scoreTag}`;
        pushPlay(
          inning,
          'top',
          outs,
          bases,
          batter.name,
          hCurrentP.name,
          out.type,
          res.runs,
          text,
          out.type === 'HR' ? 'homerun' : res.runs > 0 && (leadFlip || inning >= 7) ? 'clutch' : undefined,
        );
      }
    }

    // Bottom 9+ skip if home already leads
    if (inning >= 9 && hScore > aScore) {
      awayInningRuns.push(aScore - inningStartAway);
      homeInningRuns.push(0);
      break;
    }

    outs = 0;
    bases = [null, null, null];
    const aStarterDone =
      aCurrentP === aStarter &&
      ((inning >= 6 && (aCurrentOuts >= aHookOuts || aPitchCount >= getMaxPitches(aCurrentP, true))) ||
        (inning >= 4 && (aApps.get(aCurrentP?.id ?? '')?.runs ?? 0) >= 5));
    const aRelieverDone = aCurrentP !== aStarter && (aCurrentOuts >= (inning >= 9 ? 3 : 4) || aPitchCount >= getMaxPitches(aCurrentP, false));
    if (inning >= 9 && aScore > hScore && aScore - hScore <= 3 && aCloser && !aCloserUsed && !aUsedPitchers.has(aCloser.id)) {
      aCurrentP = aCloser;
      aCloserUsed = true;
      aCurrentOuts = 0;
      aPitchCount = 0;
      aUsedPitchers.add(aCurrentP.id);
      ensureApp(aApps, aCurrentP, false, aScore - hScore);
      if (recordStats) { aCurrentP.stats.games += 1; aCurrentP.careerStats.games += 1; }
      pushPlay(inning, 'bot', outs, bases, '-', aCurrentP.name, 'PITCH_CHANGE', 0, `${away.branding.shortName} 마무리 ${aCurrentP.name} 등판!`, 'key');
    } else if (aStarterDone || aRelieverDone) {
      const nextP = pickBullpenPitcher(aRelievers, aCloser, aUsedPitchers, inning, aScore - hScore);
      if (nextP && !aUsedPitchers.has(nextP.id)) {
        aCurrentP = nextP;
        if (nextP.id === aCloser?.id) aCloserUsed = true;
        aCurrentOuts = 0;
        aPitchCount = 0;
        aUsedPitchers.add(nextP.id);
        ensureApp(aApps, nextP, false, aScore - hScore);
        if (recordStats) { nextP.stats.games += 1; nextP.careerStats.games += 1; }
        pushPlay(inning, 'bot', outs, bases, '-', nextP.name, 'PITCH_CHANGE', 0, `${away.branding.shortName} 투수 교체 → ${nextP.name} 마운드에 오릅니다.`);
      }
    }
    while (outs < 3) {
      const aLimit = getMaxPitches(aCurrentP, aCurrentP === aStarter);
      if (aPitchCount >= aLimit || (hScore - inningStartHome >= 3 && aCurrentOuts >= 1)) {
        const nextP = pickBullpenPitcher(aRelievers, aCloser, aUsedPitchers, inning, aScore - hScore);
        if (nextP && !aUsedPitchers.has(nextP.id)) {
          aCurrentP = nextP;
          if (nextP.id === aCloser?.id) aCloserUsed = true;
          aCurrentOuts = 0;
          aPitchCount = 0;
          aUsedPitchers.add(nextP.id);
          ensureApp(aApps, nextP, false, aScore - hScore);
          if (recordStats) { nextP.stats.games += 1; nextP.careerStats.games += 1; }
          pushPlay(inning, 'bot', outs, bases, '-', nextP.name, 'PITCH_CHANGE', 0, `${away.branding.shortName}, 불펜 가동! ${nextP.name} 구원 등판.`);
        }
      }
      if (outs < 2 && bases[0] && !bases[1] && aCurrentP) {
        const rSpd = bases[0].runner.batter?.speed ?? 55;
        const aggMod = hStrat.strategy.baserunning === 'aggressive' ? 0.055 : hStrat.strategy.baserunning === 'conservative' ? -0.02 : 0;
        const stealTry = clamp(0.03 + (rSpd - 58) * 0.002 + aggMod, 0.01, 0.14);
        if (Math.random() < stealTry) {
          const runnerName = bases[0].runner.name;
          const successProb = clamp(0.68 + (rSpd - aCatcherDef) * 0.004, 0.48, 0.86);
          if (Math.random() < successProb) {
            if (recordStats) { bases[0].runner.stats.sb += 1; bases[0].runner.careerStats.sb += 1; }
            bases[1] = bases[0];
            bases[0] = null;
            pushPlay(inning, 'bot', outs, bases, runnerName, aCurrentP.name, 'SB', 0, `${runnerName}, 2루 도루 성공! 득점권 찬스!`);
          } else {
            if (recordStats) { bases[0].runner.stats.cs = (bases[0].runner.stats.cs ?? 0) + 1; bases[0].runner.careerStats.cs = (bases[0].runner.careerStats.cs ?? 0) + 1; }
            creditFielding(aLineup, 'CS', recordStats);
            bases[0] = null;
            outs += 1; aCurrentOuts += 1;
            const app = aApps.get(aCurrentP.id); if (app) app.outs += 1;
            if (recordStats) { aCurrentP.stats.ipOuts += 1; aCurrentP.careerStats.ipOuts += 1; }
            pushPlay(inning, 'bot', outs, bases, runnerName, aCurrentP.name, 'CS', 0, `${runnerName} 도루 저지! 포수 정확한 송구로 아웃.`);
            if (outs >= 3) break;
          }
        }
      }

      tryPinchRunner(bases, hLineup, hBench, hUsedBench, inning, hScore - aScore, outs, hMgrStyle, hStrat.strategy, recordStats);
      const hSlotIdx = hIdx % hLineup.length;
      const baseBatter = hLineup[hSlotIdx];
      hIdx += 1;
      if (!baseBatter || !aCurrentP) break;
      const batter = tryPinchHitter(baseBatter, hSlotIdx, hLineup, hBench, hUsedBench, inning, hScore - aScore, bases, hMgrStyle, recordStats);
      const wear = getPitchWear(aCurrentP, aPitchCount, aCurrentP === aStarter);
      const out = resolvePlateAppearance(batter, aCurrentP, hStrat.strategy, aStrat.strategy, hHitB, aPitB, hStrat.synergy, aStrat.synergy, Boolean(opts.isPostseason), aDefAvg, wear, home.facilities.parkFactor ?? 'balanced');
      aPitchCount += out.pitches;
      if (recordStats) {
        batter.stats.pa += 1;
        batter.careerStats.pa += 1;
      }
      if (out.type === 'SO') {
        creditFielding(aLineup, 'SO', recordStats);
        outs += 1; aCurrentOuts += 1;
        const app = aApps.get(aCurrentP.id); if (app) app.outs += 1;
        if (recordStats) {
          batter.stats.ab += 1; batter.stats.so += 1; batter.careerStats.ab += 1; batter.careerStats.so += 1;
          aCurrentP.stats.ipOuts += 1; aCurrentP.stats.soPitched += 1; aCurrentP.careerStats.ipOuts += 1; aCurrentP.careerStats.soPitched += 1;
        }
        pushPlay(inning, 'bot', outs, bases, batter.name, aCurrentP.name, 'SO', 0, `${aCurrentP.name}, ${batter.name} 상대로 헛스윙 삼진!`);
      } else if (out.type === 'OUT') {
        const bSpd = batter.batter?.speed ?? 55;
        if (outs < 2 && bases[0] && Math.random() < clamp(0.11 + (aDefAvg - 55) * 0.002 - (bSpd - 55) * 0.0015, 0.05, 0.18)) {
          creditFielding(aLineup, 'GIDP', recordStats);
          bases[0] = null;
          outs += 2; aCurrentOuts += 2;
          const app = aApps.get(aCurrentP.id); if (app) app.outs += 2;
          if (recordStats) {
            batter.stats.ab += 1; batter.careerStats.ab += 1;
            aCurrentP.stats.ipOuts += 2; aCurrentP.careerStats.ipOuts += 2;
          }
          pushPlay(inning, 'bot', outs, bases, batter.name, aCurrentP.name, 'GIDP', 0, `${batter.name} 내야 땅볼, 6-4-3 병살타로 찬스 무산!`);
        } else if (outs < 2 && bases[2] && Math.random() < 0.26) {
          creditFielding(aLineup, 'OUT', recordStats);
          outs += 1; aCurrentOuts += 1;
          const app = aApps.get(aCurrentP.id); if (app) app.outs += 1;
          const sacRunner = bases[2];
          bases[2] = null;
          if (recordStats) {
            aCurrentP.stats.ipOuts += 1; aCurrentP.careerStats.ipOuts += 1;
            sacRunner.runner.stats.runs += 1; sacRunner.runner.careerStats.runs += 1;
            batter.stats.rbi += 1; batter.careerStats.rbi += 1;
            sacRunner.pitcher.stats.runsAllowed += 1; sacRunner.pitcher.careerStats.runsAllowed += 1;
            if (sacRunner.earned) { sacRunner.pitcher.stats.er += 1; sacRunner.pitcher.careerStats.er += 1; }
          }
          const prevLead = hScore - aScore;
          onHomeRuns(1, [sacRunner.pitcher]);
          const walkoff = inning >= 9 && hScore > aScore;
          const leadFlip = prevLead <= 0 && hScore > aScore;
          pushPlay(
            inning,
            'bot',
            outs,
            bases,
            batter.name,
            aCurrentP.name,
            'SF',
            1,
            walkoff
              ? `${batter.name} 끝내기 희생플라이!! ${home.branding.shortName} 승리!`
              : `${batter.name} 희생플라이! ${home.branding.shortName} 1점 추가 (${aScore}:${hScore})`,
            walkoff ? 'walkoff' : leadFlip || inning >= 7 ? 'clutch' : 'key',
          );
        } else {
          creditFielding(aLineup, 'OUT', recordStats);
          outs += 1; aCurrentOuts += 1;
          const app = aApps.get(aCurrentP.id); if (app) app.outs += 1;
          if (recordStats) {
            batter.stats.ab += 1; batter.careerStats.ab += 1;
            aCurrentP.stats.ipOuts += 1; aCurrentP.careerStats.ipOuts += 1;
          }
          if (hStrat.strategy.offense === 'smallball' && bases[1] && !bases[2] && outs < 3 && Math.random() < 0.22) {
            bases[2] = bases[1]; bases[1] = null;
            pushPlay(inning, 'bot', outs, bases, batter.name, aCurrentP.name, 'OUT', 0, `${batter.name} 진루타 아웃! 주자 3루까지 이동.`);
          } else {
            pushPlay(inning, 'bot', outs, bases, batter.name, aCurrentP.name, 'OUT', 0, `${batter.name} 범타 처리 (${outs}아웃).`);
          }
        }
      } else if (out.type === 'BB' || out.type === 'ERR') {
        if (out.type === 'ERR') {
          creditFielding(aLineup, 'ERR', recordStats);
          awayErrors += 1;
        }
        if (recordStats) {
          if (out.type === 'BB') {
            batter.stats.bb += 1; batter.careerStats.bb += 1;
            aCurrentP.stats.bbAllowed += 1; aCurrentP.careerStats.bbAllowed += 1;
          } else {
            batter.stats.ab += 1; batter.careerStats.ab += 1;
          }
        }
        const prevLead = hScore - aScore;
        const res = advanceBasesWithRunners(bases, out.type, batter, aCurrentP, recordStats);
        onHomeRuns(res.runs, res.scorerPitchers);
        const walkoff = inning >= 9 && hScore > aScore;
        const leadFlip = prevLead <= 0 && hScore > aScore;
        if (out.type === 'ERR') {
          pushPlay(
            inning,
            'bot',
            outs,
            bases,
            batter.name,
            aCurrentP.name,
            'ERR',
            res.runs,
            walkoff
              ? `치명적 실책!! ${home.branding.shortName} 끝내기 승리!`
              : `${away.branding.shortName} 수비 실책! ${batter.name} 출루${res.runs > 0 ? ` (${res.runs}득점)` : ''}.`,
            walkoff ? 'walkoff' : res.runs > 0 && (leadFlip || inning >= 7) ? 'clutch' : 'key',
          );
        } else {
          pushPlay(
            inning,
            'bot',
            outs,
            bases,
            batter.name,
            aCurrentP.name,
            'BB',
            res.runs,
            walkoff
              ? `${batter.name} 끝내기 밀어내기 볼넷!!`
              : `${batter.name} 볼넷 출루${res.runs > 0 ? ` · 밀어내기 ${res.runs}득점!` : '.'}`,
            walkoff ? 'walkoff' : res.runs > 0 && (leadFlip || inning >= 7) ? 'clutch' : undefined,
          );
        }
      } else {
        homeHits += 1;
        if (recordStats) {
          batter.stats.ab += 1; batter.stats.hits += 1; batter.careerStats.ab += 1; batter.careerStats.hits += 1;
          aCurrentP.stats.hitsAllowed += 1; aCurrentP.careerStats.hitsAllowed += 1;
          if (out.type === '2B') { batter.stats.doubles += 1; batter.careerStats.doubles += 1; }
          if (out.type === '3B') { batter.stats.triples += 1; batter.careerStats.triples += 1; }
          if (out.type === 'HR') {
            batter.stats.hr += 1; batter.careerStats.hr += 1;
            aCurrentP.stats.hrAllowed += 1; aCurrentP.careerStats.hrAllowed += 1;
          }
        }
        if (out.type === 'HR' && highlights.length < 4) {
          highlights.push(`${inning}회말 ${batter.name} 홈런! (${home.branding.shortName})`);
        }
        const prevLead = hScore - aScore;
        const res = advanceBasesWithRunners(bases, out.type, batter, aCurrentP, recordStats);
        onHomeRuns(res.runs, res.scorerPitchers);
        bumpBat(batter, out.type === 'HR');
        const walkoff = inning >= 9 && hScore > aScore;
        const leadFlip = prevLead <= 0 && hScore > aScore;
        const scoreTag = res.runs > 0 ? ` (${res.runs}득점 · ${aScore}:${hScore})` : '';
        const text = walkoff
          ? out.type === 'HR'
            ? `${batter.name} 끝내기 ${res.runs >= 4 ? '만루' : res.runs >= 2 ? `${res.runs}점` : '솔로'} 홈런!! 열광의 도가니!`
            : `${batter.name} 끝내기 적시타!! ${home.branding.shortName} 극적인 승리!`
          : out.type === 'HR'
          ? `${batter.name} 담장 넘기는 ${res.runs >= 4 ? '만루' : res.runs >= 2 ? `${res.runs}점` : '솔로'} 홈런!!${scoreTag}`
          : out.type === '3B'
          ? `${batter.name} 외야 깊숙한 3루타!!${scoreTag}`
          : out.type === '2B'
          ? `${batter.name} 좌중간을 가르는 2루타!${scoreTag}`
          : `${batter.name} 깔끔한 안타!${scoreTag}`;
        pushPlay(
          inning,
          'bot',
          outs,
          bases,
          batter.name,
          aCurrentP.name,
          out.type,
          res.runs,
          text,
          walkoff ? 'walkoff' : out.type === 'HR' ? 'homerun' : res.runs > 0 && (leadFlip || inning >= 7) ? 'clutch' : undefined,
        );
      }
      if (inning >= 9 && hScore > aScore) {
        if (highlights.length < 4) highlights.push(`${inning}회말 ${home.branding.shortName} 끝내기 승리!`);
        break;
      }
    }
    awayInningRuns.push(aScore - inningStartAway);
    homeInningRuns.push(hScore - inningStartHome);
    if (inning >= 9 && hScore !== aScore) break;
  }

  // Record W/L/D/SV/HLD & fatigue using official baseball pitcher-of-record rules
  const resolveWinAndSave = (
    apps: Map<string, PitchApp>,
    starter: Player | null,
    lastPitcher: Player | undefined,
    cand: Player | null,
    leadMargin: number,
    mutateStats: boolean,
  ): { winner?: Player; saver?: Player } => {
    let winner = cand;
    if (winner && starter && winner.id === starter.id && (apps.get(starter.id)?.outs ?? 0) < 15) {
      const relApps = [...apps.values()].filter((a) => !a.isStarter && a.outs > 0);
      if (relApps.length > 0) {
        relApps.sort((a, b) => a.runs - b.runs || b.outs - a.outs);
        winner = relApps[0].player;
      }
    }
    if (winner && mutateStats) {
      winner.stats.wins += 1;
      winner.careerStats.wins += 1;
    }
    let savedId: string | undefined;
    let saver: Player | undefined;
    if (lastPitcher && (!winner || lastPitcher.id !== winner.id)) {
      const lastApp = apps.get(lastPitcher.id);
      if (lastApp && ((lastApp.entryLead >= 1 && lastApp.entryLead <= 3) || leadMargin <= 3 || lastApp.outs >= 9)) {
        if (mutateStats) {
          lastPitcher.stats.saves += 1;
          lastPitcher.careerStats.saves += 1;
        }
        savedId = lastPitcher.id;
        saver = lastPitcher;
      }
    }
    if (mutateStats) {
      for (const app of apps.values()) {
        if (
          app.eligibleHold &&
          app.outs >= 1 &&
          app.player.id !== winner?.id &&
          app.player.id !== savedId &&
          app.player.id !== lastPitcher?.id
        ) {
          app.player.stats.holds = (app.player.stats.holds ?? 0) + 1;
          app.player.careerStats.holds = (app.player.careerStats.holds ?? 0) + 1;
        }
      }
    }
    return { winner: winner ?? undefined, saver };
  };

  let winningPitcherName: string | undefined;
  let losingPitcherName: string | undefined;
  let savePitcherName: string | undefined;

  if (hScore > aScore) {
    const res = resolveWinAndSave(hApps, hStarter, hCurrentP, winCandidate, hScore - aScore, !opts.isPostseason);
    const loser = loseCandidate ?? aCurrentP;
    winningPitcherName = res.winner?.name;
    losingPitcherName = loser?.name;
    savePitcherName = res.saver?.name;
  } else if (aScore > hScore) {
    const res = resolveWinAndSave(aApps, aStarter, aCurrentP, winCandidate, aScore - hScore, !opts.isPostseason);
    const loser = loseCandidate ?? hCurrentP;
    winningPitcherName = res.winner?.name;
    losingPitcherName = loser?.name;
    savePitcherName = res.saver?.name;
  }

  if (!opts.isPostseason) {
    home.record.runsScored += hScore;
    home.record.runsAllowed += aScore;
    away.record.runsScored += aScore;
    away.record.runsAllowed += hScore;

    const homeRegFan = REGIONS.find((r) => r.id === home.regionId) ?? REGIONS[0];
    const awayRegFan = REGIONS.find((r) => r.id === away.regionId) ?? REGIONS[0];
    if (home.fanInterest === undefined) home.fanInterest = Math.round(clamp(homeRegFan.baseballInterest * 52, 28, 82));
    if (away.fanInterest === undefined) away.fanInterest = Math.round(clamp(awayRegFan.baseballInterest * 52, 28, 82));

    if (hScore > aScore) {
      home.record.wins += 1; away.record.losses += 1;
      home.record.streak = home.record.streak >= 0 ? home.record.streak + 1 : 1;
      away.record.streak = away.record.streak <= 0 ? away.record.streak - 1 : -1;
      home.record.last10 = [...home.record.last10, 'W' as const].slice(-10);
      away.record.last10 = [...away.record.last10, 'L' as const].slice(-10);
      const loser = loseCandidate ?? aCurrentP;
      if (loser) { loser.stats.losses += 1; loser.careerStats.losses += 1; }
      adjustFanLoyalty(home, homeRegFan, (opts.isDerby ? 0.34 : 0.16) + (home.record.streak >= 4 ? 0.12 : 0));
      home.fanInterest = clamp(home.fanInterest + (opts.isDerby ? 2.6 : 1.2) * homeRegFan.fanVolatility, 15, 100);
      const loseMult = away.record.streak <= -5 ? 1.85 : away.record.streak <= -3 ? 1.4 : 1.0;
      adjustFanLoyalty(away, awayRegFan, -(opts.isDerby ? 0.42 : 0.22) * loseMult);
      away.fanInterest = clamp(away.fanInterest - (opts.isDerby ? 2.9 : 1.45) * awayRegFan.fanVolatility * (away.record.streak <= -3 ? 1.25 : 1.0), 15, 100);
    } else if (aScore > hScore) {
      away.record.wins += 1; home.record.losses += 1;
      away.record.streak = away.record.streak >= 0 ? away.record.streak + 1 : 1;
      home.record.streak = home.record.streak <= 0 ? home.record.streak - 1 : -1;
      away.record.last10 = [...away.record.last10, 'W' as const].slice(-10);
      home.record.last10 = [...home.record.last10, 'L' as const].slice(-10);
      const loser = loseCandidate ?? hCurrentP;
      if (loser) { loser.stats.losses += 1; loser.careerStats.losses += 1; }
      adjustFanLoyalty(away, awayRegFan, (opts.isDerby ? 0.34 : 0.16) + (away.record.streak >= 4 ? 0.12 : 0));
      away.fanInterest = clamp(away.fanInterest + (opts.isDerby ? 2.6 : 1.2) * awayRegFan.fanVolatility, 15, 100);
      const loseMult = home.record.streak <= -5 ? 1.85 : home.record.streak <= -3 ? 1.4 : 1.0;
      adjustFanLoyalty(home, homeRegFan, -(opts.isDerby ? 0.42 : 0.22) * loseMult);
      home.fanInterest = clamp(home.fanInterest - (opts.isDerby ? 2.9 : 1.45) * homeRegFan.fanVolatility * (home.record.streak <= -3 ? 1.25 : 1.0), 15, 100);
    } else {
      home.record.draws += 1; away.record.draws += 1;
      home.record.last10 = [...home.record.last10, 'D' as const].slice(-10);
      away.record.last10 = [...away.record.last10, 'D' as const].slice(-10);
    }
    // Gentle mean reversion on short-term regional interest
    const homeTargetInt = clamp(homeRegFan.baseballInterest * 50 + (home.fanLoyalty - 50) * 0.45, 25, 92);
    const awayTargetInt = clamp(awayRegFan.baseballInterest * 50 + (away.fanLoyalty - 50) * 0.45, 25, 92);
    home.fanInterest = clamp(home.fanInterest + (homeTargetInt - home.fanInterest) * 0.03, 15, 100);
    away.fanInterest = clamp(away.fanInterest + (awayTargetInt - away.fanInterest) * 0.03, 15, 100);

    // Apply fatigue & injury risk (including bullpen appearance fatigue!)
    const BATTER_INJURIES = ['햄스트링 염좌', '발목 염좌', '허리 근육통', '손목 타박상', '내복사근 통증', '어깨 결림'];
    const PITCHER_INJURIES = ['어깨 피로', '팔꿈치 통증', '손가락 물집', '허리 근육통', '전완근 염좌', '무릎 통증'];
    const applyWear = (team: Team, line: Player[], sp: Player | null, apps: Map<string, PitchApp>, isAway: boolean) => {
      const medCoach = team.coaches.find((c) => c.role === 'medical');
      const medRating = medCoach?.rating ?? 55;
      const preventiveMult = medCoach?.style === 'preventive' ? 0.8 : 1.0;
      const medFactor = (medCoach ? getMedicalInjuryFactor(medRating) : 1.12) * preventiveMult;
      const trainingReduction = (1 - (team.facilities.trainingLevel - 1) * 0.1) * medFactor;
      const travelLv = team.facilities.travelLevel ?? 0;
      const travelMult = travelLv >= 2 ? (isAway ? 0.65 : 0.88) : travelLv === 1 ? (isAway ? 0.82 : 0.94) : 1.0;
      const campInjuryMult = team.springCampTier === 'arizona' ? 0.8 : team.springCampTier === 'okinawa' ? 0.9 : 1.0;
      const fatigueFactor = trainingReduction * travelMult;
      const injuryFactor = trainingReduction * travelMult * campInjuryMult;
      const injFreqOpt = opts.options?.injuryFrequency ?? 'normal';
      const injFreqMult = injFreqOpt === 'off' ? 0 : injFreqOpt === 'low' ? 0.5 : injFreqOpt === 'high' ? 1.65 : 1.0;
      const injSevOpt = opts.options?.injurySeverity ?? 'normal';
      const injSevMult = injSevOpt === 'mild' ? 0.6 : injSevOpt === 'severe' ? 1.5 : 1.0;
      const allOutBullpenMult = team.isUser && userTactic === 'allOut' ? 1.18 : 1.0;
      for (const b of line) {
        if (!b.isPitcher && b.position !== 'DH') {
          const pos = b.position as BatterPosition;
          b.posInnings = b.posInnings ?? {};
          b.posInnings[pos] = (b.posInnings[pos] ?? 0) + 9;
          const primList = b.primaryPositions ?? (b.primaryPosition ? [b.primaryPosition] : []);
          if (!primList.includes(pos) && (b.posInnings[pos] ?? 0) >= 500) {
            b.primaryPositions = [...primList, pos];
            b.secondaryPositions = (b.secondaryPositions ?? []).filter((s) => s !== pos);
          }
        }
        b.fatigue = clamp(b.fatigue + rand(1.1, 2.0) * fatigueFactor, 0, 100);
        if (injFreqMult > 0 && b.injuryDays === 0 && Math.random() < (0.0014 + (b.fatigue > 80 ? 0.004 : 0)) * injuryFactor * injFreqMult) {
          b.injuryDays = Math.max(2, Math.round(randInt(4, 16) * injuryFactor * injSevMult));
          b.injuryType = BATTER_INJURIES[randInt(0, BATTER_INJURIES.length - 1)];
        }
      }
      if (sp) {
        sp.fatigue = clamp(sp.fatigue + 18 * fatigueFactor, 0, 100);
        if (injFreqMult > 0 && sp.injuryDays === 0 && Math.random() < (0.003 + (sp.fatigue > 85 ? 0.008 : 0)) * injuryFactor * injFreqMult) {
          sp.injuryDays = Math.max(3, Math.round(randInt(7, 24) * injuryFactor * injSevMult));
          sp.injuryType = PITCHER_INJURIES[randInt(0, PITCHER_INJURIES.length - 1)];
        }
      }
      for (const app of apps.values()) {
        if (!app.isStarter && app.outs > 0) {
          app.player.fatigue = clamp(app.player.fatigue + Math.max(6, app.outs * 2.5) * fatigueFactor * allOutBullpenMult, 0, 100);
        }
      }
    };
    applyWear(home, hLineup, hStarter, hApps, false);
    applyWear(away, aLineup, aStarter, aApps, true);
  }

  // Calculate attendance & ticket/goods revenue for home team (includes Team Fame + Local Hometown + Heritage/Landmark Bonus!)
  const homeRegion = REGIONS.find((r) => r.id === home.regionId) ?? REGIONS[0];
  const capacity = getStadiumCapacity(home.facilities);
  const derbyBoost = opts.isDerby ? 1.2 : 1.0;
  const winBoost = home.record.wins + home.record.losses > 10 ? 0.8 + (home.record.wins / (home.record.wins + home.record.losses)) * 0.55 : 1.0;
  const fameAvg = getTeamFame(home, players);
  const fameBoost = 0.86 + (fameAvg / 100) * 0.34;
  const localCount = players.filter(
    (p) => p.teamId === home.id && p.rosterLevel === 1 && isSameProvince(p, home.regionId),
  ).length;
  const localBoost = 1 + Math.min(0.14, localCount * 0.02);
  const retiredBoost = 1 + Math.min(0.12, (home.retiredNumbers?.length ?? 0) * 0.015);
  const heritageBoost = 1 + (home.facilities.museumLevel ?? 0) * 0.03 + (home.facilities.statuesCount ?? 0) * 0.015;
  const landmarkBoost = 1 + (home.facilities.landmarkStage ?? 0) * 0.04;
  const sizeDrag = capacity > 22000 ? 1 / (1 + Math.pow((capacity - 22000) / 48000, 1.15) * 0.55) : 1.0;
  const homeFanInt = home.fanInterest ?? Math.round(clamp(homeRegion.baseballInterest * 50, 25, 85));
  const fanDrive = (home.fanLoyalty * 0.55 + homeFanInt * 0.45) / 100;
  const fillRate = clamp(
    (0.24 + fanDrive * 0.44 + (home.facilities.amenitiesLevel - 1) * 0.04) *
      homeRegion.marketScore *
      (0.75 + homeRegion.baseballInterest * 0.25) *
      0.68 *
      sizeDrag *
      derbyBoost *
      winBoost *
      fameBoost *
      localBoost *
      retiredBoost *
      heritageBoost *
      landmarkBoost *
      getOwnCorpModifiers(home).attendMult,
    0.18,
    0.98,
  );
  const attendance = Math.round(capacity * fillRate);
  if (!opts.isPostseason) {
    const corpMod = getOwnCorpModifiers(home);
    const revMult = home.isUser ? diffMod.revMult : 1.0;
    const ticketPrice = 0.000074 + (home.facilities.amenitiesLevel - 1) * 0.000012 + (home.facilities.superDome ? 0.000015 : 0);
    home.finances.totalAttendance += attendance;
    home.finances.ticketIncome += attendance * ticketPrice * revMult;
    home.finances.goodsIncome +=
      attendance * (0.000018 + (home.fanLoyalty / 100) * 0.000018 + (fameAvg / 100) * 0.000012) * heritageBoost * corpMod.goodsBizMult * revMult;
    // Business upgrades revenue (scales with attendance, fan loyalty, winBoost, fame, own corp)
    const biz = home.businessUpgrades;
    if (biz) {
      const bizRev =
        (attendance * (biz.goodsShop * 0.0000085 * (home.fanLoyalty / 100)) +
          attendance * (biz.foodCourt * 0.0000105) +
          attendance * (biz.vipLounge * 0.000012 * winBoost) +
          biz.ottChannel * 0.026 * (fanDrive / 0.65) * (fameAvg / 50)) *
        corpMod.goodsBizMult *
        revMult;
      home.finances.businessIncome = (home.finances.businessIncome ?? 0) + bizRev;
    }
  }

  return {
    day: opts.day,
    homeId: home.id,
    awayId: away.id,
    homeScore: hScore,
    awayScore: aScore,
    attendance,
    highlights: highlights.length > 0 ? highlights : [`${home.branding.shortName} ${hScore} : ${aScore} ${away.branding.shortName}`],
    isPostseason: opts.isPostseason,
    seriesLabel: opts.seriesLabel,
    inningScores: { away: awayInningRuns, home: homeInningRuns },
    topPerformer: topBatter ? topBatter.line : undefined,
    homeHits,
    awayHits,
    homeErrors,
    awayErrors,
    homeStarter: hStarter?.name,
    awayStarter: aStarter?.name,
    winningPitcher: winningPitcherName,
    losingPitcher: losingPitcherName,
    savePitcher: savePitcherName,
    isDerby: opts.isDerby,
    tacticUsed: opts.userTacticOverride,
    ...(capturePbp ? { playByPlay } : {}),
  };
}

export function getAiRosterRecommendations(
  state: GameState,
  teamId: string,
): {
  firstCount: number;
  demotions: { player: Player; reason: string }[];
  callups: { player: Player; reason: string }[];
} {
  const tp = state.players.filter((p) => p.teamId === teamId);
  const first = tp.filter((p) => p.rosterLevel === 1);
  const second = tp.filter((p) => p.rosterLevel === 2);
  const demotions: { player: Player; reason: string }[] = [];
  const callups: { player: Player; reason: string }[] = [];

  for (const p of first) {
    if (p.injuryDays > 0) demotions.push({ player: p, reason: `부상(${p.injuryDays}일)` });
    else if (p.fatigue >= 80) demotions.push({ player: p, reason: `고피로(${Math.round(p.fatigue)}%)` });
  }
  const excess = Math.max(0, first.length - demotions.length - 28);
  if (excess > 0) {
    const rest = first
      .filter((p) => !demotions.some((d) => d.player.id === p.id))
      .sort((a, b) => a.overall - b.overall);
    for (const p of rest.slice(0, excess)) {
      demotions.push({ player: p, reason: `엔트리 초과(OVR ${p.overall})` });
    }
  }

  const slotsAfterDemote = Math.max(0, 28 - (first.length - demotions.length));
  const healthySecond = second
    .filter((p) => p.injuryDays === 0)
    .sort((a, b) => {
      const aFarmBonus = a.farmStats && a.farmStats.games >= 5 ? 2.5 : 0;
      const bFarmBonus = b.farmStats && b.farmStats.games >= 5 ? 2.5 : 0;
      return (b.overall + bFarmBonus) - (a.overall + aFarmBonus);
    });
  for (const p of healthySecond.slice(0, Math.max(2, slotsAfterDemote))) {
    const reason = p.farmStats && p.farmStats.games >= 5 ? `2군 호조·OVR ${p.overall}` : `2군 최상위 OVR ${p.overall}`;
    callups.push({ player: p, reason });
  }

  return {
    firstCount: first.length,
    demotions: demotions.slice(0, 6),
    callups: callups.slice(0, 5),
  };
}

export function applyAiRosterAutoFix(state: GameState, teamId: string): { demoted: number; calledUp: number } {
  const tp = state.players.filter((p) => p.teamId === teamId);
  const team = state.teams.find((t) => t.id === teamId);
  let demoted = 0;
  let calledUp = 0;

  for (const p of tp) {
    if (p.rosterLevel === 1 && (p.injuryDays > 0 || p.fatigue >= 80)) {
      p.rosterLevel = 2;
      demoted += 1;
    }
  }
  while (tp.filter((p) => p.rosterLevel === 1).length > 28) {
    const first = tp.filter((p) => p.rosterLevel === 1);
    const batCount = first.filter((p) => !p.isPitcher).length;
    const pitCount = first.filter((p) => p.isPitcher).length;
    const dropBat = batCount > 15 || pitCount <= 12;
    const pool = first.filter((p) => (dropBat ? !p.isPitcher : p.isPitcher)).sort((a, b) => a.overall - b.overall);
    const victim = pool[0] ?? first.sort((a, b) => a.overall - b.overall)[0];
    if (!victim) break;
    victim.rosterLevel = 2;
    demoted += 1;
  }
  while (tp.filter((p) => p.rosterLevel === 1).length < 28) {
    const first = tp.filter((p) => p.rosterLevel === 1);
    const batCount = first.filter((p) => !p.isPitcher).length;
    const needBat = batCount < 15;
    const cands = tp
      .filter((p) => p.rosterLevel === 2 && p.injuryDays === 0 && (needBat ? !p.isPitcher : p.isPitcher))
      .sort((a, b) => b.overall - a.overall);
    const fallback = tp.filter((p) => p.rosterLevel === 2 && p.injuryDays === 0).sort((a, b) => b.overall - a.overall);
    const pickP = cands[0] ?? fallback[0];
    if (!pickP) break;
    pickP.rosterLevel = 1;
    calledUp += 1;
  }
  if (team) {
    if (team.isUser) preserveAndPatchLineupAndRotation(team, state.players);
    else autoSetLineupAndRotation(team, state.players);
  }
  return { demoted, calledUp };
}

export function recoverTeams(teams: Team[], players: Player[]): void {
  const byTeam = new Map<string, Team>();
  for (const t of teams) byTeam.set(t.id, t);
  for (const p of players) {
    if (!p.teamId) continue;
    const t = byTeam.get(p.teamId);
    const travelLv = t?.facilities.travelLevel ?? 0;
    const travelRec = travelLv >= 2 ? 1.8 : travelLv === 1 ? 0.8 : 0;
    const recBoost = (t ? (t.facilities.trainingLevel - 1) * 1.4 : 0) + travelRec;
    const medCoach = t?.coaches.find((c) => c.role === 'medical');
    const medRating = medCoach?.rating ?? 55;
    if (p.injuryDays > 0) {
      const futuresLv = p.rosterLevel === 2 ? (t?.facilities.futuresComplexLevel ?? 0) : 0;
      const rehabChance = (medCoach ? getMedicalRehabChance(medRating, medCoach.style) : 0) + futuresLv * 0.15;
      const extraHeal = Math.random() < rehabChance ? 1 : 0;
      p.injuryDays = Math.max(0, p.injuryDays - 1 - extraHeal);
      if (p.injuryDays === 0) {
        p.injuryType = undefined;
        p.emergencyRehabUsed = false;
      }
    }
    if (p.fatigue > 0) {
      p.fatigue = Math.max(0, p.fatigue - (p.isPitcher ? 7.5 : 2.8) - recBoost);
    }
    // Gentle daily condition fluctuation
    const curCond = p.condition ?? 70;
    p.condition = clamp(Math.round(curCond + rand(-3.5, 3.5) + (p.fatigue > 70 ? -1.5 : 0.3)), 30, 99);
    // Morale drifts gently toward team streak/chemistry (덕장 감독 보너스)
    if (t) {
      const mgrStyle = t.coaches.find((c) => c.role === 'manager')?.style;
      const moraleRate = mgrStyle === 'playersManager' ? 0.045 : 0.03;
      const targetMorale = clamp(t.chemistry + t.record.streak * 2.5 + (mgrStyle === 'playersManager' ? 4 : 0), 35, 95);
      p.morale = clamp(p.morale + (targetMorale - p.morale) * moraleRate, 25, 99);
    }
  }
}

export function simulateDays(state: GameState, numDays: number): GameState {
  if (state.phase !== 'regular') return state;
  const maxDay = Math.max(...state.schedule.map((g) => g.day));
  const endDay = Math.min(maxDay, state.day + numDays - 1);
  const newLogs: GameLogSummary[] = [];

  for (let d = state.day; d <= endDay; d++) {
    const todays = state.schedule.filter((g) => g.day === d && !g.played);
    for (const g of todays) {
      const home = state.teams.find((t) => t.id === g.homeId)!;
      const away = state.teams.find((t) => t.id === g.awayId)!;
      const log = simulateMatch(home, away, state.players, { day: d, isDerby: g.isDerby, options: state.options });
      g.played = true;
      g.homeScore = log.homeScore;
      g.awayScore = log.awayScore;
      if (home.isUser || away.isUser) {
        newLogs.push(log);
      }
    }
    recoverTeams(state.teams, state.players);
    if (d === 1 || d === 15) {
      maybeCreateManagerRequest(state, d);
    }
    if (d === 60 && !state.tradeDeadlinePassed) {
      refreshAiTradeBlocks(state);
    }
    if (d === 90 && !state.tradeDeadlinePassed) {
      state.tradeDeadlinePassed = true;
      state.notifications.unshift({ id: uid('n'), day: d, text: '트레이드 마감시한이 지났습니다.', type: 'info' });
      if (state.managerRequest && state.managerRequest.status === 'active') {
        state.managerRequest.status = 'missed';
        const ut = state.teams.find((t) => t.id === state.userTeamId);
        const mgr = ut?.coaches.find((c) => c.role === 'manager');
        if (mgr) mgr.satisfaction = clamp(mgr.satisfaction - 10, 0, 100);
        if (ut) ut.chemistry = clamp(ut.chemistry - 3, 10, 100);
        state.notifications.unshift({
          id: uid('n'),
          day: d,
          text: `[감독 불만] ${state.managerRequest.position} 보강 요청 기한이 지났습니다. (감독 만족도 -10, 팀 케미 -3)`,
          type: 'warn',
        });
      }
    }
    // Periodically generate incoming AI trade offers, AI-to-AI trades, & AI fatigue/injury roster management
    if (!state.tradeDeadlinePassed && d % 7 === 0) {
      maybeGenerateTradeOffer(state, d);
    }
    if (!state.tradeDeadlinePassed && d % 14 === 0) {
      maybeGeneratePlayerDemand(state, d);
    }
    if (d % 3 === 0) {
      simulateFarmDay(state);
    }
    if (d % 20 === 0) {
      const regCount = state.foreignPool.filter((p) => !p.isAsianQuota).length;
      const asiaCount = state.foreignPool.filter((p) => p.isAsianQuota).length;
      if (regCount < 10 || asiaCount < 4) {
        const fresh = generateForeignPool();
        const addReg = fresh
          .filter((p) => !p.isAsianQuota)
          .sort(() => Math.random() - 0.5)
          .slice(0, Math.max(0, 14 - regCount));
        const addAsia = fresh
          .filter((p) => p.isAsianQuota)
          .sort(() => Math.random() - 0.5)
          .slice(0, Math.max(0, 6 - asiaCount));
        state.foreignPool = [...state.foreignPool, ...addReg, ...addAsia].sort((a, b) => b.overall - a.overall);
      }
    }
    if (d % 7 === 0) {
      manageAiRostersInSeason(state);
      manageUserTeamByManager(state, d);
    }
    if (!state.tradeDeadlinePassed && d % 12 === 0) {
      simulateAiToAiTrade(state, d);
    }
    // Media feed streak headline check every 5 days
    const utStreak = state.teams.find((t) => t.id === state.userTeamId);
    if (utStreak && utStreak.record.streak > (state.maxWinStreakThisYear ?? 0)) {
      state.maxWinStreakThisYear = utStreak.record.streak;
    }
    if (d % 5 === 0) {
      const ut = utStreak;
      if (ut && ut.record.streak >= 4) {
        pushMediaArticle(state, d, 'streak', `[연승 행진] ${ut.branding.fullName}, ${ut.record.streak}연승 질주! 팬심 들썩`, 'pos');
      } else if (ut && ut.record.streak <= -4) {
        pushMediaArticle(state, d, 'streak', `[위기 경보] ${ut.branding.fullName}, ${Math.abs(ut.record.streak)}연패 수렁… 타선 침묵`, 'neg');
      }
    }
  }

  state.recentLogs = trimRecentLogs([...newLogs.reverse(), ...state.recentLogs]);
  state.day = endDay + 1;

  // Check if regular season finished
  const remaining = state.schedule.some((g) => !g.played);
  if (!remaining) {
    startPostseason(state);
  }
  return { ...state };
}

function trimRecentLogs(logs: GameLogSummary[]): GameLogSummary[] {
  return logs.slice(0, 80).map((log, idx) => {
    if (idx < 5 || !log.playByPlay) return log;
    const { playByPlay: _drop, ...rest } = log;
    return rest;
  });
}

export function playUserLiveDay(
  state: GameState,
  tactic: LiveMatchTactic = 'default',
): { state: GameState; userLog: GameLogSummary | null } {
  if (state.phase !== 'regular') return { state, userLog: null };
  const d = state.day;
  const todays = state.schedule.filter((g) => g.day === d && !g.played);
  let userLog: GameLogSummary | null = null;
  const newLogs: GameLogSummary[] = [];

  for (const g of todays) {
    const home = state.teams.find((t) => t.id === g.homeId)!;
    const away = state.teams.find((t) => t.id === g.awayId)!;
    const isUserGame = home.isUser || away.isUser;
    const log = simulateMatch(home, away, state.players, {
      day: d,
      isDerby: g.isDerby,
      capturePlayByPlay: isUserGame,
      userTacticOverride: isUserGame ? tactic : undefined,
      options: state.options,
    });
    g.played = true;
    g.homeScore = log.homeScore;
    g.awayScore = log.awayScore;
    if (isUserGame) {
      userLog = log;
      newLogs.push(log);
    }
  }
  recoverTeams(state.teams, state.players);
  if (d === 1 || d === 15) {
    maybeCreateManagerRequest(state, d);
  }
  if (d === 60 && !state.tradeDeadlinePassed) {
    refreshAiTradeBlocks(state);
  }
  if (d === 90 && !state.tradeDeadlinePassed) {
    state.tradeDeadlinePassed = true;
    state.notifications.unshift({ id: uid('n'), day: d, text: '트레이드 마감시한이 지났습니다.', type: 'info' });
    if (state.managerRequest && state.managerRequest.status === 'active') {
      state.managerRequest.status = 'missed';
      const ut = state.teams.find((t) => t.id === state.userTeamId);
      const mgr = ut?.coaches.find((c) => c.role === 'manager');
      if (mgr) mgr.satisfaction = clamp(mgr.satisfaction - 10, 0, 100);
      if (ut) ut.chemistry = clamp(ut.chemistry - 3, 10, 100);
      state.notifications.unshift({
        id: uid('n'),
        day: d,
        text: `[감독 불만] ${state.managerRequest.position} 보강 요청 기한이 지났습니다. (감독 만족도 -10, 팀 케미 -3)`,
        type: 'warn',
      });
    }
  }
  if (!state.tradeDeadlinePassed && d % 7 === 0) {
    maybeGenerateTradeOffer(state, d);
  }
  if (!state.tradeDeadlinePassed && d % 14 === 0) {
    maybeGeneratePlayerDemand(state, d);
  }
  if (d % 3 === 0) {
    simulateFarmDay(state);
  }
  if (d % 20 === 0) {
    const regCount = state.foreignPool.filter((p) => !p.isAsianQuota).length;
    const asiaCount = state.foreignPool.filter((p) => p.isAsianQuota).length;
    if (regCount < 10 || asiaCount < 4) {
      const fresh = generateForeignPool();
      const addReg = fresh
        .filter((p) => !p.isAsianQuota)
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.max(0, 14 - regCount));
      const addAsia = fresh
        .filter((p) => p.isAsianQuota)
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.max(0, 6 - asiaCount));
      state.foreignPool = [...state.foreignPool, ...addReg, ...addAsia].sort((a, b) => b.overall - a.overall);
    }
  }
  if (d % 7 === 0) {
    manageAiRostersInSeason(state);
    manageUserTeamByManager(state, d);
  }
  if (!state.tradeDeadlinePassed && d % 12 === 0) {
    simulateAiToAiTrade(state, d);
  }
  const utLiveStreak = state.teams.find((t) => t.id === state.userTeamId);
  if (utLiveStreak && utLiveStreak.record.streak > (state.maxWinStreakThisYear ?? 0)) {
    state.maxWinStreakThisYear = utLiveStreak.record.streak;
  }
  if (d % 5 === 0) {
    const ut = utLiveStreak;
    if (ut && ut.record.streak >= 4) {
      pushMediaArticle(state, d, 'streak', `[연승 행진] ${ut.branding.fullName}, ${ut.record.streak}연승 질주! 팬심 들썩`, 'pos');
    } else if (ut && ut.record.streak <= -4) {
      pushMediaArticle(state, d, 'streak', `[위기 경보] ${ut.branding.fullName}, ${Math.abs(ut.record.streak)}연패 수렁… 타선 침묵`, 'neg');
    }
  }

  state.recentLogs = trimRecentLogs([...newLogs.reverse(), ...state.recentLogs]);
  state.quickstartSteps = { ...(state.quickstartSteps ?? {}), liveMatch: true };
  state.day = d + 1;

  const remaining = state.schedule.some((g) => !g.played);
  if (!remaining) {
    startPostseason(state);
  }
  return { state: { ...state }, userLog };
}

export function startPostseason(state: GameState): void {
  const standings = getStandings(state.teams);
  state.phase = 'postseason';
  state.postseason = [
    {
      round: 'WC',
      label: '와일드카드 결정전',
      higherSeedId: standings[3].id,
      lowerSeedId: standings[4].id,
      higherWins: 1, // KBO rule: 4th seed starts with 1 win advantage
      lowerWins: 0,
      targetWins: 2,
      winnerId: null,
      games: [],
    },
  ];
  state.notifications.unshift({
    id: uid('n'),
    day: state.day,
    text: `정규시즌 종료! 1위 ${standings[0].branding.fullName}. 가을야구가 시작됩니다!`,
    type: 'good',
  });
}

function advancePostseasonSeriesIfDone(state: GameState, current: PostseasonSeries, standings: Team[]): boolean {
  let championWon = false;
  if (current.round === 'WC') {
    state.postseason.push({
      round: 'SEMI',
      label: '준플레이오프',
      higherSeedId: standings[2].id,
      lowerSeedId: current.winnerId!,
      higherWins: 0,
      lowerWins: 0,
      targetWins: 3,
      winnerId: null,
      games: [],
    });
  } else if (current.round === 'SEMI') {
    state.postseason.push({
      round: 'PO',
      label: '플레이오프',
      higherSeedId: standings[1].id,
      lowerSeedId: current.winnerId!,
      higherWins: 0,
      lowerWins: 0,
      targetWins: 3,
      winnerId: null,
      games: [],
    });
  } else if (current.round === 'PO') {
    state.postseason.push({
      round: 'KS',
      label: '한국시리즈',
      higherSeedId: standings[0].id,
      lowerSeedId: current.winnerId!,
      higherWins: 0,
      lowerWins: 0,
      targetWins: 4,
      winnerId: null,
      games: [],
    });
  } else if (current.round === 'KS') {
    const userTeam = state.teams.find((t) => t.id === state.userTeamId);
    championWon = Boolean(userTeam && current.winnerId === userTeam.id);
    finalizeSeason(state, current);
  }
  return championWon;
}

export function advancePostseason(state: GameState): GameState {
  if (state.phase !== 'postseason') return state;
  const standings = getStandings(state.teams);
  const current = state.postseason[state.postseason.length - 1];
  if (!current) return state;

  if (!current.winnerId) {
    const higher = state.teams.find((t) => t.id === current.higherSeedId)!;
    const lower = state.teams.find((t) => t.id === current.lowerSeedId)!;
    while (!current.winnerId) {
      const log = simulateMatch(higher, lower, state.players, {
        day: state.day,
        isPostseason: true,
        seriesLabel: current.label,
        recordStats: false,
        options: state.options,
      });
      current.games.push({ homeId: higher.id, awayId: lower.id, homeScore: log.homeScore, awayScore: log.awayScore });
      if (log.homeScore >= log.awayScore) current.higherWins += 1;
      else current.lowerWins += 1;
      if (current.higherWins >= current.targetWins) current.winnerId = higher.id;
      if (current.lowerWins >= current.targetWins) current.winnerId = lower.id;
      if (higher.isUser || lower.isUser) {
        state.recentLogs = trimRecentLogs([log, ...state.recentLogs]);
      }
    }
  }

  advancePostseasonSeriesIfDone(state, current, standings);
  return { ...state };
}

export function advancePostseasonGame(
  state: GameState,
  tactic: LiveMatchTactic = 'default',
): { state: GameState; gameLog: GameLogSummary | null; seriesFinished: boolean; championWon: boolean } {
  if (state.phase !== 'postseason') {
    return { state, gameLog: null, seriesFinished: false, championWon: false };
  }
  const standings = getStandings(state.teams);
  const current = state.postseason[state.postseason.length - 1];
  if (!current) {
    return { state, gameLog: null, seriesFinished: false, championWon: false };
  }
  if (current.winnerId) {
    const championWon = advancePostseasonSeriesIfDone(state, current, standings);
    return { state: { ...state }, gameLog: null, seriesFinished: true, championWon };
  }

  const higher = state.teams.find((t) => t.id === current.higherSeedId)!;
  const lower = state.teams.find((t) => t.id === current.lowerSeedId)!;
  const isUserGame = higher.isUser || lower.isUser;
  const log = simulateMatch(higher, lower, state.players, {
    day: state.day,
    isPostseason: true,
    seriesLabel: `${current.label} ${current.games.length + 1}차전`,
    recordStats: false,
    capturePlayByPlay: true,
    userTacticOverride: isUserGame ? tactic : undefined,
    options: state.options,
  });
  current.games.push({ homeId: higher.id, awayId: lower.id, homeScore: log.homeScore, awayScore: log.awayScore });
  if (log.homeScore >= log.awayScore) current.higherWins += 1;
  else current.lowerWins += 1;
  if (current.higherWins >= current.targetWins) current.winnerId = higher.id;
  if (current.lowerWins >= current.targetWins) current.winnerId = lower.id;

  state.recentLogs = trimRecentLogs([log, ...state.recentLogs]);

  let seriesFinished = false;
  let championWon = false;
  if (current.winnerId) {
    seriesFinished = true;
    championWon = advancePostseasonSeriesIfDone(state, current, standings);
  }
  return { state: { ...state }, gameLog: log, seriesFinished, championWon };
}

function finalizeSeason(state: GameState, ks: PostseasonSeries): void {
  const standings = getStandings(state.teams);
  const champion = state.teams.find((t) => t.id === ks.winnerId)!;
  const runnerUpId = ks.higherSeedId === champion.id ? ks.lowerSeedId : ks.higherSeedId;
  const runnerUp = state.teams.find((t) => t.id === runnerUpId)!;
  champion.championships += 1;
  const champReg = REGIONS.find((r) => r.id === champion.regionId) ?? REGIONS[0];
  adjustFanLoyalty(champion, champReg, 5.5);
  champion.fanInterest = clamp((champion.fanInterest ?? 60) + 12, 15, 100);
  if (champion.isUser && (state.options?.difficulty === 'veteran' || state.options?.difficulty === 'legend')) {
    state.hardcoreTitles = (state.hardcoreTitles ?? 0) + 1;
  }

  // Compute league averages
  let totAB = 0, totH = 0, totHR = 0, totOuts = 0, totER = 0;
  for (const p of state.players) {
    totAB += p.stats.ab;
    totH += p.stats.hits;
    totHR += p.stats.hr;
    totOuts += p.stats.ipOuts;
    totER += p.stats.er;
  }
  const leagueAvg = totAB > 0 ? totH / totAB : 0.265;
  const leagueEra = totOuts > 0 ? (totER * 27) / totOuts : 4.1;
  const hrPerGame = totHR / 720;

  // Settle team finances
  standings.forEach((t, idx) => {
    const rank = idx + 1;
    t.lastRank = rank;
    const tReg = REGIONS.find((r) => r.id === t.regionId) ?? REGIONS[0];
    const corpMod = getOwnCorpModifiers(t);
    const tvIncome = Math.round(28 * corpMod.adRevMult * 10) / 10; // common TV revenue share (+ own corp ad boost)
    const subBonus = t.subSponsors.reduce((acc, s) => {
      if (s.bonusGoalType && s.bonusGoalType !== 'none') {
        return acc + (getSponsorGoalProgress(state, t, s.bonusGoalType).achieved ? s.bonusAmount : 0);
      }
      if (s.bonusCondition === 'postseason' && rank <= 5) return acc + s.bonusAmount;
      if (s.bonusCondition === 'attendance' && t.finances.totalAttendance > 700000) return acc + s.bonusAmount;
      return acc;
    }, 0);
  const namingBonus =
      t.namingSponsor.bonusGoalType === 'champion'
        ? t.id === champion.id ? t.namingSponsor.bonusAmount : 0
        : t.namingSponsor.bonusGoalType && t.namingSponsor.bonusGoalType !== 'none'
        ? getSponsorGoalProgress(state, t, t.namingSponsor.bonusGoalType).achieved
          ? t.namingSponsor.bonusAmount
          : 0
        : (t.namingSponsor.bonusTarget === 'fiveHundred' && t.record.wins >= 72) ||
          (t.namingSponsor.bonusTarget === 'postseason' && rank <= 5) ||
          (t.namingSponsor.bonusTarget === 'champion' && t.id === champion.id)
        ? t.namingSponsor.bonusAmount
        : 0;
    const stadiumBonus =
      t.stadiumDeal && t.stadiumDeal.bonusGoalType && t.stadiumDeal.bonusGoalType !== 'none' && t.stadiumDeal.bonusAmount
        ? getSponsorGoalProgress(state, t, t.stadiumDeal.bonusGoalType).achieved
          ? t.stadiumDeal.bonusAmount
          : 0
        : 0;
    const externalAdIncome =
      ((t.stadiumDeal ? t.stadiumDeal.annualFee : 0) +
        stadiumBonus +
        t.subSponsors.reduce((acc, s) => acc + s.annualFee, 0) +
        subBonus) *
      corpMod.adRevMult;
    const sponsorIncome = t.namingSponsor.annualSupport + namingBonus + externalAdIncome;
    const postseasonIncome = t.id === champion.id ? 26 : t.id === runnerUp.id ? 15 : rank <= 5 ? 8 : 0;

    const teamPlayers = state.players.filter((p) => p.teamId === t.id);
    const tpTax = calcTeamTaxablePayroll(teamPlayers);
    const payroll = tpTax.totalPayroll;
    const coachExp = Math.round(t.coaches.reduce((acc, c) => acc + c.salary, 0) * corpMod.costCutMult * 10) / 10;
    const upkeep = Math.round(calcFacilityUpkeep(t.facilities, t.businessUpgrades) * corpMod.costCutMult * 10) / 10;
    const lux = calcProgressiveLuxuryTax(tpTax.taxablePayroll, state.salaryCap, t.luxuryTaxStreak ?? 0, corpMod.luxuryTaxMult);
    const luxuryTax = lux.totalTax;
    t.luxuryTaxStreak = lux.overAmount > 0 ? (t.luxuryTaxStreak ?? 0) + 1 : 0;
    const deadCap = t.finances.deadCapExpense ?? 0;
    const landmarkIncome = LANDMARK_ANNUAL_INCOME[clamp(t.facilities.landmarkStage ?? 0, 0, 3)] * corpMod.goodsBizMult;
    const bizIncome = Math.round(((t.finances.businessIncome ?? 0) + landmarkIncome) * 10) / 10;

    t.finances.tvIncome = tvIncome;
    t.finances.sponsorIncome = Math.round(sponsorIncome * 10) / 10;
    t.finances.businessIncome = bizIncome;
    t.finances.postseasonIncome = postseasonIncome;
    t.finances.payrollExpense = Math.round(payroll * 10) / 10;
    t.finances.coachExpense = Math.round(coachExp * 10) / 10;
    t.finances.upkeepExpense = Math.round(upkeep * 10) / 10;
    t.finances.luxuryTaxExpense = Math.round(luxuryTax * 10) / 10;
    t.finances.avgAttendance = Math.round(t.finances.totalAttendance / 72);

    const grossNet =
      t.finances.ticketIncome +
      tvIncome +
      sponsorIncome +
      t.finances.goodsIncome +
      bizIncome +
      postseasonIncome -
      (payroll + coachExp + upkeep + luxuryTax + deadCap);
    const corpTaxInfo = calcCorporateProfitTax(grossNet, t.finances.cash);
    t.finances.profitTaxExpense = corpTaxInfo.total;
    const net = grossNet - corpTaxInfo.total;
    // deadCap was already deducted from cash immediately upon release/cancellation
    const cashDelta = net + deadCap;
    t.finances.cash = Math.round(clamp(t.finances.cash + cashDelta, -60, MAX_TEAM_CASH) * 10) / 10;
    if (!t.isUser && t.finances.cash < 15) {
      const inject = Math.round((40 - t.finances.cash) * 10) / 10;
      t.finances.cash = 40;
      state.notifications.unshift({
        id: uid('n'),
        day: state.day,
        text: `[모기업 증자] ${t.branding.shortName} 모기업, 운영자금 +${inject}억 긴급 지원`,
        type: 'info',
      });
    }

    // Offseason regional fan loyalty & interest adjustment (harder to hold near 100)
    if (rank >= 8) {
      adjustFanLoyalty(t, tReg, -6.5);
      t.fanInterest = clamp((t.fanInterest ?? 55) - 12 * tReg.fanVolatility, 15, 100);
    } else if (rank >= 6) {
      adjustFanLoyalty(t, tReg, -3.0);
      t.fanInterest = clamp((t.fanInterest ?? 55) - 6 * tReg.fanVolatility, 15, 100);
    } else if (t.id !== champion.id && t.fanLoyalty > tReg.fanBaseLoyalty + 15) {
      adjustFanLoyalty(t, tReg, -1.5);
    }
    if (t.fanLoyalty > tReg.fanBaseLoyalty + 22) {
      adjustFanLoyalty(t, tReg, -1.5);
    }
    t.fanLoyalty = clamp(t.fanLoyalty, getFanLoyaltyFloor(t), 100);

    // Board annual goal evaluation & trust for user team
    if (t.isUser) {
      const goal = t.ownerGoal;
      const achieved =
        goal === 'profit'
          ? net >= 0
          : goal === 'fiveHundred'
          ? t.record.wins >= 72
          : goal === 'postseason'
          ? rank <= 5
          : goal === 'top3'
          ? rank <= 3
          : t.id === champion.id;

      const partialCredit = !achieved && ((goal === 'champion' && rank <= 5) || (goal === 'top3' && rank <= 5));

      const curTrust = t.boardTrust ?? 65;
      const curMiss = t.goalMissStreak ?? 0;
      if (achieved) {
        t.boardTrust = clamp(curTrust + 15, 0, 100);
        t.goalMissStreak = 0;
        t.finances.cash = Math.round(clamp(t.finances.cash + 18, -60, MAX_TEAM_CASH) * 10) / 10;
        pushMediaArticle(state, state.day, 'board', `[이사회] ${t.branding.shortName} 목표 달성! 특별 예산 +18억 배정`, 'pos');
      } else if (partialCredit) {
        const trustDip = goal === 'champion' ? 3 : 4;
        t.boardTrust = clamp(curTrust - trustDip, 0, 100);
        pushMediaArticle(
          state,
          state.day,
          'board',
          `[이사회 평가] ${t.branding.shortName} 목표 부분 인정(포스트시즌 진출): 신뢰도 -${trustDip}, 연속 미달 유지`,
          'neutral',
        );
      } else {
        t.boardTrust = clamp(curTrust - 10, 0, 100);
        t.goalMissStreak = curMiss + 1;
        pushMediaArticle(state, state.day, 'board', `[이사회 경고] ${t.branding.shortName} 시즌 목표 미달 (연속 ${t.goalMissStreak}회)`, 'neg');
      }

      const diffMissLimit = getDifficultyModifiers(state.options).missLimit;
      if (!state.options?.cannotBeFired && ((t.boardTrust ?? 65) <= 5 || (t.goalMissStreak ?? 0) >= diffMissLimit)) {
        state.fired = true;
        state.firedReason = `이사회 목표 연속 미달(${t.goalMissStreak}회) 및 신뢰 상실로 단장에서 해임되었습니다.`;
      }

      // Evaluate specific Owner Season Mission
      if (t.ownerMission) {
        const mp = getOwnerMissionProgress(state, t);
        if (mp?.achieved) {
          t.finances.cash = Math.round(clamp(t.finances.cash + t.ownerMission.rewardCash, -60, MAX_TEAM_CASH) * 10) / 10;
          t.fanLoyalty = clamp(t.fanLoyalty + t.ownerMission.rewardLoyalty, 10, 100);
          t.boardTrust = clamp((t.boardTrust ?? 65) + t.ownerMission.rewardTrust, 0, 100);
          const msg = `[구단주 미션 달성] "${t.ownerMission.title}" 완료! 보너스 +${t.ownerMission.rewardCash}억 · 팬 충성도 +${t.ownerMission.rewardLoyalty}`;
          state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
          pushMediaArticle(state, state.day, 'board', msg, 'pos');
        } else {
          t.boardTrust = clamp((t.boardTrust ?? 65) - 6, 0, 100);
          state.notifications.unshift({
            id: uid('n'),
            day: state.day,
            text: `[구단주 미션 실패] "${t.ownerMission.title}" 미달 (이사회 신뢰도 -6)`,
            type: 'warn',
          });
        }
        t.ownerMission = null;
      }

      // Auto-claim completed season quests so earned AP/rewards aren't lost at rollover
      for (const q of state.seasonQuests ?? []) {
        if (!q.claimed && q.year === state.year) {
          const qp = getSeasonQuestProgress(state, q);
          if (qp.completed) {
            claimSeasonQuest(state, q.id);
          }
        }
      }

      // Track consecutive profitable/healthy seasons
      const seasonIncome =
        t.finances.ticketIncome +
        t.finances.tvIncome +
        t.finances.sponsorIncome +
        t.finances.goodsIncome +
        (t.finances.businessIncome ?? 0) +
        t.finances.postseasonIncome;
      const seasonExpense =
        t.finances.payrollExpense +
        t.finances.coachExpense +
        t.finances.upkeepExpense +
        t.finances.luxuryTaxExpense +
        (t.finances.deadCapExpense ?? 0);
      const seasonCashDelta = seasonIncome - seasonExpense;
      if (seasonCashDelta >= 0 || t.finances.cash >= 50) {
        state.profitStreak = (state.profitStreak ?? 0) + 1;
      } else {
        state.profitStreak = 0;
      }

      // Record cross-save Hall of Fame club entry
      if (typeof window !== 'undefined') {
        recordHallOfFameClub({
          clubName: t.branding.fullName,
          emblem: t.branding.emblem,
          primaryColor: t.branding.primaryColor,
          secondaryColor: t.branding.secondaryColor,
          wins: t.record.wins,
          wonTitle: champion.id === t.id,
          year: state.year,
        });
      }

      // Set next season's board goal dynamically (champion goal ~once every 8-10 seasons)
      const yearsSinceChampGoal = state.year - (t.lastChampionGoalYear ?? -99);
      const assignChampion =
        rank <= 2 &&
        (t.boardTrust ?? 65) >= 60 &&
        (yearsSinceChampGoal >= 10 || (yearsSinceChampGoal >= 8 && Math.random() < 0.35));
      if (assignChampion) {
        t.ownerGoal = 'champion';
        t.lastChampionGoalYear = state.year;
      } else if (rank <= 2) {
        t.ownerGoal = 'top3';
      } else if (rank <= 5) {
        t.ownerGoal = 'postseason';
      } else if (t.finances.cash < 25) {
        t.ownerGoal = 'profit';
      } else {
        t.ownerGoal = 'fiveHundred';
      }
    }

    // Check capital erosion (GM firing condition) for user team
    if (t.isUser && !state.options?.cannotBeFired && t.finances.cash <= -50) {
      state.fired = true;
      state.firedReason = `자본잠식(구단 자금 ${t.finances.cash.toFixed(1)}억)으로 이사회가 단장을 해임했습니다.`;
      state.notifications.unshift({
        id: uid('n'),
        day: state.day,
        text: `[단장 해임] ${state.firedReason}`,
        type: 'warn',
      });
    }

    // Manager resignation if satisfaction is very low
    if (t.isUser) {
      const mgr = t.coaches.find((c) => c.role === 'manager');
      if (mgr && mgr.satisfaction < 38) {
        const nextMgr = generateCoach('manager', 60);
        t.coaches = sortCoachesByRole(t.coaches.map((c) => (c.id === mgr.id ? nextMgr : c)));
        state.notifications.unshift({
          id: uid('n'),
          day: state.day,
          text: `[감독 사임] ${mgr.name} 감독이 프런트와의 갈등(만족도 ${Math.round(mgr.satisfaction)})으로 팀을 떠났습니다. 신임: ${nextMgr.name}`,
          type: 'warn',
        });
      }
    }

    // AI invests surplus cash into business upgrades, stadium/training/farm facilities & dome!
    if (!t.isUser && t.finances.cash > 80) {
      if (!t.facilities.dome && t.finances.cash >= 210 && Math.random() < 0.35) {
        t.finances.cash = Math.round((t.finances.cash - 180) * 10) / 10;
        t.facilities.dome = true;
        state.notifications.unshift({ id: uid('n'), day: state.day, text: `[시설 투자] ${t.branding.shortName} 구단, 돔구장 완공!`, type: 'info' });
      } else if (Math.random() < 0.4) {
        const biz = t.businessUpgrades ?? { goodsShop: 0, foodCourt: 0, vipLounge: 0, ottChannel: 0 };
        t.businessUpgrades = biz;
        const bizKeys: Array<'goodsShop' | 'foodCourt' | 'vipLounge' | 'ottChannel'> = [
          'goodsShop',
          'foodCourt',
          'vipLounge',
          'ottChannel',
        ];
        const bizKey = bizKeys.find((k) => biz[k] < 3);
        if (bizKey) {
          const bCost = businessUpgradeCost(bizKey, biz[bizKey]);
          if (t.finances.cash - bCost >= 40) {
            t.finances.cash = Math.round((t.finances.cash - bCost) * 10) / 10;
            biz[bizKey] += 1;
          }
        }
      } else {
        const upgOptions: Array<'stadiumLevel' | 'amenitiesLevel' | 'trainingLevel' | 'farmLevel'> = [
          'trainingLevel',
          'farmLevel',
          'amenitiesLevel',
          'stadiumLevel',
        ];
        const targetKey = upgOptions.find((k) => t.facilities[k] < 5);
        if (targetKey) {
          const kindMap = {
            stadiumLevel: 'stadium',
            amenitiesLevel: 'amenities',
            trainingLevel: 'training',
            farmLevel: 'farm',
          } as const;
          const cost = upgradeFacilityCost(kindMap[targetKey], t.facilities[targetKey]);
          if (t.finances.cash - cost >= 40) {
            t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
            t.facilities[targetKey] += 1;
          }
        }
      }
    }

    // Update AI mode
    if (!t.isUser) {
      t.aiMode = t.finances.cash < 25 || rank >= 8 ? 'rebuild' : rank <= 4 && t.finances.cash > 60 ? 'winNow' : 'balanced';
    }

    // Decrement sponsor years (own corporation never expires)
    if (t.namingSponsor.tier > 1 && !t.namingSponsor.isOwnCorp) {
      t.namingSponsor.yearsLeft = Math.max(0, t.namingSponsor.yearsLeft - 1);
    }
    if (t.stadiumDeal) {
      t.stadiumDeal.yearsLeft = Math.max(0, t.stadiumDeal.yearsLeft - 1);
      if (t.stadiumDeal.yearsLeft === 0) t.stadiumDeal = null;
    }
    t.subSponsors = t.subSponsors
      .map((s) => ({ ...s, yearsLeft: s.yearsLeft - 1 }))
      .filter((s) => s.yearsLeft > 0);
    if (!t.isUser) {
      refreshAiSponsors(state, t);
    }

    // Coach aging, retirement, championship count & raise demands
    if (t.isUser) {
      state.coachDemands = [];
    }
    const nextCoaches: Coach[] = [];
    for (const c of t.coaches) {
      c.age = (c.age ?? 48) + 1;
      c.tenureYears = (c.tenureYears ?? 0) + 1;
      c.contractYears = Math.max(0, (c.contractYears ?? 2) - 1);
      if (t.id === champion.id) {
        c.championships = (c.championships ?? 0) + 1;
      }

      const shouldRetire =
        c.age >= 71 ||
        (c.age >= 68 && Math.random() < 0.55) ||
        (c.age >= 65 && Math.random() < 0.28) ||
        (c.tenureYears >= 10 && c.age >= 61 && Math.random() < 0.32);

      if (shouldRetire) {
        const replacement = generateCoach(c.role, t.isUser ? 61 : 60);
        nextCoaches.push(replacement);
        if (t.isUser) {
          const champTxt = (c.championships ?? 0) > 0 ? ` · 우승 ${c.championships}회` : '';
          const msg = `[코치 은퇴] ${c.name} ${ROLE_LABELS_KO[c.role]}(${c.age}세 · 근속 ${c.tenureYears}년${champTxt}) 현역 은퇴 → 후임 ${replacement.name}(능력 ${replacement.rating})`;
          state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'info' });
          pushMediaArticle(state, state.day, 'board', msg, 'neutral');
        }
        continue;
      }

      if (t.isUser && (state.coachDemands?.length ?? 0) < 2) {
        let reason: CoachRenewalDemand['reason'] | null = null;
        if (t.id === champion.id && c.rating >= 60 && Math.random() < 0.7) {
          reason = 'champion';
        } else if (c.contractYears <= 0 && c.tenureYears >= 2) {
          reason = 'contractEnd';
        } else if (c.tenureYears >= 4 && c.rating >= 66 && Math.random() < 0.45) {
          reason = 'tenure';
        }
        if (reason) {
          const raiseRate =
            reason === 'champion' ? rand(0.25, 0.38) : reason === 'tenure' ? rand(0.18, 0.30) : rand(0.12, 0.22);
          const requestedSalary = Math.round(clamp(c.salary * (1 + raiseRate), c.salary + 0.5, 16) * 10) / 10;
          const signingBonus = Math.round(clamp(requestedSalary * (reason === 'champion' ? 0.85 : 0.5), 1.5, 14) * 10) / 10;
          const roleLabel = ROLE_LABELS_KO[c.role];
          const reasonMsg =
            reason === 'champion'
              ? `한국시리즈 우승 주역! 우승 인센티브·재계약금 ${signingBonus}억 및 연봉 ${requestedSalary}억을 요구합니다.`
              : reason === 'tenure'
              ? `${c.tenureYears}년 장기 근속 보상으로 계약금 ${signingBonus}억 및 연봉 ${requestedSalary}억 인상을 요청합니다.`
              : `계약 만료로 재계약금 ${signingBonus}억 및 연봉 ${requestedSalary}억(2년)을 요구합니다.`;
          const demand: CoachRenewalDemand = {
            id: uid('cd'),
            year: state.year,
            coachId: c.id,
            coachName: c.name,
            coachRole: c.role,
            coachRating: c.rating,
            currentSalary: c.salary,
            requestedSalary,
            signingBonus,
            addYears: 2,
            reason,
            message: reasonMsg,
          };
          state.coachDemands = [...(state.coachDemands ?? []), demand];
          state.notifications.unshift({
            id: uid('n'),
            day: state.day,
            text: `[코치 재계약 요구] ${c.name} ${roleLabel}: 연 ${c.salary}억 → ${requestedSalary}억 (계약금 ${signingBonus}억)`,
            type: 'warn',
          });
        }
      } else if (!t.isUser && c.contractYears <= 0) {
        c.contractYears = 2;
        c.salary = Math.round(clamp(c.salary * 1.12, 1.5, 13) * 10) / 10;
      }
      nextCoaches.push(c);
    }
    t.coaches = sortCoachesByRole(nextCoaches);

    // AI teams replace poor coaches when finishing in bottom half
    if (!t.isUser && (rank >= 7 || t.coaches.some((c) => c.rating < 52))) {
      const weakest = [...t.coaches].sort((a, b) => a.rating - b.rating)[0];
      if (weakest) {
        const replacement = generateCoach(weakest.role, rank >= 8 ? 64 : 62);
        t.coaches = t.coaches.map((c) => (c.id === weakest.id ? replacement : c));
        state.notifications.unshift({
          id: uid('n'),
          day: state.day,
          text: `${t.branding.shortName}, ${weakest.role === 'manager' ? '감독' : '코치'} 교체 (${replacement.name})`,
          type: 'info',
        });
      }
    }

    t.history.push({
      year: state.year,
      rank,
      wins: t.record.wins,
      losses: t.record.losses,
      cashEnd: t.finances.cash,
      champion: t.id === champion.id,
      fanLoyalty: Math.round(t.fanLoyalty),
      avgAttendance: t.finances.avgAttendance,
    });
  });

  // MVP, Rookie, Golden Gloves (10 positions), and 6 Title Holders
  const batters = state.players.filter((p) => !p.isPitcher && p.stats.ab >= 200);
  const qualPitchers = state.players.filter((p) => p.isPitcher && p.stats.ipOuts >= 150);
  const mvpScore = (p: Player) =>
    p.isPitcher
      ? p.stats.wins * 14 + p.stats.saves * 5 + p.stats.soPitched * 0.75 + (p.stats.ipOuts / 3) * 0.65 - p.stats.er * 1.6
      : p.stats.hits + p.stats.hr * 3.2 + p.stats.bb * 0.7 + p.stats.rbi * 0.5 + p.stats.sb * 0.8;
  const mvp = [...batters, ...qualPitchers].sort((a, b) => mvpScore(b) - mvpScore(a))[0];

  const rookieBatters = state.players.filter((p) => !p.isPitcher && p.serviceYears <= 1 && p.stats.ab >= 80);
  const rookiePitchers = state.players.filter((p) => p.isPitcher && p.serviceYears <= 1 && p.stats.ipOuts >= 120);
  const rookie = [...rookieBatters, ...rookiePitchers].sort((a, b) => mvpScore(b) - mvpScore(a))[0] ?? mvp;

  const batKing = [...batters].sort((a, b) => b.stats.hits / b.stats.ab - a.stats.hits / a.stats.ab)[0];
  const hrKing = [...batters].sort((a, b) => b.stats.hr - a.stats.hr)[0];
  const rbiKing = [...batters].sort((a, b) => b.stats.rbi - a.stats.rbi)[0];
  const winsKing = [...state.players.filter((p) => p.isPitcher)].sort((a, b) => b.stats.wins - a.stats.wins)[0];
  const eraKing = [...qualPitchers].sort((a, b) => a.stats.er / a.stats.ipOuts - b.stats.er / b.stats.ipOuts)[0];
  const svKing = [...state.players.filter((p) => p.isPitcher && p.stats.saves > 0)].sort((a, b) => b.stats.saves - a.stats.saves)[0];

  const pushAward = (p: Player | undefined, type: PlayerAward['type'], label: string, fameBoost: number) => {
    if (!p) return;
    p.awards = [...(p.awards ?? []), { year: state.year, type, label }];
    p.fame = clamp((p.fame ?? 35) + fameBoost, 5, 99);
  };
  const fmtTeam = (p?: Player) => (p ? `${p.name}(${state.teams.find((t) => t.id === p.teamId)?.branding.shortName ?? '-'})` : '-');

  pushAward(mvp, 'MVP', 'MVP', 8);
  pushAward(rookie && rookie.id !== mvp?.id ? rookie : undefined, 'ROOKIE', '신인왕', 5);
  pushAward(batKing, 'TITLE', '타격왕', 3);
  pushAward(hrKing, 'TITLE', '홈런왕', 3);
  pushAward(rbiKing, 'TITLE', '타점왕', 3);
  pushAward(winsKing, 'TITLE', '다승왕', 3);
  pushAward(eraKing, 'TITLE', '방어율왕', 3);
  pushAward(svKing, 'TITLE', '세이브왕', 3);

  // Golden Gloves (10 positions)
  const ggPositions = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'] as const;
  const goldenGloves: { position: string; playerName: string; teamName: string; line: string }[] = [];
  for (const pos of ggPositions) {
    let winner: Player | undefined;
    if (pos === 'P') {
      const pool = state.players.filter((p) => p.isPitcher && p.stats.ipOuts >= 120);
      const list = pool.length > 0 ? pool : state.players.filter((p) => p.isPitcher);
      winner = [...list].sort(
        (a, b) =>
          (b.stats.wins * 10 + b.stats.saves * 5 + (b.stats.holds ?? 0) * 3 + b.stats.soPitched * 0.5 - b.stats.er * 1.2) -
          (a.stats.wins * 10 + a.stats.saves * 5 + (a.stats.holds ?? 0) * 3 + a.stats.soPitched * 0.5 - a.stats.er * 1.2),
      )[0];
    } else {
      const pool = state.players.filter((p) => !p.isPitcher && p.position === pos && p.stats.ab >= 120);
      const fallback = pool.length > 0 ? pool : state.players.filter((p) => !p.isPitcher && p.position === pos && p.stats.ab >= 30);
      const score = (p: Player) => {
        const bat = p.stats.hits + p.stats.hr * 3.5 + p.stats.rbi * 0.6 + p.stats.bb * 0.6 + p.stats.sb * 0.8;
        const fld = pos === 'DH' ? 0 : (p.stats.po ?? 0) * 0.08 + (p.stats.assists ?? 0) * 0.12 - (p.stats.errors ?? 0) * 2.5;
        return bat + fld;
      };
      winner = [...fallback].sort((a, b) => score(b) - score(a))[0];
    }
    if (winner) {
      pushAward(winner, 'GG', `GG(${pos})`, 4);
      const tShort = state.teams.find((t) => t.id === winner?.teamId)?.branding.shortName ?? '-';
      const line = winner.isPitcher
        ? `${winner.stats.wins}승 ${winner.stats.saves}세 ERA ${winner.stats.ipOuts > 0 ? ((winner.stats.er * 27) / winner.stats.ipOuts).toFixed(2) : '-'}`
        : `${(winner.stats.hits / Math.max(1, winner.stats.ab)).toFixed(3)} ${winner.stats.hr}HR ${winner.stats.rbi}타점`;
      goldenGloves.push({ position: pos, playerName: winner.name, teamName: tShort, line });
    }
  }

  // Update league all-time career & single-season records BEFORE stats are reset
  updateAllTimeRecords(state);

  const mvpTeam = state.teams.find((t) => t.id === mvp?.teamId);
  const rookieTeam = state.teams.find((t) => t.id === rookie?.teamId);
  const mvpLine = mvp
    ? mvp.isPitcher
      ? `${mvp.stats.wins}승 ${mvp.stats.losses}패 ERA ${mvp.stats.ipOuts > 0 ? ((mvp.stats.er * 27) / mvp.stats.ipOuts).toFixed(2) : '-'} ${mvp.stats.soPitched}K`
      : `${(mvp.stats.hits / Math.max(1, mvp.stats.ab)).toFixed(3)} ${mvp.stats.hr}홈런 ${mvp.stats.rbi}타점`
    : '';

  const archive: SeasonArchive = {
    year: state.year,
    championId: champion.id,
    championName: champion.branding.fullName,
    runnerUpId: runnerUp.id,
    runnerUpName: runnerUp.branding.fullName,
    mvpName: mvp?.name ?? '-',
    mvpTeam: mvpTeam?.branding.shortName ?? '-',
    mvpLine,
    rookieName: rookie?.name ?? '-',
    rookieTeam: rookieTeam?.branding.shortName ?? '-',
    standings: standings.map((t) => ({
      teamId: t.id,
      name: t.branding.fullName,
      wins: t.record.wins,
      losses: t.record.losses,
      draws: t.record.draws,
      gb: Math.round(((standings[0].record.wins - t.record.wins + (t.record.losses - standings[0].record.losses)) / 2) * 10) / 10,
      fanLoyalty: Math.round(t.fanLoyalty),
    })),
    leagueAvg: Math.round(leagueAvg * 1000) / 1000,
    leagueEra: Math.round(leagueEra * 100) / 100,
    leagueHr: totHR,
    summary: `${state.year}년 우승: ${champion.branding.fullName} (준우승 ${runnerUp.branding.fullName}) · MVP ${mvp?.name ?? '-'}`,
    awards: {
      battingTitle: batKing ? `${fmtTeam(batKing)} ${(batKing.stats.hits / batKing.stats.ab).toFixed(3)}` : undefined,
      hrLeader: hrKing ? `${fmtTeam(hrKing)} ${hrKing.stats.hr}개` : undefined,
      rbiLeader: rbiKing ? `${fmtTeam(rbiKing)} ${rbiKing.stats.rbi}타점` : undefined,
      winsLeader: winsKing ? `${fmtTeam(winsKing)} ${winsKing.stats.wins}승` : undefined,
      eraLeader: eraKing ? `${fmtTeam(eraKing)} ${((eraKing.stats.er * 27) / eraKing.stats.ipOuts).toFixed(2)}` : undefined,
      savesLeader: svKing ? `${fmtTeam(svKing)} ${svKing.stats.saves}세` : undefined,
    },
    goldenGloves,
  };
  state.archives = [archive, ...state.archives].slice(0, 60);
  if (mvp) {
    state.notifications.unshift({
      id: uid('n'),
      day: state.day,
      text: `[시즌 시상] ${state.year} MVP ${mvp.name}(${mvpTeam?.branding.shortName ?? '-'}) · 신인왕 ${rookie?.name ?? '-'} · 골든글러브 ${goldenGloves.length}명 선정`,
      type: 'good',
    });
  }
  state.leagueAvgHistory.push({
    year: state.year,
    avg: archive.leagueAvg,
    era: archive.leagueEra,
    hrPerGame: Math.round(hrPerGame * 100) / 100,
  });

  // Aging, development, retirements & FA transition
  const survivors: Player[] = [];
  const newFAs: Player[] = [];
  const combinedMap = new Map<string, Player>();
  for (const p of [...state.players, ...(state.faPool ?? [])]) {
    const existing = combinedMap.get(p.id);
    if (!existing || (existing.teamId === null && p.teamId !== null)) {
      combinedMap.set(p.id, p);
    }
  }
  for (const p of combinedMap.values()) {
    const histOvrStart = p.overall;
    const histPotStart = p.potential;
    p.age += 1;
    p.serviceYears += 1;
    p.contractYears -= 1;
    const team = p.teamId ? state.teams.find((t) => t.id === p.teamId) : undefined;
    if (p.teamId) {
      p.teamTenureYears = (p.teamTenureYears ?? 0) + 1;
      if (p.isForeign) {
        p.kboForeignSeasons = (p.kboForeignSeasons ?? 0) + 1;
        if (p.kboForeignSeasons >= 5) {
          p.isForeign = false;
          p.isAsianQuota = false;
          p.naturalizedDomestic = true;
          const reg = REGIONS.find((r) => r.id === team?.regionId) ?? REGIONS[0];
          p.hometownRegionId = reg.id;
          p.hometownProvince = reg.province;
          p.personality.loyalty = Math.max(p.personality.loyalty, 80);
          if (p.contractYears <= 0) {
            p.contractYears = 1;
            p.salary = calcSuggestedSalary(p.overall, p.age, false);
          }
          const msg = `[국내선수 전환] ${team?.branding.shortName ?? ''} ${p.name}, KBO 5시즌 달성으로 국내 선수 자격 취득! (외인 슬롯 해제)`;
          state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
          pushMediaArticle(state, state.day, 'board', msg, 'pos');
        }
      } else if (p.teamTenureYears === 7) {
        p.personality.loyalty = Math.max(p.personality.loyalty, 82);
        p.isFranchiseStar = true;
        if (team?.isUser) {
          pushMediaArticle(state, state.day, 'board', `[원클럽맨] ${p.name}, 구단 7년 근속으로 프랜차이즈 스타 등극!`, 'pos');
        }
      }
    } else {
      p.teamTenureYears = 0;
    }

    // Growth or decline (potential ceiling + devBoost cap + per-stat soft-cap to prevent 92-clamping & mass-92 inflation)
    const devCoach = team?.coaches.find((c) => c.role === 'development');
    const mgrStyle = team?.coaches.find((c) => c.role === 'manager')?.style;
    const youthStyleBonus = p.age <= 23 ? (devCoach?.style === 'youthFocus' ? 0.35 : 0) + (mgrStyle === 'developer' ? 0.25 : 0) : 0;
    const longevityBonus = p.age >= 30 && devCoach?.style === 'longevity' ? 0.55 : 0;
    const academyLv = team ? getYouthAcademyLevel(team.facilities) : 0;
    const academyBonus = p.age <= 25 ? (academyLv >= 3 ? 0.75 : academyLv === 2 ? 0.45 : academyLv === 1 ? 0.25 : 0) : 0;
    const academyPeakBonus = academyLv >= 3 ? 1 : 0;
    const futuresLv = team ? (team.facilities.futuresComplexLevel ?? 0) : 0;
    const futuresBonus = p.rosterLevel === 2 || p.age <= 24 ? (futuresLv >= 2 ? 0.55 : futuresLv === 1 ? 0.3 : 0) : 0;
    const sciLv = team?.facilities.sportsScienceLevel ?? 0;
    const effectivePeakAge = p.peakAge + Math.min(2, sciLv) + academyPeakBonus;
    const antiAgingBonus = sciLv * 0.45 + (academyLv >= 3 ? 0.2 : 0);
    const campBonus =
      p.age <= 24 && team?.springCampTier === 'arizona'
        ? 0.35
        : p.age <= 24 && team?.springCampTier === 'okinawa'
        ? 0.15
        : 0;
    const playExpBonus =
      p.age <= 27
        ? p.isPitcher
          ? Math.min(0.45, (p.stats.ipOuts / 3) * 0.008)
          : Math.min(0.45, p.stats.pa * 0.0018)
        : 0;
    const rawDevBoost =
      (team ? (team.facilities.farmLevel - 1) * 0.14 + getCoachBonus(team, 'development') * 0.12 + getOwnCorpModifiers(team).devBoost * 0.65 : 0) +
      youthStyleBonus +
      academyBonus +
      futuresBonus +
      campBonus +
      playExpBonus;
    const devBoost = clamp(rawDevBoost, -0.5, 2.8);
    const ethicBoost = (p.personality.workEthic - 55) * 0.015;
    const capGap = p.potential - p.overall;

    const growthOpt = state.options?.growthCurveSpeed ?? 'normal';
    const growthMult = growthOpt === 'slow' ? 0.75 : growthOpt === 'fast' ? 1.3 : growthOpt === 'superstar' ? 1.55 : 1.0;
    const agingOpt = state.options?.agingRate ?? 'normal';
    const agingMult = agingOpt === 'slow' ? 0.55 : agingOpt === 'fast' ? 1.35 : 1.0;
    const isElitePot = p.potential >= 90 || Boolean(p.isSuperstarProspect);
    let rawDelta: number;
    if (p.age <= effectivePeakAge) {
      if (capGap <= 0) {
        // 잠재력 도달 시 devBoost 차단 — 드물게만 소폭 돌파
        rawDelta =
          p.age <= 24 && p.personality.workEthic >= 68 && Math.random() < 0.12
            ? rand(0.4, 1.2)
            : rand(-0.6, 0.25);
      } else {
        const taper = Math.min(1, capGap / 6);
        const effDev = devBoost * taper;
        rawDelta = isElitePot
          ? (p.age <= 24
              ? rand(0.4, Math.min(4.6, 1.4 + capGap * 0.16))
              : rand(-0.2, Math.min(2.8, 0.8 + capGap * 0.11))) +
            effDev +
            ethicBoost * taper
          : (p.age <= 24
              ? rand(-0.4, Math.min(2.6, 0.6 + capGap * 0.1))
              : rand(-0.6, Math.min(1.6, 0.4 + capGap * 0.07))) +
            effDev +
            ethicBoost * taper;
      }
    } else if (p.age <= effectivePeakAge + 2) {
      rawDelta = rand(-1.5, 0.7) + ethicBoost * 0.4 + longevityBonus * 0.5 + antiAgingBonus * 0.65;
    } else {
      rawDelta = (rand(-4.2, -1.0) + longevityBonus + antiAgingBonus) * (academyLv >= 3 ? 0.9 : 1.0);
    }
    const delta =
      rawDelta > 0 && p.age <= effectivePeakAge
        ? rawDelta * growthMult
        : rawDelta < 0 && p.age > effectivePeakAge
        ? rawDelta * agingMult
        : rawDelta;

    const maxNatural = Math.min(99, p.potential + 3);
    const applyStatGrowth = (cur: number, change: number, minVal: number): number => {
      if (change > 0) {
        const mult = isElitePot
          ? cur >= 93
            ? 0.35
            : cur >= 88
            ? 0.65
            : cur >= 82
            ? 0.85
            : 1.0
          : cur >= 90
          ? 0.12
          : cur >= 85
          ? 0.3
          : cur >= 80
          ? 0.55
          : 1.0;
        const ceil = Math.max(cur, maxNatural); // 특훈/PRO 등으로 이미 올린 92+ 능력치 보존
        return clamp(Math.round(cur + change * mult), minVal, ceil);
      }
      return clamp(Math.round(cur + change), minVal, 99);
    };

    if (p.isPitcher && p.pitcher) {
      p.pitcher.stuff = applyStatGrowth(p.pitcher.stuff, delta, 25);
      p.pitcher.control = applyStatGrowth(p.pitcher.control, delta * 0.9, 25);
      p.pitcher.breaking = applyStatGrowth(p.pitcher.breaking, delta * 0.9, 25);
      if (delta > 0 && p.age <= (isElitePot ? 27 : 26)) {
        p.pitcher.stamina = applyStatGrowth(p.pitcher.stamina, delta * (isElitePot ? 0.45 : 0.25), 25);
      }
    } else if (p.batter) {
      p.batter.contact = applyStatGrowth(p.batter.contact, delta * 0.9, 25);
      p.batter.power = applyStatGrowth(p.batter.power, delta * 0.9, 25);
      p.batter.eye = applyStatGrowth(p.batter.eye, delta * 0.8, 25);
      p.batter.speed = applyStatGrowth(p.batter.speed, p.age > 28 ? -1.6 * agingMult : delta * 0.3, 20);
      if (delta > 0 && p.age <= (isElitePot ? 27 : 26)) {
        p.batter.defense = applyStatGrowth(p.batter.defense, delta * (isElitePot ? 0.35 : 0.2), 25);
      }
    }
    p.overall = calcOverall(p);
    // 잠재력 변동: 아카데미·성장곡선 옵션 반영 (인플레이션 억제)
    const potCurveBonus = p.age <= 24 ? (growthOpt === 'superstar' ? 0.9 : growthOpt === 'fast' ? 0.35 : 0) : 0;
    if (p.age <= 23 && academyLv >= 2) {
      p.potential = clamp(Math.round(p.potential + rand(-0.5, academyLv >= 3 ? 1.4 : 1.0) + potCurveBonus), 30, 99);
    } else if (p.age <= 25) {
      p.potential = clamp(Math.round(p.potential + rand(-1.2, 1.0) + potCurveBonus), 30, 99);
    } else if (p.age >= 31) {
      p.potential = Math.max(p.overall, p.potential - 1);
    }
    if (p.potential < p.overall) p.potential = p.overall;
    if (p.teamId !== null || p.stats.games > 0 || p.stats.ipOuts > 0 || (p.farmStats && p.farmStats.games > 0)) {
      p.seasonHistory = [
        ...(p.seasonHistory ?? []),
        {
          year: state.year,
          age: p.age - 1,
          teamId: p.teamId,
          teamName: team?.branding.shortName,
          position: p.position,
          ovrStart: histOvrStart,
          ovrEnd: p.overall,
          potStart: histPotStart,
          potEnd: p.potential,
          stats: { ...p.stats },
          rosterLevel: p.rosterLevel,
          farmStats: p.farmStats && p.farmStats.games > 0 ? { ...p.farmStats } : undefined,
        },
      ].slice(-30);
    }
    p.fatigue = 0;
    p.injuryDays = 0;
    p.emergencyRehabUsed = false;
    p.stats = emptyStats();

    // Retirement rule (includes GM-accepted mid-season retirements)
    const autoRetireAge = 39 + Math.floor(sciLv / 2);
    const shouldRetire =
      Boolean(p.retiringAfterSeason) ||
      p.age >= autoRetireAge ||
      (p.age >= 36 + Math.floor(sciLv / 2) && p.overall < 52) ||
      (p.teamId === null && p.age >= 33 && p.overall < 54);
    if (shouldRetire) {
      const careerLine = p.isPitcher
        ? `통산 ${p.careerStats.wins}승 ${p.careerStats.saves}세`
        : `통산 ${p.careerStats.hits}안타 ${p.careerStats.hr}홈런`;
      if (p.retiringAfterSeason || p.careerStats.hits >= 1500 || p.careerStats.wins >= 100 || p.careerStats.hr >= 220) {
        const tName = team?.branding.fullName ?? 'FA';
        state.retiredLegends.unshift({
          name: p.name,
          teamName: tName,
          year: state.year,
          line: p.isPitcher ? `통산 ${p.careerStats.wins}승` : `통산 ${p.careerStats.hits}안타 ${p.careerStats.hr}홈런`,
        });
        if (p.retiringAfterSeason && team?.isUser) {
          pushMediaArticle(state, state.day, 'board', `[은퇴식] ${p.name}, 시즌 종료와 함께 현역 은퇴`, 'neutral');
        }
        // Legend -> Coach chance for non-user players
        if (!team?.isUser && Math.random() < 0.45) {
          state.coachPool.unshift(generateCoach(p.isPitcher ? 'pitching' : 'hitting', clamp(p.overall, 58, 86), p));
        }
      }
      if (team?.isUser && (p.retiringAfterSeason || p.overall >= 54 || p.careerStats.games >= 120 || p.isFranchiseStar)) {
        const offer = createRetiredCoachOffer(p, state.year);
        offer.careerLine = careerLine;
        state.retiredCoachOffers = [...(state.retiredCoachOffers ?? []), offer];
        state.notifications.unshift({
          id: uid('n'),
          day: state.day,
          text: `[코치 제의] 은퇴한 ${p.name} 선수를 ${ROLE_LABELS_KO[offer.coach.role]}(능력 ${offer.coach.rating})로 영입할 수 있습니다!`,
          type: 'good',
        });
      }
      // Hall of Fame / Retired Number candidate for user team
      if (
        team?.isUser &&
        (p.isFranchiseStar ||
          (p.teamTenureYears ?? 0) >= 6 ||
          (p.awards?.length ?? 0) >= 2 ||
          p.careerStats.hits >= 1200 ||
          p.careerStats.hr >= 180 ||
          p.careerStats.wins >= 80 ||
          p.careerStats.saves >= 120)
      ) {
        const taken = new Set((team.retiredNumbers ?? []).map((r) => r.number));
        let suggested = getPlayerJerseyNumber(p);
        while (taken.has(suggested) && suggested < 99) suggested += 1;
        if (taken.has(suggested)) {
          suggested = 1;
          while (taken.has(suggested) && suggested < 99) suggested += 1;
        }
        const aw = p.awards ?? [];
        const parts: string[] = [];
        const mvps = aw.filter((a) => a.type === 'MVP').length;
        const ggs = aw.filter((a) => a.type === 'GG').length;
        const roys = aw.filter((a) => a.type === 'ROOKIE').length;
        const titles = aw.filter((a) => a.type === 'TITLE').length;
        if (mvps > 0) parts.push(`MVP ${mvps}`);
        if (roys > 0) parts.push(`신인왕`);
        if (ggs > 0) parts.push(`GG ${ggs}`);
        if (titles > 0) parts.push(`타이틀 ${titles}`);
        const cand: HofCandidate = {
          id: uid('hof'),
          playerId: p.id,
          playerName: p.name,
          position: p.position,
          suggestedNumber: suggested,
          retiredYear: state.year,
          careerLine,
          awardsSummary: parts.length > 0 ? parts.join(' · ') : undefined,
        };
        state.hofCandidates = [cand, ...(state.hofCandidates ?? [])].slice(0, 5);
        state.notifications.unshift({
          id: uid('n'),
          day: state.day,
          text: `[영구결번 후보] 은퇴한 ${p.name}(#${suggested}) 선수를 구단 영구결번·명예의 전당에 헌액할 수 있습니다!`,
          type: 'good',
        });
      }
      continue;
    }

    // Unsigned FA stays in faPool only (never in state.players)
    if (p.teamId === null) {
      p.salary = calcSuggestedSalary(p.overall, p.age, p.isForeign);
      p.teamTenureYears = 0;
      p.faGrade = calcFaGrade(p);
      newFAs.push(p);
      continue;
    }

    if ((p.contractYears <= 0 || p.retirementRefused) && !p.isForeign) {
      const faInfo = getFaEligibilityInfo(p);
      const prof = getContractPersonalityProfile(p, team);
      if (p.teamId && !faInfo.eligible && !p.retirementRefused) {
        // FA 미자격(최초 7년 미만 또는 재FA +4년 미만) → 소속팀과 1년 연봉 조정 재계약 (FA전 200% 상한 자동 적용)
        p.salary = calcExtensionSalary(p, 'annual', team);
        p.contractYears = 1;
      } else {
        p.salary = calcSuggestedSalary(p.overall, p.age, false);
        const lowLoyaltyExit = p.morale < 48 && p.personality.loyalty < 48;
        const mustFa = prof.mustTestFa || lowLoyaltyExit || Boolean(p.retirementRefused);
        const aiOverCap =
          Boolean(p.teamId && !team?.isUser) &&
          (() => {
            const tpTax = calcTeamTaxablePayroll(state.players.filter((x) => x.teamId === p.teamId));
            return tpTax.taxablePayroll > state.salaryCap * 1.1 && (team?.luxuryTaxStreak ?? 0) >= 1;
          })();
        const aiMinKeepOvr = aiOverCap ? 68 : 58;
        if (p.teamId && !team?.isUser && p.overall >= aiMinKeepOvr && !mustFa) {
          // AI auto-resign core players who don't insist on testing FA (cap-aware)
          p.contractYears = randInt(2, 4);
          p.lastFaServiceYear = p.serviceYears;
        } else {
          if (team?.isUser && p.retirementRefused) {
            pushMediaArticle(state, state.day, 'transfer', `[미계약 방출] ${p.name}, 은퇴 거부 후 FA 시장 진출`, 'neg');
          } else if (team?.isUser && prof.type === 'fa_seeker') {
            state.notifications.unshift({
              id: uid('n'),
              day: state.day,
              text: `[FA 신청] ${p.name}(${prof.label}) 선수가 시장 가치 평가를 위해 FA를 선언했습니다.`,
              type: 'warn',
            });
          } else if (team?.isUser && prof.type === 'contender_hunter' && prof.mustTestFa) {
            state.notifications.unshift({
              id: uid('n'),
              day: state.day,
              text: `[FA 신청] ${p.name}(${prof.label}) 선수가 우승 도전을 이유로 FA 시장에 나갔습니다.`,
              type: 'warn',
            });
          } else if (team?.isUser && lowLoyaltyExit) {
            state.notifications.unshift({
              id: uid('n'),
              day: state.day,
              text: `[로열티 이탈] ${p.name} 선수가 낮은 팀 충성도/사기로 재계약을 거부하고 FA 시장으로 떠났습니다.`,
              type: 'warn',
            });
          }
          p.lastFaServiceYear = p.serviceYears;
          p.faPrevTeamId = p.teamId;
          p.faGrade = calcFaGrade(p);
          p.retirementRefused = false;
          p.teamId = null;
          p.teamTenureYears = 0;
          newFAs.push(p);
          continue;
        }
      }
    } else if (p.contractYears <= 0 && p.isForeign) {
      if (p.teamId && !team?.isUser && p.overall >= 64 && Math.random() < 0.65) {
        p.contractYears = 1;
      } else if (team?.isUser) {
        // 유저 구단 외국인은 계약 만료 시 사라지지 않고 FA 시장으로 나와 재계약 가능
        state.notifications.unshift({
          id: uid('n'),
          day: state.day,
          text: `[외인 계약 만료] ${p.name} 선수의 계약이 끝나 FA 시장에 나왔습니다. 재계약하려면 FA 시장에서 다시 영입하세요.`,
          type: 'warn',
        });
        p.salary = calcExtensionSalary(p);
        p.faPrevTeamId = p.teamId;
        p.faGrade = 'C';
        p.teamId = null;
        p.teamTenureYears = 0;
        newFAs.push(p);
        continue;
      } else {
        continue; // foreign player leaves league
      }
    }
    survivors.push(p);
  }

  // Multi-year contract renegotiation demands (breakout growth / elite stats / award winners)
  state.contractDemands = [];
  const renegotiationCands = survivors
    .filter((p) => p.teamId === state.userTeamId && p.contractYears >= 2 && !p.retiringAfterSeason && p.serviceYears >= 2)
    .map((p) => {
      const marketSal = calcExtensionSalary(p);
      const lastHist = p.seasonHistory?.[p.seasonHistory.length - 1];
      const ovrGrowth = lastHist ? lastHist.ovrEnd - lastHist.ovrStart : 0;
      const gap = Math.round((marketSal - p.salary) * 10) / 10;
      const hasAward = (p.awards ?? []).some((a) => a.year === state.year);
      const st = lastHist?.stats;
      let isElite = false;
      let statLine = '';
      if (st) {
        if (!p.isPitcher && st.ab >= 240) {
          const m = getPlayerBattingMetrics(st);
          if (m.avg >= 0.315 || st.hr >= 24 || m.ops >= 0.9) {
            isElite = true;
            statLine = `${m.avg.toFixed(3)} ${st.hr}HR`;
          }
        } else if (p.isPitcher) {
          const m = getPlayerPitchingMetrics(st);
          if ((st.ipOuts >= 180 && (m.era <= 3.1 || st.wins >= 12)) || st.saves >= 25) {
            isElite = true;
            statLine = st.saves >= 25 ? `${st.saves}세 ERA ${m.era.toFixed(2)}` : `${st.wins}승 ERA ${m.era.toFixed(2)}`;
          }
        }
      }
      const isBreakout = ovrGrowth >= 4 && p.overall >= 63;
      const underpaid = marketSal >= p.salary * 1.35 && gap >= 1.5;
      if (!underpaid || (!hasAward && !isBreakout && !isElite)) return null;
      const reason: ContractRenegotiationDemand['reason'] = hasAward ? 'award' : isBreakout ? 'breakout' : 'eliteStats';
      return { p, marketSal, gap, ovrGrowth, reason, statLine };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 2);

  for (const cand of renegotiationCands) {
    const { p, marketSal, ovrGrowth, reason, statLine } = cand;
    let rawReq = Math.round((p.salary + (marketSal - p.salary) * 0.82) * 10) / 10;
    if (p.isForeign) {
      const foreignMax = p.isAsianQuota ? ASIAN_QUOTA_MAX_SALARY : FOREIGN_MAX_SALARY;
      rawReq = Math.min(rawReq, Math.round(p.salary * (1 + FOREIGN_RENEWAL_MAX_RAISE_RATE) * 10) / 10, foreignMax);
    }
    const requestedSalary = Math.max(Math.round((p.salary + 0.8) * 10) / 10, rawReq);
    const newContractYears = p.isForeign ? Math.max(p.contractYears, 2) : clamp(p.contractYears + 1, 3, 5);
    const signingBonus = Math.round(clamp((requestedSalary - p.salary) * 1.1, 1.0, 12.0) * 10) / 10;
    const parts: string[] = [];
    if (reason === 'award') parts.push('시즌 수상');
    if (ovrGrowth >= 4) parts.push(`OVR +${ovrGrowth} 급성장`);
    if (statLine) parts.push(statLine);
    const reasonSummary = parts.join(' · ') || `OVR ${p.overall} 활약`;
    state.contractDemands.push({
      id: uid('crd'),
      year: state.year,
      playerId: p.id,
      playerName: p.name,
      position: p.position,
      age: p.age,
      overall: p.overall,
      ovrGrowth,
      currentSalary: p.salary,
      remainingYears: p.contractYears,
      requestedSalary,
      signingBonus,
      newContractYears,
      reason,
      reasonSummary,
    });
    state.notifications.unshift({
      id: uid('n'),
      day: state.day,
      text: `[계약 재협상 요구] ${p.name}(${reasonSummary}): 연 ${p.salary}억 → ${requestedSalary}억 (${newContractYears}년 · 계약금 ${signingBonus}억)`,
      type: 'warn',
    });
  }

  // Posting requests (user team) & AI auto-posting (max 1 per offseason)
  const postingReqs: PostingRequest[] = [];
  const userPostingCand = survivors
    .filter((p) => p.teamId === state.userTeamId && !p.isForeign && !p.overseasReturn && p.age >= 24 && p.age <= 29 && p.serviceYears >= 5 && p.overall >= 72)
    .sort((a, b) => b.overall - a.overall)[0];
  if (userPostingCand && Math.random() < (userPostingCand.overall >= 76 ? 0.85 : 0.55)) {
    const targetLeague: 'MLB' | 'NPB' = userPostingCand.overall >= 75 ? 'MLB' : 'NPB';
    const postingFee = Math.round(clamp((userPostingCand.overall - 65) * 12 + (userPostingCand.fame ?? 50) * 0.4, 35, 190) * (targetLeague === 'MLB' ? 1.25 : 1));
    postingReqs.push({
      id: uid('post'),
      playerId: userPostingCand.id,
      playerName: userPostingCand.name,
      position: userPostingCand.position,
      age: userPostingCand.age,
      overall: userPostingCand.overall,
      targetLeague,
      postingFee,
      year: state.year,
    });
    state.notifications.unshift({
      id: uid('n'),
      day: state.day,
      text: `[포스팅 요청] ${userPostingCand.name}(OVR ${userPostingCand.overall}) 선수가 ${targetLeague} 진출을 요청했습니다! (예상 포스팅비 ${postingFee}억)`,
      type: 'good',
    });
  }
  state.postingRequests = postingReqs;

  const aiPostCand = survivors
    .filter((p) => p.teamId && p.teamId !== state.userTeamId && !p.isForeign && !p.overseasReturn && p.age >= 25 && p.age <= 28 && p.serviceYears >= 5 && p.overall >= 76)
    .sort((a, b) => b.overall - a.overall)[0];
  const postedIds = new Set<string>();
  if (aiPostCand && Math.random() < 0.25) {
    const originTeam = state.teams.find((t) => t.id === aiPostCand.teamId);
    if (originTeam) {
      const targetLeague: 'MLB' | 'NPB' = aiPostCand.overall >= 77 ? 'MLB' : 'NPB';
      const fee = Math.round(clamp((aiPostCand.overall - 65) * 12 + (aiPostCand.fame ?? 50) * 0.4, 35, 190) * (targetLeague === 'MLB' ? 1.25 : 1));
      originTeam.finances.cash = Math.round(clamp(originTeam.finances.cash + fee, -30, MAX_TEAM_CASH) * 10) / 10;
      postedIds.add(aiPostCand.id);
      state.postedPlayers = [
        ...(state.postedPlayers ?? []),
        {
          player: structuredClone(aiPostCand),
          targetLeague,
          postedYear: state.year,
          returnYear: state.year + randInt(3, 5),
          originTeamId: originTeam.id,
        },
      ];
      const msg = `[해외 포스팅] ${originTeam.branding.shortName} ${aiPostCand.name}, ${targetLeague} 진출! (포스팅비 ${fee}억)`;
      state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'info' });
      pushMediaArticle(state, state.day, 'transfer', msg, 'neutral');
    }
  }

  // Keep player pool healthy and cap free agents to avoid bloat (strictly deduplicated)
  state.players = postedIds.size > 0 ? survivors.filter((p) => !postedIds.has(p.id)) : survivors;

  // Posted players & general overseas returnees: origin team decides whether to accept (10% discount) or release to FA before season starts
  state.overseasReturnOffers = [];
  const releasedReturnees: Player[] = [];
  const stillAbroad: NonNullable<GameState['postedPlayers']> = [];
  interface ReturnCandidate {
    player: Player;
    originTeamId: string | null;
    source: 'posted' | 'returnee';
    sourceLeague: 'MLB' | 'NPB' | 'MiLB';
    marketSalary: number;
  }
  const returnCandidates: ReturnCandidate[] = [];

  for (const entry of state.postedPlayers ?? []) {
    if (entry.returnYear <= state.year + 1) {
      const rp = structuredClone(entry.player);
      rp.age = entry.player.age + Math.max(2, entry.returnYear - entry.postedYear);
      rp.overseasReturn = entry.targetLeague;
      rp.postedFromTeamId = entry.originTeamId;
      rp.loyaltyTeamId = entry.originTeamId;
      rp.faPrevTeamId = null;
      rp.faGrade = 'C';
      rp.isForeign = false;
      rp.stats = emptyStats();
      const marketSalary = calcSuggestedSalary(rp.overall, rp.age, false);
      rp.salary = marketSalary;
      returnCandidates.push({
        player: rp,
        originTeamId: entry.originTeamId,
        source: 'posted',
        sourceLeague: entry.targetLeague,
        marketSalary,
      });
    } else {
      stillAbroad.push(entry);
    }
  }
  state.postedPlayers = stillAbroad;

  const genReturnees = generateOverseasReturnees(undefined, state.teams.map((t) => t.id));
  for (const r of genReturnees) {
    returnCandidates.push({
      player: r,
      originTeamId: r.loyaltyTeamId ?? null,
      source: 'returnee',
      sourceLeague: r.overseasReturn ?? 'MLB',
      marketSalary: r.salary,
    });
  }

  for (const cand of returnCandidates) {
    const rp = cand.player;
    const offerSalary = Math.round(cand.marketSalary * 0.9 * 10) / 10;
    const contractYears = cand.source === 'posted' ? 2 : 3;
    const signingBonus = cand.source === 'posted' ? 0 : calcSigningBonus(offerSalary, contractYears, false);
    const originTeam = cand.originTeamId ? state.teams.find((t) => t.id === cand.originTeamId) : undefined;

    if (originTeam && originTeam.id === state.userTeamId) {
      state.overseasReturnOffers.push({
        id: uid('oro'),
        year: state.year + 1,
        originTeamId: originTeam.id,
        player: rp,
        source: cand.source,
        sourceLeague: cand.sourceLeague,
        offerSalary,
        marketSalary: cand.marketSalary,
        contractYears,
        signingBonus,
      });
      const srcLabel = cand.source === 'posted' ? '포스팅 복귀' : '해외파 리턴';
      const msg = `[${srcLabel} 결정] ${cand.sourceLeague} 출신 ${rp.name}(${rp.position}, OVR ${rp.overall}) 복귀 선언! 시즌 시작 전 원소속 복귀(연 ${offerSalary}억·${contractYears}년) 또는 FA 방출을 결정하세요.`;
      state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'warn' });
      pushMediaArticle(state, state.day, 'transfer', msg, 'neutral');
    } else if (originTeam) {
      const aiTax = calcTeamTaxablePayroll(state.players.filter((x) => x.teamId === originTeam.id), offerSalary);
      const accept =
        (cand.source === 'posted' && rp.overall >= 60) ||
        (rp.overall >= 66 &&
          originTeam.finances.cash >= signingBonus + 12 &&
          aiTax.taxablePayroll <= state.salaryCap * 1.15);
      if (accept) {
        if (signingBonus > 0) {
          originTeam.finances.cash = Math.round((originTeam.finances.cash - signingBonus) * 10) / 10;
          originTeam.finances.deadCapExpense = Math.round(((originTeam.finances.deadCapExpense ?? 0) + signingBonus) * 10) / 10;
        }
        const firstCount = state.players.filter((x) => x.teamId === originTeam.id && x.rosterLevel === 1).length;
        rp.teamId = originTeam.id;
        rp.salary = offerSalary;
        rp.contractYears = contractYears;
        rp.rosterLevel = firstCount < 28 ? 1 : 2;
        rp.signedYear = state.year + 1;
        rp.signingBonusPaid = signingBonus;
        rp.faPrevTeamId = null;
        rp.faGrade = undefined;
        state.players = state.players.filter((x) => x.id !== rp.id);
        state.players.push(rp);
        autoSetLineupAndRotation(originTeam, state.players);
        const tag = cand.source === 'posted' ? '포스팅 친정 복귀' : '해외파 원소속 복귀';
        const msg = `[${tag}] ${cand.sourceLeague} 출신 ${rp.name}(${rp.position}, OVR ${rp.overall}) 원소속 ${originTeam.branding.shortName} 복귀! (연 ${offerSalary}억·${contractYears}년 · 친정 10%↓)`;
        state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
        pushMediaArticle(state, state.day, 'transfer', msg, 'pos');
      } else {
        rp.teamId = null;
        rp.teamTenureYears = 0;
        rp.contractYears = 0;
        rp.salary = cand.marketSalary;
        rp.loyaltyTeamId = null;
        rp.postedFromTeamId = null;
        rp.faPrevTeamId = null;
        rp.faGrade = 'C';
        releasedReturnees.push(rp);
        const msg = `[해외파 FA 방출] ${originTeam.branding.shortName}, ${cand.sourceLeague} 출신 ${rp.name}(${rp.position}, OVR ${rp.overall}) 보류권 포기 → FA 시장 합류!`;
        state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'info' });
        pushMediaArticle(state, state.day, 'transfer', msg, 'neutral');
      }
    } else {
      rp.teamId = null;
      rp.teamTenureYears = 0;
      rp.contractYears = 0;
      rp.salary = cand.marketSalary;
      rp.faPrevTeamId = null;
      rp.faGrade = 'C';
      releasedReturnees.push(rp);
      const msg = `[해외파 리턴] ${cand.sourceLeague} 출신 ${rp.name}(${rp.position}, OVR ${rp.overall}) KBO 복귀 선언! FA 시장 합류`;
      state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
      pushMediaArticle(state, state.day, 'transfer', msg, 'pos');
    }
  }

  const faMap = new Map<string, Player>();
  for (const fa of [...releasedReturnees, ...newFAs]) {
    if (!faMap.has(fa.id)) faMap.set(fa.id, fa);
  }
  state.faPool = [...faMap.values()].sort((a, b) => (b.overseasReturn ? 1 : 0) - (a.overseasReturn ? 1 : 0) || b.overall - a.overall).slice(0, 60);
  assignAiBidsToFaPool(state);
  state.foreignPool = generateForeignPool();
  const userTeam = state.teams.find((t) => t.id === state.userTeamId)!;
  const userRegion = REGIONS.find((r) => r.id === userTeam.regionId) ?? REGIONS[0];
  const draftYear = state.year + 1;
  if (state.nextSuperstarYear === undefined) {
    state.nextSuperstarYear = draftYear + randInt(0, 1);
  }
  const spawnSuperstar = draftYear >= state.nextSuperstarYear;
  if (spawnSuperstar) {
    state.nextSuperstarYear = draftYear + randInt(2, 3);
  }
  state.draftPool = generateDraftPool(
    draftYear,
    userRegion.province,
    getYouthAcademyLevel(userTeam.facilities),
    hasUnlock(state, 'legend_draft_pool'),
    spawnSuperstar,
  );
  if (spawnSuperstar) {
    const ss = state.draftPool.find((p) => p.isSuperstarProspect);
    if (ss) {
      const msg = `[세대급 슈퍼스타 등장!] ${ss.name}(${ss.position}, ${ss.age}세, OVR ${ss.overall}) 올해 신인 드래프트 참가 선언!`;
      state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
      pushMediaArticle(state, state.day, 'board', msg, 'pos');
    }
  }
  state.draftRound = 1;
  state.draftPicksMade = 0;
  state.draftOrder = undefined;
  state.draftLotteryBalls = undefined;
  state.regionalPickUsed = false;
  state.vipOverseasAuction = generateVipOverseasAuction(state);

  // Prepare offers for user team
  state.offers = generateSponsorOffers(
    userTeam,
    userRegion,
    state.archives.length,
    hasUnlock(state, 'legend_sponsor_slot'),
    getClubReputation(state, userTeam).score,
  );

  for (const t of state.teams) {
    t.springCampTier = undefined;
    t.campaignCooldowns = { cfDay: -30, varietyDay: -30, fanEventDay: -30, farmClinicDay: -30 };
  }

  // Refresh coach market every offseason while preserving retired legend coaches
  const existingLegendCoaches = (state.coachPool ?? []).filter((c) => Boolean(c.formerPlayerId));
  state.coachPool = generateCoachPool(existingLegendCoaches);

  // Unlock stove-league offseason trades
  state.tradeDeadlinePassed = false;

  state.phase = 'offseason';
  state.offseasonStep = 'summary';
  state.offseasonMonthsDone = 0;
  state.coachPoachOffers = [];
  maybeGenerateCoachPoachOffer(state, state.day);
  state.notifications.unshift({
    id: uid('n'),
    day: state.day,
    text: `${state.year} 시즌 종료! 우승: ${champion.branding.fullName}. 스토브리그가 열렸습니다. (트레이드·코치 시장 갱신)`,
    type: 'good',
  });
}

/** AI 1군 로스터를 타자 15명 · 투수 13명(총 28명, 부상자 제외)으로 자동 균형 보충/조정 */
function balanceAiFirstTeamRoster(team: Team, players: Player[], preferRested = false): void {
  const tp = players.filter((p) => p.teamId === team.id);
  const byCallupPriority = (a: Player, b: Player) => {
    if (preferRested) {
      const aRest = a.fatigue < 75 ? 12 : 0;
      const bRest = b.fatigue < 75 ? 12 : 0;
      return (b.overall + bRest - b.fatigue * 0.12) - (a.overall + aRest - a.fatigue * 0.12);
    }
    return b.overall - a.overall;
  };

  // 1) 부상 1군 선수를 건강한 2군 선수가 있으면 우선 말소
  for (const p of tp) {
    if (p.rosterLevel === 1 && p.injuryDays > 0) {
      const hasHealthySub = tp.some((x) => x.rosterLevel === 2 && x.injuryDays === 0 && x.isPitcher === p.isPitcher);
      if (hasHealthySub) p.rosterLevel = 2;
    }
  }

  // 2) 1군 타자 15명까지 보충 (미커버 수비 포지션 우선)
  const defPositions: Position[] = ['C', 'SS', 'CF', '2B', '3B', '1B', 'LF', 'RF'];
  let l1Bats = tp.filter((p) => p.rosterLevel === 1 && !p.isPitcher && p.injuryDays === 0);
  while (l1Bats.length < 15) {
    const cands = tp.filter((p) => p.rosterLevel === 2 && !p.isPitcher && p.injuryDays === 0);
    if (cands.length === 0) break;
    const covered = new Set(l1Bats.map((p) => p.primaryPosition ?? p.position));
    const missingPos = defPositions.find((pos) => !covered.has(pos));
    const pickBat =
      (missingPos
        ? [...cands].filter((p) => (p.primaryPosition ?? p.position) === missingPos).sort(byCallupPriority)[0]
        : undefined) ?? [...cands].sort(byCallupPriority)[0];
    if (!pickBat) break;
    pickBat.rosterLevel = 1;
    l1Bats.push(pickBat);
  }

  // 3) 1군 투수 13명까지 보충 (SP 최소 5명 우선 확보)
  let l1Pits = tp.filter((p) => p.rosterLevel === 1 && p.isPitcher && p.injuryDays === 0);
  while (l1Pits.length < 13) {
    const cands = tp.filter((p) => p.rosterLevel === 2 && p.isPitcher && p.injuryDays === 0);
    if (cands.length === 0) break;
    const spCount = l1Pits.filter((p) => p.position === 'SP').length;
    const pickPit =
      (spCount < 5 ? [...cands].filter((p) => p.position === 'SP').sort(byCallupPriority)[0] : undefined) ??
      [...cands].sort(byCallupPriority)[0];
    if (!pickPit) break;
    pickPit.rosterLevel = 1;
    l1Pits.push(pickPit);
  }

  // 4) 과잉 1군 인원 말소 (타자 15 / 투수 13 / 총 28 유지)
  const trimGroup = (isPit: boolean, maxCount: number) => {
    const grp = tp.filter((p) => p.rosterLevel === 1 && p.isPitcher === isPit).sort((a, b) => a.overall - b.overall);
    let over = grp.length - maxCount;
    for (const p of grp) {
      if (over <= 0) break;
      if (!p.isForeign || p.injuryDays > 0) {
        p.rosterLevel = 2;
        over -= 1;
      }
    }
  };
  trimGroup(false, 15);
  trimGroup(true, 13);
  const level1 = tp.filter((p) => p.rosterLevel === 1).sort((a, b) => a.overall - b.overall);
  let overflow = level1.length - 28;
  for (let i = 0; i < level1.length && overflow > 0; i++) {
    if (!level1[i].isForeign || level1[i].injuryDays > 0) {
      level1[i].rosterLevel = 2;
      overflow -= 1;
    }
  }

  autoSetLineupAndRotation(team, players);
}

export function repairAiRosters(state: GameState): void {
  const minPos: Position[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'SP', 'SP', 'SP', 'SP', 'SP', 'RP', 'RP', 'RP', 'RP'];
  for (const t of state.teams) {
    if (t.isUser) continue;
    const tp = state.players.filter((p) => p.teamId === t.id);
    for (const pos of minPos) {
      const count = tp.filter((p) => p.position === pos).length;
      const needed = pos === 'SP' ? 7 : pos === 'RP' ? 9 : pos === 'C' || pos === 'SS' || pos === 'CF' ? 2 : 1;
      if (count < needed) {
        const replacement = generatePlayer({
          teamId: t.id,
          position: pos,
          age: randInt(20, 27),
          meanOvr: 52,
          rosterLevel: count === 0 ? 1 : 2,
          salary: 0.4,
        });
        state.players.push(replacement);
        tp.push(replacement);
      }
    }
    // AI teams actively sign foreign players up to 2~3 slots (respecting budget & Asian overflow rule)
    let fCount = tp.filter((p) => p.isForeign).length;
    let asiaCount = tp.filter((p) => p.isAsianQuota).length;
    const targetForeign = t.aiMode === 'winNow' ? 3 : 2;
    while (fCount < targetForeign && t.finances.cash >= 10) {
      const maxAffordable = Math.max(8, t.finances.cash * 0.45);
      let pickIdx = state.foreignPool.findIndex((fp) => fp.salary <= maxAffordable && fp.overall >= 58);
      if (pickIdx < 0) pickIdx = state.foreignPool.findIndex((fp) => fp.overall >= 58);
      if (pickIdx >= 0) {
        const [signed] = state.foreignPool.splice(pickIdx, 1);
        if (signed.isAsianQuota) {
          if (asiaCount >= 1) signed.isAsianQuota = false;
          else asiaCount += 1;
        }
        signed.teamId = t.id;
        signed.rosterLevel = 1;
        signed.contractYears = 1;
        signed.kboForeignSeasons = signed.kboForeignSeasons ?? 0;
        state.players = state.players.filter((x) => x.id !== signed.id);
        state.players.push(signed);
        tp.push(signed);
      } else {
        const pos: Position = fCount === 0 ? 'SP' : 'LF';
        const signed = generatePlayer({ teamId: t.id, position: pos, age: randInt(25, 30), meanOvr: 66, stdOvr: 4.5, isForeign: true, rosterLevel: 1 });
        signed.kboForeignSeasons = 0;
        state.players.push(signed);
        tp.push(signed);
      }
      fCount += 1;
    }
    // AI competitive FA signing (up to 2 signings, cap-aware & healthier budget threshold!)
    for (let faTry = 0; faTry < 2; faTry += 1) {
      if (t.finances.cash < 18 || state.faPool.length === 0) break;
      if (faTry === 0 && t.aiMode !== 'winNow' && Math.random() >= 0.72) break;
      if (faTry === 1 && t.aiMode !== 'winNow' && Math.random() >= 0.35) break;
      const targetNeed = getTeamWeakestPosition(t, state.players);
      const maxFaSal = Math.max(12, t.finances.cash * 0.55);
      const canFitCap = (sal: number) => calcTeamTaxablePayroll(tp, sal).taxablePayroll <= state.salaryCap * 1.15;
      const idx = state.faPool.findIndex((fa) => fa.position === targetNeed && fa.salary <= maxFaSal && canFitCap(fa.salary));
      const bestIdx =
        idx >= 0
          ? idx
          : state.faPool.findIndex((fa) => fa.overall >= 60 && fa.salary <= maxFaSal && canFitCap(fa.salary));
      if (bestIdx < 0) break;
      const [signed] = state.faPool.splice(bestIdx, 1);
      const prevTeamId = signed.faPrevTeamId;
      const grade = signed.faGrade ?? calcFaGrade(signed);
      signed.teamId = t.id;
      signed.rosterLevel = 1;
      signed.contractYears = 3;
      if (!signed.isForeign) signed.lastFaServiceYear = signed.serviceYears;
      signed.faPrevTeamId = null;
      signed.faGrade = undefined;
      state.players = state.players.filter((x) => x.id !== signed.id);
      state.players.push(signed);
      tp.push(signed);
      if (prevTeamId && prevTeamId !== t.id && (grade === 'A' || grade === 'B')) {
        const comp = calcFaCompAmounts(signed.salary, grade);
        if (prevTeamId === state.userTeamId) {
          const prot = getProtected20Ids(t.id, state.players);
          const cands = state.players
            .filter((x) => x.teamId === t.id && !x.isForeign && x.id !== signed.id && !prot.has(x.id))
            .sort((a, b) => (b.overall * 0.6 + b.potential * 0.4) - (a.overall * 0.6 + a.potential * 0.4))
            .slice(0, 4)
            .map((x) => x.id);
          const offer: FaCompOffer = {
            id: uid('fac'),
            faPlayerName: signed.name,
            faGrade: grade,
            faSalary: signed.salary,
            signingTeamId: t.id,
            signingTeamName: t.branding.shortName,
            cashOnlyAmount: comp.cashOnly,
            cashWithPlayerAmount: comp.cashWithPlayer,
            candidatePlayerIds: cands,
          };
          state.faCompOffers = [...(state.faCompOffers ?? []), offer];
          state.notifications.unshift({
            id: uid('n'),
            day: state.day,
            text: `[FA 보상 선택] ${t.branding.shortName}에 ${signed.name}(${grade}등급) 이적! 보상선수 또는 보상금(${comp.cashOnly}억)을 선택하세요.`,
            type: 'warn',
          });
        } else {
          const prevTeam = state.teams.find((x) => x.id === prevTeamId);
          if (prevTeam) {
            t.finances.cash = Math.round(clamp(t.finances.cash - comp.cashOnly, -30, MAX_TEAM_CASH) * 10) / 10;
            prevTeam.finances.cash = Math.round(clamp(prevTeam.finances.cash + comp.cashOnly, -30, MAX_TEAM_CASH) * 10) / 10;
          }
        }
      }
      state.notifications.unshift({
        id: uid('n'),
        day: state.day,
        text: `[FA 계약] ${t.branding.shortName}, ${signed.name}(${signed.position}, OVR ${signed.overall}) 영입`,
        type: 'info',
      });
    }
    balanceAiFirstTeamRoster(t, state.players);
  }
}

export function manageUserTeamByManager(state: GameState, day: number): void {
  const team = state.teams.find((t) => t.id === state.userTeamId);
  if (!team || team.controlMode !== 'delegated') return;
  const tp = state.players.filter((p) => p.teamId === team.id);
  const forced = new Set((team.forcedStarterIds ?? []).slice(0, 2));
  const mgr = team.coaches.find((c) => c.role === 'manager');

  // Ensure forced starters are in 1군
  for (const id of forced) {
    const p = tp.find((x) => x.id === id);
    if (p && p.rosterLevel !== 1 && p.injuryDays === 0) {
      p.rosterLevel = 1;
    }
  }

  // Demote injured non-forced 1군 players (do NOT demote healthy lineup/rotation players for fatigue)
  const protectedLineup = new Set([...team.lineupIds, ...team.rotationIds, ...(team.closerId ? [team.closerId] : [])]);
  for (const p of tp) {
    if (p.rosterLevel === 1 && !forced.has(p.id) && (p.injuryDays > 0 || (!protectedLineup.has(p.id) && p.fatigue >= 82))) {
      const sub = tp
        .filter((x) => x.rosterLevel === 2 && x.injuryDays === 0 && x.isPitcher === p.isPitcher && x.fatigue < 45)
        .sort((a, b) => b.overall - a.overall)[0];
      if (sub) {
        p.rosterLevel = 2;
        sub.rosterLevel = 1;
      }
    }
  }

  // Trim 1군 balanced at max 28 players (15 batters / 13 pitchers, protecting forced starters & user's lineup/rotation)
  const trimUserGroup = (isPit: boolean, maxCount: number) => {
    const grp = tp
      .filter((p) => p.rosterLevel === 1 && p.isPitcher === isPit && !forced.has(p.id) && !protectedLineup.has(p.id))
      .sort((a, b) => a.overall - b.overall);
    let over = tp.filter((p) => p.rosterLevel === 1 && p.isPitcher === isPit).length - maxCount;
    for (const p of grp) {
      if (over <= 0) break;
      if (!p.isForeign) {
        p.rosterLevel = 2;
        over -= 1;
      }
    }
  };
  trimUserGroup(false, 15);
  trimUserGroup(true, 13);
  const level1 = tp
    .filter((p) => p.rosterLevel === 1 && !forced.has(p.id) && !protectedLineup.has(p.id))
    .sort((a, b) => a.overall - b.overall);
  let totalL1 = tp.filter((p) => p.rosterLevel === 1).length;
  for (const p of level1) {
    if (totalL1 <= 28) break;
    if (!p.isForeign) {
      p.rosterLevel = 2;
      totalL1 -= 1;
    }
  }

  // Preserve user's manual lineup order, positions & rotation; only patch vacant/injured slots
  preserveAndPatchLineupAndRotation(team, state.players);
  if (forced.size > 0) {
    let friction = false;
    for (const id of forced) {
      const fp = tp.find((x) => x.id === id && x.injuryDays === 0);
      if (!fp) continue;
      if (!fp.isPitcher && !team.lineupIds.includes(fp.id)) {
        const bumpedId = team.lineupIds[team.lineupIds.length - 1];
        const bumped = tp.find((x) => x.id === bumpedId);
        team.lineupIds[team.lineupIds.length - 1] = fp.id;
        if (bumped && bumped.overall > fp.overall + 3) {
          friction = true;
          bumped.morale = clamp(bumped.morale - 6, 15, 99);
          if (bumped.morale < 52 && bumped.personality.loyalty < 55 && !bumped.tradeRequested) {
            bumped.tradeRequested = true;
            bumped.onTradeBlock = true;
            state.notifications.unshift({
              id: uid('n'),
              day,
              text: `[선수 불만] ${bumped.name}, 선발 제외 불만으로 트레이드 요청!`,
              type: 'warn',
            });
          }
        }
      } else if (fp.isPitcher && !team.rotationIds.includes(fp.id) && team.closerId !== fp.id) {
        if (fp.preferredRole === 'CL') team.closerId = fp.id;
        else team.rotationIds[team.rotationIds.length - 1] = fp.id;
        friction = true;
      }
    }
    if (mgr && friction) {
      mgr.satisfaction = clamp(mgr.satisfaction - 3.5, 10, 100);
      if (mgr.satisfaction < 55 && Math.random() < 0.35) {
        state.notifications.unshift({
          id: uid('n'),
          day,
          text: `[감독 불만] ${mgr.name} 감독: "프런트의 과도한 선발 개입이 팀 운영을 어렵게 합니다."`,
          type: 'warn',
        });
      }
    }
  } else if (mgr) {
    mgr.satisfaction = clamp(mgr.satisfaction + 0.6, 10, 100);
  }
}

export function getTeamPowerRatings(
  state: GameState,
  team: Team,
): { overall: number; batting: number; pitching: number; defense: number; speed: number; coaching: number } {
  const tp = state.players.filter((p) => p.teamId === team.id);
  const firstBats = tp.filter((p) => !p.isPitcher && p.rosterLevel === 1);
  const bats = firstBats.length >= 9 ? firstBats : tp.filter((p) => !p.isPitcher);
  const firstPits = tp.filter((p) => p.isPitcher && p.rosterLevel === 1);
  const pits = firstPits.length >= 5 ? firstPits : tp.filter((p) => p.isPitcher);

  const batting =
    bats.length > 0
      ? Math.round(
          bats.reduce((s, p) => {
            const b = p.batter!;
            return s + (b.contact * 0.4 + b.power * 0.35 + b.eye * 0.25);
          }, 0) / bats.length,
        )
      : 50;
  const defense =
    bats.length > 0
      ? Math.round(bats.reduce((s, p) => s + getEffectiveDefense(p).effective, 0) / bats.length)
      : 50;
  const speed =
    bats.length > 0 ? Math.round(bats.reduce((s, p) => s + (p.batter?.speed ?? 50), 0) / bats.length) : 50;
  const pitching =
    pits.length > 0 ? Math.round(pits.reduce((s, p) => s + p.overall, 0) / pits.length) : 50;
  const coaching =
    team.coaches.length > 0
      ? Math.round(team.coaches.reduce((s, c) => s + c.rating, 0) / team.coaches.length)
      : 55;
  const overall = Math.round(batting * 0.34 + pitching * 0.36 + defense * 0.14 + speed * 0.06 + coaching * 0.1);
  return { overall, batting, pitching, defense, speed, coaching };
}

export interface IncomeForecastRow {
  label: string;
  year: number;
  revenue: number;
  ticketGoods: number;
  business: number;
  tv: number;
  sponsors: number;
  sponsorBonus: number;
  payroll: number;
  coaches: number;
  upkeep: number;
  luxuryTax: number;
  profitTax: number;
  deadCap: number;
  net: number;
  projectedCash: number;
}

export function getIncomeForecast(state: GameState, team: Team): IncomeForecastRow[] {
  const tp = state.players.filter((p) => p.teamId === team.id);
  const homeGamesPlayed = state.schedule.filter((g) => g.played && g.homeId === team.id).length;
  const biz = team.businessUpgrades;

  // Estimate 72 home games using playGame's exact formula
  const homeRegion = REGIONS.find((r) => r.id === team.regionId) ?? REGIONS[0];
  const capacity = getStadiumCapacity(team.facilities);
  const gamesPlayed = team.record.wins + team.record.losses;
  const winBoost = state.phase !== 'offseason' && gamesPlayed > 10 ? 0.8 + (team.record.wins / gamesPlayed) * 0.55 : 1.0;
  const fameAvg = getTeamFame(team, state.players);
  const fameBoost = 0.86 + (fameAvg / 100) * 0.34;
  const localCount = tp.filter(
    (p) => p.rosterLevel === 1 && isSameProvince(p, team.regionId),
  ).length;
  const localBoost = 1 + Math.min(0.14, localCount * 0.02);
  const retiredBoost = 1 + Math.min(0.12, (team.retiredNumbers?.length ?? 0) * 0.015);
  const heritageBoost = 1 + (team.facilities.museumLevel ?? 0) * 0.03 + (team.facilities.statuesCount ?? 0) * 0.015;
  const landmarkBoost = 1 + (team.facilities.landmarkStage ?? 0) * 0.04;
  const sizeDrag = capacity > 22000 ? 1 / (1 + Math.pow((capacity - 22000) / 48000, 1.15) * 0.55) : 1.0;
  const homeFanInt = team.fanInterest ?? Math.round(clamp(homeRegion.baseballInterest * 50, 25, 85));
  const fanDrive = (team.fanLoyalty * 0.55 + homeFanInt * 0.45) / 100;
  const fillRate = clamp(
    (0.24 + fanDrive * 0.44 + (team.facilities.amenitiesLevel - 1) * 0.04) *
      homeRegion.marketScore *
      (0.75 + homeRegion.baseballInterest * 0.25) *
      0.68 *
      sizeDrag *
      winBoost *
      fameBoost *
      localBoost *
      retiredBoost *
      heritageBoost *
      landmarkBoost *
      getOwnCorpModifiers(team).attendMult,
    0.18,
    0.98,
  );
  const estAttPerGame = Math.round(capacity * fillRate);
  const ticketPrice =
    0.000074 +
    (team.facilities.amenitiesLevel - 1) * 0.000012 +
    (team.facilities.superDome ? 0.000015 : 0);
  const corpMod = getOwnCorpModifiers(team);
  const fallbackTicketGoods =
    estAttPerGame *
    (ticketPrice +
      (0.000018 + (team.fanLoyalty / 100) * 0.000018 + (fameAvg / 100) * 0.000012) * heritageBoost * corpMod.goodsBizMult) *
    72;
  const landmarkIncome = LANDMARK_ANNUAL_INCOME[clamp(team.facilities.landmarkStage ?? 0, 0, 3)] * corpMod.goodsBizMult;
  const fallbackBusiness =
    (biz
      ? (estAttPerGame * (biz.goodsShop * 0.0000085 * (team.fanLoyalty / 100)) +
          estAttPerGame * (biz.foodCourt * 0.0000105) +
          estAttPerGame * (biz.vipLounge * 0.000012 * winBoost) +
          biz.ottChannel * 0.026 * (fanDrive / 0.65) * (fameAvg / 50)) *
        72 *
        corpMod.goodsBizMult
      : 0) + landmarkIncome;

  let estTicketGoods: number;
  let estBusiness: number;
  if (state.phase === 'postseason') {
    estTicketGoods = team.finances.ticketIncome + team.finances.goodsIncome;
    estBusiness = (team.finances.businessIncome ?? 0) + landmarkIncome;
  } else if (state.phase === 'regular' && homeGamesPlayed >= 3) {
    const paceFactor = 72 / homeGamesPlayed;
    estTicketGoods = (team.finances.ticketIncome + team.finances.goodsIncome) * paceFactor;
    estBusiness = (team.finances.businessIncome ?? 0) * paceFactor + landmarkIncome;
  } else {
    estTicketGoods = fallbackTicketGoods;
    estBusiness = fallbackBusiness;
  }

  // Currently achieved sponsor bonuses for the ongoing season
  const isOffseason = state.phase === 'offseason';
  let currentSponsorBonus = 0;
  if (!isOffseason) {
    const standings = getStandings(state.teams);
    const rank = Math.max(1, standings.findIndex((t) => t.id === team.id) + 1);
    const subBonus = team.subSponsors.reduce((acc, s) => {
      if (s.bonusGoalType && s.bonusGoalType !== 'none') {
        return acc + (getSponsorGoalProgress(state, team, s.bonusGoalType).achieved ? s.bonusAmount : 0);
      }
      if (s.bonusCondition === 'postseason' && rank <= 5) return acc + s.bonusAmount;
      if (s.bonusCondition === 'attendance' && team.finances.totalAttendance > 700000) return acc + s.bonusAmount;
      return acc;
    }, 0);
    const namingBonus =
      team.namingSponsor.bonusGoalType === 'champion'
        ? 0
        : team.namingSponsor.bonusGoalType && team.namingSponsor.bonusGoalType !== 'none'
        ? getSponsorGoalProgress(state, team, team.namingSponsor.bonusGoalType).achieved
          ? team.namingSponsor.bonusAmount
          : 0
        : (team.namingSponsor.bonusTarget === 'fiveHundred' && team.record.wins >= 72) ||
          (team.namingSponsor.bonusTarget === 'postseason' && rank <= 5)
        ? team.namingSponsor.bonusAmount
        : 0;
    const stadiumBonus =
      team.stadiumDeal && team.stadiumDeal.bonusGoalType && team.stadiumDeal.bonusGoalType !== 'none' && team.stadiumDeal.bonusAmount
        ? getSponsorGoalProgress(state, team, team.stadiumDeal.bonusGoalType).achieved
          ? team.stadiumDeal.bonusAmount
          : 0
        : 0;
    currentSponsorBonus = Math.round((namingBonus + (subBonus + stadiumBonus) * corpMod.adRevMult) * 10) / 10;
  }

  const tv = Math.round(28 * corpMod.adRevMult * 10) / 10;
  const coachExp = Math.round(team.coaches.reduce((a, c) => a + c.salary, 0) * corpMod.costCutMult * 10) / 10;
  const upkeep = Math.round(calcFacilityUpkeep(team.facilities, biz) * corpMod.costCutMult * 10) / 10;

  const rows: IncomeForecastRow[] = [];
  let runningCash = team.finances.cash;
  let taxStreak = team.luxuryTaxStreak ?? 0;
  const baseYear = isOffseason ? state.year + 1 : state.year;

  for (let offset = 0; offset < 3; offset++) {
    const activeTp = tp.filter((p) => p.contractYears > offset);
    const tpTax = calcTeamTaxablePayroll(activeTp);
    const payroll = tpTax.totalPayroll;
    const naming =
      team.namingSponsor.isOwnCorp || team.namingSponsor.tier === 1 || team.namingSponsor.yearsLeft > offset
        ? team.namingSponsor.annualSupport
        : 0;
    const stadium = team.stadiumDeal && team.stadiumDeal.yearsLeft > offset ? team.stadiumDeal.annualFee : 0;
    const subs = team.subSponsors
      .filter((s) => s.yearsLeft > offset)
      .reduce((a, s) => a + s.annualFee, 0);
    const sponsors = Math.round((naming + (stadium + subs) * corpMod.adRevMult) * 10) / 10;
    const sponsorBonus = !isOffseason && offset === 0 ? currentSponsorBonus : 0;
    const deadCap = !isOffseason && offset === 0 ? team.finances.deadCapExpense ?? 0 : 0;
    const capForYear = state.salaryCap + offset * 5;
    const lux = calcProgressiveLuxuryTax(tpTax.taxablePayroll, capForYear, taxStreak, corpMod.luxuryTaxMult);
    const luxuryTax = lux.totalTax;
    taxStreak = lux.overAmount > 0 ? taxStreak + 1 : 0;
    const ticketGoods = Math.round(estTicketGoods * 10) / 10;
    const business = Math.round(estBusiness * 10) / 10;
    const revenue = Math.round((ticketGoods + business + tv + sponsors + sponsorBonus) * 10) / 10;
    const baseExpense = Math.round((payroll + coachExp + upkeep + luxuryTax + deadCap) * 10) / 10;
    const grossNet = Math.round((revenue - baseExpense) * 10) / 10;
    const corpTaxInfo = calcCorporateProfitTax(grossNet, runningCash);
    const profitTax = corpTaxInfo.total;
    const net = Math.round((grossNet - profitTax) * 10) / 10;
    // deadCap is already deducted from cash immediately on release/cancellation
    runningCash = Math.round(clamp(runningCash + (net + deadCap), -30, MAX_TEAM_CASH) * 10) / 10;
    const targetYear = baseYear + offset;
    rows.push({
      label: isOffseason
        ? offset === 0
          ? '내년(예상)'
          : `+${offset + 1}년(${targetYear})`
        : offset === 0
        ? '올해(예상)'
        : `+${offset}년(${targetYear})`,
      year: targetYear,
      revenue,
      ticketGoods,
      business,
      tv,
      sponsors,
      sponsorBonus,
      payroll: Math.round(payroll * 10) / 10,
      coaches: Math.round(coachExp * 10) / 10,
      upkeep: Math.round(upkeep * 10) / 10,
      luxuryTax,
      profitTax,
      deadCap: Math.round(deadCap * 10) / 10,
      net,
      projectedCash: runningCash,
    });
  }
  return rows;
}

function getTargetDraftYears(state: GameState): number[] {
  const currentDraftDone =
    state.phase === 'offseason' &&
    (state.draftPool.length === 0 ||
      (Boolean(state.draftOrder) && state.draftPicksMade >= state.draftOrder!.length * 3));
  if (currentDraftDone) {
    return [state.year + 1, state.year + 2];
  }
  return [state.year, state.year + 1];
}

function buildMissingDraftPicks(state: GameState, existing: DraftPickAsset[]): DraftPickAsset[] {
  const years = getTargetDraftYears(state);
  const existingIds = new Set(existing.map((pk) => pk.id));
  const additions: DraftPickAsset[] = [];
  for (const year of years) {
    for (const round of [1, 2, 3] as const) {
      for (const team of state.teams) {
        const id = `pick-${year}-r${round}-${team.id}`;
        if (!existingIds.has(id)) {
          additions.push({
            id,
            year,
            round,
            originalTeamId: team.id,
            ownerTeamId: team.id,
          });
          existingIds.add(id);
        }
      }
    }
  }
  return additions;
}

export function ensureDraftPicks(state: GameState): DraftPickAsset[] {
  const current = state.draftPicks ?? [];
  const additions = buildMissingDraftPicks(state, current);
  if (!state.draftPicks || additions.length > 0) {
    state.draftPicks = [...current, ...additions];
  }
  return state.draftPicks;
}

export function isDraftPickTradable(pick: DraftPickAsset, state: GameState): boolean {
  if (pick.year < state.year) return false;
  if (pick.year > state.year) return true;
  // pick.year === state.year
  if (state.phase !== 'offseason') return true;
  if (state.draftPool.length === 0) return false;
  if (!state.draftOrder) return true;
  const slot = state.draftOrder.indexOf(pick.originalTeamId);
  if (slot < 0) return false;
  const exactPickIdx = (pick.round - 1) * state.draftOrder.length + slot;
  return exactPickIdx >= state.draftPicksMade;
}

/** Pure non-mutating helper safe to call during React render. */
export function listTradableTeamPicks(state: GameState, ownerTeamId: string): DraftPickAsset[] {
  const base = state.draftPicks ?? [];
  const pool = [...base, ...buildMissingDraftPicks(state, base)];
  const maxYear = Math.max(...getTargetDraftYears(state));
  const standings = getStandings(state.teams);
  const rankMap = new Map(standings.map((t, i) => [t.id, i + 1]));

  return pool
    .filter((pk) => pk.ownerTeamId === ownerTeamId && pk.year <= maxYear && isDraftPickTradable(pk, state))
    .sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      if (a.round !== b.round) return a.round - b.round;
      // Higher draft slot (worse team rank) first
      return (rankMap.get(b.originalTeamId) ?? 5) - (rankMap.get(a.originalTeamId) ?? 5);
    });
}

export function getDraftSlotOwner(
  state: GameState,
  pickIndex: number,
): { originalTeamId: string; ownerTeamId: string; round: number; slotInRound: number } {
  const order = state.draftOrder ?? [];
  const n = order.length;
  if (n === 0) {
    return { originalTeamId: '', ownerTeamId: '', round: 1, slotInRound: 0 };
  }
  const round = Math.floor(pickIndex / n) + 1;
  const slotInRound = pickIndex % n;
  const originalTeamId = order[slotInRound];
  let ownerTeamId = originalTeamId;
  if (round <= 3) {
    const match = (state.draftPicks ?? []).find(
      (pk) => pk.year === state.year && pk.round === round && pk.originalTeamId === originalTeamId,
    );
    if (match) {
      ownerTeamId = match.ownerTeamId;
    }
  }
  return { originalTeamId, ownerTeamId, round, slotInRound };
}

export function calcDraftPickValue(
  pick: DraftPickAsset,
  state: GameState,
  aiMode: Team['aiMode'],
): number {
  const teamCount = Math.max(1, state.teams.length);
  let expectedSlot = Math.ceil(teamCount / 2);
  if (pick.year === state.year && state.draftOrder && state.draftOrder.length > 0) {
    const idx = state.draftOrder.indexOf(pick.originalTeamId);
    if (idx >= 0) expectedSlot = idx + 1;
  } else {
    const standings = getStandings(state.teams);
    const rank = standings.findIndex((t) => t.id === pick.originalTeamId) + 1;
    if (rank > 0) expectedSlot = teamCount + 1 - rank; // worst team = #1 overall
  }
  const slotQuality = clamp(teamCount + 1 - expectedSlot, 1, 10); // 10 for #1 overall, 1 for last
  let val =
    pick.round === 1
      ? 28 + slotQuality * 3
      : pick.round === 2
      ? 14 + slotQuality * 1.6
      : 6 + slotQuality * 0.8;
  if (pick.year > state.year) {
    val *= 0.9;
  }
  const modeMult = aiMode === 'rebuild' ? 1.18 : aiMode === 'winNow' ? 0.9 : 1.0;
  return Math.max(3, Math.round(val * modeMult));
}

export function runDraftLottery(state: GameState): void {
  const standings = getStandings(state.teams);
  // 순위별 편차가 큰 추첨볼: 1위 1볼 ... 10위 52볼 (최하위일수록 급격히 유리)
  const BALL_TABLE = [1, 2, 4, 7, 11, 16, 22, 30, 40, 52];
  const weighted = standings.map((t, idx) => ({
    teamId: t.id,
    balls: BALL_TABLE[idx] ?? 52 + (idx - 9) * 14,
  }));
  state.draftLotteryBalls = weighted;

  const bag: string[] = [];
  for (const item of weighted) {
    for (let i = 0; i < item.balls; i++) bag.push(item.teamId);
  }
  const order: string[] = [];
  while (order.length < standings.length && bag.length > 0) {
    const picked = bag[randInt(0, bag.length - 1)];
    if (!order.includes(picked)) order.push(picked);
  }
  for (const t of standings) {
    if (!order.includes(t.id)) order.push(t.id);
  }
  state.draftOrder = order;
  state.draftRound = 1;
  state.draftPicksMade = 0;

  ensureDraftPicks(state);
  advanceAiDraftPicks(state);
}

export function advanceAiDraftPicks(state: GameState): void {
  if (!state.draftOrder || state.draftPool.length === 0) return;
  const maxPicks = state.draftOrder.length * 5;
  while (state.draftPicksMade < maxPicks && state.draftPool.length > 0) {
    const { ownerTeamId: teamId } = getDraftSlotOwner(state, state.draftPicksMade);
    if (teamId === state.userTeamId) break;
    const team = state.teams.find((t) => t.id === teamId);
    const scout = team?.coaches.find((c) => c.role === 'scout');
    const scoutRating = scout?.rating ?? 58;
    const needPos = team ? getTeamWeakestPosition(team, state.players) : 'SP';
    let bestIdx = 0;
    let bestVal = -Infinity;
    for (let i = 0; i < state.draftPool.length; i++) {
      const cand = state.draftPool[i];
      const rec = getScoutRecommendationScore(cand, scoutRating, scout?.style);
      const posBonus = cand.position === needPos ? 3.5 : 0;
      const total = rec + posBonus;
      if (total > bestVal) {
        bestVal = total;
        bestIdx = i;
      }
    }
    const [picked] = state.draftPool.splice(bestIdx, 1);
    picked.teamId = teamId;
    picked.rosterLevel = 2;
    picked.contractYears = 3;
    state.players.push(picked);
    state.draftPicksMade += 1;
    state.draftRound = Math.floor(state.draftPicksMade / state.draftOrder.length) + 1;
  }
}

export function advanceOffseasonMonth(state: GameState): GameState {
  if (state.phase !== 'offseason') return state;
  const done = state.offseasonMonthsDone ?? 0;
  if (done >= 2) return state;

  state.offseasonMonthsDone = done + 1;
  state.day += 30;
  for (const p of state.players) {
    p.fatigue = 0;
    if (p.injuryDays > 0) p.injuryDays = Math.max(0, p.injuryDays - 30);
  }
  assignAiBidsToFaPool(state);
  if (state.foreignPool.length < 12) {
    state.foreignPool = generateForeignPool();
  }
  const label = state.offseasonMonthsDone === 1 ? '1차(11~12월)' : '2차(1~2월)';
  state.notifications.unshift({
    id: uid('n'),
    day: state.day,
    text: `스토브리그 ${label} 1달이 지났습니다. (부상 회복 · 마케팅 쿨다운 초기화 · FA 시장 갱신)`,
    type: 'info',
  });
  return { ...state };
}

export function startNextSeason(state: GameState): GameState {
  // AI teams auto draft remaining picks if user skipped
  const userTeam = state.teams.find((t) => t.id === state.userTeamId)!;
  repairAiRosters(state);

  // Give remaining draft players to AI teams lightly
  for (const p of state.draftPool.slice(0, 18)) {
    const aiTeams = state.teams.filter((t) => !t.isUser);
    const chosen = aiTeams[randInt(0, aiTeams.length - 1)];
    if (chosen) {
      p.teamId = chosen.id;
      p.rosterLevel = 2;
      p.contractYears = 3;
      state.players = state.players.filter((x) => x.id !== p.id);
      state.players.push(p);
    }
  }

  preserveAndPatchLineupAndRotation(userTeam, state.players);
  for (const t of state.teams) {
    t.record = { wins: 0, losses: 0, draws: 0, runsScored: 0, runsAllowed: 0, streak: 0, last10: [] };
    t.campaignCooldowns = { cfDay: -30, varietyDay: -30, fanEventDay: -30, farmClinicDay: -30 };
    t.finances = {
      ...t.finances,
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
      deadCapExpense: 0,
      totalAttendance: 0,
      avgAttendance: 0,
    };
  }

  // Dynamically scale salary cap with league payroll growth
  const totalLeaguePayroll = state.players
    .filter((p) => p.teamId !== null)
    .reduce((acc, p) => acc + p.salary, 0);
  const avgLeaguePayroll = state.teams.length > 0 ? totalLeaguePayroll / state.teams.length : 0;
  const prevCap = state.salaryCap;
  // 캡은 리그 평균 연봉 총액의 약 1.12배를 천천히 따라가며, 연봉이 안 오르면 오르지 않고 과도하면 내려간다
  const capTarget = Math.max(165, avgLeaguePayroll * 1.12);
  state.salaryCap = clamp(Math.round(prevCap + clamp((capTarget - prevCap) * 0.4, -4, 5)), 165, 300);

  state.year += 1;
  state.day = 1;
  state.phase = 'regular';
  state.postseason = [];
  state.schedule = generateSchedule(state.teams);
  state.recentLogs = [];
  state.tradeDeadlinePassed = false;
  state.draftPool = [];
  if (state.draftPicks) {
    state.draftPicks = state.draftPicks.filter((pk) => pk.year >= state.year);
  }
  ensureDraftPicks(state);
  state.incomingOffers = [];
  state.managerRequest = null;
  state.coachPoachOffers = [];
  if (state.retiredCoachOffers && state.retiredCoachOffers.length > 0) {
    const existingIds = new Set((state.coachPool ?? []).map((c) => c.id));
    for (const offer of state.retiredCoachOffers) {
      if (!existingIds.has(offer.coach.id)) {
        state.coachPool.unshift(offer.coach);
        existingIds.add(offer.coach.id);
      }
    }
  }
  state.retiredCoachOffers = [];
  state.playerDemands = [];
  state.starSigningsThisYear = 0;
  state.starBuzzBoost = Math.max(0, (state.starBuzzBoost ?? 0) * 0.35);
  state.regionalPickUsed = false;
  state.postingRequests = [];
  if (state.overseasReturnOffers && state.overseasReturnOffers.length > 0) {
    for (const offer of [...state.overseasReturnOffers]) {
      respondOverseasReturnOffer(state, offer.id, false);
    }
  }
  state.overseasReturnOffers = [];
  if (state.faCompOffers && state.faCompOffers.length > 0) {
    for (const offer of [...state.faCompOffers]) {
      resolveFaCompOffer(state, offer.id, null);
    }
  }
  const openingUserTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (openingUserTeam) {
    openingUserTeam.ownerMission = generateOwnerMission(state, openingUserTeam);
  }
  state.maxWinStreakThisYear = 0;
  state.seasonQuests = generateSeasonQuests(state);

  // Youth Academy annual local prospect graduates (Lv.1: 1-2명, Lv.2: 3명, Lv.3: 5명)
  const academyPositions: Position[] = ['SP', 'RP', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
  for (const t of state.teams) {
    const academyLv = getYouthAcademyLevel(t.facilities);
    if (academyLv <= 0) continue;
    const reg = REGIONS.find((r) => r.id === t.regionId) ?? REGIONS[0];
    const gradCount = academyLv >= 3 ? 5 : academyLv === 2 ? 3 : randInt(1, 2);
    const meanOvr = academyLv >= 3 ? 54 : academyLv === 2 ? 51 : 48;
    const rollAcademyPotential = () => {
      const r = Math.random();
      if (academyLv >= 3) {
        return r < 0.2 ? randInt(85, 96) : r < 0.55 ? randInt(76, 84) : randInt(66, 75);
      }
      if (academyLv === 2) {
        return r < 0.12 ? randInt(83, 92) : r < 0.45 ? randInt(74, 82) : randInt(64, 73);
      }
      return r < 0.07 ? randInt(80, 89) : r < 0.35 ? randInt(71, 79) : randInt(62, 70);
    };
    const names: string[] = [];
    for (let i = 0; i < gradCount; i += 1) {
      const pos = academyPositions[randInt(0, academyPositions.length - 1)];
      const grad = generatePlayer({
        teamId: t.id,
        position: pos,
        age: randInt(18, 19),
        meanOvr,
        stdOvr: 5,
        rosterLevel: 2,
        salary: 0.4,
      });
      grad.hometownRegionId = t.regionId;
      grad.hometownProvince = reg.province;
      grad.potential = clamp(rollAcademyPotential(), grad.overall + 6, 97);
      if (academyLv >= 2) {
        grad.peakAge = randInt(academyLv >= 3 ? 29 : 28, academyLv >= 3 ? 32 : 31);
      }
      grad.contractYears = 3;
      state.players.push(grad);
      names.push(`${grad.name}(${pos})`);
    }
    if (t.isUser) {
      state.notifications.unshift({
        id: uid('n'),
        day: 1,
        text: `[유소년 아카데미 Lv.${academyLv}] 자체 육성 유망주 ${names.length}명 (${names.join(', ')}) 2군 합류!`,
        type: 'good',
      });
      pushMediaArticle(state, 1, 'board', `[아카데미 Lv.${academyLv} 배출] ${t.branding.shortName}, 유망주 ${names.join('·')} 2군 합류!`, 'pos');
    }
  }

  if (!state.vipOverseasAuction) {
    state.vipOverseasAuction = generateVipOverseasAuction(state);
  }
  maybeCreateManagerRequest(state, 1);
  for (const p of state.players) {
    p.farmStats = undefined;
  }

  // Refresh AI trade block players for the new season (expiring 1yr & unhappy, capped 1-2 per team)
  refreshAiTradeBlocks(state);
  if (state.salaryCap > prevCap) {
    state.notifications.unshift({
      id: uid('n'),
      day: 1,
      text: `[샐러리캡 인상] ${state.year} 시즌 샐러리캡이 ${prevCap}억 → ${state.salaryCap}억으로 인상되었습니다.`,
      type: 'good',
    });
  }
  state.notifications.unshift({
    id: uid('n'),
    day: 1,
    text: `${state.year} 시즌이 개막했습니다!`,
    type: 'info',
  });
  return { ...state };
}

export function refreshAiTradeBlocks(state: GameState): void {
  for (const p of state.players) {
    if (p.teamId && p.teamId !== state.userTeamId) {
      p.onTradeBlock = false;
    }
  }
  for (const t of state.teams) {
    if (t.isUser) continue;
    const limit = t.aiMode === 'winNow' ? 1 : 2;
    const cands = state.players
      .filter((p) => p.teamId === t.id && !getTradeUntouchableReason(p, t, state.players))
      .map((p) => {
        let score = 0;
        if (p.tradeRequested || p.morale < 52) score += 40;
        if (p.contractYears <= 1 && !p.isForeign) {
          score += 30 + (t.aiMode !== 'winNow' || p.age >= 29 ? 10 : 0);
        }
        if (p.age >= 30 && p.salary >= 5) score += 15;
        if (p.rosterLevel === 2 && p.age >= 26 && p.overall >= 48) score += 10;
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || b.p.overall - a.p.overall);
    cands.slice(0, limit).forEach((x) => {
      x.p.onTradeBlock = true;
    });
  }
}

export function calcTradeValue(p: Player, teamMode: Team['aiMode']): number {
  if (p.overall <= 40 && p.potential <= 55) {
    return p.overall <= 37 ? 1 : 2;
  }
  const ovrScore = p.overall <= 44 ? Math.max(1, (p.overall - 36) * 0.3) : Math.pow(p.overall - 44, 1.55) * 0.55;
  const youngFactor = p.age <= 22 ? 1.0 : p.age <= 24 ? 0.72 : p.age <= 26 ? 0.35 : 0;
  const potGap = Math.max(0, p.potential - Math.max(48, p.overall));
  const potScore = youngFactor * Math.pow(potGap, 1.35) * (teamMode === 'rebuild' ? 0.9 : 0.45);
  const ageFactor = p.age <= 24 ? 1.2 : p.age <= 28 ? 1.05 : p.age <= 31 ? 0.85 : p.age <= 34 ? 0.62 : 0.4;
  const winNowStarBonus = teamMode === 'winNow' && p.overall >= 66 ? 1.15 : 1.0;
  const salaryPenalty = Math.max(0, p.salary - 5) * 1.4;
  const raw = (ovrScore + potScore) * ageFactor * winNowStarBonus - salaryPenalty;
  if (p.overall <= 40) {
    return Math.min(6, Math.max(1, Math.round(raw)));
  }
  return Math.max(1, Math.round(raw));
}

export function getTradeUntouchableReason(p: Player, team: Team | undefined, allPlayers: Player[]): string | null {
  if (!team || p.onTradeBlock) return null;
  const teamPlayers = allPlayers.filter((x) => x.teamId === team.id && !x.onTradeBlock);
  const maxProtected = team.aiMode === 'winNow' ? 3 : 2;
  let qualified: { x: Player; score: number }[] = [];
  if (team.aiMode === 'rebuild') {
    qualified = teamPlayers
      .filter((x) => x.isFranchiseStar || (x.age <= 24 && (x.overall >= 65 || x.potential >= 82)))
      .map((x) => ({
        x,
        score: (x.isFranchiseStar ? 20 : 0) + x.potential * 0.7 + x.overall * 0.5,
      }));
  } else {
    qualified = teamPlayers
      .filter((x) => x.isFranchiseStar || (x.overall >= 72 && x.age <= 32) || (x.age <= 24 && x.potential >= 84))
      .map((x) => ({
        x,
        score: (x.isFranchiseStar ? 20 : 0) + x.overall + (x.age <= 24 ? x.potential * 0.35 : 0),
      }));
    if (qualified.length === 0 && team.aiMode === 'winNow') {
      const top = [...teamPlayers].sort((a, b) => b.overall - a.overall)[0];
      if (top && top.overall >= 66) qualified = [{ x: top, score: top.overall }];
    }
  }
  const topIds = new Set(
    qualified
      .sort((a, b) => b.score - a.score)
      .slice(0, maxProtected)
      .map((item) => item.x.id),
  );
  if (!topIds.has(p.id)) return null;
  if (p.isFranchiseStar) return '프랜차이즈 스타';
  if (p.age <= 24 && p.potential >= 82) return '핵심 유망주';
  return team.aiMode === 'winNow' ? '우승 핵심 전력' : '팀 핵심 전력';
}

export function evaluateTradePackage(
  myPlayers: Player[],
  aiPlayers: Player[],
  aiTeam: Team | undefined,
  cashOffer: number,
  allPlayers: Player[],
  aiCashOffer = 0,
  myPicks: DraftPickAsset[] = [],
  aiPicks: DraftPickAsset[] = [],
  stateForPicks?: GameState,
): {
  myPlayerVal: number;
  myPickVal: number;
  aiPickVal: number;
  cashBonus: number;
  aiCashVal: number;
  maxAiCash: number;
  totalMyVal: number;
  aiReqVal: number;
  ratio: number;
  accepted: boolean;
  rejectReason: string | null;
  myBreakdown: { playerId: string; raw: number; weighted: number; weight: number }[];
  aiBreakdown: { playerId: string; raw: number; weighted: number; weight: number }[];
} {
  const aiMode = aiTeam?.aiMode ?? 'balanced';
  let untouchableMsg: string | null = null;
  for (const aiP of aiPlayers) {
    const reason = getTradeUntouchableReason(aiP, aiTeam, allPlayers);
    if (reason) {
      untouchableMsg = `${aiP.name}: ${reason} (거래 불가)`;
      break;
    }
  }

  const slotWeights = [1.0, 0.92, 0.85];
  const weightPackage = (players: Player[], applyBlockDiscount: boolean) => {
    const sorted = [...players]
      .map((p) => {
        const base = calcTradeValue(p, aiMode);
        const raw = applyBlockDiscount && p.onTradeBlock ? Math.max(1, Math.round(base * 0.85)) : base;
        return { p, raw };
      })
      .sort((a, b) => b.raw - a.raw);
    return sorted.map(({ p, raw }, idx) => {
      let weight = slotWeights[idx] ?? 0.8;
      if (idx >= 1 && p.overall <= 45 && p.potential <= 58) {
        weight *= 0.7;
      }
      const weighted =
        p.overall <= 40 && p.potential <= 55
          ? Math.min(2, Math.max(1, Math.round(raw * weight)))
          : Math.max(1, Math.round(raw * weight));
      return { playerId: p.id, raw, weighted, weight };
    });
  };

  const myBreakdown = weightPackage(myPlayers, false);
  const myPlayerVal = myBreakdown.reduce((sum, b) => sum + b.weighted, 0);

  const aiBreakdown = weightPackage(aiPlayers, true);
  const aiTopVal = aiBreakdown[0]?.raw ?? 0;
  const aiBaseSum = aiBreakdown.reduce((sum, b) => sum + b.weighted, 0);

  // Draft pick valuation (max 2 picks per side, weighted [1.0, 0.92])
  const pickWeights = [1.0, 0.92];
  const evalPickList = (picks: DraftPickAsset[]) => {
    if (!stateForPicks || picks.length === 0) return { sum: 0, values: [] as number[] };
    const vals = picks
      .map((pk) => calcDraftPickValue(pk, stateForPicks, aiMode))
      .sort((a, b) => b - a);
    const sum = vals.reduce((acc, v, idx) => acc + Math.round(v * (pickWeights[idx] ?? 0.85)), 0);
    return { sum, values: vals };
  };
  const myPickEval = evalPickList(myPicks);
  const aiPickEval = evalPickList(aiPicks);
  const myPickVal = myPickEval.sum;
  const aiPickVal = aiPickEval.sum;

  const maxAiCash = Math.min(80, Math.floor(Math.max(0, (aiTeam?.finances.cash ?? 0) - 10)));
  const clampedAiCash = Math.max(0, Math.round(aiCashOffer));
  const aiCashVal = Math.round(clampedAiCash * 0.75);
  const diffTradeMarkup = getDifficultyModifiers(stateForPicks?.options).tradeAiMarkup;
  const aiReqVal = Math.round(aiBaseSum * (aiTopVal >= 85 ? 1.03 : 0.96) * diffTradeMarkup) + aiPickVal + aiCashVal;

  const rawCashBonus = Math.round(Math.max(0, cashOffer) * 0.55);
  const maxCashShare = (aiTeam?.finances.cash ?? 50) < 30 ? 0.5 : 0.35;
  const cashBonus = aiReqVal > 0 ? Math.min(rawCashBonus, Math.round(aiReqVal * maxCashShare)) : rawCashBonus;
  const totalMyVal = myPlayerVal + myPickVal + cashBonus;

  const myTopVal = Math.max(myBreakdown[0]?.raw ?? 0, myPickEval.values[0] ?? 0);
  const hasRebuildProspect = aiMode === 'rebuild' && myPlayers.some((p) => p.age <= 23 && p.potential >= 78);
  const hasRebuildAsset = hasRebuildProspect || (aiMode === 'rebuild' && myPicks.some((pk) => pk.round === 1));

  let rejectReason: string | null = null;
  if (untouchableMsg) {
    rejectReason = untouchableMsg;
  } else if (clampedAiCash > maxAiCash) {
    rejectReason = '상대 구단의 가용 현금이 부족합니다.';
  } else if (aiPlayers.length === 0 && aiPicks.length === 0 && clampedAiCash > 0 && myTopVal < 15 && clampedAiCash > 5) {
    rejectReason = '상대 구단이 해당 자산에 현금을 지불할 의사가 없습니다.';
  } else if (aiTopVal >= 70 && myPlayers.length === 0 && myPicks.length === 0) {
    rejectReason = '현금만으로는 주전급 선수를 영입할 수 없습니다.';
  } else if (aiTopVal >= 75 && myTopVal < aiTopVal * 0.55 && !hasRebuildAsset) {
    rejectReason = '핵심 선수 영입에는 비슷한 급의 메인 카드 또는 1라운드 지명권이 필요합니다.';
  } else if (totalMyVal < aiReqVal) {
    rejectReason = `가치 부족 (${aiReqVal - totalMyVal} 더 필요)`;
  }

  const ratio = aiReqVal > 0 ? Math.min(100, Math.round((totalMyVal / aiReqVal) * 100)) : 0;
  const accepted =
    !rejectReason &&
    (myPlayers.length >= 1 || myPicks.length >= 1 || cashOffer > 0) &&
    (aiPlayers.length >= 1 || aiPicks.length >= 1 || clampedAiCash > 0) &&
    Boolean(aiTeam);

  return {
    myPlayerVal,
    myPickVal,
    aiPickVal,
    cashBonus,
    aiCashVal,
    maxAiCash,
    totalMyVal,
    aiReqVal,
    ratio,
    accepted,
    rejectReason,
    myBreakdown,
    aiBreakdown,
  };
}

export function getClubTransferEligibility(state: GameState): {
  eligible: boolean;
  championships: number;
  seasonsManaged: number;
  reason: string;
} {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const championships = userTeam?.championships ?? 0;
  const seasonsManaged = userTeam?.history?.length ?? 0;
  const freeUnlock = hasUnlock(state, 'free_club_transfer');
  const eligible = freeUnlock || championships >= 1 || seasonsManaged >= 5;
  const reason = freeUnlock
    ? `명문 구단 즉시 부임권 해금 — 조건 없이 언제든 타구단 이적 가능`
    : eligible
    ? `우승 ${championships}회 · ${seasonsManaged}시즌 운영 — 타구단 이적 가능`
    : `한국시리즈 1회 이상 우승 또는 5시즌 이상 운영 시 해금 (현재 우승 ${championships}회 · ${seasonsManaged}시즌)`;
  return { eligible, championships, seasonsManaged, reason };
}

export function transferUserToTeam(
  state: GameState,
  targetTeamId: string,
): { ok: boolean; message: string } {
  const oldTeam = state.teams.find((t) => t.id === state.userTeamId);
  const newTeam = state.teams.find((t) => t.id === targetTeamId);
  if (!oldTeam || !newTeam) {
    return { ok: false, message: '구단 정보를 찾을 수 없습니다.' };
  }
  if (oldTeam.id === newTeam.id) {
    return { ok: false, message: '현재 소속 구단과 동일합니다.' };
  }
  const elig = getClubTransferEligibility(state);
  if (!elig.eligible) {
    return { ok: false, message: elig.reason };
  }

  // Record stint history
  if (!state.gmCareer) {
    const startYear = state.archives.length > 0 ? state.archives[state.archives.length - 1].year : state.year;
    state.gmCareer = { currentStartYear: startYear, stints: [] };
  }
  state.gmCareer.stints.push({
    teamId: oldTeam.id,
    teamName: oldTeam.branding.fullName,
    startYear: state.gmCareer.currentStartYear,
    endYear: state.year,
    seasons: Math.max(1, state.year - state.gmCareer.currentStartYear + 1),
    championships: oldTeam.championships,
  });
  state.gmCareer.currentStartYear = state.year;

  // Hand old team over to AI
  const prevControl = oldTeam.controlMode;
  oldTeam.isUser = false;
  oldTeam.controlMode = 'delegated';
  oldTeam.forcedStarterIds = [];
  oldTeam.ownerMission = null;
  oldTeam.aiMode = oldTeam.lastRank <= 3 || oldTeam.championships >= 1 ? 'winNow' : 'balanced';

  // Take over new team while preserving current season, schedule, and records
  const standings = getStandings(state.teams);
  const newRank = standings.findIndex((t) => t.id === newTeam.id) + 1;
  newTeam.isUser = true;
  newTeam.controlMode = prevControl;
  newTeam.boardTrust = 70;
  newTeam.goalMissStreak = 0;
  newTeam.ownerGoal =
    newRank <= 2 ? 'top3' : newRank <= 5 ? 'postseason' : newTeam.finances.cash < 25 ? 'profit' : 'fiveHundred';
  newTeam.ownerMission =
    state.phase === 'regular' && state.day < 120 ? generateOwnerMission(state, newTeam) : null;
  preserveAndPatchLineupAndRotation(newTeam, state.players);

  state.userTeamId = newTeam.id;

  // Clear pending queues belonging to the previous club
  state.incomingOffers = [];
  state.managerRequest = null;
  state.coachPoachOffers = [];
  state.retiredCoachOffers = [];
  state.playerDemands = [];
  state.postingRequests = [];
  if (state.overseasReturnOffers && state.overseasReturnOffers.length > 0) {
    for (const offer of state.overseasReturnOffers) {
      const rp = structuredClone(offer.player);
      rp.teamId = null;
      rp.teamTenureYears = 0;
      rp.contractYears = 0;
      rp.salary = offer.marketSalary;
      rp.loyaltyTeamId = null;
      rp.postedFromTeamId = null;
      rp.faPrevTeamId = null;
      rp.faGrade = 'C';
      if (!state.faPool.some((x) => x.id === rp.id)) {
        state.faPool.unshift(rp);
      }
    }
    state.overseasReturnOffers = [];
  }
  state.hofCandidates = [];
  state.faCompOffers = [];
  state.fired = false;
  state.firedReason = undefined;

  if (state.phase === 'offseason' && state.draftOrder && state.draftPool.length > 0) {
    advanceAiDraftPicks(state);
  }

  const msg = `[단장 이적] ${oldTeam.branding.shortName} 사퇴 → ${newTeam.branding.fullName} 신임 단장 부임! (${state.year}년 시즌 유지)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'board', msg, 'pos');

  return {
    ok: true,
    message: `${oldTeam.branding.shortName} 사퇴 완료! ${newTeam.branding.fullName} 단장으로 부임했습니다. (${state.year}년 시즌 유지)`,
  };
}

export function getScoutRecommendationScore(p: Player, scoutRating: number, scoutStyle?: string): number {
  const effectiveRating = scoutStyle === 'prospectEye' ? scoutRating + 10 : scoutRating;
  const accuracy = clamp((effectiveRating - 40) / 55, 0.1, 0.96);
  const estPot = clamp(p.potential + Math.round(p.scoutNoise * (1 - accuracy)), p.overall, 96);
  return Math.round((estPot * 0.72 + p.overall * 0.28 + (p.personality.workEthic - 55) * 0.08) * 10) / 10;
}

export function displayScoutOverall(p: Player, scoutRating: number, scoutStyle?: string): string {
  const effectiveRating = scoutStyle === 'proScout' ? scoutRating + 10 : scoutRating;
  const accuracy = clamp((effectiveRating - 40) / 55, 0.15, 0.96);
  const spread = Math.round((1 - accuracy) * 7);
  const est = clamp(p.overall + Math.round((p.scoutNoise * 0.45) * (1 - accuracy)), 35, 92);
  if (spread <= 1) return `${est}`;
  return `${Math.max(35, est - spread)}~${Math.min(95, est + spread)}`;
}

export function getPlayerTeamPreference(
  p: Player,
  team: Team,
  state: GameState,
): { level: '높음' | '보통' | '낮음'; score: number; askMultiplier: number } {
  const standings = getStandings(state.teams);
  const rank = standings.findIndex((t) => t.id === team.id) + 1 || 5;
  const reg = REGIONS.find((r) => r.id === team.regionId);
  const marketBonus = reg ? (reg.marketScore - 1.0) * 18 : 0;
  const rankBonus = (6 - rank) * 3.2;
  const loyaltyBonus = p.loyaltyTeamId === team.id ? 14 : 0;
  const cashBonus = team.finances.cash >= 60 ? 6 : team.finances.cash < 20 ? -8 : 0;
  const mgr = team.coaches.find((c) => c.role === 'manager');
  const mgrBonus = mgr?.style === 'playersManager' ? 6 : 0;
  const rep = getClubReputation(state, team);
  const repBonus = p.overall >= 72 ? Math.round((rep.score - 55) * 0.28) : Math.round((rep.score - 55) * 0.14);
  const interestBonus = reg ? Math.round((reg.baseballInterest - 1.0) * 14) : 0;
  const score = Math.round(50 + rankBonus + marketBonus + loyaltyBonus + cashBonus + mgrBonus + repBonus + interestBonus);
  if (score >= 66) return { level: '높음', score, askMultiplier: 0.94 };
  if (score >= 48) return { level: '보통', score, askMultiplier: 1.0 };
  return { level: '낮음', score, askMultiplier: 1.1 };
}

export function displayScoutPotential(p: Player, scoutRating: number, scoutStyle?: string): string {
  const effectiveRating = scoutStyle === 'prospectEye' ? scoutRating + 10 : scoutRating;
  const accuracy = clamp((effectiveRating - 40) / 55, 0.1, 0.96);
  const spread = Math.round((1 - accuracy) * 11);
  const est = clamp(p.potential + Math.round(p.scoutNoise * (1 - accuracy)), p.overall, 96);
  if (spread <= 2) return `${est}`;
  return `${Math.max(p.overall, est - spread)}~${Math.min(99, est + spread)}`;
}

export function upgradeFacilityCost(kind: 'stadium' | 'dome' | 'amenities' | 'training' | 'farm', level: number): number {
  if (kind === 'dome') return 180;
  if (kind === 'stadium' && level >= 5) {
    return [130, 175, 230, 295, 370][clamp(level - 5, 0, 4)];
  }
  return Math.round(22 + level * level * 14);
}

export const TRAVEL_UPGRADE_COSTS = [35, 140]; // Lv.0->1 리무진 버스 35억, Lv.1->2 구단 전용기 140억
export const SPORTS_SCIENCE_COSTS = [25, 55, 95]; // 바이오메카닉스·안티에이징 센터 Lv.0->3
export const SPECIAL_TRAINING_STAT_COST = 12; // 개인 능력치 특훈 비용(억)
export const SPECIAL_TRAINING_POS_COST = 15; // 부포지션 습득 특훈 비용(억)
export const SPRING_CAMP_COSTS = {
  domestic: 0,
  okinawa: 10,
  arizona: 25,
} as const;

export const FOREIGN_RENEWAL_MAX_RAISE_RATE = 0.25; // 외인 재계약 시 최대 +25% 인상 상한
export const FOREIGN_MAX_SALARY = 16.0; // 일반 외인 최고 연봉 상한 (억)
export const ASIAN_QUOTA_MAX_SALARY = 9.0; // 아시아쿼터 최고 연봉 상한 (억)
export const PRE_FA_MAX_SALARY_MULT = 2.0; // FA 이전 1년 단위 연장 시 연봉 최대 200% 상한

export interface FaEligibilityInfo {
  isForeign: boolean;
  isPreFa: boolean;
  eligible: boolean;
  nextFaAt: number;
  yearsUntilFa: number;
  isReFa: boolean;
  label: string;
}

/** FA 자격 주기: 최초 7년차, 이후 취득 시점 기준 +4년마다 재FA */
export function getFaEligibilityInfo(p: Player): FaEligibilityInfo {
  if (p.isForeign) {
    const yrs = p.kboForeignSeasons ?? 0;
    return {
      isForeign: true,
      isPreFa: false,
      eligible: false,
      nextFaAt: 5,
      yearsUntilFa: Math.max(0, 5 - yrs),
      isReFa: false,
      label: `외인 ${yrs}/5년`,
    };
  }
  const isReFa = p.lastFaServiceYear !== undefined;
  const nextFaAt = isReFa ? p.lastFaServiceYear! + 4 : 7;
  const yearsUntilFa = Math.max(0, nextFaAt - p.serviceYears);
  const eligible = p.serviceYears >= nextFaAt;
  const isPreFa = !isReFa && p.serviceYears < 7;
  const label = eligible
    ? isReFa
      ? '재FA자격'
      : 'FA자격'
    : isReFa
    ? `재FA-${yearsUntilFa}년`
    : `FA-${yearsUntilFa}년`;
  return { isForeign: false, isPreFa, eligible, nextFaAt, yearsUntilFa, isReFa, label };
}

export interface ContractPersonalityProfile {
  type: ContractPersonalityType;
  label: string;
  badge: string;
  salaryMult: number;
  mustTestFa: boolean;
  prefersMultiYear: boolean;
  desc: string;
}

/** 성격별 재계약/FA 성향 분류 */
export function getContractPersonalityProfile(p: Player, team?: Team): ContractPersonalityProfile {
  const { loyalty, workEthic, clutch } = p.personality;
  if (loyalty >= 75 || (loyalty >= 65 && (p.teamTenureYears ?? 0) >= 7)) {
    return {
      type: 'franchise_loyal',
      label: '원클럽',
      badge: 'bg-emerald-500/20 text-emerald-300',
      salaryMult: 0.9,
      mustTestFa: false,
      prefersMultiYear: true,
      desc: '원소속 잔류 선호 · 연봉 10% 할인',
    };
  }
  if (loyalty < 45) {
    return {
      type: 'fa_seeker',
      label: 'FA무조건',
      badge: 'bg-rose-500/20 text-rose-300',
      salaryMult: 1.1,
      mustTestFa: true,
      prefersMultiYear: false,
      desc: 'FA 임박 시 다년연장 거절 · FA 자격 시 무조건 시장 진출',
    };
  }
  if (workEthic >= 65) {
    return {
      type: 'security_first',
      label: '안정추구',
      badge: 'bg-sky-500/20 text-sky-300',
      salaryMult: 0.95,
      mustTestFa: false,
      prefersMultiYear: true,
      desc: '다년계약 선호 (3~5년 시 5% 할인)',
    };
  }
  if (clutch >= 70) {
    const isContender = !team || team.lastRank <= 5 || team.record.wins >= team.record.losses;
    return {
      type: 'contender_hunter',
      label: '우승지향',
      badge: 'bg-amber-500/20 text-amber-300',
      salaryMult: isContender ? 0.95 : 1.12,
      mustTestFa: !isContender,
      prefersMultiYear: isContender,
      desc: isContender ? '상위권 잔류 우호 (-5%)' : '하위권 불만 · FA 선호 (+12%)',
    };
  }
  return {
    type: 'balanced',
    label: '실리균형',
    badge: 'bg-slate-700/70 text-slate-300',
    salaryMult: 1.0,
    mustTestFa: false,
    prefersMultiYear: false,
    desc: '시장가 기준 합리적 협상',
  };
}

export function calcExtensionSalary(
  p: Player,
  mode: 'annual' | 'multi' = 'annual',
  team?: Team,
): number {
  const loyalDisc = p.personality.loyalty >= 70 || (p.teamTenureYears ?? 0) >= 7 ? 0.9 : 1.0;
  if (p.isForeign) {
    const raw = calcSuggestedSalary(p.overall, p.age, true) * loyalDisc * (p.isAsianQuota ? 0.62 : 1.0);
    const maxRaise = Math.round(p.salary * (1 + FOREIGN_RENEWAL_MAX_RAISE_RATE) * 10) / 10;
    const minFloor = Math.max(1.2, Math.round(p.salary * 0.75 * 10) / 10);
    const ceiling = p.isAsianQuota ? ASIAN_QUOTA_MAX_SALARY : FOREIGN_MAX_SALARY;
    return Math.round(clamp(raw, minFloor, Math.min(maxRaise, ceiling)) * 10) / 10;
  }
  const faInfo = getFaEligibilityInfo(p);
  const prof = getContractPersonalityProfile(p, team);
  const baseSal = calcSuggestedSalary(p.overall, p.age, false);
  const persMult =
    prof.type === 'security_first' ? (mode === 'multi' ? 0.95 : 1.0) : prof.salaryMult;
  let computed = baseSal * persMult;
  if (mode === 'multi') {
    if (faInfo.isPreFa) computed *= 1.05; // FA 이전 다년 계약(비FA 다년) 안정성 프리미엄
  } else if (faInfo.isPreFa) {
    // FA 이전 1년 단위 연장: 직전 연봉의 최대 200% 상한
    const cap200 = Math.max(0.5, Math.round(p.salary * PRE_FA_MAX_SALARY_MULT * 10) / 10);
    computed = Math.min(computed, cap200);
  }
  return Math.max(0.3, Math.round(computed * 10) / 10);
}

export function calcSigningBonus(salary: number, contractYears: number, isForeign: boolean): number {
  if (isForeign) {
    return Math.round(clamp(salary * 0.3, 0.5, 8) * 10) / 10;
  }
  return Math.round(clamp(salary * Math.max(1, contractYears) * 0.25, 1.0, 18) * 10) / 10;
}

export function calcShortTermTradePenalty(player: Player, currentYear: number): number {
  const paid = player.signingBonusPaid ?? 0;
  if (paid <= 0 || player.signedYear === undefined) return 0;
  const elapsed = currentYear - player.signedYear;
  if (elapsed <= 0) return Math.round(paid * 0.85 * 10) / 10;
  if (elapsed === 1) return Math.round(paid * 0.45 * 10) / 10;
  return 0;
}

export function createRetiredCoachOffer(player: Player, year: number): RetiredCoachOffer {
  const role: CoachRole = player.isPitcher
    ? 'pitching'
    : player.position === 'C'
    ? (Math.random() < 0.5 ? 'manager' : 'development')
    : Math.random() < 0.65
    ? 'hitting'
    : 'development';
  const baseRating = clamp(Math.round(54 + (player.overall - 45) * 0.5 + (player.isFranchiseStar ? 7 : 0)), 52, 86);
  const coach = generateCoach(role, baseRating, player);
  const careerLine = player.isPitcher
    ? `통산 ${player.careerStats.wins}승 ${player.careerStats.saves}세`
    : `통산 ${player.careerStats.hits}안타 ${player.careerStats.hr}HR`;
  return {
    id: uid('rc'),
    playerId: player.id,
    playerName: player.name,
    year,
    careerLine,
    coach,
  };
}

export function respondRetiredCoachOffer(state: GameState, offerId: string, hire: boolean): string {
  const offer = (state.retiredCoachOffers ?? []).find((o) => o.id === offerId);
  state.retiredCoachOffers = (state.retiredCoachOffers ?? []).filter((o) => o.id !== offerId);
  if (!offer) return '해당 제의를 찾을 수 없습니다.';
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return '구단 정보를 찾을 수 없습니다.';
  const roleLabel = ROLE_LABELS_KO[offer.coach.role];
  if (hire) {
    userTeam.coaches = sortCoachesByRole([
      ...userTeam.coaches.filter((c) => c.role !== offer.coach.role),
      offer.coach,
    ]);
    pushMediaArticle(
      state,
      state.day,
      'board',
      `[레전드 코치] 은퇴한 ${offer.playerName}, 친정팀 ${roleLabel}로 전격 부임!`,
      'pos',
    );
    return `${offer.playerName} ${roleLabel} 부임 완료! (능력 ${offer.coach.rating} · 연 ${offer.coach.salary}억)`;
  }
  if (!(state.coachPool ?? []).some((c) => c.id === offer.coach.id)) {
    state.coachPool.unshift(offer.coach);
  }
  return `${offer.playerName} 코치 후보를 영입 시장으로 보냈습니다.`;
}

export function refreshCoachMarket(state: GameState): { ok: boolean; message: string } {
  const cost = 5;
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단 정보를 찾을 수 없습니다.' };
  if (userTeam.finances.cash < cost) {
    return { ok: false, message: `자금이 부족합니다. (필요 ${cost}억)` };
  }
  userTeam.finances.cash = Math.round((userTeam.finances.cash - cost) * 10) / 10;
  const legends = (state.coachPool ?? []).filter((c) => Boolean(c.formerPlayerId));
  state.coachPool = generateCoachPool(legends);
  return { ok: true, message: `코치 시장을 새로 갱신했습니다! (-${cost}억 · ${state.coachPool.length}명)` };
}

export function getEmergencyRehabCost(injuryDays: number): number {
  return clamp(Math.round(injuryDays * 0.5), 6, 18);
}

export function runSpringCamp(
  state: GameState,
  tier: 'domestic' | 'okinawa' | 'arizona',
): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단 정보를 찾을 수 없습니다.' };
  if (state.phase !== 'offseason' && state.day > 1) {
    return { ok: false, message: '스프링캠프는 시즌 시작 전(오프시즌 또는 개막일)에만 가능합니다.' };
  }
  const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
  if (userTeam.springCampYear === targetYear) {
    return { ok: false, message: `${targetYear} 시즌 스프링캠프는 이미 완료했습니다.` };
  }
  const cost = SPRING_CAMP_COSTS[tier];
  if (userTeam.finances.cash < cost) {
    return { ok: false, message: `자금이 부족합니다. (필요 ${cost}억)` };
  }

  userTeam.finances.cash = Math.round((userTeam.finances.cash - cost) * 10) / 10;
  userTeam.springCampTier = tier;
  userTeam.springCampYear = targetYear;

  const teamPlayers = state.players.filter((p) => p.teamId === userTeam.id);
  const condDelta = tier === 'arizona' ? 15 : tier === 'okinawa' ? 8 : 3;
  const moraleDelta = tier === 'arizona' ? 10 : tier === 'okinawa' ? 5 : 2;
  const youthBoostCount = tier === 'arizona' ? 2 : tier === 'okinawa' ? 1 : 0;

  let grownYouth = 0;
  for (const p of teamPlayers) {
    p.condition = clamp(Math.round((p.condition ?? 70) + condDelta), 30, 99);
    p.morale = clamp(p.morale + moraleDelta, 15, 99);
    if (youthBoostCount > 0 && p.age <= 24) {
      const incMin = tier === 'arizona' ? 2 : 1;
      const incMax = tier === 'arizona' ? 3 : 2;
      const maxNatural = Math.min(99, p.potential + 3);
      if (p.isPitcher && p.pitcher) {
        const keys: Array<'stuff' | 'control' | 'breaking' | 'stamina'> = ['stuff', 'control', 'breaking', 'stamina'];
        for (let i = 0; i < youthBoostCount; i += 1) {
          const k = keys[randInt(0, keys.length - 1)];
          const cur = p.pitcher[k];
          const gain = cur >= 88 ? 1 : randInt(incMin, incMax);
          p.pitcher[k] = clamp(cur + gain, 25, Math.max(cur, maxNatural));
        }
      } else if (p.batter) {
        const keys: Array<'contact' | 'power' | 'eye' | 'speed' | 'defense'> = ['contact', 'power', 'eye', 'speed', 'defense'];
        for (let i = 0; i < youthBoostCount; i += 1) {
          const k = keys[randInt(0, keys.length - 1)];
          const cur = p.batter[k];
          const gain = cur >= 88 ? 1 : randInt(incMin, incMax);
          p.batter[k] = clamp(cur + gain, 25, Math.max(cur, maxNatural));
        }
      }
      p.overall = calcOverall(p);
      p.potential = Math.max(p.potential, p.overall);
      grownYouth += 1;
    }
  }

  if (tier === 'arizona') {
    userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + 2, 10, 100);
    pushMediaArticle(state, state.day, 'board', `[해외 전지훈련] ${userTeam.branding.shortName}, 애리조나 스프링캠프 대성공! (유망주 ${grownYouth}명 급성장)`, 'pos');
    return { ok: true, message: `애리조나 캠프 완료! (-${cost}억 · 유망주 ${grownYouth}명 성장, 컨디션+15, 부상-20%)` };
  }
  if (tier === 'okinawa') {
    userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + 1, 10, 100);
    pushMediaArticle(state, state.day, 'board', `[해외 전지훈련] ${userTeam.branding.shortName}, 오키나와 캠프 마무리! (유망주 ${grownYouth}명 성장)`, 'pos');
    return { ok: true, message: `오키나와 캠프 완료! (-${cost}억 · 유망주 ${grownYouth}명 성장, 컨디션+8, 부상-10%)` };
  }
  return { ok: true, message: '국내 스프링캠프 완료! (컨디션+3, 사기+2)' };
}

export function applySpecialTraining(
  state: GameState,
  playerId: string,
  mode: 'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential',
  target: string,
): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단 정보를 찾을 수 없습니다.' };
  const profile = getSpecialTrainingProfile(userTeam, state.options);
  const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
  const usedCount = userTeam.specialTrainingsUsedYear === targetYear ? (userTeam.specialTrainingsCount ?? 0) : 0;
  if (usedCount >= profile.maxPerYear) {
    return { ok: false, message: `이번 시즌 팀 개인 특훈 한도(${profile.maxPerYear}회)를 모두 사용했습니다.` };
  }
  const p = state.players.find((x) => x.id === playerId && x.teamId === userTeam.id);
  if (!p) return { ok: false, message: '선수를 찾을 수 없습니다.' };
  if (!profile.allowRepeat && p.specialTrainedYear === targetYear) {
    return { ok: false, message: `${p.name} 선수는 이미 ${targetYear} 시즌 개인 특훈을 마쳤습니다.` };
  }

  const cost =
    mode === 'stat'
      ? SPECIAL_TRAINING_STAT_COST
      : mode === 'potential'
      ? SPECIAL_TRAINING_POT_COST
      : SPECIAL_TRAINING_POS_COST;
  if (userTeam.finances.cash < cost) {
    return { ok: false, message: `자금이 부족합니다. (필요 ${cost}억)` };
  }

  let detail = '';
  if (mode === 'potential') {
    if (p.potential >= 99 && p.peakAge >= 34) {
      return { ok: false, message: `${p.name} 선수는 이미 잠재력/전성기 상한에 도달했습니다.` };
    }
    const scaled = calcScaledTrainingRange(p.potential, 2, 4);
    const potInc = randInt(scaled.min, scaled.max);
    const prevPot = p.potential;
    p.potential = clamp(p.potential + potInc, p.overall, 99);
    let peakNote = '';
    if (p.peakAge < 34) {
      p.peakAge += 1;
      peakNote = ` · 전성기 +1세(${p.peakAge}세)`;
    }
    const effNote = scaled.mult < 1 ? ` · 효율 ${scaled.pctLabel}` : '';
    detail = `잠재력 돌파 ${prevPot}→${p.potential} (+${p.potential - prevPot}${effNote})${peakNote}`;
  } else if (mode === 'stat') {
    if (p.isPitcher && p.pitcher) {
      const valid: Record<string, string> = { stuff: '구위', control: '제구', breaking: '변화', stamina: '체력' };
      if (!(target in valid)) return { ok: false, message: '올바른 투수 능력치를 선택하세요.' };
      const key = target as 'stuff' | 'control' | 'breaking' | 'stamina';
      const curVal = p.pitcher[key];
      const scaled = calcScaledTrainingRange(curVal, profile.minGain, profile.maxGain);
      const inc = randInt(scaled.min, scaled.max);
      const afterVal = clamp(curVal + inc, 25, Math.max(curVal, profile.statCap));
      p.pitcher[key] = afterVal;
      const effNote = scaled.mult < 1 ? ` · 효율 ${scaled.pctLabel}` : '';
      detail = `${valid[key]} ${curVal}→${afterVal} (+${afterVal - curVal}${effNote})`;
    } else if (!p.isPitcher && p.batter) {
      const valid: Record<string, string> = { contact: '컨택', power: '파워', eye: '선구', speed: '주력', defense: '수비' };
      if (!(target in valid)) return { ok: false, message: '올바른 타자 능력치를 선택하세요.' };
      const key = target as 'contact' | 'power' | 'eye' | 'speed' | 'defense';
      const curVal = p.batter[key];
      const scaled = calcScaledTrainingRange(curVal, profile.minGain, profile.maxGain);
      const inc = randInt(scaled.min, scaled.max);
      const afterVal = clamp(curVal + inc, 25, Math.max(curVal, profile.statCap));
      p.batter[key] = afterVal;
      const effNote = scaled.mult < 1 ? ` · 효율 ${scaled.pctLabel}` : '';
      detail = `${valid[key]} ${curVal}→${afterVal} (+${afterVal - curVal}${effNote})`;
    } else {
      return { ok: false, message: '특훈 가능한 능력치가 없습니다.' };
    }
    p.overall = calcOverall(p);
    p.potential = Math.max(p.potential, p.overall);
  } else if (mode === 'promotePrimary') {
    if (p.isPitcher) return { ok: false, message: '투수는 주포지션 승격이 불가합니다.' };
    const pos = target as BatterPosition;
    const sec = p.secondaryPositions ?? [];
    const primList = p.primaryPositions ?? (p.primaryPosition ? [p.primaryPosition] : []);
    if (!sec.includes(pos) || primList.includes(pos)) {
      return { ok: false, message: '승격 가능한 보조포지션을 선택하세요.' };
    }
    p.primaryPositions = [...primList, pos];
    p.secondaryPositions = sec.filter((s) => s !== pos);
    detail = `보조포지션 ${pos} → 주포지션 승격`;
  } else if (mode === 'pitcherRole') {
    if (!p.isPitcher || !p.pitcher) return { ok: false, message: '투수만 보직 전환 특훈이 가능합니다.' };
    const isStarter = p.position === 'SP' || p.preferredRole === 'SP';
    if (isStarter) {
      p.position = 'RP';
      p.preferredRole = 'RP';
      p.pitcher.stuff = clamp(p.pitcher.stuff + 2, 25, profile.statCap);
      p.pitcher.breaking = clamp(p.pitcher.breaking + 1, 25, profile.statCap);
      detail = '선발(SP) → 불펜(RP) 전환';
    } else {
      p.position = 'SP';
      p.preferredRole = 'SP';
      p.pitcher.stamina = clamp(p.pitcher.stamina + 14, 52, Math.max(90, profile.statCap));
      detail = '불펜(RP) → 선발(SP) 전환';
    }
    p.overall = calcOverall(p);
    p.potential = Math.max(p.potential, p.overall);
  } else {
    if (p.isPitcher) return { ok: false, message: '투수는 부포지션 습득이 불가합니다.' };
    const allowed: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
    const pos = target as BatterPosition;
    if (!allowed.includes(pos)) return { ok: false, message: '올바른 포지션을 선택하세요.' };
    const prim = p.primaryPosition ?? p.position;
    const primList = p.primaryPositions ?? [prim as BatterPosition];
    const sec = p.secondaryPositions ?? [];
    if (primList.includes(pos) || sec.includes(pos)) {
      return { ok: false, message: '이미 보유한 포지션입니다.' };
    }
    p.secondaryPositions = [...sec, pos];
    if (p.naturalSecondaries && !p.naturalSecondaries.includes(pos)) {
      p.naturalSecondaries = [...p.naturalSecondaries, pos];
    }
    detail = `부포지션 ${pos} 습득`;
  }

  userTeam.finances.cash = Math.round((userTeam.finances.cash - cost) * 10) / 10;
  userTeam.specialTrainingsUsedYear = targetYear;
  userTeam.specialTrainingsCount = usedCount + 1;
  p.specialTrainedYear = targetYear;
  p.morale = clamp(p.morale + 5, 15, 99);

  pushMediaArticle(state, state.day, 'board', `[해외 특훈] ${userTeam.branding.shortName} ${p.name}, 개인 특훈 완료 (${detail})`, 'pos');
  return { ok: true, message: `${p.name} 특훈 완료! (${detail}, -${cost}억 · ${usedCount + 1}/${profile.maxPerYear})` };
}

export function applyEmergencyRehab(
  state: GameState,
  playerId: string,
): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단 정보를 찾을 수 없습니다.' };
  const p = state.players.find((x) => x.id === playerId && x.teamId === userTeam.id);
  if (!p) return { ok: false, message: '선수를 찾을 수 없습니다.' };
  if (p.injuryDays < 4 || p.emergencyRehabUsed) {
    return { ok: false, message: '긴급 재활 대상이 아닙니다.' };
  }
  const cost = getEmergencyRehabCost(p.injuryDays);
  if (userTeam.finances.cash < cost) {
    return { ok: false, message: `자금이 부족합니다. (필요 ${cost}억)` };
  }
  const before = p.injuryDays;
  const after = Math.max(1, Math.floor(before * 0.5));
  userTeam.finances.cash = Math.round((userTeam.finances.cash - cost) * 10) / 10;
  p.injuryDays = after;
  p.emergencyRehabUsed = true;
  state.notifications.unshift({
    id: uid('n'),
    day: state.day,
    text: `[긴급 재활] ${p.name} 해외 스포츠 재활 진행 (${before}일 → ${after}일, -${cost}억)`,
    type: 'good',
  });
  return { ok: true, message: `${p.name} 긴급 해외 재활 완료! (${before}일 → ${after}일, -${cost}억)` };
}

export function formatIP(ipOuts: number): string {
  const full = Math.floor(ipOuts / 3);
  const rem = ipOuts % 3;
  return `${full}.${rem}`;
}

export function getPlayerBattingMetrics(s: PlayerSeasonStats) {
  const avg = s.ab > 0 ? s.hits / s.ab : 0;
  const obp = s.ab + s.bb > 0 ? (s.hits + s.bb) / (s.ab + s.bb) : 0;
  const singles = s.hits - s.doubles - s.triples - s.hr;
  const tb = Math.max(0, singles + s.doubles * 2 + s.triples * 3 + s.hr * 4);
  const slg = s.ab > 0 ? tb / s.ab : 0;
  const ops = obp + slg;
  return { avg, obp, slg, ops };
}

export function getPlayerPitchingMetrics(s: PlayerSeasonStats) {
  const era = s.ipOuts > 0 ? (s.er * 27) / s.ipOuts : 0;
  const whip = s.ipOuts > 0 ? ((s.hitsAllowed + s.bbAllowed) * 3) / s.ipOuts : 0;
  return { ip: formatIP(s.ipOuts), era, whip };
}

export function getTeamStatsSummary(state: GameState, team: Team) {
  const tp = state.players.filter((p) => p.teamId === team.id);
  let ab = 0, hits = 0, hr = 0, bb = 0, sb = 0, ipOuts = 0, er = 0, so = 0;
  for (const p of tp) {
    ab += p.stats.ab;
    hits += p.stats.hits;
    hr += p.stats.hr;
    bb += p.stats.bb;
    sb += p.stats.sb;
    ipOuts += p.stats.ipOuts;
    er += p.stats.er;
    so += p.stats.soPitched;
  }
  const games = Math.max(1, team.record.wins + team.record.losses + team.record.draws);
  return {
    teamAvg: ab > 0 ? hits / ab : 0,
    teamHr: hr,
    teamBb: bb,
    teamSb: sb,
    teamEra: ipOuts > 0 ? (er * 27) / ipOuts : 0,
    teamSo: so,
    runsScored: team.record.runsScored,
    runsAllowed: team.record.runsAllowed,
    runDiff: team.record.runsScored - team.record.runsAllowed,
    rpg: team.record.runsScored / games,
  };
}

export function getSponsorGoalProgress(
  state: GameState,
  team: Team,
  goalType?: SponsorGoalType,
): { label: string; current: string; target: string; ratio: number; achieved: boolean } {
  const standings = getStandings(state.teams);
  const rank = Math.max(1, standings.findIndex((t) => t.id === team.id) + 1);
  const ts = getTeamStatsSummary(state, team);
  const stars = state.starSigningsThisYear ?? 0;

  switch (goalType) {
    case 'rank5':
      return { label: '가을야구(5위 이상)', current: `${rank}위`, target: '5위↑', ratio: rank <= 5 ? 1 : Math.max(0.15, (11 - rank) / 6), achieved: rank <= 5 };
    case 'rank3':
      return { label: '상위권(3위 이상)', current: `${rank}위`, target: '3위↑', ratio: rank <= 3 ? 1 : Math.max(0.1, (11 - rank) / 8), achieved: rank <= 3 };
    case 'champion':
      return { label: '한국시리즈 우승', current: `${rank}위`, target: '우승', ratio: rank === 1 ? 0.9 : 0.25, achieved: team.history[team.history.length - 1]?.year === state.year && Boolean(team.history[team.history.length - 1]?.champion) };
    case 'loyalty70':
      return { label: '팬 충성도 70 이상', current: `${Math.round(team.fanLoyalty)}`, target: '70', ratio: clamp(team.fanLoyalty / 70, 0, 1), achieved: team.fanLoyalty >= 70 };
    case 'loyalty80':
      return { label: '팬 충성도 80 이상', current: `${Math.round(team.fanLoyalty)}`, target: '80', ratio: clamp(team.fanLoyalty / 80, 0, 1), achieved: team.fanLoyalty >= 80 };
    case 'teamHr120':
      return { label: '팀 홈런 120개↑', current: `${ts.teamHr}개`, target: '120개', ratio: clamp(ts.teamHr / 120, 0, 1), achieved: ts.teamHr >= 120 };
    case 'teamHr150':
      return { label: '팀 홈런 150개↑', current: `${ts.teamHr}개`, target: '150개', ratio: clamp(ts.teamHr / 150, 0, 1), achieved: ts.teamHr >= 150 };
    case 'attendance600k':
      return { label: '누적 관중 60만↑', current: `${Math.round(team.finances.totalAttendance / 10000)}만`, target: '60만', ratio: clamp(team.finances.totalAttendance / 600000, 0, 1), achieved: team.finances.totalAttendance >= 600000 };
    case 'starSigning':
      return { label: '스타 선수(OVR 68+) 영입', current: `${stars}명`, target: '1명↑', ratio: stars >= 1 ? 1 : 0, achieved: stars >= 1 };
    default:
      return { label: '기본 보장 계약', current: '-', target: '-', ratio: 1, achieved: false };
  }
}

export function maybeGenerateTradeOffer(state: GameState, day: number): void {
  const userBlock = state.players.filter((p) => p.teamId === state.userTeamId && p.onTradeBlock);
  if (userBlock.length === 0) return;
  const offers = state.incomingOffers ?? [];
  if (offers.length >= 4) return;
  if (Math.random() > 0.45) return;

  const target = userBlock[randInt(0, userBlock.length - 1)];
  const aiTeams = state.teams.filter((t) => !t.isUser);
  const aiTeam = aiTeams[randInt(0, aiTeams.length - 1)];
  const wantVal = calcTradeValue(target, aiTeam.aiMode);
  const aiCandidates = state.players
    .filter((p) => p.teamId === aiTeam.id && p.overall >= 46)
    .sort((a, b) => Math.abs(calcTradeValue(a, aiTeam.aiMode) - wantVal) - Math.abs(calcTradeValue(b, aiTeam.aiMode) - wantVal));
  const give = aiCandidates[0];
  if (!give) return;
  if (offers.some((o) => o.wantPlayerId === target.id && o.givePlayerId === give.id)) return;

  const offer = {
    id: uid('to'),
    day,
    fromTeamId: aiTeam.id,
    givePlayerId: give.id,
    wantPlayerId: target.id,
    note: `${aiTeam.branding.shortName} 구단이 ${target.name} 선수에게 관심을 보였습니다.`,
  };
  state.incomingOffers = [offer, ...offers].slice(0, 4);
  state.notifications.unshift({ id: uid('n'), day, text: `트레이드 오퍼 도착: ${aiTeam.branding.shortName} → ${target.name}`, type: 'info' });
}

export function getTeamFame(team: Team, players: Player[]): number {
  const top = players
    .filter((p) => p.teamId === team.id && p.rosterLevel === 1)
    .map((p) => p.fame ?? clamp(Math.round((p.overall - 36) * 1.4), 5, 95))
    .sort((a, b) => b - a)
    .slice(0, 10);
  if (top.length === 0) return 40;
  const retiredBonus = Math.min(16, (team.retiredNumbers?.length ?? 0) * 2);
  const heritageFame = (team.facilities.museumLevel ?? 0) * 3 + (team.facilities.statuesCount ?? 0) * 1.5;
  const landmarkFame = (team.facilities.landmarkStage ?? 0) * 2;
  const corpMod = getOwnCorpModifiers(team);
  const corpFame = corpMod.active ? Math.round(corpMod.level * 1.5) : 0;
  return Math.min(99, top.reduce((a, b) => a + b, 0) / top.length + retiredBonus + heritageFame + landmarkFame + corpFame);
}

export function previewPrimaryPositionChange(
  p: Player,
  targetPos: BatterPosition,
): {
  naturalPos: BatterPosition;
  currentPrimary: BatterPosition;
  targetPos: BatterPosition;
  baseDefense: number;
  currentEffectiveDefense: number;
  nextEffectiveDefense: number;
  currentOvr: number;
  nextOvr: number;
  multiplier: number;
  label: string;
  isRevertToNatural: boolean;
  isNaturalSecondary: boolean;
} {
  const currentPrimary = (p.primaryPosition ?? p.position) as BatterPosition;
  const naturalPos = (p.naturalPosition ?? currentPrimary) as BatterPosition;
  const naturalSecondaries = p.naturalSecondaries ?? p.secondaryPositions ?? [];
  const isNaturalSecondary = naturalSecondaries.includes(targetPos);
  const conv = calcPositionConversionAdjustment(naturalPos, targetPos, isNaturalSecondary);
  const baseDefense = p.batter?.defense ?? 50;
  const currentEffectiveDefense = getEffectiveDefense(p, currentPrimary).effective;
  const nextEffectiveDefense =
    targetPos === 'DH' || targetPos === naturalPos
      ? baseDefense
      : clamp(Math.round(baseDefense * conv.multiplier), 20, 95);
  const nextOvr = calcOverall({
    ...p,
    primaryPosition: targetPos,
    position: targetPos,
    naturalPosition: naturalPos,
    naturalSecondaries,
  });

  return {
    naturalPos,
    currentPrimary,
    targetPos,
    baseDefense,
    currentEffectiveDefense,
    nextEffectiveDefense,
    currentOvr: p.overall,
    nextOvr,
    multiplier: conv.multiplier,
    label: conv.label,
    isRevertToNatural: targetPos === naturalPos,
    isNaturalSecondary,
  };
}

export function changePrimaryPosition(
  state: GameState,
  playerId: string,
  newPos: BatterPosition,
): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단 정보를 찾을 수 없습니다.' };
  const p = state.players.find((x) => x.id === playerId && x.teamId === userTeam.id);
  if (!p) return { ok: false, message: '소속 선수를 찾을 수 없습니다.' };
  if (p.isPitcher) return { ok: false, message: '투수는 야수 주포지션으로 변경할 수 없습니다.' };

  const allowed: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
  if (!allowed.includes(newPos)) {
    return { ok: false, message: '올바른 포지션을 선택하세요.' };
  }

  const prevPrimary = (p.primaryPosition ?? p.position) as BatterPosition;
  if (prevPrimary === newPos) {
    return { ok: false, message: `이미 주포지션이 ${newPos}입니다.` };
  }

  const beforeDef = getEffectiveDefense(p, prevPrimary).effective;
  const beforeOvr = p.overall;

  if (!p.naturalPosition) {
    p.naturalPosition = prevPrimary;
  }
  if (!p.naturalSecondaries) {
    p.naturalSecondaries = [...(p.secondaryPositions ?? [])];
  }

  const nextSec: BatterPosition[] = [];
  const pushUnique = (pos: BatterPosition) => {
    if (pos !== newPos && pos !== 'DH' && !nextSec.includes(pos)) {
      nextSec.push(pos);
    }
  };
  if (prevPrimary !== 'DH') pushUnique(prevPrimary);
  if (p.naturalPosition && p.naturalPosition !== 'DH') pushUnique(p.naturalPosition);
  for (const s of p.naturalSecondaries) pushUnique(s);
  p.secondaryPositions = nextSec.slice(0, 3);

  p.primaryPosition = newPos;
  p.position = newPos;
  p.overall = calcOverall(p);
  p.potential = Math.max(p.potential, p.overall);

  const afterDef = getEffectiveDefense(p, newPos).effective;
  const afterOvr = p.overall;

  preserveAndPatchLineupAndRotation(userTeam, state.players);

  const defNote = newPos === 'DH' ? '수비 없음' : `수비 ${beforeDef}→${afterDef}`;
  return {
    ok: true,
    message: `${p.name} 주포지션 변경: ${prevPrimary} → ${newPos} (${defNote}, OVR ${beforeOvr}→${afterOvr})`,
  };
}

export function simulateAiToAiTrade(state: GameState, day: number): void {
  const buyers = state.teams.filter((t) => !t.isUser && t.aiMode === 'winNow');
  const sellers = state.teams.filter((t) => !t.isUser && t.aiMode === 'rebuild');
  if (buyers.length === 0 || sellers.length === 0) return;
  if (Math.random() > 0.45) return;

  const buyer = buyers[randInt(0, buyers.length - 1)];
  const seller = sellers[randInt(0, sellers.length - 1)];
  if (buyer.id === seller.id) return;

  // Seller offers a veteran (age >= 28), buyer offers a prospect (age <= 24)
  const vet = state.players
    .filter((p) => p.teamId === seller.id && !p.isForeign && p.age >= 28 && p.overall >= 58)
    .sort((a, b) => b.overall - a.overall)[0];
  const prospect = state.players
    .filter((p) => p.teamId === buyer.id && !p.isForeign && p.age <= 24 && p.potential >= 62)
    .sort((a, b) => b.potential - a.potential)[0];
  if (!vet || !prospect) return;

  vet.teamId = buyer.id;
  vet.rosterLevel = 1;
  vet.onTradeBlock = false;
  prospect.teamId = seller.id;
  prospect.rosterLevel = 2;
  prospect.onTradeBlock = false;
  autoSetLineupAndRotation(buyer, state.players);
  autoSetLineupAndRotation(seller, state.players);
  state.notifications.unshift({
    id: uid('n'),
    day,
    text: `[리그 트레이드] ${buyer.branding.shortName} ${prospect.name} ↔ ${seller.branding.shortName} ${vet.name}`,
    type: 'info',
  });
}

export function getTeamWeakestPosition(team: Team, players: Player[]): Position {
  const checkPos: Position[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'SP', 'RP'];
  const tp = players.filter((p) => p.teamId === team.id);
  let worstPos: Position = 'SP';
  let worstOvr = 999;
  for (const pos of checkPos) {
    const best = tp.filter((p) => p.position === pos).sort((a, b) => b.overall - a.overall)[0];
    const score = best ? best.overall : 30;
    if (score < worstOvr) {
      worstOvr = score;
      worstPos = pos;
    }
  }
  return worstPos;
}

export function manageAiRostersInSeason(state: GameState): void {
  for (const t of state.teams) {
    if (t.isUser) continue;
    const tp = state.players.filter((p) => p.teamId === t.id);
    // Mid-season foreign replacement if injured or under 2 regular foreign players
    const injuredForeign = tp.find((p) => p.isForeign && !p.isAsianQuota && p.injuryDays >= 18);
    if (injuredForeign) {
      const replIdx = state.foreignPool.findIndex((f) => !f.isAsianQuota && f.isPitcher === injuredForeign.isPitcher);
      if (replIdx >= 0 && t.finances.cash > 20) {
        const [repl] = state.foreignPool.splice(replIdx, 1);
        state.players = state.players.filter((x) => x.id !== injuredForeign.id);
        repl.teamId = t.id;
        repl.rosterLevel = 1;
        repl.contractYears = 1;
        state.players.push(repl);
      }
    } else if (tp.filter((p) => p.isForeign && !p.isAsianQuota).length < 2 && t.finances.cash > 25) {
      const replIdx = state.foreignPool.findIndex((f) => !f.isAsianQuota);
      if (replIdx >= 0) {
        const [repl] = state.foreignPool.splice(replIdx, 1);
        repl.teamId = t.id;
        repl.rosterLevel = 1;
        repl.contractYears = 1;
        state.players.push(repl);
      }
    }
    // Demote injured 1군 players and call up healthy 2군 replacements
    for (const p of tp) {
      if (p.rosterLevel === 1 && (p.injuryDays > 0 || p.fatigue >= 82)) {
        const sub = tp
          .filter((x) => x.rosterLevel === 2 && x.injuryDays === 0 && x.isPitcher === p.isPitcher && x.fatigue < 45)
          .sort((a, b) => b.overall - a.overall)[0];
        if (sub) {
          p.rosterLevel = 2;
          sub.rosterLevel = 1;
        }
      }
    }
    // Emergency depth guard: if total healthy pitchers fall below 9, add call-up depth RPs up to 10
    let healthyPitCount = state.players.filter((p) => p.teamId === t.id && p.isPitcher && p.injuryDays === 0).length;
    while (healthyPitCount < 10) {
      const repl = generatePlayer({
        teamId: t.id,
        position: 'RP',
        age: randInt(21, 27),
        meanOvr: 50,
        rosterLevel: 1,
        salary: 0.4,
      });
      state.players.push(repl);
      healthyPitCount += 1;
    }
    balanceAiFirstTeamRoster(t, state.players, true);
  }
}

export function pushMediaArticle(
  state: GameState,
  day: number,
  category: MediaArticle['category'],
  headline: string,
  sentiment: MediaArticle['sentiment'],
): void {
  const feed = state.mediaFeed ?? [];
  if (feed[0]?.headline === headline && Math.abs(feed[0].day - day) < 4) return;
  const item: MediaArticle = {
    id: uid('m'),
    day,
    year: state.year,
    category,
    headline,
    sentiment,
  };
  state.mediaFeed = [item, ...feed].slice(0, 30);
}

export function assignAiBidsToFaPool(state: GameState): void {
  const aiTeams = state.teams.filter((t) => !t.isUser && t.finances.cash >= 15);
  if (aiTeams.length === 0) return;
  for (const fa of state.faPool) {
    if (fa.overall >= 58 && Math.random() < 0.72) {
      const capFit = aiTeams.filter(
        (t) =>
          calcTeamTaxablePayroll(state.players.filter((p) => p.teamId === t.id), fa.salary).taxablePayroll <=
          state.salaryCap * 1.18,
      );
      const pool = capFit.length > 0 ? capFit : aiTeams;
      const bidder = pool[randInt(0, pool.length - 1)];
      fa.aiBidTeamId = bidder.id;
      fa.aiBidSalary = Math.round((fa.salary + rand(0.2, 1.4)) * 10) / 10;
      fa.aiBidYears = fa.overall >= 66 ? 3 : 2;
    } else {
      fa.aiBidTeamId = undefined;
      fa.aiBidSalary = undefined;
      fa.aiBidYears = undefined;
    }
  }
}

export function businessUpgradeCost(kind: 'goodsShop' | 'foodCourt' | 'vipLounge' | 'ottChannel', level: number): number {
  const base = kind === 'vipLounge' ? 35 : kind === 'foodCourt' ? 25 : kind === 'goodsShop' ? 18 : 15;
  return Math.round(base + level * 14);
}

export function getRegionName(regionId?: string): string {
  if (!regionId) return '해외';
  return HOMETOWN_MAP.get(regionId)?.name ?? REGIONS.find((r) => r.id === regionId)?.shortName ?? '기타';
}

export function getRegionProvince(regionId?: string): string {
  if (!regionId) return '';
  return HOMETOWN_MAP.get(regionId)?.province ?? REGIONS.find((r) => r.id === regionId)?.province ?? '';
}

export function isSameProvince(p: Player, teamRegionId: string): boolean {
  if (p.isForeign) return false;
  const teamReg = REGIONS.find((r) => r.id === teamRegionId);
  if (!teamReg) return false;
  if (p.hometownRegionId) {
    const hProv = HOMETOWN_MAP.get(p.hometownRegionId)?.province ?? REGIONS.find((r) => r.id === p.hometownRegionId)?.province;
    if (hProv) return hProv === teamReg.province;
  }
  return Boolean(p.hometownProvince && p.hometownProvince === teamReg.province);
}

export function formatPersonalityGrade(p: Player): { ethic: string; clutch: string; loyalty: string } {
  const ethic = p.personality.workEthic >= 70 ? '성실' : p.personality.workEthic >= 45 ? '보통' : '게으름';
  const clutch = p.personality.clutch >= 70 ? '강심장' : p.personality.clutch >= 45 ? '보통' : '소심';
  const loyalty = p.personality.loyalty >= 70 ? '원클럽' : p.personality.loyalty >= 45 ? '보통' : '비즈니스';
  return { ethic, clutch, loyalty };
}

export function applyRivalTransferPenalty(state: GameState, movedPlayer: Player, destTeamId: string): boolean {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const destTeam = state.teams.find((t) => t.id === destTeamId);
  if (!userTeam || !destTeam) return false;
  const userRegion = REGIONS.find((r) => r.id === userTeam.regionId);
  const isRival = Boolean(userRegion?.rivals.includes(destTeam.regionId));
  if (!isRival) return false;
  const isLocal = isSameProvince(movedPlayer, userTeam.regionId);
  const isStar = (movedPlayer.fame ?? 30) >= 55 || movedPlayer.overall >= 64;
  if (!isLocal && !isStar) return false;
  const drop = isLocal && isStar ? 8 : 5;
  userTeam.fanLoyalty = clamp(userTeam.fanLoyalty - drop, 10, 100);
  pushMediaArticle(
    state,
    state.day,
    'transfer',
    `[팬 항명] ${isLocal ? '연고지 출신 ' : ''}${movedPlayer.name}의 라이벌(${destTeam.branding.shortName}) 이적에 팬심 -${drop} 급락!`,
    'neg',
  );
  return true;
}

export function proposeRetirement(state: GameState, playerId: string): { accepted: boolean; message: string } {
  const p = state.players.find((x) => x.id === playerId);
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!p || !t) return { accepted: false, message: '선수를 찾을 수 없습니다.' };

  // Acceptance depends on age, loyalty, and overall
  const acceptProb = clamp(0.25 + (p.age - 32) * 0.14 + (p.personality.loyalty - 50) * 0.004 - Math.max(0, p.overall - 62) * 0.03, 0.15, 0.92);
  const accepted = Math.random() < acceptProb;

  if (state.phase === 'offseason') {
    if (accepted) {
      state.retiredLegends.unshift({
        name: p.name,
        teamName: t.branding.fullName,
        year: state.year,
        line: p.isPitcher ? `통산 ${p.careerStats.wins}승 ${p.careerStats.saves}세` : `통산 ${p.careerStats.hits}안타 ${p.careerStats.hr}HR`,
      });
      state.players = state.players.filter((x) => x.id !== playerId);
      t.fanLoyalty = clamp(t.fanLoyalty + 2, 10, 100);
      autoSetLineupAndRotation(t, state.players);
      const coachOffer = createRetiredCoachOffer(p, state.year);
      state.retiredCoachOffers = [...(state.retiredCoachOffers ?? []), coachOffer];
      state.notifications.unshift({
        id: uid('n'),
        day: state.day,
        text: `[코치 제의] 은퇴한 ${p.name} 선수를 ${ROLE_LABELS_KO[coachOffer.coach.role]}(능력 ${coachOffer.coach.rating})로 영입할 수 있습니다!`,
        type: 'good',
      });
      pushMediaArticle(state, state.day, 'board', `[은퇴] ${p.name}, 구단 권유를 수락하고 현역 은퇴`, 'neutral');
      return { accepted: true, message: `${p.name} 선수가 은퇴를 수락했습니다. (팬심 +2 · 코치 제의 가능!)` };
    }
    p.teamId = null;
    p.retirementRefused = false;
    state.players = state.players.filter((x) => x.id !== playerId);
    state.faPool = [p, ...(state.faPool ?? []).filter((x) => x.id !== playerId)].slice(0, 60);
    autoSetLineupAndRotation(t, state.players);
    pushMediaArticle(state, state.day, 'transfer', `[미계약 방출] ${p.name}, 은퇴 거부 후 FA 시장으로 이동`, 'neg');
    return { accepted: false, message: `${p.name} 선수가 현역 연장을 원해 미계약 FA로 풀렸습니다.` };
  }

  // In-season proposal
  if (accepted) {
    p.retiringAfterSeason = true;
    p.retirementRefused = false;
    t.fanLoyalty = clamp(t.fanLoyalty + 1.5, 10, 100);
    pushMediaArticle(state, state.day, 'board', `[은퇴 예고] ${p.name}, 올 시즌 종료 후 은퇴 발표`, 'neutral');
    return { accepted: true, message: `${p.name} 선수가 시즌 종료 후 은퇴하기로 합의했습니다!` };
  }
  p.retirementRefused = true;
  p.retiringAfterSeason = false;
  p.morale = clamp(p.morale - 15, 15, 99);
  pushMediaArticle(state, state.day, 'transfer', `[불화] ${p.name}, 구단의 은퇴 권유 거절… 시즌 후 미계약 예정`, 'neg');
  return { accepted: false, message: `${p.name} 선수가 은퇴를 거절했습니다! 시즌 후 미계약(FA)으로 풀립니다.` };
}

export function simulateFarmDay(state: GameState): void {
  const byTeam = new Map(state.teams.map((t) => [t.id, t]));
  const injFreqOpt = state.options?.injuryFrequency ?? 'normal';
  const injFreqMult = injFreqOpt === 'off' ? 0 : injFreqOpt === 'low' ? 0.5 : injFreqOpt === 'high' ? 1.65 : 1.0;
  const injSevOpt = state.options?.injurySeverity ?? 'normal';
  const injSevMult = injSevOpt === 'mild' ? 0.6 : injSevOpt === 'severe' ? 1.5 : 1.0;
  for (const p of state.players) {
    if (!p.teamId || p.rosterLevel !== 2 || p.injuryDays > 0) continue;
    const team = byTeam.get(p.teamId);
    const futuresLv = team?.facilities.futuresComplexLevel ?? 0;
    const injuryMult = futuresLv >= 2 ? 0.45 : futuresLv === 1 ? 0.7 : 1.0;
    if (injFreqMult > 0 && Math.random() < 0.0022 * injuryMult * injFreqMult) {
      p.injuryDays = Math.max(2, Math.round(randInt(3, 9) * injSevMult));
      p.injuryType = p.isPitcher ? '2군 투구 피로' : '2군 훈련 경미한 통증';
      continue;
    }
    const fs = p.farmStats ?? { games: 0, ab: 0, hits: 0, hr: 0, rbi: 0, ipOuts: 0, er: 0, so: 0 };
    if (!p.isPitcher && p.batter) {
      fs.games += 2;
      const abs = randInt(6, 8);
      const hitProb = clamp(0.21 + (p.batter.contact - 48) * 0.003, 0.14, 0.36);
      const hrProb = clamp(0.015 + (p.batter.power - 50) * 0.001, 0.004, 0.07);
      let h = 0;
      let hr = 0;
      for (let i = 0; i < abs; i++) {
        if (Math.random() < hitProb) {
          h += 1;
          if (Math.random() < hrProb / hitProb) hr += 1;
        }
      }
      fs.ab += abs;
      fs.hits += h;
      fs.hr += hr;
      fs.rbi += hr + (Math.random() < 0.35 ? 1 : 0);
    } else if (p.isPitcher && p.pitcher) {
      fs.games += 1;
      const outs = p.position === 'SP' ? randInt(12, 18) : randInt(3, 6);
      const erRate = clamp(4.8 - (p.pitcher.stuff + p.pitcher.control - 100) * 0.06, 1.8, 7.2);
      const er = Math.max(0, Math.round((outs / 27) * erRate + (Math.random() < 0.3 ? 1 : 0) - 0.2));
      const so = Math.max(0, Math.round((outs / 3) * (0.7 + (p.pitcher.stuff - 50) * 0.015)));
      fs.ipOuts += outs;
      fs.er += er;
      fs.so += so;
    }
    p.farmStats = fs;
  }
}

export function calcPayrollAndTax(state: GameState, teamId: string, extraSalary = 0) {
  const team = state.teams.find((t) => t.id === teamId);
  const teamPlayers = state.players.filter((p) => p.teamId === teamId);
  const tp = calcTeamTaxablePayroll(teamPlayers, extraSalary);
  const currentPayroll = tp.totalPayroll;
  const projectedPayroll = Math.round((currentPayroll + extraSalary) * 10) / 10;
  const corpMod = team ? getOwnCorpModifiers(team) : { luxuryTaxMult: 1 };
  const lux = calcProgressiveLuxuryTax(tp.taxablePayroll, state.salaryCap, team?.luxuryTaxStreak ?? 0, corpMod.luxuryTaxMult);
  return {
    currentPayroll,
    projectedPayroll,
    taxablePayroll: tp.taxablePayroll,
    exemptPlayer: tp.exemptPlayer,
    cap: state.salaryCap,
    overCap: lux.overAmount > 0,
    overAmount: lux.overAmount,
    overPct: lux.overPct,
    bracketLabel: lux.bracketLabel,
    repeatMult: lux.repeatMult,
    baseTax: lux.baseTax,
    corpCutPct: lux.corpCutPct,
    slices: lux.slices,
    streak: team?.luxuryTaxStreak ?? 0,
    tax: lux.totalTax,
  };
}

export interface PositionDepthInfo {
  position: Position;
  firstCount: number;
  secondCount: number;
  totalCount: number;
  minRecommended: number;
  bestOvr: number;
  bestPlayerName: string;
  leagueAvgBestOvr: number;
  status: 'shortage' | 'weak' | 'solid' | 'strong';
}

const DEPTH_POSITIONS: Position[] = ['SP', 'RP', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];
const MIN_POS_RECOMMENDED: Record<Position, number> = {
  SP: 6,
  RP: 8,
  C: 2,
  '1B': 1,
  '2B': 1,
  '3B': 1,
  SS: 2,
  LF: 1,
  CF: 2,
  RF: 1,
  DH: 1,
};

export function getTeamPositionDepth(state: GameState, teamId: string): PositionDepthInfo[] {
  const teamPlayers = state.players.filter((p) => p.teamId === teamId);
  const teamBatters = teamPlayers.filter((p) => !p.isPitcher);
  const getBestDhCandidate = (playersList: Player[]): Player | undefined => {
    const dedicated = playersList
      .filter((p) => p.position === 'DH')
      .sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);
    if (dedicated.length > 0) return dedicated[0];
    const sorted = playersList
      .filter((p) => !p.isPitcher)
      .sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);
    return sorted[8] ?? sorted[0];
  };

  return DEPTH_POSITIONS.map((position) => {
    const posPlayers = teamPlayers
      .filter((p) => p.position === position)
      .sort((a, b) => a.rosterLevel - b.rosterLevel || b.overall - a.overall);
    const firstCount = posPlayers.filter((p) => p.rosterLevel === 1).length;
    const secondCount = posPlayers.filter((p) => p.rosterLevel === 2).length;
    const totalCount = posPlayers.length;
    const minRecommended = MIN_POS_RECOMMENDED[position];
    const best = position === 'DH' ? getBestDhCandidate(teamBatters) : posPlayers[0];
    const bestOvr = best?.overall ?? 0;
    const bestPlayerName = best?.name ?? '-';

    let sumBest = 0;
    let countedTeams = 0;
    for (const t of state.teams) {
      if (position === 'DH') {
        const tb = state.players.filter((p) => p.teamId === t.id && !p.isPitcher);
        const dhBest = getBestDhCandidate(tb);
        if (dhBest) {
          sumBest += dhBest.overall;
          countedTeams += 1;
        }
      } else {
        const tp = state.players.filter((p) => p.teamId === t.id && p.position === position);
        if (tp.length > 0) {
          sumBest += Math.max(...tp.map((p) => p.overall));
          countedTeams += 1;
        }
      }
    }
    const leagueAvgBestOvr = countedTeams > 0 ? Math.round((sumBest / countedTeams) * 10) / 10 : 58;

    let status: PositionDepthInfo['status'];
    if (position === 'DH') {
      if (teamBatters.length < 9) {
        status = 'shortage';
      } else if (bestOvr < leagueAvgBestOvr - 3) {
        status = 'weak';
      } else if (bestOvr >= leagueAvgBestOvr + 3) {
        status = 'strong';
      } else {
        status = 'solid';
      }
    } else if (totalCount < minRecommended || firstCount === 0) {
      status = 'shortage';
    } else if (bestOvr < leagueAvgBestOvr - 3) {
      status = 'weak';
    } else if (bestOvr >= leagueAvgBestOvr + 3) {
      status = 'strong';
    } else {
      status = 'solid';
    }

    return {
      position,
      firstCount,
      secondCount,
      totalCount,
      minRecommended,
      bestOvr,
      bestPlayerName,
      leagueAvgBestOvr,
      status,
    };
  });
}

const ROLE_LABELS_KO: Record<CoachRole, string> = {
  manager: '감독',
  hitting: '타격코치',
  pitching: '투수코치',
  development: '육성코치',
  scout: '스카우트',
  medical: '트레이너',
};

export function maybeCreateManagerRequest(state: GameState, day: number): void {
  if (state.managerRequest || state.phase !== 'regular' || day > 60) return;
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return;
  const depth = getTeamPositionDepth(state, userTeam.id).filter((d) => d.position !== 'DH');
  if (depth.length === 0) return;

  const sorted = [...depth].sort((a, b) => {
    const aShort = a.status === 'shortage' ? 1 : 0;
    const bShort = b.status === 'shortage' ? 1 : 0;
    if (aShort !== bShort) return bShort - aShort;
    return a.bestOvr - a.leagueAvgBestOvr - (b.bestOvr - b.leagueAvgBestOvr);
  });
  const target = sorted[0];
  const targetOvr = clamp(Math.round(target.leagueAvgBestOvr), 56, 66);
  const mgr = userTeam.coaches.find((c) => c.role === 'manager');
  const mgrName = mgr?.name ?? '감독';
  const req: ManagerRequest = {
    id: uid('mr'),
    year: state.year,
    position: target.position,
    targetOvr,
    deadlineDay: 90,
    message:
      target.status === 'shortage'
        ? `${mgrName} 감독: ${target.position} 자원이 부족합니다. 트레이드 마감 전까지 OVR ${targetOvr}+ 보강을 요청합니다.`
        : `${mgrName} 감독: 우승권 도약을 위해 ${target.position} 전력 강화(OVR ${targetOvr}+)가 필요합니다.`,
    status: 'active',
  };
  state.managerRequest = req;
  state.notifications.unshift({
    id: uid('n'),
    day,
    text: `[감독 요청] ${req.message}`,
    type: 'info',
  });
}

export function checkManagerRequestFulfillment(state: GameState, acquiredPlayer?: Player): boolean {
  const req = state.managerRequest;
  if (!req || req.status !== 'active') return false;
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return false;

  const depth = getTeamPositionDepth(state, userTeam.id).find((d) => d.position === req.position);
  const meetsDepth = !depth || depth.totalCount >= depth.minRecommended;
  const directMatch = Boolean(
    acquiredPlayer &&
      acquiredPlayer.teamId === userTeam.id &&
      acquiredPlayer.position === req.position &&
      acquiredPlayer.overall >= req.targetOvr,
  );
  const rosterMatch = state.players.some(
    (p) =>
      p.teamId === userTeam.id &&
      p.rosterLevel === 1 &&
      p.position === req.position &&
      p.overall >= req.targetOvr &&
      meetsDepth,
  );

  if (!directMatch && !rosterMatch) return false;

  req.status = 'fulfilled';
  const mgr = userTeam.coaches.find((c) => c.role === 'manager');
  if (mgr) mgr.satisfaction = clamp(mgr.satisfaction + 12, 0, 100);
  userTeam.chemistry = clamp(userTeam.chemistry + 5, 10, 100);
  userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + 2, 10, 100);
  pushMediaArticle(
    state,
    state.day,
    'board',
    `[보강 완료] ${userTeam.branding.shortName}, ${req.position} 보강 성공! 감독 만족도·팀 케미 상승`,
    'pos',
  );
  state.notifications.unshift({
    id: uid('n'),
    day: state.day,
    text: `[감독 만족] ${req.position} 보강 요청 달성! (감독 만족도 +12, 케미 +5, 팬심 +2)`,
    type: 'good',
  });
  return true;
}

export function maybeGenerateCoachPoachOffer(state: GameState, day: number): void {
  if (state.phase !== 'offseason') return;
  if ((state.coachPoachOffers?.length ?? 0) >= 2) return;
  if (Math.random() >= 0.62) return;

  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return;
  const eligible = userTeam.coaches.filter((c) => (c.role === 'manager' ? c.rating >= 68 : c.rating >= 64));
  if (eligible.length === 0) return;
  const nonMgr = eligible.filter((c) => c.role !== 'manager');
  const pool = nonMgr.length > 0 ? nonMgr : eligible;
  const coach = pool[randInt(0, pool.length - 1)];

  const aiTeams = state.teams.filter((t) => !t.isUser && t.finances.cash >= 30);
  if (aiTeams.length === 0) return;
  const fromTeam = aiTeams[randInt(0, aiTeams.length - 1)];

  const offerSalary = Math.round((coach.salary + rand(1.2, 2.8)) * 10) / 10;
  const buyoutCompensation = Math.round(clamp((coach.rating - 50) * 0.25, 3, 10) * 10) / 10;
  const roleLabel = ROLE_LABELS_KO[coach.role];
  const offer: CoachPoachOffer = {
    id: uid('cp'),
    day,
    coachId: coach.id,
    coachName: coach.name,
    coachRole: coach.role,
    fromTeamId: fromTeam.id,
    offerSalary,
    buyoutCompensation,
    note: `${fromTeam.branding.shortName} 구단이 ${coach.name} ${roleLabel}에게 연 ${offerSalary}억 영입을 제안했습니다.`,
  };
  state.coachPoachOffers = [...(state.coachPoachOffers ?? []), offer];
  state.notifications.unshift({
    id: uid('n'),
    day,
    text: `[코치 영입 제안] ${offer.note}`,
    type: 'warn',
  });
  pushMediaArticle(state, day, 'board', `[루머] ${fromTeam.branding.shortName}, ${userTeam.branding.shortName} ${coach.name} ${roleLabel} 영입 추진`, 'neutral');
}

export function respondCoachPoachOffer(state: GameState, offerId: string, retain: boolean): string {
  const offer = (state.coachPoachOffers ?? []).find((o) => o.id === offerId);
  state.coachPoachOffers = (state.coachPoachOffers ?? []).filter((o) => o.id !== offerId);
  if (!offer) return '해당 제안을 찾을 수 없습니다.';

  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return '구단 정보를 찾을 수 없습니다.';
  const coach = userTeam.coaches.find((c) => c.id === offer.coachId);
  const roleLabel = ROLE_LABELS_KO[offer.coachRole];
  if (!coach) return `${offer.coachName} ${roleLabel}가 이미 팀에 없습니다.`;

  if (retain) {
    coach.salary = offer.offerSalary;
    coach.satisfaction = clamp(coach.satisfaction + 12, 0, 100);
    return `${coach.name} ${roleLabel} 잔류 성공! (연 ${offer.offerSalary}억, 만족도 +12)`;
  }

  const fromTeam = state.teams.find((t) => t.id === offer.fromTeamId);
  userTeam.finances.cash = Math.round(clamp(userTeam.finances.cash + offer.buyoutCompensation, -30, MAX_TEAM_CASH) * 10) / 10;
  if (fromTeam) {
    fromTeam.coaches = sortCoachesByRole([...fromTeam.coaches.filter((c) => c.role !== coach.role), { ...coach, salary: offer.offerSalary }]);
  }
  const replacement = generateCoach(coach.role, randInt(54, 61));
  userTeam.coaches = sortCoachesByRole([...userTeam.coaches.filter((c) => c.id !== coach.id), replacement]);
  pushMediaArticle(
    state,
    state.day,
    'board',
    `[코치 이적] ${coach.name} ${roleLabel}, ${fromTeam?.branding.shortName ?? '타 구단'}으로 이적 (보상금 +${offer.buyoutCompensation}억)`,
    'neutral',
  );
  return `${coach.name} ${roleLabel} 이적 허용 (보상금 +${offer.buyoutCompensation}억 · 후임 ${replacement.name})`;
}

export function respondCoachDemand(
  state: GameState,
  demandId: string,
  accept: boolean,
): { ok: boolean; message: string } {
  const demand = (state.coachDemands ?? []).find((d) => d.id === demandId);
  if (!demand) return { ok: false, message: '해당 코치 재계약 요청을 찾을 수 없습니다.' };
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단 정보를 찾을 수 없습니다.' };
  const coach = userTeam.coaches.find((c) => c.id === demand.coachId);
  const roleLabel = ROLE_LABELS_KO[demand.coachRole];

  if (!coach) {
    state.coachDemands = (state.coachDemands ?? []).filter((d) => d.id !== demandId);
    return { ok: false, message: `${demand.coachName} ${roleLabel}가 이미 구단에 없습니다.` };
  }

  if (accept) {
    if (userTeam.finances.cash < demand.signingBonus) {
      return {
        ok: false,
        message: `계약금 자금이 부족합니다. (필요 ${demand.signingBonus}억, 보유 ${userTeam.finances.cash.toFixed(1)}억)`,
      };
    }
    state.coachDemands = (state.coachDemands ?? []).filter((d) => d.id !== demandId);
    userTeam.finances.cash = Math.round((userTeam.finances.cash - demand.signingBonus) * 10) / 10;
    userTeam.finances.deadCapExpense = Math.round(((userTeam.finances.deadCapExpense ?? 0) + demand.signingBonus) * 10) / 10;
    coach.salary = demand.requestedSalary;
    coach.contractYears = demand.addYears;
    coach.satisfaction = clamp(coach.satisfaction + 15, 0, 100);
    if (demand.reason === 'champion') {
      coach.rating = clamp(coach.rating + 1, 40, 95);
    }
    pushMediaArticle(
      state,
      state.day,
      'board',
      `[코치 재계약] ${userTeam.branding.shortName}, ${coach.name} ${roleLabel} ${demand.addYears}년 재계약 체결 (연 ${demand.requestedSalary}억)`,
      'pos',
    );
    return {
      ok: true,
      message: `${coach.name} ${roleLabel} 재계약 완료! (연 ${demand.requestedSalary}억 · ${demand.addYears}년 · 계약금 -${demand.signingBonus}억)`,
    };
  }

  state.coachDemands = (state.coachDemands ?? []).filter((d) => d.id !== demandId);
  const departing = { ...coach, salary: demand.requestedSalary, tenureYears: 0 };
  if (!(state.coachPool ?? []).some((c) => c.id === departing.id)) {
    state.coachPool.unshift(departing);
  }
  const replacement = generateCoach(coach.role, 58);
  userTeam.coaches = sortCoachesByRole([...userTeam.coaches.filter((c) => c.id !== coach.id), replacement]);
  pushMediaArticle(
    state,
    state.day,
    'board',
    `[코치 결별] ${userTeam.branding.shortName}, ${coach.name} ${roleLabel}와 재계약 결렬 → 신임 ${replacement.name}`,
    'neutral',
  );
  return {
    ok: true,
    message: `${coach.name} ${roleLabel}와 결별했습니다. 신임 ${replacement.name}(능력 ${replacement.rating}) 선임`,
  };
}

export function respondContractDemand(
  state: GameState,
  demandId: string,
  action: 'accept' | 'negotiate' | 'reject',
): { ok: boolean; message: string } {
  const demand = (state.contractDemands ?? []).find((d) => d.id === demandId);
  if (!demand) return { ok: false, message: '해당 재협상 요청을 찾을 수 없습니다.' };
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const p = state.players.find((x) => x.id === demand.playerId && x.teamId === state.userTeamId);
  if (!userTeam || !p) {
    state.contractDemands = (state.contractDemands ?? []).filter((d) => d.id !== demandId);
    return { ok: false, message: '해당 선수가 이미 팀에 없습니다.' };
  }

  if (action === 'accept') {
    if (userTeam.finances.cash < demand.signingBonus) {
      return {
        ok: false,
        message: `계약금 자금이 부족합니다. (필요 ${demand.signingBonus}억, 보유 ${userTeam.finances.cash.toFixed(1)}억)`,
      };
    }
    state.contractDemands = (state.contractDemands ?? []).filter((d) => d.id !== demandId);
    userTeam.finances.cash = Math.round((userTeam.finances.cash - demand.signingBonus) * 10) / 10;
    userTeam.finances.deadCapExpense = Math.round(((userTeam.finances.deadCapExpense ?? 0) + demand.signingBonus) * 10) / 10;
    p.signingBonusPaid = Math.round(((p.signingBonusPaid ?? 0) + demand.signingBonus) * 10) / 10;
    p.signedYear = state.year;
    p.salary = demand.requestedSalary;
    p.contractYears = demand.newContractYears;
    p.morale = clamp(p.morale + 14, 0, 100);
    p.personality.loyalty = clamp(p.personality.loyalty + 3, 1, 100);
    p.tradeRequested = false;
    pushMediaArticle(
      state,
      state.day,
      'transfer',
      `[계약 갱신] ${p.name}, 활약 인정받아 연봉 ${demand.requestedSalary}억(${demand.newContractYears}년) 갱신`,
      'pos',
    );
    return {
      ok: true,
      message: `${p.name} 계약 갱신 완료! (연 ${demand.requestedSalary}억 · ${demand.newContractYears}년 · 계약금 -${demand.signingBonus}억)`,
    };
  }

  if (action === 'negotiate') {
    const midBonus = Math.round(demand.signingBonus * 0.5 * 10) / 10;
    if (userTeam.finances.cash < midBonus) {
      return {
        ok: false,
        message: `절충 계약금 자금이 부족합니다. (필요 ${midBonus}억, 보유 ${userTeam.finances.cash.toFixed(1)}억)`,
      };
    }
    state.contractDemands = (state.contractDemands ?? []).filter((d) => d.id !== demandId);
    const midSal = Math.round((p.salary + (demand.requestedSalary - p.salary) * 0.55) * 10) / 10;
    const mgrRating = userTeam.coaches.find((c) => c.role === 'manager')?.rating ?? 60;
    const prob = clamp(0.45 + (p.personality.loyalty - 50) * 0.006 + (mgrRating - 60) * 0.008, 0.35, 0.85);
    if (Math.random() < prob) {
      userTeam.finances.cash = Math.round((userTeam.finances.cash - midBonus) * 10) / 10;
      userTeam.finances.deadCapExpense = Math.round(((userTeam.finances.deadCapExpense ?? 0) + midBonus) * 10) / 10;
      p.signingBonusPaid = Math.round(((p.signingBonusPaid ?? 0) + midBonus) * 10) / 10;
      p.signedYear = state.year;
      p.salary = midSal;
      p.contractYears = demand.newContractYears;
      p.morale = clamp(p.morale + 8, 0, 100);
      p.tradeRequested = false;
      return {
        ok: true,
        message: `${p.name} 절충 협상 타결! (연 ${midSal}억 · ${demand.newContractYears}년 · 계약금 -${midBonus}억)`,
      };
    }
    p.morale = clamp(p.morale - 10, 10, 100);
    p.tradeRequested = true;
    return {
      ok: true,
      message: `${p.name} 절충안 결렬… 기존 계약 유지 (사기 -10, 불만 발생)`,
    };
  }

  state.contractDemands = (state.contractDemands ?? []).filter((d) => d.id !== demandId);
  p.morale = clamp(p.morale - 18, 10, 100);
  p.personality.loyalty = clamp(p.personality.loyalty - 6, 1, 100);
  if (p.morale < 52) {
    p.tradeRequested = true;
    p.onTradeBlock = true;
  }
  pushMediaArticle(
    state,
    state.day,
    'transfer',
    `[협상 결렬] ${userTeam.branding.shortName}, ${p.name}의 연봉 재협상 요구 거절`,
    'neg',
  );
  return {
    ok: true,
    message: `${p.name} 재협상 거절: 기존 계약 유지 (사기 -18${p.tradeRequested ? ' · 트레이드 요청' : ''})`,
  };
}

export function maybeGeneratePlayerDemand(state: GameState, day: number): void {
  if (state.phase !== 'regular' || state.tradeDeadlinePassed) return;
  if ((state.playerDemands?.length ?? 0) >= 2) return;

  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return;
  const existingIds = new Set((state.playerDemands ?? []).map((d) => d.playerId));
  const rank = Math.max(1, getStandings(state.teams).findIndex((t) => t.id === userTeam.id) + 1);
  const myPlayers = state.players.filter((p) => p.teamId === userTeam.id && !existingIds.has(p.id) && !p.tradeRequested);

  let chosen: { player: Player; reasonType: PlayerDemand['reasonType']; message: string } | null = null;
  for (const p of myPlayers) {
    if (p.rosterLevel === 2 && p.overall >= 58 && p.age >= 23 && Math.random() < 0.35) {
      chosen = {
        player: p,
        reasonType: 'playingTime',
        message: `2군에 머무는 시간이 길어져 1군 출전 기회 또는 타팀 트레이드를 요청했습니다.`,
      };
      break;
    }
    if (p.age >= 31 && p.overall >= 63 && rank >= 7 && !p.isFranchiseStar && Math.random() < 0.3) {
      chosen = {
        player: p,
        reasonType: 'contender',
        message: `커리어 황혼기에 우승 도전 팀으로의 트레이드를 원하고 있습니다.`,
      };
      break;
    }
    if (p.morale < 46 && p.personality.loyalty < 55 && Math.random() < 0.4) {
      chosen = {
        player: p,
        reasonType: 'morale',
        message: `낮은 팀 사기와 불만으로 타 구단 이적을 공식 요청했습니다.`,
      };
      break;
    }
  }
  if (!chosen) return;

  chosen.player.tradeRequested = true;
  const demand: PlayerDemand = {
    id: uid('pd'),
    day,
    playerId: chosen.player.id,
    reasonType: chosen.reasonType,
    message: chosen.message,
  };
  state.playerDemands = [...(state.playerDemands ?? []), demand];
  state.notifications.unshift({
    id: uid('n'),
    day,
    text: `[이적 요청] ${chosen.player.name}(${chosen.player.position}): ${chosen.message}`,
    type: 'warn',
  });
  pushMediaArticle(state, day, 'transfer', `[트레이드 요청] ${userTeam.branding.shortName} ${chosen.player.name}, 이적 요청 논란`, 'neg');
}

export function respondPlayerDemand(
  state: GameState,
  demandId: string,
  action: 'tradeBlock' | 'promisePlay' | 'persuade',
): string {
  const demand = (state.playerDemands ?? []).find((d) => d.id === demandId);
  state.playerDemands = (state.playerDemands ?? []).filter((d) => d.id !== demandId);
  if (!demand) return '해당 요청을 찾을 수 없습니다.';

  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const p = state.players.find((x) => x.id === demand.playerId && x.teamId === state.userTeamId);
  if (!userTeam || !p) return '해당 선수를 찾을 수 없습니다.';

  if (action === 'tradeBlock') {
    p.onTradeBlock = true;
    maybeGenerateTradeOffer(state, state.day);
    return `${p.name} 선수를 트레이드 블록에 등록했습니다.`;
  }

  if (action === 'promisePlay') {
    if (p.rosterLevel === 2) {
      const firstCount = state.players.filter((x) => x.teamId === userTeam.id && x.rosterLevel === 1).length;
      if (firstCount >= 28) {
        const demoteCand = state.players
          .filter((x) => x.teamId === userTeam.id && x.rosterLevel === 1 && !x.isForeign && x.isPitcher === p.isPitcher && x.id !== p.id)
          .sort((a, b) => a.overall - b.overall)[0];
        if (demoteCand) demoteCand.rosterLevel = 2;
      }
      p.rosterLevel = 1;
    }
    const existingForced = (userTeam.forcedStarterIds ?? []).filter((id) => id !== p.id);
    userTeam.forcedStarterIds = [p.id, ...existingForced].slice(0, 2);
    p.morale = clamp(p.morale + 12, 0, 100);
    p.tradeRequested = false;
    preserveAndPatchLineupAndRotation(userTeam, state.players);
    return `${p.name} 선수에게 1군 기용을 약속했습니다. (사기 +12, 고정 주전 반영)`;
  }

  // persuade
  const mgrRating = userTeam.coaches.find((c) => c.role === 'manager')?.rating ?? 60;
  const prob = clamp(0.35 + (p.personality.loyalty - 50) * 0.008 + (mgrRating - 60) * 0.01 + (userTeam.chemistry - 60) * 0.005, 0.25, 0.85);
  if (Math.random() < prob) {
    p.tradeRequested = false;
    p.morale = clamp(p.morale + 10, 0, 100);
    return `${p.name} 선수 면담 설득 성공! 이적 요청을 철회했습니다. (사기 +10)`;
  }
  p.morale = clamp(p.morale - 12, 0, 100);
  p.onTradeBlock = true;
  return `${p.name} 선수 설득 실패… 사기가 하락하고 트레이드 블록에 등록되었습니다.`;
}

export interface ScoutReportSummary {
  ovrRange: string;
  potRange: string;
  accuracyPct: number;
  archetype: string;
  toolGrades: { label: string; grade: string; textClass: string }[];
  statLine: string;
  isEstimatedStat: boolean;
}

function gradeLetter(v: number): { g: string; cls: string } {
  if (v >= 80) return { g: 'S', cls: 'text-amber-300' };
  if (v >= 70) return { g: 'A', cls: 'text-emerald-300' };
  if (v >= 60) return { g: 'B', cls: 'text-sky-300' };
  if (v >= 50) return { g: 'C', cls: 'text-slate-300' };
  return { g: 'D', cls: 'text-rose-300' };
}

export function getScoutReport(p: Player, scoutRating: number, scoutStyle?: string): ScoutReportSummary {
  const effectiveRating = scoutStyle === 'proScout' ? scoutRating + 10 : scoutRating;
  const accuracy = clamp((effectiveRating - 40) / 55, 0.15, 0.96);
  const accuracyPct = Math.round(accuracy * 100);
  const noiseOffset = (p.scoutNoise ?? 0) * 0.45 * (1 - accuracy);
  const est = (val: number, salt: number) => {
    const sign = ((p.scoutNoise ?? 0) + salt) % 2 === 0 ? 1 : -1;
    return clamp(Math.round(val + noiseOffset * sign * 0.75), 25, 95);
  };
  const spread = Math.round((1 - accuracy) * 7);
  const fmtGrade = (val: number, salt: number) => {
    const center = est(val, salt);
    const main = gradeLetter(center);
    if (accuracy < 0.65 && spread >= 3) {
      const hi = gradeLetter(clamp(center + spread, 25, 95)).g;
      const lo = gradeLetter(clamp(center - spread, 25, 95)).g;
      if (hi !== lo) {
        return { grade: `${hi}~${lo}`, textClass: main.cls };
      }
    }
    return { grade: main.g, textClass: main.cls };
  };

  let archetype = '밸런스형';
  let toolGrades: { label: string; grade: string; textClass: string }[] = [];
  let statLine = '';
  let isEstimatedStat = false;

  if (p.isPitcher && p.pitcher) {
    const { stuff, control, breaking, stamina } = p.pitcher;
    if (stuff >= control + 6 && stuff >= breaking + 4) archetype = '강속구형';
    else if (control >= stuff + 5 && control >= breaking + 3) archetype = '제구형';
    else if (breaking >= stuff + 4 && breaking >= control + 3) archetype = '변화구형';
    else if (stamina >= 72 && p.position === 'SP') archetype = '이닝이터';
    else archetype = '밸런스형';

    toolGrades = [
      { label: '구위', ...fmtGrade(stuff, 1) },
      { label: '제구', ...fmtGrade(control, 2) },
      { label: '변화', ...fmtGrade(breaking, 3) },
      { label: '체력', ...fmtGrade(stamina, 4) },
    ];

    if (p.stats.games > 0 && p.stats.ipOuts > 0) {
      const m = getPlayerPitchingMetrics(p.stats);
      statLine = `${p.stats.wins}승 ${p.stats.losses}패${p.stats.saves > 0 ? ` ${p.stats.saves}세` : ''} · ERA ${m.era.toFixed(2)} · WHIP ${m.whip.toFixed(2)}`;
      isEstimatedStat = false;
    } else {
      const estStuff = est(stuff, 1);
      const estCtrl = est(control, 2);
      const estBrk = est(breaking, 3);
      const baseEra = clamp(6.6 - ((estStuff + estCtrl + estBrk) / 3 - 42) * 0.11, 2.2, 6.4);
      const eraSpread = (1 - accuracy) * 0.65;
      const loEra = clamp(baseEra - eraSpread, 1.9, 6.2).toFixed(2);
      const hiEra = clamp(baseEra + eraSpread, 2.4, 7.0).toFixed(2);
      const estWhip = clamp(1.75 - ((estStuff + estCtrl) / 2 - 42) * 0.02, 0.95, 1.75).toFixed(2);
      statLine = `추정 ERA ${loEra}~${hiEra} · WHIP ~${estWhip}`;
      isEstimatedStat = true;
    }
  } else if (p.batter) {
    const { contact, power, eye, speed, defense } = p.batter;
    if (power >= contact + 6 && power >= 64) archetype = '파워 거포';
    else if ((contact + eye) / 2 >= power + 6 && eye >= 60) archetype = '교타·출루형';
    else if (speed >= 72 && speed >= power + 6) archetype = '기동력형';
    else if (defense >= 70 && defense >= power + 6) archetype = '수비형';
    else archetype = '밸런스형';

    toolGrades = [
      { label: '컨택', ...fmtGrade(contact, 1) },
      { label: '파워', ...fmtGrade(power, 2) },
      { label: '선구', ...fmtGrade(eye, 3) },
      { label: '주루', ...fmtGrade(speed, 4) },
      { label: '수비', ...fmtGrade(defense, 5) },
    ];

    if (p.stats.games > 0 && p.stats.ab > 0) {
      const m = getPlayerBattingMetrics(p.stats);
      statLine = `타율 ${m.avg.toFixed(3)} · ${p.stats.hr}HR · OPS ${m.ops.toFixed(3)}`;
      isEstimatedStat = false;
    } else {
      const estCon = est(contact, 1);
      const estPow = est(power, 2);
      const baseAvg = clamp(0.205 + (estCon - 40) * 0.0028, 0.195, 0.345);
      const avgSpread = (1 - accuracy) * 0.024;
      const loAvg = clamp(baseAvg - avgSpread, 0.185, 0.335).toFixed(3).replace(/^0/, '');
      const hiAvg = clamp(baseAvg + avgSpread, 0.21, 0.365).toFixed(3).replace(/^0/, '');
      const baseHr = clamp(Math.round((estPow - 38) * 0.85), 2, 42);
      const hrSpread = Math.max(2, Math.round((1 - accuracy) * 7));
      const loHr = Math.max(1, baseHr - hrSpread);
      const hiHr = baseHr + hrSpread;
      statLine = `추정 타율 ${loAvg}~${hiAvg} · ${loHr}~${hiHr}HR`;
      isEstimatedStat = true;
    }
  }

  return {
    ovrRange: displayScoutOverall(p, scoutRating, scoutStyle),
    potRange: displayScoutPotential(p, scoutRating, scoutStyle),
    accuracyPct,
    archetype,
    toolGrades,
    statLine,
    isEstimatedStat,
  };
}

// ============================================================================
// 1. Jersey Number & Retired Numbers / Club Hall of Fame
// ============================================================================

export function getPlayerJerseyNumber(p: Pick<Player, 'id' | 'name' | 'jerseyNumber'>): number {
  if (p.jerseyNumber && p.jerseyNumber >= 1 && p.jerseyNumber <= 99) return p.jerseyNumber;
  let sum = 0;
  const s = p.id + p.name;
  for (let i = 0; i < s.length; i += 1) sum = (sum * 31 + s.charCodeAt(i)) % 997;
  return (sum % 99) + 1;
}

export function retirePlayerNumber(state: GameState, candidateId: string, customNumber?: number): string {
  const cands = state.hofCandidates ?? [];
  const cand = cands.find((c) => c.id === candidateId);
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!cand || !userTeam) return '후보를 찾을 수 없습니다.';
  const num = clamp(Math.round(customNumber ?? cand.suggestedNumber), 1, 99);
  const existing = userTeam.retiredNumbers ?? [];
  if (existing.some((r) => r.number === num)) {
    return `#${num}번은 이미 영구결번 지정되어 있습니다. 다른 번호를 선택해 주세요.`;
  }
  const entry: RetiredNumberEntry = {
    id: uid('ret'),
    teamId: userTeam.id,
    playerId: cand.playerId,
    playerName: cand.playerName,
    position: cand.position,
    number: num,
    retiredYear: cand.retiredYear,
    careerLine: cand.careerLine,
    awardsSummary: cand.awardsSummary,
  };
  userTeam.retiredNumbers = [entry, ...existing];
  state.hofCandidates = cands.filter((c) => c.id !== candidateId);
  userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + 4, 10, 100);
  const msg = `[영구결번] ${userTeam.branding.shortName}, ${cand.playerName}의 등번호 #${num} 영구결번·명예의 전당 헌액! (관중·명성 영구 버프)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'board', msg, 'pos');
  return msg;
}

export function dismissHofCandidate(state: GameState, candidateId: string): void {
  state.hofCandidates = (state.hofCandidates ?? []).filter((c) => c.id !== candidateId);
}

// ============================================================================
// 2. Overseas Posting System
// ============================================================================

/** 시즌 전 해외파 리턴 원소속 결정: 원소속 복귀 영입(10% 할인) vs 보류권 포기 및 FA 시장 방출 */
export function respondOverseasReturnOffer(
  state: GameState,
  offerId: string,
  accept: boolean,
): { ok: boolean; message: string } {
  const offers = state.overseasReturnOffers ?? [];
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) return { ok: false, message: '해당 해외파 리턴 제안을 찾을 수 없습니다.' };
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!t) return { ok: false, message: '구단을 찾을 수 없습니다.' };

  if (accept) {
    if (offer.signingBonus > 0 && t.finances.cash < offer.signingBonus) {
      return {
        ok: false,
        message: `계약금 자금이 부족합니다. (필요 ${offer.signingBonus}억, 보유 ${t.finances.cash}억)`,
      };
    }
    state.overseasReturnOffers = offers.filter((o) => o.id !== offerId);
    if (offer.signingBonus > 0) {
      t.finances.cash = Math.round((t.finances.cash - offer.signingBonus) * 10) / 10;
      t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + offer.signingBonus) * 10) / 10;
    }
    const p = structuredClone(offer.player);
    const firstCount = state.players.filter((x) => x.teamId === t.id && x.rosterLevel === 1).length;
    p.teamId = t.id;
    p.salary = offer.offerSalary;
    p.contractYears = offer.contractYears;
    p.loyaltyTeamId = t.id;
    p.faPrevTeamId = null;
    p.faGrade = undefined;
    p.signedYear = state.year;
    p.signingBonusPaid = offer.signingBonus;
    p.morale = clamp(p.morale + 10, 40, 99);
    p.rosterLevel = firstCount < 28 ? 1 : 2;
    state.players = state.players.filter((x) => x.id !== p.id);
    state.players.push(p);
    autoSetLineupAndRotation(t, state.players);
    t.fanLoyalty = clamp(t.fanLoyalty + (p.overall >= 70 ? 4 : 2), 10, 100);
    const tag = offer.source === 'posted' ? '포스팅 친정 복귀' : '해외파 원소속 복귀';
    const bonusNote = offer.signingBonus > 0 ? ` · 계약금 ${offer.signingBonus}억` : '';
    const msg = `[${tag}] ${offer.sourceLeague} 출신 ${p.name}(${p.position}, OVR ${p.overall}) 영입 완료! (연 ${offer.offerSalary}억·${offer.contractYears}년${bonusNote})`;
    state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
    pushMediaArticle(state, state.day, 'transfer', msg, 'pos');
    return { ok: true, message: msg };
  }

  // 보류권 포기 → FA 시장 방출
  state.overseasReturnOffers = offers.filter((o) => o.id !== offerId);
  const p = structuredClone(offer.player);
  p.teamId = null;
  p.teamTenureYears = 0;
  p.contractYears = 0;
  p.salary = offer.marketSalary;
  p.loyaltyTeamId = null;
  p.postedFromTeamId = null;
  p.faPrevTeamId = null;
  p.faGrade = 'C';
  if (!state.faPool.some((x) => x.id === p.id)) {
    state.faPool.unshift(p);
  }
  state.faPool.sort((a, b) => (b.overseasReturn ? 1 : 0) - (a.overseasReturn ? 1 : 0) || b.overall - a.overall);
  assignAiBidsToFaPool(state);
  const msg = `[해외파 FA 방출] ${t.branding.shortName}, ${offer.sourceLeague} 출신 ${p.name}(${p.position}, OVR ${p.overall}) 보류권 포기 → FA 시장 합류! (기준가 ${offer.marketSalary}억)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'info' });
  pushMediaArticle(state, state.day, 'transfer', msg, 'neutral');
  return { ok: true, message: msg };
}

export function respondPostingRequest(state: GameState, reqId: string, approve: boolean): string {
  const reqs = state.postingRequests ?? [];
  const req = reqs.find((r) => r.id === reqId);
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!req || !userTeam) return '포스팅 요청을 찾을 수 없습니다.';
  state.postingRequests = reqs.filter((r) => r.id !== reqId);
  const p = state.players.find((x) => x.id === req.playerId);
  if (!p) return `${req.playerName} 선수를 찾을 수 없습니다.`;

  if (approve) {
    userTeam.finances.cash = Math.round(clamp(userTeam.finances.cash + req.postingFee, -30, MAX_TEAM_CASH) * 10) / 10;
    userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + 2, 10, 100);
    state.players = state.players.filter((x) => x.id !== p.id);
    state.postedPlayers = [
      ...(state.postedPlayers ?? []),
      {
        player: structuredClone(p),
        targetLeague: req.targetLeague,
        postedYear: state.year,
        returnYear: state.year + randInt(3, 5),
        originTeamId: userTeam.id,
      },
    ];
    preserveAndPatchLineupAndRotation(userTeam, state.players);
    const msg = `[포스팅 성사] ${p.name}, ${req.targetLeague} 진출! 포스팅비 +${req.postingFee}억 수령 (3~5년 뒤 복귀 예정)`;
    state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
    pushMediaArticle(state, state.day, 'transfer', msg, 'pos');
    return msg;
  }

  p.morale = clamp(p.morale - 22, 10, 99);
  p.personality.loyalty = clamp(p.personality.loyalty - 15, 10, 99);
  const msg = `[포스팅 불허] ${p.name} 선수의 ${req.targetLeague} 도전을 보류했습니다. (사기/충성도 하락)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'warn' });
  return msg;
}

// ============================================================================
// 3. FA Grades, 20-Man Protected List & FA Compensation
// ============================================================================

export function calcFaGrade(p: Player): 'A' | 'B' | 'C' {
  if (p.isForeign || p.overseasReturn || p.age >= 35) return 'C';
  if (p.overall >= 68 || p.salary >= 10) return 'A';
  if (p.overall >= 61 || p.salary >= 6) return 'B';
  return 'C';
}

export function calcFaCompAmounts(salary: number, grade: 'A' | 'B' | 'C'): { cashOnly: number; cashWithPlayer: number } {
  if (grade === 'A') {
    return {
      cashOnly: Math.round(salary * 2.5 * 10) / 10,
      cashWithPlayer: Math.round(salary * 1.5 * 10) / 10,
    };
  }
  if (grade === 'B') {
    return {
      cashOnly: Math.round(salary * 1.8 * 10) / 10,
      cashWithPlayer: Math.round(salary * 0.8 * 10) / 10,
    };
  }
  return { cashOnly: 0, cashWithPlayer: 0 };
}

export function getProtected20Ids(teamId: string, players: Player[]): Set<string> {
  const ranked = players
    .filter((p) => p.teamId === teamId)
    .sort((a, b) => (b.overall * 0.7 + b.potential * 0.3 + (b.age <= 24 ? 6 : 0)) - (a.overall * 0.7 + a.potential * 0.3 + (a.age <= 24 ? 6 : 0)))
    .slice(0, 20)
    .map((p) => p.id);
  return new Set(ranked);
}

export function signFreeAgentWithComp(
  state: GameState,
  playerId: string,
  bidSalary?: number,
  bidYears?: number,
  compMode: 'player' | 'cash' = 'cash',
  extraUpfrontBonus = 0,
): { ok: boolean; message: string } {
  const p = state.faPool.find((x) => x.id === playerId);
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!p || !t) return { ok: false, message: '선수를 찾을 수 없습니다.' };

  const baseFinalSal = bidSalary ?? p.salary;
  const years = bidYears ?? 3;
  const capDiet = calcCapDietTerms(baseFinalSal, years, extraUpfrontBonus);
  const finalSal = capDiet.reducedSalary;
  const baseBonus = calcSigningBonus(baseFinalSal, years, false);
  const bonus = Math.round((baseBonus + capDiet.extraBonus) * 10) / 10;
  const prevTeamId = p.faPrevTeamId;
  const grade = p.faGrade ?? calcFaGrade(p);
  const needsComp = Boolean(prevTeamId && prevTeamId !== t.id && (grade === 'A' || grade === 'B'));
  const prevTeam = needsComp ? state.teams.find((x) => x.id === prevTeamId) : undefined;
  const compAmounts = needsComp ? calcFaCompAmounts(p.salary, grade) : { cashOnly: 0, cashWithPlayer: 0 };

  let compPlayer: Player | undefined;
  let actualMode: 'player' | 'cash' = compMode;
  if (needsComp && compMode === 'player') {
    const prot = getProtected20Ids(t.id, state.players);
    compPlayer = state.players
      .filter((x) => x.teamId === t.id && !x.isForeign && x.id !== p.id && !prot.has(x.id))
      .sort((a, b) => b.overall - a.overall)[0];
    if (!compPlayer) actualMode = 'cash';
  }
  const compCash = needsComp ? (actualMode === 'player' && compPlayer ? compAmounts.cashWithPlayer : compAmounts.cashOnly) : 0;
  const totalCashNeeded = Math.round((bonus + compCash) * 10) / 10;

  if (t.finances.cash < totalCashNeeded) {
    return {
      ok: false,
      message: `자금이 부족합니다. (계약금 ${bonus}억${compCash > 0 ? ` + 보상금 ${compCash}억` : ''} = ${totalCashNeeded}억 필요)`,
    };
  }

  t.finances.cash = Math.round((t.finances.cash - totalCashNeeded) * 10) / 10;
  t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + totalCashNeeded) * 10) / 10;
  if (prevTeam && compCash > 0) {
    prevTeam.finances.cash = Math.round(clamp(prevTeam.finances.cash + compCash, -30, MAX_TEAM_CASH) * 10) / 10;
  }

  let compNote = '';
  if (prevTeam && compPlayer && actualMode === 'player') {
    compPlayer.teamId = prevTeam.id;
    compPlayer.rosterLevel = 1;
    compPlayer.teamTenureYears = 0;
    compNote = ` · 보상: ${compPlayer.name}(${compPlayer.position})+${compCash}억`;
    pushMediaArticle(
      state,
      state.day,
      'transfer',
      `[FA 보상선수] ${prevTeam.branding.shortName}, ${p.name} 이적 보상으로 ${compPlayer.name} 지명 (+${compCash}억)`,
      'neutral',
    );
  } else if (prevTeam && compCash > 0) {
    compNote = ` · 보상금 ${compCash}억`;
  }

  state.faPool = state.faPool.filter((x) => x.id !== playerId);
  p.teamId = t.id;
  p.rosterLevel = 1;
  p.salary = finalSal;
  p.contractYears = years;
  p.signedYear = state.year;
  p.signingBonusPaid = bonus;
  if (!p.isForeign) p.lastFaServiceYear = p.serviceYears;
  p.faPrevTeamId = null;
  p.faGrade = undefined;
  p.aiBidTeamId = undefined;
  p.aiBidSalary = undefined;
  p.aiBidYears = undefined;
  state.players = state.players.filter((x) => x.id !== p.id);
  state.players.push(p);

  const isStar = p.overall >= 68;
  t.fanLoyalty = clamp(t.fanLoyalty + (isStar ? 5 : 1.5), 10, 100);
  if (isStar) {
    state.starSigningsThisYear = (state.starSigningsThisYear ?? 0) + 1;
    state.starBuzzBoost = clamp((state.starBuzzBoost ?? 0) + 0.08, 0, 0.25);
    pushMediaArticle(
      state,
      state.day,
      'transfer',
      `[대형 FA] ${t.branding.shortName}, ${p.name} 연 ${p.salary}억 (계약금 ${bonus}억${capDiet.discountPct > 0 ? `, 캡 -${capDiet.discountPct}%` : ''}) 전격 영입!`,
      'pos',
    );
  }
  preserveAndPatchLineupAndRotation(t, state.players);
  const fulfilled = checkManagerRequestFulfillment(state, p);
  const dietNote = capDiet.discountPct > 0 ? ` · 연봉 ${capDiet.discountPct}%↓` : '';
  return {
    ok: true,
    message: `FA 영입: ${p.name} (연 ${p.salary}억${dietNote} · 계약금 ${bonus}억${compNote}${isStar ? ' · 스타 효과!' : ''})${fulfilled ? ' · 감독 요청 달성!' : ''}`,
  };
}

export function resolveFaCompOffer(state: GameState, offerId: string, pickedPlayerId: string | null): string {
  const offers = state.faCompOffers ?? [];
  const offer = offers.find((o) => o.id === offerId);
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!offer || !userTeam) return '보상 제안을 찾을 수 없습니다.';
  state.faCompOffers = offers.filter((o) => o.id !== offerId);
  const signingTeam = state.teams.find((t) => t.id === offer.signingTeamId);

  if (pickedPlayerId) {
    const picked = state.players.find((p) => p.id === pickedPlayerId && p.teamId === offer.signingTeamId);
    if (picked) {
      const userFirstCount = state.players.filter((p) => p.teamId === userTeam.id && p.rosterLevel === 1).length;
      picked.teamId = userTeam.id;
      picked.rosterLevel = userFirstCount < 28 ? 1 : 2;
      picked.teamTenureYears = 0;
      userTeam.finances.cash = Math.round(clamp(userTeam.finances.cash + offer.cashWithPlayerAmount, -30, MAX_TEAM_CASH) * 10) / 10;
      if (signingTeam) {
        signingTeam.finances.cash = Math.round(clamp(signingTeam.finances.cash - offer.cashWithPlayerAmount, -30, MAX_TEAM_CASH) * 10) / 10;
      }
      preserveAndPatchLineupAndRotation(userTeam, state.players);
      const msg = `[FA 보상선수 지명] ${offer.faPlayerName} 보상: ${picked.name}(${picked.position}, OVR ${picked.overall}) + 보상금 ${offer.cashWithPlayerAmount}억 수령!`;
      state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
      pushMediaArticle(state, state.day, 'transfer', msg, 'pos');
      return msg;
    }
  }

  userTeam.finances.cash = Math.round(clamp(userTeam.finances.cash + offer.cashOnlyAmount, -30, MAX_TEAM_CASH) * 10) / 10;
  if (signingTeam) {
    signingTeam.finances.cash = Math.round(clamp(signingTeam.finances.cash - offer.cashOnlyAmount, -30, MAX_TEAM_CASH) * 10) / 10;
  }
  const msg = `[FA 보상금 수령] ${offer.faPlayerName}(${offer.faGrade}등급) 이적 보상금 +${offer.cashOnlyAmount}억 수령`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'info' });
  return msg;
}

// ============================================================================
// 4. Enhanced Owner Season Missions
// ============================================================================

export function generateOwnerMission(state: GameState, team: Team): OwnerSeasonMission {
  const rank = team.lastRank || 6;
  const pool: Omit<OwnerSeasonMission, 'id' | 'year'>[] = [
    { type: 'youthPlayingTime', title: '23세 이하 유망주 합계 80경기 출장', target: 80, rewardCash: 10, rewardLoyalty: 2, rewardTrust: 8 },
    { type: 'teamHr', title: '팀 홈런 110개 이상 달성', target: 110, rewardCash: 10, rewardLoyalty: 3, rewardTrust: 8 },
    { type: 'teamEra', title: '팀 평균자책점 4.20 이하 달성', target: 420, rewardCash: 11, rewardLoyalty: 2, rewardTrust: 9 },
    { type: 'attendance', title: '시즌 누적 관중 55만명 돌파', target: 550000, rewardCash: 12, rewardLoyalty: 4, rewardTrust: 9 },
    {
      type: 'winCount',
      title: rank <= 4 ? '시즌 78승 이상 달성' : '시즌 66승 이상 달성',
      target: rank <= 4 ? 78 : 66,
      rewardCash: rank <= 4 ? 12 : 9,
      rewardLoyalty: 3,
      rewardTrust: 10,
    },
    { type: 'profit', title: '시즌 영업흑자 +10억 이상 달성', target: 10, rewardCash: 8, rewardLoyalty: 1, rewardTrust: 8 },
  ];
  const filtered = team.finances.cash < 30 ? pool.filter((m) => m.type === 'profit' || m.type === 'youthPlayingTime') : pool;
  const pick = filtered[randInt(0, filtered.length - 1)] ?? pool[0];
  return { id: uid('om'), year: state.year, ...pick };
}

export function getOwnerMissionProgress(
  state: GameState,
  team: Team,
): { current: number; target: number; currentText: string; targetText: string; achieved: boolean; ratio: number } | null {
  const m = team.ownerMission;
  if (!m) return null;
  const tp = state.players.filter((p) => p.teamId === team.id);
  switch (m.type) {
    case 'youthPlayingTime': {
      const cur = tp.filter((p) => p.age <= 23).reduce((a, p) => a + p.stats.games, 0);
      return { current: cur, target: m.target, currentText: `${cur}경기`, targetText: `${m.target}경기`, achieved: cur >= m.target, ratio: clamp(cur / m.target, 0, 1) };
    }
    case 'teamHr': {
      const cur = tp.filter((p) => !p.isPitcher).reduce((a, p) => a + p.stats.hr, 0);
      return { current: cur, target: m.target, currentText: `${cur}개`, targetText: `${m.target}개`, achieved: cur >= m.target, ratio: clamp(cur / m.target, 0, 1) };
    }
    case 'teamEra': {
      const ipOuts = tp.filter((p) => p.isPitcher).reduce((a, p) => a + p.stats.ipOuts, 0);
      const er = tp.filter((p) => p.isPitcher).reduce((a, p) => a + p.stats.er, 0);
      const era = ipOuts > 0 ? (er * 27) / ipOuts : 9.99;
      const targetEra = m.target / 100;
      const achieved = ipOuts >= 270 && era <= targetEra;
      return { current: era, target: targetEra, currentText: ipOuts > 0 ? era.toFixed(2) : '-', targetText: `${targetEra.toFixed(2)} 이하`, achieved, ratio: achieved ? 1 : ipOuts > 0 ? clamp(targetEra / Math.max(0.5, era), 0, 0.99) : 0 };
    }
    case 'attendance': {
      const cur = team.finances.totalAttendance;
      return { current: cur, target: m.target, currentText: `${Math.round(cur / 10000)}만`, targetText: `${Math.round(m.target / 10000)}만`, achieved: cur >= m.target, ratio: clamp(cur / m.target, 0, 1) };
    }
    case 'winCount': {
      const cur = team.record.wins;
      return { current: cur, target: m.target, currentText: `${cur}승`, targetText: `${m.target}승`, achieved: cur >= m.target, ratio: clamp(cur / m.target, 0, 1) };
    }
    case 'profit': {
      const f = team.finances;
      const rev = f.ticketIncome + f.tvIncome + f.sponsorIncome + f.goodsIncome + (f.businessIncome ?? 0) + f.postseasonIncome;
      const exp = f.payrollExpense + f.coachExpense + f.upkeepExpense + f.luxuryTaxExpense + (f.deadCapExpense ?? 0);
      const net = Math.round((rev - exp) * 10) / 10;
      return { current: net, target: m.target, currentText: `${net >= 0 ? '+' : ''}${net}억`, targetText: `+${m.target}억`, achieved: net >= m.target, ratio: clamp(net / m.target, 0, 1) };
    }
    default:
      return null;
  }
}

// ============================================================================
// 5. League All-Time Records Room (Career & Single-Season TOP 10)
// ============================================================================

const ALL_TIME_CATEGORIES: LeagueRecordCategory[] = ['hits', 'hr', 'rbi', 'sb', 'wins', 'saves', 'holds', 'soPitched'];
const RECORD_LABELS_KO: Record<LeagueRecordCategory, string> = {
  hits: '안타',
  hr: '홈런',
  rbi: '타점',
  sb: '도루',
  wins: '승',
  saves: '세이브',
  holds: '홀드',
  soPitched: '탈삼진',
};

function emptyAllTimeRecords(): LeagueAllTimeRecords {
  const mk = (): Record<LeagueRecordCategory, LeagueRecordEntry[]> => ({
    hits: [],
    hr: [],
    rbi: [],
    sb: [],
    wins: [],
    saves: [],
    holds: [],
    soPitched: [],
  });
  return { career: mk(), season: mk() };
}

function getStatVal(s: PlayerSeasonStats, cat: LeagueRecordCategory): number {
  if (cat === 'holds') return s.holds ?? 0;
  return s[cat] ?? 0;
}

function updateAllTimeRecords(state: GameState): void {
  const rec = state.allTimeRecords ?? emptyAllTimeRecords();
  const teamShort = (tid: string | null) => state.teams.find((t) => t.id === tid)?.branding.shortName ?? '-';

  for (const cat of ALL_TIME_CATEGORIES) {
    // Single-season records
    const prevSeasonTop = rec.season[cat][0];
    const seasonEntries: LeagueRecordEntry[] = [];
    for (const p of state.players) {
      const val = getStatVal(p.stats, cat);
      if (val <= 0) continue;
      seasonEntries.push({
        playerId: p.id,
        playerName: p.name,
        teamName: teamShort(p.teamId),
        position: p.position,
        value: val,
        year: state.year,
      });
    }
    const bestSeason = [...seasonEntries].sort((a, b) => b.value - a.value)[0];
    if (bestSeason && prevSeasonTop && bestSeason.value > prevSeasonTop.value) {
      const msg = `[단일시즌 신기록!] ${bestSeason.playerName}(${bestSeason.teamName}), ${RECORD_LABELS_KO[cat]} ${bestSeason.value} (종전 ${prevSeasonTop.playerName} ${prevSeasonTop.value})`;
      state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
      pushMediaArticle(state, state.day, 'champ', msg, 'pos');
    }
    rec.season[cat] = [...rec.season[cat], ...seasonEntries]
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    // Career records (dedupe by playerId, keep highest value)
    const prevCareerTop = rec.career[cat][0];
    const careerMap = new Map<string, LeagueRecordEntry>();
    for (const e of rec.career[cat]) careerMap.set(e.playerId, e);
    for (const p of state.players) {
      const val = getStatVal(p.careerStats, cat);
      if (val <= 0) continue;
      const cur = careerMap.get(p.id);
      if (!cur || val > cur.value) {
        careerMap.set(p.id, {
          playerId: p.id,
          playerName: p.name,
          teamName: teamShort(p.teamId),
          position: p.position,
          value: val,
        });
      }
    }
    const sortedCareer = [...careerMap.values()].sort((a, b) => b.value - a.value).slice(0, 10);
    const newCareerTop = sortedCareer[0];
    if (
      newCareerTop &&
      prevCareerTop &&
      newCareerTop.playerId !== prevCareerTop.playerId &&
      newCareerTop.value > prevCareerTop.value
    ) {
      const msg = `[통산 신기록!] ${newCareerTop.playerName}(${newCareerTop.teamName}), 통산 ${RECORD_LABELS_KO[cat]} ${newCareerTop.value} (종전 ${prevCareerTop.playerName} ${prevCareerTop.value})`;
      state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
      pushMediaArticle(state, state.day, 'champ', msg, 'pos');
    }
    rec.career[cat] = sortedCareer;
  }

  state.allTimeRecords = rec;
}

export function getAllTimeRecords(state: GameState): LeagueAllTimeRecords {
  const base = state.allTimeRecords ?? emptyAllTimeRecords();
  const out = emptyAllTimeRecords();
  const teamShort = (tid: string | null) => state.teams.find((t) => t.id === tid)?.branding.shortName ?? '-';

  for (const cat of ALL_TIME_CATEGORIES) {
    // Merge live career stats
    const careerMap = new Map<string, LeagueRecordEntry>();
    for (const e of base.career[cat] ?? []) careerMap.set(e.playerId, e);
    for (const p of state.players) {
      const val = getStatVal(p.careerStats, cat);
      if (val <= 0) continue;
      const cur = careerMap.get(p.id);
      if (!cur || val > cur.value) {
        careerMap.set(p.id, {
          playerId: p.id,
          playerName: p.name,
          teamName: teamShort(p.teamId),
          position: p.position,
          value: val,
        });
      }
    }
    out.career[cat] = [...careerMap.values()].sort((a, b) => b.value - a.value).slice(0, 10);

    // Merge live current season stats
    const seasonList: LeagueRecordEntry[] = [...(base.season[cat] ?? [])];
    for (const p of state.players) {
      const val = getStatVal(p.stats, cat);
      if (val <= 0) continue;
      if (seasonList.some((e) => e.playerId === p.id && e.year === state.year)) continue;
      seasonList.push({
        playerId: p.id,
        playerName: p.name,
        teamName: teamShort(p.teamId),
        position: p.position,
        value: val,
        year: state.year,
      });
    }
    out.season[cat] = seasonList.sort((a, b) => b.value - a.value).slice(0, 10);
  }
  return out;
}

// ============================================================================
// 6. Meta Unlocks, Season Quests, Achievement Statuses & Rewards
// ============================================================================

export function hasUnlock(state: GameState | undefined, id: UnlockId): boolean {
  if (state?.unlockedPerks?.includes(id)) return true;
  return loadMetaProgress().unlockedIds.includes(id);
}

export function getIntlScoutCost(state?: GameState): number {
  const base = hasUnlock(state, 'global_scout_network') ? 30 : INTL_AMATEUR_SCOUT_COST;
  const team = state?.teams.find((t) => t.id === state.userTeamId);
  const disc = team ? getOwnCorpModifiers(team).intlDiscountPct : 0;
  return Math.round(base * (1 - disc / 100));
}

export function getEffectiveScoutRating(team: Team | undefined, state?: GameState): number {
  const base = team?.coaches.find((c) => c.role === 'scout')?.rating ?? 55;
  const bonus = hasUnlock(state, 'scout_accuracy_boost') ? 15 : 0;
  const corpBonus = team ? getOwnCorpModifiers(team).scoutBonus : 0;
  return clamp(base + bonus + corpBonus, 20, 99);
}

const SEASON_QUEST_DEFS: Record<
  SeasonQuestType,
  {
    group: 'offense' | 'pitching' | 'club';
    title: string;
    description: string;
    target: number;
    rewardAp: number;
    rewardCash: number;
    rewardLoyalty: number;
  }
> = {
  homeRunKing: {
    group: 'offense',
    title: '거포 탄생 (단일 28홈런)',
    description: '소속 타자 중 시즌 28홈런 이상을 기록한 선수를 배출하세요.',
    target: 28,
    rewardAp: 45,
    rewardCash: 10,
    rewardLoyalty: 3,
  },
  youthBreakout: {
    group: 'offense',
    title: '영건 폭발 (23세 이하 주전 활약)',
    description: '23세 이하 소속 선수가 시즌 75안타 또는 6승을 달성하세요.',
    target: 75,
    rewardAp: 50,
    rewardCash: 10,
    rewardLoyalty: 4,
  },
  teamEraSub39: {
    group: 'pitching',
    title: '철벽 마운드 (팀 ERA 3.90 이하)',
    description: '정규 50경기 이상 소화 시 팀 평균자책점 3.90 이하를 기록하세요.',
    target: 3.9,
    rewardAp: 50,
    rewardCash: 12,
    rewardLoyalty: 3,
  },
  bullpenLockdown: {
    group: 'pitching',
    title: '뒷문 봉쇄 (팀 28세이브)',
    description: '소속 투수진이 시즌 합산 28세이브 이상을 달성하세요.',
    target: 28,
    rewardAp: 45,
    rewardCash: 10,
    rewardLoyalty: 3,
  },
  localPride: {
    group: 'club',
    title: '연고지 프라이드 (도내 5명 기용)',
    description: '30경기 이상 소화 시 같은 도 출신 선수 5명 이상을 1군에 두세요.',
    target: 5,
    rewardAp: 40,
    rewardCash: 8,
    rewardLoyalty: 5,
  },
  winStreak5: {
    group: 'club',
    title: '파죽지세 (5연승 달성)',
    description: '시즌 중 한 번 이상 5연승 이상을 기록하세요.',
    target: 5,
    rewardAp: 40,
    rewardCash: 8,
    rewardLoyalty: 4,
  },
  attendanceBoom: {
    group: 'club',
    title: '흥행 대박 (평균 관중 18,000명)',
    description: '40경기 이상 소화 시 평균 관중 18,000명 이상을 달성하세요.',
    target: 18000,
    rewardAp: 45,
    rewardCash: 12,
    rewardLoyalty: 4,
  },
  farmGraduate: {
    group: 'club',
    title: '육성 성과 (저연차 60경기 출장)',
    description: '입단 2년차 이하 국내 선수가 1군에서 60경기 이상 출장하세요.',
    target: 60,
    rewardAp: 45,
    rewardCash: 10,
    rewardLoyalty: 3,
  },
};

export function generateSeasonQuests(state: GameState): SeasonQuest[] {
  const byGroup = {
    offense: (['homeRunKing', 'youthBreakout'] as SeasonQuestType[]),
    pitching: (['teamEraSub39', 'bullpenLockdown'] as SeasonQuestType[]),
    club: (['localPride', 'winStreak5', 'attendanceBoom', 'farmGraduate'] as SeasonQuestType[]),
  };
  const pickTypes: SeasonQuestType[] = [
    byGroup.offense[randInt(0, byGroup.offense.length - 1)],
    byGroup.pitching[randInt(0, byGroup.pitching.length - 1)],
    byGroup.club[randInt(0, byGroup.club.length - 1)],
  ];
  return pickTypes.map((type) => {
    const def = SEASON_QUEST_DEFS[type];
    return {
      id: `q-${state.year}-${type}`,
      year: state.year,
      type,
      title: def.title,
      description: def.description,
      target: def.target,
      rewardAp: def.rewardAp,
      rewardCash: def.rewardCash,
      rewardLoyalty: def.rewardLoyalty,
      claimed: false,
    };
  });
}

export function getSeasonQuestProgress(
  state: GameState,
  quest: SeasonQuest,
): { current: number; target: number; currentText: string; targetText: string; ratio: number; completed: boolean } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const target = quest.target;
  if (!userTeam) {
    return { current: 0, target, currentText: '0', targetText: String(target), ratio: 0, completed: false };
  }
  const mine = state.players.filter((p) => p.teamId === userTeam.id);
  const gamesPlayed = userTeam.record.wins + userTeam.record.losses + userTeam.record.draws;

  switch (quest.type) {
    case 'homeRunKing': {
      const cur = Math.max(0, ...mine.filter((p) => !p.isPitcher).map((p) => p.stats.hr));
      return { current: cur, target, currentText: `${cur}홈런`, targetText: `${target}홈런`, ratio: clamp(cur / target, 0, 1), completed: cur >= target };
    }
    case 'youthBreakout': {
      const young = mine.filter((p) => p.age <= 23);
      const maxHits = Math.max(0, ...young.filter((p) => !p.isPitcher).map((p) => p.stats.hits));
      const maxWins = Math.max(0, ...young.filter((p) => p.isPitcher).map((p) => p.stats.wins));
      const winRatio = clamp(maxWins / 6, 0, 1);
      const hitRatio = clamp(maxHits / target, 0, 1);
      const useWin = winRatio > hitRatio;
      return {
        current: useWin ? maxWins : maxHits,
        target: useWin ? 6 : target,
        currentText: useWin ? `${maxWins}승` : `${maxHits}안타`,
        targetText: useWin ? '6승' : `${target}안타`,
        ratio: Math.max(hitRatio, winRatio),
        completed: maxHits >= target || maxWins >= 6,
      };
    }
    case 'teamEraSub39': {
      let outs = 0;
      let er = 0;
      for (const p of mine) {
        if (p.isPitcher) {
          outs += p.stats.ipOuts;
          er += p.stats.er;
        }
      }
      const era = outs > 0 ? (er * 27) / outs : 9.99;
      const done = gamesPlayed >= 50 && era <= target;
      const ratio = gamesPlayed < 50 ? clamp((gamesPlayed / 50) * (era <= target ? 0.9 : 0.6), 0, 0.95) : era <= target ? 1 : clamp(target / era, 0, 0.95);
      return {
        current: outs > 0 ? Math.round(era * 100) / 100 : 0,
        target,
        currentText: outs > 0 ? `${era.toFixed(2)} (${gamesPlayed}G)` : '기록 없음',
        targetText: `≤${target.toFixed(2)} (50G+)`,
        ratio,
        completed: done,
      };
    }
    case 'bullpenLockdown': {
      const cur = mine.reduce((acc, p) => acc + (p.isPitcher ? p.stats.saves : 0), 0);
      return { current: cur, target, currentText: `${cur}세이브`, targetText: `${target}세이브`, ratio: clamp(cur / target, 0, 1), completed: cur >= target };
    }
    case 'localPride': {
      const cur = mine.filter((p) => p.rosterLevel === 1 && isSameProvince(p, userTeam.regionId)).length;
      const completed = gamesPlayed >= 30 && cur >= target;
      const ratio = gamesPlayed >= 30 ? clamp(cur / target, 0, 1) : clamp((cur / target) * 0.85, 0, 0.85);
      return {
        current: cur,
        target,
        currentText: `${cur}명 (${gamesPlayed}G)`,
        targetText: `${target}명 (30G+)`,
        ratio,
        completed,
      };
    }
    case 'winStreak5': {
      const cur = Math.max(state.maxWinStreakThisYear ?? 0, userTeam.record.streak > 0 ? userTeam.record.streak : 0);
      return { current: cur, target, currentText: `${cur}연승`, targetText: `${target}연승`, ratio: clamp(cur / target, 0, 1), completed: cur >= target };
    }
    case 'attendanceBoom': {
      const cur = Math.round(userTeam.finances.avgAttendance ?? 0);
      const completed = gamesPlayed >= 40 && cur >= target;
      const ratio = gamesPlayed >= 40 ? clamp(cur / target, 0, 1) : clamp((cur / target) * 0.85, 0, 0.85);
      return {
        current: cur,
        target,
        currentText: `${cur.toLocaleString()}명`,
        targetText: `${target.toLocaleString()}명`,
        ratio,
        completed,
      };
    }
    case 'farmGraduate': {
      const cur = Math.max(0, ...mine.filter((p) => !p.isForeign && p.serviceYears <= 2).map((p) => p.stats.games));
      return { current: cur, target, currentText: `${cur}G`, targetText: `${target}G`, ratio: clamp(cur / target, 0, 1), completed: cur >= target };
    }
  }
}

export function claimSeasonQuest(
  state: GameState,
  questId: string,
): { ok: boolean; message: string; apEarned: number } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const quest = (state.seasonQuests ?? []).find((q) => q.id === questId);
  if (!userTeam || !quest) return { ok: false, message: '퀘스트를 찾을 수 없습니다.', apEarned: 0 };
  if (quest.claimed) return { ok: false, message: '이미 보상을 수령한 퀘스트입니다.', apEarned: 0 };
  const prog = getSeasonQuestProgress(state, quest);
  if (!prog.completed) return { ok: false, message: '아직 달성하지 못한 퀘스트입니다.', apEarned: 0 };

  quest.claimed = true;
  userTeam.finances.cash = Math.round(clamp(userTeam.finances.cash + quest.rewardCash, -30, MAX_TEAM_CASH) * 10) / 10;
  userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + quest.rewardLoyalty, 10, 100);
  addAchievementPoints(quest.rewardAp);

  const msg = `[시즌 퀘스트 완료] "${quest.title}" (+${quest.rewardAp} AP · +${quest.rewardCash}억 · 충성 +${quest.rewardLoyalty})`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'board', msg, 'pos');
  return { ok: true, message: msg, apEarned: quest.rewardAp };
}

export function applyApSupportGrant(state: GameState): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단을 찾을 수 없습니다.' };
  if (state.apSupportUsedYear === state.year) {
    return { ok: false, message: '특별 스카우트 지원금은 시즌당 1회만 사용할 수 있습니다.' };
  }
  const spend = spendAchievementPoints(60);
  if (!spend.ok) return { ok: false, message: spend.message };

  state.apSupportUsedYear = state.year;
  userTeam.finances.cash = Math.round(clamp(userTeam.finances.cash + 25, -30, MAX_TEAM_CASH) * 10) / 10;
  userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + 3, 10, 100);
  const msg = '[AP 상점] 특별 스카우트 지원금 수령! (+25억 · 충성도 +3 · -60 AP)';
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  return { ok: true, message: msg };
}

export interface AchievementStatus {
  id: string;
  name: string;
  cur: number;
  goal: number;
  rewardCash: number;
  rewardLoyalty: number;
  rewardAp: number;
  title: string;
  unlockId?: UnlockId;
  claimed: boolean;
}

export function getAchievementStatuses(state: GameState): AchievementStatus[] {
  const myId = state.userTeamId;
  const userTeam = state.teams.find((t) => t.id === myId);
  const claimedSet = new Set(userTeam?.claimedAchievements ?? []);
  const titles = state.archives.filter((a) => a.championId === myId).length;
  const finals = state.archives.filter((a) => a.runnerUpId === myId).length + titles;
  let best = 0;
  for (const a of state.archives) {
    const me = a.standings.find((s) => s.teamId === myId);
    if (me) best = Math.max(best, me.wins);
  }
  const mine = state.players.filter((p) => p.teamId === myId);
  const maxHr = Math.max(0, ...mine.map((p) => p.careerStats.hr));
  const maxWins = Math.max(0, ...mine.map((p) => p.careerStats.wins));
  const stars = mine.filter((p) => p.isFranchiseStar).length;
  const seasons = state.archives.length;
  const retiredCount = (userTeam?.retiredNumbers ?? []).length;
  const naturalizedCount = mine.filter((p) => p.naturalizedDomestic).length;
  const globalTalentCur = naturalizedCount * 3 + (state.intlAmateursSignedTotal ?? 0);
  const profitStreak = state.profitStreak ?? 0;
  const homegrownAwardsCount = mine.filter(
    (p) => !p.isForeign && !p.overseasReturn && (p.awards ?? []).some((aw) => aw.type === 'MVP' || aw.type === 'GG'),
  ).length;
  const metaChampionClubs = loadMetaProgress().championClubs.length;
  const stintChampionClubs = (state.gmCareer?.stints ?? []).filter((s) => s.championships > 0).length + (titles > 0 ? 1 : 0);
  const distinctChampionClubs = Math.max(metaChampionClubs, stintChampionClubs);
  const hardcoreTitles = state.hardcoreTitles ?? 0;

  const defs: Omit<AchievementStatus, 'claimed'>[] = [
    { id: 'first_title', name: '첫 우승', cur: titles, goal: 1, rewardCash: 15, rewardLoyalty: 5, rewardAp: 60, title: '첫 정상' },
    { id: 'dynasty_3', name: '왕조 건설 (우승 3회)', cur: titles, goal: 3, rewardCash: 30, rewardLoyalty: 8, rewardAp: 100, title: '왕조', unlockId: 'gold_dynasty_theme' },
    { id: 'legend_7', name: '레전드 구단 (우승 7회)', cur: titles, goal: 7, rewardCash: 50, rewardLoyalty: 12, rewardAp: 150, title: '전설의 구단' },
    { id: 'finals_5', name: '한국시리즈 진출 5회', cur: finals, goal: 5, rewardCash: 20, rewardLoyalty: 5, rewardAp: 70, title: '가을의 강자' },
    { id: 'wins_90', name: '시즌 90승 달성', cur: best, goal: 90, rewardCash: 15, rewardLoyalty: 4, rewardAp: 50, title: '압도적 1위' },
    { id: 'wins_100', name: '시즌 100승 달성', cur: best, goal: 100, rewardCash: 25, rewardLoyalty: 8, rewardAp: 90, title: '역대 최강' },
    { id: 'seasons_10', name: '10시즌 완주', cur: seasons, goal: 10, rewardCash: 20, rewardLoyalty: 5, rewardAp: 100, title: '십년지기', unlockId: 'national_first_pick' },
    { id: 'seasons_25', name: '25시즌 운영', cur: seasons, goal: 25, rewardCash: 20, rewardLoyalty: 5, rewardAp: 110, title: '전통 명문' },
    { id: 'seasons_50', name: '50시즌 운영', cur: seasons, goal: 50, rewardCash: 40, rewardLoyalty: 10, rewardAp: 180, title: '백년대계' },
    { id: 'career_hr_300', name: '소속 선수 통산 300홈런', cur: maxHr, goal: 300, rewardCash: 18, rewardLoyalty: 5, rewardAp: 65, title: '거포 군단' },
    { id: 'career_wins_150', name: '소속 선수 통산 150승', cur: maxWins, goal: 150, rewardCash: 18, rewardLoyalty: 5, rewardAp: 65, title: '투수 왕국' },
    { id: 'franchise_3', name: '프랜차이즈 스타 3명 보유', cur: stars, goal: 3, rewardCash: 15, rewardLoyalty: 6, rewardAp: 60, title: '원클럽맨 명가' },
    { id: 'retired_3', name: '영구결번 3명 지정', cur: retiredCount, goal: 3, rewardCash: 25, rewardLoyalty: 8, rewardAp: 90, title: '레전드 명가', unlockId: 'legend_draft_pool' },
    { id: 'global_talent', name: '외인 귀화 또는 해외유망주 3회 영입', cur: globalTalentCur, goal: 3, rewardCash: 20, rewardLoyalty: 5, rewardAp: 75, title: '글로벌 스카우터', unlockId: 'global_scout_network' },
    { id: 'profit_5', name: '연속 흑자 경영 5시즌', cur: profitStreak, goal: 5, rewardCash: 30, rewardLoyalty: 6, rewardAp: 80, title: '흑자 경영왕', unlockId: 'legend_sponsor_slot' },
    { id: 'journeyman_2', name: '2개 구단 우승 (이적 후 우승)', cur: distinctChampionClubs, goal: 2, rewardCash: 30, rewardLoyalty: 6, rewardAp: 80, title: '명장 저니맨', unlockId: 'free_club_transfer' },
    { id: 'homegrown_award', name: '자체 육성 선수 MVP·골든글러브 배출', cur: homegrownAwardsCount, goal: 1, rewardCash: 20, rewardLoyalty: 6, rewardAp: 70, title: '육성 명가', unlockId: 'scout_accuracy_boost' },
    { id: 'hardcore_champ', name: '베테랑·레전드 난이도 우승', cur: hardcoreTitles, goal: 1, rewardCash: 40, rewardLoyalty: 10, rewardAp: 150, title: '하드코어 제패' },
  ];
  return defs.map((d) => ({ ...d, claimed: claimedSet.has(d.id) }));
}

export function claimAchievementReward(state: GameState, achievementId: string): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단을 찾을 수 없습니다.' };
  const ach = getAchievementStatuses(state).find((a) => a.id === achievementId);
  if (!ach) return { ok: false, message: '업적을 찾을 수 없습니다.' };
  if (ach.claimed) return { ok: false, message: '이미 수령한 업적입니다.' };
  if (ach.cur < ach.goal) return { ok: false, message: '아직 달성하지 못한 업적입니다.' };

  userTeam.finances.cash = Math.round(clamp(userTeam.finances.cash + ach.rewardCash, -30, MAX_TEAM_CASH) * 10) / 10;
  userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + ach.rewardLoyalty, 10, 100);
  userTeam.claimedAchievements = [...(userTeam.claimedAchievements ?? []), ach.id];
  const titles = new Set(userTeam.clubTitles ?? []);
  titles.add(ach.title);
  userTeam.clubTitles = [...titles];
  addAchievementPoints(ach.rewardAp);

  let unlockNote = '';
  if (ach.unlockId) {
    grantUnlock(ach.unlockId);
    const perks = new Set<UnlockId>(state.unlockedPerks ?? []);
    perks.add(ach.unlockId);
    state.unlockedPerks = [...perks];
    unlockNote = ' · 특별 기능 영구 해금!';
  }

  const msg = `[업적 달성] "${ach.name}" 보상 수령! (+${ach.rewardCash}억 · +${ach.rewardAp} AP · 충성도 +${ach.rewardLoyalty} · 칭호 "${ach.title}"${unlockNote})`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'board', msg, 'pos');
  return { ok: true, message: msg };
}

// ============================================================================
// 5. Late-Game Cash Sinks, International Scout, Coach Buyout/MLB Training,
//    VIP Overseas Star Auction & Mental Care
// ============================================================================

export function extendPlayerContract(
  state: GameState,
  playerId: string,
  extraUpfrontBonus = 0,
  mode: 'annual' | 'multi' = 'annual',
  multiYears = 3,
): { ok: boolean; message: string } {
  const p = state.players.find((x) => x.id === playerId && x.teamId === state.userTeamId);
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!p || !t) return { ok: false, message: '선수를 찾을 수 없습니다.' };

  if (p.isForeign && mode === 'multi') {
    return { ok: false, message: '외국인 선수는 1년 단위 재계약만 가능합니다.' };
  }

  const faInfo = getFaEligibilityInfo(p);
  const prof = getContractPersonalityProfile(p, t);

  if (mode === 'multi') {
    if (prof.type === 'fa_seeker' && (faInfo.eligible || faInfo.yearsUntilFa <= 1)) {
      return {
        ok: false,
        message: `[다년계약 거절] ${p.name}(FA무조건형) 선수는 FA 시장 평가를 원해 다년 연장을 거절했습니다.`,
      };
    }
    if (prof.type === 'contender_hunter' && prof.mustTestFa && faInfo.eligible) {
      return {
        ok: false,
        message: `[다년계약 거절] ${p.name}(우승지향형) 선수는 팀 성적 부진으로 장기 잔류를 거절했습니다.`,
      };
    }
    if (p.morale < 35 && prof.type !== 'franchise_loyal') {
      return {
        ok: false,
        message: `[다년계약 거절] ${p.name} 선수는 현재 사기(${Math.round(p.morale)})가 너무 낮아 다년 계약을 거절했습니다.`,
      };
    }
  }

  const addYears = mode === 'multi' ? clamp(Math.round(multiYears), 3, 5) : 1;
  const prevSalary = p.salary;
  const baseSal = calcExtensionSalary(p, mode, t);
  const capDiet = calcCapDietTerms(baseSal, addYears, extraUpfrontBonus);
  const multiSigningBonus = mode === 'multi' ? calcSigningBonus(baseSal, addYears, false) : 0;
  const totalUpfront = Math.round((multiSigningBonus + capDiet.extraBonus) * 10) / 10;

  if (totalUpfront > 0 && t.finances.cash < totalUpfront) {
    return {
      ok: false,
      message: `계약금 자금이 부족합니다. (필요 ${totalUpfront}억, 보유 ${t.finances.cash}억)`,
    };
  }

  if (totalUpfront > 0) {
    t.finances.cash = Math.round((t.finances.cash - totalUpfront) * 10) / 10;
    t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + totalUpfront) * 10) / 10;
    p.signingBonusPaid = Math.round(((p.signingBonusPaid ?? 0) + totalUpfront) * 10) / 10;
    p.signedYear = state.year;
  }

  p.salary = capDiet.reducedSalary;
  p.contractYears += addYears;
  p.morale = clamp(p.morale + (mode === 'multi' ? 12 : 8), 15, 99);
  if (mode === 'multi' && faInfo.eligible) {
    p.lastFaServiceYear = p.serviceYears;
  }

  const capped200 =
    mode === 'annual' &&
    faInfo.isPreFa &&
    !p.isForeign &&
    baseSal >= Math.max(0.5, Math.round(prevSalary * PRE_FA_MAX_SALARY_MULT * 10) / 10);
  const capNote = capped200 ? ' · FA전 200% 상한 적용' : '';
  const bonusParts: string[] = [];
  if (multiSigningBonus > 0) bonusParts.push(`계약금 ${multiSigningBonus}억`);
  if (capDiet.extraBonus > 0) bonusParts.push(`선지급 ${capDiet.extraBonus}억 (연봉 ${capDiet.discountPct}%↓)`);
  const bonusNote = bonusParts.length > 0 ? ` · ${bonusParts.join(' + ')}` : '';
  const label = mode === 'multi' ? `다년계약 ${addYears}년` : '1년 연장';
  return {
    ok: true,
    message: `${p.name}(${prof.label}) ${label}! (연 ${capDiet.reducedSalary}억 · 잔여 ${p.contractYears}년${capNote}${bonusNote})`,
  };
}

const INTL_POSITIONS: Position[] = ['SP', 'SP', 'RP', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];

export function scoutInternationalAmateurs(state: GameState): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단을 찾을 수 없습니다.' };
  const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;

  if (state.intlScoutYear === targetYear) {
    return { ok: false, message: '올해 국제 아마추어 직영 스카우트는 이미 진행했습니다.' };
  }
  const hasGlobal = hasUnlock(state, 'global_scout_network');
  const scoutCost = getIntlScoutCost(state);
  if (userTeam.finances.cash < scoutCost) {
    return { ok: false, message: `자금이 부족합니다. (${scoutCost}억 필요)` };
  }

  userTeam.finances.cash = Math.round((userTeam.finances.cash - scoutCost) * 10) / 10;
  const pool: Player[] = [];
  for (let i = 0; i < 3; i += 1) {
    const pos = INTL_POSITIONS[randInt(0, INTL_POSITIONS.length - 1)];
    const nat = pickWeightedIntlAmateurNationality();
    const p = generatePlayer({
      teamId: null,
      position: pos,
      age: randInt(18, 20),
      meanOvr: randInt(48, 54),
      stdOvr: 4,
      rosterLevel: 2,
      salary: 0.5,
      isForeign: false,
      nationality: nat,
    });
    // Guarantee domestic quota exemption while keeping authentic international origin identity
    p.isForeign = false;
    p.isAsianQuota = false;
    p.isIntlAmateur = true;
    p.nationality = nat;
    p.name = randomNameByNationality(nat);
    p.hometownRegionId = undefined;
    p.hometownProvince = undefined;
    p.overall = clamp(p.overall, 44, 58);
    // High-variance boom/bust upside (enhanced by global_scout_network unlock)
    const boomChance = hasGlobal ? 0.68 : 0.45;
    const boom = Math.random() < boomChance ? randInt(hasGlobal ? 88 : 86, hasGlobal ? 95 : 93) : randInt(76, 86);
    p.potential = clamp(boom, p.overall + 18, hasGlobal ? 95 : 93);
    p.peakAge = randInt(28, 31);
    p.salary = 0.5;
    p.contractYears = 4;
    p.scoutNoise = randInt(-9, 9);
    pool.push(p);
  }

  state.intlAmateurPool = pool;
  state.intlScoutYear = targetYear;
  const msg = `[국제 스카우트] 해외 유망주 3명 발굴 완료! (-${scoutCost}억${hasGlobal ? ' · 글로벌 네트워크 할인' : ''} · 1명을 2군 직영 영입 가능)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'transfer', `[국제 스카우트] ${userTeam.branding.shortName}, 해외 18~20세 유망주 3인 리포트 확보!`, 'pos');
  return { ok: true, message: msg };
}

export function signInternationalAmateur(state: GameState, playerId: string): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단을 찾을 수 없습니다.' };
  const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
  if (state.intlSignedYear === targetYear) {
    return { ok: false, message: '올해 국제 아마추어 직영 영입은 이미 완료했습니다.' };
  }
  const p = (state.intlAmateurPool ?? []).find((x) => x.id === playerId);
  if (!p) return { ok: false, message: '해당 유망주를 찾을 수 없습니다.' };

  p.teamId = userTeam.id;
  p.rosterLevel = 2;
  p.isForeign = false;
  p.isAsianQuota = false;
  p.isIntlAmateur = true;
  p.signedYear = state.year;
  state.players.push(p);
  state.intlAmateurPool = [];
  state.intlSignedYear = targetYear;
  state.intlAmateursSignedTotal = (state.intlAmateursSignedTotal ?? 0) + 1;

  const msg = `[국제 아마추어 영입] ${p.nationality} 출신 ${p.name}(${p.position}, ${p.age}세) 2군 직영 계약! (외인 슬롯 미차감)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'transfer', msg, 'pos');
  return { ok: true, message: msg };
}

export function trainCoachOverseas(state: GameState, coachId: string): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!userTeam) return { ok: false, message: '구단을 찾을 수 없습니다.' };
  const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
  if (userTeam.coachTrainingUsedYear === targetYear) {
    return { ok: false, message: '올해 코치 MLB 해외 연수는 이미 진행했습니다. (연 1회)' };
  }
  const coach = userTeam.coaches.find((c) => c.id === coachId);
  if (!coach) return { ok: false, message: '코치를 찾을 수 없습니다.' };
  if (coach.rating >= 95) return { ok: false, message: `${coach.name} 코치는 이미 최고 등급(95)입니다.` };
  if (userTeam.finances.cash < COACH_MLB_TRAINING_COST) {
    return { ok: false, message: `자금이 부족합니다. (${COACH_MLB_TRAINING_COST}억 필요)` };
  }

  userTeam.finances.cash = Math.round((userTeam.finances.cash - COACH_MLB_TRAINING_COST) * 10) / 10;
  const before = coach.rating;
  const gain = randInt(3, 5);
  coach.rating = Math.min(95, coach.rating + gain);
  coach.satisfaction = clamp(coach.satisfaction + 10, 0, 100);
  userTeam.coachTrainingUsedYear = targetYear;

  const msg = `[MLB 해외 연수] ${coach.name} 코치 능력 ${before} → ${coach.rating} (+${coach.rating - before}) · 만족도 상승! (-${COACH_MLB_TRAINING_COST}억)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'board', `[코치 연수] ${userTeam.branding.shortName} ${coach.name} 코치, MLB 스프링캠프 연수 수료!`, 'pos');
  return { ok: true, message: msg };
}

export function buyoutAiCoach(
  state: GameState,
  fromTeamId: string,
  coachId: string,
): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const fromTeam = state.teams.find((t) => t.id === fromTeamId);
  if (!userTeam || !fromTeam || fromTeam.isUser) {
    return { ok: false, message: '대상 타구단을 찾을 수 없습니다.' };
  }
  const target = fromTeam.coaches.find((c) => c.id === coachId);
  if (!target) return { ok: false, message: '해당 코치를 찾을 수 없습니다.' };
  if (target.rating < 75) return { ok: false, message: 'S급 코치(능력 75 이상)만 바이아웃 영입할 수 있습니다.' };

  const fee = calcCoachBuyoutFee(target);
  if (userTeam.finances.cash < fee) {
    return { ok: false, message: `바이아웃 자금이 부족합니다. (필요 ${fee}억)` };
  }

  userTeam.finances.cash = Math.round((userTeam.finances.cash - fee) * 10) / 10;
  fromTeam.finances.cash = Math.round(clamp(fromTeam.finances.cash + fee, -30, MAX_TEAM_CASH) * 10) / 10;

  const displaced = userTeam.coaches.find((c) => c.role === target.role);
  if (displaced) {
    state.coachPool = [displaced, ...state.coachPool].slice(0, 20);
  }
  const hired: Coach = { ...target, satisfaction: 82 };
  userTeam.coaches = sortCoachesByRole([
    ...userTeam.coaches.filter((c) => c.role !== target.role),
    hired,
  ]);
  const replacement = generateCoach(target.role, randInt(60, 68));
  fromTeam.coaches = sortCoachesByRole([
    ...fromTeam.coaches.filter((c) => c.id !== target.id),
    replacement,
  ]);

  const roleKor = target.role === 'manager' ? '감독' : '코치';
  const msg = `[S급 바이아웃] ${fromTeam.branding.shortName} ${target.name} ${roleKor}(능력 ${target.rating}) 전격 영입! (-${fee}억)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'transfer', `[전격 바이아웃] ${userTeam.branding.shortName}, ${fromTeam.branding.shortName}의 명장 ${target.name}(${target.rating})에 이적료 ${fee}억 지불!`, 'pos');
  return { ok: true, message: msg };
}

export function generateVipOverseasAuction(state: GameState): VipOverseasAuction | null {
  const aiTeams = state.teams.filter((t) => !t.isUser);
  if (aiTeams.length === 0) return null;
  const richestAi = [...aiTeams].sort((a, b) => b.finances.cash - a.finances.cash)[0];
  const isReturn = Math.random() < 0.5;
  const positions: Position[] = ['SP', 'SP', '1B', '3B', 'SS', 'CF', 'LF', 'RF'];
  const pos = positions[randInt(0, positions.length - 1)];

  const p = generatePlayer({
    teamId: null,
    position: pos,
    age: randInt(26, 31),
    meanOvr: 80,
    stdOvr: 2.5,
    rosterLevel: 1,
    salary: randInt(16, 26),
    isForeign: !isReturn,
  });
  // Normalize overall firmly into S-tier 76..85 range
  const targetOvr = randInt(76, 85);
  if (p.overall > 0) {
    const ratio = targetOvr / p.overall;
    if (p.isPitcher && p.pitcher) {
      p.pitcher.stuff = clamp(Math.round(p.pitcher.stuff * ratio), 68, 92);
      p.pitcher.control = clamp(Math.round(p.pitcher.control * ratio), 66, 90);
      p.pitcher.breaking = clamp(Math.round(p.pitcher.breaking * ratio), 66, 92);
    } else if (p.batter) {
      p.batter.contact = clamp(Math.round(p.batter.contact * ratio), 66, 92);
      p.batter.power = clamp(Math.round(p.batter.power * ratio), 64, 92);
      p.batter.eye = clamp(Math.round(p.batter.eye * ratio), 64, 90);
    }
    p.overall = clamp(calcOverall(p), 76, 85);
  }
  p.potential = Math.max(p.overall, clamp(p.overall + randInt(1, 5), 78, 92));
  p.fame = randInt(78, 95);
  p.salary = randInt(16, 26);
  p.contractYears = isReturn ? 3 : 2;
  if (isReturn) {
    p.overseasReturn = Math.random() < 0.7 ? 'MLB' : 'NPB';
    p.isForeign = false;
    p.isAsianQuota = false;
  } else {
    p.isForeign = true;
    p.isAsianQuota = false;
    p.foreignTier = 'elite';
  }

  const minBid = randInt(30, 50);
  const aiTopBid = clamp(minBid + randInt(12, 65), 42, 115);
  return {
    id: uid('vip'),
    year: state.year,
    kind: isReturn ? 'overseas_return' : 'vip_foreign',
    player: p,
    minBid,
    aiTopBid,
    aiTopTeamId: richestAi.id,
    rivalCount: randInt(2, 4),
    resolved: false,
  };
}

export function bidVipOverseasStar(
  state: GameState,
  bidAmount: number,
): { ok: boolean; won: boolean; message: string } {
  const auction = state.vipOverseasAuction;
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  if (!auction || !userTeam) return { ok: false, won: false, message: '진행 중인 VIP 입찰전이 없습니다.' };
  if (auction.resolved) return { ok: false, won: false, message: '이미 종료된 입찰전입니다.' };

  const bid = Math.round(bidAmount * 10) / 10;
  if (bid < auction.minBid) {
    return { ok: false, won: false, message: `최소 입찰가는 ${auction.minBid}억 이상입니다.` };
  }
  if (userTeam.finances.cash < bid) {
    return { ok: false, won: false, message: `보유 자금이 부족합니다. (입찰가 ${bid}억)` };
  }
  if (auction.kind === 'vip_foreign') {
    const regCount = state.players.filter((x) => x.teamId === userTeam.id && x.isForeign && !x.isAsianQuota).length;
    if (regCount >= 3) {
      return { ok: false, won: false, message: '일반 외국인 슬롯(3/3)이 가득 찼습니다. 먼저 외인을 방출하세요.' };
    }
  }

  auction.resolved = true;
  const star = auction.player;
  if (bid >= auction.aiTopBid) {
    userTeam.finances.cash = Math.round((userTeam.finances.cash - bid) * 10) / 10;
    userTeam.finances.deadCapExpense = Math.round(((userTeam.finances.deadCapExpense ?? 0) + bid) * 10) / 10;
    star.teamId = userTeam.id;
    star.rosterLevel = 1;
    star.contractYears = auction.kind === 'overseas_return' ? 3 : 2;
    star.signedYear = state.year;
    star.signingBonusPaid = bid;
    state.players = state.players.filter((x) => x.id !== star.id);
    state.players.push(star);
    userTeam.fanLoyalty = clamp(userTeam.fanLoyalty + 6, getFanLoyaltyFloor(userTeam), 100);
    state.starSigningsThisYear = (state.starSigningsThisYear ?? 0) + 1;
    state.starBuzzBoost = clamp((state.starBuzzBoost ?? 0) + 0.12, 0, 0.25);
    preserveAndPatchLineupAndRotation(userTeam, state.players);
    auction.winnerTeamId = userTeam.id;
    auction.winningBid = bid;
    const msg = `[VIP 낙찰 성공!] ${star.name}(${star.position}, OVR ${star.overall}) ${bid}억 낙찰! (경쟁 최고가 ${auction.aiTopBid}억)`;
    state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
    pushMediaArticle(state, state.day, 'transfer', `[초특급 영입] ${userTeam.branding.shortName}, 비공개 입찰전 끝에 ${star.name} ${bid}억 전격 낙찰!`, 'pos');
    return { ok: true, won: true, message: msg };
  }

  const aiTeam = state.teams.find((t) => t.id === auction.aiTopTeamId);
  if (aiTeam) {
    const aiSpend = Math.min(Math.max(0, aiTeam.finances.cash), auction.aiTopBid);
    aiTeam.finances.cash = Math.round(clamp(aiTeam.finances.cash - aiSpend, -30, MAX_TEAM_CASH) * 10) / 10;
    star.teamId = aiTeam.id;
    star.rosterLevel = 1;
    star.contractYears = auction.kind === 'overseas_return' ? 3 : 2;
    star.signedYear = state.year;
    star.signingBonusPaid = aiSpend;
    state.players = state.players.filter((x) => x.id !== star.id);
    state.players.push(star);
    preserveAndPatchLineupAndRotation(aiTeam, state.players);
    auction.winnerTeamId = aiTeam.id;
    auction.winningBid = auction.aiTopBid;
    const msg = `[VIP 입찰 패배] ${aiTeam.branding.shortName} 구단이 ${auction.aiTopBid}억으로 ${star.name} 낙찰 (내 입찰: ${bid}억, 자금 미차감)`;
    state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'warn' });
    pushMediaArticle(state, state.day, 'transfer', `[VIP 입찰전] ${aiTeam.branding.shortName}, ${star.name} ${auction.aiTopBid}억 낙찰!`, 'neutral');
    return { ok: true, won: false, message: msg };
  }
  return { ok: true, won: false, message: `[VIP 입찰 패배] 경쟁 최고가 ${auction.aiTopBid}억에 미치지 못했습니다.` };
}

export function applyMentalCare(
  state: GameState,
  playerId: string,
  trait: 'clutch' | 'workEthic' | 'loyalty',
): { ok: boolean; message: string } {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId);
  const p = state.players.find((x) => x.id === playerId && x.teamId === state.userTeamId);
  if (!userTeam || !p) return { ok: false, message: '선수를 찾을 수 없습니다.' };

  const profile = getMentalCareProfile(userTeam, state.options);
  const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
  const used = userTeam.mentalCareUsedYear === targetYear ? (userTeam.mentalCareCount ?? 0) : 0;
  if (used >= profile.maxPerYear) {
    return { ok: false, message: `올해 멘탈 케어 한도(${profile.maxPerYear}회)를 모두 사용했습니다.` };
  }
  const cost = MENTAL_CARE_COSTS[trait];
  if (userTeam.finances.cash < cost) {
    return { ok: false, message: `자금이 부족합니다. (${cost}억 필요)` };
  }
  if (p.personality[trait] >= profile.maxCap - 3) {
    return { ok: false, message: `${p.name} 선수의 해당 멘탈 지표는 이미 최상급(${p.personality[trait]})입니다.` };
  }

  const gradeKey = trait === 'workEthic' ? 'ethic' : trait;
  const beforeVal = p.personality[trait];
  const beforeGrade = formatPersonalityGrade(p)[gradeKey];
  const scaled = calcScaledTrainingRange(beforeVal, profile.minGain, profile.maxGain);
  const gain = randInt(scaled.min, scaled.max);
  const afterVal = clamp(beforeVal + gain, 1, profile.maxCap);
  p.personality[trait] = afterVal;
  const afterGrade = formatPersonalityGrade(p)[gradeKey];
  p.morale = clamp(p.morale + profile.moraleGain, 15, 99);
  if (trait === 'loyalty' && afterVal >= 65) {
    p.tradeRequested = false;
  }

  userTeam.finances.cash = Math.round((userTeam.finances.cash - cost) * 10) / 10;
  userTeam.mentalCareUsedYear = targetYear;
  userTeam.mentalCareCount = used + 1;

  const traitKor = trait === 'clutch' ? '강심장/소심' : trait === 'workEthic' ? '성실도' : '충성도';
  const effNote = scaled.mult < 1 ? ` · 효율 ${scaled.pctLabel}` : '';
  const msg = `[멘탈 케어] ${p.name} ${traitKor}: ${beforeGrade}(${beforeVal}) → ${afterGrade}(${afterVal}) (+${afterVal - beforeVal}${effNote}) · 사기 +${profile.moraleGain} (-${cost}억, ${used + 1}/${profile.maxPerYear})`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  return { ok: true, message: msg };
}

export interface PlayerRatingPatch {
  age?: number;
  peakAge?: number;
  potential?: number;
  batter?: Partial<NonNullable<Player['batter']>>;
  pitcher?: Partial<NonNullable<Player['pitcher']>>;
  personality?: Partial<Player['personality']>;
  clearInjury?: boolean;
  clearFatigue?: boolean;
}

export function editPlayerRatings(
  state: GameState,
  playerId: string,
  patch: PlayerRatingPatch,
): { ok: boolean; message: string } {
  const p =
    state.players.find((x) => x.id === playerId) ??
    state.faPool.find((x) => x.id === playerId) ??
    state.draftPool.find((x) => x.id === playerId) ??
    state.foreignPool.find((x) => x.id === playerId);
  if (!p) return { ok: false, message: '선수를 찾을 수 없습니다.' };

  if (patch.age !== undefined) p.age = clamp(Math.round(patch.age), 18, 45);
  if (patch.peakAge !== undefined) p.peakAge = clamp(Math.round(patch.peakAge), 22, 38);
  if (patch.batter && p.batter) {
    if (patch.batter.contact !== undefined) p.batter.contact = clamp(Math.round(patch.batter.contact), 20, 99);
    if (patch.batter.power !== undefined) p.batter.power = clamp(Math.round(patch.batter.power), 20, 99);
    if (patch.batter.eye !== undefined) p.batter.eye = clamp(Math.round(patch.batter.eye), 20, 99);
    if (patch.batter.speed !== undefined) p.batter.speed = clamp(Math.round(patch.batter.speed), 20, 99);
    if (patch.batter.defense !== undefined) p.batter.defense = clamp(Math.round(patch.batter.defense), 20, 99);
  }
  if (patch.pitcher && p.pitcher) {
    if (patch.pitcher.stuff !== undefined) p.pitcher.stuff = clamp(Math.round(patch.pitcher.stuff), 20, 99);
    if (patch.pitcher.control !== undefined) p.pitcher.control = clamp(Math.round(patch.pitcher.control), 20, 99);
    if (patch.pitcher.breaking !== undefined) p.pitcher.breaking = clamp(Math.round(patch.pitcher.breaking), 20, 99);
    if (patch.pitcher.stamina !== undefined) p.pitcher.stamina = clamp(Math.round(patch.pitcher.stamina), 20, 99);
  }
  if (patch.personality) {
    if (patch.personality.clutch !== undefined) p.personality.clutch = clamp(Math.round(patch.personality.clutch), 1, 99);
    if (patch.personality.workEthic !== undefined) p.personality.workEthic = clamp(Math.round(patch.personality.workEthic), 1, 99);
    if (patch.personality.loyalty !== undefined) p.personality.loyalty = clamp(Math.round(patch.personality.loyalty), 1, 99);
  }
  if (patch.clearInjury) {
    p.injuryDays = 0;
    p.injuryType = undefined;
  }
  if (patch.clearFatigue) {
    p.fatigue = 0;
  }

  p.overall = calcOverall(p);
  if (patch.potential !== undefined) {
    p.potential = clamp(Math.round(patch.potential), p.overall, 99);
  } else {
    p.potential = Math.max(p.potential, p.overall);
  }
  return { ok: true, message: `[PRO 에디터] ${p.name} 능력치 수정 완료 (OVR ${p.overall} · 잠재 ${p.potential})` };
}

// ============================================================================
// 6. Own Parent Corporation (자체 기업 창단 · 모기업 직영 운영)
// ============================================================================

export const RELOCATION_COST = 30;

function applyRegionRelocation(
  state: GameState,
  t: Team,
  newRegionId: string,
  loyaltyDelta: number,
): { changed: boolean; oldRegionName: string; newRegionName: string } {
  const oldRegion = REGIONS.find((r) => r.id === t.regionId);
  const newRegion = REGIONS.find((r) => r.id === newRegionId);
  if (!newRegion || newRegion.id === t.regionId) {
    return {
      changed: false,
      oldRegionName: oldRegion?.shortName ?? '',
      newRegionName: newRegion?.shortName ?? oldRegion?.shortName ?? '',
    };
  }
  t.regionId = newRegion.id;
  t.stadiumBaseName = newRegion.defaultStadium;
  if (t.namingSponsor.tier === 1 && !t.namingSponsor.isOwnCorp) {
    t.namingSponsor.name = `${newRegion.shortName}시민`;
  }
  if (oldRegion && t.branding.shortName === oldRegion.shortName.slice(0, 2)) {
    t.branding.shortName = newRegion.shortName.slice(0, 2);
  }
  t.branding.fullName = formatTeamFullName(
    newRegion.shortName,
    t.namingSponsor.name,
    t.branding.baseName,
    Boolean(t.namingSponsor.isOwnCorp),
  );
  if (loyaltyDelta !== 0) {
    t.fanLoyalty = clamp(t.fanLoyalty + loyaltyDelta, getFanLoyaltyFloor(t), 100);
  }
  state.offers = generateSponsorOffers(
    t,
    newRegion,
    state.archives.length,
    hasUnlock(state, 'legend_sponsor_slot'),
    getClubReputation(state, t).score,
  );
  return {
    changed: true,
    oldRegionName: oldRegion?.shortName ?? '',
    newRegionName: newRegion.shortName,
  };
}

export function relocateUserTeam(
  state: GameState,
  newRegionId: string,
  newBaseName?: string,
): { ok: boolean; message: string } {
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!t) return { ok: false, message: '구단을 찾을 수 없습니다.' };
  const newRegion = REGIONS.find((r) => r.id === newRegionId);
  if (!newRegion) return { ok: false, message: '유효하지 않은 연고지입니다.' };
  if (newRegion.id === t.regionId) return { ok: false, message: '현재 연고지와 동일한 지역입니다.' };
  if (t.finances.cash < RELOCATION_COST) {
    return { ok: false, message: `연고지 이전 자금이 부족합니다. (${RELOCATION_COST}억 필요)` };
  }

  t.finances.cash = Math.round((t.finances.cash - RELOCATION_COST) * 10) / 10;
  if (newBaseName && newBaseName.trim()) {
    t.branding.baseName = newBaseName.trim().slice(0, 12);
  }
  const reloc = applyRegionRelocation(state, t, newRegionId, -6);
  const msg = `[연고지 이전] ${reloc.oldRegionName} → ${reloc.newRegionName} 이전 완료! 구단명: ${t.branding.fullName} (-${RELOCATION_COST}억 · 시설 유지 · 팬심 -6)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'info' });
  pushMediaArticle(state, state.day, 'business', msg, 'neutral');
  return { ok: true, message: msg };
}

export function foundOwnCorporation(
  state: GameState,
  rawName: string,
  industry: string,
  specialty: CorpSpecialty,
  newRegionId?: string,
): { ok: boolean; message: string } {
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!t) return { ok: false, message: '구단을 찾을 수 없습니다.' };
  if (t.ownCorporation) {
    return { ok: false, message: `이미 자체 기업(${t.ownCorporation.name})을 보유하고 있습니다.` };
  }
  const name = rawName.replace(/\(주\)|주식회사/g, '').trim().slice(0, 10);
  if (!name) {
    return { ok: false, message: '창단할 기업 명칭을 입력해 주세요. (최대 10자)' };
  }
  const cost = CORP_LEVEL_COSTS[0];
  if (t.finances.cash < cost) {
    return { ok: false, message: `창단 자금이 부족합니다. (${cost}억 필요)` };
  }

  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
  t.ownCorporation = {
    name,
    industry: industry || '글로벌 홀딩스',
    level: 1,
    specialty,
    foundedYear: state.year,
  };
  t.namingSponsor = buildOwnCorpNamingSponsor(t.ownCorporation);
  let relocNote = '';
  if (newRegionId && newRegionId !== t.regionId) {
    const reloc = applyRegionRelocation(state, t, newRegionId, 0);
    if (reloc.changed) {
      relocNote = ` · 연고지 이전 ${reloc.oldRegionName}→${reloc.newRegionName}`;
      t.fanLoyalty = clamp(t.fanLoyalty + 4, getFanLoyaltyFloor(t), 100);
    } else {
      t.fanLoyalty = clamp(t.fanLoyalty + 6, getFanLoyaltyFloor(t), 100);
    }
  } else {
    const regShort = REGIONS.find((r) => r.id === t.regionId)?.shortName ?? '';
    t.branding.fullName = formatTeamFullName(regShort, name, t.branding.baseName, true);
    t.fanLoyalty = clamp(t.fanLoyalty + 6, getFanLoyaltyFloor(t), 100);
  }
  const titles = new Set(t.clubTitles ?? []);
  titles.add('자체 모기업 구단');
  t.clubTitles = [...titles];

  const specKor = CORP_SPECIALTY_INFO[specialty]?.label ?? '균형 종합 경영';
  const msg = `[기업 창단!] ${name}(${t.ownCorporation.industry} · ${specKor}) 창단 및 구단 직영 전환! (-${cost}억 · 연 자체지원 ${CORP_ANNUAL_SUPPORT[1]}억${relocNote})`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'business', `[역사적 발표] ${t.branding.fullName}, 자체 모기업 '${name}' 출범 선언!${relocNote}`, 'pos');
  return { ok: true, message: msg };
}

export function upgradeOwnCorporation(state: GameState): { ok: boolean; message: string } {
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!t || !t.ownCorporation) return { ok: false, message: '창단된 자체 기업이 없습니다.' };
  const curLv = t.ownCorporation.level;
  if (curLv >= CORP_MAX_LEVEL) return { ok: false, message: `이미 최고 등급(${CORP_LEVEL_NAMES[CORP_MAX_LEVEL]})입니다.` };

  const cost = CORP_LEVEL_COSTS[curLv];
  if (t.finances.cash < cost) {
    return { ok: false, message: `그룹 확장 자금이 부족합니다. (${cost}억 필요)` };
  }

  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
  const nextLv = curLv + 1;
  t.ownCorporation.level = nextLv;
  if (t.namingSponsor.isOwnCorp) {
    t.namingSponsor = buildOwnCorpNamingSponsor(t.ownCorporation);
  }
  t.fanLoyalty = clamp(t.fanLoyalty + 5, getFanLoyaltyFloor(t), 100);
  const newTitle = CORP_LEVEL_TITLES[nextLv];
  if (newTitle) {
    const titles = new Set(t.clubTitles ?? []);
    titles.add(newTitle);
    t.clubTitles = [...titles];
  }

  const msg = `[그룹 성장] ${t.ownCorporation.name} ${CORP_LEVEL_NAMES[nextLv]} 도약! (-${cost}억 · 연 자체지원 ${CORP_ANNUAL_SUPPORT[nextLv]}억${newTitle ? ` · "${newTitle}" 칭호!` : ''})`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'business', `[그룹 도약] ${t.ownCorporation.name}, ${CORP_LEVEL_NAMES[nextLv]} 체제로 대규모 증자!`, 'pos');
  return { ok: true, message: msg };
}

export function updateOwnCorporation(
  state: GameState,
  patch: { name?: string; industry?: string; specialty?: CorpSpecialty; regionId?: string },
): { ok: boolean; message: string } {
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!t || !t.ownCorporation) return { ok: false, message: '창단된 자체 기업이 없습니다.' };
  const relocating = Boolean(patch.regionId && patch.regionId !== t.regionId);
  const totalCost = CORP_RENAME_COST + (relocating ? RELOCATION_COST : 0);
  if (t.finances.cash < totalCost) {
    return { ok: false, message: `변경 자금이 부족합니다. (${totalCost}억 필요)` };
  }

  const nextName =
    patch.name !== undefined ? patch.name.replace(/\(주\)|주식회사/g, '').trim().slice(0, 10) : t.ownCorporation.name;
  if (!nextName) return { ok: false, message: '기업 명칭은 비워둘 수 없습니다.' };

  t.finances.cash = Math.round((t.finances.cash - totalCost) * 10) / 10;
  t.ownCorporation = {
    ...t.ownCorporation,
    name: nextName,
    industry: patch.industry ?? t.ownCorporation.industry,
    specialty: patch.specialty ?? t.ownCorporation.specialty,
  };
  if (t.namingSponsor.isOwnCorp) {
    t.namingSponsor = buildOwnCorpNamingSponsor(t.ownCorporation);
  }
  let relocNote = '';
  if (relocating && patch.regionId) {
    const reloc = applyRegionRelocation(state, t, patch.regionId, -5);
    if (reloc.changed) {
      relocNote = ` · 연고지 ${reloc.oldRegionName}→${reloc.newRegionName}`;
    }
  } else if (t.namingSponsor.isOwnCorp) {
    const regShort = REGIONS.find((r) => r.id === t.regionId)?.shortName ?? '';
    t.branding.fullName = formatTeamFullName(regShort, nextName, t.branding.baseName, true);
  }

  const specKor = CORP_SPECIALTY_INFO[t.ownCorporation.specialty]?.label ?? '균형 종합 경영';
  const msg = `[기업 개편] ${t.ownCorporation.name} (${t.ownCorporation.industry} · ${specKor}${relocNote}) 변경 완료 (-${totalCost}억)`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'info' });
  if (relocNote) {
    pushMediaArticle(state, state.day, 'business', `[연고지 이전] ${t.branding.fullName}${relocNote} 이전 확정!`, 'neutral');
  }
  return { ok: true, message: msg };
}

export function activateOwnCorporationSponsor(state: GameState): { ok: boolean; message: string } {
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!t || !t.ownCorporation) return { ok: false, message: '창단된 자체 기업이 없습니다.' };
  if (t.namingSponsor.isOwnCorp) return { ok: false, message: '이미 자체 기업 직영 체제로 운영 중입니다.' };

  let penaltyMsg = '';
  if (t.namingSponsor.tier > 1 && t.namingSponsor.yearsLeft > 0) {
    const penalty = Math.round(t.namingSponsor.annualSupport * t.namingSponsor.yearsLeft * 0.35 * 10) / 10;
    t.finances.cash = Math.round((t.finances.cash - penalty) * 10) / 10;
    t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + penalty) * 10) / 10;
    t.fanLoyalty = clamp(t.fanLoyalty - 4, getFanLoyaltyFloor(t), 100);
    penaltyMsg = ` (기존 스폰서 위약금 ${penalty}억, 팬심 -4)`;
  }

  t.namingSponsor = buildOwnCorpNamingSponsor(t.ownCorporation);
  const regShort = REGIONS.find((r) => r.id === t.regionId)?.shortName ?? '';
  t.branding.fullName = formatTeamFullName(regShort, t.ownCorporation.name, t.branding.baseName, true);
  const msg = `[직영 복귀] ${t.branding.fullName} 자체 모기업 직영 체제 복귀!${penaltyMsg}`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'business', msg, 'pos');
  return { ok: true, message: msg };
}

/** 모기업 레벨별 그룹 전용 활동 (시즌당 각 1회) */
export function runOwnCorpAction(state: GameState, kind: CorpActionKind): { ok: boolean; message: string } {
  const t = state.teams.find((x) => x.id === state.userTeamId);
  if (!t || !t.ownCorporation) return { ok: false, message: '창단된 자체 기업이 없습니다.' };
  if (!t.namingSponsor.isOwnCorp) return { ok: false, message: '직영 체제일 때만 그룹 활동을 할 수 있습니다.' };
  const def = CORP_ACTIONS[kind];
  if (!def) return { ok: false, message: '알 수 없는 활동입니다.' };
  const corp = t.ownCorporation;
  if (corp.level < def.minLevel) {
    return { ok: false, message: `${CORP_LEVEL_NAMES[def.minLevel]} 이상에서 가능합니다.` };
  }
  const used = corp.actionsUsed ?? {};
  if (used[kind] === state.year) return { ok: false, message: `이번 시즌 '${def.label}'은(는) 이미 진행했습니다.` };
  if (t.finances.cash < def.cost) return { ok: false, message: `자금이 부족합니다. (${def.cost}억 필요)` };

  t.finances.cash = Math.round((t.finances.cash - def.cost) * 10) / 10;
  const floor = getFanLoyaltyFloor(t);
  let detail = '';
  if (kind === 'staffDay') {
    t.fanLoyalty = clamp(t.fanLoyalty + 3, floor, 100);
    t.fanInterest = clamp((t.fanInterest ?? 50) + 5, 15, 100);
    detail = '팬심 +3 · 열기 +5';
  } else if (kind === 'trainingCamp') {
    t.chemistry = clamp(t.chemistry + 5, 0, 100);
    state.players
      .filter((p) => p.teamId === t.id && p.rosterLevel === 1)
      .forEach((p) => {
        p.fatigue = clamp(p.fatigue - 15, 0, 100);
      });
    detail = '케미 +5 · 1군 피로 -15';
  } else if (kind === 'groupSponsor') {
    const amt = getCorpGroupSponsorAmount(corp.level);
    t.finances.cash = Math.round((t.finances.cash + amt) * 10) / 10;
    t.finances.sponsorIncome = Math.round(((t.finances.sponsorIncome ?? 0) + amt) * 10) / 10;
    t.fanLoyalty = clamp(t.fanLoyalty - 1, floor, 100);
    detail = `현금 +${amt}억 · 팬심 -1`;
  } else if (kind === 'globalCampaign') {
    t.fanLoyalty = clamp(t.fanLoyalty + 5, floor, 100);
    t.fanInterest = clamp((t.fanInterest ?? 50) + 8, 15, 100);
    state.players
      .filter((p) => p.teamId === t.id && p.rosterLevel === 1)
      .sort((a, b) => b.overall - a.overall)
      .slice(0, 9)
      .forEach((p) => {
        p.fame = clamp((p.fame ?? 40) + 3, 0, 100);
      });
    detail = '팬심 +5 · 열기 +8 · 주전 유명도 +3';
  }
  corp.actionsUsed = { ...used, [kind]: state.year };
  const msg = `[그룹 활동] ${corp.name} ${def.icon} ${def.label} 진행! (${def.cost > 0 ? `-${def.cost}억 · ` : ''}${detail})`;
  state.notifications.unshift({ id: uid('n'), day: state.day, text: msg, type: 'good' });
  pushMediaArticle(state, state.day, 'business', msg, 'pos');
  return { ok: true, message: msg };
}
