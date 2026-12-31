import React, { useState } from 'react';
import { GameState, UnlockId } from '../types/game';
import { getAchievementStatuses, getSeasonQuestProgress } from '../sim/engine';
import { AP_CONSUMABLES, MetaProgress, UNLOCK_CATALOG, UNLOCK_MAP } from '../utils/unlocks';
import { useBackHandler } from '../utils/backNav';
import { Trophy, Sparkles, Lock, CheckCircle2, X, Crown, Coins, Target, Shield } from 'lucide-react';
import { TeamLogo } from './TeamVisuals';

interface Props {
  state: GameState;
  meta: MetaProgress;
  proTrialRemainingMs: number;
  proPackOwned: boolean;
  onClaimSeasonQuest: (questId: string) => void;
  onClaimAchievement: (achievementId: string) => void;
  onPurchaseUnlock: (id: UnlockId) => void;
  onRedeemProTrial: () => void;
  onRedeemApSupport: () => void;
  onClose: () => void;
}

const catLabel: Record<'cosmetic' | 'scouting' | 'gameplay' | 'rule', string> = {
  cosmetic: '스킨·테마',
  scouting: '스카우트·드래프트',
  gameplay: '경영·스폰서',
  rule: '규칙·확장',
};

function formatTrialLeft(ms: number): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}시간 ${m}분` : `${m}분`;
}

export const QuestUnlockModal: React.FC<Props> = ({
  state,
  meta,
  proTrialRemainingMs,
  proPackOwned,
  onClaimSeasonQuest,
  onClaimAchievement,
  onPurchaseUnlock,
  onRedeemProTrial,
  onRedeemApSupport,
  onClose,
}) => {
  useBackHandler(true, onClose);
  const [sub, setSub] = useState<'quests' | 'shop' | 'achievements'>('quests');

  const quests = state.seasonQuests ?? [];
  const achievements = getAchievementStatuses(state);
  const questClaimable = quests.filter((q) => !q.claimed && getSeasonQuestProgress(state, q).completed).length;
  const achClaimable = achievements.filter((a) => !a.claimed && a.cur >= a.goal).length;
  const apSupportUsed = state.apSupportUsedYear === state.year;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-amber-400/40 rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[90vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-gradient-to-br from-amber-500/20 via-slate-900 to-slate-950 border-b border-slate-800 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-300" /> 퀘스트 · 업적 해금 센터
              </h2>
              <p className="text-[11px] text-slate-400">
                시즌 퀘스트와 마일스톤 업적을 달성해 AP와 영구 기능을 해제하세요. (모든 세이브 공유)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="p-1.5 rounded-full bg-slate-800 text-slate-300 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div className="bg-slate-950/80 border border-amber-400/35 rounded-xl px-2.5 py-1.5 text-center">
              <div className="text-[10px] text-amber-300/80">보유 AP</div>
              <div className="font-black text-amber-300 text-sm">{meta.ap.toLocaleString()}</div>
            </div>
            <div className="bg-slate-950/80 border border-emerald-400/30 rounded-xl px-2.5 py-1.5 text-center">
              <div className="text-[10px] text-emerald-300/80">영구 해금</div>
              <div className="font-black text-emerald-300 text-sm">{meta.unlockedIds.length} / {UNLOCK_CATALOG.length}</div>
            </div>
            <div className="bg-slate-950/80 border border-sky-400/30 rounded-xl px-2.5 py-1.5 text-center">
              <div className="text-[10px] text-sky-300/80">PRO 상태</div>
              <div className="font-black text-sky-200 text-xs mt-0.5 truncate">
                {proPackOwned
                  ? '영구 활성'
                  : proTrialRemainingMs > 0
                  ? formatTrialLeft(proTrialRemainingMs)
                  : '미활성'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {([
              { id: 'quests' as const, label: '시즌 퀘스트', badge: questClaimable },
              { id: 'shop' as const, label: '해금·AP 상점', badge: 0 },
              { id: 'achievements' as const, label: '업적·명예전당', badge: achClaimable },
            ]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSub(t.id)}
                className={`relative py-2 rounded-xl text-[11px] font-bold border transition ${
                  sub === t.id
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {t.label}
                {t.badge > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {sub === 'quests' && (
            <div className="space-y-2.5">
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-sky-300" />
                {state.year}시즌 선택형 목표 3종 (미수령 완료 퀘스트는 시즌 종료 시 자동 지급)
              </div>
              {quests.map((q) => {
                const prog = getSeasonQuestProgress(state, q);
                const pct = Math.round(prog.ratio * 100);
                return (
                  <div
                    key={q.id}
                    className={`rounded-2xl border p-3 space-y-2 ${
                      q.claimed
                        ? 'bg-slate-950/50 border-slate-800 opacity-75'
                        : prog.completed
                        ? 'bg-emerald-500/10 border-emerald-400/50'
                        : 'bg-slate-950/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className={`text-xs font-bold ${prog.completed ? 'text-emerald-300' : 'text-slate-100'}`}>
                          {q.claimed ? '✅ ' : prog.completed ? '🎉 ' : '🎯 '}
                          {q.title}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{q.description}</div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-300 shrink-0">
                        {prog.currentText} / {prog.targetText}
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${prog.completed ? 'bg-emerald-400' : 'bg-sky-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">+{q.rewardAp} AP</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">+{q.rewardCash}억</span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 font-bold">충성 +{q.rewardLoyalty}</span>
                      </div>
                      {q.claimed ? (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">수령 완료</span>
                      ) : prog.completed ? (
                        <button
                          type="button"
                          onClick={() => onClaimSeasonQuest(q.id)}
                          className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black text-[10px]"
                        >
                          보상 수령
                        </button>
                      ) : (
                        <span className="text-slate-500 font-bold">{pct}%</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {sub === 'shop' && (
            <div className="space-y-4">
              {/* Consumables */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> AP 반복 교환 아이템
                </div>
                <div className="bg-gradient-to-br from-amber-500/15 to-slate-950 border border-amber-400/40 rounded-2xl p-3 flex items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-amber-200 flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5" /> {AP_CONSUMABLES.pro_trial_24h.name}
                    </div>
                    <div className="text-[10px] text-slate-300 leading-snug">{AP_CONSUMABLES.pro_trial_24h.description}</div>
                  </div>
                  <button
                    type="button"
                    disabled={proPackOwned || meta.ap < AP_CONSUMABLES.pro_trial_24h.apCost}
                    onClick={onRedeemProTrial}
                    className="shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-black bg-amber-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    {proPackOwned ? '영구 보유' : `${AP_CONSUMABLES.pro_trial_24h.apCost} AP`}
                  </button>
                </div>

                <div className="bg-slate-950/80 border border-emerald-500/35 rounded-2xl p-3 flex items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" /> {AP_CONSUMABLES.instant_scout_grant.name}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{AP_CONSUMABLES.instant_scout_grant.description}</div>
                  </div>
                  <button
                    type="button"
                    disabled={apSupportUsed || meta.ap < AP_CONSUMABLES.instant_scout_grant.apCost}
                    onClick={onRedeemApSupport}
                    className="shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-black bg-emerald-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    {apSupportUsed ? '사용 완료' : `${AP_CONSUMABLES.instant_scout_grant.apCost} AP`}
                  </button>
                </div>
              </div>

              {/* Permanent unlocks */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> 영구 해금 카탈로그 (업적 달성 또는 AP 즉시 해제)
                </div>
                {UNLOCK_CATALOG.map((u) => {
                  const unlocked = meta.unlockedIds.includes(u.id);
                  const canBuy = !unlocked && meta.ap >= u.apCost;
                  return (
                    <div
                      key={u.id}
                      className={`rounded-2xl border p-3 space-y-1.5 ${
                        unlocked ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                              {catLabel[u.category]}
                            </span>
                            <span className={`text-xs font-bold ${unlocked ? 'text-emerald-300' : 'text-slate-100'}`}>
                              {u.name}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{u.description}</p>
                        </div>
                        {unlocked ? (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> 해금됨
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onPurchaseUnlock(u.id)}
                            className="shrink-0 px-2.5 py-1.5 rounded-xl text-[10px] font-black bg-amber-400 text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            {u.apCost} AP
                          </button>
                        )}
                      </div>
                      {!unlocked && (
                        <div className="text-[10px] text-amber-300/80 flex items-center gap-1">
                          <Lock className="w-3 h-3 shrink-0" /> 무료 달성 조건: {u.milestoneText}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {sub === 'achievements' && (
            <div className="space-y-4">
              {/* Cross-save Hall of Fame */}
              <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300">🏛️ 세이브 공유 · 역대 명예의 전당 구단</span>
                  <span className="text-[10px] text-slate-400">
                    누적 {meta.seasonsCompletedTotal}시즌 · {meta.titlesTotal}회 우승
                  </span>
                </div>
                {meta.hallOfFameClubs.length === 0 ? (
                  <div className="text-[10px] text-slate-500 py-2 text-center">
                    시즌을 완주하면 구단의 명예의 전당 기록이 이곳에 누적됩니다.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {meta.hallOfFameClubs.slice(0, 6).map((c, idx) => (
                      <div key={c.clubName} className="flex items-center justify-between gap-2 text-[11px] bg-slate-900/90 rounded-xl px-2.5 py-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-black text-amber-300 w-4">{idx + 1}</span>
                          <TeamLogo branding={{ primaryColor: c.primaryColor, secondaryColor: c.secondaryColor, emblem: c.emblem, shortName: c.clubName.slice(0, 2) }} size={24} />
                          <span className="font-bold truncate text-slate-100">{c.clubName}</span>
                        </div>
                        <span className="text-[10px] text-slate-300 shrink-0">
                          우승 <b className="text-amber-300">{c.titles}</b> · {c.seasons}시즌 · 최고 {c.bestWins}승
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Achievements list */}
              <div className="space-y-2">
                {achievements.map((a) => {
                  const pct = Math.min(100, Math.round((a.cur / a.goal) * 100));
                  const done = a.cur >= a.goal;
                  const unlockDef = a.unlockId ? UNLOCK_MAP.get(a.unlockId) : undefined;
                  return (
                    <div key={a.id} className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className={done ? 'text-emerald-300 font-bold' : 'text-slate-200'}>
                          {done ? '🏆 ' : ''}{a.name}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {Math.min(a.cur, a.goal)}/{a.goal}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full ${done ? 'bg-emerald-400' : 'bg-sky-500'}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-[10px] gap-2 flex-wrap">
                        <span className="text-slate-400">
                          +{a.rewardCash}억 · <b className="text-amber-300">+{a.rewardAp} AP</b> · 충성 +{a.rewardLoyalty} · "{a.title}"
                          {unlockDef && <span className="text-sky-300 font-bold"> · 🔓 {unlockDef.name}</span>}
                        </span>
                        {a.claimed ? (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-bold">수령 완료</span>
                        ) : done ? (
                          <button
                            type="button"
                            onClick={() => onClaimAchievement(a.id)}
                            className="px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black"
                          >
                            보상 받기
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
