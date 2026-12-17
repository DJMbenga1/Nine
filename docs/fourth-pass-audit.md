# Ninefold fourth audit

This pass starts at `7e19993`. It checks how features interact when a stone changes color, several stones move at once, or a player has several copies of a cut.

## Wild stones and Color Locks

- With The Veil of Isis set to blue, move a blue stone onto a green lock using Llull’s Wheels, The Procession or the Smaragdine Tablet. The lock now accepts the wild stone. Previously the check removed the arriving stone from the temporary board before identifying which stones were wild.
- Place a red stone on the Doppelgänger and copy a blue stone. The new face qualifies for the Veil. When it slides away, the original red color applies again. Reversing the colors also matters. A blue stone that copies a green face between two red stones previously scored a red mill using its old hand color.
- The Living Board checks entry against the next Measure’s Veil, including changes to the collection made in the Workshop. Its choice and the reserved hand forecast now agree with the deal.

The Veil follows the stone’s current face, consistent with the existing scorer. The Prism and the Limner’s Brush grant wildness to individual stones. Their grants still follow identity.

## Copies and choices

- Complete a Double with Royal on the first mill and Gilded on the second. The Self-Cutting Burin previously stopped at the first eligible mill. Both now offer their legal copies. Source and destination must belong to the same mill. Choosing once closes the offer and consumes one use. A saved single-mill offer remains valid.
- Identical Self-Cutting Burin copies now appear once per destination. The Wandering Sigil keeps separate source points because it removes a cut from the selected point. The Copper Alembic shows each transferable inscription once. All three preserve the underlying stack rules.

## Checks

| Check | Result |
| --- | --- |
| `npx vitest run --maxWorkers=4` | 1,717 tests passed across 139 files. Nine new regressions failed on the earlier code and passed with the fixes. |
| `npm run build` and `node --test desktop/check.test.cjs` | Passed. Vite still flags bundles over 500 kB after minification. |
| `npx vite-node scripts/check-interactions.ts` | 20,890 scoring cases and 2,550 stacked slides passed. |
| `npx vite-node scripts/check-sequences.ts` | 240 seeds across all 36 board and instrument pairings. Checked 9,159 actions, 32 Pyre offerings, 280 investments and 2,991 Workshop purchases. |
| `node scripts/check-offerings.cjs` | Passed on Engraved and Painted in Chromium. Each restored four Burin choices after a reload. Selecting one from the second mill copied a single Gilded engraving and closed the offer. The Pyre and Malachite keyboard checks passed too. |
| `python3 scripts/check-interruptions.py` and `node scripts/check-placements.cjs` | Passed in Chromium, including canceled drags, Workshop tooltips and keyboard placement. |

The checks sample combinations and use controlled board setups. They do not cover every possible stack or action order. Browser testing was limited to Chromium, and no packaged desktop playthrough was run.
