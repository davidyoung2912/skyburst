import { progress } from './progress';
import { decodeRun, RunCode } from '../game/seedcode';
import { CARD_BY_ID } from '../game/mission';
import { AmbientBg } from './AmbientBg';
import { CardStats } from './CardStats';
import { InstStatsModal, StatScope } from './InstStatsModal';
import { MapsStatsModal } from './MapsStatsModal';
import { useScreenTips, useTipWhen } from './useTips';
import { useDragScroll } from './dragScroll';
import React, { useEffect, useRef, useState } from 'react';
import { DIFFICULTIES, FEATURE_INFO, getMap, getMapSet, LARGE_MAPS, largeInfo, THEMES } from '../game/maps';
import { buildBackground } from '../game/sprites';
import { audio } from '../game/audio';
import { CUSTOM_BASE, Difficulty } from '../game/types';
import { LENGTHS, lenRounds, MapLength } from '../game/maps';
import { missionFor, PLAY_MODES, PlayMode, SLOT_NAME } from '../game/mission';
import { Back, Close, Lock, Shuffle, Star } from './icons';
import { RegenMaps } from './RegenMaps';
import { ResetGameModalButton } from './ResetGame';
import { buyPerk, hasPerk, mapsCleared, medalsEarned, medalsFree, PER_CLEAR, PERKS, ROSTER_SIZE, STARTERS, TOTAL_MAPS } from './meta';
import { isUnlocked, Save, shuffleWaves, waveSetOf } from './store';
import { Ai, DiffIcon } from './AnimIcons';
import { roundSaves, RoundSave } from '../game/roundsave';
import { decodeMap, encodeMap } from '../game/sharecode';
import { customCount, newId, saveCustom, getCustomSpec, deleteCustom, duplicateCustom, listCustom, MAX_MAPS, onMapsChanged, TIER_NAMES } from '../game/custommap';

const thumbs = new Map<string, string>();
let thumbHold = false;   // true while the map details panel opens: background previews wait
/** Generate map layouts one per idle slice (each is a small search), so opening Map Select later has nothing heavy left to do. */
export function warmMaps(ids: number[]): () => void {
  let i = 0, dead = false;
  const ric: (cb: () => void) => number = (window as any).requestIdleCallback ? (cb) => (window as any).requestIdleCallback(cb, { timeout: 250 }) : (cb) => window.setTimeout(cb, 60);
  const step = () => { if (dead || i >= ids.length) return; try { getMap(ids[i++]); } catch { /* ignore */ } ric(step); };
  ric(step);
  return () => { dead = true; };
}
/** Build map thumbnails one per idle slice so no single task blocks a frame. Safe to call repeatedly. */
export function warmThumbs(ids: number[], done?: () => void): () => void {
  let i = 0, dead = false;
  const ric: (cb: () => void) => number = (window as any).requestIdleCallback
    ? (cb) => (window as any).requestIdleCallback(cb, { timeout: 400 })
    : (cb) => window.setTimeout(cb, 16);
  const step = () => {
    if (dead || i >= ids.length) return;
    thumbAsync(ids[i++], () => { if (dead) return; done?.(); ric(step); });
  };
  ric(step);
  return () => { dead = true; };
}

const thumbKey = (idx: number) => getMapSet() + ':' + idx + (idx >= CUSTOM_BASE ? ':' + (getMap(idx).rev ?? 0) : '');
/** Draw once, then encode off the main thread (toBlob) so the JPEG step never stalls a frame. */
/** Paint the remaining previews one at a time while the player is on the title or menus: each waits for an idle moment, then rests, and nothing runs during a game or while the tab is hidden. */
export function warmThumbsGently(ids: number[], busy: () => boolean): () => void {
  let i = 0, dead = false, timer = 0, lastInput = 0;
  // never compete with the player's finger: previews wait until there has been no touch or scrolling for a moment
  const touched = () => { lastInput = performance.now(); };
  const evs = ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove'];
  evs.forEach((t) => window.addEventListener(t, touched, { capture: true, passive: true }));
  const idle = (cb: () => void) => ((window as any).requestIdleCallback ? (window as any).requestIdleCallback(cb, { timeout: 3000 }) : window.setTimeout(cb, 120));
  const step = () => {
    if (dead || i >= ids.length) return;
    if (document.hidden || busy() || thumbHold) { timer = window.setTimeout(step, 1500); return; }
    if (performance.now() - lastInput < 1800) { timer = window.setTimeout(step, 500); return; }
    idle(() => { if (dead) return; thumbAsync(ids[i++], () => { if (!dead) timer = window.setTimeout(step, 220); }); });
  };
  timer = window.setTimeout(step, 1500);
  return () => { dead = true; clearTimeout(timer); evs.forEach((t) => window.removeEventListener(t, touched, true)); };
}
export function thumbAsync(idx: number, cb: () => void) {
  const tk = thumbKey(idx);
  if (thumbs.has(tk)) { cb(); return; }
  const cv = buildBackground(getMap(idx), 0.5);
  if (!cv.toBlob) { thumbs.set(tk, cv.toDataURL('image/jpeg', 0.82)); cb(); return; }
  cv.toBlob((b) => { if (b && !thumbs.has(tk)) thumbs.set(tk, URL.createObjectURL(b)); cb(); }, 'image/jpeg', 0.82);
}
/** The details-panel preview: never paints on the spot. Shows the cached picture, or fills in once it is ready, fading in. */
export function PickThumb({ idx, cls = 'diff-thumb' }: { idx: number; cls?: string }) {
  const [src, setSrc] = useState<string | undefined>(() => thumbs.get(thumbKey(idx)));
  useEffect(() => {
    const tk = thumbKey(idx);
    const have = thumbs.get(tk);
    if (have) { setSrc(have); return; }
    setSrc(undefined);
    let dead = false;
    thumbAsync(idx, () => { if (!dead) setSrc(thumbs.get(tk)); });
    return () => { dead = true; };
  }, [idx]);
  return src ? <img className={cls + ' thumb-in'} src={src} alt="" decoding="async" /> : <div className={cls + ' thumb-ph-box'} />;
}
function thumb(idx: number): string {
  const tk = thumbKey(idx);
  let t = thumbs.get(tk);
  if (!t) { t = buildBackground(getMap(idx), 0.5).toDataURL('image/jpeg', 0.82); thumbs.set(tk, t); }
  return t;
}

/** Row-by-row map list. Touch drags are handled here (native touch scrolling is unreliable when the
 *  app is rotated for portrait phones): the list follows the finger smoothly, then settles on a whole row.
 *  Moving at least 40% of a row in the drag direction (or a quick flick) advances; otherwise it springs back.
 *  Mouse wheels / trackpads scroll natively and get the same settle rule when they stop. */
/** Three mastery diamonds for a map: Mission cleared, Roguelite cleared, cleared on Hard or Expert. */
export function MasteryPips({ idx }: { idx: number }) {
  const m = progress.get().mastery[idx] ?? 0;
  const items = [['Mission cleared', 1], ['Roguelite cleared', 2], ['Cleared on Hard or Expert', 4]] as const;
  return <span className="mastery-pips" title="Mastery">{items.map(([n, b]) => <i key={b} className={m & b ? 'on' : ''} title={n}>◆</i>)}</span>;
}

export function useRowSnap(ref: React.RefObject<HTMLDivElement>, key: unknown, rows?: (el: HTMLElement) => number[]) {
  useEffect(() => {
    const el = ref.current; if (!el) return;
    el.scrollTop = 0;
    const sizeRows = () => {
      const cs = getComputedStyle(el);
      const h = el.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      el.style.setProperty('--row-h', Math.max(120, Math.floor(h)) + 'px');
    };
    sizeRows();
    const ro = new ResizeObserver(sizeRows); ro.observe(el);
    const rowTops = () => {
      if (rows) { const mx = Math.max(0, el.scrollHeight - el.clientHeight); return Array.from(new Set(rows(el).map((v) => Math.round(Math.max(0, Math.min(mx, v)))))).sort((a, b) => a - b); }
      const pad = parseFloat(getComputedStyle(el).paddingTop) || 0, tops: number[] = [];
      for (const c of Array.from(el.children) as HTMLElement[]) {
        const t = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, c.offsetTop - pad));
        if (!tops.some((v) => Math.abs(v - t) < 4)) tops.push(t);
      }
      return tops.sort((a, b) => a - b);
    };
    let anchor = 0, anim = 0, animating = false, timer = 0;
    const nearest = (tops: number[], y: number) => tops.reduce((bi, t, i) => (Math.abs(t - y) < Math.abs(tops[bi] - y) ? i : bi), 0);
    const glideTo = (top: number) => {
      cancelAnimationFrame(anim);
      const from = el.scrollTop, d = top - from;
      if (Math.abs(d) < 1) { el.scrollTop = top; return; }
      const dur = Math.min(420, 200 + Math.abs(d) * 0.8), t0 = performance.now();
      animating = true;
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.scrollTop = from + d * e;
        if (k < 1) anim = requestAnimationFrame(step); else { animating = false; }
      };
      anim = requestAnimationFrame(step);
    };
    // pick the row to settle on: 40% of the way into the next row (in the direction moved) advances
    const settle = (vel = 0) => {
      const tops = rowTops(); if (tops.length < 2) return;
      const y = el.scrollTop;
      let i = Math.min(anchor, tops.length - 1);
      if (y > tops[i] || vel > 0.35) {
        while (i < tops.length - 1 && y >= tops[i] + (tops[i + 1] - tops[i]) * 0.4) i++;
        if (vel > 0.35 && i === anchor && i < tops.length - 1) i++;
      } else if (y < tops[i] || vel < -0.35) {
        while (i > 0 && y <= tops[i] - (tops[i] - tops[i - 1]) * 0.4) i--;
        if (vel < -0.35 && i === anchor && i > 0) i--;
      }
      anchor = i; glideTo(tops[i]);
    };
    // touch / pen dragging, mapped into the app's own (possibly rotated) vertical axis
    const appY = (e: PointerEvent) => (matchMedia('(orientation: portrait)').matches ? window.innerWidth - e.clientX : e.clientY);
    let id = -1, startY = 0, startTop = 0, lastY = 0, lastT = 0, vel = 0, dragging = false, suppressClick = false, gotClick = false, sx = 0, sy = 0;
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;   // a mouse drags too (some phone web views report touches as a mouse); wheels still scroll natively
      cancelAnimationFrame(anim); animating = false;
      const tops = rowTops(); if (tops.length) anchor = nearest(tops, el.scrollTop);
      gotClick = false; sx = e.clientX; sy = e.clientY; id = e.pointerId; startY = lastY = appY(e); startTop = el.scrollTop; lastT = e.timeStamp; vel = 0; dragging = false;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const y = appY(e);
      if (!dragging && Math.abs(y - startY) > 14) { dragging = true; try { el.setPointerCapture(id); } catch { /* */ } }
      if (!dragging) return;
      const dt = Math.max(1, e.timeStamp - lastT);
      const v = (lastY - y) / dt; vel = vel === 0 ? v : vel * 0.5 + v * 0.5; lastY = y; lastT = e.timeStamp;
      const max = el.scrollHeight - el.clientHeight;
      let top = startTop + (startY - y);
      if (top < 0) top = top * 0.35; else if (top > max) top = max + (top - max) * 0.35;   // rubber band at the ends
      el.scrollTop = top;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1; const wasDrag = dragging;
      if (dragging) { suppressClick = true; setTimeout(() => (suppressClick = false), 60); settle(e.timeStamp - lastT > 120 ? 0 : vel); }
      // a long press can swallow the native click on touch screens: if the finger barely moved, treat the release as a tap
      if (!wasDrag && Math.hypot(e.clientX - sx, e.clientY - sy) < 24 && e.type === 'pointerup') {
        const card = (e.target as Element | null)?.closest?.('.map-card') as HTMLElement | null;
        if (card) window.setTimeout(() => { if (!gotClick) card.click(); }, 40);
      }
      dragging = false;
    };
    const click = (e: MouseEvent) => { gotClick = true; if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick = false; } };
    // wheel / trackpad: native scroll, settle once it stops
    const onScroll = () => {
      if (id !== -1 || animating) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => { if (id === -1 && !animating) settle(); }, 160);
    };
    const noMenu = (e: Event) => e.preventDefault();
    const wheelStart = () => { if (!animating) return; cancelAnimationFrame(anim); animating = false; };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true); el.addEventListener('contextmenu', noMenu);
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('wheel', wheelStart, { passive: true });
    return () => {
      ro.disconnect(); clearTimeout(timer); cancelAnimationFrame(anim);
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true); el.removeEventListener('contextmenu', noMenu); el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', wheelStart);
    };
  }, [key]);
}

interface Props { data: Save; update: (f: (s: Save) => Save) => void; onBack: () => void; onStart: (map: number, diff: Difficulty['id'], len?: MapLength, mode?: PlayMode) => void; onCode?: (rc: RunCode) => void; onLoad?: (s: RoundSave) => void; initialTab?: number; onEditor?: (mapId?: number, theme?: number) => void; }

let lastLen: MapLength = 'normal';
let lastMode: PlayMode = 'classic';
export function MapSelect({ data, update, onBack, onStart, onCode, onLoad, initialTab, onEditor }: Props) {
  const [codeOpen, setCodeOpen] = useState(false);
  const [shop, setShop] = useState(false);
  const [codeText, setCodeText] = useState('');
  const rc = decodeRun(codeText);
  const firstLocked = Array.from({ length: 50 }, (_, i) => i).find((i) => !isUnlocked(data, i)) ?? 50;
  // open on the world you're up to by medals earned (not by unlocks, since debug unlock-all opens everything)
  const firstUnplayed = Array.from({ length: 50 }, (_, i) => i).find((i) => !(data.medals[i]?.length)) ?? 49;
  const [theme, setTheme] = useState(initialTab ?? Math.min(9, Math.floor(Math.min(firstLocked - 1, firstUnplayed) / 5)));
  const mine = theme === 10;
  const lastWorld = useRef(theme === 10 ? 0 : theme);
  useEffect(() => { if (theme !== 10) lastWorld.current = theme; }, [theme]);
  const [, setMv] = useState(0);
  useEffect(() => onMapsChanged(() => setMv((n) => n + 1)), []);
  const [delId, setDelId] = useState<number | null>(null);
  const [mapCodeOpen, setMapCodeOpen] = useState(false);
  const [mapCodeText, setMapCodeText] = useState('');
  const [copied, setCopied] = useState<number | null>(null);
  const importable = mapCodeText.trim() ? decodeMap(mapCodeText) : null;
  const customs = mine ? listCustom() : [];
  const [pick, setPick] = useState<number | null>(null);
  // background previews rest while the details panel opens, then carry on
  useEffect(() => { thumbHold = true; const t = window.setTimeout(() => { thumbHold = false; }, pick !== null ? 1500 : 900); return () => { clearTimeout(t); thumbHold = false; }; }, [pick]);
  const [intro, setIntro] = useState(() => { try { return !localStorage.getItem('skyburst-mapintro-v1'); } catch { return false; } });
  const closeIntro = () => { try { localStorage.setItem('skyburst-mapintro-v1', '1'); } catch { /* private mode */ } setIntro(false); };
  const dmRef = useDragScroll<HTMLDivElement>(pick !== null);
  const [len, setLenS] = useState<MapLength>(lastLen);
  const setLen = (l: MapLength) => { lastLen = l; setLenS(l); };
  const [mode, setModeS] = useState<PlayMode>(lastMode);
  const setMode = (m: PlayMode) => { lastMode = m; setModeS(m); };
  const [lockMsg, setLockMsg] = useState('');
  useEffect(() => { setLockMsg(''); }, [pick]);
  const [statScope, setStatScope] = useState<StatScope | null>(null);
  const [mapsStats, setMapsStats] = useState(false);
  useScreenTips(() => ['m:intro'], { delay: 1300 });
  useTipWhen(pick !== null, 'm:diff', { delay: 600 });
  const [tabTap, setTabTap] = useState<number | null>(null);
  const [cardTap, setCardTap] = useState<number | null>(null);
  const [diffTap, setDiffTap] = useState<string | null>(null);
  useEffect(() => setDiffTap(null), [pick]);
  // entrance animations run once per world switch, then are removed so tap animations never replay them
  const [entering, setEntering] = useState(true);
  const [tabsEntering, setTabsEntering] = useState(true);
  useEffect(() => { setEntering(true); const id = window.setTimeout(() => setEntering(false), 1100); return () => clearTimeout(id); }, [theme]);
  useEffect(() => { const id = window.setTimeout(() => setTabsEntering(false), 900); return () => clearTimeout(id); }, []);
  const [, force] = useState(0);
  useEffect(() => {
    // render thumbnails lazily so the screen appears instantly
    const ids = theme === 10 ? listCustom().map((m) => m.id) : [0, 1, 2, 3, 4].map((k) => theme * 5 + k).concat(theme === 0 ? LARGE_MAPS.map((l) => l.id) : []);
    let stop = () => {}; const id = window.setTimeout(() => { stop = warmThumbs(ids, () => force((n) => n + 1)); }, 1200);   // not while the screen is still animating in
    return () => { clearTimeout(id); stop(); };
  }, [theme, data.mapSet, customCount()]);
  const gridRef = useRef<HTMLDivElement>(null);
  useRowSnap(gridRef, theme);
  const th = THEMES[Math.min(theme, 9)];
  return (
    <div className="maps amb-host" style={{ ['--accent' as any]: th.accent, background: `linear-gradient(160deg, ${th.ground[1]}, #0d1022 70%)` }}>
      <AmbientBg kind="maps" color={th.accent} />
      <header className="maps-head">
        <button className="icon-btn" onClick={() => { if (mine) { audio.play('click'); setTheme(lastWorld.current); setTabTap(lastWorld.current); window.setTimeout(() => setTabTap(null), 520); } else onBack(); }} aria-label="Back"><Back /></button>
        <Ai k="tPlay" size={44} />
        <div>
          <h1>{mine ? 'My Maps' : th.name}</h1>
          <div className="arc-subrow">
            <p>{mine ? `${customCount()} of ${MAX_MAPS} saved` : `Maps ${theme * 5 + 1}–${theme * 5 + 5} of 50${theme === 0 ? ' + 2 larger maps' : ''}`}</p>
            <button className="btn btn-ghost arc-stats-btn" onClick={() => { audio.play('click'); setMapsStats(true); }}><Ai k="chart" size={18} />Stats</button>
          </div>
        </div>
      <nav className={'theme-tabs' + (tabsEntering ? ' entering' : '')}>
        {THEMES.map((t, i) => (
          <button key={i} className={'theme-tab' + (i === theme ? ' on' : '') + (tabTap === i ? ' tap' : '')}
            onClick={() => { audio.init(); audio.play('click'); setTheme(i); setTabTap(i); window.setTimeout(() => setTabTap((v) => (v === i ? null : v)), 520); }}
            style={{ background: `linear-gradient(135deg, ${t.ground[2]}, ${t.ground[1]})`, ['--tc' as any]: t.accent, ['--i' as any]: i }}>
            <span>{i + 1}</span>
          </button>
        ))}
        <button className={'theme-tab mine-tab' + (mine ? ' on' : '') + (tabTap === 10 ? ' tap' : '')} title="My Maps" aria-label="My Maps"
          onClick={() => { audio.init(); audio.play('click'); setTheme(10); setTabTap(10); window.setTimeout(() => setTabTap((v) => (v === 10 ? null : v)), 520); }}
          style={{ background: 'linear-gradient(135deg, #5a6adf, #2a3a8f)', ['--tc' as any]: '#ffd23a', ['--i' as any]: 10 }}><span>✎</span></button>
      </nav>
        <div className="head-right">
          <div className="head-actions">{mine && <button className="btn btn-ghost mine-import" onClick={() => { audio.play('click'); setMapCodeText(''); setMapCodeOpen(true); }}>Import Code</button>}<button className="icon-btn code-btn" onClick={() => { audio.play('click'); setCodeOpen(true); }} title="Enter a Run Code" aria-label="Enter a Run Code">#</button><RegenMaps data={data} update={update} /></div>
        </div>
      </header>
      <div className="territory-row">
        <span className="territory">Territory saved: <b>{mapsCleared(data)}</b> of {TOTAL_MAPS} maps · <b>{data.allTowers ? 'all' : STARTERS.length + Math.min(mapsCleared(data) * PER_CLEAR, ROSTER_SIZE - STARTERS.length)}</b> towers unlocked</span>
        <span className="tr-btns">
          <ResetGameModalButton />
        <button className="btn btn-ghost workshop-btn" onClick={() => { audio.play('click'); setShop(true); }}><Ai k="hammer" />Workshop · {medalsFree(data)}★</button>
        <label className="unlock"><input type="checkbox" checked={data.unlockAll} onChange={(e) => update((s) => ({ ...s, unlockAll: e.target.checked }))} /> Unlock all</label>
        </span>
      </div>
      {shop && (
        <div className="modal-back" onClick={() => setShop(false)}>
          <div className="modal offer-modal workshop" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="hammer" size={40} />Workshop</h2>
            <p>Spend medals on small permanent perks. They apply to normal maps only, not Challenges or Dailies. You have <b>{medalsFree(data)}</b> medals to spend.</p>
            <ul className="perks">{PERKS.map((p) => { const own = hasPerk(data, p.id), can = medalsFree(data) >= p.cost; return (
              <li key={p.id} className={own ? 'own' : ''}><span><b>{p.name}</b><small>{p.desc}</small></span>
                {own ? <em>Owned</em> : <button className="btn btn-ghost" disabled={!can} onClick={() => { audio.play('click'); update((sv) => buyPerk(sv, p.id)); }}>{p.cost}★</button>}</li>); })}</ul>
            <label className="unlock"><input type="checkbox" checked={!!data.allTowers} onChange={(e) => update((sv) => ({ ...sv, allTowers: e.target.checked }))} /> Unlock all towers now (skip roster pacing)</label>
            <div className="menu-col"><button className="btn btn-play" onClick={() => setShop(false)}><Ai k="check" />Done</button></div>
          </div>
        </div>
      )}
      {intro && (
        <div className="modal-back" onClick={closeIntro}>
          <div className="modal intro-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="map" size={40} />Pick Your Battlefield</h2>
            <p>There are <b>50 preset maps</b> across <b>10 terrain types</b>. Each is scored for good tower spots and sorted by difficulty, and clearing maps unlocks more towers.</p>
            <p>Want something of your own? Open the <b>Map Editor</b> and draw a road by dragging across the board. Skyburst smooths it, rates it, and can even <b>Pretty It</b> for you. Create and keep up to <b>30 custom maps</b>, then <b>share</b> any of them with a friend as a short code.</p>
            <p className="muted">Your maps live on the last tab, My Maps. Tap the New Map card there to start.</p>
            <div className="menu-col"><button className="btn btn-play" onClick={() => { audio.play('click'); closeIntro(); }}><Ai k="check" />Got It</button></div>
          </div>
        </div>
      )}
      {codeOpen && (
        <div className="modal-back" onClick={() => setCodeOpen(false)}>
          <div className="modal code-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="share" size={40} />Enter a Run Code</h2>
            <p className="muted">Paste a code from a friend to play the exact same Mission or Roguelite run. Find yours in the pause menu.</p>
            <input className="code-input" autoFocus value={codeText} onChange={(e) => setCodeText(e.target.value)} placeholder="SKY1-…" spellCheck={false} />
            {codeText.trim() !== '' && !rc && <p className="code-bad">That doesn’t look like a valid run code.</p>}
            {rc && <p className="code-ok">Map {rc.map + 1} · {rc.diff[0].toUpperCase() + rc.diff.slice(1)} · {rc.mode === 'rogue' ? 'Roguelite' : 'Mission'}{rc.enemy ? ` · ${CARD_BY_ID['enemy:' + rc.enemy]?.name ?? ''}` : ''}{(data.mapSet ?? 0) !== rc.mapSet ? ' · switches your map layout' : ''}</p>}
            <div className="draft-btns"><button className="btn btn-ghost" onClick={() => setCodeOpen(false)}><Ai k="x" />Cancel</button><button className="btn btn-play" disabled={!rc} onClick={() => { if (rc) { audio.play('click'); onCode?.(rc); } }}>Start Run</button></div>
          </div>
        </div>
      )}
      <div ref={gridRef} className={'map-grid' + (entering ? ' entering' : '') + (cardTap !== null || pick !== null ? ' picking' : '')} key={theme}>
        {mine ? (<>
          <div className="map-card mine mine-new" role="button" tabIndex={0} style={{ ['--i' as any]: 0 }} onClick={() => { audio.init(); if (customCount() >= MAX_MAPS) { audio.play('clink'); return; } audio.play('click'); onEditor?.(undefined, undefined); }} onKeyDown={(e) => { if (e.key === 'Enter') onEditor?.(); }}>
            <span>＋ New map{customCount() >= MAX_MAPS ? ' (library full)' : ''}</span>
          </div>
          {customs.map((cm, k) => {
            const id = cm.id, m = getMap(id), src = thumbs.get(thumbKey(id)), medals = data.medals[id] ?? [];
            return (
              <div key={id} className="map-card mine" role="button" tabIndex={0} style={{ ['--i' as any]: k + 1 }} onClick={() => { audio.init(); audio.play('click'); setPick(id); }} onKeyDown={(e) => { if (e.key === 'Enter') setPick(id); }}>
                <div className="map-thumb">{src ? <img src={src} alt="" /> : <div className="thumb-ph" />}</div>
                <div className="map-info">
                  <strong>{cm.name}</strong>
                  <span className="map-meta">{TIER_NAMES[cm.tier]} · {THEMES[cm.theme].name}{m.paths.length > 1 ? ` · ${m.paths.length} lanes` : ''}</span>
                  <span className="medals">{DIFFICULTIES.map((d) => <DiffIcon key={d.id} id={d.id} size={20} dim={!medals.includes(d.id)} />)}</span>
                  {(() => { const b = Math.max(...DIFFICULTIES.map((d) => progress.mapBest(`${id}:${d.id}`))); return b > 0 ? <span className="map-best">Best {b.toLocaleString()}</span> : null; })()}
                  <span className="mine-acts" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => { audio.play('click', 0.6); onEditor?.(id); }}>Edit</button>
                    <button onClick={() => { audio.play('click', 0.6); if (duplicateCustom(id) === null) audio.play('clink'); }}>Duplicate</button>
                    <button onClick={() => { audio.play('click', 0.6); const sp = getCustomSpec(id); if (sp) { try { navigator.clipboard?.writeText(encodeMap(sp)); } catch { /* ignore */ } setCopied(id); window.setTimeout(() => setCopied((v) => (v === id ? null : v)), 1800); } }}>{copied === id ? 'Code copied' : 'Share'}</button>
                    <button onClick={() => { audio.play('click', 0.6); setDelId(id); }}>Delete</button>
                  </span>
                </div>
              </div>);
          })}
          {customs.length === 0 && <p className="mine-empty">Pick a style, draw a track from one edge to another, place water, then test it. Your maps are saved in this browser and play like any other map. They do not unlock towers or medals for the Workshop.</p>}
        </>) : (theme === 0 ? [0, 1, 2, 3, 4, ...LARGE_MAPS.map((l) => l.id)] : [0, 1, 2, 3, 4].map((k) => theme * 5 + k)).map((idx, k) => {
          const big = largeInfo(idx);
          const m = getMap(idx);
          const unlocked = isUnlocked(data, idx);
          const medals = data.medals[idx] ?? [];
          const src = thumbs.get(thumbKey(idx));
          return (
            <button key={idx} className={'map-card' + (unlocked ? '' : ' locked') + (cardTap === idx ? ' tap' : '')} aria-disabled={!unlocked} style={{ ['--i' as any]: k }}
              onClick={() => {
                audio.init();
                setCardTap(idx);
                if (!unlocked) { audio.play('clink'); window.setTimeout(() => setCardTap((v) => (v === idx ? null : v)), 450); return; }
                audio.play('click');
                thumbHold = true; thumbAsync(idx, () => {});   // paint this map's preview while the press animation plays
                window.setTimeout(() => { setPick(idx); setCardTap(null); }, 560);
              }}>
              <div className="map-thumb">{src ? <img src={src} alt="" /> : <div className="thumb-ph" />}
                {!unlocked && <div className="lock-ov"><Lock size={28} /></div>}
                <span className={'map-num' + (big ? ' big' : '')}>{big ? `${big.scale}× board` : `#${idx + 1}`}</span>
              </div>
              <div className="map-info">
                <strong>{m.name}</strong>
                <span className="map-meta">{m.difficultyLabel}{big ? <b className="big-note"> · LARGER MAP</b> : ''}</span>
                <span className="feat-tags">{m.setPiece && <i className="sp-tag" title={m.setPiece.tip}>{m.setPiece.name}</i>}{m.breather && <i className="sp-tag" title="A gentler map: a breather between harder ones">Breather</i>}{m.features.map((f) => <i key={f}>{FEATURE_INFO[f].name}</i>)}</span>
                {unlocked && <CardStats scope={{ kind: 'map', id: idx }} onOpen={setStatScope} />}
                {unlocked && !big && <MasteryPips idx={idx} />}
                <span className="medals">
                  {DIFFICULTIES.map((d) => <DiffIcon key={d.id} id={d.id} size={20} dim={!medals.includes(d.id)} />)}
                </span>
                {(() => { const b = Math.max(...DIFFICULTIES.map((d) => progress.mapBest(`${idx}:${d.id}`))); return b > 0 ? <span className="map-best">Best {b.toLocaleString()}</span> : null; })()}
              </div>
            </button>
          );
        })}
      </div>
      {mapCodeOpen && (
        <div className="modal-back" onClick={() => setMapCodeOpen(false)}>
          <div className="modal code-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="map" size={40} />Import a Map Code</h2>
            <p className="muted">Paste a SKYM1 code from a friend. Press Share on any of your maps to get one.</p>
            <input className="code-input" autoFocus value={mapCodeText} onChange={(e) => setMapCodeText(e.target.value)} placeholder="SKYM1-…" spellCheck={false} />
            {mapCodeText.trim() !== '' && !importable && <p className="code-bad">That doesn’t look like a valid map code, or the map breaks the editor’s rules.</p>}
            {importable && <p className="code-ok">{importable.name} · {THEMES[importable.theme].name} · {TIER_NAMES[importable.tier]} · {importable.lanes.length} {importable.lanes.length > 1 ? 'tracks' : 'track'}</p>}
            <div className="draft-btns"><button className="btn btn-ghost" onClick={() => setMapCodeOpen(false)}>Cancel</button><button className="btn btn-play" disabled={!importable} onClick={() => { if (importable && saveCustom({ ...importable, id: newId() })) { audio.play('click'); setMapCodeOpen(false); } else audio.play('clink'); }}>Add to My Maps</button></div>
          </div>
        </div>
      )}
      {delId !== null && (
        <div className="modal-back" onClick={() => setDelId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="danger" size={40} />Delete This Map?</h2>
            <p className="muted">“{listCustom().find((m) => m.id === delId)?.name}” will be removed from this browser. A backup code you made earlier can still restore it.</p>
            <div className="draft-btns"><button className="btn btn-ghost" onClick={() => setDelId(null)}>Cancel</button><button className="btn btn-play" onClick={() => { deleteCustom(delId); setDelId(null); setPick(null); audio.play('click'); }}>Delete</button></div>
          </div>
        </div>
      )}
      {pick !== null && (
        <div className="modal-back dm-back" onClick={() => setPick(null)}>
          <div className="modal diff-modal" ref={dmRef} onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn modal-x" onClick={() => setPick(null)} aria-label="Back to map selection"><Back size={18} /></button>
            <div className="dm-left">
              <PickThumb idx={pick} />
              <h2>{getMap(pick).name}</h2>
              <span className="dm-meta">{pick >= CUSTOM_BASE ? 'My map' : largeInfo(pick) ? `Larger map · ${largeInfo(pick)!.scale}× board` : `Map ${pick + 1}`} · {getMap(pick).difficultyLabel} · {THEMES[getMap(pick).theme].name}</span>
              {getMap(pick).setPiece && <p className="sp-note"><b>{getMap(pick).setPiece!.name}.</b> {getMap(pick).setPiece!.tip}</p>}
              {getMap(pick).features.length > 0 && (
                <ul className="feat-list">{getMap(pick).features.map((f) => <li key={f}><b>{FEATURE_INFO[f].name}</b><span> — {FEATURE_INFO[f].tip}</span></li>)}</ul>
              )}
              <button className="btn btn-ghost dm-stats-btn" onClick={() => { audio.play('click'); setStatScope({ kind: 'map', id: pick }); }}><Ai k="chart" size={18} />Map stats</button>
            </div>
            <div className="dm-right">
              <div className="len-seg mode-seg" role="group" aria-label="Play mode">
                {PLAY_MODES.filter((m) => !(pick >= CUSTOM_BASE && m.id === 'mission') && !(largeInfo(pick) && m.id !== 'classic')).map((m) => {
                  const wins = (data.medals[pick] ?? []).length, total = medalsEarned(data);
                  const open = m.id === 'classic' || data.unlockAll || (m.id === 'mission' ? wins > 0 : total >= 3);
                  return <button key={m.id} className={(mode === m.id ? 'on' : '') + (open ? '' : ' locked')} aria-pressed={mode === m.id} title={open ? m.blurb : m.id === 'mission' ? 'Win this map once to unlock' : 'Earn 3 medals to unlock'} onClick={() => { audio.play('click', 0.6); if (open) { setMode(m.id); setLockMsg(''); } else { audio.play('clink'); setLockMsg(m.id === 'mission' ? `Mission unlocks when you win this map once (Classic mode). You have ${wins} win${wins === 1 ? '' : 's'} here.` : `Roguelite unlocks when you have earned 3 medals in total. You have ${total} so far.`); } }}>{!open && <span aria-hidden>🔒 </span>}{m.name}</button>;
                })}
              </div>
              {lockMsg && <p className="mode-lock-msg" role="status">{lockMsg}</p>}
              {mode !== 'classic' && (() => { const ms = missionFor(pick, mode); return (
                <div className="mission-chips" aria-label="Mission">
                  {([ms.objective, ms.rule, ms.enemy] as const).map((c, i) => c ? <span key={i} className="mchip" style={{ ['--mc' as any]: c.color }} title={c.desc}><i>{c.glyph}</i><b>{c.name}</b><small>{SLOT_NAME[c.slot]}</small></span> : null)}
                  {mode === 'rogue' && <span className="mchip" style={{ ['--mc' as any]: '#b46bff' }}><i>?</i><b>Draft a Rule</b><small>at the start</small></span>}
                </div>); })()}
              <div className="len-seg" role="group" aria-label="Map length">
                {LENGTHS.map((l) => <button key={l.id} className={len === l.id ? 'on' : ''} aria-pressed={len === l.id} onClick={() => { audio.play('click', 0.6); setLen(l.id); }}>{l.name}</button>)}
              </div>
              <p className="dm-hint">Choose difficulty <span>· fixed balloon rounds until shuffled</span></p>
              <div className="diff-list">
                {DIFFICULTIES.map((d) => (
                  <div key={d.id} className="diff-row" style={{ ['--dc' as any]: d.color }}>
                    <button className={'diff-btn' + (diffTap === d.id ? ' tap' : '')} onClick={() => { if (diffTap) return; setDiffTap(d.id); audio.play('click'); const p = pick; window.setTimeout(() => onStart(p, d.id, len, p >= CUSTOM_BASE && mode === 'mission' ? 'classic' : mode), 650); }}>
                      <span className="diff-name"><DiffIcon id={d.id} size={30} />{d.name}{(data.medals[pick] ?? []).includes(d.id) && <Star size={16} color={d.color} />}<em className="ws-tag">Waves #{waveSetOf(data, pick, d.id) + 1}</em></span>
                      <span className="diff-desc">{d.desc.replace(/^\d+ rounds/, lenRounds(d, len) + ' rounds')}</span>
                    </button>
                    {(() => { const sv = roundSaves.get(pick, d.id); return sv && onLoad ? <button className="shuffle-btn load-btn" onClick={() => { const s = roundSaves.take(pick, d.id); if (s) { audio.play('click'); onLoad(s); } }} aria-label={`Load saved ${d.name} game, round ${sv.round}`} title={`Continue from the start of round ${sv.round} (the save is used up)`}><Ai k="undo" size={18} /><small>Load R{sv.round}</small></button> : null; })()}
                    <button className="shuffle-btn" onClick={() => update((s) => shuffleWaves(s, pick, d.id))} aria-label={`Shuffle ${d.name} balloon waves`} title="New balloon sequence"><Shuffle size={18} /><small>Shuffle</small></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {mapsStats && <MapsStatsModal data={data} onClose={() => setMapsStats(false)} />}
      {statScope && <div className="dm-stats-layer"><InstStatsModal scope={statScope} onClose={() => setStatScope(null)} /></div>}
    </div>
  );
}
