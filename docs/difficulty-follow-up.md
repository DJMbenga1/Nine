# Ninefold difficulty follow-up

**Keep the targets and the strongest combinations. Test a second Workshop opportunity against Fixed Stars and Broken Serpent first.** A different purchase at the last Workshop saved some failed Attempts, but 30 of 52 still failed every tested alternative. Stone-first performance also depended heavily on what the shopper bought after upgrading its stones.

These experiments use the game at `4d1a2b5` and the greedy player from the [first audit](difficulty-audit.md). All full Attempts end at defeat or victory. Repeated seeds produce related results. The numbers describe the automated player and cannot establish a human win rate.

## Stone purchases

All four shoppers buy inscriptions and polish first. The original shopper then favors special stones. The second moves all new stones behind relics, engravings, studies and inscriptions. The third skips new stones entirely. The fourth also skips new stones and pays for a cull after upgrades, before other purchases, when possible. The bot culls the weakest stone of the least common ordinary color.

Each row uses the same 72 starts, seeds 9101–9172. I verified that scores and purchases on the original path reproduced the earlier audit for all 72.

| Priority after upgrades | Reached VI | Median stones entering VI | Cleared VI | Reached IX | Won | Mean Measures cleared |
|---|---:|---:|---:|---:|---:|---:|
| Special stones first | 23 | 16 | 8 | 1 | 0 | 3.65 |
| New stones last | 32 | 14 | 15 | 8 | 4 | 4.15 |
| Skip new stones | 33 | 12 | 17 | 9 | 3 | 4.35 |
| Skip and cull | 41 | 9 | 14 | 7 | 1 | 4.38 |

Skipping stock cleared more Measures than the original shopper on 32 starts, tied on 21 and cleared fewer on 19. New stones last went farther on 30, tied on 26 and fell short on 16. Spending on culls helped reach VI most often, then only 14 of 41 advanced. The sample does not identify an ideal bag size.

Across the first two Workshops, moving stock to last changed purchases from 109 new stones and 95 relics to 44 new stones and 139 relics. Both draw consistency and spending changed. Test a free choice of color on purchased stones against normal stock before buffing all stone values. Check whether that helps a player buy a useful nature without breaking a color plan.

## Devices and boards

Each of 12 fresh seeds (10101–10112) ran on all 36 board and device combinations, for 432 full Attempts. The shopper always preferred relics, then engravings, inscriptions, studies and stock. Within each comparison the seed and other equipment are matched. Later draws, shops and adaptive Omens may diverge. The 72 runs per row share only 12 distinct seeds.

| Device | Cleared III | Reached VI | Cleared VI | Reached IX | Won | Mean Measures cleared |
|---|---:|---:|---:|---:|---:|---:|
| Astrolabe | 59 | 33 | 16 | 3 | 0 | 4.24 |
| Automaton | 62 | 37 | 23 | 10 | 6 | 4.76 |
| Balance | 52 | 28 | 14 | 2 | 0 | 3.83 |
| Carillon | 56 | 35 | 20 | 4 | 0 | 4.26 |
| Prism | 58 | 39 | 29 | 10 | 2 | 4.74 |
| Reckoner | 64 | 40 | 22 | 6 | 3 | 4.72 |

**Balance is the device to investigate.** Automaton went farther than Balance on 33 matched starts, tied 36 and fell short on three. Prism went farther than Automaton on 34, tied nine and fell short on 29. Automaton’s six wins occurred across four seeds. Test Balance with a player that plans equal color counts before changing it. This bot values mills and future line opportunities but does not deliberately maintain equal color counts.

| Board | Cleared III | Reached VI | Cleared VI | Reached IX | Won | Mean Measures cleared |
|---|---:|---:|---:|---:|---:|---:|
| Ascetic | 62 | 38 | 29 | 12 | 4 | 4.96 |
| Classic | 65 | 33 | 17 | 2 | 0 | 4.35 |
| Fractured | 64 | 39 | 20 | 2 | 1 | 4.54 |
| Labyrinth | 51 | 28 | 18 | 9 | 3 | 4.18 |
| Nexus | 55 | 45 | 24 | 5 | 1 | 4.47 |
| Weaver | 54 | 29 | 16 | 5 | 2 | 4.06 |

Labyrinth’s earlier failure to reach IX did not recur. Its three wins came from two seeds. The early game deserves attention. Twenty-one Labyrinth runs ended in II or III, compared with seven on Classic. Across matched starts Labyrinth advanced farther than Classic 26 times, tied 16 and fell short 30 times. Check opening hand flexibility on the four-ring board before giving it a blanket advantage.

## Greater Omen response

The Greater Omen locks before the Workshop after V. Players have one visit to respond. For each opening I tried saving all cash and changing the first purchase to each other legal option suggested by the bot, including up to two engraving positions. After that first choice the bot used the usual relic-first priority. There were no restocks. The same Omen applied to every branch. Purchases can affect the opening hand, especially when an inscription reserves its stone.

| Group | Reached VI | Original clears | Original failures | Failures saved by a different purchase | Still failed including saving cash |
|---|---:|---:|---:|---:|---:|
| Fresh board and device runs | 212 | 124 | 88 | 45 | 41 |
| Original Broken Serpent runs | 44 | 12 | 32 | 16 | 16 |
| Original Fixed Stars runs | 34 | 14 | 20 | 6 | 14 |

The last two rows replay the first audit’s 78 affected openings, verifying the first five scores, purchases, VI Omen and VI score. For those two groups, switching the first purchase also changes the remaining shopping policy to relic-first where applicable. Saving cash rescued one loss in each group, both also rescued by buying something. The fresh sample had no Broken Serpent losses, so the groups stay separate.

The best outcome across alternatives requires hindsight. To check a simple rule without choosing the highest score, I also took the first alternative engraving or study in the bot’s list whenever one was available. In 172 of 212 fresh visits it changed the purchase, rescuing 15 failures and losing three previous clears. That would move 124 clears to 136. This is exploratory and needs fresh seeds. Always switching to a cull would rescue 24 and lose 32.

**Next experiment.** Give players a preview of the Greater Omen one Workshop earlier, then measure the effect on VI and on survival through V. An earlier lock also changes what the adaptive draw knows. Compare branches with the same Omen first, then test the actual earlier draw. Preserve the 1,700 target in that comparison.

## Reproduce

Run from the repository root with dependencies installed. The commands below regenerate the original runs, the matched study and the two focused Omen groups. Each file has one JSON record per Attempt or replay. Count reached by the length of the measures array. A loss clears one fewer Measure than it reaches. In the follow-up output, options maps alternative first purchases to VI scores, with save representing a skipped visit.

```sh
node_modules/.bin/esbuild scripts/balance/difficulty.ts --bundle --platform=node --outfile=/tmp/nine-audit.cjs
for i in 0 1 2 3
do
  node /tmp/nine-audit.cjs "$i" > "/tmp/original-$i.jsonl"
  node /tmp/nine-audit.cjs "$i" --follow-up > "/tmp/matched-$i.jsonl"
  node /tmp/nine-audit.cjs "$i" --replay "/tmp/original-$i.jsonl" > "/tmp/omens-$i.jsonl"
done
```
