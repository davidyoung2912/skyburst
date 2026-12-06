// Save backup: the two stored records as one text code, so progress can move between devices or survive a cleared browser.
const KEYS = ['skyburst-progress-v1', 'skyburst-v1', 'skyburst-maps-v1'] as const;   // the third (your own maps) is optional
const PREFIX = 'SKYSAVE1-';
const enc = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function exportSave(): string {
  const o: Record<string, unknown> = { t: Date.now() };
  for (const k of KEYS) { try { const v = localStorage.getItem(k); if (v) o[k] = JSON.parse(v); } catch { /* skip */ } }
  return PREFIX + enc(JSON.stringify(o));
}

export interface BackupInfo { when: Date; medals: number; hasProgress: boolean }
/** Validate a backup without applying it. */
export function inspectBackup(text: string): BackupInfo | null {
  try {
    const t = text.trim();
    if (!t.startsWith(PREFIX)) return null;
    const o = JSON.parse(dec(t.slice(PREFIX.length)));
    if (typeof o !== 'object' || !o || (!o[KEYS[0]] && !o[KEYS[1]])) return null;
    const medals = Object.values((o[KEYS[1]]?.medals ?? {}) as Record<string, unknown[]>).reduce((a, v) => a + (Array.isArray(v) ? v.length : 0), 0);
    return { when: new Date(Number(o.t) || Date.now()), medals, hasProgress: !!o[KEYS[0]] };
  } catch { return null; }
}

/** Write a backup over the current save and reload. Returns false if the text is not a valid backup. */
export function importSave(text: string): boolean {
  if (!inspectBackup(text)) return false;
  try {
    const o = JSON.parse(dec(text.trim().slice(PREFIX.length)));
    (window as any).__wiped = true;           // stop the running app writing its old state back over the import
    for (const k of KEYS) if (o[k]) localStorage.setItem(k, JSON.stringify(o[k]));
    location.reload();
    return true;
  } catch { return false; }
}
