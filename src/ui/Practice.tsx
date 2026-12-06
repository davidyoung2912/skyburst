import React, { useEffect, useRef, useState } from 'react';
import type { Game, Snapshot } from '../game/engine';
import { progress } from './progress';
import { audio } from '../game/audio';
import { Ai } from './AnimIcons';

const STEPS: { id: string; text: string; hint: string }[] = [
  { id: 'place', text: 'Place a tower', hint: 'Open the build drawer and drag a tower beside the road.' },
  { id: 'info', text: 'Tap a tower or balloon', hint: 'The info panel shows strengths, weaknesses and counters.' },
  { id: 'upgrade', text: 'Upgrade a tower', hint: 'Tap your tower and buy an upgrade.' },
  { id: 'round', text: 'Start a round', hint: 'Press Play to release the first wave.' },
  { id: 'freeze', text: 'Use Freeze', hint: 'The left button slows every balloon, once it has charged.' },
  { id: 'early', text: 'Call a round early', hint: 'When the round has finished spawning, press "Send next +$".' },
  { id: 'survive', text: 'Survive to round 3', hint: 'Keep your lives up and add towers as cash arrives.' },
];

/** A checklist that follows the player through a first game and ticks itself off from what the engine reports. */
export function PracticeChecklist({ game, snap, onEnd }: { game: Game; snap: Snapshot; onEnd?: () => void }) {
  const [open, setOpen] = useState(true);
  const seenInfo = useRef(false);
  const doneMsg = useRef(false);
  if (snap.selected >= 0 || snap.selBalloon >= 0) seenInfo.current = true;
  const ok: Record<string, boolean> = {
    place: game.towers.length > 0 || game.runStat.upgrades > 0,
    info: seenInfo.current,
    upgrade: game.runStat.upgrades > 0,
    round: snap.round >= 1,
    freeze: game.abilityUses > 0,
    early: game.stats_early > 0,
    survive: snap.round >= 3 && !snap.roundActive,
  };
  const n = STEPS.filter((s) => ok[s.id]).length;
  const next = STEPS.find((s) => !ok[s.id]);
  useEffect(() => {
    if (n === STEPS.length && !doneMsg.current) { doneMsg.current = true; progress.max('practiceDone', 1); game.say('Practice complete! You know the basics.', 5); }
  }, [n]); // eslint-disable-line
  return (
    <div className={'practice' + (open || n === STEPS.length ? ' open' : '')}>
      <button className="practice-head" onClick={() => setOpen(!open)} aria-expanded={open}>Practice {n}/{STEPS.length} {open ? '▴' : '▾'}</button>
      {(open || n === STEPS.length) && (
        <div className="practice-body">
          <ul>{STEPS.map((s) => <li key={s.id} className={ok[s.id] ? 'done' : s === next ? 'cur' : ''}><span>{ok[s.id] ? '✓' : '○'}</span>{s.text}</li>)}</ul>
          {next ? <p className="practice-hint"><b>Next:</b> {next.hint}</p> : <p className="practice-hint"><b>All done!</b> Keep playing, or end practice and go back.</p>}
          {onEnd && <button className={'btn btn-play practice-end' + (next ? ' idle' : ' done')} onClick={() => { audio.init(); audio.play('click'); onEnd(); }}><Ai k={next ? 'exit' : 'check'} />End Practice</button>}
        </div>
      )}
    </div>
  );
}
