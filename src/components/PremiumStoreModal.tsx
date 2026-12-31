import React from 'react';
import { PRO_PACK_PRODUCT } from '../utils/billing';
import { useBackHandler } from '../utils/backNav';
import { X, Crown, CheckCircle2, RotateCcw, Shield, Sliders, TrendingUp, HeartPulse, UserCog, Dumbbell } from 'lucide-react';

interface Props {
  proUnlocked: boolean;
  onPurchase: () => void;
  onRestore: () => void;
  onToggleTest: (unlocked: boolean) => void;
  onClose: () => void;
}

export const PremiumStoreModal: React.FC<Props> = ({
  proUnlocked,
  onPurchase,
  onRestore,
  onToggleTest,
  onClose,
}) => {
  useBackHandler(true, onClose);

  const features = [
    { icon: Shield, color: 'text-amber-300 bg-amber-500/15 border-amber-400/30', title: '1. 난이도 조절', desc: '루키 · 보통 · 베테랑 · 레전드 4단계 (경기·수익·트레이드·해임 기준 연동)' },
    { icon: Sliders, color: 'text-sky-300 bg-sky-500/15 border-sky-400/30', title: '2. 감독 권한 전면 해제', desc: '타순·포지션·선발 로테이션 직접 수정 & 단장 해임 방지 자유 모드' },
    { icon: TrendingUp, color: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30', title: '3. 선수 성장 · 노화 곡선 조절', desc: '유망주 성장 속도 4단계(슈퍼스타 포함) 및 베테랑 노화 속도 3단계' },
    { icon: HeartPulse, color: 'text-rose-300 bg-rose-500/15 border-rose-400/30', title: '4. 부상 빈도 & 깊이 수정', desc: '부상 없음/낮음/보통/높음 및 회복 기간(경미/보통/심각) 맞춤 설정' },
    { icon: UserCog, color: 'text-violet-300 bg-violet-500/15 border-violet-400/30', title: '5. 선수 수치 에디터', desc: '선수 상세창에서 능력치·잠재력·나이·성향 편집 및 즉시 회복' },
    { icon: Dumbbell, color: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/30', title: '6. 훈련 확장 & 잠재력 돌파', desc: '특훈/멘탈 횟수 확장(+5/+10/무제한), 반복 특훈, 잠재력 돌파(25억)' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border border-amber-400/50 rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[92vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-gradient-to-br from-amber-500/25 via-slate-900 to-slate-950 border-b border-amber-400/30 flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-[10px] font-black">
              <Crown className="w-3 h-3" /> {PRO_PACK_PRODUCT.subtitle}
            </div>
            <h2 className="text-lg font-black text-white">{PRO_PACK_PRODUCT.title}</h2>
            <p className="text-[11px] text-slate-300">
              가챠·광고 없이 단 한 번의 결제로 모든 커스텀 옵션을 영구 해제합니다.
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

        {/* Features List */}
        <div className="p-4 overflow-y-auto space-y-2 flex-1">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="flex items-start gap-2.5 bg-slate-950/75 border border-slate-800 rounded-xl p-2.5">
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${f.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 flex items-center gap-1">
                    {f.title}
                    {proUnlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-snug mt-0.5">{f.desc}</div>
                </div>
              </div>
            );
          })}

          {/* Test Toggle Notice */}
          <div className="bg-slate-950/80 border border-slate-700/80 rounded-xl p-3 flex items-center justify-between gap-2 mt-2">
            <div>
              <div className="text-[11px] font-bold text-sky-300">테스트용 결제 언락 토글</div>
              <div className="text-[10px] text-slate-400">스토어 연동 전 기능 검증용 (실제 결제 없음)</div>
            </div>
            <button
              type="button"
              onClick={() => onToggleTest(!proUnlocked)}
              className={`shrink-0 w-12 h-7 rounded-full p-1 transition flex items-center ${
                proUnlocked ? 'bg-amber-400 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow" />
            </button>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/90 space-y-2 safe-pb">
          {proUnlocked ? (
            <div className="w-full py-3 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-black text-xs text-center flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> 프로 단장 에디션 (PRO) 활성화 완료
            </div>
          ) : (
            <button
              type="button"
              onClick={onPurchase}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 font-black text-sm shadow-lg active:scale-[0.99] transition"
            >
              {PRO_PACK_PRODUCT.priceLabel} 영구 잠금 해제 (테스트 결제)
            </button>
          )}
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <button
              type="button"
              onClick={onRestore}
              className="text-slate-400 hover:text-slate-200 flex items-center gap-1 px-2 py-1"
            >
              <RotateCcw className="w-3 h-3" /> 구매 복원
            </button>
            <span className="text-slate-500">Google Play · App Store 결제 연동 준비됨</span>
          </div>
        </div>
      </div>
    </div>
  );
};
