import { GameState } from '../types/game';

const DB_NAME = 'k_baseball_gm_db';
const DB_VERSION = 1;
const STORE_NAME = 'saves';
const LEGACY_SAVE_KEY = 'current_save';
const ACTIVE_SLOT_KEY = 'active_slot_id';

export type SaveSlotId = 'slot_1' | 'slot_2' | 'slot_3';
export const SAVE_SLOT_IDS: SaveSlotId[] = ['slot_1', 'slot_2', 'slot_3'];
export const SAVE_RETENTION_DAYS = 30;
export const SAVE_RETENTION_MS = SAVE_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export interface SaveSlotAutoBackup {
  label: string;
  year: number;
  day: number;
  savedAt: number;
  state: GameState;
}

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  clubName: string;
  shortName: string;
  emblem: string;
  primaryColor: string;
  secondaryColor: string;
  year: number;
  day: number;
  phase: GameState['phase'];
  wins: number;
  losses: number;
  draws: number;
  championships: number;
  cash: number;
  updatedAt: number;
  expiresAt: number;
  hasAutoBackup: boolean;
  autoBackupLabel?: string;
  autoBackupSavedAt?: number;
}

export interface SaveSlotRecord {
  slotId: SaveSlotId;
  state: GameState;
  updatedAt: number;
  expiresAt: number;
  summary: Omit<SaveSlotSummary, 'hasAutoBackup' | 'autoBackupLabel' | 'autoBackupSavedAt'>;
  autoBackup?: SaveSlotAutoBackup;
}

function isValidSlotId(value: unknown): value is SaveSlotId {
  return value === 'slot_1' || value === 'slot_2' || value === 'slot_3';
}

function phaseLabel(phase: GameState['phase']): string {
  switch (phase) {
    case 'regular':
      return '정규시즌';
    case 'postseason':
      return '포스트시즌';
    case 'offseason':
      return '스토브리그';
    case 'founding':
      return '창단';
    default:
      return phase;
  }
}

function buildSummary(
  slotId: SaveSlotId,
  state: GameState,
  updatedAt: number,
  expiresAt: number,
): SaveSlotRecord['summary'] {
  const userTeam = state.teams.find((t) => t.id === state.userTeamId) ?? state.teams[0];
  const fullName = userTeam?.branding?.fullName ?? userTeam?.branding?.shortName ?? '구단';
  return {
    slotId,
    clubName: fullName,
    shortName: userTeam?.branding?.shortName ?? fullName.slice(0, 3),
    emblem: userTeam?.branding?.emblem ?? '⚾',
    primaryColor: userTeam?.branding?.primaryColor ?? '#10b981',
    secondaryColor: userTeam?.branding?.secondaryColor ?? '#0f172a',
    year: state.year,
    day: state.day,
    phase: state.phase,
    wins: userTeam?.record?.wins ?? 0,
    losses: userTeam?.record?.losses ?? 0,
    draws: userTeam?.record?.draws ?? 0,
    championships: userTeam?.championships ?? 0,
    cash: userTeam?.finances?.cash ?? 0,
    updatedAt,
    expiresAt,
  };
}

function toPublicSummary(record: SaveSlotRecord): SaveSlotSummary {
  return {
    ...record.summary,
    hasAutoBackup: Boolean(record.autoBackup?.state),
    autoBackupLabel: record.autoBackup?.label,
    autoBackupSavedAt: record.autoBackup?.savedAt,
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: IDBValidKey): Promise<T | null> {
  const db = await openDB();
  try {
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

async function idbPut<T>(key: IDBValidKey, value: T): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function idbDelete(key: IDBValidKey): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

function isExpired(expiresAt?: number): boolean {
  return Boolean(expiresAt && Date.now() > expiresAt);
}

async function readValidRecord(slotId: SaveSlotId): Promise<SaveSlotRecord | null> {
  try {
    const raw = await idbGet<SaveSlotRecord>(slotId);
    if (!raw || !raw.state || !Array.isArray(raw.state.teams)) return null;
    if (isExpired(raw.expiresAt)) {
      await idbDelete(slotId);
      return null;
    }
    if (raw.autoBackup && Date.now() - raw.autoBackup.savedAt > SAVE_RETENTION_MS) {
      raw.autoBackup = undefined;
    }
    return raw;
  } catch {
    return null;
  }
}

/** Requests persistent browser storage so IndexedDB saves survive 30+ days without eviction. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
    return false;
  } catch {
    return false;
  }
}

let migrationDone = false;
async function migrateLegacySaveIfNeeded(): Promise<void> {
  if (migrationDone) return;
  migrationDone = true;
  try {
    const slot1 = await idbGet<SaveSlotRecord>('slot_1');
    if (slot1) return;
    const legacy = await idbGet<GameState>(LEGACY_SAVE_KEY);
    if (legacy && Array.isArray(legacy.teams) && Array.isArray(legacy.players)) {
      await saveSlotState('slot_1', legacy, { forceBackup: true });
      await setActiveSlotId('slot_1');
      await idbDelete(LEGACY_SAVE_KEY);
    }
  } catch (err) {
    console.warn('Legacy save migration skipped:', err);
  }
}

export async function getActiveSlotId(): Promise<SaveSlotId> {
  try {
    const stored = await idbGet<string>(ACTIVE_SLOT_KEY);
    if (isValidSlotId(stored)) return stored;
    return 'slot_1';
  } catch {
    return 'slot_1';
  }
}

export async function setActiveSlotId(slotId: SaveSlotId): Promise<void> {
  try {
    await idbPut(ACTIVE_SLOT_KEY, slotId);
  } catch (err) {
    console.warn('Failed to persist active slot id:', err);
  }
}

export async function saveSlotState(
  slotId: SaveSlotId,
  state: GameState,
  opts?: { forceBackup?: boolean },
): Promise<void> {
  try {
    const existing = await readValidRecord(slotId);
    const now = Date.now();
    const expiresAt = now + SAVE_RETENTION_MS;

    let autoBackup = existing?.autoBackup;
    const shouldCreateBackup =
      Boolean(opts?.forceBackup) ||
      !autoBackup ||
      state.year !== autoBackup.year ||
      Math.floor(state.day / 30) > Math.floor(autoBackup.day / 30) ||
      (state.phase === 'offseason' && autoBackup.state.phase !== 'offseason');

    if (shouldCreateBackup) {
      autoBackup = {
        label: `${state.year}년 ${state.day}일차 (${phaseLabel(state.phase)})`,
        year: state.year,
        day: state.day,
        savedAt: now,
        state,
      };
    }

    const record: SaveSlotRecord = {
      slotId,
      state,
      updatedAt: now,
      expiresAt,
      summary: buildSummary(slotId, state, now, expiresAt),
      autoBackup,
    };
    await idbPut(slotId, record);
  } catch (err) {
    console.warn('IndexedDB slot save failed:', err);
  }
}

export async function loadSlotState(slotId: SaveSlotId): Promise<GameState | null> {
  await migrateLegacySaveIfNeeded();
  const record = await readValidRecord(slotId);
  return record?.state ?? null;
}

export async function listSaveSlots(): Promise<Array<{ slotId: SaveSlotId; summary: SaveSlotSummary | null }>> {
  await migrateLegacySaveIfNeeded();
  const results = await Promise.all(
    SAVE_SLOT_IDS.map(async (slotId) => {
      const record = await readValidRecord(slotId);
      return {
        slotId,
        summary: record ? toPublicSummary(record) : null,
      };
    }),
  );
  return results;
}

export async function loadActiveSlot(): Promise<{ slotId: SaveSlotId; state: GameState | null }> {
  await migrateLegacySaveIfNeeded();
  const activeId = await getActiveSlotId();
  const activeRecord = await readValidRecord(activeId);
  if (activeRecord) {
    return { slotId: activeId, state: activeRecord.state };
  }
  // Fallback to first occupied slot if active slot is empty/expired
  for (const slotId of SAVE_SLOT_IDS) {
    if (slotId === activeId) continue;
    const record = await readValidRecord(slotId);
    if (record) {
      await setActiveSlotId(slotId);
      return { slotId, state: record.state };
    }
  }
  return { slotId: activeId, state: null };
}

export async function restoreSlotAutoBackup(slotId: SaveSlotId): Promise<GameState | null> {
  const record = await readValidRecord(slotId);
  if (!record?.autoBackup?.state) return null;
  const restored = record.autoBackup.state;
  const now = Date.now();
  const expiresAt = now + SAVE_RETENTION_MS;
  const updated: SaveSlotRecord = {
    slotId,
    state: restored,
    updatedAt: now,
    expiresAt,
    summary: buildSummary(slotId, restored, now, expiresAt),
    autoBackup: record.autoBackup,
  };
  await idbPut(slotId, updated);
  return restored;
}

export async function deleteSlot(slotId: SaveSlotId): Promise<void> {
  try {
    await idbDelete(slotId);
  } catch (err) {
    console.warn('IndexedDB slot delete failed:', err);
  }
}

// Legacy compatibility wrappers delegating to the active slot
export async function saveGameState(state: GameState): Promise<void> {
  const activeId = await getActiveSlotId();
  await saveSlotState(activeId, state);
}

export async function loadGameState(): Promise<GameState | null> {
  const { state } = await loadActiveSlot();
  return state;
}

export async function clearGameState(): Promise<void> {
  const activeId = await getActiveSlotId();
  await deleteSlot(activeId);
}

export function exportGameJson(state: GameState): void {
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `k-baseball-gm-${state.year}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importGameJson(file: File, slotId?: SaveSlotId): Promise<GameState> {
  const text = await file.text();
  const parsed = JSON.parse(text) as GameState;
  if (!parsed || !Array.isArray(parsed.teams) || !Array.isArray(parsed.players)) {
    throw new Error('올바른 세이브 JSON 파일이 아닙니다.');
  }
  const targetSlot = slotId ?? (await getActiveSlotId());
  await saveSlotState(targetSlot, parsed, { forceBackup: true });
  return parsed;
}
