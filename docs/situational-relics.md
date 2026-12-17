# Playability audit 7 · Situational relics

**Keep all five prices and effects for now.** The general player seldom builds the required shapes. The biggest purchase risk is Maier’s Red King in an undeveloped bag. The Invisible Thread warrants a longer test of its value across several Measures.

## How often did they pay?

Each count is out of 12 trials. The first four counts show whether the relic paid at least once in Measures II or III. The last two count trials where the deliberate player cleared both Measures at normal targets, either buying the relic or passing on it.

| Relic | Price | General, held | Deliberate, held | General, normal | Deliberate, normal | Cleared if bought | Cleared if skipped |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Maier’s Red King | $15 | 1 | 3 | 1 | 1 | 0 | 0 |
| The Opposition | $7 | 1 | 12 | 0 | 12 | 8 | 3 |
| The Invisible Thread | $15 | 2 | 7 | 2 | 6 | 6 | 6 |
| Twin Crown | $10 | 2 | 10 | 2 | 10 | 10 | 5 |
| The Delphic Tripod | $7 | 2 | 7 | 2 | 6 | 6 | 6 |

The held runs give each player the entire action budget in both Measures. The first column of counts reproduces the original audit. Normal runs end on reaching the target or losing. Losing Measure II ends the trial. An activation can still occur in a losing Measure.

**Buying The Opposition or Twin Crown helped the deliberate player clear both Measures on five additional seeds each.** The other three relics changed no clear outcomes in this sample. The comparison keeps the same plan after skipping the purchase. Actions can diverge when a Measure ends earlier. The player keeps the saved money and buys nothing else. For context, the general player cleared both Measures in 8 of 12 normal trials with each relic.

## Purchase decisions and feedback

- **Maier’s Red King.** Three red stones can make a mill while giving no permanent growth. The forecast distinguishes that case from real gains. Forcing a red opening regardless of base values cleared both Measures on zero seeds. In a separate sensitivity check with money for both purchases, buying Polish on a red stone after buying the King made it pay in Measure II on all 12 seeds. The gains totaled 15–20 base per seed. Polish also reserves the improved stone for the opening hand. That test establishes a workable setup, without isolating the value of either purchase.
- **The Opposition.** The deliberate player used two colors on opposite edges. First activation took 6–9 moves in the normal runs. Replayed mills contributed 60–270 points per trial. Inspecting a standing mill or its medal traces the line across the center. An actual replay gets its own score in the preview.
- **The Invisible Thread.** Seven starting bags had at least six stones of one color. Six normal runs activated the Thread, earning 35–79 points apiece on thread hops. A curved stitch shows the separate lines and the payout names the Thread. Shared stones, Insulation, and suppressed resonance do not produce false links. Its price remains the biggest open question after the King. A later test should cover chains with several recipients and stronger sources.
- **Twin Crown.** Leaving the common corner empty until both arms were built worked on all ten seeds with five matching stones. Its ×4 per line contributed 1,296–2,034 direct points per successful trial under normal targets. The forecast names the factor per line, including stacked copies.
- **The Delphic Tripod.** The same-color opposite edges earned a Reflection. The Tripod also multiplied the closing mill itself. Normal runs that activated it earned 140–300 direct points from that factor. The board marks the opposite line on inspection and names the multiplier in the forecast.

These point totals describe individual awards or a factor’s contribution to a scored line. They exclude opportunity cost, downstream effects and the score a different plan could have earned. The Thread and Tripod shared a test pattern. The Thread also works on separate lines elsewhere. No player needs to follow these particular patterns.

## Reproduction

Run `npx vite-node scripts/balance/situational-relics.ts` from the repository root. The script repeats the original purchase audit with the same seeds, Classic board, default device, $16 shop budget, challenges disabled and no starting relic. It buys one relic at a time. The deliberate player uses color counts, plays a fixed shape, discards unrelated stones to draw if needed, then returns to the general player. The script makes no changes to saves or balancing data.

The samples are small and scripted. They measure feasibility under specific conditions. A human playtest should check whether players notice the links without prompting, understand what paid, and choose to buy the relic again.
