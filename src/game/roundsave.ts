/** Round saves: the opening state of a campaign round, kept so the player can leave a map and pick it up again later.
 *  One slot per map and difficulty. A save is cleared the moment it is loaded. Stored in localStorage as a flat object graph
 *  (cycles, Sets and Maps survive the trip; functions are dropped). */
import type { Difficulty, MapDef } from './types';
import type { MapLength } from './maps';
import type { PlayMode } from './mission';

export interface RoundSave {
  map: number; diff: Difficulty['id']; story?: boolean; round: number; len?: MapLength; mode?: PlayMode; waveSet: number; at: number;
  data: Record<string, any>; obstacles: MapDef['obstacles'];
}

const KEY = 'skyburst-roundsaves';
const slot = (map: number, diff: string, story?: boolean) => `${map}|${diff}${story ? '|story' : ''}`;

type Node = { t: 'o'; v: Record<string, unknown> } | { t: 'a'; v: unknown[] } | { t: 's'; v: unknown[] } | { t: 'm'; v: [unknown, unknown][] } | { t: 'f'; v: number[] };

/** Flatten any object graph into JSON-safe nodes; `{ $r: n }` points at node n. */
function encode(root: unknown): { nodes: Node[]; root: unknown } {
  const ids = new Map<object, number>(), nodes: Node[] = [];
  const enc = (v: unknown): unknown => {
    if (typeof v === 'function' || v === undefined) return undefined;
    if (typeof v === 'number') return Number.isFinite(v) ? v : { $n: String(v) };
    if (v === null || typeof v !== 'object') return v;
    const o = v as any;
    if (ids.has(o)) return { $r: ids.get(o) };
    const id = nodes.length; ids.set(o, id);
    const node = { t: 'o', v: {} } as Node; nodes.push(node);
    if (o instanceof Set) { (node as any).t = 's'; (node as any).v = [...o].map(enc); }
    else if (o instanceof Map) { (node as any).t = 'm'; (node as any).v = [...o].map(([k, x]) => [enc(k), enc(x)]); }
    else if (ArrayBuffer.isView(o)) { (node as any).t = 'f'; (node as any).v = Array.from(o as any); }
    else if (Array.isArray(o)) { (node as any).t = 'a'; (node as any).v = o.map(enc); }
    else for (const k of Object.keys(o)) { const x = enc(o[k]); if (x !== undefined) (node.v as any)[k] = x; }
    return { $r: id };
  };
  return { root: enc(root), nodes };
}

function decode(p: { nodes: Node[]; root: unknown }): any {
  const objs = p.nodes.map((n) => n.t === 's' ? new Set() : n.t === 'm' ? new Map() : n.t === 'a' ? [] : n.t === 'f' ? n.v.slice() : {}) as any[];
  const dec = (v: any): any => {
    if (v && typeof v === 'object') { if ('$r' in v) return objs[v.$r]; if ('$n' in v) return Number(v.$n); }
    return v;
  };
  p.nodes.forEach((n, i) => {
    const o = objs[i];
    if (n.t === 's') n.v.forEach((x) => o.add(dec(x)));
    else if (n.t === 'm') n.v.forEach(([k, x]) => o.set(dec(k), dec(x)));
    else if (n.t === 'a') n.v.forEach((x, j) => { o[j] = dec(x); });
    else if (n.t === 'o') for (const k of Object.keys(n.v)) o[k] = dec(n.v[k]);
  });
  return dec(p.root);
}

type Stored = Record<string, { meta: Omit<RoundSave, 'data'>; g: { nodes: Node[]; root: unknown } }>;
const mem = new Map<string, RoundSave>();
let loaded = false;
const read = () => {
  if (loaded) return; loaded = true;
  try {
    const s: Stored = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const [k, v] of Object.entries(s)) { const data = decode(v.g); if (typeof data.rnd !== 'function') data.rnd = Math.random; mem.set(k, { ...v.meta, data }); }
  } catch { /* unreadable or unavailable: start empty */ }
};
const write = () => {
  try {
    const s: Stored = {};
    mem.forEach((v, k) => { const { data, ...meta } = v; s[k] = { meta, g: encode(data) }; });
    if (mem.size) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY);
  } catch { /* storage full or unavailable: the save still lives for this session */ }
};
const listeners = new Set<() => void>();

export const roundSaves = {
  get(map: number, diff: string, story?: boolean): RoundSave | undefined { read(); return mem.get(slot(map, diff, story)); },
  has(map: number, story?: boolean): boolean { read(); for (const v of mem.values()) if (v.map === map && !!v.story === !!story) return true; return false; },
  put(s: RoundSave) { read(); mem.set(slot(s.map, s.diff, s.story), s); write(); listeners.forEach((l) => l()); },
  /** Returns the save and removes it, so it can only be loaded once. */
  take(map: number, diff: string, story?: boolean): RoundSave | undefined {
    read(); const k = slot(map, diff, story), s = mem.get(k);
    if (s) { mem.delete(k); write(); listeners.forEach((l) => l()); }
    return s;
  },
  on(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};
