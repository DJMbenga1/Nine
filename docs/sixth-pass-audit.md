# Ninefold sixth audit

This pass covers extra scoring from The Returning Note, The Three Principles and The Opposition, plus the reckoning sheet after Continue. The final checks include the Pearl, restock and target changes from `fba9092`.

## Unstable on a replay

The Returning Note paid the Unstable multiplier and left the stone intact. The inscription says the stone shatters after scoring. The replay now schedules the same removal as a directly scored stone. All scores resolve before removal, with one shatter per stone even when several copies trigger.

In the regression case, the mill at 2–3–4 resonates into 0–1–2. The base-40 stone at 0 has two Unstable inscriptions and stands on Crucible. Two Returning Notes each add 9,800 points (40 × 7 × 7 × 5). The stone gains 16 base from its two extra scorings, then shatters along with its neighbors at 1 and 7. It returns at 56 base next Measure. The test verifies that each stone returns exactly once.

Separate tests cover Hall of Mirrors borrowing the inscription, Sanctuary protecting stones, The Unread Marks silencing the inscription and The Extinguished suppressing the replay.

## New lines and repeated rewards

- Sapphire and Discovery now check whether this line already scored during the action. The Three Principles can replay the mill that just completed Spectrum. Each copy previously awarded the new-line bonuses again.
- A mill carried by The Living Board can stand before it scores. The first Opposition replay can still earn Sapphire, and a second replay receives the normal stone value.
- The Orchard pays for direct green mills. Replaying a green line no longer pays it again. Gold and Coffer continue paying for individual scorings.

With two Discoveries and two Three Principles, the test earns $4 once for the new line and $3, $1 and $1 from Gold. The previous $17 total also triggered The Patient Purse. The corrected total is $9.

## Save and Continue

Continue previously restored the board and best score but lost the latest reckoning. New saves keep the latest receipt, including zero-point discard effects. When that receipt is also the high score, the save stores one copy. Older saves still load. A stale or damaged receipt is discarded independently of the run, and a save that exceeds storage capacity retries without the extra receipt.

## Checks

| Check | Result |
| --- | --- |
| Regression comparison against `fba9092` | Ten of the eleven new tests failed on the prior code. The remaining test guards suppression. |
| `npx vitest run --maxWorkers=3` | All 1,737 tests passed across 140 files. |
| `npm run build` and `node --test desktop/check.test.cjs` | Passed. Vite still warns about bundles over 500 kB after minification. |
| `npx vite-node scripts/check-interactions.ts` | Passed 20,890 scoring cases and 2,550 stacked slides across six boards. |
| `npx vite-node scripts/check-discards.ts` | Passed 6,936 cases across 204 relics and 17 inscriptions. |
| `npx vite-node scripts/check-sequences.ts` | Passed 240 seeds across 36 board and instrument pairings, including 9,159 actions, 32 Pyre offerings, 280 investments and 2,991 Workshop purchases. |
| `node scripts/check-replays.cjs` | Chromium restored the board, purse, ashes and latest reckoning in both Engraved and Painted. The cases cover a new high score and a smaller score. |
| `node scripts/check-offerings.cjs` | Both editions passed the keyboard, Pyre, Malachite, Burin and final Sundial discard checks. |

These checks use controlled setups and seeded play. They do not cover every possible stack, a packaged desktop playthrough or browsers other than Chromium.
