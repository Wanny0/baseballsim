import React from 'react';
import { SaveSlotId, SaveSlotSummary, SAVE_RETENTION_DAYS } from '../storage/db';
import { formatCash } from '../sim/engine';
import { useBackHandler } from '../utils/backNav';
import { X, Save, RotateCcw, Trash2, Plus, FolderOpen, Clock, ShieldCheck } from 'lucide-react';

interface Props {
  activeSlotId: SaveSlotId;
  slots: Array<{ slotId: SaveSlotId; summary: SaveSlotSummary | null }>;
  hasActiveGame: boolean;
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onSelectSlot: (slotId: SaveSlotId) => void;
  onSaveCurrentToSlot: (slotId: SaveSlotId) => void;
  onNewClubInSlot: (slotId: SaveSlotId) => void;
  onRestoreBackup: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onClose: () => void;
}

const slotNumber = (slotId: SaveSlotId): number => {
  if (slotId === 'slot_1') return 1;
  if (slotId === 'slot_2') return 2;
  return 3;
};

const phaseText = (phase: SaveSlotSummary['phase']): string => {
  switch (phase) {
    case 'regular':
      return '정규시즌';
    case 'postseason':
      return '포스트시즌';
    case 'offseason':
      return '스토브리그';
    default:
      return phase;
  }
};

const formatDateTime = (ts: number): string => {
  try {
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${mm}/${dd} ${hh}:${mi}`;
  } catch {
    return '-';
  }
};

export const SaveSlotsModal: React.FC<Props> = ({
  activeSlotId,
  slots,
  hasActiveGame,
  autoSaveEnabled,
  onToggleAutoSave,
  onSelectSlot,
  onSaveCurrentToSlot,
  onNewClubInSlot,
  onRestoreBackup,
  onDeleteSlot,
  onClose,
}) => {
  useBackHandler(true, onClose);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-3.5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold flex items-center gap-1.5">
              <Save className="w-4 h-4 text-emerald-400" /> 구단 세이브 슬롯 (최대 3구단)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              구단별로 독립 저장되며 최근 저장 후 {SAVE_RETENTION_DAYS}일간 보관됩니다.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auto-save toggle */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              자동 저장: {SAVE_RETENTION_DAYS}일 보관 · 매월 백업
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              ON일 때 진행 시 자동 저장되고, 매 30일차·스토브리그마다 복구용 백업이 갱신됩니다.
            </div>
          </div>
          <button
            onClick={() => onToggleAutoSave(!autoSaveEnabled)}
            className={`shrink-0 w-12 h-7 rounded-full p-1 transition flex items-center ${
              autoSaveEnabled ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow" />
          </button>
        </div>

        {/* 3 Save Slots */}
        <div className="space-y-2.5">
          {slots.map(({ slotId, summary }) => {
            const isActive = slotId === activeSlotId;
            const num = slotNumber(slotId);
            const daysLeft = summary
              ? Math.max(1, Math.ceil((summary.expiresAt - Date.now()) / (24 * 60 * 60 * 1000)))
              : 0;

            return (
              <div
                key={slotId}
                className={`rounded-2xl border p-3 space-y-2.5 transition ${
                  isActive
                    ? 'bg-emerald-950/25 border-emerald-500/50'
                    : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {summary ? (
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black shrink-0 border border-white/15 shadow"
                        style={{ backgroundColor: summary.primaryColor, color: '#fff' }}
                      >
                        {summary.emblem}
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 bg-slate-800 text-slate-400 border border-slate-700">
                        S{num}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          슬롯 {num}
                        </span>
                        {isActive && hasActiveGame && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            현재 플레이 중
                          </span>
                        )}
                        {summary ? (
                          <span className="text-sm font-black text-slate-100 truncate">
                            {summary.clubName}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-slate-400">비어 있는 슬롯</span>
                        )}
                      </div>

                      {summary ? (
                        <div className="text-[11px] text-slate-300 mt-1 space-y-0.5">
                          <div>
                            {summary.year}년 {summary.day}일차 ({phaseText(summary.phase)}) ·{' '}
                            <span className="font-semibold text-white">
                              {summary.wins}승 {summary.losses}패 {summary.draws}무
                            </span>
                            {summary.championships > 0 && (
                              <span className="ml-1.5 text-amber-300 font-bold">
                                🏆{summary.championships}회
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 flex-wrap">
                            <span>자금 {formatCash(summary.cash, 1)}</span>
                            <span className="flex items-center gap-0.5">
                              <Clock className="w-3 h-3" /> {formatDateTime(summary.updatedAt)}
                            </span>
                            <span className="text-emerald-300/90 font-semibold">
                              보관 {daysLeft}일 남음
                            </span>
                          </div>
                          {summary.hasAutoBackup && summary.autoBackupLabel && (
                            <div className="text-[10px] text-sky-300/90">
                              월간 백업: {summary.autoBackupLabel}
                              {summary.autoBackupSavedAt
                                ? ` (${formatDateTime(summary.autoBackupSavedAt)})`
                                : ''}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          새 구단을 창단하거나 현재 구단을 복제해 보관할 수 있습니다.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {summary ? (
                    <>
                      {!isActive && (
                        <button
                          onClick={() => onSelectSlot(slotId)}
                          className="flex-1 min-w-[90px] py-1.5 px-2.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1"
                        >
                          <FolderOpen className="w-3.5 h-3.5" /> 불러오기
                        </button>
                      )}
                      {isActive && hasActiveGame && (
                        <button
                          onClick={() => onSaveCurrentToSlot(slotId)}
                          className="flex-1 min-w-[130px] py-1.5 px-2.5 rounded-lg bg-emerald-600/30 border border-emerald-500/50 text-emerald-200 text-[11px] font-bold flex items-center justify-center gap-1"
                        >
                          <Save className="w-3.5 h-3.5" /> 수동 저장 (+백업 갱신)
                        </button>
                      )}
                      {!isActive && hasActiveGame && (
                        <button
                          onClick={() => {
                            if (window.confirm(`슬롯 ${num}(${summary.clubName})을 현재 플레이 중인 구단으로 덮어쓸까요?`)) {
                              onSaveCurrentToSlot(slotId);
                            }
                          }}
                          className="py-1.5 px-2.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1"
                        >
                          <Save className="w-3 h-3" /> 덮어쓰기
                        </button>
                      )}
                      {summary.hasAutoBackup && (
                        <button
                          onClick={() => {
                            if (
                              window.confirm(
                                `슬롯 ${num}(${summary.clubName})을 월간 백업 [${summary.autoBackupLabel}] 시점으로 복구할까요?`,
                              )
                            ) {
                              onRestoreBackup(slotId);
                            }
                          }}
                          className="py-1.5 px-2.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[11px] font-semibold flex items-center justify-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> 백업 복구
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (window.confirm(`슬롯 ${num}(${summary.clubName}) 세이브를 삭제할까요? 복구할 수 없습니다.`)) {
                            onDeleteSlot(slotId);
                          }
                        }}
                        className="py-1.5 px-2.5 rounded-lg bg-rose-950/60 border border-rose-500/30 text-rose-300 text-[11px] font-semibold flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> 삭제
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => onNewClubInSlot(slotId)}
                        className="flex-1 min-w-[130px] py-1.5 px-2.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> 이 슬롯에 새 구단 창단
                      </button>
                      {hasActiveGame && (
                        <button
                          onClick={() => onSaveCurrentToSlot(slotId)}
                          className="py-1.5 px-2.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1"
                        >
                          <Save className="w-3 h-3" /> 현재 구단 복제 저장
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
