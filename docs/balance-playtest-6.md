# Balance: Playtest 6

Playtest 6 is the default balance from 0.11. It keeps Playtest 5's targets, actions, bags, purse and prices, and changes eight things. They came from a lab audit of every relic, keepsake and opening hand. Nothing new was added: no relic, nature, inscription, engraving, board, device or currency.

## The changes

| # | What | Old | New | Gated by preset |
|---|---|---|---|---|
| 1 | Cardano's Dice | ×1 or ×3 at even odds | ×3 one time in three, else ×1 | no |
| 2 | The Prodigy | every stone tied for highest triples | only a single highest stone triples; a tie gives none | no |
| 3 | Crownless Fortune | +5 per dollar, unbounded | +5 per dollar up to $15; from $15, ×2 instead when that is more | no |
| 4 | The Hoarder | +3 per stone | +3 per stone up to 18; from 18, ×2 instead when that is more | no |
| 5 | Monochrome | +5 per stone of the mill's color | +5 per such stone up to nine; from nine, ×2 instead when that is more | no |
| 6 | The Junction | +50 per linked mill | the same; with two or more links, ×2 instead when that is more | no |
| 7 | Quiet keepsakes | 64 relics can open an Attempt | 15 that rarely act in Measures I–II stay in the Workshop only | `quietKeepsakes` |
| 8 | Opening redraw | the first hand stands | a Measure I hand with no possible pair is dealt once more, from its own seeded stream | `openingRedraw` |

**Changes 1–6 apply under every preset,** because a relic's rules text is fixed in `RELIC_DEFS`, so `?balance=playtest-5` keeps them. Their numbers are exported constants in `src/game/scoring.ts`, `GAMBLER_ODDS` and `THRESHOLDS`, and could move into `BalanceConfig` if an A/B test needs them.

### Why

- **Cardano's Dice was the strongest relic in the game for anyone.** It added about +100% in Measures I–III and about +95% to +131% late. As a keepsake it doubled Measures I and II. At one in three, a ×3 line becomes an event to play around, not half of all lines. It is still the strongest rare early.
- **The Prodigy contradicted its name.** Every untouched stone is worth 10, so "ties all qualify" tripled every stone (+84% in Measure I). It now asks you to raise one champion (Ruby growth, Gold, polish, replication, The Inheritance) and keep its lead. A tie is visible in the preview.
- **Crownless Fortune was unbounded.** A practitioner who never shopped got +361% late and won a whole Attempt by holding $95, so every mill gained +475. It now gives a line to save toward and a choice in every Workshop: spend below $15 or not.
- **The Hoarder and Monochrome fade late, like every flat bonus.** They are strong in Measure I (+54% and +36% for the newcomer) and swamped by multipliers later. A threshold ×2 keeps a big-bag or one-color build worth pursuing in the Seventh. The threshold is out of reach early, so the early game is unchanged.
- **The Junction is weak** (+19% early, +12% late). Dense, interlocking boards now become a multiplier goal.

### Why "instead when that is more"

A plain "×2 instead" at a threshold can score less than one step below it. A 30-point mill with $14 scores 100; with $15 it would score 60. A plain "×2 as well" never drops, but a never-shopper with Crownless Fortune went back to +255% late.

So the scorer tries every way of doubling or adding for the threshold relics that apply, and keeps the best (`settleThresholds`; a tie doubles). The extra bonus also stops growing at the threshold. Reaching a threshold never scores a mill less. Small mills keep their bonus, and heavy mills double. Other multipliers act on every choice alike, so only the points before them decide. `tests/synergy.test.ts` checks that the score never falls as money, stones, or both rise, for mills of 30, 75, 120 and 300.

### 7. Quiet keepsakes

These 15 relics are left out of the keepsake pool:

| Rarity | Relics |
|---|---|
| Uncommon | The Pawnbroker, The Curator, Scavenger, Painter, The Undertaker, Understudy, Springboard |
| Rare | The Kaleidoscope, The Limner's Brush, The Chromatic Funeral, Ouroboric Echo, Amplifier, Revolving Door |
| Legendary | Last Rites, Perpetuity |

- **Why these:** each waits on a discard, a slide the practitioner seldom makes, resonance or a lost Measure. In a 120-seed survey, each left the score of Measures I and II unchanged, or raised it by at most 11%. Even a bot that discards on purpose never triggered the discard relics.
- **What players lose:** an opening with a quiet keepsake lost Measure I 2.8% of the time against 1.5%, and was a near-loss 17.6% of the time against 9.8%.
- **What stays:** the pool goes from 31/26/7 to 24/20/5. The rarity odds (65/30/5) are unchanged, and all 15 are still sold in the Workshop.
- **The least certain pick is The Undertaker.**
- **The revised Prodigy stays in the pool.** It does nothing in Measure I as a keepsake, but it scores 1.09 over I+II and fires on 57% of seeds by then.

### 8. Opening redraw

- **When it applies.** A hand is *meagre* when no ordinary color with three or more stones in the bag has two in the hand, counting wilds. So no two of its stones could ever stand in one mill. 48 of the first 2000 seeds opened that way, about one in forty. Over 20000 seeds it is nearer one Attempt in sixty (339, 1.7%): the first 2000 run high.
- **What happens.** The hand's stones that are not reserved are shuffled once more from `streamOf(seed, OPENING_STREAM)`. A keepsake's stone stays in the hand. The second deal stands, even when it is still meagre (0.1%).
- **What it leaves alone.** `state.rng` is untouched, so every later draw, shop and Omen is as it was. It applies only in Measure I, never in endless play.
- **It never guarantees a mill.** A pair still needs its third stone from the bag.
- **Effect.** Meagre openings scored their first mill 0.6 actions sooner.

## Measured effect

Lab practitioners, seeds 1–72, number of Attempts out of 72 that kept each Measure. "before" is Playtest 5 as it stood before 0.11; "Playtest 6" is the shipped rules, run on the same seeds.

| Practitioner | Run | I | II | III | IV | V | VI | VII | VIII | IX (won) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| newcomer | before | 70 | 66 | 53 | 34 | 13 | 5 | 3 | 2 | 1 |
| newcomer | Playtest 6 | 70 | 64 | 53 | 35 | 18 | 11 | 2 | 0 | 0 |
| casual | before | 70 | 67 | 58 | 52 | 45 | 23 | 18 | 11 | 7 |
| casual | Playtest 6 | 70 | 65 | 57 | 49 | 42 | 24 | 17 | 10 | 7 |
| expert | before | 72 | 72 | 71 | 67 | 61 | 40 | 34 | 24 | 20 |
| expert | Playtest 6 | 72 | 71 | 70 | 69 | 65 | 48 | 38 | 29 | 21 |
| hoarder | before | 72 | 71 | 54 | 23 | 8 | 1 | 1 | 1 | 1 |
| hoarder | Playtest 6 | 72 | 70 | 54 | 26 | 10 | 0 | 0 | 0 | 0 |

A first draft of the threshold relics, "×2 instead" without the "when that is more", gave the same table except one more expert Attempt keeping each of VI, VII and VIII. The bots rarely reach a threshold.

- The hoarder's one win before (seed 57) was Crownless Fortune with $95 held, so every mill gained +475.
- Paired by seed, under the draft rule, the expert kept a later Measure on 24 seeds and an earlier one on 20.
- The other practitioners moved by about nothing on average.

- **Measure I, 2000 seeds of openings with the greedy practitioner:**
  - Lost: 1.8% → 1.1%.
  - Near-loss (kept with two or fewer actions left): 11.7% → 9.3%.
  - Median ceiling: 377 → 395.
- **The 4/4/4 bag:**
  - Lost: 4.3% → 2.9%.
  - Near-loss: 19.1% → 14.9%.
- **The beam practitioner:**
  - Lost: none either way.
  - Near-loss: 3.0% → 2.5%.

**Relic trials** (each relic granted before Measure I, against none, seeds 1–24; early I–III / late V–IX):

| Relic | newcomer before | newcomer after | never-shopper before | never-shopper after |
|---|---|---|---|---|
| Cardano's Dice | +100% / +95% | +66% / +41% | +97% / +131% | +85% / +68% |
| The Prodigy | +65% / +27% | +10% / +16% | +76% / +54% | +18% / +16% |
| Crownless Fortune | +23% / +13% | +22% / +20% | +98% / +361% | +90% / +110% |
| The Hoarder | +53% / +30% | +54% / +32% | +61% / +42% | +62% / +39% |
| Monochrome | +37% / +19% | +36% / +21% | +42% / +36% | +40% / +30% |
| The Junction | +19% / +12% | +27% / +12% | +25% / +7% | +26% / +6% |

### What the sample cannot show

- **Win rates over 72 seeds are noisy.** One standard error at 20 of 72 is about four wins. Read the table as "no practitioner became clearly easier or harder", not as a buff or a nerf.
- **The keepsake differs on most seeds** between the two builds, because the smaller pool shifts the draw.
- **The bots never plan toward a threshold.** They also never cull, discard on purpose or build inscriptions. So the lab cannot say whether players will chase $15, nine of a color or eighteen stones, or whether doing so is exciting. That needs playtesting.

## Other findings, not changed

These come from the same audit. They are recorded for a later pass, because this one was asked to add nothing new.

- **Rarely activated in Measures I–III without shopping:**
  - cull relics: Ashes to Ashes, Butcher, Undertome, Offering, The Enneagram, Devil's Contract;
  - discard relics;
  - inscription relics: Brotherhood, Communion, Sympathetic Cut, Collector's Eye, Single Cut, Lapidary;
  - the engraving relics The Chisel and Architect;
  - rare-formation relics: Crown of Rings, Keystone, Changeling. Their formations come up about 0.07 times a Measure even for the expert. The Exchange and Perfect Ring studies were never bought.
- **Near-duplicates:**
  - the three colored Seals;
  - Alchemist's Eye (common) and The Wild Court (rare), with one wild stone;
  - The Enneagram and Devil's Contract;
  - four kinds of extra slide;
  - nine "permanently add N to direct mills" relics;
  - Opening Move, Sundial and First Light.
- **Strong but kept:**
  - Timekeeper, an earned legendary engine;
  - Isolation (+60% early, the strongest uncommon, at the cost of linked formations): watch it;
  - Hourglass;
  - The Miser.
- **Wares that rarely change the next Measure:**
  - the Opal, Sapphire and Growth (`ruby`) inscriptions. Growth's +3 sits below the Ruby nature's +5 at a similar price;
  - the Crucible, Prismatic, Sanctuary and Gilded engravings;
  - the Mirror nature, which copies only a non-plain neighbour, so early on it is usually plain.

  Suggested, not built: give Growth the Ruby's Restoration rule, and let a Mirror with nothing to copy score its own base twice.
- **No infinite loops.** Resonance is a bounded walk over the board's mills. Every action refund is once a Measure, counted, or paid for.
- **The next lever if Measure I still feels harsh:** the weight of the 4/4/4 starting bag.

## Reproducing

```
npm run balance -- --mode attempt --policies newcomer,casual,expert,hoarder --seeds 72 --workers 4 --quiet --json out.json
npm run balance -- --mode relics --trial newcomer --relics gambler,the-prodigy,crownless-fortune --seeds 24 --preset playtest-5
```

Add `--preset playtest-5` to the first command to measure without changes 7 and 8.
