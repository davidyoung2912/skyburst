import { balloonById, counterTowers, vsBalloon } from '../game/intel';
import { computeStats } from '../game/towers';
import { isHero } from '../game/heroes';
import { balloonAdvice } from './guideData';
import { lockedCounterHint } from './meta';
import type { Game } from '../game/engine';

export interface CoachTip { text: string; guide?: string; guideName?: string }
export interface Coach { headline: string; tips: CoachTip[] }

const CAMO_GROUP = 'Specials';

/** Reads the whole run (towers, economy, what leaked) and turns it into specific, kind, actionable advice. */
export function analyzeRun(g: Game): Coach {
  const tips: CoachTip[] = [];
  const tw = g.towers;
  const leak = Object.entries(g.runLeakTypes).sort((a, b) => b[1] - a[1]);
  const totalLost = leak.reduce((a, [, n]) => a + n, 0) || 1;
  const stats = tw.map((t) => ({ t, s: t.s }));
  const dmgTowers = stats.filter((x) => x.s.dmg > 0 || x.s.splash > 0 || x.s.burnDps > 0 || x.s.pct > 0);

  // 1. Leaks: for each big leaker, how many of YOUR towers could actually hurt it?
  for (const [id, n] of leak.slice(0, 3)) {
    const b = balloonById(id); if (!b || n / totalLost < 0.15) continue;
    const can = dmgTowers.filter((x) => vsBalloon(x.s, b) > 0).length;
    const share = Math.round((n / totalLost) * 100);
    const cover = can === 0 ? `None of your ${dmgTowers.length} towers could damage it.` : can <= 2 ? `Only ${can} of your ${dmgTowers.length} towers could damage it.` : `${can} of your towers could hurt it, so it is more about power and placement.`;
    const lk = lockedCounterHint(g.unlocked, b);
    tips.push({ text: `${b.name} caused ${share}% of your leaks. ${cover} ${balloonAdvice(b)[0]}${lk ? ' ' + lk + ' That is pacing, not a mistake.' : ''}`, guide: 'bal-' + (b.camo ? CAMO_GROUP : b.blimp ? 'Blimps' : 'Basic'), guideName: 'Balloons' });
  }

  // 2. Camo detection
  const camoSeen = leak.some(([id]) => balloonById(id)?.camo);
  if (camoSeen && !dmgTowers.some((x) => x.s.camo || x.s.grantCamo) && !tw.some((x) => x.s.grantCamo)) tips.push({ text: 'You had no way to see camo balloons. Add a tower that detects camo, or a Support tower that grants it to others.', guide: 'bal-' + CAMO_GROUP, guideName: 'Balloons: Specials' });

  // 3. Slows and crowd control
  if (g.round >= 12 && !tw.some((x) => x.s.slow < 1 || x.s.auraSlow > 0 || x.s.stun > 0)) tips.push({ text: 'No slowing tower. A slow gives every other tower more time to shoot and is the cheapest way to cut leaks.' });

  // 4. Economy
  const eco = tw.filter((x) => x.s.income > 0 || x.s.bank > 0 || x.s.crop > 0).length;
  const avgIdle = g.cashEnd.length ? g.cashEnd.reduce((a, b) => a + b, 0) / g.cashEnd.length : 0;
  if (g.cashEnd.length >= 4 && avgIdle > Math.max(400, g.cash * 0 + 700)) tips.push({ text: `You finished rounds holding about $${Math.round(avgIdle).toLocaleString()} unspent on average. Cash in the bank does not pop balloons: spend it on upgrades between rounds.` });
  if (g.round >= 15 && eco === 0 && g.total >= 40 && !g.mods.noIncome) tips.push({ text: 'You never built an income tower. On long maps a Market or Mint pays for itself within a handful of rounds.' });

  // 5. Upgrade depth
  const tiers = tw.reduce((a, x) => a + x.tiers.reduce((p, q) => p + q, 0), 0);
  if (tw.length >= 8 && tiers < tw.length * 1.2) tips.push({ text: `${tw.length} towers but only ${tiers} upgrades. A few well-upgraded towers beat a crowd of basic ones.` });
  if (tw.length <= 4 && g.round >= 10) tips.push({ text: 'Only a few towers by this point. Build more as cash allows; cover the track from the start to the finish.' });

  // 6. Damage type mix
  const kinds = new Set(dmgTowers.map((x) => x.s.dmgType));
  if (dmgTowers.length >= 5 && kinds.size === 1) tips.push({ text: `All your damage was ${[...kinds][0]}. Mix at least two damage types; some balloons shrug off one kind completely.` });

  // 7. Heroes and abilities
  const hero = tw.find((x) => isHero(x.def.id));
  if (!hero && g.round >= 6) tips.push({ text: 'You did not field a hero. Heroes level up as they fight and bring two free abilities.' });
  if (g.abilityUses === 0 && tw.some((x) => x.s.ability || x.ab2)) tips.push({ text: 'You never used a tower ability. They are free and recharge; fire them when a big wave is on screen.' });
  if (g.round >= 10 && g.abCd.freeze >= 40 && g.abCd.cash >= 60) tips.push({ text: 'The Freeze and Supply Drop buttons were never used. Both are free: save Freeze for the toughest round.' });

  // 8. Early game / first leak
  if (g.firstLeakRound && g.firstLeakRound <= 4) tips.push({ text: `Leaks started on round ${g.firstLeakRound}. A stronger opening matters most: two or three towers near the first corner before round 1.` });
  if (g.stats_early > 0 && g.over === 'lose') tips.push({ text: `You called ${g.stats_early} rounds early. The bonus cash is great when you are strong, but skip it when leaks start.` });

  const headline = g.over === 'win' ? 'How to push higher' : g.round < g.total * 0.35 ? 'An early stumble. Here is what to change' : g.round < g.total * 0.75 ? 'You got a good way in. Here is what to tighten' : 'So close! Small fixes will get you there';
  if (!tips.length) tips.push({ text: 'Nothing stands out as a clear mistake. Try a different tower mix, or upgrade your strongest towers further.' });
  return { headline, tips: tips.slice(0, 5) };
}
