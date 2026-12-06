import React, { useState } from 'react';
import { ACTIVE_BY, activeLimit, activeReward, GoalOffer, GoalResult, PASSIVE_BY } from '../game/goals';
import { Ai } from './AnimIcons';

export function GoalOfferModal({ offer, lives, mul, onStart, onSkipAll }: { offer: GoalOffer; lives: number; mul: number; onStart: (active: string | null, skip: boolean) => void; onSkipAll: () => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const r = offer.round;
  return (
    <div className="modal-back">
      <div className="modal offer-modal goal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="goal-l">
        <h2 className="ttl"><Ai k="target" size={40} />Round {r} Goals</h2>
        <h3>Bonus Goals <small>always tracked, no downside</small></h3>
        <ul className="goal-list">{offer.passives.map((id) => { const p = PASSIVE_BY[id]; return <li key={id}><span><b>{p.name}</b><small>{p.text?.(r) ?? p.desc}</small></span><em>+${Math.round(p.reward(r) * mul)}</em></li>; })}</ul>
        <h3>Challenge: Pick One <small>a handicap for bigger cash</small></h3>
        <ul className="goal-list act">{offer.actives.map((id) => { const a = ACTIVE_BY[id]; const on = pick === id; return (
          <li key={id} className={on ? 'on' : ''}><button onClick={() => setPick(on ? null : id)} aria-pressed={on}><span><b>{a.name}</b><small>{a.desc}</small></span><em>+${Math.round(activeReward(a, r) * mul)}</em></button></li>); })}</ul>
        </div>
        <div className="menu-col">
          <p className="muted gl-note">Optional. Cash is paid when the round ends. Early calls are off while goals are active.</p>
          {pick && <p className="muted gl-note gl-pick">Collect the challenge by losing no more than {activeLimit(lives)} lives this round.</p>}
          <button className="btn btn-play" onClick={() => onStart(pick, false)}><Ai k="play" />{pick ? 'Start With Challenge' : 'Start Round'}</button>
          <button className="btn btn-ghost" onClick={() => onStart(null, true)}><Ai k="skip" />Skip Goals This Round</button>
          <button className="btn btn-ghost" onClick={onSkipAll}><Ai k="skip" />Skip Goals for the Rest of This Map</button>
        </div>
      </div>
    </div>
  );
}

export function GoalResultModal({ res, onClose }: { res: GoalResult; onClose: () => void }) {
  return (
    <div className="modal-back">
      <div className="modal offer-modal goal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="goal-l">
        <h2 className="ttl"><Ai k="target" size={40} />Round {res.round} Goals</h2>
        <ul className="goal-list res">
          {res.passives.map((p) => <li key={p.id} className={p.ok ? 'ok' : 'miss'}><span><b>{p.ok ? '✓ ' : '✗ '}{PASSIVE_BY[p.id].name}</b><small>{PASSIVE_BY[p.id].text?.(res.round) ?? PASSIVE_BY[p.id].desc}</small></span><em>{p.ok ? '+$' + p.cash : '$0'}</em></li>)}
          {res.active && <li className={res.active.ok ? 'ok' : 'miss'}><span><b>{res.active.ok ? '✓ ' : '✗ '}Challenge: {ACTIVE_BY[res.active.id].name}</b><small>{res.active.ok ? `Lost ${res.active.lost} lives (limit ${res.active.limit}).` : `Lost ${res.active.lost} lives; the limit was ${res.active.limit}.`}</small></span><em>{res.active.ok ? '+$' + res.active.cash : '$0'}</em></li>}
        </ul>
        <p className="goal-total">{res.total > 0 ? <>Total earned <b>${res.total.toLocaleString()}</b></> : 'No goals met this round. The goals will be back next round.'}</p>
        </div>
        <div className="menu-col"><button className="btn btn-play" onClick={onClose}><Ai k="next" />Continue</button></div>
      </div>
    </div>
  );
}
