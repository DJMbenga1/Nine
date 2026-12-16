# Ninefold difficulty audit

See the [matched follow-up](difficulty-follow-up.md) for stone purchases, device and board comparisons, and responses to Greater Omens.

**Keep the current targets for now. Investigate Measure VI first.** Across 432 Attempts, 120 ended there, more than at any other Measure. Nine Attempts won across six distinct seeds. All results use game revision `4d1a2b5`.

This is a comparison of shop priorities under one automated player. The 2.1% win rate describes that player. Human players can plan several moves ahead and seek specific combinations. Repeated starts also correlate the results across strategies.

## Survival through the Attempt

The last two columns are medians among clears at the moment the Measure ended. Surplus is the score above that run’s actual target.

| Measure | Entered | Cleared | Clear rate on entry | Actions left | Surplus |
|---|---:|---:|---:|---:|---:|
| I | 432 | 426 | 98.6% | 6 | 40 |
| II | 426 | 386 | 90.6% | 4 | 67 |
| III | 386 | 311 | 80.6% | 3 | 90 |
| IV | 311 | 247 | 79.4% | 3 | 117 |
| V | 247 | 195 | 78.9% | 3 | 223 |
| VI | 195 | 75 | 38.5% | 2 | 210 |
| VII | 75 | 52 | 69.3% | 2 | 459 |
| VIII | 52 | 25 | 48.1% | 3 | 896 |
| IX | 25 | 9 | 36.0% | 2 | 1814 |

## Why VI stands out

I replayed the same 195 post-shop positions with challenges disabled for VI only. The branch begins before the deal so changes to the opening hand and actions can take effect. The target stayed at 1,700. The original Attempts reproduced exactly across both runs.

**75 of 195 cleared with the Omen (38.5%). Without it, 124 cleared (63.6%).** Seventy cleared both, 66 missed both, 54 cleared only without the Omen and five cleared only with it. The player can take different moves under different rules. Adaptive selection and repeated seeds mean the rows below should not be used as a ranking of Omen strength.

| Omen | Distinct seeds | Entered | Cleared | Same builds without Omen |
|---|---:|---:|---:|---:|
| Broken Serpent | 11 | 44 | 12 | 27 |
| Fixed Stars | 12 | 34 | 14 | 26 |
| Closed Eye | 12 | 29 | 12 | 19 |
| Narrow Door | 8 | 21 | 9 | 13 |
| Unread Marks | 6 | 19 | 9 | 10 |
| Great Silence | 5 | 14 | 10 | 10 |
| False Geometry | 5 | 14 | 5 | 11 |
| Guttering Fire | 6 | 12 | 2 | 6 |
| Unison | 3 | 5 | 2 | 2 |
| Unclosed Ring | 2 | 3 | 0 | 0 |

Broken Serpent and Fixed Stars together account for 27 of the 49 net additional clears without Omens. Both restrict the bot’s preferred way to score by moving stones and rebuilding lines. Test whether players can pivot after the Omen reveal. If those runs feel unwinnable, try a 1,600 target for VI in a separate playtest. Ten more of the existing scores would meet it. At 1,500 the additional count would be 25. These are threshold comparisons only. Changing the live target can change actions, rewards and later shops.

## Results by purchase priority

| Group | Starts | Reached VI | Reached VIII | Reached IX | Wins | Best score with remaining actions played from V onward |
|---|---:|---:|---:|---:|---:|---:|
| Economy | 72 | 31 | 10 | 2 | 1 | 9469 |
| Engraving | 72 | 31 | 9 | 5 | 4 | 13136 |
| Hybrid | 72 | 40 | 11 | 6 | 2 | 22795 |
| Mastery | 72 | 37 | 11 | 6 | 0 | 11032 |
| Relic | 72 | 33 | 10 | 5 | 2 | 11417 |
| Stones | 72 | 23 | 1 | 1 | 0 | 7486 |

## Results by board

| Group | Starts | Reached VI | Reached VIII | Reached IX | Wins | Best score with remaining actions played from V onward |
|---|---:|---:|---:|---:|---:|---:|
| Ascetic | 72 | 32 | 10 | 4 | 1 | 11019 |
| Classic | 72 | 31 | 6 | 3 | 0 | 9469 |
| Fractured | 72 | 36 | 11 | 8 | 3 | 22795 |
| Labyrinth | 72 | 29 | 2 | 0 | 0 | 5387 |
| Nexus | 72 | 31 | 10 | 6 | 3 | 7821 |
| Weaver | 72 | 36 | 13 | 4 | 2 | 11417 |

## Results by device

| Group | Starts | Reached VI | Reached VIII | Reached IX | Wins | Best score with remaining actions played from V onward |
|---|---:|---:|---:|---:|---:|---:|
| Astrolabe | 72 | 26 | 6 | 3 | 1 | 17686 |
| Automaton | 72 | 41 | 17 | 11 | 7 | 22795 |
| Balance | 72 | 20 | 4 | 2 | 0 | 7942 |
| Carillon | 72 | 32 | 7 | 1 | 0 | 5387 |
| Prism | 72 | 42 | 5 | 3 | 0 | 6442 |
| Reckoner | 72 | 34 | 13 | 5 | 1 | 13136 |

## What deserves a playtest

- **First five Measures.** The bot usually cleared I with six actions left. II through V each eliminated at least 9% of entrants. An easy opening gives the player time to experiment.
- **Stone purchases.** Only one stone-first Attempt reached VIII. The bot buys special stones even when adding a stone may dilute its best color. Compare inscription and polish spending with adding stones before changing their values.
- **Mastery.** Six mastery Attempts reached IX and all six failed there. Compare the formations the player actually uses with the ones it studies. A policy that buys whatever study appears can waste money.
- **Boards and devices.** Labyrinth sent two Attempts to VIII and none to IX. Automaton accounted for seven wins, five of them on just two seeds. Each board and device has 12 distinct starts. Cross the same seeds over different devices before attributing differences to their power.

## How far can a combination go?

In the live runs the largest winning score on IX was **8,008**. Playing the remaining actions from that opening yielded **22,795**. That was the Fractured board with Automaton on seed 9124. The hybrid shopper began with Threefold Pact and added a Crown stone, the Corpus Hermeticum and Twin Crown late. The Long Shadow was active. The extended score never affected survival or shop income.

A deliberately arranged Double Mill scored **246,504** in one move. The [regression test](../tests/engraving-overhaul.test.ts) confirms that the preview matches play and the center stone shatters afterward. A base-60 Crown with Sovereign and Unstable lands on Royal between four ordinary 10s. The center scores 60 × 4 × 7 × 3 = 5,040 in each line. Each line adds 20 for its partners and 68 for Double. Astrolabe adds 15 to the second line. Crown, Twin Crown and Empty Throne then multiply each line by 24, giving 123,072 and 123,432. This tests an attainable scoring interaction in isolation. It does not estimate how often a shop will supply all the pieces or establish an upper limit.

## Method

Seeds 9101–9172 cover each board and device pairing twice. Six shoppers start each seed with the same keepsake, board, device and opening deal. Omens adapt normally. The player uses the existing greedy move previews and free abilities, without optional discard planning. Each Attempt stops at defeat or victory. The extra score column replays clears from V onward with Hold Measure enabled when actions remain.

The shoppers favor studies, engravings, stone improvements and special stones, relics, or wares tagged for the economy. The hybrid evaluates its first purchase by projected gain per dollar on one shuffled next Measure. The common fallback order is relic, engraving, inscription, study, stone. Each shop permits up to six purchases from the available stock without restocking. Strategies can converge when offers are limited.

## Reproduction

Run from the repository root after installing dependencies. Each output line records one Attempt. The per-Measure fields include score, target, actions left, purchases after the Measure and the extended score. The field `sixthWithoutOmen` is present only for Attempts reaching VI.

```sh
node_modules/.bin/esbuild scripts/balance/difficulty.ts --bundle --platform=node --outfile=/tmp/nine-difficulty.cjs
for part in 0 1 2 3
do
  node /tmp/nine-difficulty.cjs "$part" > "/tmp/nine-difficulty-$part.jsonl"
done
```
