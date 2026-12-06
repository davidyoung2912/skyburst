import { TOWER_LIST } from './towers';
import { isHero } from './heroes';
import { curriculum } from './styledWaves';
import { styleOfMap } from './styles';
import { rng } from './maps';
import type { Category } from './types';

/**
 * In-run tower drafts (docs/style-identity-plan.md §6): four times a run the player is offered three locked towers
 * and keeps two. Deterministic for the same map, length, wave set, draft number and roster.
 */
export interface DraftCard { id: string; why: string }
export interface DraftOffer { round: number; n: number; cards: DraftCard[] }

/** Rounds on which a draft is available (opens at the end of the round before). 20 / 40 / 60 / 80% of the run. */
export function draftRounds(total: number): number[] {
  const out: number[] = [];
  for (const f of [0.2, 0.4, 0.6, 0.8]) {
    const r = Math.max(2, Math.min(total - 2, Math.round(f * total)));
    if (!out.includes(r)) out.push(r);
  }
  return out;
}

const WINDOW = 9;
/** Towers the earlier balance notes found far stronger per dollar than the rest: never offered by a draft. */
const OUTSIZED = new Set(['slick', 'chime', 'chrono', 'spire']);
const pool = TOWER_LIST.filter((t) => !isHero(t.id) && !OUTSIZED.has(t.id));
const cost = (id: string) => pool.find((t) => t.id === id)?.cost ?? 0;

export function makeDraft(mapIdx: number, total: number, waveSet: number, n: number, round: number, owned: Set<string>): DraftOffer {
  const st = styleOfMap(mapIdx);
  const cur = curriculum(mapIdx, total);
  const R = rng(mapIdx * 977 + total * 31 + waveSet * 7919 + n * 104729 + 5);
  const picked: DraftCard[] = [];
  const has = (id: string) => owned.has(id) || picked.some((c) => c.id === id);
  const exists = (id: string) => pool.some((t) => t.id === id);

  // 1. Answer: the first threat arriving soon that no owned tower is listed as an answer for
  const soon = cur.order.filter((id) => { const r = cur.intro.get(id) ?? 1e9; return r >= round && r <= round + WINDOW; });
  for (const threat of soon) {
    const list = (st.answers[threat] ?? []).filter(exists);
    if (!list.length || list.filter((id) => owned.has(id)).length >= 2) continue;   // already well covered
    const id = list.find((x) => !has(x));
    if (id) { picked.push({ id, why: `Counters ${nameOf(threat)}, arriving round ${cur.intro.get(threat)}` }); break; }
  }
  // 2. Complement: a category the player has nothing in yet, favouring this style's answer towers
  const cats = new Set([...owned].map((id) => pool.find((t) => t.id === id)?.cat).filter(Boolean) as Category[]);
  const styleIds = new Set(Object.values(st.answers).flat());
  const missing = (['support', 'ranged', 'siege', 'arcane', 'tech', 'area'] as Category[]).filter((c) => !cats.has(c));
  const candC = pool.filter((t) => !has(t.id) && missing.includes(t.cat) && t.cost <= 1100);
  if (candC.length) {
    const t = pick(R, candC, (x) => (styleIds.has(x.id) ? 3 : 1));
    picked.push({ id: t.id, why: `Your first ${catName(t.cat)} tower` });
  }
  // 3. Wildcard and filler: any tower, style answers weighted up
  while (picked.length < 3) {
    const cand = pool.filter((t) => !has(t.id) && t.cost <= 1200 && !picked.some((c) => pool.find((p) => p.id === c.id)?.cat === t.cat && picked.length < 2 && false));
    if (!cand.length) break;
    const t = pick(R, cand, (x) => (styleIds.has(x.id) ? 3 : 1));
    picked.push({ id: t.id, why: styleIds.has(t.id) ? `Useful in ${st.name}` : 'A wildcard: change your approach' });
  }
  return { round, n, cards: picked.slice(0, 3) };
}

function pick<T>(R: () => number, a: T[], w: (x: T) => number): T {
  const tot = a.reduce((s, x) => s + w(x), 0);
  let r = R() * tot;
  for (const x of a) { r -= w(x); if (r <= 0) return x; }
  return a[a.length - 1];
}
const nameOf = (id: string) => id.replace(/^sk_/, '').replace(/^./, (c) => c.toUpperCase());
const catName = (c: Category) => ({ ranged: 'Ranged', siege: 'Siege', arcane: 'Arcane', tech: 'Tech', area: 'Trap', support: 'Support' }[c]);
export const draftCost = cost;
