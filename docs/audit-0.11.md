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

---

# The 0.11 report

Checkpoints A–H are on `claude/focused-goodall-r3or4i`. This report keeps three things apart: what was changed, how it was checked, and what was not done. Recommendations for later come last. Screens of the 0.11 build are in `docs/screens/0.11/`: the same 01–22 walkthrough as `0.10/`, plus extra captures 30–46 of the new work. `errors.txt` there is empty: no console errors on any captured screen.

## How it was verified

- `npx tsc --noEmit -p .` is clean, and `npm run build` succeeds.
- `npx vitest run` gives 24 files and 259 tests, all passing. New tests:
  - The reckoning adds up to every action's exact total, across boards, instruments and heavy collections.
  - It is deterministic, and gathering a long run loses no points.
  - Relic art: 60 unique sigils, rarity rims, complete and unique flavor, and inscription overflow at 4 vs 6.
  - No Shopkeeper line mentions money.
  - A regression test for The Erasure with Trinity.
- Playwright scripts drove headless Chromium at 1440×900, 1280×720, 1366×768 and 1920×1080. They covered seeded Attempts, the debug panel, keyboard focus and emulated touch. Each claim below about the running game comes from those runs or from a screenshot I looked at.
- **No human playtesting was done.** Nobody played the game with hands and ears. Feel, pacing and the sound mix are untested by a person.

## What changed, by checkpoint

**A. Audit.** This file, with the 0.10 reference screens.

**B. Scoring presentation** (`src/reckoning.ts`, `src/main.ts`, `src/view.ts`)
- The beats of an action are derived from the resolved `ActionScore` and `ActionResult`, then played in order. The points beats add up to `score.exact`, and a test checks it, so the counter no longer jumps at the end. (Audit 1)
- Now shown on screen:
  - The Long Road, the Ninth Bell and the Returning Note.
  - Amber, Jasper, the Crucible and the Threefold Pact's mastery.
  - Sanctuary and Second Life.
  - The Accompanist's action.

  (Audit 1–4)
- Each relic lights when its own beat plays, not all at once. (Audit 5)
- Each reward kind has its own float: points, multipliers, pinned growth, coins, actions and mastery. (Audit 6)
- The odometer counts in exact BigInt and abbreviates as it rolls. Record, floats and forecast use `formatPoints`, with the full figure in the title. (Audit 7, 17)
- Tempo is Measured, Brisk or Immediate, and the end-of-Measure waits follow it. Space, Enter or a press on the table hurries an action already playing; in a test the remaining beats finished within 47 ms, with the counter equal to the exact score. The press that hurries does not also act. (Audit 8)
- A slip under the score opens the reckoning sheet for the last action, which lists the whole calculation. (Audit 9)
- A long run of activations is gathered to one touch per stone, and only the note worth reading floats. (Audit 10)
- The Crescendo reads "N notes" and says it is music only. (Audit 16)
- Reduced motion: the counter no longer rolls. (Audit 21)
- A bug found along the way: The Erasure with Trinity threw when a Prism-cut stone completed a line of three colors. Now fixed, with a test.

**C. Relics and stones** (`src/art/sigils.ts`, `src/art/stones.ts`, `src/lore.ts`, `src/view.ts`)
- 42 relics now have their own drawing in the shared sigil grammar, replacing the generated spoke wheels, and each has its own lore line. Second Life was redrawn after the contact sheet showed it too close to the two Ouroboros relics. (Audit 12)
- Rarity rims use the stones' bezel language:
  - common: plain brass;
  - uncommon: gilt beads;
  - rare: a milled edge with a jewel;
  - legendary: gilt with a sunburst.

  Tips, Workshop tags, the Codex and the bible all name the rarity. (Audit 13)
- The relic rack fills the flank's free height and packs closer as the count rises, in five densities. If even the densest cannot fit, a "more" key appears. The rack's name opens the case, which lists every relic with its rarity, rule, lore and whether it is in effect. (Audit 11)
- Stones with more than four inscriptions show three marks and "+N". Inspection still lists them all. (Audit 14)
- Hand stones carry a base-value tag. (Audit 15)
- Natures and inscriptions silenced by an Omen stay drawn, but greyed and unlit, on the board and in the hand. (Audit 19)
- The strain-4 crack moved onto the brass frame, off the grooves. (Audit 20)

**D/E. Preparation, Workshop, Shopkeeper, sound**
- Each instrument slot carries its rule in a few words. Pointing at or focusing a slot previews it on the card, marked as only being looked at, and leaving restores the choice. (Audit 29)
- After a purchase, a paper slip by the purse names the ware, its price or "free", and where it went.
- The three Shopkeeper lines about the purse were replaced, and a test keeps money out of everything he says. (Audit 22)
- Sound: noise bursts are rendered once per length and reused. Live voices are counted: musical voices stop at 32 and tactile sounds at 48. Notes are skipped rather than cut. (Audit 25)

**F/G. Reference, the closing record, accessibility**
- The Codex discard rule now matches the engine: a stone is set aside and returns to the bag when the Measure ends. (Audit 26)
- A find box searches every Codex page and shows a count. (Audit 27)
- A defeat says why it ended (the last action spent, or no legal move) and how near the Measure came. The record adds stones kept, inscriptions and engravings cut, and the most valuable stone once one has grown past its base. (Audit 28)
- Tips appear on keyboard focus and on touch: a long press, or a tap for things that only have words. Escape hides a tip first. Medallions are focusable. (Audit 18)
- Reduced motion keeps floats centred. (Audit 21)
- At window heights up to 820 px, the ornamental cog is hidden so the Ledger, Sound and Tempo keys stay on screen. Before this fix they were below the fold at 1280×720 and 1366×768.

**H. Integration**
- README covers 0.11, with a new "Scoring, as it is shown" section.
- STYLE.md gains "Relics" and "Scoring presentation" sections, and its Motion section covers the three tempos and hurry.
- The art bible no longer calls the board a dial.
- New 0.11 screenshots.

**Kept as it was, after checking:**
- The bag reveal already settles on any key or press and lays stones out by color and id, with no randomness, so it cannot touch the seed.
- The scorer (`evaluateTransition`) was not changed, except for the Erasure fix.
- Cosmetic randomness still uses `Math.random`.

## Not done, or only partly done

- **Music (Audit 24).** `public/music/` still does not exist. These tracks are missing: `astrolabe.mp3`, `carillon.mp3`, `balance.mp3`, `automaton.mp3`, `prism.mp3` and `reckoner.mp3`. None was generated or added. Settings still says the accompaniment has not been supplied.
- **The raised fourth (Audit 23).** The G♯ in the music box scale is marked in the code as deliberate ("for a little mischief"), so it was not changed. Whether it clashes over the G chord needs someone to listen.
- **The mix.** Voice limits were added, but levels were not changed. Nobody has listened to the result.
- **Performance** was measured only in headless Chromium without a GPU. The run used 40 relics, a laden table, sound on and 30 actions:
  - 11 scoring actions took 2.2–3.3 s at Measured and about 1.4 s at Brisk.
  - Frame time was p50 16.7 ms early, rising to 33 ms later; p95 33–66 ms; worst frame 83 ms.
  - No long tasks; at most 40 live voices; heap 20–22 MB.

  These numbers do not stand for real hardware.
- **The record.** It does not show the largest resonance.
- **Debug only.** With `?debug=1`, the debug panel covers part of the table at small sizes.
- **Out of scope, as the brief asked.** There was no balance pass, and no new relics, inscriptions, boards, instruments, Omens or Afflictions.

## Recommendations

1. Play a full Attempt at each tempo on real hardware with sound, and listen for the mix and the G♯ passing tones.
2. Profile on a machine with a GPU. If frames still pass 33 ms in long cascades, the float text-shadows are the first thing to make cheaper.
3. Supply the six instrument tracks. The loader and the Settings slider are already in place for them.
4. Consider adding the largest resonance to the closing record.
