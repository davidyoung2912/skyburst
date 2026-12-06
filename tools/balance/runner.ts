// One complete, deterministic headless run of a map. Pure function of its config.
import { seedRandom, hash32 } from './env';
import { Game } from '../../src/game/engine';
import { STARTERS, ROSTER_SIZE, unlockedTowers } from '../../src/ui/meta';
import { TOWERS } from '../../src/game/towers';
import { makePolicy, newState, look, spend, blunder, placeTower, OPENERS, type Build, type UpStyle, type Policy } from './policy';
import type { Diff, Skill } from './targets';

export interface RunConfig {
  difficulty: Diff; map: number; waveSet: number; seed: number;
  startMul: number;        // multiplies the difficulty's starting cash
  roster: number;          // number of tower types unlocked (12 = starters .. 60 = all)
  rounds: number;          // 0 = the difficulty's native length, else forced (e.g. 30 for Mode B)
  events: number;          // 0 off, 1 normal, 2 chaos
  skill: Skill; opener?: string; build?: Build; upgrade?: UpStyle;
  priceMul?: number; livesMul?: number; rbeMul?: number; camoMode?: 'rare' | 'normal' | 'common';
  moments?: boolean; dt?: number; tag?: string;
}
export interface RoundRow { r: number; cash: number; cheap: number; spent: number; earned: number; lost: number; leakRbe: number; rbe: number; towers: number; tiers: number; stuck: boolean; }
export interface RunRecord {
  runId: string; v: 1; cfg: RunConfig; policy: Policy;
  result: { win: boolean; deathRound: number; rounds: number; livesLeft: number; livesStart: number; finalCash: number; spent: number; timeout: boolean; wallMs: number };
  perRound: RoundRow[]; spendByTower: Record<string, number>; legend: boolean; events: string[]; maxTier: number;
}

export function rosterIds(n: number): string[] | undefined {
  if (n >= ROSTER_SIZE) return undefined;                       // everything
  const cleared = Math.max(0, Math.ceil((n - STARTERS.length) / 2));
  const medals: any = {}; for (let i = 0; i < cleared; i++) medals[i] = ['easy'];
  return [...unlockedTowers({ medals, allTowers: false } as any)!];
}
export const configId = (c: RunConfig) => (c.tag ? c.tag + ':' : '') + hash32(JSON.stringify(c)).toString(36);

export function runOne(cfg: RunConfig): RunRecord {
  const t0 = Date.now();
  seedRandom(cfg.seed * 7919 + 13);
  const ids = rosterIds(cfg.roster);
  const mods: any = { startMul: cfg.startMul, events: cfg.events };
  if (ids) mods.ids = ids;
  if (cfg.rounds) mods.rounds = cfg.rounds;
  if (cfg.priceMul) mods.costMul = cfg.priceMul;
  if (cfg.livesMul) mods.livesMul = cfg.livesMul;
  const g: any = new Game(cfg.map, cfg.difficulty, cfg.waveSet, mods);
  g.momentsOn = !!cfg.moments; g.goalsOn = false;
  if (cfg.camoMode) g.camoMode = cfg.camoMode;
  if (cfg.rbeMul && cfg.rbeMul !== 1) g.schedule = g.schedule.map((rp: any) => ({ ...rp, groups: rp.groups.map((x: any) => ({ ...x, count: Math.max(1, Math.round(x.count * cfg.rbeMul!)) })) }));
  const roster = new Set<string>(ids ?? Object.keys(TOWERS));
  const P = makePolicy(cfg.skill, cfg.seed, cfg);
  const st = newState(g, roster, cfg.seed);
  const dt = cfg.dt ?? 1 / 30, midSteps = P.midEvery > 0 ? Math.round(P.midEvery / dt) : 0, maxSteps = Math.round(260 / dt);
  const rows: RoundRow[] = [];
  let timeout = false;

  // opener: the first towers the player would buy
  look(g, st, true);
  for (const id of OPENERS[P.opener] ?? []) if (roster.has(id) && TOWERS[id] && g.cash >= g.towerCost(TOWERS[id])) placeTower(g, id, P, st);

  while (!g.over && g.round < g.total + 1) {
    look(g, st, true);
    st.counterOn = st.rand() < P.counterRate;
    const cash0 = g.cash, spent0 = g.spentTotal;
    if (st.rand() < P.mistake) blunder(g, P, st);
    spend(g, P, st, false);
    const stuck = st.wantedAny && st.wantedMin > g.cash && g.spentTotal === spent0;
    const cashStart = g.cash, spentRound = g.spentTotal - spent0, lives0 = g.lives;
    for (let k = 0; k < 4 && !g.roundActive && !g.over; k++) g.startRound();
    if (!g.roundActive && !g.over) { timeout = true; break; }
    const rnd = g.round; look(g, st, false);
    let steps = 0;
    while (g.roundActive && !g.over && steps < maxSteps) {
      g.step(dt); steps++;
      if (midSteps && steps % midSteps === 0 && g.cash >= st.minBuy) spend(g, P, st, true);
    }
    if (g.roundActive && !g.over) { timeout = true; break; }
    const midSpent = g.spentTotal - spent0 - spentRound, earned = g.cash - cashStart + midSpent;
    st.income = Math.max(60, earned); st.leakLast = lives0 - g.lives;
    rows.push({ r: rnd, cash: Math.round(cash0), cheap: Math.round(st.minBuy), spent: Math.round(spentRound + midSpent), earned: Math.round(earned), lost: lives0 - g.lives, leakRbe: Math.round(g.roundLeakRbe), rbe: Math.round(g.roundRbe), towers: g.towers.length, tiers: g.towers.reduce((a: number, t: any) => a + t.tiers.reduce((x: number, y: number) => x + y, 0), 0), stuck });
  }
  const win = g.over === 'win';
  const spendByTower: Record<string, number> = {}; let legend = false, maxTier = 0;
  for (const t of g.towers) { spendByTower[t.def.id] = (spendByTower[t.def.id] ?? 0) + t.spent; const m = Math.max(...t.tiers); maxTier = Math.max(maxTier, m); if (m >= 5) legend = true; }
  return {
    runId: configId(cfg), v: 1, cfg, policy: P,
    result: { win, deathRound: win ? 0 : g.round, rounds: g.total, livesLeft: g.lives, livesStart: g.startLives, finalCash: Math.round(g.cash), spent: Math.round(g.spentTotal), timeout, wallMs: Date.now() - t0 },
    perRound: rows, spendByTower, legend, events: [...(g.runStat?.events ?? [])], maxTier,
  };
}
