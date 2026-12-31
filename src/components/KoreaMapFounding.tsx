import React, { useState } from 'react';
import { COLOR_PRESETS, MASCOT_OPTIONS, REGIONS, formatTeamFullName } from '../data/world';
import { Province } from '../types/game';
import { SaveSlotId, SaveSlotSummary } from '../storage/db';
import { formatCash } from '../sim/engine';
import { useBackHandler } from '../utils/backNav';
import { EmblemVector, TeamLogo, TeamUniform } from './TeamVisuals';
import { ColorPalettePicker } from './ColorPalettePicker';
import { MapPin, Trophy, CloudRain, Users, Sparkles, ArrowLeft, FolderOpen } from 'lucide-react';

interface Props {
  targetSlotId?: SaveSlotId;
  savedSlots?: Array<{ slotId: SaveSlotId; summary: SaveSlotSummary | null }>;
  onLoadSlot?: (slotId: SaveSlotId) => void;
  onCancel?: () => void;
  onCreate: (config: {
    regionId: string;
    baseName: string;
    shortName: string;
    primaryColor: string;
    secondaryColor: string;
    emblem: string;
    jerseyStyle: 'classic' | 'pinstripe' | 'vneck' | 'raglan';
    startTier: 1 | 2;
  }) => void;
}

const slotNum = (id: SaveSlotId): number => (id === 'slot_1' ? 1 : id === 'slot_2' ? 2 : 3);

const marketLabel = {
  large: { text: '대형 시장', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  medium: { text: '중형 시장', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/30' },
  small: { text: '도전 시장', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
};

const PROVINCES: ('전체' | Province)[] = ['전체', '수도권', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
const JERSEY_STYLES: { id: 'classic' | 'pinstripe' | 'vneck' | 'raglan'; label: string }[] = [
  { id: 'classic', label: '클래식' },
  { id: 'pinstripe', label: '핀스트라이프' },
  { id: 'vneck', label: 'V넥 컬러' },
  { id: 'raglan', label: '나그랑' },
];

export const KoreaMapFounding: React.FC<Props> = ({
  targetSlotId,
  savedSlots,
  onLoadSlot,
  onCancel,
  onCreate,
}) => {
  useBackHandler(Boolean(onCancel), () => onCancel?.());
  const [regionId, setRegionId] = useState('seoul');
  const [provFilter, setProvFilter] = useState<'전체' | Province>('전체');
  const [mascotIdx, setMascotIdx] = useState(0);
  const [customName, setCustomName] = useState('드래곤즈');
  const [primaryColor, setPrimaryColor] = useState(COLOR_PRESETS[0].primary);
  const [secondaryColor, setSecondaryColor] = useState(COLOR_PRESETS[0].secondary);
  const [jerseyStyle, setJerseyStyle] = useState<'classic' | 'pinstripe' | 'vneck' | 'raglan'>('classic');
  const [startTier, setStartTier] = useState<1 | 2>(1);

  const occupiedSlots = (savedSlots ?? []).filter(
    (s): s is { slotId: SaveSlotId; summary: SaveSlotSummary } => Boolean(s.summary),
  );

  const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];
  const color = { primary: primaryColor, secondary: secondaryColor };
  const mascot = MASCOT_OPTIONS[mascotIdx];
  const filteredRegions = provFilter === '전체' ? REGIONS : REGIONS.filter((r) => r.province === provFilter);
  const sponsorPreview = startTier === 1 ? '시민' : '새벽바이오';
  const previewFullName = formatTeamFullName(region.shortName, sponsorPreview, customName.trim() || mascot.name);

  const handleSubmit = () => {
    const baseName = customName.trim() || mascot.name;
    onCreate({
      regionId,
      baseName,
      shortName: region.shortName.slice(0, 3),
      primaryColor: color.primary,
      secondaryColor: color.secondary,
      emblem: mascot.emblem,
      jerseyStyle,
      startTier,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-10">
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 이전 구단으로 돌아가기
          </button>
        )}

        <header className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> K-BASEBALL GM
            {targetSlotId && <span className="text-amber-300">· 슬롯 {slotNum(targetSlotId)}</span>}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            {targetSlotId ? `슬롯 ${slotNum(targetSlotId)}에 신생 구단 창단` : '대한민국 신생 구단 창단'}
          </h1>
          <p className="text-sm text-slate-400">전국 32개 도시(수도권 7 · 비수도권 25) 중 연고지를 골라 경쟁하세요.</p>
        </header>

        {occupiedSlots.length > 0 && onLoadSlot && (
          <section className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-3 space-y-2">
            <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5" /> 저장된 구단 이어하기 ({occupiedSlots.length}/3)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {occupiedSlots.map(({ slotId, summary }) => (
                <button
                  key={slotId}
                  type="button"
                  onClick={() => onLoadSlot(slotId)}
                  className="flex items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 hover:border-emerald-500/50 rounded-xl px-3 py-2 text-left transition"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0"
                      style={{ backgroundColor: summary.primaryColor }}
                    >
                      {summary.emblem}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 truncate">
                        [슬롯 {slotNum(slotId)}] {summary.clubName}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {summary.year}년 {summary.day}일차 · {summary.wins}승 {summary.losses}패 · 자금 {formatCash(summary.cash, 1)}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-1 rounded-lg">
                    이어하기
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Interactive Korea SVG Map */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 shadow-xl space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium text-slate-300 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" /> 연고지 선택 ({filteredRegions.length}개 도시)
            </span>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />대형</span>
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-sky-400 inline-block" />중형</span>
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-amber-400 inline-block" />소형</span>
            </div>
          </div>

          {/* Province Filter */}
          <div className="flex gap-1 overflow-x-auto no-scrollbar">
            {PROVINCES.map((pv) => (
              <button
                key={pv}
                type="button"
                onClick={() => setProvFilter(pv)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  provFilter === pv ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {pv}
              </button>
            ))}
          </div>

          <div className="relative flex justify-center bg-slate-950/60 rounded-xl border border-slate-800/80 py-2">
            <svg viewBox="0 0 320 420" className="w-full max-w-[300px] h-auto select-none">
              {/* Realistic South Korea Mainland Coastline */}
              <path
                d="M78,86 L88,74 L102,60 L122,52 L144,44 L164,40 L182,48 L194,64 L208,84 L222,108 L234,132 L244,160 L252,188 L254,210 L248,218 L252,232 L248,256 L236,278 L222,294 L204,304 L186,302 L168,310 L150,318 L136,324 L120,316 L104,328 L86,334 L72,324 L68,304 L74,284 L70,264 L78,244 L80,224 L76,204 L68,186 L62,168 L74,158 L64,142 L68,124 L62,110 L68,96 Z"
                fill="#1e293b"
                stroke="#475569"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Geoje & Namhae Islands */}
              <path d="M190,308 L202,306 L204,316 L192,318 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              <path d="M164,312 L174,310 L174,318 L164,318 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
              {/* Jeju Island */}
              <ellipse cx="92" cy="378" rx="28" ry="12.5" fill="#1e293b" stroke="#475569" strokeWidth="2.2" />
              {/* Ulleungdo & Dokdo */}
              <circle cx="290" cy="142" r="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
              <text x="290" y="133" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="700">울릉도</text>
              <circle cx="309" cy="150" r="2.6" fill="#38bdf8" stroke="#e2e8f0" strokeWidth="0.9" />
              <text x="307" y="162" textAnchor="middle" fill="#7dd3fc" fontSize="7.5" fontWeight="800">독도</text>

              <text x="148" y="28" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700" letterSpacing="1.2">
                REPUBLIC OF KOREA
              </text>

              {filteredRegions.map((r) => {
                const selected = r.id === regionId;
                const fill = r.market === 'large' ? '#34d399' : r.market === 'medium' ? '#38bdf8' : '#fbbf24';
                return (
                  <g key={r.id} onClick={() => setRegionId(r.id)} className="cursor-pointer">
                    {selected && <circle cx={r.x} cy={r.y} r="14" fill={fill} fillOpacity="0.24" stroke={fill} strokeWidth="2" />}
                    <circle cx={r.x} cy={r.y} r={selected ? 7.5 : 4.5} fill={selected ? color.primary : fill} stroke="#020617" strokeWidth="1.6" />
                    {selected && (
                      <text x={r.x} y={r.y - 10} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="800">
                        {r.shortName}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* City Quick Chips */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {filteredRegions.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRegionId(r.id)}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                  r.id === regionId ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {r.shortName}
              </button>
            ))}
          </div>

          {/* Selected Region Card */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-bold text-base flex items-center gap-1.5 flex-wrap">
                <span>{region.name}</span>
                <span className="text-xs text-slate-400">({region.province})</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-200">
                  {region.fanCultureLabel}
                </span>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${marketLabel[region.market].cls}`}>
                {marketLabel[region.market].text}
              </span>
            </div>
            <p className="text-xs text-slate-400">{region.description}</p>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              <div className="bg-slate-900 rounded-lg p-2 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                <div>
                  <div className="text-slate-400">시장지수</div>
                  <div className="font-semibold">{region.marketScore.toFixed(2)}x</div>
                </div>
              </div>
              <div className="bg-slate-900 rounded-lg p-2">
                <div className="text-slate-400">야구 관심도</div>
                <div className="font-semibold text-amber-300">{region.baseballInterest.toFixed(2)}x</div>
              </div>
              <div className="bg-slate-900 rounded-lg p-2">
                <div className="text-slate-400">충성 · 변동성</div>
                <div className="font-semibold text-sky-300">{region.fanBaseLoyalty} · {region.fanVolatility.toFixed(2)}x</div>
              </div>
              <div className="bg-slate-900 rounded-lg p-2 flex items-center gap-1.5">
                <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                <div>
                  <div className="text-slate-400">우천확률</div>
                  <div className="font-semibold">{Math.round(region.rainChance * 100)}%</div>
                </div>
              </div>
              <div className="bg-slate-900 rounded-lg p-2 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <div>
                  <div className="text-slate-400">기본구장</div>
                  <div className="font-semibold truncate max-w-[68px]">{region.defaultStadium}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Team Branding, HD Logo, Uniform & Start Tier */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-col gap-2.5 p-3 rounded-xl border border-slate-800" style={{ background: `linear-gradient(135deg, ${color.primary}40, #0f172a)` }}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <TeamLogo branding={{ primaryColor: color.primary, secondaryColor: color.secondary, emblem: mascot.emblem, shortName: region.shortName }} size={68} />
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400">창단 예정 구단명 (지역 · 스폰서 · 이름)</div>
                  <div className="text-base font-bold truncate">{previewFullName}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <div className="text-center">
                  <TeamUniform branding={{ primaryColor: color.primary, secondaryColor: color.secondary, emblem: mascot.emblem, shortName: region.shortName, jerseyStyle }} size={52} variant="home" />
                  <div className="text-[9px] text-slate-400 -mt-1">홈</div>
                </div>
                <div className="text-center">
                  <TeamUniform branding={{ primaryColor: color.primary, secondaryColor: color.secondary, emblem: mascot.emblem, shortName: region.shortName, jerseyStyle }} size={52} variant="away" />
                  <div className="text-[9px] text-slate-400 -mt-1">원정</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">구단 애칭 (마스코트)</label>
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              maxLength={12}
              placeholder="예: 드래곤즈"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
            />
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {MASCOT_OPTIONS.map((m, i) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => {
                    setMascotIdx(i);
                    setCustomName(m.name);
                  }}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs border transition flex items-center gap-1 ${
                    mascotIdx === i ? 'bg-slate-700 border-emerald-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <EmblemVector emblem={m.emblem} accentColor={color.secondary} size={16} />
                  <span>{m.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-slate-400">팀 컬러 (프리셋 & 직접 팔레트) & 유니폼 스타일</label>
            <ColorPalettePicker
              primaryColor={primaryColor}
              secondaryColor={secondaryColor}
              onChange={(patch) => {
                if (patch.primaryColor) setPrimaryColor(patch.primaryColor);
                if (patch.secondaryColor) setSecondaryColor(patch.secondaryColor);
              }}
            />
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {JERSEY_STYLES.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => setJerseyStyle(j.id)}
                  className={`py-1.5 rounded-lg text-[10px] font-bold border ${
                    jerseyStyle === j.id ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {j.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">출발 조건</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStartTier(1)}
                className={`p-3 rounded-xl border text-left transition ${
                  startTier === 1 ? 'bg-emerald-500/15 border-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-sm font-bold text-slate-100">Tier 1 시민구단</div>
                <div className="text-[11px] mt-0.5 text-slate-400">자금 45억 · 도전 모드 · 대기업 유치 목표</div>
              </button>
              <button
                type="button"
                onClick={() => setStartTier(2)}
                className={`p-3 rounded-xl border text-left transition ${
                  startTier === 2 ? 'bg-sky-500/15 border-sky-400' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="text-sm font-bold text-slate-100">Tier 2 기업구단</div>
                <div className="text-[11px] mt-0.5 text-slate-400">자금 70억 · 중견 후원 · 안정적 출발</div>
              </button>
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={handleSubmit}
          className="w-full py-3.5 rounded-2xl font-bold text-base bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 shadow-lg shadow-emerald-500/20 transition"
        >
          {previewFullName} 창단 및 개막하기
        </button>
      </div>
    </div>
  );
};
