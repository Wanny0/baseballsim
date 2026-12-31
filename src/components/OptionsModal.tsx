import React from 'react';
import { GameOptions } from '../types/game';
import { playSound, setSoundConfig } from '../audio/sound';
import { X, Settings, Volume2, VolumeX, Save } from 'lucide-react';
import { useBackHandler } from '../utils/backNav';

interface Props {
  options: GameOptions;
  onChange: (next: GameOptions) => void;
  onOpenGuide?: () => void;
  onClose: () => void;
}

export const OptionsModal: React.FC<Props> = ({ options, onChange, onOpenGuide, onClose }) => {
  useBackHandler(true, onClose);
  const items: { key: 'allowManualLineup' | 'regionalFirstPick' | 'cannotBeFired'; title: string; desc: string }[] = [
    {
      key: 'allowManualLineup',
      title: '타순 · 포지션 · 로테이션 직접 수정',
      desc: 'OFF: 감독 전권(단장 모드) / ON: 타순·포지션·선발·마무리 직접 수정 허용',
    },
    {
      key: 'regionalFirstPick',
      title: '연고지 1차 우선 지명',
      desc: 'ON: 신인 드래프트 전 같은 도(연고지) 출신 유망주 1명 우선 지명 가능',
    },
    {
      key: 'cannotBeFired',
      title: '단장 해임 방지 (자유 모드)',
      desc: 'ON: 자본잠식이나 이사회 목표 연속 미달 시에도 해임되지 않음',
    },
  ];

  const soundOn = options.soundEnabled ?? true;
  const soundVol = options.soundVolume ?? 0.65;
  const autoSaveOn = options.autoSaveEnabled !== false;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold flex items-center gap-1.5">
            <Settings className="w-4 h-4 text-emerald-400" /> 게임 옵션 설정
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {items.map((item) => {
            const on = Boolean(options[item.key]);
            return (
              <div key={item.key} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-100">{item.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{item.desc}</div>
                </div>
                <button
                  onClick={() => onChange({ ...options, [item.key]: !on })}
                  className={`shrink-0 w-12 h-7 rounded-full p-1 transition flex items-center ${
                    on ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </button>
              </div>
            );
          })}

          {/* Auto-save setting */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5 text-emerald-400" />
                자동 저장 (30일 보관 · 월간 백업)
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                ON: 구단별 세이브 슬롯에 진행 내역을 30일간 자동 보관하고 매 30일차·스토브리그마다 복구용 백업을 자동 생성합니다.
              </div>
            </div>
            <button
              onClick={() => onChange({ ...options, autoSaveEnabled: !autoSaveOn })}
              className={`shrink-0 w-12 h-7 rounded-full p-1 transition flex items-center ${
                autoSaveOn ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>

          {/* Sound Settings */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                  {soundOn ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                  효과음 (사운드)
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">타격음, 승리·우승 팡파르, 계약/알림 효과음 (오프라인 지원)</div>
              </div>
              <button
                onClick={() => {
                  const nextOn = !soundOn;
                  setSoundConfig({ enabled: nextOn, volume: soundVol });
                  onChange({ ...options, soundEnabled: nextOn, soundVolume: soundVol });
                  if (nextOn) playSound('click');
                }}
                className={`shrink-0 w-12 h-7 rounded-full p-1 transition flex items-center ${
                  soundOn ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] text-slate-400 shrink-0 w-12">볼륨 {Math.round(soundVol * 100)}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(soundVol * 100)}
                disabled={!soundOn}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  setSoundConfig({ enabled: soundOn, volume: v });
                  onChange({ ...options, soundEnabled: soundOn, soundVolume: v });
                }}
                className="flex-1 accent-emerald-400 disabled:opacity-40"
              />
              <button
                type="button"
                disabled={!soundOn}
                onClick={() => {
                  setSoundConfig({ enabled: soundOn, volume: soundVol });
                  playSound('homerun');
                }}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold disabled:opacity-40"
              >
                테스트
              </button>
            </div>
          </div>

          {onOpenGuide && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
                onOpenGuide();
              }}
              className="w-full py-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              📘 단장 가이드 (튜토리얼) 다시 보기
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
