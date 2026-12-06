// Bundled and run by scripts/premaps.mjs: generates the default-set maps once and writes them as JSON.
(globalThis as any).__NO_PREMAPS__ = true;   // always generate from scratch here, never read the file we are writing
import { getOriginalMap, getMap, LARGE_MAPS } from '../src/game/maps';

const enc = (v: unknown): unknown => {
  if (v instanceof Float32Array) return { $f32: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') };
    if (v instanceof Uint8Array) return { $u8: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64') };
  if (Array.isArray(v)) return v.map(enc);
  if (v && typeof v === 'object') { const o: Record<string, unknown> = {}; for (const [k, x] of Object.entries(v)) if (x !== undefined) o[k] = enc(x); return o; }
  return v;
};

const out: Record<string, unknown> = {};
for (let i = 0; i < 50; i++) out[i] = enc(getOriginalMap(i));
for (const L of LARGE_MAPS) out[L.id] = enc(getMap(L.id));
process.stdout.write(JSON.stringify(out));
