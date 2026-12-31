import React, { useState } from 'react';
import { Team } from '../types/game';
import { TeamLogo } from './TeamVisuals';
import { useBackHandler } from '../utils/backNav';
import {
  Home,
  Briefcase,
  Users,
  ArrowLeftRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trophy,
  Flame,
  Target,
  X,
} from 'lucide-react';

interface Props {
  userTeam: Team;
  onComplete: () => void;
}

export const OnboardingModal: React.FC<Props> = ({ userTeam, onComplete }) => {
  const [step, setStep] = useState(0);
  useBackHandler(true, onComplete);

  const primary = userTeam.branding.primaryColor;
  const total = 3;

  const tabsGuide = [
    { icon: Home, color: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30', title: '홈', desc: '오늘 경기 라이브 직관, 구단 현안 처리, 시즌 일정 확인' },
    { icon: Briefcase, color: 'text-amber-300 bg-amber-500/15 border-amber-500/30', title: '경영·스폰', desc: '스폰서 계약, 구장·돔·랜드마크 증축, 자체 모기업 창단' },
    { icon: Users, color: 'text-sky-300 bg-sky-500/15 border-sky-500/30', title: '선수·전략', desc: '1·2군 엔트리(28명), 전술 설정, 특훈·멘탈 케어, 코치진' },
    { icon: ArrowLeftRight, color: 'text-violet-300 bg-violet-500/15 border-violet-500/30', title: '이적·드래', desc: '신인 드래프트(연고 1차), FA·외국인 영입, 트레이드 협상' },
    { icon: BarChart3, color: 'text-rose-300 bg-rose-500/15 border-rose-500/30', title: '순위·기록', desc: '리그 순위, 타이틀 홀더, 명예의 전당, 구단 연도별 기록' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onComplete}
    >
      <div
        className="w-full max-w-md bg-slate-900 border rounded-3xl overflow-hidden shadow-2xl slide-up-fade"
        style={{ borderColor: `${primary}66` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent */}
        <div
          className="px-4 py-3 flex items-center justify-between border-b border-slate-800/80"
          style={{ background: `linear-gradient(135deg, ${primary}40, #0f172a 85%)` }}
        >
          <span className="text-[11px] font-black tracking-wide text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> 단장 취임 가이드 ({step + 1}/{total})
          </span>
          <button
            type="button"
            onClick={onComplete}
            aria-label="가이드 닫기"
            className="flex items-center gap-1 text-[10px] font-semibold text-slate-300 hover:text-white px-2 py-1 rounded-lg bg-slate-950/60 border border-slate-700/70"
          >
            건너뛰기 <X className="w-3 h-3" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 min-h-[340px] flex flex-col justify-between">
          {step === 0 && (
            <div className="space-y-4 text-center">
              <div className="flex justify-center">
                <div className="relative">
                  <TeamLogo branding={userTeam.branding} size={84} />
                  <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black shadow">
                    GM
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-black text-white">
                  {userTeam.branding.fullName}
                  <br />
                  초대 단장님, 환영합니다!
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  선수 영입부터 구단 재정, 구장 건설, 가을야구까지
                  <br />
                  한 구단의 전권을 쥐고 한국시리즈 우승에 도전하세요.
                </p>
              </div>
              <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3 space-y-2 text-left">
                <div className="text-[10px] font-bold text-slate-400 text-center">한 시즌 흐름</div>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-2">
                    <div className="text-[10px] font-black text-emerald-300">① 정규시즌</div>
                    <div className="text-[9px] text-slate-300 mt-0.5">144경기<br />순위 경쟁</div>
                  </div>
                  <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 p-2">
                    <div className="text-[10px] font-black text-amber-300">② 가을야구</div>
                    <div className="text-[9px] text-slate-300 mt-0.5">상위 5팀<br />스텝래더</div>
                  </div>
                  <div className="rounded-xl bg-sky-500/15 border border-sky-500/30 p-2">
                    <div className="text-[10px] font-black text-sky-300">③ 스토브리그</div>
                    <div className="text-[9px] text-slate-300 mt-0.5">드래프트·FA<br />시설·캠프</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <div className="text-center space-y-1">
                <h2 className="text-base font-black text-white">하단 5개 탭 핵심 역할</h2>
                <p className="text-[11px] text-slate-400">필요한 기능만 골라 빠르게 구단을 운영할 수 있습니다.</p>
              </div>
              <div className="space-y-2">
                {tabsGuide.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-2.5"
                    >
                      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100">{item.title}</div>
                        <div className="text-[10px] text-slate-400 leading-snug">{item.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="text-center space-y-1">
                <h2 className="text-base font-black text-white">첫 시즌 필승 3단계</h2>
                <p className="text-[11px] text-slate-400">아래 순서로 시작하면 금방 감이 잡힙니다.</p>
              </div>
              <div className="space-y-2.5">
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3 flex items-start gap-2.5">
                  <Flame className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-emerald-200">1. 오늘 경기 직관 & 작전 지시</div>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      홈 탭에서 <b>기본 · 총력전 · 강공 · 스몰볼</b> 작전을 고르고 라이브 전광판 중계로 경기를 즐기세요.
                    </p>
                  </div>
                </div>
                <div className="bg-sky-500/10 border border-sky-500/30 rounded-2xl p-3 flex items-start gap-2.5">
                  <Target className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-sky-200">2. 1군 28명 · 피로 · 특훈 관리</div>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      부상자나 지친 선수는 2군과 교체하고, 선수 카드의 <b>특훈·멘탈</b> 버튼으로 핵심 유망주를 키우세요.
                    </p>
                  </div>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 flex items-start gap-2.5">
                  <Trophy className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-amber-200">3. 스토브리그 연고 1차 지명 & 스폰서</div>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      시즌이 끝나면 우리 도(지역) 출신 유망주 우선 지명과 스폰서·시설 투자로 왕조를 설계하세요.
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-center text-slate-500 pt-1">
                이 가이드는 언제든 홈 카드의 <b>? 가이드</b> 또는 설정에서 다시 볼 수 있습니다.
              </p>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 pb-5 pt-2 space-y-3">
          <div className="flex items-center justify-center gap-1.5">
            {Array.from({ length: total }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`${idx + 1}단계`}
                onClick={() => setStep(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? 'w-6 bg-emerald-400' : 'w-2 bg-slate-700 hover:bg-slate-600'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> 이전
              </button>
            )}
            {step < total - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(total - 1, s + 1))}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1 active:scale-[0.99] transition"
              >
                다음 <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onComplete}
                className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black active:scale-[0.99] transition"
              >
                단장 업무 시작하기 ⚾
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
