import React from 'react';
import { Chart } from './icons';
import { fmtDur, gstats } from './gamestats';
import { audio } from '../game/audio';
import { scopeKey, StatScope } from './InstStatsModal';

/** Bottom block of a map / challenge / arcade card: a "New" tag if never attempted, otherwise the four most
 *  useful numbers and a View Stats button that opens the Stats screen filtered to this one instance. */
export function CardStats({ scope, onOpen }: { scope: StatScope; onOpen: (s: StatScope) => void }) {
  const r = gstats.inst(scopeKey(scope));
  const open = (e: React.SyntheticEvent) => { e.stopPropagation(); e.preventDefault(); audio.init(); audio.play('click'); onOpen(scope); };
  const view = <span className="card-view" role="button" tabIndex={0} aria-label="View stats" onClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') open(e); }}><Chart size={13} /> View Stats</span>;
  if (!r) return <span className="card-stats"><span className="card-new"><i>New</i></span></span>;
  const chips: [string, string][] = scope.kind === 'arcade'
    ? [[String(r.plays), r.plays === 1 ? 'play' : 'plays'], [r.best.toLocaleString(), 'best'], [String(Math.round(r.scoreSum / Math.max(1, r.plays))), 'avg'], [fmtDur(r.ms), 'played']]
    : scope.kind === 'chal'
      ? [[String(r.runs), r.runs === 1 ? 'try' : 'tries'], [String(r.wins), r.wins === 1 ? 'win' : 'wins'], [r.fastestWin ? fmtDur(r.fastestWin) : 'R' + (r.bestRound || 0), r.fastestWin ? 'fastest' : 'best'], [fmtDur(r.ms), 'played']]
      : [[String(r.runs), r.runs === 1 ? 'run' : 'runs'], [String(r.wins), r.wins === 1 ? 'win' : 'wins'], ['R' + (r.bestRound || 0), 'best'], [fmtDur(r.ms), 'played']];
  return (
    <span className="card-stats">
      {chips.map(([v, k]) => <i key={k}><b>{v}</b> {k}</i>)}
      {view}
    </span>
  );
}
