import React, { useState } from 'react';
import { audio } from '../game/audio';
import { Ai } from './AnimIcons';

export interface DraftOpt { id: string; name: string; desc: string; img?: string; glyph?: string; color?: string; tag?: string }

/** The one pick component used everywhere: choose `pick` of N options (rules, loadouts, rewards). */
export function Draft({ title, sub, opts, pick = 1, onDone, onSkip, cta = 'Choose' }: { title: string; sub?: string; opts: DraftOpt[]; pick?: number; onDone: (ids: string[]) => void; onSkip?: () => void; cta?: string }) {
  const [sel, setSel] = useState<string[]>([]);
  const toggle = (id: string) => {
    audio.play('click', 0.6);
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : pick === 1 ? [id] : s.length < pick ? [...s, id] : s));
  };
  const ok = sel.length === pick;
  return (
    <div className="modal-back">
      <div className="modal draft">
        <h2>{title}</h2>
        {sub && <p className="muted">{sub}</p>}
        <div className={'draft-grid' + (opts.length > 6 ? ' many' : '')}>
          {opts.map((o) => (
            <button key={o.id} className={'draft-card' + (sel.includes(o.id) ? ' on' : '')} style={{ ['--dc' as any]: o.color ?? '#ffd23a' }} onClick={() => toggle(o.id)} aria-pressed={sel.includes(o.id)}>
              {o.img ? <img src={o.img} alt="" /> : <span className="dc-glyph">{o.glyph}</span>}
              <b>{o.name}</b>
              <small>{o.desc}</small>
              {o.tag && <em>{o.tag}</em>}
            </button>
          ))}
        </div>
        {pick > 1 && <p className="draft-count">{sel.length} / {pick} chosen</p>}
        <div className="draft-btns">
          {onSkip && <button className="btn btn-ghost" onClick={onSkip}><Ai k="skip" />Skip</button>}
          <button className="btn btn-play" disabled={!ok} onClick={() => { audio.play('click'); onDone(sel); }}><Ai k="check" />{cta}</button>
        </div>
      </div>
    </div>
  );
}
