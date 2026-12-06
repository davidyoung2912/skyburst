import { BALLOONS, TR_SPRINT } from './balloons';
import { rng } from './maps';
import { RoundPlan, waveBudget } from './waves';
import { styleOfMap } from './styles';
import { WaveGroup } from './types';

/**
 * Authored-curriculum waves for the 50 campaign maps (docs/style-identity-plan.md §4.3).
 * - one new type per round at most, usually 2+ rounds apart
 * - each new type gets an intro round (small), a test round a few rounds later (dominant), then mixes
 * - no "every round stronger" floor: peaks (intro/test) alternate with breathers
 * Deterministic for the same map, length and wave set.
 */
const LADDER: [string, number][] = [['red', 0], ['blue', 0.05], ['green', 0.1], ['yellow', 0.16], ['pink', 0.22]];

export interface Curriculum { intro: Map<string, number>; order: string[]; test: Map<string, number>; blimpAt: number; fortAt: number; ceramicAt: number; }

/** Round on which each type first appears for this map (style signature + borrowed types), spread so no two share a round. */
export function curriculum(mapIdx: number, total: number): Curriculum {
  const st = styleOfMap(mapIdx), k = mapIdx % 5;
  const intro = new Map<string, number>();
  const used = new Set<number>();
  const put = (id: string, f: number, gap = 1) => {
    let r = Math.max(1, Math.ceil(f * total - 1e-6));
    while (used.has(r) || [...used].some((u) => Math.abs(u - r) < gap && u !== r && false)) r++;
    used.add(r); intro.set(id, r);
  };
  for (const [id, f] of LADDER) put(id, f);
  const sig = [...st.signature];
  const cameo = k >= 1 ? st.cameo.slice(0, k >= 3 ? 2 : 1) : [];
  // short runs cannot hold every type with a gap: drop from the tail of the signature list
  const room = Math.max(2, Math.floor((total * 0.72 - total * 0.28) / 2) + 1);
  const keep = sig.slice(0, Math.min(sig.length, room));
  keep.forEach((id, i) => put(id, 0.28 + (0.44 * i) / Math.max(1, keep.length - 1 || 1), 2));
  cameo.forEach((id, i) => put(id, 0.4 + i * 0.12, 1));
  put('rainbow', 0.5);
  const ceramicAt = Math.max(1, Math.ceil(0.62 * total));
  put('ceramic', 0.62);
  const test = new Map<string, number>();
  for (const id of [...keep, 'ceramic']) test.set(id, Math.min(total - 1, (intro.get(id) ?? 1) + 5));
  const order = [...intro.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id);
  return { intro, order, test, blimpAt: Math.max(2, Math.ceil(0.66 * total)), fortAt: Math.ceil(0.75 * total), ceramicAt };
}

export function genStyledSchedule(total: number, mapIdx: number, lanes: number, waveSet: number): RoundPlan[] {
  const st = styleOfMap(mapIdx), k = mapIdx % 5;
  const cur = curriculum(mapIdx, total);
  const plans: RoundPlan[] = [];
  const seen = new Set<string>();
  let prevBudget = 0;
  const miniAt = st.miniBoss && k >= 2 ? [Math.ceil(0.5 * total), Math.ceil(0.82 * total)] : [];
  const blimpRounds = new Set<number>();
  for (let r = cur.blimpAt; r < total; r += Math.max(3, Math.round(total / 10))) blimpRounds.add(r);
  for (let r = 1; r <= total; r++) {
    const R = rng(mapIdx * 1000 + r * 31 + total + waveSet * 7919777 + 17);
    const p = r / total;
    const lane = () => (lanes > 1 ? Math.floor(R() * lanes) : 0);
    const open = cur.order.filter((id) => (cur.intro.get(id) ?? 1e9) <= r);
    const introNow = cur.order.find((id) => cur.intro.get(id) === r);
    const testNow = [...cur.test.entries()].find(([, tr]) => tr === r)?.[0];
    // rhythm: peaks on intro/test rounds, a breather every fifth round, steps capped so no wall appears
    let budget = waveBudget(r, total, mapIdx);
    if (introNow && r > 3) budget *= 0.9;
    if (testNow) budget *= 1.15;
    if (r > 3 && r % 5 === 0 && !testNow) budget *= 0.6;
    if (prevBudget) budget = Math.min(budget, prevBudget * 1.7);
    prevBudget = budget;
    const groups: WaveGroup[] = [];
    const add = (type: string, share: number, opts: Partial<WaveGroup> = {}) => {
      const d = BALLOONS[type];
      const count = Math.max(opts.count ?? 1, Math.min(120, Math.round((budget * share) / d.rbe)));
      const spacing = Math.max(0.12, Math.min(1.1, (14 / (count + 8)) * (0.4 + R() * 0.5)));
      groups.push({ type, count: opts.count && opts.count > count ? opts.count : count, spacing, delay: groups.reduce((m, g) => Math.max(m, g.delay + g.count * g.spacing * 0.4), 0), lane: lane(), ...opts, ...(opts.count ? {} : {}) });
    };
    const canProp = (type: string) => !BALLOONS[type].blimp && !BALLOONS[type].camo;
    const props = (type: string): Partial<WaveGroup> => {
      const o: Partial<WaveGroup> = {};
      if (!canProp(type)) return o;
      if (p > 0.4 && R() < st.props.camo * (0.15 + 0.35 * p)) o.camo = true;
      if (p > 0.42 && R() < st.props.regen * (0.12 + 0.3 * p)) o.regen = true;
      if (p >= 0.75 && ['ceramic', 'lead', 'armored', 'bulwark'].includes(type) && R() < st.props.fortified) o.fortified = true;
      return o;
    };
    // main groups
    const baseTypes = open.filter((id) => !BALLOONS[id].blimp);
    const old = baseTypes.filter((id) => (cur.intro.get(id) ?? 0) < r - 1);
    const fill = old.length ? old : baseTypes;
    if (introNow && !BALLOONS[introNow].blimp) {
      add(introNow, 0.14, { count: 4, ...props(introNow) });
      add(fill[Math.floor(R() * fill.length)], 0.5, props(fill[0]));
    } else if (testNow) {
      add(testNow, 0.65, props(testNow));
      add(fill[Math.floor(R() * fill.length)], 0.25);
    } else {
      const n = 2 + (p > 0.4 ? 1 : 0);
      for (let g = 0; g < n; g++) {
        // favour the style's own types once they are a few rounds old
        const sigOld = fill.filter((id) => st.signature.includes(id) || id === 'ceramic' || id === 'rainbow');
        const pool = R() < 0.55 && sigOld.length ? sigOld : fill;
        const t = pool[Math.floor(Math.pow(R(), 0.8) * pool.length)];
        add(t, 0.9 / n, props(t));
      }
    }
    // style flavour: the sprint trait on fast swarm groups
    if (st.id === 1 && p > 0.3) for (const g of groups) if (BALLOONS[g.type].speed >= 3 && R() < 0.35) g.traits = TR_SPRINT;
    // cameo types appear as a single side group once open
    // blimps
    if (blimpRounds.has(r) && r < total) {
      const idx = Math.min(st.blimps.length - 1, p > 0.9 ? 2 : p > 0.8 ? 1 : 0);
      const t = st.blimps[idx];
      const n = r === cur.blimpAt ? 1 : Math.max(1, Math.min(t === 'blimp' ? 6 : 3, Math.floor((budget * 0.45) / BALLOONS[t].rbe)));
      groups.push({ type: t, count: n, spacing: 1.8, delay: 2, fortified: p >= 0.75 && R() < 0.4, lane: lane() });
    }
    if (miniAt.includes(r) && st.miniBoss) groups.push({ type: st.miniBoss, count: 1, spacing: 5, delay: 3 + R() * 3, lane: lane() });
    if (r === total) for (const [type, count] of st.finale) groups.push({ type, count, spacing: 4, delay: 4, lane: lane() });
    // every entrance sees traffic every round (same rule as the legacy schedule)
    if (lanes > 1 && r >= 3) {
      for (let l = 0; l < lanes; l++) {
        if (groups.some((g) => (g.lane ?? 0) === l)) continue;
        const big = groups.filter((g) => g.count >= 2 && !BALLOONS[g.type].blimp).sort((x, y) => y.count - x.count)[0];
        if (!big) break;
        const half = Math.floor(big.count / 2);
        big.count -= half;
        groups.push({ ...big, count: half, lane: l, delay: big.delay + 0.7 });
      }
    }
    const rbe = groups.reduce((a, g) => a + BALLOONS[g.type].rbe * g.count * (g.fortified ? 2 : 1), 0);
    const newTypes = [...new Set(groups.map((g) => g.type))].filter((t) => !seen.has(t));
    newTypes.forEach((t) => seen.add(t));
    plans.push({ groups, rbe, newTypes });
  }
  return plans;
}

/** Name of the type that debuts on this round for the HUD intro banner (styled maps). */
export function styledIntro(mapIdx: number, total: number, round: number): string | null {
  const c = curriculum(mapIdx, total);
  for (const [id, r] of c.intro) if (r === round && round > 1) return BALLOONS[id].name;
  if (round === c.blimpAt) return BALLOONS[styleOfMap(mapIdx).blimps[0]].name;
  return null;
}
