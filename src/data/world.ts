import { RegionInfo, NamingSponsor, StadiumNamingDeal, SubSponsorDeal } from '../types/game';

export const REGIONS: RegionInfo[] = [
  // 수도권
  { id: 'seoul', name: '서울특별시', shortName: '서울', province: '수도권', market: 'large', marketScore: 1.65, rainChance: 0.05, x: 118, y: 92, rivals: ['incheon', 'suwon', 'goyang', 'seongnam'], defaultStadium: '잠실 야구장', description: '국내 최대 시장. 관중·스폰서 유치 최상, 우승 압박도 높음.' },
  { id: 'incheon', name: '인천광역시', shortName: '인천', province: '수도권', market: 'large', marketScore: 1.38, rainChance: 0.05, x: 80, y: 98, rivals: ['seoul', 'suwon', 'bucheon'], defaultStadium: '문학 베이 파크', description: '수도권 서부 핵심 거점. 서울과의 경인 더비가 흥행.' },
  { id: 'suwon', name: '수원시', shortName: '수원', province: '수도권', market: 'large', marketScore: 1.34, rainChance: 0.05, x: 120, y: 126, rivals: ['seoul', 'incheon', 'yongin'], defaultStadium: '수원 캐슬 파크', description: '풍부한 배후 인구와 젊은 팬층이 강점인 수도권 구단.' },
  { id: 'goyang', name: '고양시', shortName: '고양', province: '수도권', market: 'large', marketScore: 1.26, rainChance: 0.05, x: 98, y: 74, rivals: ['seoul'], defaultStadium: '킨텍스 필드', description: '서울 인접 신흥 대형 시장. 성장 잠재력이 뛰어남.' },
  { id: 'seongnam', name: '성남시', shortName: '성남', province: '수도권', market: 'large', marketScore: 1.28, rainChance: 0.05, x: 138, y: 108, rivals: ['seoul', 'suwon'], defaultStadium: '탄천 스타디움', description: 'IT 벨트 배후의 고소득 팬층을 보유한 수도권 도시.' },
  { id: 'yongin', name: '용인시', shortName: '용인', province: '수도권', market: 'medium', marketScore: 1.20, rainChance: 0.05, x: 140, y: 136, rivals: ['suwon'], defaultStadium: '에버 파크', description: '경기 남부 신흥 대도시. 가족 단위 관중 동원력 우수.' },
  { id: 'bucheon', name: '부천시', shortName: '부천', province: '수도권', market: 'medium', marketScore: 1.18, rainChance: 0.05, x: 96, y: 110, rivals: ['incheon', 'seoul'], defaultStadium: '부천 시티 필드', description: '서울과 인천 사이 밀집 주거 벨트 구단.' },
  // 강원
  { id: 'chuncheon', name: '춘천시', shortName: '춘천', province: '강원', market: 'small', marketScore: 0.96, rainChance: 0.06, x: 164, y: 80, rivals: ['wonju'], defaultStadium: '호반 볼파크', description: '도전적 소형 시장. 강원권 밀착 시 높은 충성도.' },
  { id: 'gangneung', name: '강릉시', shortName: '강릉', province: '강원', market: 'small', marketScore: 0.95, rainChance: 0.06, x: 224, y: 92, rivals: ['chuncheon'], defaultStadium: '동해안 오션 파크', description: '영동권 야구 거점. 여름 관광 시즌 관중 상승.' },
  { id: 'wonju', name: '원주시', shortName: '원주', province: '강원', market: 'small', marketScore: 0.99, rainChance: 0.05, x: 174, y: 120, rivals: ['chuncheon', 'cheongju'], defaultStadium: '치악산 필드', description: '강원 최대 인구 도시. 수도권 접근성이 좋음.' },
  // 충청
  { id: 'daejeon', name: '대전광역시', shortName: '대전', province: '충청', market: 'medium', marketScore: 1.18, rainChance: 0.05, x: 130, y: 196, rivals: ['cheongju', 'sejong', 'cheonan'], defaultStadium: '한밭 이글스 파크', description: '중부권 핵심 야구 도시. 충청 팬덤의 중심.' },
  { id: 'cheongju', name: '청주시', shortName: '청주', province: '충청', market: 'small', marketScore: 1.00, rainChance: 0.05, x: 152, y: 166, rivals: ['daejeon'], defaultStadium: '무심천 구장', description: '충북 거점 도시. 대전과의 충청 더비가 매력적.' },
  { id: 'cheonan', name: '천안시', shortName: '천안', province: '충청', market: 'medium', marketScore: 1.10, rainChance: 0.05, x: 112, y: 160, rivals: ['suwon', 'daejeon'], defaultStadium: '아산만 볼파크', description: '수도권과 충청을 잇는 급성장 산업·교육 도시.' },
  { id: 'sejong', name: '세종특별자치시', shortName: '세종', province: '충청', market: 'small', marketScore: 1.02, rainChance: 0.05, x: 116, y: 184, rivals: ['daejeon'], defaultStadium: '금강 행정 구장', description: '젊은 인구 비중이 높아 성장 가능성이 큰 도시.' },
  // 영남
  { id: 'busan', name: '부산광역시', shortName: '부산', province: '영남', market: 'large', marketScore: 1.40, rainChance: 0.06, x: 228, y: 280, rivals: ['daegu', 'changwon', 'ulsan'], defaultStadium: '사직 자이언츠 파크', description: '대한민국 최고 수준의 야구 열기. 관중 동원력 최상급.' },
  { id: 'daegu', name: '대구광역시', shortName: '대구', province: '영남', market: 'medium', marketScore: 1.24, rainChance: 0.04, x: 202, y: 222, rivals: ['busan', 'pohang', 'ulsan'], defaultStadium: '라이온즈 파크', description: '열정적 야구 도시. 맑은 날씨가 많아 우천 취소 적음.' },
  { id: 'ulsan', name: '울산광역시', shortName: '울산', province: '영남', market: 'medium', marketScore: 1.15, rainChance: 0.05, x: 244, y: 244, rivals: ['busan', 'daegu', 'pohang'], defaultStadium: '문수 야구장', description: '산업 기반이 탄탄해 대기업 스폰서 매칭에 유리.' },
  { id: 'changwon', name: '창원시', shortName: '창원', province: '영남', market: 'medium', marketScore: 1.12, rainChance: 0.05, x: 194, y: 280, rivals: ['busan', 'gimhae'], defaultStadium: '창원 NC 파크', description: '부산과의 낙동강 더비가 치열한 경남 야구 거점.' },
  { id: 'pohang', name: '포항시', shortName: '포항', province: '영남', market: 'small', marketScore: 1.01, rainChance: 0.04, x: 244, y: 200, rivals: ['daegu', 'ulsan'], defaultStadium: '영일만 구장', description: '철강·해양 도시. 대구와의 경북 더비 흥행 가능.' },
  { id: 'gimhae', name: '김해시', shortName: '김해', province: '영남', market: 'small', marketScore: 1.03, rainChance: 0.05, x: 210, y: 274, rivals: ['busan', 'changwon'], defaultStadium: '가야 볼파크', description: '부산·창원 인접 신흥 도시. 영남 삼각 더비.' },
  // 호남
  { id: 'gwangju', name: '광주광역시', shortName: '광주', province: '호남', market: 'medium', marketScore: 1.20, rainChance: 0.06, x: 90, y: 284, rivals: ['jeonju', 'yeosu', 'mokpo'], defaultStadium: '챔피언스 필드', description: '강력한 홈 팬 충성도와 전통을 지닌 호남 야구의 심장.' },
  { id: 'jeonju', name: '전주시', shortName: '전주', province: '호남', market: 'small', marketScore: 1.02, rainChance: 0.06, x: 108, y: 242, rivals: ['gwangju'], defaultStadium: '한옥 베이스볼 파크', description: '전통적 스포츠 열기. 호남 더비 흥행 가능.' },
  { id: 'yeosu', name: '여수시', shortName: '여수', province: '호남', market: 'small', marketScore: 0.97, rainChance: 0.07, x: 136, y: 308, rivals: ['gwangju', 'changwon'], defaultStadium: '여수 밤바다 파크', description: '관광·해양 산업 기반의 남해안 낭만 구단.' },
  { id: 'mokpo', name: '목포시', shortName: '목포', province: '호남', market: 'small', marketScore: 0.94, rainChance: 0.07, x: 64, y: 312, rivals: ['gwangju'], defaultStadium: '유달산 야구장', description: '서남권 야구 명문 지역. 로컬 선수 시너지 탁월.' },
  // 제주
  { id: 'jeju', name: '제주특별자치도', shortName: '제주', province: '제주', market: 'small', marketScore: 0.95, rainChance: 0.09, x: 92, y: 374, rivals: ['busan', 'gwangju'], defaultStadium: '한라 윈드 파크', description: '관광 특화·돔구장 건설 시 폭발적 잠재력. 비 변수 큼.' },
];

export function shortenSponsor3(name: string): string {
  const clean = name.replace(/\s+/g, '');
  if (clean.includes('시민')) return '시민';
  if (clean.includes('오빗')) return '오빗';
  if (clean.includes('넥스트')) return '넥스트';
  if (clean.includes('태양')) return '태양';
  if (clean.includes('코리아')) return '코리아';
  if (clean.includes('글로벌')) return '글로벌';
  if (clean.includes('새벽')) return '새벽';
  return clean.slice(0, 3);
}

export function formatTeamFullName(regionShort: string, sponsorName: string, baseName: string): string {
  const sp = shortenSponsor3(sponsorName);
  return `${regionShort} ${sp} ${baseName}`.trim();
}

export const AI_TEAM_PRESETS = [
  { regionId: 'seoul', sponsor: 'LG', baseName: '트윈스', shortName: 'LG', primary: '#c30452', secondary: '#1f2937', emblem: '👯', tier: 4 as const, jerseyStyle: 'pinstripe' as const },
  { regionId: 'seoul', sponsor: '두산', baseName: '베어스', shortName: '두산', primary: '#131230', secondary: '#ed1c24', emblem: '🐻', tier: 4 as const, jerseyStyle: 'classic' as const },
  { regionId: 'seoul', sponsor: '키움', baseName: '히어로즈', shortName: '키움', primary: '#570514', secondary: '#d4af37', emblem: '🦸', tier: 3 as const, jerseyStyle: 'vneck' as const },
  { regionId: 'incheon', sponsor: 'SSG', baseName: '랜더스', shortName: 'SSG', primary: '#ce0e2d', secondary: '#fbbf24', emblem: '🛸', tier: 4 as const, jerseyStyle: 'raglan' as const },
  { regionId: 'suwon', sponsor: 'KT', baseName: '위즈', shortName: 'KT', primary: '#111827', secondary: '#ef4444', emblem: '🧙', tier: 3 as const, jerseyStyle: 'classic' as const },
  { regionId: 'daejeon', sponsor: '한화', baseName: '이글스', shortName: '한화', primary: '#f37321', secondary: '#1e293b', emblem: '🦅', tier: 3 as const, jerseyStyle: 'raglan' as const },
  { regionId: 'daegu', sponsor: '삼성', baseName: '라이온즈', shortName: '삼성', primary: '#074ca1', secondary: '#cbd5e1', emblem: '🦁', tier: 4 as const, jerseyStyle: 'classic' as const },
  { regionId: 'gwangju', sponsor: 'KIA', baseName: '타이거즈', shortName: 'KIA', primary: '#ea0029', secondary: '#1e293b', emblem: '🐯', tier: 4 as const, jerseyStyle: 'vneck' as const },
  { regionId: 'busan', sponsor: '롯데', baseName: '자이언츠', shortName: '롯데', primary: '#041e42', secondary: '#d00f31', emblem: '⚓', tier: 4 as const, jerseyStyle: 'pinstripe' as const },
  { regionId: 'changwon', sponsor: 'NC', baseName: '다이노스', shortName: 'NC', primary: '#315288', secondary: '#c7a063', emblem: '🦖', tier: 3 as const, jerseyStyle: 'classic' as const },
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
