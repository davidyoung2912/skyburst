# Skyburst: Map-Style Identity & BTD6-Aligned Balance Plan

| | |
|---|---|
| **Status** | Draft for review. **No game code has been changed.** |
| **Inputs** | `docs/btd6_gameplay_balance_report.md` (esp. §7, §8.1, §8.3, §9), `docs/btd6_tower_xp_guide.md`, and a read of the current code and data |
| **Related** | `docs/balance-test-plan.md` and `tools/balance/` (the headless harness this plan relies on for validation) |
| **Goal** | Make the 10 map styles feel like 10 different games: different balloons, different best towers, different map problems. Move the economy, pacing and progression closer to what makes BTD6 Medium feel fair. |

---

## 0. Summary

Eight requests came in. This is how each one lands, with the biggest finding behind it.

| # | Request | Plan | Key finding |
|---|---|---|---|
| 1 | Each style focuses on a different balloon subset | **Style profiles** (§4): data-driven curricula that replace the one global unlock list | Today every map, in every style, draws from the same list of 50 balloon types in the same order. The style (theme) never reaches the wave generator. |
| 2 | Adjust the 12 starters per style | **8 core + 4 style slots** (§5) | The 12 starters are one fixed list in `src/ui/meta.ts`. |
| 3 | Pre-map balloon summary and counter review | **Map briefing screen**, built from the real generated schedule (§7) | The post-round coach already exists (`src/ui/coach.ts`). The briefing is its "before" counterpart. |
| 4 | Unlock pacing, then "pick 2 of 3" drafts | **4 in-run drafts at 20/40/60/80% of the run**, each offering 1 answer, 1 complement and 1 wildcard (§6) | Roster unlocks today are account-wide ("+2 per map cleared"), fixed-order and blind to what the map needs. |
| 5 | Slower balloon intros (BTD6 §7) | **Teach, test, combine** rhythm, ≤1 new type per round, breather rounds (§4.3) | Today: 50 types in 31 rounds on a 40-round run (BTD6 Medium has about 12 in 60), and a hard rule that every round must be ≥1.04× the last. |
| 6 | Combo is too generous | **Combo payout rework + new settings, default Off from Medium up** (§3) | A combo "tenth pop" pays up to `$90 + 2×round`, against about $1.50 for a normal pop. |
| 7 | Pay on pop by RBE strength | **RBE-priced layers** with a small property premium, blimp discount and a late taper (§2, Appendix A) | Today every non-blimp layer pays a flat $1, so a 10-hit Ceramic shell pays the same as a Red. |
| 8 | Re-evaluate map difficulty, shorter maps, line of sight | **New tier targets, a line-of-sight (LoS) blocker system, ground effects, regenerated maps** (§8) | Expert maps are short but have 3–5 lanes that funnel to one super-spot (`bestShare` up to 0.95), and nothing ever blocks sight. |
| 9 | Tower-XP upgrade gate (the idea you liked) | **Per-tower XP unlocks upgrades permanently** (§9) | Skyburst already has 12 upgrades + 3 Legends per tower and the two-path rule, so the structure matches BTD6. |

Ordering, risks and the open decisions I need from you are in §11–§13.

---

## 1. What the code does today (the baseline we are changing)

Measured by running the real modules (`genSchedule`, `unlockRounds`, `getMap`), not guessed.

### 1.1 Structure
- **50 campaign maps = 10 themes × 5.** `theme = floor(idx/5)` (`maps.ts:496`). Tier is `tierOf(idx)` = Beginner (0–9), Intermediate (10–24), Advanced (25–39), Expert (40–49) (`mapscore.ts:58`). Tier boundaries line up with style boundaries, so **style order is already the difficulty ladder** (2 / 3 / 3 / 2 styles per tier).
- **Wave generation ignores the style.** `genWave(round, total, mapIdx, lanes, waveSet)` uses `mapIdx` only as a seed and a +0.6%/map budget bump. Every map picks from the same `UNLOCK` and `CUNNING_UNLOCK` lists (`waves.ts`).
- **12 starters** (`meta.ts`): `needle, cannon, frost, tack, glue, spikes, mine, drum, mortar, coil, beacon, longshot`. Unlock rate is **+2 towers per map cleared**, in a fixed list order. After about 27 clears all 65 towers are open.
- **Difficulty modes** (`maps.ts:28`): Easy 30 rounds, Medium 40, Hard 50, Expert 60. Pop pay and round bonus are multiplied by `compress = 60/total` (2.0, 1.5, 1.2, 1.0).

### 1.2 Balloon pacing, measured (Medium, 40 rounds)

| Run progress | Distinct types in the generated schedule (Skyburst now) | BTD6 Medium, same fraction of its 60 rounds |
|---|---|---|
| 25% (round 10) | 7 | 5 (round 15: Red to Pink) |
| 50% (round 20) | 20 | ~10 (round 30) |
| 75% (round 30) | 33 | ~12 (round 45) |
| 100% (round 40) | 43 (last new type at round 31) | ~12, then the BFB |

- At most 2 new types per round, and `addCunning` adds a random extra "cunning" type on **62% of rounds**. So the player is constantly handed new rules and never gets a round to learn one.
- `genSchedule` forces each round's RBE to be **≥1.04× the previous round**, and 10th-round mini-bosses come on a fixed rotation. That is the opposite of BTD6's alternating peaks and breathers (§7.3 and §9.3 of the BTD6 report).
- RBE steps are violent: round 19 → 20 in a 40-round run is **519 → 3,496 (6.7×)**, because the first Skyship (at 50% of the run) and a Storm Cloud arrive together. BTD6's first MOAB is at 67% of the run.
- Every run ends on the **Behemoth** (57,308 RBE), on every difficulty. BTD6 Medium ends on a BFB, a mid-tier blimp.

### 1.3 Economy, measured
- Every non-blimp layer pays **$1 × compress**. A Ceramic (10 hits, RBE 104) pays $1 for its shell plus its children. Blimps pay a flat `cash` (Skyship 25, Behemoth 500) on top of their children, so they pay **66% / 29% of RBE** (Skyship / Behemoth). Mini-bosses pay 43–48% of RBE.
- There is **no late-game pop-income taper**. BTD6 cuts pop pay to 50% at 83% of the Medium run, then 20%, 10%, and so on.
- `docs/balance-test-plan.md §1` already measured income outgrowing spend by about 4× on Medium by round 40.
- **Combo** (`engine.ts:1156–1159, 2035`): a streak continues while pops are ≤1.15 s apart. Every 10th pop pays `min(streak,30)×3 + round×2` (×`rewardMul`). At streak 40 on round 20 that is **$130 on top of ~$15 of normal pop pay for those 10 pops**. At streak ≥30 it also trims 6 s from every ability cooldown. Splash and chain towers keep a streak alive for most of a round.
- **Perfect Round** medal (`engine.ts:832`): no leaks and streak ≥20 gives a permanent +$5 per round per medal, up to +$60 per round.
- The wider "Moments" system (golden balloons, bounties, supply drops, chain, etc.) adds more cash on top: `110 + 14×round` for a golden balloon, for example.

### 1.4 Maps, measured (50 default maps)

| Tier | Track length (px) | Lanes | `bestShare` (one tower covers this share of track) | Open ground |
|---|---|---|---|---|
| Beginner | 2,870–3,410 | 1–2 | 0.18–0.43 | 62–68% |
| Intermediate | 2,000–3,100 | 1–4 | 0.22–0.64 | 51–70% |
| Advanced | 1,240–2,300 | 2–4 | 0.52–0.82 | 48–66% |
| Expert | 950–1,540 | 3–5 | 0.46–**0.95** | 53–66% |

- Expert maps are shorter, but their 3–5 lanes converge so that **one tower covers 80–95% of all track**. That makes them easier to defend than their length suggests.
- Open ground barely drops (62–68% on Beginner, 53–66% on Expert). Only the feature set (forks, hills, pads, fragile, etc.) and circular `obstacles` limit building. **Nothing blocks line of sight.** Obstacles only stop placement (`engine.ts:399`).
- The label **"Expert"** is used for both a map tier and a game difficulty (BTD6 §8.3 warns about this exact confusion).

### 1.5 What already exists that we can reuse
`Draft.tsx` (pick N of M UI), `intel.ts` (`vsBalloon`, `counterTowers`), `coach.ts` (post-run advice), `lockedCounterHint`, the mission "paused until the draft is done" flow in `GameScreen.tsx`, checkpoints and round saves (`roundsave.ts`), `canUpgrade` (two-path rule, one Legend), `Game.freeplay`, hero XP, the `tools/balance` headless bot harness, and `scripts/premaps.mjs` for regenerating maps.

---

## 2. Economy: pay by RBE strength (request 7)

### 2.1 Principle
Red = $1 (× the existing `compress`). Every other layer pays in proportion to its **strength**, so that popping a whole balloon tree pays about its RBE, with a small premium for properties that make it harder to deal with.

```
own-layer pay   =  hp × L × W          (hp counts as RBE for that layer)
tree value      =  own-layer pay + Σ tree value of children
L (premium)     =  1
                   + 0.08 per speed point above 2.5   (cap +0.25)
                   + 0.30 camo   + 0.20 regen   + 0.15 no-slow
                   + 0.10 per immunity class (sharp / explosive / freeze / magic / energy)
                   + 0.15 per armor point   + 0.30 shield   + 0.30 healer
                   + 0.25 "mechanic" (disruptors, thieves, chain, seekers, burrow, mimic...)
W (blimp weight) = 0.4 for blimp-class layers, 1.0 otherwise
```

- `L` lands every type between **1.00× and 1.23×** of RBE. The premium makes "annoying" types (Wraith, Pilferer, Phantom) pay a bit more than their raw HP, but never lets a property dominate.
- **Blimp weight 0.4** copies BTD6, where blimps pay well below RBE (MOAB: ~62%, BFB: ~24% at its taper). It also keeps boss rounds from becoming income spikes. The Behemoth pays $9,200 for its shell at 0.4; set its own-layer pay to 0 on the final round if you do not want a pointless windfall.
- **Gilded** keeps its flat $40 jackpot (it is a rare event, not a layer).
- Full per-type table: **Appendix A**.

### 2.2 The taper (BTD6 §3.2, §9.4)
Add a pop-income multiplier by run progress `p` (mapped from BTD6 Medium: round 50 of 60 = 83%):

| Progress `p` | Pop-pay multiplier | BTD6 equivalent |
|---|---|---|
| 0 – 0.83 | 100% | rounds 1–50 |
| 0.83 – 1.0 | 50% | rounds 51–60 |
| Freeplay, first 40% beyond the end | 20% | 61–85 |
| further | 10% → 5% → 2% | 86+ |

The round-end bonus (`100 + round`, ×compress) is **not** tapered, matching BTD6.

### 2.3 Why this is not just "multiply the money"
Switching to true RBE pay would raise total pop income by **1.4×** over a Medium run (1.86× without the blimp weight; round 40 alone is 1.69× even with it), concentrated in Ceramic / armor-heavy rounds and at the end. Two knobs keep it in range, both set by simulation and not by feel:
1. A global `cashPerRBE` calibration constant, tuned so that cumulative income through a Medium run matches today's *competent-bot* totals (or the balance-plan target).
2. The taper above, which removes the late-run windfall.

Separately, the **wave RBE curve is steeper than BTD6's.** `waveBudget` is `16 + 40p + 400p² + 4000p⁴ + 55000p⁸`. RBE-priced pay makes that curve an income curve too, so it must be re-fit when pay changes (Phase 1, §12). BTD6 Medium pays about 1.0× RBE until round 50, then falls sharply. The target is the same *shape*, not the same numbers.

### 2.4 Implementation notes
- Replace the hand-set `cash` field in `balloons.ts` with a derived `layerPay(id)` computed once at load (the existing `rbe()` already walks the tree the same way). Keep `cash` as an optional override for Gilded.
- The single pay line is `engine.ts:1117`; the taper and `cashPerRBE` multiply there.
- Put the premium weights in one table so they are tunable and shown in the Almanac ("Pays $X").
- Add a unit test: for every balloon, `treeValue / RBE` is in [1.00, 1.25] (blimp-class excepted) and monotone down a child chain.

---

## 3. Combo and bonus rework (request 6)

### 3.1 Why it is too strong
BTD6 has no combo or perfect-round economy (report §3.3). In Skyburst a single streak can pay roughly 9× the pop cash it covers, and it also refunds ability cooldowns. Because the streak window (1.15 s) is shorter than the gap between pops in any dense wave, it is "on" for most of a round.

### 3.2 New design
Keep the **combo meter** as feedback (it is fun and legible). Make the **payout** a rare, capped, optional reward.

| Setting value | Trigger | Pay | Cap per round | Cooldown refund | Perfect medal |
|---|---|---|---|---|---|
| **Off** | – | none | – | none | none |
| **Very rare** | 40 pops, each ≤0.8 s after the last | flat `$5 + 0.5×round` | 1, and ≤2% of that round's pop income | none | none |
| **Light** | 25 pops, ≤1.0 s | `$8 + 0.75×round` | 2, and ≤4% of round pop income | none | +$3 per medal, max $15 |
| **Classic** | today's rule | today's formula | none | −6 s at streak ≥30 | today's rule |

Defaults (setting `auto`, resolved when a map starts):

| Game difficulty | Default |
|---|---|
| Easy | Light |
| Medium | Very rare |
| Hard | Off |
| Expert | Off |

Challenges, Daily and Practice already run with Moments off, so they stay unchanged.

### 3.3 New settings (Settings → Moments tab, next to "Reward size")
1. **Combo bonus**: Auto / Off / Very rare / Light / Classic. "Auto" shows the value it resolves to for each difficulty.
2. **Combo meter display**: on/off (already exists as the `combo` moment toggle; move it here so the two are together).
3. **Combo ability refund**: on/off (only meaningful in Classic).
4. **Perfect Round medals**: Auto / Off / On.

### 3.4 Code touchpoints
`engine.ts` (`combo`, `comboReward`, `COMBO_PAY_CAP`, the `perfect` block at ~832), `momentsInfo.ts` (blurbs), `SettingsPanel.tsx`, `store.ts` (`Save` keys), `GameScreen.tsx` (~line 134 where `momOff` and `rewardMul` are set). Add `Game.comboMode` and a per-round `comboCashThisRound` for the cap.

### 3.5 Also audit the other cash sources
Not asked, but the same logic applies. Add per-source cash accounting to the harness in Phase 0 (`pop`, `roundBonus`, `combo`, `perfect`, `moments`, `events`, `income towers`). The target is that for Medium, **at least 85% of income comes from pops + round bonus + owned income towers**, with Moments as flavor and not a second economy.

---

## 4. Map styles as different games (requests 1 and 5)

### 4.1 Style profile (the new data model)
New file `src/game/styles.ts`:

```ts
interface StyleProfile {
  id: number;                 // theme 0..9
  name: string; tagline: string;
  signature: string[];        // 5–7 balloon types this style is about, in intro order
  cameo: { type: string; from: number }[];   // a few types borrowed from earlier styles, `from` = run-fraction
  props: { camo: number; regen: number; fortified: number };  // property rates 0..1
  miniBoss: string | null;    // replaces the 10th-round rotation
  finale: string[];           // final-round blimps, scaled to the tier (not always the Behemoth)
  answers: Record<string, string[]>;  // threat id -> ordered tower ids (curated; feeds drafts + briefing)
  slots: string[];            // the 4 style starter slots (§5)
  mapFlavour: string[];       // LoS / ground effects this style favours (§8)
}
```

The wave generator takes a `StyleProfile` for the 50 campaign maps. **The legacy `genWave` path stays** for Challenges, Daily, Arcade, custom maps and the editor, so none of those change.

### 4.2 The 10 styles

All 50 balloon types are used; each style *owns* 5–7 and borrows a few. Every style also has the shared ladder (Red → Pink) and a Ceramic check at about 60% of the run, so all styles keep BTD6's universal "do you have real damage?" test.

| # | Style (maps) · tier | Identity | Signature types | Pressure on the player | Answers (tower ids) | Mini-boss / finale |
|---|---|---|---|---|---|---|
| 0 | **Verdant Meadows** (0–4) · Beginner | The classic. Teaches immunities one at a time. | Black, White, Lead, Zebra | Mild: each immunity punishes a one-damage-type build | needle, cannon, frost, longshot, coil | none / Skyship pair |
| 1 | **Ember Woods** (5–9) · Beginner | Fast and fused. Swarms, splits and chain pops. | Speedster, Glass, Splitter, Jelly, Fuse, Ember | Slow single-target towers fall behind; leaks come from speed | area + slow: tack, drum, frost, scatter, gatling | Swarm Queen / Skyship + Queen |
| 2 | **Sunscorch Dunes** (10–14) · Intermediate | Stealth. Camo everywhere; sandstorms add more. | Ghost, Wraith, Burrower, Slipstream (+ camo rate ↑) | You must *see* the threat before you can fight it | watch, lens, spikes, saw, teslanet; camo upgrades | Storm Cloud / Skyship + Storm |
| 3 | **Frostpeak Tundra** (15–19) · Intermediate | Cold-blooded. Freeze and slow stop working. | White, Glacier (no slow, no freeze), Zebra, Shield | Frost-based builds and slow stacking stop working; need raw damage | flame, ballista, vane, rocket, forge | Titan / Titan |
| 4 | **Murkmire Swamp** (20–24) · Intermediate | Regrowth and rot. Attrition and cleanse. | Regen, Parasite, Mirage, Spark (chains Regen) | Low sustained damage lets everything regrow | mist, lens, flame, rocket, burst damage | Swarm Queen / Skyship (fortified) |
| 5 | **Coral Coast** (25–29) · Advanced | Pickpockets. Thieves drain cash while in range. | Thief, Pilferer (camo thief), Magnet, Magpair, Decoy, Gilded | Time in range costs money; kill-zone placement matters | vault, paint, longshot, ballista, gatling | Hoarder / Hoarder pair |
| 6 | **Crystal Caverns** (30–34) · Advanced | Wards and mirrors. Magic is useless; learners punish one-trick builds. | Purple, Mirror, Mimic, Crystal, Echo | Arcane/Tech counters fail; Mimic punishes spamming one tower type | rocket, gatling, glaive, xbow, cannon | Warden / Warden + Titan |
| 7 | **Magma Rift** (35–39) · Advanced | Armor and blast. Heavy shells, fused chains. | Lead, Armored, Bulwark, Ceramic, Powder | Core needle (sharp) and cannon (explosive) are both blunted | ballista, breaker, plasma, prism, flame | Titan (fortified) / Titan + Dreadnought |
| 8 | **Neon Metropolis** (40–44) · Expert | Saboteurs. Seekers target one tower *category* each. | six Seekers, Bomber, Sapper, Domino | A mono-category build gets switched off; redundancy and baits win | pylon, dummy, relay, teslanet, mixed categories | Phantom / Phantom + Warden |
| 9 | **Astral Citadel** (45–49) · Expert | Armada. The blimp style. | Skyship, Titan, Phantom, Healer, Shield | Single-target and anti-heal damage; the Behemoth finale | breaker, rocket, plasma, forge, rail | Dreadnought / **Behemoth** |

Notes:
- Each style ties to features that already exist: Dunes ↔ `sand`, Crystal ↔ `haunt`, Astral ↔ `gravity`, Magma ↔ `shrink`/`pads`, Neon ↔ `portal`/`junction`. We lean into those.
- **Within a style, five maps escalate** so the style is not "five of the same map": map 1 is the pure curriculum; map 2 borrows one cameo from an earlier style; map 3 adds the style mini-boss; map 4 raises property rates; map 5 is the finale and combines every signature type.
- Finales scale with tier (Beginner: Skyship pair; Intermediate: Titan; Advanced: Titan + one extra; Expert: Dreadnought or Behemoth) instead of always being the Behemoth.
- The `answers` column is **curated by hand**, not computed. I tried ranking counters with the existing `intel.vsBalloon`; it favors cheap all-rounders (Powder Keg, Flame Totem) for every balloon and does not separate styles. It stays useful for tooltips, but drafts and the briefing need the curated matrix. The harness (§10) will check each answer list actually changes win rate.

### 4.3 Pacing rules (BTD6 §7 and §9.1, §9.3)
1. **Authored, not sampled.** Each style declares its intro schedule as run-fractions; no "prefer recently-unlocked" random pick. Same style + difficulty + length always gives the same intro rounds. `waveSet` ("shuffle waves") still varies counts, order and lane use but **not** the intro order.
2. **One new type per round, usually a gap of 2–4 rounds.** Skyburst has more distinct types than BTD6 (the style signatures), so the target is somewhat denser than BTD6 but under half of today's. Target schedule for a 40-round run (round numbers scale with length; if a short or quick run cannot hold a 2-round gap, the lowest-priority signature types are dropped):

   | Run fraction | Target distinct non-blimp types | Skyburst today (Med) |
   |---|---|---|
   | 0.25 (round 10) | 5 (the Red→Pink ladder) | 7 |
   | 0.50 (round 20) | 9 | 20 |
   | 0.75 (round 30) | 13 | 33 |
   | 1.00 (round 40) | 16–18, plus blimps | 43 |

   Ladder: Red 1, Blue 2, Green 4, Yellow 6, Pink 8 (Medium). Signature types then start around round 11 and arrive every 3 rounds or so, with the first blimp at about 66% (BTD6: 67%) and fortified at about 75%.
3. **Teach → test → combine.** For every new type: an **intro round** (small group, ≤15% of the round budget), a **test round** 4–8 rounds later where it is ≥60% of the budget, and later **combine rounds** where it appears with two other properties. Camo, Regen and Fortified are properties applied on top of types (as in BTD6), not types of their own, and are introduced the same way.
4. **Rhythm, not a ramp.** Remove the ≥1.04× floor. After every peak, schedule a **breather** at about 55–70% of the trailing 3-round mean RBE. Milestone rounds (first Lead check, first Ceramic, first blimp) are placed deliberately, like BTD6 rounds 28/38/40.
5. **No random extra "cunning" group.** `addCunning` goes away for styled maps; its job is done by the style's signature types.
6. **Mini-boss per style**, replacing the every-10th rotation, and not before 34% of the run.
7. **Re-fit `waveBudget`** to a BTD6-shaped curve and cap the round-to-round step (the 6.7× jump above), then verify with the harness.

### 4.4 Code touchpoints
`waves.ts` (new `genStyledSchedule`; legacy kept), new `styles.ts`, `roundIntro()`, `engine.ts` (the call to `genSchedule`), `MapSelect.tsx` (style card), the Almanac (show which style each type belongs to). Shuffled wave sets and share codes keep working because the style is derived from `map.idx`.

---

## 5. Starting roster per style (request 2)

**Structure: 8 core towers that never change + 4 style slots.** That is "slightly" different per style (a third of the list) while keeping a familiar toolkit.

- **Core 8:** `needle` (sharp single), `cannon` (explosive), `tack` (radial), `glue` (slow/control), `spikes` (track hazard, base camo), `mine` (income), `mortar` (siege AoE), `longshot` (global range).
- **Style slots** = the 4 towers removed from today's list (`frost, drum, coil, beacon`) in the baseline style, swapped per style:

| Style | Slot 1 | Slot 2 | Slot 3 | Slot 4 | Deliberate pressure point |
|---|---|---|---|---|---|
| 0 Meadows | frost | drum | coil | beacon | none (exactly today's 12) |
| 1 Ember | frost | drum | scatter | gatling | long slow shooters are weak vs speed |
| 2 Dunes | watch | lens | saw | teslanet | needle/cannon cannot see camo until upgraded |
| 3 Tundra | flame | ballista | vane | forge | no frost; glue's slow is partly ignored |
| 4 Swamp | mist | lens | rocket | flame | low-burst towers let regen undo them |
| 5 Coral | vault | paint | gatling | ballista | slow-firing towers lose cash to thieves |
| 6 Crystal | rocket | gatling | glaive | xbow | no coil/prism; energy and magic are blunted |
| 7 Magma | ballista | flame | prism | plasma | needle (sharp) and cannon (explosive) both blunted |
| 8 Neon | pylon | dummy | relay | teslanet | any single-category build gets disabled |
| 9 Astral | breaker | rocket | forge | prism | cheap spam does not scale against blimps |

Constraints used when choosing these (validated in Phase 3 with the bot):
- Every style has **≥2 starters that can damage every signature type**, so the opening is never unwinnable.
- None of the four towers flagged as outsized in `balance-test-plan.md §1` (Oil Slick, Wind Chime, Chrono Field, Arcane Spire) is a starter anywhere.
- Slot towers stay at ≤$900 so opening cash ($650–750) still buys a real choice.
- This table is a **proposal**, not a result: Phase 3 runs the bot with and without the "answer" towers per style to confirm each style changes what wins.

Implementation: `STARTERS` becomes `startersFor(styleId)` in `meta.ts`; `Game.unlocked` is built from it.

---

## 6. Unlock pacing and the "pick 2 of 3" draft (request 4)

### 6.1 When
Four drafts per run, at **20%, 40%, 60% and 80%** of the run, offered at the end of the previous round and usable from the next:

| Difficulty | Rounds | Drafts |
|---|---|---|
| Easy (30) | 6, 12, 18, 24 | 4 |
| Medium (40) | 8, 16, 24, 32 | 4 |
| Hard (50) | 10, 20, 30, 40 | 4 |
| Expert (60) | 12, 24, 36, 48 | 4 |

Why 20% first: the first signature type is introduced at about 28% and tested at about 38%. The first draft needs to land *before* that so the answer is already owned when it matters, but late enough that the opening build and early economy are settled. Why four: that gives a 20-tower roster by the end (12 + 8). It is a full toolkit without erasing the scarcity that makes drafts meaningful. A run never offers a draft within 2 rounds of a boss round, or in the last 2 rounds.

### 6.2 What is offered
Three cards, always from different categories where possible, **deterministic** for a given style + seed + draft number + current roster (so retries, saves and share codes reproduce):

| Card | Rule |
|---|---|
| **Answer** | The best unowned entry in `answers[threat]` for the *next unresolved threat in the coming 8 rounds* (a threat with no current owned counter, or only a weak one) |
| **Complement** | The strongest unowned tower in a category the player has none of yet (Support if no support), weighted toward the style's `answers` |
| **Wildcard** | A tower from outside the style's recommended list (weighted 1×; recommended 3×; known-poor 0.3×, never 0) |

- **Guarantee:** if the player has *no* tower that can hurt an upcoming threat (the case `lockedCounterHint` handles today), at least one card is a working counter.
- Every card says **why now** ("Counters Ghost, arriving round 14 · you own 1 of 4 camo counters").
- **Pick 2 of 3** uses the existing `Draft` component (`pick={2}`). The unchosen card returns to the pool and can come back in a later draft, so "all eventually available in each style" holds without letting one run reach all 65.
- The game pauses (build phase) while the draft is open, like the Mission loadout draft.
- Drafts only apply to **campaign classic mode**, exactly like `Game.unlocked` today.

### 6.3 What happens to the "+2 per map cleared" system
**Recommendation: replace it.** Drafts are the unlock pacing now; keeping the old system as well would gate the same towers twice and mean a first-time player's draft pool is only the starters plus whatever they cleared. Account progression moves to the thing the BTD6 docs actually separate it into: **tower XP unlocks upgrades** (§9). The "Unlock all towers now" checkbox becomes "Skip drafts: all towers available from the start" for veterans.

### 6.4 State and save
Add `draftOwned: string[]` and `draftCount` to the run state, to checkpoints and to `roundsave.ts`. Check that `CK_SKIP` in `engine.ts` does not drop them.

---

## 7. Pre-map coach: the Map Briefing (request 3)

A screen shown after pressing Play on a campaign map and before the map loads (skippable, with a setting `Always / First time per map / Never`).

**Built from the real schedule** for the chosen map + difficulty + length + wave set, so it is always accurate, including for quick runs.

1. **Style header.** Name, one-line tagline, the 3 words that describe it ("Stealth · Sandstorms · Detection").
2. **"What you'll face."** A timeline across the run: one chip per balloon type with its icon, first round, a role tag (**Intro / Test / Combined**), and property icons (camo, regrow, immune-to-X, fast). Mini-boss and finale pinned at their rounds. A "spoiler level" toggle: *Types and rounds* (default) or *Types only*.
3. **"Your toolkit."** The 12 starters for this style as cards, each marked **★ strong**, **○ OK** or **✕ blunted** against this style's signature types (from `answers` plus `vsBalloon`), and a line "Drafts at rounds 8 · 16 · 24 · 32 will offer counters for: Ghost (14), Wraith (20)...".
4. **Tap any balloon** to see: why it matters, which properties it has, and ranked counters, each labelled *You own it* / *Draft likely* / *Not in this style*.
5. **Map notes.** Lane count, features, line-of-sight blockers and ground effects (§8) with their icons and one-line tips.
6. **Start** / **Back** / **Add to notes** (writes the key counters into the in-game Notes strip).

Also reachable in-game from a **Brief** button, and linked from the post-round coach ("Review Dunes briefing").

Reuse: `intel.ts` (`balloonIntel`, `counterTowers`), `Almanac.tsx` rows, `coach.ts` phrasing, `GameThumb` for the map preview. New: `src/ui/Briefing.tsx`, `src/game/briefing.ts` (pure function: schedule + style → briefing data, unit-testable).

---

## 8. Maps: difficulty, length and line of sight (request 8)

### 8.1 Findings recap (from §1.4)
Difficulty today is driven almost entirely by lane count. Short Expert maps are easy to defend because their lanes converge, and no map restricts what a tower can see. BTD6's four difficulty variables (track length, entrances, build space, LoS and obstacles) are only partly present.

### 8.2 New tier targets
Replace the `TIERS` table in `mapscore.ts`:

| | Length (px) now → new | Lanes | Open build ground | `bestShare` max | Blind share* |
|---|---|---|---|---|---|
| Beginner | 2,600–3,400 → **2,200–3,000** | 1–2 | ≥ 58% | 0.45 | 0–5% |
| Intermediate | 2,000–2,900 → **1,500–2,300** | 1–3 | 48–62% | 0.55 | 5–15% |
| Advanced | 1,300–2,300 → **1,000–1,700** | 2–4 | 38–52% | 0.60 | 12–25% |
| Expert | 800–1,700 → **650–1,200** | 2–5 | 28–45% | 0.55 | 20–35% |

\*Blind share = fraction of track length that the best 3 tower spots **cannot** see because of LoS blockers.

- The new `bestShare` ceiling directly addresses the "one tower covers 95%" problem. With LoS it falls out naturally, but it is also scored.
- Keep the within-style ramp: map 1–2 of a style easier, 3 mid, 4–5 harder (this uses the existing `breather` flag).
- **Rename the map tiers** to avoid the Expert/Expert clash (e.g. *Rookie / Skilled / Veteran / Master*), or rename the game difficulty. Decision D9.

### 8.3 Line-of-sight blockers (the main new system)
**Rules**
- New map data `sight: SightBlocker[]` (capsules/circles with a `kind`): *dune ridge, ice wall, pillar, building, tall forest, crystal spire, basalt column*. One look per style (art in `sprites.ts` / `dressing.ts`).
- A tower **cannot target** a balloon if the straight line from tower to balloon crosses a blocker, for attacks classed **direct**.
- Classification (to be confirmed per attack type in `towers.ts`):

| Class | Attacks (`Stats.attack`) | Blocked by LoS? |
|---|---|---|
| Direct | `proj`, `sweep`, `harpoon`, `missile`, `lockbeam`, `rail`, `roller`, `wisp`, `flame`, `chain` | **Yes** |
| Arc / indirect | `lob`, `skip`, `strike` | No |
| Global / instant | `sniper` | No |
| On-track / area | `spikes`, `slick`, `web`, `quake`, `mist`, `cloud`, `keg`, `pulse`, `icefield` | No (they act on the track) |
| Aerial / unit | `drone`, `orbit`, `hawk`, `crawler` | No (units move) |

  (Every `attack` kind in `towers.ts` gets classified in Phase 6; the list above is the likely split, not final.) This makes the existing split between precise (Ranged/Tech) and indirect (Siege/Traps) towers matter on maps, which is a real reason to pick one over another.
- **Hills** (existing feature) get a rule: towers on a hill ignore blockers lower than the hill.

**Engine**
- Do **not** test every tower × balloon × blocker each tick. Precompute a **visibility mask** per tower: for each lane, which path-distance bins (every ~10 px) are visible from the tower's position. Recompute only when a tower is placed, moved or its range changes (relocation, hill, range upgrades). Target acquisition then checks one array lookup.
- `Game.canSee(tower, balloon)` is the single new call in targeting; effects that need LoS (Sapper pulses, Seekers) are unchanged.

**UI**
- **Placement preview** shades the stretch of track the spot *cannot* see (hatched) and shows "Sees 62% of the track in range". This turns LoS from a hidden rule into a puzzle the player can read.
- Tower panel and the Briefing mention LoS where relevant. `hint.ts` and the coach must stop recommending blind spots.

**Generator**
- `mapscore.analyze()` gains a LoS pass. `fitness()` rewards blind share inside the tier band and penalizes any stretch that **no** buildable spot can see (solvability check: every 10% of every lane must be visible from ≥N spots).
- Blockers are placed deliberately: beside bends and in the inner pocket of coils, the places that currently form the "super-spots".

### 8.4 Other ground effects
Pick a small set; each reuses existing machinery:

| Effect | What it does | Styles |
|---|---|---|
| **Dead ground** | no building (extends `obstacles`; bigger and themed) | all |
| **Soft ground** | towers built there have −15% range (deep snow, mud, dunes) | Tundra, Swamp, Dunes |
| **Narrow ledges** | at most 1 tower per ledge (extends `pads`) | Crystal, Astral |
| **High ground** | existing `hills`, now also ignores low blockers | Dunes, Magma |
| **Crumbling ground** | existing `fragile` | Magma |

Existing weather events (`night`, `sand`) stay.

### 8.5 Regeneration
Run `npm run premaps` after the generator changes (output `src/game/premaps.json`, currently 1.9 MB). **Constraints:**
- Keep each map's lane count and feature set where `challenges.ts` or story chapters depend on them (the existing `getMap` already enforces this for regenerated sets). Re-pick `bestseeds.ts` with `scripts/pickseeds.ts`.
- Existing medals are keyed by map index, so progress is preserved; **saved in-progress rounds on old layouts must be invalidated** with a clear message.

---

## 9. Tower XP unlock gate (the concept you liked)

> *Permanent unlock gate: the player must have earned enough XP with that specific tower to unlock the tower upgrade on their account.*

### 9.1 Mapping BTD6 onto Skyburst
- Skyburst already matches the BTD6 structure: **3 paths × 4 upgrades + a Legend per path** (15 per tower, one Legend per tower per run), two paths max, other path capped (`canUpgrade`, `MAX_TIER`, `SECOND_PATH_MAX`). The XP gate drops straight onto this.
- **Gate 1 (permanent):** the upgrade is unlocked on the account (`Save.towerXp[towerId]` ≥ threshold).
- **Gate 2 (per run):** the player still has to pay cash. `Game.canBuy` / `buyReason` gain "Needs N tower XP (you have M)".

### 9.2 Round XP pool
Use the BTD6 formula on an *equivalent round* `n`, so that each Skyburst difficulty gets the XP of its BTD6 counterpart:

```
n  = round × (BTD6 win round / Skyburst win round)
     Easy 30→40 (×1.33), Medium 40→60 (×1.5), Hard 50→80 (×1.6), Expert 60→100 (×1.67)
pool(n) = 20n + 20           n ≤ 20
        = 40n − 380          21 ≤ n ≤ 50
        = 90n − 2880         n ≥ 51
pool    × map-tier multiplier (Beginner 1.0, Intermediate 1.1, Advanced 1.2, Expert 1.3)
        × freeplay factor (0.3 up to the 100-round equivalent, then 0.1)
        × (1 + 0.08 if the Workshop gets a "Field Training" perk)
```

Tier multipliers map one-to-one onto Skyburst's four map tiers (and onto the new, longer-lived tier names in §8.2). Total pool for a full win, before the tier multiplier:

| Difficulty | BTD6 equivalent | Total XP pool for a win |
|---|---|---|
| Easy | 40 rounds | 21,400 |
| Medium | 60 rounds | 56,950 |
| Hard | 80 rounds | 126,250 |
| Expert | 100 rounds | 231,550 |

(Expert yields about 10× Easy. If that is too steep, use `n^0.9` weighting; see D4.)

### 9.3 Split by investment
At the end of each round, for every **placed** tower type: `xp = pool × spent(type) / Σ spent(all placed non-hero towers)`, where `spent` is the existing `Tower.spent` (purchase plus upgrades). Heroes are excluded and keep `heroLevel`. Selling a tower removes it from that round's split. Pops, damage and kills are never used (BTD6 §9 of the XP guide), which keeps Support towers fully competitive.

### 9.4 Thresholds (placeholders to calibrate)
Per-upgrade XP to unlock, for a mid-cost tower; multiplied by a **cost-class factor** (≤$350: ×0.6, $351–700: ×1.0, $701–1000: ×1.6, >$1000: ×2.5):

| Upgrade | XP |
|---|---|
| Tier 1 (first of each path) | 0 |
| Tier 2 | 800 |
| Tier 3 | 4,000 |
| Tier 4 | 16,000 |
| Legend | 60,000 |

A mid-cost tower is then ~122,000 XP for all 12 upgrades + 3 Legends, which matches BTD6's lowest full-tower total (Ice Monkey 117,730). Calibration targets (Medium win, a tower holding ~15% of spend ≈ 8,500 XP per match):
- Tier 2 in the first match it is used; Tier 3 in 1–2 matches; Tier 4 in 3–4; Legend in 8–10; the full tower in about 15.
- Nobody can unlock the whole 65-tower library inside a normal campaign.

### 9.5 Rules and guards
- **Retry/rewind exploit.** `retryRound()` rewinds to a checkpoint, so a round could be completed several times. Award XP only for rounds beyond `maxRoundXpAwarded` for that run, and persist the highest awarded round in the round save.
- **Persist per round**, not only at the end, so closing the tab does not lose XP. Show an end-of-run panel: XP per tower and the upgrades newly unlocked (alongside the existing `endInfo.unlocks`).
- Applies to the **campaign** (classic and mission) maps. Challenges, Daily and Arcade keep fixed rules (D4).
- Practice mode awards no XP.
- UI: padlock on locked upgrades with "800 XP · you have 520"; an XP bar in the tower panel and Almanac tower page.
- **Existing players** (D3): grandfather everything. If `Save.medals` has any entry, treat all upgrades as unlocked, with a "Reset upgrade locks" option for people who want the new progression.

---

## 10. Validation (all of it uses the existing harness)

Everything above is a hypothesis until the headless bot says otherwise. `tools/balance/` already plays full maps deterministically.

**Phase 0 baseline (before touching gameplay):** run the pilot preset and save the results. Add to the harness:
- `cashBySource` accounting (§3.5).
- Intro-pacing metrics per run: distinct types by 25/50/75/100% and the max new types in any round.
- Per-map analysis dump (length, lanes, `bestShare`, blind share).

**Pass criteria after each phase** (cumulative):

| Check | Target |
|---|---|
| Win rate by difficulty (competent bot) | stays within `balance-test-plan §2.1` bands (Easy ~92, Medium ~72, Hard ~45, Expert ~18) |
| Style spread | each style's Medium win rate within **±8 pts** of Medium target, so no style is a wall |
| Style identity | with the style's `answers` available, win rate beats the "wrong toolkit" run by **≥15 pts** in every style |
| Combo | share of income ≤1% Medium, ≤3% Easy, 0 Hard/Expert |
| Pay | income through a Medium run within ±10% of the calibrated target; no single round pays >25% of run income (excluding the final) |
| Pacing | ≤1 new type per round; 5/9/13/16–18 distinct types at 25/50/75/100% |
| Drafts | in 100% of runs, an answer exists for every threat at its test round |
| LoS | every lane segment visible from ≥N buildable spots; blind share in tier band |
| XP | no run can award XP twice for a round; matches-to-unlock within target |

**Bot work required:** teach the bot to (1) draft (answer first), (2) respect LoS when placing, (3) take a `--unlock-all-upgrades` flag so the XP gate does not distort balance runs, (4) report per-style cells. A separate small run checks the XP gate itself.

---

## 11. Phases

Ordered so each phase is shippable, measurable and low-risk first.

| Phase | Work | Main files | Depends on |
|---|---|---|---|
| **0** Baseline | Harness instrumentation (cash by source, pacing, map dump); run and archive baseline | `tools/balance/*` | – |
| **1** Economy | `layerPay`, blimp weight, taper, `cashPerRBE` calibration, combo rework + settings, Perfect medals | `balloons.ts`, `engine.ts`, `momentsInfo.ts`, `SettingsPanel.tsx`, `store.ts`, `GameScreen.tsx` | 0 |
| **2** Style waves | `styles.ts`, styled schedule, pacing rules, breathers, mini-bosses, tier-scaled finales, `waveBudget` re-fit | `waves.ts`, new `styles.ts`, `engine.ts` | 1 |
| **3** Roster + drafts | `startersFor`, draft engine and UI, answer guarantee, save/checkpoint state | `meta.ts`, `engine.ts`, `GameScreen.tsx`, `Draft.tsx`, `roundsave.ts` | 2 |
| **4** Briefing | `briefing.ts`, `Briefing.tsx`, in-game Brief button, coach links | new files, `MapSelect.tsx`, `GameScreen.tsx`, `coach.ts` | 2, 3 |
| **5** Tower XP | `towerXp` in save, pool and split, gate in `canBuy`, UI, migration, retry guard | `store.ts`, `engine.ts`, `towers.ts`, `GameScreen.tsx` | 1 (independent otherwise) |
| **6** Maps | tier table, LoS system, ground effects, themed art, generator fitness, regen `premaps.json`, `pickseeds` | `mapscore.ts`, `maps.ts`, `engine.ts`, `render.ts`, `sprites.ts`, `hint.ts`, scripts | independent; best after 2 so styles' flavor can be set |
| **7** Tuning + docs | full harness pass, per-style tuning, update Guide/Almanac/tips, README, `balance-test-plan` | `GuideContent.tsx`, `guideData.ts`, Almanac | all |

Phases 5 and 6 can run in parallel with 2–4. Phase 6 is the largest (new engine rule, rendering, generator and art).

---

## 12. Risks and compatibility

| Risk | Mitigation |
|---|---|
| **Old saves, round saves and share codes break** when waves, maps or rosters change | Bump a save-schema version; migrate medals and settings; invalidate in-progress round saves with a message; keep legacy generation for Challenges/Daily/custom maps |
| **Challenge ladder and story rely on specific map features/lanes** | Preserve lane count and features per map index when regenerating; re-run challenge validation |
| **Pay change flattens or inflates the economy** | Calibrate `cashPerRBE` and the taper by simulation (§2.3) before touching tower prices |
| **Drafts reduce player agency or feel like a tax** | Four drafts, never skippable-by-accident, with "why now" text and an answer guarantee; keep a veteran skip option |
| **LoS performance** | Per-tower visibility masks, recomputed only on place/relocate/range change (§8.3) |
| **A style becomes unwinnable with its starters** | "≥2 starters can damage every signature type" rule, plus the harness style-spread check |
| **XP farming** (retry loops, quick runs, spamming cheap towers) | Per-run max-round award, pool tied to equivalent round (quick runs award less), proportional split means spam only moves share, not total |
| **Scope** | Phases are independently shippable; 1 and 5 deliver value on their own |

---

## 13. Decisions

**Resolved (owner answers):** D1 replace map-clear unlocks with drafts. D3 no existing players, so the game logic and saves can be reset freely (no grandfathering or migration needed; this removes most of the §12 save-compat risk). D5 combo defaults as proposed (Easy Light, Medium Very rare, Hard/Expert Off). D10 finale scales by tier.

**Still open (plan assumes the bold choice):**

## 13a. Original decision table

Each has a recommendation; the plan assumes the bold choice unless you say otherwise.

| ID | Decision | Options |
|---|---|---|
| **D1** | After drafts exist, what happens to "+2 towers per map cleared"? | **Replace it with drafts**; keep both; keep it only as the pool drafts draw from |
| **D2** | Number and timing of drafts | **4 at 20/40/60/80%**; 3; 5 |
| **D3** | Existing players and tower XP | **Grandfather all upgrades unlocked, with an opt-in reset**; start everyone at 0 XP; convert map history into XP |
| **D4** | Where does the XP gate apply, and how steep is difficulty scaling? | **Campaign maps only; BTD6-equivalent scaling**; also Challenges/Daily; flatter scaling (`n^0.9`) |
| **D5** | Combo defaults by difficulty | **Easy Light, Medium Very rare, Hard/Expert Off**; Off everywhere; Very rare from Medium up, Light only on Easy |
| **D6** | Blimp pay weight and taper start | **0.4 and 83% of the run**; 0.5 / 75%; tune only from the sim |
| **D7** | Starter structure | **8 core + 4 style slots**; 6 core + 6 slots (more variety, less familiarity) |
| **D8** | Briefing | **Show every time on a map's first play, optional afterwards; types and rounds visible**; always show; hide boss reveals |
| **D9** | Resolve the "Expert" clash | **Rename map tiers** (Rookie/Skilled/Veteran/Master); rename the difficulty; leave it |
| **D10** | Should the finale always be the Behemoth? | **No: scale by tier (Behemoth only on Expert-tier styles)**; keep as is |

---

## Appendix A: Balloon RBE and proposed payouts

Generated from `BALLOON_LIST` with the §2.1 rules. "Pays today" is the full-tree pay (every layer popped) under the current flat-`cash` model, before `compress`. "Proposed" is before `cashPerRBE` calibration and the taper. Mechanics column uses the property flags in `balloons.ts`.

Reading it: today's full-tree pay already tracks RBE for plain layered balloons (Red..Pink, Black, White, Zebra, Rainbow ≈ 1.0×). It falls well short for any type with HP > 1 (Ceramic 95 vs 104, Armored 191 vs 233, Bulwark 192 vs 243, Sapper 96 vs 118) and for every blimp (66% Skyship, 29% Behemoth). The own-layer column is the real change: a Ceramic shell pays $10, not $1.

| Balloon | RBE | Speed | Properties | Pays today (full tree) | Proposed own-layer | Proposed full tree | Tree / RBE |
|---|--:|--:|---|--:|--:|--:|--:|
| Red | 1 | 1 | - | $1 | $1.00 | $1.0 | 1.00 |
| Blue | 2 | 1.4 | - | $2 | $1.00 | $2.0 | 1.00 |
| Green | 3 | 1.8 | - | $3 | $1.00 | $3.0 | 1.00 |
| Yellow | 4 | 3.2 | - | $4 | $1.06 | $4.1 | 1.01 |
| Pink | 5 | 3.5 | fast | $5 | $1.08 | $5.1 | 1.03 |
| Black | 11 | 1.8 | explosive-proof | $11 | $1.10 | $11.4 | 1.03 |
| White | 11 | 2 | freeze-proof | $11 | $1.10 | $11.4 | 1.03 |
| Purple | 11 | 3 | magic-proof, energy-proof | $11 | $1.24 | $11.5 | 1.05 |
| Lead | 23 | 1 | sharp-proof | $23 | $1.10 | $23.8 | 1.04 |
| Zebra | 23 | 1.8 | explosive-proof, freeze-proof | $23 | $1.20 | $23.9 | 1.04 |
| Rainbow | 47 | 2.2 | - | $47 | $1.00 | $48.9 | 1.04 |
| Ceramic | 104 | 2.5 | - | $95 | $10.00 | $107.8 | 1.04 |
| Glass | 16 | 2.8 | - | $16 | $1.02 | $16.7 | 1.04 |
| Ghost | 12 | 2 | camo | $12 | $1.30 | $12.8 | 1.07 |
| Regen | 11 | 1.6 | regen | $11 | $1.20 | $11.5 | 1.04 |
| Armored | 233 | 1.4 | armor | $191 | $28.75 | $244.3 | 1.05 |
| Splitter | 68 | 1.8 | - | $65 | $4.00 | $70.7 | 1.04 |
| Speedster | 5 | 4.5 | fast | $5 | $1.16 | $5.2 | 1.04 |
| Shield | 112 | 1.6 | shield | $96 | $10.40 | $118.2 | 1.06 |
| Healer | 106 | 1.4 | heals, mechanic | $95 | $18.60 | $116.4 | 1.10 |
| Skyship | 616 | 1 | blimp | $405 | $80.00 | $511.1 | 0.83 |
| Titan | 3164 | 0.6 | blimp | $1680 | $280.00 | $2324.4 | 0.73 |
| Dreadnought | 16656 | 0.45 | blimp | $6870 | $1600.00 | $10897.7 | 0.65 |
| Phantom | 1332 | 2.6 | camo, sharp-proof, explosive-proof, blimp | $844 | $241.28 | $1218.5 | 0.91 |
| Behemoth | 57308 | 0.32 | no-slow, blimp | $16772 | $9200.00 | $34650.8 | 0.60 |
| Magnet | 25 | 1.8 | mechanic | $24 | $2.50 | $26.4 | 1.06 |
| Decoy | 6 | 2.6 | mechanic | $6 | $1.26 | $6.4 | 1.07 |
| Mirror | 49 | 2.2 | mechanic | $48 | $2.50 | $51.4 | 1.05 |
| Bomber | 6 | 3.6 | mechanic, fast | $6 | $1.34 | $6.5 | 1.08 |
| Echo | 9 | 2.4 | mechanic | $9 | $1.25 | $9.4 | 1.04 |
| Magnetic Pair | 6 | 2 | mechanic | $6 | $1.25 | $6.4 | 1.06 |
| Mimic | 54 | 1.9 | mechanic | $48 | $8.75 | $57.6 | 1.07 |
| Slipstream | 11 | 2.4 | mechanic | $9 | $3.75 | $11.9 | 1.08 |
| Sapper | 118 | 1.5 | mechanic | $96 | $17.50 | $125.3 | 1.06 |
| Burrower | 112 | 2.1 | mechanic | $96 | $10.00 | $117.8 | 1.05 |
| Parasite | 8 | 2.5 | mechanic | $6 | $3.75 | $8.9 | 1.11 |
| Mirage | 26 | 1.8 | - | $23 | $4.00 | $26.9 | 1.04 |
| Dart Zapper | 53 | 1 | mechanic | $48 | $7.50 | $56.4 | 1.06 |
| Siege Breaker | 53 | 1 | mechanic | $48 | $7.50 | $56.4 | 1.06 |
| Hex Jammer | 53 | 1 | mechanic | $48 | $7.50 | $56.4 | 1.06 |
| Circuit Fryer | 53 | 1 | mechanic | $48 | $7.50 | $56.4 | 1.06 |
| Trap Sweeper | 53 | 1 | mechanic | $48 | $7.50 | $56.4 | 1.06 |
| Aura Drainer | 53 | 1 | mechanic | $48 | $7.50 | $56.4 | 1.06 |
| Fuse | 6 | 4 | mechanic, fast | $6 | $1.37 | $6.5 | 1.08 |
| Powder | 6 | 4 | mechanic, fast | $6 | $1.37 | $6.5 | 1.08 |
| Crystal | 6 | 4 | mechanic, fast | $6 | $1.37 | $6.5 | 1.08 |
| Domino | 6 | 3.8 | mechanic, fast | $6 | $1.35 | $6.5 | 1.08 |
| Jelly | 47 | 1.8 | - | $47 | $1.00 | $48.1 | 1.02 |
| Thief | 14 | 2.2 | mechanic | $11 | $5.00 | $15.3 | 1.09 |
| Gilded | 3 | 5.2 | fast | $40 | $40 (flat jackpot, unchanged) | $40 | n/a |
| Ember | 6 | 3.6 | mechanic, fast | $6 | $1.34 | $6.5 | 1.08 |
| Spark | 6 | 3.8 | mechanic, fast | $6 | $1.35 | $6.5 | 1.08 |
| Glacier | 38 | 1.6 | no-slow, freeze-proof | $33 | $7.50 | $40.8 | 1.07 |
| Bulwark | 243 | 0.9 | armor, sharp-proof | $192 | $12.50 | $256.8 | 1.06 |
| Wraith | 17 | 2.4 | camo, regen | $13 | $7.50 | $20.3 | 1.19 |
| Pilferer | 8 | 2.8 | camo, mechanic | $6 | $4.72 | $9.9 | 1.23 |
| Swarm Queen | 936 | 0.9 | blimp, mechanic | $450 | $260.00 | $691.1 | 0.74 |
| Storm Cloud | 1584 | 0.9 | blimp, mechanic | $685 | $380.00 | $1106.7 | 0.70 |
| Warden | 2132 | 0.8 | blimp, mechanic | $910 | $450.00 | $1472.2 | 0.69 |
| Hoarder | 2848 | 0.85 | blimp, mechanic | $1355 | $500.00 | $2033.3 | 0.71 |

**Special cases:** Gilded pays a flat $40 and is excluded from layer pricing. Hidden helper balloons are not listed: Echo Ghost and Mirage Fake already pay 0 and keep doing so, and the Jelly stages and Swarmlings are priced as part of their parents' trees.

## Appendix B: BTD6 round pacing used as the target (report §6.3 and §7.2)

| BTD6 Medium event | Round | Run fraction (of 60) | Skyburst Medium today | Plan (Medium, 40 rounds) |
|---|---:|---:|---|---|
| Blue | 3 | 0.05 | round 2 | round 2 |
| Green | 6 | 0.10 | round 4 | round 4 |
| Yellow | 11 | 0.18 | round 6 | round 6 |
| Pink | 15 | 0.25 | round 8 | round 8 |
| Regrow property | 17 | 0.28 | round 16 | style-dependent (Swamp ~11) |
| Black / White | 20 / 22 | 0.33 / 0.37 | round 10 | Meadows ~13 / ~15 (others per style) |
| Camo | 24 | 0.40 | round 15 (as a property from 0.36) | Dunes ~11; elsewhere property from 0.40 |
| Purple / Zebra / Lead | 25–28 | 0.42–0.47 | rounds 12–15 | per style, 3-round gaps |
| Rainbow | 35 | 0.58 | round 18 | round ~23 |
| Ceramic | 38 | 0.63 | round 20 | round ~25 |
| First blimp (MOAB) | 40 | 0.67 | round 20 | round ~27 |
| Fortified | 45 | 0.75 | ~round 24 | round ~30 |
| Final (BFB) | 60 | 1.00 | Behemoth | tier-scaled finale (D10) |

## Appendix C: Where each BTD6 §9 principle lands

| §9 principle | BTD6 | Skyburst today | This plan |
|---|---|---|---|
| 9.1 Teach one problem, then combine | ordered ladder over 60 rounds | 50 types by round 31, random picks | Style curricula, teach/test/combine (§4.3) |
| 9.2 Scarcity forces trade-offs | $650 start; income must be earned | income outgrows spend ~4× by round 40; combos and moments inflate | RBE pay, taper, combo rework (§2, §3) |
| 9.3 Planned peaks and breathers | non-monotone; milestone rounds | strictly ≥1.04× each round; 6.7× jump at round 20 | Rhythm and milestone rounds (§4.3) |
| 9.4 Cash curve stops runaway scaling | 100% → 50% → 20% … | none | Taper (§2.2) |
| 9.5 The map is a second difficulty curve | length, LoS, build space | lanes dominate; Expert super-spots; no LoS | Tier targets, LoS, ground effects (§8) |
| 9.6 Life buffer, not unlimited | 150 lives on Medium | 150 on Medium, 25 on Expert | no change; validated by harness |
| 9.7 Player controls the pace | build phase, auto-start | exists (`buildPause`, `auto`) | keep; drafts pause in the build phase |
| 9.8 Normal differs per account | rank, XP, Monkey Knowledge | roster by clears; no per-tower progression | Drafts (§6) and tower XP (§9) |
