# Playability audit 8 · Building more than one stone

## Current rule

<img src="screens/art/accord.png" width="170" alt="Accord in the Workshop, three enamel bells suspended from a winged sun">

**Accord is a $7 uncommon Workshop relic.** When all three stones in a direct mill have active inscriptions, each active copy adds three times the lowest stone score before mill multipliers. Count each stone once. Without the relic, the mill scores normally. The six other relic changes below remain in effect.

## Original experiment at `869a2f9`

The following results describe the earlier universal bonus. They do not predict win rates with Accord in the Workshop pool. To reproduce the experiment, use the game and scripts at `869a2f9`.

**Accord** pays when three stones in a mill each carry an active inscription. It adds three times the lowest individual stone score before mill multipliers. It counts each stone’s direct activation once. Extra activations, ghosts and reflections cannot substitute for a third inscribed stone. A Double Mill checks each line separately.

For example, individual scores of 70, 10 and 10 earn +30. Scores of 30, 30 and 30 earn +90 for the same initial total. Improving the strongest stone still raises its own score, and adding another inscription never disqualifies a stone from Accord.

Accord follows the usual rules for silenced inscriptions. The Unread Marks can switch it off. A dormant stone contributes nothing. In the original experiment, the rule appeared in the Workshop and the inscription glossary. The forecast, scoring sequence and reckoning show the amount.

| Relic | Previous effect | Updated effect |
| --- | --- | --- |
| The Painted Span | +30 for scoring with two or more standing colors | +60 with two ordinary colors, +90 with three. Retention stays the same. |
| The Natal Chart | +15 per different line already scored this Measure | +25 per different line. Repeating a line does not increase the count. |
| The Midnight Oil | +60 with one or two actions left | +60 with two left, +120 with one. Free events still do not qualify. |
| The Vault | +8 to later direct mills per $15 saved | +8 per $10 held at completion, before rewards |
| The Undertaker | +15 per stone in the discard pile | +25 per stone still in the pile |
| The Unadorned | +12 per uninscribed stone activation | +12 at mastery I, then +6 per additional level of the scoring formation. Mastery suppression applies. |

Prices, rerolls, Omens, targets and inscription stacking are unchanged. No additional relics enter the pool.

## Matched attempts

The original 360 seeds informed the tuning. Three further groups of 360 used the same rules. Each group has ten seeds per board and device pairing. Each seed ran with both buyers on both versions. The baseline used the scoring and game rules in `27fc4dd`.

| Seeds | Buyer | Mean cleared, before → after | Reached IX | Won |
| --- | --- | ---: | ---: | ---: |
| Original 360 | Concentrate | 4.72 → 4.78 | 52 → 56 | 19 → 23 |
| Original 360 | Spread | 4.46 → 4.64 | 33 → 46 | 15 → 21 |
| Additional 1,080 | Concentrate | 4.88 → 4.90 | 166 → 165 | 88 → 87 |
| Additional 1,080 | Spread | 4.59 → 4.73 | 113 → 127 | 53 → 55 |
| All 1,440 | Concentrate | 4.84 → 4.87 | 218 → 221 | 107 → 110 |
| All 1,440 | Spread | 4.56 → 4.71 | 146 → 173 | 68 → 76 |

**The clearest gain is getting further with a distributed build.** For the spread buyer, 173 seeds cleared more Measures, 68 cleared fewer and 1,199 were unchanged. The spread buyer won on 45 seeds that the concentrating buyer lost, up from 40. Concentration still won on 79 seeds that spreading lost. Both won on 31.

The win counts are less conclusive. Spread wins on the three additional groups changed by −4, −3 and +9. The extra attempts support a narrower gap in average progress, with insufficient evidence to claim equal odds of victory. The trials also combine the new bonus and all six relic changes.

**Measure IX replay.** Earlier finishes change later draws and purchases. To isolate the last Measure, I replayed all 364 baseline arrivals at IX. For each seed and buyer, I ran the old version through the eighth Workshop, copied the complete state on entering IX, and ran the greedy player from that state under each version. Every baseline score and outcome matched the original record. Concentration kept the same 107 wins in 218 positions. Spreading kept all 68 wins and converted eight losses in 146 positions. These are paired replays of a subset of the original attempts. They do not add independent trials.

**The Unread Marks.** Among the 121 spread attempts that faced this Omen at VI under both versions, 61 cleared VI before and 66 after. For concentration, 68 of 141 cleared before and 67 after. Builds can differ by VI. This small comparison cannot establish how often a human player would recover.

Human playtesting should check which stone a player buys the next inscription for, how often they leave a stone uninscribed for mastery, and whether they can identify the source of a large Accord from the reckoning.

## How to reproduce the comparison

Both buyers use the same greedy player and Workshop priorities. Both prefer the most common color for inscriptions and a minority color for Prism. The concentrating buyer favors the highest base, then extra inscriptions. The spreading buyer first narrows the eligible group to the fewest inscriptions and uses the same tie breakers. A buyer can still put more than one inscription on a stone. Both adapt to the announced Greater Omen and use free rerolls. Neither seeks particular relics, buys services or deliberately discards. These attempts compare inscription targeting. They do not estimate the win rate of a dedicated discard, savings or mastery player.

Run the following from the project root. To reproduce the baseline, use the same audit scripts with the game source from `27fc4dd`. Each output row contains the seed, board, instrument, buyer flag and Measure records. Count true `clear` flags per attempt. Eight or more clears indicate a trip to IX and nine a win.

```sh
out=$(mktemp -d)
npx esbuild scripts/balance/checkpoint.ts --bundle --platform=node --outfile="$out/checkpoint.cjs"
for first in 30101 40101 50101 60101
do
  for shard in 0 1 2
  do
    node "$out/checkpoint.cjs" "$shard" paired "$first" > "$out/$first-$shard.jsonl" &
  done
  wait
done
```
