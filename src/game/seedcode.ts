// Run codes: a short string that rebuilds the same Mission or Roguelite run (map layout, waves, rule, faction, loadout).
import { LENGTHS, MapLength } from './maps';
import { TOWER_LIST } from './towers';
import { Difficulty } from './types';

export interface RunCode { map: number; diff: Difficulty['id']; len: MapLength; mapSet: number; waveSet: number; mode: 'mission' | 'rogue'; rule?: string; enemy?: string; ids?: string[]; }
const DIFFS: Difficulty['id'][] = ['easy', 'medium', 'hard', 'expert'];
const MODES = ['mission', 'rogue'] as const;

export function encodeRun(r: RunCode): string {
  const ids = (r.ids ?? []).map((id) => TOWER_LIST.findIndex((t) => t.id === id)).filter((i) => i >= 0).map((i) => i.toString(36).padStart(2, '0')).join('');
  const flags = `${DIFFS.indexOf(r.diff)}${LENGTHS.findIndex((l) => l.id === r.len)}${MODES.indexOf(r.mode)}`;
  return ['SKY1', r.map.toString(36), flags, r.mapSet.toString(36), r.waveSet.toString(36), r.rule || '_', r.enemy || '_', ids || '_'].join('-').toUpperCase();
}

/** Returns null when the text is not a valid run code. */
export function decodeRun(text: string): RunCode | null {
  const p = text.trim().toLowerCase().split('-');
  if (p.length !== 8 || p[0] !== 'sky1') return null;
  const map = parseInt(p[1], 36), mapSet = parseInt(p[3], 36), waveSet = parseInt(p[4], 36);
  const [d, l, m] = p[2].split('').map(Number);
  if (!(map >= 0 && map < 50) || !Number.isFinite(mapSet) || !Number.isFinite(waveSet) || !DIFFS[d] || !LENGTHS[l] || !MODES[m]) return null;
  let ids: string[] | undefined;
  if (p[7] !== '_') {
    if (p[7].length % 2) return null;
    ids = [];
    for (let i = 0; i < p[7].length; i += 2) { const t = TOWER_LIST[parseInt(p[7].slice(i, i + 2), 36)]; if (!t) return null; ids.push(t.id); }
  }
  return { map, diff: DIFFS[d], len: LENGTHS[l].id, mapSet, waveSet, mode: MODES[m], rule: p[5] === '_' ? undefined : p[5], enemy: p[6] === '_' ? undefined : p[6], ids };
}
