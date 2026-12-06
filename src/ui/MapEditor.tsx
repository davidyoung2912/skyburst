import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { H, PATH_W, THEMES, W } from '../game/maps';
import { buildBackground } from '../game/sprites';
import { MapDef } from '../game/types';
import { compileCustomMap, CustomMap, Decor, Detour, findCrossings, MAX_DETOURS, pathsOf, emptyParts, getCustomSpec, getSavedSpec, stashCustom, clearStash, lanePath, MAX_LANES, MAX_WATER, newId, PART_CAPS, Parts, saveCustom, sanitize, scatterDecor, Seg, SEG_LEN, SPOT, TIER_NAMES, WATER_LABEL } from '../game/custommap';
import { prettify } from '../game/prettify';
import { decorCheck, Issue, junctionCheck, laneCurve, railCheck, simplify, nearestLane, portalCheck, Pt, segCheck, snapToLane, SpotKind, spotCheck, strokeToLane, validate, waterClear } from '../game/trackedit';
import { Back } from './icons';
import { PickThumb } from './MapSelect';
import { Ai } from './AnimIcons';
import { audio } from '../game/audio';

const K = 0.8;                       // canvas pixels per world pixel
const grounds = new Map<number, HTMLCanvasElement>();
const stub = (theme: number): MapDef => ({ idx: -1, name: '', theme, seed: 7, paths: [], entries: [], obstacles: [], water: [], rails: [], zones: [], region: null, features: [], gadgets: { portals: [], tunnels: [], bridges: [], junction: null, pads: [], hills: [], fragile: [], levers: [], cannons: [], wells: [], night: false, crates: false, haunt: false, sand: false }, difficultyLabel: '' });
const groundFor = (theme: number) => { let g = grounds.get(theme); if (!g) { g = buildBackground(stub(theme), K); grounds.set(theme, g); } return g; };

type Tool = 'track' | 'detour' | 'water' | 'parts' | 'decor' | 'move' | 'erase';
type Snap = { lanes: Pt[][]; water: CustomMap['water']; seed: number; parts?: Parts; decor?: Decor[]; detours?: Detour[] };
const snapOf = (s: CustomMap): string => JSON.stringify({ lanes: s.lanes, water: s.water, seed: s.seed, parts: s.parts, decor: s.decor, detours: s.detours } as Snap);
type PartKind = 'tunnel' | 'bridge' | 'belt' | 'mud' | 'portal' | 'rail' | 'junction' | 'forklever' | SpotKind;
const PART_INFO: Record<PartKind, { name: string; tip: string; group: keyof typeof PART_CAPS | 'belts' | 'junction'; color: string }> = {
  tunnel: { name: 'Tunnel', tip: 'Balloons go underground: towers cannot hit them inside. Tap a straight stretch.', group: 'tunnels', color: '#3a3a4a' },
  bridge: { name: 'Bridge', tip: 'A bridge over the road. Blimps can break it. Tap a straight stretch.', group: 'bridges', color: '#8a5a2a' },
  belt: { name: 'Conveyor', tip: 'Speeds balloons up. Tap a straight stretch.', group: 'belts', color: '#2fae5a' },
  mud: { name: 'Mud', tip: 'Slows balloons down. Tap a straight stretch.', group: 'belts', color: '#6a4a2a' },
  portal: { name: 'Portal', tip: 'Tap the entry, then the exit on the same track. An exit before the entry loops balloons back.', group: 'portals', color: '#b46bff' },
  pad: { name: 'Pad', tip: 'Tower pads. Place 6 or more and towers can only be built on pads.', group: 'pads', color: '#ffd23a' },
  hill: { name: 'Hill', tip: 'Towers on a hill see farther and spot camo balloons.', group: 'hills', color: '#8aa84a' },
  fragile: { name: 'Fragile', tip: 'Towers on fragile ground can crumble.', group: 'fragile', color: '#b0703a' },
  cannon: { name: 'Cannon', tip: 'You fire it by hand at a cluster of balloons.', group: 'cannons', color: '#55606a' },
  well: { name: 'Gravity well', tip: 'Pulls balloons off course nearby.', group: 'wells', color: '#7a5aff' },
  rail: { name: 'Platform', tip: 'A moving platform that carries a tower back and forth. Tap one end, then the other (120 to 320 px), away from the track.', group: 'rails', color: '#3aa0c8' },
  junction: { name: 'Junction', tip: 'Balloons passing one spot may hop to the other track. Tap a spot on one track, then on another, 70 to 260 px apart.', group: 'junction', color: '#d0a030' },
  forklever: { name: 'Fork lever', tip: 'Steers balloons into a detour or back onto the main road. Needs a detour.', group: 'levers', color: '#c87a3a' },
  lever: { name: 'Lever', tip: 'Raises or repairs a bridge. Needs a bridge.', group: 'levers', color: '#9aa' },
};
const PART_ORDER: PartKind[] = ['tunnel', 'bridge', 'belt', 'mud', 'portal', 'junction', 'rail', 'pad', 'hill', 'fragile', 'cannon', 'well', 'lever', 'forklever'];
const cap = (k: PartKind) => (k === 'junction' ? 1 : PART_CAPS[PART_INFO[k].group as keyof typeof PART_CAPS]);
const count = (p: Parts, k: PartKind) => (k === 'junction' ? (p.junction ? 1 : 0) : k === 'lever' ? p.levers.filter((o) => o.kind !== 'branch').length : k === 'forklever' ? p.levers.filter((o) => o.kind === 'branch').length : k === 'belt' ? p.belts.filter((b) => b.kind === 1).length : k === 'mud' ? p.belts.filter((b) => b.kind === 2).length : (p[PART_INFO[k].group as keyof Parts] as unknown[]).length);
/** Remove a lane, and the parts that sat on it (higher lanes shift down one). */
const dropLane = (s: CustomMap, li: number): CustomMap => {
  const keep = <T extends { lane: number }>(a: T[]) => a.filter((o) => o.lane !== li).map((o) => (o.lane > li ? { ...o, lane: o.lane - 1 } : o));
  const j = s.parts?.junction, fixJ = j && j.la !== li && j.lb !== li ? { ...j, la: j.la > li ? j.la - 1 : j.la, lb: j.lb > li ? j.lb - 1 : j.lb } : null;
  const parts = s.parts && { ...s.parts, tunnels: keep(s.parts.tunnels), bridges: keep(s.parts.bridges), belts: keep(s.parts.belts), portals: keep(s.parts.portals), junction: fixJ };
  const detours = s.detours && keep(s.detours);
  return { ...s, lanes: s.lanes.filter((_, i) => i !== li), parts, detours: detours && detours.length ? detours : undefined };
};
const decorR = (kind: string) => (kind === 'building' ? 36 : ['flowers', 'shell', 'crystalSmall', 'reeds', 'bones'].includes(kind) ? 12 : 22);

interface Props { mapId?: number; theme?: number; onBack: () => void; onTest: (id: number) => void; }

export function MapEditor({ mapId, theme: themeIn, onBack, onTest }: Props) {
  const existing = mapId !== undefined ? getCustomSpec(mapId) : undefined;
  const [theme0, setTheme0] = useState<number | null>(existing ? existing.theme : themeIn ?? null);
  const [spec, setSpec] = useState<CustomMap | null>(() => existing ? { ...existing } : null);
  const orig = useRef<string>(existing ? snapOf(getSavedSpec(existing.id) ?? existing) : '');   // dirty is measured against what was last SAVED, so unsaved edits that came back from a test still count
  const [tool, setTool] = useState<Tool>('track');
  const [part, setPart] = useState<PartKind>('tunnel');
  const pending = useRef<{ lane: number; p: Pt } | null>(null);
  const [dkind, setDkind] = useState('');
  const [dmode, setDmode] = useState<Detour['mode']>('alt');
  const [sel, setSel] = useState<{ kind: 'water'; i: number } | { kind: 'lane'; i: number } | null>(null);
  const [preview, setPreview] = useState(false);
  const [hint, setHint] = useState('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [metrics, setMetrics] = useState<{ len: number; reach: number; share: number; quarters: number; skew: number } | null>(null);
  const [leave, setLeave] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [note, setNote] = useState('');
  const [focusAt, setFocusAt] = useState<Pt | null>(null);
  const focusT = useRef(0);
  const [grid, setGrid] = useState(true);
  const cv = useRef<HTMLCanvasElement>(null);
  const undo = useRef<string[]>([]), redo = useRef<string[]>([]);
  const [, bump] = useState(0);
  const stroke = useRef<Pt[] | null>(null);
  const drag = useRef<null | { kind: 'vertex'; lane: number; v: number } | { kind: 'pond'; i: number; dx: number; dy: number } | { kind: 'rx' | 'ry'; i: number }>(null);
  const hintT = useRef(0);
  const say = (t: string) => { setNote(t); setHint(t); window.clearTimeout(hintT.current); hintT.current = window.setTimeout(() => setHint(''), 3200); };

  // a new map starts once its style is picked
  useEffect(() => {
    if (spec || theme0 === null) return;
    setSpec({ v: 1, id: newId(), name: THEMES[theme0].name.split(' ')[0] + ' trail', theme: theme0, tier: 1, seed: (Math.random() * 1e9) | 0, lanes: [], water: [], created: Date.now(), edited: Date.now() });
    orig.current = '';
  }, [theme0, spec]);

  const th = THEMES[spec?.theme ?? theme0 ?? 0];
  const dirty = !!spec && snapOf(spec) !== orig.current;

  // every change goes through here so Undo can step back
  const edit = useCallback((f: (s: CustomMap) => CustomMap, push = true) => {
    setNote('');
    setSpec((s) => { if (!s) return s; if (push) { undo.current.push(snapOf(s)); if (undo.current.length > 50) undo.current.shift(); redo.current = []; } return f(s); });
  }, []);
  const restore = (j: string) => { const o = JSON.parse(j) as Snap; setSpec((s) => (s ? { ...s, lanes: o.lanes, water: o.water, seed: o.seed, parts: o.parts, decor: o.decor, detours: o.detours } : s)); };
  const [pmsg, setPmsg] = useState('');
  const pmT = useRef(0);
  const showPretty = (t: string) => { setPmsg(t); setHint(t); window.clearTimeout(pmT.current); pmT.current = window.setTimeout(() => { setPmsg(''); setHint(''); }, 6000); };
  const doPretty = () => {
    if (!spec || !spec.lanes.length) return;
    setTimeout(() => {
      const r = prettify(spec);
      if (r.changed) { undo.current.push(snapOf(spec)); if (undo.current.length > 50) undo.current.shift(); redo.current = []; setSpec(r.spec); setSel(null); bump((n) => n + 1); audio.play('click', 0.6); }
      showPretty(r.note);
    }, 30);
    showPretty('Prettying your track…');
  };
  const doUndo = () => { const j = undo.current.pop(); if (j && spec) { redo.current.push(snapOf(spec)); restore(j); setSel(null); bump((n) => n + 1); } };
  const doRedo = () => { const j = redo.current.pop(); if (j && spec) { undo.current.push(snapOf(spec)); restore(j); setSel(null); bump((n) => n + 1); } };

  // rules and the quality meter, after each finished change
  useEffect(() => {
    if (!spec) return;
    const id = window.setTimeout(() => {
      const is = validate(spec);
      setIssues(is);
      if (is.some((i) => i.level === 'error')) { setMetrics(null); return; }
      try {
        const m = compileCustomMap({ ...spec, edited: spec.edited + 1e6 + Math.round(Math.random() * 1e5) });
        const a = m.analysis!;
        setMetrics({ len: m.paths[0].len, reach: a.reach, share: a.bestShare, quarters: a.quarters, skew: a.skew });
      } catch { setMetrics(null); }
    }, 150);
    return () => clearTimeout(id);
  }, [spec?.lanes, spec?.water, spec?.theme, spec?.parts, spec?.decor, spec?.detours]);

  // ───── drawing ─────
  const curves = useMemo(() => (spec ? spec.lanes.map((l) => laneCurve(l, spec.theme)) : []), [spec?.lanes, spec?.theme]);
  const full = useMemo(() => (spec ? spec.lanes.map((l) => lanePath(l, spec.theme)) : []), [spec?.lanes, spec?.theme]);
  const fork = useMemo(() => (spec && spec.detours?.length ? pathsOf(spec).slice(spec.lanes.length) : []), [spec?.lanes, spec?.theme, spec?.detours]);
  const xings = useMemo(() => (spec && spec.lanes.length ? findCrossings(curves.map((c) => ({ pts: c }) as any)) : []), [curves]);
  const tick = useRef(0);
  /** Green entry chevrons and red exit chevrons, drawn as in play (world units; the caller has scaled the context). */
  const chevrons = (x: CanvasRenderingContext2D) => {
    if (!spec) return;
    const t = tick.current;
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    const chev = (px: number, py: number, a: number, alpha: number, col: string) => {
      x.save(); x.translate(px, py); x.rotate(a); x.globalAlpha = alpha;
      x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 8; x.beginPath(); x.moveTo(-6, -10); x.lineTo(4, 0); x.lineTo(-6, 10); x.stroke();
      x.strokeStyle = col; x.lineWidth = 4.5; x.beginPath(); x.moveTo(-6, -10); x.lineTo(4, 0); x.lineTo(-6, 10); x.stroke();
      x.restore();
    };
    const on = (p: ArrayLike<number>, i: number) => p[i] >= 0 && p[i + 1] >= 0 && p[i] <= W && p[i + 1] <= H;
    full.forEach((P) => {
      const pts = P.pts; if (pts.length < 10) return;
      let i = 0; while (i < pts.length - 2 && !on(pts, i)) i += 2;
      let j = pts.length - 2; while (j > 2 && !on(pts, j)) j -= 2;
      for (let k = 0; k < 3; k++) {
        const d = ((((t * 60 + k * 40) % 120) + 120) % 120) + 40, fade = 0.85 * Math.sin(((d - 40) / 120) * Math.PI);
        const a = i + Math.floor(d / 2) * 2;
        if (a + 3 < pts.length) chev(pts[a], pts[a + 1], Math.atan2(pts[a + 3] - pts[a + 1], pts[a + 2] - pts[a]), fade, '#5aff8a');
        const b = j - Math.floor((200 - d) / 2) * 2;
        if (b - 2 > 0) chev(pts[b], pts[b + 1], Math.atan2(pts[b + 1] - pts[b - 1], pts[b] - pts[b - 2]), fade, '#ff4a4a');
      }
    });
    x.restore();
  };
  const draw = useCallback(() => {
    const c = cv.current; if (!c || !spec) return;
    const x = c.getContext('2d')!;
    x.clearRect(0, 0, c.width, c.height);
    if (preview) {
      const m = compileCustomMap({ ...spec, edited: spec.edited + 7e6 + spec.seed % 1000 });
      x.drawImage(buildBackground(m, K), 0, 0);
      x.save(); x.scale(K, K); chevrons(x); x.restore();
      return;
    }
    x.drawImage(groundFor(spec.theme), 0, 0);
    x.save(); x.scale(K, K);
    if (grid) { x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 1; x.beginPath(); for (let gx = 100; gx < W; gx += 100) { x.moveTo(gx, 0); x.lineTo(gx, H); } for (let gy = 100; gy < H; gy += 100) { x.moveTo(0, gy); x.lineTo(W, gy); } x.stroke(); }
    // ponds
    spec.water.forEach((w, i) => {
      x.beginPath(); x.ellipse(w.x, w.y, w.rx, w.ry, w.rot, 0, Math.PI * 2);
      x.fillStyle = th.water[0]; x.fill(); x.lineWidth = 5; x.strokeStyle = th.water[1]; x.stroke();
      if (sel?.kind === 'water' && sel.i === i) { x.lineWidth = 2; x.strokeStyle = '#fff'; x.setLineDash([8, 6]); x.stroke(); x.setLineDash([]); }
    });
    // tracks
    const road = (c: Float32Array, wd: number, col: string) => { x.beginPath(); x.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) x.lineTo(c[i], c[i + 1]); x.lineWidth = wd; x.strokeStyle = col; x.lineCap = 'butt'; x.lineJoin = 'round'; x.stroke(); };
    curves.forEach((c, li) => {
      if (c.length < 4) return;
      road(c, PATH_W + 10, th.path[0]); road(c, PATH_W, th.path[1]);
      x.setLineDash([14, 14]); road(c, 3, th.path[2]); x.setLineDash([]);
      if (sel?.kind === 'lane' && sel.i === li) { road(c, 3, '#fff'); }
    });
    fork.forEach((b, bi) => {
      const [d0, d1] = b.divergent ?? [0, 0], c = b.pts;
      const seg = (w: number, col: string, dash: number[] = []) => { x.beginPath(); x.moveTo(c[d0 * 2], c[d0 * 2 + 1]); for (let i = d0 + 1; i < d1; i++) x.lineTo(c[i * 2], c[i * 2 + 1]); x.lineWidth = w; x.strokeStyle = col; x.lineCap = 'round'; x.setLineDash(dash); x.stroke(); x.setLineDash([]); };
      seg(PATH_W + 10, th.path[0]); seg(PATH_W, th.path[1]); seg(3, '#ffd23a', [10, 10]);
      const mk = ['', 'switch', 'shortcut'][['alt', 'switch', 'shortcut'].indexOf(b.mode ?? 'alt')];
      const mid = (d0 + d1) >> 1; x.fillStyle = '#ffd23a'; x.font = 'bold 13px system-ui'; x.textAlign = 'center'; x.fillText(mk || 'fork', c[mid * 2], c[mid * 2 + 1] - PATH_W / 2 - 8); void bi;
    });
    xings.forEach((cr) => { x.beginPath(); x.arc(cr.x, cr.y, 17, 0, 7); x.fillStyle = cr.angle >= 0.96 ? 'rgba(138,90,42,.9)' : 'rgba(214,69,69,.9)'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 14px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✕', cr.x, cr.y + 1); });
    // track parts
    const pr = spec.parts;
    if (pr) {
      const along = (o: Seg, wd: number, col: string, dash: number[] = []) => {
        const P = full[Math.min(o.lane, full.length - 1)]; if (!P) return;
        let d = 0, bi = 0, bd = 1e18; for (let i = 0; i < P.pts.length; i += 2) { const dd = (P.pts[i] - o.x) ** 2 + (P.pts[i + 1] - o.y) ** 2; if (dd < bd) { bd = dd; bi = i; } } d = bi;
        const a = Math.max(0, Math.round((d - o.len / 2) / 2) * 2), b = Math.min(P.pts.length - 2, Math.round((d + o.len / 2) / 2) * 2);
        x.beginPath(); x.moveTo(P.pts[a], P.pts[a + 1]); for (let i = a + 2; i <= b; i += 2) x.lineTo(P.pts[i], P.pts[i + 1]);
        x.lineWidth = wd; x.strokeStyle = col; x.lineCap = 'butt'; x.setLineDash(dash); x.stroke(); x.setLineDash([]);
      };
      const tag = (px: number, py: number, t: string, col: string, r = 13) => { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 13px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, px, py + 1); };
      pr.tunnels.forEach((o) => { along(o, PATH_W + 18, 'rgba(40,40,56,.85)'); tag(o.x, o.y, 'T', PART_INFO.tunnel.color); });
      pr.bridges.forEach((o) => { along(o, PATH_W + 14, '#8a5a2a'); along(o, PATH_W - 4, '#c89a5a', [6, 6]); tag(o.x, o.y, 'B', PART_INFO.bridge.color); });
      pr.belts.forEach((o) => { if (o.kind === 1) { along(o, PATH_W - 10, 'rgba(47,174,90,.8)'); along(o, 6, '#fff', [10, 10]); } else along(o, PATH_W - 10, 'rgba(106,74,42,.85)', [4, 6]); tag(o.x, o.y, o.kind === 1 ? '»' : '~', o.kind === 1 ? '#2fae5a' : '#6a4a2a'); });
      pr.portals.forEach((o) => { x.setLineDash([8, 8]); x.beginPath(); x.moveTo(o.p[0], o.p[1]); x.lineTo(o.q[0], o.q[1]); x.lineWidth = 3; x.strokeStyle = 'rgba(180,107,255,.8)'; x.stroke(); x.setLineDash([]); tag(o.p[0], o.p[1], 'IN', '#b46bff', 16); tag(o.q[0], o.q[1], 'OUT', '#7a3ad8', 16); });
      pr.pads.forEach((o) => { x.beginPath(); x.roundRect(o.x - 24, o.y - 24, 48, 48, 10); x.fillStyle = 'rgba(255,210,58,.35)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#ffd23a'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 16px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.bonus === 'range' ? 'R' : o.bonus === 'rate' ? 'F' : '$', o.x, o.y + 1); });
      pr.hills.forEach((o) => { x.beginPath(); x.arc(o.x, o.y, o.r, 0, 7); x.fillStyle = 'rgba(138,168,74,.45)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#8aa84a'; x.stroke(); tag(o.x, o.y, '▲', '#6a8a2a', 14); });
      pr.fragile.forEach((o) => { x.beginPath(); x.arc(o.x, o.y, o.r, 0, 7); x.fillStyle = 'rgba(176,112,58,.4)'; x.fill(); x.setLineDash([6, 5]); x.lineWidth = 3; x.strokeStyle = '#d08a4a'; x.stroke(); x.setLineDash([]); tag(o.x, o.y, '✕', '#b0703a', 14); });
      pr.cannons.forEach((o) => tag(o.x, o.y, 'C', '#55606a', 18));
      pr.wells.forEach((o) => { x.beginPath(); x.arc(o.x, o.y, 120, 0, 7); x.setLineDash([4, 8]); x.lineWidth = 2; x.strokeStyle = 'rgba(122,90,255,.6)'; x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(o.x, o.y, SPOT.well.r, 0, 7); x.fillStyle = 'rgba(80,50,200,.45)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#7a5aff'; x.stroke(); tag(o.x, o.y, 'G', '#5a3ad8', 16); });
      pr.levers.forEach((o) => tag(o.x, o.y, o.kind === 'branch' ? 'F' : 'L', o.kind === 'branch' ? '#c87a3a' : '#778', 14));
      pr.rails.forEach((o) => { x.beginPath(); x.moveTo(o.x0, o.y0); x.lineTo(o.x1, o.y1); x.lineWidth = 12; x.strokeStyle = 'rgba(58,160,200,.55)'; x.lineCap = 'round'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); tag(o.x0, o.y0, '◂', '#3aa0c8', 11); tag(o.x1, o.y1, '▸', '#3aa0c8', 11); });
      if (pr.junction) { const j = pr.junction; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(j.a[0], j.a[1]); x.lineTo(j.b[0], j.b[1]); x.lineWidth = 4; x.strokeStyle = '#d0a030'; x.stroke(); x.setLineDash([]); tag(j.a[0], j.a[1], '⇄', '#d0a030', 14); tag(j.b[0], j.b[1], '⇄', '#d0a030', 14); }
      if (pending.current) tag(pending.current.p[0], pending.current.p[1], 'IN', '#b46bff', 16);
    }
    if (tool === 'decor' && spec.decor) spec.decor.forEach((o) => { x.beginPath(); x.arc(o.x, o.y, o.r, 0, 7); x.fillStyle = 'rgba(255,255,255,.28)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.8)'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 12px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.kind.slice(0, 5), o.x, o.y + 1); });
    // entrances and exits: the same moving chevrons the game draws
    chevrons(x);
    if (spec.lanes.length > 1) spec.lanes.forEach((l, li) => { const px = Math.max(18, Math.min(W - 18, l[0][0])), py = Math.max(18, Math.min(H - 18, l[0][1])); x.beginPath(); x.arc(px, py, 11, 0, 7); x.fillStyle = 'rgba(20,60,30,.85)'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#5aff8a'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 13px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(li + 1), px, py + 1); });
    // corner handles
    if (tool === 'move') spec.lanes.forEach((l) => l.forEach((p, i) => { x.beginPath(); x.arc(p[0], p[1], 10, 0, 7); x.fillStyle = i === 0 || i === l.length - 1 ? '#ffd23a' : '#fff'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#222'; x.stroke(); }));
    // pond handles
    if (sel?.kind === 'water' && spec.water[sel.i]) {
      const w = spec.water[sel.i], co = Math.cos(w.rot), si = Math.sin(w.rot);
      const hs: [number, number][] = [[w.x + co * w.rx, w.y + si * w.rx], [w.x - si * w.ry, w.y + co * w.ry]];
      hs.forEach(([hx, hy]) => { x.beginPath(); x.rect(hx - 9, hy - 9, 18, 18); x.fillStyle = '#ffd23a'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#222'; x.stroke(); });
    }
    // problems
    issues.filter((i) => i.at && i.level === 'error').forEach((i) => { x.beginPath(); x.arc(i.at![0], i.at![1], 26, 0, 7); x.lineWidth = 4; x.strokeStyle = '#ff4d4d'; x.setLineDash([6, 5]); x.stroke(); x.setLineDash([]); });
    if (focusAt) { const pulse = 0.5 + 0.5 * Math.sin(tick.current * 8); x.beginPath(); x.arc(focusAt[0], focusAt[1], 34 + pulse * 10, 0, 7); x.lineWidth = 6; x.strokeStyle = `rgba(255,224,102,${0.6 + pulse * 0.4})`; x.stroke(); }
    // stroke in progress
    const s = stroke.current;
    if (s && s.length > 1) { x.beginPath(); x.moveTo(s[0][0], s[0][1]); for (const p of s) x.lineTo(p[0], p[1]); x.lineWidth = PATH_W * 0.5; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); }
    x.restore();
  }, [spec, preview, grid, sel, tool, issues, curves, th, full, fork, xings, focusAt]);
  useEffect(() => { draw(); }, [draw]);
  const drawRef = useRef(draw); drawRef.current = draw;
  useEffect(() => {   // keep the chevrons moving (about 20 fps; paused while a stroke or drag is being made)
    let raf = 0, last = 0;
    const loop = (ts: number) => { raf = requestAnimationFrame(loop); if (ts - last < 50 || stroke.current || drag.current || document.hidden) return; last = ts; tick.current = ts / 1000; drawRef.current(); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ───── pointer ─────
  const wp = (e: React.PointerEvent): Pt => { const c = cv.current!; return [(e.nativeEvent.offsetX / c.clientWidth) * W, (e.nativeEvent.offsetY / c.clientHeight) * H]; };
  const inPond = (w: CustomMap['water'][number], p: Pt) => { const dx = p[0] - w.x, dy = p[1] - w.y, co = Math.cos(w.rot), si = Math.sin(w.rot); const u = (dx * co + dy * si) / w.rx, v = (-dx * si + dy * co) / w.ry; return u * u + v * v <= 1; };
  const pondAt = (p: Pt) => { if (!spec) return -1; for (let i = spec.water.length - 1; i >= 0; i--) if (inPond(spec.water[i], p)) return i; return -1; };
  const handleAt = (p: Pt): 'rx' | 'ry' | null => {
    if (sel?.kind !== 'water' || !spec?.water[sel.i]) return null;
    const w = spec.water[sel.i], co = Math.cos(w.rot), si = Math.sin(w.rot);
    if (Math.hypot(p[0] - (w.x + co * w.rx), p[1] - (w.y + si * w.rx)) < 24) return 'rx';
    if (Math.hypot(p[0] - (w.x - si * w.ry), p[1] - (w.y + co * w.ry)) < 24) return 'ry';
    return null;
  };
  const down = (e: React.PointerEvent) => {
    if (!spec || preview) return;
    const p = wp(e);
    (e.target as Element).setPointerCapture?.(e.pointerId);
    audio.init();
    if (tool === 'track') {
      if (spec.lanes.length >= MAX_LANES) { say(`Up to ${MAX_LANES} tracks. Use Erase to remove one first.`); return; }
      stroke.current = [p]; return;
    }
    if (tool === 'detour') {
      if ((spec.detours?.length ?? 0) >= MAX_DETOURS) { say(`Up to ${MAX_DETOURS} detours. Use Erase to remove one first.`); return; }
      if (!snapToLane(spec, p)) { say('Start the detour on a track.'); return; }
      stroke.current = [p]; return;
    }
    if (tool === 'parts') {
      const k = part, P = spec.parts ?? emptyParts();
      if (count(P, k) >= cap(k)) { say(`Up to ${cap(k)} ${PART_INFO[k].name.toLowerCase()}s.`); return; }
      const setP = (f: (q: Parts) => Parts) => { edit((sp) => ({ ...sp, parts: f(sp.parts ?? emptyParts()) })); audio.play('click', 0.6); };
      if (k === 'tunnel' || k === 'bridge' || k === 'belt' || k === 'mud') {
        const hit = snapToLane(spec, p); if (!hit) { say('Tap on a track.'); return; }
        const o: Seg = { lane: hit.lane, x: Math.round(hit.at[0]), y: Math.round(hit.at[1]), len: SEG_LEN[k === 'mud' ? 'belt' : k] };
        const why = segCheck(spec, k === 'mud' ? 'belt' : k, o); if (why) { say(why); return; }
        setP((q) => k === 'tunnel' ? { ...q, tunnels: [...q.tunnels, o] } : k === 'bridge' ? { ...q, bridges: [...q.bridges, o] } : { ...q, belts: [...q.belts, { ...o, kind: k === 'mud' ? 2 : 1 }] });
        return;
      }
      if (k === 'rail') {
        if (!pending.current) { pending.current = { lane: -1, p: [Math.round(p[0]), Math.round(p[1])] }; say('Now tap the other end of the rail.'); bump((n) => n + 1); return; }
        const a = pending.current.p, b: Pt = [Math.round(p[0]), Math.round(p[1])]; pending.current = null; bump((n) => n + 1);
        const why = railCheck(spec, a, b); if (why) { say(why); return; }
        setP((q) => ({ ...q, rails: [...q.rails, { x0: a[0], y0: a[1], x1: b[0], y1: b[1] }] }));
        return;
      }
      if (k === 'junction') {
        if (spec.lanes.length < 2) { say('A junction needs two tracks.'); return; }
        const hit = snapToLane(spec, p); if (!hit) { say('Tap on a track.'); return; }
        const at: Pt = [Math.round(hit.at[0]), Math.round(hit.at[1])];
        if (!pending.current) { pending.current = { lane: hit.lane, p: at }; say('Now tap a spot on a different track.'); bump((n) => n + 1); return; }
        const a = pending.current; pending.current = null; bump((n) => n + 1);
        const why = junctionCheck(spec, a.lane, a.p, hit.lane, at); if (why) { say(why); return; }
        setP((q) => ({ ...q, junction: { la: a.lane, lb: hit.lane, a: a.p, b: at } }));
        return;
      }
      if (k === 'portal') {
        const hit = snapToLane(spec, p); if (!hit) { say('Tap on a track.'); return; }
        if (!pending.current) { pending.current = { lane: hit.lane, p: [Math.round(hit.at[0]), Math.round(hit.at[1])] }; say('Now tap the exit, on the same track.'); bump((n) => n + 1); return; }
        if (hit.lane !== pending.current.lane) { say('Entry and exit must be on the same track.'); return; }
        const q: Pt = [Math.round(hit.at[0]), Math.round(hit.at[1])], a = pending.current;
        const why = portalCheck(spec, a.lane, a.p, q); if (why) { say(why); pending.current = null; bump((n) => n + 1); return; }
        pending.current = null;
        setP((pp) => ({ ...pp, portals: [...pp.portals, { lane: a.lane, p: a.p, q }] }));
        return;
      }
      const x = Math.round(p[0]), y = Math.round(p[1]);
      const spotK: SpotKind = k === 'forklever' ? 'lever' : (k as SpotKind);
      if (k === 'forklever' && !(spec.detours ?? []).length) { say('Draw a detour first.'); return; }
      const why = spotCheck(spec, spotK, x, y); if (why) { say(why); return; }
      if (k === 'forklever') { setP((q) => ({ ...q, levers: [...q.levers, { x, y, kind: 'branch' as const }] })); return; }
      setP((q) => k === 'pad' ? { ...q, pads: [...q.pads, { x, y, bonus: (['range', 'rate', 'cash'] as const)[q.pads.length % 3] }] } : k === 'hill' ? { ...q, hills: [...q.hills, { x, y, r: SPOT.hill.r }] } : k === 'fragile' ? { ...q, fragile: [...q.fragile, { x, y, r: SPOT.fragile.r }] } : k === 'cannon' ? { ...q, cannons: [...q.cannons, { x, y }] } : k === 'well' ? { ...q, wells: [...q.wells, { x, y }] } : { ...q, levers: [...q.levers, { x, y, kind: 'bridge' as const }] });
      return;
    }
    if (tool === 'decor') {
      const kind = dkind || th.deco[0], r = decorR(kind), x = Math.round(p[0]), y = Math.round(p[1]);
      if (!spec.decor) { say('Tap Edit scenery first.'); return; }
      const why = decorCheck(spec, x, y, r); if (why) { say(why); return; }
      edit((sp) => ({ ...sp, decor: [...(sp.decor ?? []), { x, y, r, kind, v: Math.round(Math.random() * 100) / 100 }] })); audio.play('click', 0.6); return;
    }
    if (tool === 'erase') {
      // track parts and scenery first, then ponds, then tracks
      const P = spec.parts;
      if (P) {
        const near = (a: { x: number; y: number }, rad: number) => Math.hypot(a.x - p[0], a.y - p[1]) < rad;
        const drop = (f: (q: Parts) => Parts) => { edit((sp) => ({ ...sp, parts: f(sp.parts ?? emptyParts()) })); audio.play('click', 0.6); };
        let i: number;
        if ((i = P.tunnels.findIndex((o) => near(o, 36))) >= 0) return drop((q) => ({ ...q, tunnels: q.tunnels.filter((_, k) => k !== i) }));
        if ((i = P.bridges.findIndex((o) => near(o, 36))) >= 0) return drop((q) => ({ ...q, bridges: q.bridges.filter((_, k) => k !== i) }));
        if ((i = P.belts.findIndex((o) => near(o, 36))) >= 0) return drop((q) => ({ ...q, belts: q.belts.filter((_, k) => k !== i) }));
        if ((i = P.portals.findIndex((o) => near({ x: o.p[0], y: o.p[1] }, 28) || near({ x: o.q[0], y: o.q[1] }, 28))) >= 0) return drop((q) => ({ ...q, portals: q.portals.filter((_, k) => k !== i) }));
        if ((i = P.rails.findIndex((o) => Math.min(Math.hypot(o.x0 - p[0], o.y0 - p[1]), Math.hypot(o.x1 - p[0], o.y1 - p[1]), Math.hypot((o.x0 + o.x1) / 2 - p[0], (o.y0 + o.y1) / 2 - p[1])) < 30)) >= 0) return drop((q) => ({ ...q, rails: q.rails.filter((_, k) => k !== i) }));
        if (P.junction && [P.junction.a, P.junction.b].some((j) => Math.hypot(j[0] - p[0], j[1] - p[1]) < 28)) return drop((q) => ({ ...q, junction: null }));
        if ((i = P.pads.findIndex((o) => near(o, 30))) >= 0) return drop((q) => ({ ...q, pads: q.pads.filter((_, k) => k !== i) }));
        if ((i = P.hills.findIndex((o) => near(o, o.r))) >= 0) return drop((q) => ({ ...q, hills: q.hills.filter((_, k) => k !== i) }));
        if ((i = P.fragile.findIndex((o) => near(o, o.r))) >= 0) return drop((q) => ({ ...q, fragile: q.fragile.filter((_, k) => k !== i) }));
        if ((i = P.cannons.findIndex((o) => near(o, 28))) >= 0) return drop((q) => ({ ...q, cannons: q.cannons.filter((_, k) => k !== i) }));
        if ((i = P.wells.findIndex((o) => near(o, SPOT.well.r))) >= 0) return drop((q) => ({ ...q, wells: q.wells.filter((_, k) => k !== i) }));
        if ((i = P.levers.findIndex((o) => near(o, 26))) >= 0) return drop((q) => ({ ...q, levers: q.levers.filter((_, k) => k !== i) }));
      }
      if (spec.detours?.length) {
        const bi = fork.findIndex((b) => { const [d0, d1] = b.divergent ?? [0, 0]; for (let i = d0 + 6; i < d1 - 6; i += 4) if (Math.hypot(b.pts[i * 2] - p[0], b.pts[i * 2 + 1] - p[1]) < 34) return true; return false; });
        if (bi >= 0) { edit((sp) => { const ds = sp.detours!.filter((_, k) => k !== bi); const lv = ds.length ? sp.parts?.levers : sp.parts?.levers.filter((o) => o.kind !== 'branch'); return { ...sp, detours: ds.length ? ds : undefined, parts: sp.parts && lv ? { ...sp.parts, levers: lv } : sp.parts }; }); audio.play('click', 0.6); return; }
      }
      if (spec.decor) { const di = spec.decor.findIndex((o) => Math.hypot(o.x - p[0], o.y - p[1]) < o.r + 4); if (di >= 0) { edit((sp) => ({ ...sp, decor: sp.decor!.filter((_, k) => k !== di) })); audio.play('click', 0.6); return; } }
      const pi = pondAt(p);
      if (pi >= 0) { edit((s) => ({ ...s, water: s.water.filter((_, i) => i !== pi) })); setSel(null); audio.play('click', 0.6); return; }
      const nl = nearestLane(p, spec.lanes, spec.theme);
      if (nl.lane >= 0 && nl.d < 34) { edit((s) => dropLane(s, nl.lane)); setSel(null); audio.play('click', 0.6); }
      return;
    }
    if (tool === 'water') {
      const h = handleAt(p);
      if (h && sel?.kind === 'water') { undo.current.push(snapOf(spec)); redo.current = []; drag.current = { kind: h, i: sel.i }; return; }
      const pi = pondAt(p);
      if (pi >= 0) { setSel({ kind: 'water', i: pi }); undo.current.push(snapOf(spec)); redo.current = []; drag.current = { kind: 'pond', i: pi, dx: spec.water[pi].x - p[0], dy: spec.water[pi].y - p[1] }; return; }
      if (spec.water.length >= MAX_WATER) { say(`Up to ${MAX_WATER} ${WATER_LABEL[spec.theme].toLowerCase()}s.`); return; }
      const w = { x: Math.round(p[0]), y: Math.round(p[1]), rx: 70, ry: 46, rot: 0 };
      if (!waterClear(w, spec.lanes, spec.theme)) { say('Too close to a track or the board edge.'); return; }
      edit((s) => ({ ...s, water: [...s.water, w] })); setSel({ kind: 'water', i: spec.water.length }); audio.play('click', 0.6); return;
    }
    if (tool === 'move') {
      for (let li = 0; li < spec.lanes.length; li++) for (let v = 0; v < spec.lanes[li].length; v++) {
        const q = spec.lanes[li][v];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 26) { undo.current.push(snapOf(spec)); redo.current = []; drag.current = { kind: 'vertex', lane: li, v }; setSel({ kind: 'lane', i: li }); return; }
      }
      const h = handleAt(p);
      if (h && sel?.kind === 'water') { undo.current.push(snapOf(spec)); redo.current = []; drag.current = { kind: h, i: sel.i }; return; }
      const pi = pondAt(p);
      if (pi >= 0) { setSel({ kind: 'water', i: pi }); undo.current.push(snapOf(spec)); redo.current = []; drag.current = { kind: 'pond', i: pi, dx: spec.water[pi].x - p[0], dy: spec.water[pi].y - p[1] }; return; }
      setSel(null);
    }
  };
  const move = (e: React.PointerEvent) => {
    if (!spec) return;
    const p = wp(e);
    if (stroke.current) {
      const s = stroke.current, l = s[s.length - 1];
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 8) { s.push(p); draw(); }
      return;
    }
    const d = drag.current; if (!d) return;
    if (d.kind === 'vertex') {
      const q: Pt = [Math.round(Math.max(0, Math.min(W, p[0]))), Math.round(Math.max(0, Math.min(H, p[1])))];
      setSpec((s) => {
        if (!s) return s;
        const l = s.lanes[d.lane].slice(), last = d.v === l.length - 1;
        if (d.v === 0 || last) {   // end points slide along their edge
          const prev = l[d.v], onX = prev[0] <= 0 || prev[0] >= W;
          l[d.v] = onX ? [prev[0], Math.max(PATH_W, Math.min(H - PATH_W, q[1]))] : [Math.max(PATH_W, Math.min(W - PATH_W, q[0])), prev[1]];
        } else l[d.v] = [Math.max(30, Math.min(W - 30, q[0])), Math.max(30, Math.min(H - 30, q[1]))];
        return { ...s, lanes: s.lanes.map((x, i) => (i === d.lane ? l : x)) };
      });
    } else if (d.kind === 'pond') {
      setSpec((s) => s && ({ ...s, water: s.water.map((w, i) => (i === d.i ? { ...w, x: Math.round(Math.max(20, Math.min(W - 20, p[0] + d.dx))), y: Math.round(Math.max(20, Math.min(H - 20, p[1] + d.dy))) } : w)) }));
    } else {
      setSpec((s) => {
        if (!s) return s;
        const w = s.water[d.i]; if (!w) return s;
        if (d.kind === 'rx') { const dx = p[0] - w.x, dy = p[1] - w.y; return { ...s, water: s.water.map((v, i) => (i === d.i ? { ...v, rx: Math.round(Math.max(30, Math.min(150, Math.hypot(dx, dy)))), rot: Math.atan2(dy, dx) } : v)) }; }
        const co = Math.cos(w.rot), si = Math.sin(w.rot), v = -(p[0] - w.x) * si + (p[1] - w.y) * co;
        return { ...s, water: s.water.map((q, i) => (i === d.i ? { ...q, ry: Math.round(Math.max(24, Math.min(110, Math.abs(v)))) } : q)) };
      });
    }
  };
  const up = (e: React.PointerEvent) => {
    if (!spec) return;
    if (stroke.current) {
      const s = stroke.current; stroke.current = null;
      if (tool === 'detour') {
        const a = snapToLane(spec, s[0]), b = snapToLane(spec, s[s.length - 1]);
        if (!a || !b || a.lane !== b.lane) { say('Start and end the detour on the same track.'); draw(); return; }
        if (b.d - a.d < 250) { say(b.d < a.d ? 'Draw the detour in the direction balloons travel.' : 'The detour should span more of the track.'); draw(); return; }
        const mid = simplify(s, 14).slice(1, -1).map((q): Pt => [Math.round(q[0]), Math.round(q[1])]);
        const det: Detour = { lane: a.lane, mode: dmode, s: [Math.round(a.at[0]), Math.round(a.at[1])], e: [Math.round(b.at[0]), Math.round(b.at[1])], pts: mid };
        edit((sp) => ({ ...sp, detours: [...(sp.detours ?? []), det] })); audio.play('click', 0.6);
        return;
      }
      const r = strokeToLane(s);
      if (!r.ok) { say(r.why); draw(); return; }
      edit((sp) => ({ ...sp, lanes: [...sp.lanes, r.pts] }));
      setSel({ kind: 'lane', i: spec.lanes.length }); audio.play('click', 0.6);
      return;
    }
    if (drag.current) {
      const d = drag.current; drag.current = null;
      // a pond the player dragged onto a track snaps back to its last good place
      if (d.kind !== 'vertex') {
        const bad = (s: CustomMap) => s.water.findIndex((w) => !waterClear(w, s.lanes, s.theme));
        const bi = bad(spec);
        if (bi >= 0 && undo.current.length) { const j = undo.current.pop()!; const o = JSON.parse(j) as Snap; setSpec((s) => s && ({ ...s, water: o.water })); say('A pond cannot sit on a track.'); }
      }
    }
    void e;
  };

  const showAt = (p: Pt) => { setFocusAt(p); window.clearTimeout(focusT.current); focusT.current = window.setTimeout(() => setFocusAt(null), 3000); };
  const tierFix = (t: number) => edit((s) => ({ ...s, tier: t }), false);
  const errs = issues.filter((i) => i.level === 'error'), warns = issues.filter((i) => i.level === 'warn');
  const canSave = !!spec && spec.lanes.length > 0 && errs.length === 0 && spec.name.trim().length > 0;
  const finish = (andTest: boolean) => {
    if (!spec || !canSave) return;
    const clean = sanitize({ ...spec, tested: spec.tested || andTest })!;
    if (andTest) { stashCustom(clean); audio.play('click'); onTest(clean.id); return; }   // testing never saves: the edits ride along unsaved and come back with you
    if (!saveCustom(clean)) { say('Your library is full (30 maps). Delete one first.'); return; }
    orig.current = snapOf(clean);
    audio.play('click');
    onBack();
  };
  const back = () => { if (dirty) setLeave(true); else onBack(); };

  // keyboard: Ctrl+Z / Ctrl+Y, Delete removes the selection
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); doRedo(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && spec) { e.preventDefault(); edit((s) => sel.kind === 'water' ? { ...s, water: s.water.filter((_, i) => i !== sel.i) } : dropLane(s, sel.i)); setSel(null); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (sel?.kind !== 'water' || !spec) return; e.preventDefault();
        const dx = e.key === 'ArrowLeft' ? -6 : e.key === 'ArrowRight' ? 6 : 0, dy = e.key === 'ArrowUp' ? -6 : e.key === 'ArrowDown' ? 6 : 0;
        edit((s) => ({ ...s, water: s.water.map((w, i) => (i === sel.i ? { ...w, x: w.x + dx, y: w.y + dy } : w)) }));
      }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  // ───── style picker ─────
  if (!spec) return (
    <div className="ed ed-pick">
      <header className="ed-head"><button className="icon-btn" onClick={onBack} aria-label="Back"><Back /></button><h1>New Map: Choose a Style</h1></header>
      <div className="ed-styles">
        {THEMES.map((t, i) => (
          <button key={i} className="ed-style" onClick={() => { audio.init(); audio.play('click'); setTheme0(i); }} style={{ background: `linear-gradient(135deg, ${t.ground[2]}, ${t.ground[1]})`, ['--tc' as any]: t.accent }}>
            <PickThumb idx={i * 5} cls="ed-style-img" />
            <span className="ed-style-txt"><strong>{t.name}</strong><small>{WATER_LABEL[i]} · {t.deco.filter((d, j, a) => a.indexOf(d) === j).slice(0, 3).join(', ')}</small></span>
          </button>
        ))}
      </div>
    </div>
  );

  const chip = (label: string, val: string, lvl: 'good' | 'ok' | 'bad' | 'none', tip: string) => <span className={'ed-chip ' + lvl} title={tip}><b>{label}</b><i>{val}</i></span>;
  const m = metrics;
  const lenL = !m ? 'none' : m.len < 1060 ? 'bad' : m.len < 1560 || m.len > 5000 ? 'ok' : 'good';
  const covL = !m ? 'none' : m.reach >= 0.9 ? 'good' : m.reach >= 0.7 ? 'ok' : 'bad';
  const shL = !m ? 'none' : m.share >= 0.35 ? 'good' : m.share >= 0.2 ? 'ok' : 'bad';
  const balL = !m ? 'none' : m.quarters >= 3 && m.skew < 0.3 ? 'good' : m.quarters >= 2 ? 'ok' : 'bad';
  const tools: { id: Tool; name: string; tip: string }[] = [
    { id: 'track', name: 'Track', tip: 'Drag a line across the board. Ends that stop short run on to the edge by themselves.' },
    { id: 'detour', name: 'Detour', tip: 'Drag from one spot on a track to a later spot on the same track to make a second route' },
    { id: 'water', name: WATER_LABEL[spec.theme], tip: 'Tap to place; drag to move; drag a yellow square to resize' },
    { id: 'parts', name: 'Parts', tip: 'Tunnels, bridges, portals, pads, hills and more' },
    { id: 'decor', name: 'Scenery', tip: 'Place or erase trees, rocks and other scenery' },
    { id: 'move', name: 'Move', tip: 'Drag a corner of a track or a pond' },
    { id: 'erase', name: 'Erase', tip: 'Tap a track or pond to remove it' },
  ];
  const coach = preview ? 'Preview: this is how the map looks in play.' : spec.lanes.length === 0 && tool === 'track' ? 'Draw a track: drag a line across the board. Ends that stop short run on to the edge.' : tool === 'track' ? 'Drag another track (up to 3), or place water.' : tool === 'water' ? 'Tap empty ground to place; drag the yellow squares to resize.' : tool === 'parts' ? PART_INFO[part].tip : tool === 'decor' ? (spec.decor ? 'Pick a kind and tap empty ground. Erase removes scenery.' : 'Tap Edit scenery to place it by hand.') : tool === 'move' ? 'Drag a yellow or white corner, or a pond.' : 'Tap a track or pond to remove it.';

  return (
    <div className="ed" style={{ ['--accent' as any]: th.accent }}>
      <header className="ed-head">
        <button className="icon-btn" onClick={back} aria-label="Back"><Back /></button>
        <input className="ed-name" value={spec.name} maxLength={28} onChange={(e) => edit((s) => ({ ...s, name: e.target.value }), false)} aria-label="Map name" />
        <span className="ed-style-tag" style={{ background: th.ground[1] }}>{th.name}</span>
        <span className="ed-sp" />
        <button className="icon-btn" disabled={!undo.current.length} onClick={doUndo} aria-label="Undo" title="Undo (Ctrl+Z)"><Ai k="undo" size={20} /></button>
        <button className="icon-btn ed-redo" disabled={!redo.current.length} onClick={doRedo} aria-label="Redo" title="Redo (Ctrl+Y)"><Ai k="undo" size={20} /></button>
        <button className={'btn btn-ghost ed-btn' + (preview ? ' on' : '')} aria-pressed={preview} onClick={() => setPreview((v) => !v)}>Preview</button>
        <button className={'btn btn-ghost ed-btn' + (canSave ? '' : ' blocked')} onClick={() => (canSave ? finish(true) : setBlocked(true))} title={canSave ? 'Play this map in Practice mode' : 'See what needs fixing first'}><Ai k="play" size={18} />Test</button>
        <button className={'btn btn-play ed-btn' + (canSave ? '' : ' blocked')} onClick={() => (canSave ? finish(false) : setBlocked(true))} title={canSave ? 'Save to My maps' : 'See what needs fixing first'}><Ai k="check" size={18} />Save</button>
      </header>
      <div className="ed-body">
        <nav className="ed-rail" aria-label="Tools">
          {tools.map((t) => <button key={t.id} className={tool === t.id ? 'on' : ''} aria-pressed={tool === t.id} title={t.tip} onClick={() => { setTool(t.id); setPreview(false); setSel(null); pending.current = null; audio.play('click', 0.5); }}>{t.name}</button>)}
          <button title="Show or hide the 100 px guide grid" className={grid ? 'sub on' : 'sub'} onClick={() => setGrid((v) => !v)}>Grid</button>
          <button className="sub" title="Scatter the scenery differently (see it in Preview)" onClick={() => { edit((s) => { const seed = (Math.random() * 1e9) | 0; const t = { ...s, seed }; return s.decor ? { ...t, decor: scatterDecor(t, s.lanes.map((l) => lanePath(l, s.theme)), s.water) } : t; }); say('Scenery re-rolled. Tap Preview to see it.'); }}>Re-Roll Decor</button>
          <button className="sub" disabled={!spec.lanes.length && !spec.water.length} title="Remove everything" onClick={() => { edit((s) => ({ ...s, lanes: [], water: [], parts: undefined, decor: undefined, detours: undefined })); setSel(null); pending.current = null; }}>Clear</button>
        </nav>
        <div className="ed-stage">
          <canvas ref={cv} width={Math.round(W * K)} height={Math.round(H * K)} className={'ed-canvas t-' + tool} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
          <div className="ed-coach">{hint || coach}</div>
        </div>
        <aside className="ed-side">
          {tool === 'parts' && spec.lanes.length > 0 && (
            <div className="ed-parts" role="group" aria-label="Track parts">
              {PART_ORDER.filter((k) => k !== 'well' || spec.theme === 9).map((k) => <button key={k} className={part === k ? 'on' : ''} aria-pressed={part === k} title={PART_INFO[k].tip} style={{ ['--pc' as any]: PART_INFO[k].color }} onClick={() => { setPart(k); pending.current = null; bump((n) => n + 1); }}>{PART_INFO[k].name}<i>{count(spec.parts ?? emptyParts(), k)}/{cap(k)}</i></button>)}
              <div className="ed-flags">
                <label>Board <select value={(spec.parts ?? emptyParts()).region ?? ''} onChange={(e) => edit((sp) => ({ ...sp, parts: { ...(sp.parts ?? emptyParts()), region: (e.target.value || null) as 'grow' | 'shrink' | null } }))}><option value="">stays the same</option><option value="grow">grows each round</option><option value="shrink">shrinks each round</option></select></label>
                {([['night', 'Night rounds', true], ['crates', 'Crates', true], ['haunt', 'Haunting', spec.theme === 6], ['sand', 'Sandstorms', spec.theme === 2]] as const).filter((f) => f[2]).map(([key, label]) => (
                  <label key={key}><input type="checkbox" checked={!!(spec.parts ?? emptyParts())[key]} onChange={(e) => edit((sp) => ({ ...sp, parts: { ...(sp.parts ?? emptyParts()), [key]: e.target.checked } }))} />{label}</label>
                ))}
              </div>
            </div>
          )}
          {tool === 'detour' && (
            <div className="ed-parts" role="group" aria-label="Detour kind">
              {([['alt', 'Fork', 'Balloons take either route in turn.'], ['switch', 'Switch', 'The open route flips every few seconds.'], ['shortcut', 'Shortcut', 'A shorter route that opens partway through each round.']] as const).map(([m, n, tip]) => <button key={m} className={dmode === m ? 'on' : ''} aria-pressed={dmode === m} title={tip} onClick={() => setDmode(m)}>{n}</button>)}
              <p className="ed-note">{(spec.detours?.length ?? 0)}/{MAX_DETOURS} detours. Drag on a track, out and around, and back onto it farther along.</p>
            </div>
          )}
          {tool === 'parts' && spec.lanes.length === 0 && <p className="ed-note">Draw a track first, then add parts to it.</p>}
          {tool === 'decor' && (
            <div className="ed-parts" role="group" aria-label="Scenery">
              {!spec.decor ? <button className="on" onClick={() => edit((sp) => ({ ...sp, decor: scatterDecor(sp, sp.lanes.map((l) => lanePath(l, sp.theme)), sp.water) }))}>Edit Scenery</button>
                : <>{th.deco.filter((d, i, a) => a.indexOf(d) === i).map((d) => <button key={d} className={(dkind || th.deco[0]) === d ? 'on' : ''} onClick={() => setDkind(d)}>{d}</button>)}
                  <button onClick={() => edit((sp) => ({ ...sp, decor: undefined }))} title="Go back to automatic scenery">Auto Scenery</button></>}
            </div>
          )}
          <div className="ed-seg" role="group" aria-label="Difficulty tier">
            {TIER_NAMES.map((n, i) => <button key={n} className={spec.tier === i ? 'on' : ''} aria-pressed={spec.tier === i} onClick={() => tierFix(i)} title="Sets how tough the balloons get">{n}</button>)}
          </div>
          <div className="ed-chips" aria-label="Map quality">
            {chip('Length', m ? Math.round(m.len) + ' px' : '–', lenL, 'How far balloons travel. Longer gives towers more time.')}
            {chip('Coverage', m ? Math.round(m.reach * 100) + '%' : '–', covL, 'Share of the board within tower reach of the track.')}
            {chip('Strong spots', m ? Math.round(m.share * 100) + '%' : '–', shL, 'How much track the best tower position can reach.')}
            {chip('Balance', m ? m.quarters + '/4 zones' : '–', balL, 'Spread of the track across the board.')}
          </div>
          <button className="btn btn-ghost pretty-btn" disabled={!spec.lanes.length || preview} onClick={doPretty} title="Smooth the bends and nudge the route toward a better-scoring layout. Press again for a different take."><Ai k="sparkle" size={20} />Pretty It</button>
          <ul className="ed-issues">
            {pmsg && <li className="ok pretty-note">{pmsg}</li>}
            {note && !errs.some((i) => i.text === note) && <li className="err note"><b>Could not do that</b>{note}</li>}
            {!spec.lanes.length && <li className="ok">Start by dragging out a track across the board.</li>}
            {spec.lanes.length > 0 && errs.map((i, k) => <li key={'e' + k} className={'err' + (i.at ? ' go' : '')} onClick={() => i.at && showAt(i.at)}><b>Problem {errs.length > 1 ? k + 1 : ''}</b>{i.text}{i.fix && <span className="fix"><em>How to fix:</em> {i.fix}</span>}</li>)}
            {warns.map((i, k) => <li key={'w' + k} className={'warn' + (i.at ? ' go' : '')} onClick={() => i.at && showAt(i.at)}>{i.text}{i.fix && <span className="fix"><em>Tip:</em> {i.fix}</span>}</li>)}
            {!errs.length && !warns.length && spec.lanes.length > 0 && <li className="ok">Looks good. Test it, then save.</li>}
          </ul>
        </aside>
      </div>
      {blocked && (
        <div className="modal-back" onClick={() => setBlocked(false)}>
          <div className="modal ed-block" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="cone" size={40} />Not Ready to Save Yet</h2>
            <p className="muted">Fix {errs.length + (spec.name.trim() ? 0 : 1) || 'these'} thing{errs.length + (spec.name.trim() ? 0 : 1) === 1 ? '' : 's'} first:</p>
            <ul className="ed-issues">
              {!spec.name.trim() && <li className="err"><b>Problem</b>Your map needs a name.<span className="fix"><em>How to fix:</em> Type a name in the box at the top.</span></li>}
              {errs.map((i, k) => <li key={k} className="err"><b>Problem {errs.length > 1 ? k + 1 : ''}</b>{i.text}{i.fix && <span className="fix"><em>How to fix:</em> {i.fix}</span>}</li>)}
            </ul>
            <div className="draft-btns">
              <button className="btn btn-play" onClick={() => { setBlocked(false); if (errs[0]?.at) showAt(errs[0].at); }}>{errs[0]?.at ? 'Show Me Where' : 'OK'}</button>
            </div>
          </div>
        </div>
      )}
      {leave && (
        <div className="modal-back" onClick={() => setLeave(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="ttl"><Ai k="nervous" size={40} />Leave the Editor?</h2>
            <p className="muted">You have changes that are not saved.</p>
            <div className="draft-btns">
              <button className="btn btn-ghost" onClick={() => setLeave(false)}>Keep Editing</button>
              <button className="btn btn-ghost" onClick={() => { if (spec) clearStash(spec.id); onBack(); }}>Discard</button>
              <button className="btn btn-play" disabled={!canSave} onClick={() => finish(false)}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
