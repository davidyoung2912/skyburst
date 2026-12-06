import { BALLOONS } from './balloons';
import { computeStats, TOWERS } from './towers';
import { vsBalloon } from './intel';
import { lenRounds, getMap, FEATURE_INFO } from './maps';
import { genStyledSchedule, curriculum } from './styledWaves';
import { withPace as wavePace } from './waves';
import { draftRounds } from './drafts';
import { styleOfMap, StyleProfile } from './styles';
import { startersFor } from '../ui/meta';
import type { Difficulty } from './types';
import type { MapLength } from './maps';

/** Everything the pre-map briefing shows, derived from the real schedule so it is always accurate. */
export interface BriefBalloon { id: string; name: string; first: number; test: number | null; role: 'ladder' | 'signature' | 'borrowed' | 'blimp' | 'boss'; flags: string[]; counters: string[] }
/** Matches BASE_SPEED in engine.ts: pixels per second for a speed-1 balloon. */
const TRACK_BASE_SPEED = 70;
export type Rating = 'strong' | 'ok' | 'weak';
export interface Briefing {
  style: StyleProfile; total: number; balloons: BriefBalloon[]; drafts: number[];
  starters: { id: string; rating: Rating }[]; features: { name: string; tip: string }[]; lanes: number;
  /** Seconds a plain red balloon takes to walk the shortest and longest road (track length is most of what makes a map hard). */
  trackSecs: [number, number];
}

const flagsOf = (id: string): string[] => {
  const d = BALLOONS[id]; if (!d) return [];
  return [d.camo && 'camo', d.regen && 'regrows', d.armor && 'armor', d.shield && 'shield', d.heal && 'heals', d.noSlow && 'unslowable', ...d.immune.map((x) => x + '-proof'), d.speed >= 3.5 && 'fast'].filter(Boolean) as string[];
};

export function briefingFor(mapIdx: number, diff: Difficulty['id'], len: MapLength = 'normal', waveSet = 0, pace = 1, roundsMul = 1): Briefing {
  const style = styleOfMap(mapIdx), total = Math.max(5, Math.round(lenRounds(diff, len) * roundsMul)), map = getMap(mapIdx), lanes = map.entries.length;
  const sched = wavePace(pace * (diff === 'easy' ? 0.88 : 1), () => genStyledSchedule(total, mapIdx, lanes, waveSet));
  const cur = curriculum(mapIdx, total);
  const first = new Map<string, number>();
  sched.forEach((p, i) => p.groups.forEach((g) => { if (!first.has(g.type)) first.set(g.type, i + 1); }));
  const ladder = new Set(['red', 'blue', 'green', 'yellow', 'pink']);
  const balloons: BriefBalloon[] = [...first.entries()].sort((a, b) => a[1] - b[1]).map(([id, r]) => {
    const d = BALLOONS[id];
    const role: BriefBalloon['role'] = ladder.has(id) ? 'ladder' : d.mini || id === 'behemoth' ? 'boss' : d.blimp ? 'blimp' : style.signature.includes(id) ? 'signature' : 'borrowed';
    return { id, name: d.name, first: r, test: cur.test.get(id) ?? null, role, flags: flagsOf(id), counters: style.answers[id] ?? [] };
  });
  const sigs = style.signature.filter((id) => first.has(id) && BALLOONS[id]);
  const answerSet = new Set(Object.values(style.answers).flat());
  const starters = startersFor(mapIdx).map((id) => {
    const t = TOWERS[id];
    const hits = sigs.filter((b) => [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3]].some((ti) => vsBalloon(computeStats(t, ti), BALLOONS[b]) > 0));
    const base = sigs.filter((b) => vsBalloon(computeStats(t, [0, 0, 0]), BALLOONS[b]) > 0);
    const rating: Rating = !sigs.length || (t.cat === 'support' && !answerSet.has(id)) ? 'ok' : hits.length === 0 || base.length === 0 && !answerSet.has(id) ? 'weak' : answerSet.has(id) && base.length >= sigs.length / 2 ? 'strong' : 'ok';
    return { id, rating };
  });
  const features = map.features.map((f) => ({ name: FEATURE_INFO[f].name, tip: FEATURE_INFO[f].tip }));
  const redV = BALLOONS.red.speed * TRACK_BASE_SPEED, lens = map.paths.map((p) => p.len / redV);
  return { style, total, balloons, drafts: draftRounds(total), starters, features, lanes, trackSecs: [Math.round(Math.min(...lens)), Math.round(Math.max(...lens))] };
}
