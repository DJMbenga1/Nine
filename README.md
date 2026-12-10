# Ninefold

A solitaire of mills. Draw stones, set them on a Nine Men's Morris board, and slide them along the lines to build, break, and reform scoring mills. Nine rounds. One purse. No opponent.

## Play locally

```bash
npm install
npm run dev
```

Open the address Vite prints (usually http://localhost:5173). The game is entirely in the browser: mouse only, no server and no account.

Other commands:

```bash
npm test          # board geometry, scoring, rounds, and seeded runs
npm run build     # typecheck and write dist/
npm run preview   # serve the production build
```

## How a run works

Each new run opens a bag of 15 ordinary stones. The colors are not always five of each. Each round shuffles that bag, draws four stones, and gives 14 actions (17 with the Hourglass). Drag a stone onto an empty point, or drag one along a line. A click does the same thing. Three stones of the same color on a straight line score a mill. Stones stay on the board. Break a mill and reform it to score that line again. One action can complete two mills.

A run starts with $6. Reach the target before the actions run out. Mills are not all the same: a simple mill, a double mill, a linked mill, a restoration, a spectrum of all three colors, and a perfect ring of one square each score differently. A new mill can send part of its score along mills that share a stone. The workshop sells stone inscriptions, one service that adds, removes, recolors, copies, or polishes a stone, relics you do not own, engravings cut into individual points, and one study that raises a formation's mastery. A stone can carry more than one inscription. Engravings stay on the board for the run and help whichever stone stands there. Relics stack, and a relic you already own is not offered again. Nine cleared rounds win the table. Victory can continue into an endless table, where each new target is about one and a half times the last.

## Debug

Add `?debug=1` to the address, or press the backtick key. The panel can set the seed, grant money and relics, change a stone's type, set the target or the actions left, and restart the round. The same seed and the same choices always produce the same run.

## Layout

Rules live in `src/game` and do not touch the page. `src/main.ts` and `src/view.ts` are the table. Stone, relic, and target tables are in `src/game/defs.ts`.
