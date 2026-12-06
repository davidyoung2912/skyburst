import { TOWER_LIST } from '../game/towers';
import { IntelData } from '../ui/IntelPanel';

const B5 = ['red', 'blue', 'green', 'yellow', 'pink'];
const SEEK = ['sk_ranged', 'sk_siege', 'sk_arcane', 'sk_tech', 'sk_trap', 'sk_support'];

/** What each arcade game puts on screen, for the ? field guide. */
export function arcadeIntel(id: string, mode: string): IntelData {
  const b = (ids: string[], towers: string[] = []): IntelData => ({ balloons: ids, towers: towers.map((t) => ({ id: t })) });
  switch (id) {
    case 'rush': return b([...B5, 'black', ...(mode === 'fuse' ? ['fuse'] : []), ...(mode === 'mirage' ? ['mirage'] : [])]);
    case 'slicer': return b([...B5, 'lead', 'black']);
    case 'towerpop': return b([...B5, 'purple', 'white', 'black', 'zebra', 'rainbow', 'ceramic', 'lead'], ['needle', 'cannon', 'coil', 'glaive', 'rail', 'saw']);
    case 'siege': return b(['blimp', 'ceramic', 'rainbow']);
    case 'match': return b([...B5, 'purple']);
    case 'darts': return b(['red', 'lead'], ['needle']);
    case 'pump': return b(['pink']);
    case 'memory': return b(['red', 'blue', 'green', 'yellow']);
    case 'breakout': return b([...B5, 'ceramic', 'lead']);
    case 'dash': return b(['lead', 'speedster']);
    case 'orbit': return b(['red', 'zebra', 'ceramic', 'speedster'], ['needle']);
    case 'serpent': return b(['regen', 'lead', ...B5]);
    case 'beat': return b(['blue', 'green', 'yellow']);
    case 'chain': return b(['black', ...B5]);
    case 'whack': return b([...B5, 'white', 'black']);
    case 'emp': return b([...SEEK, ...B5], (['ranged', 'siege', 'arcane', 'tech', 'area', 'support'] as const).map((c) => [...TOWER_LIST].filter((q) => q.cat === c).sort((a, q) => a.cost - q.cost)[0].id));
    case 'mirage': return b(['pink', 'mirage']);
    case 'roulette': return b(['gilded']);
    case 'heist': return b(['pilferer']);
    case 'lockpick': return b(['lead']);
    case 'raid': return b(['lead']);
    case 'vault': return b(['lead']);
    case 'sorter': return b(['red', 'blue', 'green', 'yellow', 'glass', 'zebra']);
    case 'juggle': return b([...B5, 'lead']);
    case 'mirror': return b([...B5, 'lead']);
    default: return b(B5);
  }
}
