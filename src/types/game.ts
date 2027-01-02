export type Position = 'SP' | 'RP' | 'C' | '1B' | '2B' | '3B' | 'SS' | 'LF' | 'CF' | 'RF' | 'DH';
export type BatterPosition = 'C' | '1B' | '2B' | '3B' | 'SS' | 'LF' | 'CF' | 'RF' | 'DH';
export type PitcherRole = 'SP' | 'RP';

export type MarketTier = 'large' | 'medium' | 'small';
export type OffenseStyle = 'bigball' | 'balanced' | 'smallball';
export type BaseRunningStyle = 'aggressive' | 'balanced' | 'conservative';
export type StarterHook = 'quick' | 'normal' | 'long';
export type BullpenStyle = 'fixed' | 'situational';
export type TeamControlMode = 'delegated' | 'manual';

export interface Strategy {
  offense: OffenseStyle;
  baserunning: BaseRunningStyle;
  starterHook: StarterHook;
  bullpen: BullpenStyle;
}

export type Province = '수도권' | '강원' | '충북' | '충남' | '전북' | '전남' | '경북' | '경남' | '제주';

export interface RegionInfo {
  id: string;
  name: string;
  shortName: string;
  province: Province;
  market: MarketTier;
  marketScore: number; // 1.0 (small) ~ 1.65 (large)
  rainChance: number; // 0.02 ~ 0.10
  x: number; // SVG 0..320
  y: number; // SVG 0..420
  rivals: string[]; // region ids
  defaultStadium: string;
  description: string;
  baseballInterest: number; // 0.76 ~ 1.28 지역 야구 관심도/인기
  fanBaseLoyalty: number; // 38 ~ 72 지역 기본 코어 팬 충성도
  fanVolatility: number; // 0.75 ~ 1.45 팬심 변동성 (연승/연패 민감도)
  fanCultureLabel: string; // 지역 팬 문화 유형
}

export interface Personality {
  workEthic: number; // 1..100 성실함
  clutch: number; // 1..100 승부욕/큰경기
  loyalty: number; // 1..100 충성도/스타성
}

export type ContractPersonalityType =
  | 'franchise_loyal'
  | 'fa_seeker'
  | 'security_first'
  | 'contender_hunter'
  | 'balanced';

export interface BatterRatings {
  contact: number; // 20..99
  power: number;
  eye: number;
  speed: number;
  defense: number;
}

export interface PitcherRatings {
  stuff: number; // 20..99 구위
  control: number; // 20..99 제구
  breaking: number; // 20..99 변화구
  stamina: number; // 20..99 체력
}

export interface PlayerSeasonStats {
  games: number;
  // batting
  pa: number;
  ab: number;
  hits: number;
  doubles: number;
  triples: number;
  hr: number;
  bb: number;
  so: number;
  rbi: number;
  runs: number;
  sb: number;
  // pitching
  ipOuts: number; // innings * 3
  er: number;
  runsAllowed: number;
  hitsAllowed: number;
  bbAllowed: number;
  soPitched: number;
  hrAllowed: number;
  wins: number;
  losses: number;
  saves: number;
  holds?: number;
  gs: number;
  errors?: number;
  po?: number;
  assists?: number;
  cs?: number;
}

export interface PlayerSeasonRecord {
  year: number;
  age: number;
  teamId: string | null;
  teamName?: string;
  position: string;
  ovrStart: number;
  ovrEnd: number;
  potStart: number;
  potEnd: number;
  stats: PlayerSeasonStats;
  rosterLevel?: 1 | 2;
  farmStats?: FarmStats;
}

export interface Player {
  id: string;
  name: string;
  age: number;
  position: Position;
  isPitcher: boolean;
  isForeign: boolean;
  nationality: string;
  teamId: string | null;
  rosterLevel: 1 | 2; // 1군 / 2군
  salary: number; // 억 원 단위 (e.g., 1.5 = 1.5억)
  contractYears: number;
  overall: number; // computed 20..99
  potential: number; // true potential 20..99
  scoutNoise: number; // error for scout display (-12..+12)
  fatigue: number; // 0..100 (higher = more tired)
  injuryDays: number;
  injuryType?: string; // e.g. '햄스트링 염좌'
  morale: number; // 0..100
  peakAge: number;
  personality: Personality;
  batter?: BatterRatings;
  pitcher?: PitcherRatings;
  stats: PlayerSeasonStats;
  careerStats: PlayerSeasonStats;
  seasonHistory?: PlayerSeasonRecord[];
  serviceYears: number;
  loyaltyTeamId: string | null;
  retiredYear?: number;
  isFranchiseStar?: boolean;
  onTradeBlock?: boolean;
  preferredRole?: 'SP' | 'RP' | 'CL';
  bullpenRole?: 'AUTO' | 'SU' | 'HI' | 'LR'; // 하이브리드 불펜 보직 (감독판단 / 셋업 / 필승 / 추격)
  fame?: number; // 0..100 인기도/유명도
  condition?: number; // 0..100 컨디션
  favorite?: boolean; // 즐겨찾기
  primaryPosition?: BatterPosition; // 현재 주포지션
  primaryPositions?: BatterPosition[]; // 보유 주포지션 목록 (복수 가능)
  secondaryPositions?: BatterPosition[]; // 멀티포지션(부포지션)
  posInnings?: Partial<Record<BatterPosition, number>>; // 포지션별 누적 수비 이닝
  naturalPosition?: BatterPosition; // 타고난 원포지션 (수동 주포지션 변경 시 최초 기록)
  naturalSecondaries?: BatterPosition[]; // 타고난 부포지션(+특훈 습득) 목록
  tradeRequested?: boolean; // 불만/출전 부족으로 트레이드 요청
  aiBidTeamId?: string;
  aiBidSalary?: number;
  aiBidYears?: number;
  hometownRegionId?: string; // 국내 선수 출신 지역
  hometownProvince?: Province; // 국내 선수 출신 도
  teamTenureYears?: number; // 한 구단 연속 근속 연수 (7년+ 시 로열티 부여)
  retiringAfterSeason?: boolean; // 시즌 중 은퇴 수락 → 시즌 후 은퇴 예고
  retirementRefused?: boolean; // 은퇴 제안 거절 → 시즌 후 미계약 FA 방출
  farmStats?: FarmStats; // 2군(퓨처스리그) 성적
  isAsianQuota?: boolean; // 아시아쿼터 선수 여부
  kboForeignSeasons?: number; // KBO 리그 외국인 출전 시즌 수 (5시즌 시 국내선수 전환)
  naturalizedDomestic?: boolean; // KBO 5년+ 경력으로 국내선수 자격 취득 여부
  overseasReturn?: 'MLB' | 'NPB' | 'MiLB'; // 해외파 복귀 국내 선수 출신 리그
  foreignTier?: 'budget' | 'standard' | 'elite'; // 외국인 영입 등급 (가성비/주전급/특급)
  specialTrainedYear?: number; // 해당 시즌 개인 특훈 완료 연도
  emergencyRehabUsed?: boolean; // 현재 부상에서 긴급 재활 사용 여부
  signedYear?: number; // 최근 FA/외국인 계약 연도
  signingBonusPaid?: number; // 지급한 계약금 (단기 트레이드 시 손실 산정)
  awards?: PlayerAward[]; // 수상 이력 (MVP, 신인왕, 골든글러브, 타이틀)
  faPrevTeamId?: string | null; // FA 직전 원소속팀 (보상 판정)
  lastFaServiceYear?: number; // 마지막 FA 취득 시점의 serviceYears (이후 +4년마다 재FA)
  faGrade?: 'A' | 'B' | 'C'; // FA 등급
  jerseyNumber?: number; // 등번호
  postedFromTeamId?: string | null; // 포스팅 진출 원소속팀
  isIntlAmateur?: boolean; // 국제 아마추어 직영 스카우트 출신
  isLegendProspect?: boolean; // 클래식 레전드 드래프트 특별 유망주
  isSuperstarProspect?: boolean; // 2~3시즌당 1명 등장하는 세대급 슈퍼스타
}

export interface VipOverseasAuction {
  id: string;
  year: number;
  kind: 'overseas_return' | 'vip_foreign';
  player: Player;
  minBid: number;
  aiTopBid: number;
  aiTopTeamId: string;
  rivalCount: number;
  resolved: boolean;
  winnerTeamId?: string;
  winningBid?: number;
}

export interface PlayerAward {
  year: number;
  type: 'MVP' | 'ROOKIE' | 'GG' | 'TITLE';
  label: string;
}

export interface PostingRequest {
  id: string;
  playerId: string;
  playerName: string;
  position: Position;
  age: number;
  overall: number;
  targetLeague: 'MLB' | 'NPB';
  postingFee: number;
  year: number;
}

export interface PostedOverseasPlayer {
  player: Player;
  targetLeague: 'MLB' | 'NPB';
  postedYear: number;
  returnYear: number;
  originTeamId: string;
}

export interface OverseasReturnOffer {
  id: string;
  year: number;
  originTeamId: string;
  player: Player;
  source: 'posted' | 'returnee';
  sourceLeague: 'MLB' | 'NPB' | 'MiLB';
  offerSalary: number; // 원소속 10% 할인 연봉 (억)
  marketSalary: number; // FA 방출 시 기준 연봉 (억)
  contractYears: number; // 포스팅 복귀 2년 / 일반 리턴 3년
  signingBonus: number; // 포스팅 복귀 0 / 일반 리턴 calcSigningBonus
}

export interface RetiredNumberEntry {
  id: string;
  teamId: string;
  playerId: string;
  playerName: string;
  position: Position;
  number: number;
  retiredYear: number;
  careerLine: string;
  awardsSummary?: string;
}

export interface HofCandidate {
  id: string;
  playerId: string;
  playerName: string;
  position: Position;
  suggestedNumber: number;
  retiredYear: number;
  careerLine: string;
  awardsSummary?: string;
}

export interface FaCompOffer {
  id: string;
  faPlayerName: string;
  faGrade: 'A' | 'B';
  faSalary: number;
  signingTeamId: string;
  signingTeamName: string;
  cashOnlyAmount: number;
  cashWithPlayerAmount: number;
  candidatePlayerIds: string[];
}

export interface OwnerSeasonMission {
  id: string;
  year: number;
  type: 'youthPlayingTime' | 'teamHr' | 'teamEra' | 'attendance' | 'winCount' | 'profit';
  title: string;
  target: number;
  rewardCash: number;
  rewardLoyalty: number;
  rewardTrust: number;
}

export type LeagueRecordCategory = 'hits' | 'hr' | 'rbi' | 'sb' | 'wins' | 'saves' | 'holds' | 'soPitched';

export interface LeagueRecordEntry {
  playerId: string;
  playerName: string;
  teamName: string;
  position: string;
  value: number;
  year?: number;
}

export interface LeagueAllTimeRecords {
  career: Record<LeagueRecordCategory, LeagueRecordEntry[]>;
  season: Record<LeagueRecordCategory, LeagueRecordEntry[]>;
}

export interface FarmStats {
  games: number;
  ab: number;
  hits: number;
  hr: number;
  rbi: number;
  ipOuts: number;
  er: number;
  so: number;
}

export type GameDifficulty = 'rookie' | 'normal' | 'veteran' | 'legend';
export type GrowthCurveSpeed = 'slow' | 'normal' | 'fast' | 'superstar';
export type AgingRate = 'slow' | 'normal' | 'fast';
export type InjuryFrequency = 'off' | 'low' | 'normal' | 'high';
export type InjurySeverity = 'mild' | 'normal' | 'severe';

export interface GameOptions {
  allowManualLineup: boolean; // true: 단장이 타순·포지션·로테이션 직접 수정 가능
  regionalFirstPick: boolean; // true: 연고지 도내 1차 우선 지명 활성화
  cannotBeFired: boolean; // true: 단장 해임 방지
  soundEnabled?: boolean; // true: 효과음 활성화
  soundVolume?: number; // 0..1 볼륨
  autoSaveEnabled?: boolean; // true: 자동 저장 및 30일 보관·월간 백업 활성화 (기본 true)
  difficulty?: GameDifficulty;
  growthCurveSpeed?: GrowthCurveSpeed;
  agingRate?: AgingRate;
  injuryFrequency?: InjuryFrequency;
  injurySeverity?: InjurySeverity;
  extraTrainingSessions?: 0 | 5 | 10 | 99;
  allowRepeatTraining?: boolean;
}

export type CoachRole = 'manager' | 'hitting' | 'pitching' | 'development' | 'scout' | 'medical';

export type CoachStyle =
  | 'playersManager'
  | 'clutchMaster'
  | 'developer'
  | 'analytics'
  | 'powerHit'
  | 'contactEye'
  | 'speedBall'
  | 'velocity'
  | 'controlMaster'
  | 'breakingMaster'
  | 'youthFocus'
  | 'longevity'
  | 'prospectEye'
  | 'proScout'
  | 'preventive'
  | 'rehab';

export interface Coach {
  id: string;
  name: string;
  role: CoachRole;
  rating: number; // 40..95
  salary: number; // 억 원/년
  tendency: Strategy; // mainly used by manager
  satisfaction: number; // 0..100
  formerPlayerId?: string;
  style?: CoachStyle;
  styleLabel?: string;
  styleEffect?: string;
  age?: number;
  tenureYears?: number;
  championships?: number;
  contractYears?: number;
}

export type SponsorGoalType =
  | 'none'
  | 'rank5'
  | 'rank3'
  | 'champion'
  | 'loyalty70'
  | 'loyalty80'
  | 'teamHr120'
  | 'teamHr150'
  | 'attendance600k'
  | 'starSigning';

export type CorpSpecialty = 'ad_boost' | 'cost_cut' | 'youth_dev' | 'fan_media' | 'global_scout' | 'balanced';

export interface OwnCorporation {
  name: string;
  industry: string;
  level: number; // 1..7 (스타트업 → 글로벌 기업)
  specialty: CorpSpecialty;
  foundedYear: number;
  actionsUsed?: Partial<Record<'staffDay' | 'trainingCamp' | 'groupSponsor' | 'globalCampaign', number>>; // 활동별 마지막 사용 시즌
}

export interface NamingSponsor {
  id: string;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5;
  industry: string;
  annualSupport: number; // 억 원 (기본 보장금)
  bonusTarget: 'none' | 'fiveHundred' | 'postseason' | 'champion';
  bonusGoalType?: SponsorGoalType;
  bonusAmount: number;
  yearsLeft: number;
  pressure: number; // 0..100
  description?: string;
  unlocked?: boolean;
  unlockConditionText?: string;
  isOwnCorp?: boolean;
}

export interface StadiumNamingDeal {
  id: string;
  sponsorName: string;
  stadiumFullName: string; // e.g., "넥스트뱅크 파크"
  annualFee: number; // 억 원 (기본 보장금)
  yearsLeft: number;
  contractType: 'fixed' | 'performance';
  bonusGoalType?: SponsorGoalType;
  bonusAmount?: number;
  unlocked?: boolean;
  unlockConditionText?: string;
}

export interface SubSponsorDeal {
  id: string;
  slot: 'uniform' | 'scoreboard' | 'fence' | 'digital';
  sponsorName: string;
  annualFee: number; // 억 원 (기본 보장금)
  bonusCondition: 'none' | 'postseason' | 'hrTop3' | 'attendance';
  bonusGoalType?: SponsorGoalType;
  bonusAmount: number;
  yearsLeft: number;
  riskProfile?: 'safe' | 'balanced' | 'highBonus';
  unlocked?: boolean;
  unlockConditionText?: string;
}

export interface TradeOffer {
  id: string;
  day: number;
  fromTeamId: string;
  givePlayerId: string; // AI gives this player to user
  wantPlayerId: string; // AI wants this player from user (usually on user's trade block)
  note: string;
}

export interface Facilities {
  stadiumLevel: number; // 1..10 (좌석 규모, 최대 10만석)
  dome: boolean;
  amenitiesLevel: number; // 1..5 (전광판/푸드/굿즈존)
  trainingLevel: number; // 1..5 (트레이닝/재활)
  farmLevel: number; // 1..5 (2군 육성)
  superDome?: boolean; // MLB급 슈퍼 복합 돔구장
  parkFactor?: 'balanced' | 'hitter' | 'pitcher';
  youthAcademy?: boolean; // 구단 유소년 아카데미 (레거시 호환)
  youthAcademyLevel?: number; // 0..3 구단 유소년 아카데미 단계
  travelLevel?: number; // 0: 일반 버스, 1: 리무진 버스, 2: 구단 전용기
  sportsScienceLevel?: number; // 0..3 바이오메카닉스·안티에이징 센터
  futuresComplexLevel?: number; // 0..2 2군 전용 돔 훈련장 & 퓨처스 복합 구장
  museumLevel?: number; // 0..2 구단 명예의 전당 박물관
  statuesCount?: number; // 0..5 레전드 동상 건립 수
  landmarkStage?: number; // 0..3 연고지 랜드마크 복합단지
}

export interface TeamFinances {
  cash: number; // 억 원
  ticketIncome: number;
  tvIncome: number;
  sponsorIncome: number;
  goodsIncome: number;
  businessIncome?: number; // 굿즈샵 확장/푸드코트/VIP존/OTT/CF/예능/팝업 수익
  postseasonIncome: number;
  payrollExpense: number;
  coachExpense: number;
  upkeepExpense: number;
  luxuryTaxExpense: number;
  profitTaxExpense?: number; // 법인세·이익환원/구단기금 분담금
  deadCapExpense?: number; // 방출 선수 올해 잔여 연봉 지급액
  totalAttendance: number;
  avgAttendance: number;
}

export type JerseyStyle = 'classic' | 'pinstripe' | 'vneck' | 'raglan' | 'retro' | 'gold';

export type UnlockId =
  | 'gold_dynasty_theme'
  | 'retro_uniform'
  | 'legend_draft_pool'
  | 'global_scout_network'
  | 'legend_sponsor_slot'
  | 'national_first_pick'
  | 'free_club_transfer'
  | 'scout_accuracy_boost';

export type SeasonQuestType =
  | 'homeRunKing'
  | 'teamEraSub39'
  | 'localPride'
  | 'youthBreakout'
  | 'winStreak5'
  | 'attendanceBoom'
  | 'farmGraduate'
  | 'bullpenLockdown';

export interface SeasonQuest {
  id: string;
  year: number;
  type: SeasonQuestType;
  title: string;
  description: string;
  target: number;
  rewardAp: number;
  rewardCash: number;
  rewardLoyalty: number;
  claimed: boolean;
}

export interface TeamBranding {
  baseName: string; // 마스코트/애칭 (e.g., 웨이브스)
  fullName: string; // {지역} {네이밍스폰서(3자)} {이름}
  shortName: string; // 3자 약어
  primaryColor: string;
  secondaryColor: string;
  emblem: string; // emoji/icon key
  jerseyStyle?: JerseyStyle;
}

export interface TeamRecord {
  wins: number;
  losses: number;
  draws: number;
  runsScored: number;
  runsAllowed: number;
  streak: number; // + win, - loss
  last10: ('W' | 'L' | 'D')[];
}

export interface Team {
  id: string;
  regionId: string;
  isUser: boolean;
  branding: TeamBranding;
  stadiumBaseName: string;
  aiMode: 'winNow' | 'balanced' | 'rebuild';
  fanLoyalty: number; // 0..100 (장기 코어 충성도)
  fanInterest?: number; // 15..100 (단기 지역 열기/관심도)
  luxuryTaxStreak?: number; // 연속 사치세 초과 시즌 수
  chemistry: number; // 0..100
  facilities: Facilities;
  namingSponsor: NamingSponsor;
  ownCorporation?: OwnCorporation | null;
  stadiumDeal: StadiumNamingDeal | null;
  subSponsors: SubSponsorDeal[];
  coaches: Coach[];
  controlMode: TeamControlMode;
  strategy: Strategy;
  lineupIds: string[]; // 9 batters in batting order
  rotationIds: string[]; // 5 starting pitchers
  closerId: string | null;
  record: TeamRecord;
  finances: TeamFinances;
  ownerGoal: 'profit' | 'fiveHundred' | 'postseason' | 'top3' | 'champion';
  championships: number;
  lastRank: number;
  history: {
    year: number;
    rank: number;
    wins: number;
    losses: number;
    cashEnd: number;
    champion: boolean;
    fanLoyalty?: number;
    avgAttendance?: number;
  }[];
  forcedStarterIds?: string[]; // 단장이 감독에게 선발 지시한 선수 (최대 2명)
  boardTrust?: number; // 0..100 이사회 신뢰도
  goalMissStreak?: number; // 연속 목표 미달 횟수
  lastChampionGoalYear?: number; // 마지막으로 우승 목표가 부여된 연도
  businessUpgrades?: {
    goodsShop: number; // 0..3
    foodCourt: number; // 0..3
    vipLounge: number; // 0..3
    ottChannel: number; // 0..3
  };
  campaignCooldowns?: {
    cfDay: number;
    varietyDay: number;
    fanEventDay: number;
    farmClinicDay?: number;
  };
  springCampTier?: 'domestic' | 'okinawa' | 'arizona';
  springCampYear?: number;
  specialTrainingsUsedYear?: number;
  specialTrainingsCount?: number;
  coachTrainingUsedYear?: number; // 연 1회 코치 MLB 해외 연수
  mentalCareUsedYear?: number;
  mentalCareCount?: number; // 연 최대 3회 멘탈 케어
  retiredNumbers?: RetiredNumberEntry[];
  ownerMission?: OwnerSeasonMission | null;
  claimedAchievements?: string[];
  clubTitles?: string[];
}

export interface ScheduledGame {
  id: string;
  day: number; // 1..180ish
  homeId: string;
  awayId: string;
  played: boolean;
  rainout?: boolean;
  homeScore?: number;
  awayScore?: number;
  isDerby?: boolean;
}

export type LiveMatchTactic = 'default' | 'allOut' | 'power' | 'smallball';

export interface MatchPlayEvent {
  inning: number;
  half: 'top' | 'bot';
  outs: number; // 0..3 after play
  bases: [boolean, boolean, boolean]; // 1B, 2B, 3B after play
  awayScore: number;
  homeScore: number;
  batterName: string;
  pitcherName: string;
  result: 'HR' | '3B' | '2B' | '1B' | 'BB' | 'SO' | 'OUT' | 'GIDP' | 'SF' | 'SB' | 'CS' | 'ERR' | 'PITCH_CHANGE';
  runsScored: number;
  text: string;
  excitement: 'normal' | 'key' | 'clutch' | 'homerun' | 'walkoff';
}

export interface GameLogSummary {
  day: number;
  homeId: string;
  awayId: string;
  homeScore: number;
  awayScore: number;
  attendance: number;
  highlights: string[];
  isPostseason?: boolean;
  seriesLabel?: string;
  inningScores?: { away: number[]; home: number[] };
  topPerformer?: string;
  homeHits?: number;
  awayHits?: number;
  homeErrors?: number;
  awayErrors?: number;
  homeStarter?: string;
  awayStarter?: string;
  winningPitcher?: string;
  losingPitcher?: string;
  savePitcher?: string;
  isDerby?: boolean;
  tacticUsed?: LiveMatchTactic;
  playByPlay?: MatchPlayEvent[];
}

export interface MediaArticle {
  id: string;
  day: number;
  year: number;
  category: 'streak' | 'transfer' | 'business' | 'board' | 'champ';
  headline: string;
  sentiment: 'pos' | 'neg' | 'neutral';
}

export interface PostseasonSeries {
  round: 'WC' | 'SEMI' | 'PO' | 'KS';
  label: string;
  higherSeedId: string;
  lowerSeedId: string;
  higherWins: number;
  lowerWins: number;
  targetWins: number;
  winnerId: string | null;
  games: { homeId: string; awayId: string; homeScore: number; awayScore: number }[];
}

export interface SeasonArchive {
  year: number;
  championId: string;
  championName: string;
  runnerUpId: string;
  runnerUpName: string;
  mvpName: string;
  mvpTeam: string;
  mvpLine: string;
  rookieName: string;
  rookieTeam: string;
  standings: { teamId: string; name: string; wins: number; losses: number; draws: number; gb: number; fanLoyalty: number }[];
  leagueAvg: number;
  leagueEra: number;
  leagueHr: number;
  summary: string;
  awards?: {
    battingTitle?: string;
    hrLeader?: string;
    rbiLeader?: string;
    winsLeader?: string;
    eraLeader?: string;
    savesLeader?: string;
  };
  goldenGloves?: { position: string; playerName: string; teamName: string; line: string }[];
}

export interface OfferPool {
  namingOffers: NamingSponsor[];
  stadiumOffers: StadiumNamingDeal[];
  subOffers: SubSponsorDeal[];
}

export type GamePhase = 'founding' | 'regular' | 'postseason' | 'offseason';
export type OffseasonStep = 'summary' | 'sponsors' | 'draft' | 'fa' | 'ready';

export interface ManagerRequest {
  id: string;
  year: number;
  position: Position;
  targetOvr: number;
  deadlineDay: number;
  message: string;
  status: 'active' | 'fulfilled' | 'missed';
}

export interface CoachPoachOffer {
  id: string;
  day: number;
  coachId: string;
  coachName: string;
  coachRole: CoachRole;
  fromTeamId: string;
  offerSalary: number;
  buyoutCompensation: number;
  note: string;
}

export interface PlayerDemand {
  id: string;
  day: number;
  playerId: string;
  reasonType: 'playingTime' | 'contender' | 'morale';
  message: string;
}

export interface CoachRenewalDemand {
  id: string;
  year: number;
  coachId: string;
  coachName: string;
  coachRole: CoachRole;
  coachRating: number;
  currentSalary: number;
  requestedSalary: number;
  signingBonus: number;
  addYears: number;
  reason: 'champion' | 'tenure' | 'contractEnd';
  message: string;
}

export interface ContractRenegotiationDemand {
  id: string;
  year: number;
  playerId: string;
  playerName: string;
  position: Position;
  age: number;
  overall: number;
  ovrGrowth: number;
  currentSalary: number;
  remainingYears: number;
  requestedSalary: number;
  signingBonus: number;
  newContractYears: number;
  reason: 'breakout' | 'eliteStats' | 'award';
  reasonSummary: string;
}

export interface RetiredCoachOffer {
  id: string;
  playerId: string;
  playerName: string;
  year: number;
  careerLine: string;
  coach: Coach;
}

export interface DraftPickAsset {
  id: string; // e.g. "pick-2026-r1-team-user"
  year: number;
  round: 1 | 2 | 3;
  originalTeamId: string;
  ownerTeamId: string;
}

export interface GmCareerStint {
  teamId: string;
  teamName: string;
  startYear: number;
  endYear: number;
  seasons: number;
  championships: number;
}

export interface GameState {
  version: number;
  year: number;
  day: number;
  phase: GamePhase;
  offseasonStep: OffseasonStep;
  userTeamId: string;
  teams: Team[];
  players: Player[];
  schedule: ScheduledGame[];
  recentLogs: GameLogSummary[]; // keep capped for mobile performance
  postseason: PostseasonSeries[];
  archives: SeasonArchive[];
  draftPool: Player[];
  draftRound: number;
  draftPicksMade: number;
  draftOrder?: string[]; // teamId[] ordered by reverse-standings lottery balls
  draftLotteryBalls?: { teamId: string; balls: number }[];
  nextSuperstarYear?: number; // 다음 세대급 슈퍼스타 등장 예정 시즌
  draftPicks?: DraftPickAsset[];
  faPool: Player[];
  foreignPool: Player[];
  coachPool: Coach[];
  offers: OfferPool;
  notifications: { id: string; day: number; text: string; type: 'info' | 'good' | 'warn' }[];
  salaryCap: number; // 억 원 (e.g., 140억)
  leagueAvgHistory: { year: number; avg: number; era: number; hrPerGame: number }[];
  retiredLegends: { name: string; teamName: string; year: number; line: string }[];
  tradeDeadlinePassed: boolean;
  incomingOffers?: TradeOffer[];
  managerRequest?: ManagerRequest | null;
  coachPoachOffers?: CoachPoachOffer[];
  coachDemands?: CoachRenewalDemand[];
  contractDemands?: ContractRenegotiationDemand[];
  retiredCoachOffers?: RetiredCoachOffer[];
  playerDemands?: PlayerDemand[];
  starSigningsThisYear?: number;
  starBuzzBoost?: number; // temporary fan/attendance boost from signing star players
  fired?: boolean; // 자본잠식/실적 부진으로 단장 해고
  firedReason?: string;
  mediaFeed?: MediaArticle[];
  options?: GameOptions;
  regionalPickUsed?: boolean; // 올해 연고지 1차 지명 완료 여부
  postingRequests?: PostingRequest[];
  postedPlayers?: PostedOverseasPlayer[];
  overseasReturnOffers?: OverseasReturnOffer[];
  hofCandidates?: HofCandidate[];
  faCompOffers?: FaCompOffer[];
  allTimeRecords?: LeagueAllTimeRecords;
  offseasonMonthsDone?: number; // 스토브리그 월간 진행 횟수 (0 -> 1 -> 2)
  gmCareer?: { currentStartYear: number; stints: GmCareerStint[] };
  intlAmateurPool?: Player[];
  intlScoutYear?: number;
  intlSignedYear?: number;
  vipOverseasAuction?: VipOverseasAuction | null;
  onboardingDone?: boolean;
  quickstartDismissed?: boolean;
  quickstartSteps?: { roster?: boolean; liveMatch?: boolean; manage?: boolean };
  seasonQuests?: SeasonQuest[];
  maxWinStreakThisYear?: number;
  profitStreak?: number;
  intlAmateursSignedTotal?: number;
  apSupportUsedYear?: number;
  hardcoreTitles?: number;
  unlockedPerks?: UnlockId[];
}
