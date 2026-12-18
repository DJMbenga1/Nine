# Spectrum and the Reflection mastery trial

**Spectrum won 158 of 1,100 seeds. It found 71 wins that both Reflection and Bridge missed.** Most of its winning runs combined Spectrum with Linked Mills. Its biggest hurdle was getting enough points out of that combination in Measure VI.

## Same seeds, same Workshop

Each bot played Ordinary on Labyrinth with the Reckoner, using the nine Playtest 10 targets ending at 12,500. The bots knew the seed and searched up to eight routes apiece on seeds 1–100 and the same 1,000 spread seeds. Only Double Mills were prohibited in this comparison. We reran Reflection and Bridge after the [Workshop change](https://github.com/DJMbenga1/Nine/commit/7556a8b2deadc7314ed6aefb17c95fec6e427099) reduced the odds of repeat offers. That change affects which purchases are possible on a given seed.

| Specialist | After 1 try | After 2 | After 4 | After 8 | Win rate | Wins using its specialty |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bridge | 136 | 186 | 276 | 385 | 35.0% | 383 |
| Reflection | 47 | 63 | 112 | 181 | 16.5% | 179 |
| Spectrum | 50 | 61 | 87 | 158 | 14.4% | 158 |

Together, the three specialists won 526 distinct seeds (47.8%). Bridge and Reflection covered 455 of them. Spectrum overlapped with Bridge on 72 seeds and with Reflection on 33, including 18 won by all three. Each bot stops at its first victory. A miss leaves the seed unresolved. More attempts or different decisions can change these rates.

## How Spectrum won

The [Spectrum planner](../scripts/balance/solver/spectrum.ts) looks for three mills that can stand together. It saves a stone of each ordinary color to give each mill its color and tries to place wild stones at intersections. Two shared wilds can bring a nine-placement setup down to seven. In the Workshop it tries to replace scarce colors, studies Spectrum and seeks effects such as Threefold Pact and The Three Principles. It can clear a Measure another way if the three-color setup falls short.

- **Consistency.** Spectrum scored in 7.07 Measures per win on average. It scored in at least six Measures on 132 wins, in all nine on 29 wins and in the final Measure on 130 wins.
- **Other formations.** 155 wins included Linked Mills, with 9.16 Linked Mills per win across all 158 wins. Just four included Bridge and one included Reflection. The other 153 used neither. Seed 5 won on the first try with eight Spectrums, 13 Linked Mills and a final Measure score of 15,383.
- **Relics.** 60 winning routes ended with Alchemist’s Eye, 36 with Threefold Pact and 23 with The Three Principles. These counts overlap. They describe the final collection and cannot tell us what would have happened without each relic.

| Where the best Spectrum attempt stopped | Seeds | Scored Spectrum there | Median score when it scored | Target | Median actions left just after Spectrum |
| --- | ---: | ---: | ---: | ---: | ---: |
| VI | 377 | 267 | 2,837 | 3,800 | 4 |
| IX | 126 | 88 | 7,334.5 | 12,500 | 4 |

For each of the 942 unresolved seeds, the saved route reached the furthest Measure, breaking ties by score there. In most of the misses above, the bot had already completed Spectrum. The next test should look at how it spends the remaining actions and builds up Linked Mills before changing Spectrum’s points.

Perfect Ring appeared in 68 of 181 Reflection wins, 101 of 385 Bridge wins and none of the 158 Spectrum wins. Those counts show that Perfect Ring fits some strategies. A dedicated Perfect Ring bot would be needed to measure how reliably this search can build around it.

## What if Reflection gained 450 points per mastery level?

The trial kept the first award at 300 and still required three completions to earn a mastery level through practice. It raised the bonus for each level after I from 300 to 450. At mastery III, Reflection would pay 1,200 instead of 900 before multipliers. Bridge and every relic kept their existing effects. The bots searched afresh at each setting, so they could change placements and purchases. This trial ran in memory. The [follow-up](#the-silver-diptych) added the mastery change and a new relic to the playable game.

| Bot and options | Standard wins | Trial wins | Gained seeds | Lost seeds | Change in win rate |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reflection, Bridge allowed | 181 (16.5%) | 204 (18.5%) | 77 | 54 | +2.1 pp |
| Bridge, Reflection allowed | 385 (35.0%) | 390 (35.5%) | 21 | 16 | +0.5 pp |
| Reflection, Bridge prohibited for the bot | 61 (5.5%) | 72 (6.5%) | 30 | 19 | +1.0 pp |

Changes in percentage points use unrounded rates. The gain for Reflection was modest, and the two searches often won different seeds. A higher award can end a Measure earlier and change the following Workshop and the bot’s decisions. For instance, the Reflection bot found 77 new wins but missed 54 seeds it had previously solved.

**Can Reflection carry a run without Bridge?** The last row repeats the [isolation test](isolated-specialists.md) under the current Workshop odds. The bot avoided moves that score Bridge, and Double Mills stayed banned. We replayed the winning route or best miss for all 2,200 cases during the experiment. Counting only wins that actually scored Reflection gives 59 at standard mastery and 71 with the change. The number of best attempts that stopped in VI fell from 468 to 413. The gain helps, but only 72 seeds cleared all nine Measures even with the larger award.

**Design recommendation.** Keep the ability to score both formations. Higher mastery rewards repeated investment in Reflection and had a smaller effect on the Bridge bot here. For a separate relic test, try “When you score Reflection, the older of the two mills scores again.” That gives the player a reason to put strong stones in the first mill and leaves the next move open. The follow-up below tests both changes together.

## The Silver Diptych

The [playable update](https://github.com/DJMbenga1/Nine/tree/1a10cc9cfe842ebdfb7d1c4cea158ef44fc20f3f) raised Reflection’s mastery gain to 450 and added [The Silver Diptych](ninefold-formations.md#formation-support). Both specialists can buy it. Each copy replays the older mill when Reflection scores. The bots could still use both formations, with Double Mills banned throughout.

| Specialist | Before | Mastery trial only | Playable update | Wins that triggered the Diptych |
| --- | ---: | ---: | ---: | ---: |
| Reflection | 181 (16.5%) | 204 (18.5%) | 196 (17.8%) | 28 |
| Bridge | 385 (35.0%) | 390 (35.5%) | 397 (36.1%) | 18 |

The two specialists found 479 distinct wins on the same 1,100 seeds at eight attempts each. All 2,200 saved routes replayed successfully. Adding an item to the Workshop changes other offers on the same seed, and the bots now value the new relic. The differences between columns cannot isolate the relic’s effect. For example, the Reflection bot gained 75 seeds and missed 83 compared with the mastery trial alone.

[Seed results](solver/silver-diptych.csv) · [Route details](solver/silver-diptych-details.csv) · [Saved routes](solver/silver-diptych.json.gz) · [Diptych scores on winning routes](solver/silver-diptych-replays.csv)

Each row of the last file represents one replayed mill. The score column is the whole action, including the replay. Multiple copies can play the same mill in one action. On seed 3841518314 the Reflection bot earned 7,500 of its 10,935 points on one action in IX from the older mill.

To verify these results, use the playable update linked above and run `npm ci` followed by these commands.

```sh
npm run specialists -- --verify docs/solver/silver-diptych.json.gz --csv .balance/diptych.csv --details .balance/diptych-details.csv
npm run specialists -- --verify docs/solver/silver-diptych.json.gz --role reflection --trace 3841518314
```

## Data and reproduction

Replaying all 3,300 standard routes, including the best misses, confirmed their outcomes and found zero Double Mills. The per-seed bot columns give the first winning attempt from 1 to 8. A blank means the search found no win. The archived `previous_doubles_allowed` column in the standard files comes from the old solver under older rules and plays no part in this comparison.

| Sample | Files |
| --- | --- |
| Spectrum | [Seeds](solver/spectrum.csv) · [Details](solver/spectrum-details.csv) · [Replays](solver/spectrum.json.gz) |
| Reflection and Bridge | [Seeds](solver/spectrum-controls.csv) · [Details](solver/spectrum-controls-details.csv) · [Replays](solver/spectrum-controls.json.gz) |
| All three specialists | [Formation counts on each winning route](solver/spectrum-win-formations.csv) |
| Reflection mastery experiment | [Results at both settings](solver/reflection-mastery-trial.csv) |

Use the [solver and game rules from this test](https://github.com/DJMbenga1/Nine/tree/10f7d6c64c3604a09643018b09ec7470e83df581) and run `npm ci`. The first two commands replay the standard panel. The third traces seed 5 move by move.

```sh
npm run specialists -- --verify docs/solver/spectrum.json.gz --csv .balance/spectrum.csv --details .balance/spectrum-details.csv
npm run specialists -- --verify docs/solver/spectrum-controls.json.gz --csv .balance/controls.csv --details .balance/controls-details.csv
npm run solve -- --specialist spectrum --board labyrinth --device reckoner --start 5 --budget 8 --trace 5
```

To repeat the searches, use the following commands.

```sh
npm run specialists -- --roles spectrum --count 1100 --budget 8 --workers 4 --out .balance/new-spectrum.json.gz --csv .balance/new-spectrum.csv
npm run specialists -- --roles reflection,bridge --count 1100 --budget 8 --workers 4 --out .balance/new-controls.json.gz --csv .balance/new-controls.csv
npm run specialists -- --roles reflection --isolate --count 1100 --budget 8 --workers 4 --out .balance/alone.json.gz --csv .balance/alone.csv
```

The trial varied only `FORMATION_DEFS.reflection.perLevel` in memory. To reproduce it in a separate checkout, set that field to 450 in [defs.ts](../src/game/defs.ts) and repeat the last two searches there. The trial CSV records first winning attempts for both settings. The extra columns for the isolated bot give the total Reflections and last Measure on its win or best miss at each setting. Saved route archives use standard scoring.
