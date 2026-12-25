# Frame rate

Both editions are meant to draw every frame within its 16.7 ms, at 60 frames a second, without the
look or the play changing for it. This page says how that is measured, what the game does to stay
within the frame, and what still runs over on the machine it was measured on.

## Measuring

`scripts/perf/frames.cjs` plays each scene in Chromium and records every frame: when each animation
frame came (so the frames missed), the long animation frames and the scripts in them, Chrome's own
style, layout and script times, and the compositor's account of each frame (dropped, or shown in part).

```bash
npm run dev
```

```bash
NINEFOLD_URL=http://localhost:5173/engraved.html node scripts/perf/frames.cjs new-engraved-1.json
```

The scenes are named in the script (`prelude`, `study`, `table`, `workshop`, `omen`, `codex`,
`settings`, `overlays`, `rooms`); name some after the file to play only those. The file is named
`<tag>-<edition>-<run>.json`, which is how `compare.cjs` finds it. `THROTTLE=4` slows the processor
fourfold for the stretches where nothing is done (the idle scenes and the opening film), to see that the
page does nothing while it waits. Frame timing on a busy machine is noise: measure with nothing else
running, take three runs or more, and compare medians.

```bash
RUNS=. node scripts/perf/compare.cjs engraved base new
```

That reads `base-engraved-*.json` and `new-engraved-*.json` and prints, for each scene, the median of
frames missed, frames dropped, the longest frame and the style time, before and after.

A change made for speed must leave the look as it was. `scripts/perf/still.cjs`, preloaded into the
tour, stops every animation at a fixed moment before each shot and has the window drawn again whole, so
two tours of the same state differ only where the look does:

```bash
NINEFOLD_URL=http://localhost:5173/engraved.html NINEFOLD_SIZE=1440x900 node -r ./scripts/perf/still.cjs scripts/engraved/tour.cjs /tmp/tour-new
```

Shoot the code before the change twice and after it once, and compare with ImageMagick
(`compare -metric AE`): a shot that differs only from both of the earlier tours is a change; one that
differs between the earlier two as well is a moment that moves on its own (scoring, his lines). Play is
checked by seeded games played with clicks: the same seed must make the same moves and the same score.

## What the game does to stay within the frame

**Drawings are drawn ahead, off the page's thread.** The longest drawings are drawn by a worker while the
game opens (`src/art/drawer.ts`) and kept until a screen wants them (`src/art/ahead.ts`): the devices,
the relics as objects, the pictures in the books, the Shopkeeper's laboratory, and in the painted edition
the Shopkeeper; in the engraved edition the leaves the preparation, the bag opened, the table, the
Workshop (with him), the opening, the Codex, Settings, the Ledger, the case, the pause and the question
before leaving are printed on. The study's
scene, an Omen's spread and the leaves of the end of an Attempt are still drawn on the page, the Omens'
while the game is idle (`src/art/plates/shelf.ts`). A drawing the game will not want (Settings for the
other answer about the music, the laboratory while he keeps shop in another room) is let go as soon as
that is known (`settleAhead`). A drawing taken from there
is exactly the one the page would draw, from the same seed; its ids are named apart (`nameApart`) so they
never meet the page's. Only a drawing that is fixed for its seed can be drawn this way: nothing in it may
read the page, the time or `Math.random`. One not come yet is drawn on the page, as before.

**Long pages are set a part at a time.** The Codex is set a few parts per frame as it opens
(`src/typeset.ts`), ahead of the reader: what they scroll toward is set before they reach it, End and the
browser's own find have the whole of it at once, and a screen reader is told the Codex is still coming
(`aria-busy`). Once it has been set whole at a window's size, the pages to come keep their room on the
next openings at that size, so the scrollbar stands as it will. Its parts are written while
the game is idle beforehand.

**What is out of sight does not move.** Loops out of view are paused (the Codex's, those of the screen
not shown), and the screen left behind is not drawn at all (`.offstage`, `content-visibility: hidden`).

**Style is worked out only where something changed.** Blink, which Ninefold is measured in, has three
habits a stylesheet must allow for:

- A pseudo-element made absent (`display: none`, `content: none`) by a rule that asks `:has()` is worked
  out again on every frame in which anything under it moves. Hide such a one with `visibility: hidden`.
- A `:has()` that looks through the whole page is asked again at every change anywhere in it, text
  included. Ask only where the answer can be: which screen is up is a child of `#screen`, so
  `#app:has(> :where(#screen) > .screen.study)`. The `:where()` keeps the rule's weight as it was.
- When the attribute or class a rule hangs on changes (the Omens on the table, a lit title), the browser
  restyles everything under it that the rule's last part could name. Name that part by its class
  (`path.glow-ring`, `.eg-ray`), never by a bare tag or `[fill]`, or it is every drawing on the table.

**An animation is restarted with `restart()`** (`src/view.ts`): it takes the class off, asks for the
element's animations (which works the style out in every browser without laying the page out) and puts
the class back. Reading `offsetWidth` lays the whole page out, and reading one computed property does
not restart an animation in Safari when the class moves only what is inside the element.

**The press reads, then writes.** The engraver (`src/art/engrave/svg.ts`) reads every drawing's place
and scale before it prints any of them, so the page is laid out once per batch, not once per drawing.

## What still runs over

Measured in headless Chromium on a machine with four cores and no graphics processor, so that every
pixel is drawn by the processor. Frames missed in each scene, median of three runs, before this work and
after it:

(The table is filled in from the final measurement.)

What is left is of two kinds. The painted edition's moving scenes (an Omen announced, leaving the
Workshop, scoring) are bound by drawing pixels: the candle's light across the case, the light pools and
the hatching under them are drawn again on each frame they change, and on a machine without a graphics
processor that is more than a frame's time. Nothing in the page's own work is left in those frames. And a
few clicks set a whole screen at once and take longer than a frame before its first one: opening the bag
(about 115 ms in the engraved edition and 140 ms in the painted, where it was 250 and 160), coming up to
the Workshop (about 55 ms) and an Omen's page (about 65 ms). Each is one pause where a screen changes,
not a stutter in a motion.
