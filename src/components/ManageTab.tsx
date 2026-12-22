import React, { useRef, useState } from 'react';
import { GameState, NamingSponsor, StadiumNamingDeal, SubSponsorDeal, Team } from '../types/game';
import { businessUpgradeCost, getIncomeForecast, getSponsorGoalProgress, upgradeFacilityCost } from '../sim/engine';
import { COLOR_PRESETS, MASCOT_OPTIONS } from '../data/world';
import { Building2, Briefcase, Wallet, Palette, Download, Upload, RotateCcw, Award, Store, Lock } from 'lucide-react';
import { TeamLogo, TeamUniform } from './TeamVisuals';
import { StadiumVisualCard } from './StadiumVisualCard';

interface Props {
  state: GameState;
  userTeam: Team;
  onAcceptNamingSponsor: (sponsor: NamingSponsor) => void;
  onAcceptStadiumDeal: (deal: StadiumNamingDeal) => void;
  onAcceptSubSponsor: (deal: SubSponsorDeal) => void;
  onUpgradeFacility: (kind: 'stadium' | 'dome' | 'amenities' | 'training' | 'farm') => void;
  onUpgradeBusiness: (kind: 'goodsShop' | 'foodCourt' | 'vipLounge' | 'ottChannel') => void;
  onRunMediaCampaign: (kind: 'cf' | 'variety' | 'fanEvent' | 'farmClinic') => void;
  onUpdateBranding: (patch: { baseName?: string; emblem?: string; primaryColor?: string; secondaryColor?: string; jerseyStyle?: 'classic' | 'pinstripe' | 'vneck' | 'raglan' }) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetGame: () => void;
}

const slotLabels: Record<SubSponsorDeal['slot'], string> = {
  uniform: '유니폼 패치',
  scoreboard: '전광판 광고',
  fence: '외야 펜스',
  digital: '구단 앱·배너',
};

const goalBar = (label: string, current: string, target: string, ratio: number, achieved: boolean) => (
  <div className="mt-1.5 space-y-1">
    <div className="flex justify-between text-[10px]">
      <span className={achieved ? 'text-emerald-300 font-bold' : 'text-slate-400'}>{label}</span>
      <span className="text-slate-300">{current} / {target}</span>
    </div>
    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
      <div
        className={`h-full transition-all ${achieved ? 'bg-emerald-400' : 'bg-amber-400'}`}
        style={{ width: `${Math.round(ratio * 100)}%` }}
      />
    </div>
  </div>
);

export const ManageTab: React.FC<Props> = ({
  state,
  userTeam,
  onAcceptNamingSponsor,
  onAcceptStadiumDeal,
  onAcceptSubSponsor,
  onUpgradeFacility,
  onUpgradeBusiness,
  onRunMediaCampaign,
  onUpdateBranding,
  onExportJson,
  onImportJson,
  onResetGame,
}) => {
  const [section, setSection] = useState<'sponsor' | 'business' | 'facility' | 'brand' | 'budget'>('sponsor');
  const fileRef = useRef<HTMLInputElement>(null);
  const payroll = state.players.filter((p) => p.teamId === userTeam.id).reduce((acc, p) => acc + p.salary, 0);
  const biz = userTeam.businessUpgrades ?? { goodsShop: 0, foodCourt: 0, vipLounge: 0, ottChannel: 0 };
  const cd = userTeam.campaignCooldowns ?? { cfDay: -30, varietyDay: -30, fanEventDay: -30, farmClinicDay: -30 };
  const famousCount = state.players.filter((p) => p.teamId === userTeam.id && p.rosterLevel === 1 && (p.fame ?? 30) >= 60).length;

  const activeNamingGoal = getSponsorGoalProgress(state, userTeam, userTeam.namingSponsor.bonusGoalType);
  const activeStadiumGoal = userTeam.stadiumDeal
    ? getSponsorGoalProgress(state, userTeam, userTeam.stadiumDeal.bonusGoalType)
    : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'sponsor', label: '스폰서', icon: Briefcase },
          { id: 'business', label: '수익사업', icon: Store },
          { id: 'facility', label: '시설', icon: Building2 },
          { id: 'brand', label: '네이밍', icon: Palette },
          { id: 'budget', label: '예산', icon: Wallet },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSection(item.id as typeof section)}
              className={`py-2 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 transition ${
                active ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {section === 'sponsor' && (
        <div className="space-y-4">
          {/* Active Naming Sponsor with Goal Progress */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> 현재 메인 스폰서 (보장 + 성과 옵션)
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                {userTeam.namingSponsor.industry}
              </span>
            </div>
            <div className="bg-slate-950/70 rounded-xl p-3 border border-slate-800">
              <div className="flex justify-between items-center">
                <span className="font-bold text-base">{userTeam.namingSponsor.name}</span>
                <span className="text-xs text-emerald-300 font-bold">
                  보장 {userTeam.namingSponsor.annualSupport}억
                  {userTeam.namingSponsor.bonusAmount > 0 && ` + 옵션 ${userTeam.namingSponsor.bonusAmount}억`}
                </span>
              </div>
              {userTeam.namingSponsor.bonusAmount > 0 &&
                goalBar(activeNamingGoal.label, activeNamingGoal.current, activeNamingGoal.target, activeNamingGoal.ratio, activeNamingGoal.achieved)}
            </div>

            {/* Active Stadium Deal progress */}
            {userTeam.stadiumDeal && (
              <div className="bg-slate-950/70 rounded-xl p-3 border border-slate-800">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-sky-300">구장명: {userTeam.stadiumDeal.stadiumFullName}</span>
                  <span>
                    보장 {userTeam.stadiumDeal.annualFee}억
                    {userTeam.stadiumDeal.bonusAmount ? ` + ${userTeam.stadiumDeal.bonusAmount}억` : ''}
                  </span>
                </div>
                {activeStadiumGoal && userTeam.stadiumDeal.bonusAmount ? (
                  goalBar(activeStadiumGoal.label, activeStadiumGoal.current, activeStadiumGoal.target, activeStadiumGoal.ratio, activeStadiumGoal.achieved)
                ) : null}
              </div>
            )}
          </section>

          {/* Goal-Based Naming Sponsor Offers */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">목적별 메인 스폰서 계약 (구단명 변경)</h3>
            <p className="text-[11px] text-slate-400">
              보장금을 낮추는 대신 <b>순위 · 팬심 · 팀 홈런 · 스타 영입</b> 조건 달성 시 고액 보너스를 받을 수 있습니다.
            </p>
            <div className="space-y-2 pt-1">
              {state.offers.namingOffers.map((o) => {
                const isCurrent = userTeam.namingSponsor.name === o.name;
                const lockedOffer = o.unlocked === false;
                const g = getSponsorGoalProgress(state, userTeam, o.bonusGoalType);
                return (
                  <div
                    key={o.id}
                    className={`bg-slate-950/70 border rounded-xl p-3 flex items-center justify-between gap-2 ${
                      lockedOffer ? 'border-slate-800/80 opacity-60' : 'border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                          T{o.tier} · {o.industry}
                        </span>
                        <span className="font-bold text-sm">{o.name}</span>
                        {lockedOffer && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            <Lock className="w-2.5 h-2.5" /> 잠김
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1">
                        보장 <b className="text-emerald-300">{o.annualSupport}억</b>
                        {o.bonusAmount > 0 ? (
                          <> · {g.label} 시 <b className="text-amber-300">+{o.bonusAmount}억</b></>
                        ) : (
                          ' · 추가 옵션 없음'
                        )}
                      </div>
                      {lockedOffer && o.unlockConditionText ? (
                        <div className="text-[10px] text-amber-300/90 mt-0.5 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5 shrink-0" /> 해금 조건: {o.unlockConditionText}
                        </div>
                      ) : (
                        o.description && <div className="text-[10px] text-slate-500 mt-0.5">{o.description}</div>
                      )}
                    </div>
                    <button
                      disabled={isCurrent || lockedOffer}
                      onClick={() => {
                        const locked = userTeam.namingSponsor.tier > 1 && userTeam.namingSponsor.yearsLeft > 0;
                        const penalty = locked ? Math.round(userTeam.namingSponsor.annualSupport * userTeam.namingSponsor.yearsLeft * 0.35 * 10) / 10 : 0;
                        if (locked && !window.confirm(`기존 스폰서 계약(${userTeam.namingSponsor.yearsLeft}년 남음)을 중도 해지할까요?\n위약금 ${penalty}억 및 팬 충성도 -4 페널티가 발생합니다.`)) return;
                        onAcceptNamingSponsor(o);
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold ${
                        isCurrent || lockedOffer ? 'bg-slate-800 text-slate-500' : 'bg-emerald-500 text-slate-950 active:scale-95'
                      }`}
                    >
                      {lockedOffer ? '미해금' : isCurrent ? '계약중' : userTeam.namingSponsor.tier > 1 && userTeam.namingSponsor.yearsLeft > 0 ? '위약 교체' : '선택'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Stadium Naming Rights */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">구장 네이밍 라이츠 (고정형 vs 성과형)</h3>
            <div className="space-y-2 pt-1">
              {state.offers.stadiumOffers.map((d) => {
                const lockedOffer = d.unlocked === false;
                const g = getSponsorGoalProgress(state, userTeam, d.bonusGoalType);
                return (
                  <div
                    key={d.id}
                    className={`bg-slate-950/70 border rounded-xl p-2.5 flex items-center justify-between gap-2 ${
                      lockedOffer ? 'border-slate-800/80 opacity-60' : 'border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs flex items-center gap-1.5 flex-wrap">
                        <span>{d.stadiumFullName}</span>
                        {lockedOffer && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            <Lock className="w-2.5 h-2.5" /> 잠김
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        보장 <b className="text-emerald-300">{d.annualFee}억</b>
                        {d.bonusAmount ? (
                          <> · {g.label} 시 <b className="text-amber-300">+{d.bonusAmount}억</b></>
                        ) : ' · 고정형'}
                        {' '}({d.yearsLeft}년)
                      </div>
                      {lockedOffer && d.unlockConditionText && (
                        <div className="text-[10px] text-amber-300/90 mt-0.5 flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5 shrink-0" /> 해금 조건: {d.unlockConditionText}
                        </div>
                      )}
                    </div>
                    <button
                      disabled={lockedOffer}
                      onClick={() => onAcceptStadiumDeal(d)}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold ${
                        lockedOffer ? 'bg-slate-800 text-slate-500' : 'bg-sky-500 text-slate-950 active:scale-95'
                      }`}
                    >
                      {lockedOffer ? '미해금' : '계약'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Sub Sponsors */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">목적별 서브 스폰서</h3>
            <div className="space-y-2">
              {state.offers.subOffers.map((s) => {
                const lockedOffer = s.unlocked === false;
                const active = userTeam.subSponsors.find((x) => x.slot === s.slot);
                const goalObj = getSponsorGoalProgress(state, userTeam, active?.bonusGoalType ?? s.bonusGoalType);
                return (
                  <div
                    key={s.id}
                    className={`bg-slate-950/70 border rounded-xl p-2.5 space-y-1.5 ${
                      lockedOffer && !active ? 'border-slate-800/80 opacity-60' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                          <span>{slotLabels[s.slot]}</span>
                          {lockedOffer && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                              <Lock className="w-2.5 h-2.5" /> 잠김
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-xs">
                          {active ? `${active.sponsorName} (계약중)` : `${s.sponsorName} 제안`}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          보장 {s.annualFee}억 · {goalObj.label} <b className="text-amber-300">+{s.bonusAmount}억</b>
                        </div>
                        {lockedOffer && s.unlockConditionText && (
                          <div className="text-[10px] text-amber-300/90 mt-0.5 flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5 shrink-0" /> 해금 조건: {s.unlockConditionText}
                          </div>
                        )}
                      </div>
                      <button
                        disabled={lockedOffer}
                        onClick={() => onAcceptSubSponsor(s)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                          lockedOffer
                            ? 'bg-slate-800 text-slate-500'
                            : 'bg-slate-700 hover:bg-emerald-500 hover:text-slate-950'
                        }`}
                      >
                        {lockedOffer ? '미해금' : active ? '교체' : '체결'}
                      </button>
                    </div>
                    {active && goalBar(goalObj.label, goalObj.current, goalObj.target, goalObj.ratio, goalObj.achieved)}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {section === 'business' && (
        <div className="space-y-4">
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-400">구단 수익 사업 확장 (초기 투자)</h3>
              <span className="text-xs font-bold text-slate-300">보유 {userTeam.finances.cash.toFixed(1)}억</span>
            </div>
            <p className="text-[11px] text-slate-400">
              홈 관중 수와 팬 충성도·유명도에 따라 매 경기 추가 매출이 발생합니다. (연간 유지비 +1.4억/Lv)
            </p>
            {[
              { kind: 'goodsShop' as const, title: '구단 공식 굿즈샵 확장', lv: biz.goodsShop, desc: '관중 × 팬 충성도 비례 굿즈 매출' },
              { kind: 'foodCourt' as const, title: '구장 시그니처 푸드코트', lv: biz.foodCourt, desc: '홈 관중 수 비례 식음 매출' },
              { kind: 'vipLounge' as const, title: 'VIP 스카이박스 라운지', lv: biz.vipLounge, desc: '관중 × 팀 성적 비례 프리미엄 매출' },
              { kind: 'ottChannel' as const, title: '구단 자체 OTT · 유튜브', lv: biz.ottChannel, desc: '팬 충성도 × 선수 유명도 비례 광고 매출' },
            ].map((item) => {
              const cost = businessUpgradeCost(item.kind, item.lv);
              const maxed = item.lv >= 3;
              const ok = !maxed && userTeam.finances.cash >= cost;
              return (
                <div key={item.kind} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs">
                      {item.title} <span className="text-emerald-400">Lv.{item.lv}/3</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{item.desc}</div>
                  </div>
                  <button
                    disabled={!ok}
                    onClick={() => onUpgradeBusiness(item.kind)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold ${
                      maxed ? 'bg-slate-800 text-slate-500' : ok ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {maxed ? 'MAX' : `${cost}억`}
                  </button>
                </div>
              );
            })}
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold text-amber-300">선수단 일괄 미디어 · 마케팅 활동 (피로도/비용 소모)</h3>
            <p className="text-[11px] text-slate-400">
              개별 지목 대신 조건에 맞는 선수단 전체가 일괄 참여합니다. (현재 유명도 60↑ 1군: <b className="text-emerald-300">{famousCount}명</b>)
            </p>
            <div className="space-y-2">
              {[
                {
                  kind: 'cf' as const,
                  title: '유명도 60↑ 스타 군단 CF 광고',
                  desc: `유명도 60↑ 1군 전원(${famousCount}명) 피로 +14 · 인원/유명도/팬심 비례 수익 · 20일 쿨다운`,
                  ready: state.day - cd.cfDay >= 20 && famousCount > 0,
                  wait: Math.max(0, 20 - (state.day - cd.cfDay)),
                },
                {
                  kind: 'variety' as const,
                  title: '1군 간판 3인 야구 예능 출연',
                  desc: '1군 유명도 TOP 3 피로 +12 · 유명도 +3 · 팬심 +2 · 즉시 수익 · 20일 쿨다운',
                  ready: state.day - cd.varietyDay >= 20,
                  wait: Math.max(0, 20 - (state.day - cd.varietyDay)),
                },
                {
                  kind: 'fanEvent' as const,
                  title: '1군 전체 팬 사인회 · 팝업스토어',
                  desc: '초기투자 4억 · 1군 전원 피로 +5 · 팬심 +3 · 관중/팬심 비례 수익 · 25일 쿨다운',
                  ready: state.day - cd.fanEventDay >= 25 && userTeam.finances.cash >= 4,
                  wait: Math.max(0, 25 - (state.day - cd.fanEventDay)),
                },
                {
                  kind: 'farmClinic' as const,
                  title: '2군 전체 지역 유소년 클리닉',
                  desc: '초기투자 1억 · 2군 전원 피로 +6 · 팬심 +2 · 지역 밀착 수익 · 20일 쿨다운',
                  ready: state.day - (cd.farmClinicDay ?? -30) >= 20 && userTeam.finances.cash >= 1,
                  wait: Math.max(0, 20 - (state.day - (cd.farmClinicDay ?? -30))),
                },
              ].map((c) => (
                <div key={c.kind} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs">{c.title}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{c.desc}</div>
                  </div>
                  <button
                    disabled={!c.ready}
                    onClick={() => onRunMediaCampaign(c.kind)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                      c.ready ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {c.wait > 0 ? `${c.wait}일` : '진행'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {section === 'facility' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300">구장 · 훈련시설 업그레이드</h3>
            <span className="text-xs font-bold text-emerald-400">보유 {userTeam.finances.cash.toFixed(1)}억</span>
          </div>
          <StadiumVisualCard team={userTeam} />
          {[
            { kind: 'stadium' as const, title: '구장 좌석 증축', level: userTeam.facilities.stadiumLevel, max: 5, desc: '최대 관중 및 구장 스폰서 가치 상승' },
            { kind: 'amenities' as const, title: '전광판 · 푸드 · 굿즈존', level: userTeam.facilities.amenitiesLevel, max: 5, desc: '객단가·굿즈 매출·팬 충성도 상승' },
            { kind: 'training' as const, title: '트레이닝 · 재활 센터', level: userTeam.facilities.trainingLevel, max: 5, desc: '체력 회복 증가, 부상 확률 감소' },
            { kind: 'farm' as const, title: '2군 육성 시설', level: userTeam.facilities.farmLevel, max: 5, desc: '신인·유망주 성장 속도 가속' },
          ].map((f) => {
            const cost = upgradeFacilityCost(f.kind, f.level);
            const maxed = f.level >= f.max;
            const canAfford = userTeam.finances.cash >= cost && !maxed;
            return (
              <div key={f.kind} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm">
                    {f.title} <span className="text-emerald-400 text-xs">Lv.{f.level}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{f.desc}</div>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => onUpgradeFacility(f.kind)}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold ${
                    maxed
                      ? 'bg-slate-800 text-slate-500'
                      : canAfford
                      ? 'bg-emerald-500 text-slate-950 active:scale-95'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {maxed ? 'MAX' : `${cost}억`}
                </button>
              </div>
            );
          })}

          <div className="bg-gradient-to-r from-sky-500/15 to-slate-950 border border-sky-500/30 rounded-xl p-3 flex items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-sky-300">
                돔구장 전환 {userTeam.facilities.dome ? '(완공됨)' : ''}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">좌석 +5,000, 우천 취소 제거, 구장 스폰서 대폭 상승</div>
            </div>
            <button
              disabled={userTeam.facilities.dome || userTeam.finances.cash < 180}
              onClick={() => onUpgradeFacility('dome')}
              className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold ${
                userTeam.facilities.dome
                  ? 'bg-sky-500/20 text-sky-300'
                  : userTeam.finances.cash >= 180
                  ? 'bg-sky-400 text-slate-950 active:scale-95'
                  : 'bg-slate-800 text-slate-500'
              }`}
            >
              {userTeam.facilities.dome ? '완료' : '180억'}
            </button>
          </div>
        </section>
      )}

      {section === 'brand' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-4">
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-800" style={{ background: `linear-gradient(135deg, ${userTeam.branding.primaryColor}33, #0f172a)` }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamLogo branding={userTeam.branding} size={48} />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">현재 구단명</div>
                <div className="text-base font-bold truncate">{userTeam.branding.fullName}</div>
              </div>
            </div>
            <TeamUniform branding={userTeam.branding} size={50} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">구단 애칭 변경</label>
            <input
              value={userTeam.branding.baseName}
              onChange={(e) => onUpdateBranding({ baseName: e.target.value })}
              maxLength={12}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm"
            />
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {MASCOT_OPTIONS.map((m) => (
                <button
                  key={m.name}
                  onClick={() => onUpdateBranding({ baseName: m.name, emblem: m.emblem })}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                >
                  {m.emblem} {m.name}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">팀 컬러 & 유니폼 스타일</label>
            <div className="grid grid-cols-4 gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.name}
                  onClick={() => onUpdateBranding({ primaryColor: c.primary, secondaryColor: c.secondary })}
                  className="h-8 rounded-lg border border-white/15"
                  style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }}
                />
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[
                { id: 'classic' as const, l: '클래식' },
                { id: 'pinstripe' as const, l: '핀스트라이프' },
                { id: 'vneck' as const, l: 'V넥 컬러' },
                { id: 'raglan' as const, l: '나그랑' },
              ].map((j) => (
                <button
                  key={j.id}
                  onClick={() => onUpdateBranding({ jerseyStyle: j.id })}
                  className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                    (userTeam.branding.jerseyStyle ?? 'classic') === j.id
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {j.l}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {section === 'budget' && (() => {
        const rows = getIncomeForecast(state, userTeam);
        const hasBonus = rows.some((r) => r.sponsorBonus > 0);
        const hasTax = rows.some((r) => r.luxuryTax > 0);
        const capSpace = Math.round((state.salaryCap - payroll) * 10) / 10;
        return (
        <div className="space-y-3">
          {/* 3-Year Income Statement Forecast */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-200">손익계산서 (현재 · 1~2년 예상)</h3>
              <span className="text-[10px] text-rose-300">-30억 이하 자본잠식 해고</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-right">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="text-left py-1">항목(억)</th>
                    {rows.map((r) => (
                      <th key={r.label} className="py-1">{r.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  <tr><td className="text-left py-1 text-slate-300">입장·굿즈</td>{rows.map((r) => <td key={r.year}>{r.ticketGoods.toFixed(1)}</td>)}</tr>
                  <tr><td className="text-left py-1 text-amber-300">수익사업</td>{rows.map((r) => <td key={r.year}>{r.business.toFixed(1)}</td>)}</tr>
                  <tr><td className="text-left py-1 text-slate-300">중계권</td>{rows.map((r) => <td key={r.year}>{r.tv.toFixed(1)}</td>)}</tr>
                  <tr><td className="text-left py-1 text-sky-300">스폰서(보장)</td>{rows.map((r) => <td key={r.year}>{r.sponsors.toFixed(1)}</td>)}</tr>
                  {hasBonus && (
                    <tr><td className="text-left py-1 text-emerald-300">스폰서 보너스(달성)</td>{rows.map((r) => <td key={r.year}>{r.sponsorBonus > 0 ? `+${r.sponsorBonus.toFixed(1)}` : '0.0'}</td>)}</tr>
                  )}
                  <tr className="text-rose-300/90"><td className="text-left py-1">선수 연봉</td>{rows.map((r) => <td key={r.year}>-{r.payroll.toFixed(1)}</td>)}</tr>
                  <tr className="text-rose-300/90"><td className="text-left py-1">코치·유지비</td>{rows.map((r) => <td key={r.year}>-{(r.coaches + r.upkeep).toFixed(1)}</td>)}</tr>
                  {hasTax && (
                    <tr className="text-rose-300/90"><td className="text-left py-1">사치세</td>{rows.map((r) => <td key={r.year}>-{r.luxuryTax.toFixed(1)}</td>)}</tr>
                  )}
                  <tr className="text-rose-300/90"><td className="text-left py-1">방출·위약금(기지급)</td>{rows.map((r) => <td key={r.year}>-{r.deadCap.toFixed(1)}</td>)}</tr>
                  <tr className="font-bold border-t border-slate-700">
                    <td className="text-left py-1.5">당기순손익</td>
                    {rows.map((r) => <td key={r.year} className={r.net >= 0 ? 'text-emerald-300' : 'text-rose-400'}>{r.net >= 0 ? `+${r.net.toFixed(1)}` : r.net.toFixed(1)}</td>)}
                  </tr>
                  <tr className="font-bold">
                    <td className="text-left py-1">예상 현금</td>
                    {rows.map((r) => <td key={r.year} className={r.projectedCash <= -30 ? 'text-rose-400' : 'text-slate-100'}>{r.projectedCash.toFixed(1)}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-500">
              ※ 포스트시즌 배당금(6~22억) 및 이사회 목표 달성 보너스(+12억)는 시즌 종료 시 별도 정산됩니다. 방출·위약금은 발생 즉시 현금에서 차감되어 예상 현금에서 이중 차감하지 않습니다.
            </p>
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs">
            <h3 className="font-bold text-slate-300">현재 시즌 재정 현황</h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">보유 자금</div>
                <div className="text-base font-bold text-emerald-400">{userTeam.finances.cash.toFixed(1)}억</div>
              </div>
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">연봉 / 샐러리캡</div>
                <div className={`text-base font-bold ${payroll > state.salaryCap ? 'text-rose-400' : 'text-slate-100'}`}>
                  {payroll.toFixed(1)} / {state.salaryCap}억
                </div>
                <div className={`text-[10px] font-semibold ${capSpace >= 0 ? 'text-emerald-400' : 'text-rose-300'}`}>
                  {capSpace >= 0 ? `잔여 +${capSpace.toFixed(1)}억` : `초과 ${Math.abs(capSpace).toFixed(1)}억`}
                </div>
              </div>
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">누적 입장 수익</div>
                <div className="font-bold">{userTeam.finances.ticketIncome.toFixed(1)}억</div>
              </div>
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">누적 굿즈 수익</div>
                <div className="font-bold">{userTeam.finances.goodsIncome.toFixed(1)}억</div>
              </div>
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">누적 관중</div>
                <div className="font-bold">{userTeam.finances.totalAttendance.toLocaleString()}명</div>
              </div>
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">스폰서 보장 합계</div>
                <div className="font-bold text-sky-300">
                  {(
                    userTeam.namingSponsor.annualSupport +
                    (userTeam.stadiumDeal?.annualFee ?? 0) +
                    userTeam.subSponsors.reduce((a, b) => a + b.annualFee, 0)
                  ).toFixed(1)}억
                </div>
              </div>
            </div>
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">세이브 백업 / 관리</h3>
            <p className="text-[11px] text-slate-400">브라우저 캐시 초기화에 대비해 JSON 파일로 백업할 수 있습니다.</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onExportJson}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> JSON 백업
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" /> JSON 복원
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportJson(file);
                }}
              />
            </div>
            <button
              onClick={onResetGame}
              className="w-full py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5 mt-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 새 구단 창단 (초기화)
            </button>
          </section>
        </div>
        );
      })()}
    </div>
  );
};
