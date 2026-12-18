# Reflection and Bridge without Double Mills

**Bridge won 412/1,100 seeds (37.5%) and Reflection won 195/1,100 (17.7%).** The two specialists cleared 492 distinct seeds together. 115 were wins for both bots, 297 were unique to Bridge and 80 were unique to Reflection. Each bot had up to eight attempts on each seed. All wins and the best recorded misses were replayed with Double Mills banned.

**Keep Bridge where it is for now.** The Bridge specialist earned both awards in 391 of its 412 wins (94.9%). It can build opposite mills first and then join them with one more stone. Reflection is worth investigating on its own. It pays once a Measure as a separate award. A Bridge can score repeatedly and send resonance through its supports. A buff to Reflection can also strengthen the Bridge strategy.

## Results across the balance updates

The game changed twice during the study. Both bots used the same decision rules, seed list, setup and budget throughout. Each row links to the rules used to replay its routes.

| Game rules | Bridge | Reflection | Either bot | Results and replays |
| --- | ---: | ---: | ---: | --- |
| [Original comparison](https://github.com/DJMbenga1/Nine/tree/019c051ddd4b5a0ea7034739f184e6c6208da6b4) | 375 (34.1%) | 181 (16.5%) | 449 (40.8%) | [Seeds](solver/reflection-bridge-matched.csv) · [Details](solver/reflection-bridge-matched-details.csv) · [Routes](solver/reflection-bridge-matched.json.gz) |
| [24 item changes](https://github.com/DJMbenga1/Nine/tree/59317abc8a118e8aed1425d35712814490550196) | 408 (37.1%) | 193 (17.5%) | 487 (44.3%) | [Seeds](solver/reflection-bridge-items.csv) · [Details](solver/reflection-bridge-items-details.csv) · [Routes](solver/reflection-bridge-items.json.gz) |
| [Seven further relic buffs and Jasper](https://github.com/DJMbenga1/Nine/tree/999a5eeed74bd1e64fa2bc0670bd463f23804bb9) | 412 (37.5%) | 195 (17.7%) | 492 (44.7%) | [Seeds](solver/reflection-bridge.csv) · [Details](solver/reflection-bridge-details.csv) · [Routes](solver/reflection-bridge.json.gz) |

Only the first row uses the same game rules as the [previous eight specialists](no-double-mills.md). Bridge ranked first there, ahead of the relic specialist’s 302 wins. Reflection ranked eighth, behind small bag’s 207 and ahead of monochrome’s 139. Of the 449 previously unresolved seeds, 94 fell to Bridge alone, 24 to Reflection alone and 27 to both. That raises coverage from **651 to 796 of 1,100** (59.2% to 72.4%). Adding two bots also adds up to 16 candidate routes per seed.

## What happened on the last set of rules

| Result | Bridge bot | Reflection bot |
| --- | ---: | ---: |
| Wins after 1 / 2 / 4 / 8 attempts | 143 / 203 / 290 / 412 | 57 / 76 / 110 / 195 |
| Wins scoring the preferred formation at least once | 407 | 192 |
| Wins scoring both formations | 391 | 172 |
| Average Bridges per win | 7.1 | 3.7 |
| Average Reflections per win | 4.9 | 8.1 |
| Average final mastery of the preferred formation on wins | 6.5 | 4.9 |
| Seeds whose best miss stopped in Measure VI | 172 | 260 |
| Seeds whose best miss reached Measure IX | 210 | 215 |
| Of those, scored the preferred formation in IX | 181 | 194 |
| Median IX score when it scored and still lost, out of 12,500 | 6,891 | 6,140 |
| Median actions left just after that formation first scored in those misses | 3 | 4 |

On 194 of its 215 misses in IX, the Reflection specialist made a Reflection. Its median score on those 194 routes was still less than half the target. Getting the two mills to stand together is only part of the problem.

The Delphic Tripod triggered on 81 Reflection wins and The Memory Glass on 22. The Keystone triggered on 63 Bridge wins and The Abutments on 37. These counts include only actual effects. They depend on what the Workshop offered and what the bot bought.

## Two balance checks

**An extra 20% on the final Measure.** The [replay check](../scripts/balance/solver/ninth-margin.ts) starts with each retained IX miss that scored the preferred formation in IX. It first reproduces the original score. Then it repeats those decisions with that formation’s base and per-level increase raised by 20% for IX alone. Reflection goes from 300 and 300 to 360 and 360. Bridge goes from 150 and 165 to 180 and 198.

| Specialist | IX misses | Scored its formation | Higher score | Extra wins |
| --- | ---: | ---: | ---: | ---: |
| Bridge | 210 | 181 | 123 | 12 |
| Reflection | 215 | 194 | 161 | 4 |

This checks the margin on those moves. It leaves earlier Measures and shopping decisions untouched. Changing points from the start could lead the bots down different routes.

**Faster Reflection practice.** In a separate copy of the last rules, Reflection needed two completions per level instead of three. Both bots played all 1,100 seeds again with one attempt each, allowing their moves and purchases to change. Compare this with the first attempt on the same seed under the standard rules. [See the paired results](solver/reflection-bridge-practice.csv).

| Specialist | Standard | Faster practice | New wins | Lost wins | Net wins |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bridge | 143 | 151 | 18 | 10 | +8 |
| Reflection | 57 | 66 | 29 | 20 | +9 |

Faster practice gave both bots about the same number of extra wins. Reflection gained one win relative to Bridge, with 49 of its outcomes changing. That is too little evidence to recommend a practice change. The next test should separate their dependence on each other. Run the same seeds with each bot barred from scoring the other formation, while still banning Double Mills.

Neither experiment changes the playable game.

## How the two specialists play

Both use the actual bag order, pay for their discards and buy from the seeded Workshop. The planner tests legal placements on the board in play. Every candidate passes through the same Double Mill guard as the other bots. The engine has the final say on whether a formation scored.

**Reflection** finds pairs of lines related by a half turn, collects stones that can take the same color, and looks for a way to play another scoring line afterward. A Looking Glass can provide the sixth stone. The bot skips the plan under The Unison. It gives priority to Reflection studies, The Delphic Tripod and The Memory Glass.

**Bridge** starts with two separate supports and reserves the gap in a third line for the last move. It can use a wild at a junction to connect different colors. It favors The Keystone, The Abutments, The Monochord and The Meeting Stone. In later Measures it can take a Reflection on the way to a Bridge. In early Measures the Reflection may clear the target immediately, so it also tries offset supports to earn Bridge practice.

Both bots use other scoring moves if they cannot complete their preferred opening. They check up to three ranked layouts, with one extra offset layout if a mirrored pair would end the Measure early. The old specialists have different opening heuristics. The eight-attempt cap counts candidate routes. Move previews and CPU time vary by strategy.

## How to read the files

Each specialist plays on Ordinary with the Labyrinth and Reckoner. The sample contains seeds 1–100 and the same 1,000 spread seeds as the earlier panel. The targets end at 12,500 in Measure IX. The first verified victory ends that bot’s search on a seed. These are win rates for the two strategies within this search budget. They do not measure optimal play. The verifier checks every decision for Double Mills, including restored doubles and moves later reset by Last Rites.

- The results CSV gives the number of the first winning attempt. A blank means all eight attempts missed. The `previous_doubles_allowed` column refers to the original unrestricted solver.
- The archive contains one route per bot and seed. For an unresolved seed it stores the candidate that got furthest, breaking ties by score within that Measure. The verifier checks that it reached that Measure and score without a win. This is a sample of the closest attempts. It cannot prove a seed is unwinnable.
- The details CSV records the last Measure, its score and target, lifetime formation counts, and how many Measures scored the preferred formation. `actions_left_sum` adds up the actions left immediately after the first such score in each of those Measures. `last_focus_count` and `last_focus_actions_left` refer to the last Measure alone. A blank means the formation did not score there. The relic columns flag a triggered effect at any point on the route.

## Reproduction

Choose the game revision linked in the results table, then run `npm ci`. The commands below use the final row. The default panel contains ten specialists. Use `--roles` to select a subset. The earlier eight-bot archives retain their original roster.

```sh
npm run specialists -- --roles reflection,bridge --count 1100 --budget 8 --workers 4 --out .balance/pair.json.gz --csv .balance/pair.csv
npm run specialists -- --verify docs/solver/reflection-bridge.json.gz --details .balance/details.csv
npm run specialists -- --verify docs/solver/reflection-bridge.json.gz --trace 1 --role bridge
npx vite-node scripts/balance/solver/ninth-margin.ts docs/solver/reflection-bridge.json.gz
npm run solve -- --board labyrinth --device reckoner --specialist reflection --start 137 --budget 8 --trace 137
```

For the matched comparison, use the [solver with the earlier item rules](https://github.com/DJMbenga1/Nine/tree/019c051ddd4b5a0ea7034739f184e6c6208da6b4) and verify `docs/solver/reflection-bridge-matched.json.gz`. The same checkout can also verify `docs/solver/formation-support.json.gz`. Changing the item pool can invalidate a recorded sequence of purchases.

To reproduce the faster practice check, use a separate checkout of the last rules. Set only `FORMATION_DEFS.reflection.practice` in `src/game/defs.ts` to 2, then run the first command above with `--budget 1` and a different output path. Compare each win with the standard CSV entries equal to 1.
