# Skyburst: Farm Economy Plan (from the BTD6 Banana Farm)

| | |
|---|---|
| **Status** | Phases 0-3 implemented (commits 228cf14 and f2196f7). Phase 4 (income hub) not built. |
| **Input** | `docs/btd6_banana_farm_guide.md` (esp. §2, §5, §7), plus a read of `towers.ts`, `engine.ts`, `RulesContent.tsx`, `hint.ts`, `towerxp.ts` |
| **Validation** | By reasoning and manual play. The headless balance harness is dropped, so every number below is a **starting value**, not a tuned one. |
| **Goal** | Make "invest in economy now, or defence now?" a real, repeatable choice, with three economic styles that each suit a different player, not one tower that is always best. |

---

## 0. Summary

The BTD6 guide's real lesson is §7: three economy archetypes with different risk and reward. The farm lets the player **pick their own difficulty curve**.

**Skyburst already has one of the three.** Gold Mine, Cash Vault and a few others pay a flat amount at round end with no attention needed. That is the BTD6 bottom path (automated income). What is missing:

| BTD6 archetype | Skyburst today | Gap |
|---|---|---|
| Automated, steady (bottom path) | Gold Mine, Cash Vault, Scarecrow, Oil, Scout bounty. All flat "+$N at round end". | Covered. Light tuning only. |
| Production needing attention (top path) | Nothing. | **New tower: Orchard.** Collectable fruit, higher ceiling, lost if ignored. |
| Investment: store, compound, withdraw (middle path) | The Cash Vault's "Interest" path is **flat income with an interest-sounding name**. Nothing compounds or stores. | **Rework Vault "Interest" into a real Reserve.** Balance, interest, cap, withdraw. |
| Borrowing from the future (IMF Loan) | Gold Rush ability is a *free* cash grant (`400 + 25×round`). | **New ability: Advance.** A larger payout, repaid out of later income. |
| One tower boosting many (Banana Central) | Discount and buff auras exist; no income aura. | **Optional: Orchard "Co-op" path** boosting income towers in range. |

**Recommended order:** Reserve first (small engine surface, fixes a misleading name), then Orchard, then Advance, then the hub. Each phase ships alone (§6).

**Decisions I need from you** are in §8. The two that change the design most are D1 (does income get the same pace scaling as pop pay?) and D2 (new tower, or fold the idea into existing towers?).

---

## 1. What to carry over from BTD6 (and what not to)

Carry over:

1. **Opportunity cost is the whole point.** A farm only matters because the same money could have bought defence. BTD6 balances it with payback of ~16 rounds on a 60-round game, about 27% of the run. The guide itself warns that payback is a simplification (§2.1, §5.2).
2. **Three distinct profiles**, not three tiers of the same thing (guide §7): high output but manual, compounding but capped and locked, low output but reliable.
3. **A step-change at the top tier** (crates instead of bananas), not a smooth ramp.
4. **Time horizon matters** (guide §5.3). The best build depends on run length. Skyburst has four lengths (30/40/50/60 rounds), so this is already a live variable.

Do not copy:

- Exact BTD6 prices or the `$1,250 / $80` figures. Skyburst's prices run on a different scale (needle $200, Gold Mine $1,000).
- Monkey Knowledge variants, Monkey-Nomics, Monkey Wall Street's 15 lives. These are BTD6 meta-progression.
- Heroes and Merchantman interactions. Out of scope.

---

## 2. What the code does today

### 2.1 Income paths

- `Stats.income` (`towers.ts:8`): a flat amount. `endRound()` pays it for every tower with `s.income > 0` (`engine.ts:905-911`), with a coin sound and a floating "+$N".
- **Gold Mine** ($1,000, a starter). Base $90/round. The Veins path reaches ~$1,040/round at tier 4. Its Bank path's "Investment" is flat income too, and its tier 4 is the free Gold Rush ability.
- **Cash Vault** ($700). Described as "earns steady interest", but its Interest path is flat `set` income (80, 140, 240, 420). Nothing is stored or compounded.
- Tower upgrade costs are `0.5× / 1× / 2.4× / 6.5×` of tower cost, with a ×0.95 or ×1.05 path factor (`towers.ts:759`). A Legend adds `income × 1.6` (`towers.ts:800`).

### 2.2 Scaling quirks that matter for a new economy

- **Tower income is not scaled by `compress`.** Pop pay and the round bonus are multiplied by `compress = 60 / total` (Easy 2.0, Medium 1.5, Hard 1.2, Expert 1.0). `income` is not. So on Easy a Mine's $90 is a smaller share of the economy than on Expert, while farms on Expert also pay Expert's `costMul` 1.2. Today's economy towers are quietly worse on short runs.
- **Pop pay halves after 83% of the run** (`popTaper`, `engine.ts:2089`). Flat tower income does not. The balance plan already measured late-run cash outgrowing spend by ~4× on Medium. More income towers will push that further unless late income is shaped on purpose.
- **Upgrade cost is discounted** by `costMul` and by nearby `discount` auras (`upgradeCost`, `engine.ts:387`). A strong economy stacks with those.

### 2.3 Side effects to plan for

- **Tower XP** (`towerxp.ts`, `awardXp`) splits each round's XP pool by money invested per tower type. An economy tower pops nothing, yet soaks up XP share, diluting the towers that need it to unlock upgrades. Needs a decision (§8, D6).
- **The hint engine and coach** (`hint.ts:185, 283`, `coach.ts:40`) already reason about "income compounds" and say "never open with income". They test `s.income`, so a new stat would be invisible to them unless they are updated.
- **Round-save** (`roundsave.ts`): a stored balance or an outstanding debt is new state and must be saved and restored.
- **Selling**: any stored balance must be paid out on sale, or selling becomes a way to destroy money. Selling already returns 70% (`RulesContent`), so this needs care.

---

## 3. Proposal

### 3.1 Automated income: keep, tune lightly

Gold Mine stays as the reliable option and a starter, because it is the beginner's choice. Only change: the pace-scaling decision D1.

### 3.2 Production: new tower, **Orchard** (support, $900)

**What it does.** During a round the Orchard grows fruit crates in a ring around itself. The player taps (or hovers) a crate to collect its cash. Uncollected crates expire. Cash lands mid-round, so there is a live choice of spending it now.

**Why this fits.** It is the one economy profile that rewards attention, and Skyburst already has a tap-to-collect precedent (golden moments, supply drops, `tapMul` for touch).

| Property | Starting value | Reasoning |
|---|---|---|
| Cost | $900 | Slightly under the Mine ($1,000). The extra work is the price of the extra output. |
| Base crop | $100 per round if fully collected | Mine pays $90 flat on $1,000 (~11 round payback). Orchard is ~9 rounds if collected, giving ~20% for attention. |
| Crates per round | 4, spread over the first ~60% of the round | Echoes BTD6's 4 bunches; spreading forces repeated attention. |
| Crate life | 12 s of game time | BTD6 uses ~15 s. Shorter, because fast-forward compresses reaction time. |
| Auto-collect (setting) | Pays 70% | Accessibility and mobile. Always available in Settings. A fully ignored Orchard pays 70, which is below the Mine's 90 and worth the Mine's reliability. |

**Paths** (tiers cost `450 / 900 / 2,160 / 5,850` before path factor):

| Path | Idea | T1 → T4 (starting values) |
|---|---|---|
| **Harvest** (production) | More value per round. Step-change at T3. | Crop per round: 130 → 170 → 330 (**Crates**: 4 larger crates) → 1,150 |
| **Handling** (convenience) | Cuts the attention cost. | Crate life 12 → 18 s; Pickers (auto-gather within a small radius); Conveyor (auto-gather everything at 100%); Greenhouse (+crate count) |
| **Co-op** (hub, optional, Phase 4) | One tower boosting several. | +10% / 20% / 35% / 50% income for **other** income towers in range (max of nearby, not summed) |

Legend (tier 5) follows the existing `legendOf` scheme and needs no special code beyond the new stats.

### 3.3 Investment: rework Cash Vault's **Interest** path into a **Reserve**

**What it does.** The tower holds a balance. Each round end, a deposit goes in (instead of straight to cash), then interest is added, up to a cap. The player taps **Withdraw** to move the balance into cash, at any time.

**The choice it creates.** Withdraw now to buy defence, or leave the money to compound. Because of the cap, sitting on it forever stops paying. That is the BTD6 Monkey Bank trade-off (guide §2.B).

| Tier | Name | Deposit / round | Interest / round | Cap |
|---|---|---|---|---|
| Base | Cash Vault | $40 (as today, paid as cash) | none | none |
| 1 | Savings | $70 | 5% | $500 |
| 2 | Bonds | $110 | 7% | $1,200 |
| 3 | Hedge Fund | $170 | 9% | $3,000 |
| 4 | Treasury | $260 | 12% | $7,000 |

Sanity check on tier 4: at 12% a Treasury reaches the cap in about 12 rounds if left alone, so patient play beats withdrawing each round (which just yields `260 × 1.12 ≈ $290`). Today's tier 4 pays a flat $420 for the same spend. So **impatient play gets worse than today, and patient play gets better**. That is deliberate, but it will make Vault feel worse for players who never learn to hold. This is a real risk, covered by the UI nudge in §5.

Rules:
- Selling a Reserve pays out its whole balance, then the usual sale value.
- The balance is **not** spendable until withdrawn. The cash display should show it separately (e.g. "$1,240 (+$860 banked)").
- Security and Discounts paths are untouched.
- Legend (`income × 1.6`) maps onto deposit.

### 3.4 Borrowing: **Advance** ability (Reserve tier 4)

**What it does.** Instant cash now, repaid from future income, with a fee.

| Property | Starting value |
|---|---|
| Payout | `1,200 + 80 × round` (about $2,800 at round 20) |
| Repayment | 40% of pop pay and round bonus is skimmed until the debt (payout × 1.10) is cleared |
| Limits | One loan outstanding at a time. Cooldown ~3 rounds after clearing. |
| Interaction | Gold Rush stays a **free**, smaller, cooldown-gated grant. Advance is bigger but costs you later. They are different tools. |

**Scope of the skim, deliberately narrow:** pop pay (`engine.ts:1169`), the round bonus (`engine.ts:879`), and tower income. Not bounties, chains, golden moments or sales. `this.cash +=` appears in about 40 places, so skimming every source would be invasive and error-prone. State this plainly in the Rules tab so it is not a surprise.

### 3.5 Hub: the **Co-op** path (Phase 4, optional)

The BTD6 Banana Central idea: one expensive tower lifting several economy towers. Skyburst already has aura patterns (`buffRate`, `discount`) so a `buffIncome` stat fits. The decision is whether it is worth the extra tuning risk. A hub rewards clustering your economy, which competes with the "economy towers take prime spots" tension that the UI already notes (`GameScreen.tsx:560`).

---

## 4. Guardrails (how this avoids becoming the one right answer)

1. **Every profile has a cost the others do not.** Orchard: attention, and loss when ignored. Reserve: locked cash and a cap. Mine: lowest ceiling. Advance: reduced future income.
2. **Late game.** Add a taper so late-run farm income does not compound the existing cash-slack problem (D3). Without it, Orchard and Reserve will make the last 15% of the run trivial.
3. **Prices tied to run length.** Payback targets (~11 rounds on Medium) are from a 40-round run. On Easy (30 rounds) and Expert (60 rounds) they are off unless D1 is decided.
4. **No stacking exploits.** Co-op takes the max of nearby hubs, not the sum. Advance allows one loan at a time. Reserve balance cannot be sold away.
5. **Do not undo the combo and pop-pay work.** The combo payouts were deliberately cut earlier (see `style-identity-plan.md` §3). New cash sources must be capped or taper, not open-ended.

---

## 5. Engine and UI touchpoints

Engine (`engine.ts`, `towers.ts`, `types.ts`):
- New `Stats` fields: `bank`, `interest`, `bankCap` (Reserve); `crop`, `cropLife`, `cropCount`, `autoPick` (Orchard); `buffIncome` (Co-op). New ability id `'advance'`. Defaults in `DEFAULT_STATS`.
- New tower state: `balance` (Reserve). Run state: `crates[]`, `debt`, `debtCd`.
- `endRound()`: Reserve deposit + interest loop beside the existing income loop; skim at the round bonus.
- Pop pay site: skim.
- Crate spawn in the round update loop; collection in the pointer handler next to the existing tap-to-collect code.
- The sell path (around `engine.ts:648`): pay out balance.
- Round-save: include `balance`, `debt`, in-flight crates (or drop crates on reload and say so).

UI:
- Tower panel: **Withdraw** button, balance readout, and a short "interest this round" line. The "no interest if you withdraw" trade-off must be visible, or players will withdraw every round and conclude the tower is bad.
- HUD: separate "banked" figure beside cash; debt indicator while an Advance is outstanding.
- Crates: draw and hit-test; follow `tapMul` for touch targets; honour the auto-collect setting.
- Content to update: `RulesContent.tsx` (money section), `guideData.ts`, `guideExtra.ts` ("Bank / income tower" glossary), `NewUserTools.tsx:28`, `coach.ts:40`, `intel.ts:146`, the Almanac (should derive from `TOWER_LIST`, verify). Also `hint.ts` so the advisor understands Reserve, Orchard and debt.
- Settings: auto-collect crates (default off).

---

## 6. Phases

| Phase | Work | Ships on its own? | Risk |
|---|---|---|---|
| **0** | Decide D1. If yes, one helper that scales tower income by `compress`, applied in the one income loop. | Yes | Changes today's Mine and Vault values on every difficulty. Isolate it. |
| **1** | Reserve: new stats, deposit/interest/cap in `endRound`, Withdraw button, sale payout, save/restore, Rules text. | Yes | Vault tier 4 gets worse for impatient play (see §3.3). |
| **2** | Orchard: tower def, crate lifecycle, collection, auto-collect setting, hint/coach awareness. | Yes | Touch usability and fast-forward timing. Largest UI surface. |
| **3** | Advance: ability, debt, skim at the two sites, UI. | Yes | Players misread what the skim covers. |
| **4** | Co-op hub (optional), polish, guide and tutorial copy. | Yes | Tuning, not engineering. |

Each phase should be playtested by hand before the next, on Medium and one short and one long difficulty (since prices are anchored to the 40-round run).

---

## 7. Risks

- **Low-attention players get a worse game.** Orchard rewards clicking. Mitigated by auto-collect, which also keeps Mine meaningful as the safe pick.
- **Reserve feels like a nerf** to anyone used to the old flat payout. Mitigate with clear UI and release notes; consider keeping the flat payout as tier 1.
- **Numbers are unvalidated.** Without the harness, the payback and cap values are reasoned only. Treat the first playable build as a tuning pass, and keep every number as a named constant (as `CASH_PER_RBE` is) so it can move without code changes.
- **Roster growth.** Skyburst already has 65 towers. One new tower is a modest cost, but it does need an unlock slot (D4) and art (`look`, sprites, `upgradeArt.ts`).
- **XP dilution** (§2.3) makes economy towers quietly harmful to upgrade progress unless fixed.

---

## 8. Open decisions

| # | Question | My recommendation |
|---|---|---|
| **D1** | Scale tower `income` by `compress` like pop pay and the round bonus? | **Yes**, as an isolated Phase 0. Otherwise Easy farms are weak and Expert farms strong relative to the rest of the economy. It does change today's Mine and Vault. |
| **D2** | New Orchard tower, or fold production into Gold Mine (e.g. replace its Veins path)? | **New tower.** The Mine is a starter and should stay the simple option; a separate tower keeps the three profiles clean. |
| **D3** | Taper farm income late in the run (like `popTaper`)? | **Yes**, a mild one after ~83%, matching pop pay. Otherwise the existing late cash slack grows. |
| **D4** | Where does Orchard unlock? | After a few map clears via the `REST` ordering in `meta.ts`, not a starter, so new players meet the Mine first. |
| **D5** | Include the Co-op hub path (Phase 4)? | **Defer.** Build phases 1-3 first and judge by play. |
| **D6** | Exclude economy towers from the tower-XP split? | **Yes.** They cannot pop, so they should not take a share. A one-line filter in `awardXp`. |
| **D7** | Keep a flat payout at Reserve tier 1 to soften the change? | **Yes, if playtesting shows it feels like a nerf.** Otherwise keep the clean version. |
