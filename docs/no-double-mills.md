# Which strategies can win without Double Mills?

The [Reflection and Bridge follow-up](reflection-bridge.md) adds two dedicated bots to this eight-bot comparison and tests both again after the item changes.

## After the formation changes

**The bots found wins on 651 of 1,100 seeds (59.2%), up from 633 (57.5%).** Linked Mill gained the most. It now finishes 25 wins behind the leader, compared with 93 before. The leader is still the relic specialist.

The comparison uses the same 100 pilot seeds and 1,000 spread seeds, the Labyrinth and Reckoner on Ordinary, the same nine targets ending at 12,500, and up to eight candidates per bot per seed. Every one of the 1,876 successful bot and seed pairs replayed from the deal through IX with zero Double Mills, including restored Doubles and moves later undone by Last Rites.

| Bot | Before | After | Change in wins | Change in percentage points | Newly won | Previously won, now missed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Relic multipliers | 307 (27.9%) | 302 (27.5%) | −5 | −0.5 | 127 | 132 |
| Restoration | 301 (27.4%) | 299 (27.2%) | −2 | −0.2 | 130 | 132 |
| Generalist | 285 (25.9%) | 299 (27.2%) | +14 | +1.3 | 140 | 126 |
| Linked Mill and resonance | 214 (19.5%) | 277 (25.2%) | +63 | +5.7 | 148 | 85 |
| Exchange | 286 (26.0%) | 266 (24.2%) | −20 | −1.8 | 117 | 137 |
| Small bag | 237 (21.5%) | 207 (18.8%) | −30 | −2.7 | 86 | 116 |
| Monochrome | 127 (11.5%) | 139 (12.6%) | +12 | +1.1 | 93 | 81 |
| Double Mill specialist on fallback | 98 (8.9%) | 87 (7.9%) | −11 | −1.0 | 52 | 63 |
| At least one bot | 633 (57.5%) | 651 (59.2%) | +18 | +1.6 | 146 | 128 |

Percentage-point changes use the unrounded rates. At the full budget, the two panels share 505 solved seeds. Another 146 were new wins, and 128 previous wins fell outside the budget this time. **449 seeds remain unresolved under the new rules.** Taking only the first route from each bot, a total of eight tries per seed, covered 393 seeds (35.7%), up from 371 (33.7%).

The [changes](ninefold-formations.md#formation-support) add three relics and Lapis, reduce the practice needed for Linked Mill from four to three and raise Reflection's starting award from 225 to 300. The specialists can buy the new items. Linked favors Lapis and Exchange favors The Turnstile. Changing the Workshop pool changes the offers a seed produces, so the table measures the whole update. A drop for a particular bot cannot be attributed to its new relic from these results alone.

### What the bots used

These counts refer to winning routes, so one seed may appear under several bots. Each route counts at most once per effect.

- **Linked Mill** averaged 8.6 Linked Mills per win, up from 8.2. Lapis multiplied a stone in 184 of its 277 wins (66.4%). It found 42 wins that no other bot found, up from 21.
- **Exchange** averaged 7.6 Exchanges per win, up from 7.3. The Turnstile returned an action in 22 of its 266 wins. The Exchange bot held the relic in 25 wins.
- **Bridge** appeared in 20 of 1,876 wins, compared with 22 of 1,855 before. Of 20 winning routes holding The Abutments, only one earned its action bonus. The bonus rewards the setup, even if the player never completes the Bridge.
- **Reflection** appeared in three wins, up from zero before. The Memory Glass appeared in 15 winning inventories and never gained its bonus. None of these eight specialists explicitly planned for opposite mills.

I replayed those three routes again with only the Reflection base changed back to 225. All three still won, each with 75 fewer points. This checks the margin on these moves. The search could make different choices at another point value.

| Bot | Seed | Measure | Target | Score at 225 | Score at 300 |
| --- | ---: | --- | ---: | ---: | ---: |
| Restoration | 3666914469 | IX | 12,500 | 13,010 | 13,085 |
| Restoration | 620106688 | VI | 3,800 | 4,111 | 4,186 |
| Exchange | 3191362311 | VI | 3,800 | 3,935 | 4,010 |

On these same rules, [the dedicated bots](reflection-bridge.md) won 375 seeds with Bridge and 181 with Reflection. Together they found wins for 145 of the 449 seeds the first eight bots missed.

### Replay this comparison

[Results by seed](solver/formation-support.csv) · [Winning routes](solver/formation-support.json.gz) · [Previous results](solver/specialists.csv) · [Specialist priorities](../scripts/balance/solver/specialists.ts)

Use the [solver at the matching game revision](https://github.com/DJMbenga1/Nine/tree/019c051ddd4b5a0ea7034739f184e6c6208da6b4) and run `npm ci`. The first command verifies all wins. The second shows the Exchange bot using The Turnstile. The third repeats the search. The CSV lists the first successful attempt per bot, with blanks for unresolved seeds. The final column compares with the original solver **with** Double Mills. Match the two specialist CSVs by seed for the before and after comparison above.

```sh
npm run specialists -- --verify docs/solver/formation-support.json.gz
npm run specialists -- --verify docs/solver/formation-support.json.gz --trace 88 --role exchange
npm run specialists -- --roles general,restoration,linked,exchange,small,relics,monochrome,fallback --count 1100 --budget 8 --out .balance/formation-support.json.gz --csv .balance/formation-support.csv
```

## Earlier rules and extended search

The rest of this report covers [revision 7ed3043](https://github.com/DJMbenga1/Nine/tree/7ed3043), before the formation changes. The extended search had a much larger budget.

**All 1,100 sampled seeds have a verified win without a Double Mill.** The eight specialists cleared 633 seeds at the original budget, the generalist added 12 in a deeper pilot, and the [follow-up search](#the-remaining-455-seeds) cleared the remaining 455. Each win used the Labyrinth and Reckoner on Ordinary, with the Playtest 10 targets ending at 12,500.

At eight candidates per bot the specialists together won **57.5%** of the sample. The generalist alone won **285 (25.9%)**. These figures describe performance with a fixed search budget. The later searches asked whether a winning route exists.

[Results by seed](solver/specialists.csv) · [Winning routes and search results](solver/specialists.json.gz) · [Specialist strategies](../scripts/balance/solver/specialists.ts) · [Earlier test with doubles allowed](seed-solver.md)

## Comparison with the same route limit

Each bot could try up to eight candidate routes per seed. Counts are cumulative. The last column counts seeds where only that bot found a win within its budget. A blank in the CSV means the search ran out of candidates. A number in a bot column gives the first winning candidate.

| Bot | 1 route | 2 routes | 4 routes | 8 routes | Win rate at 8 | Only solver |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Relic multipliers | 117 | 143 | 203 | 307 | 27.9% | 32 |
| Restoration | 106 | 147 | 209 | 301 | 27.4% | 42 |
| Exchange | 112 | 149 | 199 | 286 | 26.0% | 40 |
| Generalist | 130 | 150 | 203 | 285 | 25.9% | 10 |
| Small bag | 130 | 153 | 183 | 237 | 21.5% | 20 |
| Linked Mill and resonance | 84 | 111 | 149 | 214 | 19.5% | 21 |
| Monochrome | 37 | 49 | 79 | 127 | 11.5% | 11 |
| Double Mill specialist on fallback | 27 | 33 | 52 | 98 | 8.9% | 8 |

**With Double Mills allowed**, the archived solver won 817/1,100 (74.3%) within eight candidates and eventually won all 1,100 with a much larger search. The comparison above uses the same seeds, preparation, targets and per-bot candidate cap. The old solver also has different priorities. This comparison measures how these bots perform under each condition. It cannot isolate the effect of the Double Mill rule alone.

**Trying different plans helps.** Testing only the first candidate of each bot gives 371 wins (33.7%) in at most eight candidates per seed. This is a way to give a generalist a wider choice of plans at the same budget. The full set of eight bots had up to **64** candidates per seed between them. Their combined result includes 348 seeds the generalist missed. 449 seeds had wins from two or more bots. 467 remain unresolved by the eight-bot comparison.

## Did the bots really play differently?

The following averages are for verified wins. The last Workshop gives the bag size and the count of stones in its most common ordinary color. Relic purchases exclude free starting keepsakes.

| Bot | Restorations | Linked Mills | Exchanges | Bag size | Largest color | Relics bought |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Relic multipliers | 9.7 | 4.5 | 0.1 | 10.9 | 7.3 | 4.6 |
| Restoration | 13.4 | 1.1 | 0.2 | 10.9 | 7.3 | 3.0 |
| Exchange | 7.2 | 0.9 | 7.3 | 11.0 | 7.4 | 3.2 |
| Generalist | 9.9 | 4.5 | 0.1 | 11.2 | 7.8 | 3.3 |
| Small bag | 11.5 | 5.1 | 0.1 | 6.6 | 6.1 | 3.7 |
| Linked Mill and resonance | 5.9 | 8.2 | 0.0 | 11.0 | 7.8 | 3.2 |
| Monochrome | 9.7 | 5.1 | 0.2 | 13.3 | 10.3 | 2.6 |
| Double Mill specialist on fallback | 15.4 | 2.3 | 0.0 | 11.2 | 8.2 | 3.4 |

Seed **1** is a useful example. The generalist missed it at eight candidates, but six specialists won it. The Exchange player used The Changeling and scored nine Exchanges across the run, reaching 28,434 in IX. Restoration used 19 Restorations and reached 15,334. The small-bag player entered IX with six stones and reached 17,070. All three started with the same keepsake. Across the full sample, 627 seeds have a winning route without The Empty Seat.

## How much does search depth matter?

A separate [generalist search](solver/no-double-deep.json.gz) revisited the first 100 seeds. It won 29 at the comparison budget, then 60 at 64 candidates. Twelve of the deeper wins were on seeds no bot had cleared in the main test. The earlier solver with doubles allowed solved 79 and 97 of these 100 at the corresponding budgets. The extra search is excluded from the ranking.

At that point **645 of 1,100 seeds (58.6%)** had a verified route without Double Mills. Measure VI was the furthest point reached on 316 of the generalist's 815 unresolved seeds at eight candidates.

## The remaining 455 seeds

[Results for all 455 seeds](solver/retry.csv) · [Replay archive](solver/retry.json.gz) · [Search code](../scripts/balance/solver/retry.ts)

We retried only seeds that every original specialist missed, excluding the 12 already cleared by the deeper generalist. Each pass stopped at the first win per seed. Only unresolved seeds advanced to the next pass.

| Pass | Extra attempts allowed per seed | Seeds tried | New wins | Still open | Total solved out of 1,100 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 64 | 455 | 169 | 286 | 814 |
| 2 | 160 | 286 | 172 | 114 | 986 |
| 3 | 384 | 114 | 74 | 40 | 1,060 |
| 4 | 1,024 | 40 | 22 | 18 | 1,082 |
| 5 | 2,048 | 18 | 17 | 1 | 1,099 |
| 6 | 4,096 | 1 | 1 | 0 | 1,100 |

The search made **114,629 additional attempts**, with a median of **90 per seed**. An attempt could start fresh or continue from a Workshop reached through legal moves. The bots shared openings, changed specialists between Measures and tried different purchases. Later passes also changed their priorities, including saving money on restocks, revisiting near misses and responding to Omens that block movement or repeated scoring. The table shows the combined effect of these changes and more search time.

The game seed stayed fixed. Every accepted route replayed from the original deal through all nine Measures in one uninterrupted game. The verifier checked every move against the Double Mill ban, including restored Double Mills, and checked each target against the game rules.

**How close were the wins?** In the first winning routes found, 106 of 455 cleared IX on their final action. The median was two actions left. Seeds 1590846608 and 985801484 finished IX at exactly 12,500. Other routes may offer more room for mistakes. Seed knowledge and repeated search make this a test of whether the targets are reachable. Estimating player difficulty would require limiting foreknowledge and retries.

**Seed 3066964400** took the most search, with 4,724 extra attempts across six passes. The winning route bought Royal and dyed a stone red before The Fixed Stars. Six placements earned 6,060 in VI without moving a stone. Before IX the bot bought Mesmer's Harmonica. Facing The Unchanging, it earned 12,495 from three red mills scored on separate actions. A blue mill added 80, clearing the target by 75 with one action left.

## How to read these results

- **The ban applies to the bots in this test.** The game still scores normally. The bots reject moves the game classifies as Double Mills before committing the move. A separate replay checks every decision, including turns that Last Rites later resets. Two lines scored on separate actions are legal. So are Restorations of individual lines. No win can contain a restored Double Mill.
- **Every win has a replay.** The same 100 pilot seeds and 1,000 seeds spread across the unsigned 32-bit range were used for each player. Replay starts with the real bag and keepsake, applies the recorded actions, and checks every target through IX. The adaptive Omens can differ as a consequence of play. The search can inspect draws and try future Workshop visits. Each replay plays straight through.
- **The specialists have preferences.** Restoration builds around repeated lines and Obsidian. Linked completes intersecting lines on different turns and favors resonance. Exchange sets up a slide that breaks a standing mill and completes a new one. The small-bag bot prioritizes culling and avoids new stock and replication. The relic player favors multiplier purchases. Monochrome concentrates on the dominant color. The generalist weighs all three openings and a mix of purchases. The Double Mill specialist is a fallback control that retains its original Workshop preferences, including purchases that can no longer pay off, and restricts its opening to one line.
- **A miss is unresolved.** These are deterministic, bounded searches. The numbers count verified wins and give lower bounds on how many seeds are winnable. They cannot establish that any missed seed is impossible, predict human win rates or rank the strategies across other boards.

## Reproduce the earlier results

Use a checkout of `7ed3043` for these historical archives. After `npm ci`, verify every route or inspect seed 1. The verifier also reports the average numbers of formations, bag size, largest color count and purchased relics in the winning runs. The two bag measurements are taken when leaving the last Workshop.

```sh
npm run specialists -- --verify docs/solver/specialists.json.gz
npm run specialists -- --verify docs/solver/specialists.json.gz --trace 1 --role exchange
npm run solve -- --verify docs/solver/no-double-deep.json.gz
npm run specialists -- --retry --verify docs/solver/retry.json.gz --trace 3066964400
```

To repeat the searches, including the failed candidates, use the commands below. Use `--count 10` for a quick comparison or `--workers 1` to limit parallel work. The original `npm run solve` command still supports historical runs. Supplying `--specialist` enforces the ban.

```sh
npm run specialists -- --count 1100 --budget 8 --out .balance/specialists.json.gz --csv .balance/specialists.csv
npm run solve -- --specialist general --board labyrinth --device reckoner --count 100 --budget 64 --out .balance/no-double-deep.json.gz
npm run specialists -- --retry --passes 64,160,384,1024,2048,4096 --out .balance/retry.json.gz --csv .balance/retry.csv
```

The retry command derives the 455 seeds from the original archives in `docs/solver/`. Its `--count` option selects the first N of those seeds. The CSV totals the extra attempts and Measures played during search, excluding the earlier tests and verification replays. The archive stores effort per pass and the winning decisions. Verification replays those decisions. To reproduce the failed attempts as well, rerun the search with the same pass limits in the same order.
