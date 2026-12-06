// Leaderboard groundwork. Today scores stay on the device; the day a backend exists, point LB_URL at it and the same calls go online.
//
// Expected server contract (any small service can implement it):
//   POST {url}/scores            body: Entry                    -> 200 {rank:number}
//   GET  {url}/scores?week=KEY   -> 200 Entry[]  (best first, max 50)
import { progress } from './progress';

export interface Entry { week: string; name: string; score: number; round: number; lives: number; win: boolean; brutal: boolean; ts: number; assisted: false }
export interface Board { source: 'local' | 'online'; entries: Entry[]; note: string }

const URL_KEY = 'skyburst-lb-url', NAME_KEY = 'skyburst-lb-name';
const get = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

export const lbUrl = () => ((window as any).SKYBURST_LB_URL as string | undefined) || get(URL_KEY);
export const setLbUrl = (u: string) => set(URL_KEY, u.trim().replace(/\/+$/, ''));
export const lbName = () => get(NAME_KEY) || 'Player';
export const setLbName = (n: string) => set(NAME_KEY, n.trim().slice(0, 16) || 'Player');
export const lbOnline = () => !!lbUrl();

const withTimeout = <T,>(p: Promise<T>, ms = 4000) => Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

/** Send a finished, unassisted weekly run. Local bests are already stored by progress; this only adds the online copy. */
export async function submitScore(e: Omit<Entry, 'name' | 'ts' | 'assisted'>): Promise<boolean> {
  const url = lbUrl();
  if (!url) return false;
  try {
    const r = await withTimeout(fetch(url + '/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...e, name: lbName(), ts: Date.now(), assisted: false }) }));
    return r.ok;
  } catch { return false; }
}

/** The board for a week: the online one when configured and reachable, otherwise this device's own best. */
export async function loadBoard(week: string, brutal = false): Promise<Board> {
  const url = lbUrl();
  if (url) {
    try {
      const r = await withTimeout(fetch(`${url}/scores?week=${encodeURIComponent(week + (brutal ? ':brutal' : ''))}`));
      if (r.ok) return { source: 'online', entries: ((await r.json()) as Entry[]).slice(0, 50), note: 'Online board' };
    } catch { /* fall through */ }
  }
  const key = week + (brutal ? ':brutal' : ''), best = progress.get().chal.weekly[key] ?? 0;
  const entries: Entry[] = best > 0 ? [{ week, name: lbName(), score: best, round: Math.floor(best / 100) % 1000, lives: 0, win: best >= 1000, brutal, ts: 0, assisted: false }] : [];
  return { source: 'local', entries, note: url ? 'Online board unreachable. Showing this device.' : 'This device only. An online board can be connected later.' };
}
