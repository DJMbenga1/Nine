# Ninefold · Eight balance audits

**Playtest 7 · Review copy · No changes to gameplay or prices**

**Review priorities**

1. Check access to the first Breakthrough before changing its price. Only 127 offers appeared in 2,128 eligible visits.
2. Compare VI with and without The Fixed Stars on matched boards. The jump at VI accounts for 615 losses.
3. Review Chalk and Crossroads first among flat bonuses. Preserve the timing payoff of Glass House and Tripod.

The most promising feature is the reward for planning a sequence. The weakest link is the route from choosing a formation to seeing its Breakthrough. Keep those two questions separate when tuning.


The primary sample contains **2,304 Attempts** across 36 board and device combinations, 11,075 Measures through IX and 8,771 pre-Ninth shop visits. All use the current default rules. A one-action bot values immediate points and developing lines. Its blind spots matter, especially for delayed chains, board awards and intentional purchases. **Run outcomes describe automated play, not human win rates.** Seeds repeat across boards, so outcomes are correlated.

## 1 · Formation viability

A standard Study costs $4. The table counts how often an award or mill line appeared, and how often a purchased Standard or Advanced Study had no later matching event before the run ended or cleared IX. Double counts lines, and multiple awards can share an action. Low use can reflect late purchases, early losses or poor planning.

| Formation | Events | Measures % | Bought | Unused | Mean later events |
|---|---|---|---|---|---|
| simple | 17600 | 99.96 | 499 | 0 | 5.95 |
| linked | 7204 | 50.85 | 89 | 13 | 3.07 |
| restoration | 11197 | 54.75 | 46 | 7 | 4.02 |
| double | 3038 | 10.84 | 135 | 85 | 1.67 |
| exchange | 253 | 2.14 | 108 | 89 | 0.29 |
| bridge | 67 | 0.58 | 86 | 81 | 0.06 |
| spectrum | 167 | 1.51 | 59 | 59 | 0 |
| equilibrium | 521 | 4.7 | 100 | 88 | 0.18 |
| perfect-ring | 48 | 0.43 | 134 | 134 | 0 |

**Interpretation.** Simple and Restoration have repeated chances to pay. Board awards pay separately. On three prepared lines with Glass House, Tripod and the first Simple Breakthrough, an extra Simple level adds 1,260 points, Equilibrium adds 125 once and Spectrum adds 200 if the colors qualify. In the standard fixtures, a Perfect Ring level adds 350, Bridge adds 178 and Double adds 100 across two lines. A high number on the card can hide a low chance of using it.

**Review first** — show estimated uses from the previous Measures alongside the raw bonus. Compare dedicated board-award play with direct mills before adjusting award size. In particular, test a player aiming at a Ring from turn one.

## 2 · Build diversity

Same Classic board, Astrolabe, nine legal placements, base-10 stones, Simple III and its first Breakthrough. For each build the two plans use the same hand and draw order. In the first, close lines on turns 3, 6 and 9. In the second, close on 7, 8 and 9. The target is held open. These are prepared examples, independent of the historic save.

| Build | Cost | Close early | Prepare first | Gain |
|---|---:|---:|---:|---:|
| No relic | $0 | 675 | 675 | 0 |
| Glass House | $10 | 1,035 | 1,875 | 840 |
| Delphic Tripod | $7 | 1,535 | 1,535 | 0 |
| Glass House + First Ember | $15 | 2,115 | 2,955 | 840 |
| Anchorite’s Cell + Tripod | $14 | 2,995 | 2,995 | 0 |
| Glass House + Tripod | $17 | 1,895 | 4,455 | 2,560 |

Changing the third line to green in a second prepared draw adds 150 for Spectrum. Glass House breaks on a quiet action following a mill. Tripod rewards keeping lines separate. Together they turn the timing of the first mill into a meaningful risk.

In ordinary play, the bot entered a Measure with Glass House in 59 Attempts and Tripod in 54. It held both in just one. Natural acquisition is too sparse for a win-rate verdict.

In a second test, grant each build from the start on Classic with Astrolabe, no keepsake or shopping. Spend all actions through VI even on a miss, across 32 matched seeds. Median cumulative scores were 4,869 for the pair, 6,171 for Anchorite’s Cell with Tripod and 6,483.5 for Glass House with First Ember. Your pair beat those alternatives on only 4 and 3 seeds respectively. The bot rarely prepares three lines. **Keep the timing reward.** Test whether earlier, reliable combinations crowd it out.

## 3 · Purchases that struggle to pay back

Each of these relics costs $5. Results show the median difference from the bare run on the same seed across six forced Measures. Placement choices can change, so these include indirect effects.

| Relic | Median extra points | What matters |
|---|---:|---|
| Mason’s Mark | 917 | +30 per direct line |
| Chalk | 728 | Tops out at +24 before engravings reduce it |
| Low Tide | 385 | +35 with exactly two standing mills |
| The Apprentice | 327 | Growth needs early Simple completions and later scoring |
| Crossroads | 215 | Depends on printed junctions |

**Chalk is the clearest numerical concern.** On an identical direct line its maximum falls short of Mason’s Mark. Crossroads averaged 0 on Ascetic and 7.5 on Classic, against 18.3 on Nexus when every unmodified line and finishing point is equally likely. Check availability on boards without qualifying intersections.

**Engravings and stones.** Four single activations at a point total 120 for both Reservoir ($5) and Empowered ($4). Reservoir needs a fifth in the same Measure to get ahead. Growth ($4) adds 63 over seven separate scores versus 70 for Polish ($3), then 84 versus 80 on eight, before multipliers. Emerald ($4) averaged 12 on Ascetic and 24 on Weaver on empty-board finishes. Test repeat usage and late acquisition before making these stronger. The attached 247-item comparison includes all relics, engravings, inscriptions and natures. A zero in that file only means no immediate change in that fixture.

## 4 · Breakthrough accessibility

The ordinary fourth bay rolls Study 40% of the time. When at least one formation is eligible, the type weights are 65/25/10. **A fresh, fully stocked shelf therefore has a 4% chance of any Breakthrough.** Even starting eligible and staying eligible through eight independent visits, the chance of at least one is 27.9%, and the chance of three or more is about 0.31%. That optimistic illustration ignores price, tier progression and competing formations. Restocks add chances.


| Tier | Ready runs | Ready visits | Shown | Can pay | Bought | Buyer runs |
|---|---|---|---|---|---|---|
| 1 | 926 | 2056 | 127 | 116 | 87 | 87 |
| 2 | 35 | 76 | 0 | 0 | 0 | 0 |
| 3 | 0 | 0 | 0 | 0 | 0 | 0 |

Among 2,128 eligible visits, the observed rate was 6.0%. One seed accounted for 30 of the 87 first-tier purchases. Several board/device combinations see similar rolls from the same seed. Treat the configured 4% as the better estimate of a fresh shelf. Prices are $8, $12 and $16 at III, V and VII. A later tier replaces the previous multiplier.

**Review first** — decide whether reaching mastery should give a predictable path to the first offer. Compare a reserved offer after a delay with the current random discovery. Keep later tiers exceptional if they are meant for endless play.

## 5 · Boards and devices

Each row pools 384 Attempts. VI and IX show clears from the original 384. The last two columns use a separate full-action stress test with 48 forced ninth Measures per row. P90 is the nearest-rank 90th percentile. Rare outliers and small per-cell samples make rankings tentative.

| Board | VI | IX | Win % | Mean purse | IX median | IX P90 |
|---|---|---|---|---|---|---|
| classic | 42 | 3 | 0.78 | 12.97 | 1175.5 | 3941 |
| weaver | 69 | 7 | 1.82 | 13.41 | 2045.5 | 6878 |
| nexus | 53 | 5 | 1.3 | 12.96 | 1283.5 | 3757 |
| labyrinth | 54 | 8 | 2.08 | 13.18 | 1706.5 | 4954 |
| ascetic | 34 | 2 | 0.52 | 13.18 | 1054.5 | 6746 |
| fractured | 31 | 4 | 1.04 | 12.84 | 1112.5 | 2467 |

| Instrument | VI | IX | Win % | Mean purse | IX median | IX P90 |
|---|---|---|---|---|---|---|
| astrolabe | 32 | 2 | 0.52 | 13.01 | 1221.5 | 3522 |
| carillon | 43 | 3 | 0.78 | 13.08 | 1218.5 | 3199 |
| balance | 31 | 1 | 0.26 | 12.98 | 1164.5 | 2953 |
| automaton | 48 | 4 | 1.04 | 13.25 | 1632.5 | 5649 |
| prism | 71 | 15 | 3.91 | 13.11 | 1611.0 | 6094 |
| reckoner | 58 | 4 | 1.04 | 13.1 | 1339.5 | 3757 |

### How many cleared VI out of 64 starts?

| Board | Astrolabe | Carillon | Balance | Automaton | Prism | Reckoner |
|---|---|---|---|---|---|---|
| Classic | 4 | 8 | 3 | 6 | 12 | 9 |
| Weaver | 8 | 10 | 7 | 15 | 20 | 9 |
| Nexus | 7 | 9 | 9 | 8 | 7 | 13 |
| Labyrinth | 8 | 7 | 7 | 8 | 14 | 10 |
| Ascetic | 3 | 5 | 3 | 4 | 9 | 10 |
| Fractured | 2 | 4 | 2 | 7 | 9 | 7 |

Prism helps a short-horizon player convert an awkward hand. Balance asks for equal color counts, and Astrolabe rewards a deliberate route through new lines. Repeat with a player planning for each device before changing their numbers. Check the early loss rate and economic opportunity on each board alongside its best scores.

## 6 · Workshop economy

The fixed policy favors Simple studies and Breakthroughs, then relics ahead of most improvements. Compare it with no buying and random purchases on the same 16 seeds per pairing. The lower table changes only the buying policy on Classic and Astrolabe over 192 seeds.

| Policy | Runs | V | VI | IX | Mean reached | Rolls | Fees ($) |
|---|---|---|---|---|---|---|---|
| none | 576 | 39 | 2 | 0 | 3.54 | 0 | 0 |
| random | 576 | 210 | 61 | 14 | 4.69 | 0 | 0 |
| mix | 576 | 212 | 73 | 3 | 4.77 | 0 | 0 |

| Policy | Runs | V | VI | IX | Mean reached | Rolls | Fees ($) |
|---|---|---|---|---|---|---|---|
| mix | 192 | 66 | 18 | 1 | 4.61 | 0 | 0 |
| study | 192 | 59 | 10 | 0 | 4.47 | 0 | 0 |
| relic | 192 | 65 | 18 | 1 | 4.58 | 0 | 0 |
| reroll | 192 | 45 | 13 | 1 | 4.32 | 638 | 1236 |
| trigger | 192 | 68 | 15 | 1 | 4.63 | 24 | 46 |

Mixed buyers could afford $8 on 98.1% of arrivals, $12 on 70.7%, $15 on 26.8% and $16 on 19.1%, before buying anything. 3,735 visits offered a Study of any type. A clear normally pays $6 to $9 before other income.

Random shopping cleared IX 14 times against three for mix on the 16-seed subset. Those 14 wins came from six seeds, including four on 1239861387. This challenges the fixed purchase priorities. It does not establish that random buying is optimal. No-shopping runs cleared VI twice and never won.

**Reroll** replaces the initial shelf every visit. It reached a later stage on 64 seeds and an earlier one on 83 compared with mix, tying 45. **Trigger** rerolls only without a high-priority affordable option. It changed the result on ten seeds, split evenly. The usual $2, $4 and $6 fees total $12 by the third roll. A roll changes later random draws too. Track how often a player sees something worth saving for before adjusting income or fees.

## 7 · Difficulty and endless scaling

Loss percentages are conditional on reaching that Measure. Scores stop at the target unless an effect holds play open. The target column shows the median, with a special 2,050 Ninth for The Hollow.

| Measure | Entered | Target | Score median | Lost | Loss % | Missed by ≤10% |
|---|---|---|---|---|---|---|
| 1 | 2304 | 100.0 | 140.0 | 63 | 2.73 | 43 |
| 2 | 2241 | 200 | 255 | 181 | 8.08 | 64 |
| 3 | 2060 | 350.0 | 406.5 | 314 | 15.24 | 118 |
| 4 | 1746 | 620.0 | 700.0 | 366 | 20.96 | 87 |
| 5 | 1380 | 1000.0 | 1063.0 | 482 | 34.93 | 114 |
| 6 | 898 | 1900.0 | 1457.0 | 615 | 68.49 | 76 |
| 7 | 283 | 3100 | 2683 | 167 | 59.01 | 19 |
| 8 | 116 | 4300.0 | 3865.5 | 69 | 59.48 | 10 |
| 9 | 47 | 5000 | 5048 | 18 | 38.3 | 5 |
| 10 | 29 | 7500 | 7646 | 13 | 44.83 | 2 |
| 11 | 16 | 11250.0 | 12186.5 | 3 | 18.75 | 0 |
| 12 | 13 | 16875 | 12733 | 9 | 69.23 | 1 |
| 13 | 4 | 25313.0 | 20505.5 | 3 | 75.0 | 1 |
| 14 | 1 | 37970 | 76487 | 0 | 0.0 | 0 |

**VI is the largest loss point**, with 615 failures. Only 76 of those came within 10% of the target. The Fixed Stars saw 108 losses in 123 entries, including all 72 VI losses with actions left. In the independent full-action test, target clears fell from 45.8% at V to 21.2% at VI and 5.9% at VIII. This suggests a second pressure point at VIII, where base actions fall to ten.

The base target rises from 1,000 to 1,900 at VI with the same eleven base actions and a Greater Omen. Examine that transition before applying a global reduction. Review The Fixed Stars separately because it prevents movement and can leave this bot with actions unused. Early losses deserve attention too, given the lab’s aim of forgiving openings.

Endless targets rise by 50% with half-up rounding, reaching 37,970 at XIV while base actions stay at ten. Too few ordinary winners continued to estimate endless survival reliably. A dedicated run starting from varied winning saves would test whether only compounding builds survive.

## 8 · Relic synergy depth

Every unordered pair of the 180 relics was scored on three prepared, separate Simple lines, using a fixed 14-stone collection, Simple III, first Breakthrough, and no device. The baseline is 615. The extra interaction is the pair total minus each single-relic total plus 615.

| Pair | Total | Extra interaction |
|---|---:|---:|
| Tripod + Glass House | 3,855 | 1,440 |
| Anchorite’s Cell + Glass House | 3,315 | 1,080 |
| First Ember + Glass House | 2,775 | 720 |

The first pair leads all 16,110 on this particular pattern. Its 1,440 extra points come from overlapping multipliers. The separate timing test shows why that overlap changes play. The forced six-Measure test gives a median extra interaction of only 20 for the pair. This controlled scan omits acquisition effects, costs of arranging the board, history-dependent charges, economy and active abilities. It favors this exact pattern.

**Next design test** — compare a sequencing build, a restoration loop, a resonance chain and a color build on identical draws. Record when a relic changes the chosen move, not just its points. Preserve the combinations that reward a different decision.

## Reading the evidence

The primary bot uses the repository’s greedy move policy with discard evaluation. It takes the first legal purchase at each priority, spends until no candidate remains and never restocks. It cannot plan multi-turn setups. The study and relic variants prioritize their named category. The random policy samples up to six purchase candidates. The full-action board stress test buys in fixed relic, inscription, stone, Study, engraving order and forces continuation through IX. Its payouts and progression differ from live play.

The 64 primary seeds begin with 1239861387 and use an unsigned 32-bit golden-ratio step. The 192-seed Classic sample includes those seeds. Shared starts are checks, not independent evidence. No simulation reconstructs the original run. The archive contains the scripts, per-Measure logs, full pairing table, Omen breakdown and scoring fixtures.


## Reproduction

From the project root with dependencies installed, use a fresh output directory. Nothing in the harness saves a player profile or writes game settings.

```sh
out=$(mktemp -d)
for name in review ceilings interaction sequence flat-audit
do
  node_modules/.bin/esbuild scripts/balance/$name.ts --platform=node --bundle --outfile="$out/$name.cjs"
done
node "$out/review.cjs" grid 64 > "$out/grid"
node "$out/review.cjs" focus 192 > "$out/focus"
node "$out/review.cjs" control 16 > "$out/control"
node "$out/ceilings.cjs" > "$out/ceilings"
node "$out/interaction.cjs" > "$out/pairs.csv"
node "$out/sequence.cjs" > "$out/sequence.csv"
node "$out/flat-audit.cjs" > "$out/flat.csv" 2> "$out/geometry.txt"
script="$PWD/scripts/balance/summarize.py"
(cd "$out" && python3 "$script" > findings.txt)
```

The files grid, focus, control and ceilings are newline-delimited JSON. In builds.csv, pair means Glass House with Tripod, safe means Anchorite’s Cell with Tripod, opening means Glass House with First Ember and steady means Mason’s Mark with First Ember. In sequence.csv, rbr and rbg are the line colors in closing order. In the pairing tables, IXmax is the largest observed full-action score in the small stress sample. It is not a theoretical limit.
