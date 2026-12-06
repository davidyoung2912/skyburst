import { WalletFx } from './WalletFx';
import { Ai } from './AnimIcons';
import { TowerFx } from './CardAnim';
import { BadRoundModal, RunCoachPanel } from './BadRound';
import { GoalOfferModal, GoalResultModal } from './Goals';
import { ACTIVE_BY, PASSIVE_BY } from '../game/goals';
import { RAIDERS } from '../game/raiders';
import { beatOf, chapterOf } from '../game/story';
import { balloonById, counterTowers } from '../game/intel';
import { applyPerks, endReport, lockedCounterHint, nextUnlocks, mapsCleared, runScore, unlockedTowers } from './meta';
import { GuideOverlay } from './InfoScreens';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RoundCheer, Finale } from './Celebrate';
import { RunStatsModal, RunData } from './RunStatsModal';
import { Chart } from './icons';
import { gstats, fmtDur, fmtClock } from './gamestats';
import { tips, statTip } from './tips';
import { useScreenTips } from './useTips';
import { audio } from '../game/audio';
import { BALLOON_LIST } from '../game/balloons';
import { Balloon, Game, Snapshot, Tower } from '../game/engine';
import { THEMES } from '../game/maps';
import { Ghost, Renderer } from '../game/render';
import { railPos } from '../game/maps';

interface Target { x: number; y: number; valid: boolean; snapped: boolean; plat: number; }
import { balloonIcon, towerIcon } from '../game/sprites';
import { Draft } from './Draft';
import { BonusArcade, pickBonus } from './BonusArcade';
import { TriviaPop, pickTrivia } from './TriviaPop';
import { dailyChallenge } from './progress';
import { lbName, submitScore } from './leaderboard';
import { encodeGhost } from '../game/sharecode';
import { dailyMission } from '../game/mission';
import { encodeRun } from '../game/seedcode';
import { buzz, setHaptics } from './haptics';
import { SettingsPanel } from './SettingsPanel';
import { getDif, difFactor, mergeDif } from './diffSettings';
import { QualityGovernor, partCapFor, perfEnabled, togglePerf } from './perf';
import { getMapSet } from '../game/maps';
import { CARD_BY_ID, ENEMIES, FACTION_BONUS, factionMods, mergeMods, missionFor, missionMods, ruleMods, RULES, Mission, PlayMode, SLOT_NAME } from '../game/mission';
import { FIELD, FIELD_BY_ID, fieldIcon } from '../game/field';
import { STRIKES, STRIKE_BY_ID, STRIKE_MAX, strikeIcon } from '../game/ordnance';
import { H as MAP_H, W as MAP_W, setBoard } from '../game/maps';
import { HERO_BY_ID, HERO_LIST, heroNextAt, heroPrevAt, isHero } from '../game/heroes';
import { canUpgrade, CATEGORIES, computeStats, TOWER_LIST, TOWERS, upAt } from '../game/towers';
import { Category, CUSTOM_BASE, Difficulty, isCampaignMap, isLargeMap, TargetMode } from '../game/types';
import { lenRounds, MapLength } from '../game/maps';
import { RunToast } from './RunToast';
import { EvtDrag } from './EvtDrag';
import { useSwipeClose } from './useSwipeClose';
import { IntelPanel, IntelData, Traits, UnitInfo } from './IntelPanel';
import { balloonIntel } from '../game/intel';
import { towerIntel } from '../game/intel';
import { Help, Clock, Auto, Bolt, Bulb, Close, Coin, Fast, Gear, Heart, Lock, Pin, Play, Speaker, Star, Hammer } from './icons';
import { Save, shuffleWaves, waveSetOf } from './store';
import { computeHint, Hint } from '../game/hint';
import { effectiveTowerIds, effectiveUpgradePaths, OnScreen } from '../game/intel';
import { progress } from './progress';
import { PracticeChecklist } from './Practice';
import { roundSaves, RoundSave } from '../game/roundsave';
import { curseBonus, goalText, Goal, Mods, modChips, PERKS, TWIST_BY_ID, weeklyScore } from '../game/challenges';
import { rankOf, runXp } from '../game/command';

export interface ChalRun { kind: 'ladder' | 'weekly' | 'run' | 'custom' | 'mode'; modeId?: string; ghost?: import('../game/sharecode').Ghost; id: string; title: string; mods: Mods; goals?: [Goal, Goal]; weekKey?: string; twists?: string[]; variant?: string; }

interface Props {
  mapIdx: number; diff: Difficulty['id']; data: Save; update: (f: (s: Save) => Save) => void;
  onQuit: () => void; onRestart: () => void; onNext: () => void;
  daily?: string; wild?: string; waveOverride?: number; chal?: ChalRun; len?: MapLength; mode?: PlayMode; preset?: { rule?: string; enemy?: string; ids?: string[] }; practice?: boolean; story?: boolean; loadSave?: RoundSave;
}

const PATH_COLORS = ['#ffd23a', '#5affc8', '#ff6aff'];
function CashNum({ v }: { v: number }) {
  const prev = useRef(v); const [k, setK] = useState(0); const [up, setUp] = useState(true);
  useEffect(() => { if (v !== prev.current) { setUp(v > prev.current); setK((n) => n + 1); prev.current = v; } }, [v]);
  return <b key={k} className={k ? (up ? 'bump up' : 'bump dn') : ''}>{v.toLocaleString()}</b>;
}
const ABILITY_NAMES: Record<string, string> = { barrage: 'Barrage', meteor: 'Meteor', blizzard: 'Blizzard', overcharge: 'Overcharge', goldrush: 'Gold Rush', advance: 'Advance', annihilate: 'Annihilate', timestop: 'Time Stop', stormcall: 'Storm Call', minefield: 'Minefield', hurricane: 'Hurricane', relocate: 'Relocate' };

/** the build drawer reopens on the unit type tab you last used */
type BuildCat = Category | 'strikes' | 'summon' | 'eng' | 'hero';
let lastBuildCat: BuildCat = 'ranged';
let lastTower: Category = 'ranged';
let lastGear: BuildCat = 'strikes';
const NO_IDS = new Set<string>();
/** balloon types on screen right now, with counts */
function onScreenMix(game: Game): OnScreen[] {
  const m = new Map<string, OnScreen>();
  for (const b of game.balloons) {
    if (b.dead || b.def.hidden || b.def.ghostFx) continue;
    const e = m.get(b.def.id);
    if (e) e.n++; else m.set(b.def.id, { def: b.def, n: 1 });
  }
  return [...m.values()];
}
const BAD_KEY = 'skyburst-nobadround';
const badMuted = () => { try { return localStorage.getItem(BAD_KEY) === '1'; } catch { return false; } };
const setBadMuted = (v: boolean) => { try { if (v) localStorage.setItem(BAD_KEY, '1'); else localStorage.removeItem(BAD_KEY); } catch { /* ignore */ } };
export function GameScreen({ mapIdx, diff, data, update, onQuit, onRestart, onNext, daily, wild, waveOverride, chal, len, mode, preset, practice, story, loadSave }: Props) {
  const dz = daily ? dailyChallenge(daily) : null;
  const [mission, setMission] = useState<Mission>(() => dz ? dailyMission(mapIdx, dz.rule, dz.enemy) : missionFor(mapIdx, chal ? 'classic' : mode ?? 'classic'));
  const waveSet = waveOverride ?? waveSetOf(data, mapIdx, diff);
  const game = useMemo(() => {
    const base: Mods = chal?.mods ?? { ...(len && len !== 'normal' ? { rounds: lenRounds(diff, len) } : {}), ...(dz ? { ...missionMods(dailyMission(mapIdx, dz.rule, dz.enemy)), ...(wild && TWIST_BY_ID[wild] ? TWIST_BY_ID[wild].mods : {}) } : mode && mode !== 'classic' ? missionMods(missionFor(mapIdx, mode)) : {}) };
    const cust = !chal && !dz && !practice ? getDif(data) : null;
    const mb: Mods = cust ? mergeDif(base, cust) : base;
    const g = new Game(mapIdx, diff, waveSet, !chal && !dz && !practice && mapIdx < 50 ? { ...mb, styled: true } : mb);
    if (cust) { g.sellMul = cust.sell; g.leakMul = cust.leak; g.userMul = difFactor(cust); g.bossMul = cust.boss; g.raidHpMul = cust.raidHp; g.heroXpMul = cust.heroXp; g.camoMode = cust.camo < 1 ? 'rare' : cust.camo > 1 ? 'common' : 'normal'; }
    g.speed = data.gameSpeed ?? 1;
    return g;
  }, [mapIdx, diff]);
  useMemo(() => { game.ghost = chal?.ghost ?? null; }, [game]); // eslint-disable-line
  useMemo(() => { // a loaded save: rewind to the opening of the saved round, exactly like a round retry
    if (!loadSave) return;
    game.checkpoint = { round: loadSave.round, data: loadSave.data, obstacles: loadSave.obstacles };
    game.retryRound();
    game.say('Save loaded. Build, then press Start when you are ready to play round ' + loadSave.round + '.', 5);
  }, [game]); // eslint-disable-line
  useMemo(() => { // campaign-only meta: Workshop perks and roster pacing
    if (chal || daily) return;
    applyPerks(game, data.shop ?? []);
    if (!mode || mode === 'classic') game.unlocked = unlockedTowers(data, mapIdx);
    if ((!mode || mode === 'classic') && !practice && isCampaignMap(mapIdx) && !data.allUpgrades) { game.towerXp = { ...(data.towerXp ?? {}) }; if (loadSave) game.xpAwardedRound = loadSave.round - 1; game.onXp = (gain) => update((s) => { const x = { ...(s.towerXp ?? {}) }; for (const [id, g] of Object.entries(gain)) x[id] = (x[id] ?? 0) + g; return { ...s, towerXp: x }; }); }
  }, [game]); // eslint-disable-line
  game.goalsOn = !chal && !daily && !data.goalsOff && !practice;
  game.raidersOn = !chal && !daily && !practice && !data.raidersOff;
  { const mf = data.momFreq ?? 'normal'; game.momentsOn = !chal && !daily && !practice && mf !== 'off'; game.momGap = mf === 'rare' ? 1.9 : mf === 'busy' ? 0.65 : mf === 'chaos' ? 0.4 : 1; game.momOff = new Set(data.momOff ?? []); game.rewardMul = data.rewardSize === 'small' ? 0.6 : data.rewardSize === 'big' ? 1.5 : 1; { const cp = data.comboPay ?? 'auto'; game.comboMode = cp !== 'auto' ? cp : game.diff.id === 'easy' ? 'light' : game.diff.id === 'medium' ? 'rare' : 'off'; const pm = data.perfectMedals ?? 'auto'; game.perfectMode = pm === 'on' ? 'classic' : pm === 'off' ? 'off' : game.diff.id === 'easy' ? 'light' : 'off'; } game.autoPick = data.autoPick === 'on'; game.tapMul = data.tapForgive === 'small' ? 0.9 : data.tapForgive === 'large' ? 1.6 : 1.2; game.warnMul = data.warnTime === 'short' ? 0.7 : data.warnTime === 'long' ? 1.6 : 1; game.slowOnMoment = !!data.slowMo; game.floatMode = data.floatText ?? 'all'; game.autoNext = data.autoNext ?? 0; game.earlyMode = data.earlyMode ?? 'normal'; game.raidMul = data.raidFreq === 'rare' ? 1.8 : data.raidFreq === 'often' ? 0.6 : 1; }
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sellAsk, setSellAsk] = useState(-1);
  const trySell = (uid: number) => { if (data.confirmSell !== false && sellAsk !== uid) { setSellAsk(uid); window.setTimeout(() => setSellAsk((v) => (v === uid ? -1 : v)), 2500); return; } setSellAsk(-1); game.sell(uid); };
  const [unlockShow, setUnlockShow] = useState<string[] | null>(null);
  const [endInfo, setEndInfo] = useState<{ score: number; best: boolean; assisted?: boolean; prev: number; unlocks: string[]; territory: number } | null>(null);
  const [confirmShuffle, setConfirmShuffle] = useState(false);
  // mission setup: roguelite drafts a rule, Fixed Loadout picks six towers; the map waits (paused) until done
  const rulePicks = useMemo(() => [...RULES].sort(() => Math.random() - 0.5).slice(0, 3), []);
  const facPicks = useMemo(() => ENEMIES.filter((e) => e.id !== 'none').sort(() => Math.random() - 0.5).slice(0, 3), []);
  useEffect(() => { // a run code skips the drafts and sets up the same run
    if (!preset) return;
    if (mode === 'rogue') { const m = missionFor(mapIdx, 'rogue', preset.rule); Object.assign(game.mods, ruleMods(m.rule, mapIdx)); setMission(m); }
    if (preset.ids) game.mods.ids = preset.ids;
    if (preset.enemy) takeFaction(preset.enemy);
  }, []); // eslint-disable-line
  const [mastery, setMastery] = useState<string[]>([]);
  const [esc, setEsc] = useState<typeof ENEMIES | null>(null);
  const escRound = useRef(0);
  const takeFaction = (id: string) => {
    const card = ENEMIES.find((e) => e.id === id)!;
    const m = mergeMods(game.mods, { ...factionMods(card), popMul: FACTION_BONUS[id] ?? 1.1 });
    Object.assign(game.mods, m); game.refreshSchedule(); setMission((v) => ({ ...v }));
  };
  const [draft, setDraft] = useState<'rule' | 'enemy' | 'loadout' | null>(() => (chal || daily || preset ? null : mode === 'rogue' ? 'rule' : mode === 'mission' && missionFor(mapIdx, 'mission').rule?.id === 'loadout' ? 'loadout' : null));
  useEffect(() => { if (draft) game.paused = true; else if (game.paused && !menu) game.paused = false; }, [draft]); // eslint-disable-line
  // bonus arcade round, offered every third round in every mode and always skippable
  const [bonus, setBonus] = useState<{ round: number; idx: number } | null>(null);
  const [bonusRun, setBonusRun] = useState<number | null>(null);
  const [quizOffer, setQuizOffer] = useState<number | null>(null);   // round the pop quiz is offered after
  const [quizRun, setQuizRun] = useState<number | null>(null);
  const quizOffered = useRef(0);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const offered = useRef(0);
  const [hint, setHint] = useState<Hint | null>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const [hintPos, setHintPos] = useState<{ left: number; top: number } | null>(null);
  // slide the hint card to whichever spot keeps it fully on screen without covering what it is pointing at
  useLayoutEffect(() => {
    const card = hintRef.current, wrap = wrapRef.current, r = rendRef.current;
    if (!hint || !card || !wrap || !r || hint.x === undefined || hint.y === undefined) { setHintPos(null); return; }
    const sw = wrap.clientWidth, sh = wrap.clientHeight, cw = card.offsetWidth, ch = card.offsetHeight, m = 10;
    const tx = (r.ox + hint.x * r.k) / r.dpr, ty = (r.oy + hint.y * r.k) / r.dpr, pad = hint.kind === 'strike' ? 90 : 52;
    const xs = [(sw - cw) / 2, m, sw - cw - m], ys = [sh - ch - m, m, (sh - ch) / 2];
    const cands: [number, number][] = [];
    for (const y of ys) for (const x of xs) cands.push([x, y]);
    const clear = (x: number, y: number) => {
      const dx = Math.max(x - tx, 0, tx - (x + cw)), dy = Math.max(y - ty, 0, ty - (y + ch));
      return Math.hypot(dx, dy);   // distance from the target to the card's edge (0 = covering it)
    };
    let best = cands[0], bestD = -1;
    for (const c of cands) { const d = clear(c[0], c[1]); if (d >= pad) { best = c; bestD = d; break; } if (d > bestD) { best = c; bestD = d; } }
    setHintPos({ left: Math.max(m, Math.min(sw - cw - m, best[0])), top: Math.max(m, Math.min(sh - ch - m, best[1])) });
  }, [hint]);
  const hintPaused = useRef(false);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rendRef = useRef<Renderer | null>(null);
  const [snap, setSnap] = useState<Snapshot>(game.snapshot());
  useEffect(() => { setGoalsOpen(false); }, [snap.round]); // eslint-disable-line
  useEffect(() => {
    if (mission.mode !== 'rogue' || snap.roundActive || snap.over || snap.round < 1 || snap.round % 10 !== 0 || snap.round >= snap.total || escRound.current === snap.round || game.perkChoices || draft) return;
    escRound.current = snap.round;
    const left = ENEMIES.filter((e) => e.id !== 'none' && !(game.mods.factions ?? []).includes(e.id)).sort(() => Math.random() - 0.5).slice(0, 2);
    if (left.length) setEsc(left);
  }, [snap]); // eslint-disable-line
  useEffect(() => { if (!snap.roundActive && !snap.over && snap.round > 0 && snap.round % 3 === 0 && snap.round < snap.total && offered.current !== snap.round && !data.bonusOff) { offered.current = snap.round; setBonus({ round: snap.round, idx: Math.floor(snap.round / 3) + mapIdx }); } if (snap.roundActive) setBonus(null); }, [snap.roundActive, snap.round, snap.over]); // eslint-disable-line
  useEffect(() => { if (!snap.roundActive && !snap.over && snap.round > 1 && snap.round % 3 === 2 && snap.round < snap.total && quizOffered.current !== snap.round && !data.quizOff) { quizOffered.current = snap.round; setQuizOffer(snap.round); } if (snap.roundActive) setQuizOffer(null); }, [snap.roundActive, snap.round, snap.over]); // eslint-disable-line
  const [, setTick] = useState(0);
  const [cat, setCatS] = useState<BuildCat>(lastBuildCat);
  const setCat = (c: BuildCat) => { lastBuildCat = c; if (['strikes', 'summon', 'eng'].includes(c)) lastGear = c; else lastTower = c as Category; setCatS(c); };
  const sdListRef = useRef<HTMLDivElement>(null);
  const [placing, setPlacing] = useState<string | null>(null);
  const placingRef = useRef<string | null>(null);
  const ghostRef = useRef<Ghost | null>(null);
  const targetRef = useRef<Target | null>(null);
  const dragRef = useRef<{ id: number; sx: number; sy: number; onGhost: boolean; moved: boolean } | null>(null);
  const ghostCtlRef = useRef<HTMLDivElement>(null);
  const selCtlRef = useRef<HTMLDivElement>(null);
  // the name toast is skipped when the challenge's rules card is about to be shown
  const rulesFirst = useMemo(() => !!chal && tips.unseen(['r:c:' + (chal.kind === 'ladder' ? chal.id : chal.kind)]).length > 0, [game]); // eslint-disable-line react-hooks/exhaustive-deps
  const runTok = useMemo(() => Math.random(), [game]); // eslint-disable-line react-hooks/exhaustive-deps
  const buildLeftRef = useRef(false);
  const [buildLeft, setBuildLeft] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [suggested, setSuggested] = useState(false);
  const [toastUp, setToastUp] = useState(true);   // the map-name toast is showing: other banners sit below it so they never overlap
  const [ghostUi, setGhostUi] = useState<{ x: number; y: number; valid: boolean } | null>(null);
  const [toastN, setToastN] = useState(0);
  const [introOn, setIntroOn] = useState(false);   // the new-threat banner joins the stack after the round banner has swept away
  useEffect(() => { setIntroOn(false); if (!snap.intro) return; const t = window.setTimeout(() => setIntroOn(true), 2200); return () => window.clearTimeout(t); }, [snap.intro, snap.round]);
  useEffect(() => { setToastUp(true); const t = window.setTimeout(() => setToastUp(false), 3100); return () => window.clearTimeout(t); }, [runTok, toastN]);
  const [menu, setMenu] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopMounted, setShopMounted] = useState(false);
  useEffect(() => {
    if (shopOpen) { setShopMounted(true); return; }
    const id = window.setTimeout(() => setShopMounted(false), 260);
    return () => window.clearTimeout(id);
  }, [shopOpen]);
  game.buildPause = data.buildPause ?? 'full';
  useEffect(() => () => { game.buildOpen = false; }, [game]);
  const [hoverDef, setHoverDef] = useState<string | null>(null);
  const [pinBuild, setPinBuild] = useState(false), [pinUnit, setPinUnit] = useState(false), [pinBal, setPinBal] = useState(false);
  useEffect(() => { if (!shopOpen) { setPinBuild(false); setHoverDef(null); } }, [shopOpen]);
  // when a build card expands, bring it to the top of the list so none of it hides under the fixed header
  useEffect(() => {
    if (!hoverDef) return;
    const id = window.setTimeout(() => {
      const l = sdListRef.current, c = l?.querySelector('.sd-card.on') as HTMLElement | null;
      // layout offsets (not screen rects) so this also works when the whole app is rotated for portrait phones
      if (l && c) { l.style.setProperty('--sd-pad', l.clientHeight + 'px'); l.scrollTo({ top: Math.max(0, c.offsetTop - 2), behavior: 'smooth' }); }
    }, 120);   // a little longer so a drawer that is only just opening has laid out first
    return () => clearTimeout(id);
  }, [hoverDef]);
  /** From a balloon's "counter units": close the balloon drawer, open the build drawer on that tower's category with its card expanded. */
  const openBuildFor = (id: string) => {
    const def = TOWERS[id]; if (!def) return;
    audio.init(); audio.play('click', 0.6);
    game.selBalloon = -1; game.selected = -1; game.emit();
    setCat(def.cat as BuildCat); setHoverDef(id); setShopOpen(true);
    if (sdListRef.current) sdListRef.current.scrollTop = 0;
  };
  const savedRef = useRef(false);
  const sigRef = useRef('');
  const perfRef = useRef<HTMLDivElement>(null);
  const [perfOn, setPerfOn] = useState(perfEnabled());
  const perfOnRef = useRef(perfOn); perfOnRef.current = perfOn;

  placingRef.current = placing;
  game.calm = data.reduceMotion ?? (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches); game.cbSafe = !!data.calmColors; setHaptics(data.haptics !== false);
  (window as any).__game = game; (window as any).__raiderDefs = RAIDERS;

  // main loop
  useEffect(() => {
    const cv = cvRef.current!, wrap = wrapRef.current!;
    setBoard(game.map.scale ?? 1);
    const r = new Renderer(cv); (window as any).__rend = r;
    rendRef.current = r;
    const ro = new ResizeObserver(() => { r.resize(wrap.clientWidth, wrap.clientHeight); });
    ro.observe(wrap);
    r.resize(wrap.clientWidth, wrap.clientHeight);
    audio.startMusic(THEMES[game.map.theme].music);
    let raf = 0, last = performance.now(), acc = 0, pend = 0, flip = false, hudT = 0;
    const gov = new QualityGovernor();
    const loop = (now: number) => {
      const rawMs = now - last;
      const dt = Math.min(0.05, rawMs / 1000); last = now;
      game.update(dt);
      // ease the ghost toward its target; snap targets pull it in quickly
      const tg = targetRef.current, gh = ghostRef.current;
      const wantLeft = !!(placingRef.current && tg && tg.x > 600);   // proposed spot is right of centre
      if (wantLeft !== buildLeftRef.current) { buildLeftRef.current = wantLeft; setBuildLeft(wantLeft); }
      if (tg && gh) {
        if (tg.plat >= 0) { const [px, py] = railPos(game.map.rails[tg.plat], game.time); tg.x = px; tg.y = py; }
        const k = Math.min(1, dt * (tg.snapped ? 26 : 16));
        gh.x += (tg.x - gh.x) * k; gh.y += (tg.y - gh.y) * k;
        gh.valid = tg.valid; gh.snapped = tg.snapped;
        if (ghostCtlRef.current) {
          const gy = (gh.y * r.k + r.oy) / r.dpr;
          ghostCtlRef.current.style.left = (gh.x * r.k + r.ox) / r.dpr + 'px';
          ghostCtlRef.current.style.top = gy + 'px';
          ghostCtlRef.current.classList.toggle('below', gy < 120); // too close to the top edge: show the buttons under the unit instead
        }
      }
      if (selCtlRef.current) {
        const st = game.towers.find((x) => x.uid === game.selected);
        if (st) { const sy = (st.y * r.k + r.oy) / r.dpr; selCtlRef.current.style.left = (st.x * r.k + r.ox) / r.dpr + 'px'; selCtlRef.current.style.top = sy + 'px'; selCtlRef.current.classList.toggle('below', sy < 120); }
      }
      // quiet moments (between rounds, nothing moving) are drawn at half rate: same look, half the work and heat
      const idle = !game.roundActive && game.balloons.length === 0 && game.particles.length < 4 && !placingRef.current && !dragRef.current && !game.aim && !game.reloc && game.shake < 0.2;
      pend += dt;
      if (!(idle && (flip = !flip))) { r.draw(game, pend, ghostRef.current, dragRef.current ? targetRef.current : null); pend = 0; }
      const lv = gov.push(rawMs, now, game.roundActive && !game.paused && document.visibilityState === 'visible');
      if (lv !== null) { r.setQuality(lv); game.partCap = partCapFor(lv); }
      if (perfRef.current && perfOnRef.current && now - hudT > 250) {
        hudT = now;
        perfRef.current.textContent = `${gov.fps ? gov.fps.toFixed(0) : '--'} fps · p95 ${gov.p95 ? gov.p95.toFixed(1) : '--'} ms · Q${gov.level} · dpr ${r.dpr} · ${game.balloons.length} balloons · ${game.particles.length} particles · ${game.towers.length} towers`;
      }
      acc += dt;
      if (acc > 0.1) {
        acc = 0;
        // re-render only when something visible can have changed: a new snapshot, or any timer / cooldown that counts down
        const sn = game.snapshot(), sig = JSON.stringify(sn);
        const busy = game.roundActive || !!game.reloc || !!game.aim || game.undoLeft() > 0 || !!dragRef.current || !!placingRef.current || (game.abCd.freeze ?? 0) > 0 || (game.abCd.cash ?? 0) > 0 || game.towers.some((t) => t.abilityCd > 0 || t.ab2Cd > 0);
        if (sig !== sigRef.current) { sigRef.current = sig; setSnap(sn); setTick((n) => n + 1); }
        else if (busy) setTick((n) => n + 1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const off = game.on(() => setSnap(game.snapshot()));
    return () => { cancelAnimationFrame(raf); ro.disconnect(); off(); setBoard(1); };
  }, [game]);

  // challenge results
  const chalResult = useMemo(() => {
    if (!snap.over || !chal) return null;
    const win = snap.over === 'win';
    const met = (g: Goal) => g.kind === 'lostLives' ? game.lostLives <= g.n : g.kind === 'towers' ? game.placedCount <= g.n : game.spentTotal <= g.n;
    const goals = (chal.goals ?? []).map((g) => ({ g, ok: win && met(g) }));
    const stars = win ? 1 + goals.filter((x) => x.ok).length : 0;
    const score = Math.round((weeklyScore(snap.round, snap.lives, win) + (chal.kind === 'run' ? game.perksTaken.length * 150 : 0)) * (1 + curseBonus(chal.mods.curses)));
    return { win, goals, stars, score };
  }, [snap.over]); // eslint-disable-line
  const chalSaved = useRef(false);
  const [newBest, setNewBest] = useState(false);
  const [cmd, setCmd] = useState<{ xp: number; rank: number; up: boolean } | null>(null);
  useEffect(() => {
    if (!chalResult || !chal || chalSaved.current) return;
    chalSaved.current = true;
    if (chal.kind === 'ladder') { setNewBest(progress.chalStars(chal.id, chalResult.stars)); if (chalResult.win && chal.twists?.length) progress.chalTwist(chal.id, chal.twists); }
    else if (game.assisted) setNewBest(false);
    else if (chal.kind === 'mode') { if (chalResult.win && chal.modeId) setNewBest(progress.modeWin(chal.modeId, mapIdx)); }
    else if (chal.kind === 'weekly') { setNewBest(progress.weeklyScore(chal.weekKey!, chalResult.score)); if (!game.assisted) void submitScore({ week: chal.weekKey!, score: chalResult.score, round: snap.round, lives: snap.lives, win: snap.over === 'win', brutal: /brutal/i.test(chal.title) }); }
    else if (chal.variant) setNewBest(progress.variantScore(chal.variant, chalResult.score));
    else setNewBest(progress.runScore(chalResult.score));
  }, [chalResult]); // eslint-disable-line

  // per-map score, personal best, newly unlocked towers and territory
  useEffect(() => {
    if (!snap.over || chal || daily || endInfo) return;
    const win = snap.over === 'win', key = `${mapIdx}:${diff}`;
    const full = !(len && len !== 'normal') && (!mode || mode === 'classic');
    const before = mapsCleared(data), first = win && full && isCampaignMap(mapIdx) && !(data.medals[mapIdx]?.length);
    const score = runScore(game, win), prev = progress.mapBest(key), best = practice || game.assisted ? false : progress.mapScore(key, score);
    const fresh = first && !data.allTowers ? nextUnlocks(before) : [];
    if (fresh.length) { window.setTimeout(() => setUnlockShow(fresh), 2200); }   // let the victory celebration play first
    setEndInfo({ score, best, prev, assisted: game.assisted, unlocks: fresh, territory: before + (first ? 1 : 0) });
  }, [snap.over]); // eslint-disable-line
  // save medal
  useEffect(() => {
    if (snap.over === 'win' && !savedRef.current && !chal && !practice) {
      savedRef.current = true;
      if (mapIdx < CUSTOM_BASE) { progress.track('wins'); if (diff === 'expert') progress.track('expertWins'); }
      if (daily) progress.dailyComplete(daily);
      if (!daily && isCampaignMap(mapIdx) && (mode === 'mission' || mode === 'rogue')) { const got = progress.masteryEarn(mapIdx, mode, diff); if (got.length) setMastery(got); }
      update((s) => {
        const cur = s.medals[mapIdx] ?? [];
        if (daily || (len && len !== 'normal') || (mode && mode !== 'classic')) return s;   // medals are for full-length maps
        return cur.includes(diff) ? s : { ...s, medals: { ...s.medals, [mapIdx]: [...cur, diff] } };
      });
    }
  }, [snap.over, mapIdx, diff, update]);

  // trophy counters from the engine are flushed in batches, and once more when the run ends
  useEffect(() => {
    const id = window.setInterval(() => { const t = game.takeTally(); if (!practice && mapIdx < CUSTOM_BASE) progress.bulk(t); }, 2000);
    return () => { clearInterval(id); const t = game.takeTally(); if (!practice && mapIdx < CUSTOM_BASE) progress.bulk(t); };
  }, [game]);
  const runEndSent = useRef(false);
  const [cheer, setCheer] = useState(0);
  const [rough, setRough] = useState(false);
  const [runStats, setRunStats] = useState<RunData | null>(null);
  useEffect(() => {
    let t = 0;
    game.onRoundEnd = (_r, over, rough) => {
      const b = game.badRound && !badMuted() ? game.badRound : null;
      if (!over && !b) { setRough(!!rough); setCheer((k) => k + 1); }
      if (!over && b) t = window.setTimeout(() => { game.paused = true; game.emit(); setBad({ ...b }); }, 700);
    };
    return () => { game.onRoundEnd = undefined; clearTimeout(t); };
  }, [game]);
  const [bad, setBad] = useState<NonNullable<typeof game.badRound> | null>(null);
  const [badOff, setBadOff] = useState(badMuted());
  const [guideAt, setGuideAt] = useState<string | null>(null);
  useEffect(() => { if (cheer) { const id = window.setTimeout(() => { setCheer(0); game.cheerFinished(); }, 3900); return () => clearTimeout(id); } }, [cheer]); // eslint-disable-line
  useEffect(() => { if (menu) { game.notices.length = 0; game.introT = 0; game.intro = null; game.bannerT = 0; setCheer(0); game.cheerFinished(); game.emit(); } }, [menu]); // eslint-disable-line   // opening the pause menu closes every toast
  useEffect(() => { if ((snap.roundActive || bonusRun !== null || !!game.goalOffer) && cheer) { setCheer(0); game.cheerFinished(); } }, [snap.roundActive, bonusRun, cheer, snap, game]); // eslint-disable-line   // starting the next round dismisses the round-clear toast at once
  // every toast closes on a tap or click: the round-clear pill and the incoming-event warning here, the others on their own elements
  useEffect(() => {
    const on = (e: Event) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('.cheer-pill')) { setCheer(0); game.cheerFinished(); game.emit(); }
      else if (el?.closest?.('.evt-warn') && game.evWarn) { game.evWarn = null; game.emit(); }
    };
    document.addEventListener('click', on);
    return () => document.removeEventListener('click', on);
  }, [game]);
  const openRunStats = () => {
    audio.play('click');
    const tl = game.runTally, i = gstats.inst('m:' + mapIdx);
    const h = chal ? gstats.inst('c:' + chal.id) : i;
    setRunStats({
      kind: chal ? 'chal' : 'map', title: chal ? chal.title : game.map.name, sub: `${snap.over === 'win' ? 'Victory' : 'Defeat'} · ${chal ? game.map.name + ' · ' : ''}${game.diff.name} · this run only`,
      ghostCode: practice ? undefined : encodeGhost({ map: mapIdx, diff, waveSet, round: snap.round, win: snap.over === 'win', label: lbName(), ev: game.ghostLog }),
      win: snap.over === 'win', round: snap.round, total: snap.total, diff: game.diff.name, livesLost: game.lostLives, livesLeft: snap.lives,
      ms: gstats.runMs(), pops: snap.pops, placed: game.placedCount, towerUse: Object.fromEntries(Object.entries(tl).filter(([k]) => k.startsWith('tower:')).map(([k, v]) => [k.slice(6), v])),
      popTypes: Object.fromEntries(Object.entries(tl).filter(([k]) => k.startsWith('pop:') && k.length > 4).map(([k, v]) => [k.slice(4), v])), rounds: game.roundLog.slice(),
      upgrades: tl.upgrades ?? 0, sells: tl.sells ?? 0, leaks: tl.leaked ?? 0, crates: tl.crate ?? 0, events: tl.evt ?? 0, spent: game.spentTotal,
      fx: { peakAlive: game.fx.peakAlive, closest: game.fx.closest, silenceMax: game.fx.silenceMax, burstMax: Math.max(game.fx.burstMax, game.fx.burstN), travel: game.fx.travel, regret: game.fx.regret, ffSaved: game.fx.ffSaved, maxCash: game.fx.maxCash, bins: game.fx.bins.slice(), shots: tl.shots ?? 0, rbe: tl.popRbe ?? 0, startLives: game.startLives },
      hist: h ? { rounds: h.roundsSum, wins: h.wins, best: h.bestRound, fastest: h.fastestWin, runs: h.runs } : undefined,
    });
  };
  // first-time tips: shown shortly after the map is up, and the game stays paused while one is open
  useScreenTips(() => (chal ? ['r:c:' + (chal.kind === 'ladder' ? chal.id : chal.kind)] : []), { delay: 400, modal: true, replace: true });
  useScreenTips(() => [
    'g:build', 'g:start',
    ...(daily ? ['g:daily'] : []), ...(chal?.twists?.length ? ['g:twists'] : []),
    ...(game.map.features as string[]).map((f) => 'f:' + f),
    'g:upgrade', 'g:hint', 'g:lives',
  ], { delay: 1300, modal: true, max: 2 });
  useEffect(() => {
    game.onTip = (stat) => { if (game.over) return; const id = statTip(stat); if (id) tips.show(id, true); };
    let mine = false;
    const sync = () => {
      const b = tips.blocking();
      if (b && !mine && !game.paused) { game.paused = true; mine = true; game.emit(); }
      else if (!b && mine) { game.paused = false; mine = false; game.emit(); }
    };
    const off = tips.on(sync);
    return () => { off(); game.onTip = undefined; if (mine) game.paused = false; };
  }, [game]);
  useEffect(() => {
    gstats.runStart(chal?.kind ?? (daily ? 'daily' : 'campaign'), diff, mapIdx, chal?.id);
    return () => gstats.runClose({ round: game.round, lostLives: game.lostLives, tally: game.runTally });
  }, [game]); // eslint-disable-line
  useEffect(() => {
    if (!snap.over || runEndSent.current) return;
    runEndSent.current = true;
    if (practice) { game.takeTally(); return; }
    progress.bulk(game.takeTally());
    { const cb = curseBonus(chal?.mods.curses), xp = runXp(snap.over === 'win', snap.round, diff, cb), before = rankOf(progress.get().stats.cxp ?? 0); progress.bulk({ cxp: xp, ...(snap.over === 'win' && (chal?.mods.curses?.length ?? 0) > 0 ? { curseWins: 1 } : {}), ...(snap.over === 'win' && (chal?.mods.curses?.length ?? 0) >= 3 ? { curse3Wins: 1 } : {}) }); setCmd({ xp, rank: rankOf(progress.get().stats.cxp ?? 0), up: rankOf(progress.get().stats.cxp ?? 0) > before }); }
    { const f = game.fx; progress.bulk({ travelPx: Math.round(f.travel), ffSaved: Math.round(f.ffSaved) }); progress.max('rec:peakAlive', f.peakAlive); progress.max('rec:burst', Math.max(f.burstMax, f.burstN)); progress.max('rec:silence', Math.round(f.silenceMax)); progress.max('rec:tempo', Math.max(0, ...f.bins)); progress.max('rec:cash', Math.round(f.maxCash)); if (Number.isFinite(f.closest)) progress.max('rec:near', 100000 - Math.max(1, Math.min(99999, Math.round(f.closest)))); progress.max('mpeak:' + mapIdx, f.peakAlive); }
    gstats.runEnd({ win: snap.over === 'win', round: snap.round, total: snap.total, lostLives: game.lostLives, pops: snap.pops, towers: game.placedCount }, game.runTally);
    progress.runEnd({
      win: snap.over === 'win', map: mapIdx, diff, features: game.map.features as string[], lostLives: game.lostLives, towersPlaced: game.placedCount,
      upgrades: game.runStat.upgrades, sells: game.runStat.sells, cats: [...game.runStat.cats], eventKinds: game.runStat.events.size,
      chaos: !!chal && (chal.mods.events ?? 1) > 1, twists: chal?.twists?.length ?? 0, round: snap.round, pops: snap.pops, perks: chal?.kind === 'run' ? game.perksTaken.length : 0,
    });
  }, [snap.over]); // eslint-disable-line

  // lifetime pop tracking for trophies
  const lastPops = useRef(0);
  useEffect(() => { const d = snap.pops - lastPops.current; if (practice) { lastPops.current = snap.pops; return; } if (d >= 25 || (snap.over && d > 0)) { progress.track('pops', d); lastPops.current = snap.pops; } }, [snap.pops, snap.over]);

  // vibration cues (Android): leaks, abilities, builds, upgrades, the end of a run
  const hapRef = useRef({ lives: snap.lives, ab: game.abilityUses, pl: game.placedCount, up: game.runStat.upgrades, over: '' as string });
  useEffect(() => {
    const h = hapRef.current;
    if (snap.lives < h.lives) buzz(h.lives - snap.lives > 5 ? [30, 40, 30] : 25);
    if (game.abilityUses > h.ab) buzz(18);
    if (game.placedCount > h.pl) buzz(12);
    if (game.runStat.upgrades > h.up) buzz(14);
    if (snap.over && snap.over !== h.over) buzz(snap.over === 'win' ? [40, 60, 40, 60, 90] : 220);
    hapRef.current = { lives: snap.lives, ab: game.abilityUses, pl: game.placedCount, up: game.runStat.upgrades, over: snap.over ? String(snap.over) : '' };
  });
  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tips.blocking()) return;
      if (e.key === ' ') { e.preventDefault(); if (!game.roundActive) game.startRound(); else cycleSpeed(); }
      if (e.key === 'Escape') { game.endReloc(); cancelPlace(); setShopOpen(false); game.selected = -1; game.selBalloon = -1; game.emit(); }
      if (e.key === 'b' || e.key === 'B') setShopOpen((v) => !v);
      const sel = game.towers.find((t) => t.uid === game.selected);
      if (sel && ['1', '2', '3'].includes(e.key)) game.upgrade(sel.uid, Number(e.key) - 1);
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'z' || e.key === 'Z') { if (game.undoPlace()) setSnap(game.snapshot()); }
      else if (e.key === 'Tab' && game.towers.length) {
        e.preventDefault(); const L = game.towers; const i = L.findIndex((t) => t.uid === game.selected);
        game.selected = L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length].uid; audio.play('click', 0.6); game.emit();
      } else if ((e.key === 'u' || e.key === 'U') && sel) {
        let bp = -1, bc = 1e9; for (let p = 0; p < 3; p++) if (game.canBuy(sel, p) && game.upgradeCost(sel, p) <= game.cash && game.upgradeCost(sel, p) < bc) { bc = game.upgradeCost(sel, p); bp = p; }
        if (bp >= 0 && game.upgrade(sel.uid, bp)) setSnap(game.snapshot());
      } else if (e.key === 'h' || e.key === 'H') openHint();
      else if (e.key === 'f' || e.key === 'F') setPerfOn(togglePerf());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const cycleSpeed = () => { game.speed = game.speed >= 3 ? 0.5 : game.speed < 1 ? 1 : game.speed + 1; audio.play('click'); game.emit(); };
  const cancelPlaceIfAny = () => { if (placingRef.current) cancelPlace(); };
  const cancelPlace = () => { setPlacing(null); ghostRef.current = null; targetRef.current = null; dragRef.current = null; setGhostUi(null); setDragging(false); };

  // ── Smooth drag placement with magnetic snapping ──
  // Snap points: a 30px lattice of valid build spots, plus the centres of free moving platforms.
  const SNAP_GRID = 30, MAGNET = 11;
  const padSnap = <T extends { x: number; y: number }>(t: T): T => {
    if (!game.map.gadgets.pads.length) return t;
    const pi = game.padAt(t.x, t.y);
    if (pi < 0) return t;
    return { ...t, x: game.map.gadgets.pads[pi].x, y: game.map.gadgets.pads[pi].y };
  };
  const okAt = (id: string, x: number, y: number) => game.canPlace(TOWERS[id], x, y) && game.cash >= game.towerCost(TOWERS[id]) && !game.towerBlock(TOWERS[id]);
  const platformNear = (x: number, y: number, r: number) => {
    let best = -1, bd = r;
    game.map.rails.forEach((rl, i) => {
      if (game.towers.some((t) => t.rail === i)) return;
      const [px, py] = railPos(rl, game.time);
      const d = Math.hypot(px - x, py - y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  /** While dragging: follow the finger freely, but lock on when very close to a snap point. */
  const magnetTarget = (id: string, fx: number, fy: number): Target => {
    const pl = platformNear(fx, fy, 34);
    if (pl >= 0) { const [px, py] = railPos(game.map.rails[pl], game.time); return { x: px, y: py, valid: game.cash >= game.towerCost(TOWERS[id]), snapped: true, plat: pl }; }
    const gx = Math.round((fx - SNAP_GRID / 2) / SNAP_GRID) * SNAP_GRID + SNAP_GRID / 2;
    const gy = Math.round((fy - SNAP_GRID / 2) / SNAP_GRID) * SNAP_GRID + SNAP_GRID / 2;
    if (Math.hypot(gx - fx, gy - fy) < MAGNET && okAt(id, gx, gy)) return padSnap({ x: gx, y: gy, valid: true, snapped: true, plat: -1 });
    return padSnap({ x: fx, y: fy, valid: okAt(id, fx, fy), snapped: game.map.gadgets.pads.length > 0 && game.padAt(fx, fy) >= 0, plat: -1 });
  };
  /** On release: settle on the closest valid snap point. */
  const closestSnap = (id: string, fx: number, fy: number): Target => {
    const pl = platformNear(fx, fy, 60);
    if (pl >= 0) { const [px, py] = railPos(game.map.rails[pl], game.time); return { x: px, y: py, valid: game.cash >= game.towerCost(TOWERS[id]), snapped: true, plat: pl }; }
    let best: Target | null = null, bd = 1e9;
    const cx = Math.round((fx - SNAP_GRID / 2) / SNAP_GRID), cy = Math.round((fy - SNAP_GRID / 2) / SNAP_GRID);
    for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) {
      const x = (cx + dx) * SNAP_GRID + SNAP_GRID / 2, y = (cy + dy) * SNAP_GRID + SNAP_GRID / 2;
      const d = Math.hypot(x - fx, y - fy);
      if (d < bd && okAt(id, x, y)) { bd = d; best = padSnap({ x, y, valid: true, snapped: true, plat: -1 }); }
    }
    return best ?? { x: fx, y: fy, valid: false, snapped: false, plat: -1 };
  };
  const fingerWorld = (e: React.PointerEvent): [number, number] => {
    const r = rendRef.current!;
    const [x, y] = r.toWorld(e.clientX, e.clientY);
    // lift the ghost above the finger on touch so it isn't hidden under your thumb
    return e.pointerType === 'mouse' ? [x, y] : [x, y - (56 * r.dpr) / r.k];
  };
  const setTarget = (t: Target) => {
    const id = placingRef.current!;
    const prev = targetRef.current;
    if (t.snapped && (!prev || !prev.snapped || prev.x !== t.x || prev.y !== t.y)) audio.play('click', 0.35);
    targetRef.current = t;
    if (!ghostRef.current) ghostRef.current = { defId: id, x: t.x, y: t.y, valid: t.valid, snapped: t.snapped };
  };

  /**
   * Suggest the best valid starting spot for a new tower from the current map state:
   * attackers maximise how much open track they cover (favouring track no other tower
   * guards yet and where balloons are now); buff towers sit among your towers; global-range
   * and income towers take a spot away from the prime track-side space.
   */
  const suggestSpot = (id: string): Target | null => {
    const def = TOWERS[id];
    const base = { ...def.base } as any;
    const range: number = base.range ?? 150;
    const attack: string = base.attack ?? 'proj';
    const samples: [number, number][] = [];
    game.map.paths.forEach((p, i) => {
      if (p.mode === 'shortcut' && !game.branchOpen(i)) return;
      for (let k = 0; k < p.pts.length; k += 10) {
        const x = p.pts[k], y = p.pts[k + 1];
        if (x > 0 && y > 0 && x < MAP_W && y < MAP_H) samples.push([x, y]);
      }
    });
    const guard = samples.map(([x, y]) => game.towers.filter((t) => t.e.range < 5000 && Math.hypot(t.x - x, t.y - y) < t.e.range).length);
    const buffs = ['searchlight', 'hammer'].includes(attack) || base.buffRate || base.buffPierce || base.buffDmg;
    const farFromTrack = range > 5000 || attack === 'gild' || attack === 'none' && !base.auraSlow;
    let best: Target | null = null, bestScore = -Infinity;
    for (let gx = 15; gx < MAP_W; gx += SNAP_GRID) for (let gy = 15; gy < MAP_H; gy += SNAP_GRID) {
      if (!okAt(id, gx, gy)) continue;
      let cover = 0, fresh = 0;
      for (let i = 0; i < samples.length; i++) {
        const d = Math.hypot(samples[i][0] - gx, samples[i][1] - gy);
        if (d < range) { cover++; fresh += 1 / (1 + guard[i] * 0.6); }
      }
      let score: number;
      if (farFromTrack) {
        score = -cover * 2 - Math.hypot(gx - 600, gy - 360) * 0.02;
        if (attack === 'gild') score = fresh * 0.3 - cover * 0.1;
      } else {
        score = fresh * 1.0 + cover * 0.25;
        for (const b of game.balloons) if (Math.hypot(b.x - gx, b.y - gy) < range) score += 0.4;
        if (buffs) for (const t of game.towers) if (t.e.range < 5000 && Math.hypot(t.x - gx, t.y - gy) < range) score += 6;
      }
      // tiny tie-breaker: keep a little breathing room from other towers
      for (const t of game.towers) if (Math.hypot(t.x - gx, t.y - gy) < 55) score -= 0.5;
      if (score > bestScore) { bestScore = score; best = padSnap({ x: gx, y: gy, valid: true, snapped: true, plat: -1 }); }
    }
    return best;
  };
  const startPlacing = (id: string) => {
    game.selected = -1;
    setPlacing(id);
    placingRef.current = id;
    dragRef.current = null;
    const spot = suggestSpot(id);
    if (spot) {
      targetRef.current = spot;
      ghostRef.current = { defId: id, x: spot.x, y: spot.y, valid: true, snapped: true };
      setGhostUi({ x: 0, y: 0, valid: true });
      setSuggested(true);
    } else { targetRef.current = null; ghostRef.current = null; setGhostUi(null); }
  };

  const tryPlace = (id: string, x: number, y: number) => {
    if (game.place(id, x, y)) { cancelPlace(); setSnap(game.snapshot()); return true; }
    audio.play('leak', 0.4);
    return false;
  };

  const setAim = (e: React.PointerEvent) => { if (!game.aim) return false; const [ax, ay] = rendRef.current!.toWorld(e.clientX, e.clientY); game.aim.x = Math.max(0, Math.min(MAP_W, ax)); game.aim.y = Math.max(0, Math.min(MAP_H, ay)); return true; };
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d0: number; z0: number } | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const pinchDist = () => { const p = [...ptrs.current.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1; };
  const onPointerDown = (e: React.PointerEvent) => {
    audio.init();
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size >= 2 && e.pointerType === 'touch') { pinch.current = { d0: pinchDist(), z0: rendRef.current!.zoom }; dragRef.current = null; setDragging(false); return; }
    if (pinch.current) return;
    if (game.aim) { try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* synthetic */ } setAim(e); return; }
    const id = placingRef.current;
    if (id) {
      try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      const [fx, fy] = fingerWorld(e);
      const [rx, ry] = rendRef.current!.toWorld(e.clientX, e.clientY);
      const g = ghostRef.current;
      if (e.pointerType === 'mouse') {
        const t = targetRef.current;
        if (t && t.valid) tryPlace(id, t.x, t.y); else audio.play('leak', 0.4);
        return;
      }
      // touching the settled ghost again (without dragging) builds it
      const onGhost = !!g && Math.hypot(g.x - rx, g.y - ry) < 30;
      dragRef.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, onGhost, moved: false };
      setDragging(true);
      if (!onGhost) { setSuggested(false); setTarget(magnetTarget(id, fx, fy)); }
      return;
    }
    // select tower
    const [x, y] = rendRef.current!.toWorld(e.clientX, e.clientY);
    if (game.tapAt(x, y)) { setSnap(game.snapshot()); return; }
    let best: Tower | null = null, bd = 1e9;
    for (const t of game.towers) { const d = Math.hypot(t.x - x, t.y - y); if (d < t.s.size + 8 + (data.tapLarge ? 10 : 0) && d < bd) { bd = d; best = t; } }
    const keepT = pinUnit && game.selected >= 0, keepB = pinBal && game.selBalloon >= 0;
    if (keepT && !best) return;                    // a pinned tower drawer only changes when another tower is tapped
    if (keepB) {
      let nb: Balloon | null = null, nd = 1e9;
      for (const b of game.balloons) {
        if (b.dead || b.def.fake || b.under || b.dig) continue;
        const d = Math.hypot(b.x - x, b.y - y);
        if (d < b.def.size * (b.def.blimp ? 1.5 : 1.25) + 14 && d < nd) { nd = d; nb = b; }
      }
      if (nb) { game.selBalloon = nb.uid; audio.play('click', 0.6); game.emit(); }
      return;                                      // a pinned balloon drawer only changes when another balloon is tapped
    }
    game.selected = best ? best.uid : -1;
    let pickB: Balloon | null = null;
    if (!best) {
      let bb = 1e9;
      for (const b of game.balloons) {
        if (b.dead || b.def.fake || b.under || b.dig) continue;
        const d = Math.hypot(b.x - x, b.y - y);
        if (d < b.def.size * (b.def.blimp ? 1.5 : 1.25) + 14 && d < bb) { bb = d; pickB = b; }
      }
    }
    game.selBalloon = pickB ? pickB.uid : -1;
    if (best || pickB) audio.play('click', 0.6);
    game.emit();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && game.fruit.length && rendRef.current && !game.paused) { const [hx, hy] = rendRef.current.toWorld(e.clientX, e.clientY); game.hoverFruit(hx, hy); }
    const pp = ptrs.current.get(e.pointerId);
    if (pp && pinch.current && ptrs.current.size >= 2) {
      const r = rendRef.current!, before = [...ptrs.current.values()];
      const mx0 = (before[0].x + before[1].x) / 2, my0 = (before[0].y + before[1].y) / 2;
      pp.x = e.clientX; pp.y = e.clientY;
      const after = [...ptrs.current.values()], mx = (after[0].x + after[1].x) / 2, my = (after[0].y + after[1].y) / 2;
      r.zoomAt(pinch.current.z0 * pinchDist() / pinch.current.d0, mx, my); r.panByClient(mx - mx0, my - my0);
      setZoomed(r.zoom > 1.02); return;
    }
    if (pp) { pp.x = e.clientX; pp.y = e.clientY; }
    if (game.aim) { if (e.buttons || e.pointerType !== 'mouse') setAim(e); return; }
    const id = placingRef.current;
    if (!id) return;
    const d = dragRef.current;
    if (e.pointerType === 'mouse') { setSuggested(false); setTarget(magnetTarget(id, ...fingerWorld(e))); return; }
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
    d.moved = true;
    setSuggested(false);
    setTarget(magnetTarget(id, ...fingerWorld(e)));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    ptrs.current.delete(e.pointerId);
    if (pinch.current) { if (ptrs.current.size < 2) pinch.current = null; return; }
    const id = placingRef.current;
    const d = dragRef.current;
    if (!id || !d || d.id !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    const t = targetRef.current;
    if (d.onGhost && !d.moved) { if (t && t.valid) tryPlace(id, t.x, t.y); return; }
    const [fx, fy] = fingerWorld(e);
    setTarget(closestSnap(id, fx, fy));
    setGhostUi({ x: 0, y: 0, valid: targetRef.current!.valid });
  };

  const HINT_CD = 20000;
  const hintReadyAt = useRef(0);
  const [hintWait, setHintWait] = useState(0);
  useEffect(() => {
    if (hintWait <= 0) return;
    const id = setInterval(() => setHintWait(Math.max(0, Math.ceil((hintReadyAt.current - Date.now()) / 1000))), 500);
    return () => clearInterval(id);
  }, [hintWait > 0]); // eslint-disable-line
  const openHint = () => {
    const left = hintReadyAt.current - Date.now();
    if (left > 0) { setHintWait(Math.ceil(left / 1000)); game.say(`Hint is recharging: ${Math.ceil(left / 1000)}s`, 1.8); audio.play('click', 0.5); return; }
    hintReadyAt.current = Date.now() + HINT_CD; setHintWait(Math.ceil(HINT_CD / 1000));
    progress.track('hints');
    audio.init(); audio.play('click');
    cancelPlace(); setShopOpen(false); game.selected = -1;
    hintPaused.current = game.paused; game.paused = true;
    const h = computeHint(game);
    game.hintMark = h.x !== undefined && h.y !== undefined && h.kind !== 'none' ? { x: h.x, y: h.y, label: h.kind === 'new' ? 'BUILD HERE' : h.kind === 'save' ? 'SAVE FOR THIS' : h.kind === 'strike' ? 'FIRE HERE' : h.kind === 'ability' ? 'USE THIS' : 'UPGRADE THIS', uid: h.towerUid ?? h.abilityUid ?? -1 } : null;
    setHint(h); game.emit();
  };
  const [intelOpen, setIntelOpen] = useState(false);
  const [intelSeen, setIntelSeen] = useState<string[]>([]);
  const [intelLabel, setIntelLabel] = useState<string | undefined>(undefined);
  const liveIds = () => game.balloons.filter((b) => !b.dead && !b.def.hidden).map((b) => b.def.id);
  const openIntel = () => {
    audio.init(); audio.play('click');
    cancelPlace(); setShopOpen(false); game.selected = -1; game.selBalloon = -1;
    setIntelLabel(undefined); setIntelSeen([...new Set(liveIds())]); setIntelOpen(true);   // the Paused / Slow / Live choice applies while it is open
    game.emit();
  };
  /** Tapping an upcoming-round card opens the field guide listing every balloon type in that round. */
  const openNextGuide = (ahead = 0) => {
    audio.init(); audio.play('click');
    cancelPlace(); setShopOpen(false); game.selected = -1; game.selBalloon = -1;
    setIntelLabel(`round ${snap.round + 1 + ahead} coming up`); setIntelSeen(game.nextRoundPreview(ahead).map((p) => p.type)); setIntelOpen(true);
    game.emit();
  };
  const closeIntel = () => { setIntelOpen(false); audio.play('click'); game.emit(); };
  // balloons seen while the guide is open stay listed, so cards don't vanish as they pop or leak
  useEffect(() => {
    if (!intelOpen) return;
    const ids = liveIds();
    setIntelSeen((prev) => (ids.every((i) => prev.includes(i)) ? prev : [...new Set([...prev, ...ids])]));
  }, [snap, intelOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const intel: IntelData | null = intelOpen ? (() => {
    const tc = new Map<string, number>();
    for (const t of game.towers) tc.set(t.def.id, (tc.get(t.def.id) ?? 0) + 1);
    return { balloons: intelSeen, towers: [...tc].map(([id, n]) => ({ id, n })), label: intelLabel };
  })() : null;
  /** Carry out a hint: buy the upgrade, or line the new unit up at its spot for the player to confirm. Returns true if it bought something. */
  const applyHint = (h: Hint): boolean => {
    if (h.kind === 'upgrade' && h.towerUid !== undefined && h.path !== undefined) {
      if (game.upgrade(h.towerUid, h.path)) { setSnap(game.snapshot()); return true; }
      game.say('Not enough cash for ' + h.title, 2.5);
    } else if (h.kind === 'new' && h.defId) {
      if (!pinBuild) setShopOpen(false);
      startPlacing(h.defId);
      game.say(h.title + ' — confirm the spot', 2.5);
    } else if (h.kind === 'buyStrike' && h.strikeId) {
      if (game.buyStrike(h.strikeId)) { setSnap(game.snapshot()); return true; }
      game.say('Not enough cash for ' + h.title, 2.5);
    } else if (h.kind === 'strike' && h.strikeId) {
      if (game.fireStrike(h.strikeId, h.x ?? MAP_W / 2, h.y ?? MAP_H / 2)) { setSnap(game.snapshot()); return true; }
    } else if (h.kind === 'ability' && h.abilityUid !== undefined) {
      game.activate(h.abilityUid, h.slot ?? 1); setSnap(game.snapshot()); return true;
    } else if (h.kind === 'free' && h.freeId) {
      if (game.useAbility(h.freeId)) { setSnap(game.snapshot()); return true; }
    } else if (h.kind === 'save') {
      game.say(`${h.title} (need $${(h.missing ?? 0).toLocaleString()} more)`, 3.5);
    } else game.say(h.why[0] ?? 'Nothing to optimise right now', 3);
    return false;
  };
  /** Optimize = do exactly what Hint would say, then ask again, until the next step needs the player (a placement, saving up, or nothing left). */
  const [optReport, setOptReport] = useState<{ step: string; why: string }[] | null>(null);
  const optimize = () => {
    audio.init(); audio.play('click');
    if (game.optCharges <= 0) { game.say('No Optimize charges left. You earn one every 5 rounds.', 3); game.emit(); return; }
    const done: string[] = [], rep: { step: string; why: string }[] = [];
    let h = computeHint(game, true);
    const spend = () => { game.optCharges--; game.assisted = true; game.emit(); };
    const instant = (k: Hint['kind']) => k === 'upgrade' || k === 'buyStrike' || k === 'strike' || k === 'ability' || k === 'free';
    while (instant(h.kind) && done.length < 8 && applyHint(h)) {
      rep.push({ step: h.title, why: h.why[0] ?? '' });
      done.push(h.title.replace(/^Upgrade /, 'upgraded ').replace(/^Buy an? /, 'bought a ').replace(/^Fire /, 'fired ').replace(/^Use /, 'used ').replace(/ here$/, ''));
      h = computeHint(game, true);
    }
    if (!done.length) { if (h.kind === 'new' && h.defId) spend(); applyHint(h); return; }
    spend();
    setOptReport(rep);
    const sum = (done.length === 1 ? done[0] : done.join(', ')).replace(/^./, (c) => c.toUpperCase());
    if (h.kind === 'new' && h.defId) { applyHint(h); game.say(`${sum}. Next: ${h.title} — confirm the spot`, 4.5); }
    else if (h.kind === 'save') game.say(`${sum}. Next: save $${(h.missing ?? 0).toLocaleString()} more for ${h.title.replace(/^Save up for: /, '')}`, 4.5);
    else game.say(sum, 3.5);
  };
  useEffect(() => { if (!optReport) return; const id = window.setTimeout(() => setOptReport(null), 14000); return () => clearTimeout(id); }, [optReport]);
  const closeHint = () => { game.hintMark = null; if (!hintPaused.current) game.paused = false; setHint(null); audio.play('click'); game.emit(); };
  const [runSec, setRunSec] = useState(0);
  const [roundPct, setRoundPct] = useState(0);
  const [rc, setRc] = useState({ x: 0, y: 0 });
  const [split, setSplit] = useState({ rel: 0, pop: 0, esc: 0 });
  useEffect(() => {
    let last = performance.now(), acc = 0;
    setRunSec(0);
    const id = window.setInterval(() => {
      const n = performance.now(), dt = n - last; last = n;
      if (!game.paused && !game.over && !tips.blocking()) acc += dt;
      setRunSec(Math.floor(acc / 1000)); setRoundPct(game.roundProgress()); { const q = game.roundSplit(); setSplit((o) => (Math.abs(o.rel - q.rel) + Math.abs(o.pop - q.pop) + Math.abs(o.esc - q.esc) < 0.002 ? o : q)); } { const c = game.roundCount(); setRc((o) => (o.x === c.x && o.y === c.y ? o : c)); }
    }, 200);
    return () => window.clearInterval(id);
  }, [game]);
  const selected = game.towers.find((t) => t.uid === snap.selected) ?? null;
  const selBal = game.balloons.find((b) => b.uid === snap.selBalloon && !b.dead) ?? null;
  const [balHold, setBalHold] = useState<Balloon | null>(null);
  const [balSide, setBalSide] = useState(false);
  const [, setBalTick] = useState(0);
  useEffect(() => {
    if (selBal) { setBalHold((p) => { if (p?.uid !== selBal.uid) setBalSide(selBal.x / MAP_W > 0.5); return selBal; }); return; }
    const id = window.setTimeout(() => setBalHold(null), 260);
    return () => window.clearTimeout(id);
  }, [selBal]);
  useEffect(() => {
    if (!balHold) return;
    const id = window.setInterval(() => {
      setBalTick((n) => n + 1);
      // a pinned drawer follows its balloon across the middle of the screen (small dead zone so it doesn't flicker)
      if (pinBal) setBalSide((prev) => (balHold.x > 640 ? true : balHold.x < 560 ? false : prev));
    }, 140);
    return () => window.clearInterval(id);
  }, [balHold, pinBal]);
  useEffect(() => { if (snap.selBalloon >= 0 && !selBal) { game.selBalloon = -1; } }, [snap.selBalloon, selBal]);
  const effIds = shopMounted ? effectiveTowerIds(onScreenMix(game)) : NO_IDS;   // unit types that suit the balloons on screen
  game.buildOpen = shopOpen || !!selected || !!selBal || intelOpen || (goalsOpen && !!game.roundGoals && snap.roundActive); // the Paused / Slow / Live choice applies while any drawer is open
  useEffect(() => { if (!selected) setPinUnit(false); }, [selected]);
  useEffect(() => { if (!selBal) setPinBal(false); }, [selBal]);
  const [upgHold, setUpgHold] = useState<Tower | null>(null);
  useEffect(() => {
    if (selected) { setUpgHold(selected); return; }
    const id = window.setTimeout(() => setUpgHold(null), 260);
    return () => window.clearTimeout(id);
  }, [selected]);
  const abilityTowers = game.towers.filter((t) => t.s.ability || t.ab2);
  const theme = THEMES[game.map.theme];

  // swipe a drawer toward the edge it sits on to dismiss it
  const swBuild = useSwipeClose(pinBuild && placing && buildLeft ? 'left' : 'right', () => { setPinBuild(false); setShopOpen(false); });
  const swBal = useSwipeClose(balSide ? 'left' : 'right', () => { game.selBalloon = -1; game.emit(); });
  const swUnit = useSwipeClose(upgHold && upgHold.x / MAP_W > 0.5 ? 'left' : 'right', () => { game.selected = -1; game.emit(); });
  return (
    <div className={'game' + (data.tapLarge ? ' big-targets' : '')} style={{ ['--accent' as any]: theme.accent }}>
      <div className="stage" ref={wrapRef}>
        {zoomed && <button className="zoom-reset" onClick={() => { rendRef.current?.resetCam(); setZoomed(false); audio.play('click', 0.6); }} aria-label="Fit the whole map"><Ai k="map" size={20} />Fit Map</button>}
        <canvas ref={cvRef} onWheel={(e) => { const r = rendRef.current; if (!r || game.aim) return; r.zoomAt(r.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); setZoomed(r.zoom > 1.02); }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onContextMenu={(e) => { e.preventDefault(); cancelPlace(); }} />
        {(!rulesFirst || toastN > 0) && <RunToast ms={3000} key={runTok + ':' + toastN} diff={game.diff.id} dismiss={menu || (toastN === 0 && (snap.roundActive || snap.round > 0))} name={chal ? chal.title : daily ? `Daily · ${game.map.name}` : game.map.name} sub={chal ? game.map.name + ' · ' + game.diff.name : game.diff.name + (len && len !== 'normal' ? ' · ' + len[0].toUpperCase() + len.slice(1) + ' (' + game.diff.rounds + ' rounds)' : '')} />}
        {/* HUD */}
        <div className="hud">
          <div className="hud-stat"><Heart size={20} /><CashNum v={snap.lives} /></div>
          <div className="hud-stat wallet"><Coin size={20} /><CashNum v={snap.cash} /><WalletFx cash={snap.cash} />{snap.debt > 0 && <small className="debt" title="Owed on your Advance. 40% of pop pay, round bonus, tower income and orchard crates repays it.">owe ${snap.debt.toLocaleString()}</small>}{snap.caps && <small className="banked" title="This run's limits. Selling gives nothing back to a limit.">{snap.caps.spendCap > 0 && `spent $${snap.caps.spent.toLocaleString()}/${snap.caps.spendCap.toLocaleString()}`}{snap.caps.spendCap > 0 && snap.caps.tierCap > 0 && ' · '}{snap.caps.tierCap > 0 && `tiers ${snap.caps.tiers}/${snap.caps.tierCap}`}</small>}{snap.banked > 0 && <small className="banked" title="Stored in your Reserves. Select a Reserve and tap Withdraw to spend it.">+${snap.banked.toLocaleString()} banked</small>}</div>
          <div className="hud-stat round">{snap.roundActive ? <>Balloon <b>{rc.x}</b><span> /{rc.y}</span></> : <>Round <b className={snap.round >= 1 ? 'rd-done' : undefined}>{Math.max(1, snap.round)}</b><span>/{snap.total}</span></>}
            {(() => {
              const live = snap.roundActive, hold = !live && (!!snap.over || !!bad || cheer > 0) && split.rel > 0;
              if (live || hold) { const r = Math.max(split.rel, 0.0001); return <i className="round-bar on split" aria-label="Round balloons"><b className="rb-rel" style={{ width: `${split.rel * 100}%` }}><u className="rb-pop" style={{ width: `${(split.pop / r) * 100}%` }} /><s className="rb-esc" style={{ width: `${(split.esc / r) * 100}%` }} /></b></i>; }
              return <i className="round-bar" aria-label="Map progress"><b style={{ width: `${Math.round(Math.min(1, snap.round / Math.max(1, snap.total)) * 100)}%` }} /></i>;
            })()}
          </div>
          <div className="hud-title" role="button" tabIndex={0} title="Show the map name" onClick={() => { audio.play('click', 0.5); setToastN((n) => n + 1); }}><b>{chal ? chal.title : daily ? `Daily · ${game.map.name}` : game.map.name}</b><small>{chal ? game.map.name + ' · ' + game.diff.name : game.diff.name}</small></div>
          <div className="hud-stat run-timer" title="Time in this run"><Clock size={16} />{fmtClock(runSec)}</div>
          {!snap.over && <button className="icon-btn help-btn" onClick={openIntel} aria-label="Field guide" title="What is on screen?"><Help size={22} /></button>}
          {!snap.over && !game.perkChoices && <button className="hint-btn" onClick={openHint} aria-label="Hint"><Bulb size={20} /><span>{hintWait > 0 ? `${hintWait}s` : 'Hint'}</span></button>}
          <button className="icon-btn" onClick={() => { game.paused = true; setMenu(true); audio.play('click'); }} aria-label="Menu"><Gear size={20} /></button>
        </div>
        {intel && <IntelPanel data={intel} onClose={closeIntel} top={<PauseSeg data={data} update={update} />} onGuide={(t) => { closeIntel(); game.paused = true; setGuideAt(t); }} onCounter={(id) => { closeIntel(); openBuildFor(id); }} counterState={(id) => { const d = TOWERS[id]; if (!d) return 'poor'; if (game.towerBlock(d)) return 'blocked'; return snap.cash >= game.towerCost(d) ? 'now' : 'poor'; }} />}
        {optReport && !hint && (
          <div className="hint-card opt-report" role="dialog" aria-label="Optimize report">
            <div className="hint-head"><Bulb size={22} /><b>Optimize did this, and why</b></div>
            <ul>{optReport.map((r, i) => <li key={i}><b>{r.step}</b>{r.why ? <> — {r.why}</> : null}</li>)}</ul>
            <div className="hint-foot"><span /><span className="hint-btns"><button className="btn btn-hint-close" onClick={() => setOptReport(null)}><Ai k="x" />Got It</button></span></div>
          </div>
        )}
        {hint && (
          <div className="hint-card" role="dialog" aria-label="Hint" ref={hintRef} style={hintPos ? { left: hintPos.left, top: hintPos.top, bottom: 'auto', transform: 'none' } : undefined}>
            <div className="hint-head"><Bulb size={22} /><b>{hint.title}</b></div>
            {hint.threats.length > 0 && <div className="hint-threats">{hint.threats.map((t) => <i key={t}>{t}</i>)}</div>}
            <ul>{hint.why.map((w) => <li key={w}>{w}</li>)}</ul>
            <div className="hint-foot">
              {hint.cost > 0 ? <span className="tcost"><Coin size={14} />{hint.cost.toLocaleString()}{hint.kind === 'save' && hint.missing ? ` · need ${hint.missing.toLocaleString()} more` : ''}</span> : <span />}
              <span className="hint-btns">
                {hint.kind !== 'save' && hint.kind !== 'none' && <button className="btn btn-play" onClick={() => { const h = hint; closeHint(); applyHint(h); }}><Ai k="check" />{hint.kind === 'upgrade' || hint.kind === 'buyStrike' ? 'Buy It' : hint.kind === 'new' ? 'Place It' : hint.kind === 'strike' ? 'Fire It' : 'Use It'}</button>}
                <button className="btn btn-hint-close" onClick={closeHint}><Ai k="x" />Close</button>
              </span>
            </div>
            <small>{hint.preview ? 'Based on the round about to start. ' : ''}{hint.kind === 'save' || hint.kind === 'none' ? 'Just a suggestion.' : 'Nothing happens until you tap the button above.'}</small>
          </div>
        )}
        {chal && (
          <div className="chal-hud"><b>{chal.title}</b>
            {modChips(chal.mods).slice(0, 4).map((c) => <i key={c}>{c}</i>)}
            {chal.mods.towerCap ? <i className={game.towers.length >= chal.mods.towerCap ? 'full' : ''}>{game.towers.length}/{chal.mods.towerCap} towers</i> : null}
          </div>
        )}
        {game.perkChoices && !snap.over && (
          <div className="modal-back"><div className="modal perk-modal">
            <h2 className="ttl"><Ai k="gift" size={40} />Choose a Perk</h2><p className="muted">Every boon has a catch. Pick wisely.</p>
            <div className="perk-row">
              {game.perkChoices.map((id) => { const pk = PERKS.find((x) => x.id === id)!; return (
                <button key={id} className="perk-card" onClick={() => { audio.play('click'); game.choosePerk(id); }}>
                  <b>{pk.name}</b><span className="good">+ {pk.good}</span><span className="bad">− {pk.bad}</span>
                </button>); })}
            </div>
          </div></div>
        )}
        {(game.evWarn || game.evActive.length > 0) && <EvtDrag>
        {game.evWarn && (
          <div className="evt-warn" key={game.evWarn.def.id + snap.round} style={{ ['--ec' as any]: game.evWarn.def.color }}>
            <span className="evt-ico">{game.evWarn.def.icon}</span>
            <div><small>Incoming in {Math.max(1, Math.ceil(game.evWarn.t))}…</small><b>{game.evWarn.def.name}</b><em>{game.evWarn.def.blurb}</em></div>
          </div>
        )}
        {game.evActive.length > 0 && (
          <div className="evt-chips">
            {game.evActive.map((e) => (
              <div key={e.def.id} className={'evt-chip ' + e.def.kind} style={{ ['--ec' as any]: e.def.color }}>
                <span className="evt-ico">{e.def.icon}</span>
                <div><b>{e.def.name}</b><small>{e.def.blurb}</small>{e.note && <small className="evt-note">{e.note}</small>}</div>
                <i>{e.dur > 900 ? 'round' : e.dur < 3 ? '' : Math.max(0, Math.ceil(e.t)) + 's'}</i>
              </div>
            ))}
          </div>
        )}
        </EvtDrag>}
        {game.roundGoals && snap.roundActive && !snap.over && (
          <div className={'goal-drawer' + (goalsOpen ? ' open' : '')} style={{ bottom: (abilityTowers.length ? 112 : 12) + (game.aim ? 58 : STRIKES.some((d) => (game.strikeStock[d.id] ?? 0) > 0) ? 74 : 0) }}>
            {goalsOpen && (
              <div className="gd-body">
                <PauseSeg data={data} update={update} />
                {game.roundGoals.passives.map((id) => <p key={id}><b>{PASSIVE_BY[id].name}</b><small>{PASSIVE_BY[id].desc}</small></p>)}
                {game.roundGoals.active && <p className="act"><b>Challenge: {ACTIVE_BY[game.roundGoals.active].name}</b><small>{ACTIVE_BY[game.roundGoals.active].desc}</small></p>}
              </div>
            )}
            <button className="gd-tab" onClick={() => { audio.play('click', 0.5); setGoalsOpen((v) => !v); }} aria-expanded={goalsOpen}>
              <span aria-hidden>🎯</span><b>Goals</b><small>{game.roundGoals.passives.length + (game.roundGoals.active ? 1 : 0)}</small><i aria-hidden>{goalsOpen ? '▾' : '▴'}</i>
            </button>
          </div>
        )}
        <div className="mission-col">
        {mission.mode !== 'classic' && !chal && (
          <div className="mission-strip">
            {([mission.objective, mission.rule, ...(game.mods.factions ?? []).map((id) => CARD_BY_ID['enemy:' + id])] as const).map((c, i) => c && c.id !== 'standard' && c.id !== 'none' ? (
              <button key={i} className="mchip" style={{ ['--mc' as any]: c.color }} onClick={() => game.say(`${SLOT_NAME[c.slot]}: ${c.name}. ${c.desc}`, 4)}><i>{c.glyph}</i><b>{c.name}</b></button>
            ) : null)}
          </div>
        )}
        {snap.obj && !snap.over && (
          <div className={'obj-hud ' + snap.obj.kind}>
            {snap.obj.kind === 'defend' ? (
              <>
                <span className="oh-t"><i>◆</i>Beacon</span>
                <span className="oh-bar"><b style={{ width: `${(snap.obj.hp / snap.obj.max) * 100}%`, background: snap.obj.hp / snap.obj.max > 0.6 ? '#7ae8ff' : snap.obj.hp / snap.obj.max > 0.3 ? '#ffd23a' : '#ff6a5a' }} /></span>
                <span className="oh-n">{snap.obj.hp}/{snap.obj.max}</span>
              </>
            ) : snap.obj.kind === 'clock' ? (
              <>
                <span className="oh-t"><i>⏱</i>Clock</span>
                {snap.roundActive || snap.round >= snap.total
                  ? <span className="oh-n dim">round in progress</span>
                  : <><span className="oh-bar"><b style={{ width: `${Math.min(100, (snap.obj.t / (snap.round === 0 ? 40 : 22)) * 100)}%`, background: snap.obj.t > 8 ? '#7ae8ff' : snap.obj.t > 4 ? '#ffd23a' : '#ff6a5a' }} /></span><span className="oh-n">{snap.obj.t}s</span></>}
              </>
            ) : (
              <>
                <span className="oh-t"><i>⛟</i>Convoy</span>
                <span className="oh-n ok">✓ {snap.obj.done}</span>
                <span className="oh-pips">{Array.from({ length: snap.obj.maxLost }, (_, k) => <u key={k} className={k < snap.obj!.lost ? 'x' : ''} />)}</span>
                {snap.obj.cart >= 0
                  ? <span className="oh-bar"><b style={{ width: `${snap.obj.cart * 100}%`, background: snap.obj.cart > 0.5 ? '#7aff9a' : snap.obj.cart > 0.25 ? '#ffd23a' : '#ff5a5a' }} /></span>
                  : <span className="oh-n dim">{snap.round % 2 === 1 ? `next: round ${snap.round + 1}` : `next: round ${snap.round + 2}`}</span>}
              </>
            )}
          </div>
        )}
        </div>
        {!placing && !game.goalOffer && (
          <BannerStack items={[
            ...(snap.intro && introOn ? [{ key: 'intro-' + snap.round, node: (
              <div className="intro-banner" onClick={() => { game.introT = 0; game.intro = null; game.bannerT = 0; game.emit(); }}>
                <img src={introIcon(snap.intro)} alt="" />
                <div><small>New threat</small><b>{snap.intro}</b></div>
              </div>) }] : []),
            ...snap.notices.map((n) => ({ key: 'n' + n.id, node: <div className="notice-banner" onClick={() => { game.notices = game.notices.filter((q) => q.id !== n.id); game.emit(); }}>{n.text}</div> })),
          ]} />
        )}
        {perfOn && <div className="perf-hud" ref={perfRef} aria-hidden="true" />}
        {!snap.roundActive && !snap.over && snap.round < snap.total && (
          <div className="next-preview tappable" role="button" tabIndex={0} aria-label={`Round ${snap.round + 1} balloons: open the field guide`} onClick={() => openNextGuide(0)} onKeyDown={(e) => { if (e.key === 'Enter') openNextGuide(0); }}>
            <Help size={18} />
            <span>Round {snap.round + 1}</span>
            {(() => { const tw = game.twistAhead(0), fc = game.forecastAhead(0); return <>{tw && <em className="tw-tag" style={{ color: tw.color }} title={tw.blurb}>{tw.icon} {tw.name}</em>}{fc && <em className="tw-tag" style={{ color: fc.color }} title={fc.blurb}>{fc.icon} {fc.name}</em>}</>; })()}
            {game.nextRoundPreview().slice(0, 6).map((p) => <i key={p.type}><img src={balloonIcon(p.type, 40)} alt="" />{p.count}</i>)}
          </div>
        )}
        {!snap.roundActive && !snap.over && Array.from({ length: Math.max(0, Math.min(game.foresight - 1, snap.total - snap.round - 1)) }, (_, k) => k + 1).map((k) => (
          <div className="next-preview fc tappable" key={'fc' + k} style={{ bottom: 66 + 38 * k }} role="button" tabIndex={0} aria-label={`Round ${snap.round + 1 + k} balloons: open the field guide`} onClick={() => openNextGuide(k)}>
            <Help size={18} />
            <span>Round {snap.round + 1 + k}</span>
            {(() => { const tw = game.twistAhead(k), fc = game.forecastAhead(k); return <>{tw && <em className="tw-tag" style={{ color: tw.color }} title={tw.blurb}>{tw.icon} {tw.name}</em>}{fc && <em className="tw-tag" style={{ color: fc.color }} title={fc.blurb}>{fc.icon} {fc.name}</em>}</>; })()}
            {game.nextRoundPreview(k).slice(0, 6).map((p) => <i key={p.type}><img src={balloonIcon(p.type, 40)} alt="" />{p.count}</i>)}
          </div>
        ))}
        {!snap.roundActive && !snap.over && snap.round < snap.total && game.unlocked && (() => {
          const seen = new Set<string>(); let note: string | null = null;
          for (let k = 0; k < Math.max(1, game.foresight) && !note; k++) for (const p of game.nextRoundPreview(k)) {
            if (seen.has(p.type)) continue; seen.add(p.type);
            const b = balloonById(p.type); if (!b) continue;
            const h = lockedCounterHint(game.unlocked, b); if (h) { note = `${b.name} is coming. ${h}`; break; }
          }
          return note ? <div className="next-preview pace" style={{ bottom: 66 + 38 * Math.max(1, Math.min(game.foresight, snap.total - snap.round)) }}><Ai k="help" size={16} />{note}</div> : null;
        })()}
        {/* round controls */}
        <div className="round-ctl">
          <div className="build-wrap">
            {game.undoLeft() > 0 && !snap.over && !placing && <button className="undo-chip" onClick={() => { if (game.undoPlace()) { audio.play('click'); setSnap(game.snapshot()); } }}><Ai k="undo" size={16} />Undo Placement <small>{Math.ceil(game.undoLeft())}s</small></button>}
            {placing ? (
              <button className="btn btn-cancel" onClick={cancelPlace}><Ai k="x" />Cancel</button>
            ) : (
              <button className="btn btn-build" onClick={() => { audio.init(); audio.play('click'); game.selected = -1; game.selBalloon = -1; game.emit(); setShopOpen(true); }}><Ai k="hammer" />Build</button>
            )}
          </div>
          {!snap.roundActive && !snap.over ? (
            <button className="btn btn-go" onClick={() => { audio.init(); game.startRound(); }}><Ai k="play" />{snap.round === 0 ? 'Start' : 'Next Round'}</button>
          ) : (
            <>
              <button className={'btn btn-speed s' + String(snap.speed).replace('.', '_')} onClick={cycleSpeed} aria-label="Game speed"><Ai k="fast" />{snap.speed}×</button>
              {game.earlyBonus() >= 0 && <button className="btn btn-early" onClick={() => game.sendEarly()} title="Call the next round now for bonus cash. Early-called rounds cannot be replayed."><Ai k="play" />Next +${game.earlyBonus()}</button>}
            </>
          )}
          <button className={'icon-btn auto' + (snap.auto ? ' on' : '')} onClick={() => { game.auto = !game.auto; game.emit(); }} aria-label="Auto start rounds" title="Auto-start rounds"><Auto size={18} /></button>
        </div>
        {/* abilities */}
        {!snap.over && (
          <div className="abilities free-abilities">
            {([['freeze', 'Cryo Pulse', '#aef6ff', '❄'], ['cash', 'Supply Drop', '#ffe066', '$']] as const).map(([id, nm, col, glyph]) => {
              const cd = game.abCd[id] ?? 0, frac = cd > 0 ? cd / Game.AB_MAX[id] : 0;
              return (
                <button key={id} className={'ability free' + (frac === 0 ? ' ready' : '')} style={{ ['--fc' as any]: col }} onClick={() => game.useAbility(id)} title={id === 'freeze' ? 'Slows every balloon for 4 seconds' : 'Free cash, scales with the round'}>
                  <b className="fglyph">{glyph}</b>
                  {frac > 0 && <span className="cd" style={{ background: `conic-gradient(rgba(0,0,0,.65) ${frac * 360}deg, transparent 0)` }}><i>{Math.ceil(cd)}</i></span>}
                  <em>{nm}</em>
                </button>
              );
            })}
          </div>
        )}
        {abilityTowers.length > 0 && (
          <div className="abilities">
            {abilityTowers.slice(0, 8).flatMap((t) => ([[1, t.s.ability, t.abilityCd, t.abilityMax], [2, t.ab2, t.ab2Cd, t.ab2Max]] as const).filter(([, id]) => id).map(([slot, id, cd, mx]) => {
              const frac = cd > 0 ? cd / mx : 0;
              return (
                <button key={t.uid + ':' + slot} className={'ability' + (frac === 0 ? ' ready' : '')} onClick={() => game.activate(t.uid, slot)} title={ABILITY_NAMES[id]}>
                  <img src={towerIcon(t.def, 64)} alt="" />
                  {frac > 0 && <span className="cd" style={{ background: `conic-gradient(rgba(0,0,0,.65) ${frac * 360}deg, transparent 0)` }}><i>{Math.ceil(cd)}</i></span>}
                  <em>{ABILITY_NAMES[id]}</em>
                </button>
              );
            }))}
          </div>
        )}
        {game.fork && snap.roundActive && !snap.over && (
          <div className="fork-card" role="dialog" aria-label="Quick decision" key={game.fork.id + game.fork.max}>
            <span className="fk-txt"><b>{game.fork.text}</b><small>{game.fork.sub}</small></span>
            <button className="btn btn-play" disabled={game.cash < game.fork.cost} onClick={() => { audio.play('click'); game.forkAccept(); }}>${game.fork.cost}</button>
            <button className="btn btn-ghost" onClick={() => { audio.play('click', 0.6); game.forkHold(); }}>Hold</button>
            <i className="fk-bar" style={{ animationDuration: game.fork.max + 's' }} />
          </div>
        )}
        {snap.roundActive && !snap.over && game.momentsOn && !game.momOff.has('combo') && <ComboMeter game={game} />}
        {bonus && !snap.roundActive && !snap.over && !game.goalResult && !placing && !game.aim && bonusRun === null && (
          <div className="bonus-offer" role="dialog" aria-label="Bonus round">
            <span className="bo-ico"><Ai k="joystick" size={26} /></span>
            <span className="bo-txt"><b>Bonus round</b><small>Quick arcade game for cash. Optional.</small></span>
            <button className="btn btn-play" onClick={() => { audio.init(); audio.play('click'); game.paused = true; setBonusRun(pickBonus()); }}><Ai k="play" />Play</button>
            <button className="btn btn-ghost" onClick={() => { audio.play('click', 0.6); setBonus(null); }}><Ai k="skip" />Skip</button>
          </div>
        )}
        {quizOffer !== null && !bonus && !snap.roundActive && !snap.over && !game.goalResult && !placing && !game.aim && bonusRun === null && quizRun === null && (
          <div className="bonus-offer" role="dialog" aria-label="Pop quiz">
            <span className="bo-ico"><Ai k="help" size={26} /></span>
            <span className="bo-txt"><b>Pop Quiz</b><small>One silly question. Pop the right balloon for cash.</small></span>
            <button className="btn btn-play" onClick={() => { audio.init(); audio.play('click'); game.paused = true; setQuizRun(pickTrivia()); }}><Ai k="play" />Play</button>
            <button className="btn btn-ghost" onClick={() => { audio.play('click', 0.6); setQuizOffer(null); }}><Ai k="skip" />Skip</button>
          </div>
        )}
        {STRIKES.some((d) => (game.strikeStock[d.id] ?? 0) > 0) && !game.aim && (
          <div className="strike-bar" style={{ bottom: abilityTowers.length ? 112 : 12 }}>
            {STRIKES.filter((d) => (game.strikeStock[d.id] ?? 0) > 0).map((d) => (
              <button key={d.id} className="strike-btn" title={d.name} aria-label={d.name} onClick={() => { audio.init(); audio.play('click'); if (d.mode === 'screen') game.fireStrike(d.id, MAP_W / 2, MAP_H / 2); else { game.aim = { id: d.id, x: MAP_W / 2, y: MAP_H / 2 }; } setShopOpen(false); cancelPlaceIfAny(); game.emit(); setSnap(game.snapshot()); }}>
                <img src={strikeIcon(d.id, 64)} alt="" /><b>{game.strikeStock[d.id]}</b><i className="pips">{'★'.repeat(game.strikeTier[d.id] ?? 0)}</i><em>{d.name}</em>
              </button>
            ))}
          </div>
        )}
        {game.aim && (
          <div className="aim-bar" style={{ bottom: abilityTowers.length ? 112 : 12 }}>
            <span><img src={game.aim.dep ? fieldIcon(game.aim.id, 40) : strikeIcon(game.aim.id, 40)} alt="" /><b>{game.aim.dep ? FIELD_BY_ID[game.aim.id].name : STRIKE_BY_ID[game.aim.id].name}</b><small>drag the map to {game.aim.dep ? 'position' : 'aim'}</small></span>
            <button className="gbtn ok" onClick={() => { const a = game.aim!; if (a.dep) { const err = game.deployField(a.id, a.x, a.y); if (err) { game.say(err, 2); return; } game.aim = null; } else game.fireStrike(a.id, a.x, a.y); game.emit(); setSnap(game.snapshot()); }} aria-label="Fire">{game.aim.dep ? 'DEPLOY' : 'FIRE'}</button>
            <button className="gbtn no" onClick={() => { game.aim = null; game.emit(); setSnap(game.snapshot()); }} aria-label="Cancel"><Ai k="x" size={22} /></button>
          </div>
        )}
        {ghostUi && placing && !dragging && (
          <div className="ghost-ctl" ref={ghostCtlRef}>
            {suggested && <><span className="best-tag">Best spot · drag to move</span><span className="best-break" /></>}
            <button className="gbtn ok" disabled={!ghostUi.valid} onClick={() => { const t = targetRef.current; if (t) tryPlace(placing, t.x, t.y); }} aria-label="Build here"><Ai k="check" size={26} /></button>
            <button className="gbtn no" onClick={cancelPlace} aria-label="Cancel"><Ai k="x" size={22} /></button>
          </div>
        )}
        {selected && !placing && !intel && (() => {
          const cost = game.towerCost(selected.def), canBuy = snap.cash >= cost && !game.towerBlock(selected.def);
          return (
            <div className="ghost-ctl sel-ctl" ref={selCtlRef}>
              <button className={'gbtn ok' + (canBuy ? '' : ' poor')} aria-disabled={!canBuy} title={canBuy ? `Buy another ${selected.def.name} ($${cost})` : 'Not enough cash'}
                onClick={() => { audio.init(); audio.play('click'); if (!canBuy) return; startPlacing(selected.def.id); }} aria-label="Buy another"><Ai k="plus" size={24} /></button>
              <button className="gbtn sell" disabled={!!game.mods.noSell} title={game.mods.noSell ? 'Selling is off in this mode' : `Sell for $${game.sellValue(selected)}`} onClick={() => { audio.init(); audio.play('click'); trySell(selected.uid); }} aria-label="Sell" aria-pressed={sellAsk === selected.uid}><Ai k="coin" size={24} /></button>
            </div>
          );
        })()}
        {placing && !ghostUi && !dragging && <div className="place-hint">Placing {TOWERS[placing].name} — drag on the map to position it</div>}
      </div>

      {!shopMounted && !placing && !intel && !snap.over && (
        <button className="drawer-tab" aria-label="Open build drawer" title="Build" onClick={() => { audio.init(); audio.play('click', 0.6); game.selected = -1; game.selBalloon = -1; game.emit(); setShopOpen(true); }}><span /></button>
      )}
      {shopMounted && (
        <div className={'shop-back' + (shopOpen ? '' : ' out') + (pinBuild ? ' pinned' : '') + (pinBuild && placing && buildLeft ? ' left' : '')} onClick={() => { if (!pinBuild) setShopOpen(false); }}>
          <aside className="shop-drawer swipe-x" role="dialog" aria-label="Build" onClick={(e) => e.stopPropagation()} {...swBuild}>
            <div className="sd-mode">
              <div className="pause-seg" role="group" aria-label="Game while building">
                {([['full', 'Paused', 'Game freezes while you build'], ['half', 'Slow', 'Game slows to quarter speed while you build'], ['none', 'Live', 'Game keeps running while you build']] as const).map(([k, label, tip]) => (
                  <button key={k} className={(data.buildPause ?? 'full') === k ? 'on' : ''} title={tip} aria-pressed={(data.buildPause ?? 'full') === k}
                    onClick={() => { audio.play('click', 0.6); update((st) => ({ ...st, buildPause: k })); }}>{label}</button>
                ))}
              </div>
              <button className={'icon-btn sd-x pin-btn' + (pinBuild ? ' on' : '')} onClick={() => { audio.play('click', 0.6); setPinBuild((v) => !v); }} aria-pressed={pinBuild} aria-label={pinBuild ? 'Unpin drawer' : 'Pin drawer open'} title={pinBuild ? 'Pinned: stays open until closed' : 'Pin open'}><Pin size={16} /></button>
              <button className="icon-btn sd-x" onClick={() => setShopOpen(false)} aria-label="Close"><Close size={16} /></button>
            </div>
            <button className="sd-opt" disabled={game.optCharges <= 0} onClick={optimize} title="Do the best next moves for you. Limited charges: you earn one every 5 rounds. Runs that use it are marked as assisted and don't set bests."><Ai k="sparkle" size={16} />Optimize <small>{game.optCharges > 0 ? `${game.optCharges} left` : 'none left'}</small></button>
            <div className="grp-tabs" role="tablist">
              {(['towers', 'gear'] as const).map((g) => { const on = (['strikes', 'summon', 'eng'].includes(cat) ? 'gear' : 'towers') === g; return <button key={g} role="tab" aria-selected={on} className={on ? 'on' : ''} onClick={() => { audio.play('click', 0.6); setCat(g === 'gear' ? (lastGear as BuildCat) : lastTower); setHoverDef(null); }}>{g === 'towers' ? 'Towers' : 'Gear'}<small>{g === 'towers' ? 'Build Defenses' : 'Strikes · Summons · Engineering'}</small></button>; })}
            </div>
            <div className={'cat-tabs ' + (['strikes', 'summon', 'eng'].includes(cat) ? 'grp-gear' : 'grp-towers')}>
              {CATEGORIES.map((c) => (
                <button key={c.id} className={'cat-tab' + (cat === c.id ? ' on' : '') + (TOWER_LIST.some((t) => t.cat === c.id && effIds.has(t.id)) ? ' has-eff' : '')} style={{ ['--cc' as any]: c.color }} onClick={() => { setCat(c.id); setHoverDef(null); audio.play('click'); if (sdListRef.current) sdListRef.current.scrollTop = 0; }}>{c.name}</button>
              ))}
              <button className={'cat-tab' + (cat === 'hero' ? ' on' : '')} style={{ ['--cc' as any]: '#ffd23a' }} onClick={() => { setCat('hero'); setHoverDef(null); audio.play('click'); if (sdListRef.current) sdListRef.current.scrollTop = 0; }}>Heroes</button>
              <button className={'cat-tab gear' + (cat === 'strikes' ? ' on' : '')} style={{ ['--cc' as any]: '#ff6a8a' }} onClick={() => { setCat('strikes'); setHoverDef(null); audio.play('click'); if (sdListRef.current) sdListRef.current.scrollTop = 0; }}>Strikes</button>
              {(['summon', 'eng'] as const).map((k) => <button key={k} className={'cat-tab gear' + (cat === k ? ' on' : '')} style={{ ['--cc' as any]: k === 'summon' ? '#6ad2ff' : '#ffa24a' }} onClick={() => { setCat(k); setHoverDef(null); audio.play('click'); if (sdListRef.current) sdListRef.current.scrollTop = 0; }}>{k === 'summon' ? 'Summons' : 'Engineering'}</button>)}
            </div>
            <div className={'sd-list' + (hoverDef ? ' has-sel' : '')} ref={sdListRef}>
              {cat === 'strikes' && STRIKES.map((d) => {
                const have = game.strikeStock[d.id] ?? 0, tier = game.strikeTier[d.id] ?? 0, cost = game.strikeCost(d.id), full = have >= STRIKE_MAX, afford = snap.cash >= cost && !full, sel = hoverDef === d.id;
                const upC = tier < 3 ? game.strikeUpPrice(d.id) : 0;
                return (
                  <div key={d.id} className={'sd-card strike-card' + (sel ? ' on' : '') + (afford ? '' : ' poor')}>
                    <button className="sd-row" onClick={() => { audio.init(); audio.play('click', 0.6); setHoverDef(sel ? null : d.id); }} aria-expanded={sel}>
                      <img src={strikeIcon(d.id, 72)} alt="" />
                      <span className="sd-txt"><b className="tname">{d.name} <em className="st-tag">{d.tag}</em></b><small>{d.desc}</small><small className="st-have">Stock {have}/{STRIKE_MAX} · Level {tier}/3</small></span>
                      <span className="tcost">{afford ? <Coin size={13} /> : <Lock size={12} />}{cost}</span>
                    </button>
                    {!sel && <button className="sd-quick" aria-label={'Buy ' + d.name} title={full ? 'Stock full' : afford ? 'Buy one' : 'Not enough cash'} disabled={!afford} onClick={(e) => { e.stopPropagation(); if (game.buyStrike(d.id)) { game.emit(); setSnap(game.snapshot()); } }}><Ai k="plus" size={20} /></button>}
                    {sel && (
                      <div className="sd-more">
                        <ol className="st-ups">{d.ups.map((u, i) => <li key={i} className={i < tier ? 'own' : i === tier ? 'next' : ''}><b>{i < tier ? '✓ ' : ''}{u.name}</b><span>{u.desc}</span></li>)}</ol>
                        <div className="st-btns">
                          <button className="btn btn-play sd-build" disabled={!afford} onClick={() => { if (game.buyStrike(d.id)) { game.emit(); setSnap(game.snapshot()); } }}><Ai k="coin" />{full ? 'Stock Full (3/3)' : `Buy For ${cost.toLocaleString()}`}</button>
                          {tier < 3 && <button className="btn btn-ghost sd-build" disabled={snap.cash < upC} onClick={() => { if (game.upgradeStrike(d.id)) { game.emit(); setSnap(game.snapshot()); } }}><Ai k="up" />Upgrade · {d.ups[tier].name} · {upC.toLocaleString()}</button>}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {(cat === 'summon' || cat === 'eng') && FIELD.filter((d) => d.kind === cat).map((d) => {
                const have = game.fieldCount(d.id), tier = game.fieldTier[d.id] ?? 0, cost = game.fieldCost(d.id), full = have >= d.max, afford = snap.cash >= cost && !full, sel = hoverDef === d.id;
                const upC = tier < 3 ? game.fieldUpPrice(d.id) : 0;
                return (
                  <div key={d.id} className={'sd-card strike-card ' + (d.kind === 'summon' ? 'sm-card' : 'en-card') + (sel ? ' on' : '') + (afford ? '' : ' poor')}>
                    <button className="sd-row" onClick={() => { audio.init(); audio.play('click', 0.6); setHoverDef(sel ? null : d.id); }} aria-expanded={sel}>
                      <img src={fieldIcon(d.id, 72)} alt="" />
                      <span className="sd-txt"><b className="tname">{d.name} <em className="st-tag">{d.tag}</em></b><small>{d.desc}</small><small className="st-have">Deployed {have}/{d.max} · Level {tier}/3</small></span>
                      <span className="tcost">{afford ? <Coin size={13} /> : <Lock size={12} />}{cost}</span>
                    </button>
                    {!sel && <button className="sd-quick" aria-label={'Deploy ' + d.name} disabled={!afford} onClick={(e) => { e.stopPropagation(); audio.play('click'); cancelPlaceIfAny(); game.aim = { id: d.id, x: MAP_W / 2, y: MAP_H / 2, dep: true }; setShopOpen(false); game.emit(); setSnap(game.snapshot()); }}><Ai k="plus" size={20} /></button>}
                    {sel && (
                      <div className="sd-more">
                        <ol className="st-ups">{d.ups.map((u, i) => <li key={i} className={i < tier ? 'own' : i === tier ? 'next' : ''}><b>{i < tier ? '✓ ' : ''}{u.name}</b><span>{u.desc}</span></li>)}</ol>
                        <div className="st-btns">
                          <button className="btn btn-play sd-build" disabled={!afford} onClick={() => { cancelPlaceIfAny(); game.aim = { id: d.id, x: MAP_W / 2, y: MAP_H / 2, dep: true }; setShopOpen(false); game.emit(); setSnap(game.snapshot()); }}><Ai k="deploy" />{full ? `All ${d.max} deployed` : `Deploy For ${cost.toLocaleString()}`}</button>
                          {tier < 3 && <button className="btn btn-ghost sd-build" disabled={snap.cash < upC} onClick={() => { if (game.upgradeField(d.id)) { game.emit(); setSnap(game.snapshot()); } }}><Ai k="up" />Upgrade · {d.ups[tier].name} · {upC.toLocaleString()}</button>}
                          {have > 0 && <button className="btn btn-ghost sd-build" onClick={() => { if (game.recallField(d.id)) { game.emit(); setSnap(game.snapshot()); } }}><Ai k="undo" />Recall One · Refund {Math.round(cost * 0.6).toLocaleString()}</button>}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {cat !== 'strikes' && cat !== 'summon' && cat !== 'eng' && (cat === 'hero' ? HERO_LIST : TOWER_LIST.filter((t) => t.cat === cat)).map((t) => {
                const cost = game.towerCost(t);
                const block = game.towerBlock(t);
                const afford = snap.cash >= cost && !block;
                const sel = hoverDef === t.id, it = sel ? towerIntel(t) : null, need = cost - snap.cash;
                return (
                  <div key={t.id} className={'sd-card' + (sel ? ' on' : '') + (afford ? '' : block ? ' blocked' : ' poor')}>
                    <button className="sd-row" onClick={() => { audio.init(); audio.play('click', 0.6); setHoverDef(sel ? null : t.id); }} aria-expanded={sel}>
                      <TowerFx def={t} />
                      <span className="sd-txt"><b className="tname">{t.name}</b><small>{t.desc}</small>{cat === 'hero' && <small className="hero-ab">{HERO_BY_ID[t.id].aName} at level 3 · {HERO_BY_ID[t.id].bName} at level 6</small>}</span>
                      <span className="tcost">{afford ? <Coin size={13} /> : <Lock size={12} />}{cost}</span>
                    </button>
                    {!sel && (
                      <button className="sd-quick" aria-label={'Quick add ' + t.name} title={afford ? 'Quick add' : (block || 'Not enough cash')} disabled={!afford}
                        onClick={(e) => { e.stopPropagation(); audio.init(); audio.play('click'); if (!afford) return; if (!pinBuild) if (!pinBuild) setShopOpen(false); startPlacing(t.id); }}><Ai k="plus" size={20} /></button>
                    )}
                    {sel && it && (
                      <div className="sd-more" onClick={() => { audio.play('click', 0.5); setHoverDef(null); }}>
                        <Traits s={it.strengths} w={it.weaknesses} />
                        {need > 0 && !block && <p className="poor-note">Need ${need.toLocaleString()} more to build.</p>}
                        {block && <p className="poor-note">{block}</p>}
                        <button className="btn btn-play sd-build" disabled={!afford}
                          onClick={(e) => { e.stopPropagation(); audio.init(); audio.play('click'); if (!afford) { if (block) game.say(block, 2); return; } setShopOpen(false); startPlacing(t.id); }}><Ai k="deploy" />
                          <Hammer size={18} /> Build for {cost.toLocaleString()}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
      {unlockShow && (
        <div className="modal-back unlock-back" role="dialog" aria-label="New units unlocked">
          <div className="modal unlock-modal">
            <div className="unlock-head"><span className="unlock-burst" aria-hidden="true">★</span><h2 className="ttl"><Ai k="trophy" size={40} />Congratulations!</h2><p>You cleared a new map and unlocked {unlockShow.length === 1 ? 'a new unit' : `${unlockShow.length} new units`}. Take a moment to look them over before you continue.</p></div>
            <div className="unlock-cards">
              {unlockShow.map((id) => {
                const t = TOWERS[id]; if (!t) return null;
                const it = towerIntel(t), cost = game.towerCost(t);
                return (
                  <div key={id} className="sd-card on unlock-card">
                    <div className="sd-row">
                      <TowerFx def={t} />
                      <span className="sd-txt"><b className="tname">{t.name}</b><small>{t.desc}</small><small className="unlock-cat">{CATEGORIES.find((c) => c.id === t.cat)?.name ?? t.cat}</small></span>
                      <span className="tcost"><Coin size={13} />{cost}</span>
                    </div>
                    <div className="sd-more"><Traits s={it.strengths} w={it.weaknesses} /></div>
                  </div>
                );
              })}
            </div>
            <button className="btn btn-play unlock-go" autoFocus onClick={() => { audio.play('click'); setUnlockShow(null); }}>Continue</button>
          </div>
        </div>
      )}
      {balHold && (
        <aside className={'upg-pop swipe-x' + (selBal ? '' : ' out') + (balSide ? ' left' : '')} role="dialog" aria-label={balHold.def.name} {...swBal}>
          <BalloonPanel b={balHold} onCounter={openBuildFor} counterState={(id) => { const d = TOWERS[id]; if (!d) return 'poor'; if (game.towerBlock(d)) return 'blocked'; return snap.cash >= game.towerCost(d) ? 'now' : 'poor'; }} onClose={() => { game.selBalloon = -1; game.emit(); }} pin={{ on: pinBal, toggle: () => { audio.play('click', 0.6); setPinBal((v) => !v); } }} top={<PauseSeg data={data} update={update} />} />
        </aside>
      )}
      {upgHold && (
        <aside className={'upg-pop swipe-x' + (selected ? '' : ' out') + (upgHold.x / MAP_W > 0.5 ? ' left' : '')} role="dialog" aria-label={upgHold.def.name} {...swUnit}>
          <UpgradePanel sellAsk={sellAsk} trySell={trySell} game={game} t={upgHold} cash={snap.cash} onClose={() => { game.selected = -1; game.emit(); }} pin={{ on: pinUnit, toggle: () => { audio.play('click', 0.6); setPinUnit((v) => !v); } }} top={<PauseSeg data={data} update={update} />} />
        </aside>
      )}
      {snap.draft && !snap.over && (
        <Draft title="Reinforcements" sub={`Draft ${snap.draft.n + 1} of 4: choose two towers to add for the rest of this map. The one you leave can show up again.`} pick={2} cta="Add to my roster"
          opts={snap.draft.cards.map((c) => { const d = TOWERS[c.id]; return { id: c.id, name: `${d.name} · $${game.towerCost(d)}`, desc: `${c.why}. ${d.desc}`, img: towerIcon(d, 72), color: CATEGORIES.find((x) => x.id === d.cat)?.color }; })}
          onDone={(ids) => { game.pickDraft(ids); setSnap(game.snapshot()); }} />
      )}
      {draft === 'rule' && (
        <Draft title="Draft a rule" sub="Roguelite: pick the twist for this run. You will also draft a perk every 10 rounds."
          opts={rulePicks.map((r) => ({ id: r.id, name: r.name, desc: r.desc, glyph: r.glyph, color: r.color }))} pick={1} cta="Take it"
          onDone={([id]) => { const m = missionFor(mapIdx, 'rogue', id); Object.assign(game.mods, ruleMods(m.rule, mapIdx)); setMission(m); setDraft(id === 'loadout' ? 'loadout' : 'enemy'); }} />
      )}
      {draft === 'loadout' && (
        <Draft title="Choose your loadout" sub="Pick 6 tower types. Only these can be built this run." pick={6} cta="Lock in"
          opts={TOWER_LIST.map((t) => ({ id: t.id, name: t.name, desc: t.desc, img: towerIcon(t, 72), color: CATEGORIES.find((c) => c.id === t.cat)?.color }))}
          onDone={(ids) => { game.mods.ids = ids; setDraft(mode === 'rogue' && !game.mods.factions?.length ? 'enemy' : null); }} />
      )}
      {draft === 'enemy' && (
        <Draft title="Choose your enemy" sub="Roguelite: a faction joins every round. The nastier the faction, the more every pop pays."
          opts={facPicks.map((e) => ({ id: e.id, name: e.name, desc: e.desc, glyph: e.glyph, color: e.color, tag: `+${Math.round(((FACTION_BONUS[e.id] ?? 1.1) - 1) * 100)}% pop cash` }))} pick={1} cta="Face them"
          onDone={([id]) => { takeFaction(id); setDraft(null); }} />
      )}
      {esc && (
        <Draft title="Escalate?" sub="Invite another faction into the remaining rounds for extra pop cash, or skip and keep your pace."
          opts={esc.map((e) => ({ id: e.id, name: e.name, desc: e.desc, glyph: e.glyph, color: e.color, tag: `+${Math.round(((FACTION_BONUS[e.id] ?? 1.1) - 1) * 100)}% pop cash` }))} pick={1} cta="Bring them on"
          onSkip={() => setEsc(null)} onDone={([id]) => { takeFaction(id); setEsc(null); }} />
      )}
      {quizRun !== null && (() => { const pay = Math.round(40 + game.round * 6); return (
        <TriviaPop qIdx={quizRun} pay={pay} onDone={(ok) => {
          if (ok) { game.cash += pay; game.text(600, 330, '+$' + pay, '#ffe066', 30); game.say(`Pop quiz: +$${pay}`, 3); }
          setQuizRun(null); setQuizOffer(null); game.paused = false; game.emit(); setSnap(game.snapshot());
        }} />); })()}
      {bonusRun !== null && (
        <BonusArcade pickIdx={bonusRun} onDone={(r) => {
          const pay = Math.max(40, Math.round(r.pops * (4 + game.round * 0.7)));
          game.cash += pay; game.text(600, 330, '+$' + pay, '#ffe066', 30);
          const strikes = ['cluster', 'cryo', 'thunder', 'pinata', 'shove', 'emp'];
          let extra = '';
          if (r.pops >= 14) { const sid = strikes[Math.floor(Math.random() * strikes.length)]; if ((game.strikeStock[sid] ?? 0) < 3) { game.strikeStock[sid] = (game.strikeStock[sid] ?? 0) + 1; extra = ' + a free strike'; } }
          game.say(`Bonus: ${r.pops} pops, +$${pay}${extra}`, 4);
          setBonusRun(null); game.paused = false; setBonus(null); game.emit(); setSnap(game.snapshot());
        }} />
      )}
      {menu && (
        <div className="modal-back">
          <div className="modal pause">
            <div className="end-l"><h2 className="ttl"><Ai k="zzz" size={40} />Paused</h2>
            <p className="muted">{daily ? `Daily challenge · ${daily} · ` : ''}{game.map.name} · {game.diff.name}{daily ? '' : ` · Wave set #${game.waveSet + 1}`}</p></div>
            <div className="menu-col">
              <button className="btn btn-play" onClick={() => { game.paused = false; setMenu(false); }}><Play size={20} /> Resume</button>
              <div className="row2 two">
                <button className="btn btn-ghost" onClick={() => { setMenu(false); setGuideAt(''); }}><Ai k="help" />How to Play</button>
                <button className="btn btn-ghost" onClick={() => setSettingsOpen(true)}><Gear size={20} />Settings</button>
              </div>
              <div className="row2 ref-row">
                <button className="chip" onClick={() => { setMenu(false); setGuideAt('glossary'); }}>Glossary</button>
                <button className="chip" onClick={() => { setMenu(false); setGuideAt('faq'); }}>FAQ</button>
                <button className="chip" onClick={() => { setMenu(false); setGuideAt('numbers'); }}>Numbers</button>
                <button className="chip" onClick={() => { setMenu(false); setGuideAt('openings'); }}>Openings</button>
              </div>
              <div className="row2">
                <button className="chip" onClick={() => update((s) => ({ ...s, sfx: !s.sfx }))} aria-pressed={data.sfx}><Speaker on={data.sfx} /> Sound</button>
                <button className="chip" onClick={() => update((s) => ({ ...s, bonusOff: !s.bonusOff }))} aria-pressed={!data.bonusOff}>Bonus: {data.bonusOff ? 'Off' : 'On'}</button>
                <button className="chip" onClick={() => update((s) => ({ ...s, raidersOff: !s.raidersOff }))} aria-pressed={!data.raidersOff} title="Twelve kinds of raiders that jam or rob towers until you tap them">Raiders: {data.raidersOff ? 'Off' : 'On'}</button>
                <button className="chip" onClick={() => update((s) => ({ ...s, goalsOff: !s.goalsOff }))} aria-pressed={!data.goalsOff}>Goals: {data.goalsOff ? 'Off' : 'On'}</button>
              </div>
              {(mode === 'mission' || mode === 'rogue') && !chal && !daily && !draft && (
                <div className="share-code">
                  <small>Run code · share it so a friend plays the same run</small>
                  <div><input readOnly value={encodeRun({ map: mapIdx, diff, len: len ?? 'normal', mapSet: getMapSet(), waveSet: game.waveSet, mode, rule: mode === 'rogue' ? mission.rule?.id : undefined, enemy: mode === 'rogue' ? game.mods.factions?.[0] : undefined, ids: game.mods.ids })} onFocus={(e) => e.currentTarget.select()} />
                    <button className="btn btn-ghost" onClick={() => { try { navigator.clipboard.writeText(encodeRun({ map: mapIdx, diff, len: len ?? 'normal', mapSet: getMapSet(), waveSet: game.waveSet, mode, rule: mode === 'rogue' ? mission.rule?.id : undefined, enemy: mode === 'rogue' ? game.mods.factions?.[0] : undefined, ids: game.mods.ids })); game.say('Run code copied.', 2); } catch { /* the field can be copied by hand */ } }}><Ai k="copy" />Copy</button></div>
                </div>
              )}
              <div className="pm-actions">
              <button className="btn btn-ghost" onClick={() => { setBadMuted(!badOff); setBadOff(!badOff); }}><Ai k="help" />Round Prompt: {badOff ? 'off' : 'on'}</button>
              {!game.over && <button className="btn btn-ghost" disabled={!game.checkpoint} title={game.checkpoint ? 'Rewind to the start of this round' : 'Available once a round has started'} onClick={() => { if (!game.checkpoint) return; runEndSent.current = false; setMenu(false); if (game.retryRound()) gstats.runStart(chal?.kind ?? (daily ? 'daily' : 'campaign'), diff, mapIdx, chal?.id); }}><Ai k="undo" />{game.checkpoint ? `Restart Round ${game.checkpoint.round}` : 'Restart Round'}</button>}
              {!chal && !daily && !practice && !preset && (!mode || mode === 'classic') && !game.over && <button className="btn btn-ghost" disabled={!game.checkpoint} title={game.checkpoint ? 'Save the start of this round and return to map select' : 'Available once a round has started'} onClick={() => { const c = game.checkpoint; if (!c) return; roundSaves.put({ map: mapIdx, diff, story: !!story, round: c.round, len, mode, waveSet, at: Date.now(), data: c.data, obstacles: c.obstacles }); onQuit(); }}><Ai k="copy" />{game.checkpoint ? `Save Round ${game.checkpoint.round} and Exit` : 'Save and Exit'}</button>}
              <button className="btn btn-ghost" onClick={onRestart}><Ai k="retry" />Restart Map</button>
              {daily ? null : !confirmShuffle ? (
                <button className="btn btn-ghost" onClick={() => setConfirmShuffle(true)}><Ai k="shuffle" />New Waves…</button>
              ) : (
                <div className="confirm-box">
                  <p>Restart with a brand-new balloon sequence for every round of this map on {game.diff.name}? Your current game will be lost.</p>
                  <div className="row2">
                    <button className="btn btn-play" onClick={() => { update((s) => shuffleWaves(s, mapIdx, diff)); onRestart(); }}><Ai k="shuffle" />Shuffle &Amp; Restart</button>
                    <button className="btn btn-ghost" onClick={() => setConfirmShuffle(false)}><Ai k="x" />Keep</button>
                  </div>
                </div>
              )}
              <button className="btn btn-ghost" onClick={onQuit}><Ai k="exit" />{chal ? 'Quit to Challenges' : 'Quit to Maps'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {snap.over === 'win' && <Finale kind={chal ? 'chal' : 'map'} flawless={game.lostLives === 0} sub={chal ? chal.title : game.map.name} />}
      {settingsOpen && (
        <div className="modal-back" style={{ zIndex: 200 }} onClick={() => setSettingsOpen(false)}>
          <div className="modal opt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tm-head"><h2 className="ttl"><Gear size={36} />Settings</h2><button className="icon-btn" onClick={() => setSettingsOpen(false)} aria-label="Close">✕</button></div>
            <SettingsPanel data={data} update={update} />
          </div>
        </div>
      )}
      {cheer > 0 && !snap.over && !game.goalResult && !game.goalOffer && <RoundCheer k={cheer} rough={rough} />}
      {game.goalOffer && !snap.over && <GoalOfferModal offer={game.goalOffer} lives={game.lives} mul={game.mods.cashMul ?? 1} onStart={(a, skip) => { audio.init(); audio.play('click'); game.confirmGoals(a, skip); }} onSkipAll={() => { audio.play('click'); game.confirmGoals(null, true, true); }} />}
      {game.goalResult && !game.perkChoices && !snap.over && !game.goalOffer && <GoalResultModal res={game.goalResult} onClose={() => { game.goalResult = null; game.emit(); }} />}
      {bad && guideAt === null && !snap.over && !game.goalResult && !game.perkChoices && <BadRoundModal game={game} bad={bad} onClose={() => { setBad(null); game.paused = false; game.emit(); }} onMute={() => { setBadMuted(true); setBadOff(true); setBad(null); game.paused = false; game.emit(); }} onReplay={() => { setBad(null); setCheer(0); game.retryRound(); }} onGuide={(t) => setGuideAt(t)} />}
      {practice && !snap.over && guideAt === null && !menu && <PracticeChecklist game={game} snap={snap} onEnd={onQuit} />}
      {guideAt !== null && <GuideOverlay focus={guideAt} onClose={() => { setGuideAt(null); if (!bad && !snap.over) setMenu(true); }} />}
      {runStats && <RunStatsModal d={runStats} onClose={() => setRunStats(null)} />}
      {snap.over && (
        <div className="modal-back">
          <div className={'modal end ' + snap.over}>
            <div className="end-l">
            {snap.over === 'win' && !chal ? <div className="end-stars"><Star size={44} /><Star size={60} /><Star size={44} /></div> : null}
            <h2 className="ttl"><Ai k={snap.over === 'win' ? 'party' : 'sad'} size={44} />{snap.over === 'win' ? 'Victory!' : 'Defeat'}</h2>
            {chal && chalResult && (
              <div className="chal-res">
                {chal.kind === 'ladder' ? (
                  <>
                    <div className="stars">{[0, 1, 2].map((i) => <span key={i} className={i < chalResult.stars ? 'on' : ''}>★</span>)}</div>
                    {chal.twists?.length ? <div className="muted">{chalResult.win ? '◆ Twisted win!' : '◆ Twisted run'} · {chal.twists.map((x) => TWIST_BY_ID[x]?.name).join(', ')}</div> : null}
                    <ul>
                      <li className={chalResult.win ? 'ok' : ''}>Win the challenge</li>
                      {chalResult.goals.map((x, i) => <li key={i} className={x.ok ? 'ok' : ''}>{goalText(x.g)}</li>)}
                    </ul>
                  </>
                ) : <div className="score">Score <b>{chalResult.score.toLocaleString()}</b>{game.assisted ? ' · assisted run, not eligible for best' : newBest ? ' · NEW BEST!' : ''}</div>}
              </div>
            )}
            <p className="muted">{chal ? chal.title + ' · ' : ''}{snap.over === 'win' ? `${game.map.name} cleared on ${game.diff.name}.` : `The balloons broke through on round ${snap.round}.`}</p>
            {story && snap.over === 'win' && beatOf(mapIdx) && <div className="story-clear"><b>{chapterOf(mapIdx).heroName}:</b> {beatOf(mapIdx)!.clear}{mapIdx % 5 === 4 && chapterOf(mapIdx).outro.map((t, i) => <p key={i}>{t}</p>)}</div>}
            {endInfo && !chal && (
              <div className="end-meta">
                <div className="score">Score <b>{endInfo.score.toLocaleString()}</b>{game.userMul !== 1 ? ` · custom difficulty ×${game.userMul}` : ''}{endInfo.assisted ? ' · assisted run, not eligible for best' : endInfo.best ? (endInfo.prev ? ' · NEW BEST!' : ' · first score') : ` · best ${endInfo.prev.toLocaleString()}`}{!endInfo.best && endInfo.prev > 0 ? ` (${(endInfo.prev - endInfo.score).toLocaleString()} to beat it)` : ''}</div>
                {game.towerXp && Object.keys(game.runXp).length > 0 && (
                  <div className="new-tower" style={{ textAlign: 'left' }}>
                    <b>Tower XP earned</b>
                    {Object.entries(game.runXp).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([id, g]) => <div key={id}>{TOWERS[id]?.name}: +{Math.round(g).toLocaleString()} <small>(total {Math.floor(game.towerXp![id] ?? 0).toLocaleString()})</small></div>)}
                    {game.runUnlocks.length > 0 && <div style={{ marginTop: 6 }}><b>Unlocked:</b> {[...new Set(game.runUnlocks)].slice(0, 8).join(' · ')}</div>}
                  </div>
                )}
                {endInfo.unlocks.length > 0 && <div className="new-tower">New towers unlocked: {endInfo.unlocks.map((id) => TOWERS[id]?.name).join(', ')}</div>}
                <ul className="report">{endReport(game, snap.over === 'win', endInfo.territory).map((l) => <li key={l}>{l}</li>)}</ul>
              </div>
            )}
            {cmd && <div className="mastery-earned"><span><i>◆</i>Command XP +{cmd.xp.toLocaleString()} · Rank {cmd.rank}{cmd.up ? ' (rank up!)' : ''}</span></div>}
            {mastery.length > 0 && <div className="mastery-earned">{mastery.map((m) => <span key={m}><i>◆</i>Mastery: {m}</span>)}</div>}
            <div className="end-stats"><span><b>{snap.pops.toLocaleString()}</b> pops</span><span><b>{game.towers.length}</b> towers</span><span><b>{snap.round}</b> rounds</span></div>
            <div className="end-sum"><i><b>{fmtDur(gstats.runMs())}</b> played</i><i><b>{game.lostLives}</b> lives lost</i><i><b>{game.runTally.upgrades ?? 0}</b> upgrades</i><i><b>{game.runTally.leaked ?? 0}</b> leaked</i></div>
            {(snap.over === 'lose' || game.lostLives > 0) && !chal && <RunCoachPanel game={game} onGuide={(t) => setGuideAt(t)} />}
            <button className="btn btn-ghost end-viewstats" onClick={openRunStats}><Ai k="chart" />View Stats</button>
            </div>
            <div className="menu-col">
              {snap.over === 'win' && !chal && isCampaignMap(mapIdx) && <button className="btn btn-play" onClick={onNext}><Ai k="play" />Next Map</button>}
              {snap.over === 'win' && !chal && <button className="btn btn-ghost" onClick={() => { game.over = ''; game.freeplay = true; game.emit(); }}><Ai k="x" />Keep Playing (Freeplay)</button>}
              {snap.over === 'lose' && game.checkpoint && <button className="btn btn-play btn-retry-round" onClick={() => { runEndSent.current = false; if (game.retryRound()) gstats.runStart(daily ? 'daily' : 'campaign', diff, mapIdx); }}><Ai k="retry" />Try Again From Round {game.checkpoint.round}</button>}
              <button className={'btn ' + (snap.over === 'win' && !chal || (snap.over === 'lose' && !chal && game.checkpoint) ? 'btn-ghost' : 'btn-play')} onClick={onRestart}>{chal ? 'Try Again' : 'Retry (Same Waves)'}</button>
              {!chal && <button className="btn btn-ghost" onClick={() => { update((s) => shuffleWaves(s, mapIdx, diff)); onRestart(); }}><Ai k="retry" />Retry With New Waves</button>}
              <button className="btn btn-ghost" onClick={onQuit}><Ai k="map" />{chal ? 'Challenges' : 'Map Select'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Everything else that can sit top-centre. The banner stack measures these and slides below any it would otherwise cover. */
const STACK_OBSTACLES = '.combo, .evt-warn, .fork-card, .practice, .goal-chips, .cheer-pill, .finale-banner, .run-toast, .toasts .toast, .toast-more';
/** A rect in the app's own axes (in portrait the whole app is rotated 90deg, so screen space is read sideways). */
const appRect = (r: DOMRect, portrait: boolean) => portrait ? { l: r.top, r: r.bottom, t: -r.right, b: -r.left } : { l: r.left, r: r.right, t: r.top, b: r.bottom };

/** Top-centre stack of banners: each new one lands under the open ones, glides up as one closes, and never covers other top-centre pop-ups. */
function BannerStack({ items }: { items: { key: string; node: React.ReactNode }[] }) {
  const seq = useRef(new Map<string, number>()); const n = useRef(0); const root = useRef<HTMLDivElement>(null); const pos = useRef(new Map<string, number>());
  const live = new Set(items.map((x) => x.key));
  for (const k of [...seq.current.keys()]) if (!live.has(k)) seq.current.delete(k);
  for (const x of items) if (!seq.current.has(x.key)) seq.current.set(x.key, ++n.current);
  const ordered = [...items].sort((a, b) => seq.current.get(a.key)! - seq.current.get(b.key)!);
  const count = ordered.length;
  useLayoutEffect(() => {   // glide the survivors from their old position to their new one
    const el = root.current; if (!el) return;
    const next = new Map<string, number>();
    Array.from(el.children).forEach((c) => {
      const k = (c as HTMLElement).dataset.k!, top = (c as HTMLElement).offsetTop; next.set(k, top);
      const was = pos.current.get(k);
      if (was !== undefined && was !== top && !matchMedia('(prefers-reduced-motion: reduce)').matches) (c as HTMLElement).animate([{ transform: `translateY(${was - top}px)` }, { transform: 'translateY(0)' }], { duration: 260, easing: 'ease-out' });
    });
    pos.current = next;
  });
  useEffect(() => {   // keep clear of the other pop-ups: re-check every frame while anything is showing
    if (!count) return;
    let raf = 0, hold = 0;
    const base = 54;
    const tick = () => {
      const el = root.current;
      if (el) {
        const portrait = matchMedia('(orientation: portrait)').matches;
        const kids = Array.from(el.children) as HTMLElement[];
        const cur = parseFloat(el.style.top || String(base)) || base;
        const par = el.offsetParent as HTMLElement | null;
        const origin = par ? appRect(par.getBoundingClientRect(), portrait).t + par.clientTop : 0;   // app-space y of the stack's offset parent (independent of the stack's own motion)
        const ks = kids.map((k) => appRect(k.getBoundingClientRect(), portrait));
        const L = Math.min(...ks.map((r) => r.l)), R = Math.max(...ks.map((r) => r.r)), H = Math.max(...ks.map((r) => r.b)) - Math.min(...ks.map((r) => r.t));
        const obs = Array.from(document.querySelectorAll<HTMLElement>(STACK_OBSTACLES)).filter((o) => !el.contains(o)).map((o) => {
          const cs = getComputedStyle(o); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return null;
          const r = appRect(o.getBoundingClientRect(), portrait); return r.r - r.l > 2 && r.b - r.t > 2 && r.r > L - 12 && r.l < R + 12 ? r : null;
        }).filter((r): r is NonNullable<typeof r> => !!r).sort((a, b) => a.t - b.t);
        let top = base;
        for (let pass = 0; pass < 2; pass++) for (const o of obs) if (o.b - origin + 6 > top && o.t - origin - 6 < top + H) top = o.b - origin + 8;
        const now = performance.now();
        if (top > cur + 1) { el.style.top = top + 'px'; hold = now + 700; }   // drop below a pop-up at once
        else if (top <= base + 1 && cur > base + 1 && now > hold) el.style.top = base + "px";       // rise again only after it has been gone a moment, so animated pop-ups cannot make it jitter
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [count]);
  if (!ordered.length) return null;
  return <div ref={root} className="banner-stack">{ordered.map((x) => <div key={x.key} data-k={x.key} className="bs-item">{x.node}</div>)}</div>;
}

function introIcon(name: string) {
  const b = BALLOON_LIST.find((x) => x.name === name);
  return balloonIcon(b ? b.id : 'ghost', 56);
}

type PinP = { on: boolean; toggle: () => void };
function BalloonPanel({ b, onClose, pin, top, onCounter, counterState }: { b: Balloon; onClose: () => void; pin: PinP; top: React.ReactNode; onCounter: (towerId: string) => void; counterState: (towerId: string) => 'now' | 'poor' | 'blocked' }) {
  const d = b.def;
  const live: string[] = [];
  if (b.camo) live.push('Camo'); if (b.frozen > 0) live.push('Frozen'); else if (b.stunT > 0) live.push('Stunned'); if (b.slowT > 0) live.push('Slowed');
  if (b.shield > 0) live.push('Shielded'); if (b.burnT > 0) live.push('Burning'); if (b.markT > 0) live.push('Marked'); if (b.fort) live.push('Fortified'); if (b.regen) live.push('Regrowing');
  const cls = d.mini ? 'Mini-boss' : d.blimp ? 'Blimp' : d.seek ? 'Seeker' : d.chain || d.domino ? 'Chain balloon' : 'Balloon';
  return (
    <div className="upg">
      <UnitInfo art={balloonIcon(d.id, 96)} balloonId={d.id} name={d.name} counterId={d.id} onCounter={onCounter} counterState={counterState} onClose={onClose} pin={pin} top={top} desc={d.desc} intel={balloonIntel(d)} subColor="#ffe066"
        sub={`${cls} · Power ${d.rbe.toLocaleString()}`}
        tags={<><i>HP {Math.ceil(b.hp)} / {b.maxHp}</i><i>Speed {d.speed}×</i>{d.immune.map((im) => <i key={im} className="t-imm">No {im}</i>)}{live.map((l) => <i key={l} className="t-camo">{l}</i>)}</>} />
      <div className="bal-hp-row"><span>HP</span><div className="bal-hp"><i style={{ width: `${Math.max(0, Math.min(1, b.hp / b.maxHp)) * 100}%`, background: `hsl(${Math.round(Math.max(0, Math.min(1, b.hp / b.maxHp)) * 120)} 85% 56%)` }} /></div></div>
      {d.children.length > 0 && <p className="ui-note">Pops into {d.children.length}× {BALLOON_LIST.find((x) => x.id === d.children[0])?.name ?? d.children[0]}.</p>}
    </div>
  );
}

function HeroBlock({ t }: { t: Tower }) {
  const H = HERO_BY_ID[t.def.id], from = heroPrevAt(t.level), to = heroNextAt(t.level);
  const frac = t.level >= 10 ? 1 : Math.max(0, Math.min(1, (t.pops - from) / (to - from)));
  return (
    <div className="hero-block">
      <div className="hero-lv"><b>Level {t.level}</b><span className="hero-bar"><i style={{ width: frac * 100 + '%' }} /></span><small>{t.level >= 10 ? 'MAX' : Math.floor(t.pops).toLocaleString() + ' / ' + Math.ceil(to).toLocaleString() + ' dmg'}</small></div>
      <p className="hero-quip">{H.quip}</p>
      <ul className="hero-ups">
        <li className={t.level >= 3 ? 'on' : ''}><b>{H.aName}</b> <small>{t.level >= 3 ? 'unlocked' : 'level 3'}</small></li>
        <li className={t.level >= 6 ? 'on' : ''}><b>{H.bName}</b> <small>{t.level >= 6 ? 'unlocked' : 'level 6'}</small></li>
        <li className={t.level >= 10 ? 'on' : ''}><b>Maxed</b> <small>level 10: strongest stats</small></li>
      </ul>
    </div>
  );
}

function UpgradePanel({ game, t, cash, onClose, pin, top, sellAsk, trySell }: { sellAsk: number; trySell: (uid: number) => void; game: Game; t: Tower; cash: number; onClose: () => void; pin: PinP; top: React.ReactNode }) {
  const attacks = t.s.attack !== 'none' || t.s.drones > 0 || t.s.orbit > 0;
  const modes: TargetMode[] = ['first', 'last', 'strong', 'close'];
  const catColor = CATEGORIES.find((c) => c.id === t.def.cat)!.color;
  const effPaths = effectiveUpgradePaths(t.def, t.tiers, onScreenMix(game));   // upgrades that suit the balloons on screen
  return (
    <div className="upg">
      <UnitInfo art={towerIcon(t.def, 96)} towerDef={t.def} live={{ tiers: t.tiers, count: t.e.count, uid: t.uid }} name={t.def.name} onClose={onClose} pin={pin} top={top} desc={t.def.desc} intel={towerIntel(t.def, t.tiers)}
        subColor={catColor} sub={<>{CATEGORIES.find((c) => c.id === t.def.cat)!.name}{attacks ? ` · ${Math.floor(t.pops).toLocaleString()} dmg` : ''}{t.s.income ? ` · +$${Math.round(t.s.income * game.econMul())}/round` : ''}{t.s.crop ? ` · $${Math.round(t.s.crop * game.econMul())} crop/round` : ''}{t.s.bank ? ` · ${Math.round(t.s.interest * 100)}% interest` : ''}</>} />
      {isHero(t.def.id) ? <HeroBlock t={t} /> : <div className="paths">
        {t.def.paths.map((p, pi) => {
          const tier = t.tiers[pi];
          const next = upAt(t.def, pi, tier);
          const chk = game.mods.noUpgrades ? { ok: false, reason: 'No upgrades in this challenge' } : game.canBuy(t, pi) ? { ok: true as boolean, reason: undefined as string | undefined } : { ok: false, reason: game.buyReason(t, pi) };
          const cost = next ? game.upgradeCost(t, pi) : 0;
          const afford = cash >= cost;
          return (
            <div key={pi} className={'path' + (chk.ok ? '' : ' locked') + (chk.ok && next && effPaths.has(pi) ? ' eff' : '')} style={{ ['--pc' as any]: PATH_COLORS[pi] }}>
              <div className="path-top">
                <span className="path-name">{p.name}</span>
                <span className="pips">{(tier >= 5 ? [...p.ups, upAt(t.def, pi, 4)!] : p.ups).map((u, i) => <i key={i} className={(i === 4 ? 'legend ' : '') + (i < tier ? 'on' : i === tier && chk.ok ? 'next' : '')} title={u.name} />)}</span>
              </div>
              {next ? (
                <button className={'buy' + (chk.ok && afford ? ' ready' : '')} disabled={!chk.ok || !afford}
                  onPointerEnter={() => { if (chk.ok) { const nt = t.tiers.slice(); nt[pi]++; try { const a = computeStats(t.def, t.tiers).range, b = computeStats(t.def, nt).range; game.previewRange = a > 0 ? t.e.range * b / a : 0; } catch { game.previewRange = 0; } } }}
                  onPointerLeave={() => { game.previewRange = 0; }}
                  onClick={() => { game.previewRange = 0; game.upgrade(t.uid, pi); }}>{chk.ok && afford && <Ai k="up" size={18} />}
                  <span className="buy-txt"><b>{next.name}{chk.ok && effPaths.has(pi) && <em className="eff-tag">Effective now</em>}</b><small>{chk.ok ? next.desc : chk.reason}</small></span>
                  <span className={'buy-cost' + (afford ? '' : ' poor')}>{chk.ok ? <><Coin size={13} />{cost}</> : <Lock size={14} />}</span>
                </button>
              ) : (
                <div className="maxed legend"><Star size={14} /> {upAt(t.def, pi, 4)!.name} – LEGEND</div>
              )}
            </div>
          );
        })}
      </div>}
      {attacks && t.s.attack !== 'spikes' && t.s.attack !== 'pulse' && t.s.attack !== 'radial' && (
        <div className="targets">
          {modes.map((m) => <button key={m} className={t.target === m ? 'on' : ''} onClick={() => game.setTarget(t.uid, m)}>{m}</button>)}
        </div>
      )}
      {(t.s.income > 0 || t.s.bank > 0 || t.s.crop > 0) && Math.abs(game.econMul() - 1) > 0.01 && (
        <small className="econ-note">Upgrade text shows Medium amounts. Here income pays x{game.econMul().toFixed(2)}{game.round / game.total > 0.83 ? ' (late-run cut included)' : ''}.</small>
      )}
      {t.s.bank > 0 && (() => {
        const bal = t.balance ?? 0, next = Math.min(t.s.bankCap, Math.round((bal + game.bankDeposit(t)) * (1 + t.s.interest))) - bal;
        return (
          <div className="reserve">
            <div className="reserve-bar"><i style={{ width: Math.min(100, bal / t.s.bankCap * 100) + '%' }} /></div>
            <small>Stored ${bal.toLocaleString()} of ${t.s.bankCap.toLocaleString()} · {next > 0 ? `+$${next} next round` : 'full: no more interest until you withdraw'}. Money left in the Reserve keeps earning; withdrawing every round earns almost nothing.</small>
            <button className="btn btn-withdraw" disabled={bal <= 0} onClick={() => game.withdraw(t.uid)}><Coin size={13} /> Withdraw ${bal.toLocaleString()}</button>
          </div>
        );
      })()}
      <div className="upg-foot">
        {t.s.ability && (
          <button className={'btn btn-ability' + (t.abilityCd <= 0 ? ' ready' : '')} disabled={t.abilityCd > 0} onClick={() => game.activate(t.uid)}>
            <Bolt size={16} /> {ABILITY_NAMES[t.s.ability]}{t.s.ability === 'advance' ? (game.debt > 0 ? ` (owe $${Math.ceil(game.debt)})` : ` +$${game.advanceAmount()}`) : ''}{t.abilityCd > 0 ? ` ${Math.ceil(t.abilityCd)}s` : ''}
          </button>
        )}
        <button className="btn btn-sell" disabled={!!game.mods.noSell} title={game.mods.noSell ? 'Selling is off in this mode' : undefined} onClick={() => trySell(t.uid)}><Ai k="coin" />{sellAsk === t.uid ? 'Tap to confirm' : 'Sell'} <Coin size={13} />{game.sellValue(t)}</button>
      </div>
    </div>
  );
}

/** Paused / Slow / Live: how the game behaves while a drawer is open. One shared setting for every drawer. */
function PauseSeg({ data, update }: { data: Save; update: (fn: (s: Save) => Save) => void }) {
  return (
    <div className="pause-seg drawer-seg" role="group" aria-label="Game while a drawer is open">
      {([['full', 'Paused', 'Game freezes'], ['half', 'Slow', 'Game slows to quarter speed'], ['none', 'Live', 'Game keeps running']] as const).map(([k, label, tip]) => (
        <button key={k} className={(data.buildPause ?? 'full') === k ? 'on' : ''} title={tip} aria-pressed={(data.buildPause ?? 'full') === k}
          onClick={() => { audio.play('click', 0.6); update((st) => ({ ...st, buildPause: k })); }}>{label}</button>
      ))}
    </div>
  );
}

function ComboMeter({ game }: { game: Game }) {
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 100); return () => clearInterval(id); }, []);
  if (game.combo < 3 || game.comboT <= 0) return null;
  const n = game.combo, next = n < 10 ? 10 : Math.floor(n / 10) * 10 + 10;
  return (
    <div className="combo-meter" aria-hidden="true">
      <b>x{n}</b><small>next bonus at {next}</small>
      <i style={{ width: Math.max(0, Math.min(100, (game.comboT / 1.15) * 100)) + '%' }} />
    </div>
  );
}
