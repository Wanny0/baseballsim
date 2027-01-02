import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BatterPosition, Coach, CorpSpecialty, GameLogSummary, GameState, LiveMatchTactic, NamingSponsor, StadiumNamingDeal, Strategy, SubSponsorDeal, UnlockId } from './types/game';
import { autoSetLineupAndRotation, clamp, createNewGame, preserveAndPatchLineupAndRotation, uid } from './sim/generator';
import {
  FUTURES_COMPLEX_COSTS,
  LANDMARK_COSTS,
  LANDMARK_STAGE_NAMES,
  MAX_STATUES,
  MUSEUM_COSTS,
  PlayerRatingPatch,
  SPORTS_SCIENCE_COSTS,
  STATUE_COST,
  TRAVEL_UPGRADE_COSTS,
  YOUTH_ACADEMY_COSTS,
  activateOwnCorporationSponsor,
  runOwnCorpAction,
  advanceAiDraftPicks,
  advanceOffseasonMonth,
  advancePostseason,
  advancePostseasonGame,
  applyAiRosterAutoFix,
  applyApSupportGrant,
  applyEmergencyRehab,
  applyMentalCare,
  applyRivalTransferPenalty,
  applySpecialTraining,
  bidVipOverseasStar,
  businessUpgradeCost,
  buyoutAiCoach,
  calcShortTermTradePenalty,
  calcSigningBonus,
  changePrimaryPosition,
  checkManagerRequestFulfillment,
  claimAchievementReward,
  claimSeasonQuest,
  dismissHofCandidate,
  editPlayerRatings,
  ensureDraftPicks,
  extendPlayerContract,
  formatCash,
  foundOwnCorporation,
  getAchievementStatuses,
  getDraftSlotOwner,
  getFanLoyaltyFloor,
  getSeasonQuestProgress,
  getYouthAcademyLevel,
  isDraftPickTradable,
  playUserLiveDay,
  proposeRetirement,
  pushMediaArticle,
  refreshCoachMarket,
  relocateUserTeam,
  resolveFaCompOffer,
  respondCoachDemand,
  respondCoachPoachOffer,
  respondContractDemand,
  respondPlayerDemand,
  respondOverseasReturnOffer,
  respondPostingRequest,
  respondRetiredCoachOffer,
  retirePlayerNumber,
  runDraftLottery,
  runSpringCamp,
  sanitizeGameState,
  scoutInternationalAmateurs,
  signFreeAgentWithComp,
  signInternationalAmateur,
  simulateDays,
  sortCoachesByRole,
  startNextSeason,
  trainCoachOverseas,
  transferUserToTeam,
  updateOwnCorporation,
  upgradeFacilityCost,
  upgradeOwnCorporation,
} from './sim/engine';
import { REGIONS, formatTeamFullName } from './data/world';
import { TeamLogo } from './components/TeamVisuals';
import {
  SaveSlotId,
  SaveSlotSummary,
  deleteSlot,
  exportGameJson,
  importGameJson,
  listSaveSlots,
  loadActiveSlot,
  loadSlotState,
  requestPersistentStorage,
  restoreSlotAutoBackup,
  saveSlotState,
  setActiveSlotId,
} from './storage/db';
import { KoreaMapFounding } from './components/KoreaMapFounding';
import { HomeTab } from './components/HomeTab';
import { ManageTab } from './components/ManageTab';
import { RosterTab } from './components/RosterTab';
import { MarketTab } from './components/MarketTab';
import { RecordsTab } from './components/RecordsTab';
import { Home, Briefcase, Users, ArrowLeftRight, BarChart3, Settings, Volume2, VolumeX, Save, RotateCcw, FolderOpen, Trophy, ArrowUp } from 'lucide-react';
import { OptionsModal } from './components/OptionsModal';
import { PremiumStoreModal } from './components/PremiumStoreModal';
import { QuestUnlockModal } from './components/QuestUnlockModal';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { ClubTransferModal } from './components/ClubTransferModal';
import { LiveMatchModal } from './components/LiveMatchModal';
import { OnboardingModal } from './components/OnboardingModal';
import { playSound, setSoundConfig } from './audio/sound';
import { initBackNavigation } from './utils/backNav';
import {
  BillingEntitlements,
  activateProTrial,
  getProTrialRemainingMs,
  isProActive,
  loadEntitlements,
  purchaseProPack,
  restorePurchases,
  setTestProPack,
} from './utils/billing';
import { MetaProgress, loadMetaProgress, purchaseUnlockWithAp, spendAchievementPoints } from './utils/unlocks';

type Tab = 'home' | 'manage' | 'roster' | 'market' | 'records';

const slotBadgeLabel = (slotId: SaveSlotId): string => {
  if (slotId === 'slot_1') return 'S1';
  if (slotId === 'slot_2') return 'S2';
  return 'S3';
};

export default function App() {
  const [state, setState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [showProStore, setShowProStore] = useState(false);
  const [showQuestHub, setShowQuestHub] = useState(false);
  const [entitlements, setEntitlements] = useState<BillingEntitlements>(() => loadEntitlements());
  const proUnlocked = isProActive(entitlements);
  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [showSaveSlots, setShowSaveSlots] = useState(false);
  const [showClubTransfer, setShowClubTransfer] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [liveMatchView, setLiveMatchView] = useState<{
    log: GameLogSummary;
    isReplay?: boolean;
    mode?: 'regular' | 'postseason';
    tactic?: LiveMatchTactic;
  } | null>(null);
  const [activeSlotId, setActiveSlotIdState] = useState<SaveSlotId>('slot_1');
  const [slots, setSlots] = useState<Array<{ slotId: SaveSlotId; summary: SaveSlotSummary | null }>>([
    { slotId: 'slot_1', summary: null },
    { slotId: 'slot_2', summary: null },
    { slotId: 'slot_3', summary: null },
  ]);
  const [creatingInSlot, setCreatingInSlot] = useState<SaveSlotId | null>(null);
  const [tradePreset, setTradePreset] = useState<{ playerId: string; nonce: number } | null>(null);

  const tabHistoryRef = useRef<Tab[]>([]);
  const lastBackPressRef = useRef<number>(0);
  const previousStateRef = useRef<GameState | null>(null);

  // Refs so the single global popstate listener always sees latest state
  const stateRef = useRef<GameState | null>(null);
  const tabRef = useRef<Tab>('home');
  const creatingInSlotRef = useRef<SaveSlotId | null>(null);
  const showSaveSlotsRef = useRef(false);
  stateRef.current = state;
  tabRef.current = tab;
  creatingInSlotRef.current = creatingInSlot;
  showSaveSlotsRef.current = showSaveSlots;

  const showToast = useCallback((msg: string, durationMs = 2400) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), durationMs);
  }, []);

  const refreshSlots = useCallback(async () => {
    const list = await listSaveSlots();
    setSlots(list);
  }, []);

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 380);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigateTab = useCallback((nextTab: Tab) => {
    setTab((cur) => {
      if (cur !== nextTab) {
        tabHistoryRef.current = [...tabHistoryRef.current.slice(-19), cur];
      }
      return nextTab;
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (nextTab === 'roster' || nextTab === 'manage') {
      const curState = stateRef.current;
      if (curState && curState.archives.length === 0 && !curState.quickstartDismissed) {
        const key = nextTab === 'roster' ? 'roster' : 'manage';
        if (!curState.quickstartSteps?.[key]) {
          const next = structuredClone(curState);
          next.quickstartSteps = { ...(next.quickstartSteps ?? {}), [key]: true };
          setState(next);
        }
      }
    }
  }, []);

  const handlePlayLiveDay = (tactic: LiveMatchTactic = 'default') => {
    const cur = stateRef.current;
    if (!cur) return;
    const uTeam = cur.teams.find((t) => t.id === cur.userTeamId);
    if (!uTeam) return;
    const firstCnt = cur.players.filter((p) => p.teamId === uTeam.id && p.rosterLevel === 1).length;
    if (firstCnt > 28) {
      playSound('alert');
      setToast(`1군 엔트리 초과 (${firstCnt}/28명)! 28명 이하로 정리해 주세요.`);
      return;
    }
    const { state: next, userLog } = playUserLiveDay(structuredClone(cur), tactic);
    commit(next);
    if (userLog) {
      setLiveMatchView({ log: userLog, isReplay: false, mode: 'regular', tactic });
    } else {
      playSound('bat');
    }
  };

  const handlePlayPostseasonGame = (tactic: LiveMatchTactic = 'default') => {
    const cur = stateRef.current;
    if (!cur) return;
    const uTeam = cur.teams.find((t) => t.id === cur.userTeamId);
    if (!uTeam) return;
    const firstCnt = cur.players.filter((p) => p.teamId === uTeam.id && p.rosterLevel === 1).length;
    if (firstCnt > 28) {
      playSound('alert');
      setToast(`1군 엔트리 초과 (${firstCnt}/28명)! 28명 이하로 정리해 주세요.`);
      return;
    }
    const { state: next, gameLog } = advancePostseasonGame(structuredClone(cur), tactic);
    commit(next);
    if (gameLog) {
      setLiveMatchView({ log: gameLog, isReplay: false, mode: 'postseason', tactic });
    }
  };

  const handleGoTradeWithPlayer = (playerId: string) => {
    setTradePreset({ playerId, nonce: Date.now() });
    navigateTab('market');
  };

  const handleChangePrimaryPosition = (playerId: string, pos: BatterPosition) => {
    if (!state) return;
    const next = structuredClone(state);
    const res = changePrimaryPosition(next, playerId, pos);
    playSound(res.ok ? 'click' : 'alert');
    commit(next, res.message);
  };

  const handlePurchaseProPack = () => {
    const ent = purchaseProPack();
    setEntitlements(ent);
    playSound('win');
    showToast('PRO 에디션이 영구 해제되었습니다! 모든 커스텀 옵션을 사용할 수 있습니다.', 3200);
    setShowProStore(false);
  };

  const handleRestoreProPack = () => {
    const res = restorePurchases();
    setEntitlements(res.entitlements);
    if (res.ok) {
      playSound('win');
      showToast(res.message);
      setShowProStore(false);
    } else {
      playSound('alert');
      showToast(res.message);
    }
  };

  const handleToggleTestPro = (unlocked: boolean) => {
    const ent = setTestProPack(unlocked);
    setEntitlements(ent);
    playSound(unlocked ? 'win' : 'click');
    showToast(unlocked ? '테스트용 PRO 에디션 언락이 활성화되었습니다.' : '테스트용 PRO 에디션 언락이 해제되었습니다.');
  };

  const handleClaimSeasonQuest = (questId: string) => {
    if (!state) return;
    const next = structuredClone(state);
    const res = claimSeasonQuest(next, questId);
    setMeta(loadMetaProgress());
    playSound(res.ok ? 'win' : 'alert');
    commit(next, res.message, { forceSave: res.ok });
  };

  const handleClaimAchievement = (achId: string) => {
    if (!state) return;
    const next = structuredClone(state);
    const res = claimAchievementReward(next, achId);
    setMeta(loadMetaProgress());
    playSound(res.ok ? 'win' : 'alert');
    commit(next, res.message, { forceSave: res.ok });
  };

  const handlePurchaseUnlock = (id: UnlockId) => {
    const res = purchaseUnlockWithAp(id);
    setMeta(res.meta);
    if (!res.ok) {
      playSound('alert');
      showToast(res.message);
      return;
    }
    playSound('win');
    if (state) {
      const next = structuredClone(state);
      const perks = new Set<UnlockId>([...(next.unlockedPerks ?? []), ...res.meta.unlockedIds]);
      next.unlockedPerks = [...perks];
      commit(next, res.message, { forceSave: true });
    } else {
      showToast(res.message);
    }
  };

  const handleRedeemProTrial = () => {
    if (entitlements.proPackUnlocked) {
      showToast('이미 PRO 에디션을 영구 보유 중입니다.');
      return;
    }
    const spend = spendAchievementPoints(80);
    setMeta(spend.meta);
    if (!spend.ok) {
      playSound('alert');
      showToast(spend.message);
      return;
    }
    const nextEnt = activateProTrial(24);
    setEntitlements(nextEnt);
    playSound('win');
    showToast('PRO 에디션 24시간 체험이 활성화되었습니다!', 3200);
  };

  const handleRedeemApSupport = () => {
    if (!state) return;
    const next = structuredClone(state);
    const res = applyApSupportGrant(next);
    setMeta(loadMetaProgress());
    playSound(res.ok ? 'deal' : 'alert');
    commit(next, res.message, { forceSave: res.ok });
  };

  const handleEditPlayerRatings = (playerId: string, patch: PlayerRatingPatch) => {
    if (!state) return;
    const next = structuredClone(state);
    const res = editPlayerRatings(next, playerId, patch);
    playSound(res.ok ? 'deal' : 'alert');
    commit(next, res.message, { forceSave: res.ok });
  };

  const handleTransferClub = (targetTeamId: string) => {
    if (!state) return;
    const next = structuredClone(state);
    const res = transferUserToTeam(next, targetTeamId);
    if (!res.ok) {
      playSound('alert');
      showToast(res.message);
      return;
    }
    playSound('win');
    setShowClubTransfer(false);
    tabHistoryRef.current = [];
    setTab('home');
    commit(next, res.message, { forceSave: true, forceBackup: true });
  };

  useEffect(() => {
    void requestPersistentStorage();
    loadActiveSlot().then(async ({ slotId, state: saved }) => {
      setActiveSlotIdState(slotId);
      if (saved) {
        const cleaned = sanitizeGameState(saved);
        setSoundConfig({
          enabled: cleaned.options?.soundEnabled ?? true,
          volume: cleaned.options?.soundVolume ?? 0.65,
        });
        setState(cleaned);
        if (!cleaned.onboardingDone && cleaned.archives.length === 0 && cleaned.day === 1) {
          setShowOnboarding(true);
        }
      }
      await refreshSlots();
      setLoading(false);
    });
  }, [refreshSlots]);

  useEffect(() => {
    return initBackNavigation(() => {
      if (creatingInSlotRef.current && previousStateRef.current) {
        setState(previousStateRef.current);
        previousStateRef.current = null;
        setCreatingInSlot(null);
        return true;
      }
      const curState = stateRef.current;
      if (!curState) {
        return false;
      }
      if (curState.fired) {
        if (!showSaveSlotsRef.current) {
          setShowSaveSlots(true);
          return true;
        }
        return false;
      }
      if (tabHistoryRef.current.length > 0) {
        const prev = tabHistoryRef.current.pop()!;
        setTab(prev);
        return true;
      }
      if (tabRef.current !== 'home') {
        setTab('home');
        return true;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2200) {
        return false;
      }
      lastBackPressRef.current = now;
      showToast('한 번 더 뒤로가기를 누르면 종료됩니다.', 2200);
      return true;
    });
  }, [showToast]);

  const commit = (next: GameState, msg?: string, opts?: { slotId?: SaveSlotId; forceSave?: boolean; forceBackup?: boolean }) => {
    const cloned: GameState = { ...next };
    const targetSlot = opts?.slotId ?? activeSlotId;
    setState(cloned);
    setMeta(loadMetaProgress());
    if (opts?.forceSave || cloned.options?.autoSaveEnabled !== false) {
      void saveSlotState(targetSlot, cloned, { forceBackup: opts?.forceBackup }).then(() => refreshSlots());
    }
    if (msg) {
      showToast(msg);
    }
  };

  const handleSelectSlot = async (slotId: SaveSlotId) => {
    const saved = await loadSlotState(slotId);
    if (!saved) {
      showToast('해당 슬롯에 저장된 데이터가 없습니다.');
      await refreshSlots();
      return;
    }
    const cleaned = sanitizeGameState(saved);
    setSoundConfig({
      enabled: cleaned.options?.soundEnabled ?? true,
      volume: cleaned.options?.soundVolume ?? 0.65,
    });
    await setActiveSlotId(slotId);
    setActiveSlotIdState(slotId);
    setState(cleaned);
    previousStateRef.current = null;
    setCreatingInSlot(null);
    tabHistoryRef.current = [];
    setTab('home');
    setShowSaveSlots(false);
    await refreshSlots();
    showToast(`슬롯 ${slotId === 'slot_1' ? 1 : slotId === 'slot_2' ? 2 : 3} 구단을 불러왔습니다.`);
  };

  const handleSaveCurrentToSlot = async (slotId: SaveSlotId) => {
    if (!state) return;
    await saveSlotState(slotId, state, { forceBackup: true });
    await refreshSlots();
    const num = slotId === 'slot_1' ? 1 : slotId === 'slot_2' ? 2 : 3;
    showToast(`슬롯 ${num}에 저장 및 월간 백업 갱신 완료!`);
  };

  const handleNewClubInSlot = (slotId: SaveSlotId) => {
    previousStateRef.current = state;
    setCreatingInSlot(slotId);
    setShowSaveSlots(false);
    setState(null);
  };

  const handleRestoreBackup = async (slotId: SaveSlotId) => {
    const restored = await restoreSlotAutoBackup(slotId);
    if (!restored) {
      showToast('복구할 월간 백업이 없습니다.');
      return;
    }
    const cleaned = sanitizeGameState(restored);
    setSoundConfig({
      enabled: cleaned.options?.soundEnabled ?? true,
      volume: cleaned.options?.soundVolume ?? 0.65,
    });
    await setActiveSlotId(slotId);
    setActiveSlotIdState(slotId);
    setState(cleaned);
    previousStateRef.current = null;
    setCreatingInSlot(null);
    tabHistoryRef.current = [];
    setTab('home');
    setShowSaveSlots(false);
    await refreshSlots();
    showToast('월간 자동 백업 시점으로 복구되었습니다!');
  };

  const handleDeleteSlot = async (slotId: SaveSlotId) => {
    await deleteSlot(slotId);
    const updated = await listSaveSlots();
    setSlots(updated);
    if (slotId === activeSlotId) {
      const nextOccupied = updated.find((s) => s.summary !== null);
      if (nextOccupied) {
        await handleSelectSlot(nextOccupied.slotId);
      } else {
        setState(null);
        setShowSaveSlots(false);
      }
    }
    showToast(`슬롯 ${slotId === 'slot_1' ? 1 : slotId === 'slot_2' ? 2 : 3} 세이브를 삭제했습니다.`);
  };

  const handleToggleAutoSave = (enabled: boolean) => {
    if (!state) return;
    const curOpts = state.options ?? { allowManualLineup: false, regionalFirstPick: true, cannotBeFired: false };
    const next = structuredClone(state);
    next.options = { ...curOpts, autoSaveEnabled: enabled };
    commit(
      next,
      enabled ? '자동 저장 ON (30일 보관 · 월간 백업)' : '자동 저장 OFF (수동 저장만 적용)',
      { forceSave: true },
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        세이브 데이터를 불러오는 중...
      </div>
    );
  }

  if (!state) {
    const targetSlot = creatingInSlot ?? activeSlotId;
    return (
      <>
        <KoreaMapFounding
          targetSlotId={targetSlot}
          savedSlots={slots}
          onLoadSlot={(slotId) => void handleSelectSlot(slotId)}
          onCancel={
            creatingInSlot && previousStateRef.current
              ? () => {
                  setState(previousStateRef.current);
                  previousStateRef.current = null;
                  setCreatingInSlot(null);
                }
              : undefined
          }
          onCreate={async (config) => {
            const fresh = createNewGame(config);
            fresh.onboardingDone = false;
            await setActiveSlotId(targetSlot);
            setActiveSlotIdState(targetSlot);
            previousStateRef.current = null;
            setCreatingInSlot(null);
            tabHistoryRef.current = [];
            setTab('home');
            setShowOnboarding(true);
            commit(fresh, `슬롯 ${targetSlot === 'slot_1' ? 1 : targetSlot === 'slot_2' ? 2 : 3}에 신생 구단 창단 완료!`, {
              slotId: targetSlot,
              forceSave: true,
              forceBackup: true,
            });
          }}
        />
        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-100 text-slate-950 font-bold text-xs shadow-xl">
            {toast}
          </div>
        )}
      </>
    );
  }

  const userTeam = state.teams.find((t) => t.id === state.userTeamId)!;

  if (state.fired) {
    const activeSummary = slots.find((s) => s.slotId === activeSlotId)?.summary;
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-slate-900 border border-rose-500/40 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="text-4xl">📋</div>
          <h1 className="text-xl font-black text-rose-400">단장 해임</h1>
          <p className="text-xs text-slate-300 leading-relaxed">{state.firedReason ?? '재정 악화 또는 성적 부진으로 이사회가 단장을 해임했습니다.'}</p>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
            <div>운영 시즌: <b>{state.archives.length}시즌</b></div>
            <div>통산 우승: <b className="text-amber-300">{userTeam.championships}회</b></div>
            <div>최종 자금: <b className="text-rose-400">{formatCash(userTeam.finances.cash, 1)}</b></div>
          </div>
          <div className="space-y-2">
            {activeSummary?.hasAutoBackup && (
              <button
                onClick={() => void handleRestoreBackup(activeSlotId)}
                className="w-full py-2.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                월간 백업으로 복구 ({activeSummary.autoBackupLabel})
              </button>
            )}
            <button
              onClick={() => setShowSaveSlots(true)}
              className="w-full py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5" /> 세이브 슬롯 관리 (다른 구단 불러오기)
            </button>
            <button
              onClick={async () => {
                await deleteSlot(activeSlotId);
                await refreshSlots();
                previousStateRef.current = null;
                setCreatingInSlot(activeSlotId);
                setState(null);
              }}
              className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
            >
              이 슬롯에서 새 구단 창단
            </button>
          </div>
        </div>
        {showSaveSlots && (
          <SaveSlotsModal
            activeSlotId={activeSlotId}
            slots={slots}
            hasActiveGame={false}
            autoSaveEnabled={state.options?.autoSaveEnabled !== false}
            onToggleAutoSave={handleToggleAutoSave}
            onSelectSlot={(slotId) => void handleSelectSlot(slotId)}
            onSaveCurrentToSlot={(slotId) => void handleSaveCurrentToSlot(slotId)}
            onNewClubInSlot={handleNewClubInSlot}
            onRestoreBackup={(slotId) => void handleRestoreBackup(slotId)}
            onDeleteSlot={(slotId) => void handleDeleteSlot(slotId)}
            onClose={() => setShowSaveSlots(false)}
          />
        )}
      </div>
    );
  }

  const isChampion =
    state.phase === 'offseason' && state.archives[0]?.championName === userTeam.branding.fullName;
  const teamMood: 'champion' | 'postseason' | 'hot' | 'slump' | 'steady' = isChampion
    ? 'champion'
    : state.phase === 'postseason'
    ? 'postseason'
    : userTeam.record.streak >= 3
    ? 'hot'
    : userTeam.record.streak <= -3
    ? 'slump'
    : 'steady';
  const primary = userTeam.branding.primaryColor;
  const secondary = userTeam.branding.secondaryColor;
  const ambientBg =
    teamMood === 'champion'
      ? `radial-gradient(ellipse 90% 48% at 15% 0%, ${primary}66 0%, transparent 65%), radial-gradient(ellipse 75% 42% at 88% 8%, rgba(251,191,36,0.34) 0%, transparent 62%), radial-gradient(ellipse 70% 45% at 50% 100%, rgba(245,158,11,0.2) 0%, transparent 68%), #060b16`
      : teamMood === 'postseason'
      ? `radial-gradient(ellipse 85% 45% at 12% 0%, ${primary}59 0%, transparent 65%), radial-gradient(ellipse 70% 42% at 90% 10%, rgba(245,158,11,0.26) 0%, transparent 60%), radial-gradient(ellipse 70% 40% at 50% 100%, ${secondary}1f 0%, transparent 68%), #060b16`
      : teamMood === 'hot'
      ? `radial-gradient(ellipse 85% 48% at 12% 0%, ${primary}61 0%, transparent 65%), radial-gradient(ellipse 70% 40% at 92% 10%, rgba(16,185,129,0.24) 0%, transparent 62%), radial-gradient(ellipse 65% 42% at 50% 100%, ${secondary}24 0%, transparent 70%), #060b16`
      : teamMood === 'slump'
      ? `radial-gradient(ellipse 85% 48% at 12% 0%, ${primary}33 0%, transparent 68%), radial-gradient(ellipse 75% 42% at 90% 10%, rgba(71,85,105,0.32) 0%, transparent 65%), radial-gradient(ellipse 70% 45% at 50% 100%, rgba(30,41,59,0.4) 0%, transparent 70%), #050911`
      : `radial-gradient(ellipse 85% 48% at 12% 0%, ${primary}52 0%, transparent 66%), radial-gradient(ellipse 65% 38% at 90% 8%, ${secondary}24 0%, transparent 62%), radial-gradient(ellipse 60% 38% at 50% 100%, ${primary}24 0%, transparent 70%), #060b16`;

  const questClaimableCount = (state.seasonQuests ?? []).filter(
    (q) => !q.claimed && getSeasonQuestProgress(state, q).completed,
  ).length;
  const achClaimableCount = getAchievementStatuses(state).filter((a) => !a.claimed && a.cur >= a.goal).length;
  const questHubBadge = questClaimableCount + achClaimableCount;

  return (
    <div
      className="min-h-screen text-slate-100 stadium-bg-grid transition-all duration-700"
      style={{ backgroundColor: '#060b16', backgroundImage: ambientBg, backgroundAttachment: 'fixed' }}
    >
      <div className="max-w-lg mx-auto min-h-screen flex flex-col">
        {/* Top Slim Header */}
        <header
          className="sticky top-0 z-20 bg-slate-950/75 backdrop-blur-md border-b px-4 py-2 flex items-center justify-between transition-colors duration-500"
          style={{
            borderBottomColor: `${primary}66`,
            boxShadow: `inset 0 2px 0 ${primary}`,
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamLogo branding={userTeam.branding} size={38} />
            <span className="font-bold text-sm truncate">{userTeam.branding.fullName}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-sky-300">
              {state.phase === 'regular'
                ? `${userTeam.record.wins + userTeam.record.losses + userTeam.record.draws}/144G`
                : state.phase === 'postseason'
                ? 'PS'
                : '오프'}
            </span>
            <div className="text-[11px] font-semibold text-emerald-300">
              {state.year} · {formatCash(userTeam.finances.cash, 0, true)}
            </div>
            <button
              onClick={() => {
                playSound('click');
                setShowQuestHub(true);
              }}
              aria-label="퀘스트 및 업적 해금"
              title={`퀘스트·해금 (보유 ${meta.ap} AP)`}
              className="relative px-1.5 py-1 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300 hover:text-amber-100 flex items-center gap-1"
            >
              <Trophy className="w-3.5 h-3.5" />
              {questHubBadge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {questHubBadge}
                </span>
              )}
            </button>
            <button
              onClick={() => {
                playSound('click');
                setShowSaveSlots(true);
              }}
              aria-label="세이브 슬롯 관리"
              title="세이브 슬롯 (3슬롯 · 월간 백업)"
              className="px-1.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-emerald-300 hover:text-white flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="text-[10px] font-black">{slotBadgeLabel(activeSlotId)}</span>
            </button>
            <button
              onClick={() => {
                const curOpts = state.options ?? { allowManualLineup: false, regionalFirstPick: true, cannotBeFired: false };
                const nextOn = !(curOpts.soundEnabled ?? true);
                const vol = curOpts.soundVolume ?? 0.65;
                setSoundConfig({ enabled: nextOn, volume: vol });
                const next = structuredClone(state);
                next.options = { ...curOpts, soundEnabled: nextOn, soundVolume: vol };
                if (nextOn) playSound('click');
                commit(next, nextOn ? '효과음 ON' : '효과음 음소거');
              }}
              aria-label="효과음 토글"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            >
              {(state.options?.soundEnabled ?? true) ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
            <button onClick={() => setShowOptions(true)} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 pt-3 pb-24">
          {tab === 'home' && (
            <HomeTab
              state={state}
              userTeam={userTeam}
              onSimDays={(days) => {
                const firstCnt = state.players.filter((p) => p.teamId === userTeam.id && p.rosterLevel === 1).length;
                if (firstCnt > 28) {
                  playSound('alert');
                  setToast(`1군 엔트리 초과 (${firstCnt}/28명)! 28명 이하로 정리해 주세요.`);
                  return;
                }
                const next = simulateDays(structuredClone(state), days);
                const latest = next.recentLogs[0];
                if (latest && (latest.homeId === userTeam.id || latest.awayId === userTeam.id)) {
                  const hasHr = latest.highlights.some((h) => h.includes('홈런') || h.includes('HR'));
                  const userWon =
                    (latest.homeId === userTeam.id && latest.homeScore > latest.awayScore) ||
                    (latest.awayId === userTeam.id && latest.awayScore > latest.homeScore);
                  const userLost =
                    (latest.homeId === userTeam.id && latest.homeScore < latest.awayScore) ||
                    (latest.awayId === userTeam.id && latest.awayScore < latest.homeScore);
                  if (hasHr && userWon) playSound('homerun');
                  else if (userWon) playSound('win');
                  else if (userLost) playSound('loss');
                  else playSound('bat');
                } else {
                  playSound('bat');
                }
                commit(next);
              }}
              onPlayLiveDay={handlePlayLiveDay}
              onAdvancePostseason={() => {
                const firstCnt = state.players.filter((p) => p.teamId === userTeam.id && p.rosterLevel === 1).length;
                if (firstCnt > 28) {
                  playSound('alert');
                  setToast(`1군 엔트리 초과 (${firstCnt}/28명)! 28명 이하로 정리해 주세요.`);
                  return;
                }
                const prevArchives = state.archives.length;
                const next = advancePostseason(structuredClone(state));
                if (
                  next.archives.length > prevArchives &&
                  next.archives[0]?.championName === userTeam.branding.fullName
                ) {
                  playSound('champion');
                } else {
                  playSound('win');
                }
                commit(next);
              }}
              onPlayPostseasonGame={handlePlayPostseasonGame}
              onAdvanceOffseasonMonth={() => {
                const next = advanceOffseasonMonth(structuredClone(state));
                const m = next.offseasonMonthsDone ?? 1;
                commit(next, `스토브리그 ${m}/2개월 진행 완료`);
              }}
              onStartNextSeason={() => {
                const next = startNextSeason(structuredClone(state));
                playSound('win');
                commit(next, `${next.year} 시즌 개막!`);
              }}
              onGoTab={navigateTab}
              onOpenOnboarding={() => setShowOnboarding(true)}
              onDismissQuickstart={() => {
                const next = structuredClone(state);
                next.quickstartDismissed = true;
                commit(next, '첫 시즌 체크리스트를 닫았습니다.', { forceSave: true });
              }}
              onReplayLog={(log) => setLiveMatchView({ log, isReplay: true })}
              onAutoFixRoster={() => {
                const next = structuredClone(state);
                const res = applyAiRosterAutoFix(next, next.userTeamId);
                commit(next, `AI 1군 엔트리 자동 정리 (말소 ${res.demoted}명 · 콜업 ${res.calledUp}명)`);
              }}
              onRespondCoachPoach={(offerId, retain) => {
                const next = structuredClone(state);
                const msg = respondCoachPoachOffer(next, offerId, retain);
                commit(next, msg);
              }}
              onRespondCoachDemand={(demandId, accept) => {
                const next = structuredClone(state);
                const res = respondCoachDemand(next, demandId, accept);
                playSound(res.ok ? (accept ? 'deal' : 'click') : 'alert');
                commit(next, res.message);
              }}
              onRespondContractDemand={(demandId, action) => {
                const next = structuredClone(state);
                const res = respondContractDemand(next, demandId, action);
                playSound(res.ok ? (action === 'reject' ? 'alert' : 'deal') : 'alert');
                commit(next, res.message);
              }}
              onRespondRetiredCoach={(offerId, hire) => {
                const next = structuredClone(state);
                const msg = respondRetiredCoachOffer(next, offerId, hire);
                playSound(hire ? 'deal' : 'click');
                commit(next, msg);
              }}
              onRespondPlayerDemand={(demandId, action) => {
                const next = structuredClone(state);
                const msg = respondPlayerDemand(next, demandId, action);
                if (action === 'promisePlay') {
                  checkManagerRequestFulfillment(next);
                }
                commit(next, msg);
              }}
              onRespondPosting={(reqId, approve) => {
                const next = structuredClone(state);
                const msg = respondPostingRequest(next, reqId, approve);
                playSound(approve ? 'deal' : 'alert');
                commit(next, msg);
              }}
              onRespondOverseasReturn={(offerId, accept) => {
                const next = structuredClone(state);
                const res = respondOverseasReturnOffer(next, offerId, accept);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onRetireNumber={(candId, customNumber) => {
                const next = structuredClone(state);
                const msg = retirePlayerNumber(next, candId, customNumber);
                playSound(msg.includes('이미') ? 'alert' : 'win');
                commit(next, msg);
              }}
              onDismissHof={(candId) => {
                const next = structuredClone(state);
                dismissHofCandidate(next, candId);
                commit(next, '영구결번 지정을 보류했습니다.');
              }}
              onResolveFaComp={(offerId, pickedPlayerId) => {
                const next = structuredClone(state);
                const msg = resolveFaCompOffer(next, offerId, pickedPlayerId);
                playSound('deal');
                commit(next, msg);
              }}
              onGoTradePlayer={handleGoTradeWithPlayer}
              onChangePrimaryPosition={handleChangePrimaryPosition}
              onEmergencyRehab={(playerId) => {
                const next = structuredClone(state);
                const res = applyEmergencyRehab(next, playerId);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              proUnlocked={proUnlocked}
              onOpenProStore={() => setShowProStore(true)}
              onEditPlayerRatings={handleEditPlayerRatings}
              metaAp={meta.ap}
              onClaimSeasonQuest={handleClaimSeasonQuest}
              onOpenQuestHub={() => setShowQuestHub(true)}
            />
          )}

          {tab === 'manage' && (
            <ManageTab
              state={state}
              userTeam={userTeam}
              onAcceptNamingSponsor={(sponsor: NamingSponsor) => {
                if (sponsor.unlocked === false) return;
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const changed = t.namingSponsor.isOwnCorp || t.namingSponsor.name !== sponsor.name;
                let penaltyMsg = '';
                if (changed && !t.namingSponsor.isOwnCorp && t.namingSponsor.tier > 1 && t.namingSponsor.yearsLeft > 0) {
                  const penalty = Math.round(t.namingSponsor.annualSupport * t.namingSponsor.yearsLeft * 0.35 * 10) / 10;
                  t.finances.cash = Math.round((t.finances.cash - penalty) * 10) / 10;
                  t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + penalty) * 10) / 10;
                  t.fanLoyalty = clamp(t.fanLoyalty - 4, getFanLoyaltyFloor(t), 100);
                  penaltyMsg = ` (위약금 ${penalty}억, 팬심 -4)`;
                  next.notifications.unshift({ id: uid('n'), day: next.day, text: `[스폰서 해지] 기존 모기업 중도 해지 위약금 ${penalty}억 발생`, type: 'warn' });
                }
                t.namingSponsor = sponsor;
                const regShort = REGIONS.find((r) => r.id === t.regionId)?.shortName ?? '';
                t.branding.fullName = formatTeamFullName(regShort, sponsor.name, t.branding.baseName);
                if (changed && sponsor.tier > 1 && !penaltyMsg) {
                  t.fanLoyalty = clamp(t.fanLoyalty - 3, getFanLoyaltyFloor(t), 100);
                }
                playSound('deal');
                commit(next, `모기업 계약 완료: ${t.branding.fullName}${penaltyMsg}`);
              }}
              onFoundOwnCorp={(name, industry, specialty, regionId) => {
                const next = structuredClone(state);
                const res = foundOwnCorporation(next, name, industry, specialty, regionId);
                playSound(res.ok ? 'champion' : 'alert');
                commit(next, res.message);
              }}
              onUpgradeOwnCorp={() => {
                const next = structuredClone(state);
                const res = upgradeOwnCorporation(next);
                playSound(res.ok ? 'champion' : 'alert');
                commit(next, res.message);
              }}
              onUpdateOwnCorp={(patch) => {
                const next = structuredClone(state);
                const res = updateOwnCorporation(next, patch);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onActivateOwnCorp={() => {
                const next = structuredClone(state);
                const res = activateOwnCorporationSponsor(next);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onRunCorpAction={(kind) => {
                const next = structuredClone(state);
                const res = runOwnCorpAction(next, kind);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onRelocateTeam={(regionId, newBaseName) => {
                const next = structuredClone(state);
                const res = relocateUserTeam(next, regionId, newBaseName);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onAcceptStadiumDeal={(deal: StadiumNamingDeal) => {
                if (deal.unlocked === false) return;
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                t.stadiumDeal = deal;
                playSound('deal');
                commit(next, `구장명 변경: ${deal.stadiumFullName}`);
              }}
              onAcceptSubSponsor={(deal: SubSponsorDeal) => {
                if (deal.unlocked === false) return;
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                t.subSponsors = [...t.subSponsors.filter((x) => x.slot !== deal.slot), deal];
                playSound('deal');
                commit(next, `${deal.sponsorName} 서브 스폰서 체결`);
              }}
              onUpgradeFacility={(kind, parkFactor) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                if (kind === 'dome') {
                  if (t.facilities.dome || t.finances.cash < 180) return;
                  t.finances.cash = Math.round((t.finances.cash - 180) * 10) / 10;
                  t.facilities.dome = true;
                  t.fanLoyalty = clamp(t.fanLoyalty + 8, 10, 100);
                  playSound('deal');
                  commit(next, '돔구장이 완공되었습니다!');
                  return;
                }
                if (kind === 'travel') {
                  const cur = t.facilities.travelLevel ?? 0;
                  if (cur >= 2) return;
                  const cost = TRAVEL_UPGRADE_COSTS[cur];
                  if (t.finances.cash < cost) return;
                  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                  t.facilities.travelLevel = cur + 1;
                  t.fanLoyalty = clamp(t.fanLoyalty + (cur === 1 ? 4 : 1), 10, 100);
                  const label = cur === 1 ? '구단 전용기' : '리무진 구단 버스';
                  pushMediaArticle(next, next.day, 'business', `[구단 투자] ${t.branding.shortName}, ${label} 도입 완료!`, 'pos');
                  playSound('deal');
                  commit(next, `${label} 도입 완료! (-${cost}억, 원정 피로 대폭 감소)`);
                  return;
                }
                if (kind === 'superDome') {
                  if (t.facilities.superDome || !t.facilities.dome || t.facilities.stadiumLevel < 5 || t.finances.cash < 350) return;
                  t.finances.cash = Math.round((t.finances.cash - 350) * 10) / 10;
                  t.facilities.superDome = true;
                  t.facilities.parkFactor = parkFactor ?? 'balanced';
                  t.fanLoyalty = clamp(t.fanLoyalty + 10, 10, 100);
                  const pfName = t.facilities.parkFactor === 'hitter' ? '타자친화' : t.facilities.parkFactor === 'pitcher' ? '투수친화' : '밸런스';
                  pushMediaArticle(next, next.day, 'business', `[대형 프로젝트] ${t.branding.shortName}, MLB급 슈퍼 복합 돔구장 완공! (${pfName})`, 'pos');
                  playSound('champion');
                  commit(next, `MLB급 슈퍼 복합 돔구장 완공! (-350억 · ${pfName})`);
                  return;
                }
                if (kind === 'youthAcademy') {
                  const cur = getYouthAcademyLevel(t.facilities);
                  if (cur >= 3) return;
                  const cost = YOUTH_ACADEMY_COSTS[cur];
                  if (t.finances.cash < cost) return;
                  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                  const nextLv = cur + 1;
                  t.facilities.youthAcademy = true;
                  t.facilities.youthAcademyLevel = nextLv;
                  t.fanLoyalty = clamp(t.fanLoyalty + (nextLv === 3 ? 6 : 3), getFanLoyaltyFloor(t), 100);
                  const note =
                    nextLv === 1
                      ? '매년 1~2명 자체 배출 · 성장 가속'
                      : nextLv === 2
                      ? '매년 3명 배출 · 1차 지명 4명 · 성장곡선 +1년'
                      : '매년 5명 배출 · 1차 지명 5명 · 성장곡선 +2년 · 잠재 대폭↑';
                  pushMediaArticle(next, next.day, 'business', `[미래 투자] ${t.branding.shortName}, 유소년 아카데미 Lv.${nextLv} 완공!`, 'pos');
                  playSound(nextLv === 3 ? 'champion' : 'deal');
                  commit(next, `유소년 아카데미 Lv.${nextLv} 완공! (-${cost}억 · ${note})`);
                  return;
                }
                if (kind === 'futuresComplex') {
                  const cur = t.facilities.futuresComplexLevel ?? 0;
                  if (cur >= 2) return;
                  const cost = FUTURES_COMPLEX_COSTS[cur];
                  if (t.finances.cash < cost) return;
                  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                  const nextLv = cur + 1;
                  t.facilities.futuresComplexLevel = nextLv;
                  t.fanLoyalty = clamp(t.fanLoyalty + 3, getFanLoyaltyFloor(t), 100);
                  pushMediaArticle(next, next.day, 'business', `[퓨처스 투자] ${t.branding.shortName}, 2군 전용 돔 · 복합구장 Lv.${nextLv} 완공!`, 'pos');
                  playSound('deal');
                  commit(next, `퓨처스 복합구장 Lv.${nextLv} 완공! (-${cost}억 · ${nextLv === 2 ? '콜업 컨디션 +12 · 부상 -55%' : '부상 -30% · 성장 +25%'})`);
                  return;
                }
                if (kind === 'museum') {
                  const cur = t.facilities.museumLevel ?? 0;
                  if (cur >= 2) return;
                  const cost = MUSEUM_COSTS[cur];
                  if (t.finances.cash < cost) return;
                  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                  t.facilities.museumLevel = cur + 1;
                  t.fanLoyalty = clamp(t.fanLoyalty + 5, getFanLoyaltyFloor(t), 100);
                  pushMediaArticle(next, next.day, 'business', `[구단 헤리티지] ${t.branding.shortName}, 명예의 전당 박물관 Lv.${cur + 1} 개관!`, 'pos');
                  playSound('deal');
                  commit(next, `명예의 전당 박물관 Lv.${cur + 1} 개관! (-${cost}억 · 충성도 하한 ${getFanLoyaltyFloor(t)})`);
                  return;
                }
                if (kind === 'statue') {
                  const cur = t.facilities.statuesCount ?? 0;
                  if (cur >= MAX_STATUES || t.finances.cash < STATUE_COST) return;
                  t.finances.cash = Math.round((t.finances.cash - STATUE_COST) * 10) / 10;
                  t.facilities.statuesCount = cur + 1;
                  t.fanLoyalty = clamp(t.fanLoyalty + 3, getFanLoyaltyFloor(t), 100);
                  pushMediaArticle(next, next.day, 'business', `[레전드 예우] ${t.branding.shortName}, 레전드 동상 #${cur + 1} 제막!`, 'pos');
                  playSound('deal');
                  commit(next, `레전드 동상 #${cur + 1} 건립! (-${STATUE_COST}억 · 충성도 하한 ${getFanLoyaltyFloor(t)})`);
                  return;
                }
                if (kind === 'landmark') {
                  const cur = t.facilities.landmarkStage ?? 0;
                  if (cur >= 3) return;
                  const cost = LANDMARK_COSTS[cur];
                  if (t.finances.cash < cost) return;
                  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                  const nextStage = cur + 1;
                  t.facilities.landmarkStage = nextStage;
                  t.fanLoyalty = clamp(t.fanLoyalty + (nextStage === 3 ? 8 : 4), getFanLoyaltyFloor(t), 100);
                  if (nextStage === 3) {
                    const titles = new Set(t.clubTitles ?? []);
                    titles.add('리그 최고 명문');
                    t.clubTitles = [...titles];
                  }
                  pushMediaArticle(next, next.day, 'business', `[메가 프로젝트] ${t.branding.shortName}, ${LANDMARK_STAGE_NAMES[nextStage]} 완공!`, 'pos');
                  playSound(nextStage === 3 ? 'champion' : 'deal');
                  commit(next, `연고지 랜드마크 ${LANDMARK_STAGE_NAMES[nextStage]} 완공! (-${cost}억${nextStage === 3 ? ' · "리그 최고 명문" 칭호 획득!' : ''})`);
                  return;
                }
                if (kind === 'sportsScience') {
                  const cur = t.facilities.sportsScienceLevel ?? 0;
                  if (cur >= 3) return;
                  const cost = SPORTS_SCIENCE_COSTS[cur];
                  if (t.finances.cash < cost) return;
                  t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                  t.facilities.sportsScienceLevel = cur + 1;
                  t.fanLoyalty = clamp(t.fanLoyalty + 2, getFanLoyaltyFloor(t), 100);
                  pushMediaArticle(next, next.day, 'business', `[스포츠 과학] ${t.branding.shortName}, 바이오메카닉스 · 안티에이징 센터 Lv.${cur + 1} 증설!`, 'pos');
                  playSound('deal');
                  commit(next, `안티에이징 센터 Lv.${cur + 1} 완공! (-${cost}억 · 하락 시점 +${cur + 1}년)`);
                  return;
                }
                const key =
                  kind === 'stadium'
                    ? 'stadiumLevel'
                    : kind === 'amenities'
                    ? 'amenitiesLevel'
                    : kind === 'training'
                    ? 'trainingLevel'
                    : 'farmLevel';
                const maxLv = kind === 'stadium' ? 10 : 5;
                const cost = upgradeFacilityCost(kind, t.facilities[key]);
                if (t.facilities[key] >= maxLv || t.finances.cash < cost) return;
                t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                t.facilities[key] += 1;
                t.fanLoyalty = clamp(t.fanLoyalty + 2, getFanLoyaltyFloor(t), 100);
                playSound('deal');
                commit(next, `시설 업그레이드 완료 (Lv.${t.facilities[key]}/${maxLv})`);
              }}
              onChangeParkFactor={(parkFactor) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                if (!t.facilities.superDome || t.facilities.parkFactor === parkFactor || t.finances.cash < 50) return;
                t.finances.cash = Math.round((t.finances.cash - 50) * 10) / 10;
                t.facilities.parkFactor = parkFactor;
                const pfName = parkFactor === 'hitter' ? '타자친화' : parkFactor === 'pitcher' ? '투수친화' : '밸런스';
                playSound('deal');
                commit(next, `구장 파크팩터 리모델링 완료: ${pfName} (-50억)`);
              }}
              onRunSpringCamp={(tier) => {
                const next = structuredClone(state);
                const res = runSpringCamp(next, tier);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onSpecialTraining={(playerId, mode, target) => {
                const next = structuredClone(state);
                const res = applySpecialTraining(next, playerId, mode, target);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onMentalCare={(playerId, trait) => {
                const next = structuredClone(state);
                const res = applyMentalCare(next, playerId, trait);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onEmergencyRehab={(playerId) => {
                const next = structuredClone(state);
                const res = applyEmergencyRehab(next, playerId);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onUpgradeBusiness={(kind) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const biz = t.businessUpgrades ?? { goodsShop: 0, foodCourt: 0, vipLounge: 0, ottChannel: 0 };
                const cost = businessUpgradeCost(kind, biz[kind]);
                if (biz[kind] >= 3 || t.finances.cash < cost) return;
                t.finances.cash = Math.round((t.finances.cash - cost) * 10) / 10;
                biz[kind] += 1;
                t.businessUpgrades = biz;
                t.fanLoyalty = clamp(t.fanLoyalty + 2, 10, 100);
                const names = { goodsShop: '굿즈샵', foodCourt: '푸드코트', vipLounge: 'VIP존', ottChannel: '구단 OTT' };
                pushMediaArticle(next, next.day, 'business', `[구단 사업] ${t.branding.shortName}, ${names[kind]} Lv.${biz[kind]} 확장 오픈!`, 'pos');
                playSound('deal');
                commit(next, `${names[kind]} Lv.${biz[kind]} 오픈 완료!`);
              }}
              onRunMediaCampaign={(kind) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const cd = t.campaignCooldowns ?? { cfDay: -30, varietyDay: -30, fanEventDay: -30, farmClinicDay: -30 };
                const fanFactor = 0.65 + (t.fanLoyalty / 100) * 0.7;
                if (kind === 'cf' && next.day - cd.cfDay >= 10) {
                  const stars = next.players.filter((x) => x.teamId === t.id && x.rosterLevel === 1 && (x.fame ?? 30) >= 60);
                  if (stars.length === 0) return;
                  cd.cfDay = next.day;
                  stars.forEach((s) => { s.fatigue = clamp(s.fatigue + 14, 0, 100); });
                  const avgFame = stars.reduce((a, b) => a + (b.fame ?? 60), 0) / stars.length;
                  const rev = Math.round((stars.length * 1.1 + (avgFame / 100) * 3.5) * fanFactor * 10) / 10;
                  t.finances.cash = Math.round((t.finances.cash + rev) * 10) / 10;
                  t.finances.businessIncome = Math.round(((t.finances.businessIncome ?? 0) + rev) * 10) / 10;
                  t.campaignCooldowns = cd;
                  pushMediaArticle(next, next.day, 'business', `[단체 CF] ${t.branding.shortName} 스타 ${stars.length}인 광고 수익 +${rev}억`, 'pos');
                  commit(next, `스타 ${stars.length}명 CF 촬영 완료 (+${rev}억, 피로 +14%)`);
                } else if (kind === 'variety' && next.day - cd.varietyDay >= 10) {
                  const top3 = next.players
                    .filter((x) => x.teamId === t.id && x.rosterLevel === 1)
                    .sort((a, b) => (b.fame ?? 30) - (a.fame ?? 30))
                    .slice(0, 3);
                  if (top3.length === 0) return;
                  cd.varietyDay = next.day;
                  top3.forEach((s) => {
                    s.fatigue = clamp(s.fatigue + 12, 0, 100);
                    s.fame = clamp((s.fame ?? 30) + 3, 1, 100);
                  });
                  t.fanLoyalty = clamp(t.fanLoyalty + 2, 10, 100);
                  const rev = Math.round((2.2 + (t.fanLoyalty / 100) * 2.4) * 10) / 10;
                  t.finances.cash = Math.round((t.finances.cash + rev) * 10) / 10;
                  t.finances.businessIncome = Math.round(((t.finances.businessIncome ?? 0) + rev) * 10) / 10;
                  t.campaignCooldowns = cd;
                  pushMediaArticle(next, next.day, 'business', `[예능 출연] ${top3.map((s) => s.name).join('·')} 인기 예능 출연!`, 'pos');
                  commit(next, `간판 3인 예능 출연 완료 (+${rev}억, 유명도 +3, 팬심 +2)`);
                } else if (kind === 'fanEvent' && next.day - cd.fanEventDay >= 12 && t.finances.cash >= 4) {
                  cd.fanEventDay = next.day;
                  t.finances.cash = Math.round((t.finances.cash - 4) * 10) / 10;
                  next.players
                    .filter((x) => x.teamId === t.id && x.rosterLevel === 1)
                    .forEach((x) => { x.fatigue = clamp(x.fatigue + 5, 0, 100); });
                  t.fanLoyalty = clamp(t.fanLoyalty + 3, 10, 100);
                  const rev = Math.round((5.8 + (t.fanLoyalty / 100) * 4.5) * 10) / 10;
                  t.finances.cash = Math.round((t.finances.cash + rev) * 10) / 10;
                  t.finances.businessIncome = Math.round(((t.finances.businessIncome ?? 0) + (rev - 4)) * 10) / 10;
                  t.campaignCooldowns = cd;
                  pushMediaArticle(next, next.day, 'business', `[팬 페스타] ${t.branding.shortName} 1군 전원 팬 사인회 성황 (+${(rev - 4).toFixed(1)}억)`, 'pos');
                  commit(next, `팬 사인회·팝업 완료 (순수익 +${(rev - 4).toFixed(1)}억, 팬심 +3)`);
                } else if (kind === 'farmClinic' && next.day - (cd.farmClinicDay ?? -30) >= 10 && t.finances.cash >= 1) {
                  cd.farmClinicDay = next.day;
                  t.finances.cash = Math.round((t.finances.cash - 1) * 10) / 10;
                  next.players
                    .filter((x) => x.teamId === t.id && x.rosterLevel === 2)
                    .forEach((x) => { x.fatigue = clamp(x.fatigue + 6, 0, 100); });
                  t.fanLoyalty = clamp(t.fanLoyalty + 2, 10, 100);
                  const rev = Math.round((2.4 + (t.fanLoyalty / 100) * 1.8) * 10) / 10;
                  t.finances.cash = Math.round((t.finances.cash + rev) * 10) / 10;
                  t.finances.businessIncome = Math.round(((t.finances.businessIncome ?? 0) + (rev - 1)) * 10) / 10;
                  t.campaignCooldowns = cd;
                  pushMediaArticle(next, next.day, 'business', `[유소년 클리닉] ${t.branding.shortName} 2군 선수단 지역 봉사`, 'pos');
                  commit(next, `2군 유소년 클리닉 완료 (순수익 +${(rev - 1).toFixed(1)}억, 팬심 +2)`);
                }
              }}
              onUpdateBranding={(patch) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const regShort = REGIONS.find((r) => r.id === t.regionId)?.shortName ?? '';
                if (patch.baseName !== undefined) {
                  t.branding.baseName = patch.baseName;
                  t.branding.fullName = formatTeamFullName(
                    regShort,
                    t.namingSponsor.name,
                    patch.baseName || '구단',
                    Boolean(t.namingSponsor.isOwnCorp),
                  );
                }
                if (patch.emblem) t.branding.emblem = patch.emblem;
                if (patch.primaryColor) t.branding.primaryColor = patch.primaryColor;
                if (patch.secondaryColor) t.branding.secondaryColor = patch.secondaryColor;
                if (patch.jerseyStyle) t.branding.jerseyStyle = patch.jerseyStyle;
                commit(next);
              }}
              onExportJson={() => exportGameJson(state)}
              onImportJson={async (file) => {
                try {
                  const imported = await importGameJson(file, activeSlotId);
                  const clean = sanitizeGameState(imported);
                  setSoundConfig({
                    enabled: clean.options?.soundEnabled ?? true,
                    volume: clean.options?.soundVolume ?? 0.65,
                  });
                  commit(clean, '세이브 파일을 현재 슬롯에 복원했습니다!', { forceSave: true, forceBackup: true });
                } catch {
                  playSound('alert');
                  showToast('올바른 JSON 파일이 아닙니다.');
                }
              }}
              onResetGame={async () => {
                if (!window.confirm('현재 슬롯의 세이브를 삭제하고 새 구단을 창단할까요? (다른 슬롯은 유지됩니다)')) return;
                await deleteSlot(activeSlotId);
                await refreshSlots();
                previousStateRef.current = null;
                setCreatingInSlot(activeSlotId);
                setState(null);
              }}
              onOpenSaveSlots={() => {
                playSound('click');
                setShowSaveSlots(true);
              }}
              onOpenClubTransfer={() => {
                playSound('click');
                setShowClubTransfer(true);
              }}
              proUnlocked={proUnlocked}
              onOpenProStore={() => setShowProStore(true)}
              unlockedIds={meta.unlockedIds}
              onOpenQuestHub={() => setShowQuestHub(true)}
            />
          )}

          {tab === 'roster' && (
            <RosterTab
              state={state}
              userTeam={userTeam}
              onAutoFixRoster={() => {
                const next = structuredClone(state);
                const res = applyAiRosterAutoFix(next, next.userTeamId);
                commit(next, `AI 1군 엔트리 자동 정리 (말소 ${res.demoted}명 · 콜업 ${res.calledUp}명)`);
              }}
              onToggleControlMode={(mode) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                t.controlMode = mode;
                commit(next, mode === 'delegated' ? '감독 위임 모드로 전환' : '직접 지휘 모드로 전환');
              }}
              onUpdateStrategy={(patch: Partial<Strategy>) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                t.strategy = { ...t.strategy, ...patch };
                commit(next);
              }}
              onAutoLineup={() => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                autoSetLineupAndRotation(t, next.players);
                commit(next, 'AI 최적 라인업·로테이션 적용 완료');
              }}
              onToggleRosterLevel={(playerId) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                let callupBonusNote = '';
                if (p.rosterLevel === 2) {
                  const cnt = next.players.filter((x) => x.teamId === next.userTeamId && x.rosterLevel === 1).length;
                  if (cnt >= 28) {
                    playSound('alert');
                    commit(next, '1군 정원은 최대 28명입니다! 먼저 1군 선수를 말소하세요.');
                    return;
                  }
                  p.rosterLevel = 1;
                  if ((t.facilities.futuresComplexLevel ?? 0) >= 2) {
                    p.condition = clamp((p.condition ?? 70) + 12, 30, 99);
                    p.fatigue = Math.max(0, p.fatigue - 10);
                    callupBonusNote = ' · 퓨처스 복합구장 컨디션 +12';
                  }
                } else {
                  p.rosterLevel = 2;
                }
                preserveAndPatchLineupAndRotation(t, next.players);
                const fulfilled = p.rosterLevel === 1 ? checkManagerRequestFulfillment(next, p) : false;
                commit(next, `${p.name}: ${p.rosterLevel === 1 ? '1군 콜업' : '2군 말소'}${callupBonusNote}${fulfilled ? ' (감독 보강 요청 달성!)' : ''}`);
              }}
              onHireCoach={(coach: Coach) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                t.coaches = sortCoachesByRole([...t.coaches.filter((c) => c.role !== coach.role), coach]);
                next.coachPool = next.coachPool.filter((c) => c.id !== coach.id);
                playSound('deal');
                commit(next, `${coach.name} 선임 완료`);
              }}
              onMoveLineup={(index, dir) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const swapIdx = index + dir;
                if (swapIdx < 0 || swapIdx >= t.lineupIds.length) return;
                const arr = [...t.lineupIds];
                [arr[index], arr[swapIdx]] = [arr[swapIdx], arr[index]];
                t.lineupIds = arr;
                commit(next);
              }}
              onMoveLineupTo={(fromIndex, toIndex) => {
                if (fromIndex === toIndex) return;
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                if (fromIndex < 0 || toIndex < 0 || fromIndex >= t.lineupIds.length || toIndex >= t.lineupIds.length) return;
                const arr = [...t.lineupIds];
                const [moved] = arr.splice(fromIndex, 1);
                arr.splice(toIndex, 0, moved);
                t.lineupIds = arr;
                commit(next, `타순 변경 (${fromIndex + 1}번 → ${toIndex + 1}번)`);
              }}
              onReplaceLineupSlot={(slotIndex, benchPlayerId) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const benchP = next.players.find((x) => x.id === benchPlayerId);
                if (!benchP || slotIndex < 0 || slotIndex >= t.lineupIds.length) return;
                const oldStarter = next.players.find((x) => x.id === t.lineupIds[slotIndex]);
                benchP.rosterLevel = 1;
                if (oldStarter && oldStarter.position !== 'DH') {
                  benchP.position = oldStarter.position;
                }
                t.lineupIds[slotIndex] = benchPlayerId;
                commit(next, `${slotIndex + 1}번 타순 교체: ${oldStarter?.name ?? '기존'} ↔ ${benchP.name}`);
              }}
              onSwapIntoLineup={(playerId) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                p.rosterLevel = 1;
                if (!t.lineupIds.includes(playerId)) {
                  if (t.lineupIds.length < 9) t.lineupIds.push(playerId);
                  else t.lineupIds[t.lineupIds.length - 1] = playerId;
                }
                commit(next, `${p.name} 선발 라인업 투입`);
              }}
              onChangeBatterPosition={(playerId, pos: BatterPosition) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                p.position = pos;
                commit(next, `${p.name} 포지션 변경: ${pos}`);
              }}
              onSetPitcherRole={(playerId, role) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                p.preferredRole = role;
                if (role !== 'RP') p.bullpenRole = 'AUTO';
                p.rosterLevel = 1;
                p.position = role === 'SP' ? 'SP' : 'RP';
                t.rotationIds = t.rotationIds.filter((id) => id !== playerId);
                if (t.closerId === playerId) t.closerId = null;
                if (role === 'SP') {
                  if (t.rotationIds.length < 5) t.rotationIds.push(playerId);
                  else t.rotationIds[4] = playerId;
                } else if (role === 'CL') {
                  t.closerId = playerId;
                }
                commit(next, `${p.name} 역할 변경: ${role === 'SP' ? '선발' : role === 'CL' ? '마무리' : '중간'}`);
              }}
              onSetBullpenRole={(playerId, bullpenRole) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                p.bullpenRole = bullpenRole;
                const label = bullpenRole === 'SU' ? '셋업맨(8회)' : bullpenRole === 'HI' ? '필승조' : bullpenRole === 'LR' ? '추격조' : '감독판단';
                commit(next, `${p.name} 불펜 보직: ${label}`);
              }}
              onMoveRotation={(index, dir) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const swapIdx = index + dir;
                if (swapIdx < 0 || swapIdx >= t.rotationIds.length) return;
                const arr = [...t.rotationIds];
                [arr[index], arr[swapIdx]] = [arr[swapIdx], arr[index]];
                t.rotationIds = arr;
                commit(next);
              }}
              onToggleTradeBlock={(playerId) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                p.onTradeBlock = !p.onTradeBlock;
                commit(next, `${p.name} 트레이드 블록 ${p.onTradeBlock ? '등록' : '해제'}`);
              }}
              onToggleFavorite={(playerId) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                p.favorite = !p.favorite;
                commit(next);
              }}
              onReleasePlayer={(playerId) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                if (!p) return;
                const deadPay = p.salary;
                t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + deadPay) * 10) / 10;
                t.finances.cash = Math.round((t.finances.cash - deadPay) * 10) / 10;
                next.players = next.players.filter((x) => x.id !== playerId);
                preserveAndPatchLineupAndRotation(t, next.players);
                next.notifications.unshift({
                  id: uid('n'),
                  day: next.day,
                  text: `${p.name} 방출 (올해 연봉 ${deadPay}억 지급 처리)`,
                  type: 'warn',
                });
                playSound('alert');
                commit(next, `${p.name} 방출 (연봉 ${deadPay}억 지급)`);
              }}
              onRetirePlayer={(playerId) => {
                const next = structuredClone(state);
                const res = proposeRetirement(next, playerId);
                commit(next, res.message);
              }}
              onToggleForcedStarter={(playerId) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                const cur = t.forcedStarterIds ?? [];
                if (cur.includes(playerId)) {
                  t.forcedStarterIds = cur.filter((id) => id !== playerId);
                  commit(next, `${p.name} 선발 지시 해제`);
                } else {
                  if (cur.length >= 2) {
                    commit(next, '선발 지시는 최대 2명까지만 가능합니다.');
                    return;
                  }
                  t.forcedStarterIds = [...cur, playerId];
                  p.rosterLevel = 1;
                  commit(next, `${p.name} 감독 선발 지시 등록 (갈등 주의!)`);
                }
              }}
              onExtendContract={(playerId, extraUpfrontBonus, mode, multiYears) => {
                const next = structuredClone(state);
                const res = extendPlayerContract(next, playerId, extraUpfrontBonus ?? 0, mode ?? 'annual', multiYears ?? 3);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onBulkExtend={(playerIds) => {
                const next = structuredClone(state);
                let okCnt = 0;
                let skipCnt = 0;
                for (const id of playerIds) {
                  const res = extendPlayerContract(next, id, 0, 'annual');
                  if (res.ok) okCnt += 1;
                  else skipCnt += 1;
                }
                playSound('deal');
                commit(next, `${okCnt}명 1년 연장 완료${skipCnt > 0 ? ` (실패 ${skipCnt}명)` : ''}!`);
              }}
              onBulkRetire={(playerIds) => {
                const next = structuredClone(state);
                let accepted = 0;
                let refused = 0;
                for (const id of playerIds) {
                  const res = proposeRetirement(next, id);
                  if (res.accepted) accepted += 1;
                  else refused += 1;
                }
                commit(next, `일괄 은퇴 요청: 수락 ${accepted}명 · 거절 ${refused}명`);
              }}
              onBulkRelease={(playerIds) => {
                const next = structuredClone(state);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                const idSet = new Set(playerIds);
                let deadSum = 0;
                for (const p of next.players) {
                  if (idSet.has(p.id)) deadSum += p.salary;
                }
                deadSum = Math.round(deadSum * 10) / 10;
                t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + deadSum) * 10) / 10;
                t.finances.cash = Math.round((t.finances.cash - deadSum) * 10) / 10;
                next.players = next.players.filter((p) => !idSet.has(p.id));
                preserveAndPatchLineupAndRotation(t, next.players);
                playSound('alert');
                commit(next, `${playerIds.length}명 일괄 방출 (연봉 ${deadSum}억 지급)`);
              }}
              onEmergencyRehab={(playerId) => {
                const next = structuredClone(state);
                const res = applyEmergencyRehab(next, playerId);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onGoTradePlayer={handleGoTradeWithPlayer}
              onChangePrimaryPosition={handleChangePrimaryPosition}
              onRefreshCoachPool={() => {
                const next = structuredClone(state);
                const res = refreshCoachMarket(next);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onRespondRetiredCoach={(offerId, hire) => {
                const next = structuredClone(state);
                const msg = respondRetiredCoachOffer(next, offerId, hire);
                playSound(hire ? 'deal' : 'click');
                commit(next, msg);
              }}
              onRespondCoachDemand={(demandId, accept) => {
                const next = structuredClone(state);
                const res = respondCoachDemand(next, demandId, accept);
                playSound(res.ok ? (accept ? 'deal' : 'click') : 'alert');
                commit(next, res.message);
              }}
              onRespondContractDemand={(demandId, action) => {
                const next = structuredClone(state);
                const res = respondContractDemand(next, demandId, action);
                playSound(res.ok ? (action === 'reject' ? 'alert' : 'deal') : 'alert');
                commit(next, res.message);
              }}
              onTrainCoachOverseas={(coachId) => {
                const next = structuredClone(state);
                const res = trainCoachOverseas(next, coachId);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onBuyoutAiCoach={(fromTeamId, coachId) => {
                const next = structuredClone(state);
                const res = buyoutAiCoach(next, fromTeamId, coachId);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onSpecialTraining={(playerId, mode, target) => {
                const next = structuredClone(state);
                const res = applySpecialTraining(next, playerId, mode, target);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onMentalCare={(playerId, trait) => {
                const next = structuredClone(state);
                const res = applyMentalCare(next, playerId, trait);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              proUnlocked={proUnlocked}
              onOpenProStore={() => setShowProStore(true)}
              onEditPlayerRatings={handleEditPlayerRatings}
            />
          )}

          {tab === 'market' && (
            <MarketTab
              state={state}
              userTeam={userTeam}
              onGoTradePlayer={handleGoTradeWithPlayer}
              onChangePrimaryPosition={handleChangePrimaryPosition}
              tradePreset={tradePreset}
              onClearTradePreset={() => setTradePreset(null)}
              onDraftPlayer={(playerId) => {
                const next = structuredClone(state);
                if (next.draftOrder) {
                  if (next.draftPicksMade >= next.draftOrder.length * 5) {
                    showToast('올해 신인 드래프트가 이미 완료되었습니다.');
                    return;
                  }
                  const activeOwner = getDraftSlotOwner(next, next.draftPicksMade).ownerTeamId;
                  if (activeOwner !== next.userTeamId) {
                    showToast('현재 내 구단의 지명 차례가 아닙니다.');
                    return;
                  }
                }
                const p = next.draftPool.find((x) => x.id === playerId);
                if (!p) return;
                next.draftPool = next.draftPool.filter((x) => x.id !== playerId);
                p.teamId = next.userTeamId;
                p.rosterLevel = 2;
                p.contractYears = 3;
                next.players = next.players.filter((x) => x.id !== p.id);
                next.players.push(p);
                next.draftPicksMade += 1;
                if (next.draftOrder) {
                  next.draftRound = Math.floor(next.draftPicksMade / next.draftOrder.length) + 1;
                  advanceAiDraftPicks(next);
                }
                const fulfilled = checkManagerRequestFulfillment(next, p);
                playSound('deal');
                commit(next, `신인 지명 완료: ${p.name}${fulfilled ? ' (감독 보강 요청 달성!)' : ''}`);
              }}
              onRegionalFirstPick={(playerId) => {
                const next = structuredClone(state);
                const p = next.draftPool.find((x) => x.id === playerId);
                if (!p || next.regionalPickUsed) return;
                next.draftPool = next.draftPool.filter((x) => x.id !== playerId);
                p.teamId = next.userTeamId;
                p.rosterLevel = 2;
                p.contractYears = 3;
                next.players = next.players.filter((x) => x.id !== p.id);
                next.players.push(p);
                next.regionalPickUsed = true;
                pushMediaArticle(next, next.day, 'transfer', `[1차 지명] ${userTeam.branding.shortName}, 연고지 유망주 ${p.name} 우선 지명!`, 'pos');
                const fulfilled = checkManagerRequestFulfillment(next, p);
                playSound('deal');
                commit(next, `연고지 1차 우선 지명 완료: ${p.name}${fulfilled ? ' (감독 보강 요청 달성!)' : ''}`);
              }}
              onRunDraftLottery={() => {
                const next = structuredClone(state);
                runDraftLottery(next);
                playSound('win');
                commit(next, '드래프트 추첨볼 로터리 완료!');
              }}
              onRespondOverseasReturn={(offerId, accept) => {
                const next = structuredClone(state);
                const res = respondOverseasReturnOffer(next, offerId, accept);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onSignFA={(playerId, bidSalary, bidYears, compMode, extraUpfrontBonus) => {
                const next = structuredClone(state);
                const res = signFreeAgentWithComp(next, playerId, bidSalary, bidYears, compMode ?? 'cash', extraUpfrontBonus ?? 0);
                playSound(res.ok ? 'deal' : 'alert');
                if (!res.ok) {
                  setToast(res.message);
                  return;
                }
                commit(next, res.message);
              }}
              onScoutIntlAmateurs={() => {
                const next = structuredClone(state);
                const res = scoutInternationalAmateurs(next);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onSignIntlAmateur={(playerId) => {
                const next = structuredClone(state);
                const res = signInternationalAmateur(next, playerId);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              onBidVipOverseas={(bidAmount) => {
                const next = structuredClone(state);
                const res = bidVipOverseasStar(next, bidAmount);
                playSound(res.won ? 'champion' : res.ok ? 'alert' : 'alert');
                commit(next, res.message);
              }}
              onSignForeign={(playerId, finalSalary) => {
                const next = structuredClone(state);
                const p = next.foreignPool.find((x) => x.id === playerId);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                if (!p) return;
                const regCount = next.players.filter((x) => x.teamId === next.userTeamId && x.isForeign && !x.isAsianQuota).length;
                const asiaCount = next.players.filter((x) => x.teamId === next.userTeamId && x.isAsianQuota).length;
                let convertedToReg = false;
                if (p.isAsianQuota) {
                  if (asiaCount < 1) {
                    p.isAsianQuota = true;
                  } else if (regCount < 3) {
                    p.isAsianQuota = false;
                    p.isForeign = true;
                    convertedToReg = true;
                  } else {
                    return;
                  }
                } else if (regCount >= 3) {
                  return;
                }
                const sal = finalSalary ?? p.salary;
                const bonus = calcSigningBonus(sal, 1, true);
                if (t.finances.cash < bonus) {
                  playSound('alert');
                  setToast(`계약금 자금이 부족합니다. (필요 ${bonus}억)`);
                  return;
                }
                t.finances.cash = Math.round((t.finances.cash - bonus) * 10) / 10;
                t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + bonus) * 10) / 10;
                next.foreignPool = next.foreignPool.filter((x) => x.id !== playerId);
                p.teamId = next.userTeamId;
                p.rosterLevel = 1;
                p.contractYears = 1;
                p.kboForeignSeasons = p.kboForeignSeasons ?? 0;
                p.salary = sal;
                p.signedYear = next.year;
                p.signingBonusPaid = bonus;
                next.players = next.players.filter((x) => x.id !== p.id);
                next.players.push(p);
                if (p.overall >= 68) {
                  t.fanLoyalty = clamp(t.fanLoyalty + 3, 10, 100);
                  next.starSigningsThisYear = (next.starSigningsThisYear ?? 0) + 1;
                  next.starBuzzBoost = clamp((next.starBuzzBoost ?? 0) + 0.06, 0, 0.25);
                }
                preserveAndPatchLineupAndRotation(t, next.players);
                const fulfilled = checkManagerRequestFulfillment(next, p);
                playSound('deal');
                const slotLabel = convertedToReg ? '외국인(일반 슬롯 전환)' : p.isAsianQuota ? '아시아쿼터' : '외국인';
                commit(next, `${slotLabel} 영입: ${p.name} (연 ${p.salary}억 · 계약금 ${bonus}억)${fulfilled ? ' · 감독 요청 달성!' : ''}`);
              }}
              onReleasePlayer={(playerId) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                const t = next.teams.find((x) => x.id === next.userTeamId)!;
                if (!p) return;
                const deadPay = p.salary;
                t.finances.deadCapExpense = Math.round(((t.finances.deadCapExpense ?? 0) + deadPay) * 10) / 10;
                t.finances.cash = Math.round((t.finances.cash - deadPay) * 10) / 10;
                next.players = next.players.filter((x) => x.id !== playerId);
                preserveAndPatchLineupAndRotation(t, next.players);
                playSound('alert');
                commit(next, `${p.name} 방출 (연봉 ${deadPay}억 지급)`);
              }}
              onTrade={(myPlayerId, aiTeamId, aiPlayerId) => {
                const next = structuredClone(state);
                const myP = next.players.find((x) => x.id === myPlayerId && x.teamId === next.userTeamId);
                const aiP = next.players.find((x) => x.id === aiPlayerId && x.teamId === aiTeamId);
                if (!myP || !aiP || myP.teamId !== next.userTeamId || aiP.teamId !== aiTeamId) return;
                const uTeam = next.teams.find((x) => x.id === next.userTeamId)!;
                const aTeam = next.teams.find((x) => x.id === aiTeamId)!;
                const stPenalty = calcShortTermTradePenalty(myP, next.year);
                if (stPenalty > 0) {
                  uTeam.finances.cash = Math.round((uTeam.finances.cash - stPenalty) * 10) / 10;
                  uTeam.finances.deadCapExpense = Math.round(((uTeam.finances.deadCapExpense ?? 0) + stPenalty) * 10) / 10;
                  uTeam.chemistry = clamp(uTeam.chemistry - 4, 0, 100);
                  uTeam.fanLoyalty = clamp(uTeam.fanLoyalty - 3, 10, 100);
                  myP.signingBonusPaid = 0;
                  next.notifications.unshift({
                    id: uid('n'),
                    day: next.day,
                    text: `[단기 트레이드 위약금] ${myP.name} 조기 이적으로 -${stPenalty}억 (케미 -4 · 팬심 -3)`,
                    type: 'warn',
                  });
                }
                myP.teamId = aiTeamId;
                myP.onTradeBlock = false;
                aiP.teamId = next.userTeamId;
                aiP.onTradeBlock = false;
                if (uTeam.forcedStarterIds) {
                  uTeam.forcedStarterIds = uTeam.forcedStarterIds.filter((id) => id !== myP.id);
                }
                if (aTeam.forcedStarterIds) {
                  aTeam.forcedStarterIds = aTeam.forcedStarterIds.filter((id) => id !== aiP.id);
                }
                sanitizeGameState(next);
                preserveAndPatchLineupAndRotation(uTeam, next.players);
                autoSetLineupAndRotation(aTeam, next.players);
                const rivalHit = applyRivalTransferPenalty(next, myP, aiTeamId);
                const fulfilled = checkManagerRequestFulfillment(next, aiP);
                next.notifications.unshift({ id: uid('n'), day: next.day, text: `트레이드 성사: ${myP.name} ↔ ${aiP.name}`, type: 'good' });
                playSound('deal');
                commit(next, `트레이드 성사: ${aiP.name} 합류!${stPenalty > 0 ? ` (위약금 -${stPenalty}억)` : ''}${rivalHit ? ' (라이벌 이적 팬심↓)' : ''}${fulfilled ? ' · 감독 요청 달성!' : ''}`);
              }}
              onMultiTrade={(myPlayerIds, aiTeamId, aiPlayerIds, cashOffer = 0, aiCashOffer = 0, myPickIds = [], aiPickIds = []) => {
                const safeCash = Math.max(0, Math.round(cashOffer));
                const safeAiCash = Math.max(0, Math.round(aiCashOffer));
                if (
                  (myPlayerIds.length < 1 && myPickIds.length < 1 && safeCash <= 0) ||
                  myPlayerIds.length > 3 ||
                  myPickIds.length > 2 ||
                  (aiPlayerIds.length < 1 && aiPickIds.length < 1 && safeAiCash <= 0) ||
                  aiPlayerIds.length > 3 ||
                  aiPickIds.length > 2
                ) {
                  return;
                }
                const next = structuredClone(state);
                ensureDraftPicks(next);
                const myPs = myPlayerIds
                  .map((id) => next.players.find((x) => x.id === id && x.teamId === next.userTeamId))
                  .filter((p): p is NonNullable<typeof p> => Boolean(p));
                const aiPs = aiPlayerIds
                  .map((id) => next.players.find((x) => x.id === id && x.teamId === aiTeamId))
                  .filter((p): p is NonNullable<typeof p> => Boolean(p));
                if (myPs.length !== myPlayerIds.length || aiPs.length !== aiPlayerIds.length) return;

                const myPks = myPickIds
                  .map((id) => (next.draftPicks ?? []).find((pk) => pk.id === id && pk.ownerTeamId === next.userTeamId && isDraftPickTradable(pk, next)))
                  .filter((pk): pk is NonNullable<typeof pk> => Boolean(pk));
                const aiPks = aiPickIds
                  .map((id) => (next.draftPicks ?? []).find((pk) => pk.id === id && pk.ownerTeamId === aiTeamId && isDraftPickTradable(pk, next)))
                  .filter((pk): pk is NonNullable<typeof pk> => Boolean(pk));
                if (myPks.length !== myPickIds.length || aiPks.length !== aiPickIds.length) {
                  playSound('alert');
                  showToast('트레이드할 수 없는 드래프트 지명권이 포함되어 있습니다.');
                  return;
                }

                const uTeam = next.teams.find((x) => x.id === next.userTeamId)!;
                const aTeam = next.teams.find((x) => x.id === aiTeamId)!;
                if (safeCash > 0 && uTeam.finances.cash < safeCash) {
                  playSound('alert');
                  setToast(`보유 자금이 부족합니다. (필요 ${safeCash}억)`);
                  return;
                }
                if (safeAiCash > 0 && aTeam.finances.cash < safeAiCash) {
                  playSound('alert');
                  setToast(`상대 구단의 자금이 부족합니다. (필요 ${safeAiCash}억)`);
                  return;
                }
                if (safeCash > 0) {
                  uTeam.finances.cash = Math.round((uTeam.finances.cash - safeCash) * 10) / 10;
                  aTeam.finances.cash = Math.round((aTeam.finances.cash + safeCash) * 10) / 10;
                }
                if (safeAiCash > 0) {
                  aTeam.finances.cash = Math.round((aTeam.finances.cash - safeAiCash) * 10) / 10;
                  uTeam.finances.cash = Math.round((uTeam.finances.cash + safeAiCash) * 10) / 10;
                }
                let stPenaltySum = 0;
                const myIdSet = new Set(myPlayerIds);
                const aiIdSet = new Set(aiPlayerIds);
                for (const p of myPs) {
                  const pen = calcShortTermTradePenalty(p, next.year);
                  if (pen > 0) {
                    stPenaltySum += pen;
                    p.signingBonusPaid = 0;
                  }
                  p.teamId = aiTeamId;
                  p.onTradeBlock = false;
                }
                stPenaltySum = Math.round(stPenaltySum * 10) / 10;
                if (stPenaltySum > 0) {
                  uTeam.finances.cash = Math.round((uTeam.finances.cash - stPenaltySum) * 10) / 10;
                  uTeam.finances.deadCapExpense = Math.round(((uTeam.finances.deadCapExpense ?? 0) + stPenaltySum) * 10) / 10;
                  uTeam.chemistry = clamp(uTeam.chemistry - 4, 0, 100);
                  uTeam.fanLoyalty = clamp(uTeam.fanLoyalty - 3, 10, 100);
                  next.notifications.unshift({
                    id: uid('n'),
                    day: next.day,
                    text: `[단기 트레이드 위약금] 영입 직후 이적으로 -${stPenaltySum}억 (케미 -4 · 팬심 -3)`,
                    type: 'warn',
                  });
                }
                for (const p of aiPs) {
                  p.teamId = next.userTeamId;
                  p.onTradeBlock = false;
                }
                for (const pk of myPks) {
                  pk.ownerTeamId = aiTeamId;
                }
                for (const pk of aiPks) {
                  pk.ownerTeamId = next.userTeamId;
                }
                if (uTeam.forcedStarterIds) uTeam.forcedStarterIds = uTeam.forcedStarterIds.filter((id) => !myIdSet.has(id));
                if (aTeam.forcedStarterIds) aTeam.forcedStarterIds = aTeam.forcedStarterIds.filter((id) => !aiIdSet.has(id));
                sanitizeGameState(next);
                preserveAndPatchLineupAndRotation(uTeam, next.players);
                autoSetLineupAndRotation(aTeam, next.players);
                let rivalHit = false;
                for (const p of myPs) {
                  if (applyRivalTransferPenalty(next, p, aiTeamId)) rivalHit = true;
                }
                let fulfilled = false;
                for (const p of aiPs) {
                  if (checkManagerRequestFulfillment(next, p)) fulfilled = true;
                }
                const fmtPick = (pk: (typeof myPks)[number]) => {
                  const orig = next.teams.find((tm) => tm.id === pk.originalTeamId)?.branding.shortName ?? '';
                  return `${pk.year} ${pk.round}R(${orig})`;
                };
                const outParts = [
                  ...myPs.map((p) => p.name),
                  ...myPks.map(fmtPick),
                  ...(safeCash > 0 ? [`현금 ${safeCash}억`] : []),
                ];
                const inParts = [
                  ...aiPs.map((p) => p.name),
                  ...aiPks.map(fmtPick),
                  ...(safeAiCash > 0 ? [`현금 ${safeAiCash}억`] : []),
                ];
                const outStr = outParts.join('·') || '없음';
                const inStr = inParts.join('·') || '없음';
                const isCashSale = aiPs.length === 0 && aiPks.length === 0 && safeAiCash > 0;
                const isPickOnly = aiPs.length === 0 && aiPks.length > 0;
                next.notifications.unshift({
                  id: uid('n'),
                  day: next.day,
                  text: isCashSale
                    ? `현금 매각: ${outStr} → ${aTeam.branding.shortName} (+${safeAiCash}억)`
                    : `패키지 트레이드 (${myPs.length + myPks.length}:${aiPs.length + aiPks.length}): ${outStr} ↔ ${inStr}`,
                  type: 'good',
                });
                playSound('deal');
                commit(
                  next,
                  isCashSale
                    ? `현금 매각 성사: ${outStr} → +${safeAiCash}억 수령!${stPenaltySum > 0 ? ` (위약금 -${stPenaltySum}억)` : ''}${rivalHit ? ' (라이벌 이적 팬심↓)' : ''}`
                    : isPickOnly
                    ? `지명권 트레이드 성사: ${inStr} 확보!${stPenaltySum > 0 ? ` (위약금 -${stPenaltySum}억)` : ''}${rivalHit ? ' (라이벌 이적 팬심↓)' : ''}`
                    : `트레이드(${myPs.length + myPks.length}:${aiPs.length + aiPks.length}) 성사: ${inStr} 합류!${stPenaltySum > 0 ? ` (위약금 -${stPenaltySum}억)` : ''}${rivalHit ? ' (라이벌 이적 팬심↓)' : ''}${fulfilled ? ' · 감독 요청 달성!' : ''}`,
                );
              }}
              onToggleTradeBlock={(playerId) => {
                const next = structuredClone(state);
                const p = next.players.find((x) => x.id === playerId);
                if (!p) return;
                p.onTradeBlock = !p.onTradeBlock;
                commit(next, `${p.name} 트레이드 블록 ${p.onTradeBlock ? '등록' : '해제'}`);
              }}
              onRespondOffer={(offerId, accept) => {
                const next = structuredClone(state);
                const offer = (next.incomingOffers ?? []).find((o) => o.id === offerId);
                next.incomingOffers = (next.incomingOffers ?? []).filter((o) => o.id !== offerId);
                if (!offer) {
                  commit(next);
                  return;
                }
                if (accept) {
                  const giveP = next.players.find((x) => x.id === offer.givePlayerId && x.teamId === offer.fromTeamId);
                  const wantP = next.players.find((x) => x.id === offer.wantPlayerId && x.teamId === next.userTeamId);
                  if (giveP && wantP && wantP.teamId === next.userTeamId && giveP.teamId === offer.fromTeamId) {
                    const uTeam = next.teams.find((x) => x.id === next.userTeamId)!;
                    const aTeam = next.teams.find((x) => x.id === offer.fromTeamId)!;
                    const stPenalty = calcShortTermTradePenalty(wantP, next.year);
                    if (stPenalty > 0) {
                      uTeam.finances.cash = Math.round((uTeam.finances.cash - stPenalty) * 10) / 10;
                      uTeam.finances.deadCapExpense = Math.round(((uTeam.finances.deadCapExpense ?? 0) + stPenalty) * 10) / 10;
                      uTeam.chemistry = clamp(uTeam.chemistry - 4, 0, 100);
                      uTeam.fanLoyalty = clamp(uTeam.fanLoyalty - 3, 10, 100);
                      wantP.signingBonusPaid = 0;
                      next.notifications.unshift({
                        id: uid('n'),
                        day: next.day,
                        text: `[단기 트레이드 위약금] ${wantP.name} 조기 이적으로 -${stPenalty}억 (케미 -4 · 팬심 -3)`,
                        type: 'warn',
                      });
                    }
                    giveP.teamId = next.userTeamId;
                    giveP.onTradeBlock = false;
                    wantP.teamId = offer.fromTeamId;
                    wantP.onTradeBlock = false;
                    if (uTeam.forcedStarterIds) {
                      uTeam.forcedStarterIds = uTeam.forcedStarterIds.filter((id) => id !== wantP.id);
                    }
                    if (aTeam.forcedStarterIds) {
                      aTeam.forcedStarterIds = aTeam.forcedStarterIds.filter((id) => id !== giveP.id);
                    }
                    sanitizeGameState(next);
                    autoSetLineupAndRotation(uTeam, next.players);
                    autoSetLineupAndRotation(aTeam, next.players);
                    const rivalHit = applyRivalTransferPenalty(next, wantP, offer.fromTeamId);
                    const fulfilled = checkManagerRequestFulfillment(next, giveP);
                    playSound('deal');
                    commit(next, `오퍼 수락: ${giveP.name} 영입 완료!${stPenalty > 0 ? ` (위약금 -${stPenalty}억)` : ''}${rivalHit ? ' (라이벌 이적 팬심↓)' : ''}${fulfilled ? ' · 감독 요청 달성!' : ''}`);
                    return;
                  }
                }
                playSound('click');
                commit(next, '트레이드 오퍼를 거절했습니다.');
              }}
              onEmergencyRehab={(playerId) => {
                const next = structuredClone(state);
                const res = applyEmergencyRehab(next, playerId);
                playSound(res.ok ? 'deal' : 'alert');
                commit(next, res.message);
              }}
              proUnlocked={proUnlocked}
              onOpenProStore={() => setShowProStore(true)}
              onEditPlayerRatings={handleEditPlayerRatings}
            />
          )}

          {tab === 'records' && (
            <RecordsTab
              state={state}
              onGoTradePlayer={handleGoTradeWithPlayer}
              onChangePrimaryPosition={handleChangePrimaryPosition}
              onClaimAchievement={handleClaimAchievement}
              proUnlocked={proUnlocked}
              onOpenProStore={() => setShowProStore(true)}
              onEditPlayerRatings={handleEditPlayerRatings}
            />
          )}
        </main>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-slate-100 text-slate-950 font-bold text-xs shadow-xl">
            {toast}
          </div>
        )}

        {showOptions && (
          <OptionsModal
            options={state.options ?? { allowManualLineup: false, regionalFirstPick: true, cannotBeFired: false }}
            proUnlocked={proUnlocked}
            onToggleTestPro={handleToggleTestPro}
            onOpenProStore={() => setShowProStore(true)}
            onChange={(nextOpts) => {
              const next = structuredClone(state);
              next.options = nextOpts;
              commit(next, '게임 옵션이 저장되었습니다.', { forceSave: true });
            }}
            onOpenGuide={() => setShowOnboarding(true)}
            onClose={() => setShowOptions(false)}
          />
        )}

        {showProStore && (
          <PremiumStoreModal
            proUnlocked={proUnlocked}
            onPurchase={handlePurchaseProPack}
            onRestore={handleRestoreProPack}
            onToggleTest={handleToggleTestPro}
            onClose={() => setShowProStore(false)}
          />
        )}

        {showQuestHub && (
          <QuestUnlockModal
            state={state}
            meta={meta}
            proTrialRemainingMs={getProTrialRemainingMs(entitlements)}
            proPackOwned={entitlements.proPackUnlocked}
            onClaimSeasonQuest={handleClaimSeasonQuest}
            onClaimAchievement={handleClaimAchievement}
            onPurchaseUnlock={handlePurchaseUnlock}
            onRedeemProTrial={handleRedeemProTrial}
            onRedeemApSupport={handleRedeemApSupport}
            onClose={() => setShowQuestHub(false)}
          />
        )}

        {showOnboarding && (
          <OnboardingModal
            userTeam={userTeam}
            onComplete={() => {
              setShowOnboarding(false);
              if (!state.onboardingDone) {
                const next = structuredClone(state);
                next.onboardingDone = true;
                commit(next, '단장 취임을 환영합니다! 첫 경기에 도전해 보세요.', { forceSave: true });
              }
            }}
          />
        )}

        {liveMatchView && (() => {
          const homeT = state.teams.find((t) => t.id === liveMatchView.log.homeId);
          const awayT = state.teams.find((t) => t.id === liveMatchView.log.awayId);
          const stdName = homeT ? (homeT.stadiumDeal ? homeT.stadiumDeal.stadiumFullName : homeT.stadiumBaseName) : '';
          const canPlayNextRegular =
            !liveMatchView.isReplay &&
            liveMatchView.mode === 'regular' &&
            state.phase === 'regular' &&
            state.schedule.some((g) => g.day === state.day && !g.played && (g.homeId === userTeam.id || g.awayId === userTeam.id));
          const canPlayNextPs =
            !liveMatchView.isReplay &&
            liveMatchView.mode === 'postseason' &&
            state.phase === 'postseason';
          return (
            <LiveMatchModal
              log={liveMatchView.log}
              home={homeT}
              away={awayT}
              userTeamId={userTeam.id}
              stadiumName={stdName}
              isReplay={liveMatchView.isReplay}
              onClose={() => setLiveMatchView(null)}
              onPlayNext={
                canPlayNextRegular
                  ? () => handlePlayLiveDay(liveMatchView.tactic ?? 'default')
                  : canPlayNextPs
                  ? () => handlePlayPostseasonGame(liveMatchView.tactic ?? 'default')
                  : undefined
              }
              nextLabel={canPlayNextPs ? '다음 포스트시즌 경기 직관' : `Day ${state.day} 다음 경기 직관`}
            />
          );
        })()}

        {showSaveSlots && (
          <SaveSlotsModal
            activeSlotId={activeSlotId}
            slots={slots}
            hasActiveGame={true}
            autoSaveEnabled={state.options?.autoSaveEnabled !== false}
            onToggleAutoSave={handleToggleAutoSave}
            onSelectSlot={(slotId) => void handleSelectSlot(slotId)}
            onSaveCurrentToSlot={(slotId) => void handleSaveCurrentToSlot(slotId)}
            onNewClubInSlot={handleNewClubInSlot}
            onRestoreBackup={(slotId) => void handleRestoreBackup(slotId)}
            onDeleteSlot={(slotId) => void handleDeleteSlot(slotId)}
            onClose={() => setShowSaveSlots(false)}
          />
        )}

        {showClubTransfer && (
          <ClubTransferModal
            state={state}
            userTeam={userTeam}
            onTransfer={handleTransferClub}
            onClose={() => setShowClubTransfer(false)}
          />
        )}

        {/* Floating Scroll-to-Top Button */}
        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="맨 위로"
            className="fixed bottom-[76px] right-4 z-30 flex items-center gap-1 px-2.5 py-2 rounded-full bg-slate-800/95 hover:bg-emerald-500 hover:text-slate-950 border border-slate-600/80 text-slate-100 text-[10px] font-bold shadow-xl backdrop-blur-md transition active:scale-95"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>맨 위</span>
          </button>
        )}

        {/* Bottom 5-Tab Navigation */}
        <nav
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-30 bg-slate-950/85 backdrop-blur-md border-t px-2 pt-1 safe-pb transition-colors duration-500"
          style={{ borderTopColor: `${primary}55` }}
        >
          <div className="grid grid-cols-5">
            {[
              {
                id: 'home',
                label: '홈',
                icon: Home,
                badge:
                  (state.coachPoachOffers?.length ?? 0) +
                  (state.coachDemands?.length ?? 0) +
                  (state.contractDemands?.length ?? 0) +
                  (state.retiredCoachOffers?.length ?? 0) +
                  (state.playerDemands?.length ?? 0) +
                  (state.postingRequests?.length ?? 0) +
                  (state.overseasReturnOffers?.length ?? 0) +
                  (state.hofCandidates?.length ?? 0) +
                  (state.faCompOffers?.length ?? 0),
              },
              { id: 'manage', label: '경영·스폰', icon: Briefcase, badge: 0 },
              {
                id: 'roster',
                label: '선수·전략',
                icon: Users,
                badge: (state.coachDemands?.length ?? 0) + (state.contractDemands?.length ?? 0),
              },
              {
                id: 'market',
                label: '이적·드래',
                icon: ArrowLeftRight,
                badge:
                  (state.incomingOffers?.length ?? 0) +
                  (state.overseasReturnOffers?.length ?? 0) +
                  (state.phase === 'offseason' && state.draftPool.length > 0 ? 1 : 0),
              },
              { id: 'records', label: '순위·기록', icon: BarChart3, badge: 0 },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    playSound('click');
                    navigateTab(item.id as Tab);
                  }}
                  className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                    active ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                      style={{ backgroundColor: primary }}
                    />
                  )}
                  <Icon className="w-5 h-5" style={active ? { color: primary === '#111827' ? '#34d399' : primary } : undefined} />
                  {item.badge > 0 && (
                    <span className="absolute top-1 right-3.5 min-w-[14px] h-[14px] px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                  <span className={`text-[10px] mt-0.5 ${active ? 'font-black text-emerald-300' : 'font-semibold'}`}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
