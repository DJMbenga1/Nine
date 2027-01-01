# Seed audit, 26 December 2026

Does one seed always play the same and offer the same things in its Workshops? It did only if every choice was the same too. Now it does whatever you play, buy or restock.

## What was wrong

Every deal, Workshop, restock, Phoenix, Prism grant and free relic drew in turn from one stream of random numbers. Anything that used one number more or fewer moved everything after it.

Share of 300 seeds that matched a plain playthrough, before the fix:

| One difference in Measure I | Hand II | Workshop II | Workshop III |
| --- | ---: | ---: | ---: |
| None | 100% | 100% | 100% |
| Two stones placed | 0% | 100% | 100% |
| One restock | 0% | 0% | 0% |
| A stone bought | 0% | 0% | 0% |
| The relic bought | 99% | 96% | 96% |

Two smaller faults:

- **Weights moved the draw.** Owning a relic, or having fewer things unlocked, shifted the list being drawn from, so an unrelated ware could change.
- **Retrying a seed could change the Ninth.** The retry in the Shopkeeper's book used the Omen invited now, not the one the Attempt was dealt with.

## What changed

- **Streams of their own** (`branch`, `src/game/rng.ts`). Each Workshop, restock, bay, deal, Phoenix, Prism grant and free relic draws from the seed, the Measure and which time it is. `GameState.rng` stays where the opening bag left it.
- **Passing over** (`drawOpen`). A ware that cannot be offered is skipped for the next of its kind and tier. The odds are the same as before.
- **Places in the deal** (`deal`). Each stone has its own place in a Measure's order, so a stone bought or culled leaves the others in order.
- **Retry** keeps the invited Omen.

## Result

Pairs of players made random moves and purchases on the same seed for up to nine Measures. This compares each bay of each Workshop, with the same board and device.

| | Bays compared | Identical |
| --- | ---: | ---: |
| Before | 10,532 | 23.2% |
| After | 29,888 | 99.3% |

With different boards and devices it is 99.2%. All 217 bays that differed on the same board and device, and all 233 on different ones, had one of the first two causes below. `tests/same-seed.test.ts` keeps it so.

## What still differs, by design

- **Wares you cannot use.** A relic already owned, a Breakthrough not earned, a Sanctuary with nothing to protect, or a ware not yet unlocked is passed over.
- **Copies are rarer.** A second copy of something owned has a lower chance (100, 75, 40, 25, 15).
- **Relics drawn in groups.** Since 28 December the newer relics have a share of the draw of their own (`drawRelic`), taken from the relics open to you. Owning a relic moves the shares a little. Very rarely a draw at the edge then lands in another group, and a relic you do not own changes. With everything unlocked this was 2 of 28,576 bays, comparing players who differed by one relic. With a new player's pool it was none of 28,800.
- **Omens at III, VI and IX** answer the way you play. The players above met a different Omen in about 23% of comparisons at III and VI.
- **A bought stone opens the next Measure in hand**, which pushes one other stone back into the bag.

## Seeds from before

Every seed keeps its opening bag and keepsake when everything is unlocked, but its hands and later Workshops are new. An Attempt already saved goes on from where it is. The First Lesson has a new seed, 1189122, and always shows The Blue Hour when its Mason's gift needs it. Routes in `docs/solver` belong to the revisions their reports name.
