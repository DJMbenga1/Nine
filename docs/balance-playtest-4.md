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
| Target | 100 | 160 | 240 | 390 | 610 | 900 | 1150 | 1280 | 1550 |
| Base actions | 12 | 12 | 12 | 12 | 11 | 11 | 11 | 10 | 10 |

The Hollow's Ninth asks 620. Everything else (bag, hand, purse, keeping money, other prices) is as in Playtest 2.

The first Playtest 4 curve ran to 2100. It was fitted on the old Workshop counter. The curio case (four bays and a restock) makes shopping 20–40% harder, so under it that curve left the best shoppers winning about a quarter of the time. The curve above was fitted under the case.

**Relic prices by rarity.** Common $5, uncommon $7, rare $10, legendary $15. Each sits above a stone of the same rarity ($3, $5, $8, $12), because a relic is worth more than a stone. The price is set per preset (`relicPrices` in `BALANCE_PRESETS`); the older presets keep a single price.

**Rarer relics as the Attempt goes on.** After the First Measure a relic offered is common 50% of the time, uncommon 30%, rare 15% and legendary 5%. The odds move evenly, Measure by Measure, to 35/30/25/10 after the Ninth. Common stays the likeliest and legendary the rarest at every Measure. The odds are set per preset (`relicOdds`, as `first` and `ninth`); the older presets keep 45/35/17/3 throughout.

**Relic effects retuned by rarity.** Relic effects were retuned, under every preset, so that a rare is worth more than a common:

- **Commons are modest.**
  - Effects that doubled most mills became flats:
    - First Principles now gives 15 a level of Simple mastery.
    - The Unadorned is +10.
    - The Hermit is +2 a vacant point.
  - The Unremarkable gives a plain Stone its own base value again: 10 untouched, more once polished. It was +30, which added nearly 90% to the early Measures for $5 and paid most for a bag nobody had touched.
  - Money relics pay less:
    - Merchant's Coin pays $1 for the first new line of a Measure.
    - The Mint pays $1 for each color after the first.
- **Uncommons ask for a plan.**
  - Brotherhood is ×3, but only when all three stones share an inscription.
  - Isolation is ×2 only while its mill is the only one on the board.
  - The Menagerie is ×3 for three different innate types, none of them a plain Stone. It used to be ×2 for any three. A starting bag supplies those untouched, so it rewarded leaving the bag alone, and culling made it worse. Now it pays for stones bought for it.
- **Rares are strong, and every one can fire.**
  - The Ninth Bell multiplies the mills made while one action remains (×4, once a Measure).
  - Harmonic Crown also lifts Linked Mills.
  - Chromatic Bridge adds 20 points of retention for each color among completed mills.
  - The Colorless Crown turns your plainest stone prismatic when it arrives.
  - Small Fortune holds to thirteen stones.
  - Twin Crown is ×4, The Pendulum and The Prodigy ×3, and so on.
  - The Hourglass gives +2 actions and The Accompanist +2.
- **Legendaries are the strongest.** Trinity's mills score ×3, and The Returning Note pays five times. The Last Word and Hall of Mirrors bring the stone they need when they arrive.

The rule text on every relic says exactly what it does. How the tiers measure up now is under [Relic power by rarity](#relic-power-by-rarity).

## The practitioners

The table runs roughly from the weakest shopper to the strongest. Most play with a beam search that sees the bag, so they differ only in how they shop (see [balance-lab.md](balance-lab.md)):

| Name | Plays | Shops |
| --- | --- | --- |
| `random` | at random | at random |
| `hoarder` | well | never |
| `casual-hoarder` | one action ahead | never |
| `drifter` | well | any ware at random |
| `casual-collector` | one action ahead | random relics, nothing else |
| `collector` | well | random relics, nothing else |
| `tactician` | well | every relic first, then inscriptions, nothing weighed |
| `newcomer` | one action ahead | as `tactician` |
| `casual` | one action ahead | rates each ware by playing the next Measure with it |
| `expert` | well | as `casual` |
| `builder` | well | as `expert`, buying anything that helps the build it holds |

## Results

**Who keeps the Ninth.** Real Attempts: each Measure ends at its target, and the Attempt ends at the first Measure lost. The first block of seeds was used to choose the changes; the other two are fresh.

| Practitioner | 8101–8148 | 8301–8348 | 8401–8448 | All |
| --- | --- | --- | --- | --- |
| `random` | | 0% | | 0% of 48 |
| `hoarder` (never shops) | | 0% | | 0% of 48 |
| `casual-hoarder` (never shops) | | 0% | | 0% of 48 |
| `newcomer` | | 2% | | 2% of 48 |
| `casual-collector` | 15% | 2% | 4% | 7% of 144 |
| `tactician` | 15% | 2% | 6% | 8% of 144 |
| `drifter` | 15% | 8% | 4% | 9% of 144 |
| `collector` | 23% | 19% | 15% | 19% of 144 |
| `casual` | 29% | 29% | 15% | 24% of 144 |
| `builder` | 33% | 50% | 35% | 40% of 144 |
| `expert` | 46% | 50% | 27% | 41% of 144 |

At 48 seeds a figure is good to about ±10 points, and at 144 to about ±6. Read together:

- Random play and no shopping never win.
- An ordinary player who buys whatever relic turns up (`casual-collector`) wins about one Attempt in fourteen. Playing as well as the search helps: `collector` wins about one in five.
- Shopping for a build wins about two in five.

**How far a build leads, Measure by Measure.** These are ceilings (seeds 8001–8048): every action of every Measure is played, and the targets are judged afterwards. The table gives the median of paired scores on the same seed, by Measure:

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `builder` / `tactician` | 1.00 | 1.06 | 1.05 | 1.33 | 1.36 | 1.39 | 1.25 | 1.38 | 1.27 |
| `builder` / `collector` | 1.00 | 1.12 | 1.02 | 1.25 | 1.22 | 1.47 | 1.28 | 1.18 | 1.12 |
| `builder` / `drifter` | 1.00 | 1.13 | 1.22 | 1.40 | 1.61 | 1.44 | 1.54 | 1.80 | 1.52 |
| `casual` / `newcomer` | 1.00 | 1.02 | 1.22 | 1.14 | 1.45 | 1.51 | 1.29 | 1.48 | 1.55 |

Playing every action, `builder` reached every target in 25% of these Attempts, `casual` 17%, `collector` 15%, `tactician` 12%, and `drifter` and `newcomer` 4%.

A build's lead over careless shopping grows through the Attempt. Its lead over a pile of random relics peaks at the Sixth and narrows after it. With the 30/40/25/5 odds it ran 1.41–1.52 at VII–IX. Late offers now hold more legendaries, and most legendaries pay anyone. The Last Word and Crownless Fortune are each held in about a fifth of winning `collector`s' Attempts, and almost never in winning `builder`s'. This is the next thing to fix, through relic effects.

**Actions matter more late.** These are the actions a practitioner had used when it reached the target, as a share of the Measure's actions. Each figure is the median over the Measures kept in the real Attempts above:

| Practitioner | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `builder` | 58% | 58% | 58% | 67% | 73% | 73% | 73% | 80% | 80% |
| `expert` | 58% | 58% | 58% | 67% | 73% | 82% | 73% | 80% | 80% |
| `casual` | 58% | 60% | 67% | 67% | 82% | 82% | 82% | 80% | 80% |
| `tactician` | 58% | 62% | 75% | 68% | 82% | 82% | 82% | 90% | 83% |
| `collector` | 58% | 58% | 67% | 67% | 82% | 91% | 82% | 90% | 82% |
| `casual-collector` | 58% | 67% | 67% | 75% | 82% | 82% | 85% | 90% | 96% |
| `drifter` | 58% | 67% | 67% | 78% | 82% | 86% | 82% | 95% | 82% |
| `newcomer` | 59% | 75% | 70% | 83% | 91% | 91% | 91% | 85% | 90% |

A builder needs about three fifths of its actions in the first Measures, and four fifths by the Ninth. Careless shoppers need four fifths or more from the Fifth on, so they run out first.

**Where Attempts end.** Losses at each Measure, over the 144 real Attempts:

| Practitioner | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `builder` | 0 | 0 | 0 | 4 | 13 | 17 | 20 | 21 | 12 |
| `expert` | 0 | 0 | 0 | 3 | 19 | 12 | 15 | 20 | 16 |
| `collector` | 0 | 0 | 5 | 8 | 22 | 34 | 14 | 14 | 20 |
| `drifter` | 0 | 0 | 3 | 13 | 47 | 41 | 16 | 4 | 7 |

Builders lose mostly at VI–VIII. Careless shoppers fall earlier, mostly at V–VI.

## What was tried

The Playtest 4 targets were first set under the curio case, with the standard offer odds and the old Menagerie. On seeds 8101–8148 that gave `drifter` 19%, `collector` 29%, `tactician` 21%, `expert` 48% and `builder` 46%. A pile of random relics won too often. Each change below was tried in real Attempts on those seeds:

| Change | `drifter` | `collector` | `tactician` | `expert` | `builder` |
| --- | --- | --- | --- | --- | --- |
| Before: offers 45/35/17/3 | 19% | 29% | 21% | 48% | 46% |
| Offers 30/40/25/5 | 6% | 29% | 23% | 60% | 58% |
| Offers 20/40/32/8 | 8% | 35% | 23% | 56% | 63% |
| 30/40/25/5, and The Unremarkable, The Unadorned, The Hermit and The Collector halved | 4% | 27% | 19% | 38% | 44% |
| 30/40/25/5, V–IX at 630, 960, 1250, 1450, 1800 | 4% | 27% | 19% | 44% | 44% |
| 30/40/25/5, IV–IX at 400, 660, 1030, 1380, 1620, 2050 | 6% | 27% | 8% | 44% | 42% |
| 30/40/25/5, mastery gains doubled | 4% | 29% | 25% | 58% | 63% |
| 30/40/25/5, the new Menagerie (the Menagerie kept) | 4% | 21% | 19% | 56% | 50% |

What these show:

- **Fewer commons on offer helps builds.** These odds were later replaced (below), but they lifted `expert` and `builder` by 12 points, and cut `drifter`, which buys any ware, to a third. They did not cut `collector`, which restocks until it finds relics anyway.
- **Steeper targets do not separate a pile from a build.** They cut `expert` and `builder` by 14–16 points and `collector` by 2. When a pile of 12–20 relics wins, it wins by as much as a build does: its flats add up, and its three or four multipliers multiply them.
- **Weaker universal commons hurt builds most.** The scripted builds are made of the same commons. The Unremarkable and The Hermit are the two relics most often held by winning `builder`s and `expert`s (41–52% of their wins).
- **Mastery is not what the shoppers buy.** Doubling what a study adds changed nothing the lab could see; the rollout shoppers buy about one study an Attempt.

Two knockouts found where a pile's wins come from. Each removed a group of relics from the offers, with the 30/40/25/5 odds:

| Relics removed | `collector` | `expert` | `builder` |
| --- | --- | --- | --- |
| None | 29% | 60% | 58% |
| Multipliers any good player can trigger (The Pendulum, Opening Move, Isolation, Empty Throne, Ouroboros, The Menagerie, Communion, The Second Draft) | 19% | 50% | 42% |
| Flats that work for anyone (The Hermit, The Unremarkable, The Unadorned, Master Mason, The Unplayed, The Collector, First Principles, Sympathetic Cut, Traveler) | 15% | 38% | 38% |

Both groups carry builds as much as piles, so neither was cut. Some relics carried `collector` far more than `builder` or `expert`: The Menagerie, Isolation, Redoubled, Merchant's Coin and The Colorless Crown. The Menagerie was held in 39% of winning collectors' Attempts, against 14–20% of winning builders' and experts'. Of these relics, only The Menagerie rewarded leaving the bag alone, so only it was changed.

**Odds that follow the rarity names.** The 30/40/25/5 odds offered uncommons more often than commons, which the names say they are not. The odds were set to follow them instead: 50/30/15/5 after the First, moving to 35/30/25/10 after the Ninth. They were not tuned in the lab; balance is left to relic effects. On seeds 8101–8148 the extra commons early lifted every careless shopper:

| Odds | `drifter` | `casual-collector` | `collector` | `tactician` | `casual` | `expert` | `builder` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 30/40/25/5 | 4% | 13% | 21% | 19% | 31% | 56% | 50% |
| 50/30/15/5 → 35/30/25/10 | 15% | 17% | 25% | 23% | 35% | 44% | 42% |

The answer was in relic effects. The Unremarkable was the clearest case: it was +30 to every plain Stone for $5, and it paid most for an untouched bag. It now gives a plain Stone its own base value again. Paired on the same 96 seeds (8101–8148 and 8301–8348), under the new odds:

| The Unremarkable | `drifter` | `casual-collector` | `tactician` | `collector` | `casual` | `expert` | `builder` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| +30 | 11% | 11% | 15% | 26% | 34% | 49% | 49% |
| its base value again | 11% | 8% | 8% | 21% | 29% | 48% | 42% |

Careless shoppers lose more than good ones. The scripted `builder` loses some too: it holds The Unremarkable in half its wins, and rarely polishes.

## Relic power by rarity

Each relic was granted before Measure I to `newcomer`, and compared with no relic on the same 24 seeds (7001–7024). The figure is the gain in Measures V–IX:

- **Median across seeds:** what a relic does for a build that ignores it.
- **75th percentile:** what it does when it fits.

| Rarity | Median of medians | Median of 75th percentiles |
| --- | --- | --- |
| common | +6% | +18% |
| uncommon | +5% | +14% |
| rare | +11% | +22% |
| legendary | +37% | +61% |

Rares sit above commons and uncommons, and legendaries well above the rest. Commons and uncommons are about level. With the +30 Unremarkable and the 30/40/25/5 odds, the same trial gave +13%, +10%, +14% and +39%: The Unremarkable alone added +24%, and now adds +12%. The no-relic newcomer buys relics too, so these figures move with what it buys.

The uncommon and rare tiers each hold relics that pay only for a build, which a newcomer never sets up:

- **Uncommon:** The Menagerie, Brotherhood and Second Life.
- **Rare:** Twin Crown, Crown of Rings, The Wild Court, Small Fortune, The Bargain, Ouroboric Echo, The Inheritance and Hall of Mirrors.

That is "pays only for a build", not "useless", and it is the point of a rare in Playtest 4. People should be asked whether they feel worth $10.

The strongest relics of each tier, by median gain:

| Rarity | Relic | Median gain |
| --- | --- | --- |
| rare | The Hourglass | +38% |
| rare | The Ninth Bell | +31% |
| uncommon | The Collector | +31% |
| uncommon | Monochrome | +23% |
| common | The Hermit | +15% |
| common | The Unremarkable | +12% |

The legendaries run from The Last Word (+13%) to Trinity (+69%).

## Caveats

- **These are bots.** The search sees the bag, which no person can. The rollout shopper judges a ware by the next Measure only, and never plans a Perfect Ring or a Double Mill. People will play worse than `expert` and may shop better. Expect a person who shops for a build to win less often than `builder`, and one who buys whatever relic turns up to win about as often as `casual-collector`.
- **Playtest 4 is hard.** The best scripted practitioners keep the Ninth about two times in five, and seed blocks differ by as much as 25 points for `expert`. If human playtests find it too hard, lower VIII and IX together. Then check `collector` and `tactician` in the lab before shipping: every gentler curve tried so far raised them by about as many points as `builder`.
- **Boards differ.** With 8 seeds a board, The Ascetic and Classic ran well behind the others for every shopper. Six boards at 8 seeds is enough to see the order, not to tune it.
- **Relic trials compare within one run.** The no-relic baseline buys relics too, so a change to any relic moves every relic's figure a little. Compare relics within a run, not across runs.

## Reproducing

```bash
npm run balance -- --mode attempt --policies random,hoarder,casual-hoarder,newcomer,casual-collector,drifter,collector,tactician,casual,expert,builder --seeds 48 --first-seed 8301
```

```bash
npm run balance -- --mode attempt --policies drifter,casual-collector,collector,tactician,casual,expert,builder --seeds 48 --first-seed 8401
```

```bash
npm run balance -- --mode ceiling --ceilings drifter,collector,tactician,newcomer,casual,builder --seeds 48 --first-seed 8001
```

```bash
npm run balance -- --mode relics --trial newcomer --seeds 24 --first-seed 7001
```

Each takes 5–25 minutes on four cores. Playtest 4 is the default, so no `--preset` is needed. Add `--set relicOdds=45,35,17,3` to see the standard offers, or `--set relicOdds=50,30,15,5/35,30,25,10` to set both ends of the schedule.
