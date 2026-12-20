import React, { useRef, useState } from 'react';
import { GameState, NamingSponsor, StadiumNamingDeal, SubSponsorDeal, Team } from '../types/game';
import { upgradeFacilityCost } from '../sim/engine';
import { COLOR_PRESETS, MASCOT_OPTIONS } from '../data/world';
import { Building2, Briefcase, Wallet, Palette, Download, Upload, RotateCcw, Award } from 'lucide-react';

interface Props {
  state: GameState;
  userTeam: Team;
  onAcceptNamingSponsor: (sponsor: NamingSponsor) => void;
  onAcceptStadiumDeal: (deal: StadiumNamingDeal) => void;
  onAcceptSubSponsor: (deal: SubSponsorDeal) => void;
  onUpgradeFacility: (kind: 'stadium' | 'dome' | 'amenities' | 'training' | 'farm') => void;
  onUpdateBranding: (patch: { baseName?: string; emblem?: string; primaryColor?: string; secondaryColor?: string }) => void;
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

export const ManageTab: React.FC<Props> = ({
  state,
  userTeam,
  onAcceptNamingSponsor,
  onAcceptStadiumDeal,
  onAcceptSubSponsor,
  onUpgradeFacility,
  onUpdateBranding,
  onExportJson,
  onImportJson,
  onResetGame,
}) => {
  const [section, setSection] = useState<'sponsor' | 'facility' | 'brand' | 'budget'>('sponsor');
  const fileRef = useRef<HTMLInputElement>(null);
  const payroll = state.players.filter((p) => p.teamId === userTeam.id).reduce((acc, p) => acc + p.salary, 0);

  return (
    <div className="space-y-4">
      {/* Sub-navigation pills */}
      <div className="grid grid-cols-4 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'sponsor', label: '스폰서', icon: Briefcase },
          { id: 'facility', label: '구장·시설', icon: Building2 },
          { id: 'brand', label: '네이밍', icon: Palette },
          { id: 'budget', label: '예산·저장', icon: Wallet },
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
          {/* Current Naming Sponsor */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> 현재 모기업 (메인 네이밍 스폰서)
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                Tier {userTeam.namingSponsor.tier}
              </span>
            </div>
            <div className="bg-slate-950/70 rounded-xl p-3 border border-slate-800">
              <div className="font-bold text-base">{userTeam.namingSponsor.name}</div>
              <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                <span>연간 지원: <b className="text-emerald-300">{userTeam.namingSponsor.annualSupport}억</b></span>
                <span>업종: {userTeam.namingSponsor.industry}</span>
                <span>압박도: {userTeam.namingSponsor.pressure}</span>
              </div>
            </div>
          </section>

          {/* Corporate Takeover / Naming Offers */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">대기업 유치 · 모기업 입찰 제안</h3>
            <p className="text-[11px] text-slate-400">성적·팬심·시장 규모가 높아질수록 Tier 3~4 대기업 제안이 열립니다. 교체 시 구단명이 바뀝니다.</p>
            <div className="space-y-2 pt-1">
              {state.offers.namingOffers.map((o) => {
                const isCurrent = userTeam.namingSponsor.name === o.name;
                return (
                  <div key={o.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          o.tier === 4 ? 'bg-amber-500/20 text-amber-300' : o.tier === 3 ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-700 text-slate-300'
                        }`}>
                          T{o.tier}
                        </span>
                        <span className="font-bold text-sm">{o.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        연 {o.annualSupport}억 · {o.industry}
                        {o.bonusAmount > 0 && ` · 보너스 +${o.bonusAmount}억`}
                      </div>
                    </div>
                    <button
                      disabled={isCurrent}
                      onClick={() => onAcceptNamingSponsor(o)}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold ${
                        isCurrent ? 'bg-slate-800 text-slate-500' : 'bg-emerald-500 text-slate-950 active:scale-95'
                      }`}
                    >
                      {isCurrent ? '계약중' : '유치'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Stadium Naming Rights */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">구장 네이밍 라이츠 (구장 스폰서)</h3>
            <div className="text-[11px] text-slate-400">
              현재 구장명: <b className="text-slate-100">{userTeam.stadiumDeal ? userTeam.stadiumDeal.stadiumFullName : userTeam.stadiumBaseName}</b>
              {userTeam.stadiumDeal && ` (연 ${userTeam.stadiumDeal.annualFee}억 · 잔여 ${userTeam.stadiumDeal.yearsLeft}년)`}
            </div>
            <div className="space-y-2 pt-1">
              {state.offers.stadiumOffers.map((d) => (
                <div key={d.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs">{d.stadiumFullName}</div>
                    <div className="text-[11px] text-slate-400">
                      연 {d.annualFee}억 · {d.yearsLeft}년 · {d.contractType === 'fixed' ? '고정형' : '성과형'}
                    </div>
                  </div>
                  <button
                    onClick={() => onAcceptStadiumDeal(d)}
                    className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-500 text-slate-950 active:scale-95"
                  >
                    계약
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Sub Sponsors */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">서브 스폰서 슬롯</h3>
            <div className="space-y-2">
              {state.offers.subOffers.map((s) => {
                const active = userTeam.subSponsors.find((x) => x.slot === s.slot);
                return (
                  <div key={s.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-slate-400">{slotLabels[s.slot]}</div>
                      <div className="font-bold text-xs">
                        {active ? `${active.sponsorName} (계약중 연 ${active.annualFee}억)` : `${s.sponsorName} 제안`}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        연 {s.annualFee}억{s.bonusAmount > 0 ? ` + 조건보너스 ${s.bonusAmount}억` : ''}
                      </div>
                    </div>
                    <button
                      onClick={() => onAcceptSubSponsor(s)}
                      className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-700 hover:bg-emerald-500 hover:text-slate-950 transition"
                    >
                      {active ? '교체' : '체결'}
                    </button>
                  </div>
                );
              })}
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

          {/* Dome Stadium */}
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
          <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-800" style={{ background: `linear-gradient(135deg, ${userTeam.branding.primaryColor}33, #0f172a)` }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: userTeam.branding.primaryColor }}>
              {userTeam.branding.emblem}
            </div>
            <div>
              <div className="text-[11px] text-slate-400">현재 구단명</div>
              <div className="text-lg font-bold">{userTeam.branding.fullName}</div>
            </div>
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
            <label className="text-xs text-slate-400">팀 컬러 변경</label>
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
          </div>
        </section>
      )}

      {section === 'budget' && (
        <div className="space-y-3">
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
                <div className="text-slate-400">스폰서 예상 합계</div>
                <div className="font-bold text-sky-300">
                  {(
                    userTeam.namingSponsor.annualSupport * 0.65 +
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
      )}
    </div>
  );
};
