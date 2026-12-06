import React, { useEffect, useRef, useState } from 'react';
import { COMPARE, ERAS, GAMES } from './historyData';
import { GAME_REFS } from './gameRefs';
import { GameThumb } from './GameThumb';
import type { Kind } from './gameRefs';

/** The ideas of the genre as a shelf that fills up as the slider moves forward. */
const SHELF: [number, Kind, string, string][] = [
  [1978, 'invaders', '#9be85a', 'Waves advance on you'],
  [1980, 'missiles', '#ff7a5a', 'Protect cities with limited ammo'],
  [1990, 'walls', '#ffd23a', 'Build defences that fire on their own'],
  [2002, 'spots', '#7bffb0', 'Map editors let fans build waves'],
  [2007, 'maze', '#6ae0ff', 'Towers become the maze'],
  [2009, 'lanes', '#9be85a', 'Lanes and a deck of defenders'],
  [2011, 'crystal', '#c08aff', 'Heroes and action hybrids'],
  [2019, 'coop', '#ff9ad0', 'Co-op and collectible characters'],
  [2020, 'merge', '#c08aff', 'Merging and head-to-head play'],
];
const yearOf = (s: string) => { const m = s.match(/(19|20)\d\d/); return m ? +m[0] : 0; };

export function Scrubber() {
  const [year, setYear] = useState(1978);
  const [run, setRun] = useState(false);
  const t = useRef(0);
  useEffect(() => {
    if (!run) return;
    t.current = window.setInterval(() => setYear((y) => { if (y >= 2026) { setRun(false); return 2026; } return y + 1; }), 450);
    return () => window.clearInterval(t.current);
  }, [run]);
  const rows: string[][] = [];
  for (const e of ERAS) for (const r of e.rows) if (yearOf(r[0]) === year) rows.push(r);
  const lit = SHELF.filter((s) => s[0] <= year);
  const last = lit[lit.length - 1];
  return (
    <div className="guide-sec scrub">
      <h4>Scrub through time <small>Drag the year and watch the ideas arrive</small></h4>
      <div className="scrub-row">
        <button className="btn btn-ghost" onClick={() => { if (year >= 2026) setYear(1978); setRun(!run); }} aria-label={run ? 'Pause' : 'Play'}>{run ? '❚❚' : '▶'}</button>
        <input type="range" min={1978} max={2026} value={year} onChange={(e) => { setRun(false); setYear(+e.target.value); }} aria-label="Year" />
        <b className="scrub-year">{year}</b>
      </div>
      <div className="shelf">
        {SHELF.map((s) => <span key={s[1]} className={'shelf-it' + (s[0] <= year ? ' on' : '')}><GameThumb kind={s[1]} color={s[2]} label={s[3]} /><small>{s[0]}</small></span>)}
      </div>
      <p className="muted">{last ? `${lit.length} of ${SHELF.length} big ideas so far. Latest: ${last[3]}.` : 'Before 1978 there was no idea of defending against waves.'}</p>
      {rows.length ? <ul>{rows.map((r, i) => <li key={i}><b>{r[1]}</b>{r[2] ? ` (${r[2]})` : ''}: {r[r.length - 1]}</li>)}</ul> : <p className="muted">Nothing new on the timeline for {year}.</p>}
    </div>
  );
}

export const BRANCHES: Record<string, { ideas: string[]; games: string[]; q: string }> = {
  'DotA → MOBA': { ideas: ['One hero per player', 'AI waves marching down lanes', 'Open map code that others built on'], games: [], q: 'Defense of the Ancients' },
  'Fixed path': { ideas: ['Enemy colours show health and layers', 'Upgrade paths on every tower', 'Heroes and spells on top'], games: ['Bloons TD 6', 'Kingdom Rush series'], q: 'Bloons' },
  'Mazing': { ideas: ['Towers are the walls of the maze', 'Elemental combinations', 'Gems merged into stronger gems'], games: ['GemCraft', 'Element TD 2', 'Defense Grid: The Awakening'], q: 'Desktop Tower Defense' },
  'Lanes and card-like loadouts': { ideas: ['Straight lanes instead of a winding path', 'A chosen deck of defenders', 'Humour as a selling point'], games: ['Plants vs. Zombies series'], q: 'Plants vs. Zombies' },
  'Action hybrids': { ideas: ['You fight on the battlefield', 'Traps instead of towers', 'Co-op and loot'], games: ['Dungeon Defenders', 'Orcs Must Die! series'], q: 'Orcs Must Die' },
  'Competitive and PvP': { ideas: ['Head-to-head matches', 'Send units at your rival', 'Merge units on a board'], games: ['Legion TD 2', 'Rush Royale'], q: 'Legion' },
  'Collectible characters': { ideas: ['Every defender is a named character', 'Collecting is the progression', 'Long story alongside the waves'], games: ['Arknights', 'All Star Tower Defense', 'Tower Defense Simulator (Roblox)'], q: 'Arknights' },
  'Roguelite runs': { ideas: ['Every run is randomised', 'Towers and upgrades are drafted', 'No plan is ever solved'], games: ['Thronefall'], q: 'Rogue' },
};

export function BranchPanel({ name, onTimeline }: { name: string; onTimeline: (q: string) => void }) {
  const b = BRANCHES[name]; if (!b) return null;
  return (
    <div className="branch-panel">
      <h4>{name}</h4>
      <ul>{b.ideas.map((x) => <li key={x}>{x}</li>)}</ul>
      {b.games.length > 0 && <div className="branch-games">{b.games.map((g) => GAME_REFS[g] ? <a key={g} href={GAME_REFS[g].links[0][1]} target="_blank" rel="noopener noreferrer"><GameThumb kind={GAME_REFS[g].kind} color={GAME_REFS[g].color} label={g} /><small>{g.replace(' series', '')}</small></a> : null)}</div>}
      <button className="btn btn-ghost" onClick={() => onTimeline(b.q)}>Show in timeline</button>
    </div>
  );
}

/** Pick any two of the top ten and read them side by side. */
export function Compare() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  const ra = COMPARE.rows[a], rb = COMPARE.rows[b];
  const ga = GAMES.find((g) => g.name === ra[0]), gb = GAMES.find((g) => g.name === rb[0]);
  const labels = [['Studio and home', 1], ['First release', 2], ['Platforms today', 3], ['Business model', 4], ['Signature idea', 5], ['Scale', 6]] as const;
  const Pick = ({ v, set }: { v: number; set: (n: number) => void }) => <select value={v} onChange={(e) => set(+e.target.value)} aria-label="Choose a game">{COMPARE.rows.map((r, i) => <option key={r[0]} value={i}>{r[0]}</option>)}</select>;
  return (
    <div className="guide-sec cmp">
      <h4>Compare two games <small>Pick any two</small></h4>
      <div className="cmp-pick"><Pick v={a} set={setA} /><span>vs</span><Pick v={b} set={setB} /></div>
      <div className="cmp-grid">
        <b>{ra[0]}</b><b>{rb[0]}</b>
        {labels.map(([l, i]) => <React.Fragment key={l}><small className="cmp-l">{l}</small><small className="cmp-l">{l}</small><span>{ra[i]}</span><span>{rb[i]}</span></React.Fragment>)}
        <small className="cmp-l">What Skyburst borrowed</small><small className="cmp-l">What Skyburst borrowed</small>
        <span>{ga?.skyburst ?? ''}</span><span>{gb?.skyburst ?? ''}</span>
      </div>
    </div>
  );
}

/** Where the "In Skyburst" note on a game's card lets you try the idea. */
export const TRY: Record<string, [string, string]> = {
  'Bloons TD 6': ['maps', 'Play a map'], 'Arknights': ['almanac', 'Browse heroes and towers'], 'Kingdom Rush series': ['maps', 'Play a map'],
  'Plants vs. Zombies series': ['arcade', 'Try an arcade game'], 'Rush Royale': ['arcade', 'Try an arcade game'], 'Tower Defense Simulator (Roblox)': ['maps', 'Play a map'],
  'Anime Vanguards (Roblox)': ['almanac', 'Browse heroes and towers'], 'Orcs Must Die! series': ['almanac', 'Browse traps and towers'], 'Thronefall': ['maps', 'Play a map'], 'Legion TD 2': ['arcade', 'Try an arcade game'],
};
export function TryIt({ name, onGo }: { name: string; onGo?: (d: string) => void }) {
  const t = TRY[name] ?? ['maps', 'Play a map'];
  if (!onGo) return null;
  return <button className="btn btn-play try-it" onClick={() => onGo(t[0])}>Try it: {t[1]}</button>;
}

/** Five questions, then the game ancestor your style matches. */
const AQ: { q: string; o: [string, string][] }[] = [
  { q: 'What do you enjoy most?', o: [['Planning the perfect layout', 'maze'], ['Reacting to surprises', 'action'], ['Collecting and upgrading', 'collect'], ['Beating a friend', 'pvp']] },
  { q: 'Pick a map style.', o: [['One long winding road', 'path'], ['An open field I can shape', 'maze'], ['Straight lanes', 'lane'], ['A castle with enemies on every side', 'castle']] },
  { q: 'Your ideal session length?', o: [['A quick five minutes', 'lane'], ['An hour of tinkering', 'maze'], ['Daily check-ins for months', 'collect'], ['One intense match', 'pvp']] },
  { q: 'Which sounds best?', o: [['Defend the old way, build and repair', 'castle'], ['Fan-made maps nobody planned', 'maze'], ['Stand on the battlefield myself', 'action'], ['Simple rules, perfect balance', 'path']] },
  { q: 'What wins a wave?', o: [['The right counter for each enemy', 'path'], ['A big combo of elements', 'maze'], ['The right hero in the right place', 'action'], ['Out-sending my rival', 'pvp']] },
];
const AR: Record<string, [string, string, string]> = {
  path: ['Fixed-path purist', 'You like a clear road and clever upgrades. Bloons TD and Kingdom Rush are your kind of game.', 'Bloons TD 6'],
  maze: ['Mod-era mazer', 'You love shaping the field. Desktop Tower Defense, Element TD and GemCraft are in your blood.', 'Element TD 2'],
  lane: ['Lane tactician', 'Quick, readable lanes and smart loadouts. Plants vs. Zombies speaks your language.', 'Plants vs. Zombies series'],
  action: ['Hero-action brawler', 'You want to be on the battlefield. Dungeon Defenders and Orcs Must Die! are your style.', 'Orcs Must Die! series'],
  collect: ['Collector', 'You love building a roster over time. Arknights and the Roblox anime games are your lane.', 'Arknights'],
  pvp: ['Head-to-head rival', 'You want someone to beat. Legion TD and Rush Royale were made for you.', 'Legion TD 2'],
  castle: ['Rampart builder', 'You like to defend one place and repair it between waves, the way the genre started and Thronefall plays today.', 'Thronefall'],
};
export function AncestorQuiz() {
  const [i, setI] = useState(0);
  const [score, setScore] = useState<Record<string, number>>({});
  const done = i >= AQ.length;
  const best = done ? Object.entries(score).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'path' : '';
  const res = done ? AR[best] : null;
  return (
    <div className="guide-sec">
      <h4>Which genre ancestor are you? <small>5 questions</small></h4>
      {!done ? (
        <>
          <p><b>{i + 1}/{AQ.length}.</b> {AQ[i].q}</p>
          <div className="aq-opts">{AQ[i].o.map(([t, k]) => <button key={t} className="btn btn-ghost" onClick={() => { setScore((s) => ({ ...s, [k]: (s[k] ?? 0) + 1 })); setI(i + 1); }}>{t}</button>)}</div>
        </>
      ) : res && (
        <>
          <p><b>{res[0]}.</b> {res[1]}</p>
          {GAME_REFS[res[2]] && <p><a href={GAME_REFS[res[2]].links[0][1]} target="_blank" rel="noopener noreferrer">Read about {res[2].replace(' series', '')}</a></p>}
          <button className="btn btn-ghost" onClick={() => { setI(0); setScore({}); }}>Try again</button>
        </>
      )}
    </div>
  );
}

export const HIST_FACTS = [
  'Rampart (1990) was built around a trackball and three phases: place cannons, survive a naval bombardment, then patch your walls with Tetris-like pieces.',
  'Desktop Tower Defense was so popular that its creator, Paul Preece, quit his programming job.',
  'Korean publisher COM2US was granted the "Tower Defense" trademark in the US in 2008, which is one reason so many games shortened it to "TD".',
  'Kingdom Rush came from three friends in Montevideo who believed a flop would close their studio.',
  'Plants vs. Zombies was nearly called "Weedlings" until designer George Fan drew a zombie.',
  'Bloons TD 3 added the M.O.A.B., the series\' first boss balloon.',
  'Ninja Kiwi began life as Kaiparasoft Ltd in Auckland, founded by brothers Chris and Stephen Harris.',
  'Warcraft III: The Frozen Throne hides a tower-defense scenario inside an official campaign, a nod from Blizzard to the mod scene.',
  'Thronefall was made by two people, Paul Schnepf and Jonas Tyroller.',
  'Flash Element TD got about 2 million plays in its first two days.',
  'StarCraft: Brood War fan maps called Turret Defense (May 2000) and Sunken Defense (November 2001) were among the earliest tower defense games.',
  'Final Fantasy VII (1997) hid an early tower-defense-style minigame, Fort Condor.',
  'Desktop Tower Defense came from Paul Preece noticing in 2006 that no game let you build a maze out of towers.',
  'Master of Defense, released in November 2005, is often named as the first stand-alone tower defense game on PC.',
  'Dungeon Defenders (October 2010) brought the genre to a third-person view and sold over 250,000 copies in its first two weeks.',
  'Element TD and Gem Tower Defense both began in February 2006 as Warcraft III custom maps.',
];
