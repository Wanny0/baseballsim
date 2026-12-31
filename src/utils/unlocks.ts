import { UnlockId } from '../types/game';

export interface UnlockDefinition {
  id: UnlockId;
  name: string;
  category: 'cosmetic' | 'scouting' | 'gameplay' | 'rule';
  description: string;
  milestoneText: string;
  apCost: number;
}

export const UNLOCK_CATALOG: UnlockDefinition[] = [
  {
    id: 'gold_dynasty_theme',
    name: '황금 왕조 유니폼 & 골드 엠블럼',
    category: 'cosmetic',
    description: '골드 메탈릭 파이핑 유니폼, 황금 왕관 로고 테두리, 왕조 구장 배지를 사용합니다.',
    milestoneText: '한국시리즈 3회 우승(왕조 건설)',
    apCost: 180,
  },
  {
    id: 'retro_uniform',
    name: '레트로 헤리티지 유니폼',
    category: 'cosmetic',
    description: '빈티지 아이보리/파우더 블루 더블 스트라이프 레트로 유니폼을 해금합니다.',
    milestoneText: 'AP 상점 전용 해금',
    apCost: 100,
  },
  {
    id: 'legend_draft_pool',
    name: '클래식 레전드 드래프트 풀',
    category: 'scouting',
    description: '매년 신인 드래프트에 S급 잠재력(92~97)의 특별 레전드 유망주 1명이 합류합니다.',
    milestoneText: '영구결번 3명 지정',
    apCost: 200,
  },
  {
    id: 'global_scout_network',
    name: '글로벌 스카우트 네트워크',
    category: 'scouting',
    description: '해외 아마추어 탐색 비용 할인(45억→30억) 및 S급 유망주 등장 확률이 크게 상승합니다.',
    milestoneText: '외국인 5년 귀화 또는 해외유망주 3회 영입',
    apCost: 150,
  },
  {
    id: 'legend_sponsor_slot',
    name: '전설의 메인 스폰서 슬롯',
    category: 'gameplay',
    description: '초대형 연 지원금과 보너스를 제공하는 5티어 전설 스폰서(글로벌 아펙스)가 등장합니다.',
    milestoneText: '연속 흑자 경영 5시즌',
    apCost: 160,
  },
  {
    id: 'national_first_pick',
    name: '전국 1차 지명 (슈퍼리그 룰)',
    category: 'rule',
    description: '드래프트 1차 우선 지명 시 연고 도 제한 없이 전국 전체 유망주 중 선택할 수 있습니다.',
    milestoneText: '10시즌 완주',
    apCost: 220,
  },
  {
    id: 'free_club_transfer',
    name: '명문 구단 즉시 부임권',
    category: 'rule',
    description: '우승/운영 연수 조건 없이 언제든 원하는 타 구단 감독으로 자유롭게 이적합니다.',
    milestoneText: '2개 이상 구단 우승 또는 이적 후 우승',
    apCost: 140,
  },
  {
    id: 'scout_accuracy_boost',
    name: '마스터 스카우트 리포트',
    category: 'scouting',
    description: '구단 스카우트 정확도가 영구적으로 +15 상승해 유망주 잠재력을 훨씬 정밀하게 파악합니다.',
    milestoneText: '자체 육성 선수 MVP·골든글러브 배출',
    apCost: 120,
  },
];

export const UNLOCK_MAP = new Map<UnlockId, UnlockDefinition>(UNLOCK_CATALOG.map((u) => [u.id, u]));

export const AP_CONSUMABLES = {
  pro_trial_24h: {
    id: 'pro_trial_24h' as const,
    name: 'PRO 에디션 24시간 체험 티켓',
    description: '난이도·감독권한·성장곡선·부상조절·수치편집·잠재력 돌파를 24시간 자유롭게 체험합니다.',
    apCost: 80,
  },
  instant_scout_grant: {
    id: 'instant_scout_grant' as const,
    name: '특별 스카우트 지원금 (+25억 · 충성도 +3)',
    description: '시즌당 1회 구단 운영 자금 25억 원과 팬 충성도 +3을 즉시 지원받습니다.',
    apCost: 60,
  },
} as const;

export interface HallOfFameClubEntry {
  clubName: string;
  emblem: string;
  primaryColor: string;
  secondaryColor: string;
  seasons: number;
  titles: number;
  bestWins: number;
  lastYear: number;
}

export interface MetaProgress {
  ap: number;
  totalApEarned: number;
  unlockedIds: UnlockId[];
  seasonsCompletedTotal: number;
  titlesTotal: number;
  championClubs: string[];
  hallOfFameClubs: HallOfFameClubEntry[];
}

const META_STORAGE_KEY = 'kbg_meta_unlocks_v1';

function defaultMeta(): MetaProgress {
  return {
    ap: 0,
    totalApEarned: 0,
    unlockedIds: [],
    seasonsCompletedTotal: 0,
    titlesTotal: 0,
    championClubs: [],
    hallOfFameClubs: [],
  };
}

let memoryMeta: MetaProgress | null = null;

export function loadMetaProgress(): MetaProgress {
  if (typeof window === 'undefined') {
    return memoryMeta ? structuredClone(memoryMeta) : defaultMeta();
  }
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return defaultMeta();
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    return {
      ap: Math.max(0, Math.round(parsed.ap ?? 0)),
      totalApEarned: Math.max(0, Math.round(parsed.totalApEarned ?? 0)),
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      seasonsCompletedTotal: Math.max(0, Math.round(parsed.seasonsCompletedTotal ?? 0)),
      titlesTotal: Math.max(0, Math.round(parsed.titlesTotal ?? 0)),
      championClubs: Array.isArray(parsed.championClubs) ? parsed.championClubs : [],
      hallOfFameClubs: Array.isArray(parsed.hallOfFameClubs) ? parsed.hallOfFameClubs : [],
    };
  } catch {
    return defaultMeta();
  }
}

export function saveMetaProgress(meta: MetaProgress): void {
  if (typeof window === 'undefined') {
    memoryMeta = structuredClone(meta);
    return;
  }
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage quota errors
  }
}

export function addAchievementPoints(amount: number): MetaProgress {
  const meta = loadMetaProgress();
  const delta = Math.max(0, Math.round(amount));
  if (delta > 0) {
    meta.ap += delta;
    meta.totalApEarned += delta;
    saveMetaProgress(meta);
  }
  return meta;
}

export function spendAchievementPoints(amount: number): { ok: boolean; meta: MetaProgress; message: string } {
  const meta = loadMetaProgress();
  const cost = Math.max(0, Math.round(amount));
  if (meta.ap < cost) {
    return { ok: false, meta, message: `AP가 부족합니다. (필요 ${cost} AP · 보유 ${meta.ap} AP)` };
  }
  meta.ap -= cost;
  saveMetaProgress(meta);
  return { ok: true, meta, message: `${cost} AP를 사용했습니다.` };
}

export function grantUnlock(id: UnlockId): { added: boolean; meta: MetaProgress } {
  const meta = loadMetaProgress();
  if (meta.unlockedIds.includes(id)) {
    return { added: false, meta };
  }
  meta.unlockedIds = [...meta.unlockedIds, id];
  saveMetaProgress(meta);
  return { added: true, meta };
}

export function purchaseUnlockWithAp(id: UnlockId): { ok: boolean; meta: MetaProgress; message: string } {
  const def = UNLOCK_MAP.get(id);
  const meta = loadMetaProgress();
  if (!def) return { ok: false, meta, message: '해금 항목을 찾을 수 없습니다.' };
  if (meta.unlockedIds.includes(id)) {
    return { ok: false, meta, message: '이미 해금된 기능입니다.' };
  }
  if (meta.ap < def.apCost) {
    return { ok: false, meta, message: `AP가 부족합니다. (필요 ${def.apCost} AP · 보유 ${meta.ap} AP)` };
  }
  meta.ap -= def.apCost;
  meta.unlockedIds = [...meta.unlockedIds, id];
  saveMetaProgress(meta);
  return { ok: true, meta, message: `🔓 "${def.name}" 해금 완료!` };
}

export function recordHallOfFameClub(entry: {
  clubName: string;
  emblem: string;
  primaryColor: string;
  secondaryColor: string;
  wins: number;
  wonTitle: boolean;
  year: number;
}): MetaProgress {
  const meta = loadMetaProgress();
  meta.seasonsCompletedTotal += 1;
  if (entry.wonTitle) {
    meta.titlesTotal += 1;
    if (!meta.championClubs.includes(entry.clubName)) {
      meta.championClubs = [...meta.championClubs, entry.clubName];
    }
  }
  const existing = meta.hallOfFameClubs.find((c) => c.clubName === entry.clubName);
  if (existing) {
    existing.seasons += 1;
    if (entry.wonTitle) existing.titles += 1;
    existing.bestWins = Math.max(existing.bestWins, entry.wins);
    existing.lastYear = Math.max(existing.lastYear, entry.year);
    existing.emblem = entry.emblem;
    existing.primaryColor = entry.primaryColor;
    existing.secondaryColor = entry.secondaryColor;
  } else {
    meta.hallOfFameClubs.push({
      clubName: entry.clubName,
      emblem: entry.emblem,
      primaryColor: entry.primaryColor,
      secondaryColor: entry.secondaryColor,
      seasons: 1,
      titles: entry.wonTitle ? 1 : 0,
      bestWins: entry.wins,
      lastYear: entry.year,
    });
  }
  meta.hallOfFameClubs.sort((a, b) => b.titles - a.titles || b.bestWins - a.bestWins || b.seasons - a.seasons);
  meta.hallOfFameClubs = meta.hallOfFameClubs.slice(0, 12);
  saveMetaProgress(meta);
  return meta;
}
