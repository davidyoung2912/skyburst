import React, { useMemo, useState } from 'react';
import { BALLOON_LIST } from '../game/balloons';
import { CATEGORIES, TOWER_LIST, MAX_TIER, SECOND_PATH_MAX, canUpgrade, computeStats, upAt } from '../game/towers';
import { DIFFICULTIES } from '../game/maps';
import { towerIntel } from '../game/intel';
import { Counters, Traits } from './IntelPanel';
import { dpsOf, fmt } from './GuideTools';
import type { DmgType } from '../game/types';

type TD = (typeof TOWER_LIST)[number];

const load = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const save = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };

/** The price the game charges: base price scaled by difficulty, rounded to 5. */
const price = (n: number, mul: number) => Math.round((n * mul) / 5) * 5;

// ---------------------------------------------------------------- Your first game

const FIRST: [string, string][] = [
  ['Pick Classic on Easy', 'Classic is the pure game. Easy gives you 30 rounds, 200 lives and cheaper towers, which is the right size for learning.'],
  ['Find the best corner', 'Look for a U-turn or a place where two stretches of road run side by side. One tower there covers far more track.'],
  ['Place your first tower', 'Open the build drawer (tap the edge tab or press B), pick a cheap damage tower and drag it beside the track. Green range means you can build.'],
  ['Press Play', 'The game waits for you between rounds. Press Play (or Space) to release the wave, and Space again to speed up.'],
  ['Spend your cash after round 1', 'Tap your tower to open its upgrade panel, or add a second tower. Early spending pays for itself many times over.'],
  ['Tap a balloon to read it', 'The panel shows health, immunities and the best counter units. If a tower does nothing, this is where you find out why.'],
  ['Add a second damage type', 'Lead and other armoured balloons ignore some damage. Mix sharp with explosive, magic or energy before the first mini-boss on round 10.'],
  ['Build one income tower', 'Support towers include banks that pay out every round. The earlier they go down, the more they return.'],
  ['Try the Optimize button', 'Not sure what to buy? The Optimize button in the build drawer picks the best next purchase for the balloons on screen.'],
  ['Read your bad rounds', 'After a leak the Run Coach explains what went wrong. Fixing exactly that one thing is how every run improves.'],
];

export function FirstGame() {
  const [done, setDone] = useState<string[]>(() => load('sky_firstgame'));
  const toggle = (t: string) => setDone((d) => { const n = d.includes(t) ? d.filter((x) => x !== t) : [...d, t]; save('sky_firstgame', n); return n; });
  const pct = Math.round((done.length / FIRST.length) * 100);
  return (
    <div className="nu-card">
      <div className="nu-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress"><b style={{ width: pct + '%' }} /></div>
      <p className="muted">{done.length === FIRST.length ? 'All done. You are ready for the harder difficulties.' : `${done.length} of ${FIRST.length} steps ticked. Tick them as you go; they are saved on this device.`}</p>
      {FIRST.map(([t, d], i) => (
        <label key={t} className={'nu-step' + (done.includes(t) ? ' on' : '')}>
          <input type="checkbox" checked={done.includes(t)} onChange={() => toggle(t)} />
          <span><b>{i + 1}. {t}</b><small>{d}</small></span>
        </label>
      ))}
      {done.length > 0 && <button className="chip" onClick={() => { setDone([]); save('sky_firstgame', []); }}>Reset checklist</button>}
    </div>
  );
}

// ---------------------------------------------------------------- Playstyle finder

const QUIZ: { q: string; opts: [string, string][] }[] = [
  { q: 'How do you like a game to feel?', opts: [['relaxed', 'Relaxed: let me experiment'], ['steady', 'A steady challenge'], ['tight', 'Tight and unforgiving']] },
  { q: 'How long is a session?', opts: [['quick', 'A few minutes'], ['short', 'Half an hour or so'], ['normal', 'A whole evening']] },
  { q: 'What do you most want to watch happen?', opts: [['siege', 'Big explosions'], ['arcane', 'Frost, fire and lightning'], ['tech', 'Lasers and satellites'], ['support', 'A clever economy and buffs'], ['traps', 'Balloons stuck on the track'], ['ranged', 'Clean, precise sniping']] },
  { q: 'What kind of game do you want?', opts: [['classic', 'Just the pure game'], ['mission', 'Goals to chase'], ['roguelite', 'Surprises and drafting']] },
];

export function PlaystyleFinder() {
  const [a, setA] = useState<string[]>([]);
  const step = a.length;
  const done = step >= QUIZ.length;
  const res = useMemo(() => {
    if (!done) return null;
    const diff = a[0] === 'relaxed' ? 'easy' : a[0] === 'steady' ? 'medium' : 'hard';
    const d = DIFFICULTIES.find((x) => x.id === diff)!;
    const cat = CATEGORIES.find((c) => c.id === a[2])!;
    const first = TOWER_LIST.filter((t) => t.cat === cat.id).sort((x, y) => x.cost - y.cost)[0];
    const len = { quick: 'Quick', short: 'Short', normal: 'Normal' }[a[1] as 'quick'];
    return { d, cat, first, len, mode: a[3] };
  }, [done, a]);
  return (
    <div className="nu-card">
      {!done ? (
        <>
          <p className="muted">Question {step + 1} of {QUIZ.length}</p>
          <h4>{QUIZ[step].q}</h4>
          <div className="nu-opts">{QUIZ[step].opts.map(([k, l]) => <button key={k} className="chip" onClick={() => setA([...a, k])}>{l}</button>)}</div>
        </>
      ) : res && (
        <>
          <h4>Your starting setup</h4>
          <ul className="nu-res">
            <li><b>Difficulty:</b> {res.d.name} ({res.d.rounds} rounds, {res.d.lives} lives). Step up once you win.</li>
            <li><b>Map length:</b> {res.len}. {res.len === 'Quick' ? 'A full run in a few minutes.' : res.len === 'Short' ? 'A shorter run with fewer rounds.' : 'The full set of rounds.'}</li>
            <li><b>First tower to try:</b> {res.first.name} from the {res.cat.name} tab. {res.cat.blurb}.</li>
            <li><b>Mode:</b> {res.mode === 'classic' ? 'Classic, available from the start.' : res.mode === 'mission' ? 'Mission. It unlocks once you have won on a map, so start in Classic.' : 'Roguelite. It unlocks after you earn three medals, so start in Classic.'}</li>
          </ul>
          <p className="guide-tip"><b>Tip</b> Whatever you pick, add a second damage type early. Single-type defences stall when immune balloons arrive.</p>
          <button className="chip" onClick={() => setA([])}>Start again</button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Problem solver

interface Problem { id: string; label: string; why: string; fix: string[]; counter?: string[]; note?: string }

const camoId = () => BALLOON_LIST.find((b) => b.camo && !b.hidden && !b.blimp)?.id;

const problems = (): Problem[] => [
  { id: 'camo', label: 'Camo balloons slip past', why: 'Camo balloons cannot be targeted without detection, so towers simply watch them walk by.', fix: ['Add a Support tower that grants camo detection, or a tower that detects it itself. Tap a camo balloon to see which towers can.', 'One detector placed at a power spot lets every tower near it shoot camo.', 'Plan for detection before camo arrives. A wave full of undetected camo balloons is a fast way to lose lives.'], counter: camoId() ? [camoId()!] : [] },
  { id: 'lead', label: 'Lead balloons will not pop', why: 'Lead is immune to sharp damage. Darts, pellets and arrows bounce straight off it.', fix: ['Add explosive, magic or energy damage.', 'Mix damage types in every defence, so no single immunity can stop you.'], counter: ['lead'] },
  { id: 'fast', label: 'Fast balloons leak', why: 'A fast balloon spends less time inside each tower\'s range, so your damage per second is not enough on its own.', fix: ['Slows (ice, glue, frost) buy every other tower more time.', 'Put towers where the road is long within range, such as a hairpin or coil.', 'Fast-attacking towers with wide range suit speedsters best.'], counter: ['speedster'] },
  { id: 'swarm', label: 'Swarms of tiny balloons', why: 'Splitters and jellies release many balloons at once, and single-target towers cannot keep up.', fix: ['Splash and pierce towers pop whole clumps in one shot.', 'Place them where balloons bunch up, at corners and just after a slow.'], counter: ['splitter'] },
  { id: 'blimp', label: 'A blimp is about to arrive', why: 'Blimps have large health pools and carry more balloons inside. They need real firepower, and they pay out many balloons when they pop.', fix: ['Set your strongest towers to Strong targeting so they stop wasting shots on escorts.', 'Stack your top damage path near the track entrance, so the blimp is under fire for longer.', 'Keep the free Freeze ability for a blimp that gets close to the exit.'], counter: ['blimp'] },
  { id: 'offline', label: 'My towers keep going offline', why: 'Bombers, sappers, raiders and several mini-boss balloons can disable towers for a few seconds.', fix: ['A Shield Pylon or Ward near your towers blocks the effect.', 'Pop disablers early, at long range, before they reach your cluster.', 'Veteran towers shrug off disables, so keep long-lived towers alive.'], counter: ['bomber'] },
  { id: 'cash', label: 'I am always short of cash', why: 'Your income comes from pops and round bonuses. A weak early defence pops less, so it earns less.', fix: ['Spend nearly everything early. A tower bought in round 3 pays for itself many times.', 'Build an income tower early. The same tower bought late returns far less.', 'Selling returns 70%, so move a tower that is not working rather than keeping it.'] },
  { id: 'end', label: 'Everything leaks at the very end', why: 'Late rounds scale faster than a defence made of base towers. Damage needs to grow with the waves.', fix: ['Push one path to tier 4 on your best towers rather than spreading upgrades thin.', 'Add a second cluster at another power spot so a leak at one has a second line behind it.', 'Read the Run Coach advice after a leak. It points at what went wrong, so you can fix that one thing.'] },
  { id: 'where', label: 'I do not know where to build', why: 'Where a tower stands decides how much track it covers. Position beats price.', fix: ['Open the Maps tab of the Encyclopedia for the power spots of every map.', 'Look for U-turns, coils and places where road meets road.', 'The glowing range circle shows what a tower can reach before you place it.'] },
];

export function ProblemSolver() {
  const list = useMemo(problems, []);
  const [sel, setSel] = useState(list[0].id);
  const p = list.find((x) => x.id === sel)!;
  return (
    <div className="nu-card">
      <p className="muted">Pick what is going wrong.</p>
      <div className="nu-opts">{list.map((x) => <button key={x.id} className={'chip' + (x.id === sel ? ' on' : '')} onClick={() => setSel(x.id)}>{x.label}</button>)}</div>
      <div className="guide-sec" style={{ marginTop: 10 }}>
        <h4>{p.label}</h4>
        <p><b>Why it happens.</b> {p.why}</p>
        <ul>{p.fix.map((f) => <li key={f}>{f}</li>)}</ul>
        {p.counter?.map((id) => <Counters key={id} id={id} />)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Tower builder

export function TowerBuilder() {
  const [id, setId] = useState(TOWER_LIST[0].id);
  const [di, setDi] = useState(1);
  const [tiers, setTiers] = useState([0, 0, 0]);
  const def = TOWER_LIST.find((t) => t.id === id)!;
  const mul = DIFFICULTIES[di].costMul;
  const st = computeStats(def, tiers);
  const spent = price(def.cost, mul) + tiers.reduce((sum, t, p) => { let s = 0; for (let k = 0; k < t; k++) s += price(upAt(def, p, k)!.cost, mul); return sum + s; }, 0);
  const dps = dpsOf(def, tiers);
  const bump = (p: number, d: number) => setTiers((t) => {
    const n = t.slice();
    if (d > 0) { if (!canUpgrade(t, p).ok) return t; n[p]++; } else if (n[p] > 0) n[p]--;
    return n;
  });
  const it = towerIntel(def, tiers);
  return (
    <div className="nu-card">
      <div className="nu-row">
        <select value={id} onChange={(e) => { setId(e.target.value); setTiers([0, 0, 0]); }} aria-label="Choose a tower">
          {CATEGORIES.map((c) => <optgroup key={c.id} label={c.name}>{TOWER_LIST.filter((t) => t.cat === c.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}
        </select>
        <div className="nu-opts">{DIFFICULTIES.map((d, i) => <button key={d.id} className={'chip' + (i === di ? ' on' : '')} onClick={() => setDi(i)}>{d.name}</button>)}</div>
      </div>
      {[0, 1, 2].map((p) => {
        const cur = tiers[p], nxt = cur < MAX_TIER + 1 ? upAt(def, p, cur) : undefined;
        return (
          <div key={p} className="nu-path">
            <b>{def.paths[p].name}</b>
            <span className="nu-tiers">{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= cur ? 'on' : ''} />)}</span>
            <small>{cur === 0 ? 'Not started' : cur > MAX_TIER ? 'Legend reached' : def.paths[p].ups[cur - 1].name}</small>
            <button className="chip" onClick={() => bump(p, -1)} disabled={cur === 0} aria-label={`Lower ${def.paths[p].name}`}>−</button>
            <button className="chip" onClick={() => bump(p, 1)} disabled={!canUpgrade(tiers, p).ok || !nxt} aria-label={`Raise ${def.paths[p].name}`} title={canUpgrade(tiers, p).reason}>+{nxt ? ` ${price(nxt.cost, mul)}` : ''}</button>
          </div>
        );
      })}
      <div className="stat-card" aria-label="Build totals">
        <div><span>Spent</span><b>{spent}</b></div>
        <div><span>Sell value</span><b>{Math.round(spent * 0.7)}</b></div>
        <div><span>Range</span><b>{Math.round(st.range)}</b></div>
        <div><span>Est. DPS</span><b>{dps > 0 ? fmt(dps) : '—'}</b></div>
        <div><span>DPS per 100 spent</span><b>{dps > 0 ? fmt((dps / spent) * 100) : '—'}</b></div>
      </div>
      <p className="muted">Rule: one path to tier 4, one other path to tier 2. A tier 4 path can take one Legend upgrade (the fifth pip). Prices use the {DIFFICULTIES[di].name} cost scale.</p>
      <Traits s={it.strengths} w={it.weaknesses} />
    </div>
  );
}

// ---------------------------------------------------------------- Tower compare (Encyclopedia)

const bestMix = (def: TD) => {
  let best = { d: 0, t: [0, 0, 0], range: computeStats(def, [0, 0, 0]).range };
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) {
    const t = [0, 0, 0]; t[a] = MAX_TIER; t[b] = SECOND_PATH_MAX;
    const d = dpsOf(def, t); if (d > best.d) best = { d, t, range: computeStats(def, t).range };
  }
  return best;
};

export function TowerCompare() {
  const [a, setA] = useState(TOWER_LIST[0].id);
  const [b, setB] = useState(TOWER_LIST[Math.min(5, TOWER_LIST.length - 1)].id);
  const da = TOWER_LIST.find((t) => t.id === a)!, db = TOWER_LIST.find((t) => t.id === b)!;
  const rows = (() => {
    const f = (d: TD) => { const s = computeStats(d, [0, 0, 0]); const m = bestMix(d); const dps = dpsOf(d, [0, 0, 0]); return { cost: d.cost, range: s.range, dps, dpc: dps > 0 ? (dps / d.cost) * 100 : 0, top: m.d, topRange: m.range }; };
    const x = f(da), y = f(db);
    return [
      ['Base price', x.cost, y.cost, true], ['Range', x.range, y.range, false], ['Est. DPS, no upgrades', x.dps, y.dps, false],
      ['DPS per 100 coins', x.dpc, y.dpc, false], ['Est. DPS, best 4-2-0 build', x.top, y.top, false], ['Range, best 4-2-0 build', x.topRange, y.topRange, false],
    ] as [string, number, number, boolean][];
  })();
  const sel = (v: string, on: (s: string) => void, l: string) => (
    <select value={v} onChange={(e) => on(e.target.value)} aria-label={l}>
      {CATEGORIES.map((c) => <optgroup key={c.id} label={c.name}>{TOWER_LIST.filter((t) => t.cat === c.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}
    </select>
  );
  return (
    <div className="nu-card">
      <h4>Compare two towers</h4>
      <div className="nu-row">{sel(a, setA, 'First tower')}<span>vs</span>{sel(b, setB, 'Second tower')}</div>
      <table className="nu-tbl">
        <thead><tr><th /><th>{da.name}</th><th>{db.name}</th></tr></thead>
        <tbody>{rows.map(([k, x, y, low]) => {
          const win = x === y || (x === 0 && y === 0) ? 0 : (x > y) !== low ? 1 : 2;
          const show = (n: number) => (n > 0 ? fmt(n) : '—');
          return <tr key={k}><td>{k}</td><td className={win === 1 ? 'win' : ''}>{show(x)}</td><td className={win === 2 ? 'win' : ''}>{show(y)}</td></tr>;
        })}</tbody>
      </table>
      <p className="muted">Estimates from the real tower stats, counting up to three balloons per shot. Support and trap towers often have low DPS because their job is something else, so read their descriptions too.</p>
      <div className="nu-two"><div><b>{da.name}</b><small>{da.desc}</small></div><div><b>{db.name}</b><small>{db.desc}</small></div></div>
    </div>
  );
}

// ---------------------------------------------------------------- Immunity chart (Encyclopedia)

const DMG: DmgType[] = ['sharp', 'explosive', 'freeze', 'magic', 'energy'];

export function ImmunityChart() {
  const [f, setF] = useState<DmgType | 'camo' | 'all'>('all');
  const rows = BALLOON_LIST.filter((b) => !b.hidden && (b.immune.length > 0 || b.camo)).filter((b) => f === 'all' ? true : f === 'camo' ? !!b.camo : b.immune.includes(f));
  return (
    <div className="nu-card">
      <h4>Who ignores what</h4>
      <p className="muted">Pick a damage type to see every balloon that shrugs it off. A cross means the balloon is immune.</p>
      <div className="nu-opts">
        {(['all', ...DMG, 'camo'] as const).map((k) => <button key={k} className={'chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{k === 'all' ? 'All' : k === 'camo' ? 'Needs detection' : 'No ' + k}</button>)}
      </div>
      <div className="nu-scroll">
        <table className="nu-tbl">
          <thead><tr><th>Balloon</th>{DMG.map((d) => <th key={d}>{d}</th>)}<th>camo</th></tr></thead>
          <tbody>{rows.map((b) => (
            <tr key={b.id}><td>{b.name}</td>{DMG.map((d) => <td key={d} className={b.immune.includes(d) ? 'x' : ''}>{b.immune.includes(d) ? '✕' : ''}</td>)}<td className={b.camo ? 'x' : ''}>{b.camo ? '✕' : ''}</td></tr>
          ))}</tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="muted">No balloon is immune to that.</p>}
    </div>
  );
}

// ---------------------------------------------------------------- Myths (Tower Defense page)

const MYTHS: [string, string][] = [
  ['The longest-range tower is always the best.', 'Range matters because it buys time on target, but a short-range tower on a hairpin can out-damage a long-range one on a straight road. Where a tower stands counts for more than how far it can reach.'],
  ['Save your cash for the late game.', 'The opposite is true. A tower bought in the first rounds pops balloons for the whole run and earns its price back many times. Hoarding is one of the most common mistakes.'],
  ['One maxed tower can win a map on its own.', 'Only one path reaches tier 4, and some balloons are immune to a whole damage type. Real defences mix damage types and cover each other\'s blind spots.'],
  ['Camo means you cannot do anything about it.', 'Camo only needs detection. One support tower in the right place lets every tower near it shoot camo balloons.'],
  ['Calling rounds early is free money.', 'It pays a bonus, but it also stacks balloons on top of each other. It is a bet that your defence is stronger than the wave, so make it when you are sure.'],
  ['Hard maps are just long maps.', 'Good hard maps have fewer good places to build, not more balloons. Beginner maps give generous power spots; expert maps hide them.'],
  ['Tower defense was invented in the 2000s.', 'The roots go back further. Rampart (1990) had player-placed defences that fire automatically, and the genre took shape through StarCraft and Warcraft III fan maps before the browser boom of 2007.'],
];

export function Myths() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="nu-card">
      {MYTHS.map(([m, f], i) => (
        <button key={m} className={'nu-myth' + (open === i ? ' on' : '')} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
          <b>Myth: {m}</b>
          {open === i ? <span><em>Fact.</em> {f}</span> : <small>Tap to see the fact</small>}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Words of the genre (History)

const WORDS: [string, string][] = [
  ['Creep', 'The usual word for an enemy in the genre. It comes from real-time strategy games such as Warcraft III, where neutral monsters are called creeps. Because so many early tower defense maps were built for Warcraft III, the word stuck.'],
  ['Mazing', 'Building a maze out of towers so enemies must take a longer path. Paul Preece noticed in 2006 that there was no game that allowed proper mazing, and made Desktop Tower Defense (March 2007) to fix that.'],
  ['Wave', 'A group of enemies sent together. The word suits the genre: you get to prepare between waves, and the pause is where most of the strategy happens.'],
  ['Leak', 'An enemy that reaches the exit. Because the exit costs you lives, a leak is the genre\'s basic unit of failure, and a single leak is often the quickest clue to what your defence is missing.'],
  ['Tower defense', 'The genre took its modern shape in the fan-map scene. StarCraft: Brood War maps such as Turret Defense (May 2000) and Sunken Defense (November 2001) were early examples, and Warcraft III maps made it famous.'],
  ['TD', 'The short form. A Korean publisher, COM2US, was granted a US trademark on the full phrase in 2008, which is often cited as one reason so many games shortened the name.'],
  ['Power spot', 'Skyburst\'s own term for a place where one tower covers far more track than usual, such as a U-turn or a coil. The idea is old; most good maps in the genre are built around it.'],
];

export function Words() {
  const [q, setQ] = useState('');
  const k = q.trim().toLowerCase();
  const list = k ? WORDS.filter(([w, d]) => (w + ' ' + d).toLowerCase().includes(k)) : WORDS;
  return (
    <div className="nu-card">
      <input className="gl-search" type="search" placeholder="Search the words…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the words of the genre" />
      {list.length === 0 && <p className="muted">No word matches "{q}".</p>}
      {list.map(([w, d]) => <div className="guide-sec" key={w}><h4>{w}</h4><p>{d}</p></div>)}
    </div>
  );
}
