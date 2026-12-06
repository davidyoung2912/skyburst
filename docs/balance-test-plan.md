# Skyburst Defense — Headless Balance Test Plan

| | |
|---|---|
| **Status** | Draft for review |
| **Owner** | Dave |
| **Scope** | Campaign maps at Easy, Medium, Hard and Expert. Challenges, Arcade, Story twists and Daily runs are covered later (§14). |
| **Goal** | Show, with measured confidence, that a competent player has a fair, enjoyable win/loss curve at each difficulty. No difficulty should be trivially easy or impossibly hard. |

---

## 1. Why this plan exists

Balance has so far been tuned by hand and by short play sessions. Ad-hoc headless simulations (December 2026) already showed problems that play sessions missed:

- Late-map cash income outgrew anything the player could spend, by about 4× on Medium by round 40.
- Four towers (Oil Slick, Wind Chime, Chrono Field, Arcane Spire) delivered 3–10× the defensive value per dollar of the median tower.
- Every difficulty hits a wall near round 20. On Medium, Round Balloon Equivalent (RBE, the total pops a round needs) jumps from about 470 at round 19 to about 2,200 at round 20, when the first Storm Cloud and Skyship arrive.
- A simple bot won Easy with every life intact, and did no better on Medium than on Easy at the same round.

Those were one-off scripts. This plan turns them into a repeatable, statistically sound test suite that:

1. Defines what a **competent player** is, as a family of automated policies.
2. Pins the **start-of-run inputs** (difficulty, starting cash, unlocked roster) as the main experimental factors.
3. Varies the **in-run dimensions** (prices, waves, build orders, events and the rest) in a controlled way.
4. Measures **win/loss curves** and **"fun" health signals** against explicit targets.
5. Runs as a **regression gate**, so future content changes can't quietly break balance.

---

## 2. Success criteria (what "balanced" means)

### 2.1 Primary target: win rate by difficulty for the competent player

| Difficulty | Target win rate (competent bot) | Acceptable band | Notes |
|---|---|---|---|
| Easy | 92% | 85–97% | Losses should come from clear mistakes, not walls |
| Medium | 72% | 62–82% | The "normal" experience |
| Hard | 45% | 35–55% | Needs counter-picking and planning |
| Expert | 18% | 10–28% | Needs near-optimal play. Must still be winnable. |

These figures are proposals (see §15, Open decisions). The rule is a strict monotone order: Easy > Medium > Hard > Expert, with no overlapping 95% confidence intervals between neighbouring difficulties.

### 2.2 Skill bracketing

The curve must also separate skill. Three bot skill tiers (§5) bracket the competent player:

| Difficulty | Novice bot | Competent bot | Expert bot |
|---|---|---|---|
| Easy | ≥ 60% | 85–97% | ≥ 98% |
| Medium | 25–50% | 62–82% | ≥ 90% |
| Hard | ≤ 20% | 35–55% | ≥ 75% |
| Expert | ≤ 3% | 10–28% | ≥ 50% |

If the novice and expert bots post similar win rates, skill doesn't matter, and that is a failure even when the competent bot is on target.

### 2.3 "Not too hard" health signals (frustration)

| Signal | Definition | Target |
|---|---|---|
| Wall rounds | A round where hazard h(r) = losses at r ÷ runs alive at r exceeds 3× the median hazard for that difficulty | None on Easy or Medium. At most 1 on Hard and Expert, and it must be a deliberate boss round |
| Unaffordable stretch | Consecutive rounds where the policy wanted to buy something and could afford nothing | 95th percentile ≤ 2 rounds |
| Hopeless losses | Losses where the run was down to under 10% of lives with more than 25% of the map left | Under 30% of losses on Easy and Medium |
| Counter lock-out | A loss to a balloon type no unlocked tower can damage | 0, on every difficulty and roster size |

### 2.4 "Not too easy" health signals (boredom)

| Signal | Definition | Target |
|---|---|---|
| Untouched wins | Wins with 100% of lives intact | Easy ≤ 50%, Medium ≤ 25%, Hard ≤ 10%, Expert ≤ 5% |
| Cash slack | Median unspent cash at round start ÷ the cheapest useful purchase | ≤ 3 for the first 60% of the map. Sustained runaway slack (≥ 10) only in the last 15% |
| Spend ceiling | Round at which the policy has bought every upgrade it wants | Not before 85% of the map |
| Dominant strategy | Share of competent wins using one tower type for more than 50% of total spend | ≤ 25% for any single tower type |
| Build diversity | Distinct "core builds" (top-3 tower types by spend) among wins | ≥ 8 per difficulty |

### 2.5 Value-per-dollar parity (pricing fairness)

| Signal | Target |
|---|---|
| Tower value per dollar (§8.1), per role | Every tower inside 0.5–2.0× the median of its role. Outliers are listed for re-pricing. |
| Upgrade marginal value per dollar | Falls with tier but stays positive. Tier 4 and Legend may be less efficient per dollar than Tier 2, but never under 0.25× it. |
| Legend uptake (competent bot) | Bought in 20–60% of winning Hard and Expert runs. Never needed on Easy. |

---

## 3. Start-of-run inputs (primary factors)

As requested, the start of a run is reduced to **two player-facing inputs plus one roster input**. Everything else in this section derives from them.

### 3.1 Difficulty (set once per run)

The current values in `src/game/maps.ts → DIFFICULTIES`:

| | Easy | Medium | Hard | Expert |
|---|---|---|---|---|
| Rounds | 30 | 40 | 50 | 60 |
| Lives | 200 | 150 | 100 | 25 |
| Starting cash | 750 | 650 | 650 | 650 |
| Price multiplier (towers and upgrades) | 0.85 | 1.00 | 1.08 | 1.20 |
| Balloon speed multiplier | 0.90 | 1.00 | 1.08 | 1.15 |
| Balloon HP multiplier | 1.00 | 1.00 | 1.15 | 1.35 |
| Income compression (`60 / rounds`) | 2.0 | 1.5 | 1.2 | 1.0 |

> **Open decision D1.** Your brief describes "a 30 round playthrough" at every difficulty, but the game currently scales map length with difficulty (30/40/50/60). The harness supports both. **Mode A** uses today's lengths. **Mode B** fixes 30 rounds at every difficulty and moves all the difficulty into prices, HP, speed, lives and roster. Mode B makes the four curves directly comparable round by round. It is the cleaner experiment, and it may also be the better design.

### 3.2 Starting cash

Swept as a multiplier on the difficulty's base cash, using `Mods.startMul`:

| Level | ×0.70 | ×0.85 | **×1.00 (current)** | ×1.15 | ×1.30 |
|---|---|---|---|---|---|

Starting cash mainly drives rounds 1–8. The sweep finds the smallest value that keeps early-round losses (rounds ≤ 8) under 1% for the competent bot, and the largest value that doesn't produce untouched wins above the §2.4 limit.

### 3.3 Unlocked tower roster

Today the game starts with **12 tower types** (`STARTERS` in `src/ui/meta.ts`) and unlocks **2 more per map cleared** (`PER_CLEAR`), up to 60.

The roster is a direct difficulty lever: more types mean more counters, and more counters mean an easier game. The plan treats roster size as a per-difficulty factor:

| Roster level | Types available | How chosen |
|---|---|---|
| R12 | 12 | Today's starter set |
| R16 | 16 | Starters plus the next 4 in unlock order |
| R24 | 24 | Starters plus the next 12 |
| R36 | 36 | Starters plus the next 24 |
| R60 | 60 (all) | Full roster |
| Rrand | 16, random | 12 random draws from the full roster plus 4 fixed counters (camo, lead, blimp, slow), to test roster dependence |

Proposed defaults to validate: **Easy R24, Medium R16, Hard R12–R16, Expert R12.** The output is a recommended roster size per difficulty, the size where that difficulty's win rate hits its target with other factors at their defaults.

**Hard gate:** at every roster level, every balloon type that can appear in a round must be damageable by at least one unlocked tower in its base or tier-2 form. This is a static check (§7, Stage 0), not a simulation.

---

## 4. In-run dimensions

The eight dimensions from your brief come first, followed by the additional dimensions I think matter. Each has a code owner, how the harness varies it, and the levels used.

### 4.1 Your dimensions

| # | Dimension | Code | How varied | Levels |
|---|---|---|---|---|
| 1 | **Tower purchase cost** | `TowerDef.cost`, difficulty `costMul`, `Mods.costMul` | Global multiplier, plus per-tower overrides injected through a test hook | Global 0.85 / 1.00 / 1.15 / 1.30; per-tower ±30% for the outlier list |
| 2 | **Upgrade cost** | `TIER_MUL` (now `[0.5, 1.0, 2.7, 8.0]`), Legend = 4.5× tier 4, `PATH_MUL` | Tier-curve presets | **C0** current; **C1** gentler `[0.5, 1, 2.4, 6.5]` with Legend 2.5×; **C2** steeper `[0.5, 1.1, 3.0, 9.5]` with Legend 5×; **C3** flat-early `[0.4, 0.8, 2.7, 8]` |
| 3 | **Balloon types per round** | `genWave` in `src/game/waves.ts`, `BALLOONS` | Wave set seeds (`waveSet`), plus type-pool restriction (`Mods.pool`) for isolation tests | 20 wave-set seeds per map; "pure" pools (no cunning, no blimps before round N) as ablations |
| 4 | **Balloon counts per type** | `genWave` budget, `hpMul` | Global RBE scale on the generated schedule | ×0.85 / ×1.00 / ×1.15 / ×1.30 |
| 5 | **Round sequencing / mix order** | Group `delay` and `spacing`, `paceMul` | Shuffle group order within a round, compress spacing, swap rounds within ±2 | Original / shuffled / bunched (spacing ×0.6) / spread (×1.4) / local-swap |
| 6 | **Tower purchase sequencing** | Bot policy (§5) | Opener and build-order families | 8 openers × 3 build-order styles (§5.3) |
| 7 | **Upgrade purchase sequencing** | Bot policy (§5) | Upgrade styles | Focus, spread, path-first, tier-gated, counter-reactive (§5.4) |
| 8 | **Runtime events: raiders, world events, moments, twists** | `events.ts` (20), `raiders.ts` (12), moments (crates, bounty, escort, merchant, glitch and others), `Mods.events` | On/off and frequency | Events 0 / 1 / 2 (chaos); raiders on/off; moments on/off; bot plays moments (collect crates, buy merchant deals) or ignores them |

### 4.2 Additional dimensions I recommend

| # | Dimension | Why it matters | Levels |
|---|---|---|---|
| 9 | **Map** | Track length, lanes, bends and build space dominate tower value. A tack tower is great on a U-turn and useless on a straight. | All 50 built-in maps, stratified by measured "map difficulty" (track length, lanes, coverage at the best spot) |
| 10 | **Map length setting** (Quick, Short, Normal) | Changes `rounds` and therefore income compression | Normal for the main grid; Quick and Short as a secondary sweep |
| 11 | **Lives** | The most direct buffer; Expert has only 25 | ×0.5 / ×1 / ×1.5 per difficulty |
| 12 | **Income sources** | Pop cash, round bonus (`100 + round`), the new late-map taper (`latePay`), perfect-round medals, early-call bonus, Gold Mine, Black Gold | Taper on/off; early-call policy (never / sometimes / always); income towers allowed / banned |
| 13 | **Camo, regen and fortified frequency** | Camo is a hard counter check; `camoMode` rare / normal / common | All three |
| 14 | **Hero choice** | Heroes level from pops and can carry early rounds | No hero; each hero; best hero for the map |
| 15 | **Round goals** (`goalsOn`) | Optional mini-goals pay cash and can restrict buying ("lean", "noUp") | Off; on with the bot accepting the easiest; on with a random pick |
| 16 | **Abilities, strikes, ordnance and field ops** | Player-timed powers can turn a round. Bots need a usage policy. | Never / on-threat / on-cooldown |
| 17 | **Selling and repositioning** | Selling refunds and rebuilding into counters is a real strategy | No sells / sell obsolete towers / sell to fund a Legend |
| 18 | **Targeting priority** | First / last / strong / close changes effectiveness a lot | Default; bot-chosen per tower role |
| 19 | **Placement quality** | Humans don't always find the best spot | Best spot / top-5 random / top-20 random / random-legal (§5.2) |
| 20 | **Reaction latency** | Humans buy between rounds, not mid-frame | Between rounds only / mid-round every 5 s / mid-round every 1 s |
| 21 | **Game speed** | Should be balance-neutral. A difference means a bug. | 1× vs 3× with the same seed must give an identical result (Stage 0) |
| 22 | **Round retry and checkpoint** | Retries are a safety net, not part of the balance target | Off for the main grid; separate test of win rate with N retries allowed |
| 23 | **RNG seed** | Separates noise from signal | Every cell runs with many seeds (§6) |
| 24 | **Roguelite perks and Story twists** | Change prices and income (`sharp`, `bargain`, `lucky`, `reach`) | Out of scope for the main grid; Stage 6 |

---

## 5. The competent player (bot policies)

A balance result is only as good as the player model. Instead of one bot, the harness uses a **parameterised policy** with three tuned skill presets. A composite skill vector also lets the analysis map "player skill" to "win rate", not just three points.

### 5.1 Information the bot may use

- **Allowed:** everything a human sees, including the next-round preview (the game shows upcoming balloon types), the in-game Hint (`src/game/hint.ts`, the game's own recommendation engine), tower stats, prices, lives and cash.
- **Not allowed:** exact future RNG rolls, or a peek at hidden wave content beyond what the UI shows. The bot reads the round preview the UI renders; it never reads `schedule[r+1]` directly unless the UI would show it.

### 5.2 Placement model

1. Score every legal grid cell (20 px grid) for a tower type by **track coverage**: path samples inside its range, weighted by lane traffic, with a bonus for bends and overlap of parallel track.
2. Add role-specific terms: support towers score by **buffed neighbours**, and global-range towers (Longshot, Mortar) ignore coverage.
3. Skill presets pick from the ranked list:
   - **Expert:** the best cell.
   - **Competent:** a random choice from the top 5.
   - **Novice:** a random choice from the top 20, with a 10% chance of a random legal cell.

### 5.3 Purchase policy (build order)

Each run samples **one opener** and **one build-order style**.

**Openers (first $X):** Needle + Needle · Tack · Needle + Glue · Cannon · Frost + Needle · Longshot · Spikes · Hero + Needle.

**Build-order styles:**

| Style | Rule |
|---|---|
| **Coverage-first** | Add towers until every track segment is covered by DPS ≥ the next round's need, then upgrade |
| **Upgrade-first** | Keep 3–4 towers and pour money into upgrades |
| **Counter-reactive** | Each round, read the preview, find threats (camo, lead, blimp, regen, fortified, shy, sprinter and other cunning traits), and buy the cheapest unlocked counter if no current tower covers the threat. This is the core competent behaviour. |

### 5.4 Upgrade policy

| Style | Rule |
|---|---|
| Focus | Push one carry tower to tier 4, then the Legend |
| Spread | Raise every tower to tier 2 before any tier 3 |
| Path-first | Main path to tier 3, secondary to tier 2 (respects the two-path, cap-2 rule) |
| Tier-gated | Tier 3 after round 10, tier 4 after 40% of the map, Legend after 70% |
| Value-greedy | Buy whatever has the best estimated value per dollar for the next round's threats (uses §8.1 tables) |

### 5.5 Skill presets

| Parameter | Novice | Competent | Expert |
|---|---|---|---|
| Placement | Top-20 | Top-5 | Best |
| Counter-reactive | 50% of rounds | Always | Always, plus one round of foresight |
| Upgrade style | Spread or random | Path-first or tier-gated | Value-greedy |
| Saves for big buys | No | Yes, up to 1 round | Yes, up to 3 rounds |
| Uses abilities and strikes | Never | On threat | On threat, timed to the densest spawn |
| Sells | Never | Obsolete towers | Plans sells for Legend funding |
| Early-call | Never | Sometimes | When safe |
| Mistake rate (random wasted buy per round) | 15% | 3% | 0% |
| Buys mid-round | No | Every 5 s | Every 1 s |

### 5.6 Calibrating "competent" against people

A bot that wins 72% of Medium only matters if a person who wins about 70% of Medium plays like it. The calibration step:

1. Export real run logs from the game. The engine already records `roundLog`, `glog` placement and upgrade events, and gamestats.
2. Collect 20–50 of Dave's own Medium runs and any playtester runs.
3. Compare per-round spend curves, tower counts and round-of-death distributions with the competent bot on the same maps.
4. Adjust the competent preset until its per-round metrics sit inside the human interquartile range.

---

## 6. Experimental design

The full factorial space is far too large: 4 difficulties × 5 cash levels × 6 rosters × 50 maps × 4 price levels × 4 tier curves × 20 waves × 5 sequencing modes × 24 build orders × 5 upgrade styles × 3 event levels comes to about 10¹¹ cells. The plan uses a staged design.

### 6.1 Main grid (difficulty curve proof)

The factors you specified, crossed fully:

| Factor | Levels |
|---|---|
| Difficulty | 4 |
| Starting cash | 5 |
| Roster | 5 (R12, R16, R24, R36, R60) |
| **Cells** | **100** |

Inside each cell, sample everything else at random across **N runs**:

- **Map:** stratified sample of 12 maps, 3 per map-difficulty quartile.
- **Wave set:** random seed.
- **Opener, build style and upgrade style:** random under the competent preset.
- **Events:** on at normal frequency (players see this by default).
- **Prices and tier curve:** the current values (C0 and ×1.00).

### 6.2 Sample size

Each win rate is a proportion. For a 95% confidence interval of ±5 points at p = 0.5 (the worst case), n ≈ 385. For ±7 points, n ≈ 196.

| Grid | Runs per cell | Cells | Total runs |
|---|---|---|---|
| Main grid, competent | 400 | 100 | 40,000 |
| Main grid, novice and expert brackets (cash ×1.00 only) | 200 | 4 × 5 rosters × 2 skills = 40 | 8,000 |
| **Subtotal** | | | **48,000** |

Report every rate with its Wilson confidence interval.

### 6.3 Sensitivity analysis (which knobs matter)

To rank your dimensions 1–8 and the additional ones by impact:

1. **One-factor-at-a-time sweeps** around the default competent Medium cell. Each level gets 400 runs. About 40 factor-levels, or about 16,000 runs.
2. **Latin hypercube sample** across all continuous knobs (price multiplier, tier-curve exponent, RBE scale, spacing scale, lives multiplier, cash multiplier, event frequency, placement noise, mistake rate). About 4,000 points × 25 runs = 100,000 runs.
3. Fit a **logistic regression** of win/loss on the knobs (plus pairwise interactions with difficulty), and Sobol indices for variance share. The output is a ranked list: "a 10% price change moves the Medium win rate by X points". This becomes the tuning handbook.

### 6.4 Component benchmarks (cheap, run first)

These need no full runs and finish in minutes:

- **Tower value per dollar:** each tower and each tier configuration, alone, on 3 reference maps, against 6 standard threats (swarm, dense ceramic, blimp, camo swarm, lead, regen). Measure the RBE held at ≤15% leak per $ spent, at budgets of $2.8k, $5.2k, $10.3k and $20.8k. A prototype of this already exists.
- **Round threat curve:** for every map, difficulty and wave set, compute the RBE per round, the blimp HP per round, and the new-threat-type round (first camo, first lead, first blimp, first boss).
- **Economy curve:** cumulative income by round (pop cash, round bonus, perfect bonus, typical event cash), compared with the cost of a "sufficient" defence derived from the value table.

### 6.5 Total compute budget

| Stage | Runs | Approx. CPU-hours |
|---|---|---|
| Stage 0 checks | ~2,000 | 1 |
| Stage 1 component benchmarks | ~3,000 short sims | 2 |
| Stage 2 main grid | 48,000 | 160–320 |
| Stage 3 sensitivity | ~116,000 | 380–760 |
| **Total** | | **~550–1,100** |

Estimate basis: today's prototype runs a full Medium run in about 12–25 s of CPU at a fixed 30 Hz step. On an 8-core machine that is about 3–6 days; on a 32-core cloud machine about 1–1.5 days. §9.4 lists speed-ups that would cut this by 3–5×.

### 6.6 Local-machine execution plan (single machine, staged, measure before expanding)

The budget in §6.5 assumes cloud compute. On one local machine, the plan runs in **tiers**. Each tier answers one question, takes at most one overnight run, and decides whether the next tier is needed. **Nothing in a later tier runs until the earlier tier's results have been reviewed.**

Timing below assumes 8 worker threads and about 20 s of CPU per full run, roughly 1,400 runs an hour. It also assumes Mode B, 30 rounds at every difficulty (D1), which also makes runs about 30% shorter on average than 30/40/50/60.

| Tier | Question it answers | Runs | Wall time (8 threads) | Go / no-go for the next tier |
|---|---|---|---|---|
| **T0 Correctness** | Is the harness deterministic and correct? (Stage 0) | ~300 | 15 min | All checks pass |
| **T1 Components** | Are any towers or rounds wildly off? (Stage 1, 3 reference maps) | ~2,000 short sims | 1–2 h | Fix obvious outliers first; re-run T1 only for the towers changed |
| **T2 Pilot curve** | At **today's** settings, where does each difficulty land? 4 difficulties × competent bot × 200 runs on 12 maps | 800 | ~35 min | If all four are already near their bands, skip to T4. If any is far off, go to T3. |
| **T3 Fix the big levers** | Which starting cash and roster fixes each off-target difficulty? Sweep only the off-target difficulties: 5 cash × 5 roster × 100 runs, with early stopping (below) | ≤ 2,500 per difficulty | ≤ 2 h each | A recommended cash and roster per difficulty |
| **T4 Confirm curve** | Do the recommended settings hit §2.1 with tight CIs? 4 × 400 competent runs | 1,600 | ~1.2 h | Pass §2.1 |
| **T5 Skill brackets** | Does skill matter? Novice and expert × 4 difficulties × 200 | 1,600 | ~1.2 h | Pass §2.2 |
| **T6 Health signals** | Walls, cash slack, dominant builds. No new runs: computed from T4 and T5 data | 0 | — | Pass §2.3 and §2.4, or log tuning items |
| **T7 Targeted sensitivity** | Only for the knobs implicated by T6 failures. One-factor sweeps, 200 runs per level, Medium first | ~1,000–4,000 | 1–3 h (overnight) | Tuning handbook entries for those knobs |
| **T8 Broaden** | Rotate to the other 38 maps, events on/off, camo modes. Sampled, not crossed. | ~3,000 | ~2–3 h (overnight) | No new failures vs T4 |
| **T9 Canary** | 1,800-run regression suite, run after balance edits | 1,800 | ~1.3 h | Stays green |

**Total to first sign-off (T0–T6):** about 7,000–15,000 runs, which is **two or three evenings plus one or two overnight runs**. That replaces the 48,000-run main grid and the 116,000-run sensitivity study, which only make sense on cloud compute.

**Rules that keep it cheap:**

- **Early stopping per cell.** Run in batches of 50. Stop a cell when its 95% Wilson interval lies entirely outside the target band (clearly too easy or too hard) or entirely inside it. A cell at 20% win rate against a 62–82% target is settled after 50 runs; it doesn't need 400.
- **Most likely scenarios first.** Default to the competent bot, today's prices, events on, and the 12 most-played or representative maps. Exotic combinations (chaos events, R60 on Expert, novice on Expert) wait until a result points at them.
- **One change at a time in tuning.** After a change, re-run only T1 for the affected towers and a reduced T4 (4 × 200, about 35 min) before moving on.
- **Resumable overnight batches.** Every run appends to `runs.jsonl` keyed by `runId`, so a sleeping or rebooted laptop loses nothing.
- **Shared data.** T6 reuses T4 and T5 runs. T7 reuses T4 as its "default" level.
- **Speed-ups (§9.4) before T3.** The headless effects flag and early-termination are worth doing right after T2; together they should cut run time 3–5×, turning overnight tiers into evening ones.

---

## 7. Test stages

### Stage 0 — Harness correctness (blocking)

| Check | Pass criterion |
|---|---|
| Determinism | The same seed, map, difficulty and policy give a bit-identical `roundLog` twice in a row. The engine calls `Math.random` in about 224 places; the harness must replace `Math.random` with a seeded PRNG per run. |
| Speed invariance | The same run at dt 1/30 and 1/60 gives the same win/loss and a final cash difference under 2%. |
| Retry integrity | After `retryRound()` and `retryBadRound()`, cash, lives, towers, tiers and the RNG state equal the checkpoint (regression test for the bug fixed in December 2026). |
| Price correctness | `towerCost` and `upgradeCost` equal `base × costMul × tier curve`, rounded to $5, for every tower, tier and difficulty. |
| Counter coverage | For each roster level and difficulty, every balloon type that can appear is damageable by an unlocked tower (§3.3). |
| Headless parity | 50 runs headless vs 50 runs in a headless browser (Playwright, `window.__game`) agree on outcomes. |

### Stage 1 — Component benchmarks (§6.4)

These produce the value-per-dollar tables, threat curves and economy curves. **Gate:** the §2.5 outlier list exists and has been reviewed before Stage 2 runs. Fixing obvious outliers first saves a lot of grid compute.

### Stage 2 — Main grid (§6.1)

This produces the win-rate surface over difficulty × starting cash × roster, plus all §2.3 and §2.4 health signals.

**Gate:** pick a recommended starting cash and roster per difficulty, then check the §2.1 and §2.2 targets at those settings.

### Stage 3 — Sensitivity (§6.3)

This produces the knob ranking and the tuning handbook.

### Stage 4 — Tuning loop

1. Change one knob family: tower price, tier curve, income, wave RBE, or roster.
2. Re-run Stage 1 (minutes) and a **reduced Stage 2** at the recommended settings only: 4 difficulties × 400 runs = 1,600 runs, about 6–10 CPU-hours.
3. Accept the change if it moves the targets the right way and doesn't break any health signal.

### Stage 5 — Regression gate (continuous)

A fixed **canary suite** of 4 difficulties × 3 maps × 3 skills × 50 seeds = 1,800 runs. It runs on every change to `towers.ts`, `balloons.ts`, `waves.ts`, `maps.ts`, `engine.ts` (economy paths), `events.ts` or `raiders.ts`. It fails if any competent win rate leaves its band by more than its confidence interval, or if a health signal regresses.

### Stage 6 — Out-of-scope modes (later)

Challenges, Story chapters with twists and heroes, Daily runs, the roguelite perk mode, and large maps each get their own target table and a reduced grid.

---

## 8. Metrics captured per run

Every run writes one JSON line (`runs.jsonl`):

```json
{
  "runId": "…", "gitSha": "…", "seed": 123,
  "difficulty": "medium", "rounds": 40, "startCash": 650, "roster": "R16",
  "map": 7, "waveSet": 3, "lengthMode": "normal",
  "knobs": { "priceMul": 1, "tierCurve": "C0", "rbeMul": 1, "spacing": "orig", "events": 1, "camoMode": "normal", "livesMul": 1 },
  "policy": { "skill": "competent", "opener": "needle+glue", "build": "counter", "upgrade": "pathFirst", "placementTopK": 5, "mistake": 0.03 },
  "result": { "win": false, "deathRound": 23, "livesLeft": 0, "finalCash": 412, "spent": 18350, "earned": 18762, "wallClockMs": 15400 },
  "perRound": [ { "r": 1, "cashStart": 650, "spent": 620, "earned": 238, "lost": 0, "leakRbe": 0, "rbe": 17, "towers": 2, "tiers": 0, "unaffordable": false, "threats": ["camo"] } ],
  "spendByTower": { "needle": 2200, "glue": 900 },
  "legendBought": false, "eventsSeen": ["tremor"], "raidersSeen": 2
}
```

### 8.1 Derived metrics

- **Win rate** with Wilson CI, by any slice.
- **Survival curve:** the share of runs still alive at the start of each round, with the hazard h(r) per round.
- **Round of death** distribution.
- **Lives margin on wins:** lives left as a share of the start, shown as a histogram.
- **Cash slack:** unspent cash at round start ÷ the cheapest useful purchase.
- **Affordability gaps** (§2.3).
- **Leak spikes:** rounds where the leaked share of RBE is over 20%, mapped to the threat types that caused them.
- **Strategy diversity:** core-build clusters among wins, plus the dominant-strategy share.
- **Tower value per dollar** (Stage 1), and **in-run realised value:** pops per $ spent per tower type.
- **Event impact:** win-rate difference with each event or raider present vs absent.

---

## 9. Harness architecture

### 9.1 Layout

```
tools/balance/
  README.md            how to run
  env.ts               Node stubs: HTMLElement, localStorage, audio no-op, seeded Math.random
  runner.ts            runOne(config) → RunRecord (pure, deterministic)
  policy/
    placement.ts       coverage scoring and top-K choice
    build.ts           openers and build styles
    upgrade.ts         upgrade styles
    threats.ts         reads the round preview → threat tags → counter picks
    presets.ts         novice / competent / expert
  knobs.ts             applies price, tier-curve, RBE, spacing and roster overrides through test hooks
  grids/
    stage0.ts  stage1.ts  stage2.ts  stage3.ts  canary.ts
  pool.ts              worker_threads pool; streams JSONL; resumable by runId
  analyze/
    report.py          pandas: tables, Wilson CIs, survival curves, logistic and Sobol analysis
    charts.py          win-rate surfaces, survival curves, value-per-dollar scatter
  out/                 gitignored: runs.jsonl, report.md, charts
```

### 9.2 Engine test hooks needed

These are small and test-only, guarded so they have no effect in the shipped game:

1. **Seeded randomness:** the harness overrides `Math.random` globally before importing the engine (simplest), or the engine gains `game.rand`.
2. **Price overrides:** a hook to set per-tower base cost and the tier-curve preset before `towers.ts` computes upgrade costs (prototyped as `globalThis.__CM`).
3. **Wave transforms:** apply RBE scale, group shuffle, spacing scale and round swaps to `game.schedule` after construction.
4. **Roster:** pass `Mods.ids` (already supported) for the unlocked set.
5. **Headless audio and visual no-ops:** most effects are already pure data; `audio` must be a no-op under Node.
6. **Fixed-step driver:** call `game.step(1/30)` directly. Never use `update()`, which depends on wall-clock time.

### 9.3 Running

```
npx tsx tools/balance/grids/stage2.ts --workers 16 --runs 400 --out tools/balance/out/stage2.jsonl
python tools/balance/analyze/report.py tools/balance/out/stage2.jsonl > tools/balance/out/stage2-report.md
```

Runs are resumable. A crashed or killed batch skips any `runId` already in the output file.

### 9.4 Speed-ups

- Skip particle and text effect generation under a `headless` flag. This is probably the biggest saving.
- Fast-forward rounds with no balloons on the map.
- End runs early once the outcome is certain: lives at 0, or (for win-rate-only grids) the final boss already cleared.
- Use a coarser step (1/20) after confirming in Stage 0 that it doesn't change results.

---

## 10. Reporting

Each stage produces a markdown report (`report.md`) with:

1. **Headline table:** competent win rate ± CI per difficulty at the recommended settings, against target, marked pass or fail.
2. **Win-rate surface:** difficulty × starting cash × roster, as heatmaps.
3. **Survival curves**, one per difficulty, with wall rounds highlighted.
4. **Health signal table** (§2.3 and §2.4), marked pass or fail.
5. **Value-per-dollar chart** by role, with outliers labelled.
6. **Sensitivity ranking** (Stage 3): top 15 knobs by effect on win rate.
7. **Recommended changes**, each with its predicted effect, ready for a Stage 4 pass.

---

## 11. Acceptance (sign-off)

The game counts as balanced for release when, at the recommended starting cash and roster per difficulty:

- [ ] All Stage 0 checks pass.
- [ ] Competent win rates sit inside the §2.1 bands, in strict order, with non-overlapping CIs.
- [ ] The §2.2 skill brackets hold.
- [ ] All §2.3 frustration signals pass.
- [ ] All §2.4 boredom signals pass.
- [ ] §2.5 shows no unaddressed value-per-dollar outliers.
- [ ] The canary suite is green and wired to run on balance-file changes.
- [ ] Dave has played at least 3 runs per difficulty and agrees the bot curves match his feel.

---

## 12. Known findings to verify first

From the December 2026 prototype simulations (single map, crude bot):

| Finding | Evidence | Stage that confirms or refutes it |
|---|---|---|
| Round-20 wall on Medium | RBE about 470 at round 19 vs about 2,200 at round 20 (Storm Cloud plus Skyship); the bot died at round 20 on Easy and Medium | Stage 1 threat curve, Stage 2 hazard |
| Late income runaway | Medium cumulative income about 4× the cost of a fully maxed board by round 40; partly addressed by the `latePay` taper (×1.0 → ×0.55 over the last 40% of the map) | Stage 2 cash slack |
| Over-strong towers | Oil Slick, Wind Chime, Chrono Field and Arcane Spire hold 3–10× the median RBE per $; prices raised in December 2026, not yet re-measured in full runs | Stage 1 value table |
| Under-performing towers | Cannon and Rocket Pod fail on black balloons (by design); many support towers show 0 standalone value (expected, needs a paired test) | Stage 1, with a support-pair benchmark |
| Upgrade curve change | Tiers are now `[0.5, 1, 2.7, 8.0]` and Legend is 4.5× tier 4, aligned with Bloons TD 6 ratios. The effect on mid-game affordability is unmeasured. | Stage 3, tier-curve factor |

---

## 13. Risks and limits

| Risk | Mitigation |
|---|---|
| The bot isn't a human: it may over-perform at precise placement and under-perform at intuition | Skill brackets (§2.2) plus human calibration (§5.6) |
| A policy family misses a dominant strategy humans would find | The expert preset uses value-greedy search; the dominant-strategy signal (§2.4); a periodic "exploit hunt" with an evolutionary search over build orders |
| Non-determinism from hidden `Math.random` calls or timers (`setTimeout` in `endRound` and `doAuto`) | Stage 0 determinism gate; the harness stubs `setTimeout` to run synchronously or never, as appropriate |
| Compute cost | Staged design; early termination; reduced-grid tuning loop |
| Over-fitting to the 12 sampled maps | Rotate the map sample between tuning iterations; the final acceptance run uses all 50 maps |
| Moments and raiders need player taps (crates, glitches, merchant) | The bot policy includes a "taps moments" flag; both settings are measured |

---

## 14. Out of scope for this plan

Challenges (fixed modifiers), Arcade, the Story twists and hero chapters, Daily runs, roguelite perks, custom and large maps, and multiplayer ghosts. Each needs its own target table later, reusing the same harness.

---

## 15. Open decisions for Dave

| # | Decision | Options | My recommendation |
|---|---|---|---|
| D1 | Rounds per difficulty | A: keep 30/40/50/60 · B: 30 rounds at every difficulty | **B** for the test (cleaner comparison). Decide the product question from the results. |
| D2 | Target win rates (§2.1) | As proposed, or your numbers | Start with the proposal |
| D3 | Roster per difficulty | Fixed per difficulty, or progression-based as today | Measure both; ship progression with a difficulty-specific floor |
| D4 | Events in the main grid | On (realistic) / off (cleaner) | On, plus an off-ablation in Stage 3 |
| D5 | Is a retry allowed in the "competent" definition? | No / up to N | No. Report "win with retries" separately. |
| D6 | Compute | Local machine / cloud batch | Cloud, 32 cores, for Stages 2 and 3 |

---

## 16. Milestones

| # | Deliverable | Depends on |
|---|---|---|
| M1 | `tools/balance` scaffold, `env.ts` (seeded random, stubs), `runner.ts`, Stage 0 passing | — |
| M2 | Policy module with the three presets; Stage 1 benchmarks and report | M1 |
| M3 | Outlier fixes from Stage 1; human calibration of the competent preset | M2 |
| M4 | Stage 2 main grid; recommended cash and roster per difficulty | M3 |
| M5 | Stage 3 sensitivity analysis and tuning handbook | M4 |
| M6 | Tuning iterations until §11 passes | M5 |
| M7 | Canary suite in CI | M4 |
