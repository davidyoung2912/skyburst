import React from 'react';
import { audio } from '../game/audio';
import { tips } from './tips';
import { useTipState } from './useTips';
import { Ai } from './AnimIcons';

/** Bottom-centre tip card. Gameplay tips dim the screen and block input (the game pauses); menu tips float above it. */
export function TipHost() {
  const t = useTipState();
  if (!t) return null;
  const ok = () => { audio.play('click', 0.6); tips.dismiss(); };
  return (
    <div className={'tip-layer' + (t.modal ? ' blk' : '') + (t.rules ? ' rules' : '')}>
      {t.modal && <div className="tip-back" />}
      <div className="tip-card" key={t.id} role="dialog" aria-label={t.title} onClick={t.rules ? undefined : ok}>
        <span className="tip-ic">{t.icon}</span>
        <div className="tip-text"><small>{t.label}</small><b>{t.title}</b><span>{t.body}</span>{t.points && <ul className="tip-points">{t.points.map((p) => <li key={p}>{p}</li>)}</ul>}</div>
        <div className="tip-actions">
          {!t.rules && <button className="tip-skip" onClick={(e) => { e.stopPropagation(); audio.play('click', 0.5); tips.skipAll(); }}><Ai k="skip" size={16} />Skip All Tips</button>}
          <button className="tip-ok" onClick={(e) => { e.stopPropagation(); ok(); }}><Ai k="check" size={16} />Got It!</button>
        </div>
      </div>
    </div>
  );
}
