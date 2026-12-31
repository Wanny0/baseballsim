import { Province } from '../types/game';

export interface HometownInfo {
  id: string;
  name: string;
  province: Province;
  pop: number; // 인구수 (만 명, 2024~2025 근사치)
}

/**
 * 대한민국 전 시·군 (특별시·광역시·특별자치시·시·군 총 161곳)
 * 기존 32개 구단 연고지 ID(seoul, incheon, suwon 등)를 동일하게 유지하여 기존 세이브와 100% 호환.
 */
export const KOREA_HOMETOWNS: HometownInfo[] = [
  // 수도권 (33: 서울, 인천 + 경기 31 시·군)
  { id: 'seoul', name: '서울', province: '수도권', pop: 935 },
  { id: 'incheon', name: '인천', province: '수도권', pop: 302 },
  { id: 'suwon', name: '수원', province: '수도권', pop: 120 },
  { id: 'yongin', name: '용인', province: '수도권', pop: 108 },
  { id: 'goyang', name: '고양', province: '수도권', pop: 107 },
  { id: 'hwaseong', name: '화성', province: '수도권', pop: 96 },
  { id: 'seongnam', name: '성남', province: '수도권', pop: 92 },
  { id: 'bucheon', name: '부천', province: '수도권', pop: 78 },
  { id: 'namyangju', name: '남양주', province: '수도권', pop: 73 },
  { id: 'ansan', name: '안산', province: '수도권', pop: 62 },
  { id: 'pyeongtaek', name: '평택', province: '수도권', pop: 60 },
  { id: 'anyang', name: '안양', province: '수도권', pop: 55 },
  { id: 'siheung', name: '시흥', province: '수도권', pop: 52 },
  { id: 'paju', name: '파주', province: '수도권', pop: 51 },
  { id: 'gimpo', name: '김포', province: '수도권', pop: 49 },
  { id: 'uijeongbu', name: '의정부', province: '수도권', pop: 46 },
  { id: 'gwangju_gg', name: '경기광주', province: '수도권', pop: 39 },
  { id: 'hanam', name: '하남', province: '수도권', pop: 33 },
  { id: 'gwangmyeong', name: '광명', province: '수도권', pop: 28 },
  { id: 'gunpo', name: '군포', province: '수도권', pop: 26 },
  { id: 'yangju', name: '양주', province: '수도권', pop: 28 },
  { id: 'osan', name: '오산', province: '수도권', pop: 24 },
  { id: 'icheon', name: '이천', province: '수도권', pop: 22 },
  { id: 'anseong', name: '안성', province: '수도권', pop: 19 },
  { id: 'guri', name: '구리', province: '수도권', pop: 19 },
  { id: 'uiwang', name: '의왕', province: '수도권', pop: 16 },
  { id: 'pocheon', name: '포천', province: '수도권', pop: 14 },
  { id: 'yangpyeong', name: '양평', province: '수도권', pop: 12.6 },
  { id: 'yeoju', name: '여주', province: '수도권', pop: 11.4 },
  { id: 'dongducheon', name: '동두천', province: '수도권', pop: 8.8 },
  { id: 'gwacheon', name: '과천', province: '수도권', pop: 8.4 },
  { id: 'gapyeong', name: '가평', province: '수도권', pop: 6.2 },
  { id: 'yeoncheon', name: '연천', province: '수도권', pop: 4.1 },

  // 강원 (18 시·군)
  { id: 'wonju', name: '원주', province: '강원', pop: 36 },
  { id: 'chuncheon', name: '춘천', province: '강원', pop: 28.6 },
  { id: 'gangneung', name: '강릉', province: '강원', pop: 20.8 },
  { id: 'donghae', name: '동해', province: '강원', pop: 8.8 },
  { id: 'sokcho', name: '속초', province: '강원', pop: 8.1 },
  { id: 'samcheok', name: '삼척', province: '강원', pop: 6.2 },
  { id: 'taebaek', name: '태백', province: '강원', pop: 3.8 },
  { id: 'hongcheon', name: '홍천', province: '강원', pop: 6.7 },
  { id: 'cheorwon', name: '철원', province: '강원', pop: 4.1 },
  { id: 'hoengseong', name: '횡성', province: '강원', pop: 4.6 },
  { id: 'pyeongchang', name: '평창', province: '강원', pop: 4.0 },
  { id: 'jeongseon', name: '정선', province: '강원', pop: 3.4 },
  { id: 'yeongwol', name: '영월', province: '강원', pop: 3.7 },
  { id: 'inje', name: '인제', province: '강원', pop: 3.2 },
  { id: 'goseong_gw', name: '강원고성', province: '강원', pop: 2.7 },
  { id: 'yangyang', name: '양양', province: '강원', pop: 2.7 },
  { id: 'hwacheon', name: '화천', province: '강원', pop: 2.3 },
  { id: 'yanggu', name: '양구', province: '강원', pop: 2.1 },

  // 충북 (11 시·군)
  { id: 'cheongju', name: '청주', province: '충북', pop: 85.4 },
  { id: 'chungju', name: '충주', province: '충북', pop: 20.7 },
  { id: 'jecheon', name: '제천', province: '충북', pop: 13.0 },
  { id: 'eumseong', name: '음성', province: '충북', pop: 9.1 },
  { id: 'jincheon', name: '진천', province: '충북', pop: 8.6 },
  { id: 'okcheon', name: '옥천', province: '충북', pop: 4.9 },
  { id: 'yeongdong', name: '영동', province: '충북', pop: 4.4 },
  { id: 'jeungpyeong', name: '증평', province: '충북', pop: 3.7 },
  { id: 'goesan', name: '괴산', province: '충북', pop: 3.6 },
  { id: 'boeun', name: '보은', province: '충북', pop: 3.1 },
  { id: 'danyang', name: '단양', province: '충북', pop: 2.8 },

  // 충남 (17: 대전, 세종 + 충남 15 시·군)
  { id: 'daejeon', name: '대전', province: '충남', pop: 144 },
  { id: 'sejong', name: '세종', province: '충남', pop: 39 },
  { id: 'cheonan', name: '천안', province: '충남', pop: 66 },
  { id: 'asan', name: '아산', province: '충남', pop: 35 },
  { id: 'seosan', name: '서산', province: '충남', pop: 17.5 },
  { id: 'dangjin', name: '당진', province: '충남', pop: 17.2 },
  { id: 'nonsan', name: '논산', province: '충남', pop: 11.0 },
  { id: 'gongju', name: '공주', province: '충남', pop: 10.2 },
  { id: 'boryeong', name: '보령', province: '충남', pop: 9.5 },
  { id: 'hongseong', name: '홍성', province: '충남', pop: 9.8 },
  { id: 'yesan', name: '예산', province: '충남', pop: 7.9 },
  { id: 'buyeo', name: '부여', province: '충남', pop: 6.0 },
  { id: 'seocheon', name: '서천', province: '충남', pop: 4.9 },
  { id: 'taean', name: '태안', province: '충남', pop: 6.0 },
  { id: 'geumsan', name: '금산', province: '충남', pop: 5.0 },
  { id: 'gyeryong', name: '계룡', province: '충남', pop: 4.6 },
  { id: 'cheongyang', name: '청양', province: '충남', pop: 3.0 },

  // 전북 (14 시·군)
  { id: 'jeonju', name: '전주', province: '전북', pop: 63.5 },
  { id: 'iksan', name: '익산', province: '전북', pop: 26.8 },
  { id: 'gunsan', name: '군산', province: '전북', pop: 25.8 },
  { id: 'jeongeup', name: '정읍', province: '전북', pop: 10.3 },
  { id: 'wanju', name: '완주', province: '전북', pop: 9.9 },
  { id: 'gimje', name: '김제', province: '전북', pop: 8.1 },
  { id: 'namwon', name: '남원', province: '전북', pop: 7.6 },
  { id: 'gochang', name: '고창', province: '전북', pop: 5.1 },
  { id: 'buan', name: '부안', province: '전북', pop: 4.9 },
  { id: 'imsil', name: '임실', province: '전북', pop: 2.6 },
  { id: 'sunchang', name: '순창', province: '전북', pop: 2.7 },
  { id: 'jinan', name: '진안', province: '전북', pop: 2.4 },
  { id: 'muju', name: '무주', province: '전북', pop: 2.3 },
  { id: 'jangsu', name: '장수', province: '전북', pop: 2.1 },

  // 전남 (23: 광주 + 전남 22 시·군)
  { id: 'gwangju', name: '광주', province: '전남', pop: 141 },
  { id: 'suncheon', name: '순천', province: '전남', pop: 27.6 },
  { id: 'yeosu', name: '여수', province: '전남', pop: 27.0 },
  { id: 'mokpo', name: '목포', province: '전남', pop: 21.2 },
  { id: 'gwangyang', name: '광양', province: '전남', pop: 15.4 },
  { id: 'naju', name: '나주', province: '전남', pop: 11.7 },
  { id: 'muan', name: '무안', province: '전남', pop: 9.2 },
  { id: 'haenam', name: '해남', province: '전남', pop: 6.4 },
  { id: 'goheung', name: '고흥', province: '전남', pop: 6.0 },
  { id: 'hwasun', name: '화순', province: '전남', pop: 6.1 },
  { id: 'yeongam', name: '영암', province: '전남', pop: 5.2 },
  { id: 'yeonggwang', name: '영광', province: '전남', pop: 5.2 },
  { id: 'wando', name: '완도', province: '전남', pop: 4.6 },
  { id: 'damyang', name: '담양', province: '전남', pop: 4.5 },
  { id: 'boseong', name: '보성', province: '전남', pop: 3.7 },
  { id: 'jangseong', name: '장성', province: '전남', pop: 4.2 },
  { id: 'jangheung', name: '장흥', province: '전남', pop: 3.5 },
  { id: 'gangjin', name: '강진', province: '전남', pop: 3.2 },
  { id: 'sinan', name: '신안', province: '전남', pop: 3.8 },
  { id: 'hampyeong', name: '함평', province: '전남', pop: 3.0 },
  { id: 'jindo', name: '진도', province: '전남', pop: 2.9 },
  { id: 'gokseong', name: '곡성', province: '전남', pop: 2.7 },
  { id: 'gurye', name: '구례', province: '전남', pop: 2.4 },

  // 경북 (23: 대구 + 경북 22 시·군)
  { id: 'daegu', name: '대구', province: '경북', pop: 237 },
  { id: 'pohang', name: '포항', province: '경북', pop: 49.2 },
  { id: 'gumi', name: '구미', province: '경북', pop: 40.5 },
  { id: 'gyeongsan', name: '경산', province: '경북', pop: 26.8 },
  { id: 'gyeongju', name: '경주', province: '경북', pop: 24.6 },
  { id: 'andong', name: '안동', province: '경북', pop: 15.2 },
  { id: 'gimcheon', name: '김천', province: '경북', pop: 13.6 },
  { id: 'chilgok', name: '칠곡', province: '경북', pop: 10.9 },
  { id: 'yeongju', name: '영주', province: '경북', pop: 9.9 },
  { id: 'yeongcheon', name: '영천', province: '경북', pop: 9.8 },
  { id: 'sangju', name: '상주', province: '경북', pop: 9.2 },
  { id: 'mungyeong', name: '문경', province: '경북', pop: 6.7 },
  { id: 'yecheon', name: '예천', province: '경북', pop: 5.5 },
  { id: 'uiseong', name: '의성', province: '경북', pop: 4.9 },
  { id: 'uljin', name: '울진', province: '경북', pop: 4.6 },
  { id: 'seongju', name: '성주', province: '경북', pop: 4.2 },
  { id: 'cheongdo', name: '청도', province: '경북', pop: 4.1 },
  { id: 'yeongdeok', name: '영덕', province: '경북', pop: 3.3 },
  { id: 'goryeong', name: '고령', province: '경북', pop: 3.0 },
  { id: 'bonghwa', name: '봉화', province: '경북', pop: 2.9 },
  { id: 'cheongsong', name: '청송', province: '경북', pop: 2.4 },
  { id: 'yeongyang', name: '영양', province: '경북', pop: 1.5 },
  { id: 'ulleung', name: '울릉', province: '경북', pop: 0.9 },

  // 경남 (20: 부산, 울산 + 경남 18 시·군)
  { id: 'busan', name: '부산', province: '경남', pop: 328 },
  { id: 'ulsan', name: '울산', province: '경남', pop: 110 },
  { id: 'changwon', name: '창원', province: '경남', pop: 100 },
  { id: 'gimhae', name: '김해', province: '경남', pop: 53.3 },
  { id: 'yangsan', name: '양산', province: '경남', pop: 35.8 },
  { id: 'jinju', name: '진주', province: '경남', pop: 34.0 },
  { id: 'geoje', name: '거제', province: '경남', pop: 23.3 },
  { id: 'tongyeong', name: '통영', province: '경남', pop: 11.9 },
  { id: 'sacheon', name: '사천', province: '경남', pop: 10.9 },
  { id: 'miryang', name: '밀양', province: '경남', pop: 10.1 },
  { id: 'haman', name: '함안', province: '경남', pop: 6.0 },
  { id: 'geochang', name: '거창', province: '경남', pop: 5.9 },
  { id: 'changnyeong', name: '창녕', province: '경남', pop: 5.6 },
  { id: 'goseong_gn', name: '경남고성', province: '경남', pop: 4.8 },
  { id: 'hadong', name: '하동', province: '경남', pop: 4.1 },
  { id: 'hapcheon', name: '합천', province: '경남', pop: 4.0 },
  { id: 'namhae', name: '남해', province: '경남', pop: 4.0 },
  { id: 'hamyang', name: '함양', province: '경남', pop: 3.6 },
  { id: 'sancheong', name: '산청', province: '경남', pop: 3.3 },
  { id: 'uiryeong', name: '의령', province: '경남', pop: 2.5 },

  // 제주 (2 행정시)
  { id: 'jeju', name: '제주', province: '제주', pop: 49.0 },
  { id: 'seogwipo', name: '서귀포', province: '제주', pop: 18.2 },
];

export const HOMETOWN_MAP = new Map<string, HometownInfo>(KOREA_HOMETOWNS.map((h) => [h.id, h]));

/**
 * 인구수 비례 보정 가중치: pop^0.52 + 0.8
 * 원 인구수 비율(서울:울릉 ≈ 1039:1)을 부드럽게 완화하여
 * 대도시 출신이 많으면서도 중소 시·군 출신 유망주도 꾸준히 등장하도록 설계.
 */
export function getHometownWeight(h: HometownInfo): number {
  return Math.pow(Math.max(1, h.pop), 0.52) + 0.8;
}

const ALL_WEIGHTS = KOREA_HOMETOWNS.map(getHometownWeight);
const ALL_TOTAL = ALL_WEIGHTS.reduce((a, b) => a + b, 0);

const BY_PROVINCE = new Map<Province, { list: HometownInfo[]; weights: number[]; total: number }>();
for (const h of KOREA_HOMETOWNS) {
  let entry = BY_PROVINCE.get(h.province);
  if (!entry) {
    entry = { list: [], weights: [], total: 0 };
    BY_PROVINCE.set(h.province, entry);
  }
  const w = getHometownWeight(h);
  entry.list.push(h);
  entry.weights.push(w);
  entry.total += w;
}

export function pickWeightedHometown(province?: Province): HometownInfo {
  if (province) {
    const entry = BY_PROVINCE.get(province);
    if (entry && entry.list.length > 0) {
      let r = Math.random() * entry.total;
      for (let i = 0; i < entry.list.length; i++) {
        r -= entry.weights[i];
        if (r <= 0) return entry.list[i];
      }
      return entry.list[entry.list.length - 1];
    }
  }
  let r = Math.random() * ALL_TOTAL;
  for (let i = 0; i < KOREA_HOMETOWNS.length; i++) {
    r -= ALL_WEIGHTS[i];
    if (r <= 0) return KOREA_HOMETOWNS[i];
  }
  return KOREA_HOMETOWNS[0];
}
