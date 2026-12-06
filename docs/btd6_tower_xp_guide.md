# Bloons TD 6: Tower XP and Round Experience — Detailed Guide

**Subject:** How Bloons TD 6 calculates experience earned at the end of each round, distributes Tower XP, and modifies rewards for map difficulty and Freeplay.

**Reference date:** 4 December 2026  
**Scope:** Standard BTD6 tower progression. Values below describe the normal round-XP system; special events, challenge rules, and future patches may introduce exceptions.

---

## 1. The core idea

Bloons TD 6 does **not** award Tower XP according to how many bloons a tower pops or how much damage it deals. Instead, each completed round creates a fixed XP pool. That pool is divided among the tower types currently represented in the player's defence, in proportion to the amount of money invested in each tower type.

In practical terms:

- Completing a later round generally creates a larger XP pool than completing an early round.
- A tower type receives a larger share when more money has been invested in that type.
- Upgrades count because they increase the amount invested in that tower type.
- Multiple towers of the same type are aggregated together; the game does not simply give each individual tower an equal share.
- Heroes are excluded from the tower-type investment split and use a separate Hero XP progression calculation.
- Pops, damage, attack speed, and kill count do not determine Tower XP.

This makes Tower XP a measure of **deployment and investment**, rather than combat contribution.

## 2. The base XP pool for each round

The base XP amount is determined by the round number. It increases in three linear stages:

| Round range | XP formula | Increase from previous round | Key values |
|---|---|---:|---|
| 1–20 | `20 × round + 20` | +20 per round | Round 1 = 40; round 20 = 420 |
| 21–50 | `40 × round − 380` | +40 per round | Round 21 = 460; round 50 = 1,620 |
| 51 onward | `90 × round − 2,880` | +90 per round | Round 51 = 1,710; round 100 = 6,120 |

Here, `round` is the current round number.

### Selected round values

| Round | Base XP pool |
|---:|---:|
| 1 | 40 |
| 2 | 60 |
| 5 | 120 |
| 10 | 220 |
| 20 | 420 |
| 21 | 460 |
| 25 | 620 |
| 30 | 820 |
| 40 | 1,220 |
| 50 | 1,620 |
| 51 | 1,710 |
| 60 | 2,520 |
| 80 | 4,320 |
| 100 | 6,120 |

The progression accelerates as the game advances. A round-100 base pool is 153 times the round-1 pool (6,120 ÷ 40).

> **Formula clarification:** The consistent round-21 and round-50 values imply an increase of **40 XP per round** during rounds 21–50. Some reference tables have displayed a conflicting “+50” description, but that does not agree with the formula or the listed values. The formula used here gives round 21 = 460 and round 50 = 1,620.

## 3. How the pool is divided among tower types

At the end of a round, the game distributes Tower XP according to each tower type's share of the total money invested in the placed towers.

Conceptually:

```text
Tower-type XP = Round XP pool × (Money invested in that tower type ÷ Money invested in all placed towers)
```

### Worked example

Suppose the player has invested the following amounts:

| Tower type | Money invested | Share of total investment |
|---|---:|---:|
| Dart Monkey | $2,000 | 20% |
| Ninja Monkey | $4,000 | 40% |
| Alchemist | $3,000 | 30% |
| Monkey Village | $1,000 | 10% |
| **Total** | **$10,000** | **100%** |

Round 40 generates a base XP pool of 1,220. Before any applicable bonuses or modifiers, the proportional allocation is:

| Tower type | Calculation | XP share |
|---|---:|---:|
| Dart Monkey | 1,220 × 20% | 244 |
| Ninja Monkey | 1,220 × 40% | 488 |
| Alchemist | 1,220 × 30% | 366 |
| Monkey Village | 1,220 × 10% | 122 |
| **Total** |  | **1,220** |

The example uses whole-number shares so no rounding ambiguity arises.

### What this means in practice

- If a player has several Dart Monkeys, their investment is combined into the Dart Monkey total.
- Buying more towers of a type increases that type's share of future round XP.
- Upgrading an existing tower increases the investment attributed to its type.
- A support tower can earn XP even if it never pops a bloon, as long as it is part of the placed defence and has investment attributed to it.
- A tower type that is not deployed does not receive a share of that match's Tower XP pool.

The important strategic lever is therefore **how the player distributes spending across tower types**.

## 4. Map difficulty multipliers

The map's difficulty category increases the XP pool. These are **map-category** multipliers, not the Easy, Medium, Hard, or Impoppable game-mode price modifiers.

| Map category | XP multiplier | Example: round 40 pool |
|---|---:|---:|
| Beginner | 1.00× | 1,220 |
| Intermediate | 1.10× | 1,342 |
| Advanced | 1.20× | 1,464 |
| Expert | 1.30× | 1,586 |

The map multiplier is applied to the round reward before the Tower XP pool is divided among tower types. Thus, all tower types receive a proportionally larger share while retaining the same investment percentages.

For example, in the round-40 investment example above, the Ninja Monkey represents 40% of the investment. On an Expert map, its share would be 40% of the 1,586 adjusted pool, or approximately 634 XP before any further applicable modifiers and game rounding.

## 5. Freeplay XP reductions

When the player wins the selected game mode and chooses to continue, the game enters Freeplay. Tower XP and Rank XP are reduced in Freeplay. Hero XP is not reduced by these Freeplay XP cuts.

The commonly documented Freeplay Tower XP schedule is:

| Game state | Tower XP / Rank XP reward |
|---|---:|
| Before Freeplay | 100% of normal round XP |
| Freeplay through round 100 | 30% of normal round XP |
| Freeplay after round 100 | 10% of normal round XP |

The exact round on which Freeplay begins depends on the mode's normal victory round. For the standard modes:

| Standard mode | Normal victory round | First Freeplay round |
|---|---:|---:|
| Easy | 40 | 41 |
| Medium | 60 | 61 |
| Hard | 80 | 81 |
| Impoppable / CHIMPS | 100 | 101 |

### Examples

For a standard Medium game:

- Round 60 is still part of the normal game and uses the full XP rate.
- Round 61 is the first Freeplay round and earns 30% of its normal Tower XP pool.
- Round 100 is still in the 30% Freeplay band.
- Round 101 and later use the 10% band.

For an Impoppable or CHIMPS game, Freeplay begins at round 101, so the first Freeplay round is already beyond round 100 and falls in the 10% band.

Using the base values:

| Round / state | Base round XP | Freeplay factor | Effective Tower XP pool before map/other bonuses |
|---|---:|---:|---:|
| Round 60, Medium before Freeplay | 2,520 | 100% | 2,520 |
| Round 61, Medium Freeplay | 2,610 | 30% | 783 |
| Round 100, Medium Freeplay | 6,120 | 30% | 1,836 |
| Round 101, Medium Freeplay | 6,210 | 10% | 621 |
| Round 101, Impoppable / CHIMPS Freeplay | 6,210 | 10% | 621 |

The base XP formula continues to rise, but the Freeplay reduction can more than offset that increase.

## 6. Monkey Knowledge and other XP modifiers

The **Monkey Education** Monkey Knowledge point is documented as increasing XP earned by monkeys by 8%. It should be considered separately from the map-category multiplier and the Freeplay reduction.

A useful way to think about the calculation is:

1. Determine the base XP for the completed round.
2. Apply the relevant map-category modifier.
3. Apply the applicable Freeplay reduction, if the match is in Freeplay.
4. Apply applicable XP bonuses, such as Monkey Education, according to the game's current rules.
5. Divide the resulting Tower XP pool among tower types according to their investment shares.

This ordering is a conceptual description of the modifiers; the game handles its own internal rounding. For precise in-game totals, use the XP displayed by the game rather than assuming every intermediate calculation retains a fraction.

## 7. Tower XP, Hero XP, and Rank XP are different things

The round progression figures are often described generally as “round XP,” but they feed different progression tracks:

| Progression track | How it works |
|---|---|
| Tower XP | The round pool is divided among the deployed tower types by investment share. It contributes to permanent tower upgrade unlock progression. |
| Hero XP | Heroes gain XP through their own progression system. Hero XP is not divided using the tower-investment percentages. Different heroes can require different amounts of XP to level. |
| Rank XP | Contributes to the player's account rank. It is not the same thing as a particular tower's XP balance. |

The Freeplay reductions specifically affect Tower XP and Rank XP; Hero XP is not subject to those cuts according to the cited references.

## 8. Co-op considerations

In co-op, the round's Tower XP pool is shared among players and distributed in relation to the money invested in towers. A player's share is therefore linked to their contribution to the total tower investment, rather than being an automatic equal split between players.

This gives co-op players an incentive to understand who is funding which parts of the defence. The exact displayed allocation can depend on each player's deployed investment and the game's current co-op implementation.

## 9. What does *not* determine Tower XP?

| Gameplay factor | Determines Tower XP? |
|---|---|
| Number of bloons popped | No |
| Damage dealt | No |
| Number of kills | No |
| Attack speed | No |
| Whether a tower is a damage dealer or support tower | No, not directly |
| Amount invested in a deployed tower type | Yes |
| Round completed | Yes |
| Map category | Yes |
| Freeplay status | Yes |
| Applicable Monkey Knowledge XP bonuses | Yes |

This is why an Alchemist, Village, or other support tower can still earn XP without being responsible for many or any pops. Conversely, a high-damage tower does not receive extra XP merely because it does most of the killing.

## 10. Why this is effective game design

BTD6's approach links long-term progression to a decision the player is already making: where to spend money.

### It rewards deliberate investment

Players who want to unlock a particular tower's higher upgrades can deliberately allocate more of their defence budget to that tower type. They do not need to engineer last hits or repeat a specific combat action.

### It does not favour high-damage units

If XP were awarded by pops or damage, fast-firing or high-damage towers could dominate progression. Investment-based allocation avoids much of that bias and lets support units progress too.

### It creates a strategic trade-off

Concentrating spending in one tower type accelerates that type's XP share. Diversifying the defence gives the player more tactical options, but divides the XP pool among more tower types.

### It rewards harder maps

The map-category multiplier encourages players to move beyond Beginner maps as their skill improves. Higher difficulty provides more XP, but also increases the challenge of completing the map.

### It controls late-game farming

The Freeplay reductions prevent players from treating extremely long Freeplay sessions as an unrestricted source of Tower XP and Rank XP.

## 11. Applying the idea to another tower-defense game

For a game such as Ashfall Wardens, this is a strong model for unit progression. A simplified implementation could use:

```text
unit_type_xp = wave_xp_pool × (unit_type_investment / total_unit_investment)
```

Possible design choices:

- **Wave XP pool:** Increase the amount awarded as waves progress, perhaps in staged linear bands rather than a simple fixed amount.
- **Investment basis:** Count the purchase and upgrade costs of deployed units, grouped by unit type.
- **Hero or commander progression:** Keep this separate from unit-type XP so that a hero does not consume a share of the unit XP pool.
- **Challenge modifier:** Reward harder maps or difficulty settings with a modest XP multiplier.
- **Endless-mode control:** Reduce progression rewards after the intended campaign endpoint.
- **Optional combat contribution:** If desired, add a separate mastery or achievement track based on kills, damage, healing, or support actions. Keep that separate from the investment-based unlock XP so that support units are not disadvantaged.

The main lesson is that the player can influence which unit families progress fastest through normal strategic spending decisions. That makes progression understandable, predictable, and connected to gameplay rather than requiring a separate grind mechanic.

---

## Sources and further reading

The formula and mechanics are drawn from community-maintained BTD6 references and third-party analyses of the game's data. Some references can lag behind game updates, so treat this as a researched mechanics guide rather than an official Ninja Kiwi specification.

1. [Bloons Wiki – Experience Points](https://bloons.fandom.com/wiki/Experience_Points) — BTD6 round XP progression, investment-based tower distribution, map-category bonuses, and Freeplay reductions.
2. [Bloons Wiki – Experience Point Farming](https://bloons.fandom.com/wiki/Experience_Point_Farming) — XP allocation by tower investment and examples of farming strategies.
3. [Bloons Wiki – Map Difficulty](https://bloons.fandom.com/wiki/Map_Difficulty) — Map-category effects, including Tower XP bonuses.
4. [BTD6 Rounds – Topper64](https://topper64.co.uk/nk/btd6/rounds/) — Round XP values and round-by-round data. Note: its current summary text has a conflicting “+50” description for rounds 21–50; the formula and example values used in this guide follow the +40 progression, which yields 460 XP at round 21 and 1,620 XP at round 50.
5. [Game Design Lab – Rounds and economy](https://teemo.dev/game-design/bloons-td-6/systems/rounds-and-economy/) — Analysis of the round script, game economy, and Freeplay structure.
6. [Bloons Wiki – Heroes](https://bloons.fandom.com/wiki/Heroes_(BTD6)) — Hero XP and leveling distinctions.
7. [Bloons Wiki – Monkey Knowledge](https://bloons.fandom.com/wiki/Monkey_Knowledge_(BTD6)) — Monkey Education and other knowledge bonuses.
8. [True Steam Achievements – Life Experience](https://truesteamachievements.com/a2636625/life-experience-achievement) — A recent explanation of the investment-based Tower XP allocation and round formula.

**Formula cross-check:** The round 21–50 formula used here is `40 × round − 380`, not `50 × round − 380`. It produces the documented sequence 460, 500, 540 … 1,620 XP. The latter formula would produce 670 XP at round 21 and is inconsistent with the other cited values.
