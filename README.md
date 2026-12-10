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

Each round shuffles the bag, draws four stones, and gives 14 actions (17 with the Hourglass). Place a stone, move one along a line, or discard for a fresh draw. Three stones of the same color on a straight line score a mill. Stones stay on the board. Break a mill and reform it to score that line again. A mill finished by a move scores 10 extra points before multipliers. One action can complete two mills.

A run starts with $6. Reach the target before the actions run out. The workshop then offers two stone inscriptions, up to two relics you do not own, and one permanent mill cut. Relics stack for the whole run, and a relic you already own is not offered again. Nine cleared rounds win the table. Victory can continue into an endless table, where each new target is about one and a half times the last.

## Debug

Add `?debug=1` to the address, or press the backtick key. The panel can set the seed, grant money and relics, change a stone's type, set the target or the actions left, and restart the round. The same seed and the same choices always produce the same run.

## Layout

Rules live in `src/game` and do not touch the page. `src/main.ts` and `src/view.ts` are the table. Stone, relic, and target tables are in `src/game/defs.ts`.
