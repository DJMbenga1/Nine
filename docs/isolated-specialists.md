# How much do Bridge and Reflection depend on each other?

**Reflection’s win count fell 65.6% without Bridge. Bridge’s fell 24.3% without Reflection.** Bridge still cleared more than a quarter of the seeds. Reflection cleared about one in sixteen.

Both specialists played the same 1,100 seeds with up to eight attempts each. Double Mills stayed banned. In the [original test](reflection-bridge.md) each specialist could also score the other formation. In this test the Bridge bot could never score Reflection, and the Reflection bot could never score Bridge. All other formations remained legal.

| Specialist | Original wins | With the other formation banned | Change in win rate |
| --- | ---: | ---: | ---: |
| Bridge | 412 (37.5%) | 312 (28.4%) | −9.1 percentage points |
| Reflection | 195 (17.7%) | 67 (6.1%) | −11.6 percentage points |
| Either bot | 492 (44.7%) | 348 (31.6%) | −13.1 percentage points |

## Which seeds changed?

| Specialist | Won in both tests | Lost under the ban | Newly won under the ban | Missed in both tests |
| --- | ---: | ---: | ---: | ---: |
| Bridge | 226 | 186 | 86 | 602 |
| Reflection | 49 | 146 | 18 | 887 |

The bots searched again from the deal. Only 20 of the 412 original Bridge wins avoided Reflection, yet the Bridge bot found 312 wins when forced to look for alternatives. Likewise, only 23 of the 195 original Reflection wins avoided Bridge. A formation appearing in a winning route does not prove it was necessary.

Of the 348 distinct seeds won under the new restrictions, Bridge alone solved 281, Reflection alone solved 36 and both solved 31. The new searches found wins on 75 seeds missed by both bots in the original test. Each search has a limited budget, so a miss leaves that seed unresolved.

## What the bots actually scored

| Result under the new restrictions | Bridge bot | Reflection bot |
| --- | ---: | ---: |
| Wins after 1 / 2 / 4 / 8 attempts | 94 / 136 / 192 / 312 | 24 / 31 / 39 / 67 |
| Wins with at least one use of its specialty | 304 | 64 |
| Wins with at least five uses of its specialty | 262 | 61 |
| Average uses of its specialty per win | 6.62 | 7.25 |
| Seeds where the best attempt stopped in VI | 238 | 423 |
| Seeds reaching IX, including victories | 508 | 180 |
| Scored its specialty in IX and still missed | 155 | 106 |
| Median score on those IX misses, out of 12,500 | 6,723 | 4,673 |

The bots can win through other legal scoring moves. Requiring at least one use of their preferred formation when counting wins leaves Bridge at 304 of 1,100 (27.6%) and Reflection at 64 (5.8%). Replaying all 2,200 saved routes found zero Double Mills and zero uses of the prohibited partner formation. The same verifier reproduced the original results and details for all 2,200 control routes.

**Measure VI was Reflection’s biggest hurdle.** The number of seeds where its best attempt stopped there rose from 260 to 423. In 367 of those 423 attempts the bot did score Reflection in VI. It had a median of five actions left when it scored, yet its median finishing score was only 2,421 against 3,800. Just 180 seeds reached IX, down from 410.

**Balance recommendation.** Keep Bridge unchanged for now. For Reflection, test a reward for follow-up plays that do not complete a Bridge. Reflection pays once per Measure. When the next connecting stone is off limits, the specialist often struggles to earn enough with the remaining actions. Measure VI is a useful place to evaluate a change alongside the full win rate. The bot’s follow-up choices may also contribute to the gap.

## How to reproduce the test

The comparison uses the game rules at [9c43571](https://github.com/DJMbenga1/Nine/tree/9c435718bee74d83c73529fffc849fb8c19a1861), Ordinary difficulty, Labyrinth, Reckoner and all nine Playtest 10 targets ending at 12,500. Both runs use seeds 1–100 and the same 1,000 spread seeds. The bots kept their Workshop preferences and could make different moves and purchases. These rates describe those policies at this budget. They are not limits on what a player can achieve.

The solver rejects a move that would score a banned formation, even when Last Rites would undo the score. It checks both the action and the formation totals. Bridge can use offset supports or different colors to avoid scoring Reflection. The ban applies to awards, so opposite mills remain legal when The Unison prevents the Reflection award. The game’s own rules and balance are unchanged.

Run `npm ci` and then use the commands below. The first repeats the search. The second checks all stored wins and the furthest miss for every unresolved seed. The last two trace a first-attempt win for each specialist.

```sh
npm run specialists -- --isolate --count 1100 --budget 8 --workers 4 --out .balance/isolated.json.gz --csv .balance/isolated.csv
npm run specialists -- --verify docs/solver/isolated.json.gz --details .balance/isolated-details.csv --csv .balance/replayed.csv
npm run specialists -- --verify docs/solver/isolated.json.gz --trace 49 --role bridge
npm run specialists -- --verify docs/solver/isolated.json.gz --trace 43 --role reflection
```

Use `--isolate --roles bridge` or `--isolate --roles reflection` for one specialist. Archives store the restrictions for verification. Match the two results files by seed and role. The number is the first winning attempt, and a blank means all eight attempts missed.

- [Isolated results by seed](solver/isolated.csv) · [Route details](solver/isolated-details.csv) · [Replay archive](solver/isolated.json.gz)
- [Original results by seed](solver/reflection-bridge.csv) · [Route details](solver/reflection-bridge-details.csv) · [Replay archive](solver/reflection-bridge.json.gz)
