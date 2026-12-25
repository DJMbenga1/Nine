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

The painted edition is measured the same way at `painted.html`. The scenes are named in the script
(`prelude`, `study`, `table`, `workshop`, `omen`, `codex`, `below`, `settings`, `overlays`, `rooms`);
name some after the file to play only those. The file is named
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
differs between the earlier two as well is a moment that moves on its own (scoring, his lines). A shot
taken a fixed time into a motion, or while his eyes follow the pointer, depends on how busy the machine
is: take the tours with nothing else running. Play is
checked by seeded games played with clicks: the same seed must make the same moves and the same score.

## What the game does to stay within the frame

**Drawings are drawn ahead, off the page's thread.** The longest drawings are drawn by a worker while the
game opens (`src/art/drawer.ts`) and wait until a screen wants them (`src/art/ahead.ts`): the relics as
objects, the pictures in the books, the Shopkeeper's laboratory, and in the painted edition the devices
and the Shopkeeper; in the engraved edition the leaves the preparation, the bag opened, the table, the
Workshop (with him), the opening, Settings, the Ledger, the case, the pause and the question before
leaving are printed on. The study's scene, an Omen's spread and the leaves of the end of an Attempt are
still drawn on the page, the Omens' while the game is idle (`src/art/plates/shelf.ts`). A drawing the
game will not want (Settings for the other answer about the music, the opening once it has been read,
the laboratory while his shop is in another room) is let go as soon as that is known (`settleAhead`).

A drawing taken from there is exactly the one the page would draw, from the same seed; its ids are named
apart (`nameApart`) so they never meet the page's. Only a drawing that is fixed for its seed can be
drawn this way: nothing in it may read the page, the player's progress, the time or `Math.random`. The
worker is named for the page's edition, and `src/edition.ts` reads its name where there is no page, so
a drawing that differs between the editions is drawn for the right one. One not come yet is drawn on
the page, as before.

**What is out of sight does not move.** Of the table and the Workshop, the loops of the one not in view
are paused (`holdLoops`), and the one left behind is not drawn at all (`.offstage`, `content-visibility:
hidden`).

**Style is worked out only where something changed.** Blink, which Ninefold is measured in, has three
habits a stylesheet must allow for:

- A pseudo-element made absent (`display: none`, `content: none`) by a rule that asks `:has()` is worked
  out again on every frame in which anything under it moves. Hide such a one with `visibility: hidden`.
- A `:has()` that looks through the whole page is asked again at every change anywhere in it, text
  included. Ask only where the answer can be: which screen is up is a child of `#screen`, so
  `#app:has(> :where(#screen) > .screen.study)`. The `:where()` leaves the rule's weight as it was.
- When the attribute or class a rule hangs on changes (the Omens on the table, a lit title), the browser
  restyles everything under it that the rule's last part could name. Name that part by its class
  (`path.glow-ring`, `.eg-ray`), never by a bare tag or `[fill]`, or it is every drawing on the table.

**An animation is restarted with `restart()`** (`src/view.ts`): it takes the class off, asks for the
element's animations (which works the style out in every browser without laying the page out) and puts
the class back. Reading `offsetWidth` lays the whole page out, and reading one computed property does
not restart an animation in Safari when the class moves only what is inside the element.

**The press reads, then writes.** The engraver (`src/art/engrave/svg.ts`) reads every drawing's place
and scale before it prints any of them, so the page is laid out once per batch, not once per drawing.

**Nothing small and scattered fades by its opacity.** An element whose `opacity` moves is given a
compositor layer of its own, and every drawing above it that overlaps it is made a layer too. The
orrery's twinkling stars, scattered over the whole sky, made the great circles, the floor and the plate
mark above them layers, all drawn again whole on every frame. A star is one filled shape, so it fades
its `fill-opacity`, which draws the same and needs no layer.

**The debugging panel is closed before anything is measured.** The scripts drive the game through it, and
open it lays the screen out differently; no player sees it.

## What still runs over

Measured in headless Chromium on a machine with four cores and no graphics processor, so that every
pixel is rastered and composited by the processor. Frames missed in each scene, median of three runs
taken in turn, before this work (main at `a3aa680`) and after it. A stretch is 4 to 16 seconds, 200 to
1,000 frames.

| Scene | Painted | Engraved |
|---|---|---|
| Playing a Measure | 29 → 33 | 87 → 19 |
| A Measure won, to the record | 22 → 27 | 89 → 19 |
| The record, to the Workshop | 9 → 12 | 17 → 9 |
| Buying in the Workshop | 2 → 3 | 10 → 6 |
| Leaving the Workshop | 56 → 57 | 14 → 7 |
| An Omen announced | 69 → 83 | 57 → 41 |
| The orrery room, idle | 34 → 16 | 129 → 88 |
| The séance room, idle | 0 → 0 | 8 → 8 |
| The Ledger opened | 5 → 5 | 9 → 4 |
| The case opened | 5 → 6 | 8 → 3 |
| The pause opened and closed | 6 → 6 | 5 → 2 |
| The Codex opened | 1 → 1 | 4 → 2 |
| Down the stair | 2 → 3 | 8 → 3 |
| Settings opened | 0 → 0 | 2 → 0 |
| The study, to the preparation | 2 → 1 | 0 → 2 |
| An Attempt begun, the bag poured | 16 → 10 | 2 → 18 * |
| The table filled at the start of an Attempt | 8 → 8 | 3 → 3 |

\* The click that begins an Attempt takes one frame of about 330 ms after this work (410 before), and
whether that frame falls inside the measured stretch differs from run to run: 24, 2 and 1 frames missed
before, 2, 19 and 18 after.

Every other scene misses at most one frame after this work, and at most two before: the opening film,
the study, the preparation, every screen left idle, the Codex's pages, contents and search, Settings,
the Cold Floor and the school.

The longest single frame fell in the engraved edition from 150 to 50 ms in play, from 167 to 50 at the
end of a Measure, from 250 to 150 coming to the Workshop and from 233 to 83 at an Omen. In the painted
edition the counts before and after lie within the spread between runs of the same code: its layers
are the same before and after, and its frames are bound by drawing pixels, which this work changed
only in the orrery's sky.

What is left is of two kinds.

**Drawing pixels.** Where much of the window changes at once, rastering and compositing it on the
processor takes longer than a frame by itself, while the page's own work in those frames is small: the
painted edition's Omen announced, leaving the Workshop and the end of a Measure, and the orrery's sky in
both editions. In the painted edition the candle's light across the case is a layer of hatching cut by
circles about the flame. When the candle dims (each Measure, and further under an Omen) the circles
narrow over 1.2 seconds, and the layer is rastered again on each of those frames, about 40 ms each on
this machine. Drawing it with patterned rings instead was tried and is far slower. Most browsers on
most machines raster and composite with the graphics processor, where this work is much smaller; that
could not be measured here.

**A click that sets a whole screen.** A few clicks build a screen before its first frame and take longer
than a frame: starting an Attempt from the preparation (about 330 ms in the engraved edition, 160 ms in
the painted, where it was 410 and 180), coming up to the Workshop (160 and 90), an Omen's page (160 and
95, where it was 250 and 190) and the Ledger (110 in the engraved). Most of each is style and layout
worked out as the new screen is put together, and in the engraved edition the press marking the new
drawings. Each is one pause as a screen changes, not a stutter in a motion.
