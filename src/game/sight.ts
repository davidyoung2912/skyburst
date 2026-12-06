import type { SightBlocker } from './types';

/** Attack kinds that need a clear line to the target. Lobbed, global, on-track and unit attacks ignore blockers. */
export const DIRECT_ATTACKS = new Set(['proj', 'sweep', 'harpoon', 'missile', 'lockbeam', 'rail', 'beam', 'wisp', 'flame', 'chain']);

/** Shortest distance between segments AB and CD (0 when they cross). */
export function segSegDist(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): number {
  const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy;
  const den = d1x * d2y - d1y * d2x;
  if (den !== 0) {
    const t = ((cx - ax) * d2y - (cy - ay) * d2x) / den, u = ((cx - ax) * d1y - (cy - ay) * d1x) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0;
  }
  const pt = (px: number, py: number, x0: number, y0: number, x1: number, y1: number) => {
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1;
    const k = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2));
    return Math.hypot(px - (x0 + vx * k), py - (y0 + vy * k));
  };
  return Math.min(pt(ax, ay, cx, cy, dx, dy), pt(bx, by, cx, cy, dx, dy), pt(cx, cy, ax, ay, bx, by), pt(dx, dy, ax, ay, bx, by));
}

/** Is the straight line from (x0,y0) to (x1,y1) cut by any blocker? */
export function lineBlocked(sight: SightBlocker[] | undefined, x0: number, y0: number, x1: number, y1: number): boolean {
  if (!sight) return false;
  for (const s of sight) if (segSegDist(x0, y0, x1, y1, s.x0, s.y0, s.x1, s.y1) < s.w) return true;
  return false;
}
