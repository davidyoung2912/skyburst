// First-time quick tips: shown once each as a bottom-centre card, tracked in the progress store.
import { audio } from '../game/audio';
import { BALLOONS } from '../game/balloons';
import { EVENTS } from '../game/events';
import { FEATURE_INFO } from '../game/maps';
import { TOWERS } from '../game/towers';
import { ARCADE_GAMES } from '../arcade/registry';
import type { BalloonDef } from '../game/types';
import { progress } from './progress';
import { goalText, LADDER, modChips } from '../game/challenges';

export interface TipDef { icon: string; label: string; title: string; body: string; points?: string[]; rules?: boolean }

const T = (icon: string, title: string, body: string, label = 'Quick tip'): TipDef => ({ icon, label, title, body });

const FIXED: Record<string, TipDef> = {
  // ── title screen (one per visit, drip-fed) ──
  'title:pop': T('🎈', 'Pop the balloons!', 'Tap or swipe the balloons drifting across the title screen. It is free, and it adds to your trophies.'),
  'title:play': T('▶️', 'Start a game', 'Hit Play to choose a map. Win maps to unlock new ones and earn a star for each difficulty you beat.'),
  'title:arcade': T('🕹️', 'Arcade', 'Eighteen quick mini-games, grouped by difficulty. Most have several modes, each with its own high score.'),
  'title:challenge': T('🎯', 'Challenges', 'A ladder of rule-bending missions, a weekly challenge and perk runs. Clear the bonus goals for extra stars.'),
  'title:daily': T('📅', 'Daily challenge', 'A fresh map and wave set every day. Finish it to keep your streak going.'),
  'title:history': T('📜', 'History', 'The story of tower defense from Missile Command to today, with a timeline and profiles of the ten biggest games.'),
  'title:almanac': T('📖', 'Encyclopedia', 'Look up every tower, balloon, map and world event, plus every trophy grouped by mode.'),
  'title:trophies': T('⭐', 'Trophies', 'Tap the star chip to see your latest trophies. Hundreds more are waiting, and some are secret.'),
  'title:stats': T('📊', 'Your stats', 'The Stats chip tracks play time, win rates by difficulty, favorite towers and more. It all stays on this device.'),
  'title:style': T('🎨', 'Style', 'Earn trophies to unlock new title letters, swipe trails and skies.'),
  // ── map select ──
  'm:intro': T('🗺️', 'Pick a map', 'Locked maps open up as you win. The stars on each card show which difficulties you have beaten.'),
  'm:diff': T('🎚️', 'Choose a difficulty', 'Easy is 30 rounds with 200 lives. Expert is 60 rounds with just 25. Harder difficulties also make towers pricier.'),
  // ── in a game ──
  'g:build': T('🏗️', 'Build your defense', 'Tap Build, pick a tower, then tap the map to place it. Towers cannot sit on the track.', 'How to play'),
  'g:start': T('⏩', 'Send the next wave', 'Start each round when you are ready (the Space key works too). The speed button fast-forwards the action.', 'How to play'),
  'g:upgrade': T('🔧', 'Upgrade and sell', 'Tap a tower on the map to upgrade it along its paths, change what it targets, or sell it for cash back.', 'How to play'),
  'g:hint': T('💡', 'Stuck? Ask for a hint', 'The lightbulb button suggests a good place to build. Hints you open are counted in your stats.', 'How to play'),
  'g:lives': T('❤️', 'Protect your lives', 'Every balloon that reaches the end costs lives. Run out and the run is over.', 'How to play'),
  'g:daily': T('📅', 'Daily challenge', 'Everyone gets the same map and waves today. Finish it to extend your daily streak.'),
  'g:twists': T('🌀', 'Rule twists are on', 'This run has extra rules, like faster balloons or tougher blimps. Build with them in mind.'),
  'g:ladder': T('🪜', 'Challenge rules', 'Win under this challenge\'s special rules, then hit its bonus goals for up to three stars.'),
  'g:weekly': T('🏁', 'Weekly challenge', 'One score: rounds survived, lives left and a bonus for winning. It resets on Monday.'),
  'g:run': T('🎲', 'Perk run', 'Every ten rounds you pick one of three perks, and every perk has a catch. See how far your build goes.'),
  'x:leak': T('💨', 'One got through!', 'Leaked balloons cost lives, and tougher balloons cost more. Stop the big ones early.'),
  'x:tier5': T('⚡', 'Top-tier upgrade!', 'A fully upgraded path is a big power spike. Pick your best tower and keep going.'),
  'x:sell': T('💰', 'Selling towers', 'Selling returns most of what you paid. Swap a tower out when the next rounds need something different.'),
  'b:camo': T('🕶️', 'Camo balloons', 'Most towers cannot target camo balloons. Look for towers or upgrades that can detect them.', 'New threat'),
  'b:regen': T('♻️', 'Regrow balloons', 'These heal back into stronger balloons over time. Pop them fast, before they recover.', 'New threat'),
  // ── challenges ──
  'c:intro': T('🎯', 'Challenges', 'Each challenge changes the rules. Win it, then clear the bonus goals for up to three stars.'),
  'c:weekly': T('🏁', 'Weekly challenge', 'Same map and rules for everyone this week. Brutal mode swaps in five twists on Expert.'),
  'c:run': T('🎲', 'Perk run', 'A random map with perks every ten rounds. Pick the style you want: Standard, Hardcore or Sprint.'),
  'c:twists': T('🌀', 'Optional twists', 'Switch on rule twists before you start for a harder run. Wins with twists are tracked separately.'),
  // ── arcade ──
  'a:intro': T('🕹️', 'Arcade', 'Games are grouped by difficulty. Tap a card to play, or choose a mode when a game has several.'),
  'a:modes': T('🎛️', 'Pick a mode', 'Each mode changes the rules and keeps its own high score.'),
  // ── almanac ──
  'al:intro': T('📖', 'Encyclopedia', 'Browse every tower here. The tabs along the top switch between towers, balloons, maps, events and trophies.'),
  'al:balloons': T('🎈', 'Balloon guide', 'See what each balloon does and what it is immune to, so you know what to build against.'),
  'al:maps': T('🗺️', 'Maps', 'Every map and the track gimmicks it uses.'),
  'al:events': T('🌦️', 'World events', 'Events like storms and gold fever change a round while they last. Read how to play around each one.'),
  'al:trophies': T('🏆', 'Trophies', 'Every trophy grouped by mode. Locked ones show how close you are, and some are secret.'),
};

const special = (d: BalloonDef) => !d.hidden && (d.immune.length > 0 || !!(d.blimp || d.camo || d.regen || d.armor || d.shield || d.heal || d.noSlow || d.magnet || d.decoy || d.mirror || d.bomber || d.echo || d.brood || d.warden || d.hoard || d.mini || d.pair || d.mimic || d.slip || d.sapper || d.burrow || d.parasite || d.id === 'mirage' || d.seek || d.chain || d.domino));

export function tipDef(id: string): TipDef | undefined {
  if (FIXED[id]) return FIXED[id];
  const i = id.indexOf(':'), k = id.slice(0, i), v = id.slice(i + 1);
  if (k === 'f') { const f = (FEATURE_INFO as Record<string, { name: string; tip: string }>)[v]; return f && T('🧩', f.name, f.tip, 'Map feature'); }
  if (k === 't') { const t = TOWERS[v]; return t && T('🗼', t.name, t.desc, 'New tower'); }
  if (k === 'b') { const d = BALLOONS[v]; return d && special(d) ? T('🎈', d.name, d.desc, 'New balloon') : undefined; }
  if (k === 'e') { const e = EVENTS.find((x) => x.id === v); return e && T(e.icon, e.name, `${e.blurb.replace(/\.$/, '')}. ${e.tip}`, 'World event'); }
  if (k === 'a') { const g = ARCADE_GAMES.find((x) => x.id === v); return g && T('🕹️', g.name, `${g.desc} Your best score is saved for each mode.`, 'Arcade'); }
  if (k === 'r') return rulesDef(v);
  return undefined;
}

/** One-time rules card shown before a challenge or arcade game begins. Not affected by "Skip all tips". */
function rulesDef(v: string): TipDef | undefined {
  const mk = (icon: string, label: string, title: string, body: string, points: string[]): TipDef => ({ icon, label, title, body, points, rules: true });
  if (v.startsWith('a:')) {
    const g = ARCADE_GAMES.find((x) => x.id === v.slice(2));
    if (!g) return undefined;
    return mk('🕹️', 'Arcade rules', g.name, g.desc + ' Your best score is saved for each mode.', g.modes.map((m) => `${m.name}: ${m.desc}`));
  }
  if (v.startsWith('c:')) {
    const id = v.slice(2);
    if (id === 'weekly') return mk('🏁', 'Challenge rules', 'Weekly Gauntlet', 'Same map and rules for everyone this week. You get one score for it.', ['Score: rounds survived, lives left and a bonus for winning', 'Resets every Monday', 'Brutal mode swaps in five twists on Expert']);
    if (id === 'run') return mk('🎲', 'Challenge rules', 'Perk Run', 'A random map where you pick a perk every ten rounds. Every perk has a catch.', ['Standard, Hardcore and Sprint set the pace', 'Your best run score is saved', 'Build with the catches in mind']);
    const c = LADDER.find((x) => x.id === id);
    if (!c) return undefined;
    return mk('🎯', 'Challenge rules', c.name, c.desc, [...modChips(c.mods), 'Win the challenge for one star', ...c.goals.map((q) => `Bonus star: ${goalText(q)}`)]);
  }
  return undefined;
}

/** Maps an in-run engine event to the tip it should trigger. */
export function statTip(stat: string): string | undefined {
  if (stat === 'leaked') return 'x:leak';
  if (stat === 'tier5') return 'x:tier5';
  if (stat === 'sells') return 'x:sell';
  if (stat.startsWith('evt:')) return 'e:' + stat.slice(4);
  if (stat.startsWith('tower:')) return 't:' + stat.slice(6);
  if (stat.startsWith('spawn:')) return 'b:' + stat.slice(6);
  return undefined;
}

interface Item { id: string; modal: boolean; force?: boolean }
let queue: Item[] = [];
let active: Item | null = null;
let timer = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function pump() {
  if (active) return;
  while (queue.length && (!progress.tipsOff() || queue[0].id.startsWith('r:'))) {
    const it = queue.shift()!;
    if ((!it.force && progress.tipSeen(it.id)) || !tipDef(it.id)) continue;
    active = it; progress.tipMark(it.id); audio.play('tick');
    break;
  }
  if (!active) queue = [];
  emit();
}

export const tips = {
  on(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  current(): (TipDef & { id: string; modal: boolean }) | null { return active ? { ...tipDef(active.id)!, id: active.id, modal: active.modal } : null; },
  /** True while a gameplay tip is up (or about to be), so the game stays paused between back-to-back tips. */
  blocking() { return (!!active && active.modal) || (!active && queue.some((q) => q.modal)); },
  unseen(ids: string[]) { return ids.filter((id) => !progress.tipSeen(id) && tipDef(id)); },
  show(id: string, modal = false) {
    if ((progress.tipsOff() && !id.startsWith('r:')) || progress.tipSeen(id) || !tipDef(id)) return;
    if (active?.id === id || queue.some((q) => q.id === id)) return;
    queue.push({ id, modal }); pump();
  },
  /** Show a card again on request (the help button), even if it has been seen before. */
  replay(id: string, modal = false) {
    if (!tipDef(id) || active?.id === id || queue.some((q) => q.id === id)) return;
    queue.push({ id, modal, force: true }); pump();
  },
  dismiss() { if (!active) return; active = null; emit(); clearTimeout(timer); timer = window.setTimeout(pump, 260); },
  skipAll() { progress.setTipsOff(true); queue = []; tips.dismiss(); },
  clear() { queue = []; clearTimeout(timer); if (active) active = null; emit(); },
  reset() { progress.resetTips(); tips.clear(); },
};
