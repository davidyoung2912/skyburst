// Share codes for community play. No server is needed: a code carries everything required to rebuild the thing.
//   SKYC1-…  a custom challenge (map, difficulty, wave seed, twists, a title)
//   SKYG1-…  a ghost: the build order of a finished run, to replay beside your own
import { TWIST_BY_ID } from './challenges';
import { TOWER_LIST } from './towers';
import type { Difficulty } from './types';
import { CustomMap, sanitize } from './custommap';
import { validate } from './trackedit';

const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
const DIFFS: Difficulty['id'][] = ['easy', 'medium', 'hard', 'expert'];

// ───── custom challenge ─────
export interface ChallengeCode { title: string; map: number; diff: Difficulty['id']; waveSet: number; twists: string[] }
export const MAX_TWISTS = 4;

export function encodeChallenge(c: ChallengeCode): string {
  const body = [c.title.slice(0, 28), c.map, DIFFS.indexOf(c.diff), c.waveSet, c.twists.slice(0, MAX_TWISTS).join('.')].join('|');
  return 'SKYC1-' + b64(body);
}
export function decodeChallenge(text: string): ChallengeCode | null {
  try {
    const t = text.trim();
    if (!/^skyc1-/i.test(t)) return null;
    const [title, map, d, ws, tw] = unb64(t.slice(6)).split('|');
    const m = Number(map), di = Number(d), w = Number(ws);
    const twists = (tw ? tw.split('.') : []).filter((id) => TWIST_BY_ID[id]).slice(0, MAX_TWISTS);
    if (!(m >= 0 && m < 50) || !DIFFS[di] || !Number.isFinite(w) || w < 0) return null;
    return { title: (title || 'Shared challenge').slice(0, 28), map: m, diff: DIFFS[di], waveSet: w, twists };
  } catch { return null; }
}

// ───── ghost ─────
/** One build step. k: p = placed, u = upgraded (path in `a`), s = sold. */
export interface GhostEv { r: number; k: 'p' | 'u' | 's'; id: string; x: number; y: number; a?: number }
export interface Ghost { map: number; diff: Difficulty['id']; waveSet: number; round: number; win: boolean; label: string; ev: GhostEv[] }
export const MAX_GHOST_EVENTS = 220;

export function encodeGhost(g: Ghost): string {
  const idx = (id: string) => TOWER_LIST.findIndex((t) => t.id === id).toString(36);
  const ev = g.ev.slice(0, MAX_GHOST_EVENTS).map((e) => [e.r.toString(36), e.k, idx(e.id), Math.round(e.x / 4).toString(36), Math.round(e.y / 4).toString(36), e.a ?? ''].join(',')).join(';');
  return 'SKYG1-' + b64([g.label.slice(0, 20), g.map, DIFFS.indexOf(g.diff), g.waveSet, g.round, g.win ? 1 : 0, ev].join('|'));
}
export function decodeGhost(text: string): Ghost | null {
  try {
    const t = text.trim();
    if (!/^skyg1-/i.test(t)) return null;
    const [label, map, d, ws, round, win, ev] = unb64(t.slice(6)).split('|');
    const m = Number(map), di = Number(d);
    if (!(m >= 0 && m < 50) || !DIFFS[di]) return null;
    const events: GhostEv[] = [];
    for (const part of (ev || '').split(';')) {
      if (!part) continue;
      const [r, k, id, x, y, a] = part.split(',');
      const def = TOWER_LIST[parseInt(id, 36)];
      if (!def || !['p', 'u', 's'].includes(k)) return null;
      events.push({ r: parseInt(r, 36), k: k as GhostEv['k'], id: def.id, x: parseInt(x, 36) * 4, y: parseInt(y, 36) * 4, a: a === '' || a === undefined ? undefined : Number(a) });
      if (events.length >= MAX_GHOST_EVENTS) break;
    }
    return { label: label || 'Friend', map: m, diff: DIFFS[di], waveSet: Number(ws) || 0, round: Number(round) || 0, win: win === '1', ev: events };
  } catch { return null; }
}

/** Towers standing in a ghost at the start of a round, after replaying its build log up to that round. */
export function ghostBoard(g: Ghost, round: number): { id: string; x: number; y: number; tier: number }[] {
  const out: { id: string; x: number; y: number; tier: number; key: string }[] = [];
  for (const e of g.ev) {
    if (e.r > round) break;
    const key = e.id + ':' + e.x + ':' + e.y;
    if (e.k === 'p') out.push({ id: e.id, x: e.x, y: e.y, tier: 0, key });
    else if (e.k === 'u') { const t = out.find((o) => o.key === key); if (t) t.tier++; }
    else { const i = out.findIndex((o) => o.key === key); if (i >= 0) out.splice(i, 1); }
  }
  return out;
}

// ───── custom map ─────
//   SKYM1-…  a player-made map: style, tier, seed, tracks and water. Decor is rebuilt from the seed.
export function encodeMap(m: CustomMap): string {
  return 'SKYM1-' + b64(JSON.stringify([m.name, m.theme, m.tier, m.seed, m.lanes, m.water.map((w) => [w.x, w.y, w.rx, w.ry, Math.round(w.rot * 1000) / 1000]), m.parts ?? null, m.decor ?? null, m.detours ?? null]));
}
/** A pasted code is untrusted input: every field is clamped by sanitize() and the map must pass the same rules as the editor. */
export function decodeMap(text: string): CustomMap | null {
  try {
    const t = text.trim();
    if (!/^skym1-/i.test(t) || t.length > 20000) return null;
    const [name, theme, tier, seed, lanes, water, parts, decor, detours] = JSON.parse(unb64(t.slice(6)));
    const m = sanitize({ v: 1, id: 1000, name, theme, tier, seed, lanes, water: (water ?? []).map((w: number[]) => ({ x: w[0], y: w[1], rx: w[2], ry: w[3], rot: w[4] })), parts: parts ?? undefined, decor: decor ?? undefined, detours: detours ?? undefined, created: Date.now(), edited: Date.now() });
    if (!m) return null;
    return validate(m).some((i) => i.level === 'error') ? null : m;
  } catch { return null; }
}
