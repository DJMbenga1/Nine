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

Each round shuffles the bag, draws four stones, and gives 14 actions (17 with the Hourglass). Drag a stone onto an empty point, or drag one along a line. A click does the same thing. Three stones of the same color on a straight line score a mill. Stones stay on the board. Break a mill and reform it to score that line again. One action can complete two mills.

A run starts with $6. Reach the target before the actions run out. Mills are not all the same: a simple mill, a double mill, a linked mill, a restoration, a spectrum of all three colors, and a perfect ring of one square each score differently. When a round is kept, the camera pans up to the trader who lives above the instrument. His counter sells stone inscriptions, relics you do not own, engravings cut into individual points, and one study that raises a formation's mastery. A stone can carry more than one inscription. Engravings stay on the board for the run and help whichever stone stands there. Relics stack, and a relic you already own is not offered again. Nine cleared rounds win the table. Victory can continue into an endless table, where each new target is about one and a half times the last.

## Art direction

The look is a hand-made art deco calculating instrument: nine inks, painted textures instead of gradients, hard printed shadows, and seeded wobbly geometry so every line looks drawn. The board is the dial; everything else is a fitting on its case. The trader's den sits one storey up. The formation ledger is a squared notebook.

The art bible at `/bible.html` (run `npm run dev` and open http://localhost:5173/bible.html) shows the principles, the palette, the type, every stone, sigil and relic, the trader, the notebook and the strain tiers. Its figures are drawn live by `src/art`, so it always matches the game.

As a build gets stronger, the instrument loses its composure through five tiers (Calm, Uneasy, Rattled, Alarmed, Beside itself): needles tremble and spin, rivets rattle, engravings glow, the music grows elaborate, letters come loose, and the trader's shelves shake. This is presentation only and does not change the rules. Add `?strain=0` to `?strain=4` to the address to force a tier.

## Debug

Add `?debug=1` to the address, or press the backtick key. The panel can set the seed, grant money and relics, change a stone's type, set the target or the actions left, force a strain tier, and restart the round. The same seed and the same choices always produce the same run.

## Layout

Rules live in `src/game` and do not touch the page. `src/main.ts` and `src/view.ts` are the table and the den. `src/art` draws everything (stones, sigils, the dial, the den, the notebook, the textures). `src/strain.ts` measures how strained the instrument is; `src/trader.ts` holds the trader's lines; `src/audio.ts` is the music-box synth. Stone, relic, and target tables are in `src/game/defs.ts`.
