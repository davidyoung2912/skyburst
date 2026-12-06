# Bloons TD 6: Banana Farm – How It Works

## Overview

The Banana Farm is an **economic tower, not a defensive tower**. It does not attack bloons. Instead, it generates cash that can be spent on defensive towers and upgrades.

Its strategic purpose is to create a choice:

> Do I spend money strengthening my defenses now, or invest in an economic asset that will let me build a stronger defense later?

The Banana Farm has three upgrade paths, each representing a different economic model:

- **Top path – Production:** increases the amount of cash generated.
- **Middle path – Banking:** stores money, earns interest and eventually provides access to a loan or cash-generating ability.
- **Bottom path – Automated income:** creates a more convenient, largely hands-off income stream.

The values below describe the standard Medium-difficulty game, without optional Monkey Knowledge bonuses unless specifically noted. Prices and balance values can change between game updates, so treat them as version-specific reference figures rather than immutable constants.

## 1. Basic operation

A newly placed Banana Farm costs **$1,250** on Medium difficulty and produces four bunches of bananas per round. Each bunch is worth $20, for total base production of **$80 per round**.

| Property | Value |
|---|---:|
| Purchase price | $1,250 |
| Banana bunches produced per round | 4 |
| Value per bunch | $20 |
| Total base income per round | $80 |
| Manual collection | Required |
| Approximate time before uncollected bananas expire | 15 seconds |
| Attacks bloons | No |

The player must collect the bananas by clicking or hovering over them. If they are not collected before they expire, the cash is lost.

At $80 per round, a basic farm needs roughly 16 production rounds to generate cash equal to its $1,250 purchase price. This is a simple payback estimate, not a guarantee of profit: it excludes the value of time, map space, collection effort, upgrade costs and the defensive capability sacrificed by not spending the money elsewhere.

## 2. The three upgrade paths

### A. Top path – production

The top path progressively increases the farm's production. At higher tiers, it moves from ordinary bananas to valuable crates.

| Upgrade | Cost | Production per round |
|---|---:|---:|
| Base Farm | $1,250 | $80 |
| 1-0-0 Increased Production | $500 | $120 |
| 2-0-0 Greater Production | $600 | $160 |
| 3-0-0 Banana Plantation | $3,000 | $320 |
| 4-0-0 Banana Research Facility | $19,000 | $1,500 |
| 5-0-0 Banana Central | $115,000 | $6,000 |

The Banana Research Facility is a major step-change. Instead of producing ordinary bananas, it produces five crates worth $300 each, or $1,500 per round.

Banana Central increases the value of its own crates to $1,200 each, for $6,000 per round. It also provides a **25% crate-value bonus** to Banana Research Facilities on the map. This creates an economy in which one expensive farm can improve the output of several other farms.

### B. Middle path – banking and loans

The middle path introduces a banking model rather than simply increasing the number of bananas produced.

| Upgrade | Cost | Main function |
|---|---:|---|
| 0-1-0 Long Life Bananas | $300 | Bananas last longer before expiring |
| 0-2-0 Valuable Bananas | $800 | Increases banana value by 25% |
| 0-3-0 Monkey Bank | $3,650 | Stores money and earns interest |
| 0-4-0 IMF Loan | $7,200 | Provides an instant cash loan |
| 0-5-0 Monkey-Nomics | $100,000 | Provides a cash-generating ability without ordinary loan repayment |

#### Monkey Bank

Rather than dropping bananas that the player must collect, a Monkey Bank automatically stores its generated money. At the end of each round, the stored balance increases by **15%**.

The bank has a maximum balance of:

- **$7,000** normally.
- **$9,500** with the Bigger Banks Monkey Knowledge upgrade.

The player can withdraw the stored balance when needed. The trade-off is whether to withdraw money for immediate defense or leave it deposited to earn more interest. Once the bank reaches its capacity, it cannot continue compounding until space is available.

#### IMF Loan

The IMF Loan ability provides **$9,000 immediately**. The money is a loan and is repaid from subsequent income, reducing the cash the player would otherwise receive until the debt is cleared.

This brings future purchasing power forward. For example, a player may use the loan to buy a defensive upgrade before a difficult round rather than waiting several rounds to save enough money. The advantage is timing; the cost is reduced future income.

The Backroom Deals Monkey Knowledge upgrade changes the loan amount and repayment terms. The figures cited in the original analysis were a $10,000 loan with a 40% repayment rate when that knowledge is active.

#### Monkey-Nomics

Monkey-Nomics changes the middle path's economic role again. Its ability provides cash without the ordinary IMF loan repayment penalty. The cited configuration provides **$9,000 per activation**, has a **60-second cooldown**, and can be activated up to twice in a sufficiently long round. That creates the potential for up to $18,000 in a round when both activations are available.

### C. Bottom path – automated income

The bottom path emphasizes convenience and steady income. At higher tiers, cash is deposited automatically rather than appearing as bananas that need to be collected.

| Upgrade | Cost | Income per round |
|---|---:|---:|
| Base Farm | $1,250 | $80 |
| 0-0-1 EZ Collect | $250 | $80 |
| 0-0-2 Banana Salvage | $400 | $80 |
| 0-0-3 Marketplace | $2,700 | $320 |
| 0-0-4 Central Market | $15,000 | $1,120 |
| 0-0-5 Monkey Wall Street | $70,000 | $5,120* |

\* The cited Monkey Wall Street figure consists of $1,120 in ordinary income plus an additional $4,000 at the end of each round, before crosspath bonuses.

The Marketplace is the important milestone: it automatically produces 16 cash packets worth $20 each, depositing the total directly into the player's cash balance. There is no manual collection and no risk of bananas expiring.

Central Market increases the value of each packet to $70, producing $1,120 per round. Monkey Wall Street adds a further $4,000 at the end of each round, provides 15 lives, and automatically collects nearby income-generating objects.

## 3. Crosspathing: combining upgrade paths

BTD6 allows a farm to combine upgrades from two paths, subject to the game's crosspath restrictions. Only one path can reach tier 5. The notation describes how many upgrades have been purchased on each path:

- **4-2-0:** four top-path upgrades and two middle-path upgrades.
- **2-0-4:** two top-path upgrades and four bottom-path upgrades.
- **0-3-2:** three middle-path upgrades and two bottom-path upgrades.

Crosspaths can add meaningful economic benefits. Examples discussed in the original analysis include:

| Combination | Intended effect |
|---|---|
| 4-2-0 | Banana Research Facility with a Valuable Bananas crosspath bonus |
| 5-2-0 | Banana Central with a Valuable Bananas crosspath bonus |
| 2-0-3 | Marketplace with additional production from top-path upgrades |
| 2-0-4 | Central Market with additional production from top-path upgrades |
| 2-3-0 | Monkey Bank with top-path production improvements |
| 0-3-2 | Monkey Bank with bottom-path automated-collection functionality |

For illustration, the original analysis calculated a 4-2-0 Banana Research Facility as producing $1,875 per round: $1,500 base production multiplied by 1.25. That specific interaction should be checked against the current game version before using it as a hard-coded balance value.

## 4. Other towers and bonuses that interact with Banana Farms

Banana Farms form part of a wider economic system. Other towers and abilities can supplement or improve farm income.

| Tower or ability | Economic interaction |
|---|---|
| Monkey Village – Monkey City (0-0-4) | Increases farm income in its range by 20% |
| Engineer – Overclock | Increases the production rate of a targeted farm |
| Engineer – Ultraboost | Builds permanent production-rate bonuses through repeated boosts |
| Druid – Jungle's Bounty | Generates additional cash, with its effect influenced by nearby farms |
| Hero Benjamin | Generates money and interacts with bank economics |
| Monkey Buccaneer – Merchantman | Provides a separate income stream |
| Central Market | Increases Merchantman income; the cited rule is 10% per Central Market, stacking up to 100% |

### Example: Banana Central supporting several Research Facilities

Consider a setup containing:

- One Banana Central.
- Five Banana Research Facilities.
- The five Research Facilities upgraded to 4-2-0.

Using the production figures in the original analysis:

\[
5 \times \$1,875 \times 1.25 = \$11,718.75
\]

The five facilities would therefore generate a combined $11,718.75 per round under those assumptions. Banana Central itself would generate $7,500 per round as a 5-2-0 farm under the same assumed 25% crosspath bonus.

**Illustrative combined income: $19,218.75 per round**, before other bonuses such as Overclock or Monkey City.

This example demonstrates the compounding strategic value of building an economic infrastructure. It should not be treated as a verified current-version payout without checking the exact interaction and rounding rules in-game.

## 5. How Banana Farms are balanced

The Banana Farm does not make the game automatically easy because the investment has several costs and risks.

### 5.1 Opportunity cost

Every dollar spent on a farm is a dollar not spent on defensive capability. A player who buys too many farms too early may not have enough damage, range or special bloon coverage to survive the next wave.

### 5.2 Return on investment

Farms take time to earn back their purchase costs. The following are simplified examples from the original analysis:

| Farm configuration | Cumulative purchase cost | Income per round | Approximate payback |
|---|---:|---:|---:|
| Basic Farm | $1,250 | $80 | 16 rounds |
| 3-0-0 Banana Plantation | $5,350 | $320 | 17 rounds |
| 4-2-0 Banana Research Facility | $25,450 | $1,875 | 14 rounds |
| 2-0-3 Marketplace | $5,700 | $400 | 15 rounds |

These are indicative calculations, not guaranteed in-game recovery dates. They assume that all income is collected and ignore round timing, upgrade timing, bonuses, selling value and other mechanics. A rigorous ROI comparison should calculate incremental cash earned from the moment each upgrade is purchased, not simply divide the total farm cost by its eventual output.

### 5.3 Limited time horizon

A game that ends at round 40 gives a farm fewer opportunities to recover its cost than a game continuing to round 100. The best investment therefore depends on the expected length of the game.

### 5.4 Limited map space

Farms occupy valuable placement space. That space could otherwise hold defensive towers, support units or towers that provide coverage of multiple track segments.

### 5.5 Escalating defensive pressure

As rounds progress, bloon compositions become more demanding. The player eventually needs to convert economic strength into sufficient defense to handle tougher waves, including MOAB-class bloons. Continuing to invest in farms when the defense is already inadequate can be fatal.

The general economic pattern is:

1. Build enough defense to survive the early rounds.
2. Invest in farms when the current defense has spare capacity.
3. Grow the economy during the middle game.
4. Stop expanding the economy when the next defensive requirements become urgent.
5. Spend accumulated cash on the towers and upgrades needed for the late game.

## 6. What this means for Medium difficulty

A player can complete a standard Medium game without buying a Banana Farm. The farm is optional and offers an alternative strategy for players willing to trade short-term security for future purchasing power.

There are two broad approaches:

### Defensive strategy

**Cash → Towers**

Spend money immediately on defensive capability. This offers more immediate protection but may leave the player with less income later.

### Economic strategy

**Cash → Farms**

Sacrifice some immediate protection to increase future purchasing power. This can produce a much stronger late-game defense, but it makes the player vulnerable while the investment is paying back.

The player learns to judge which rounds can be handled with relatively inexpensive defenses and when the spare cash can safely be invested. This adds strategic depth without requiring the balloon schedule itself to change.

## 7. Lessons for designing another tower-defense economy

The Banana Farm suggests several useful patterns for a tower-defense game such as Ashfall Wardens or another tower-defense system.

Consider three distinct economic unit archetypes:

1. **Production units:** Generate a predictable amount of currency each wave. Their output can be improved through upgrades.
2. **Investment units:** Accumulate currency and generate compound interest, subject to a maximum storage capacity.
3. **Automated commercial units:** Generate a smaller but dependable income stream without requiring player collection or attention.

Give each archetype a different risk/reward profile. For example:

- A production unit could have high output but require manual collection.
- An investment unit could have excellent long-term returns but tie up money until withdrawn.
- An automated unit could have lower maximum returns but provide reliable, low-maintenance income.

The goal is to make the options situationally useful rather than making one economic tower objectively superior in every game.

### Core design lesson

**The Banana Farm is not merely a way to award additional money. It lets players choose their own difficulty curve.** They can accept greater short-term risk in exchange for a stronger late-game economy. That trade-off is a powerful way to create strategic depth and reward players who understand the game's pacing.

## Further reading

The prior analysis referenced these game-mechanics resources:

- [Banana Farm – Bloons Wiki](https://bloons.fandom.com/wiki/Banana_Farm_(BTD6))
- [Banana Farm – Bloons TD 6 Wiki](https://bloons.fandom.com/wiki/Banana_Farm)
- [BTD6 Strategy and upgrade references](https://bloons.fandom.com/wiki/Bloons_TD_6)

Because upgrade prices and interactions can change with game updates, verify exact figures against the current in-game upgrade panel or a maintained version-specific game database before using them as implementation constants.
