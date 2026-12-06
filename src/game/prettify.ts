import { CustomMap, compileCustomMap } from './custommap';
import { W, H } from './maps';
import { MARGIN, SOFT_LEN, laneCurve, lowpass, polyLen, resample, simplify, validate, Pt } from './trackedit';

const curvePts = (l: Pt[], theme: number): Pt[] => { const f = laneCurve(l, theme), o: Pt[] = []; for (let i = 0; i + 1 < f.length; i += 2) o.push([f[i] ?? 0, f[i + 1] ?? 0]); return o; };

/** "Pretty It": rebuild every track as a smoother, more natural route that scores better, without ever making the map less valid.
 *  It tries a batch of randomised versions (gentle organic wobble, wider bends, a bit more road when the track is short),
 *  throws away any that break a rule, and keeps the one the map scorer likes best. Pressing it again rolls a different set. */
export interface PrettyResult { spec: CustomMap; changed: boolean; note: string; before: number; after: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const errCount = (s: CustomMap) => validate(s).filter((i) => i.level === 'error').length;
const warnCount = (s: CustomMap) => validate(s).filter((i) => i.level === 'warn').length;
/** compileCustomMap caches by id + edited stamp, so every candidate gets its own throw-away stamp. */
let stamp = 0;
function scoreOf(s: CustomMap): number { try { return compileCustomMap({ ...s, id: -7, edited: ++stamp }).score ?? -99; } catch { return -99; } }

/** One lane, re-drawn: dense samples of the rendered curve, softened, then a low-frequency sideways drift that fades out at both ends. */
function variant(l: Pt[], theme: number, amp: number, meander: number, smoothPasses: number): Pt[] {
  const base = resample(curvePts(l, theme), 24);
  let p = lowpass(base, 2, smoothPasses);
  const len = polyLen(p);
  const ph1 = Math.random() * 6.28, ph2 = Math.random() * 6.28, per1 = 260 + Math.random() * 260, per2 = 150 + Math.random() * 120;
  const out: Pt[] = p.map((q, i) => {
    if (i === 0 || i === p.length - 1) return q;
    const a = p[i - 1], b = p[i + 1]; let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const s = (i / (p.length - 1)) * len, fade = Math.min(1, s / 110, (len - s) / 110);
    const off = fade * (amp * (Math.sin(s / per1 * 6.28 + ph1) * 0.7 + Math.sin(s / per2 * 6.28 + ph2) * 0.3) + meander * Math.sin(s / 170 * 6.28 + ph2));
    return [clamp(q[0] - ty * off, MARGIN + 6, W - MARGIN - 6), clamp(q[1] + tx * off, MARGIN + 6, H - MARGIN - 6)] as Pt;
  });
  p = lowpass(out, 1, 1);
  return simplify(p, 5).map((q): Pt => [Math.round(q[0]), Math.round(q[1])]);
}

export function prettify(spec: CustomMap, tries = 22, climb = 36): PrettyResult {
  const before = scoreOf(spec), e0 = errCount(spec), w0 = warnCount(spec);
  if (!spec.lanes.length) return { spec, changed: false, note: 'Draw a track first.', before, after: before };
  type Cand = { spec: CustomMap; e: number; w: number; sc: number };
  const rate = (cand: CustomMap): Cand | null => { const e = errCount(cand); if (e > e0) return null; return { spec: cand, e, w: warnCount(cand), sc: scoreOf(cand) }; };
  const better = (a: Cand, b: Cand | null) => !b || a.e < b.e || (a.e === b.e && (a.sc > b.sc + 1e-6 || (Math.abs(a.sc - b.sc) <= 1e-6 && a.w < b.w)));
  let best: Cand | null = null;
  // stage 1: a batch of whole-track rewrites (wobble, squeeze the bends closer together so towers see more road, lengthen short tracks)
  for (let t = 0; t < tries; t++) {
    const gentle = t === 0;                                     // candidate 0 is pure smoothing, the safe fallback
    const squeeze = gentle ? 1 : (t % 4 === 0 ? 1 : 0.58 + Math.random() * 0.38), onX = t % 2 === 1;
    const lanes = spec.lanes.map((l) => {
      const len = polyLen(curvePts(l, spec.theme));
      const short = len < SOFT_LEN, amp = gentle ? 0 : 6 + Math.random() * 26;
      const meander = gentle || !short ? 0 : Math.min(55, (SOFT_LEN - len) / 16) * (0.6 + Math.random() * 0.6);
      const v = variant(l, spec.theme, amp, meander, gentle ? 2 : 1 + (t % 3));
      if (squeeze === 1) return v;
      const cy = H / 2, cx = W / 2;
      return v.map((q, i): Pt => (i === 0 || i === v.length - 1 ? q : onX ? [Math.round(clamp(cx + (q[0] - cx) * squeeze, MARGIN + 6, W - MARGIN - 6)), q[1]] : [q[0], Math.round(clamp(cy + (q[1] - cy) * squeeze, MARGIN + 6, H - MARGIN - 6))]));
    });
    const c = rate({ ...spec, lanes }); if (c && better(c, best)) best = c;
  }
  if (!best) return { spec, changed: false, note: 'Could not smooth this layout without breaking a rule. Try Undo on your last change, then Pretty It again.', before, after: before };
  // stage 2: hill climb. Nudge one corner at a time and keep it only if the map still passes every rule and scores higher.
  for (let k = 0; k < climb; k++) {
    const li = Math.floor(Math.random() * best.spec.lanes.length), l = best.spec.lanes[li];
    if (l.length < 4) continue;
    const i = 1 + Math.floor(Math.random() * (l.length - 2)), r = 14 + Math.random() * 34, a = Math.random() * 6.283;
    const moved = l.map((q, j): Pt => (j === i ? [Math.round(clamp(q[0] + Math.cos(a) * r, MARGIN + 6, W - MARGIN - 6)), Math.round(clamp(q[1] + Math.sin(a) * r, MARGIN + 6, H - MARGIN - 6))] : q));
    const c = rate({ ...best.spec, lanes: best.spec.lanes.map((x, j) => (j === li ? moved : x)) });
    if (c && c.e <= best.e && c.sc > best.sc + 1e-6) best = c;
  }
  const after = best.sc, gain = after - before;
  const note = gain > 0.01 ? `Prettied: smoother bends and a better layout (score ${before.toFixed(1)} to ${after.toFixed(1)}). Press again for a different take.`
    : best.e < e0 || best.w < w0 ? 'Prettied: smoother bends, and fewer problems. Press again for a different take.'
    : 'Prettied: smoother bends. This layout already scores about as well as it can. Press again for a different take.';
  return { spec: best.spec, changed: true, note, before, after };
}
