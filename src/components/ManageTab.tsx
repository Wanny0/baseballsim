import React, { useEffect, useRef, useState } from 'react';
import { BatterPosition, CorpSpecialty, GameState, JerseyStyle, NamingSponsor, StadiumNamingDeal, SubSponsorDeal, Team, UnlockId } from '../types/game';
import {
  CORP_ACTIONS,
  CORP_ANNUAL_SUPPORT,
  CORP_INDUSTRIES,
  CORP_LEVEL_COSTS,
  CORP_LEVEL_NAMES,
  CORP_MAX_LEVEL,
  CORP_SPECIALTY_INFO,
  CorpActionKind,
  getCorpGroupSponsorAmount,
  getOwnCorpModifiersFor,
  LUXURY_REPEAT_MULTS,
  LUXURY_TAX_BRACKETS,
  CORP_RENAME_COST,
  FUTURES_COMPLEX_COSTS,
  LANDMARK_ANNUAL_INCOME,
  LANDMARK_COSTS,
  LANDMARK_STAGE_NAMES,
  MAX_STATUES,
  MENTAL_CARE_COSTS,
  MUSEUM_COSTS,
  RELOCATION_COST,
  SPECIAL_TRAINING_POS_COST,
  SPECIAL_TRAINING_POT_COST,
  SPECIAL_TRAINING_STAT_COST,
  SPORTS_SCIENCE_COSTS,
  SPRING_CAMP_COSTS,
  STATUE_COST,
  TRAVEL_UPGRADE_COSTS,
  YOUTH_ACADEMY_COSTS,
  businessUpgradeCost,
  calcPayrollAndTax,
  calcScaledTrainingRange,
  formatCash,
  formatPersonalityGrade,
  getClubReputation,
  getClubTransferEligibility,
  getEmergencyRehabCost,
  getFanLoyaltyFloor,
  getIncomeForecast,
  getMentalCareProfile,
  getOwnCorpModifiers,
  getSpecialTrainingProfile,
  getSponsorGoalProgress,
  getStadiumCapacity,
  getYouthAcademyLevel,
  upgradeFacilityCost,
} from '../sim/engine';
import { MASCOT_OPTIONS, REGIONS, formatTeamFullName } from '../data/world';
import { Building2, Briefcase, Wallet, Palette, Download, Upload, RotateCcw, Award, Store, Lock, Save, ArrowRightLeft, Crown, ChevronDown, ChevronUp } from 'lucide-react';
import { TeamLogo, TeamUniform } from './TeamVisuals';
import { StadiumVisualCard } from './StadiumVisualCard';
import { ColorPalettePicker } from './ColorPalettePicker';

interface Props {
  state: GameState;
  userTeam: Team;
  onAcceptNamingSponsor: (sponsor: NamingSponsor) => void;
  onAcceptStadiumDeal: (deal: StadiumNamingDeal) => void;
  onAcceptSubSponsor: (deal: SubSponsorDeal) => void;
  onFoundOwnCorp: (name: string, industry: string, specialty: CorpSpecialty, regionId?: string) => void;
  onUpgradeOwnCorp: () => void;
  onUpdateOwnCorp: (patch: { name?: string; industry?: string; specialty?: CorpSpecialty; regionId?: string }) => void;
  onActivateOwnCorp: () => void;
  onRunCorpAction?: (kind: CorpActionKind) => void;
  onRelocateTeam: (regionId: string, newBaseName?: string) => void;
  onUpgradeFacility: (
    kind:
      | 'stadium'
      | 'dome'
      | 'amenities'
      | 'training'
      | 'farm'
      | 'travel'
      | 'superDome'
      | 'youthAcademy'
      | 'sportsScience'
      | 'futuresComplex'
      | 'museum'
      | 'statue'
      | 'landmark',
    parkFactor?: 'balanced' | 'hitter' | 'pitcher',
  ) => void;
  onChangeParkFactor: (parkFactor: 'balanced' | 'hitter' | 'pitcher') => void;
  onRunSpringCamp: (tier: 'domestic' | 'okinawa' | 'arizona') => void;
  onSpecialTraining: (playerId: string, mode: 'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential', target: string) => void;
  onMentalCare: (playerId: string, trait: 'clutch' | 'workEthic' | 'loyalty') => void;
  onEmergencyRehab: (playerId: string) => void;
  onUpgradeBusiness: (kind: 'goodsShop' | 'foodCourt' | 'vipLounge' | 'ottChannel') => void;
  onRunMediaCampaign: (kind: 'cf' | 'variety' | 'fanEvent' | 'farmClinic') => void;
  onUpdateBranding: (patch: { baseName?: string; emblem?: string; primaryColor?: string; secondaryColor?: string; jerseyStyle?: JerseyStyle }) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetGame: () => void;
  onOpenSaveSlots?: () => void;
  onOpenClubTransfer?: () => void;
  proUnlocked?: boolean;
  onOpenProStore?: () => void;
  unlockedIds?: UnlockId[];
  onOpenQuestHub?: () => void;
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
  onFoundOwnCorp,
  onUpgradeOwnCorp,
  onUpdateOwnCorp,
  onActivateOwnCorp,
  onRunCorpAction,
  onRelocateTeam,
  onUpgradeFacility,
  onChangeParkFactor,
  onRunSpringCamp,
  onSpecialTraining,
  onMentalCare,
  onEmergencyRehab,
  onUpgradeBusiness,
  onRunMediaCampaign,
  onUpdateBranding,
  onExportJson,
  onImportJson,
  onResetGame,
  onOpenSaveSlots,
  onOpenClubTransfer,
  proUnlocked,
  onOpenProStore,
  unlockedIds = [],
  onOpenQuestHub,
}) => {
  const [section, setSection] = useState<'sponsor' | 'business' | 'facility' | 'brand' | 'budget'>('sponsor');
  const [selectedParkFactor, setSelectedParkFactor] = useState<'balanced' | 'hitter' | 'pitcher'>(
    userTeam.facilities.parkFactor ?? 'balanced',
  );
  const [trainPlayerId, setTrainPlayerId] = useState<string>('');
  const [trainMode, setTrainMode] = useState<'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential'>('stat');
  const [trainTarget, setTrainTarget] = useState<string>('');
  const [mentalPlayerId, setMentalPlayerId] = useState<string>('');
  const [corpName, setCorpName] = useState<string>(userTeam.ownCorporation?.name ?? '');
  const [corpIndustry, setCorpIndustry] = useState<string>(userTeam.ownCorporation?.industry ?? CORP_INDUSTRIES[0]);
  const [corpSpecialty, setCorpSpecialty] = useState<CorpSpecialty>(userTeam.ownCorporation?.specialty ?? 'balanced');
  const [corpRegionId, setCorpRegionId] = useState<string>(userTeam.regionId);
  const [relocateRegionId, setRelocateRegionId] = useState<string>(userTeam.regionId);
  const [editingCorp, setEditingCorp] = useState<boolean>(false);
  const [bizSub, setBizSub] = useState<'train' | 'revenue'>('train');
  const [facSub, setFacSub] = useState<'base' | 'special'>('base');
  const [showRepDetail, setShowRepDetail] = useState<boolean>(false);
  const [showCorpForm, setShowCorpForm] = useState<boolean>(false);
  useEffect(() => {
    setCorpRegionId(userTeam.regionId);
    setRelocateRegionId(userTeam.regionId);
  }, [userTeam.regionId]);
  const fileRef = useRef<HTMLInputElement>(null);
  const userPlayers = state.players
    .filter((p) => p.teamId === userTeam.id)
    .sort((a, b) => b.overall - a.overall);
  const payroll = userPlayers.reduce((acc, p) => acc + p.salary, 0);
  const biz = userTeam.businessUpgrades ?? { goodsShop: 0, foodCourt: 0, vipLounge: 0, ottChannel: 0 };
  const cd = userTeam.campaignCooldowns ?? { cfDay: -30, varietyDay: -30, fanEventDay: -30, farmClinicDay: -30 };
  const famousCount = userPlayers.filter((p) => p.rosterLevel === 1 && (p.fame ?? 30) >= 60).length;
  const injuredForRehab = userPlayers.filter((p) => p.injuryDays >= 4 && !p.emergencyRehabUsed);
  const targetYear = state.phase === 'offseason' ? state.year + 1 : state.year;
  const specialUsed = userTeam.specialTrainingsUsedYear === targetYear ? (userTeam.specialTrainingsCount ?? 0) : 0;
  const mentalUsed = userTeam.mentalCareUsedYear === targetYear ? (userTeam.mentalCareCount ?? 0) : 0;
  const trainProfile = getSpecialTrainingProfile(userTeam, state.options);
  const mentalProfile = getMentalCareProfile(userTeam, state.options);
  const corpMod = getOwnCorpModifiers(userTeam);
  const curRegion = REGIONS.find((r) => r.id === userTeam.regionId) ?? REGIONS[0];
  const occupiedRegionIds = new Set(state.teams.filter((t) => !t.isUser).map((t) => t.regionId));
  const formatRegionOption = (r: (typeof REGIONS)[number]) =>
    `${r.name} (${r.province} · 시장 ${r.market === 'large' ? '대' : r.market === 'medium' ? '중' : '소'} ${r.marketScore})${
      r.id === userTeam.regionId ? ' [현재]' : occupiedRegionIds.has(r.id) ? ' [타구단 연고]' : ''
    }`;

  const renderSpecialtyGrid = (previewLv: number) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
      {(Object.keys(CORP_SPECIALTY_INFO) as CorpSpecialty[]).map((id) => {
        const info = CORP_SPECIALTY_INFO[id];
        const lo = getOwnCorpModifiersFor(previewLv, id);
        const hi = getOwnCorpModifiersFor(CORP_MAX_LEVEL, id);
        const parts: string[] = [];
        if (hi.adBoostPct) parts.push(`광고+${lo.adBoostPct}→${hi.adBoostPct}%`);
        if (hi.costCutPct) parts.push(`비용-${lo.costCutPct}→${hi.costCutPct}%`);
        if (hi.taxCutPct) parts.push(`사치세-${lo.taxCutPct}→${hi.taxCutPct}%`);
        if (hi.goodsBoostPct >= 20) parts.push(`굿즈+${lo.goodsBoostPct}→${hi.goodsBoostPct}%`);
        if (hi.attendBoostPct >= 5) parts.push(`관중+${lo.attendBoostPct}→${hi.attendBoostPct}%`);
        if (hi.devBoost >= 0.5) parts.push(`성장+${lo.devBoost}→${hi.devBoost}`);
        if (hi.scoutBonus >= 8) parts.push(`스카우트+${lo.scoutBonus}→${hi.scoutBonus}`);
        const active = corpSpecialty === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setCorpSpecialty(id)}
            className={`p-1.5 rounded-lg border text-left transition ${
              active ? 'bg-amber-400/20 border-amber-300 text-amber-100' : 'bg-slate-950 border-slate-800 text-slate-400'
            }`}
          >
            <div className="text-[10px] font-bold truncate">
              {info.icon} {info.label}
            </div>
            <div className="text-[9px] opacity-80 truncate">{info.desc}</div>
            <div className="text-[8.5px] opacity-70 leading-tight mt-0.5">{parts.slice(0, 3).join(' · ')}</div>
          </button>
        );
      })}
    </div>
  );

  const activeNamingGoal = getSponsorGoalProgress(state, userTeam, userTeam.namingSponsor.bonusGoalType);
  const activeStadiumGoal = userTeam.stadiumDeal
    ? getSponsorGoalProgress(state, userTeam, userTeam.stadiumDeal.bonusGoalType)
    : null;

  return (
    <div className="space-y-4">
      <div className="sticky-subbar grid grid-cols-5 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'sponsor', label: '스폰서', icon: Briefcase },
          { id: 'business', label: '육성·사업', icon: Store },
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
          {/* Active Naming Sponsor with Goal Progress / Own Corporation */}
          <section className={`rounded-2xl p-3.5 space-y-2.5 border ${
            userTeam.namingSponsor.isOwnCorp
              ? 'bg-gradient-to-br from-amber-500/15 via-slate-900 to-emerald-500/10 border-amber-400/45'
              : 'bg-slate-900 border-slate-800'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`text-xs font-bold flex items-center gap-1 ${
                userTeam.namingSponsor.isOwnCorp ? 'text-amber-300' : 'text-emerald-400'
              }`}>
                <Award className="w-3.5 h-3.5" />
                {userTeam.namingSponsor.isOwnCorp && userTeam.ownCorporation
                  ? `자체 모기업 직영 (${CORP_LEVEL_NAMES[userTeam.ownCorporation.level]})`
                  : '현재 메인 스폰서 (보장 + 성과 옵션)'}
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 shrink-0">
                {userTeam.namingSponsor.industry}
              </span>
            </div>
            <div className="bg-slate-950/70 rounded-xl p-3 border border-slate-800 space-y-2">
              <div className="flex justify-between items-center gap-2">
                <span className="font-bold text-base truncate">{userTeam.namingSponsor.name}</span>
                <span className="text-xs text-emerald-300 font-bold shrink-0">
                  {userTeam.namingSponsor.isOwnCorp ? '영구 지원 ' : '보장 '}
                  {userTeam.namingSponsor.annualSupport}억
                  {userTeam.namingSponsor.bonusAmount > 0 && ` + 옵션 ${userTeam.namingSponsor.bonusAmount}억`}
                </span>
              </div>
              {userTeam.namingSponsor.isOwnCorp && userTeam.ownCorporation && (
                <>
                  <div className="flex flex-wrap gap-1 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-100 font-bold">
                      {CORP_SPECIALTY_INFO[userTeam.ownCorporation.specialty]?.icon}{' '}
                      {CORP_SPECIALTY_INFO[userTeam.ownCorporation.specialty]?.label}
                    </span>
                    {corpMod.adBoostPct > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 font-bold">광고·중계 +{corpMod.adBoostPct}%</span>
                    )}
                    {corpMod.costCutPct > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-bold">유지·코치비 -{corpMod.costCutPct}%</span>
                    )}
                    {corpMod.taxCutPct > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">사치세 -{corpMod.taxCutPct}%</span>
                    )}
                    {corpMod.goodsBoostPct > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200 font-bold">굿즈·사업 +{corpMod.goodsBoostPct}%</span>
                    )}
                    {corpMod.attendBoostPct > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-200 font-bold">관중 +{corpMod.attendBoostPct}%</span>
                    )}
                    {corpMod.devBoost > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-lime-500/20 text-lime-200 font-bold">성장 +{corpMod.devBoost.toFixed(2)}</span>
                    )}
                    {corpMod.scoutBonus > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-bold">스카우트 +{corpMod.scoutBonus}</span>
                    )}
                    {corpMod.intlDiscountPct > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-200 font-bold">국제스카우트 -{corpMod.intlDiscountPct}%</span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">명성 +{Math.round(corpMod.level * 1.5)}</span>
                  </div>
                  {/* 7단계 성장 사다리 */}
                  <div className="grid grid-cols-7 gap-0.5 pt-0.5">
                    {CORP_LEVEL_NAMES.slice(1).map((nm, i) => {
                      const lvN = i + 1;
                      const cur = userTeam.ownCorporation!.level;
                      return (
                        <div
                          key={nm}
                          title={nm}
                          className={`rounded px-0.5 py-1 text-center text-[8px] leading-tight border ${
                            lvN === cur
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
                              : lvN < cur
                              ? 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                              : 'bg-slate-900 text-slate-500 border-slate-800'
                          }`}
                        >
                          {nm.replace(/^Lv\.\d /, '')}
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {(() => {
                      const lv = userTeam.ownCorporation.level;
                      const maxed = lv >= CORP_MAX_LEVEL;
                      const cost = maxed ? 0 : CORP_LEVEL_COSTS[lv];
                      const canUp = !maxed && userTeam.finances.cash >= cost;
                      return (
                        <button
                          type="button"
                          disabled={!canUp}
                          onClick={onUpgradeOwnCorp}
                          className={`py-1.5 rounded-lg text-[10px] font-bold ${
                            maxed
                              ? 'bg-amber-500/20 text-amber-200'
                              : canUp
                              ? 'bg-amber-400 text-slate-950 active:scale-95'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {maxed
                            ? '최고 등급 · 글로벌 기업'
                            : `${CORP_LEVEL_NAMES[lv + 1].replace(/^Lv\.\d /, '')} 승급 (${cost}억)`}
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => {
                        setCorpName(userTeam.ownCorporation?.name ?? '');
                        setCorpIndustry(userTeam.ownCorporation?.industry ?? CORP_INDUSTRIES[0]);
                        setCorpSpecialty(userTeam.ownCorporation?.specialty ?? 'balanced');
                        setCorpRegionId(userTeam.regionId);
                        setEditingCorp((v) => !v);
                      }}
                      className="py-1.5 rounded-lg text-[10px] font-bold bg-slate-800 text-slate-200 border border-slate-700"
                    >
                      {editingCorp ? '편집 닫기' : `명칭·전략·연고지 (${CORP_RENAME_COST}억~)`}
                    </button>
                  </div>
                  {/* 레벨별 그룹 전용 활동 */}
                  <div className="pt-1.5 border-t border-slate-800 space-y-1">
                    <div className="text-[10px] font-bold text-amber-200">그룹 전용 활동 (시즌당 각 1회)</div>
                    <div className="grid grid-cols-2 gap-1">
                      {(Object.keys(CORP_ACTIONS) as CorpActionKind[]).map((k) => {
                        const def = CORP_ACTIONS[k];
                        const corp = userTeam.ownCorporation!;
                        const locked = corp.level < def.minLevel;
                        const used = corp.actionsUsed?.[k] === state.year;
                        const cantPay = userTeam.finances.cash < def.cost;
                        const disabled = locked || used || cantPay || !onRunCorpAction;
                        const desc = k === 'groupSponsor' ? `현금 +${getCorpGroupSponsorAmount(corp.level)}억 · 팬심 -1` : def.desc;
                        return (
                          <button
                            key={k}
                            type="button"
                            disabled={disabled}
                            onClick={() => onRunCorpAction?.(k)}
                            className={`p-1.5 rounded-lg border text-left ${
                              disabled
                                ? 'bg-slate-900 border-slate-800 text-slate-500'
                                : 'bg-amber-400/10 border-amber-400/40 text-amber-100 active:scale-95'
                            }`}
                          >
                            <div className="text-[10px] font-bold truncate">
                              {def.icon} {def.label} {def.cost > 0 ? `· ${def.cost}억` : ''}
                            </div>
                            <div className="text-[9px] opacity-80 truncate">
                              {locked ? `🔒 ${CORP_LEVEL_NAMES[def.minLevel].replace(/^Lv\.\d /, '')} 이상` : used ? '이번 시즌 완료' : desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {editingCorp && (() => {
                    const regionChanged = corpRegionId !== userTeam.regionId;
                    const selReg = REGIONS.find((r) => r.id === corpRegionId) ?? curRegion;
                    const editCost = CORP_RENAME_COST + (regionChanged ? RELOCATION_COST : 0);
                    return (
                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <input
                        value={corpName}
                        onChange={(e) => setCorpName(e.target.value)}
                        maxLength={10}
                        placeholder="기업 명칭 (예: 오로라, 넥스트원)"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <div className="space-y-1">
                        <div className="text-[10px] text-slate-400">
                          연고지 선택 {regionChanged && <span className="text-amber-300 font-bold">(이전비 +{RELOCATION_COST}억 · 팬심 -5)</span>}
                        </div>
                        <select
                          value={corpRegionId}
                          onChange={(e) => setCorpRegionId(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px]"
                        >
                          {REGIONS.map((r) => (
                            <option key={r.id} value={r.id}>{formatRegionOption(r)}</option>
                          ))}
                        </select>
                        {corpName.trim() && (
                          <div className="text-[10px] text-amber-200">
                            변경 후 구단명: <b>{formatTeamFullName(selReg.shortName, corpName, userTeam.branding.baseName, true)}</b>
                            {regionChanged ? ` · 구장: ${selReg.defaultStadium}` : ''}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {CORP_INDUSTRIES.map((ind) => (
                          <button
                            key={ind}
                            type="button"
                            onClick={() => setCorpIndustry(ind)}
                            className={`px-2 py-0.5 rounded text-[10px] border ${
                              corpIndustry === ind
                                ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-bold'
                                : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            {ind}
                          </button>
                        ))}
                      </div>
                      {renderSpecialtyGrid(userTeam.ownCorporation?.level ?? 1)}
                      <button
                        type="button"
                        disabled={!corpName.trim() || userTeam.finances.cash < editCost}
                        onClick={() => {
                          if (regionChanged && !window.confirm(`연고지를 ${curRegion.shortName} → ${selReg.shortName}(으)로 이전하며 기업 정보를 변경할까요?\n총 비용: ${editCost}억 (시설 유지 · 팬심 -5)`)) return;
                          onUpdateOwnCorp({ name: corpName, industry: corpIndustry, specialty: corpSpecialty, regionId: corpRegionId });
                          setEditingCorp(false);
                        }}
                        className={`w-full py-1.5 rounded-lg text-[11px] font-bold ${
                          corpName.trim() && userTeam.finances.cash >= editCost
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        변경 적용 (-{editCost}억)
                      </button>
                    </div>
                    );
                  })()}
                </>
              )}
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

          {/* Found Own Corporation / Return to Own Corp Banner */}
          {!userTeam.ownCorporation ? (() => {
            const selReg = REGIONS.find((r) => r.id === corpRegionId) ?? curRegion;
            const willRelocate = selReg.id !== userTeam.regionId;
            return (
            <section className="bg-gradient-to-br from-amber-500/15 via-slate-900 to-indigo-500/15 border border-amber-400/45 rounded-2xl p-3 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowCorpForm((v) => !v)}
                className="w-full flex items-center justify-between gap-2 text-left"
              >
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-amber-300">자체 기업 창단 (직영 운영)</h3>
                  <div className="text-[10px] text-slate-400">창단 {CORP_LEVEL_COSTS[0]}억 · 영구 지원금 & 광고/비용 혜택</div>
                </div>
                <span className="flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/35 shrink-0">
                  <span>{showCorpForm ? '접기' : '펼쳐보기'}</span>
                  {showCorpForm ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </span>
              </button>
              {showCorpForm && (
              <>
              <p className="text-[10px] text-slate-300">
                구단 전용 모기업을 직접 창단합니다. <b>스타트업</b>에서 시작해 6단계 성장으로 <b>글로벌 기업</b>까지 키울 수 있으며, 영구 지원금({CORP_ANNUAL_SUPPORT[1]}→{CORP_ANNUAL_SUPPORT[7]}억/년)과 선택한 특화 전략 혜택, 레벨별 그룹 전용 활동이 열립니다.
              </p>
              <input
                value={corpName}
                onChange={(e) => setCorpName(e.target.value)}
                maxLength={10}
                placeholder="기업 명칭 입력 (예: 오로라, 타이탄, 에이펙스)"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs"
              />
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400">
                  연고지 선택 <span className="text-emerald-300">(창단 시 무료 이전 포함)</span>
                </label>
                <select
                  value={corpRegionId}
                  onChange={(e) => setCorpRegionId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-[11px]"
                >
                  {REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>{formatRegionOption(r)}</option>
                  ))}
                </select>
              </div>
              {corpName.trim() && (
                <div className="text-[10px] text-amber-200 bg-slate-950/70 rounded-lg px-2.5 py-1 border border-slate-800">
                  구단명 미리보기: <b>{formatTeamFullName(selReg.shortName, corpName, userTeam.branding.baseName, true)}</b>
                  {willRelocate && (
                    <span className="text-emerald-300"> · {curRegion.shortName}→{selReg.shortName} 이전 ({selReg.defaultStadium})</span>
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-1">
                {CORP_INDUSTRIES.map((ind) => (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => setCorpIndustry(ind)}
                    className={`px-2 py-0.5 rounded text-[10px] border ${
                      corpIndustry === ind
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {ind}
                  </button>
                ))}
              </div>
              {renderSpecialtyGrid(1)}
              <button
                type="button"
                disabled={!corpName.trim() || userTeam.finances.cash < CORP_LEVEL_COSTS[0]}
                onClick={() => {
                  const relocLine = willRelocate ? `\n연고지 이전: ${curRegion.shortName} → ${selReg.shortName} (무료 포함)` : '';
                  if (window.confirm(`'${corpName.trim()}' 기업을 ${CORP_LEVEL_COSTS[0]}억에 창단하고 구단을 직영 체제로 전환할까요?${relocLine}`)) {
                    onFoundOwnCorp(corpName.trim(), corpIndustry, corpSpecialty, corpRegionId);
                  }
                }}
                className={`w-full py-2.5 rounded-xl text-xs font-bold ${
                  corpName.trim() && userTeam.finances.cash >= CORP_LEVEL_COSTS[0]
                    ? 'bg-amber-400 text-slate-950 active:scale-[0.99]'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {userTeam.finances.cash < CORP_LEVEL_COSTS[0]
                  ? `자금 부족 (${CORP_LEVEL_COSTS[0]}억 필요 · 보유 ${formatCash(userTeam.finances.cash, 1)})`
                  : !corpName.trim()
                  ? '기업 명칭을 입력하세요'
                  : `기업 창단 & 직영 전환 (${CORP_LEVEL_COSTS[0]}억)`}
              </button>
              </>
              )}
            </section>
            );
          })() : !userTeam.namingSponsor.isOwnCorp ? (
            <section className="bg-amber-500/10 border border-amber-400/35 rounded-2xl p-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-amber-200">
                  자체 모기업 '{userTeam.ownCorporation.name}' (Lv.{userTeam.ownCorporation.level}) 보유 중
                </div>
                <div className="text-[10px] text-slate-400">
                  외부 스폰서 대신 직영으로 복귀하면 광고·비용 혜택이 다시 활성화됩니다.
                </div>
              </div>
              <button
                type="button"
                onClick={onActivateOwnCorp}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[10px] font-bold"
              >
                직영 복귀
              </button>
            </section>
          ) : null}

          {/* Club Brand Reputation & Curated Offer Grade */}
          {(() => {
            const rep = getClubReputation(state, userTeam);
            const gradeClass =
              rep.grade === 'S'
                ? 'bg-amber-400 text-slate-950'
                : rep.grade === 'A'
                ? 'bg-emerald-400 text-slate-950'
                : rep.grade === 'B'
                ? 'bg-sky-400 text-slate-950'
                : rep.grade === 'C'
                ? 'bg-indigo-400/90 text-slate-950'
                : 'bg-slate-600 text-slate-100';
            const factorBars = [
              { label: '성적', value: rep.factors.performance, max: 30, color: 'bg-emerald-400' },
              { label: '팬덤', value: rep.factors.fandom, max: 25, color: 'bg-sky-400' },
              { label: '스타성', value: rep.factors.starFame, max: 20, color: 'bg-amber-400' },
              { label: '전통', value: rep.factors.heritage, max: 15, color: 'bg-violet-400' },
              { label: '시장', value: rep.factors.market, max: 10, color: 'bg-rose-400' },
            ];
            return (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowRepDetail((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-9 h-9 rounded-xl font-black text-base flex items-center justify-center shrink-0 ${gradeClass}`}>
                      {rep.grade}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5 flex-wrap">
                        <span>구단 브랜드 평판</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-bold">
                          {rep.score}/100 · T{rep.tier}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">{rep.label} · 맞춤 제안 2~3개</div>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 flex items-center gap-0.5 shrink-0">
                    {showRepDetail ? '접기' : '세부'}
                    {showRepDetail ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </span>
                </button>
                {showRepDetail && (
                  <>
                    <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                      {factorBars.map((f) => (
                        <div key={f.label} className="space-y-1">
                          <div className="flex items-center justify-between text-[9px] text-slate-400">
                            <span>{f.label}</span>
                            <span className="text-slate-200 font-semibold">{f.value}/{f.max}</span>
                          </div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${f.color}`}
                              style={{ width: `${Math.min(100, (f.value / f.max) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400">
                      현재 구단 평판·유명도·시장 규모에 맞춰 엄선된 <b>2~3개</b>의 스폰서 및 계약 제안만 매년 도착합니다.
                    </p>
                  </>
                )}
              </section>
            );
          })()}

          {/* Goal-Based Naming Sponsor Offers */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">목적별 메인 스폰서 계약 (구단명 변경)</h3>
            <p className="text-[11px] text-slate-400">
              보장금을 낮추는 대신 <b>순위 · 팬심 · 팀 홈런 · 스타 영입</b> 조건 달성 시 고액 보너스를 받을 수 있습니다.
            </p>
            <div className="space-y-2 pt-1">
              {state.offers.namingOffers.map((o) => {
                const isCurrent = !userTeam.namingSponsor.isOwnCorp && userTeam.namingSponsor.name === o.name;
                const lockedOffer = o.unlocked === false;
                const g = getSponsorGoalProgress(state, userTeam, o.bonusGoalType);
                const extLocked = !userTeam.namingSponsor.isOwnCorp && userTeam.namingSponsor.tier > 1 && userTeam.namingSponsor.yearsLeft > 0;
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
                        const penalty = extLocked ? Math.round(userTeam.namingSponsor.annualSupport * userTeam.namingSponsor.yearsLeft * 0.35 * 10) / 10 : 0;
                        if (extLocked && !window.confirm(`기존 스폰서 계약(${userTeam.namingSponsor.yearsLeft}년 남음)을 중도 해지할까요?\n위약금 ${penalty}억 및 팬 충성도 -4 페널티가 발생합니다.`)) return;
                        onAcceptNamingSponsor(o);
                      }}
                      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold ${
                        isCurrent || lockedOffer ? 'bg-slate-800 text-slate-500' : 'bg-emerald-500 text-slate-950 active:scale-95'
                      }`}
                    >
                      {lockedOffer ? '미해금' : isCurrent ? '계약중' : extLocked ? '위약 교체' : '선택'}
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
            {(() => {
              const offeredSlots = new Set(state.offers.subOffers.map((x) => x.slot));
              const otherActive = userTeam.subSponsors.filter((x) => !offeredSlots.has(x.slot));
              if (otherActive.length === 0) return null;
              return (
                <div className="space-y-1.5 pb-1.5 border-b border-slate-800/80">
                  <div className="text-[10px] font-bold text-emerald-300">계약 중인 서브 스폰서</div>
                  {otherActive.map((active) => {
                    const goalObj = getSponsorGoalProgress(state, userTeam, active.bonusGoalType);
                    return (
                      <div key={active.id} className="bg-slate-950/70 border border-emerald-500/25 rounded-xl p-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] text-slate-400">{slotLabels[active.slot]} · 계약중 ({active.yearsLeft}년)</div>
                            <div className="font-bold text-xs text-slate-100">{active.sponsorName}</div>
                            <div className="text-[11px] text-slate-400">
                              보장 <b className="text-emerald-300">{active.annualFee}억</b> · {goalObj.label} <b className="text-amber-300">+{active.bonusAmount}억</b>
                            </div>
                          </div>
                          <span className="shrink-0 px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                            유지중
                          </span>
                        </div>
                        {goalBar(goalObj.label, goalObj.current, goalObj.target, goalObj.ratio, goalObj.achieved)}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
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
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setBizSub('train')}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                bizSub === 'train' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              선수 육성 · 캠프 · 재활
            </button>
            <button
              type="button"
              onClick={() => setBizSub('revenue')}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                bizSub === 'revenue' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              수익사업 · 미디어 · 이벤트
            </button>
          </div>
          {bizSub === 'train' && (
          <div className="space-y-4">
          {/* Spring Camp */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-300">해외 스프링캠프 (시즌당 1회)</h3>
              <span className="text-[10px] font-bold text-slate-400">
                {userTeam.springCampYear === targetYear
                  ? `완료 (${userTeam.springCampTier === 'arizona' ? '애리조나' : userTeam.springCampTier === 'okinawa' ? '오키나와' : '국내'})`
                  : state.phase === 'offseason' || state.day <= 1
                  ? '진행 가능 (시즌 시작 전)'
                  : '시즌 개막 후 불가'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              시즌 시작 전(오프시즌 또는 개막일)에만 전지훈련지를 선택해 컨디션·사기·유망주 성장·부상 저항 보너스를 받습니다.
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { tier: 'domestic' as const, label: '국내 캠프', cost: SPRING_CAMP_COSTS.domestic, desc: '컨디션+3 · 사기+2' },
                { tier: 'okinawa' as const, label: '오키나와', cost: SPRING_CAMP_COSTS.okinawa, desc: '유망주+1~2 · 부상-10%' },
                { tier: 'arizona' as const, label: '애리조나', cost: SPRING_CAMP_COSTS.arizona, desc: '유망주+2~3 · 부상-20%' },
              ].map((camp) => {
                const canRun =
                  userTeam.springCampYear !== targetYear &&
                  (state.phase === 'offseason' || state.day <= 1) &&
                  userTeam.finances.cash >= camp.cost;
                return (
                  <button
                    key={camp.tier}
                    type="button"
                    disabled={!canRun}
                    onClick={() => onRunSpringCamp(camp.tier)}
                    className={`rounded-xl p-2 border text-left transition ${
                      canRun
                        ? 'bg-slate-950 border-sky-500/40 hover:border-sky-400 active:scale-[0.98]'
                        : 'bg-slate-950/50 border-slate-800 opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-slate-100">{camp.label}</div>
                    <div className="text-[10px] font-bold text-amber-300 mt-0.5">{camp.cost === 0 ? '무료' : `${camp.cost}억`}</div>
                    <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">{camp.desc}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 1:1 Special Training / Secondary Position */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-emerald-300">선수 1:1 개인 특훈 · 보직/포지션 전환</h3>
              <span className="text-[10px] font-bold text-amber-300">이번 시즌 {specialUsed}/{trainProfile.maxPerYear}회</span>
            </div>
            <div className="text-[10px] text-slate-400">
              상승폭 <b className="text-emerald-300">+{trainProfile.minGain}~{trainProfile.maxGain}</b> · 상한 <b className="text-slate-200">{trainProfile.statCap}</b>
              <span className="text-amber-200/90"> (70↑ 50% · 80↑ 25% · 90↑ 15% 체감)</span>
              {trainProfile.hasFacilityBonus ? ' (시설 보너스 적용중)' : ''} · 트레이닝·안티에이징·퓨처스 돔·2군 시설 향상 시 증가
            </div>
            {(() => {
              const chosenPlayer = userPlayers.find((p) => p.id === trainPlayerId) ?? userPlayers[0];
              const isPitcher = chosenPlayer?.isPitcher ?? false;
              const statOpts = isPitcher
                ? [
                    { id: 'stuff', label: '구위' },
                    { id: 'control', label: '제구' },
                    { id: 'breaking', label: '변화' },
                    { id: 'stamina', label: '체력' },
                  ]
                : [
                    { id: 'contact', label: '컨택' },
                    { id: 'power', label: '파워' },
                    { id: 'eye', label: '선구' },
                    { id: 'speed', label: '주력' },
                    { id: 'defense', label: '수비' },
                  ];
              const allPos: BatterPosition[] = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
              const primList = chosenPlayer
                ? chosenPlayer.primaryPositions ?? ((chosenPlayer.primaryPosition ?? chosenPlayer.position) ? [(chosenPlayer.primaryPosition ?? chosenPlayer.position) as BatterPosition] : [])
                : [];
              const posOpts = chosenPlayer && !isPitcher
                ? allPos.filter(
                    (pos) => !primList.includes(pos) && !(chosenPlayer.secondaryPositions ?? []).includes(pos),
                  )
                : [];
              const promoteOpts = chosenPlayer && !isPitcher
                ? (chosenPlayer.secondaryPositions ?? []).filter((pos) => !primList.includes(pos))
                : [];
              const effMode: 'stat' | 'position' | 'promotePrimary' | 'pitcherRole' | 'potential' =
                trainMode === 'potential'
                  ? 'potential'
                  : isPitcher
                  ? trainMode === 'pitcherRole'
                    ? 'pitcherRole'
                    : 'stat'
                  : trainMode === 'position' && posOpts.length > 0
                  ? 'position'
                  : trainMode === 'promotePrimary' && promoteOpts.length > 0
                  ? 'promotePrimary'
                  : 'stat';
              const effTarget =
                effMode === 'potential'
                  ? 'potential'
                  : effMode === 'stat'
                  ? statOpts.some((s) => s.id === trainTarget)
                    ? trainTarget
                    : statOpts[0].id
                  : effMode === 'position'
                  ? posOpts.includes(trainTarget as BatterPosition)
                    ? trainTarget
                    : posOpts[0] ?? ''
                  : effMode === 'promotePrimary'
                  ? promoteOpts.includes(trainTarget as BatterPosition)
                    ? trainTarget
                    : promoteOpts[0] ?? ''
                  : chosenPlayer?.position === 'SP' || chosenPlayer?.preferredRole === 'SP'
                  ? 'RP'
                  : 'SP';
              const cost =
                effMode === 'stat'
                  ? SPECIAL_TRAINING_STAT_COST
                  : effMode === 'potential'
                  ? SPECIAL_TRAINING_POT_COST
                  : SPECIAL_TRAINING_POS_COST;
              const alreadyTrained = !trainProfile.allowRepeat && chosenPlayer?.specialTrainedYear === targetYear;
              const canTrain =
                Boolean(chosenPlayer) &&
                (effMode !== 'potential' || Boolean(proUnlocked)) &&
                !alreadyTrained &&
                specialUsed < trainProfile.maxPerYear &&
                userTeam.finances.cash >= cost &&
                Boolean(effTarget);

              return (
                <div className="space-y-2 text-xs">
                  <select
                    value={chosenPlayer?.id ?? ''}
                    onChange={(e) => {
                      setTrainPlayerId(e.target.value);
                      setTrainTarget('');
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-[11px]"
                  >
                    {userPlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.position}] {p.name} ({p.age}세 · OVR {p.overall}){!trainProfile.allowRepeat && p.specialTrainedYear === targetYear ? ' · 완료' : ''}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTrainMode('stat');
                        setTrainTarget('');
                      }}
                      className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                        effMode === 'stat' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      능력치 특훈 (+{trainProfile.minGain}~{trainProfile.maxGain} · 상한 {trainProfile.statCap} · {SPECIAL_TRAINING_STAT_COST}억)
                    </button>
                    {!isPitcher ? (
                      <button
                        type="button"
                        disabled={posOpts.length === 0}
                        onClick={() => {
                          setTrainMode('position');
                          setTrainTarget('');
                        }}
                        className={`py-1.5 rounded-lg text-[10px] font-bold border disabled:opacity-40 ${
                          effMode === 'position' ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        부포지션 습득 ({SPECIAL_TRAINING_POS_COST}억)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setTrainMode('pitcherRole');
                          setTrainTarget('');
                        }}
                        className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                          effMode === 'pitcherRole' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {chosenPlayer?.position === 'SP' || chosenPlayer?.preferredRole === 'SP'
                          ? `선발→불펜 전환 (${SPECIAL_TRAINING_POS_COST}억)`
                          : `불펜→선발 전환 (${SPECIAL_TRAINING_POS_COST}억)`}
                      </button>
                    )}
                  </div>
                  {!isPitcher && promoteOpts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrainMode('promotePrimary');
                        setTrainTarget('');
                      }}
                      className={`w-full py-1.5 rounded-lg text-[10px] font-bold border ${
                        effMode === 'promotePrimary' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      보조→주포지션 승격 · 다중 주포지션 ({SPECIAL_TRAINING_POS_COST}억)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!proUnlocked) {
                        onOpenProStore?.();
                        return;
                      }
                      setTrainMode('potential');
                      setTrainTarget('potential');
                    }}
                    className={`w-full py-1.5 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 ${
                      effMode === 'potential'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : proUnlocked
                        ? 'bg-slate-950 border-amber-500/40 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <Crown className="w-3 h-3" />
                    잠재력 돌파 (PRO · {SPECIAL_TRAINING_POT_COST}억)
                  </button>
                  <div className="flex gap-1 flex-wrap">
                    {effMode === 'potential' ? (
                      <span className="text-[10px] text-amber-300">
                        잠재력 +2~4 (최대 99) · 전성기 정점 +1세 (최대 34세)
                      </span>
                    ) : effMode === 'stat'
                      ? statOpts.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setTrainTarget(s.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                              effTarget === s.id ? 'bg-emerald-400 border-emerald-300 text-slate-950' : 'bg-slate-950 border-slate-800 text-slate-300'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))
                      : effMode === 'position'
                      ? posOpts.map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => setTrainTarget(pos)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                              effTarget === pos ? 'bg-sky-400 border-sky-300 text-slate-950' : 'bg-slate-950 border-slate-800 text-slate-300'
                            }`}
                          >
                            {pos}
                          </button>
                        ))
                      : effMode === 'promotePrimary'
                      ? promoteOpts.map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => setTrainTarget(pos)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                              effTarget === pos ? 'bg-amber-400 border-amber-300 text-slate-950' : 'bg-slate-950 border-slate-800 text-slate-300'
                            }`}
                          >
                            {pos} 승격
                          </button>
                        ))
                      : (
                          <span className="text-[10px] text-amber-300">
                            {effTarget === 'SP' ? '체력 +14 · 선발 투수(SP)로 전환됩니다.' : '구위+2·변화+1 · 불펜 투수(RP)로 전환됩니다.'}
                          </span>
                        )}
                  </div>
                  <button
                    type="button"
                    disabled={!canTrain}
                    onClick={() => chosenPlayer && onSpecialTraining(chosenPlayer.id, effMode, effTarget)}
                    className={`w-full py-2 rounded-xl text-[11px] font-bold transition ${
                      canTrain ? 'bg-emerald-500 text-slate-950 active:scale-[0.99]' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {effMode === 'potential' && !proUnlocked
                      ? 'PRO 에디션 해제 필요'
                      : alreadyTrained
                      ? '해당 선수는 올해 특훈 완료'
                      : specialUsed >= trainProfile.maxPerYear
                      ? `올해 팀 특훈 한도(${trainProfile.maxPerYear}회) 도달`
                      : `특훈 진행 (${cost}억)`}
                  </button>
                </div>
              );
            })()}
          </section>

          {/* Mental Care Center */}
          <section className="bg-slate-900 border border-fuchsia-500/30 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-fuchsia-300">멘탈 케어 센터 (성격·소심 교정)</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-200 border border-fuchsia-400/30">
                올해 {mentalUsed}/{mentalProfile.maxPerYear}회
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              심리 상담·멘탈 코칭 투자로 소심·게으름·비즈니스 성향을 직접 교정합니다. (회당{' '}
              <b className="text-fuchsia-200">+{mentalProfile.minGain}~{mentalProfile.maxGain}</b> 상승 · 상한{' '}
              <b className="text-slate-200">{mentalProfile.maxCap}</b> · 사기 +{mentalProfile.moraleGain})
              <span className="text-amber-200/90"> · 70↑ 50% / 80↑ 25% / 90↑ 15%</span>
              <br />
              트레이닝·안티에이징·편의/박물관 시설 향상 시 횟수·상승폭 증가
              {mentalProfile.hasFacilityBonus ? ' (시설 보너스 적용중)' : ''}
            </p>
            {(() => {
              const sortedForMental = [...userPlayers].sort((a, b) => {
                const aLow = (a.personality.clutch < 45 ? 0 : 1) + (a.personality.workEthic < 45 ? 0 : 1) + (a.personality.loyalty < 45 ? 0 : 1);
                const bLow = (b.personality.clutch < 45 ? 0 : 1) + (b.personality.workEthic < 45 ? 0 : 1) + (b.personality.loyalty < 45 ? 0 : 1);
                return aLow - bLow || b.overall - a.overall;
              });
              const chosen = sortedForMental.find((p) => p.id === mentalPlayerId) ?? sortedForMental[0];
              if (!chosen) return null;
              const grades = formatPersonalityGrade(chosen);
              const traits: Array<{ id: 'clutch' | 'workEthic' | 'loyalty'; label: string; sub: string; val: number; grade: string }> = [
                { id: 'clutch', label: '강심장 케어', sub: '소심→강심장', val: chosen.personality.clutch, grade: grades.clutch },
                { id: 'workEthic', label: '성실도 케어', sub: '게으름→성실', val: chosen.personality.workEthic, grade: grades.ethic },
                { id: 'loyalty', label: '충성심 케어', sub: '비즈니스→원클럽', val: chosen.personality.loyalty, grade: grades.loyalty },
              ];
              return (
                <div className="space-y-2">
                  <select
                    value={chosen.id}
                    onChange={(e) => setMentalPlayerId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs"
                  >
                    {sortedForMental.map((p) => {
                      const g = formatPersonalityGrade(p);
                      return (
                        <option key={p.id} value={p.id}>
                          [{p.position}] {p.name} (OVR {p.overall}) · 큰경기:{g.clutch} / 훈련:{g.ethic} / 성향:{g.loyalty}
                        </option>
                      );
                    })}
                  </select>
                  <div className="grid grid-cols-3 gap-1.5">
                    {traits.map((tr) => {
                      const cost = MENTAL_CARE_COSTS[tr.id];
                      const maxed = tr.val >= mentalProfile.maxCap - 3;
                      const limitHit = mentalUsed >= mentalProfile.maxPerYear;
                      const canCare = !maxed && !limitHit && userTeam.finances.cash >= cost;
                      const sc = calcScaledTrainingRange(tr.val, mentalProfile.minGain, mentalProfile.maxGain);
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          disabled={!canCare}
                          onClick={() => onMentalCare(chosen.id, tr.id)}
                          className={`p-2 rounded-xl border text-left transition ${
                            canCare
                              ? 'bg-fuchsia-500/15 border-fuchsia-400/45 text-fuchsia-100 active:scale-95'
                              : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <div className="text-[10px] font-bold">{tr.label}</div>
                          <div className="text-[9px] text-slate-300 mt-0.5">{tr.grade} ({tr.val})</div>
                          <div className="text-[9px] text-emerald-300 mt-0.5">
                            {maxed ? '-' : `+${sc.min}~${sc.max}${sc.mult < 1 ? ` (${sc.pctLabel})` : ''}`}
                          </div>
                          <div className="text-[9px] text-fuchsia-300 font-bold mt-0.5">{maxed ? 'MAX' : `${cost}억`}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </section>

          {/* Emergency Overseas Rehab */}
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-rose-300">부상 선수 긴급 해외 재활</h3>
            {injuredForRehab.length === 0 ? (
              <div className="text-[11px] text-slate-500">현재 긴급 재활 대상(잔여 4일+ 미사용) 부상 선수가 없습니다.</div>
            ) : (
              <div className="space-y-1.5">
                {injuredForRehab.map((p) => {
                  const cost = getEmergencyRehabCost(p.injuryDays);
                  const afterDays = Math.max(1, Math.floor(p.injuryDays * 0.5));
                  const ok = userTeam.finances.cash >= cost;
                  return (
                    <div key={p.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold">[{p.position}] {p.name}</div>
                        <div className="text-[10px] text-rose-300">
                          {p.injuryType ?? '부상'} · {p.injuryDays}일 → {afterDays}일 단축
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!ok}
                        onClick={() => onEmergencyRehab(p.id)}
                        className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[10px] font-bold ${
                          ok ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        재활 {cost}억
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          </div>
          )}

          {bizSub === 'revenue' && (
          <div className="space-y-4">
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-400">구단 수익 사업 확장 (초기 투자)</h3>
              <span className="text-xs font-bold text-slate-300">보유 {formatCash(userTeam.finances.cash, 1)}</span>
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
                  desc: `유명도 60↑ 1군 전원(${famousCount}명) 피로 +14 · 인원/유명도/팬심 비례 수익 · 10일 쿨다운`,
                  ready: state.day - cd.cfDay >= 10 && famousCount > 0,
                  wait: Math.max(0, 10 - (state.day - cd.cfDay)),
                },
                {
                  kind: 'variety' as const,
                  title: '1군 간판 3인 야구 예능 출연',
                  desc: '1군 유명도 TOP 3 피로 +12 · 유명도 +3 · 팬심 +2 · 즉시 수익 · 10일 쿨다운',
                  ready: state.day - cd.varietyDay >= 10,
                  wait: Math.max(0, 10 - (state.day - cd.varietyDay)),
                },
                {
                  kind: 'fanEvent' as const,
                  title: '1군 전체 팬 사인회 · 팝업스토어',
                  desc: '초기투자 4억 · 1군 전원 피로 +5 · 팬심 +3 · 관중/팬심 비례 수익 · 12일 쿨다운',
                  ready: state.day - cd.fanEventDay >= 12 && userTeam.finances.cash >= 4,
                  wait: Math.max(0, 12 - (state.day - cd.fanEventDay)),
                },
                {
                  kind: 'farmClinic' as const,
                  title: '2군 전체 지역 유소년 클리닉',
                  desc: '초기투자 1억 · 2군 전원 피로 +6 · 팬심 +2 · 지역 밀착 수익 · 10일 쿨다운',
                  ready: state.day - (cd.farmClinicDay ?? -30) >= 10 && userTeam.finances.cash >= 1,
                  wait: Math.max(0, 10 - (state.day - (cd.farmClinicDay ?? -30))),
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
        </div>
      )}

      {section === 'facility' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300">구장 · 훈련시설 업그레이드</h3>
            <span className="text-xs font-bold text-emerald-400">보유 {formatCash(userTeam.finances.cash, 1)}</span>
          </div>
          <StadiumVisualCard team={userTeam} />
          <div className="grid grid-cols-2 gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setFacSub('base')}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                facSub === 'base' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              기본 구장 · 돔 · 이동
            </button>
            <button
              type="button"
              onClick={() => setFacSub('special')}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                facSub === 'special' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              명문 · 특수 시설
            </button>
          </div>
          {facSub === 'base' && (
          <div className="space-y-1.5">
          {[
            {
              kind: 'stadium' as const,
              title: '구장 좌석 증축',
              level: userTeam.facilities.stadiumLevel,
              max: 10,
              desc:
                userTeam.facilities.stadiumLevel >= 10
                  ? `최대 규모 (${getStadiumCapacity(userTeam.facilities).toLocaleString()}석)`
                  : `${getStadiumCapacity(userTeam.facilities).toLocaleString()}석 → ${getStadiumCapacity({
                      ...userTeam.facilities,
                      stadiumLevel: userTeam.facilities.stadiumLevel + 1,
                    }).toLocaleString()}석 (최대 10만석)`,
            },
            { kind: 'amenities' as const, title: '전광판 · 푸드 · 굿즈존', level: userTeam.facilities.amenitiesLevel, max: 5, desc: '객단가·굿즈·팬심 상승' },
            { kind: 'training' as const, title: '트레이닝 · 재활 센터', level: userTeam.facilities.trainingLevel, max: 5, desc: '회복↑ · 부상률↓' },
            { kind: 'farm' as const, title: '2군 육성 시설', level: userTeam.facilities.farmLevel, max: 5, desc: '유망주 성장 가속' },
          ].map((f) => {
            const cost = upgradeFacilityCost(f.kind, f.level);
            const maxed = f.level >= f.max;
            const canAfford = userTeam.finances.cash >= cost && !maxed;
            return (
              <div key={f.kind} className="bg-slate-950/70 border border-slate-800 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[13px] truncate">
                    {f.title} <span className="text-emerald-400 text-xs">Lv.{f.level}/{f.max}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{f.desc}</div>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => onUpgradeFacility(f.kind)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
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

          <div className="bg-gradient-to-r from-sky-500/15 to-slate-950 border border-sky-500/30 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-bold text-[13px] truncate text-sky-300">
                돔구장 전환 {userTeam.facilities.dome ? '(완공됨)' : ''}
              </div>
              <div className="text-[10px] text-slate-400 truncate">좌석 +5천 · 우천취소 없음 · 구장 스폰서↑</div>
            </div>
            <button
              disabled={userTeam.facilities.dome || userTeam.finances.cash < 180}
              onClick={() => onUpgradeFacility('dome')}
              className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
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

          {/* Travel Level: Bus -> Limousine Bus -> Team Charter Jet */}
          {(() => {
            const travelLv = userTeam.facilities.travelLevel ?? 0;
            const travelMax = travelLv >= 2;
            const nextCost = travelMax ? 0 : TRAVEL_UPGRADE_COSTS[travelLv];
            const canAfford = !travelMax && userTeam.finances.cash >= nextCost;
            const curName = travelLv >= 2 ? '구단 전용기' : travelLv === 1 ? '리무진 구단 버스' : '일반 버스';
            const nextDesc =
              travelLv === 0
                ? '리무진: 원정피로 -18% · 회복 +0.8 (유지 2억)'
                : travelLv === 1
                ? '전용기: 원정피로 -35% · 회복 +1.8 (유지 9억)'
                : '최고 등급 (원정피로 -35% · 회복 +1.8)';
            return (
              <div className="bg-gradient-to-r from-indigo-500/15 to-slate-950 border border-indigo-500/30 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[13px] truncate text-indigo-300">
                    구단 이동 수단 <span className="text-xs text-slate-300">({curName})</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{nextDesc}</div>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => onUpgradeFacility('travel')}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    travelMax
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : canAfford
                      ? 'bg-indigo-400 text-slate-950 active:scale-95'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {travelMax ? 'MAX' : `${nextCost}억`}
                </button>
              </div>
            );
          })()}
          </div>
          )}

          {facSub === 'special' && (
          <div className="space-y-1.5">
          {/* MLB-grade Super Complex Dome */}
          {(() => {
            const prereqMet = userTeam.facilities.stadiumLevel >= 5 && userTeam.facilities.dome;
            const hasSuper = Boolean(userTeam.facilities.superDome);
            const canBuild = prereqMet && !hasSuper && userTeam.finances.cash >= 350;
            const pfOptions: Array<{ id: 'balanced' | 'hitter' | 'pitcher'; label: string; desc: string }> = [
              { id: 'balanced', label: '밸런스', desc: '중립' },
              { id: 'hitter', label: '타자친화', desc: 'HR↑/안타↑' },
              { id: 'pitcher', label: '투수친화', desc: 'HR↓/안타↓' },
            ];
            return (
              <div className="bg-gradient-to-r from-amber-500/15 to-slate-950 border border-amber-400/35 rounded-xl px-2.5 py-2 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[13px] truncate text-amber-300">
                      MLB급 슈퍼 복합 돔구장 {hasSuper ? '(완공됨)' : ''}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      좌석 +9천 · 티켓가↑ · 파크팩터 선택 (좌석Lv.5+돔 필요)
                    </div>
                  </div>
                  {!hasSuper && (
                    <button
                      disabled={!canBuild}
                      onClick={() => onUpgradeFacility('superDome', selectedParkFactor)}
                      className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                        canBuild ? 'bg-amber-400 text-slate-950 active:scale-95' : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      350억
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {pfOptions.map((pf) => {
                    const active = (hasSuper ? userTeam.facilities.parkFactor ?? 'balanced' : selectedParkFactor) === pf.id;
                    return (
                      <button
                        key={pf.id}
                        type="button"
                        onClick={() => setSelectedParkFactor(pf.id)}
                        className={`py-1.5 rounded-lg border text-[10px] font-bold ${
                          active ? 'bg-amber-400/20 border-amber-300 text-amber-200' : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {pf.label} ({pf.desc})
                      </button>
                    );
                  })}
                </div>
                {hasSuper && selectedParkFactor !== (userTeam.facilities.parkFactor ?? 'balanced') && (
                  <button
                    type="button"
                    disabled={userTeam.finances.cash < 50}
                    onClick={() => onChangeParkFactor(selectedParkFactor)}
                    className={`w-full py-1.5 rounded-lg text-[11px] font-bold ${
                      userTeam.finances.cash >= 50 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    파크팩터 리모델링 변경 (50억)
                  </button>
                )}
              </div>
            );
          })()}

          {/* Youth Academy (3-tier) */}
          {(() => {
            const academyLv = getYouthAcademyLevel(userTeam.facilities);
            const maxed = academyLv >= 3;
            const nextCost = maxed ? 0 : YOUTH_ACADEMY_COSTS[academyLv];
            const canBuild = !maxed && userTeam.finances.cash >= nextCost;
            const desc =
              academyLv === 0
                ? 'Lv.1: 연고 유망주 1~2명/년 · 2군 성장↑'
                : academyLv === 1
                ? 'Lv.2: 3명/년 · 1차지명 4명 · 성장곡선 +1년'
                : academyLv === 2
                ? 'Lv.3: 5명/년 · 1차지명 5명 · 성장곡선 +2년'
                : '최고 등급: 5명/년 · 1차지명 5명 · 성장곡선 +2년';
            return (
              <div className="bg-gradient-to-r from-emerald-500/15 to-slate-950 border border-emerald-500/30 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[13px] truncate text-emerald-300">
                    구단 유소년 아카데미 <span className="text-xs text-slate-200">Lv.{academyLv}/3</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{desc}</div>
                </div>
                <button
                  disabled={!canBuild}
                  onClick={() => onUpgradeFacility('youthAcademy')}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    maxed
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : canBuild
                      ? 'bg-emerald-400 text-slate-950 active:scale-95'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {maxed ? 'MAX' : `${nextCost}억`}
                </button>
              </div>
            );
          })()}

          {/* Futures Complex (2군 전용 돔 훈련장 & 퓨처스 복합 구장) */}
          {(() => {
            const futLv = userTeam.facilities.futuresComplexLevel ?? 0;
            const maxed = futLv >= 2;
            const nextCost = maxed ? 0 : FUTURES_COMPLEX_COSTS[futLv];
            const canBuild = !maxed && userTeam.finances.cash >= nextCost;
            const desc =
              futLv === 0
                ? 'Lv.1: 2군 성장 +25% · 부상 -30%'
                : futLv === 1
                ? 'Lv.2: 2군 성장 +45% · 부상 -55% · 콜업 컨디션 +12'
                : '최고 등급 (콜업 컨디션 +12 · 부상 -55%)';
            return (
              <div className="bg-gradient-to-r from-cyan-500/15 to-slate-950 border border-cyan-500/30 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[13px] truncate text-cyan-300">
                    2군 전용 돔 · 퓨처스 복합구장 <span className="text-xs text-slate-200">Lv.{futLv}/2</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{desc}</div>
                </div>
                <button
                  disabled={!canBuild}
                  onClick={() => onUpgradeFacility('futuresComplex')}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    maxed
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : canBuild
                      ? 'bg-cyan-400 text-slate-950 active:scale-95'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {maxed ? 'MAX' : `${nextCost}억`}
                </button>
              </div>
            );
          })()}

          {/* Museum & Legend Statues */}
          {(() => {
            const musLv = userTeam.facilities.museumLevel ?? 0;
            const musMax = musLv >= 2;
            const musCost = musMax ? 0 : MUSEUM_COSTS[musLv];
            const statues = userTeam.facilities.statuesCount ?? 0;
            const stMax = statues >= MAX_STATUES;
            const loyaltyFloor = getFanLoyaltyFloor(userTeam);
            return (
              <div className="bg-gradient-to-r from-rose-500/15 to-slate-950 border border-rose-500/30 rounded-xl px-2.5 py-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[13px] truncate text-rose-300">
                      구단 명예의 전당 박물관 <span className="text-xs text-slate-200">Lv.{musLv}/2</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      팬심 하한 <b className="text-rose-200">{loyaltyFloor}</b> · 명성·관중·굿즈↑
                    </div>
                  </div>
                  <button
                    disabled={musMax || userTeam.finances.cash < musCost}
                    onClick={() => onUpgradeFacility('museum')}
                    className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      musMax
                        ? 'bg-rose-500/20 text-rose-300'
                        : userTeam.finances.cash >= musCost
                        ? 'bg-rose-400 text-slate-950 active:scale-95'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {musMax ? 'MAX' : `${musCost}억`}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/70">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-amber-200 truncate">
                      레전드 동상 건립 ({statues}/{MAX_STATUES}기)
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      기당 팬심 하한 +3 · 명성 +1.5 · 관중↑
                    </div>
                  </div>
                  <button
                    disabled={stMax || userTeam.finances.cash < STATUE_COST}
                    onClick={() => onUpgradeFacility('statue')}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold ${
                      stMax
                        ? 'bg-amber-500/20 text-amber-200'
                        : userTeam.finances.cash >= STATUE_COST
                        ? 'bg-amber-400 text-slate-950 active:scale-95'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {stMax ? 'MAX' : `${STATUE_COST}억`}
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Regional Landmark Complex */}
          {(() => {
            const stage = userTeam.facilities.landmarkStage ?? 0;
            const maxed = stage >= 3;
            const nextCost = maxed ? 0 : LANDMARK_COSTS[stage];
            const canBuild = !maxed && userTeam.finances.cash >= nextCost;
            const curIncome = LANDMARK_ANNUAL_INCOME[stage];
            const nextIncome = maxed ? curIncome : LANDMARK_ANNUAL_INCOME[stage + 1];
            return (
              <div className="bg-gradient-to-r from-amber-500/20 via-indigo-500/10 to-slate-950 border border-amber-400/40 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[13px] truncate text-amber-300">
                    연고지 랜드마크 복합단지 <span className="text-xs text-slate-200">{LANDMARK_STAGE_NAMES[stage]}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {maxed
                      ? `연 +${curIncome}억 · 관중 +15% · 명문 칭호`
                      : `다음: ${LANDMARK_STAGE_NAMES[stage + 1]} · 연 +${nextIncome}억 · 관중 +${(stage + 1) * 5}%`}
                  </div>
                </div>
                <button
                  disabled={!canBuild}
                  onClick={() => onUpgradeFacility('landmark')}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    maxed
                      ? 'bg-amber-500/20 text-amber-200'
                      : canBuild
                      ? 'bg-amber-400 text-slate-950 active:scale-95'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {maxed ? 'MAX' : `${nextCost}억`}
                </button>
              </div>
            );
          })()}

          {/* Biomechanics / Anti-Aging Sports Science Center */}
          {(() => {
            const sciLv = userTeam.facilities.sportsScienceLevel ?? 0;
            const maxed = sciLv >= 3;
            const nextCost = maxed ? 0 : SPORTS_SCIENCE_COSTS[sciLv];
            const canAfford = !maxed && userTeam.finances.cash >= nextCost;
            return (
              <div className="bg-gradient-to-r from-violet-500/15 to-slate-950 border border-violet-500/30 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[13px] truncate text-violet-300">
                    바이오메카닉스 · 안티에이징 센터 <span className="text-xs text-slate-300">Lv.{sciLv}/3</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    전성기 +{sciLv}년 · 노화 완화 · 은퇴 연장
                  </div>
                </div>
                <button
                  disabled={!canAfford}
                  onClick={() => onUpgradeFacility('sportsScience')}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                    maxed
                      ? 'bg-violet-500/20 text-violet-300'
                      : canAfford
                      ? 'bg-violet-400 text-slate-950 active:scale-95'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {maxed ? 'MAX' : `${nextCost}억`}
                </button>
              </div>
            );
          })()}
          </div>
          )}
        </section>
      )}

      {section === 'brand' && (
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-4">
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-800" style={{ background: `linear-gradient(135deg, ${userTeam.branding.primaryColor}40, #0f172a)` }}>
            <div className="flex items-center gap-3 min-w-0">
              <TeamLogo branding={userTeam.branding} size={70} />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">현재 구단명</div>
                <div className="text-base font-bold truncate">{userTeam.branding.fullName}</div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <div className="text-center">
                <TeamUniform branding={userTeam.branding} size={52} variant="home" />
                <div className="text-[9px] text-slate-400 -mt-1">홈</div>
              </div>
              <div className="text-center">
                <TeamUniform branding={userTeam.branding} size={52} variant="away" />
                <div className="text-[9px] text-slate-400 -mt-1">원정</div>
              </div>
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
          {(() => {
            const selReg = REGIONS.find((r) => r.id === relocateRegionId) ?? curRegion;
            const changed = selReg.id !== userTeam.regionId;
            const canAfford = userTeam.finances.cash >= RELOCATION_COST;
            const nextFullName = formatTeamFullName(
              selReg.shortName,
              userTeam.namingSponsor.name,
              userTeam.branding.baseName,
              Boolean(userTeam.namingSponsor.isOwnCorp),
            );
            return (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-cyan-300">연고지 이전 (지역 변경)</div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-500/30 font-bold">
                    비용 {RELOCATION_COST}억
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  현재 연고지: <span className="text-slate-200 font-semibold">{curRegion.name}</span> ({curRegion.province} · 시장 {curRegion.marketScore}) · 홈구장 <span className="text-slate-200">{userTeam.stadiumBaseName}</span>
                </div>
                <select
                  value={relocateRegionId}
                  onChange={(e) => setRelocateRegionId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                >
                  {REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {formatRegionOption(r)}
                    </option>
                  ))}
                </select>
                {changed && (
                  <div className="bg-cyan-950/30 border border-cyan-500/25 rounded-lg p-2.5 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">변경 구단명</span>
                      <span className="font-bold text-cyan-200 truncate">{nextFullName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">시장 규모</span>
                      <span className="font-semibold text-slate-200">
                        {curRegion.marketScore} → {selReg.marketScore}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">새 홈구장명</span>
                      <span className="text-slate-200 truncate">{selReg.defaultStadium}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 pt-0.5">
                      기존 시설·돔·박물관·랜드마크 유지 · 일시 팬심 -6 · 스폰서 제안 갱신
                    </div>
                  </div>
                )}
                <button
                  disabled={!changed || !canAfford}
                  onClick={() => {
                    if (
                      window.confirm(
                        `${curRegion.name}에서 ${selReg.name}(으)로 연고지를 이전하시겠습니까?\n비용: ${RELOCATION_COST}억\n새 구단명: ${nextFullName}\n(시설·돔·박물관·랜드마크는 유지되며 팬심이 6 하락합니다.)`,
                      )
                    ) {
                      onRelocateTeam(selReg.id);
                    }
                  }}
                  className={`w-full py-2 rounded-xl text-xs font-bold transition ${
                    changed && canAfford
                      ? 'bg-cyan-500 text-slate-950 active:scale-[0.98]'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {!changed
                    ? '이전할 지역을 선택하세요'
                    : canAfford
                    ? `연고지 이전 실행 (${RELOCATION_COST}억)`
                    : `자금 부족 (${RELOCATION_COST}억 필요)`}
                </button>
              </div>
            );
          })()}
          <div className="space-y-2">
            <label className="text-xs text-slate-400">팀 컬러 (프리셋 & 직접 팔레트) & 유니폼 스타일</label>
            <ColorPalettePicker
              primaryColor={userTeam.branding.primaryColor}
              secondaryColor={userTeam.branding.secondaryColor}
              onChange={(patch) => onUpdateBranding(patch)}
            />
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {([
                { id: 'classic' as const, l: '클래식', req: undefined },
                { id: 'pinstripe' as const, l: '핀스트라이프', req: undefined },
                { id: 'vneck' as const, l: 'V넥 컬러', req: undefined },
                { id: 'raglan' as const, l: '나그랑', req: undefined },
                { id: 'retro' as const, l: '레트로', req: 'retro_uniform' as UnlockId },
                { id: 'gold' as const, l: '챔피언 골드', req: 'gold_dynasty_theme' as UnlockId },
              ]).map((j) => {
                const locked = Boolean(j.req && !unlockedIds.includes(j.req));
                const active = (userTeam.branding.jerseyStyle ?? 'classic') === j.id;
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => {
                      if (locked) {
                        onOpenQuestHub?.();
                        return;
                      }
                      onUpdateBranding({ jerseyStyle: j.id });
                    }}
                    className={`py-1.5 px-1 rounded-lg text-[10px] font-bold border flex items-center justify-center gap-1 ${
                      active
                        ? j.id === 'gold'
                          ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                          : 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : locked
                        ? 'bg-slate-950/60 border-slate-800 text-slate-500'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {locked && <Lock className="w-2.5 h-2.5" />}
                    <span>{j.l}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {section === 'budget' && (() => {
        const rows = getIncomeForecast(state, userTeam);
        const hasBonus = rows.some((r) => r.sponsorBonus > 0);
        const hasTax = rows.some((r) => r.luxuryTax > 0);
        const hasProfitTax = rows.some((r) => r.profitTax > 0);
        const capInfo = calcPayrollAndTax(state, userTeam.id);
        const capSpace = Math.round((state.salaryCap - capInfo.taxablePayroll) * 10) / 10;
        const streak = userTeam.luxuryTaxStreak ?? 0;
        const brackets = LUXURY_TAX_BRACKETS.map((b, i) => {
          const fromPct = Math.round(b.from * 100);
          const toPct = b.to === null ? null : Math.round(b.to * 100);
          const slice = capInfo.slices[i];
          return {
            label: `${i + 1}구간 (+${fromPct}${toPct === null ? '%~' : `~${toPct}%`})`,
            rate: `${Math.round(b.rate * 100)}%`,
            active: !!slice,
            slice,
          };
        });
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
                    <tr className="text-rose-300/90"><td className="text-left py-1">누진 사치세</td>{rows.map((r) => <td key={r.year}>-{r.luxuryTax.toFixed(1)}</td>)}</tr>
                  )}
                  <tr className={hasProfitTax ? 'text-rose-300/90' : 'text-slate-500'}>
                    <td className="text-left py-1">법인세·보유기금</td>
                    {rows.map((r) => <td key={r.year}>{r.profitTax > 0 ? `-${r.profitTax.toFixed(1)}` : '0.0'}</td>)}
                  </tr>
                  <tr className="text-rose-300/90"><td className="text-left py-1">방출·위약금(기지급)</td>{rows.map((r) => <td key={r.year}>-{r.deadCap.toFixed(1)}</td>)}</tr>
                  <tr className="font-bold border-t border-slate-700">
                    <td className="text-left py-1.5">당기순손익</td>
                    {rows.map((r) => <td key={r.year} className={r.net >= 0 ? 'text-emerald-300' : 'text-rose-400'}>{r.net >= 0 ? `+${r.net.toFixed(1)}` : r.net.toFixed(1)}</td>)}
                  </tr>
                  <tr className="font-bold">
                    <td className="text-left py-1">예상 현금</td>
                    {rows.map((r) => <td key={r.year} className={r.projectedCash <= -30 ? 'text-rose-400' : 'text-slate-100'}>{Math.abs(r.projectedCash) >= 10000 ? formatCash(r.projectedCash, 1, true) : r.projectedCash.toFixed(1)}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-500">
              ※ 영업흑자 법인세(15~55%) 및 현금 보유액 300억 초과분 4.5% 연말 기금이 자동 부과됩니다. 포스트시즌 배당금(8~26억) 및 이사회 목표 달성 보너스(+12억)는 시즌 종료 시 별도 정산됩니다.
            </p>
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs">
            <h3 className="font-bold text-slate-300">현재 시즌 재정 현황</h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">보유 자금</div>
                <div className="text-base font-bold text-emerald-400">{formatCash(userTeam.finances.cash, 1)}</div>
              </div>
              <div className="bg-slate-950/70 rounded-xl p-2.5 border border-slate-800">
                <div className="text-slate-400">과세 연봉 / 샐러리캡</div>
                <div className={`text-base font-bold ${capInfo.overCap ? 'text-rose-400' : 'text-slate-100'}`}>
                  {capInfo.taxablePayroll.toFixed(1)} / {state.salaryCap}억
                </div>
                <div className={`text-[10px] font-semibold ${capSpace >= 0 ? 'text-emerald-400' : 'text-rose-300'}`}>
                  {capSpace >= 0 ? `잔여 +${capSpace.toFixed(1)}억` : `초과 ${Math.abs(capSpace).toFixed(1)}억 (+${capInfo.overPct}%)`}
                </div>
                <div className="text-[9.5px] text-slate-400 truncate mt-0.5">
                  총 {payroll.toFixed(1)}억
                  {capInfo.exemptPlayer ? ` · 1명 제외: ${capInfo.exemptPlayer.name}(${capInfo.exemptPlayer.salary}억)` : ''}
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
                    ((userTeam.stadiumDeal?.annualFee ?? 0) +
                      userTeam.subSponsors.reduce((a, b) => a + b.annualFee, 0)) *
                      corpMod.adRevMult
                  ).toFixed(1)}억
                </div>
              </div>
            </div>
          </section>

          {/* Progressive Luxury Tax Brackets & Status */}
          <section className={`rounded-2xl p-3.5 space-y-2.5 text-xs border ${capInfo.overCap ? 'bg-rose-500/10 border-rose-500/35' : 'bg-slate-900 border-slate-800'}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={`font-bold ${capInfo.overCap ? 'text-rose-300' : 'text-slate-200'}`}>
                누진 사치세 구간표 & 현황
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${capInfo.overCap ? 'bg-rose-500/20 text-rose-200' : 'bg-emerald-500/15 text-emerald-300'}`}>
                {capInfo.overCap ? `${capInfo.bracketLabel} · +${capInfo.overPct}%` : '캡 이내 (과세 없음)'}
              </span>
            </div>
            {capInfo.exemptPlayer && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1 text-[10px] text-emerald-200">
                최고 연봉 1명 제외 적용: <b>{capInfo.exemptPlayer.name}</b> ({capInfo.exemptPlayer.salary}억) → 과세 연봉 <b>{capInfo.taxablePayroll}억</b>
              </div>
            )}
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2">
                <div className="text-[10px] text-slate-400">초과 비율</div>
                <div className={`font-bold ${capInfo.overCap ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {capInfo.overCap ? `+${capInfo.overPct}% (${capInfo.overAmount}억)` : '0%'}
                </div>
              </div>
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2">
                <div className="text-[10px] text-slate-400">연속 초과 가중</div>
                <div className="font-bold text-amber-300">
                  {streak > 0 ? `연속 ${streak + 1}년차` : '1년차'} · ×{capInfo.repeatMult}
                </div>
              </div>
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2">
                <div className="text-[10px] text-slate-400">예상 사치세</div>
                <div className={`font-bold ${capInfo.tax > 0 ? 'text-rose-400' : 'text-slate-200'}`}>
                  {capInfo.tax.toFixed(1)}억
                </div>
              </div>
            </div>
            <div className="space-y-1 text-[10px]">
              {brackets.map((b) => (
                <div
                  key={b.label}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border ${
                    b.active
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-200 font-bold'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="shrink-0">{b.label}</span>
                  <span className="text-right truncate">
                    세율 {b.rate}
                    {b.slice ? ` · ${b.slice.amount.toFixed(1)}억 × ${b.rate} = ${b.slice.tax.toFixed(1)}억` : ''}
                  </span>
                </div>
              ))}
            </div>
            {capInfo.overCap && (
              <div className="bg-slate-950/70 border border-rose-500/30 rounded-lg px-2.5 py-1.5 text-[10.5px] text-rose-100">
                계산: 기본 <b>{capInfo.baseTax.toFixed(1)}억</b> × 연속 <b>×{capInfo.repeatMult}</b>
                {capInfo.corpCutPct > 0 && <> × 모기업 감면 <b>-{capInfo.corpCutPct}%</b></>} = <b className="text-rose-300">{capInfo.tax.toFixed(1)}억</b>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-1 text-[10px]">
              <span className="text-slate-400">연속 초과 배수:</span>
              {LUXURY_REPEAT_MULTS.map((m, i) => (
                <span
                  key={m}
                  className={`px-1.5 py-0.5 rounded border ${
                    capInfo.repeatMult === m && capInfo.overCap
                      ? 'bg-amber-400/25 border-amber-300 text-amber-100 font-bold'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  {i === 0 ? '1년차' : i === 3 ? '연속 4년+' : `연속 ${i + 1}년`} ×{m}
                </span>
              ))}
            </div>
            <div className="text-[10px] text-slate-400">
              ※ <b>팀 내 최고 연봉 1명 제외 기준</b>으로 캡 대비 10%p 구간마다 초과분에 해당 세율을 누적 적용합니다. 직전 시즌까지 {streak}년 연속 초과 중
              {streak > 0 ? ` → 올해도 초과 시 ×${capInfo.repeatMult}` : ''}. (영업이익 법인세 15~55% · 보유금 300억 초과분 연 4.5% 기금 별도)
            </div>
          </section>

          {onOpenClubTransfer && (() => {
            const elig = getClubTransferEligibility(state);
            const stintCnt = state.gmCareer?.stints?.length ?? 0;
            return (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <ArrowRightLeft className="w-3.5 h-3.5" /> 감독·단장 커리어 (타구단 이동)
                  </h3>
                  {stintCnt > 0 && (
                    <span className="text-[10px] font-bold text-sky-300">이전 {stintCnt}개 구단</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  {elig.reason}
                  {elig.eligible && ' · 현재 시즌과 리그 기록이 그대로 유지됩니다.'}
                </p>
                <button
                  type="button"
                  disabled={!elig.eligible}
                  onClick={onOpenClubTransfer}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                    elig.eligible
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200 hover:bg-amber-500/30'
                      : 'bg-slate-800/70 border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  {elig.eligible ? '감독/단장 사퇴 · 타구단 이동' : '이적 조건 미달 (우승 1회+ 또는 5시즌+)'}
                </button>
              </section>
            );
          })()}

          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">세이브 백업 / 관리</h3>
            <p className="text-[11px] text-slate-400">
              구단별 3슬롯으로 30일간 자동 보관·월간 백업되며, 브라우저 캐시 초기화에 대비해 JSON 파일로도 백업할 수 있습니다.
            </p>
            {onOpenSaveSlots && (
              <button
                onClick={onOpenSaveSlots}
                className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> 세이브 슬롯 관리 (3슬롯 · 월간 백업)
              </button>
            )}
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
