import React, { useState } from 'react';
import { GameState, Player, Team } from '../types/game';
import { calcTradeValue, displayScoutPotential } from '../sim/engine';

interface Props {
  state: GameState;
  userTeam: Team;
  onDraftPlayer: (playerId: string) => void;
  onSignFA: (playerId: string) => void;
  onSignForeign: (playerId: string) => void;
  onReleasePlayer: (playerId: string) => void;
  onTrade: (myPlayerId: string, aiTeamId: string, aiPlayerId: string) => void;
}

export const MarketTab: React.FC<Props> = ({
  state,
  userTeam,
  onDraftPlayer,
  onSignFA,
  onSignForeign,
  onReleasePlayer,
  onTrade,
}) => {
  const [sub, setSub] = useState<'draft' | 'fa' | 'foreign' | 'trade'>(
    state.phase === 'offseason' && state.draftPool.length > 0 ? 'draft' : 'fa',
  );
  const [selectedMyId, setSelectedMyId] = useState<string>('');
  const [targetTeamId, setTargetTeamId] = useState<string>(state.teams.find((t) => !t.isUser)?.id ?? '');

  const scoutRating = userTeam.coaches.find((c) => c.role === 'scout')?.rating ?? 55;
  const myForeign = state.players.filter((p) => p.teamId === userTeam.id && p.isForeign);
  const myPlayers = state.players.filter((p) => p.teamId === userTeam.id).sort((a, b) => b.overall - a.overall);
  const targetTeam = state.teams.find((t) => t.id === targetTeamId);
  const targetPlayers = state.players.filter((p) => p.teamId === targetTeamId).sort((a, b) => b.overall - a.overall);
  const mySel = myPlayers.find((p) => p.id === selectedMyId) ?? myPlayers[0];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {[
          { id: 'draft', label: `드래프트` },
          { id: 'fa', label: `FA (${state.faPool.length})` },
          { id: 'foreign', label: `외인 (${myForeign.length}/3)` },
          { id: 'trade', label: '트레이드' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSub(item.id as typeof sub)}
            className={`py-2 rounded-lg text-[11px] font-semibold transition ${
              sub === item.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {sub === 'draft' && (
        <section className="space-y-2">
          <div className="text-[11px] text-slate-400 bg-slate-900 border border-slate-800 rounded-xl p-2.5">
            수석 스카우트 능력: <b className="text-emerald-300">{scoutRating}</b> (잠재력 범위 오차가 줄어듭니다)
          </div>
          {state.draftPool.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6 bg-slate-900 rounded-2xl border border-slate-800">
              신인 드래프트는 시즌 종료 후 스토브리그에서 열립니다.
            </div>
          ) : (
            state.draftPool.slice(0, 25).map((p: Player) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 mr-1.5">{p.position}</span>
                    {p.name} <span className="text-slate-400 font-normal">({p.age}세)</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    현재 OVR <b className="text-slate-100">{p.overall}</b> · 예상 잠재력{' '}
                    <b className="text-amber-300">{displayScoutPotential(p, scoutRating)}</b> · 성실 {p.personality.workEthic}
                  </div>
                </div>
                <button
                  onClick={() => onDraftPlayer(p.id)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[11px]"
                >
                  지명
                </button>
              </div>
            ))
          )}
        </section>
      )}

      {sub === 'fa' && (
        <section className="space-y-2">
          {state.faPool.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6 bg-slate-900 rounded-2xl border border-slate-800">
              현재 영입 가능한 FA 선수가 없습니다. (오프시즌에 갱신)
            </div>
          ) : (
            state.faPool.map((p) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 mr-1.5">{p.position}</span>
                    {p.name} ({p.age}세)
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    OVR <b className="text-slate-100">{p.overall}</b> · 요구 연봉 <b className="text-emerald-300">{p.salary}억</b>
                  </div>
                </div>
                <button
                  onClick={() => onSignFA(p.id)}
                  className="px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold text-[11px]"
                >
                  영입
                </button>
              </div>
            ))
          )}
        </section>
      )}

      {sub === 'foreign' && (
        <div className="space-y-3">
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2">
            <h3 className="text-xs font-bold text-slate-300">보유 외국인 선수 ({myForeign.length} / 3)</h3>
            {myForeign.length === 0 ? (
              <div className="text-[11px] text-slate-500">보유 중인 외국인 선수가 없습니다.</div>
            ) : (
              myForeign.map((p) => (
                <div key={p.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold">[{p.position}] {p.name} ({p.nationality})</div>
                    <div className="text-[10px] text-slate-400">OVR {p.overall} · {p.salary}억</div>
                  </div>
                  <button
                    onClick={() => onReleasePlayer(p.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-[10px] font-bold"
                  >
                    방출
                  </button>
                </div>
              ))
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold text-slate-300 px-1">영입 후보</h3>
            {state.foreignPool.map((p) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 mr-1.5">{p.position}</span>
                    {p.name} <span className="text-slate-400 font-normal">({p.nationality})</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    {p.age}세 · OVR <b className="text-slate-100">{p.overall}</b> · 연봉 <b className="text-emerald-300">{p.salary}억</b>
                  </div>
                </div>
                <button
                  disabled={myForeign.length >= 3}
                  onClick={() => onSignForeign(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                    myForeign.length >= 3 ? 'bg-slate-800 text-slate-500' : 'bg-emerald-500 text-slate-950'
                  }`}
                >
                  계약
                </button>
              </div>
            ))}
          </section>
        </div>
      )}

      {sub === 'trade' && (
        <div className="space-y-3">
          {state.tradeDeadlinePassed ? (
            <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center">
              7월 말 트레이드 마감시한이 지나 오프시즌까지 트레이드가 제한됩니다.
            </div>
          ) : (
            <>
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2 text-xs">
                <label className="text-[11px] text-slate-400">내 트레이드 카드 선택</label>
                <select
                  value={mySel?.id ?? ''}
                  onChange={(e) => setSelectedMyId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs"
                >
                  {myPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.position}] {p.name} (OVR {p.overall}, {p.age}세, {p.salary}억)
                    </option>
                  ))}
                </select>
                {mySel && (
                  <div className="text-[11px] text-emerald-300">
                    객관 가치 점수: <b>{calcTradeValue(mySel, 'balanced')}</b>
                  </div>
                )}

                <label className="text-[11px] text-slate-400 block pt-2">상대 구단 선택</label>
                <select
                  value={targetTeamId}
                  onChange={(e) => setTargetTeamId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-xs"
                >
                  {state.teams
                    .filter((t) => !t.isUser)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.branding.fullName} ({t.aiMode})
                      </option>
                    ))}
                </select>
              </section>

              <section className="space-y-1.5">
                {targetPlayers.slice(0, 12).map((aiP) => {
                  const myVal = mySel ? calcTradeValue(mySel, targetTeam?.aiMode ?? 'balanced') : 0;
                  const aiVal = calcTradeValue(aiP, targetTeam?.aiMode ?? 'balanced');
                  const accepted = myVal >= aiVal * 0.94;
                  return (
                    <div key={aiP.id} className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold">
                          [{aiP.position}] {aiP.name} ({aiP.age}세)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          OVR {aiP.overall} · {aiP.salary}억 · 요구가치 <b className={accepted ? 'text-emerald-300' : 'text-rose-300'}>{aiVal}</b>
                        </div>
                      </div>
                      <button
                        disabled={!accepted || !mySel}
                        onClick={() => mySel && onTrade(mySel.id, targetTeamId, aiP.id)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                          accepted ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {accepted ? '제안 수락' : '가치 부족'}
                      </button>
                    </div>
                  );
                })}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
};
