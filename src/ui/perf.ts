/** Adaptive quality: watches real frame times during play and lowers the canvas resolution (and particle budget)
 *  only when the device cannot hold ~40 fps. It steps back up slowly, and stops trying once that has failed. */
export class QualityGovernor {
  level = 0;
  private buf: number[] = [];
  private bad = 0; private good = 0; private lastChange = 0; private locked = false;
  fps = 0; p95 = 0;
  /** rawMs: time since the previous frame. Returns a new level when it should change. */
  push(rawMs: number, now: number, active: boolean): number | null {
    if (!active || rawMs > 250) { this.buf.length = 0; return null; }   // ignore pauses, tab switches and idle pacing
    this.buf.push(rawMs);
    if (this.buf.length < 60) return null;
    const s = this.buf.slice().sort((a, b) => a - b); this.buf.length = 0;
    this.p95 = s[Math.floor(s.length * 0.95)]; this.fps = 1000 / (s.reduce((a, b) => a + b, 0) / s.length);
    if (this.p95 > 27) { this.bad++; this.good = 0; } else if (this.p95 < 19) { this.good++; this.bad = 0; } else { this.bad = 0; this.good = 0; }
    if (this.bad >= 2 && this.level < 2 && now - this.lastChange > 3000) {
      if (now - this.lastChange < 20000 && this.lastChange > 0 && this.level > 0) this.locked = true;   // stepping up did not hold
      this.level++; this.lastChange = now; this.bad = 0; return this.level;
    }
    if (this.good >= 6 && this.level > 0 && !this.locked && now - this.lastChange > 20000) {
      this.level--; this.lastChange = now; this.good = 0; return this.level;
    }
    return null;
  }
}
export const partCapFor = (level: number) => [2600, 1800, 1200][Math.max(0, Math.min(2, level))];
export const perfEnabled = () => { try { return localStorage.getItem('skyburst-perf') === '1'; } catch { return false; } };
export const togglePerf = () => { try { localStorage.setItem('skyburst-perf', perfEnabled() ? '0' : '1'); } catch { /* ignore */ } return perfEnabled(); };
