import React from 'react';
import {
  AgingRate,
  GameDifficulty,
  GameOptions,
  GrowthCurveSpeed,
  InjuryFrequency,
  InjurySeverity,
} from '../types/game';
import { Settings, X, Volume2, VolumeX, Save, Crown, Lock, CheckCircle2 } from 'lucide-react';
import { playSound, setSoundConfig } from '../audio/sound';
import { useBackHandler } from '../utils/backNav';

interface Props {
  options: GameOptions;
  proUnlocked: boolean;
  onToggleTestPro: (unlocked: boolean) => void;
  onOpenProStore: () => void;
  onChange: (next: GameOptions) => void;
  onOpenGuide?: () => void;
  onClose: () => void;
}

const ChipGroup = <T extends string | number>({
  value,
  items,
  locked,
  onSelect,
  onLockedClick,
}: {
  value: T;
  items: { id: T; label: string }[];
  locked: boolean;
  onSelect: (id: T) => void;
  onLockedClick: () => void;
}) => (
  <div className={`grid gap-1 ${items.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
    {items.map((it) => {
      const active = value === it.id;
      return (
        <button
          key={String(it.id)}
          type="button"
          onClick={() => {
            if (locked) {
              onLockedClick();
              return;
            }
            playSound('click');
            onSelect(it.id);
          }}
          className={`py-1.5 rounded-lg text-[10px] font-bold border transition ${
            active
              ? locked
                ? 'bg-slate-800 border-slate-700 text-slate-300'
                : 'bg-amber-400 border-amber-300 text-slate-950'
              : locked
              ? 'bg-slate-950/50 border-slate-800 text-slate-500'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          {it.label}
        </button>
      );
    })}
  </div>
);

export const OptionsModal: React.FC<Props> = ({
  options,
  proUnlocked,
  onToggleTestPro,
  onOpenProStore,
  onChange,
  onOpenGuide,
  onClose,
}) => {
  useBackHandler(true, onClose);
  const soundOn = options.soundEnabled ?? true;
  const soundVol = options.soundVolume ?? 0.65;
  const autoSaveOn = options.autoSaveEnabled !== false;
  const locked = !proUnlocked;

  const proToggleRow = (
    key: 'allowManualLineup' | 'cannotBeFired' | 'allowRepeatTraining',
    title: string,
    desc: string,
  ) => {
    const val = Boolean(options[key]);
    return (
      <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
            <span>{title}</span>
            {locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{desc}</div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (locked) {
              onOpenProStore();
              return;
            }
            playSound('click');
            onChange({ ...options, [key]: !val });
          }}
          className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition flex items-center ${
            !locked && val ? 'bg-amber-400 justify-end' : 'bg-slate-700 justify-start'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white shadow" />
        </button>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-3.5 max-h-[92vh] overflow-y-auto"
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

        {/* Premium PRO Edition Banner + Test Unlock Toggle */}
        <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-500/20 via-slate-950 to-slate-900 p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-black text-amber-200">프로 단장 에디션 (PRO)</span>
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                    proUnlocked
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {proUnlocked ? '잠금 해제됨' : '미구매 · ₩4,900'}
                </span>
              </div>
              <div className="text-[10px] text-slate-300 mt-0.5">
                난이도 · 감독 권한 · 성장/노화 · 부상 · 선수 에디터 · 훈련 확장
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenProStore}
              className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[10px] font-black active:scale-95 transition"
            >
              {proUnlocked ? '혜택 보기' : '스토어 열기'}
            </button>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-amber-400/20">
            <span className="text-[10px] font-semibold text-sky-300">테스트용 PRO 결제 언락 토글</span>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onToggleTestPro(!proUnlocked);
              }}
              className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition flex items-center ${
                proUnlocked ? 'bg-amber-400 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>
        </div>

        {/* Free Core Settings */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-slate-400 px-0.5">기본 설정</div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-100">연고지 1차 우선 지명</div>
              <div className="text-[10px] text-slate-400 mt-0.5">신인 드래프트 전 같은 도 출신 유망주 1명 우선 지명</div>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onChange({ ...options, regionalFirstPick: !options.regionalFirstPick });
              }}
              className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition flex items-center ${
                options.regionalFirstPick ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5 text-emerald-400" /> 자동 저장 · 30일 보관
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">진행 내용을 자동 저장하고 월간 백업을 보관합니다.</div>
            </div>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onChange({ ...options, autoSaveEnabled: !autoSaveOn });
              }}
              className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition flex items-center ${
                autoSaveOn ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>

          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                {soundOn ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                효과음 (볼륨 {Math.round(soundVol * 100)}%)
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextOn = !soundOn;
                  setSoundConfig({ enabled: nextOn, volume: soundVol });
                  onChange({ ...options, soundEnabled: nextOn, soundVolume: soundVol });
                  if (nextOn) playSound('click');
                }}
                className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition flex items-center ${
                  soundOn ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
            <div className="flex items-center gap-2">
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
        </div>

        {/* PRO Custom Settings (1~6) */}
        <div className="space-y-2.5 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" /> PRO 커스텀 설정 (1~6)
            </span>
            {locked ? (
              <span className="text-[9px] text-amber-300/80">잠김 · 클릭 시 스토어 열림</span>
            ) : (
              <span className="text-[9px] text-emerald-300 flex items-center gap-0.5">
                <CheckCircle2 className="w-3 h-3" /> 전체 활성화
              </span>
            )}
          </div>

          {/* 1. 난이도 조절 */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              1. 난이도 조절 {locked && <Lock className="w-3 h-3 text-amber-400" />}
            </div>
            <ChipGroup<GameDifficulty>
              value={options.difficulty ?? 'normal'}
              items={[
                { id: 'rookie', label: '루키' },
                { id: 'normal', label: '보통' },
                { id: 'veteran', label: '베테랑' },
                { id: 'legend', label: '레전드' },
              ]}
              locked={locked}
              onLockedClick={onOpenProStore}
              onSelect={(v) => onChange({ ...options, difficulty: v })}
            />
          </div>

          {/* 2. 감독 옵션 해제 */}
          <div className="space-y-1.5">
            {proToggleRow(
              'allowManualLineup',
              '2. 타순 · 포지션 · 로테이션 직접 수정',
              'ON 시 감독 전권을 해제하고 직접 선발/타순을 지정합니다.',
            )}
            {proToggleRow(
              'cannotBeFired',
              '2. 단장 해임 방지 (자유 모드)',
              'ON 시 자본잠식·목표 연속 미달에도 해임되지 않습니다.',
            )}
          </div>

          {/* 3. 선수 성장 · 노화 곡선 조절 */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 space-y-2">
            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              3. 선수 성장 · 노화 곡선 {locked && <Lock className="w-3 h-3 text-amber-400" />}
            </div>
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">성장 속도</div>
              <ChipGroup<GrowthCurveSpeed>
                value={options.growthCurveSpeed ?? 'normal'}
                items={[
                  { id: 'slow', label: '느림' },
                  { id: 'normal', label: '보통' },
                  { id: 'fast', label: '빠름' },
                  { id: 'superstar', label: '슈퍼스타' },
                ]}
                locked={locked}
                onLockedClick={onOpenProStore}
                onSelect={(v) => onChange({ ...options, growthCurveSpeed: v })}
              />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">노화 속도</div>
              <ChipGroup<AgingRate>
                value={options.agingRate ?? 'normal'}
                items={[
                  { id: 'slow', label: '완만' },
                  { id: 'normal', label: '보통' },
                  { id: 'fast', label: '빠름' },
                ]}
                locked={locked}
                onLockedClick={onOpenProStore}
                onSelect={(v) => onChange({ ...options, agingRate: v })}
              />
            </div>
          </div>

          {/* 4. 부상 빈도 & 깊이 수정 */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 space-y-2">
            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              4. 부상 빈도 & 깊이 {locked && <Lock className="w-3 h-3 text-amber-400" />}
            </div>
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">발생 빈도</div>
              <ChipGroup<InjuryFrequency>
                value={options.injuryFrequency ?? 'normal'}
                items={[
                  { id: 'off', label: '없음' },
                  { id: 'low', label: '낮음' },
                  { id: 'normal', label: '보통' },
                  { id: 'high', label: '높음' },
                ]}
                locked={locked}
                onLockedClick={onOpenProStore}
                onSelect={(v) => onChange({ ...options, injuryFrequency: v })}
              />
            </div>
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">부상 깊이 (회복 기간)</div>
              <ChipGroup<InjurySeverity>
                value={options.injurySeverity ?? 'normal'}
                items={[
                  { id: 'mild', label: '경미' },
                  { id: 'normal', label: '보통' },
                  { id: 'severe', label: '심각' },
                ]}
                locked={locked}
                onLockedClick={onOpenProStore}
                onSelect={(v) => onChange({ ...options, injurySeverity: v })}
              />
            </div>
          </div>

          {/* 5. 선수 수치 에디터 안내 */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                5. 선수 수치 에디터 {locked && <Lock className="w-3 h-3 text-amber-400" />}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                선수 상세창의 <b>수치 조정 (PRO)</b> 버튼으로 능력치·잠재력·나이·부상을 직접 편집합니다.
              </div>
            </div>
            {proUnlocked ? (
              <span className="shrink-0 text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                사용 가능
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenProStore}
                className="shrink-0 text-[9px] font-bold px-2 py-1 rounded bg-amber-400/20 text-amber-200 border border-amber-400/40"
              >
                잠금 해제
              </button>
            )}
          </div>

          {/* 6. 선수 훈련 확장 */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-2.5 space-y-2">
            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              6. 선수 훈련 확장 {locked && <Lock className="w-3 h-3 text-amber-400" />}
            </div>
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">시즌 특훈 · 멘탈 케어 추가 횟수</div>
              <ChipGroup<0 | 5 | 10 | 99>
                value={options.extraTrainingSessions ?? 0}
                items={[
                  { id: 0, label: '기본' },
                  { id: 5, label: '+5회' },
                  { id: 10, label: '+10회' },
                  { id: 99, label: '무제한' },
                ]}
                locked={locked}
                onLockedClick={onOpenProStore}
                onSelect={(v) => onChange({ ...options, extraTrainingSessions: v })}
              />
            </div>
          </div>
          {proToggleRow(
            'allowRepeatTraining',
            '6. 동일 선수 반복 특훈 허용',
            'ON 시 한 선수에게 시즌 중 여러 번 특훈·잠재력 돌파를 실행할 수 있습니다.',
          )}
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
  );
};
