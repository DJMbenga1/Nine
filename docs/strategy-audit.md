# Ninefold balance audit

Game revision `8e42870` · 189 relics · 144 matched seeds · 1,296 Attempts · 6,855 Measures

**Keep the point targets and the big combos.** Two Greater Omens account for 87 of the 155 net lost clears at Measure VI in the challenge comparison. The other major issue is access to color-specific payoffs. Even with the free reroll, 255 of 332 color-focused Attempts reaching three Workshops missed an affordable matching relic or engraving in all three.

These are simulated outcomes. The 39 victories came from 27 distinct seeds. The bots share their openings and have predictable habits, so their 3% win rate cannot tell us how often people should win. No gameplay parameters were changed.

## What to test next

1. **Improve the odds of finding a color payoff after commitment.** In a separate experiment, slightly increase the existing Workshop weighting for one matching relic or engraving after two misses, only when the collection and actual scoring both favor that color. Reset on a matching offer. Keep normal rarity rolls, unforced stone colors, and the chance to find off-strategy items. Compare early misses, victories, and variety of purchases against these seeds before shipping anything.
2. **Test compensation on two Omens before moving the VI target.** Try one extra action under The Broken Serpent for finding fresh lines. For The Fixed Stars, try one free discard to get out of an unplayable hand. Test them separately against the same boards. Keep their restrictions intact. Also have experienced players try these seeds, especially people who plan their mills several actions ahead.
3. **Investigate discard access and The Short Night.** Discard has reasonable odds per visit but many three-visit droughts. The Short Night cost the most clears at III. Keep both under observation while testing the first two changes. Leave Final Omens and build payouts alone until more late-game runs are available.

## Build viability

Each priority played the same 144 seeds. The Workshop buyer favored relevant purchases, then used a common fallback policy. The table includes unsuccessful attempts to assemble a build. “Bought core” counts Attempts with a purchased, strongly associated relic or engraving. Starting keepsakes do not count toward that column.

| Priority | Bought core | Reached VI | Cleared VI | Reached IX | Won | Median best action | Best action |
|---|---:|---:|---:|---:|---:|---:|---:|
| Wild | 60 | 84 | 48 | 19 | 9 | 639 | 10,440 |
| Inscription | 54 | 79 | 40 | 15 | 5 | 617 | 24,596 |
| Formation | 88 | 75 | 39 | 10 | 5 | 624 | 15,400 |
| Movement | 94 | 68 | 33 | 10 | 4 | 515 | 6,006 |
| Flexible | — | 69 | 29 | 6 | 2 | 530 | 4,560 |
| Discard | 97 | 63 | 28 | 9 | 6 | 463 | 6,426 |
| Blue | 40 | 67 | 27 | 4 | 2 | 424 | 2,994 |
| Red | 47 | 66 | 23 | 9 | 1 | 486 | 5,499 |
| Green | 33 | 54 | 23 | 8 | 5 | 360 | 12,111 |

**Wild led at every late checkpoint.** Rare wins make small differences unreliable. Inscription produced the most spectacular action, 24,596 on VII, then lost that Attempt. A different inscription run on seed 401772, Fractured with the Reckoner, cleared The Black Sun in one 22,021-point action. The Compasses, The Prodigy, The Collector’s Eye and Crimson Harvest all triggered. That is the kind of payoff worth protecting.

**Color builds changed how the boards scored.** After I, the chosen color accounted for 59% of red buyers’ direct mills, 55% for blue and 52% for green. The flexible comparison gave 40%, 32% and 28%, respectively. Green struggled to reach VI but still had big finishes. Red won once and blue reached IX just four times. Test access before adjusting their power.

**The other buyers also changed play.** Discard buyers discarded 168 stones across 593 post-opening Measures, compared with 90 across 612 for flexible buyers. Formation buyers made 371 study purchases including breakthroughs, compared with 77. Inscription buyers used an inscribed stone in 60% of mills versus 15%. Wild buyers showed a visible wild indicator in 32% versus 7%. These last two observations count stones inscribed at the opening, and prismatic parts, Tourmaline or a Prismatic engraving hit, respectively. They do not capture every temporary wild or distinguish all suppressed abilities.

**Movement needed a second check.** Movement buyers scored 600 of 2,397 mills through movement, slightly below flexible buyers’ share. Replaying all 144 movement Attempts with a preference for a scoring slide worth at least 80% of the chosen placement raised that to 759 of 2,421. They cleared VI 32 times instead of 33 and still won four times. Movement access looked healthy. Favoring slides alone provided little advantage.

## Difficulty by Measure

| Measure | Typical target | Reached | Cleared | Clear rate | Without challenges |
|---|---:|---:|---:|---:|---:|
| I | 100 | 1,296 | 1,296 | 100% | — |
| II | 200 | 1,296 | 1,238 | 96% | — |
| III | 350 | 1,238 | 1,029 | 83% | 1,152 |
| IV | 620 | 1,029 | 824 | 80% | — |
| V | 1,000 | 824 | 625 | 76% | — |
| VI | 1,700 | 625 | 290 | 46% | 445 |
| VII | 2,850 | 290 | 167 | 58% | — |
| VIII | 4,000 | 167 | 90 | 54% | — |
| IX | 5,000 | 90 | 39 | 43% | 66 |

The 1,953 control replays start from identical paid Workshops, disabling **both Omens and Afflictions** before dealing the next Measure. A change in hand size or target caused by an Omen is part of that comparison. The live branch alone continues. Later rounds include only survivors.

At VI, 186 Attempts cleared only in the control and 31 only in live play. Of 335 live losses, just 45 reached 90% of target. A small global target cut would miss most losses and make the remaining Greater Omens easier too.

| VI challenge | Live clears | Without challenges | Live median | Control median |
|---|---:|---:|---:|---:|
| The Broken Serpent | 16/95 | 68/95 | 1,097 | 1,851 |
| The Fixed Stars | 29/90 | 64/90 | 1,146 | 1,917 |
| All other Greater Omens | 245/440 | 313/440 | — | — |

**Isolating the Omen itself.** For each of the two standouts, take one eligible build history per distinct seed, rotating among styles by seed. Keep the generated Afflictions and remove only the Omen before dealing. Replay both versions with the original bot and a planner that looks ahead from its two highest-rated first moves. The planner cannot use a newly drawn stone for the second action. The Fixed Stars grants an extra hand slot, so removing it also removes that slot.

| Omen | Pairs | Original | Without Omen | Planner | Planner without Omen |
|---|---:|---:|---:|---:|---:|
| The Broken Serpent | 27 | 4 | 15 | 6 | 18 |
| The Fixed Stars | 30 | 8 | 14 | 8 | 19 |

More planning did not eliminate the gap. Both policies still favor immediate points and know little about preparing for an upcoming Omen in the Workshop. The simulator cannot tell us how fun a restriction feels.

At III, The Short Night cleared 84/142 versus 130/142 without challenges. The Snapped Threads cleared 165/173 in both branches, with no individual outcome flips. At IX, The Alchemist’s Folly cleared 2/16 versus 12/16. That is a watchlist item given the small sample and strong dependence on build.

## Workshop consistency

Across 4,947 visits by the eight specialized buyers, an affordable core piece appeared on 374 openings and on 781 visits counting a free reroll. Removing the price limit raised that to just 834. For color buyers those counts were 65, 145 and 166 across 1,735 visits. **Availability mattered much more than price.**

| Priority | Visits | Core on opening | Core with reroll | Any support with reroll | No core in first three visits |
|---|---:|---:|---:|---:|---:|
| Red | 595 | 4.4% | 9.6% | 99.3% | 85/116 |
| Blue | 592 | 4.1% | 8.4% | 100% | 90/115 |
| Green | 548 | 2.7% | 6.9% | 100% | 80/101 |
| Discard | 593 | 12.0% | 25.1% | 26.6% | 54/110 |
| Wild | 680 | 7.2% | 12.6% | 26.0% | 75/116 |
| Movement | 627 | 12.9% | 28.9% | 55.7% | 42/116 |
| Inscription | 668 | 3.6% | 10.2% | 87.3% | 91/119 |
| Formation | 644 | 13.0% | 23.6% | 89.9% | 47/117 |

- **Core** means a relic or engraving with Workshop tag weight at least 0.8 for the strategy. Each color has four dedicated relics and one engraving. Wax counts for the color scored. Formation includes any formation or mastery, so it covers a wider pool.
- **Support** adds tags at 0.5 or above, relevant stock, inscriptions for inscription buyers, studies for formation buyers, and matching stock or services such as dye and cull for color buyers. Ordinary materials can be useful without creating a payoff. Wild and discard missed even this broader definition across all three shops in 41/116 and 51/110 cases.
- **Opportunity** uses two independent looks from the same entry state, the opening and one free reroll before spending. The bot checks actual purchase legality for its chosen targets. The price-free comparison uses a large purse. The live buyer cannot see the reroll in advance. Purchases may change what is affordable later. Three-visit rates condition on reaching IV.

## Bot changes and reproduction

The shared bots can now score with Chalk, select a Needle target without using hidden bag order, rotate Llull’s Wheels, evaluate Three Pockets with Curator choices, and take scoring pulls. Discard valuation includes Censer, Pelican, Sundial and batch refunds. A regression test covers the final single draw with Three Pockets and the Curator. The campaign bot also accepts profitable Pyre sacrifices and affordable Malachite investments on its chosen ordinary actions. It does not optimize every optional power.

From the repository root with dependencies installed and Python 3.10 or later, run

```sh
python3 scripts/balance/strategy-audit.py /tmp/ninefold-strategy
```

The script bundles the real TypeScript game with esbuild and runs four workers. It writes raw JSON Lines and summary CSVs. Use a fresh output directory for each revision. The optional `--reuse` flag rebuilds tables from completed logs. Seeds 401701–401844 cover each of the 36 board and device combinations four times. Every style shares its seed, device, board and starting situation. The flexible buyer prioritizes relics and engravings. Specialists favor core pieces and one supporting purchase per visit before falling back to common purchasing rules. Everyone uses a free reroll and no paid rerolls. All eight style comparisons use the same one-action board policy. The movement experiment and 57 planner pairs are separate from the headline totals.
