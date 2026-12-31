export interface BillingEntitlements {
  proPackUnlocked: boolean;
  purchasedAt?: number;
  isTestMode?: boolean;
  proTrialUntil?: number;
}

export const PRO_PACK_PRODUCT = {
  id: 'kbg_pro_pack_v1',
  title: '프로 단장 에디션 (PRO)',
  priceLabel: '₩4,900',
  subtitle: '1회 결제 · 영구 잠금 해제',
} as const;

const STORAGE_KEY = 'kbg_premium_v1';

export function loadEntitlements(): BillingEntitlements {
  if (typeof window === 'undefined') return { proPackUnlocked: false };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { proPackUnlocked: false };
    const parsed = JSON.parse(raw) as Partial<BillingEntitlements>;
    return {
      proPackUnlocked: Boolean(parsed.proPackUnlocked),
      purchasedAt: parsed.purchasedAt,
      isTestMode: Boolean(parsed.isTestMode),
      proTrialUntil: typeof parsed.proTrialUntil === 'number' ? parsed.proTrialUntil : undefined,
    };
  } catch {
    return { proPackUnlocked: false };
  }
}

function saveEntitlements(ent: BillingEntitlements): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ent));
  } catch {
    // ignore storage quota errors
  }
}

export function isProActive(ent?: BillingEntitlements): boolean {
  const cur = ent ?? loadEntitlements();
  return cur.proPackUnlocked || (cur.proTrialUntil ?? 0) > Date.now();
}

export function getProTrialRemainingMs(ent?: BillingEntitlements): number {
  const cur = ent ?? loadEntitlements();
  return Math.max(0, (cur.proTrialUntil ?? 0) - Date.now());
}

export function activateProTrial(hours = 24): BillingEntitlements {
  const prev = loadEntitlements();
  const base = Math.max(Date.now(), prev.proTrialUntil ?? 0);
  const ent: BillingEntitlements = {
    ...prev,
    proTrialUntil: base + hours * 3600_000,
  };
  saveEntitlements(ent);
  return ent;
}

export function purchaseProPack(): BillingEntitlements {
  const prev = loadEntitlements();
  const ent: BillingEntitlements = {
    ...prev,
    proPackUnlocked: true,
    purchasedAt: Date.now(),
    isTestMode: false,
  };
  saveEntitlements(ent);
  return ent;
}

export function restorePurchases(): { ok: boolean; entitlements: BillingEntitlements; message: string } {
  const ent = loadEntitlements();
  if (ent.proPackUnlocked) {
    return { ok: true, entitlements: ent, message: '프로 단장 에디션(PRO) 구매 내역을 복원했습니다.' };
  }
  return { ok: false, entitlements: ent, message: '복원할 구매 내역이 없습니다.' };
}

export function setTestProPack(unlocked: boolean): BillingEntitlements {
  const prev = loadEntitlements();
  const ent: BillingEntitlements = unlocked
    ? { ...prev, proPackUnlocked: true, purchasedAt: Date.now(), isTestMode: true }
    : { proPackUnlocked: false, isTestMode: false, proTrialUntil: prev.proTrialUntil };
  saveEntitlements(ent);
  return ent;
}
