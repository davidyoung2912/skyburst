import type { Game, Balloon, Tower } from './engine';
import { H, pathPos, W } from './maps';
import { BALLOONS } from './balloons';
import { STRIKES } from './ordnance';
import { HERO_LIST, isHero } from './heroes';
import { ACTIVE_BY, PASSIVE_BY, activeLimit } from './goals';
import { canUpgrade, computeStats, TOWER_LIST, TOWERS, upAt } from './towers';
import { DmgType, Stats, TowerDef } from './types';

export interface Hint {
  kind: 'upgrade' | 'new' | 'save' | 'none' | 'buyStrike' | 'strike' | 'ability' | 'free';
  title: string;
  threats: string[];
  why: string[];
  cost: number;
  towerUid?: number; defId?: string; path?: number;
  x?: number; y?: number;
  missing?: number;
  strikeId?: string; abilityUid?: number; slot?: number; freeId?: 'freeze' | 'cash';
  /** true when judged from the upcoming round rather than balloons on screen */
  preview?: boolean;
}

type Pt = { x: number; y: number; w: number };

/** Power proxy: roughly "damage per second" of a tower's stats. */
function power(s: Stats): number {
  const hits = Math.max(1, s.count) / Math.max(0.05, s.rate);
  let p = (s.dmg > 0 ? s.dmg : 0) * hits;
  p += s.burnDps > 0 ? s.burnDps * Math.min(s.burnDur, 3) * 0.35 / Math.max(0.3, s.rate) : 0;
  p *= 1 + 0.12 * Math.min(s.pierce >= 900 ? 10 : s.pierce, 10);
  p *= 1 + s.splash / 90;
  p *= 1 + s.chain * 0.12;
  p *= 1 + s.crit * Math.max(0, s.critMul - 1);
  p *= 1 + (s.orbit > 0 ? 0.35 : 0) + s.drones * 0.3 + (s.extraRadial > 0 ? 0.25 : 0);
  if (s.slow < 1 || s.stun > 0 || s.auraSlow < 1) p = Math.max(p, 0.5) * 1.2;
  if (s.dmg <= 0 && p < 0.3) p = 0.3;
  return p;
}

const BUFFS = (s: Stats) => s.buffRate > 0 || s.buffDmg > 0 || s.buffPierce > 0 || s.buffRange > 0 || s.grantCamo || s.grantLead || s.discount > 0;

export function computeHint(g: Game, force = false): Hint {
  const real = g.balloons.filter((b) => !b.dead && !b.def.ghostFx && b.x > -10 && b.y > -10 && b.x < W + 10 && b.y < H + 10);
  // between rounds there is nothing on screen, so judge by the round that is about to start
  let live: Balloon[] = real, preview = false;
  if (!real.length && !g.roundActive) {
    const plan = g.schedule?.[g.round];
    if (plan) {
      const synth: Balloon[] = [];
      for (const grp of plan.groups) {
        const def = BALLOONS[grp.type]; if (!def || def.ghostFx) continue;
        for (let i = 0; i < Math.min(grp.count, 120); i++) synth.push({ def, camo: !!grp.camo, shield: 0, dist: 0, lane: 0, x: 0, y: 0, dead: false } as unknown as Balloon);
      }
      if (synth.length) { live = synth; preview = true; }
    }
  }
  if (!live.length && !force) {
    return { kind: 'none', title: 'No balloons on the map', threats: [], why: ['Start the round, then tap Hint again. I judge what is on screen right now, not what is coming next.'], cost: 0 };
  }
  const imm: Record<DmgType, number> = { sharp: 0, explosive: 0, freeze: 0, magic: 0, energy: 0, normal: 0 };
  let camoN = 0, blimpN = 0, blimpRbe = 0, ceramicN = 0, fastN = 0, rbe = 0, shieldN = 0, front = 0;
  for (const b of live) {
    rbe += b.def.rbe;
    if (b.camo) camoN++;
    if (b.def.blimp) { blimpN++; blimpRbe += b.def.rbe; }
    if (g.isCeramic(b)) ceramicN++;
    if (b.def.speed >= 1.8 && !b.def.blimp) fastN++;
    if (b.shield > 0 || b.def.armor) shieldN++;
    for (const t of b.def.immune) imm[t as DmgType]++;
    if (!preview) front = Math.max(front, g.progress(b));
  }
  const n = Math.max(1, live.length);
  const swarm = n >= 14;
  const threats: string[] = live.length ? [`${preview ? 'next round: ' : ''}${n} balloon${n === 1 ? '' : 's'}`] : [];
  if (camoN) threats.push(`${camoN} camo`);
  if (imm.sharp) threats.push(`${imm.sharp} sharp-proof`);
  if (imm.explosive) threats.push(`${imm.explosive} blast-proof`);
  if (imm.freeze) threats.push(`${imm.freeze} freeze-proof`);
  if (blimpN) threats.push(`${blimpN} blimp${blimpN === 1 ? '' : 's'}`);
  if (ceramicN) threats.push(`${ceramicN} hard-shelled`);
  if (fastN) threats.push(`${fastN} fast`);
  for (const e of g.evActive) threats.push(e.def.name);

  // ── the round's chosen goals: honour the restriction, and steer toward the bonuses still in reach ──
  const rg = g.roundActive && !preview ? g.roundGoals : null;
  const lostNow = Math.max(0, g.roundStartLives - g.lives);
  const restrict = rg ? g.restrict : '';
  const gl = {
    flawless: !!rg?.passives.includes('flawless') && lostNow === 0,
    tight: !!rg?.passives.includes('tight') && lostNow < 3,
    hold: !!rg?.passives.includes('hold') && g.gMaxProg < 0.6,
    invest: !!rg?.passives.includes('invest') && g.gUpSpend < 150 && restrict !== 'noUp',
    ability: !!rg?.passives.includes('ability') && g.abilityUses <= g.gAbBase && restrict !== 'noAb',
    careful: !!rg?.active && (restrict === 'double' || restrict === 'fast') && lostNow < activeLimit(g.roundStartLives),
  };
  const protect = gl.flawless || gl.tight || gl.hold || gl.careful;
  const dangerProg = Math.max(0.4, (gl.hold ? 0.45 : gl.flawless ? 0.55 : gl.tight || gl.careful ? 0.65 : 0.75) - (restrict === 'fast' ? 0.05 : 0));
  if (rg) {
    if (restrict) threats.push(`goal: ${ACTIVE_BY[restrict].name}`);
    for (const id of rg.passives) if ((gl as Record<string, boolean>)[id]) threats.push(`goal: ${PASSIVE_BY[id].name}`);
  }
  const restrictNote = restrict === 'noUp' ? 'Round goal “No Upgrades”: upgrades are locked until the round ends.' : restrict === 'noPlace' ? 'Round goal “No New Towers”: nothing can be placed until the round ends.' : restrict === 'noAb' ? 'Round goal “Hands Off”: no abilities this round.' : '';

  // ── threat points: where balloons are now and the track just ahead of them ──
  const pts: Pt[] = [];
  const tmp = new Float32Array(3);
  const sorted = [...live].sort((a, b) => b.def.rbe - a.def.rbe).slice(0, 36);
  if (!live.length || preview) {   // between rounds: judge by the track itself
    g.map.paths.forEach((P) => { if (P.mode === 'shortcut') return; for (let d = 0; d < P.len; d += 70) { pathPos(P.pts, d, tmp); pts.push({ x: tmp[0], y: tmp[1], w: 1 }); } });
  }
  if (!preview) for (const b of sorted) {
    const P = g.map.paths[b.lane];
    const w = 1 + Math.min(4, b.def.rbe / 40);
    for (let k = 0; k < 5; k++) {
      pathPos(P.pts, Math.min(P.len - 2, b.dist + k * 70), tmp);
      pts.push({ x: tmp[0], y: tmp[1], w: w * (1 - k * 0.12) });
    }
  }
  const wTotal = pts.reduce((a, p) => a + p.w, 0) || 1;
  const expo = (x: number, y: number, r: number) => {
    if (r >= 5000) return 0.7;
    let s = 0; const r2 = r * r;
    for (const p of pts) { const dx = p.x - x, dy = p.y - y; if (dx * dx + dy * dy <= r2) s += p.w; }
    return s / wTotal;
  };
  // how much firepower already covers each threat point, so new towers go where the defence is thin
  const meanP0 = g.towers.length ? g.towers.reduce((a, t) => a + power(t.s), 0) / g.towers.length : 1;
  const cover = pts.map((p) => { let c = 0; for (const t of g.towers) { if (t.s.range >= 5000 || Math.hypot(t.x - p.x, t.y - p.y) <= t.e.range) c += power(t.s); } return c / Math.max(0.5, meanP0); });
  const expoGap = (x: number, y: number, r: number) => {
    if (r >= 5000) return 0.7;
    let s = 0; const r2 = r * r;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], dx = p.x - x, dy = p.y - y; if (dx * dx + dy * dy <= r2) s += p.w / (1 + 0.6 * cover[i]); }
    return s / wTotal;
  };
  // camo balloons nobody can see yet
  const camoSeen = (b: Balloon) => preview ? g.towers.some((t) => t.eCamo && t.stunT <= 0) : g.towers.some((t) => t.eCamo && t.stunT <= 0 && Math.hypot(t.x - b.x, t.y - b.y) <= t.e.range);
  const camoOpen = live.filter((b) => b.camo && !camoSeen(b)).length;
  const immShare = (type: DmgType) => imm[type] / n;

  const cash = g.cash;
  type Cand = { score: number; hint: Hint };
  let bestAfford: Cand | null = null, bestAny: Cand | null = null;
  const consider = (c: Cand, cost: number) => {
    if (cost <= cash && (!bestAfford || c.score > bestAfford.score)) bestAfford = c;
    if (!bestAny || c.score > bestAny.score) bestAny = c;
  };
  const meanP = g.towers.length ? g.towers.reduce((a, t) => a + power(t.s), 0) / g.towers.length : 1;
  const camoUrgency = 1 + 2 * camoOpen / n;
  const sizeRef = TOWERS['needle'] ?? TOWER_LIST[0];

  // how much trouble the player is in on lives, and which towers have abilities that a Relay could speed up
  const startLives = g.lives + g.lostLives;
  const pressure = Math.min(1.8, (g.lostLives / Math.max(20, startLives)) * 4 + (g.lives <= 40 ? 0.6 : 0) + (protect ? 0.4 : 0));
  const hasAb = (t: { s: Stats; ab2: string }) => (!!t.s.ability && t.s.ability !== 'relocate') || !!t.ab2;
  const owns = (id: string) => g.towers.some((t) => t.def.id === id);

  // ── upgrades for towers you own ──
  if (!g.mods.noUpgrades) for (const t of g.towers) {
    if (t.stunT > 0) continue;
    const before = t.s, pb = power(before);
    for (let pi = 0; pi < 3; pi++) {
      if (!g.canBuy(t, pi)) continue;
      const cost = g.upgradeCost(t, pi);
      const tiers = t.tiers.slice(); tiers[pi]++;
      const after = computeStats(t.def, tiers);
      const up = upAt(t.def, pi, t.tiers[pi]);
      const why: string[] = [];
      const eb = expo(t.x, t.y, t.e.range * (before.range < 5000 ? 1 : 1));
      const rangeMul = before.range < 5000 && after.range > before.range ? after.range / before.range : 1;
      const ea = expo(t.x, t.y, t.e.range * rangeMul);
      let value = Math.max(0, power(after) * ea - pb * eb);
      const base = Math.max(pb, meanP, 0.5) * Math.max(ea, 0.3);
      if (rangeMul > 1.05 && ea > eb + 0.03) why.push(`longer reach covers ${Math.round((ea - eb) * 100)}% more of where the balloons are heading`);
      if (after.rate < before.rate * 0.9) why.push('fires noticeably faster');
      if (after.dmg > before.dmg) why.push('hits harder');
      if (after.pierce > before.pierce && swarm) why.push(`pops more balloons per shot (${n} on screen)`);
      if (after.camo && !t.eCamo && camoOpen > 0) { value += base * (1.2 + camoOpen * 0.15) * camoUrgency; why.unshift(`lets it see camo balloons — ${camoOpen} are slipping past unseen`); }
      if (imm[before.dmgType] > 0 && after.dmgType !== before.dmgType && imm[after.dmgType] < imm[before.dmgType]) { value += base * (0.8 + immShare(before.dmgType) * 2); why.unshift(`switches to damage that ${imm[before.dmgType]} balloon${imm[before.dmgType] === 1 ? '' : 's'} can no longer shrug off`); }
      if (blimpN && after.blimpMul > before.blimpMul * 1.1) { value += base * 0.8 * Math.min(1.5, 0.4 + blimpRbe / Math.max(1, rbe) * 2); why.unshift(`far more damage to the ${blimpN} blimp${blimpN === 1 ? '' : 's'} on the map`); }
      if (ceramicN && after.ceramicBonus > before.ceramicBonus) { value += base * 0.12 * Math.min(8, ceramicN) * (after.ceramicBonus - before.ceramicBonus); why.unshift(`cracks hard-shelled balloons (${ceramicN} present)`); }
      if (fastN && (after.slow < before.slow || after.stun > before.stun || after.auraSlow < before.auraSlow)) { value += base * 0.5; why.push(`slows the ${fastN} fast balloon${fastN === 1 ? '' : 's'}`); }
      if (swarm && (after.splash > before.splash || after.chain > before.chain)) { value += base * 0.35; why.push('splash/chain damage suits a crowd this size'); }
      if (after.burnDps > before.burnDps && (shieldN || ceramicN)) { value += base * 0.25; why.push('burning damage ignores armour'); }
      if (!g.mods.noIncome && (after.income > before.income || after.bank > before.bank || after.crop > before.crop) && rbe < 150) { value += base * 0.6; why.push('the screen is quiet — a good moment to invest in income'); }
      if (BUFFS(after) && !BUFFS(before)) { const near = g.towers.filter((o) => o !== t && Math.hypot(o.x - t.x, o.y - t.y) < after.range).length; if (near) { value += base * 0.2 * near; why.push(`boosts the ${near} tower${near === 1 ? '' : 's'} beside it`); } }
      if (after.haste > before.haste) { const k = g.towers.filter((o) => o !== t && hasAb(o) && Math.hypot(o.x - t.x, o.y - t.y) < after.range).length; if (k && restrict !== 'noAb') { value += base * 0.35 * k; why.push(`abilities on ${k} nearby tower${k === 1 ? '' : 's'} recharge faster`); } }
      if (after.heal > before.heal || after.healEvery < before.healEvery || after.leakCut > before.leakCut) { value += base * (0.15 + pressure * 1.1); why.unshift(pressure > 0.6 ? 'you are losing lives, so more healing and softer leaks matter now' : 'more lives back over time'); }
      if (after.scrapPay > before.scrapPay || after.refund > before.refund) { value += base * 0.1; }
      if (value <= 0) value = base * 0.1;
      if (!why.length) why.push('a solid all-round power boost for a tower that is in the fight');
      let score = value / Math.pow(Math.max(cost, 30), 0.55);
      if (gl.invest) { score *= 1.35; why.push(`counts toward your Reinvestor goal ($${Math.max(0, 150 - g.gUpSpend)} of upgrades to go)`); }
      if (g.towers.length > 1 && pb > meanP * 4) score *= 0.8;   // spread upgrades once one tower is far ahead of the rest
      consider({ score, hint: {
        kind: 'upgrade', title: `Upgrade ${t.def.name}: ${up!.name}`, threats, why: why.slice(0, 3), cost,
        towerUid: t.uid, path: pi, x: t.x, y: t.y, defId: t.def.id,
      } }, cost);
    }
  }

  // ── new towers ──
  // valid spots once (using a mid-sized tower), then per-range exposure ranking
  const spots: [number, number][] = [];
  for (let gx = 15; gx < W; gx += 30) for (let gy = 15; gy < H; gy += 30) if (g.canPlace(sizeRef, gx, gy)) spots.push([gx, gy]);
  const g2 = g.map.gadgets;
  const padSpots: [number, number][] = g2.pads.length ? g2.pads.filter((p) => !g.towers.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < 12)).map((p) => [p.x, p.y] as [number, number]) : [];
  const useSpots = padSpots.length ? padSpots : spots;
  const rangeCache = new Map<number, { x: number; y: number; e: number }[]>();
  const topSpots = (r: number) => {
    const key = r >= 5000 ? 5000 : Math.round(r / 10) * 10;
    let v = rangeCache.get(key);
    if (!v) {
      v = useSpots.map(([x, y]) => ({ x, y, e: expoGap(x, y, key) })).sort((a, b) => b.e - a.e).slice(0, 14);
      rangeCache.set(key, v);
    }
    return v;
  };
  for (const def of [...TOWER_LIST, ...HERO_LIST] as TowerDef[]) {
    if (g.towerBlock(def)) continue;
    const cost = g.towerCost(def);
    const s = computeStats(def, [0, 0, 0]);
    const why: string[] = [];
    let pos: { x: number; y: number; e: number } | undefined;
    let value = 0;
    const SUP = ['relay', 'lifeline', 'decoy', 'forecaster', 'yard', 'skycrane'];
    if (SUP.includes(def.id)) {
      if (g.towers.length < 3 || g.round < 3 || owns(def.id) || (def.id === 'lifeline' && g.lostLives === 0 && !protect)) continue;
      const safe = () => { let b: [number, number] | null = null, bv = 1e9, k = 0; for (const sp of useSpots) { if (k++ % 3) continue; if (!g.canPlace(def, sp[0], sp[1])) continue; const v = expo(sp[0], sp[1], 120); if (v < bv) { bv = v; b = sp; } } return b; };
      const near = (x: number, y: number, r: number) => g.towers.filter((t) => Math.hypot(t.x - x, t.y - y) < r);
      let at: [number, number] | null = null;
      if (def.id === 'relay') {
        if (restrict === 'noAb') continue;
        let bk = 0;
        for (const sp of useSpots) { const k = near(sp[0], sp[1], s.range).filter(hasAb).length; if (k > bk && g.canPlace(def, sp[0], sp[1])) { bk = k; at = [sp[0], sp[1]]; } }
        if (!at) continue;
        value = meanP * (0.5 + 0.5 * bk) + (gl.ability ? meanP * 0.5 : 0);
        why.push(`${bk} of your towers have abilities, and this recharges them ${Math.round(s.haste * 100)}% faster`);
        if (owns('skycrane')) { value *= 1.2; why.push('pairs with your Skycrane: a tower you move inside its range lands with fresh hands (five seconds of haste)'); }
      } else if (def.id === 'lifeline') {
        at = safe(); if (!at) continue;
        value = Math.max(meanP, 1) * (0.3 + pressure * 1.1);
        why.push(g.lostLives ? `you have lost ${g.lostLives} lives so far; this gives them back and softens leaks` : 'protects your lives for the goal you chose');
        if (owns('yard')) { value *= 1.15; why.push('your Salvage Yard makes it pay out a round sooner'); }
      } else if (def.id === 'decoy') {
        let bv = 0;
        for (const c of topSpots(s.range)) { const k = near(c.x, c.y, s.range * 1.3).length; const v = c.e * k; if (v > bv && g.canPlace(def, c.x, c.y)) { bv = v; at = [c.x, c.y]; } }
        if (!at) continue;
        value = meanP * Math.min(3, bv) * (0.35 + Math.min(0.5, (blimpN + shieldN) / 6));
        why.push('makes the towers around it shoot the balloons you want hit first');
      } else if (def.id === 'forecaster') {
        if (g.round >= g.total - 2 || g.towers.length < 4) continue;
        at = safe(); if (!at) continue;
        value = meanP * 0.45;
        why.push('shows the next two rounds so you can plan builds ahead');
      } else if (def.id === 'yard') {
        if (g.towers.length < 6) continue;
        at = safe(); if (!at) continue;
        value = meanP * 0.3 * Math.min(1.6, g.towers.length / 6);
        why.push('cheaper upgrades nearby, and selling towers gets more back');
        if (owns('lifeline')) { value *= 1.2; why.push('makes your Lifeline Net pay out a round sooner'); }
      } else {
        if (restrict === 'noAb') continue;
        const weak = g.towers.filter((t) => !hasAb(t) && expo(t.x, t.y, t.e.range) < 0.08);
        if (weak.length < 1) continue;
        at = safe(); if (!at) continue;
        value = meanP * (0.5 + 0.5 * Math.min(3, weak.length));
        why.push(`${weak.length} tower${weak.length === 1 ? ' covers' : 's cover'} almost none of the track; this moves ${weak.length === 1 ? 'it' : 'them'} to better ground`);
        if (owns('relay')) { value *= 1.25; why.push('you own a Cooldown Relay: set a tower down inside its range and it gets fresh hands (five seconds of haste)'); }
        else why.push('tip: a Cooldown Relay next to where you land towers gives each move a five second haste bonus');
      }
      pos = { x: at![0], y: at![1], e: 0 };
    } else if (BUFFS(s) && s.dmg <= 0) {
      let best = -1;
      for (const sp of useSpots) {
        let v = 0;
        for (const t of g.towers) if (Math.hypot(t.x - sp[0], t.y - sp[1]) < s.range) v += power(t.s) * (0.25 + (s.grantCamo && camoOpen && !t.eCamo ? 0.5 : 0));
        if (v > best && g.canPlace(def, sp[0], sp[1])) { best = v; pos = { x: sp[0], y: sp[1], e: 0 }; }
      }
      value = Math.max(0, best);
      if (value > 0) why.push('supports the towers clustered around it');
      if (s.grantCamo && camoOpen) why.unshift(`gives nearby towers camo sight for the ${camoOpen} hidden balloon${camoOpen === 1 ? '' : 's'}`);
    } else if (s.income > 0 || s.crop > 0) {
      for (const sp of useSpots) if (g.canPlace(def, sp[0], sp[1])) { pos = { x: sp[0], y: sp[1], e: 0 }; break; }
      const calm = rbe < 150 && g.towers.length >= 2 && restrict !== 'lean';   // never open with income: defence first
      value = calm ? 3 : 0.3;
      if (calm) why.push(preview ? 'an easy round is coming, so income compounds' : 'the screen is quiet, so income compounds');
    } else {
      for (const c of topSpots(s.range)) if (g.canPlace(def, c.x, c.y)) { pos = c; break; }
      if (!pos) continue;
      value = power(s) * pos.e;
      const base = Math.max(power(s), 0.5) * Math.max(pos.e, 0.15);
      if (pos.e > 0.2) why.push(g.towers.length ? `fills a thin spot: it reaches ${Math.round(pos.e * 100)}% of the threat that is not already well covered` : `this spot reaches ${Math.round(pos.e * 100)}% of the balloons and the track just ahead of them`);
      if (s.camo && camoOpen > 0) { value += Math.max(base, meanP * 0.6) * (1.2 + camoOpen * 0.15) * camoUrgency; why.unshift(`sees camo — ${camoOpen} balloon${camoOpen === 1 ? ' is' : 's are'} currently untouchable`); }
      if (imm[s.dmgType] > 0) { value *= Math.max(0.2, 1 - immShare(s.dmgType) * 0.9); }
      else if (n > 4 && (Object.keys(imm) as DmgType[]).some((k) => imm[k] / n > 0.25)) { value += base * 0.4; why.unshift(`its ${s.dmgType === 'normal' ? 'plain' : s.dmgType} damage works on the immune balloons`); }
      if (blimpN && s.blimpMul > 1.2) { value += base * 0.6; why.push(`strong against blimps (${blimpN} present)`); }
      if (swarm && (s.splash > 0 || s.pierce >= 4 || s.chain > 0)) { value += base * 0.35; why.push('hits several balloons at once for a crowd this size'); }
      if (fastN && (s.slow < 1 || s.stun > 0)) { value += base * 0.45; why.push('slows the fast balloons'); }
    }
    if (!pos || value <= 0) continue;
    if (!why.length) why.push('fills a gap in your defence');
    const hero = isHero(def.id);
    if (hero) why.push('your hero levels up as it fights and brings two free abilities');
    const score = value / Math.pow(Math.max(cost, 30), 0.55) * (hero ? 1.35 : 0.9);   // a slight lean toward upgrading what you own; heroes level up
    consider({ score, hint: { kind: 'new', title: hero ? `Field your hero, ${def.name}` : `Add a ${def.name}`, threats, why: why.slice(0, 3), cost, defId: def.id, x: pos.x, y: pos.y } }, cost);
  }

  // ── strikes you could buy ──
  const totalP = g.towers.reduce((a, t) => a + power(t.s), 0) || 1;
  const fitOf = (id: string): number => {
    const crowd = Math.min(1.5, n / 18);
    switch (id) {
      case 'cluster': case 'carpet': case 'sunbeam': return swarm ? 0.9 + crowd * 0.5 : 0.3;
      case 'napalm': return (swarm ? 0.7 : 0.3) + (shieldN || ceramicN ? 0.4 : 0);
      case 'cryo': case 'stasis': case 'rewind': return 0.35 + Math.min(1, fastN / 5) + (blimpN ? 0.3 : 0);
      case 'shove': return 0.35 + Math.min(0.8, fastN / 6) + (swarm ? 0.3 : 0);
      case 'thunder': return 0.4 + (blimpN ? 1.2 : 0) + Math.min(0.8, ceramicN / 8);
      case 'emp': return 0.2 + Math.min(1.6, (camoOpen + shieldN) * 0.2);
      case 'singularity': return swarm ? 1.1 : 0.3;
      case 'pinata': return 0.4 + (g.cash < 200 ? 0.4 : 0) + crowd * 0.3;
      case 'nuke': return blimpN >= 2 || n > 45 ? 1.4 : 0;
      case 'whiteout': case 'meteors': return n > 35 ? 1.1 : 0;
      default: return 0.2;
    }
  };
  if (g.round >= 3 || live.length > 10) for (const d of STRIKES) {
    if ((g.strikeStock[d.id] ?? 0) >= 1) continue;
    const fit = fitOf(d.id); if (fit < 0.9) continue;
    const cost = g.strikeCost(d.id);
    const value = Math.max(0.8, totalP * 0.1) * fit;
    const why: string[] = [d.tag === 'Whole map' ? 'a one-shot answer to a map full of balloons' : `a stockpiled ${d.tag.toLowerCase()} answer for emergencies`];
    if (fit >= 1.2) why.unshift(blimpN && ['thunder', 'nuke'].includes(d.id) ? `heavy damage for the ${blimpN} blimp${blimpN === 1 ? '' : 's'} in play` : swarm ? `${n} balloons is a crowd worth a strike` : 'suits the balloons in play');
    consider({ score: value / Math.pow(Math.max(cost, 30), 0.55) * 0.8, hint: { kind: 'buyStrike', title: `Buy a ${d.name}`, threats, why: why.slice(0, 3), cost, strikeId: d.id } }, cost);
  }

  // ── things you can do right now for free: strikes in stock, ability buttons, supply drop ──
  const nowAction = (): Hint | null => {
    if (g.over) return null;
    const mk = (h: Omit<Hint, 'threats' | 'cost'> & { cost?: number }): Hint => ({ threats, cost: 0, preview, ...h } as Hint);
    const rl = g.roundActive && !preview ? real : [];
    let urgent = 0, blimpFront = false;
    for (const b of rl) { const p = g.progress(b); if (p > dangerProg) urgent += b.def.rbe; if (b.def.blimp && p > 0.6) blimpFront = true; }
    const danger = urgent >= (protect ? 1 : 15) || blimpFront || (g.lives <= 40 && urgent > 0);
    // 1. a strike you hold, aimed where the most balloon value sits
    if (rl.length) for (const d of STRIKES) {
      if ((g.strikeStock[d.id] ?? 0) <= 0) continue;
      let bx = W / 2, by = H / 2, cover = 0, hits = 0;
      if (d.mode === 'screen') { for (const b of rl) { cover += b.def.rbe; hits++; } }
      else {
        const R = d.mode === 'area' ? d.r * (1 + ((g.strikeTier[d.id] ?? 0) >= 1 ? 0.2 : 0)) : d.r * 1.2;
        for (const c of [...rl].sort((a, b) => b.def.rbe - a.def.rbe).slice(0, 40)) {
          let v = 0, k = 0;
          for (const b of rl) {
            const hit = d.mode === 'area' ? Math.hypot(b.x - c.x, b.y - c.y) <= R : d.mode === 'sweepH' ? Math.abs(b.y - c.y) <= R : Math.abs(b.x - c.x) <= R;
            if (hit) { v += b.def.rbe * (1 + g.progress(b)); k++; }
          }
          if (v > cover) { cover = v; hits = k; bx = c.x; by = c.y; }
        }
      }
      const ctl = ['cryo', 'stasis', 'rewind', 'shove', 'whiteout'].includes(d.id);
      const ok = ctl ? danger && hits >= 2 : d.id === 'emp' ? hits >= 3 && (camoN + shieldN) > 0 : d.mode === 'screen' ? danger && n >= 25 : (danger && hits >= (protect ? 1 : 3)) || cover >= 40 || (blimpN > 0 && ['thunder'].includes(d.id) && hits >= 1);
      if (ok) return mk({ kind: 'strike', title: `Fire ${d.name}${d.mode === 'screen' ? '' : ' here'}`, why: [d.mode === 'screen' ? `${hits} balloons are on the map and ${danger ? 'some are near the exit' : 'it hits them all'}` : `${hits} balloons are caught in the ${d.mode === 'area' ? 'blast' : 'sweep'}`, danger ? 'they are close to leaking, so now is the moment' : 'a big enough cluster to be worth the one-shot'], strikeId: d.id, x: bx, y: by });
    }
    // 2. tower / hero abilities that are ready
    for (const t of g.towers) for (const slot of [1, 2] as const) {
      const id = slot === 2 ? t.ab2 : t.s.ability; const cd = slot === 2 ? t.ab2Cd : t.abilityCd;
      if (!id || id === 'relocate' || id === 'advance' || cd > 0 || !g.roundActive || preview || (g.restrict === 'noAb')) continue;
      const eco = id === 'goldrush';
      if (eco || danger || n >= 12 || (blimpN && id !== 'goldrush')) return mk({ kind: 'ability', title: `Use ${t.def.name}'s ${ABILITY_LABEL[id] ?? id}`, why: [eco ? 'free cash, and it recharges on its own' : danger ? 'balloons are close to the exit' : `${n} balloons on screen, so it pays off`], abilityUid: t.uid, slot, x: t.x, y: t.y });
    }
    // 2b. a ready ability that earns the “Hands On” bonus, even when nothing is urgent
    if (gl.ability) {
      for (const t of g.towers) for (const slot of [1, 2] as const) {
        const id = slot === 2 ? t.ab2 : t.s.ability; const cd = slot === 2 ? t.ab2Cd : t.abilityCd;
        if (id && id !== 'relocate' && cd <= 0) return mk({ kind: 'ability', title: `Use ${t.def.name}'s ${ABILITY_LABEL[id] ?? id}`, why: ['counts toward your Hands On goal, and it recharges on its own'], abilityUid: t.uid, slot, x: t.x, y: t.y });
      }
      if ((g.abCd.freeze ?? 0) <= 0) return mk({ kind: 'free', freeId: 'freeze', title: 'Use Cryo Pulse', why: ['counts toward your Hands On goal, and it slows every balloon'] });
    }
    // 3. the Cryo Pulse button
    if ((g.abCd.freeze ?? 0) <= 0 && g.roundActive && !preview && g.restrict !== 'noAb' && (danger || (fastN >= 3 && n >= 8))) return mk({ kind: 'free', freeId: 'freeze', title: 'Use Cryo Pulse', why: [danger ? 'balloons are close to the exit and it slows every one of them' : `${fastN} fast balloons are on screen, so slow them all`] });
    // 4. the Supply Drop button is free money whenever it is ready
    if ((g.abCd.cash ?? 0) <= 0 && g.restrict !== 'noAb') {
      const amt = Math.round((40 + g.round * 6) * (g.mods.cashMul ?? 1));
      const need = (bestAny as Cand | null)?.hint.cost ?? 0;
      return mk({ kind: 'free', freeId: 'cash', title: `Use Supply Drop (+$${amt})`, why: [need > g.cash && need - g.cash <= amt ? 'it covers what you are short for the next purchase' : 'free cash, and it recharges on its own'] });
    }
    return null;
  };
  const urgentNow = nowAction();
  if (urgentNow) return urgentNow;

  const aff = bestAfford as Cand | null, any = bestAny as Cand | null;
  const note = (h: Hint): Hint => (restrictNote ? { ...h, why: [restrictNote, ...h.why].slice(0, 3) } : h);
  if (aff) {
    const h = { ...aff.hint, preview };
    // a much better purchase that is nearly affordable: say so, but still offer what you can do now
    if (any && any !== aff && any.score > aff.score * 1.8 && any.hint.cost > cash) {
      const missing = any.hint.cost - cash;
      if (missing <= Math.max(80, any.hint.cost * 0.4)) h.why = [...h.why.slice(0, 2), `Or hold off: ${any.hint.title} is about ${Math.min(9, Math.round(any.score / aff.score))}× better value, and you are only $${missing.toLocaleString()} short.`];
    }
    return note(h);
  }
  if (any) {
    const h = any.hint, missing = Math.max(0, h.cost - cash);
    return note({ ...h, preview, kind: 'save', title: `Save up for: ${h.title}`, missing, why: [`You are $${missing.toLocaleString()} short of this (it costs $${h.cost.toLocaleString()}).`, ...h.why].slice(0, 3) });
  }
  return { kind: 'none', title: restrictNote ? 'Nothing to buy under this goal' : 'Nothing stands out', threats, why: [restrictNote || 'Your defences look well matched to what is on the map.'], cost: 0 };
}
const ABILITY_LABEL: Record<string, string> = { relocate: 'Relocate', barrage: 'Barrage', meteor: 'Meteor', blizzard: 'Blizzard', overcharge: 'Overcharge', goldrush: 'Gold Rush', advance: 'Advance', annihilate: 'Annihilate', timestop: 'Time Stop', stormcall: 'Storm Call', minefield: 'Minefield', hurricane: 'Hurricane' };
(window as any).__computeHint = computeHint;
