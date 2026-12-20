import { RegionInfo, NamingSponsor, StadiumNamingDeal, SubSponsorDeal } from '../types/game';

export const REGIONS: RegionInfo[] = [
  {
    id: 'seoul',
    name: '서울특별시',
    shortName: '서울',
    market: 'large',
    marketScore: 1.65,
    rainChance: 0.05,
    x: 118,
    y: 96,
    rivals: ['incheon', 'suwon', 'goyang'],
    defaultStadium: '한강 야구장',
    description: '국내 최대 시장. 관중·스폰서 유치 최상, 우승 압박도 높음.',
  },
  {
    id: 'incheon',
    name: '인천광역시',
    shortName: '인천',
    market: 'large',
    marketScore: 1.38,
    rainChance: 0.05,
    x: 82,
    y: 102,
    rivals: ['seoul', 'suwon'],
    defaultStadium: '송도 베이 파크',
    description: '수도권 서부 핵심 거점. 서울과의 경인 더비가 흥행.',
  },
  {
    id: 'suwon',
    name: '수원·경기남부',
    shortName: '수원',
    market: 'large',
    marketScore: 1.34,
    rainChance: 0.05,
    x: 122,
    y: 126,
    rivals: ['seoul', 'incheon'],
    defaultStadium: '화성 캐슬 파크',
    description: '풍부한 배후 인구와 젊은 팬층이 강점인 수도권 구단.',
  },
  {
    id: 'goyang',
    name: '고양·경기북부',
    shortName: '고양',
    market: 'large',
    marketScore: 1.28,
    rainChance: 0.05,
    x: 102,
    y: 78,
    rivals: ['seoul'],
    defaultStadium: '킨텍스 필드',
    description: '서울 인접 신흥 대형 시장. 성장 잠재력이 뛰어남.',
  },
  {
    id: 'chuncheon',
    name: '춘천·강원',
    shortName: '강원',
    market: 'small',
    marketScore: 0.96,
    rainChance: 0.06,
    x: 184,
    y: 86,
    rivals: ['seoul'],
    defaultStadium: '호반 볼파크',
    description: '도전적 소형 시장. 지역 밀착 성공 시 높은 팬 충성도.',
  },
  {
    id: 'cheongju',
    name: '청주·충북',
    shortName: '청주',
    market: 'small',
    marketScore: 0.98,
    rainChance: 0.05,
    x: 148,
    y: 170,
    rivals: ['daejeon'],
    defaultStadium: '무심천 구장',
    description: '충청권 라이벌 구도를 품은 알짜 도전 지역.',
  },
  {
    id: 'daejeon',
    name: '대전광역시',
    shortName: '대전',
    market: 'medium',
    marketScore: 1.16,
    rainChance: 0.05,
    x: 128,
    y: 196,
    rivals: ['cheongju', 'gwangju'],
    defaultStadium: '갑천 베이스볼 파크',
    description: '전국 접근성이 좋은 중부 핵심 중형 시장.',
  },
  {
    id: 'daegu',
    name: '대구광역시',
    shortName: '대구',
    market: 'medium',
    marketScore: 1.22,
    rainChance: 0.04,
    x: 204,
    y: 222,
    rivals: ['busan', 'ulsan'],
    defaultStadium: '팔공 야구장',
    description: '열정적 야구 도시. 맑은 날씨가 많아 우천 취소 적음.',
  },
  {
    id: 'jeonju',
    name: '전주·전북',
    shortName: '전주',
    market: 'small',
    marketScore: 1.00,
    rainChance: 0.06,
    x: 108,
    y: 244,
    rivals: ['gwangju'],
    defaultStadium: '한옥 베이스볼 필드',
    description: '전통적 스포츠 열기. 호남 더비 흥행 가능.',
  },
  {
    id: 'gwangju',
    name: '광주광역시',
    shortName: '광주',
    market: 'medium',
    marketScore: 1.18,
    rainChance: 0.06,
    x: 92,
    y: 284,
    rivals: ['jeonju', 'daejeon'],
    defaultStadium: '무등 야구장',
    description: '강력한 홈 팬 충성도와 전통을 지닌 남부 야구 도시.',
  },
  {
    id: 'ulsan',
    name: '울산광역시',
    shortName: '울산',
    market: 'medium',
    marketScore: 1.14,
    rainChance: 0.05,
    x: 242,
    y: 242,
    rivals: ['busan', 'daegu'],
    defaultStadium: '태화강 파크',
    description: '산업 기반이 탄탄해 대기업 스폰서 매칭에 유리.',
  },
  {
    id: 'busan',
    name: '부산광역시',
    shortName: '부산',
    market: 'large',
    marketScore: 1.38,
    rainChance: 0.06,
    x: 228,
    y: 278,
    rivals: ['daegu', 'ulsan', 'changwon'],
    defaultStadium: '해운대 베이 구장',
    description: '대한민국 최고 수준의 야구 열기. 관중 동원력 최상급.',
  },
  {
    id: 'changwon',
    name: '창원·경남',
    shortName: '창원',
    market: 'medium',
    marketScore: 1.10,
    rainChance: 0.05,
    x: 194,
    y: 278,
    rivals: ['busan'],
    defaultStadium: '마산만 야구장',
    description: '부산과의 낙동강 더비가 매력적인 경남 거점.',
  },
  {
    id: 'jeju',
    name: '제주특별자치도',
    shortName: '제주',
    market: 'small',
    marketScore: 0.94,
    rainChance: 0.09,
    x: 92,
    y: 374,
    rivals: ['busan', 'gwangju'],
    defaultStadium: '한라 윈드 파크',
    description: '관광 특화 구장·돔 건설 시 폭발적 수익 잠재력. 비 변수 큼.',
  },
];

export const AI_TEAM_PRESETS = [
  { regionId: 'seoul', sponsor: '한빛전자', baseName: '나이츠', shortName: '한빛', primary: '#2563eb', secondary: '#93c5fd', emblem: '🛡️', tier: 4 as const },
  { regionId: 'busan', sponsor: '동해물산', baseName: '마린스', shortName: '동해', primary: '#0284c7', secondary: '#bae6fd', emblem: '⚓', tier: 4 as const },
  { regionId: 'incheon', sponsor: '넥스트그룹', baseName: '웨이브스', shortName: '넥스', primary: '#e11d48', secondary: '#fda4af', emblem: '🌊', tier: 3 as const },
  { regionId: 'daegu', sponsor: '태양철강', baseName: '라이온즈', shortName: '태양', primary: '#1d4ed8', secondary: '#bfdbfe', emblem: '🦁', tier: 4 as const },
  { regionId: 'gwangju', sponsor: '미래자동차', baseName: '타이거즈', shortName: '미래', primary: '#dc2626', secondary: '#fecaca', emblem: '🐯', tier: 4 as const },
  { regionId: 'daejeon', sponsor: '대륙화학', baseName: '이글스', shortName: '대륙', primary: '#ea580c', secondary: '#fed7aa', emblem: '🦅', tier: 3 as const },
  { regionId: 'suwon', sponsor: '케이텔레콤', baseName: '위저즈', shortName: '케이', primary: '#334155', secondary: '#cbd5e1', emblem: '⚡', tier: 3 as const },
  { regionId: 'changwon', sponsor: '청룡소프트', baseName: '다이노스', shortName: '청룡', primary: '#0d9488', secondary: '#99f6e4', emblem: '🦖', tier: 3 as const },
  { regionId: 'ulsan', sponsor: '한국중공업', baseName: '워리어스', shortName: '중공', primary: '#4f46e5', secondary: '#c7d2fe', emblem: '⚔️', tier: 3 as const },
  { regionId: 'jeju', sponsor: '탐라리조트', baseName: '스톰즈', shortName: '탐라', primary: '#f59e0b', secondary: '#fde68a', emblem: '🌋', tier: 2 as const },
];

export const MASCOT_OPTIONS = [
  { name: '드래곤즈', emblem: '🐉' },
  { name: '베어스', emblem: '🐻' },
  { name: '팰컨스', emblem: '🦅' },
  { name: '타이거즈', emblem: '🐯' },
  { name: '마린스', emblem: '⚓' },
  { name: '폭스', emblem: '🦊' },
  { name: '울브스', emblem: '🐺' },
  { name: '스톰즈', emblem: '⛈️' },
  { name: '스타즈', emblem: '⭐' },
  { name: '파이오니어스', emblem: '🚀' },
];

export const COLOR_PRESETS = [
  { name: '로얄 블루', primary: '#2563eb', secondary: '#93c5fd' },
  { name: '크림슨 레드', primary: '#dc2626', secondary: '#fca5a5' },
  { name: '에메랄드 그린', primary: '#059669', secondary: '#6ee7b7' },
  { name: '오렌지 앰버', primary: '#ea580c', secondary: '#fdba74' },
  { name: '네이비 골드', primary: '#1e3a8a', secondary: '#facc15' },
  { name: '퍼플 바이올렛', primary: '#7c3aed', secondary: '#c4b5fd' },
  { name: '틸 민트', primary: '#0d9488', secondary: '#5eead4' },
  { name: '다크 슬레이트', primary: '#334155', secondary: '#cbd5e1' },
];

export const KOR_LAST_NAMES = [
  '김', '이', '박', '최', '정', '강', '조', '윤', '장', '임',
  '한', '오', '서', '신', '권', '황', '안', '송', '전', '홍',
  '유', '고', '문', '양', '손', '배', '백', '허', '남', '심',
  '노', '하', '곽', '성', '차', '주', '우', '구', '민', '진',
];

export const KOR_FIRST_NAMES = [
  '민수', '지훈', '도현', '현우', '서준', '승우', '태양', '동현', '재원', '성민',
  '준호', '영민', '우진', '시우', '하준', '예준', '건우', '주원', '지호', '민재',
  '찬영', '현준', '수호', '기범', '재민', '원석', '진우', '성훈', '태희', '윤성',
  '정우', '강민', '대현', '상훈', '종현', '병헌', '승호', '은성', '호영', '규민',
  '유빈', '세준', '도윤', '석원', '해성', '태민', '재훈', '용진', '경민', '준혁',
];

export const FOREIGN_FIRST_NAMES = [
  '마커스', '다니엘', '루카스', '에릭', '호세', '카를로스', '브랜든', '케빈', '타일러', '라이언',
  '미겔', '알렉스', '조쉬', '네이선', '로건', '마이크', '크리스', '앤드류', '딜런', '샘',
];

export const FOREIGN_LAST_NAMES = [
  '밀러', '로페즈', '산체스', '데이비스', '윌슨', '토레스', '고메즈', '바스케스', '테일러', '브라운',
  '존슨', '화이트', '해리스', '클라크', '마르티네스', '크루즈', '로드리게스', '스미스', '터너', '킹',
];

export const NATIONALITIES = ['미국', '도미니카', '베네수엘라', '쿠바', '푸에르토리코', '캐나다'];

export const NAMING_SPONSOR_POOL: Omit<NamingSponsor, 'id' | 'yearsLeft' | 'pressure'>[] = [
  { name: '지자체 시민구단', tier: 1, industry: '공공/시민', annualSupport: 22, bonusTarget: 'none', bonusAmount: 0 },
  { name: '새벽바이오', tier: 2, industry: '바이오', annualSupport: 40, bonusTarget: 'fiveHundred', bonusAmount: 10 },
  { name: '동네푸드', tier: 2, industry: '식품', annualSupport: 38, bonusTarget: 'fiveHundred', bonusAmount: 12 },
  { name: '청송건설', tier: 2, industry: '건설', annualSupport: 42, bonusTarget: 'postseason', bonusAmount: 15 },
  { name: '넥스트뱅크', tier: 3, industry: '금융', annualSupport: 62, bonusTarget: 'postseason', bonusAmount: 20 },
  { name: '오빗모바일', tier: 3, industry: 'IT/플랫폼', annualSupport: 65, bonusTarget: 'postseason', bonusAmount: 22 },
  { name: '하이원 에너지', tier: 3, industry: '에너지', annualSupport: 60, bonusTarget: 'fiveHundred', bonusAmount: 18 },
  { name: '글로벌 반도체', tier: 4, industry: '전자/반도체', annualSupport: 92, bonusTarget: 'champion', bonusAmount: 35 },
  { name: '코리아그룹', tier: 4, industry: '종합재벌', annualSupport: 98, bonusTarget: 'champion', bonusAmount: 40 },
  { name: '대한모빌리티', tier: 4, industry: '자동차', annualSupport: 88, bonusTarget: 'postseason', bonusAmount: 30 },
];

export const STADIUM_BRAND_POOL: { name: string; suffix: string }[] = [
  { name: '넥스트뱅크', suffix: '파크' },
  { name: '오빗', suffix: '스타디움' },
  { name: '코어생명', suffix: '필드' },
  { name: '블루웨이브', suffix: '아레나' },
  { name: '해피카드', suffix: '라이프파크' },
  { name: '메가쇼핑', suffix: '돔' },
  { name: '솔라에너지', suffix: '파크' },
  { name: '그린바이오', suffix: '볼파크' },
];

export const SUB_SPONSOR_BRANDS = [
  '퍼스트커피', '스피드택배', '비타맥스', '클린에어', '골드보험',
  '하이클래스', '네오게임즈', '오션트래블', '닥터케어', '스마트페이',
  '로열버거', '파워음료', '썬스포츠', '시티호텔', '올인원마트',
];

export function createDefaultStadiumDeal(base: string, level: number, dome: boolean): StadiumNamingDeal {
  return {
    id: `std-${Math.random().toString(36).slice(2, 8)}`,
    sponsorName: base,
    stadiumFullName: dome ? `${base} 돔` : `${base} 파크`,
    annualFee: Math.round((8 + level * 4 + (dome ? 12 : 0)) * 10) / 10,
    yearsLeft: 3,
    contractType: 'fixed',
  };
}

export function createDefaultSubSponsor(slot: SubSponsorDeal['slot'], brand: string, fee: number): SubSponsorDeal {
  return {
    id: `sub-${slot}-${Math.random().toString(36).slice(2, 8)}`,
    slot,
    sponsorName: brand,
    annualFee: fee,
    bonusCondition: 'none',
    bonusAmount: 0,
    yearsLeft: 2,
  };
}
