import React, { useState } from 'react';
import { COLOR_PRESETS, MASCOT_OPTIONS, REGIONS, formatTeamFullName } from '../data/world';
import { Province } from '../types/game';
import { TeamLogo, TeamUniform } from './TeamVisuals';
import { MapPin, Trophy, CloudRain, Users, Sparkles } from 'lucide-react';

interface Props {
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

const marketLabel = {
  large: { text: '대형 시장', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  medium: { text: '중형 시장', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/30' },
  small: { text: '도전 시장', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
};

const PROVINCES: ('전체' | Province)[] = ['전체', '수도권', '강원', '충청', '영남', '호남', '제주'];
const JERSEY_STYLES: { id: 'classic' | 'pinstripe' | 'vneck' | 'raglan'; label: string }[] = [
  { id: 'classic', label: '클래식' },
  { id: 'pinstripe', label: '핀스트라이프' },
  { id: 'vneck', label: 'V넥 컬러' },
  { id: 'raglan', label: '나그랑' },
];

export const KoreaMapFounding: React.FC<Props> = ({ onCreate }) => {
  const [regionId, setRegionId] = useState('seoul');
  const [provFilter, setProvFilter] = useState<'전체' | Province>('전체');
  const [mascotIdx, setMascotIdx] = useState(0);
  const [customName, setCustomName] = useState('드래곤즈');
  const [colorIdx, setColorIdx] = useState(0);
  const [jerseyStyle, setJerseyStyle] = useState<'classic' | 'pinstripe' | 'vneck' | 'raglan'>('classic');
  const [startTier, setStartTier] = useState<1 | 2>(1);

  const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];
  const color = COLOR_PRESETS[colorIdx];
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
        <header className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> K-BASEBALL GM
          </div>
          <h1 className="text-2xl font-bold tracking-tight">대한민국 신생 구단 창단</h1>
          <p className="text-sm text-slate-400">전국 25개 도시 중 연고지를 골라 KBO 9개 구단과 경쟁하세요.</p>
        </header>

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
            <svg viewBox="0 0 300 410" className="w-full max-w-[285px] h-auto select-none">
              <path
                d="M95,46 L142,40 L176,56 L210,74 L228,122 L248,166 L256,220 L248,266 L236,294 L204,310 L176,304 L144,322 L106,326 L82,312 L72,272 L64,226 L70,180 L60,138 L52,102 L72,68 Z"
                fill="#1e293b"
                stroke="#334155"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <ellipse cx="92" cy="374" rx="28" ry="13" fill="#1e293b" stroke="#334155" strokeWidth="2.5" />
              <text x="150" y="34" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="600">
                REPUBLIC OF KOREA
              </text>

              {filteredRegions.map((r) => {
                const selected = r.id === regionId;
                const fill = r.market === 'large' ? '#34d399' : r.market === 'medium' ? '#38bdf8' : '#fbbf24';
                return (
                  <g key={r.id} onClick={() => setRegionId(r.id)} className="cursor-pointer">
                    {selected && <circle cx={r.x} cy={r.y} r="15" fill={fill} fillOpacity="0.24" stroke={fill} strokeWidth="2" />}
                    <circle cx={r.x} cy={r.y} r={selected ? 8 : 5.2} fill={selected ? color.primary : fill} stroke="#020617" strokeWidth="1.8" />
                    {selected && (
                      <text x={r.x} y={r.y - 11} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="800">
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
              <div className="font-bold text-base">
                {region.name} <span className="text-xs text-slate-400">({region.province})</span>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${marketLabel[region.market].cls}`}>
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
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-800" style={{ background: `linear-gradient(135deg, ${color.primary}33, #0f172a)` }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamLogo branding={{ primaryColor: color.primary, secondaryColor: color.secondary, emblem: mascot.emblem, shortName: region.shortName }} size={52} />
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400">창단 예정 구단명 (지역 · 스폰서 · 이름)</div>
                <div className="text-base font-bold truncate">{previewFullName}</div>
              </div>
            </div>
            <TeamUniform branding={{ primaryColor: color.primary, secondaryColor: color.secondary, shortName: region.shortName, jerseyStyle }} size={54} />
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
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs border transition ${
                    mascotIdx === i ? 'bg-slate-700 border-emerald-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {m.emblem} {m.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">팀 컬러 & 유니폼 스타일</label>
            <div className="grid grid-cols-4 gap-2">
              {COLOR_PRESETS.map((c, i) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setColorIdx(i)}
                  className={`h-8 rounded-lg border-2 transition ${colorIdx === i ? 'border-white scale-[1.03]' : 'border-transparent opacity-80'}`}
                  style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }}
                  title={c.name}
                />
              ))}
            </div>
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
