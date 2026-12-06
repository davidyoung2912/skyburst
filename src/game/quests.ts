import { startersFor } from '../ui/meta';
import { STYLES } from './styles';
import { BALLOONS } from './balloons';
import { TOWERS } from './towers';
import type { Difficulty } from './types';
import type { Mods } from './challenges';

/**
 * Authored mini-quests: one per map style. A fixed starting roster, 20 rounds on Easy, and the style's own curriculum,
 * so the run teaches that style's signature balloons and the towers that answer them. Each is just a rule set.
 */
export interface QuestDef { id: string; name: string; blurb: string; map: number; diff: Difficulty['id']; mods: Mods; }

export const QUESTS: QuestDef[] = STYLES.map((s, i) => {
  const map = i * 5, ids = startersFor(map).filter((t) => TOWERS[t]);
  const sig = s.signature.slice(0, 3).map((b) => BALLOONS[b]?.name ?? b).join(', ');
  return {
    id: 'q' + String(i + 1).padStart(2, '0'), name: s.name + ' Primer', map, diff: 'easy' as const,
    blurb: `${s.tagline}. Twenty rounds with the ${ids.length} towers this style starts with. Learn: ${sig}.`,
    mods: { styled: true, ids, rounds: 20 },
  };
});
