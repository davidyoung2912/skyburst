import { getOriginalMap, getMap, LARGE_MAPS } from '../src/game/maps';
import PRE from '../src/game/premaps.json';
// Maps read back from premaps.json must re-encode to exactly the file's bytes: nothing lost on the way.
const enc = (v: unknown): unknown => {
  if (v instanceof Float32Array) return { $f32: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') };
  if (v instanceof Uint8Array) return { $u8: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') };
  if (Array.isArray(v)) return v.map(enc);
  if (v && typeof v === 'object') { const o: Record<string, unknown> = {}; for (const [k, x] of Object.entries(v)) if (x !== undefined) o[k] = enc(x); return o; }
  return v;
};
const t0 = performance.now();
const maps = [...Array.from({ length: 50 }, (_, i) => getOriginalMap(i)), ...LARGE_MAPS.map((L) => getMap(L.id))];
const ms = performance.now() - t0;
const bad = maps.filter((m) => JSON.stringify(enc(m)) !== JSON.stringify((PRE as any)[m.idx]));
console.log(`loaded ${maps.length} maps in ${ms.toFixed(0)} ms; mismatches: ${bad.length}`);
