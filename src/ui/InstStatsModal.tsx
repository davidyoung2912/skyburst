import React, { useEffect, useState } from 'react';
import { getMap, DIFFICULTIES, THEMES } from '../game/maps';
import { DiffIcon } from './AnimIcons';
import { TOWERS } from '../game/towers';
import { BALLOONS } from '../game/balloons';
import { ARCADE_GAMES } from '../arcade/registry';
import { LADDER } from '../game/challenges';
import { ChartCard, Columns, Donut, HBars } from './StatCharts';
import { SecNav, Fun, ResetStatsBtn, Row, Sec, Tile, n, pct } from './StatsModal';
import { fmtDur, gstats, InstStat } from './gamestats';
import { progress } from './progress';

export type StatScope = { kind: 'map'; id: number } | { kind: 'chal'; id: string } | { kind: 'arcade'; id: string };
export const scopeKey = (s: StatScope) => (s.kind === 'map' ? 'm:' : s.kind === 'chal' ? 'c:' : 'a:') + s.id;
const when = (t: number) => (t ? new Date(t).toLocaleDateString() : '–');
const OUT = { w: 'Won', l: 'Lost', a: 'Abandoned' } as const;

/** The same Stats screen as the title page, filtered to a single map, challenge or arcade game. */
export function InstStatsModal({ scope, onClose }: { scope: StatScope; onClose: () => void }) {
  const [, force] = useState(0);
  useEffect(() => gstats.on(() => force((x) => x + 1)), []);
  const key = scopeKey(scope);
  const r: InstStat | undefined = gstats.inst(key);
  let title = '', sub = '';
  if (scope.kind === 'map') { const m = getMap(scope.id); title = m.name; sub = `Map ${scope.id + 1} · ${THEMES[m.theme].name} · ${m.difficultyLabel}`; }
  else if (scope.kind === 'chal') { const c = LADDER.find((x) => x.id === scope.id); title = c?.name ?? 'Challenge'; sub = `Challenge #${(c ? LADDER.indexOf(c) : 0) + 1} · ${c?.desc ?? ''}`; }
  else { const g = ARCADE_GAMES.find((x) => x.id === scope.id); title = g?.name ?? 'Arcade'; sub = `Arcade · ${g?.desc ?? ''}`; }
  const head = (tiles: React.ReactNode) => (
    <div className="st-hero"><h2>{title}</h2><p>{sub}</p><div className="st-tiles">{tiles}</div><small className="st-legend">Stats for this {scope.kind === 'map' ? 'map' : scope.kind === 'chal' ? 'challenge' : 'game'} only</small><SecNav /></div>
  );
  const shell = (body: React.ReactNode, tiles: React.ReactNode) => (
    <div className="modal-back" onClick={onClose}>
      <div className="modal stats-modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn st-x" onClick={onClose} aria-label="Close">✕</button>
        {head(tiles)}
        <div className="st-scroll">{body}{r && <div className="st-foot"><ResetStatsBtn label={`Reset Stats for This ${scope.kind === 'map' ? 'Map' : scope.kind === 'chal' ? 'Challenge' : 'Game'}`} onConfirm={() => gstats.resetInst(key)} /></div>}</div>
      </div>
    </div>
  );
  if (!r) return shell(<p className="muted st-note" style={{ padding: 16 }}>Nothing recorded here yet. Play it once and come back.</p>, <Tile v="–" k="Plays" />);

  // ───────── arcade ─────────
  if (scope.kind === 'arcade') {
    const g = ARCADE_GAMES.find((x) => x.id === scope.id)!;
    const avg = r.plays ? r.scoreSum / r.plays : 0;
    const modeRows = g.modes.map((m) => ({ m, s: r.modes[m.id] })).filter((x) => x.s);
    const last = r.scores.slice(-20);
    const mins = r.ms / 60000;
    return shell(<>
      <Sec icon="🕹" title="Scores" sub="How your last games went">
        {last.length > 0 && <ChartCard title="Score per game" note={`last ${last.length} · best in gold`}><Columns height={80} data={last.map((x, i) => ({ label: i % 4 === 3 ? String(i + 1) : '', value: x.s, hl: x.s === r.best, tip: `${x.s} · ${g.modes.find((m) => m.id === x.m)?.name ?? x.m} · ${fmtDur(x.ms)}` }))} /></ChartCard>}
        {modeRows.length > 0 && <div className="sc-pair">
          <ChartCard title="Plays per mode"><HBars data={modeRows.map(({ m, s }) => ({ label: m.name, value: s.plays }))} /></ChartCard>
          <ChartCard title="Best score per mode"><HBars data={modeRows.map(({ m, s }) => ({ label: m.name, value: s.best }))} /></ChartCard>
        </div>}
        <div className="st-grid">
          <Row k="Games played" v={r.plays} />
          <Row k="Games abandoned" v={r.abandoned} />
          <Row k="Time in abandoned games" v={r.abMs ? fmtDur(r.abMs) : '–'} />
          <Row k="Best score" v={r.best.toLocaleString()} />
          <Row k="Average score" v={Math.round(avg).toLocaleString()} />
          <Row k="Total score" v={r.scoreSum.toLocaleString()} />
          <Row k="Time played" v={fmtDur(r.ms)} />
          <Row k="Avg game length" v={r.plays ? fmtDur(r.ms / r.plays) : '–'} />
          <Row k="Balloons popped" v={r.pops.toLocaleString()} />
          <Row k="Pops per minute" v={mins > 0.2 ? Math.round(r.pops / mins) : '–'} />
          <Row k="Best vs average" v={avg ? `${(r.best / avg).toFixed(1)}×` : '–'} />
          <Row k="First played" v={when(r.first)} />
          <Row k="Last played" v={when(r.last)} />
          <Fun k="Excuses blamed on the mouse" v={n(r.plays * 1.7)} />
          <Fun k="Thumbs tragically overworked" v={n(r.ms / 1000 * 2.3)} />
          <Fun k="'One more try' (claimed)" v={n(r.plays * 0.7)} />
          <Fun k="Skill ceiling" v={r.plays < 3 ? 'Under inspection' : r.best > avg * 2 ? 'Flukes found' : 'Consistently you'} />
        </div>
      </Sec>
      {modeRows.length > 0 && <Sec icon="🎚" title="Modes" sub="Each mode on its own">
        <div className="st-table">
          <div className="st-th"><span /><span>Plays</span><span>Best</span><span>Avg</span></div>
          {modeRows.map(({ m, s }) => <div key={m.id} className="st-tr"><span>{m.name}</span><span>{s.plays}</span><span>{s.best.toLocaleString()}</span><span>{Math.round(s.sum / s.plays).toLocaleString()}</span></div>)}
        </div>
      </Sec>}
    </>, <>
      <Tile v={r.plays} k="Plays" /><Tile v={r.best.toLocaleString()} k="Best" /><Tile v={Math.round(avg).toLocaleString()} k="Average" /><Tile v={fmtDur(r.ms)} k="Time" /><Tile v={r.pops.toLocaleString()} k="Pops" />
    </>);
  }

  // ───────── map / challenge ─────────
  const stars = scope.kind === 'chal' ? progress.get().chal.stars[scope.id] ?? 0 : 0;
  const fin = r.finished;
  const towerData = Object.entries(r.towerUse).filter(([, v]) => v > 0).map(([k, v]) => ({ label: TOWERS[k]?.name ?? k, value: v })).sort((a, b) => b.value - a.value).slice(0, 8);
  const popData = Object.entries(r.popTypes).filter(([, v]) => v > 0).map(([k, v]) => ({ label: BALLOONS[k]?.name ?? k, value: v, color: ['black', 'zebra'].includes(k) ? '#9aa4c8' : BALLOONS[k]?.color })).sort((a, b) => b.value - a.value).slice(0, 8);
  const diffs = DIFFICULTIES.filter((d) => r.byDiff[d.id]?.runs);
  const recent = r.hist.slice(-20);
  const placed = r.towers;
  return shell(<>
    <Sec icon="📈" title="Results" sub="How your runs here have gone">
      <div className="sc-pair">
        <ChartCard title="Run outcomes"><Donut center={String(r.runs)} sub="runs" data={[{ label: 'Won', value: r.wins, color: '#7be39a' }, { label: 'Lost', value: r.losses, color: '#ff7a8a' }, { label: 'Abandoned', value: r.abandoned, color: '#8d96b8' }, ...(r.runs - r.wins - r.losses - r.abandoned > 0 ? [{ label: 'Unfinished', value: r.runs - r.wins - r.losses - r.abandoned, color: '#5b6590' }] : [])]} /></ChartCard>
        {recent.length > 0 && <ChartCard title="Round reached" note={`last ${recent.length} · wins in gold`}><Columns height={80} data={recent.map((h, i) => ({ label: i % 4 === 3 ? String(i + 1) : '', value: h.r, hl: h.o === 'w', tip: `${OUT[h.o]} · round ${h.r} · ${fmtDur(h.ms)} · ${h.d}` }))} /></ChartCard>}
      </div>
      <div className="st-grid">
        <Row k={scope.kind === 'map' ? 'Runs started' : 'Attempts'} v={r.runs} />
        {scope.kind === 'map' && <Row k="Most balloons on screen at once here" v={progress.get().stats['mpeak:' + scope.id] || '–'} />}
        <Row k="Won" v={`${r.wins} · ${pct(r.wins, fin)}`} />
        <Row k="Lost" v={r.losses} />
        <Row k="Abandoned" v={r.abandoned} />
        <Row k="Time played" v={fmtDur(r.ms)} />
        <Row k="Avg run length" v={r.runs ? fmtDur(r.ms / r.runs) : '–'} />
        <Row k="Fastest win" v={r.fastestWin ? fmtDur(r.fastestWin) : '–'} />
        <Row k="Best round" v={r.bestRound || '–'} />
        <Row k="Avg round reached" v={fin ? (r.roundsSum / fin).toFixed(1) : '–'} />
        {scope.kind === 'chal' && <Row k="Stars earned" v={`${stars} / 3`} />}
        <Row k="First played" v={when(r.first)} />
        <Row k="Last played" v={when(r.last)} />
        <Fun k="Excuses invented after losses" v={n(r.losses * 2.4 + r.abandoned)} />
        <Fun k="Times 'this one is unfair'" v={n(r.losses + r.abandoned * 0.5)} />
        <Fun k="Local legend status" v={r.wins >= 5 ? 'Mayor' : r.wins ? 'Regular' : 'Tourist'} />
      </div>
    </Sec>
    {scope.kind === 'map' && diffs.length > 0 && <Sec icon="🎚" title="By difficulty" sub="This map on each difficulty">
      <div className="sc-pair">
        <ChartCard title="Runs"><HBars data={diffs.map((d) => ({ label: d.name, value: r.byDiff[d.id].runs, color: d.color }))} /></ChartCard>
        <ChartCard title="Best round"><HBars data={diffs.map((d) => ({ label: d.name, value: r.byDiff[d.id].best, color: d.color }))} /></ChartCard>
      </div>
      <div className="st-table">
        <div className="st-th"><span /><span>Runs</span><span>Won</span><span>Best</span><span>Time</span></div>
        {diffs.map((d) => { const b = r.byDiff[d.id]; return <div key={d.id} className="st-tr"><span style={{ color: d.color }} className="st-dn"><DiffIcon id={d.id} size={24} />{d.name}</span><span>{b.runs}</span><span>{b.wins}</span><span>{b.best || '–'}</span><span>{b.ms ? fmtDur(b.ms) : '–'}</span></div>; })}
      </div>
    </Sec>}
    <Sec icon="🗼" title="Build & battle" sub="What you built and what you popped here">
      <div className="sc-pair">
        {towerData.length > 0 && <ChartCard title="Towers placed"><HBars data={towerData} /></ChartCard>}
        {popData.length > 0 && <ChartCard title="Popped by balloon type"><HBars data={popData} fmt={(v) => v.toLocaleString()} /></ChartCard>}
      </div>
      <div className="st-grid">
        <Row k="Balloons popped" v={r.pops.toLocaleString()} />
        <Row k="Balloons leaked" v={r.leaks.toLocaleString()} />
        <Row k="Lives lost" v={r.livesLost.toLocaleString()} />
        <Row k="Avg lives lost per run" v={fin ? (r.livesLost / fin).toFixed(1) : '–'} />
        <Row k="Towers placed" v={placed.toLocaleString()} />
        <Row k="Avg towers per run" v={r.runs ? (placed / r.runs).toFixed(1) : '–'} />
        <Row k="Upgrades bought" v={r.upgrades.toLocaleString()} />
        <Row k="Towers sold" v={r.sells.toLocaleString()} />
        <Row k="Crates opened" v={r.crates.toLocaleString()} />
        <Row k="Favourite tower" v={towerData[0] ? `${towerData[0].label} · ${towerData[0].value}` : '–'} />
        <Fun k="Balloon families displaced" v={n(r.pops / 40)} />
        <Fun k="Money laundered through upgrades" v={`$${n(r.upgrades * 340 + placed * 220)}`} />
        <Fun k="Regret from selling a tower" v={r.sells ? `${n(r.sells * 1.3)} sighs` : 'Untested'} />
      </div>
    </Sec>
    {recent.length > 0 && <Sec icon="🧾" title="Recent runs" sub="Newest first">
      <div className="st-table">
        <div className="st-th"><span>When</span><span>Result</span><span>Round</span><span>Time</span><span>Level</span></div>
        {[...recent].reverse().slice(0, 10).map((h, i) => <div key={i} className="st-tr"><span>{when(h.t)}</span><span style={{ color: h.o === 'w' ? '#7be39a' : h.o === 'l' ? '#ff7a8a' : '#8d96b8' }}>{OUT[h.o]}</span><span>{h.r}</span><span>{fmtDur(h.ms)}</span><span>{DIFFICULTIES.find((d) => d.id === h.d)?.name ?? h.d}</span></div>)}
      </div>
    </Sec>}
  </>, <>
    <Tile v={r.runs} k="Runs" /><Tile v={pct(r.wins, fin)} k="Win rate" /><Tile v={fmtDur(r.ms)} k="Time" /><Tile v={r.bestRound || '–'} k="Best round" /><Tile v={r.pops.toLocaleString()} k="Pops" />
  </>);
}
