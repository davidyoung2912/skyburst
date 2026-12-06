import { Ai } from './AnimIcons';
import React, { useState } from 'react';
import { audio } from '../game/audio';
import { Shuffle } from './icons';
import type { Save } from './store';

/** Header button + confirmation for generating a brand-new layout for every map (and so every challenge). */
export function RegenMaps({ data, update }: { data: Save; update: (fn: (s: Save) => Save) => void }) {
  const [open, setOpen] = useState(false);
  const custom = (data.mapSet ?? 0) > 0;
  const go = (n: number) => { audio.play('click'); update((s) => ({ ...s, mapSet: n })); setOpen(false); };
  return (
    <>
      <button className="btn btn-ghost regen-btn" onClick={() => { audio.play('click'); setOpen(true); }} title="Generate New map layouts">
        <Shuffle size={16} /> <span>New maps</span>
      </button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal regen-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="shuffle" size={40} />Regenerate Maps?</h2>
            <p>This creates a <b>brand-new layout for all 50 maps</b>: new tracks, entrances, exits, water and obstacles.</p>
            <p className="regen-warn"><b>Challenges are regenerated too.</b> Every Ladder, Weekly Gauntlet and Perk Run challenge is played on these maps, so they all get the new layouts as well. Their rules, goals and rewards stay the same.</p>
            <p className="muted">Your medals, stars, trophies and stats are kept. Any run in progress is not affected. {custom ? 'You are currently playing a regenerated set.' : 'You are currently playing the original maps.'}</p>
            <div className="menu-col">
              <button className="btn btn-play" onClick={() => go(1 + Math.floor(Math.random() * 900000))}><Ai k="sparkle" />{custom ? 'Generate Another Set' : 'Generate New Maps'}</button>
              {custom && <button className="btn btn-ghost" onClick={() => go(0)}><Ai k="undo" />Restore Original Maps</button>}
              <button className="btn btn-ghost" onClick={() => { audio.play('click'); setOpen(false); }}><Ai k="x" />Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
