# Relic audit and expansion to 150

The pool now contains 45 Common, 55 Uncommon, 40 Rare and 10 Legendary relics. Of the 50 additions, 24 are Common so players can start pursuing a strategy with their first purchases. Automatic keepsakes still roll 65% Uncommon, 30% Rare and 5% Legendary. An old seed can roll a different relic within the same tier.

## Balance changes after the audit

Five relics gained earlier payoffs and two Common bonuses came down. Rarities, prices and The Delphic Tripod stayed the same.

| Relic | Updated rule | Opening before → after | Upgraded before → after |
| --- | --- | ---: | ---: |
| Sleight of Hand | Trickster mills gain 30 points. Swaps still give 60 instead on each scoring end. | 7.5 → 60.8 | 7.5 → 55.2 |
| Chromatic Bridge | Add 30 points once per scoring action with two or more ordinary mill colors standing. Retention is unchanged. | 17.6 → 72.0 | 30.3 → 83.7 |
| Threefold Pact | Gain one action on scoring a second ordinary mill color each Measure and one on Spectrum. Keep the four mastery increases. | 0.5 → 26.1 | 0.5 → 67.4 |
| Hall of Mirrors | Mirror mills gain 20 points. Mirrors read distinct inscriptions from both neighboring non-Mirrors in scoring order, even plain Stones. | 0.8 → 20.0 | 1.5 → 28.3 |
| Dee's Black Mirror | A Mirror uses its base plus 20 or the highest neighboring non-Mirror base in scoring order, whichever is greater. | 0.8 → 30.5 | 4.3 → 34.2 |
| The Hermit | Each empty point adds 2 per direct mill, down from 3. | 283.1 → 188.6 | 282.9 → 188.7 |
| The Unadorned | Each uninscribed activation earns 12, down from 15. | 251.5 → 201.4 | 97.5 → 78.6 |

Values are mean points above a matched no-relic run. I used the 32 opening seeds and greedy policy described below, granting one relic after dealing with keepsakes disabled. For the upgraded scenario, I gave every other stone in hand then bag an Emerald inscription and base 35. This isolates one upgrade pattern. Only one baseline opening reached Spectrum, which motivated rewarding the second color sooner.

I also replayed the 96 newcomer attempts below against the 150-relic version at 3fc0f99. Clears for Measures I through IX changed from **95, 82, 60, 35, 15, 8, 4, 2, 0** to **95, 82, 60, 32, 14, 8, 5, 2, 0**. The sample cannot establish a change in win rate.

## Original audit before these changes

I left the original 100 effects unchanged for this comparison. The strongest candidates for a follow-up playtest are these.

- **Sleight of Hand** changed one opening score in 32, averaging +7.5 points across all seeds. Spirit Lantern, another Rare that provides its own stone, averaged +128 across 14 changed openings. Try rewarding a mill on either end of a swap or refunding the first non-scoring swap. Measure how often players actually have a legal scoring swap before raising the payout.
- **Chromatic Bridge** averaged +17.6 against Amplifier’s +19.4. Both changed 18 scores. Test a two-color build with repeated resonance before buffing it. A small guaranteed bonus on the second color could help it get started.
- **Threefold Pact** changed one score, averaging +0.5. Its payoff arrives after Spectrum. Count how many actions remain at the first Spectrum and test a one-action refund if players rarely get to use the mastery.
- **Hall of Mirrors** and **Dee's Black Mirror** each averaged +0.8, including the Mirror granted on arrival. Compare them with a developed bag of inscribed and high-value stones before changing their prices. The opening bag gives them little to copy.
- **The Delphic Tripod** changed 25 scores and averaged +136.1. Keep its previous buff. Watch **The Hermit** (+283.1) and **The Unadorned** (+251.5). These Commons benefit from the opening collection. Measure when their value falls away as players buy upgrades.

A zero can mean the benefit comes later or pays in money. For example, The Miser needs a Workshop visit and The Survivor needs a successful last action. Negative scores for Fool’s Gold and The Chromatic Funeral warrant a check of the bot’s discard choices. Neither directly subtracts points. The test cannot rank economy, survival or long-term growth from first-Measure points alone.

## Full attempts

Using the balance lab’s newcomer policy (one-action lookahead and naive purchases), I replayed seeds 7001–7096 on the previous and expanded pools. Counts are cumulative clears out of 96 starting attempts.

| Pool | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 96 | 87 | 62 | 28 | 15 | 6 | 4 | 0 | 0 |
| 150 | 95 | 82 | 60 | 35 | 15 | 8 | 4 | 2 | 0 |

The new pool lost five clears at II and gained seven at IV. Both reached V 15 times. Too few attempts reached the last Measures to estimate the effect on wins. The seed fixes the starting conditions, but new offers and keepsakes can change the entire path.

## Opening results for all 100 existing relics

On commit 4aaa196, I forced each relic separately before the first deal, including Workshop-only relics. I compared the greedy player’s score with the no-relic score for each of seeds 1–32 on Classic with the Astrolabe and challenges disabled. The target was raised to 100 million to spend the action budget. Changed counts paired scores that differed in either direction. Mean includes unchanged seeds. Last Rites is excluded from scoring because the artificial loss forced a replay.

| Relic | Rarity | Changed / 32 | Mean point difference |
| --- | --- | ---: | ---: |
| Aftershock | Rare | 18 | 48.5 |
| Alchemist's Eye | Common | 0 | 0.0 |
| Amplifier | Rare | 18 | 19.4 |
| Ancient Foundation | Uncommon | 32 | 240.0 |
| Architect's Seal | Uncommon | 32 | 98.1 |
| Ashes to Ashes | Uncommon | 0 | 0.0 |
| Blue Moon | Uncommon | 3 | 4.8 |
| Brotherhood | Uncommon | 0 | 0.0 |
| Chromatic Bridge | Rare | 18 | 17.6 |
| Communion | Uncommon | 0 | 0.0 |
| Compound Interest | Uncommon | 0 | 0.0 |
| Crimson Harvest | Common | 14 | 4.3 |
| Crown of Rings | Rare | 0 | 0.0 |
| Crownless Fortune | Rare | 32 | 127.9 |
| Emerald Ledger | Common | 0 | 0.0 |
| Empty Throne | Rare | 31 | 155.0 |
| Event Horizon | Rare | 16 | 25.8 |
| First Principles | Common | 32 | 58.8 |
| Fool’s Gold | Common | 21 | -41.9 |
| Gilded Lineage | Uncommon | 1 | -0.3 |
| Glass House | Rare | 32 | 124.1 |
| Hall of Mirrors | Rare | 4 | 0.8 |
| The Monochord | Rare | 18 | 48.6 |
| Haunted Ground | Rare | 12 | 34.5 |
| Hourglass | Rare | 32 | 69.4 |
| Isolation | Uncommon | 32 | 179.2 |
| King’s Decree | Rare | 6 | 38.9 |
| Last Rites | Legendary | N/A | N/A |
| Dee's Black Mirror | Uncommon | 4 | 0.8 |
| Master Mason | Common | 32 | 157.5 |
| Merchant's Coin | Common | 0 | 0.0 |
| Monochrome | Uncommon | 32 | 134.6 |
| Opening Move | Common | 32 | 100.6 |
| Ouroboric Echo | Rare | 15 | 18.5 |
| Ouroboros | Uncommon | 32 | 92.0 |
| Perpetuity | Legendary | 18 | 36.3 |
| Redoubled | Rare | 20 | 35.2 |
| Royal Blood | Uncommon | 17 | 8.4 |
| Second Life | Uncommon | 18 | 32.3 |
| Secret Passage | Uncommon | 18 | 106.1 |
| Shopkeeper’s Favor | Common | 0 | 0.0 |
| Sleight of Hand | Rare | 1 | 7.5 |
| The Enneagram | Rare | 0 | 0.0 |
| Spirit Lantern | Rare | 14 | 128.0 |
| Sympathetic Cut | Common | 0 | 0.0 |
| The Accompanist | Rare | 30 | 93.6 |
| The Apprentice | Common | 32 | 10.8 |
| The Bargain | Rare | 0 | 0.0 |
| The Butcher | Uncommon | 0 | 0.0 |
| The Changeling | Uncommon | 1 | 7.0 |
| The Chisel | Uncommon | 0 | 0.0 |
| The Chromatic Funeral | Rare | 32 | -25.7 |
| The Collector | Uncommon | 32 | 164.8 |
| The Collector's Eye | Uncommon | 0 | 0.0 |
| The Colorless Crown | Rare | 29 | 264.4 |
| The Common Man | Common | 23 | 44.5 |
| The Curator | Uncommon | 0 | 0.0 |
| The Dividend | Rare | 0 | 0.0 |
| The Ferryman | Rare | 26 | 56.6 |
| The Furnace | Uncommon | 18 | 12.9 |
| The Grand Design | Rare | 32 | 220.0 |
| The Hermit | Common | 32 | 283.1 |
| The Historian | Uncommon | 32 | 27.0 |
| The Hoarder | Uncommon | 32 | 189.0 |
| The Inheritance | Rare | 0 | 0.0 |
| The Inkwell | Common | 0 | 0.0 |
| The Junction | Uncommon | 18 | 80.3 |
| The Kaleidoscope | Rare | 31 | 47.1 |
| The Keystone | Rare | 0 | 0.0 |
| The Lapidary | Uncommon | 0 | 0.0 |
| The Last Word | Legendary | 16 | 75.5 |
| The Limner's Brush | Rare | 0 | 0.0 |
| The Long Road | Rare | 18 | 35.6 |
| The Menagerie | Uncommon | 0 | 0.0 |
| The Mint | Common | 0 | 0.0 |
| The Miser | Uncommon | 0 | 0.0 |
| The Ninth Bell | Rare | 27 | 233.6 |
| The Pawnbroker | Uncommon | 0 | 0.0 |
| The Pendulum | Uncommon | 32 | 141.1 |
| The Phoenix | Legendary | 0 | 0.0 |
| The Prodigy | Rare | 32 | 303.6 |
| The Ransom | Common | 0 | 0.0 |
| The Returning Note | Legendary | 18 | 36.9 |
| The Rosetta Stone | Rare | 32 | 61.7 |
| The Scavenger | Uncommon | 0 | 0.0 |
| The Second Draft | Uncommon | 21 | 104.5 |
| The Single Cut | Uncommon | 0 | 0.0 |
| The Survivor | Uncommon | 0 | 0.0 |
| The Delphic Tripod | Uncommon | 25 | 136.1 |
| The Unadorned | Common | 32 | 251.5 |
| The Understudy | Uncommon | 0 | 0.0 |
| The Undertaker | Uncommon | 0 | 0.0 |
| The Unplayed | Common | 22 | 65.0 |
| The Unremarkable | Common | 32 | 127.5 |
| The Wastebasket | Common | 32 | 4.5 |
| The Wild Court | Rare | 0 | 0.0 |
| Threefold Pact | Uncommon | 1 | 0.5 |
| Traveler | Common | 32 | 56.6 |
| Trinity | Legendary | 14 | 371.4 |
| Twin Crown | Rare | 1 | 30.0 |

## The 50 additions

| Relic | Rarity | Rule |
| --- | --- | --- |
| Bookends | Common | A direct mill gains 45 points when its two end stones have the same innate nature and its middle stone differs. |
| Crossroads | Common | Gain 15 points per four-way junction in a direct mill. |
| Outer Watch | Common | Direct mills entirely on the outer ring gain 50 points. |
| The Spindle | Common | A direct mill spanning three different rings gains 80 points. |
| Corner Shop | Common | Earn $1 for each corner occupied in a fresh direct mill on a ring. |
| Night Shift | Common | Direct mills gain 60 points with two or fewer actions left before playing. |
| First Light | Common | Earn $2 on your first scoring action each Measure. |
| Steady Hand | Common | Consecutive scoring placements give each direct mill 45 extra points. |
| The Courier | Common | Earn $1 per direct mill made by a slide. |
| Empty Sleeve | Common | A direct mill gains 50 points when no stone left in hand has its color. |
| Three Pockets | Common | Gain 40 points per direct mill while all three ordinary colors remain in hand. |
| Scarlet Seal | Common | A direct red mill gains 20 points for each blue stone left in hand. |
| Indigo Seal | Common | A direct blue mill gains 20 points for each green stone left in hand. |
| Jade Seal | Common | A direct green mill gains 20 points for each red stone left in hand. |
| Chalk | Common | Each unengraved point in a direct mill adds 8 points. |
| Mortar | Common | Each adjacent occupied point around the middle of a direct mill adds 10 points. |
| Low Tide | Common | Each direct mill gains 35 points while exactly one other mill stands. |
| Penny Pincher | Common | Direct mills gain 55 points when you hold $3 or less. |
| Foundling | Common | The first discard each Measure gives the replacement +12 permanent base value. |
| Scrap Metal | Common | Earn $2 when discarding an inscribed stone. |
| Tollbook | Common | Earn $2 when a scoring action wakes any Auspice. |
| Pocket Watch | Common | Begin each Measure with one extra action if you hold at most $5. |
| Tax Rebate | Common | Recover $2 on leaving a Workshop where you spent at least $6 on purchases. |
| Whetstone | Common | New Workshop stock stones arrive with +8 permanent base value. |
| The Satchel | Uncommon | Draw and hold one extra stone each Measure. |
| The Pilgrim | Uncommon | Each different line scored for the first time this Attempt permanently adds 6 points to future direct mills. |
| The Rainbow | Uncommon | The first Spectrum each Measure turns your lowest-value ordinary-colored stone prismatic permanently. |
| The Painter | Uncommon | Your first discard each Measure dyes its replacement to match the discarded ordinary color. Prismatic stones keep their color. |
| Borrowed Time | Uncommon | Odd Measures grant four extra actions. Even Measures cost two actions. |
| Springboard | Uncommon | Once per Measure jump over an occupied middle point to the other end of a line. |
| The Undertome | Uncommon | When culling a stone with a special nature, transfer its nature to a plain Stone if possible. |
| The Offering | Uncommon | Each Workshop cull grants three extra actions next Measure. |
| The Appraiser | Uncommon | An additional relic is offered on each future Workshop visit. |
| Backstage Pass | Uncommon | The first move completing a mill each Measure refunds one action. |
| Rain Check | Uncommon | Keep a Measure with three or more actions remaining to carry one extra action into the next. |
| Yardstick | Uncommon | Gain 10 points per level of the lowest direct formation mastery on every direct mill. |
| Bellows | Uncommon | Each spent Ember permanently adds 12 points to direct mills. Turn a plain Stone into an Ember on arrival. |
| Counterweight | Uncommon | Direct mills gain the difference between the highest and lowest base values in your collection, doubled. |
| Sundial | Uncommon | Each different point with an engraving in your collection adds 12 points to the first direct mill action each Measure. |
| Compass Needle | Uncommon | A direct mill that passes through the last slide destination gains 75 points on the following action. |
| The Vault | Uncommon | Every $15 held when a Measure is kept permanently adds 5 points to future direct mills. |
| Cardano's Dice | Rare | Every direct mill rolls ×3 one time in three, and ×1 otherwise, determined by the seed, action and line. The preview shows the roll. |
| The Mahatma Letters | Rare | Every third Measure you keep grants a random unowned Rare relic before the Workshop opens. |
| Revolving Door | Rare | Slide to any open point on the same ring once per Measure. |
| Crowley's Wager | Rare | The first direct mill action each Measure doubles all its mills if you have no money. It also grants $5. |
| The Architect | Rare | Direct mills on lines with three engraved points score ×4. Two engraved points give ×2. |
| Collector’s Cabinet | Legendary | Each purchased Common relic also grants a random unowned Common outside the current offers. |
| Timekeeper | Legendary | Each direct mill containing an Eternal permanently adds 25 points to future direct mills. Turn a plain Stone into an Eternal on arrival. |
| Colorblind | Legendary | At the start of each Measure, all stones of the least common ordinary color become wild for that Measure. |
| Devil’s Contract | Legendary | Direct mills score ×3 while your collection has at most nine stones. Each Workshop cull is free. |
