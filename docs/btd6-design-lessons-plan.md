# Skyburst: BTD6 Design Lessons Plan (from the teemo.dev game-design wiki)

| | |
|---|---|
| **Status** | **Phases 0-5 implemented** (see section 10). Phase 6 (Legend degrees) not built, by decision D2. |
| **Input** | https://teemo.dev/game-design/bloons-td-6/wiki/knowledge/ (the Monkey Knowledge index) and the wiki's design hub, read through these pages: `systems/` `core-loop`, `rounds-and-economy`, `prices-discounts-and-selling`, `towers-and-upgrade-paths`, `support-buffs-and-stacking`, `paragon-power-and-degrees`, `progression-and-meta`, `rogue-legends-runs-and-artifacts`, `quests-challenges-and-rule-sets`, `maps-and-modes`, `bloons-and-properties`. Not read: `heroes`, `paragons-and-late-game`, `presentation-and-live-service`. |
| **Related** | `docs/farm-economy-plan.md` (phases 0-3 shipped in 228cf14), `docs/style-identity-plan.md`, `docs/btd6_*.md` reference notes |
| **Validation** | By reasoning, arithmetic and manual play. The headless balance harness (`tools/balance`) is dropped, so every number below is a **starting value**, not a tuned one. |
| **Goal** | Find the BTD6 design ideas Skyburst has not yet used, judge which ones fit a 30-60 round, 67-tower, 50-map game, and order them into phases that each ship alone. |

---

## 0. Summary

The URL given is the Monkey Knowledge (MK) index: a table of 134 permanent perks. It is a progression system, not design prose, so I followed it into the wiki's "systems" pages, which explain *why* BTD6 is built the way it is. The wiki is third-party analysis of version 56 game data, not Ninja Kiwi documentation (caveats in §9).

**Skyburst has already absorbed most of BTD6's core.** Deterministic rounds, RBE pay, the round bonus `100 + n`, an income taper, tower XP gating, three-path towers with a crosspath rule, sell-back, difficulty price multipliers, a rule-modifier struct (`Mods`), and now the farm economy. So the useful output of this review is a short list of *gaps*, not a rebuild.

| # | BTD6 idea | Skyburst today | Verdict |
|---|---|---|---|
| A | **Income multiplier steps down by round band** (1 / 0.5 / 0.2 / 0.1 ...). Late game is funded by pre-taper investment. | One cliff: pop pay x0.5 after 83% of the run; tower income x0.75 after 83% | **Adapt.** Add a second step and apply the taper to round bonus too. Small. |
| B | **Support buffs are unique-by-name with explicit stack caps**; distinct buffs multiply | `discount`, buff and income auras exist; stacking rules not stated in one place | **Adopt as an audit + rule.** Small. |
| C | **Discounts cap at tier 3**, so they help early tiers and never the late spend | `discount` auras apply to `upgradeCost` with no tier cap (per exploration; verify) | **Adapt.** Small. |
| D | **Sell-back is a summed bonus with a hard ceiling** (`min(0.95, 0.70 + sum)`) | `sellMul = 0.7`, Salvage Yard raises refund share | **Adopt the ceiling** and document it. Small. |
| E | **Rule set as one data structure** (-1 = default) powering challenges, quests, races, user challenges | `Mods` interface already covers many fields, ad hoc | **Adopt, incrementally.** Medium. Biggest long-term payoff. |
| F | **Modes as modifier lists**: Deflation, Half Cash, Double HP MOABs, Reverse, Apopalypse, CHIMPS | Many `Mods` flags, few named, composable modes | **Adopt** a mode layer on top of E. Medium. |
| G | **Least Cash / Least Tiers / Race / Rush** challenge formats | Rush exists (`rush`); others do not | **Adopt** Least Cash and Least Tiers. Small once E exists. |
| H | **Global perks need an off switch** (MK and powers disabled in CHIMPS) | Workshop perks (6) always on | **Adopt** a "Pure" flag, so perks never silently change competitive runs. Small. |
| I | **Several progression clocks**, each rewarding a different habit | Medals, tower XP, heroes, Workshop perks, goals, trophies | **Adapt**: add one slow clock (Mastery) and make goals nudge odd play. Medium. |
| J | **Curses: optional handicaps that pay bonus XP** (Rogue Legends) | Run-mode perks every 10 rounds, no handicap side | **Adopt** in run mode. Medium. |
| K | **Freeplay scaling schedule** (HP multiplier bands, speed steps, stun resistance) | Freeplay only tapers income | **Adapt.** Small-medium. |
| L | **Paragon: sacrifice-to-power with strong diminishing returns** | Legend is a flat x2 / 1.6 buff, one per type | **Optional, large.** Proposed as a spike, not a commitment. |
| M | **Map difficulty is track length and ground near the track**; show it | Tier targets in `mapscore.ts`, briefing screen exists | **Adopt** a "track seconds" readout. Small. |
| N | **Property tests**: each new bloon property tests one damage rule; pierce vs damage alternation | Styled curriculum already teaches one new type per round | **Audit only.** No new system. |
| O | **Hero trials as scripted tutorial quests** | Story mode, guide, coach | **Adapt** as authored mini-quests on top of E. Medium. |

**Recommended order:** D, B, C, H first (rules hygiene, each a few lines, no new UI). Then A, K, M. Then E, which unlocks F, G, O. Then I and J. L last, only if wanted.

**Decisions** are in §8; all were resolved by taking my recommendations (see §10 for what that meant in code). The three that change the plan most are D1 (how far to take the rule-set refactor), D2 (do you want a Legend/Paragon rework at all) and D3 (should perks ever be disabled for ranked or challenge play).

---

## 1. What the wiki teaches (condensed)

Only points that bear on Skyburst. All figures are the wiki's, version 56.

### 1.1 Rounds and economy
- 140 fixed rounds, same every game. Pop cash is `m(n) x sum(count x cash(bloon)) + 100 + n`.
- Income multiplier `m(n)` steps down: 1 (rounds 1-50), 0.5 (51-60), 0.2 (61-85), 0.1 (86-100), 0.05 (101-120), 0.04 (121-140), 0.02 after.
- The wiki's lesson: without the taper, late blimp waves would pay tens of thousands and snowball. With it, **investment before round 50 decides the late game**.
- Farm: $1,250 for ~$80/round, paying back in ~16 rounds. It does nothing against bloons, so it costs defence now.
- Selling returns 70%. Some modes disable selling.
- Freeplay: HP multiplier grows in bands from round 81 (+0.02/round, then 0.05, 0.15, 0.35 ... up to +5 per round past 500), speed has steps, stun resistance starts at 10% from round 149.

### 1.2 Prices and discounts
- One stored base price, difficulty multipliers (0.85 / 1 / 1.08 / 1.2), rounded to the nearest $5 per purchase.
- Discount zones have a fraction, a **stack name**, a **per-name limit** and an optional **tier cap** (the village discounts stop at tier 3). Different names add; same name is capped.
- Sell refund = `spent x min(0.95, 0.70 + sum of bonuses)`. Several sources, one hard ceiling.

### 1.3 Towers and paragons
- Three paths, five tiers, two paths active, one past tier 2. Tier 5 is a role change priced as a mid-game goal (Dart top path: $140, $200, $320, $1,800, $15,000, so tier 5 costs 7x all earlier tiers).
- Throughput `DPS = damage x pierce x count / cooldown` is how the designers justify price (Super Monkey ~10x a Dart's pops for ~12.5x the price).
- Paragon: merge three tier-5s, convert pops, cash, extra tier-5s and upgrades into power, power into a degree 1-100. Cubic cost per degree and a square-root cooldown term mean **several mid-degree paragons beat one degree-100 paragon**.

### 1.4 Support stacking
- Four parts per buff: what it changes, who it reaches, unique or not, stack cap.
- Unique buffs apply once; the stronger wins. **Distinct** buffs multiply. A second Jungle Drums adds nothing, so players spread support out.
- Stacking is allowed only where explicitly capped (Ultraboost x0.96 per stack, cap 10; Central Market +10%, cap 10).

### 1.5 Progression and meta
- Four tracks: rank, tower XP, Monkey Money, achievements. Each rewards a different habit (playing, using a tower, winning, odd goals).
- MK is permanent and global, so it quietly changes difficulty. **The answer is an off switch**, and CHIMPS uses it.
- Powers are consumables; CHIMPS disables them.

### 1.6 Rule sets, modes, Rogue Legends
- One rule-set struct drives challenges, races, quests, boss events and user-made challenges. `-1` means default, so each only sets what it needs.
- Limits isolate skills: lives/round window = length, cash = budget, tower lists and path locks = composition, switches = remove meta progression.
- Modes are modifier lists, so adding one is cheap: `rules(match) = rules(difficulty) U rules(mode)`.
- Rogue Legends: hearts across fights, rarity odds rising with stage, XP shop with linear-in-level price, **curses that pay bonus XP**.

### 1.7 Bloons
- Layers make health readable. Four property bits (Lead, Black, White, Purple) each block damage types. Each new property is a test of one rule, then a combined test (the DDT).
- Pierce beats crowds of children; damage beats thick shells. Round sets alternate the two so balanced defences win.

---

## 2. What Skyburst does today (the parts that matter here)

Citations are from a read of the repo at f2196f7. Items marked **(verify)** were not read line by line.

| Area | Today | Where |
|---|---|---|
| Difficulty | Easy 30 / Medium 40 / Hard 50 / Expert 60 rounds; lives 200/150/100/25; cost x0.85/1/1.08/1.2 | `src/game/maps.ts:29` |
| Compress | `compress = 60 / total` scales pop pay, round bonus and tower income (the latter via `econMul`) | `engine.ts:310`, `:411` |
| Pop tax | `popTaper` is 1.0 until 83% of the run, then 0.5 | `engine.ts:2175` |
| Tower income taper | `econMul` x0.75 after 83% | `engine.ts:411` |
| Round bonus | `round((100 + round) x compress x cashMul x perk.income)` | `engine.ts:944` |
| Selling | `sellMul = 0.7`; Salvage Yard raises refund and adds `scrapPay` | `engine.ts:190`, `:464` |
| Discount | `discount` auras applied in `upgradeCost` | `engine.ts:~387` **(verify tier handling)** |
| Upgrades | 3 paths x 4 tiers; one path to 4, one to 2 | `towers.ts:~830` |
| Legend | One per tower type; damage x2 (x2.5 path 0), 30% faster, +12% range, income x1.6 | `towers.ts:~775-820` |
| Rule struct | `Mods`: cunning, storm, boss, gilded, heist, pool, inject, blocked rocks, towerCap, cats, noUpgrades, rush ... | `challenges.ts:5` |
| Perks | 6 Workshop perks bought with medals; run-mode perks every 10 rounds | `ui/meta.ts:48`, `challenges.ts:233` |
| Freeplay | After the win; only income taper (`max(0.05, 0.2 - 0.03 x ...)`) | `engine.ts:~2175` |
| Map difficulty | Tier targets and a briefing built from the real schedule | `mapscore.ts:50`, `briefing.ts` |
| Rules tab | Encyclopedia tab generated from live data | `ui/RulesContent.tsx` |

Two structural facts to keep in mind:
1. **Round count differs by difficulty** (30-60), so BTD6's absolute round bands (50, 60, 85, 100) must be expressed as fractions of the run, as `popTaper` already does at 83%.
2. **Line endings are mixed** (118 CRLF, 47 LF). See §7.

---

## 3. Proposals

Every number is a starting value. Run position is `f = round / total`.

### 3.1 Tier 1: rules hygiene (small, ship together or alone)

#### P1. Sell-back ceiling (idea D)
- Define `refund = spent x min(0.95, 0.70 + sum(bonus))`. Salvage Yard's refund share becomes one named bonus.
- Today there is one 0.7 plus the Yard, so this is a rename plus a clamp. It matters only for future bonuses (a perk, a hero, a support aura), and gives them a safe slot.
- **Rules tab:** one row, "Refund: 70% base, +bonuses, never above 95%".

#### P2. Buff stacking rule (idea B)
- State and enforce: every aura has `{effect, name, unique, stackLimit}`. Same-name auras do not stack unless `stackLimit > 1`. Different names multiply (cooldown) or add (discount, income), as the wiki does.
- **Work is an audit first:** list every aura in `towers.ts` (discount, speed, range, income, detection), and note which stack today. Record the result in an appendix before changing anything. Decide per aura whether today's behaviour is intended.
- Cap anything that scales with count of cheap towers (a Village-like support stacked 10 times).
- **Risk:** this can nerf strategies players use. Appendix A lists them before any change ships.

#### P3. Discount tier cap (idea C)
- Discount auras apply only to upgrade tiers 1-3 (starting value; Skyburst has 4 tiers, so "tier <= 2" is the analogue of BTD6's "never touches the top two of five").
- The point is the wiki's: discounts should help the early game and not shave the big late spend where most money goes.
- Flat `Bulk Orders` (towers 3% cheaper) stays uncapped; it is a perk, not an aura. Name them differently in the UI.

#### P4. Pure flag for perks (idea H)
- Add `pure: boolean` to a run's rule set. When true: Workshop perks, run-mode perks that are meta (not in-run picks), global abilities from the Supply Drop and Freeze slots, and starting-cash perks are ignored.
- Wire it first to the existing Challenge ladder and weekly gauntlet, so those become comparable between players regardless of Workshop purchases.
- Show a badge on the briefing and the result screen.

### 3.2 Tier 2: economy shape

#### P5. Stepped income taper (idea A)
- Replace the single 83% cliff with a three-band multiplier applied to **pop pay, tower income and round bonus** from one function `incomeMul(f)`:

| Band (`f`) | Pop pay | Tower income | Round bonus |
|---|---|---|---|
| 0 - 0.60 | 1.0 | 1.0 | 1.0 |
| 0.60 - 0.83 | 0.8 | 0.9 | 1.0 |
| 0.83 - 1.0 | 0.5 | 0.75 | 0.85 |

- The 0.83 band edge and its 0.5 / 0.75 values are today's behaviour, so the last band does not change. The new band 0.60 - 0.83 is the only addition, and the round-bonus column is new.
- BTD6 rationale: investment made in the first ~60% should be what funds the end. The wiki's taper cuts hard (to 0.2 at 61% of a 140-round game and to 0.05 by 86%), so Skyburst's proposal is deliberately gentler: a 40-round game has less room to recover from a cliff.
- **Check with arithmetic, not the harness:** for a Medium run (total 40), compute total round bonus before and after; the change should reduce late bonus by roughly 4% of total run income. The Orchard and Reserve numbers (`farm-economy-plan.md` §3) are unaffected, because they already ride `econMul`.
- **Freeplay** keeps its own taper (P6).

#### P6. Freeplay scaling schedule (idea K)
- Past the win, apply per-round HP growth by band instead of only cutting income. Starting values, as a multiplier increment per round past `total`:

| Rounds past win | HP increment per round |
|---|---|
| 1 - 20 | 0.02 |
| 21 - 50 | 0.05 |
| 51 - 100 | 0.15 |
| 101+ | 0.35 |

- Plus a speed step of +10% at 25 past the win and +10% every 50 after, capped at x1.6.
- Optional: stun/slow resistance from 50 past the win, +10% per 50, cap 50%, so freeze towers do not trivialise an endless mode.
- This gives freeplay a defined end (the wiki's own freeplay is effectively a score race), and a place to put a **freeplay leaderboard**.

#### P7. Deflation-style modes (idea F, economy flavour)
- A preset on top of `Mods`: lump start cash (e.g. 10x normal), zero pop pay and round bonus, farms/income towers locked, run ends at a fixed round.
- Teaches the wiki's point (economy vs defence) from the other side: with no income, every purchase is permanent.
- Also: **Half Cash** (income x0.5) and **Double HP Blimps**. These are one-line modifiers once §3.3 exists.

### 3.3 Tier 3: rule sets and modes (the structural bet)

#### P8. One RuleSet struct (idea E)
- Fold `Mods`, `DIFFICULTIES` entries, `diffSettings`, twists and challenge presets into a single `RuleSet` with a `-1`/`undefined` = "use default" convention.
- **Not a rewrite.** Step 1 is a type that *wraps* today's `Mods` plus the difficulty row and exposes one resolver `resolveRules(base, ...overlays)`. Step 2 migrates callers one screen at a time. Step 3 adds the new fields below.
- New fields to add once the wrapper exists, in order of value:
  1. `pure` (P4).
  2. `towerWhitelist`, `towerMax[id]`, `pathLock[id]` (composition challenges: "Ranged only", "no tier 4").
  3. `spendCap` (Least Cash) and `tierCap` (Least Tiers) (P9).
  4. `incomeMul`, `popMul`, `hpMul` by class (Half Cash, Double HP Blimps).
  5. `sellEnabled`, `perksEnabled`, `abilitiesEnabled`.
  6. `startRound` (see below).
- **Start round offset (from BTD6 Hard/Impoppable starting at round 3/6):** a run can begin at round `k` with the cash a normal run would have had, so skipping the easy opening is a difficulty, not a shortcut. Start cash would be `base + sum of expected income for rounds 1..k-1`. This is the one field that needs the schedule, so it goes last.
- **Rules tab** gains a "This run's rules" section generated from the resolved rule set. That makes every mode self-documenting for free.
- Because the share code (`sharecode.ts`, `seedcode.ts`) already encodes runs, a RuleSet can be serialised into it. **User-made challenges** (BTD6 has them) become possible with a small editor: pick map, difficulty, rule fields, share a code. This is a stretch, not part of the phase.

#### P9. Least Cash and Least Tiers (idea G)
- `spendCap`: total of all purchases and upgrades is capped; a bar in the HUD shows it. `tierCap`: sum of upgrade tiers across all towers is capped. Selling does not refund the cap (the wiki's rule: the cap counts spend, not holdings; decide D5).
- Both are pure RuleSet fields, so the work is HUD plus enforcement in `buy` / `upgrade`.
- Starting values: Medium 40-round map, `spendCap` $30,000; `tierCap` 24 tiers.

#### P10. Named mode catalogue (idea F)
Built entirely from RuleSet fields, **no engine work beyond P8**:

| Mode | Rule overlay |
|---|---|
| Deflation | P7 |
| Half Cash | `incomeMul` 0.5 |
| Heavy Blimps | blimp HP x2 |
| Reverse | spawn at end, walk backwards (needs track reversal; `maps.ts` already generates tracks, **verify** feasibility with forks, bridges and rails) |
| Primary Only | `towerWhitelist` = Ranged |
| Pure Run | `pure` + selling off (the CHIMPS analogue; name it for Skyburst's theme) |
| Least Cash / Least Tiers | P9 |

- Each mode is one row in a table plus a title, blurb and a medal slot. Medals per (map x mode) mirror BTD6's medal grid (§1.6) and give the 50 maps a long tail. Decide D4.

### 3.4 Tier 4: progression and runs

#### P11. A slow clock plus odd goals (idea I)
- BTD6 keeps players engaged with clocks of different speeds. Skyburst has medals (per map), tower XP (per tower), heroes (per hero), Workshop perks (fast spend) and goals/trophies. **The missing clock is a global slow one.**
- Proposed **Mastery rank:** XP from every finished run (rounds cleared, difficulty, perfect rounds), with a cumulative curve in the wiki's style (cheap early ranks, steep later: e.g. rank `r` needs `~ 300 x r^1.8` cumulative XP). Each rank gives one cosmetic or one tower-roster slot or one Workshop perk slot, **never raw power** (pairs with P4).
- **Goals that nudge** (the wiki's achievements do this: blimp kills, odd challenges): add 10-15 `goals.ts` entries that reward trying something unusual ("win a map with no tier 4", "win with only Support towers' income", "win Deflation").
- Keep it small. Rank is bookkeeping and display, not a new screen.

#### P12. Curses in run mode (idea J)
- In run mode (perks every 10 rounds), add an opt-in **curse** at run start or at each perk pick: a handicap that pays a score and Mastery XP bonus. Examples with starting values:

| Curse | Effect | Bonus |
|---|---|---|
| Thin Purse | Start cash -30% | +20% run score |
| Armoured | Blimp HP +25% | +25% |
| Hasty | Balloon speed +10% | +15% |
| Silent Market | Round bonus -50% | +20% |
| Locked Hand | No selling | +25% |

- Caps: total bonus 100% (the wiki's curse total is 375% across many curses; Skyburst has fewer so a lower cap).
- Rarity: perk offers can improve with stages cleared (wiki: Rare 15% + 5%/stage, Legendary 1% + 0.5%/stage). Skyburst's run mode has no stages, so use `rarity = base + step x floor(round / 10)`.
- Optional hearts (carry lives between maps in a short campaign chain) is out of scope here.

#### P13. Authored mini-quests (idea O)
- BTD6 uses hero trials and tales as tutorials: scripted, short, one tower family at a time, with a fixed rule set.
- After P8, an authored quest is a RuleSet plus a title, a goal line and a reward. 10 starter quests, one per map style, each teaching one signature balloon and its answer (the style curriculum already knows these, `styles.ts:28`).
- Reward: Mastery XP and a medal. Not a new screen; a section in the Challenges screen.

### 3.5 Tier 5: optional, large

#### P14. Legend degrees (idea L)
- Today Legend is a flat buff. BTD6's Paragon turns sacrifice into a degree, with strong diminishing returns, which gives late-game cash a sink with a choice: one big paragon or several mid ones.
- **Proposed shape (if wanted):**
  - Legend power = pops/200 + 0.5 x cash spent on sacrificed towers/legend cost + 25 per extra tier-4 of the same type (cap each).
  - Degree 1-20 from power with a cubic-ish threshold curve; per-degree +1% damage and pierce, cooldown `/ (1 + 0.01 sqrt(50 (D-1)))`.
  - One Legend per tower type stays; sacrificed towers are consumed.
- **Why it is last:** it is the one proposal with real balance risk, no harness to test it, and a UI cost (a degree meter, a sacrifice picker). It also overlaps `tower XP` as a late-game sink. I recommend deciding D2 before spending more thought here.

---

## 4. Ideas considered and left out

| Idea | Why not |
|---|---|
| **Copy BTD6 prices, XP and rank numbers** | Skyburst's scale differs (needle $200, Gold Mine $1,000, 30-60 rounds not 40-100). Port the *shape*, not the numbers. |
| **Monkey Knowledge as 134 perks** | The lesson is the off switch (P4) and the slow clock (P11), not 134 tiny stats. Six Workshop perks plus Mastery covers it. |
| **Hero Insta-Monkey rosters / Rogue hex map** | A different game. Run mode already holds the roguelite part. |
| **Powers as consumables bought with a currency** | Skyburst has global abilities already; a consumable currency adds a monetisation shape the game does not have. |
| **Fortified / DDT / regrow / camo property matrix** | Skyburst has camo, regen, lead, ceramic. The wiki's lesson is to *test one rule at a time* (§1.7), which the styled curriculum does. Audit in §5, no new system. |
| **Dropping the 5-tier structure to match** | Skyburst's 4-tier design is its own. Keep. |

---

## 5. Audits (no new features, just checks)

1. **Pierce vs damage alternation (idea N).** For each style's curriculum (`styledWaves.ts`), list the rounds that are "crowd" (many low-HP children) and "shell" (few high-HP) and confirm they alternate within a 6-8 round window. Where two shells in a row appear without a crowd between them, note it. Output: a table in an appendix, any edits as separate small commits.
2. **Introduction cadence.** The wiki sees a new threat every 3-5 rounds in the first 40. Skyburst's curriculum allows at most one new type per round with breathers; check no style goes more than ~6 rounds without a new test.
3. **Immunity coverage.** For each of the 67 towers, list damage types and what it can't hurt (lead, camo, black, white, purple analogues). Confirm every style's answer set has at least two towers able to pop each property. This is a table, built from `towers.ts` and `balloons.ts`.
4. **Throughput sanity.** Use the wiki's `damage x pierce x count / cooldown` as a *spreadsheet check* on base stats, and flag towers whose price per throughput is more than 2x off their category's median. No harness; read-only arithmetic.
5. **Track seconds (idea M).** Compute track length / base balloon speed for each of the 50 maps, show it in the briefing as "Red-balloon travel time: 32 s". The wiki ties map difficulty to track length and nearby buildable ground; Skyburst's `mapscore.ts` tier target may already account for this, so first compare the two numbers for rank agreement.

---

## 6. Phases

| Phase | Work | Ships on its own? | Risk |
|---|---|---|---|
| 0 | Audits §5 (read-only) and Appendix A of aura stacking | Yes, docs only | None |
| 1 | P1 sell ceiling, P3 discount tier cap, P2 stack rule (after Appendix A), Rules tab rows | Yes | Low. P2 can nerf builds; gated on appendix review |
| 2 | P5 stepped taper, P6 freeplay schedule, track seconds readout | Yes | Medium. Economy numbers are unvalidated; Medium run arithmetic first |
| 3 | P8 RuleSet wrapper + resolver (no behaviour change), `pure` flag P4 on ladder and gauntlet | Yes | Medium. Touches many callers; wrapper first, migrate one screen at a time |
| 4 | P7 / P9 / P10 modes and challenge formats, per-mode medals (D4) | Yes (needs phase 3) | Low-medium. HUD for spend and tier caps; Reverse is the uncertain one |
| 5 | P11 Mastery rank and odd goals, P12 curses, P13 quests | Yes (P11 and P12 independent) | Medium. Save format change (store version bump and migration) |
| 6 | P14 Legend degrees, only if D2 says yes | Yes | **High.** Balance with no harness, plus new UI |

Each phase is one commit named "Phase N: ...", as in the earlier plans.

---

## 7. Engineering notes

- **Line endings.** 118 files are CRLF, 47 LF, two mixed. Before editing run `git ls-files --eol <file>` and preserve what is there. 228cf14 flipped five files to LF and 1ec9666 had to restore them. After each edit run `git diff --stat` and treat a small change that shows hundreds of lines as a flipped file.
  - Known CRLF: `towers.ts`, `hint.ts`, `intel.ts`, `sprites.ts`, `waves.ts`, `heroes.ts`, `coach.ts`, `ui/GuideContent.tsx`, most of `src/ui`.
  - Known LF: `engine.ts`, `maps.ts`, `challenges.ts`, `types.ts`, `balloons.ts`, `styles.ts`, `ui/meta.ts`, `ui/store.ts`, `ui/RulesContent.tsx`, `ui/GameScreen.tsx`.
  - This plan is a new file, LF, like the other recent plans.
- **Keep the Rules tab and docs in step.** The header comment in `RulesContent.tsx` says to change a rule line when the engine changes. Each phase above lists the rows it adds. Also check `guideData.ts`, `guideExtra.ts`, `coach.ts`, `hint.ts`, `intel.ts`.
- **Save changes.** P11 and P12 add to `Save` (`ui/store.ts`). Add a version bump and a default for missing fields; `backup.ts` export/import must carry them. Round saves (`roundsave.ts`) serialise the object graph generically, but I did not confirm that new engine fields (`spent`, `tierSum`) survive a reload, **verify** when adding them.
- **Premaps.** None of this changes map generation, so `premaps.json` is untouched. If P10 Reverse changes track generation, run `npm run premaps` and commit the JSON.
- **Typecheck.** `npm run tc` after each phase. There are no unit tests.
- **Validation without the harness.** Per the earlier decision to drop `tools/balance`, validation is by arithmetic (a scratch script or spreadsheet) and manual play. This plan includes the arithmetic check for P5 and sanity checks in §5. It does not propose rebuilding the harness.

---

## 8. Open decisions

| # | Question | My recommendation |
|---|---|---|
| D1 | How far to take the RuleSet refactor (P8)? Wrapper only, wrapper plus new fields, or the full migration of every caller? | Wrapper plus new fields. Migrate callers only as screens are touched. The wrapper alone has no player-visible benefit, so do it together with P4 and one new mode. |
| D2 | Do you want Legend degrees (P14) at all? | No for now. Revisit after Phase 5; Mastery and curses give late-game sinks with less balance risk. |
| D3 | Should perks be disabled (Pure) for the ladder and weekly gauntlet by default, or opt-in per challenge? | Default Pure on the weekly gauntlet (a shared competition), opt-in elsewhere. |
| D4 | Medals per (map x mode), as in BTD6's medal grid? | Yes, but only for a short list (Deflation, Pure Run, Heavy Blimps) so 50 maps x modes does not become hundreds of cells. Cap at 3 modes. |
| D5 | Least Cash: do refunds from selling give the cap back? | No. Cap counts total spent, as the wiki does. It keeps the mode simple and stops sell-rebuy loops. |
| D6 | Is P5's gentler taper right, or do you want the wiki's hard cut? | Gentler. A 40-round game cannot recover from a drop to 20% of income at 61%. |
| D7 | Mastery rank rewards: cosmetics only, or roster/perk slots? | Roster slots and cosmetics; no flat stat bonuses (keeps P4 meaningful). |
| D8 | Should I read the three unread wiki pages (`heroes`, `paragons-and-late-game`, `presentation-and-live-service`) before Phase 5-6? | Yes if P14 stays on the table; no otherwise. |

---

## 9. Risks and caveats

- **Source quality.** teemo.dev is third-party and labels its numbers "version 56 data". Some curves are described as checked against in-game measurement. Treat the *shapes* as reliable and the exact numbers as illustrative. Where the page disagrees with the community wiki (Rogue XP total, quest unlock level), it says so.
- **A claim I did not accept.** The wiki says the crosspath rule yields "64 legal builds from 15 upgrades". Counting tiers 0-5 per path with at most one path above tier 2 gives 108, so one of the two is wrong. Nothing in this plan depends on it.
- **No tuning tool.** Without the harness, new numbers (P5, P6, P7, P9, P12) are guesses. Mitigation: ship small steps, start each number conservative, and keep every value as a named constant (as `CASH_PER_RBE` is).
- **Aura nerfs.** P2 and P3 can quietly weaken builds players like. Appendix A exists to show exactly which, before any change.
- **Save compatibility.** Mastery, curses and per-mode medals extend `Save`. A missed migration would lose progress. Version-bump and test import of an old backup.
- **Scope.** This is a lot. Phases 0-2 alone are small and valuable, and the plan is designed so you can stop after any phase.
- **Stale doc.** `farm-economy-plan.md` still says "No game code has been changed" although phases 0-3 shipped in 228cf14. Not changed here; worth fixing separately.
- **Exploration gaps.** Not read in detail: the Orchard Conveyor tier, the hint/coach edits from 228cf14, whether `buffIncome` (farm plan Phase 4) exists (I saw none), and the exact `discount` tier handling. Marked **(verify)** where relevant.

---

## Appendix A: aura stacking audit (filled from `computeBuffs`, `engine.ts`)

The buff pass takes the **maximum** across every tower in range for each aura kind, so no aura kind stacks with itself today. Different kinds combine. This is the BTD6 rule already, so P2 needed documentation, not a change.

| Aura kind (Stats field) | Combines across sources by | Cap | Notes |
|---|---|---|---|
| `buffRate` (fire rate) | max | none | rate = base / (1 + best) |
| `buffDmg` (+damage) | max | none | added to damage, not multiplied |
| `buffPierce` | max | none | |
| `buffRange` | max | none | multiplicative with perks and weather |
| `buffBlimp` | max | none | |
| `haste` (ability haste) | max | none | |
| `grantCamo`, `grantLead` | any (boolean) | n/a | |
| `discount` | max | 35% per tower | now tiers 1-3 only (P3) |
| `refund` (Salvage Yard) | max | 95% (P1) | custom 100% sell setting still allowed |
| `scrapPay` | max | none | flat per sale |
| `auraSlow` (balloon slow) | **not audited** | n/a | read when next touched |

Per-tower rows were not needed: the rule is uniform in code.

## Appendix B: wiki facts used, for reference

| Fact | Value | Page |
|---|---|---|
| Income multiplier bands | 1 / 0.5 / 0.2 / 0.1 / 0.05 / 0.04 / 0.02 at rounds 1-50 / 51-60 / 61-85 / 86-100 / 101-120 / 121-140 / 141+ | `rounds-and-economy` |
| Round bonus | 100 + n | `rounds-and-economy` |
| Difficulty price multipliers | 0.85 / 1 / 1.08 / 1.2 | `prices-discounts-and-selling`, `maps-and-modes` |
| Price rounding | Nearest $5 per purchase | `prices-discounts-and-selling` |
| Sell refund | `spent x min(0.95, 0.70 + sum)` | `prices-discounts-and-selling` |
| Discount tier cap | Village discounts stop at tier 3 | `prices-discounts-and-selling` |
| Hard / Impoppable start round | 3 / 6 | `maps-and-modes` |
| Impoppable | Hard + price factor 1.111 (1.2 total), 1 life, MM x1.5 | `maps-and-modes` |
| Deflation | start $20,000, no income, farm locked, ends 60 | `maps-and-modes` |
| Ultraboost | cooldown x0.96 per stack, cap 10 | `support-buffs-and-stacking` |
| Paragon degree curve | `P_min(D) = round((50D^3 + 5025D^2 + 168324D + 843000)/600)` | `paragon-power-and-degrees` |
| Paragon cooldown | `r_D = r_1 / (1 + 0.01 sqrt(50(D-1)))` | `paragon-power-and-degrees` |
| Rogue rarity | Rare 15% + 5%/stage, Legendary 1% + 0.5%/stage | `rogue-legends-runs-and-artifacts` |
| Rogue XP shop cost | `c_k = c_0 (1 + 0.25(k-1))` | `rogue-legends-runs-and-artifacts` |
| Rule set | -1 = default; limits, switches, price factors | `quests-challenges-and-rule-sets` |


---

## 10. Implementation record (what shipped, and where it differs from the plan)

Decisions taken: D1 wrapper plus new fields, D2 no Legend degrees, D3 perks off for competitive runs, D4 three medal modes, D5 caps count what you bought, D6 gentler taper, D7 roster slots only, D8 not needed. Existing saves do not need migrating (you chose a full reset), so no version bump or migration code was written.

| Phase | Commit subject | Shipped |
|---|---|---|
| 1 | Phase 1: sell refund cap, discount tier cap, stacking rule documented | `REFUND_CAP` 0.95 and `DISCOUNT_TIER_CAP` 3 in `towers.ts`; `refundShare()` and the capped `upgradeCost` in `engine.ts`; Salvage Yard "Total Recall" now keeps the 95% cap and pays +$100 per sale; Rules tab rows (Selling, Aura discounts, Stacking rule); guide text |
| 2 | Phase 2: stepped income bands, freeplay schedule, road time | `incomeBand()` with pop pay x1/0.8/0.5, tower income x1/0.9/0.75, round bonus x1/1/0.85 at 0-60% / 60-83% / 83%+ of the run; freeplay HP bands and speed steps; "road N s for a red balloon" in the briefing |
| 3 | Phase 3: rule switches on Mods | `pure`, `noSell`, `noIncome`, `spendCap`, `tierCap`, `bonusMul` on `Mods`; enforcement in `engine.ts`; chips; HUD readout of spend and tier limits; sell buttons disabled when selling is off |
| 4 | Phase 4: mode catalogue | `src/game/modes.ts` (7 modes), a Modes tab in Challenges with map picker, medals for three modes, Rules section, trophies |
| 5 | Phase 5: Command Rank, curses, quests | `src/game/command.ts`, `quests.ts`, curses in `challenges.ts`, Quests tab, curse picker in Perk Run, Command XP on the end screen, 11 trophies |

### Differences from the plan, with reasons

- **No separate `RuleSet` type or resolver (P8).** `Mods` already carried most of the planned fields (`cashMul`, `popMul`, `hpMul`, `startCash`, `towerCap`, `cats`, `ids`, `noUpgrades`, `rounds`, `lives`), so a wrapper would have added indirection and no behaviour. The new fields were added to `Mods` directly. That is the same outcome as D1's "wrapper plus new fields" without a layer that does nothing.
- **Pure (P4) is mostly already true.** Workshop perks are only applied on campaign runs (`GameScreen.tsx`, `if (chal || daily) return`), so the ladder, weekly gauntlet, daily and every mode are already pure. The flag is therefore a label plus the Pure Run mode (no selling); Command Rank roster slots also apply only to campaign maps. D3 is satisfied without a behaviour change on the gauntlet.
- **Discount cap wording (P3).** The plan text was ambiguous. Implemented as: aura discounts apply while buying tiers 1-3; tier 4 and the Legend are never discounted (the purpose the plan states).
- **Total Recall (P1).** The 95% ceiling would have made the old "100% refund" tier meaningless, so that tier now pays a flat $100 per sale instead.
- **Freeplay HP (P6).** The code already grew HP by 8% of base per round, so the plan's gentler 2% start would have been a silent nerf. Bands are 8% / 12% / 25% / 50% per round (20 / 30 / 50 / open rounds). Stun resistance was not built.
- **Mastery renamed Command Rank (P11).** "Mastery" already names a map-clear bitmask in `progress.ts`. Cosmetic rewards were not built; ranks give starting-roster towers only (D7).
- **Odd-play goals (P11).** Most of the planned goals already exist as trophy counters (`min8`, `noUp`, `noSell`, `only:<category>`). Added a "Modes, Curses and Quests" trophy group (11 trophies) instead of new per-round goals.
- **Curse rarity scaling (P12) not built.** Run-mode perks have no rarity tiers, so there was nothing to scale. Five curses shipped with a +100% bonus cap.
- **Quests (P13)** are generated from the style table (20 rounds, Easy, the style's starting roster, its own curriculum). Completion is a flag per quest, not stars.

### Not done

- **Start-round offset** (P8 last field): needs the schedule to price skipped rounds. Deferred.
- **Reverse mode** (P10): track reversal with forks, bridges and rails is not trivial. Deferred.
- **Stun/slow resistance in freeplay** (P6 optional).
- **Phase 0 audits 1-4** (pierce/damage alternation, introduction cadence, immunity coverage, throughput sanity). Only Appendix A was done. These are read-only and can be run any time.
- **Phase 6 Legend degrees**: not built, per D2.
- **No gameplay was run.** The only checks were `npm run tc` and `npm run build`. Every number is an untuned starting value (Deflation $9,000 over 25 rounds, Least Cash $12,000, Least Tiers 16, curse bonuses, rank curve). Deflation and Least Cash in particular need a manual play-through.
