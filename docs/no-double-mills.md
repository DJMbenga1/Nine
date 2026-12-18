# Which strategies can win without Double Mills?

**633 of 1,100 seeds (57.5%) have a verified win without a Double Mill** across the eight policies. The generalist alone won **285 (25.9%)**. All of these runs used the Labyrinth and Reckoner on Ordinary, with the Playtest 10 targets ending at 12,500.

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

Including those 12 additional wins, **645 of 1,100 seeds (58.6%)** have a verified route without Double Mills. The other 455 are unresolved. The sharp improvement with more search makes it premature to lower all nine targets based on the misses. Measure VI merits a closer look. It was the furthest point reached on 316 of the generalist's 815 unresolved seeds at eight candidates.

## How to read these results

- **The ban applies to the bots in this test.** The game still scores normally. The bots reject moves the game classifies as Double Mills before committing the move. A separate replay checks every decision, including turns that Last Rites later resets. Two lines scored on separate actions are legal. So are Restorations of individual lines. No win can contain a restored Double Mill.
- **Every win has a replay.** The same 100 pilot seeds and 1,000 seeds spread across the unsigned 32-bit range were used for each player. Replay starts with the real bag and keepsake, applies the recorded actions, and checks every target through IX. The adaptive Omens can differ as a consequence of play. The search can inspect draws and try future Workshop visits. Each replay plays straight through.
- **The specialists have preferences.** Restoration builds around repeated lines and Obsidian. Linked completes intersecting lines on different turns and favors resonance. Exchange sets up a slide that breaks a standing mill and completes a new one. The small-bag bot prioritizes culling and avoids new stock and replication. The relic player favors multiplier purchases. Monochrome concentrates on the dominant color. The generalist weighs all three openings and a mix of purchases. The Double Mill specialist is a fallback control that retains its original Workshop preferences, including purchases that can no longer pay off, and restricts its opening to one line.
- **A miss is unresolved.** These are deterministic, bounded searches. The numbers count verified wins and give lower bounds on how many seeds are winnable. They cannot establish that any missed seed is impossible, predict human win rates or rank the strategies across other boards.

## Reproduce the results

After `npm ci`, verify every route or inspect seed 1. The verifier also reports the average numbers of formations, bag size, largest color count and purchased relics in the winning runs. The two bag measurements are taken when leaving the last Workshop.

```sh
npm run specialists -- --verify docs/solver/specialists.json.gz
npm run specialists -- --verify docs/solver/specialists.json.gz --trace 1 --role exchange
npm run solve -- --verify docs/solver/no-double-deep.json.gz
```

To repeat the searches, including the failed candidates, use the commands below. Use `--count 10` for a quick comparison or `--workers 1` to limit parallel work. The original `npm run solve` command still supports historical runs. Supplying `--specialist` enforces the ban.

```sh
npm run specialists -- --count 1100 --budget 8 --out .balance/specialists.json.gz --csv .balance/specialists.csv
npm run solve -- --specialist general --board labyrinth --device reckoner --count 100 --budget 64 --out .balance/no-double-deep.json.gz
```
