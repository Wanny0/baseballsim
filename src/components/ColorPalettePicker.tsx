import React, { useState } from 'react';
import { COLOR_PRESETS } from '../data/world';
import { ArrowLeftRight, Pipette, Shuffle } from 'lucide-react';

interface Props {
  primaryColor: string;
  secondaryColor: string;
  onChange: (patch: { primaryColor?: string; secondaryColor?: string }) => void;
}

const EXTENDED_SWATCHES = [
  '#dc2626',
  '#ea580c',
  '#f59e0b',
  '#eab308',
  '#16a34a',
  '#0d9488',
  '#0284c7',
  '#1d4ed8',
  '#4f46e5',
  '#7c3aed',
  '#be185d',
  '#1e293b',
  '#f8fafc',
  '#cbd5e1',
  '#fde68a',
  '#38bdf8',
];

export const ColorPalettePicker: React.FC<Props> = ({ primaryColor, secondaryColor, onChange }) => {
  const [target, setTarget] = useState<'primary' | 'secondary'>('primary');

  const handleSwap = () => {
    onChange({ primaryColor: secondaryColor, secondaryColor: primaryColor });
  };

  const handleRandom = () => {
    const p = EXTENDED_SWATCHES[Math.floor(Math.random() * 12)];
    const lightPool = EXTENDED_SWATCHES.slice(12);
    const s = Math.random() < 0.65
      ? lightPool[Math.floor(Math.random() * lightPool.length)]
      : EXTENDED_SWATCHES[Math.floor(Math.random() * EXTENDED_SWATCHES.length)];
    if (s.toLowerCase() === p.toLowerCase()) {
      onChange({ primaryColor: p, secondaryColor: '#f8fafc' });
    } else {
      onChange({ primaryColor: p, secondaryColor: s });
    }
  };

  const applySwatch = (hex: string) => {
    if (target === 'primary') onChange({ primaryColor: hex });
    else onChange({ secondaryColor: hex });
  };

  return (
    <div className="space-y-2.5">
      {/* Preset combinations */}
      <div className="grid grid-cols-4 gap-1.5">
        {COLOR_PRESETS.map((c) => {
          const isMatch =
            c.primary.toLowerCase() === primaryColor.toLowerCase() &&
            c.secondary.toLowerCase() === secondaryColor.toLowerCase();
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => onChange({ primaryColor: c.primary, secondaryColor: c.secondary })}
              className={`h-8 rounded-lg border-2 transition ${
                isMatch ? 'border-white scale-[1.03] shadow-md' : 'border-white/10 opacity-85 hover:opacity-100'
              }`}
              style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }}
              title={c.name}
            />
          );
        })}
      </div>

      {/* Custom Color Pickers */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
            <Pipette className="w-3 h-3 text-emerald-400" /> 직접 팔레트 지정
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSwap}
              className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 font-semibold flex items-center gap-1"
            >
              <ArrowLeftRight className="w-2.5 h-2.5" /> 색상 반전
            </button>
            <button
              type="button"
              onClick={handleRandom}
              className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] text-amber-300 font-semibold flex items-center gap-1"
            >
              <Shuffle className="w-2.5 h-2.5" /> 랜덤
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label
            className={`relative flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition ${
              target === 'primary' ? 'bg-slate-900 border-emerald-400/70' : 'bg-slate-900/50 border-slate-800'
            }`}
            onClick={() => setTarget('primary')}
          >
            <span
              className="w-8 h-8 rounded-lg border border-white/25 shrink-0 shadow-inner"
              style={{ backgroundColor: primaryColor }}
            />
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => onChange({ primaryColor: e.target.value })}
              className="sr-only"
              aria-label="메인 컬러 선택"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-slate-200">
                메인 컬러 {target === 'primary' ? '●' : ''}
              </div>
              <div className="text-[10px] font-mono text-slate-400 uppercase">{primaryColor}</div>
            </div>
          </label>

          <label
            className={`relative flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition ${
              target === 'secondary' ? 'bg-slate-900 border-sky-400/70' : 'bg-slate-900/50 border-slate-800'
            }`}
            onClick={() => setTarget('secondary')}
          >
            <span
              className="w-8 h-8 rounded-lg border border-white/25 shrink-0 shadow-inner"
              style={{ backgroundColor: secondaryColor }}
            />
            <input
              type="color"
              value={secondaryColor}
              onChange={(e) => onChange({ secondaryColor: e.target.value })}
              className="sr-only"
              aria-label="서브 컬러 선택"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-slate-200">
                서브/포인트 {target === 'secondary' ? '●' : ''}
              </div>
              <div className="text-[10px] font-mono text-slate-400 uppercase">{secondaryColor}</div>
            </div>
          </label>
        </div>

        {/* Extended Quick Palette */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[9px] text-slate-400">
            <span>확장 팔레트 빠른 선택</span>
            <span className={target === 'primary' ? 'text-emerald-300 font-bold' : 'text-sky-300 font-bold'}>
              적용 대상: {target === 'primary' ? '메인' : '서브/포인트'}
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {EXTENDED_SWATCHES.map((hex) => {
              const active = (target === 'primary' ? primaryColor : secondaryColor).toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => applySwatch(hex)}
                  className={`h-6 rounded-md border transition ${
                    active ? 'border-white scale-110 shadow' : 'border-white/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
