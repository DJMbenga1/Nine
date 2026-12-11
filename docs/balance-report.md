# Balance report: Playtest 2

> Playtest 4 is now the default. It acts on several of the findings below: relic prices by rarity, rarity-ordered relic power, rares that can fire, and a harder climb. See the [Playtest 4 report](balance-playtest-4.md). This report still describes Playtest 2 and the relic effects of its time.

About 12,700 Attempts and ceilings, and 11,500 Measures replayed under forced Omens and Afflictions, run headless through the real rules by the [balance lab](balance-lab.md) under the default balance, Playtest 2. The question: are the targets, actions, relics, Omens and Afflictions balanced?

**Short answer.** The frame is right: nobody keeps the Ninth without the Workshop, and practitioners who shop usually do. Inside that frame, four things are off:

1. **The danger is almost all at the Ninth.** Practitioners who shop keep Measures I to VIII with about half their actions unspent, and lose 0–4% of those who reach each one. Then 4–14% fall at IX.
2. **Buying every relic is a winning plan.** Relics cost $5 whatever their rarity, with no limit. A practitioner who buys every relic it is offered, without weighing one, holds 17 by the Ninth and wins 69–84%.
3. **Rarity runs backwards.** The median rare relic adds less than the median common. Twelve relics, eleven rares and a legendary, did nothing for a practitioner who doesn't build around them. Small Fortune cannot trigger with a 15-stone bag.
4. **Most challenges are decoration.** Lesser and Greater Omens never threaten a Measure. Final Omens decide the Ninth, and they are very uneven: The Hollow and The Ninth Seal end about a quarter of the Ninths a careful shopper faces, The Black Sun one in twenty. Of the eight Affliction kinds, only Sealed Point, Seal and Dormancy cost anything.

Recommendations are at the end. Each is a change to one table or one rule, and the lab can check it before people play it.

## How it was tested

The practitioners and modes are described in [balance-lab.md](balance-lab.md). In short:

- `hoarder` and `casual-hoarder` never shop.
- `newcomer` buys without weighing (relics first, then inscriptions).
- `casual` and `expert` rate each ware by playing ahead with it.
- `hoarder` and `expert` search the whole Measure; the others look one action ahead.

| Run | What | Seeds | Records |
| --- | --- | --- | --- |
| Grid | Every board with every instrument, all five practitioners, Attempts | 301–306 × 36 pairings | 1,080 Attempts |
| Relic trial | Each of the 60 relics granted before Measure I, against none, playing every action (`newcomer`) | 401–544 | 8,784 ceilings |
| Relic trial | 17 of the relics with `casual` | 1001–1016 | 288 ceilings |
| Challenge trial | Each Omen on its Measure and each Affliction kind at its severity, against a clear board, from the same build and draw (`casual`) | 601–744 | 9,216 Measures |
| Challenge trial | The same with `expert` | 801–836 | 2,304 Measures |
| Levers | Targets ×0.9 and ×1.1, one action fewer or more, relic price $6 and $7 (`newcomer`, `casual`, `expert`) | 901–972 | 1,224 Attempts |
| Ceilings | Every action of every Measure, all five practitioners, to fit target curves | 1201–1272 | 360 ceilings |
| Validation | Playtest 2, the new curve, and the curve with dearer relics, as Attempts | 1301–1372 | 792 Attempts |

Before these runs, the one-action practitioners were taught to break a mill and form it again once the bag is empty. Before that they wasted every spare action, which hid the worth of the Hourglass and of every relic that rewards a restored mill.

## Targets and actions

### Without the Workshop: holds

None of the 432 grid Attempts by `hoarder` and `casual-hoarder` kept the Ninth. The best player that never shops is out at V–VII, the weaker one at III–VII:

| Lost at Measure… / reached it | III | IV | V | VI | VII | VIII |
| --- | --- | --- | --- | --- | --- | --- |
| `hoarder` | 4% | 8% | 19% | 41% | 73% | 96% |
| `casual-hoarder` | 17% | 22% | 37% | 54% | 98% | 100% |

### With the Workshop: easy until the Ninth

| Practitioner | Grid (216) | Seeds 901–972 (72) | Lost at IX, of all losses |
| --- | --- | --- | --- |
| `newcomer` | 84% | 71% | 11 of 35; 11 of 21 |
| `casual` | 76% | 79% | 27 of 52; 10 of 15 |
| `expert` | 94% | 97% | 8 of 12; 1 of 2 |

Measure by Measure, for those who shop (grid):

| Measure | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lost, of those who reached it: `newcomer` | 0% | 2% | 2% | 2% | 2% | 2% | 0% | 2% | 6% |
| `casual` | 0% | 0% | 4% | 2% | 2% | 0% | 2% | 3% | 14% |
| `expert` | 0% | 0% | 0% | 1% | 0% | 0% | 1% | 1% | 4% |
| Actions left on keeping (median), `casual` | 5 of 12 | 5 of 12 | 5 of 13 | 6 of 13 | 6 of 13 | 6 of 14 | 6 of 14 | 5 of 14 | 4 of 14 |
| `expert` | 5 | 6 | 6 | 6 | 6 | 7 | 7 | 6 | 6 |

Playing every action (the challenge trials' seeds), `casual` scores a median 4.9× the target at III, 4.1× at VI, 2.8× at VIII and 2.4× at IX; `expert` scores 5.5×, 4.5×, 3.9× and 2.8×. From the Fourth on, someone who shops is never in a hurry until the Ninth. The [balance-lab.md](balance-lab.md) goal for a well-set curve was "kept Measures leave a few actions in hand, not most of them"; at present they leave nearly half.

The middle can rise without touching the Workshop rule. Practitioners who never shop are mostly out by VII already, so higher targets at IV–VIII change little for them.

### Sensitivity (seeds 901–972)

| Change | `newcomer` | `casual` |
| --- | --- | --- |
| Playtest 2 as it is | 71% | 79% |
| Every target ×0.9 | 78% | 79% |
| Every target ×1.1 | 74% | 76% |
| One action fewer every Measure | **57%** | 78% |
| One action more every Measure | 81% | **86%** |

A 10% change in targets is within the noise (about ±10 points at 72 seeds). Actions are the strong lever: one action is worth more than 10% on every target, and it hurts the careless shopper most. Change targets for fine adjustment and actions only for a large one.

### A curve with a middle

Every action of every Measure was played on 72 fresh seeds (1201–1272) by all five practitioners. Candidate curves were then scored against those ceilings. The table gives the share of Attempts that kept every target, and where in the climb the losses fall: the share of those reaching each Measure who lost it.

| Curve | Targets I–IX | `newcomer` | `casual` | `expert` | Never shops |
| --- | --- | --- | --- | --- | --- |
| Playtest 2 | 100 150 230 350 520 780 1150 1700 2500 | 75% | 83% | 90% | 0% |
| Playtest 2, steep | 100 150 240 360 540 800 1200 2000 3300 | 64% | 65% | 76% | 0% |
| **Middle ×1.25** | 100 160 260 420 650 975 1440 2000 2500 | 65% | 75% | 89% | 0% |
| Middle ×1.4 | 100 165 280 460 720 1100 1600 2200 2700 | 60% | 65% | 83% | 0% |

| Lost, of those who reached it (`casual`) | IV | V | VI | VII | VIII | IX |
| --- | --- | --- | --- | --- | --- | --- |
| Playtest 2 | 0% | 1% | 0% | 1% | 3% | 12% |
| Playtest 2, steep | 0% | 1% | 0% | 3% | 6% | **28%** |
| Middle ×1.25 | 0% | 1% | 3% | 6% | 6% | 10% |

The steep preset makes the Ninth harder still, which concentrates the danger even more. Raising IV–VIII by about a quarter and leaving the Ninth alone spreads the danger over V–IX. It costs the careless shopper ten points and the expert one, and it puts those who never shop out at IV to VI.

### Checked in real Attempts

The curve alone, and the curve with the relic price and The Hollow's Ninth from the recommendations, were played as Attempts on 72 more fresh seeds (1301–1372):

| Balance | `newcomer` | `casual` | `expert` | Never shops |
| --- | --- | --- | --- | --- |
| Playtest 2 | 69% | 74% | 93% | |
| Middle ×1.25 | 64% | 67% | 96% | |
| Middle ×1.25, relics $6, The Hollow's Ninth 1000 (**Playtest 3**) | 60% | 63% | 88% | 0 of 144 |

| Where Attempts ended (IV / V / VI / VII / VIII / IX) | `newcomer` | `casual` | `expert` |
| --- | --- | --- | --- |
| Playtest 2 | 3 / 0 / 1 / 0 / 4 / 10 | 0 / 1 / 0 / 1 / 5 / 8 | 0 / 0 / 0 / 0 / 0 / 5 |
| Playtest 3 | 3 / 4 / 3 / 4 / 8 / 3 | 1 / 3 / 0 / 2 / 7 / 10 | 0 / 0 / 0 / 3 / 4 / 2 |

Under Playtest 3, those who never shop are out mostly at IV–VI (`hoarder`) and IV–V (`casual-hoarder`). Those who shop lose across V–IX instead of mostly at IX, and the expert can lose before the Ninth. Kept Measures still leave four to six actions: the last actions of a Measure score the most, so a quarter on the target costs only one action or two. Measures III and IV ended 6 of the 72 newcomer Attempts under both balances. Those are weak first draws, not the new curve.

## Relics

### What each is worth

Each relic was given to the practitioner before Measure I, and every Measure was played to its last action. The score is compared with the same seed without the relic. The table gives the median ratio over 144 seeds (`newcomer`) for single Measures and for V–IX (the geometric mean of the five ratios on each seed). It also gives how often every target was reached (78% without a relic). For 17 relics it adds the V–IX figure for `casual` (16 seeds), who buys services and studies and weighs what it buys.

| Relic | Rarity | I | III | VI | IX | V–IX | Every target reached | V–IX, `casual` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hourglass | rare | +34% | +42% | +44% | +39% | **+50%** | 88% | +41% |
| The Dividend | rare | +0% | +31% | +39% | +34% | **+39%** | 85% | +15% |
| The Mint | common | +0% | +11% | +19% | +27% | **+30%** | 92% | +9% |
| Brotherhood | uncommon | +100% | +52% | +31% | +9% | **+28%** | 88% | +61% |
| The Menagerie | uncommon | +21% | +24% | +19% | +27% | **+27%** | 90% |  |
| Isolation | uncommon | +27% | +31% | +28% | +16% | **+27%** | 89% |  |
| Merchant's Coin | common | +0% | +6% | +14% | +32% | **+26%** | 92% | +7% |
| The Second Draft | uncommon | +15% | +15% | +17% | +14% | **+23%** | 85% |  |
| Ouroboros | uncommon | +7% | +17% | +12% | +24% | **+22%** | 79% |  |
| The Hermit | common | +89% | +50% | +24% | +9% | **+20%** | 87% | +18% |
| Empty Throne | rare | +15% | +19% | +16% | +17% | **+19%** | 86% |  |
| The Pendulum | uncommon | +0% | +0% | +14% | +10% | **+18%** | 78% |  |
| Ancient Foundation | uncommon | +36% | +24% | +15% | +10% | **+18%** | 85% |  |
| Perpetuity | legendary | +23% | +16% | +18% | +15% | **+18%** | 81% |  |
| First Principles | common | +23% | +25% | +16% | +14% | **+18%** | 87% |  |
| The Unremarkable | common | +102% | +57% | +27% | +4% | **+17%** | 85% | +23% |
| The Unadorned | common | +91% | +44% | +17% | +7% | **+17%** | 82% |  |
| The Prodigy | rare | +38% | +14% | +13% | +8% | **+16%** | 79% |  |
| Communion | uncommon | +0% | +0% | +9% | +11% | **+15%** | 81% |  |
| Trinity | legendary | +12% | +10% | +23% | +11% | **+15%** | 77% | +21% |
| Monochrome | uncommon | +60% | +34% | +16% | +8% | **+15%** | 85% |  |
| The Lapidary | uncommon | +0% | +8% | +11% | +12% | **+13%** | 82% |  |
| The Accompanist | rare | +6% | +9% | +8% | +3% | **+12%** | 81% |  |
| The Collector | uncommon | +37% | +23% | +12% | +5% | **+12%** | 85% |  |
| Architect's Seal | uncommon | +32% | +18% | +13% | +9% | **+11%** | 78% |  |
| The Collector's Eye | uncommon | +0% | +5% | +8% | +9% | **+10%** | 81% |  |
| The Junction | uncommon | +31% | +17% | +11% | +6% | **+10%** | 80% |  |
| Gilded Lineage | uncommon | +0% | +1% | +7% | +12% | **+9%** | 83% |  |
| Master Mason | common | +27% | +16% | +8% | +5% | **+9%** | 81% | +5% |
| The Returning Note | legendary | +7% | +9% | +8% | +8% | **+9%** | 81% |  |
| The Single Cut | uncommon | +0% | +3% | +4% | +6% | **+9%** | 83% |  |
| Aftershock | rare | +15% | +12% | +9% | +8% | **+9%** | 81% |  |
| The Grand Design | rare | +27% | +18% | +10% | +6% | **+8%** | 81% |  |
| Redoubled | rare | +0% | +4% | +8% | +5% | **+7%** | 81% |  |
| Sympathetic Cut | common | +0% | +0% | +0% | +7% | **+7%** | 78% |  |
| Amplifier | rare | +9% | +8% | +8% | +5% | **+7%** | 80% |  |
| The Unplayed | common | +7% | +8% | +5% | +6% | **+6%** | 81% |  |
| Ouroboric Echo | rare | +0% | +0% | +6% | +5% | **+6%** | 80% |  |
| Twin Crown | rare | +0% | +0% | +0% | +0% | **+6%** | 81% |  |
| Second Life | uncommon | +0% | +0% | +5% | +3% | **+5%** | 81% |  |
| Crownless Fortune | rare | +25% | +6% | +5% | +3% | **+4%** | 83% |  |
| Alchemist's Eye | common | +0% | +0% | +0% | +2% | **+4%** | 79% |  |
| Threefold Pact | uncommon | +0% | +0% | +0% | +3% | **+3%** | 83% |  |
| The Long Road | rare | +13% | +7% | +3% | +1% | **+3%** | 81% |  |
| Opening Move | common | +9% | +4% | +2% | +6% | **+2%** | 79% |  |
| Traveler | common | +0% | +0% | +1% | +4% | **+2%** | 78% |  |
| The Hoarder | uncommon | +0% | +0% | +0% | +0% | **+1%** | 80% |  |
| The Chisel | uncommon | +0% | +0% | +0% | +0% | **+1%** | 80% |  |
| Chromatic Bridge | rare | +0% | +0% | +0% | +0% | **+0%** | 81% | +2% |
| The Ninth Bell | rare | +0% | +0% | +0% | +0% | **+0%** | 80% | +0% |
| The Rosetta Stone | rare | +0% | +0% | +0% | +0% | **+0%** | 81% | +8% |
| Crown of Rings | rare | +0% | +0% | +0% | +0% | **+0%** | 80% | +0% |
| Hall of Mirrors | rare | +0% | +0% | +0% | +0% | **+0%** | 81% |  |
| The Last Word | legendary | +0% | +0% | +0% | +0% | **+0%** | 79% |  |
| The Inheritance | rare | +0% | +0% | +0% | +0% | **+0%** | 80% |  |
| Harmonic Crown | rare | +0% | +0% | +0% | +0% | **+0%** | 81% | +0% |
| The Bargain | rare | +0% | +0% | +0% | +0% | **+0%** | 80% | +8% |
| Small Fortune | rare | +0% | +0% | +0% | +0% | **+0%** | 80% | +0% |
| The Wild Court | rare | +0% | +0% | +0% | +0% | **+0%** | 76% | +2% |
| The Colorless Crown | rare | +0% | +0% | +0% | +0% | **+0%** | 76% |  |

### What stands out

- **Extra actions are the strongest thing in the game.** The Hourglass (+3 actions) adds 40–50% to every Measure for both shoppers. The Dividend adds 15–39% late. Both are rare, which is right, but the Hourglass is worth about twice any other relic but Brotherhood.
- **The plain-stone commons are enormous early and fade late.** The Unremarkable, The Hermit, The Unadorned (all common), Brotherhood and Monochrome add 60–100% to Measure I. That is before a practitioner has bought anything, and by IX it is under 10%. Being common, they are offered most often. Early power matters less here because I–III are easy anyway. Still, a first relic that doubles the Measure makes every other first purchase look poor.
- **The income commons are among the best for a buyer who spends.** The Mint and Merchant's Coin earn nothing in one Measure, so the rollout shoppers never bought them (0 of 582 offers). Over a whole Attempt, for `newcomer`, who turns every dollar into another relic, they add 26–30% late. They lift its rate of keeping every target from 78% to 92%, the highest of any relic. For `casual` they add 7–9%.
- **Rarity runs backwards.** The median late gain is +13% for commons, +12% for uncommons, +3% for rares and +12% for legendaries. Rares are offered 17% of the time and cost the same $5.
- **Twelve relics did nothing for `newcomer`** (under 2%): Chromatic Bridge, The Ninth Bell, The Rosetta Stone, Crown of Rings, Hall of Mirrors, The Last Word, The Inheritance, Harmonic Crown, The Bargain, Small Fortune, The Wild Court and The Colorless Crown. Most are build-arounds: they need Perfect Rings, Mirrors, Eternals, natural prismatic stones, two wild stones in one mill, mastery above I, Linked resonance or bought stones. A practitioner who doesn't plan for them gets nothing, and a person who does may get a lot (see the caveats). For `casual`, who buys services and studies, The Bargain and The Rosetta Stone add 8%. Small Fortune, Crown of Rings, Harmonic Crown and The Ninth Bell stayed at nothing for `casual` too. Hall of Mirrors, The Last Word, The Inheritance and The Colorless Crown rated 0% every time the rollout shoppers were offered them. One is dead whatever the plan: **Small Fortune** needs nine or fewer stones, and every starting bag holds 15, so it does nothing until six culls ($24).
- **Brotherhood is the strongest relic for a careful shopper.** Every mill of stones with no inscriptions scores ×2. `casual`, who buys few inscriptions, scored 61% more late with it, more than with the Hourglass.
- **The Hoarder** (+5 a mill for each stone above 15) starts at nothing with a 15-stone bag.

### Buying every relic

There is no limit on relics, every relic costs $5, and each Workshop offers two (three after a Greater Omen). `newcomer` buys every one it can afford. It holds a median 4 relics at III, 10 at VI and 17 at IX, against 6 for `casual` and `expert`. Thoughtless relic stacking alone wins 69–84%; the careless shopper does about as well as the careful one.

Raising the price of a relic, on seeds 901–972:

| Relic price | `newcomer` | `casual` | `expert` | Where `newcomer` lost (IV / V / VI / VII / VIII / IX) |
| --- | --- | --- | --- | --- |
| $5 (now) | 71% | 79% | 97% | 1 / 1 / 1 / 1 / 4 / 11 |
| $6 | 64% | 72% | 92% | 1 / 3 / 3 / 4 / 3 / 10 |
| $7 | **47%** | 64% | 89% | 2 / 2 / 5 / 7 / 6 / 14 |

The price is the lever that separates careless buying from careful buying. At $7 the shopper who buys every relic wins about half its Attempts, and its losses spread through V–IX. The careful shoppers give up less. The lab can't test a relic limit, a different price for each rarity, or selling relics, so these remain design choices.

## Omens

Each Omen was forced on its Measure from the same build and draw, and compared with a clear board (`casual`, 144 seeds; `expert`, 36):

| Measure | Omen | Score vs clear, `casual` | Target still reached, `casual` | `expert` |
| --- | --- | --- | --- | --- |
| III | The Short Measure | −40% | 97% | 100% |
| | The Missing Points | −16% | 100% | 100% |
| | The Waning | −12% | 100% | 100% |
| | The Fading | −7% | 100% | 100% |
| | The Dimmed Instrument | −4% | 100% | 100% |
| | The Empty Hand, Severance, Stillness, The Pale Stone | 0 to −1% | 99–100% | 100% |
| VI | The Great Silence | −25% | 97% | 100% |
| | The Broken Serpent | −12% | 97% | 97% |
| | The False Geometry | −5% | 99% | 100% |
| | The Closed Eye, Fixed Form, The Extinguished, Erasure, Unison, The Broken Circle, Division | 0 to −4% | 98–99% | 100% |
| IX | The Hollow (target 1250) | −72% | **76%** | 86% |
| | The Dissonance | −33% | **81%** | 86% |
| | The Ninth Seal | −32% | **74%** | 94% |
| | The Vanishing | −21% | 88% | 97% |
| | The Unchanging | −16% | 86% | 89% |
| | The Alchemist's Folly | −16% | 90% | 94% |
| | The Great Forgetting | −14% | 93% | 94% |
| | The Unwritten | −11% | 94% | 100% |
| | The Eclipse | −8% | 94% | 100% |
| | The Black Sun | −3% | 95% | 100% |
| | *(clear board)* | | 96% | 100% |

- **Lesser and Greater Omens never decide anything.** At III and VI a shopper scores 4–5 times the target, so even The Short Measure passes 97%. Meanwhile they pay $3, or $5 and an extra relic offer. They are a bonus, not a hazard. Across the whole grid they ended 2% of the shoppers' Measures III and under 1% of their Measures VI.
- **The Short Measure is the only Lesser Omen with teeth.** Three of 13 actions cost 40% of the score, because the last actions of a Measure score the most. It caused most of the few early losses: 10 of the 14 grid Attempts that shoppers lost at III (9 of them on one seed).
- **Final Omens are a lottery at the Ninth.** Drawing The Hollow, The Ninth Seal or The Dissonance costs a careful shopper 15–22 points of its chance to keep the Ninth. Drawing The Black Sun or The Eclipse costs 1–2. The Hollow is harsh even with its target halved: it silences every relic, and the practitioners hold 6 to 17.
- Several Omens did nothing measurable for these practitioners: The Empty Hand, Severance, Stillness, The Pale Stone, Unison, The Broken Circle, Division and Erasure. Some only matter to a player using a mechanic the practitioners rarely use (moves, Spectrum, Perfect Rings, inscriptions), so a person may feel them more. Still, none of them takes more than a few percent off a Measure that has four times its target to spare.

## Afflictions

Each kind was forced at the severity of its Measure (`casual`; `expert` agrees):

| Kind | IV, moderate | VII, severe | VIII, final | Final, target still reached |
| --- | --- | --- | --- | --- |
| Sealed Point | −20% | −26% | −40% | 81% |
| Seal | −7% | −9% | −18% | 92% |
| Dormancy | −4% | −7% | −14% | 98% |
| Insulation | 0% | 0% | −4% | 98% |
| Instability | 0% | 0% | −2% | 97% |
| Severance | 0% | 0% | 0% | 99% |
| Binding | 0% | 0% | 0% | 99% |
| Fracture | 0% | 0% | 0% | 98% |

Only points that refuse a stone (Sealed Point, Seal) or a stone that scores nothing (Dormancy) cost anything. The movement kinds (Severance, Binding, Fracture, Instability) cost nothing even for the search, which does move stones. With 12–14 actions and 15 stones, about nine actions in ten are placements, so there is little movement to obstruct. As drawn, the median Affliction cost nothing at IV–VIII, and Afflictions ended under 2% of those Measures for shoppers.

## Boards and instruments

Shoppers' win rate in the grid (`newcomer`, `casual` and `expert` pooled, 108 Attempts each):

| Board | Win rate | | Instrument | Win rate |
| --- | --- | --- | --- | --- |
| The Weaver | 94% | | The Automaton | 90% |
| The Labyrinth | 92% | | The Astrolabe | 88% |
| The Nexus | 91% | | The Carillon | 88% |
| The Fractured | 85% | | The Reckoner | 87% |
| Classic | 76% | | The Balance | 79% |
| The Ascetic | 70% | | The Prism | 77% |

Without the Workshop the order of boards is the same (`hoarder` keeps 4.6–4.8 Measures on Classic, The Ascetic and The Fractured, 5.4–5.7 on the other three). The gap between The Ascetic and The Weaver (24 points) is wider than any lever above. The Prism on The Ascetic won 9 of 18. Six seeds per pairing is thin, so read the order rather than the exact figures.

## Wares

How the rollout shoppers rated each ware on arrival: the next Measure's score with it, against without it. "Gain" is the median over every offer; it doesn't count anything that pays only later (income, growth, relics that wait for a build).

| Ware | Offered | Bought | Gain | Note |
| --- | --- | --- | --- | --- |
| Relics, best (Brotherhood, The Unremarkable, Perpetuity) | 34–243 | 99–100% | +44 to +73% | |
| Relics, median of all 60 | | | +5% | |
| Prism inscription | 425 | 60% | +17% | the only inscription worth buying for a next Measure |
| Every other inscription | 596–779 each | 0–24% | 0 to +2% | Quartz, Amethyst and Sapphire best of them |
| Linked study | 1,080 | 80% | +10% | |
| Other studies | 1,052–1,250 each | 1–18% | 0 to +1% | |
| Keystone, Anchor, Empowered, Royal engravings | 217–399 each | 49–64% | +6 to +9% | |
| Lens, Foundation, Momentum, Sanctuary, Gilded, Infusion, Crucible engravings | | 0–6% | 0% | |
| Services | 614–2,390 each | 16–33% | 0 to +3% | |
| Stock stones | 191–2,268 each | 4–29% | −6 to +1% | a stone dilutes the bag |

Most inscriptions and most studies are bought for a build that pays later, and a one-Measure rating can't see that. Still, Prism, Linked and four engravings are the clear picks, and the gap to the rest is wide. Relics outclass all of it: `newcomer`, who buys every relic and then inscriptions at random, wins as often as `casual`, who weighs every ware.

## Recommendations

Listed in order of how much each would change play.

**1. Raise the middle and keep the Ninth.** Use targets 100 160 260 420 650 975 1440 2000 2500. Measures IV–VIII then ask for a real share of a shopper's actions, and losses spread over V–IX instead of gathering at IX. Nobody who never shops gets further.

**2. Make relics cost something.** Raise the relic price to $6 alongside the new curve, or to $7 without it. This is the only lever that separates careless buying from careful buying.

Together, on fresh seeds: `newcomer` 60%, `casual` 63%, `expert` 88%, nobody without the Workshop. Losses fall from the Fifth to the Ninth (above). That is a little harder than Playtest 2 for every shopper; relics at $7 instead of $6 would push the careless shopper towards half (47% at $7 under Playtest 2's curve).

**3. Even out the final Omens.** The Ninth should be hard whichever Omen falls, not a coin toss between The Hollow and The Black Sun.
- The Hollow's Ninth: 1250 → 1000.
- The Ninth Seal: close about a fifth of the board instead of a quarter.
- The Dissonance: disable two of resonance, the instrument and extra activations, not all three.
- Or keep those three as they are and give The Black Sun, The Eclipse and The Unwritten more bite. Each costs under 11%.

**4. Give the Omen Measures stakes.** As things stand, Measures III and VI are free money and a free relic offer.
- Either raise an Omen Measure's target by about a quarter, so its reward pays for a real risk, or strengthen the Omens that cost under 5%.
- Soften The Short Measure to two fewer actions, so the one Lesser Omen with teeth stops causing the few early losses.

**5. Rein in the outlier relics, and give the dead ones a floor.** Each change below needs a small code change, and then a relic trial checks it (`--mode relics --relics …`).
- The Hourglass: +3 → +2 actions, which should still leave it among the strongest rares.
- The plain-stone commons, which double Measure I before anything is bought: The Unremarkable +30 → +15, The Unadorned +15 → +10, The Hermit +3 → +2 a point.
- Brotherhood: drop "or when none of them has one", or make it rare. As written it doubles nearly every early mill, and every late one for a shopper who doesn't inscribe.
- Small Fortune: "nine or fewer" → "twelve or fewer" stones (three culls), so it can trigger at all. The Hoarder: count from 12, not 15.
- The build-around rares (The Ninth Bell, Crown of Rings, Harmonic Crown, Hall of Mirrors, The Last Word, The Inheritance, The Colorless Crown, The Wild Court, Chromatic Bridge): give each a small effect that works without its build. A rare that pays nothing until planned for sits beside a common that pays at once, at the same $5.

**6. Make movement Afflictions matter, or weight the draw away from them.** Severance, Binding, Fracture and Instability cost nothing, because nine actions in ten are placements.
- Either let the generator favour Sealed Point, Seal and Dormancy at severe and final, or deal the movement kinds only paired with a sealing kind.
- The Affliction at VIII is meant to be severe, and as drawn its median cost is 0%.

**7. Boards and instruments.** The Ascetic and Classic run 18–24 points behind The Weaver, and The Prism and The Balance about 10 behind the other instruments. Six seeds a pairing is enough to see the order, not to tune it. Before changing a board, run `--grid --seeds 24` on it, or name The Ascetic as the hard board.

**8. Wares need no change yet.** Prism inscriptions, Linked studies and four engravings are the clear buys, and most other inscriptions and studies pay only for a build. That is fine while relics do most of the work; it is worth a second look once relics cost more.

A new opt-in preset, **Playtest 3** (`/?balance=playtest-3`), holds recommendations 1 and 2 and The Hollow's Ninth from 3, for people to play against Playtest 2. The other recommendations change rules, and are left for a decision.

## Caveats

- **These are bots.** The practitioners place first and move little; they never plan a Perfect Ring, a Spectrum, a Mirror chain or two wild stones in one mill. Build-around relics, and the Omens that stop those builds, will matter more to people. A relic that does nothing here is "does nothing unless planned for", not "useless". Even so, a rare that pays only when planned for, beside a common that pays at once, is a weak offer.
- **One Measure's rating isn't a whole Attempt's.** The ware table rates each ware on the next Measure. Income and growth pay later, and the relic trial shows they pay well.
- **Ceilings are a little pessimistic.** Playing every action earns only the base $7 for keeping a Measure, not the up to $3 for unused actions, so builds in ceilings are a little poorer than in Attempts.
- **Sample sizes.** A win rate at 72 seeds is good to about ±10 points; the grid's six seeds per pairing make its board and instrument figures rough. The relic and challenge trials compare like with like on the same seeds, so their differences are much tighter than their seed counts suggest.
- Human playtests, with the copied notes from **Copy playtest notes**, should settle what the lab can't: whether the middle Measures feel slack, and whether the build-around rares feel worth $5.
