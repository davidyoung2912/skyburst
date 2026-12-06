// Offline layout search: for each map of the original pack, score many candidate layouts and record the winner.
// Run: npx esbuild scripts/pickseeds.ts --bundle --platform=node --outfile=/tmp/pick.cjs && node /tmp/pick.cjs [N]
import { writeFileSync } from 'fs';
import { searchLayout, buildMap, mapFeatures, layoutSig, sigSimilarity } from '../src/game/maps';
import { BEST_J } from '../src/game/bestseeds';
const N = +(process.argv[2] ?? 120);
const out: Record<number, number> = {};
// occupancy signature: which 50px squares the roads touch; used to keep neighbouring maps from looking alike
const sig = (m: any) => layoutSig(m.paths);
const jac = sigSimilarity;
const sigs: Set<number>[] = [];
const t0 = Date.now();
const A = +(process.argv[3] ?? 0), B = +(process.argv[4] ?? 50);
for (let k = Math.max(0, A - 8); k < A; k++) sigs.push(sig(buildMap(k, 1337 + k * 7919, { j: BEST_J[k] ?? 0 })));
for (let idx = A; idx < B; idx++) {
  const seed = 1337 + idx * 7919;
  const r = searchLayout(idx, seed, N);
  // the winner must keep every feature the map is meant to have (a layout can lose one when its gadget does not fit)
  const need = mapFeatures(idx); let pick = r[0], tried = 0, lost = 0, pickSig: Set<number> | null = null, bestAdj = -1e9, kept = 0;
  for (const c of r) {
    const m = buildMap(idx, seed, { j: c.j }); tried++;
    const miss = need.filter((f) => !m.features.includes(f)).length;
    if (miss) { if (tried === 1) lost = miss; if (tried >= N) break; continue; }
    const g = sig(m);
    // similarity to the previous 6 maps (any mirror) is a penalty, so a world does not repeat one shape
    let sim = 0; for (const o of sigs.slice(-8)) sim = Math.max(sim, jac(g, o));
    const adj = c.score - 10 * Math.max(0, sim - 0.26);
    if (adj > bestAdj) { bestAdj = adj; pick = c; pickSig = g; }
    if (++kept >= 40) break;   // the 25 best-scoring valid layouts are considered
  }
  if (pickSig) sigs.push(pickSig);
  out[idx] = pick.j;
  console.log(idx, 'best j', pick.j, pick.score.toFixed(2), 'skipped', tried - 1, 'ofwhich-lost', lost, 'plain', r.find((x) => x.j === 0)!.score.toFixed(2), Math.round((Date.now() - t0) / 1000) + 's');
}
writeFileSync(`/tmp/pick_${A}.json`, JSON.stringify(out));
