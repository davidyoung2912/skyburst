import React, { useMemo, useState } from 'react';
import { exportSave, importSave, inspectBackup } from './backup';
import { decodeChallenge, decodeGhost, encodeChallenge, MAX_TWISTS } from '../game/sharecode';
import { TWISTS, TWIST_BY_ID, Mods } from '../game/challenges';
import { DIFFICULTIES, getMap } from '../game/maps';
import { lbName, lbOnline, lbUrl, setLbName, setLbUrl } from './leaderboard';
import type { ChalRun } from './GameScreen';
import type { Difficulty } from '../game/types';

type Start = (map: number, diff: Difficulty['id'], waveSet: number | undefined, chal: ChalRun) => void;
const copy = (t: string) => { try { navigator.clipboard.writeText(t); return true; } catch { return false; } };

/** Save backup: export to a code, import from one. */
export function BackupPanel() {
  const [code, setCode] = useState(''), [imp, setImp] = useState(''), [msg, setMsg] = useState('');
  const info = useMemo(() => (imp ? inspectBackup(imp) : null), [imp]);
  return (
    <div className="share-panel">
      <h3>Back up your progress</h3>
      <p className="muted">Your progress lives in this browser. Copy a backup code and keep it somewhere safe, or paste one here to restore it on another device.</p>
      <button className="btn btn-ghost" onClick={() => { const c = exportSave(); setCode(c); setMsg(copy(c) ? 'Copied to Clipboard' : 'Select and Copy the Code Below'); }}>Create Backup Code</button>
      {code && <textarea readOnly rows={3} value={code} onFocus={(e) => e.currentTarget.select()} />}
      <textarea rows={2} placeholder="Paste a backup code to restore" value={imp} onChange={(e) => { setImp(e.target.value); setMsg(''); }} />
      {imp && !info && <small className="warn">That is not a valid backup code.</small>}
      {info && <small>Backup from {info.when.toLocaleString()} · {info.medals} medals. Restoring replaces the progress on this device.</small>}
      <button className="btn btn-play" disabled={!info} onClick={() => { if (!importSave(imp)) setMsg('Could not restore that backup'); }}>Restore Backup</button>
      {msg && <small>{msg}</small>}
    </div>
  );
}

/** Build and play shareable challenges, replay a friend's ghost, and set the leaderboard name. */
export function CodesPanel({ onStart }: { onStart: Start }) {
  const [title, setTitle] = useState('My challenge'), [map, setMap] = useState(0), [diff, setDiff] = useState<Difficulty['id']>('medium');
  const [tw, setTw] = useState<string[]>([]), [made, setMade] = useState(''), [paste, setPaste] = useState(''), [name, setName] = useState(lbName());
  const [url, setUrl] = useState(lbUrl());
  const ch = useMemo(() => decodeChallenge(paste), [paste]), gh = useMemo(() => (ch ? null : decodeGhost(paste)), [paste, ch]);
  const mods = (ids: string[]): Mods => Object.assign({}, ...ids.map((id) => TWIST_BY_ID[id].mods));
  return (
    <div className="chal-body chal-panel share-hub">
      <section className="share-panel">
        <h3>Make a challenge</h3>
        <p className="muted">Pick a map, a difficulty and up to {MAX_TWISTS} twists, then share the code. Anyone who pastes it plays your exact setup.</p>
        <input value={title} maxLength={28} onChange={(e) => setTitle(e.target.value)} aria-label="Challenge title" />
        <div className="share-row">
          <select value={map} onChange={(e) => setMap(Number(e.target.value))} aria-label="Map">{Array.from({ length: 50 }, (_, i) => <option key={i} value={i}>{i + 1}. {getMap(i).name}</option>)}</select>
          <select value={diff} onChange={(e) => setDiff(e.target.value as Difficulty['id'])} aria-label="Difficulty">{DIFFICULTIES.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        </div>
        <div className="share-twists">{TWISTS.map((t) => <button key={t.id} type="button" className={'chip' + (tw.includes(t.id) ? ' on' : '')} aria-pressed={tw.includes(t.id)} title={t.desc} onClick={() => setTw((a) => a.includes(t.id) ? a.filter((x) => x !== t.id) : a.length < MAX_TWISTS ? [...a, t.id] : a)}>{t.name}</button>)}</div>
        <button className="btn btn-ghost" onClick={() => { const c = encodeChallenge({ title, map, diff, waveSet: 400000 + ((map * 7919 + tw.length * 31 + Date.now()) % 500000), twists: tw }); setMade(c); copy(c); }}>Create and Copy Code</button>
        {made && <textarea readOnly rows={2} value={made} onFocus={(e) => e.currentTarget.select()} />}
      </section>
      <section className="share-panel">
        <h3>Play a code</h3>
        <p className="muted">Paste a challenge code, or a ghost code from a friend's results screen to play the same map with their build order shown beside yours.</p>
        <textarea rows={2} placeholder="SKYC1-… or SKYG1-…" value={paste} onChange={(e) => setPaste(e.target.value)} />
        {paste && !ch && !gh && <small className="warn">That code is not valid.</small>}
        {ch && <><small>{ch.title} · {getMap(ch.map).name} · {ch.diff}{ch.twists.length ? ' · ' + ch.twists.map((id) => TWIST_BY_ID[id].name).join(', ') : ''}</small>
          <button className="btn btn-play" onClick={() => onStart(ch.map, ch.diff, ch.waveSet, { kind: 'custom', id: 'custom', title: ch.title, mods: mods(ch.twists), twists: ch.twists })}>Play Challenge</button></>}
        {gh && <><small>{gh.label}'s ghost · {getMap(gh.map).name} · reached round {gh.round}{gh.win ? ' (won)' : ''}</small>
          <button className="btn btn-play" onClick={() => onStart(gh.map, gh.diff, gh.waveSet, { kind: 'custom', id: 'ghost', title: `Ghost of ${gh.label}`, mods: {}, ghost: gh })}>Race the Ghost</button></>}
      </section>
      <section className="share-panel">
        <h3>Leaderboard</h3>
        <p className="muted">{lbOnline() ? 'Online board connected. Unassisted weekly runs are submitted under this name.' : 'Scores stay on this device for now. Set a name so online scores carry it when a board is connected.'}</p>
        <input value={name} maxLength={16} onChange={(e) => { setName(e.target.value); setLbName(e.target.value); }} aria-label="Leaderboard name" />
        <details><summary>Server address (advanced)</summary><input value={url} placeholder="https://example.com/skyburst" onChange={(e) => { setUrl(e.target.value); setLbUrl(e.target.value); }} aria-label="Leaderboard server" /></details>
      </section>
    </div>
  );
}
