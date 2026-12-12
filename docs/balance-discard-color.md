# Balance report: discarding, color Afflictions and Affliction density

This project added three things, in three stages, each tested on its own before the whole (see [the plan](plan-discard-color.md)):

1. **Nine discard relics**, in three branches: economy (Wastebasket, Pawnbroker, Kaleidoscope), manipulation (Curator, Limner's Brush, Phoenix) and scoring (Inkwell, Undertaker, Chromatic Funeral).
2. **Four color Afflictions**: Stained Glass from Measure III, Color Lock from IV, Discord from V, Alternation from VII.
3. **One more unit of Affliction from Measure II.** Measure I stays clear. On Classic the budgets are now II 3, III 3, IV 4–5, V 5, VI 5, VII 6–7, VIII 7–8, IX 7–9. A physical Omen gains one point, or `max(1, round(connections ÷ points))` connections under Severance.

> These runs were made before the three new formations (Exchange, Bridge, Equilibrium) and their relics were merged. Those add scoring to every board, so the figures below are a little low for the game as it now ships; the comparisons between old and new, and between builds, were made on the same code and still hold.

Targets and action budgets are unchanged. The discard relic values are unchanged from the plan's: after the tests below, none needed adjusting.

**Short answer.**

- **The new system is harder, by about as much as asked.** A newcomer keeps 2.2 points fewer Measures II–IX (49.4% → 47.2% with the nine in the pool). Attempts reach Measure V about 5–6 points less often, and win about half a point less often. The color Afflictions and the extra density each cost about a point a Measure, and the two add up.
- **The generator stays fair.** The budget rises by exactly one unit from Measure II. The validator had to reduce at most 0.12% of budgets (Measure VII). The rarity order holds: Stained Glass, then Color Lock, then Discord, then Alternation.
- **No discard relic makes discarding automatic.** Alone, most of them pay nothing to a player who does not plan around them. The strongest discard build matches, and does not beat, the strongest comparable build without discards.
- **The discard relics cost these practitioners Attempts.** With the nine in the relic pool, the newcomer keeps Measure V 5 points less often. It buys them and then hardly discards. That measures the bots as much as the relics; see the recommendations.

Recommendations are in their own section at the end.

## How it was tested

Every run is headless, through the real rules, by automated practitioners. They are not people:

- **Newcomer:** plays one action ahead, sees nothing of the bag, and buys what is on the counter without weighing it.
- **Careful:** plays the same way, and before discarding also weighs how well each stone fits the board.
- **Beam:** a search that sees the bag.

Each seed is played on one board and one instrument in turn, over all six boards.

| Run | What | Seeds | Records |
| --- | --- | --- | --- |
| `node sim/run.mjs discard --seeds 100` | Stage 1: relic sets granted before Measure I; the Workshop pool with and without the nine | 1–100 a board | 600 Attempts a group |
| `npm run balance -- --mode relics --trial newcomer` (and `--trial discarder`) | Each relic alone against none, playing every action | 1–120 | 120 a relic |
| `node sim/run.mjs afflictions --seeds 1000 --play-seeds 1000 --configs old,new --arms without,with` | Generation, Measures II–XII; play, Measures II–IX; old against new, with and without the nine | 1–1000 a board | 6,000 draws a Measure and configuration; 6,000 Attempts an arm |
| `node sim/run.mjs afflictions --only play --play-seeds 200 --first-seed 2001 --configs old,color,density,new --arms with,hybrid` | The two Stage 2 and 3 changes separately | 2001–2200 a board | 1,200 Attempts an arm |
| the same with `--configs old,new --arms trio` and `--arms strong` | Builds to compare the hybrid against | 2001–2200 a board | 1,200 Attempts an arm |
| the same with `--configs new --arms hybrid --values …` | Other discard relic values | 2001–2200 a board | 1,200 Attempts a value |

The Affliction study compares four configurations of the generator, switched in place for each draw:

| Configuration | Color Afflictions | Density |
| --- | --- | --- |
| `old` (the system before this project) | off | old |
| `color` | on | old |
| `density` | off | +1 unit |
| `new` (as it ships) | on | +1 unit |

It measures in two ways:

- **Each Measure from the same position.** A ceiling Attempt (no targets) is played under the shipped generator. At the start of each Measure II–IX, the same build and draw meet each configuration's challenge and play it out against the real target.
- **Whole Attempts.** Played from Measure I under one configuration throughout, shopping as the newcomer does.

The Stage 1 runs were made before Stages 2 and 3 existed. The relic trial and the Affliction study were run on the finished code.

## Stage 1: the discard relics

### Archetypes, granted before Measure I, no shopping

Each relic set is granted before Measure I. The Attempt is played to its end without shopping, so only the relics differ from the control. The greedy practitioner values a discard by what its relics pay.

| group (greedy) | kept III | kept V | won | Measures kept | discards a Measure | actions left on keeping | Kaleidoscope fired |
|---|---|---|---|---|---|---|---|
| none (control) | 75.3% | 2.8% | 0.0% | 3.06 | 0.00 | 3.10 | – |
| economy (Wastebasket, Pawnbroker, Kaleidoscope) | 73.0% | 10.7% | 0.2% | 3.19 | 1.48 | 3.12 | 23.5% |
| scoring (Undertaker, Funeral, Inkwell) | 84.7% | 9.2% | 0.0% | 3.57 | 2.82 | 2.78 | – |
| manipulation (Curator, Brush, Phoenix) | 76.2% | 3.2% | 0.0% | 3.06 | 0.19 | 3.10 | – |
| hybrid (Wastebasket, Kaleidoscope, Funeral) | 94.2% | 33.5% | 0.3% | 4.16 | 2.96 | 5.15 | 96.2% |
| the Kaleidoscope alone | 75.5% | 8.5% | 0.0% | 3.10 | 0.66 | 3.12 | 21.4% |
| the Undertaker alone | 76.3% | 4.0% | 0.0% | 3.11 | 0.50 | 2.79 | – |
| the Wastebasket alone | 72.5% | 2.7% | 0.0% | 2.98 | 0.75 | 3.16 | – |

The Pawnbroker, the Curator, the Phoenix and the Inkwell alone changed nothing for the greedy player. What each pays never outweighs the action a discard costs, so it never discarded. That is the intended shape: most of the nine only pay when something else gives the discard a reason.

- **The hybrid build is the strongest of the archetypes.** It kept Measure V in 33.5% of Attempts against 2.8% for the control, and the Kaleidoscope fired in 96% of its Measures. The Wastebasket makes the first color free, and the Kaleidoscope's four actions repay the rest. Without shopping it still almost never wins (0.3%). Whether it is too strong is taken up [below](#is-the-hybrid-build-too-strong).
- **The scoring branch works without help:** it kept Measure III in 84.7% of Attempts against 75.3%, at 2.8 discards a Measure.
- **The careful player** behaved like the greedy one, except with the manipulation set. There it discarded seven times as often (1.48 a Measure) and kept Measure III less often (55.2%). The Curator's look-ahead gives it a reason to discard that the score does not repay.
- **The beam search barely discards** (0.01–0.10 a Measure, whatever it holds), so its rows match the control within a point or two. It does not model what a discard brings in, so it is no evidence either way about skilled discarding.

### Each relic alone, score against none

The lab's relic trial plays every action of every Measure and compares scores. On the finished code (V–IX):

| relic | newcomer | careful (`discarder`) |
| --- | --- | --- |
| The Kaleidoscope | +31% | +20% |
| The Wastebasket | +4% | −1% |
| The Chromatic Funeral | 0% | −1% |

The Kaleidoscope sits mid-table among the rares, next to the Ninth Bell (+30%). The other discard relics show about 0%. So do the money and enabling relics that were already in the game, such as Merchant's Coin, The Mint and The Bargain. A discard spends an action that would otherwise score, and the trial counts only score.

### The Workshop pool, with the nine and without them

Whole Attempts with shopping, with the nine in the relic pool or removed from it for the run:

| practitioner | pool | kept III | kept V | won | Measures kept | discard relics bought | discards a Measure |
|---|---|---|---|---|---|---|---|
| newcomer (greedy) | with the nine | 88.7% | 38.3% | 0.8% | 4.24 | 0.73 | 0.18 |
| | without them | 91.2% | 45.2% | 2.8% | 4.52 | – | – |
| careful shopper (buys discard relics first) | with the nine | 88.3% | 38.8% | 0.7% | 4.22 | 0.81 | 0.18 |
| | without them | 91.2% | 45.2% | 2.8% | 4.52 | – | – |
| tactician (beam, buys as the newcomer) | with the nine | 96.3% | 53.7% | 4.0% | 4.94 | 0.88 | 0.02 |
| | without them | 96.8% | 62.2% | 9.0% | 5.34 | – | – |

**With the nine in the pool, these practitioners do worse.** They buy a discard relic in most Attempts (0.7–0.9 each) and then hardly discard: 0.18 a Measure for the greedy players, 0.02 for the search. The relic takes the money and the slot of one they would have used. For the tactician, the drop from 9.0% to 4.0% won, over 600 Attempts each, is about 3.5 standard errors, so not noise.

A person who buys the Kaleidoscope means to discard. These practitioners buy whatever is on the counter and play as if they had not bought it. The Affliction study below confirms the size of the gap on 1,000 seeds a board.

## Stages 2 and 3: generation

1,000 seeds on each of the six boards, Measures II–XII. Each cell is 6,000 Measures.

| Measure | budget old | budget new | points and connections touched, old | new | lines usable from the first action, old | new | least share open to one color, new | budgets reduced, new |
|---|---|---|---|---|---|---|---|---|
| II | 2.00 | 3.00 | 2.00 | 3.00 | 76.6% | 67.1% | 67.1% | 0.00% |
| III | 2.38 | 3.40 | 2.76 | 3.78 | 97.3% | 96.5% | 88.7% | 0.00% |
| IV | 3.43 | 4.43 | 3.58 | 4.60 | 87.4% | 89.0% | 78.9% | 0.00% |
| V | 4.16 | 5.16 | 4.30 | 5.51 | 82.0% | 86.5% | 72.6% | 0.00% |
| VI | 4.18 | 5.18 | 4.34 | 5.51 | 84.0% | 87.5% | 74.7% | 0.00% |
| VII | 5.58 | 6.58 | 5.86 | 6.98 | 81.8% | 86.2% | 73.1% | 0.12% |
| VIII | 6.51 | 7.51 | 6.73 | 7.85 | 83.0% | 86.3% | 76.0% | 0.00% |
| IX | 6.98 | 7.98 | 7.22 | 8.27 | 78.1% | 79.7% | 73.2% | 0.02% |

- **The budget rises by exactly one unit from Measure II.** Under the old system the validator reduced no budgets. Under the new one it reduced 0.12% at Measure VII, 0.02% at IX and none elsewhere.
- **Measure II tightens the most.** The lines usable from the first action fall from 76.6% to 67.1%. Measure II has no color Afflictions, so the extra unit is all physical.
- **From Measure IV, more lines stay usable than before**, although more points are touched. Color Afflictions take some of the budget that physical marks used to take. They restrict which stones may enter, not whether a line can be completed. The column "least share open to one color" counts that restriction: for the color worst served, 67–89% of lines can still be completed.

How often each color Affliction appears (the share of Measures carrying it, new configuration):

| Measure | Stained Glass | Color Lock | Discord | Alternation |
|---|---|---|---|---|
| III | 24.2% | – | – | – |
| IV | 18.9% | 10.9% | – | – |
| V | 21.1% | 14.3% | 8.0% | – |
| VI | 18.1% | 12.8% | 6.8% | – |
| VII | 16.7% | 10.6% | 8.4% | 3.7% |
| VIII | 18.9% | 5.1% | 4.1% | 2.0% |
| IX | 11.6% | 2.6% | 3.0% | 1.4% |
| **II–IX** | **16.2%** | **7.0%** | **3.8%** | **0.9%** |

Mean budget by board, new configuration:

| board | II | III | IV | V | VI | VII | VIII | IX |
|---|---|---|---|---|---|---|---|---|
| classic | 3.00 | 3.11 | 4.52 | 5.00 | 5.00 | 6.50 | 7.51 | 7.91 |
| weaver | 3.00 | 3.33 | 4.52 | 5.00 | 5.00 | 6.50 | 7.51 | 7.91 |
| nexus | 3.49 | 3.73 | 4.52 | 5.48 | 5.54 | 6.50 | 8.00 | 8.35 |
| labyrinth | 3.49 | 4.11 | 5.52 | 6.48 | 6.54 | 8.50 | 9.51 | 10.36 |
| ascetic | 2.00 | 3.00 | 3.00 | 4.00 | 4.00 | 5.00 | 5.00 | 5.45 |
| fractured | 3.00 | 3.11 | 4.52 | 5.00 | 5.00 | 6.50 | 7.51 | 7.91 |

## Stages 2 and 3: play

### Each Measure from the same position, old against new

1,000 seeds a board; each cell is 6,000 Measures. The share of Measures kept:

| pool | system | II | III | IV | V | VI | VII | VIII | IX | II–IX |
|---|---|---|---|---|---|---|---|---|---|---|
| without the nine | old | 97.6% | 93.0% | 85.5% | 51.5% | 30.0% | 31.5% | 24.3% | 15.6% | 53.6% |
| without the nine | new | 95.3% | 90.3% | 82.5% | 47.7% | 27.5% | 29.0% | 23.6% | 14.5% | 51.3% |
| with the nine | old | 97.3% | 92.0% | 82.8% | 44.6% | 23.8% | 25.6% | 17.9% | 11.3% | 49.4% |
| with the nine | new | 94.8% | 89.1% | 79.1% | 41.6% | 21.8% | 22.9% | 17.0% | 11.0% | 47.2% |

Paired net change (same seed, Measure and build): of the Measures kept under one system and lost under the other, the share that went each way.

| pool | II | III | IV | V | VI | VII | VIII | IX |
|---|---|---|---|---|---|---|---|---|
| without the nine | −2.3 | −2.7 | −3.0 | −3.9 | −2.6 | −2.5 | −0.7 | −1.1 |
| with the nine | −2.5 | −2.9 | −3.7 | −3.0 | −2.1 | −2.6 | −0.9 | −0.3 |

The new system costs 0.3–3.9 points a Measure, most at Measures IV and V. Some Measures are kept under the new system and lost under the old one: 4–6% at V–VII. A different challenge is not always a harder one.

By board, Measures II–IX kept, with the nine (the game as it ships):

| board | old | new | change |
|---|---|---|---|
| classic | 44.8% | 42.5% | −2.3 |
| weaver | 52.6% | 50.8% | −1.8 |
| nexus | 50.3% | 48.3% | −2.0 |
| labyrinth | 60.7% | 59.0% | −1.7 |
| ascetic | 41.9% | 39.1% | −2.8 |
| fractured | 46.3% | 43.4% | −2.9 |

### Whole Attempts: completion with and without the discard relics

1,000 seeds a board; 6,000 Attempts a row:

| pool | system | kept III | kept V | kept VII | won | Measures kept |
|---|---|---|---|---|---|---|
| without the nine | old | 90.1% | 44.6% | 12.2% | 2.9% | 4.52 |
| without the nine | new | 85.4% | 39.2% | 10.5% | 2.3% | 4.28 |
| with the nine | old | 89.3% | 39.8% | 8.9% | 1.9% | 4.34 |
| with the nine | new | 84.9% | 34.0% | 7.5% | 1.4% | 4.09 |

- **The new system's cost:**
  - kept V: −5.4 points without the nine, −5.8 with them;
  - won: −0.6 and −0.5 points;
  - Measures kept: about a quarter of a Measure fewer.
- **The nine's cost to this practitioner:**
  - kept V: −4.8 points under the old system, −5.2 under the new;
  - won: about one point fewer.

  The cause is the one Stage 1 found: it buys them and does not use them.

These win rates are for a newcomer who shops without weighing. The [Playtest 4 report](balance-playtest-4.md) puts better shoppers well above them.

### The two changes separately

On 200 seeds a board (1,200 Attempts an arm), with the nine in the pool:

| system | Measures II–IX kept | Attempts keeping V | won |
|---|---|---|---|
| old | 49.6% | 39.2% | 1.8% |
| color only | 48.6% | 38.3% | 1.9% |
| density only | 48.5% | 36.7% | 2.0% |
| new (both) | 47.1% | 34.0% | 1.4% |

Each change costs about a point a Measure, and together they cost 2.5: they roughly add up. The extra unit costs more than the colors in whole Attempts (−2.5 points keeping V against −0.9). Its largest effect is at Measure II (−3.2 points), which every Attempt meets. At 1,200 Attempts the win rates are within noise of each other (one standard error is about 0.4 points).

## Is the hybrid build too strong?

The Wastebasket, the Kaleidoscope and the Chromatic Funeral together were the strongest discard build in Stage 1. Each Measure, the build discards a red, a blue and a green stone: the first costs nothing and the Kaleidoscope pays four actions back. That nets two actions, three stones cycled out of the hand, and +45% on every later mill.

To judge it, the build was granted before Measure I, played with care, and set beside two others of the same rarities (a common and two rares), granted and played the same way:

- **Random trio:** a common and two rares outside the nine, picked by the seed.
- **Strong trio:** the Hermit, the Hourglass and the Colorless Crown, the strongest common and rares outside the nine in the lab's relic trial. The Hourglass alone gives two actions every Measure, the same as the hybrid's net refund, with no condition.

200 seeds a board, 1,200 Attempts each:

| build | system | Measures II–IX kept | kept V | kept VII | won |
|---|---|---|---|---|---|
| hybrid (Wastebasket, Kaleidoscope, Funeral) | old | 84.6% | 89.3% | 65.4% | 37.3% |
| | new | 83.0% | 87.4% | 59.3% | 31.2% |
| random trio | old | 65.3% | 67.8% | 28.1% | 9.9% |
| | new | 63.2% | 61.2% | 22.0% | 6.8% |
| strong trio (Hermit, Hourglass, Colorless Crown) | old | 85.4% | 95.9% | 69.4% | 35.8% |
| | new | 83.5% | 93.0% | 62.7% | 30.0% |

**The hybrid matches the strongest comparable build and does not exceed it:** 31.2% won against 30.0%, well within noise (one standard error is about 1.3 points). The new system costs both of them about the same. Against an average trio it wins four to five times as often, but so does the strong trio. A build of three relics chosen to work together should beat three picked at random.

Lower values were tried for the hybrid under the new system before reaching that conclusion:

| values | Measures II–IX kept | kept V | kept VII | won |
|---|---|---|---|---|
| as shipped (Kaleidoscope 4 actions, Funeral +15% a color) | 83.0% | 87.4% | 59.3% | 31.2% |
| Funeral +10% | 78.9% | 82.5% | 52.7% | 26.0% |
| Kaleidoscope 3 | 76.3% | 80.0% | 45.3% | 19.1% |
| Funeral +10%, Kaleidoscope 3 | 70.5% | 75.1% | 38.5% | 15.8% |

With three actions, the Kaleidoscope only gives back what the three discards cost. In the relic trial it fell from +31% to +0% for the newcomer and from +20% to +0% for the careful player: a rare that does nothing on its own. The Funeral is already about 0% alone, and +10% would make it a relic bought only for the combination. Neither cut is needed, given the comparison above, so the values stay as shipped.

Discarding is still not automatic for the hybrid. Its refund depends on holding three colors, each discard empties the bag a little faster, and the stones set aside do not come back until the Measure ends. The Hourglass's two actions come with none of those conditions.

## Caveats

- **These are automated practitioners, not people.** The newcomer plays one action ahead and buys without weighing. None of them plans a discard several actions ahead, and the beam search barely discards at all. Everything said here about discarding is a lower bound on what a person who means to discard will get.
- **Granted builds start at Measure I.** In a real Attempt the hybrid has to be found in the Workshop: one common and two rares, when a relic offered is rare 15% of the time after the First Measure, rising toward 25%. Its win rate here is the build's ceiling, not how often players will see it.
- **The Stage 1 runs predate Stages 2 and 3.** The study above reran the pool comparison and the hybrid on the finished code, and the conclusions held.
- **Endless Measures beyond IX** were generated (the study covers II–XII) but not played.

## Recommendations

These are for discussion. None has been applied, and those that touch targets, actions or density wait on your approval.

1. **Keep the discard relic values as they are.** The hybrid build matches the best comparable build without discards, and every cut that tamed it also gutted a relic alone. Revisit only if playtests with people show the hybrid winning far more often than other deliberate builds.

2. **Teach a practitioner to plan discards before acting on the pool result.** With the nine in the pool, the newcomer reached Measure V about 5 points less often and won about one point less often. The cause is that the bots buy discard relics and then barely discard (0.18 a Measure; the search 0.02). Two possible fixes, in order:
   - Give the beam search a model of the discard, judged on the forecast only and not on the bag. Then rerun the pool experiment (`sim/discard.ts`).
   - If a player who discards on purpose still does worse with the nine in the pool, the relics that pay nothing alone need a little more. Those are the Pawnbroker, the Curator, the Phoenix, the Inkwell and the Funeral. Alternatively, the Workshop's affinity could favor the discard tag more strongly once a discard relic is owned, so they come in sets rather than singly. Both changes are within this project's limits.

3. **Watch Measure II.** It is the sharpest change. The lines usable from the first action fall from 76.6% to 67.1%, and the newcomer keeps Measure II 2.3–3.3 points less often. Every Attempt meets it. If playtests show it as a wall for new players, one number would set the extra unit to begin at Measure III (`extraFrom: 3` in `CHALLENGE_CONFIG`). That would give back most of the change at II and keep it everywhere else. This needs your approval, since it changes density.

4. **Treat the rest of the tightening as intended, and watch Ascetic and Fractured.** Over Measures II–IX, the new system costs about 2.2 points of Measures kept, about 5.5 points of Attempts reaching V, and about half a point of wins. Ascetic and Fractured lose the most (−2.8 and −2.9 points a Measure). If Ascetic proves too tight, its budgets are already the lowest, so the lever would be its Omen mix rather than density.

5. **Leave the color rarities as they are for now.** Over Measures II–IX, Alternation appears in 0.9% of Measures and Discord in 3.8%. Many players will meet Alternation only in their later Attempts. The Codex, the inspector and the engraving tray explain it when they do. If it should be met more often, its weight (0.35) could rise toward Discord's (0.5); it would still be the rarest, since it begins two Measures later.

6. **Playtest with people before any further tuning.** Two things to watch:
   - whether people who buy a discard relic then discard;
   - whether the forecast slip and the refusal notes for the color Afflictions are read before a stone is played, rather than after it is refused.
