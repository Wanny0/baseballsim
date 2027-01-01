import { RegionInfo, NamingSponsor, StadiumNamingDeal, SubSponsorDeal } from '../types/game';

export const REGIONS: RegionInfo[] = [
  // 수도권 (7곳: 광역 2 + 특례/일반 5)
  { id: 'seoul', name: '서울특별시', shortName: '서울', province: '수도권', market: 'large', marketScore: 1.65, rainChance: 0.05, x: 108, y: 92, rivals: ['incheon', 'suwon', 'goyang', 'seongnam'], defaultStadium: '잠실 야구장', description: '국내 최대 시장. 관중·스폰서 유치 최상, 우승 압박도 높음.', baseballInterest: 1.16, fanBaseLoyalty: 50, fanVolatility: 1.35, fanCultureLabel: '수도권 흥행형' },
  { id: 'incheon', name: '인천광역시', shortName: '인천', province: '수도권', market: 'large', marketScore: 1.38, rainChance: 0.05, x: 76, y: 98, rivals: ['seoul', 'suwon', 'hwaseong'], defaultStadium: '문학 베이 파크', description: '수도권 서부 핵심 거점. 서울과의 경인 더비가 흥행.', baseballInterest: 1.12, fanBaseLoyalty: 56, fanVolatility: 1.18, fanCultureLabel: '경인 열기형' },
  { id: 'suwon', name: '수원특례시', shortName: '수원', province: '수도권', market: 'large', marketScore: 1.34, rainChance: 0.05, x: 110, y: 120, rivals: ['seoul', 'incheon', 'yongin', 'hwaseong'], defaultStadium: '수원 캐슬 파크', description: '풍부한 배후 인구와 젊은 팬층이 강점인 수도권 구단.', baseballInterest: 1.04, fanBaseLoyalty: 48, fanVolatility: 1.26, fanCultureLabel: '신흥 가족형' },
  { id: 'yongin', name: '용인특례시', shortName: '용인', province: '수도권', market: 'medium', marketScore: 1.22, rainChance: 0.05, x: 128, y: 126, rivals: ['suwon', 'seongnam'], defaultStadium: '에버 파크', description: '경기 남부 100만 특례시. 가족 단위 관중 동원력 우수.', baseballInterest: 0.94, fanBaseLoyalty: 42, fanVolatility: 1.36, fanCultureLabel: '신흥 가족형' },
  { id: 'goyang', name: '고양특례시', shortName: '고양', province: '수도권', market: 'large', marketScore: 1.26, rainChance: 0.05, x: 96, y: 74, rivals: ['seoul'], defaultStadium: '킨텍스 필드', description: '서울 인접 100만 특례시. 성장 잠재력이 뛰어남.', baseballInterest: 0.98, fanBaseLoyalty: 44, fanVolatility: 1.42, fanCultureLabel: '수도권 신흥형' },
  { id: 'hwaseong', name: '화성특례시', shortName: '화성', province: '수도권', market: 'large', marketScore: 1.25, rainChance: 0.05, x: 96, y: 132, rivals: ['suwon', 'incheon'], defaultStadium: '동탄 넥스트 파크', description: '급성장 중인 100만 특례시. 젊은 직장인·가족 팬층 탄탄.', baseballInterest: 0.96, fanBaseLoyalty: 43, fanVolatility: 1.34, fanCultureLabel: '신흥 가족형' },
  { id: 'seongnam', name: '성남시', shortName: '성남', province: '수도권', market: 'large', marketScore: 1.28, rainChance: 0.05, x: 126, y: 104, rivals: ['seoul', 'suwon', 'yongin'], defaultStadium: '탄천 스타디움', description: 'IT 벨트 배후의 고소득 팬층을 보유한 수도권 도시.', baseballInterest: 1.05, fanBaseLoyalty: 46, fanVolatility: 1.22, fanCultureLabel: 'IT 수도권형' },
  // 강원 (2곳)
  { id: 'wonju', name: '원주시', shortName: '원주', province: '강원', market: 'small', marketScore: 1.00, rainChance: 0.05, x: 166, y: 114, rivals: ['chuncheon', 'cheongju'], defaultStadium: '치악산 필드', description: '강원 최대 인구 도시. 수도권 접근성이 좋음.', baseballInterest: 0.86, fanBaseLoyalty: 52, fanVolatility: 0.96, fanCultureLabel: '지역 밀착형' },
  { id: 'chuncheon', name: '춘천시', shortName: '춘천', province: '강원', market: 'small', marketScore: 0.96, rainChance: 0.06, x: 152, y: 74, rivals: ['wonju'], defaultStadium: '호반 볼파크', description: '도전적 소형 시장. 강원권 밀착 시 높은 충성도.', baseballInterest: 0.82, fanBaseLoyalty: 54, fanVolatility: 0.92, fanCultureLabel: '강원 소수정예형' },
  // 충북 (1곳) & 충남 (4곳)
  { id: 'daejeon', name: '대전광역시', shortName: '대전', province: '충남', market: 'medium', marketScore: 1.20, rainChance: 0.05, x: 132, y: 198, rivals: ['cheongju', 'sejong', 'cheonan'], defaultStadium: '한밭 베이스볼 파크', description: '중부권 핵심 야구 도시. 충청 팬덤의 중심.', baseballInterest: 1.18, fanBaseLoyalty: 70, fanVolatility: 0.78, fanCultureLabel: '보살 충성형' },
  { id: 'sejong', name: '세종특별자치시', shortName: '세종', province: '충남', market: 'small', marketScore: 1.04, rainChance: 0.05, x: 120, y: 184, rivals: ['daejeon', 'cheongju'], defaultStadium: '금강 행정 구장', description: '젊은 인구 비중이 높아 성장 가능성이 큰 도시.', baseballInterest: 0.90, fanBaseLoyalty: 44, fanVolatility: 1.20, fanCultureLabel: '신도시 성장형' },
  { id: 'cheongju', name: '청주시', shortName: '청주', province: '충북', market: 'medium', marketScore: 1.06, rainChance: 0.05, x: 142, y: 168, rivals: ['daejeon', 'sejong'], defaultStadium: '무심천 구장', description: '충북 거점 85만 도시. 대전과의 충청 더비가 매력적.', baseballInterest: 1.02, fanBaseLoyalty: 62, fanVolatility: 0.88, fanCultureLabel: '충청 충성형' },
  { id: 'cheonan', name: '천안시', shortName: '천안', province: '충남', market: 'medium', marketScore: 1.12, rainChance: 0.05, x: 112, y: 158, rivals: ['asan', 'suwon', 'daejeon'], defaultStadium: '천안삼거리 파크', description: '수도권과 충청을 잇는 급성장 산업·교육 도시.', baseballInterest: 0.98, fanBaseLoyalty: 54, fanVolatility: 1.06, fanCultureLabel: '산업 거점형' },
  { id: 'asan', name: '아산시', shortName: '아산', province: '충남', market: 'small', marketScore: 1.03, rainChance: 0.05, x: 96, y: 162, rivals: ['cheonan'], defaultStadium: '아산만 볼파크', description: '첨단 제조업 기반의 충남 서북부 성장 거점.', baseballInterest: 0.88, fanBaseLoyalty: 50, fanVolatility: 1.02, fanCultureLabel: '산업 거점형' },
  // 경북 (5곳) & 경남 (6곳)
  { id: 'busan', name: '부산광역시', shortName: '부산', province: '경남', market: 'large', marketScore: 1.42, rainChance: 0.06, x: 228, y: 284, rivals: ['daegu', 'changwon', 'ulsan', 'yangsan'], defaultStadium: '사직 오션 파크', description: '대한민국 최고 수준의 야구 열기. 관중 동원력 최상급.', baseballInterest: 1.28, fanBaseLoyalty: 66, fanVolatility: 1.38, fanCultureLabel: '열혈 화력형' },
  { id: 'daegu', name: '대구광역시', shortName: '대구', province: '경북', market: 'medium', marketScore: 1.24, rainChance: 0.04, x: 198, y: 222, rivals: ['busan', 'pohang', 'gumi', 'gyeongsan'], defaultStadium: '달구벌 파크', description: '열정적 야구 도시. 맑은 날씨가 많아 우천 취소 적음.', baseballInterest: 1.20, fanBaseLoyalty: 64, fanVolatility: 1.05, fanCultureLabel: '명문 자부심형' },
  { id: 'ulsan', name: '울산광역시', shortName: '울산', province: '경남', market: 'medium', marketScore: 1.16, rainChance: 0.05, x: 244, y: 246, rivals: ['busan', 'daegu', 'gyeongju'], defaultStadium: '문수 야구장', description: '산업 기반이 탄탄해 대기업 스폰서 매칭에 유리.', baseballInterest: 1.04, fanBaseLoyalty: 56, fanVolatility: 1.02, fanCultureLabel: '산업 거점형' },
  { id: 'pohang', name: '포항시', shortName: '포항', province: '경북', market: 'small', marketScore: 1.02, rainChance: 0.04, x: 242, y: 204, rivals: ['daegu', 'gyeongju'], defaultStadium: '영일만 구장', description: '철강·해양 도시. 대구와의 경북 더비 흥행 가능.', baseballInterest: 0.96, fanBaseLoyalty: 60, fanVolatility: 0.96, fanCultureLabel: '영남 더비형' },
  { id: 'gumi', name: '구미시', shortName: '구미', province: '경북', market: 'small', marketScore: 1.01, rainChance: 0.04, x: 184, y: 198, rivals: ['daegu'], defaultStadium: '금오산 파크', description: '전자·반도체 산업 기반의 젊은 경북 내륙 거점.', baseballInterest: 0.90, fanBaseLoyalty: 50, fanVolatility: 1.08, fanCultureLabel: '산업 거점형' },
  { id: 'gyeongsan', name: '경산시', shortName: '경산', province: '경북', market: 'small', marketScore: 0.96, rainChance: 0.04, x: 212, y: 228, rivals: ['daegu', 'gyeongju'], defaultStadium: '삼성현 구장', description: '대학가 젊은 팬층이 많은 대구권 인접 도시.', baseballInterest: 0.88, fanBaseLoyalty: 48, fanVolatility: 1.22, fanCultureLabel: '캠퍼스 열기형' },
  { id: 'gyeongju', name: '경주시', shortName: '경주', province: '경북', market: 'small', marketScore: 0.97, rainChance: 0.04, x: 238, y: 224, rivals: ['pohang', 'ulsan'], defaultStadium: '서라벌 파크', description: '관광·문화 도시 기반의 개성 있는 구단.', baseballInterest: 0.84, fanBaseLoyalty: 46, fanVolatility: 1.15, fanCultureLabel: '관광·이벤트형' },
  { id: 'changwon', name: '창원특례시', shortName: '창원', province: '경남', market: 'medium', marketScore: 1.14, rainChance: 0.05, x: 194, y: 282, rivals: ['busan', 'gimhae', 'jinju'], defaultStadium: '창원 마산 파크', description: '부산과의 낙동강 더비가 치열한 경남 야구 거점.', baseballInterest: 1.08, fanBaseLoyalty: 58, fanVolatility: 1.08, fanCultureLabel: '낙동강 더비형' },
  { id: 'gimhae', name: '김해시', shortName: '김해', province: '경남', market: 'small', marketScore: 1.04, rainChance: 0.05, x: 210, y: 276, rivals: ['busan', 'changwon', 'yangsan'], defaultStadium: '가야 볼파크', description: '부산·창원 인접 신흥 도시. 영남 삼각 더비.', baseballInterest: 0.95, fanBaseLoyalty: 52, fanVolatility: 1.16, fanCultureLabel: '영남 더비형' },
  { id: 'yangsan', name: '양산시', shortName: '양산', province: '경남', market: 'small', marketScore: 0.98, rainChance: 0.05, x: 224, y: 266, rivals: ['busan', 'ulsan', 'gimhae'], defaultStadium: '천성산 필드', description: '부산·울산 생활권을 잇는 동부 경남 신도시.', baseballInterest: 0.86, fanBaseLoyalty: 46, fanVolatility: 1.18, fanCultureLabel: '영남 더비형' },
  { id: 'jinju', name: '진주시', shortName: '진주', province: '경남', market: 'small', marketScore: 0.96, rainChance: 0.05, x: 168, y: 282, rivals: ['changwon'], defaultStadium: '남강 스타디움', description: '서부 경남의 중심 도시. 지역 밀착 팬덤 강점.', baseballInterest: 0.85, fanBaseLoyalty: 58, fanVolatility: 0.86, fanCultureLabel: '지역 밀착형' },
  // 전북 (3곳) & 전남 (3곳)
  { id: 'gwangju', name: '광주광역시', shortName: '광주', province: '전남', market: 'medium', marketScore: 1.22, rainChance: 0.06, x: 90, y: 286, rivals: ['jeonju', 'suncheon', 'yeosu'], defaultStadium: '무등 챔피언스 필드', description: '강력한 홈 팬 충성도와 전통을 지닌 호남 야구의 심장.', baseballInterest: 1.24, fanBaseLoyalty: 72, fanVolatility: 0.90, fanCultureLabel: '전통 골수형' },
  { id: 'jeonju', name: '전주시', shortName: '전주', province: '전북', market: 'medium', marketScore: 1.06, rainChance: 0.06, x: 112, y: 240, rivals: ['gwangju', 'iksan', 'gunsan'], defaultStadium: '한옥 베이스볼 파크', description: '전통적 스포츠 열기. 호남 더비 흥행 가능.', baseballInterest: 1.00, fanBaseLoyalty: 60, fanVolatility: 0.94, fanCultureLabel: '호남 전통형' },
  { id: 'iksan', name: '익산시', shortName: '익산', province: '전북', market: 'small', marketScore: 0.96, rainChance: 0.05, x: 102, y: 228, rivals: ['jeonju', 'gunsan'], defaultStadium: '백제 퓨처스 파크', description: '전북 교통의 요지이자 야구 유망주 육성 도시.', baseballInterest: 0.86, fanBaseLoyalty: 56, fanVolatility: 0.90, fanCultureLabel: '지역 밀착형' },
  { id: 'gunsan', name: '군산시', shortName: '군산', province: '전북', market: 'small', marketScore: 0.96, rainChance: 0.06, x: 86, y: 224, rivals: ['iksan', 'jeonju'], defaultStadium: '월명 야구장', description: '전통의 고교야구 명문 도시. 역전의 명수 팬덤.', baseballInterest: 1.06, fanBaseLoyalty: 68, fanVolatility: 0.82, fanCultureLabel: '역전 명문형' },
  { id: 'suncheon', name: '순천시', shortName: '순천', province: '전남', market: 'small', marketScore: 0.97, rainChance: 0.06, x: 124, y: 300, rivals: ['yeosu', 'gwangju'], defaultStadium: '순천만 정원 파크', description: '전남 동부권 중심 도시. 쾌적한 환경과 높은 충성도.', baseballInterest: 0.88, fanBaseLoyalty: 60, fanVolatility: 0.88, fanCultureLabel: '호남 전통형' },
  { id: 'yeosu', name: '여수시', shortName: '여수', province: '전남', market: 'small', marketScore: 0.97, rainChance: 0.07, x: 136, y: 314, rivals: ['suncheon', 'gwangju'], defaultStadium: '여수 밤바다 파크', description: '관광·해양 산업 기반의 남해안 낭만 구단.', baseballInterest: 0.84, fanBaseLoyalty: 50, fanVolatility: 1.12, fanCultureLabel: '관광·이벤트형' },
  // 제주 (1곳: 행정시)
  { id: 'jeju', name: '제주시', shortName: '제주', province: '제주', market: 'small', marketScore: 0.98, rainChance: 0.09, x: 92, y: 378, rivals: ['busan', 'gwangju'], defaultStadium: '한라 윈드 파크', description: '관광 특화·돔구장 건설 시 폭발적 잠재력. 비 변수 큼.', baseballInterest: 0.88, fanBaseLoyalty: 40, fanVolatility: 1.45, fanCultureLabel: '관광·이벤트형' },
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

export function formatTeamFullName(
  regionShort: string,
  sponsorName: string,
  baseName: string,
  keepFullSponsor = false,
): string {
  const sp = keepFullSponsor
    ? sponsorName.replace(/\(주\)|주식회사/g, '').trim().slice(0, 8)
    : shortenSponsor3(sponsorName);
  return `${regionShort} ${sp} ${baseName}`.trim();
}

export const AI_TEAM_PRESETS = [
  { regionId: 'seoul', sponsor: '한강', baseName: '나이트', shortName: '한강', primary: '#c30452', secondary: '#fbbf24', emblem: '⚔️', tier: 4 as const, jerseyStyle: 'pinstripe' as const },
  { regionId: 'seoul', sponsor: '청룡', baseName: '브레이브', shortName: '청룡', primary: '#131230', secondary: '#ef4444', emblem: '🐉', tier: 4 as const, jerseyStyle: 'classic' as const },
  { regionId: 'seoul', sponsor: '넥서스', baseName: '스파크', shortName: '넥서스', primary: '#570514', secondary: '#d4af37', emblem: '⚡', tier: 3 as const, jerseyStyle: 'vneck' as const },
  { regionId: 'incheon', sponsor: '오션', baseName: '웨이브', shortName: '오션', primary: '#ce0e2d', secondary: '#fbbf24', emblem: '🌊', tier: 4 as const, jerseyStyle: 'raglan' as const },
  { regionId: 'suwon', sponsor: '캐슬', baseName: '가디언', shortName: '캐슬', primary: '#111827', secondary: '#ef4444', emblem: '🏰', tier: 3 as const, jerseyStyle: 'classic' as const },
  { regionId: 'daejeon', sponsor: '솔라', baseName: '피닉스', shortName: '솔라', primary: '#f37321', secondary: '#1e293b', emblem: '🔥', tier: 3 as const, jerseyStyle: 'raglan' as const },
  { regionId: 'daegu', sponsor: '스타', baseName: '킹스', shortName: '스타', primary: '#074ca1', secondary: '#cbd5e1', emblem: '👑', tier: 4 as const, jerseyStyle: 'classic' as const },
  { regionId: 'gwangju', sponsor: '무등', baseName: '레오파드', shortName: '무등', primary: '#ea0029', secondary: '#1e293b', emblem: '🐆', tier: 4 as const, jerseyStyle: 'vneck' as const },
  { regionId: 'busan', sponsor: '항구', baseName: '마린스', shortName: '항구', primary: '#041e42', secondary: '#d00f31', emblem: '⚓', tier: 4 as const, jerseyStyle: 'pinstripe' as const },
  { regionId: 'changwon', sponsor: '가야', baseName: '드래곤', shortName: '가야', primary: '#315288', secondary: '#c7a063', emblem: '🦖', tier: 3 as const, jerseyStyle: 'classic' as const },
];

export const MASCOT_OPTIONS = [
  { name: '드래곤즈', emblem: 'dragon' },
  { name: '나이트', emblem: 'knight' },
  { name: '팰컨스', emblem: 'falcon' },
  { name: '피닉스', emblem: 'phoenix' },
  { name: '마린스', emblem: 'marine' },
  { name: '폭스', emblem: 'fox' },
  { name: '울브스', emblem: 'wolf' },
  { name: '스톰즈', emblem: 'storm' },
  { name: '스타즈', emblem: 'star' },
  { name: '파이오니어스', emblem: 'pioneer' },
  { name: '샤크스', emblem: 'shark' },
  { name: '킹스', emblem: 'king' },
  { name: '브레이브스', emblem: 'brave' },
  { name: '스파크스', emblem: 'spark' },
  { name: '웨이브스', emblem: 'wave' },
  { name: '가디언스', emblem: 'guardian' },
  { name: '레오파즈', emblem: 'leopard' },
  { name: '타이탄즈', emblem: 'titan' },
  { name: '불스', emblem: 'bull' },
  { name: '아처스', emblem: 'archer' },
];

export const ASIAN_NATIONALITIES = ['일본', '대만', '호주'] as const;

export const ASIAN_NAME_PARTS: Record<(typeof ASIAN_NATIONALITIES)[number], { last: string[]; first: string[] }> = {
  일본: {
    last: ['다카하시', '사토', '야마모토', '와타나베', '다나카', '스즈키', '고바야시', '이토', '나카무라', '가토', '요시다', '야마다', '사사키', '야마구치', '마쓰모토', '이노우에', '기무라', '하야시'],
    first: ['렌', '유토', '카이', '신', '리쿠', '하루토', '켄', '다이키', '소타', '유마', '료', '다쿠미', '겐타', '쇼', '아오이', '히로토', '케이타', '미츠루'],
  },
  대만: {
    last: ['린', '천', '왕', '장', '황', '우', '류', '차이', '양', '쉬', '리', '구', '주', '후', '성', '정'],
    first: ['즈웨이', '관위', '보룽', '위청', '전하오', '녠팅', '루이양', '즈룽', '위시앙', '밍제', '자하오', '정위', '하오위', '위팅', '보원', '카이쉬안'],
  },
  호주: {
    last: ['화이트필드', '오로린', '서폴드', '글렌디닝', '바자나', '미드', '맥그래스', '켈리', '스미스', '월시', '케네디', '버크', '코놀리', '하워드', '노튼', '딜런'],
    first: ['리암', '잭', '워릭', '로비', '애런', '트래비스', '커티스', '대니얼', '조쉬', '샘', '에단', '매튜', '루크', '네이선', '미치', '브렛'],
  },
};

export const ASIAN_NAMES: Record<(typeof ASIAN_NATIONALITIES)[number], string[]> = {
  일본: ['다카하시 렌', '사토 유토', '야마모토 카이', '와타나베 신', '다나카 리쿠', '스즈키 하루토', '고바야시 켄', '이토 다이키'],
  대만: ['린즈웨이', '천관위', '왕보룽', '장위청', '황전하오', '우녠팅', '구린루이양', '류즈룽'],
  호주: ['리암 화이트필드', '잭 오로린', '워릭 서폴드', '로비 글렌디닝', '애런 화이트', '트래비스 바자나', '커티스 미드', '대니얼 맥그래스'],
};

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
  '변', '염', '여', '추', '도', '소', '석', '선', '설', '마',
  '길', '연', '방', '표', '명',
];

export const KOR_FIRST_NAMES = [
  '민수', '지훈', '도현', '현우', '서준', '승우', '태양', '동현', '재원', '성민',
  '준호', '영민', '우진', '시우', '하준', '예준', '건우', '주원', '지호', '민재',
  '찬영', '현준', '수호', '기범', '재민', '원석', '진우', '성훈', '태희', '윤성',
  '정우', '강민', '대현', '상훈', '종현', '병헌', '승호', '은성', '호영', '규민',
  '유빈', '세준', '도윤', '석원', '해성', '태민', '재훈', '용진', '경민', '준혁',
  '민호', '성재', '동욱', '진혁', '현민', '태훈', '우성', '지성', '정훈', '상우',
  '영준', '재현', '승민', '동민', '현석', '준영', '도경', '시현', '건희', '찬우',
  '태준', '진호', '성현', '민석', '규현', '재성', '하람', '지환', '우혁', '승현',
  '범수', '창민', '기현', '동건', '원준', '석민', '호준', '상민', '태욱', '용우',
  '경호', '병준', '종우', '윤호', '승재', '대윤', '성우', '현수', '민규', '지완',
  '준서', '도훈', '재윤', '시원', '한결', '율', '라온', '서진', '채원', '은우',
  '다온', '승기', '혁진', '태오', '건호', '원빈', '석현', '진성', '상현', '동하',
  '성진', '규태', '호성', '명훈', '광현', '정빈', '유찬', '찬희', '민찬', '태성',
  '재혁', '우빈', '준성', '도하', '현태', '수현', '기훈', '영호', '병철', '종민',
  '윤재', '대성', '선우', '석우', '하진', '지안', '강호', '승환', '진영', '창우',
  '동주', '범준', '성결', '호진', '규성', '태규', '민기', '재영', '우찬', '준우',
];

export const FOREIGN_FIRST_NAMES = [
  '마커스', '다니엘', '루카스', '에릭', '호세', '카를로스', '브랜든', '케빈', '타일러', '라이언',
  '미겔', '알렉스', '조쉬', '네이선', '로건', '마이크', '크리스', '앤드류', '딜런', '샘',
  '애런', '맷', '제이크', '콜', '코디', '저스틴', '트레버', '조던', '헌터', '블레이크',
  '루이스', '라파엘', '페드로', '에두아르도', '프란시스코', '안드레스', '오스카', '하비에르', '헥터', '빅터',
  '세르히오', '리오', '에반', '개빈', '노아', '잭슨', '카일', '션', '브라이스', '개럿',
  '놀란', '코리', '트레이', '드류', '윌', '벤', '닉', '조이', '토미', '로버트',
  '크리스찬', '에단', '메이슨', '리암', '오웬', '카터', '체이스', '그랜트', '스펜서', '로만',
  '브래드', '제이슨', '아담', '자크', '맥스', '알베르토', '엔리케', '훌리오', '디에고', '마리오',
];

export const FOREIGN_LAST_NAMES = [
  '밀러', '로페즈', '산체스', '데이비스', '윌슨', '토레스', '고메즈', '바스케스', '테일러', '브라운',
  '존슨', '화이트', '해리스', '클라크', '마르티네스', '크루즈', '로드리게스', '스미스', '터너', '킹',
  '워커', '홀', '앨런', '영', '라이트', '스콧', '그린', '베이커', '애덤스', '넬슨',
  '힐', '라미레스', '캠벨', '미첼', '로버츠', '카터', '필립스', '에반스', '콜린스', '스튜어트',
  '모리스', '모랄레스', '머피', '쿡', '로저스', '모건', '피터슨', '쿠퍼', '리드', '베일리',
  '벨', '고메스', '켈리', '하워드', '워드', '콕스', '디아스', '리처드슨', '우드', '왓슨',
  '브룩스', '베넷', '그레이', '제임스', '레예스', '알바레스', '카스티요', '샌더스', '페레즈', '곤잘레스',
  '에르난데스', '페르난데스', '구티에레스', '오르티스', '바르가스', '카브레라', '메디나', '소토', '리베라', '플로레스',
];

export const ANGLO_FIRST_NAMES = [
  '마커스', '다니엘', '에릭', '브랜든', '케빈', '타일러', '라이언', '알렉스', '조쉬', '네이선',
  '로건', '마이크', '크리스', '앤드류', '딜런', '샘', '애런', '맷', '제이크', '콜',
  '코디', '저스틴', '트레버', '조던', '헌터', '블레이크', '에반', '개빈', '노아', '잭슨',
  '카일', '션', '브라이스', '개럿', '놀란', '코리', '트레이', '드류', '윌', '벤',
  '닉', '조이', '토미', '로버트', '에단', '메이슨', '리암', '오웬', '카터', '체이스',
  '그랜트', '스펜서', '브래드', '제이슨', '아담', '자크', '맥스', '데릭', '테일러', '웨이드',
];

export const ANGLO_LAST_NAMES = [
  '밀러', '데이비스', '윌슨', '테일러', '브라운', '존슨', '화이트', '해리스', '클라크', '스미스',
  '터너', '킹', '워커', '홀', '앨런', '영', '라이트', '스콧', '그린', '베이커',
  '애덤스', '넬슨', '힐', '캠벨', '미첼', '로버츠', '카터', '필립스', '에반스', '콜린스',
  '스튜어트', '모리스', '머피', '쿡', '로저스', '모건', '피터슨', '쿠퍼', '리드', '베일리',
  '벨', '켈리', '하워드', '워드', '콕스', '리처드슨', '우드', '왓슨', '브룩스', '베넷',
  '그레이', '제임스', '샌더스', '해밀턴', '포터', '버틀러', '콜먼', '젠킨스', '피셔', '하트',
];

export const LATIN_FIRST_NAMES = [
  '호세', '카를로스', '미겔', '루이스', '라파엘', '페드로', '에두아르도', '프란시스코', '안드레스', '오스카',
  '하비에르', '헥터', '빅터', '세르히오', '알베르토', '엔리케', '훌리오', '디에고', '마리오', '후안',
  '호르헤', '로날도', '펠릭스', '네스토르', '다비드', '크리스티안', '엘비스', '요한', '요르단', '율리',
  '아롤디스', '기예르모', '레안드로', '라몬', '마누엘', '앙헬', '에밀리오', '파블로', '프레디', '산티아고',
  '로베르토', '아르만도', '사무엘', '알렉시스', '윌프레도', '요에니스', '아도니스', '오마르', '다니엘', '루카스',
];

export const LATIN_LAST_NAMES = [
  '로페즈', '산체스', '토레스', '고메즈', '바스케스', '마르티네스', '크루즈', '로드리게스', '라미레스', '모랄레스',
  '디아스', '레예스', '알바레스', '카스티요', '페레즈', '곤잘레스', '에르난데스', '페르난데스', '구티에레스', '오르티스',
  '바르가스', '카브레라', '메디나', '소토', '리베라', '플로레스', '타티스', '게레로', '아쿠냐', '알투베',
  '아레나도', '히메네스', '벨트레', '세스페데스', '솔레르', '마차도', '데버스', '모레노', '아빌라', '카마초',
  '실바', '멘도사', '에스트라다', '발데스', '로사리오', '폴랑코', '누녜스', '타베라스', '구즈만', '메히아',
];

export const DUTCH_FIRST_NAMES = [
  '잰더', '디디', '주릭슨', '켄리', '조나단', '시몬', '릭', '로렌조', '브라이언', '다렌',
  '샤론', '루벤', '크리스', '켈빈', '제이든', '노아', '밀란', '루카', '마르코', '토마스',
];

export const DUTCH_LAST_NAMES = [
  '보가츠', '그레고리우스', '프로파', '얀선', '스쿱', '시몬스', '반덴헐크', '발렌틴', '드용', '반데르',
  '베르나디나', '크리스탈', '마르티나', '로사', '플로라누스', '야코브스', '반다이크', '베르흐', '쿠르트', '폴',
];

export const FOREIGN_NATION_WEIGHTS = [
  { nation: '미국', weight: 34 },
  { nation: '도미니카', weight: 22 },
  { nation: '베네수엘라', weight: 15 },
  { nation: '쿠바', weight: 8 },
  { nation: '푸에르토리코', weight: 5 },
  { nation: '멕시코', weight: 5 },
  { nation: '캐나다', weight: 4 },
  { nation: '콜롬비아', weight: 3 },
  { nation: '파나마', weight: 2 },
  { nation: '네덜란드', weight: 2 },
] as const;

export const ASIAN_NATION_WEIGHTS = [
  { nation: '일본', weight: 46 },
  { nation: '대만', weight: 34 },
  { nation: '호주', weight: 20 },
] as const;

export const INTL_AMATEUR_NATION_WEIGHTS = [
  { nation: '도미니카', weight: 22 },
  { nation: '베네수엘라', weight: 18 },
  { nation: '미국', weight: 12 },
  { nation: '일본', weight: 12 },
  { nation: '쿠바', weight: 10 },
  { nation: '대만', weight: 10 },
  { nation: '멕시코', weight: 5 },
  { nation: '호주', weight: 4 },
  { nation: '콜롬비아', weight: 3 },
  { nation: '푸에르토리코', weight: 2 },
  { nation: '파나마', weight: 1 },
  { nation: '네덜란드', weight: 1 },
] as const;

export const NATIONALITIES = FOREIGN_NATION_WEIGHTS.map((x) => x.nation);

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
  { name: '한결화재', suffix: '필드' },
  { name: '스카이텔레콤', suffix: '파크' },
  { name: '라온페이', suffix: '스타디움' },
  { name: '동방해운', suffix: '하버파크' },
  { name: '미르게임즈', suffix: '아레나' },
  { name: '청람생수', suffix: '그린필드' },
  { name: '파란증권', suffix: '볼파크' },
  { name: '누리항공', suffix: '에어파크' },
];

export const SUB_SPONSOR_BRANDS = [
  '퍼스트커피', '스피드택배', '비타맥스', '클린에어', '골드보험',
  '하이클래스', '네오게임즈', '오션트래블', '닥터케어', '스마트페이',
  '로열버거', '파워음료', '썬스포츠', '시티호텔', '올인원마트',
  '바삭치킨', '모아렌터카', '하늘안경', '튼튼정형외과', '스텝러닝화',
  '유니콘에듀', '라이트맥주', '코코뷰티', '든든저축은행', '번개배달',
  '그린모빌리티', '에코배터리', '루나코스메틱', '빅웨이브엔터', '피크캠핑',
  '도담한우', '알파AI', '로켓통신', '마루가구', '청춘라면',
  '세이프경비', '하모니악기', '팔도막걸리', '드림부동산', '스타e스포츠',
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
