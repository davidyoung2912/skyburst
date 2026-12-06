// On-device play statistics: launches, play time, run history by difficulty, arcade history and play habits.
// Kept in its own store so it can be reset independently of trophies and progress.
const KEY = 'skyburst-gamestats-v1';

export interface DiffStat { runs: number; wins: number; losses: number; abandoned: number; ms: number; roundsSum: number; progSum: number; finished: number; bestRound: number; fastestWin: number; livesLost: number; pops: number; towers: number; }
export interface ArcStat { plays: number; ms: number; scoreSum: number; best: number; pops?: number; abandoned?: number; abMs?: number; }
export interface MapStat { runs: number; wins: number; ms: number; bestRound: number; fastestWin: number; lostLives: number; byDiff: Record<string, { runs: number; wins: number; bestRound: number }>; }
export interface ChalStat { runs: number; wins: number; ms: number; bestRound: number; fastestWin: number; lostLives: number; }
export interface KindStat { runs: number; wins: number; ms: number; }
/** Detailed per-instance record: one per map (`m:<idx>`), challenge (`c:<id>`) or arcade game (`a:<id>`). */
export interface HistRun { t: number; r: number; o: 'w' | 'l' | 'a'; ms: number; d: string; lv: number; }
export interface InstStat {
  runs: number; wins: number; losses: number; abandoned: number; ms: number; bestRound: number; fastestWin: number; livesLost: number;
  pops: number; towers: number; upgrades: number; sells: number; leaks: number; crates: number; roundsSum: number; finished: number;
  byDiff: Record<string, { runs: number; wins: number; best: number; ms: number }>;
  towerUse: Record<string, number>; popTypes: Record<string, number>; hist: HistRun[]; first: number; last: number;
  // arcade
  abMs?: number; plays: number; scoreSum: number; best: number; modes: Record<string, { plays: number; best: number; sum: number }>; scores: { t: number; s: number; m: string; ms: number }[];
}
export interface GameStats {
  inst: Record<string, InstStat>;
  launches: number; first: number; last: number; totalMs: number; longestSession: number; sessions: number;
  ctxMs: Record<string, number>; hourMs: number[]; dowMs: number[]; days: Record<string, number>;
  diff: Record<string, DiffStat>; maps: Record<string, MapStat>; chal: Record<string, ChalStat>; kinds: Record<string, KindStat>;
  arcade: Record<string, ArcStat>; arcadeModes: Record<string, number>;
  winStreak: number; bestWinStreak: number; longestRunMs: number; longestWinRounds: number;
  campaignPops: number; arcadePops: number;
  /** The run in progress (cleared when it ends or the game screen closes), so a run cut short by a reload is counted as abandoned on the next launch. */
  open?: { kind: string; diff: string; map: number; chal?: string; ms?: number } | null;
  /** The arcade run in progress, so one cut short by a reload or a killed tab is counted as abandoned on the next launch. */
  arcOpen?: { id: string; mode: string } | null;
}

const blankDiff = (): DiffStat => ({ runs: 0, wins: 0, losses: 0, abandoned: 0, ms: 0, roundsSum: 0, progSum: 0, finished: 0, bestRound: 0, fastestWin: 0, livesLost: 0, pops: 0, towers: 0 });
const blankInst = (): InstStat => ({ runs: 0, wins: 0, losses: 0, abandoned: 0, ms: 0, bestRound: 0, fastestWin: 0, livesLost: 0, pops: 0, towers: 0, upgrades: 0, sells: 0, leaks: 0, crates: 0, roundsSum: 0, finished: 0, byDiff: {}, towerUse: {}, popTypes: {}, hist: [], first: 0, last: 0, plays: 0, scoreSum: 0, best: 0, modes: {}, scores: [] });
const fresh = (): GameStats => ({
  inst: {},
  launches: 0, first: 0, last: 0, totalMs: 0, longestSession: 0, sessions: 0,
  ctxMs: {}, hourMs: Array(24).fill(0), dowMs: Array(7).fill(0), days: {},
  diff: { easy: blankDiff(), medium: blankDiff(), hard: blankDiff(), expert: blankDiff() },
  maps: {}, chal: {}, kinds: {}, arcade: {}, arcadeModes: {},
  winStreak: 0, bestWinStreak: 0, longestRunMs: 0, longestWinRounds: 0, campaignPops: 0, arcadePops: 0,
});

let S: GameStats = fresh();
try {
  const raw = localStorage.getItem(KEY);
  if (raw) { const o = JSON.parse(raw); const f = fresh(); S = { ...f, ...o, diff: { ...f.diff, ...o.diff }, ctxMs: { ...o.ctxMs } }; for (const d of Object.keys(f.diff)) S.diff[d] = { ...blankDiff(), ...S.diff[d] }; }
} catch { /* storage unavailable */ }
S.inst ??= {};
// carry earlier (coarser) records over so existing players see their history on the new cards
for (const [i, m] of Object.entries(S.maps)) if (!S.inst['m:' + i] && m.runs) {
  const r = (S.inst['m:' + i] = blankInst()); r.runs = m.runs; r.wins = m.wins; r.ms = m.ms; r.bestRound = m.bestRound; r.fastestWin = m.fastestWin; r.livesLost = m.lostLives; r.finished = m.runs; r.losses = Math.max(0, m.runs - m.wins);
  for (const [d, v] of Object.entries(m.byDiff)) r.byDiff[d] = { runs: v.runs, wins: v.wins, best: v.bestRound, ms: 0 };
}
for (const [i, m] of Object.entries(S.chal)) if (!S.inst['c:' + i] && m.runs) {
  const r = (S.inst['c:' + i] = blankInst()); r.runs = m.runs; r.wins = m.wins; r.ms = m.ms; r.bestRound = m.bestRound; r.fastestWin = m.fastestWin; r.livesLost = m.lostLives; r.finished = m.runs; r.losses = Math.max(0, m.runs - m.wins);
}
for (const [i, a] of Object.entries(S.arcade)) if (!S.inst['a:' + i] && a.plays) {
  const r = (S.inst['a:' + i] = blankInst()); r.plays = a.plays; r.ms = a.ms; r.scoreSum = a.scoreSum; r.best = a.best; r.pops = a.pops ?? 0;
}

const listeners = new Set<() => void>();
let saveTimer = 0;
const persist = () => {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { if ((window as any).__wiped) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ } }, 800);
  listeners.forEach((l) => l());
};
const flush = () => { clearTimeout(saveTimer); if ((window as any).__wiped) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ } };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ───── live session tracking: only counts time while the page is visible and the player has done something recently ─────
let ctx = 'title', sessionMs = 0, lastActive = Date.now(), started = false;
let cur: { kind: string; diff: string; map: number; ms: number; ended: boolean; chal?: string } | null = null;
const mapRow = (i: number): MapStat => S.maps[i] ?? (S.maps[i] = { runs: 0, wins: 0, ms: 0, bestRound: 0, fastestWin: 0, lostLives: 0, byDiff: {} });
const chalRow = (id: string): ChalStat => S.chal[id] ?? (S.chal[id] = { runs: 0, wins: 0, ms: 0, bestRound: 0, fastestWin: 0, lostLives: 0 });
const instRow = (k: string): InstStat => { const r = S.inst[k] ?? (S.inst[k] = blankInst()); if (!r.first) r.first = Date.now(); r.last = Date.now(); return r; };
const sumPref = (t: Record<string, number>, p: string) => Object.entries(t).reduce((a, [k, v]) => a + (k.startsWith(p) ? v : 0), 0);
const instKeys = (c: { map: number; chal?: string }) => ['m:' + c.map, ...(c.chal ? ['c:' + c.chal] : [])];
/** Fold a finished or abandoned run (with its trophy tally) into every instance record it belongs to. */
function foldRun(c: { map: number; chal?: string; diff: string; ms: number }, o: 'w' | 'l' | 'a', round: number, lives: number, tally: Record<string, number>, pops: number) {
  for (const k of instKeys(c)) {
    const r = instRow(k);
    if (o === 'a') r.abandoned++; else { r.finished++; r.roundsSum += round; if (o === 'w') r.wins++; else r.losses++; }
    r.ms += c.ms; r.bestRound = Math.max(r.bestRound, round); r.livesLost += lives; r.pops += pops;
    r.towers += tally.tPlaced ?? 0; r.upgrades += tally.upgrades ?? 0; r.sells += tally.sells ?? 0; r.leaks += tally.leaked ?? 0; r.crates += tally.crate ?? 0;
    if (o === 'w' && (!r.fastestWin || c.ms < r.fastestWin)) r.fastestWin = c.ms;
    for (const [id, v] of Object.entries(tally)) {
      if (id.startsWith('tower:')) r.towerUse[id.slice(6)] = (r.towerUse[id.slice(6)] ?? 0) + v;
      else if (id.startsWith('pop:')) r.popTypes[id.slice(4)] = (r.popTypes[id.slice(4)] ?? 0) + v;
    }
    const bd = (r.byDiff[c.diff] ??= { runs: 0, wins: 0, best: 0, ms: 0 }); bd.ms += c.ms; bd.best = Math.max(bd.best, round); if (o === 'w') bd.wins++;
    r.hist.push({ t: Date.now(), r: round, o, ms: c.ms, d: c.diff, lv: lives }); if (r.hist.length > 30) r.hist.shift();
  }
}
// a run that was cut short (page reloaded, tab discarded) never reached runEnd/runClose: count it as abandoned now
if (S.open) {
  const o = S.open; S.open = null;
  try {
    const ms = o.ms ?? 0, c = { map: o.map, chal: o.chal, diff: o.diff, ms };
    foldRun(c, 'a', 0, 0, {}, 0);
    const d = S.diff[o.diff] ?? (S.diff[o.diff] = blankDiff()); d.abandoned++; d.ms += ms;
    const k = S.kinds[o.kind] ?? (S.kinds[o.kind] = { runs: 0, wins: 0, ms: 0 }); k.ms += ms;
    mapRow(o.map).ms += ms; if (o.chal) chalRow(o.chal).ms += ms;
  } catch { /* ignore */ }
}
if (S.arcOpen) {
  const o = S.arcOpen; S.arcOpen = null;
  try {
    const a = S.arcade[o.id] ?? (S.arcade[o.id] = { plays: 0, ms: 0, scoreSum: 0, best: 0 });
    a.abandoned = (a.abandoned ?? 0) + 1;
    instRow('a:' + o.id).abandoned++;
  } catch { /* ignore */ }
}
const IDLE = 60_000;

function tick() {
  const now = new Date();
  if (document.visibilityState !== 'visible' || Date.now() - lastActive > IDLE) return;
  const ms = 1000;
  S.totalMs += ms; sessionMs += ms;
  S.ctxMs[ctx] = (S.ctxMs[ctx] ?? 0) + ms;
  S.hourMs[now.getHours()] += ms; S.dowMs[now.getDay()] += ms;
  const dk = dayKey(now); S.days[dk] = (S.days[dk] ?? 0) + ms;
  if (sessionMs > S.longestSession) S.longestSession = sessionMs;
  if (cur && !cur.ended) { cur.ms += ms; if (S.open) S.open.ms = cur.ms; }
  // keep the daily log to the last 120 days
  const keys = Object.keys(S.days); if (keys.length > 130) for (const k of keys.sort().slice(0, keys.length - 120)) delete S.days[k];
  persist();
}

export const gstats = {
  get: () => S,
  inst: (k: string): InstStat | undefined => { const r = S.inst[k]; return r && (r.runs > 0 || r.plays > 0) ? r : undefined; },
  on(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  sessionMs: () => sessionMs,
  launch() {
    if (started) return; started = true;
    S.launches++; S.sessions++; if (!S.first) S.first = Date.now(); S.last = Date.now();
    const bump = () => { lastActive = Date.now(); };
    for (const e of ['pointerdown', 'keydown', 'touchstart', 'wheel']) window.addEventListener(e, bump, { passive: true });
    window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { lastActive = Date.now(); S.last = Date.now(); } persist(); if (document.visibilityState === 'hidden') flush(); });
    window.addEventListener('pagehide', () => { if ((window as any).__wiped) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ } });
    persist();
  },
  /** Wipe the stats for one map ('m:3'), challenge ('c:id') or arcade game ('a:id'), including the legacy rows they migrate from. */
  resetInst(k: string) {
    delete S.inst[k];
    const id = k.slice(2);
    if (k[0] === 'm') delete S.maps[Number(id)];
    else if (k[0] === 'c') delete S.chal[id];
    else if (k[0] === 'a') { delete S.arcade[id]; for (const m of Object.keys(S.arcadeModes)) if (m.startsWith(id + ':')) delete S.arcadeModes[m]; }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ }
    listeners.forEach((l) => l());
  },
  /** Wipe every map ('m'), challenge ('c') or arcade ('a') record at once. Run totals by difficulty and the main page's time and habits stay. */
  resetGroup(g: 'm' | 'c' | 'a') {
    for (const k of Object.keys(S.inst)) if (k[0] === g && k[1] === ':') delete S.inst[k];
    const CK = ['ladder', 'weekly', 'run'];
    if (g === 'm') { S.maps = {}; for (const k of Object.keys(S.kinds)) if (!CK.includes(k)) delete S.kinds[k]; S.campaignPops = 0; }
    else if (g === 'c') { S.chal = {}; for (const k of CK) delete S.kinds[k]; }
    else { S.arcade = {}; S.arcadeModes = {}; S.arcadePops = 0; }
    if (g !== 'a') { S.bestWinStreak = 0; S.winStreak = 0; S.longestRunMs = 0; S.longestWinRounds = 0; }
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ }
    listeners.forEach((l) => l());
  },
  setCtx(c: string) { ctx = c; },
  /** active play time of the current run so far (stops counting once it has ended) */
  runMs: () => cur?.ms ?? 0,
  runStart(kind: string, diff: string, map: number, chal?: string) {
    if (cur && !cur.ended) gstats.runClose();   // restarting mid-run: the earlier attempt counts as abandoned, not as a run with no outcome
    cur = { kind, diff, map, ms: 0, ended: false, chal }; S.open = { kind, diff, map, chal };
    const d = S.diff[diff] ?? (S.diff[diff] = blankDiff()); d.runs++;
    const m = mapRow(map); m.runs++; (m.byDiff[diff] ??= { runs: 0, wins: 0, bestRound: 0 }).runs++;
    if (chal) chalRow(chal).runs++;
    for (const key of instKeys({ map, chal })) { const r = instRow(key); r.runs++; (r.byDiff[diff] ??= { runs: 0, wins: 0, best: 0, ms: 0 }).runs++; }
    const k = S.kinds[kind] ?? (S.kinds[kind] = { runs: 0, wins: 0, ms: 0 }); k.runs++;
    persist(); flush();   // written at once: the run is on the books (as abandoned if it is cut off) even if the page dies now
  },
  runEnd(r: { win: boolean; round: number; total: number; lostLives: number; pops: number; towers: number }, tally: Record<string, number> = {}) {
    if (!cur || cur.ended) return; cur.ended = true; S.open = null;
    foldRun(cur, r.win ? 'w' : 'l', r.round, r.lostLives, tally, r.pops);
    const d = S.diff[cur.diff] ?? (S.diff[cur.diff] = blankDiff());
    d.finished++; d.ms += cur.ms; d.roundsSum += r.round; d.progSum += Math.min(1, r.round / Math.max(1, r.total));
    d.bestRound = Math.max(d.bestRound, r.round); d.livesLost += r.lostLives; d.pops += r.pops; d.towers += r.towers;
    const k = S.kinds[cur.kind] ?? (S.kinds[cur.kind] = { runs: 0, wins: 0, ms: 0 }); k.ms += cur.ms;
    S.longestRunMs = Math.max(S.longestRunMs, cur.ms);
    const mr = mapRow(cur.map); mr.ms += cur.ms; mr.bestRound = Math.max(mr.bestRound, r.round); mr.lostLives += r.lostLives;
    const bd = (mr.byDiff[cur.diff] ??= { runs: 0, wins: 0, bestRound: 0 }); bd.bestRound = Math.max(bd.bestRound, r.round);
    const cr = cur.chal ? chalRow(cur.chal) : null;
    if (cr) { cr.ms += cur.ms; cr.bestRound = Math.max(cr.bestRound, r.round); cr.lostLives += r.lostLives; }
    if (cur.kind === 'campaign' || cur.kind === 'daily') S.campaignPops += r.pops;
    if (r.win) {
      d.wins++; k.wins++; mr.wins++; bd.wins++;
      if (!mr.fastestWin || cur.ms < mr.fastestWin) mr.fastestWin = cur.ms;
      if (cr) { cr.wins++; if (!cr.fastestWin || cur.ms < cr.fastestWin) cr.fastestWin = cur.ms; }
      if (!d.fastestWin || cur.ms < d.fastestWin) d.fastestWin = cur.ms;
      S.winStreak++; S.bestWinStreak = Math.max(S.bestWinStreak, S.winStreak);
      S.longestWinRounds = Math.max(S.longestWinRounds, r.round);
    } else { d.losses++; S.winStreak = 0; }
    persist(); flush();
  },
  /** Called when the game screen closes; counts as abandoned if the run never finished. */
  runClose(info?: { round: number; lostLives: number; tally: Record<string, number> }) {
    if (!cur) return;
    S.open = null;
    if (!cur.ended) {
      foldRun(cur, 'a', info?.round ?? 0, info?.lostLives ?? 0, info?.tally ?? {}, info ? sumPref(info.tally, 'pop:') : 0);
      const d = S.diff[cur.diff] ?? (S.diff[cur.diff] = blankDiff()); d.abandoned++; d.ms += cur.ms;
      const k = S.kinds[cur.kind] ?? (S.kinds[cur.kind] = { runs: 0, wins: 0, ms: 0 }); k.ms += cur.ms;
      mapRow(cur.map).ms += cur.ms; if (cur.chal) chalRow(cur.chal).ms += cur.ms;
      persist(); flush();
    }
    cur = null;
  },
  /** Called when an arcade run's countdown finishes: written straight to storage so a killed page still leaves the marker. */
  arcadeBegin(id: string, mode: string) {
    S.arcOpen = { id, mode };
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ }
  },
  arcadeEnd(id: string, mode: string, score: number, ms: number, pops: number) {
    S.arcOpen = null;
    const a = S.arcade[id] ?? (S.arcade[id] = { plays: 0, ms: 0, scoreSum: 0, best: 0 });
    a.plays++; a.pops = (a.pops ?? 0) + pops; a.ms += ms; a.scoreSum += score; a.best = Math.max(a.best, score);
    const k = `${id}:${mode}`; S.arcadeModes[k] = (S.arcadeModes[k] ?? 0) + 1;
    S.arcadePops += pops;
    const r = instRow('a:' + id); r.plays++; r.ms += ms; r.pops += pops; r.scoreSum += score; r.best = Math.max(r.best, score);
    const md = (r.modes[mode] ??= { plays: 0, best: 0, sum: 0 }); md.plays++; md.sum += score; md.best = Math.max(md.best, score);
    r.scores.push({ t: Date.now(), s: score, m: mode, ms }); if (r.scores.length > 30) r.scores.shift();
    persist(); flush();
  },
  /** An arcade game left before it ended (quit, back, restart): keeps the time and pops but is not a scored play. */
  arcadeAbandon(id: string, mode: string, ms: number, pops: number) {
    S.arcOpen = null;
    const a = S.arcade[id] ?? (S.arcade[id] = { plays: 0, ms: 0, scoreSum: 0, best: 0 });
    a.abandoned = (a.abandoned ?? 0) + 1; a.abMs = (a.abMs ?? 0) + ms; a.pops = (a.pops ?? 0) + pops;
    S.arcadePops += pops;
    const r = instRow('a:' + id); r.abandoned++; r.abMs = (r.abMs ?? 0) + ms; r.pops += pops;
    persist();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ }
  },
  reset() {
    const launches = 1, first = Date.now();
    S = fresh(); S.launches = launches; S.first = first; S.last = first; S.sessions = 1;
    sessionMs = 0;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ }
    listeners.forEach((l) => l());
  },
};

export const fmtDur = (ms: number) => {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  if (h < 100) return `${h}h ${String(m % 60).padStart(2, '0')}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
};
export { dayKey as statsDayKey };

/** m:ss clock for running timers (h:mm:ss past an hour) */
export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
};
(window as any).__gstats = gstats;
