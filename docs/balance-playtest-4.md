# Balance report: Playtest 4

Playtest 4 is the default balance (`/` or `/?balance=playtest-4`). This report says what it changes from Playtest 2 and why, and what the [balance lab](balance-lab.md) found when it played the result. The earlier study of Playtest 2 is in [balance-report.md](balance-report.md).

## What it was asked to do

- **The Workshop decides the Attempt.** Nobody should keep the Ninth without shopping, and shopping well should matter, not just shopping.
- **A build beats a pile of relics.** Buying relics at random should rarely win, and later Measures should punish it more than earlier ones.
- **Random play loses.** A practitioner who does random things should basically never keep the Ninth.
- **Actions matter more as the Attempt goes on.** The last Measures should ask for most of a good player's actions, so each decision there counts.

## What changed

**Targets and actions.** The climb is steep from the Fourth, and the last Measures give fewer actions. Losses fall across V–IX rather than only at the Ninth.

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Target | 100 | 160 | 260 | 470 | 760 | 1150 | 1450 | 1750 | 2100 |
| Base actions | 12 | 12 | 12 | 12 | 11 | 11 | 11 | 10 | 10 |

The Hollow's Ninth asks 840. Everything else (bag, hand, purse, keeping money, other prices) is as in Playtest 2.

**Relic prices by rarity.** Common $5, uncommon $7, rare $10, legendary $15. Each sits above a stone of the same rarity ($3, $5, $8, $12), because a relic is worth more than a stone. The price is set per preset (`relicPrices` in `BALANCE_PRESETS`); the older presets keep a single price.

**Relic power rises with rarity.** Relic effects were retuned, under every preset, so that a rare is worth more than a common:

- **Commons are modest.**
  - Effects that doubled most mills became flats:
    - First Principles now gives 15 a level of Simple mastery.
    - The Unadorned is +10.
    - The Hermit is +2 a vacant point.
  - Money relics pay less:
    - Merchant's Coin pays $1 for the first new line of a Measure.
    - The Mint pays $1 for each color after the first.
- **Uncommons ask for a plan.**
  - Brotherhood is ×3, but only when all three stones share an inscription.
  - Isolation is ×2 only while its mill is the only one on the board.
- **Rares are strong, and every one can fire.**
  - The Ninth Bell multiplies the mills made while one action remains (×4, once a Measure).
  - Harmonic Crown also lifts Linked Mills.
  - Chromatic Bridge adds 20 points of retention for each color among completed mills.
  - The Colorless Crown turns your plainest stone prismatic when it arrives.
  - Small Fortune holds to thirteen stones.
  - Twin Crown is ×4, The Pendulum and The Prodigy ×3, and so on.
  - The Hourglass gives +2 actions and The Accompanist +2.
- **Legendaries are the strongest.** Trinity's mills score ×3, and The Returning Note pays five times. The Last Word and Hall of Mirrors bring the stone they need when they arrive.

The rule text on every relic says exactly what it does.

## The practitioners

All but two of these play with a beam search that sees the bag, so they differ only in how they shop (see [balance-lab.md](balance-lab.md)):

| Name | Plays | Shops |
| --- | --- | --- |
| `random` | at random | at random |
| `hoarder` | well | never |
| `drifter` | well | any ware at random |
| `collector` | well | random relics, nothing else |
| `tactician` | well | every relic first, then inscriptions, nothing weighed |
| `newcomer` | one action ahead | as `tactician` |
| `casual` | one action ahead | rates each ware by playing the next Measure with it |
| `expert` | well | as `casual` |
| `builder` | well | as `expert`, buying anything that helps the build it holds |

## Results

**Who keeps the Ninth.** Two independent sets of 48 seeds:

- **Ceilings (8001–8048).** Every action of every Measure is played, and the targets are judged afterwards.
- **Real Attempts (8101–8148).** Each Measure ends at its target, and the Attempt ends at the first Measure lost.

| Practitioner | Ceilings | Attempts |
| --- | --- | --- |
| `random` | 0% | 0% |
| `hoarder` (never shops) | 0% | 0% |
| `drifter` | 4% | 2% |
| `newcomer` | 4% | 10% |
| `collector` | 12% | 19% |
| `tactician` | 15% | 21% |
| `casual` | 35% | 17% |
| `expert` | 44% | 56% |
| `builder` | 46% | 52% |

At 48 seeds a figure is good to about ±10 points. Read together:

- Random play and no shopping never win.
- Playing as well as the search, while buying relics at random or relic-first, wins about one Attempt in six.
- Shopping for a build wins about one in two.

Under Playtest 2, a practitioner that bought every relic offered, without weighing one, won 69–84% ([balance-report.md](balance-report.md)). With Playtest 4's targets but relics at $5 and the old relic effects, `tactician` still won 50% and `expert` 62%.

**A build pulls further ahead as the Attempt goes on.** Median of paired scores on the same seed, by Measure (ceilings):

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `builder` / `tactician` | 1.00 | 1.05 | 1.51 | 1.37 | 1.48 | 1.29 | 1.30 | 1.49 | 1.67 |
| `builder` / `collector` | 1.00 | 1.11 | 1.46 | 1.41 | 1.66 | 1.50 | 1.54 | 1.34 | 1.52 |
| `builder` / `drifter` | 1.00 | 1.20 | 1.59 | 1.73 | 2.06 | 1.98 | 2.18 | 2.84 | 2.35 |
| `casual` / `newcomer` | 1.00 | 1.07 | 1.34 | 1.36 | 1.32 | 1.59 | 1.68 | 1.57 | 1.52 |

Before the rarity pricing and the relic retuning, `expert` / `tactician` ran 1.05–1.27 throughout.

**Actions matter more late.** These are the actions a practitioner had used when it reached the target, as a share of the Measure's actions (median over Measures kept, real Attempts):

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `builder` | 58% | 58% | 58% | 58% | 67% | 78% | 73% | 72% | 80% |
| `tactician` | 58% | 58% | 58% | 75% | 90% | 82% | 73% | 90% | 80% |
| `collector` | 58% | 58% | 58% | 69% | 86% | 91% | 82% | 80% | 100% |

In the ceilings:

- **Measures I–IV.** One action fewer would have cost a builder none of the Measures it kept.
- **The Ninth.** One action fewer would cost a quarter of them, and two fewer about a third.

Careless shoppers need nearly every action from the Fifth on, so they run out first.

**Where Attempts end.** For `expert` and `builder`, losses spread over V–IX (V: 1–3, VI: 3–6, VII: 2–6, VIII: 3–5, IX: 7–8 of 48), and none fall before the Fifth. Careless shoppers fall earlier: about half of their losses come at V–VI.

**Easier targets do not help builds more than piles.** Every gentler curve tried (the Ninth at 1650–1900, the middle 5–15% lower) raised `tactician` and `collector` by about as many points as `builder`. The current curve keeps the widest gap between them, about three to one.

## Relic power by rarity

Each relic was granted before Measure I to `newcomer`, and compared with no relic on the same 24 seeds (7001–7024). The figure is the gain in Measures V–IX:

- **Median across seeds:** what a relic does for a build that ignores it.
- **75th percentile:** what it does when it fits.

| Rarity | Median of medians | Median of 75th percentiles |
| --- | --- | --- |
| common | +7% | +19% |
| uncommon | +11% | +21% |
| rare | +16% | +26% |
| legendary | +30% | +61% |

Before the retuning the order ran backwards: the median rare added less than the median common. Twelve rares and The Last Word added nothing at all.

The strongest rares are:

| Relic | Median gain |
| --- | --- |
| The Hourglass | +54% |
| Harmonic Crown | +44% |
| The Colorless Crown | +42% |
| The Accompanist | +41% |
| The Ninth Bell | +37% |

The strongest commons are The Unadorned, The Unplayed and The Hermit, at +10–11%. The legendaries run from The Last Word (+21%) to Perpetuity (+47%).

Eight rares still pay little unless planned for:

| Relic | What it needs |
| --- | --- |
| Twin Crown | a Double Mill |
| Crown of Rings | two Perfect Rings in a Measure |
| The Wild Court | two wilds in one mill |
| Ouroboric Echo | a restored mill |
| Hall of Mirrors | a Mirror chain |
| Small Fortune | two Culls |
| The Inheritance | stock purchases |
| The Bargain | services |

The scripted practitioners never set any of these up. That is "pays only for a build", not "useless", and that is the point of a rare in Playtest 4. People should be asked whether they feel worth $10.

## Caveats

- **These are bots.** The search sees the bag, which no person can. The rollout shopper judges a ware by the next Measure only and never plans a Perfect Ring or a Double Mill. People will play worse than `expert` and may shop better. Expect a person who shops for a build to win less often than `builder`, and a person who buys at random to win less often than `collector`.
- **Playtest 4 is hard.** The best scripted practitioners keep the Ninth about half the time. If human playtests find it too hard, lower VIII and IX together, and check `collector` and `tactician` in the lab before shipping.
- **Boards differ.** With 8 seeds a board, The Ascetic and Classic ran well behind the others for every shopper (an `expert` kept 1 of 8 and 4 of 8). Six boards at 8 seeds is enough to see the order, not to tune it.
- **Relic trials compare within one run.** The no-relic baseline buys relics too, so a change to any relic moves every relic's figure a little. Compare relics within a run, not across runs.

## Reproducing

```bash
npm run balance -- --mode ceiling --ceilings random,drifter,collector,newcomer,tactician,casual,expert,builder,hoarder --seeds 48 --first-seed 8001
npm run balance -- --mode attempt --policies random,hoarder,newcomer,drifter,collector,tactician,casual,expert,builder --seeds 48 --first-seed 8101
npm run balance -- --mode relics --trial newcomer --seeds 24 --first-seed 7001
```

Each takes 10–25 minutes on four cores. Playtest 4 is the default, so no `--preset` is needed.
