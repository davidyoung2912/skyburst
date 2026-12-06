import React, { useMemo, useState } from 'react';
import { TOWER_LIST, computeStats, MAX_TIER, SECOND_PATH_MAX } from '../game/towers';
type TowerDef = (typeof TOWER_LIST)[number];
import { BALLOON_LIST } from '../game/balloons';
import { FEATURE_INFO, getMap } from '../game/maps';
import { tierOf } from '../game/mapscore';
import { BASICS, MAP_BASICS, POWER_GUIDE, STRATEGY } from './guideData';
import { FAQ, GLOSSARY, MISTAKES, NUMBERS, OPENINGS } from './guideExtra';
import { progress } from './progress';

export const fmt = (n: number) => (n >= 100 ? Math.round(n).toString() : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.?0+$/, (m) => (m.includes('.') ? '' : m));
export const dpsOf = (def: TowerDef, tiers: number[]) => { const s = computeStats(def, tiers); return s.dmg > 0 && s.rate > 0 ? (s.dmg * s.count * Math.max(1, Math.min(s.pierce, 3))) / s.rate : 0; };

/** Numbers computed from the real game stats: base and the best 4-2-0 crosspath. */
export function TowerStats({ def }: { def: TowerDef }) {
  const base = computeStats(def, [0, 0, 0]);
  let bestD = 0, bestT = [0, 0, 0], bestRange = base.range;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) {
    const t = [0, 0, 0]; t[a] = MAX_TIER; t[b] = SECOND_PATH_MAX;
    const d = dpsOf(def, t); if (d > bestD) { bestD = d; bestT = t; bestRange = computeStats(def, t).range; }
  }
  const d0 = dpsOf(def, [0, 0, 0]);
  const row = (k: string, v: string) => <div key={k}><span>{k}</span><b>{v}</b></div>;
  return (
    <div className="stat-card" aria-label={def.name + ' statistics'}>
      {row('Range', `${Math.round(base.range)}`)}
      {row('Damage', base.dmg > 0 ? fmt(base.dmg * base.count) : '—')}
      {row('Shots/s', base.rate > 0 ? fmt(1 / base.rate) : '—')}
      {row('Pierce', base.dmg > 0 ? `${base.pierce}` : '—')}
      {row('Est. DPS', d0 > 0 ? fmt(d0) : '—')}
      {bestD > 0 && <p className="stat-note">Best 4-2-0 mix ({bestT.join('-')}): about {fmt(bestD)} DPS at range {Math.round(bestRange)}. DPS assumes up to 3 balloons per hit and is a rough comparison, not a promise.</p>}
    </div>
  );
}

/** Build notes generated from each map's measured analysis. */
export function MapNotes() {
  const [i, setI] = useState(0);
  const m = useMemo(() => getMap(i), [i]);
  const a = m.analysis;
  const lines: string[] = [];
  if (a) {
    lines.push(`Track length about ${Math.round(a.len)} px; the best single tower position covers ${Math.round(a.bestShare * 100)}% of it.`);
    lines.push(a.clusters <= 1 ? 'There is one main cluster of strong positions, so you must build there and protect it.' : `There are ${a.clusters} separate clusters of strong positions. Spread your first towers across them.`);
    lines.push(`${Math.round(a.openPct * 100)}% of the ground can be built on${a.openPct < 0.45 ? ', so space is tight: prefer long-range towers.' : '.'}`);
  }
  lines.push(`${m.entries.length > 1 ? `${m.entries.length} entrances: watch each lane.` : 'One entrance.'}`);
  const tierOpen = ['Start with 2 cheap towers near the best spot, then add a second damage type.', 'Open with a camo-capable tower early and keep $200 spare for lead.', 'Get a Strong-targeting tower and a slow before round 10.', 'Every position matters. Sell nothing early and upgrade one path hard.'][tierOf(i)];
  return (
    <div className="guide-sec" id="g-mapnotes">
      <h4>Map-by-map build notes <small>50 maps</small></h4>
      <label className="map-pick">Map {i + 1}
        <input type="range" min={0} max={49} value={i} onChange={(e) => { setI(+e.target.value); progress.max('mapNotes', 1); }} aria-label="Choose a map" />
      </label>
      <p><b>{m.name}</b> <span className="muted">{m.difficultyLabel}</span></p>
      {m.setPiece && <p><b>Shape: {m.setPiece.name}.</b> {m.setPiece.tip}</p>}
      {m.features.length > 0 && <p><b>Features:</b> {m.features.map((f) => FEATURE_INFO[f].name).join(', ')}.</p>}
      <ul>{lines.map((l) => <li key={l}>{l}</li>)}<li><b>Opening:</b> {tierOpen}</li></ul>
    </div>
  );
}

interface Hit { id: string; label: string; kind: string; text: string }
function buildIndex(): Hit[] {
  const h: Hit[] = [];
  for (const [list, kind] of [[BASICS, 'Basics'], [POWER_GUIDE, 'Power-ups'], [MAP_BASICS, 'Maps'], [STRATEGY, 'Strategy']] as const) for (const s of list) h.push({ id: 'g-' + s.id, label: s.title, kind, text: [s.title, s.lead, ...(s.points || []), s.tip || ''].join(' ') });
  for (const g of GLOSSARY) h.push({ id: 'g-glossary', label: g.term, kind: 'Glossary', text: g.term + ' ' + g.def });
  for (const f of FAQ) h.push({ id: 'g-faq', label: f.q, kind: 'FAQ', text: f.q + ' ' + f.a });
  for (const f of MISTAKES) h.push({ id: 'g-mistakes', label: f.title, kind: 'Mistakes', text: JSON.stringify(f) });
  h.push({ id: 'g-numbers', label: 'The numbers', kind: 'Numbers', text: JSON.stringify(NUMBERS) });
  h.push({ id: 'g-openings', label: 'Openings by difficulty', kind: 'Openings', text: JSON.stringify(OPENINGS) });
  for (const b of BALLOON_LIST) h.push({ id: 'g-b-' + b.id, label: b.name, kind: 'Balloon', text: b.name + ' ' + (b.desc || '') });
  for (const t of TOWER_LIST) h.push({ id: 'g-t-' + t.id, label: t.name, kind: 'Tower', text: t.name + ' ' + t.desc + ' ' + t.paths.map((p) => p.name + ' ' + p.ups.map((u) => u.name).join(' ')).join(' ') });
  return h;
}

/** Search across the whole guide, with tap-to-jump results. */
export function GuideSearch() {
  const [q, setQ] = useState('');
  const idx = useMemo(buildIndex, []);
  const query = q.trim().toLowerCase();
  const hits = useMemo(() => query.length < 2 ? [] : idx.filter((x) => x.text.toLowerCase().includes(query)).sort((a, b) => Number(b.label.toLowerCase().includes(query)) - Number(a.label.toLowerCase().includes(query))).slice(0, 12), [query, idx]);
  const go = (id: string) => { document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); progress.max('guideSearch', 1); };
  return (
    <div className="guide-search">
      <input className="gl-search" type="search" placeholder="Search the whole guide…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the guide" />
      {query.length >= 2 && (hits.length ? <ul className="gs-hits">{hits.map((x) => <li key={x.id + x.label}><button className="btn btn-ghost" onClick={() => go(x.id)}><b>{x.label}</b> <small>{x.kind}</small></button></li>)}</ul> : <p className="muted">No matches. Try a shorter word.</p>)}
    </div>
  );
}
