const KEY = 'skyburst-v1';
/** waveSets is keyed by "map:difficulty" — every map/difficulty pair keeps its own fixed balloon sequence until shuffled. */
export interface Save { goalsOff?: boolean; allTowers?: boolean; shop?: string[]; medals: Record<number, string[]>; sfx: boolean; music: boolean; unlockAll: boolean; buildPause: 'none' | 'half' | 'full'; pdv?: number; waveSets: Record<string, number>; mapSet: number; reduceMotion?: boolean; haptics?: boolean; bonusOff?: boolean; raidersOff?: boolean; bigText?: boolean; calmColors?: boolean; momFreq?: 'off' | 'rare' | 'normal' | 'busy' | 'chaos'; momOff?: string[]; raidFreq?: 'rare' | 'normal' | 'often'; quizOff?: boolean; gameSpeed?: number; autoNext?: number; confirmSell?: boolean; earlyMode?: 'off' | 'normal' | 'boost'; rewardSize?: 'small' | 'normal' | 'big'; allUpgrades?: boolean; towerXp?: Record<string, number>; briefing?: 'first' | 'always' | 'never'; comboPay?: 'auto' | 'off' | 'rare' | 'light' | 'classic'; perfectMedals?: 'auto' | 'off' | 'on'; tapForgive?: 'small' | 'normal' | 'large'; autoPick?: 'off' | 'on'; warnTime?: 'short' | 'normal' | 'long'; slowMo?: boolean; tapLarge?: boolean; floatText?: 'all' | 'key' | 'off'; profiles?: Record<string, Record<string, unknown>>; dif?: Partial<{ lives: number; cash: number; hp: number; speed: number; cost: number; sell: number; leak: number; start: number; rounds: number; boss: number; camo: number; raidHp: number; heroXp: number; pace: number }>; }
const def: Save = { medals: {}, sfx: true, music: false, unlockAll: false, buildPause: 'full', pdv: 2, waveSets: {}, mapSet: 0 };
const wsKey = (idx: number, diff: string) => `${idx}:${diff}`;
export const waveSetOf = (s: Save, idx: number, diff: string) => s.waveSets?.[wsKey(idx, diff)] ?? 0;
export const shuffleWaves = (s: Save, idx: number, diff: string): Save => ({ ...s, waveSets: { ...s.waveSets, [wsKey(idx, diff)]: waveSetOf(s, idx, diff) + 1 } });
export function load(): Save {
  try { const s = localStorage.getItem(KEY); if (s) { const raw = JSON.parse(s); const o = { ...def, ...raw, music: false, unlockAll: !!raw.unlockAll, allTowers: raw.allTowers ?? (Object.keys(raw.medals ?? {}).length > 0) }; if (o.pdv !== 2) { o.pdv = 2; o.buildPause = 'full'; } return o; } } catch { /* storage unavailable */ }
  return { ...def };
}
export function save(s: Save) { if ((window as any).__wiped) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } }
export function isUnlocked(s: Save, idx: number) {
  if (s.unlockAll || idx === 0) return true;
  // larger maps: the 1.5x board opens after the third map is cleared, the 2x board after the 1.5x one
  if (idx === 500) return (s.medals[2]?.length ?? 0) > 0;
  if (idx === 501) return (s.medals[500]?.length ?? 0) > 0;
  return (s.medals[idx - 1]?.length ?? 0) > 0;
}
