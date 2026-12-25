# Ninefold third audit

The first two passes landed on main in `cdd0e34`. This pass includes the subsequent Omen dial update from `e2ddbc7`. It focuses on choices that recompute a move, movement permissions under Dormancy and repeated keyboard input across dialogs. Saves keep their existing format.

## Reproductions and fixes

| Interaction | How to reproduce | Expected result after the fix |
| --- | --- | --- |
| The Circlet and Pyre | Place a stone to complete a red mill with a Pyre while a second red mill stands. Compare two offerings with a matching red draw available. | Each choice starts from the same hand and bag after the placement refill. The offered stone goes to ashes, its slot refills normally if eligible and the Circlet draws once. Previously the first result's bonus draw could replace the refill and trigger a second bonus draw. |
| Pyres on multiple points | Complete a 30-point red mill carrying one Pyre on one point and two on another. Offer one red stone. | All three active engravings apply. The dialog shows ×27 and the mill scores 810. It previously stopped at the first point and scored 90. The cost remains one offering per chosen mill, including separate choices on a Double. A dormant point contributes no multiplier. |
| Dormancy and stone abilities | Start a move with a Trickster, Phantom or Void on a dormant point. | An ordinary slide remains legal. Dormancy suppresses swaps, ghost creation and innate gliding at the departure point. The Wanderer's Staff can still supply its own glide. A Phantom that moves off the point regains its ability on its next move. |
| Dormancy and Wormholes | Put either end under Dormancy and inspect both directions, then remove Dormancy with the Black Key. | The tunnel and its dotted link are inactive while either endpoint sleeps. Unlocking it restores the route. |
| Holding Enter | Hold Enter while placing a stone that opens a Pyre choice. Repeat when selecting the offering on a mill containing Malachite. | Each dialog waits for a fresh choice. Key repeats could previously activate the newly focused button. The browser test checks one action spent, one offering in ashes and one paid investment. |

## Verification

- The production build and TypeScript checks passed. Vite still reports several minified chunks over 500 kB.
- In Chromium, `scripts/check-offerings.cjs` passed on both `painted.html` and `engraved.html`. The placement and interruption checks also passed, including canceled drags, keyboard selection, Workshop tooltips and saving during scoring.
- `npx vitest run --maxWorkers=4` passed 1,708 tests in 139 files including six new regressions in this pass. `node --test desktop/check.test.cjs` passed.
- `npx vite-node scripts/check-interactions.ts` passed 20,890 scoring fixtures and 2,550 stacked slides. Coverage includes 204 relics, 13 natures, 17 inscriptions, 25 engravings and six boards.
- `npx vite-node scripts/check-sequences.ts` ran 240 seeds across 36 board and instrument pairings. It checked 9,159 actions, 32 Pyre choices, 280 investments and 2,991 Workshop purchases, including save and reload comparisons.
- `NINEFOLD_ACTIONS=12 node scripts/check-playback.cjs` reached the same recorded state for seed 21 in all six modes. No action doubled, counter differed or browser error appeared.

Browser checks use the Vite development server and Playwright. Set `NINEFOLD_URL` to the page under test and `CHROMIUM_PATH` to a system Chromium executable for the Node scripts if needed. These checks sample combinations and use synthetic boards to isolate rare cases. They do not establish game balance or cover other browsers and packaged desktop play.
