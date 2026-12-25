# The first hundred relics

The Workshop now draws from 21 Common, 38 Uncommon, 35 Rare and 6 Legendary relics. All 26 additions have individual medallions, lore, Codex entries and Workshop affinities. The default prices remain $5, $7, $10 and $15. There is no new equipment limit.

## Starting an Attempt

The seed determines the keepsake. It rolls rarity first, with a 65% chance of Uncommon, 30% Rare and 5% Legendary, then chooses uniformly within that tier. Sixteen relics that need a developed collection or a Workshop visit are reserved for the Workshop. See `buildOnly` in `src/game/game.ts` for the list. A seed from an earlier version may now give a different keepsake.

Relics that bring a nature transform the lowest-value eligible plain Stone, preserving its color and inscriptions. Ties go by stone ID. If no eligible Stone remains, the relic still works with matching stones acquired later.

## Eight returning relics

| Relic | New rule |
| --- | --- |
| The Delphic Tripod | Two disjoint standing mills double direct mills. Three quadruple them. |
| Gilded Lineage | Converts a plain Stone to Gold on arrival. |
| Redoubled | Converts a plain Stone to Ruby on arrival. |
| Second Life | Converts a plain Stone to Ember and returns the first two departing Embers per Measure. Sanctuary takes priority. |
| The Accompanist | The first helpful use of the instrument each Measure grants three actions. |
| Chromatic Bridge | Each different ordinary mill color adds 30 percentage points of resonance retention. |
| The Unplayed | Each stone of the mill's color left in hand adds 30 points before the draw. A Prismatic stone counts as any color. |
| The Keystone | A Bridge still scores ×4 and now increases Bridge mastery by one after it scores. |

## New relics

All permanent growth lasts for the current Attempt. The rack shows accumulated bonuses. The Hollow suppresses these bonuses for the Measure and preserves them for later.

### Growth and risk

| Relic | Rarity | Effect |
| --- | --- | --- |
| The Apprentice | Common | Each Simple Mill permanently adds 2 points to future direct mills. |
| The Historian | Uncommon | Each distinct direct formation scored per Measure permanently adds 8 points to future direct mills. |
| The Scavenger | Uncommon | Each discard permanently adds 3 points to direct mills. |
| The Miser | Uncommon | Leave the Workshop without a purchase to permanently add 20 points to direct mills. Restocks are allowed. |
| Last Rites | Legendary | Once per Attempt, replay a failed Measure with five extra actions. The Hollow silences this relic. |
| Glass House | Rare | Direct mills score ×3 until a non-scoring action, including a discard, follows your first mill this Measure. |
| The Survivor | Uncommon | Reach the target on your last action to permanently add 50 points to future direct mills. |
| Compound Interest | Uncommon | Every $10 earned after acquisition permanently adds 5 points to direct mills. Spending never reduces it. |

### Movement and innate stones

| Relic | Rarity | Effect |
| --- | --- | --- |
| The Understudy | Uncommon | Your first Trickster swap each Measure refunds an action. On arrival, turn a plain Stone into a Trickster. |
| Haunted Ground | Rare | Phantom ghosts last three more actions after the slide instead of one. Turn a plain Stone into a Phantom on arrival. |
| The Furnace | Uncommon | When an Ember burns out, split its base value as permanent growth between its two companions in the first mill it scored. Turn a plain Stone into an Ember on arrival. |
| Royal Blood | Uncommon | When an innate Ruby grows from its ability, another Ruby gains half that growth, rounded down. Turn up to two plain Stones into Rubies on arrival. |
| King’s Decree | Rare | A Crown also doubles its mill if another completed mill stands beside it. Turn a plain Stone into a Crown on arrival. |
| Dee's Black Mirror | Uncommon | A Mirror uses the higher of its base value and that of the stone it copies. Turn a plain Stone into a Mirror on arrival. |
| The Common Man | Common | Begin each Measure with one extra action per five innate plain Stones in your collection. |
| The Ferryman | Rare | Once per Measure, move to any open, nonadjacent point. A normal glide does not spend the crossing. Color rules still apply. |
| Secret Passage | Uncommon | You may slide between opposite points on the same ring. Color and binding rules still apply. |
| Fool’s Gold | Common | Earn $3 when discarding a Gold stone. Turn a plain Stone into Gold on arrival. |

### Color

| Relic | Rarity | Effect |
| --- | --- | --- |
| Crimson Harvest | Common | The first direct red mill each Measure gives its stones +3 permanent base value. |
| Blue Moon | Uncommon | Every third direct blue mill in a Measure grants an action. |
| Emerald Ledger | Common | Earn $2 for each of the first two direct green mills each Measure. |

### Culling and the Workshop

| Relic | Rarity | Effect |
| --- | --- | --- |
| Ashes to Ashes | Uncommon | Each stone culled in the Workshop permanently adds 15 points to direct mills. |
| The Butcher | Uncommon | Culling a stone shares its entire base value as permanent growth among the remaining stones, in bag order. |
| Shopkeeper’s Favor | Common | One extra free restock each Workshop visit, including this one. It does not raise the next price. |
| Event Horizon | Rare | When you cull a stone, one Void absorbs its base value permanently. Turn a plain Stone into a Void on arrival. |
| The Ransom | Common | Receive $7 after culling a stone in the Workshop. |

## Balance check

The same scripted newcomer played seeds 7001–7096 on the Classic board with the Astrolabe, once at commit `4940505` and once with this update. Each run used the default balance, greedy play and the standard newcomer shopping policy. Values show the number of Attempts that cleared each Measure.

| Version | I | II | III | IV | V | VI | VII | VIII | IX |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 74 relics | 96 | 81 | 55 | 36 | 20 | 6 | 0 | 0 | 0 |
| 100 relics | 96 | 87 | 62 | 28 | 15 | 6 | 4 | 0 | 0 |

The new pool and starting odds changed together. The sample cannot isolate individual relic strength or predict a human win rate. The dip at Measure IV warrants more playtesting with players who plan purchases and movement. Targets are unchanged.
