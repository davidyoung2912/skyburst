// Node shims and a seedable Math.random. Import this FIRST in every entry point.
// The engine calls Math.random in ~220 places; replacing it per run is what makes a run repeatable.
const g: any = globalThis;
g.HTMLElement ??= class {};
const mem = new Map<string, string>();
g.localStorage ??= { getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null), setItem: (k: string, v: string) => { mem.set(k, String(v)); }, removeItem: (k: string) => { mem.delete(k); }, clear: () => mem.clear() };

export function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Make Math.random deterministic from `seed`. Call before constructing each Game. */
export function seedRandom(seed: number) { Math.random = mulberry32(seed >>> 0); }
export function hash32(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
