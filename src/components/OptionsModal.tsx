import React from 'react';
import { GameOptions } from '../types/game';
import { X, Settings } from 'lucide-react';

interface Props {
  options: GameOptions;
  onChange: (next: GameOptions) => void;
  onClose: () => void;
}

export const OptionsModal: React.FC<Props> = ({ options, onChange, onClose }) => {
  const items: { key: keyof GameOptions; title: string; desc: string }[] = [
    {
      key: 'allowManualLineup',
      title: '타순 · 포지션 · 로테이션 직접 수정',
      desc: 'OFF: 감독 전권(단장 모드) / ON: 타순·포지션·선발·마무리 직접 수정 허용',
    },
    {
      key: 'regionalFirstPick',
      title: '연고지 1차 우선 지명',
      desc: 'ON: 신인 드래프트 전 도내(권역) 출신 유망주 1명 우선 지명 가능',
    },
    {
      key: 'cannotBeFired',
      title: '단장 해임 방지 (자유 모드)',
      desc: 'ON: 자본잠식이나 이사회 목표 연속 미달 시에도 해임되지 않음',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl p-4 space-y-4"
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
            const on = options[item.key];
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
        </div>
      </div>
    </div>
  );
};
