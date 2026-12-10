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

A new run opens a cabinet. Choose one of six dials (the classic board, or one with diagonals, a centre point, a fourth ring, only two rings, or two cracked grooves) and one of six instruments to bolt to the case. The instrument keeps one rule for the whole run and does not take a relic slot. Then the bag of 15 stones is tipped out so you can see it. Every stone has a colour and an innate type (Stone, Gold, Ruby, Ember, Mirror, Crown, Void, Eternal), and the rarer types wear fancier bezels. The colours are not always five of each.

Each round shuffles the bag, draws four stones, and gives 14 actions (17 with the Hourglass). Drag a stone onto an empty point, or drag one along a line. A click does the same thing. Three stones of the same color on a straight line score a mill. Stones stay on the board. Break a mill and reform it to score that line again. One action can complete two mills.

A run starts with $6. Reach the target before the actions run out. Mills are not all the same: a simple mill, a double mill, a linked mill, a restoration, a spectrum of all three colors, and a perfect ring of one square each score differently. A mill that has not scored yet can send part of its score along mills that share a stone: resonance. When a round is kept, the camera pans up to the trader who lives above the instrument. His counter is laid out in six labelled trays, each saying where its wares go: Stones (join your bag), Inscriptions (cut into a stone), Workshop (one job on a stone: carve, cull, dye, replicate or polish), Relics (kept on your case), Engravings (cut into a point) and Studies (one a visit, raising a formation's mastery). A price tag that cannot be paid says how much you are short. A stone can carry more than one inscription. Engravings stay on the board for the run and help whichever stone stands there. Relics stack, and a relic you already own is not offered again. Nine cleared rounds win the table. Victory can continue into an endless table, where each new target is about one and a half times the last.

## Art direction

The look is a hand-made art deco calculating instrument: nine inks, painted textures instead of gradients, hard printed shadows, and seeded wobbly geometry so every line looks drawn. The board is the dial; everything else is a fitting on its case. The trader's den sits one storey up. The formation ledger is a squared notebook.

The art bible at `/bible.html` (run `npm run dev` and open http://localhost:5173/bible.html) shows the principles, the palette, the type, every stone type and rarity, every sigil, relic and workshop job, the six dials and six instruments, the trader, the notebook and the strain tiers. Its figures are drawn live by `src/art`, so it always matches the game.

As a build gets stronger, the instrument loses its composure through five tiers (Calm, Uneasy, Rattled, Alarmed, Beside itself): needles tremble and spin, rivets rattle, engravings glow, the music grows elaborate, letters come loose, and the trader's shelves shake. This is presentation only and does not change the rules. Add `?strain=0` to `?strain=4` to the address to force a tier.

## Crescendo

Mills that connect on consecutive actions build a crescendo. Every mill, every resonance hop and every formation scored adds one link. One action that scores nothing (a placement or slide that forms nothing, or a discard) lets the strings go slack and ends the chain. The chain is presentation only: it never changes a score.

Each link plucks a guitar string one step higher on a D major pentatonic ladder, from D3 up to D6. Longer chains add layers: a bass note under the second link, an octave harmonic from the third, a strummed chord from the fifth, a grace note from the eighth, and tremolo with a feedback swell from the twelfth. The strings are a Karplus–Strong synth, so they need no samples.

On the board the scored line vibrates like a string pinned at its three stones, a stamped ×N appears over the dial, and rings of sound spread across the instrument. From ×8 every other standing mill hums along. Named milestones at 3, 5, 8, 12, 16 and 21 ring out with a run up the neck. A brass bridge under the board keeps the live count, and the end certificate records the longest chain. To try it, set four stones of one color at both ends of two parallel lines and slide a fifth back and forth between their middles.

## Smoothness

The game is built to hold 60 frames a second. Ambient motion moves whole layers or fades them, and loops in ticked steps, so most of it is left to the GPU. The storey that is off camera pauses its animations. The effects redrawn on every frame, the vibrating strings and the rings of sound, are stroked on canvases rather than built from page elements. With reduced motion set in the operating system, the instrument holds still.

## Debug

Add `?debug=1` to the address, or press the backtick key. The panel can set the seed, grant money and relics, change a stone's type, set the target or the actions left, force a strain tier, restart the round, and play a demonstration crescendo. The same seed and the same choices always produce the same run.

## Layout

Rules live in `src/game` and do not touch the page. `src/main.ts` and `src/view.ts` are the cabinet, the table and the den. `src/art` draws everything (stones, sigils, the dials, the instruments, the den, the notebook, the textures). `src/strain.ts` measures how strained the instrument is; `src/trader.ts` holds the trader's lines; `src/crescendo.ts` holds the chain's milestones and pitch ladder; `src/audio.ts` is the music-box and plucked-string synth. Stone, relic, and target tables are in `src/game/defs.ts`.
