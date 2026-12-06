import { Ai } from './AnimIcons';
import React, { useState } from 'react';
import { audio } from '../game/audio';

/** Wipes every saved byte (progress, stats, medals, settings) and reloads into a brand-new game. */
export function wipeAllAndReload() {
  (window as any).__wiped = true;
  try { for (const k of Object.keys(localStorage)) if ((k.startsWith('skyburst') || k.startsWith('sky.')) && k !== 'skyburst-maps-v1') localStorage.removeItem(k); } catch { /* storage unavailable */ }
  window.location.reload();
}

export function ResetGameButton() {
  const [ask, setAsk] = useState(false);
  return !ask ? (
    <button className="btn-reset danger rg-btn" onClick={() => { audio.play('click'); setAsk(true); }}><Ai k="trash" />Reset Game…</button>
  ) : (
    <div className="confirm-box reset-game-box">
      <p><b>Reset the Entire Game?</b> Every medal, trophy, stat, unlock, setting and saved run is erased and the game restarts as if it were new. This cannot be undone.</p>
      <div className="row2">
        <button className="btn btn-danger" onClick={() => { audio.play('buzz', 0.5); wipeAllAndReload(); }}><Ai k="trash" />Yes, Erase Everything</button>
        <button className="btn btn-ghost" onClick={() => { audio.play('click'); setAsk(false); }}><Ai k="x" />Keep My Game</button>
      </div>
    </div>
  );
}

/** Compact header button that opens a confirmation modal before wiping the whole game. */
export function ResetGameModalButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-ghost regen-btn reset-btn rg-red" onClick={() => { audio.play('click'); setOpen(true); }}><Ai k="trash" /><span>Reset Game</span></button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal regen-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="danger" size={40} />Reset the Entire Game?</h2>
            <p className="regen-warn"><b>Every medal, trophy, stat, unlock, setting and saved run is erased</b> and the game restarts as if it were brand new. This cannot be undone.</p>
            <div className="menu-col">
              <button className="btn btn-danger" onClick={() => { audio.play('buzz', 0.5); wipeAllAndReload(); }}><Ai k="trash" />Yes, Erase Everything</button>
              <button className="btn btn-ghost" onClick={() => { audio.play('click'); setOpen(false); }}><Ai k="x" />Keep My Game</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
