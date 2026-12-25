# Ninefold fifth audit

Starting from `3d92407`, this pass followed a discard from its forecast through scoring, the reckoning sheet, the Workshop and a saved Attempt.

## Scoring and permanent growth

- Set up a Sundial payout of 60 on the last action, with 60 still needed. Discarding reached the target but skipped The Survivor. Both a normal discard and Three Pockets now award +50 to later direct mills per active Survivor. Two copies earn +100 once, even when all three stones count separately for The Scavenger. The action snapshot now includes the Sundial points.
- The discard forecast now uses the same permanent gains as the result. With $9 toward the next Patient Purse payout, discarding a Gold stone for $3 through Fool’s Gold shows +10 with two Purses. Below the threshold it shows no gain.

The Survivor uses the same rule as a placement. The action must advance the Measure, begin with one action left and cross the target. Refunds do not change that starting count. An early payout or a Survivor already spent under The Closed Eye earns nothing.

## Receipts

- With two Pelicans, a stone worth 17 came back worth 68, but the reckoning showed 34 → 68. The game now records both values when the stone returns, so the receipt shows 17 → 68 and +51. Three copies show 17 → 136 and +119. The stone itself already had the correct value.
- The reckoning now distinguishes a returned stone from a replacement grown by The Inkwell. Bloodline identifies a stone already held by its hand slot. The forecast still conceals the replacement’s identity.

## Verification

| Check | Result |
| --- | --- |
| `npx vitest run --maxWorkers=4` | All 1,725 tests passed across 139 files. Seven of eight new cases failed on `3d92407`. The eighth guards against extra Survivor awards. |
| `npm run build` and `node --test desktop/check.test.cjs` | Passed. Vite still warns about bundles larger than 500 kB after minification. |
| `npx vite-node scripts/check-discards.ts` | Passed 6,936 cases. Each of 204 relics and 17 inscriptions was added to a fixed setup for a single discard and Three Pockets. Checked stone identities, receipt values, exact scores, permanent gains and input immutability. |
| `npx vite-node scripts/check-interactions.ts` | Passed 20,890 scoring cases and 2,550 stacked slides across six boards. |
| `npx vite-node scripts/check-sequences.ts` | Passed 240 seeds across all 36 board and instrument pairings, covering 9,159 actions, 32 Pyre offerings, 280 investments and 2,991 Workshop purchases. |
| `node scripts/check-offerings.cjs` | In Engraved and Painted, the keyboard discard reached the Workshop with +100 from The Survivor and exactly one copy each of the 68-base return and 15-base replacement. Both editions kept those values after reload. The Burin, Pyre and Malachite checks also passed. |
| `python3 scripts/check-interruptions.py` and `node scripts/check-placements.cjs` | Passed in Chromium, including drag cancellation, Workshop tooltips, keyboard placement and drops. |

The first suite run overlapped the build and browser checks. One playthrough hit its five-second timeout. It passed in 1.98 seconds during the separate rerun with the same timeout.

The sweeps use controlled setups. A relic can be present without triggering, and other combinations and action orders remain possible. Browser checks used Chromium. The desktop check did not include a packaged playthrough.
