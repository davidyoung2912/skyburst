# Bloons TD 6: A Deep Dive into Gameplay Balance, Economy, Progression and Round Design

**Research snapshot:** 4 December 2026  
**Reference game:** *Bloons TD 6* (BTD6)  
**Baseline ruleset:** Single-player, Standard mode, Medium difficulty (the closest equivalent to “Normal”)  
**Primary question:** How does BTD6 coordinate its economy, tower costs and progression, upgrade system, scripted enemy waves and maps so that a standard game is challenging but learnable?

---

## Executive summary

BTD6's balance is not produced by one hidden difficulty formula. It is the result of several systems working together:

1. **The standard rounds are authored, not randomly generated.** The normal round set prescribes bloon groups, counts and spawn timing. The same Standard round sequence is used on every map; map difficulty is primarily expressed through track layout and tower placement constraints.
2. **The player begins with a controlled amount of money.** Medium starts at **$650**, awards cash when bloon layers are popped, and pays an end-of-round bonus of **$100 + the round number**. The player normally has to earn the funds for each next improvement.
3. **There is no general performance-combo multiplier.** Normal play does not award a growing multiplier for a streak, flawless round or high score. The core reward is deterministic pop cash. Leaks cost lives and also mean the player did not collect the cash for those layers. Special towers and abilities can add their own income mechanics.
4. **Pop income is deliberately throttled after round 50.** The standard pop-income multiplier falls from 100% to 50% on round 51, then to 20%, 10%, 5%, 4% and finally 2% in later bands. This prevents late-game waves from funding an unlimited defensive snowball and makes early economic investment consequential.
5. **Tower base prices span a large range.** On Medium, the base roster ranges from the $200 Dart Monkey to the $2,500 Super Monkey. Cheap towers give the player a way to start; expensive towers require a plan and several rounds of saving.
6. **Account unlocks and in-match purchases are separate.** Player rank unlocks the tower roster over time. Each tower then earns its own XP to unlock its 15 upgrades. In a match, cash is still required to buy any unlocked upgrade.
7. **The three-path upgrade system is a major balance constraint.** A tower has three paths of five tiers, but only two paths can be used and only one can go above tier 2. A Tier-5 upgrade is therefore both a large cash commitment and a specialized role choice.
8. **Round design teaches counters before combining them.** New bloon properties appear in a deliberate order: faster colours, Black/White/Purple immunities, Camo, Lead, Rainbow, Ceramic, then MOAB-class threats. Later rounds combine these properties into dense tests.
9. **Medium's normal victory condition is round 60.** The player has 150 lives, standard prices, $650 starting cash and 10% faster bloons than the base speed. The first BFB arrives on round 60. Rounds 61–140 are the continuing standard script for Freeplay or for harder modes, not the Medium win target.
10. **Map difficulty is a separate challenge axis.** Beginner maps give longer, more forgiving firing opportunities and more buildable ground. Advanced and Expert maps tend to compress the track, split paths, restrict placement or block line of sight. Water towers are only useful where water exists. Standard bloon waves do not become stronger simply because a map is Expert.

The design result is a game that controls the player's *time*, *cash*, *coverage*, *damage types* and *upgrade choices* rather than relying on random difficulty spikes. It gives a new player enough room to learn the basic loop, then introduces a new reason to rethink the defence every few rounds.

## 1. Scope, terminology and important caveats

### 1.1 Why BTD6 and what “Normal” means

“Balloon Tower Defense” can refer to several games in the series. This report uses **Bloons TD 6**, the modern entry with the broadest tower roster, hero system, upgrade crosspaths and published round data. The standard difficulty called **Medium** is treated as the practical Normal baseline.

The baseline used throughout is:

- Single-player.
- Standard round set, not Alternate Bloons Rounds (ABR), Apopalypse, Deflation, Half Cash, CHIMPS or a challenge with custom rules.
- Medium difficulty.
- No assumed use of powers, cash drops or special event relics.
- A player who has unlocked the relevant tower and upgrade through account progression. A new account may have fewer options.

### 1.2 Three layers of progression

It is important not to mix up these three systems:

| System | What it controls | How it progresses |
|---|---|---|
| **Player/account rank** | Which towers, heroes and Monkey Knowledge options are permanently available | Account XP earned across games |
| **Tower XP** | Which upgrades for a particular tower are permanently unlocked | Tower XP earned by using that tower in games |
| **In-match cash** | Which towers and already-unlocked upgrades can be bought in the current defence | Pop cash, end-of-round bonuses and special income sources |

A player can have enough account rank to place a tower but not have all of its upgrades unlocked. Conversely, an upgrade may be unlocked permanently but still be unaffordable during a particular round.

### 1.3 Version and data notes

The detailed rules and pricing cross-checks in the Game Design Lab reference pages are based on **game-data version 56**. The BTD6 Open Data round visualizer currently identifies its round set as **version 57.4**. I use the version-56 extracted tables where a complete table is available, and point to the version-57.4 visualizer for current round-by-round verification. Patch updates can change a tower's price, attack values or a small number of round details; treat listed values as a documented snapshot rather than a guarantee that every future patch will preserve them.

The 140-round table later in this report is an aggregate table: it gives the number of bloons sent, the round's Red Bloon Equivalent (RBE), and the nominal cash earned if all bloons are popped. It does **not** replace the underlying group table, which separately records exact bloon types, group counts and spawn timing. A direct link to that group-level data is provided in the Sources section.

---

## 2. The baseline rules for a Medium game

| Rule | Medium / Normal baseline | Why it matters |
|---|---:|---|
| Starting cash | **$650** | Forces an opening purchase decision; does not allow the player to buy every preferred starting unit |
| Starting lives | **150** | Gives a buffer for small leaks, but not for a whole MOAB-class bloon |
| Tower price multiplier | **1.00×** | Base prices are the reference prices |
| Bloon speed multiplier | **1.10×** | Bloons move 10% faster than the base data speed |
| Starting round | **1** | Full early-game teaching sequence is played |
| Victory | **Complete round 60** | A Standard Medium run is not required to defeat the round-100 BAD |
| Sell-back | **70%** of eligible tower value | Allows some tactical correction, but makes repeated buying and selling costly |
| End-of-round bonus | **$100 + current round number** | Guarantees a baseline stream of money even in a low-RBE round |

The starting cash is the same across Easy, Medium and Hard. It is the other modifiers that make the same $650 buy less or more: Easy towers are cheaper, while Hard towers cost more and bloons move faster.

| Setting | Start cash | Lives | Price multiplier | Bloon speed | Starts at | Win after |
|---|---:|---:|---:|---:|---:|---:|
| Easy | $650 | 200 | 0.85× | Base | 1 | 40 |
| **Medium** | **$650** | **150** | **1.00×** | **1.10×** | **1** | **60** |
| Hard | $650 | 100 | 1.08× | 1.25× | 3 | 80 |
| Impoppable | $650 | 1 | 1.20× effective | 1.25× | 6 | 100 |

Impoppable is effectively a Hard-based ruleset with a further price increase, one life and a longer objective. It is not simply Medium with more rounds.

**A useful interpretation:** Medium is forgiving in the *life budget* and the *cost of units*, but it is not slow or passive. Bloons move faster than their base data speed, the player has a finite opening budget, and later rounds introduce damage-type counters that expose a poorly diversified defence.

---

## 3. The in-game economy

### 3.1 Where money comes from

In a normal Standard game there are three main economic channels:

1. **Pop cash:** popping bloon layers pays money. In the simplest case, a popped layer is worth $1. Some bloons have special cash rules, so RBE and cash are not identical measures.
2. **End-of-round cash:** after round *n* is completed, the player receives **$100 + n**. Round 1 therefore pays $101, round 40 pays $140 and round 60 pays $160.
3. **Dedicated income systems:** Banana Farms, trade routes, certain heroes, traps, support upgrades and temporary abilities generate additional income.

The standard-round cash formula can be written as:

```text
Cash earned in round n
  = (round's eligible pop cash × pop-income multiplier for round n)
    + (100 + n)
```

The key term is **eligible pop cash**, not raw RBE. RBE measures how much damage/layer value a wave represents; it is not always the number of dollars it pays. For example, a Ceramic's shell and the child bloons it releases do not pay in a perfectly one-to-one relationship with the Ceramic's RBE.

### 3.2 Pop cash is throttled as the game progresses

The standard pop-income multipliers are:

| Rounds | Pop cash multiplier | Practical meaning |
|---|---:|---|
| 1–50 | 100% | Early and middle rounds pay their full eligible pop cash |
| 51–60 | 50% | The player receives only half of eligible pop cash |
| 61–85 | 20% | Freeplay / later-game pop cash is sharply reduced |
| 86–100 | 10% | Only a small fraction of pop cash remains |
| 101–120 | 5% | Later-game income is mostly not coming from popping |
| 121–140 | 4% | Very little pop cash is paid |
| 141+ | 2% | The late endless game is not intended to self-fund from pops |

This is one of the most important balancing mechanisms in BTD6.

A concrete example is the transition from round 50 to round 51. Under the published round-data snapshot, round 50 contains **3,540 RBE** and yields about **$3,016** if fully popped. Round 51 is a harder composition by RBE, at **2,030 RBE** in that particular schedule? More importantly, its pop income is already halved; its recorded total payout is about **$1,098**. The important comparison is the change in multiplier, not an assumption that every later round is strictly larger in RBE than the one before it. (The precise cash figure can differ by a dollar between data snapshots.)

The taper prevents a simple exploit: build just enough defence to survive, let huge late waves pop, and use their full value to finance an ever-growing defence. Instead, the player is encouraged to build economic assets *before* the income taper, then use that investment to afford the defences required later.

### 3.3 No general performance-combo multiplier

There is **no general combo multiplier** that rewards a player for popping bloons quickly, popping many bloons without a leak, or chaining rounds together. Standard BTD6 does not have an ordinary “perfect round ×1.5”, kill streak, or chain-combo economy.

Performance matters in more direct ways:

- A bloon that is popped pays its eligible pop cash.
- A bloon that leaks does not provide the cash that would have been earned by popping its layers and also costs lives.
- If the player survives the round, the end-of-round bonus is paid regardless of how many bloons were popped, although the lost lives remain lost.
- The player can choose when to start the next round (unless using auto-start), so they can spend and plan between rounds.

There are special-case income mechanics that can look like multipliers, but they are **tower or ability effects**, not a global performance combo:

- **Benjamin – Syphon Funding:** an activated ability temporarily increases the cash paid for affected pops (the effect is stronger at higher hero levels). Benjamin also produces recurring income and has a bloon-skimming mechanic.
- **Bloon Trap:** an Engineer upgrade traps bloons and pays additional cash when the trap is collected; it is an active income mechanic tied to the trapped bloons.
- **Desperado:** its bounty/marked-target mechanics can produce extra cash from selected targets.
- **Banana Farms and trade income:** generate cash on a schedule rather than relying on normal pop cash.
- **Thrive and Cash Drop:** powers add temporary or immediate economic help and are excluded from a no-powers baseline.

So, when modelling BTD6's ordinary economy, do not implement a global performance multiplier. Model the per-bloon reward, round bonus, round-specific pop-income taper and any special income-producing units separately.

### 3.4 Dedicated income: investing to earn later

The Banana Farm is the clearest demonstration of BTD6's investment model.

A base Banana Farm costs **$1,250** on Medium and produces four bananas per round worth $20 each: **$80 per round**. Ignoring collection risk and upgrades, it takes roughly **16 rounds** to earn back its purchase price. Its upgrade paths increase output, add a bank that stores money and earns interest, or pay money directly at intervals. Tier-5 farms include Banana Central, Monkey Wall Street and Monkey-Nomics.

This purchase has an opportunity cost: the $1,250 spent on a farm is not spent on a tower that damages bloons. An early farm can improve the later economy, but it must be protected by a defence that can survive while the farm is not contributing to damage.

Other notable income models include:

| Source | Income pattern | Strategic trade-off |
|---|---|---|
| Banana Farm | Scheduled output, banks or direct payout depending on path | Strong compounding / delayed return; costs early defensive power |
| Monkey Buccaneer trade path | Generates income per round and benefits from multiple trade ships and upgrades | Requires water placement and a large up-front investment |
| Benjamin | Recurring income and bloon-related cash effects | Uses the one hero slot and contributes less direct popping than a damage hero |
| Engineer Bloon Trap | Captures bloons and pays when collected | Requires suitable placement and collection timing; also provides defence |
| Monkeyopolis | Converts nearby farms into a larger support-economy structure | Requires a Village investment and a carefully arranged farm cluster |
| Temporary powers | Immediate cash or temporary income increase | Consumable / optional; not part of the baseline balance assumption |

Income is therefore a *strategic choice*, not a free reward for being good at combat. The player trades near-term defensive strength for a greater ability to buy late-game towers.

### 3.5 Selling, discounts and economic friction

The normal sell-back rate is **70%**. This means a player can correct some mistakes or reposition their economy, but a tower cannot be treated as a zero-cost temporary rental. Selling a tower at a loss discourages constantly rebuilding the entire defence every round.

Monkey Knowledge and tower synergies can change the economics. Examples include a small improvement to sell-back, discounts for nearby towers and upgrades, or a starting-cash boost. These are persistent account advantages and are not part of a clean no-knowledge comparison. CHIMPS disables selling, income beyond pops, Monkey Knowledge and powers specifically to create a tightly constrained challenge mode.

---

## 4. Tower roster, base pricing and permanent unlocking

### 4.1 Four tower classes

The current roster data lists 26 standard towers in four classes. The classes are more than a menu grouping: they organize special modes and Monkey Knowledge, and they help make tower roles legible.

| Class | Main design role | Towers |
|---|---|---|
| Primary | Generally accessible, often cheap; many have shorter range or focused jobs | Dart Monkey, Boomerang Monkey, Bomb Shooter, Tack Shooter, Ice Monkey, Glue Gunner, Desperado |
| Military | Long-range, map-wide, water, aerial or special targeting options | Sniper Monkey, Monkey Sub, Monkey Buccaneer, Monkey Ace, Heli Pilot, Mortar Monkey, Dartling Gunner |
| Magic | Distinct damage types, utility and specialized effects | Wizard Monkey, Super Monkey, Ninja Monkey, Alchemist, Druid, Mermonkey, Skywarden |
| Support | Income, buffs, track hazards and special control | Banana Farm, Spike Factory, Monkey Village, Engineer Monkey, Beast Handler |

### 4.2 Medium base prices

These are base purchase prices, before upgrades, discounts or any mode-specific modifier.

| Class | Tower | Medium base price |
|---|---|---:|
| Primary | Dart Monkey | $200 |
| Primary | Boomerang Monkey | $315 |
| Primary | Bomb Shooter | $375 |
| Primary | Tack Shooter | $260 |
| Primary | Ice Monkey | $400 |
| Primary | Glue Gunner | $225 |
| Primary | Desperado | $300 |
| Military | Sniper Monkey | $350 |
| Military | Monkey Sub | $325 |
| Military | Monkey Buccaneer | $400 |
| Military | Monkey Ace | $800 |
| Military | Heli Pilot | $1,500 |
| Military | Mortar Monkey | $600 |
| Military | Dartling Gunner | $850 |
| Magic | Wizard Monkey | $250 |
| Magic | Super Monkey | $2,500 |
| Magic | Ninja Monkey | $400 |
| Magic | Alchemist | $550 |
| Magic | Druid | $400 |
| Magic | Mermonkey | $300 |
| Magic | Skywarden | $205 |
| Support | Banana Farm | $1,250 |
| Support | Spike Factory | $1,000 |
| Support | Monkey Village | $1,200 |
| Support | Engineer Monkey | $350 |
| Support | Beast Handler | $250 |

The price spread is intentional. At the low end, the player can afford more than one cheap unit or one unit plus an early upgrade. At the high end, a Heli Pilot or Super Monkey represents a major share of the initial economy. The base price is not a direct “damage per dollar” comparison because units differ in range, targeting, pierce, damage type, uptime, buffs and utility.

### 4.3 How the tower roster unlocks

The permanent tower roster is gradually revealed through **player rank**. The overall sequencing follows the tower classes:

1. Primary towers are introduced first.
2. Military towers follow.
3. Magic towers open after the early Military progression.
4. Support towers are introduced later.
5. Newer towers have used a separate “unlock by pops” route as an alternative to the rank requirement.

In the version-56 progression data, the main early tower sequence broadly occupies ranks 1–26: Primary options around ranks 2–6, Military around 7–12, Magic around 15–20, and Support around 22–26. The precise rank-to-tower reward table is better treated as an account-progression reference than as an in-match balance variable.

Recent towers use alternative unlock requirements. The progression reference lists Dartling Gunner, Beast Handler, Mermonkey, Desperado and Skywarden as towers that can be unlocked through the relevant account rank or by meeting a lifetime popped-bloon threshold (around 3.0–3.5 million, depending on tower). The Desperado's unlock-by-pops route was also described in Ninja Kiwi's Update 49 announcement.

**Design significance:** a new player does not start with the entire strategic decision tree. The game introduces the simplest tower roles early, then gradually adds more options. Veteran players have broader choice, but the game also supplies harder maps, modes and late-game goals that make that additional flexibility useful rather than automatically making every run trivial.

### 4.4 The single-hero slot is a related progression system

A player chooses one hero before a game and can place that hero during the match. A hero costs in-match cash like a tower, but levels from 1 to 20 automatically through hero XP rather than being bought tier-by-tier with cash. Heroes typically gain their first activated ability at level 3 and a second major ability at level 10, so placing the hero early gives it more rounds to accumulate levels and reach those abilities.

The available hero changes both the tactical plan and the economy. Benjamin is a notable example: he is an economic hero that generates money, while Quincy, Gwendolin and many others contribute more direct damage or support. Heroes therefore add a second high-level opening decision: spend cash on a hero early to let it level over more rounds, or delay the hero to first secure enough basic defence.

---

## 5. Tower upgrades: cash, XP, paths and crosspaths

### 5.1 Two different requirements to buy an upgrade

Every normal tower upgrade has two gates:

- **Permanent unlock gate:** the player must have earned enough XP with that specific tower to unlock the upgrade on their account.
- **In-match purchase gate:** once unlocked, the player must still spend the upgrade's cash price during a game.

This prevents the full tower shop from being mastered immediately. A player who uses Dart Monkeys often will unlock their Dart upgrades faster than a tower they rarely place.

### 5.2 Three paths, five tiers each

Every standard tower has three upgrade paths with five tiers in each path. The player can develop two paths on one tower, but only one of those paths can exceed tier 2.

Common shorthand is a three-digit crosspath such as:

- `2-0-5`: top path tier 2, middle path unused, bottom path tier 5.
- `0-2-4`: middle path tier 2, bottom path tier 4.
- `5-2-0`: top path tier 5, middle path tier 2.

The rule means the player cannot simply max all 15 upgrades on one tower. It creates meaningful specialization and makes the secondary-path choice matter. A tower's tier-5 upgrade often changes the tower's job, not merely its damage number.

### 5.3 Upgrade costs create long-term goals

Upgrade costs increase strongly with tier. A Dart Monkey top-path example has the following Medium upgrade prices:

| Upgrade tier | Cash price |
|---|---:|
| Tier 1 | $140 |
| Tier 2 | $200 |
| Tier 3 | $320 |
| Tier 4 | $1,800 |
| Tier 5 | $15,000 |

The base Dart Monkey plus those five top-path upgrades costs $17,660 in total, assuming no crosspath. The Tier-5 upgrade by itself costs more than seven times the combined price of the earlier four upgrades. At the other end of the roster, the Super Monkey's complete top-path route costs approximately **$627,000** including the base tower on Medium.

This pricing curve creates several economic phases:

- Early game: afford a base attacker and one or two low-tier upgrades.
- Early/mid game: build enough coverage to survive new properties and faster waves.
- Mid game: decide whether to spread cash across several flexible towers or save for a major tier-4 / tier-5 power spike.
- Late game: rely on the defence and income already assembled because ordinary pop income has been reduced.

### 5.4 Tower XP: how it is earned

Tower XP is earned at the end of each round. The round generates an XP pool; that pool is divided among the towers on the map **in proportion to the money spent on each tower**. It is not awarded according to how many bloons a specific tower personally pops.

For example, suppose a round grants 100 tower XP and the defence contains:

- $100 invested in a Ninja Monkey;
- $100 invested in a Druid;
- $200 invested in an Alchemist.

The XP distribution would be 25 to the Ninja, 25 to the Druid and 50 to the Alchemist. Heroes use a separate XP system.

The round XP pool itself increases as the game progresses. The reference schedule is 40 XP in round 1, then +20 per round through round 20; +40 per round from rounds 21–50; and +90 per round from round 51 onward. In compact form, the round pool is `20n + 20` for rounds 1–20, `420 + 40(n−20)` for rounds 21–50, and `1,620 + 90(n−50)` from round 51. Higher map categories also grant an XP bonus: approximately +10% for Intermediate, +20% for Advanced and +30% for Expert maps. Freeplay reduces the rate, so a player cannot simply use very late Freeplay as the fastest way to unlock every tower upgrade.

The result is a natural specialization mechanic. A tower used heavily in many matches accumulates the XP required for its higher tiers. The game does not force the player to unlock every tower equally before trying advanced content.

### 5.5 How upgrade XP gates shape the player's choices

Tower XP requirements differ by tower and path. The Dart Monkey's top path, for example, reaches its upper tiers at 7,500 and 22,000 XP for tiers 4 and 5. A tower's full 15-upgrade unlock set can demand a large amount of XP: reference examples range from roughly 117,730 XP for Ice Monkey to 493,850 XP for Super Monkey. Paragons add still larger XP demands.

This is a meta-progression system rather than a per-match level-up system. Once an upgrade is permanently unlocked, it stays available in future matches, but the player must still buy it with match cash and follow the crosspath limit.

### 5.6 Permanent Monkey Knowledge modifies the baseline

Monkey Knowledge provides persistent passive advantages, such as extra starting cash, attack speed, pierce, discounts or improved sell-back. The well-known **More Cash** knowledge grants +$200 starting cash. These advantages are part of ordinary account progression and can make a mature account stronger than a new account playing the same map and mode.

This has two implications for balance analysis:

- A “Normal” match is not perfectly identical for every account unless Monkey Knowledge and powers are normalized.
- CHIMPS is useful as a balance reference because it disables Monkey Knowledge and powers, forbids selling, removes income beyond pops and gives only one life. It is designed as a strict rule set, not as the ordinary casual baseline.

---

## 6. Bloon types, durability and special properties

### 6.1 RBE: a way to compare the true amount of damage in a wave

Bloons are nested. A bloon can split into weaker bloons when popped, so the visible bloon count is not the total amount of work the defence must do. BTD6 uses **Red Bloon Equivalent (RBE)** as a convenient measure: how many red-bloon layers of damage are represented by the entire wave, including the layers that appear after stronger bloons are popped.

| Bloon type | Approximate RBE | What it represents |
|---|---:|---|
| Red | 1 | One basic layer |
| Blue | 2 | Blue plus red child |
| Green | 3 | Green plus blue and red |
| Yellow | 4 | Yellow plus weaker descendants |
| Pink | 5 | Pink plus weaker descendants |
| Black / White / Purple | 11 | Two pink descendants plus their lower layers |
| Zebra / Lead | 23 | More nested layers and/or two child bloons |
| Rainbow | 47 | Two Zebra descendants plus lower layers |
| Ceramic | 104 | A tougher shell and two Rainbow descendants |
| MOAB | 616 | MOAB shell plus four Ceramic descendants and their layers |
| BFB | 3,164 | BFB shell plus four MOAB descendants |
| ZOMG | 16,656 | ZOMG shell plus four BFB descendants |
| DDT | 816 | Fast, camo, lead-like blimp with four camo/regrow Ceramic descendants |
| BAD | 55,760 | Very high-health blimp with ZOMG and DDT descendants |

RBE is useful for comparing the amount of popping work, but it is not a perfect measure of difficulty. Bloon speed, spawn timing, damage immunities, camo visibility, regeneration, fortified health and the map's track length all matter.

### 6.2 Properties that require different answers

| Property / type | What it changes | What the player needs to consider |
|---|---|---|
| Black | Explosion immunity | A defence relying only on Bomb Shooter-style explosions needs another damage type |
| White | Freeze immunity | A freeze-centric strategy cannot rely on freezing Whites |
| Purple | Common energy / fire / plasma immunity | Some magic and plasma attacks will not damage them; other attack types are needed |
| Lead | Blocks many sharp attacks and some other damage types | A Dart-heavy defence needs a Lead-capable damage source |
| Camo | Not targetable by towers without camo detection | Camo detection or an attack that can target camo is required |
| Regrow | Regenerates lost layers if not cleared quickly | Low damage or widely spaced damage can allow the wave to recover |
| Fortified | Adds health to affected bloons, including MOAB-class layers | Requires more total damage and increases the penalty for weak single-target damage |
| DDT | Combines camo, lead-like properties, Black immunity and very high speed | Tests detection, suitable damage types and sufficient attack rate at the same time |
| Ceramic | Has a much harder shell and releases Rainbow descendants | Tests both high damage and the ability to clear the resulting children |

A key design choice is that different towers have different damage-type limitations. For example, a base Dart Monkey's sharp attack cannot pop Lead, Bomb Shooter explosions cannot pop Black, and a basic Wizard energy bolt cannot pop Purple. Upgrades, support towers and alternative units can overcome many of these limits. This makes tower selection about *coverage*, not just raw damage per second.

### 6.3 First appearance of major types and properties

The first appearance schedule in Standard rounds is an important teaching sequence. The table summarizes the first relevant round, rather than every subsequent appearance.

| Type or property | First standard round | Teaching purpose |
|---|---:|---|
| Red | 1 | Establish basic targeting and track coverage |
| Blue | 3 | Introduce a stronger layer with a Red child |
| Green | 6 | Continue the colour / layer ladder |
| Yellow | 11 | Faster bloons pressure slow attack speeds |
| Pink | 15 | Introduce another speed and layer step |
| Regrow property | 17 | Warns that slow damage can let layers regenerate |
| Black | 20 | Introduces explosion immunity |
| White | 22 | Introduces freeze immunity |
| Camo (first standard Camo group) | 24 | Requires detection or a camo-capable tower |
| Purple | 25 | Punishes energy / fire / plasma-only coverage |
| Zebra | 26 | Combines multiple inner layers and resistances |
| Lead | 28 | Requires a Lead-capable attack source |
| Rainbow | 35 | Adds a tougher multi-layer child chain |
| Ceramic | 38 | Adds a high-health shell and a dense child wave |
| MOAB | 40 | First major blimp / single-target damage test |
| Fortified property | 45 | Adds health to selected bloons |
| BFB | 60 | Larger blimp threat at the Medium victory gate |
| ZOMG | 80 | Much larger blimp threat in later play |
| DDT | 90 | Combines high speed, camo and lead-like properties |
| BAD | 100 | High-health endgame boss-like blimp |
| Fortified BAD | 140 | Major standard round-set finale |

The sequence is intentionally not just a steady increase in hit points. It introduces *new constraints*. A player may have enough raw damage to clear ordinary bloons but fail when camo bloons are invisible, Lead bloons ignore the most common early damage type, or DDTs combine several difficult properties while moving quickly.

---

## 7. Round-by-round pacing: what the script is trying to teach

### 7.1 The round script is deterministic

The normal Standard set is authored. Each round contains one or more groups, and each group defines a bloon type, a count, a start time and a sending duration. The round's exact group mix is therefore reproducible: players can learn the schedule, plan upgrades and compare strategies consistently.

This is important to the balance model. Ninja Kiwi can create a specific test at a specific round rather than rely on random wave generation. The player can also learn from failure: if round 28 leaks Lead bloons, the player can identify a missing damage type and correct the defence in another attempt.

### 7.2 Milestone rounds and exact composition examples

The following examples illustrate how the composition changes. They are not intended to be a full substitute for the group-by-group visualizer, which lists every spawn group and its timing.

| Round | Example composition | Total visible spawns | RBE | Why it matters |
|---:|---|---:|---:|---|
| 1 | 20 Reds | 20 | 20 | Baseline opening wave; 17.5-second spawn window |
| 27 | 100 Reds, 60 Blues, 45 Greens, 45 Yellows | 250 | 535 | Density / mixed-speed pressure |
| 28 | 6 Leads | 6 | 138 | First explicit Lead check; base sharp attacks alone are insufficient |
| 35 | 25 Whites, 5 Rainbows, 35 Pinks, 30 Blacks | 95 | 1,015 | Combines immunity types and stronger children |
| 38 | 17 Whites, 14 Leads, 10 Zebras, 2 Ceramics and 42 Pinks | 85 | 1,157 | First Ceramic round; damage and child cleanup both matter |
| 40 | 1 MOAB | 1 | 616 | First blimp; tests sustained single-target damage and child cleanup |
| 45 | Rainbows, Pinks, Fortified Leads and Camo Purples | 219 | 2,289 | Multiple special properties in one wave |
| 51 | 15 Camo Ceramics and 10 Regrow Rainbows | 25 | 2,030 | First wave after pop income is halved; combines Camo, Ceramic and Regrow |
| 55 | 45 Ceramics and 1 MOAB | 46 | 5,296 | High shell durability and blimp pressure |
| 60 | 1 BFB | 1 | 3,164 | Medium's final round; a larger blimp than the round-40 MOAB |
| 63 | 122 Ceramics and 75 Leads | 197 | 14,413 | Famous ceramic/lead rush; a broad defence-composition test |
| 65 | Zebras, Rainbows, Ceramics, MOABs and BFBs | 225 | 18,966 | Several layers of threat at once |
| 80 | 1 ZOMG | 1 | 16,656 | Major jump in blimp durability in Freeplay / harder modes |
| 90 | A DDT-containing wave | 53 | 3,748 | Fast camo / lead-like blimp check |
| 93 | Fortified BFBs and Camo DDTs | 16 | 53,136 | Stacks speed, fortified health and detection requirements |
| 95 | Large Regrow Camo Purple and Fortified Camo Lead groups, DDTs and fortified MOABs | 830 | 79,280 | Very high density plus layered property checks |
| 98 | Fortified BFBs and ZOMGs | 38 | 277,968 | Tests high sustained damage before round 100 |
| 100 | 1 BAD | 1 | 55,760 | First BAD in Standard rounds; major high-health check |
| 111 | Several groups including heavy blimps | 31 | 612,096 | The heaviest RBE total in the normal 1–140 set |
| 140 | 1 BAD plus 1 Fortified BAD | 2 | 154,120 | Finale of the authored 140-round standard set |

A notable pattern is that **visible spawn count and total work are very different**. Round 80 has one visible bloon, a ZOMG, but that one bloon represents 16,656 RBE. Round 95 sends 830 visible bloons but 79,280 RBE. Both are dangerous for different reasons: one asks for sustained damage on a huge target; the other asks for enormous throughput and broad coverage.

### 7.3 Round difficulty is not monotonically increasing

Some rounds are easier than the ones around them, some are short pauses, and some are carefully placed spikes. The game alternates among:

- many weak bloons that test pierce and coverage;
- fast bloons that test attack speed and timing;
- mixed properties that test tower composition;
- Ceramics that test concentrated damage and child cleanup;
- blimps that test sustained single-target damage;
- fortified and camo combinations that test specialist counters.

The player is not meant to buy a new tower every round. Instead, a defence must be built that can handle several kinds of tests, while the player chooses when to add new coverage or concentrate power in a high-tier upgrade.

### 7.4 Full aggregate schedule: rounds 1–140

The table below records the whole standard schedule at aggregate level. **Visible bloons** is the number of spawned groups' outer bloons; **RBE** includes the nested layers / descendants; **round cash** is the reference amount earned if all bloons are popped, including the end-of-round bonus but excluding starting cash and income towers. Values are from the extracted version-56 schedule; use the current v57.4 visualizer linked in Sources for patch-current group compositions and exact timing.

| Round | Visible bloons | RBE | Round cash |
|---:|---:|---:|---:|
| 1 | 20 | 20 | $121 |
| 2 | 35 | 35 | $137 |
| 3 | 30 | 35 | $138 |
| 4 | 53 | 71 | $175 |
| 5 | 32 | 59 | $164 |
| 6 | 34 | 57 | $163 |
| 7 | 45 | 75 | $182 |
| 8 | 44 | 92 | $200 |
| 9 | 30 | 90 | $199 |
| 10 | 102 | 204 | $314 |
| 11 | 35 | 78 | $189 |
| 12 | 30 | 80 | $192 |
| 13 | 73 | 169 | $282 |
| 14 | 83 | 145 | $259 |
| 15 | 62 | 151 | $266 |
| 16 | 48 | 152 | $268 |
| 17 | 12 | 48 | $165 |
| 18 | 80 | 240 | $358 |
| 19 | 34 | 141 | $260 |
| 20 | 6 | 66 | $186 |
| 21 | 54 | 230 | $351 |
| 22 | 16 | 176 | $298 |
| 23 | 14 | 154 | $277 |
| 24 | 21 | 43 | $167 |
| 25 | 35 | 210 | $335 |
| 26 | 27 | 207 | $333 |
| 27 | 250 | 535 | $662 |
| 28 | 6 | 138 | $266 |
| 29 | 65 | 260 | $389 |
| 30 | 9 | 207 | $337 |
| 31 | 26 | 406 | $537 |
| 32 | 45 | 495 | $627 |
| 33 | 33 | 72 | $205 |
| 34 | 166 | 778 | $912 |
| 35 | 95 | 1,015 | $1,150 |
| 36 | 160 | 760 | $896 |
| 37 | 82 | 1,202 | $1,339 |
| 38 | 85 | 1,157 | $1,277 |
| 39 | 60 | 1,620 | $1,759 |
| 40 | 1 | 616 | $521 |
| 41 | 120 | 2,040 | $2,181 |
| 42 | 11 | 517 | $659 |
| 43 | 17 | 1,198 | $1,278 |
| 44 | 50 | 1,150 | $1,294 |
| 45 | 219 | 2,289 | $2,422 |
| 46 | 6 | 684 | $716 |
| 47 | 82 | 1,598 | $1,637 |
| 48 | 113 | 2,752 | $2,843 |
| 49 | 411 | 4,771 | $4,758 |
| 50 | 50 | 3,540 | $3,016 |
| 51 | 25 | 2,030 | $1,098 |
| 52 | 37 | 3,447 | $1,596 |
| 53 | 83 | 2,248 | $924 |
| 54 | 37 | 4,872 | $2,198 |
| 55 | 46 | 5,296 | $2,483 |
| 56 | 41 | 2,496 | $1,286 |
| 57 | 44 | 4,344 | $1,859 |
| 58 | 30 | 5,780 | $2,298 |
| 59 | 80 | 4,270 | $2,159 |
| 60 | 1 | 3,164 | $922 |
| 61 | 155 | 6,530 | $1,232 |
| 62 | 272 | 8,247 | $1,386 |
| 63 | 197 | 14,413 | $2,826 |
| 64 | 9 | 6,264 | $850 |
| 65 | 225 | 18,966 | $3,072 |
| 66 | 11 | 7,496 | $1,004 |
| 67 | 21 | 6,410 | $1,024 |
| 68 | 5 | 5,628 | $778 |
| 69 | 130 | 6,680 | $1,391 |
| 70 | 324 | 13,184 | $2,619 |
| 71 | 40 | 9,280 | $1,503 |
| 72 | 40 | 10,280 | $1,504 |
| 73 | 10 | 11,256 | $1,393 |
| 74 | 136 | 18,054 | $3,044 |
| 75 | 38 | 25,402 | $2,667 |
| 76 | 60 | 6,240 | $1,316 |
| 77 | 16 | 22,596 | $2,540 |
| 78 | 378 | 26,382 | $4,862 |
| 79 | 506 | 45,804 | $6,709 |
| 80 | 1 | 16,656 | $1,400 |
| 81 | 17 | 53,788 | $5,366 |
| 82 | 15 | 55,760 | $4,757 |
| 83 | 150 | 31,360 | $4,749 |
| 84 | 60 | 62,440 | $7,044 |
| 85 | 2 | 33,312 | $2,625 |
| 86 | 5 | 24,120 | $948 |
| 87 | 4 | 66,624 | $2,627 |
| 88 | 28 | 69,712 | $3,314 |
| 89 | 28 | 55,712 | $2,171 |
| 90 | 53 | 3,748 | $419 |
| 91 | 120 | 74,680 | $4,191 |
| 92 | 54 | 109,424 | $4,537 |
| 93 | 16 | 53,136 | $1,947 |
| 94 | 31 | 179,036 | $7,667 |
| 95 | 830 | 79,280 | $4,368 |
| 96 | 76 | 229,096 | $9,956 |
| 97 | 2 | 54,592 | $1,417 |
| 98 | 38 | 277,968 | $9,654 |
| 99 | 69 | 48,264 | $2,828 |
| 100 | 1 | 55,760 | $1,535 |
| 101 | 510 | 19,210 | $876 |
| 102 | 40 | 152,268 | $2,451 |
| 103 | 358 | 379,538 | $6,220 |
| 104 | 814 | 318,636 | $7,802 |
| 105 | 455 | 140,170 | $4,421 |
| 106 | 93 | 87,768 | $1,978 |
| 107 | 554 | 289,244 | $3,977 |
| 108 | 19 | 422,864 | $6,004 |
| 109 | 90 | 395,505 | $7,652 |
| 110 | 55 | 108,860 | $2,688 |
| 111 | 31 | 612,096 | $9,668 |
| 112 | 48 | 156,624 | $2,671 |
| 113 | 174 | 145,716 | $3,184 |
| 114 | 103 | 302,208 | $5,608 |
| 115 | 103 | 302,208 | $5,609 |
| 116 | 426 | 309,600 | $4,249 |
| 117 | 295 | 50,390 | $1,362 |
| 118 | 42 | 237,552 | $4,450 |
| 119 | 3 | 167,280 | $2,221 |
| 120 | 48 | 258,384 | $5,253 |
| 121 | 48 | 255,280 | $2,966 |
| 122 | 285 | 228,890 | $4,089 |
| 123 | 208 | 341,568 | $5,223 |
| 124 | 75 | 361,800 | $4,799 |
| 125 | 126 | 521,472 | $8,872 |
| 126 | 100 | 80,810 | $1,736 |
| 127 | 72 | 105,504 | $2,423 |
| 128 | 269 | 166,704 | $3,412 |
| 129 | 263 | 333,209 | $4,317 |
| 130 | 204 | 154,944 | $3,339 |
| 131 | 18 | 491,328 | $4,624 |
| 132 | 224 | 465,784 | $6,177 |
| 133 | 91 | 429,308 | $6,379 |
| 134 | 40 | 146,480 | $2,674 |
| 135 | 35 | 408,520 | $3,972 |
| 136 | 120 | 158,112 | $3,163 |
| 137 | 90 | 405,312 | $6,825 |
| 138 | 126 | 138,456 | $2,158 |
| 139 | 253 | 173,128 | $4,095 |
| 140 | 2 | 154,120 | $1,308 |


**How to read the curve:** round 60 pays only about $922 despite containing a BFB worth 3,164 RBE, because the pop-cash multiplier has been reduced to 50%. Round 80's ZOMG pays about $1,400, even though it represents 16,656 RBE, because the multiplier is down to 20%. Round 100's BAD represents 55,760 RBE but yields about $1,535. This is the income taper in practice.

The cumulative round income figures in the game-data reference reach about $54,483 by round 60, $97,603 by round 80, $179,723 by round 100 and $350,618 by round 140, excluding the initial $650 and any special income. The exact cumulative total differs slightly among data snapshots and round-set calculators because a patch can change an individual wave or cash value.

---

## 8. How maps change the balance

### 8.1 Same standard waves, different battlefield

In Standard mode, the round schedule is effectively shared across maps. A Beginner map does not get a weaker set of bloons than an Expert map. Instead, maps alter the conditions under which the defence must handle those same waves.

Map difficulty is largely driven by four variables:

1. **Track length:** how long bloons stay in tower range. Longer tracks give more shots and more opportunities to recover from a weak placement.
2. **Number and arrangement of entrances / paths:** multiple tracks or split paths make it harder to cover every route with the same towers.
3. **Usable build space:** maps can limit how many towers fit near the track or make the good positions compete with one another.
4. **Line of sight and special obstacles:** walls, trees and other blockers can prevent some towers from firing through otherwise convenient positions.

Monkey Meadow, a beginner map, is a long and forgiving baseline. Expert maps such as Muddy Puddles and #Ouch use shorter or split tracks and much more restrictive build space. These differences multiply the difficulty of a given round without changing its RBE.

### 8.2 Terrain changes which tower types are available

Some tower placements depend on terrain. The most obvious example is water:

- **Monkey Sub** and **Monkey Buccaneer** require water placement.
- A map with large water areas can make these towers central to a strategy.
- A map without water removes those normal placement opportunities unless the player uses a special power such as Portable Lake.

Maps also vary in land, shallow water, ice, blocked ground, removable objects and line-of-sight barriers. These features can change the practical value of a tower even when the tower's price and stats remain unchanged.

### 8.3 Map difficulty tiers are not the same as the Medium/Hard modes

BTD6 has two separate labels that can be confused:

- **Map category:** Beginner, Intermediate, Advanced or Expert. This primarily describes the geometry and placement challenge and affects reward / XP bonuses.
- **Game difficulty:** Easy, Medium, Hard or Impoppable. This changes prices, bloon speed, lives, start round and win round.

Thus, “Expert map on Medium” means the player faces Medium's round modifiers and victory condition, but on a difficult layout. It does not mean the waves automatically become Hard or Expert-strength waves.

### 8.4 Are there map-specific bloon types or wave counts?

For ordinary Standard games, do not assume each map gets a separate per-round bloon table. The map is a different arena for the same standard script. A map may add a unique mechanic—darkness, removable obstacles, special track features or a placement gimmick—but those are map mechanics, not a wholesale replacement of the Standard wave table.

Different **modes** are where the round schedule itself changes. Alternate Bloons Rounds has a second authored 140-round set with about 24% more total RBE than the standard set. Apopalypse changes how rounds flow; challenge modes can use custom rules; events can define their own round sets. Those should be modelled as separate rule sets rather than as map variants.

---

## 9. Why Medium / Normal feels balanced

The game combines several types of pressure. No single one is meant to overwhelm the player immediately.

### 9.1 It teaches one new problem at a time, then combines them

The first rounds are relatively simple. The player learns to buy a tower, position it near the track and improve it. Faster bloons then test attack speed. Black, White and Purple introduce immunities. Camo introduces detection. Lead introduces damage-type coverage. Rainbow and Ceramic raise the amount of damage needed. MOABs then ask for sustained damage to a large target.

By the time several properties appear together, the player has had earlier rounds in which to discover the relevant counters. This is the central “teach, then test, then combine” rhythm.

### 9.2 The game uses economic scarcity to force trade-offs

The opening $650 cannot buy everything. The player must choose between a cheap general-purpose start, a hero, a specialist tower, or a plan that saves for a more expensive unit. Every new tower competes with upgrading existing units.

The round bonus provides a reliable baseline, but most additional money depends on popping bloons or investing in income. This makes the timing of a Banana Farm, a hero or a tier-4 upgrade matter.

### 9.3 The round schedule creates planned pressure peaks

A few rounds are deliberately memorable because they represent a specific test: round 28 for Lead, round 38 for Ceramic, round 40 for the first MOAB, round 60 for the BFB, round 63 for the Ceramic / Lead rush in Freeplay or longer modes, round 90 for DDTs and round 100 for the first BAD. Players can plan around these known milestones.

The schedule is not all peaks. It uses easier or lower-density waves to give the player time to earn money, buy a missing counter and reposition the defence before the next major test.

### 9.4 The cash curve prevents runaway scaling

If every late-game layer paid at full value, the large RBE of late blimps would create enormous cash injections. Those injections could buy still more defence, which would pop still more bloons, which would pay still more cash. The income multiplier taper breaks that feedback loop.

This is why the opening and middle rounds are so important. The player who invests in income early can have a strong later economy; the player who spends every dollar purely on immediate damage may survive the early game but struggle to afford late-game power spikes.

### 9.5 The map supplies a second difficulty curve

The same wave is more difficult on a short track, a split-path map or a map with poor tower placement. A high-difficulty map can therefore feel much harder without needing stronger bloons. The player must understand the geometry and the best tower combinations, not merely bring a more expensive build.

### 9.6 Medium gives a life buffer, but not an unlimited one

The 150-life allowance is forgiving against small leaks. It is not a substitute for a functioning defence: a MOAB-class bloon represents hundreds or thousands of red-bloon-equivalent layers, so letting a full blimp leak is generally catastrophic. This distinction lets the player absorb mistakes early without making a complete collapse harmless.

### 9.7 The player controls the inter-round pace

Rounds are not generally forced to start immediately after the previous round ends. The player can use the build phase to inspect the map, buy upgrades, reposition the defence and choose when to start the next wave. This reduces execution pressure and makes the main challenge strategic rather than a constant real-time input test. Fast-forward and auto-start are options for players who want to speed up familiar sections.

### 9.8 Normal is not one fixed difficulty for every account

A newly created account has fewer towers and fewer upgrades unlocked than an experienced account. An experienced account may also have Monkey Knowledge and a broader hero roster. The underlying Medium rules are stable, but the player's strategic toolkit changes over time.

This is why the same mode can be accessible to a new player on an easier map and still offer a meaningful challenge to a veteran on an Expert map. The game combines account progression, map geometry and game-mode modifiers rather than expecting one Medium setup to be equally difficult for every player.

---

## 10. Practical model: how to reproduce this balance in another tower-defence game

If the objective is to borrow BTD6's balance logic for a new tower-defence game, the most reusable design principles are these.

### 10.1 Separate the three currencies of progression

Do not overload a single XP or cash value to control everything. Use:

- **Match cash** for tactical choices during a run;
- **Unit XP** for unlocking deeper unit upgrades over many runs;
- **Player progression** for revealing new unit families and meta systems.

This creates short-, medium- and long-term goals without forcing the player to grind every unit equally.

### 10.2 Author rounds as data, not only as difficulty formulas

A round definition should support:

```json
{
  "round": 28,
  "groups": [
    {
      "bloonType": "lead",
      "count": 6,
      "startTimeSeconds": 0,
      "durationSeconds": 8
    }
  ]
}
```

The exact schema can vary, but each group should define type, count, start delay and spawn duration. A deterministic schedule makes the game learnable, supports replay, and allows specific waves to test specific combinations of towers and enemy traits.

### 10.3 Balance with multiple enemy dimensions

A useful enemy model distinguishes:

- visible count;
- total effective health / layer value;
- movement speed;
- armour / damage immunity;
- stealth / detection requirement;
- regeneration;
- fortification;
- spawn density and timing;
- child-spawn behaviour.

Do not use health alone as the difficulty metric. A few fast stealth enemies can challenge a defence that easily clears a large slow wave.

### 10.4 Use a deterministic base income plus a controllable pop-income stream

A reliable end-of-round payment prevents a run from becoming economically dead after a low-value wave. Pop cash gives the player a reason to kill enemies efficiently. A late-game taper stops cash from increasing at the same rate as enemy health. Optional economy units give players a high-risk, high-return strategy.

### 10.5 Use upgrade tiers for distinct jobs, not only larger numbers

A strong upgrade tree should create meaningful choices: single-target damage, area damage, detection, crowd control, support, income or resilience. Limit crosspaths so a player cannot buy every advantage on one unit. Tier-5 upgrades should be powerful but expensive enough that the player must plan around them.

### 10.6 Create difficulty along more than one axis

Keep wave strength, map geometry and mode modifiers as separable systems. That allows:

- one round schedule to be reused across many maps;
- map difficulty to come from track length and placement space;
- Easy / Normal / Hard to adjust speed, lives, prices and completion goals;
- special modes to use alternate round sets or restrictions without rebuilding every map.

### 10.7 Balance the learning curve, not only the mathematical DPS curve

Introduce a new enemy property on a relatively controlled wave, then combine it with other properties later. Make the first appearance teach a counter; make the next major test require that counter in a more demanding situation. The player should be able to understand *why* a defence failed.

---

## 11. Conclusions

BTD6's Normal / Medium balance is best understood as a carefully authored strategic economy wrapped around a deterministic enemy schedule.

The player begins with $650 and a limited roster, earns cash from popped layers and round bonuses, and must decide between immediate defence and long-term income. Tower XP unlocks upgrade options over many games; match cash buys those upgrades in the current game. The crosspath rule prevents every tower from becoming a fully upgraded generalist. Bloon types arrive in a deliberate teaching order and then combine into increasingly demanding waves. Maps preserve the core schedule while changing the amount of time and space the player has to respond.

The most important economic insight is the **round-51 pop-income reduction**. It ensures that the late game is funded primarily by strategic decisions made earlier, especially income investment, rather than by the ever-larger amount of health arriving on screen. The most important enemy-design insight is the **property ladder**: Camo, Lead, Black, White, Purple, Ceramic, Fortified and MOAB-class threats force the player to build a defence with complementary capabilities instead of simply stacking the highest raw damage tower.

The most important overall balance insight is that BTD6 does not try to make every round harder than the previous one. It alternates pressure types, schedules specific counter-checks, gives the player planning time and lets maps change the tactical problem. That combination is what makes the standard game understandable, replayable and difficult to solve with one universal tower build.

---

## Sources and further inspection

The links below are the principal sources used to prepare this report. The extracted game-data references are especially useful for checking exact mechanics; the live round visualizer is the best place to inspect the complete group-level composition and spawn timing of individual rounds.

1. **[BTD6 Open Data – Round Visualizer (v57.4)](https://btd6data.com/tools/rounds/)** – current standard and alternate round sets; exact bloon groups, counts, spawn timing, RBE and cash for individual rounds. See also [Round 63](https://btd6data.com/tools/rounds/63), [Round 100](https://btd6data.com/tools/rounds/100) and [Round 140](https://btd6data.com/tools/rounds/140).
2. **[Game Design Lab – Rounds and economy](https://teemo.dev/game-design/bloons-td-6/systems/rounds-and-economy/)** – authored round schedule, pop-cash multipliers, end-of-round bonus, Banana Farm and other income mechanics. Detailed rule tables are identified as game-data version 56.
3. **[Game Design Lab – Towers and upgrade paths](https://teemo.dev/game-design/bloons-td-6/systems/towers-and-upgrade-paths/)** – tower classes, base prices, damage types, upgrade paths, crosspath limit, tower XP requirements and upgrade prices.
4. **[Game Design Lab – Tower reference table](https://teemo.dev/game-design/bloons-td-6/wiki/towers/)** – roster, Medium base prices, range and tower categories.
5. **[Game Design Lab – Progression, Monkey Knowledge and powers](https://teemo.dev/game-design/bloons-td-6/systems/progression-and-meta/)** – player rank unlock sequence, tower XP, Monkey Knowledge and permanent account modifiers.
6. **[Game Design Lab – Heroes and in-match levelling](https://teemo.dev/game-design/bloons-td-6/systems/heroes/)** – hero prices, permanent unlocks, hero XP curve and role differentiation.
7. **[Game Design Lab – Maps, difficulties and modes](https://teemo.dev/game-design/bloons-td-6/systems/maps-and-modes/)** – map categories, terrain, track and placement constraints, difficulty multipliers and special modes.
8. **[Game Design Lab – Prices, discounts and sell-back](https://teemo.dev/game-design/bloons-td-6/systems/prices-discounts-and-selling/)** – price modifiers, discounts and sell-back rules.
9. **[Bloon Games – Round & Cash Calculator](https://bloon.games/tools/round-cash-calculator/)** – complementary calculator for normal and Alternate Bloons Rounds, cash by round and first appearance of bloon types.
10. **[Bloons Wiki – Rounds (BTD6)](https://bloons.fandom.com/wiki/Rounds_(BTD6))** – community reference for round types, Freeplay and special properties; useful as a secondary cross-check.

### Interpretation notes

- The 140-row aggregate table is taken from the version-56 extracted schedule and should be compared with the current v57.4 visualizer if exact current patch-level values are critical.
- A cash-per-round figure assumes all relevant bloons are popped. It excludes the $650 starting cash and tower-generated income.
- RBE should not be treated as dollars. Bloon layers and special bloon cash rules make cash and RBE related but not identical.
- The report describes Standard single-player rules. Co-op, events, bosses, quests, custom challenges and alternate round sets can add distinct rules and are outside the baseline.
