# Ninefold second audit

The starting point was `9160b33`, the first interaction audit. This pass followed actions from previews and player choices through settlement, playback, saving, replay, Workshop purchases and the next deal. It also exercised the desktop storage and asset checks. The changes leave balance values and the save format in place.

## Reproduced problems

| Where to look | How to reproduce | Corrected behavior |
| --- | --- | --- |
| Three Pockets | Make two quiet actions, then discard all three colors with two Unwound Watches. | The confirmation shows a net gain of one action. It previously showed a cost of one. The forecast uses the snapshot after refunds and before any Last Rites restart. |
| Undertow | Discard on the last paid action with a legal free slide left. | The slip no longer says the Measure ends while the slide is available. |
| The Great Work | Earn a transmutation, then view the choices with only free slides remaining. | The preview and tray respect the same phase and action restrictions as the move. |
| Relic counters | Hold two copies of the Ninth Bell, Blue Moon, the Chromatic Testament or the Scraped Leaf. | The counters now show ×16, two actions, ×9, and ×4 or ×16 respectively. The Merchant King’s displayed product also uses exact integer arithmetic. |
| Last Rites | With Last Rites, decline a Whirlpool pull after the final slide. | The retry resets the current chain and receipt, restores the previous best receipt and reports the new opening allowance. In the regression case the log now says 16 actions instead of 11. A winning skip opens the Measure record. |
| Closing during scoring | Reload between the first scoring frame and the last Crescendo link. | The autosave includes the resolved chain, held status and personal best alongside the score. |
| Continue | Damage a saved relic, inscription, engraving, stone identity, Workshop or exact score. Separately damage a single saved score receipt. | The loader rejects invalid core data without rewriting the slot. It discards invalid optional receipts individually and keeps the playable run and other valid receipt. |

## Coverage and limits

The seeded sequence checker uses synthetic inventories and forced challenges to reach combinations that are rare in ordinary play. For each chosen move it checks the input state, score preview when available, receipt total, stone identities and standing lines. It runs the same action after saving and loading. It branches into optional costs when offered. At the Workshop it funds purchases, tries to buy sold wares again, restocks and compares the next deal before and after loading. The forced inventory, funds and early round endings make these checks unsuitable for drawing balance conclusions.

The regression suite samples combinations. It cannot establish that every possible stack, action order, damaged save or device works. Browser automation covers Chromium. The desktop checks cover storage and assets, with no packaged desktop playthrough.

## Verification

| Check | Result |
| --- | --- |
| `npx vitest run --maxWorkers=4` | 1,679 tests passed across 138 files, including seven new regression tests. |
| `npx vite-node scripts/check-interactions.ts` | 20,890 scoring fixtures and 2,550 stacked slides passed. The matrix draws from 204 relics, 13 natures, 17 inscriptions and 25 engravings. |
| `npx vite-node scripts/check-sequences.ts` | 240 seeded sequences covering all 36 board and instrument pairings. Checked 9,159 actions, 32 Pyre choices, 280 Malachite investments and 2,991 successful Workshop purchases. |
| `node sim/run.mjs discard --workers 2 --seeds 6 --no-beam --only pool` | 144 automated Attempts completed across six boards and six instruments, with and without discard relics in the Workshop pool. |
| `python3 scripts/check-interruptions.py` | Passed in Chromium, including reloading on the first scoring frame, declining the last Whirlpool pull with Last Rites, pointer cancellation and Workshop tooltips. |
| `NINEFOLD_ACTIONS=8 node scripts/check-playback.cjs` | Eight actions with seed 21 in each of six modes reached the same state in Measure II. No duplicate inputs, counter mismatches or browser errors. Used the system Chromium executable. |
| `node --test desktop/check.test.cjs` | Passed. |
| `npm run build` | Type checking and production bundling passed. Vite flagged existing chunks over 500 kB after minification. |

Run browser checks against the development server with Playwright and Chromium available. Set `NINEFOLD_URL` to the server address if needed.
