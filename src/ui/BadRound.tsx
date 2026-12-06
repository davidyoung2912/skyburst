import React from 'react';
import { balloonById, counterTowers } from '../game/intel';
import { balloonAdvice, balloonFamily } from './guideData';
import type { Game } from '../game/engine';
import { analyzeRun } from './coach';
import { lockedCounterHint } from './meta';
import { Ai } from './AnimIcons';
import { useDragScroll } from './dragScroll';

type Bad = NonNullable<Game['badRound']>;

/** Plain-language read of what leaked this round, plus the guide section that explains it best. */
export function badRoundAdvice(bad: Bad, unlocked: Set<string> | null = null): { lines: string[]; target: string; targetName: string } {
  const top = Object.entries(bad.types).sort((a, b) => b[1] - a[1]).map(([id]) => balloonById(id)).filter((b): b is NonNullable<ReturnType<typeof balloonById>> => !!b).slice(0, 3);
  const lines: string[] = [];
  for (const b of top) {
    const all = counterTowers(b, 5);
    const c = all.slice(0, 2).map((t) => t.name);
    const owned = unlocked ? all.filter((t) => unlocked.has(t.id)).slice(0, 2).map((t) => t.name) : c;
    const hint = lockedCounterHint(unlocked, b);
    lines.push(`${b.name}: ${balloonAdvice(b)[0]}${hint ? ' ' + hint + ' That is pacing, not a mistake.' : owned.length ? ` Try ${owned.join(' or ')}.` : ''}`);
  }
  if (!lines.length) lines.push('Check where balloons were slipping through and add towers or upgrades at that part of the track.');
  const fam = top[0] ? balloonFamily(top[0]) : { id: 'basic', name: 'Basic' };
  const names: Record<string, string> = { basic: 'Basic', armoured: 'Specials', specials: 'Cunning', camo: 'Specials', blimps: 'Blimps', chain: 'Chain balloons', seekers: 'Seekers' };
  const gname = names[fam.id] ?? 'Basic';
  return { lines, target: 'bal-' + gname, targetName: `Balloons: ${gname}` };
}

export function BadRoundModal({ game, bad, onReplay, onGuide, onClose, onMute }: { game: Game; bad: Bad; onReplay: () => void; onGuide: (target: string) => void; onClose: () => void; onMute: () => void }) {
  const bodyRef = useDragScroll<HTMLDivElement>(true);
  const adv = badRoundAdvice(bad, game.unlocked);
  const extra = analyzeRun(game).tips.filter((t) => !t.text.includes('caused')).slice(0, 2);
  const pct = Math.round((bad.lost / Math.max(1, bad.startLives)) * 100);
  return (
    <div className="modal-back">
      <div className="modal offer-modal bad-modal" onClick={(e) => e.stopPropagation()}>
        <div className="bad-body" ref={bodyRef}>
          <h2 className="bad-title"><Ai k="ouch" size={56} />That One Hurt</h2>
          <p>Round {bad.round} cost you {bad.lost} lives ({pct}% of what you had). Want to replay it from the same starting point?</p>
          <ul className="offer-adv">{adv.lines.map((l) => <li key={l}>{l}</li>)}{extra.map((t) => <li key={t.text}>{t.text}</li>)}</ul>
        </div>
        <div className="bad-actions">
          <button className="btn btn-play" onClick={onReplay}><Ai k="retry" />Replay Round {bad.round}</button>
          <button className="btn btn-ghost" onClick={() => onGuide(adv.target)}><Ai k="book" />Read: {adv.targetName}</button>
          <button className="btn btn-ghost" onClick={onClose}><Ai k="next" />Keep Going</button>
          <button className="btn btn-ghost" onClick={onMute} title="You can turn this prompt back on in the game menu"><Ai k="next" />Keep Going, Don't Show Again</button>
        </div>
      </div>
    </div>
  );
}

export function RunCoachPanel({ game, onGuide }: { game: Game; onGuide: (target: string) => void }) {
  const c = analyzeRun(game);
  const g = c.tips.find((t) => t.guide);
  return (
    <div className="coach">
      <h3>{c.headline}</h3>
      <ul>{c.tips.map((t) => <li key={t.text}>{t.text}</li>)}</ul>
      <button className="btn btn-ghost" onClick={() => onGuide(g?.guide ?? 'strategy')}><Ai k="help" />Open the How to Play Guide</button>
    </div>
  );
}
