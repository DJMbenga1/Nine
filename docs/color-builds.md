# Ninefold color build audit

Reviewed at `cf0de76`. The [catalog](color-catalog.csv) covers every nature, inscription, engraving and relic. The [paired trials](color-trials.csv) and [Workshop samples](color-shops.csv) test selected purchases. All recommendations below are proposals.

**Keep the three relic progressions. Revisit the three color engravings first.** Each color already creates a different reason to leave a mill unfinished. Red can grow the stone still in hand, blue can save a Double for the end of the clock, and green can keep several mills standing for a larger payout. Those decisions are worth preserving.

## Where the builds come from

| Catalog | Entries | Red support | Blue support | Green support |
| --- | ---: | ---: | ---: | ---: |
| Natures | 12 | 4 | 4 | 1 |
| Inscriptions | 17 | 5 | 2 | 2 |
| Engravings | 25 | 4 | 6 | 3 |
| Relics | 187 | 24 | 40 | 31 |
| Total | 241 | 37 | 52 | 37 |

These are judgments about how an item plays. Red includes permanent base growth, sacrifice and high bases. Blue includes movement, timing and extra actions. Green includes earning, saving and spending. Six items support two of those strategies. The other categories are Any (96), Mono (8), Mixed (9) and Wild (8). A blue Pearl can still be valuable to a red strategy. The catalog separates mechanical fit from explicit color requirements.

Each color has the same five dedicated options when counting the Wax that pays for its mill. Green has the narrowest range of stones and inscriptions, with Gold, Gilded and Topaz all paying cash. Its most interesting decisions about **how to use the money** sit in relics. Blue has the broadest support and the least need for another general movement relic.

## How the colors play

Each row compares a $5 common and $7 uncommon together against the same bag without them, over Measures II and III. The second column is mean resource gain. The third is median score change. The fourth adds the named partner to the pair and measures the additional median score change. All values cover two Measures.

| Build | Mean gain at 6 / 8 matching stones | Median points at 6 / 8 | Extra from partner at 8 |
| --- | ---: | ---: | ---: |
| Crimson Harvest and Bloodline | 55.8 / 100.1 permanent base | +88.5 / +257 | Counterweight +972.5 |
| Blue Moon and The Undertow | 7.8 / 13.1 extra moves or actions played | +401 / +946.5 | Ouroboros +775 |
| The Green Ledger and The Golden Bough | $12.14 / $24.56 earned | 0 / 0 | Crownless Fortune +784.5 |

A partner can already be strong alone. At eight matching stones, Counterweight added a median 883.5 by itself because the fixture starts with one strong stone. Ouroboros added 243 alone and Crownless Fortune added 511 alone. For the mean interaction after subtracting both standalone gains, see the final column of the trial data. Outliers especially affect blue. The medians above cannot be added to predict a run.

### Red

* **Grow a reserve.** Score fresh lines with Crimson Harvest while Bloodline grows red stones in hand. Playing your most valuable stone now gives up another round of growth in hand.
* **Concentrate everything.** Maier's Red King resolves before The Forge. An opening 40–10–10 scores 60, then the board becomes 1–118–1 with the Forge in the middle. Counterweight now sees a much wider spread. Without the Forge, copying the highest value can cost The Prodigy its sole leader.
* **Burn for value.** Keep Ember's scoring trigger. The Furnace pays on burnout. The Rekindling delays that payout by rescuing Ember. The Phoenix can remove fuel from The Pyre when it recycles the discard pile.

### Blue

* **Explore, then repeat.** The Undertow rewards each new blue line once. Use its slides to break and restore a mill for Ouroboros or Obsidian. Blue Moon still counts the repeat. Sapphire rewards the opposite decision of seeking another fresh line.
* **Save a Double.** Agrippa's Blue Hour changed the score in only 15 of 36 eight-blue trials, yet averaged 928 extra points across all 36. Check the timing of the first blue Double in human play before changing it. A blue and red Double does not qualify.
* **Move to earn.** The Courier pays on scoring moves. It lets an action-heavy build buy into green without requiring a green mill.

### Green

* **Bank.** Keep green mills standing, especially when forming a Double. The Golden Bough counts simultaneous green lines for each other. Crownless Fortune reads cash at the start of the action, so today's payout helps the next mill. The Vault rewards carrying cash between Measures.
* **Spend.** The Lapidary buys lasting base growth through inscriptions. The Piece of Eight buys time through Workshop spending. Newton's Guinea turns spending into next-Measure multipliers. At a forced $15 spend every visit, Newton gave a median 5,034 extra points at eight green stones. That is a funded ×4 example. It says little about how often a real player can afford it.
* **Play multiple colors.** Scarlet, Indigo and Jade Wax each gave a median 411 extra points at six matching stones and 694 at eight. Holding the supporting color is enough. The Painted Span rewards putting two colors on the board, The Scraped Leaf rewards changing a line's color, and The Three Accounts rewards actually scoring all three. These give mixed bags a purpose beyond waiting for a matching shop roll. Keep random stone colors.

## Purchases to review

Keep prices fixed for a first test. Each proposed effect is a single rule. None of these replacements has been simulated.

| Item | Current effect | Proposed effect |
| --- | --- | --- |
| The Orchard · $5 | The first direct green mill here each Measure earns $1 per green stone on the board. | Each direct green mill here earns $1 per distinct green line scored this Measure. |
| The Whirlpool · $6 | Spend 1 action to swap a blue stone here with any movable stone on the board. | When a blue stone slides away from here, you may pull any movable stone into its place for free. |
| The Pyre · $5 | A direct red mill here gains the combined base value of discarded red stones. | You may sacrifice a red stone from your hand to triple a direct red mill here. |
| Yardstick · $7 | Each direct mill gains 15 points and another 5 per direct formation at mastery II or higher. | Each direct mill gains the base value of your strongest stone left in hand. |

1. **Orchard has the clearest evidence.** At six and eight green stones it earned $1.89 and $2.50 versus Coffer's $6.39 and $7.17. Coffer costs $4 and works for any color. Orchard can still win an individual play. A five-green Double paid $5 against Coffer's $4. Counting distinct lines including the current action would let the player cultivate a network and then harvest it repeatedly. Test repeated restorations with free slides.
2. **Whirlpool overlaps The Reversal.** Reversal costs $5, works with any color and swaps for free after each normal action. Whirlpool can swap on consecutive actions if a blue stone remains there. Two intentional swaps succeeded for two actions, while Reversal blocked the second. The bot managed only one Whirlpool swap in 72 standalone trials and no consecutive swaps. It used Reversal just twice. A pull would give Whirlpool a distinct purpose. Magnetic already pulls from a neighbor after a quiet slide. Whirlpool could reach across the board even on a scoring slide. Resolve the pull as a single follow-up without recursive pulls.
3. **Pyre has a planning problem.** The bot never collected its bonus in 72 standalone trials. In a controlled 10–10–10 mill, discarding zero, 10 or 40 red base produced 30, 40 or 70 points. Royal gave 40 every time for $4. A large discard works. The cost is setting aside a valuable stone before knowing whether the mill will materialize. With the proposal the player decides at scoring time. The stone would return next Measure like a burned Ember. One sacrifice pays for one mill, including on a Double.
4. **Yardstick is the weakest relic comparison tested.** At eight matching stones its median benefit was 222 points against 591.5 for the $5 Mortar. Even with all six direct formations studied to II, its flat bonus caps at 45. Mortar starts at 40 on a normal three-stone line with adjacent ends. The proposed rule makes playing a tall stone a decision. It would give up a mastery option, so test against late mastery builds before replacing it.

**Leave stone effects alone for now.** With each $4 inscription on the same base-40 stone, the median gains at eight matching stones were Obsidian 160, Sapphire 102.5, Emerald 93.5 and Mercury 55. Mercury rewards sliding that particular stone. Obsidian benefits disproportionately from a high base. Sapphire has a clear role in fresh-line builds and Emerald gives sparse boards a reason to stay sparse. If adding a stone effect later, explore the choice between spending and saving on green first.

## Confirmed rules bug

On Classic, put ordinary red stones at 0, 2 and 20 and an ordinary blue stone on Whirlpool at 1. Swap 1 with 20. With no relics the mill scores 30 and costs one action. With Sleight of Hand and The Understudy active it scores 90 and refunds the action. Neither stone is a Trickster. The same position with Reversal scores 30 with or without the relics.

The Understudy checks for an occupied destination of a paid move in `src/game/game.ts`. Sleight of Hand checks for a swap outside Reversal in `src/game/scoring.ts`. Both need to distinguish genuine Trickster swaps. Cover plain Whirlpool, real Trickster, suppressed Trickster and Reversal in preview and resolution. No trial arm uses these relics. The bug is reproduced and remains open.

## Finding a build

Each cell counts visits offering at least one matching item on the initial roll or the free reroll. The five are the common, uncommon, legendary, engraving and the Wax paying for the target color. The final column removes Wax. General support like The Forge is outside these percentages.

| Color | 4 of 12 | 6 of 12 | 8 of 12 | 8 of 12 without Wax |
| --- | ---: | ---: | ---: | ---: |
| Red | 8.27% | 8.61% | 9.73% | 7.36% |
| Blue | 8.29% | 8.71% | 10.24% | 8.16% |
| Green | 8.57% | 8.98% | 10.21% | 7.71% |

The free reroll roughly doubles visibility. At eight matching stones the first roll alone offered a dedicated item in 4.94–5.38% of visits. These samples isolate bag composition. The live Workshop also reads player behavior and purchases. Test real play histories before tuning it. If the dedicated options are still scarce, try slightly increasing the weight of a matching common or uncommon on the free reroll after players have committed to that color. Preserve rarity rolls and random stock colors. Avoid guaranteed items.

## Method and reproduction

The catalog records the current rules and unmodified prices. Workshop tags show tag names without their weights. The trials cover a subset of the catalog, with 36 matched seeds (71001–71036), six per board, rotated through the three colors. Sizes are 6/3/3 and 8/2/2. Each bag contains twelve plain stones, one matching base 40 and eleven base 10. In comparisons the one inscription goes on the 40. Rotated color cases share seeds and layouts. The total of 3,672 two-Measure simulations includes controls and mirrored setups.

The existing greedy bot uses previews, board potential and discard decisions. It has no multi-turn plan for point placement or sacrifices. Each engraving goes on the point with the most lines, then highest degree, then lowest index. The Astrolabe is equipped. Keepsakes, challenges and Auspices are off. The fixture skips Measure I, sets targets to zero and holds Measures II and III to spend available actions. The bot receives its items without paying. The purse starts at $7 each Measure, prior spending is set to $15 and no earnings are reinvested. Reported cash excludes clear rewards. These are comparisons of effects, with no estimate of win rate, full-run balance or return after purchase costs.

The Workshop sample uses 10,000 deterministic visits per color and concentration on Classic after Measure V with no item purchases or recorded play history. Each reroll continues from the first roll's random state and offers. The same seed sequence is reused across conditions. The counts in the shop file can overlap between individual items.

Run from the repository root with dependencies installed.

```sh
node_modules/.bin/esbuild scripts/balance/color-builds.ts --bundle --platform=node --outfile=/tmp/nine-builds.cjs
node /tmp/nine-builds.cjs cases
node /tmp/nine-builds.cjs play > /tmp/nine-play.jsonl
node /tmp/nine-builds.cjs compare > /tmp/nine-compare.jsonl
node /tmp/nine-builds.cjs shop > /tmp/nine-shop.jsonl
```

The last three commands accept a color argument to narrow the run. Join play and comparison records on color, count and seed. Subtract the `skip` arm per seed before taking medians or means. For `pair+cut` and `partner+pair` subtract `pair` instead. Higher, equal and lower count total score comparisons. The interaction column subtracts the partner's standalone mean gain from its mean gain on top of the pair. Steps count executed decisions including free moves. Slides awarded and swap counts are raw totals per trial averaged for slides and summed across trials for swaps. The engraving alternatives for red, blue and green are Royal, The Reversal and Coffer respectively.
