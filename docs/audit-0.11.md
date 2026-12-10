# Ninefold 0.11 — audit of the 0.10 build

Checkpoint A. Everything under **Observed** was seen in the running game (Chromium, 1440×900, seeded Attempts driven through the debug panel) or read in the source, and is cited. **Recommendations** are what that suggests; what was actually done is in the 0.11 report at the end of this file. Reference screenshots of the 0.10 build are in `docs/screens/0.10/`; the same script captures `docs/screens/0.11/`.

## What already works and is kept

- The study (title), the Workshop and the Shopkeeper, the six labelled trays, the camera climb between table and Workshop, the case and its gauges, the Measure disc, the pegboard and the purse are coherent and finished. No console errors on any screen.
- Stones: body shape by color, ivory nature inlay, rarity bezel and gold hallmarks read well at hand size (`src/art/stones.ts`).
- The 29 Omen signs are individually drawn (`src/art/omens.ts`); the Omen page states the rule plainly with the observation apart; Afflictions are drawn in ash on top of the board.
- Strain, Crescendo and the Karplus–Strong strings (`src/audio.ts`) are distinctive and already cached and canvas-drawn.
- Determinism: cosmetic choices use `Math.random`; the scorer is pure (`evaluateTransition`).

## Observed problems

### Scoring presentation (`src/main.ts` `resolve`)

1. **The counter jumps at the end of some actions.** `resolve` adds `mill.total`, `instrument.bonus`, `award.points`, `aftershock`, achievements and `openingMove` to the rolling counter, then sets `shownScore = game.score` when the sequence ends. Not animated, though they are in `score.exact`:
   - The Long Road's extra points (`award.road`) on every resonance award.
   - `score.bonuses`: The Ninth Bell and The Returning Note.
2. **Permanent growth that is applied but never shown:** Amber, Jasper and Crucible (`score.aftermath.amber/jasper/crucible`, applied in `applyScore`) and the Threefold Pact's mastery level (`aftermath.pact`).
3. **Destruction outcomes not shown:** Sanctuary (`score.spared`) and Second Life (`score.returned`) do nothing on screen; only `removed` floats "Spent".
4. **Extra actions:** the Automaton's refund is shown; The Accompanist's action is granted (`commit`, game.ts) with no feedback.
5. **Relics flash all at once** at the start of the sequence (`session.flash = score.relics`), not when each contributes.
6. **Growth and points share a vocabulary:** "Growth +5" floats in the same rising treatment as points; a permanent +50 and an earned +50 are hard to tell apart.
7. **Counter arithmetic is in JavaScript numbers** (`cursor += mill.total`), and `view.roll` writes `String(shown)` without the abbreviation `updatePlay` uses, so large totals overflow the odometer while rolling and lose precision past 2^53.
8. **Fixed waits:** `animateScore` always takes 280 ms, and `wait(700)`/`wait(620)` at the end of a Measure ignore tempo. Tempo is two settings (Measured, Brisk) only, and nothing can hurry a sequence already running.
9. **No way to see how a score was reached** apart from the floats as they pass.
10. **Very long sequences:** every retrigger part gets its own float and an 80 ms beat; every resonance hop plucks and pauses. A Last Word Eternal mill floats a dozen labels over three stones.

### Readability

11. **Relic rack hides relics.** `.medals` has a fixed height with `overflow-y: auto; scrollbar-width: none` (style.css). With 30 relics the lower rows are cut off behind the Ledger keys with no visible scrollbar (`docs/screens/0.10/17-play-30-relics.jpg`).
12. **42 of 60 relics share one procedural design** (`mintedRelic` in `src/art/sigils.ts`): a circle with 3–7 spokes and a dot. In the closing record (`18-defeat.jpg`) the third row is ten near-identical wheels. Their flavor text is one repeated sentence ("…appears in a later hand…", `src/lore.ts`).
13. **Relic rarity is invisible:** every medallion has the same rim; neither tags nor tooltips name the rarity.
14. **Stones with more than four inscriptions** silently draw only four (`cuts.slice(0, 4)` twice in `stoneSvg`).
15. **The hand does not show base value.** A grown stone looks the same as a fresh one apart from small notches.
16. **"×N" on the Crescendo bridge** (`bridgeMarkup`, the callout and the closing record "Longest crescendo ×0") reads as a score multiplier, though the Crescendo never changes a score.
17. **Large numbers:** the record prints `runScore` and `highest` raw; floats print raw amounts; the forecast prints `points` (capped at 2^53) not `exact`.
18. **Tooltips are pointer-only.** Keyboard focus and touch never show them; relic medallions are not focusable.
19. **Silenced natures and inscriptions look active.** Under The Black Sun, The Pale Stone or The Erasure the stone art is unchanged; only the tooltip explains.

### Atmosphere and style

20. **The Inexplicable tier's crack crosses the board** (`crackArt`, `.table[data-strain="4"] .crack`): drawn in lacquer over the top-right corner point and its grooves, the same way a Fracture Affliction is drawn (`.aff.fracture .crack`). STYLE.md forbids cosmetic cracks crossing a groove.
21. **Reduced motion:** CSS stills animations, but floats lose their centring transform (they sit off by half their width) and the score still rolls in JavaScript.
22. **Shopkeeper:** "You haven't quite enough." and "A little more, I'm afraid." comment on the purse, which STYLE.md rules out.
23. **The music box scale has a raised fourth (G♯)** against strings that strum D, A, Bm and G chords; the G♯ tine lands on the G chord.
24. **Music:** `public/music/` does not exist. No instrument track has been supplied; Settings says so.
25. **Every `noise()` call allocates a fresh buffer**, and nothing limits how many plucks a long sequence stacks.

### Reference

26. **Codex text:** "return a stone from your hand to the bag and draw another" — a discarded stone is set aside for the Measure (`discardStone`), not returned to the bag.
27. **The Codex has no search** and nine long pages.
28. **Defeat does not say why** the Attempt ended (actions spent, or no legal action), only the last score.
29. **Preparation:** comparing instruments means selecting each one; the slots carry only a name.

## Recommendations (in priority order)

1. Derive one ordered list of presentation beats from the resolved `ActionScore` and play it; prove by test that the beats add up to `score.exact` for any action.
2. Measured / Brisk / Immediate tempo, an exact BigInt counter scaled by tempo, a hurry that resolves the rest at once, and consolidation of repeated retriggers.
3. A last-reckoning sheet that lists the whole calculation.
4. Individually drawn motifs for the 42 relics, rarity rims, and one plain flavor line each.
5. A rack that shrinks medallions to keep every relic visible, and a cabinet that lists them all.
6. Overflow mark for inscriptions, base value on hand stones, muted art for silenced abilities.
7. Keep the crack on the frame, off the board.
8. Keyboard and touch inspection, Codex search, a defeat that names its cause, a fuller record.
