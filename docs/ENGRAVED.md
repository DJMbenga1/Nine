# Ninefold: the engraved edition

*Every screen one engraving on one leaf: cream paper, the warm black of printing ink, tone made only of lines, and color laid on by hand only where play needs it.*

The **engraved edition** opens by default at `index.html` and draws the game as leaves of an engraved book. The **painted edition** is at `painted.html` with its walnut case, brass, lacquer and nine inks. Both editions share the rules, words, seed and browser saves.

The engraved edition began as a prototype, `concepts/plate-world.ts` (open `/concepts/plate-world.html` on the dev server; `?s=study`, `table`, `workshop` or `omen` shows one plate alone). Its four plates are pictured in `docs/screens/plate-world/`. The direction for the edition is to import the prototype and base the rest of the art on it, so that the prototype's pictures are the game. Plate I keeps the prototype’s layout with new cuts in `src/art/engraved/plates/study-cuts.ts`. The open book leads to the Codex and the key to Settings. Press the cat, vine, bird, stack of books, skull, quill, moth, compass, coins or purse to change the picture. Press again to put it back. In portrait, swipe across the room to see the sides. Plates II to IV use the prototype's seeds. Plate III frames the Shopkeeper against the prelude’s leaded window, with the same view of the rooftops behind the shelves on a narrow page. Every screen the prototype never drew is drawn after them, by hand, in their vocabulary.

| Pl. I. The study | Pl. II. The table |
|---|---|
| ![](screens/plate-world/study.jpg) | ![](screens/plate-world/table.jpg) |
| **Pl. III. The Workshop** | **Pl. IV. An Omen** |
| ![](screens/plate-world/workshop.jpg) | ![](screens/plate-world/omen.jpg) |

## How it is reached

- **On the web:** Engraved opens at https://djmbenga1.github.io/Nine/. Painted opens at https://djmbenga1.github.io/Nine/painted.html. Existing `engraved.html` links still work.
- **On the dev server:** `npm run dev`, then http://localhost:5173/ for Engraved or http://localhost:5173/painted.html for Painted.
- **From the game:** Settings, in the study, ends with an **Edition** row whose link opens the other edition: "Open the painted edition" from the engraved one, "Open the engraved edition" from the painted one. The link is relative (`./index.html`, `./painted.html`), so it works from any folder the game is served from. It is offered only from the study's Settings, not from the pause over the table, because changing edition opens the game afresh.

Both editions are served from the same place, so they read and write the same browser storage. What carries over is everything the game saves: the settings (volumes, tempo, reduced motion, the Workshop room chosen), the sound key, the rooms earned, the Omens met, and whether the opening has been read and the Shopkeeper met. An Attempt under way is not saved by either edition (leaving one through the pause says it "cannot be resumed"), so opening the other edition always starts at the study. The prelude film plays on arrival, as it does every time the game is opened (each edition plays its own; see [The prelude](#the-prelude)); a press or a key skips it.

## The edition flag

`src/edition.ts` says which edition a page is.

- The page names its edition on its root element before any script runs: `index.html` and `engraved.html` declare `data-edition="engraved"` and `class="edition-engraved"`. `painted.html` declares `data-edition="painted"`. Nothing is asked of the address.
- `EDITION` is `'painted'` or `'engraved'`, read once when the module loads. Only the exact value `engraved` makes the engraved edition. Outside a browser (the tests, the simulator, the balance lab) it is always the painted edition.
- `ENGRAVED` is `EDITION === 'engraved'`. Code that draws differently in the two editions branches on it.
- `otherEdition(edition = EDITION)` gives `{ href, name }` for the Settings link.

Two rules follow from it:

1. **The painted edition does not change.** Any markup the engraved edition needs is added as `ENGRAVED ? engraved : painted`, so the painted page's markup stays byte for byte what it was. Take screenshots of the painted edition before and after any change and compare them.
2. **The engraved stylesheet is scoped.** The Engraved pages load the painted stylesheets first and then `src/engraved/index.css`. Every engraved rule sits inside `@supports (--engraved: 1) { ... }` and every selector starts with `:root.edition-engraved` (a few of `base.css`'s first rules use the shorter `.edition-engraved`), so it never reaches the painted page and wins over the painted rules it restyles.

`src/main.ts` calls `installEngraving()` (`src/art/engrave/index.ts`) when `ENGRAVED` is true, before anything is drawn. Nothing in `src/art/engrave/` runs in the painted edition.

`tests/edition.test.ts` covers the flag with and without a root element, the strict reading of the attribute, `otherEdition` both ways, and the two pages themselves: that each names its edition, that each link leads to a page of the other edition whose own link leads back, and that both run the same script and the same painted stylesheets.

## The press

The engraved edition does not redraw every picture by hand. Under the edition's own art there is a press, `src/art/engrave/`, that prints everything the painted edition paints: so anything not yet drawn for the engraved edition is at least printed in ink and lines.

**Tinctures** (`tincture.ts`, pure functions only). A plate has no colors to spend, only paper, ink and lines whose weight makes tone. So each painted color is read for how dark it is and what hue it is, and printed as one of three things:

- **paper** (`LEAF` `#efe5ca`, or the plate mark's `MARK` `#e9ddbf`) if it is pale;
- **ink** (`PRINT` `#1d1610`) if it is as dark as the ink itself;
- **lines** otherwise, as heavy as the color is dark (ten tones), cut in the hatching heraldry uses to print a tincture without color: red upright (*pale*), blue level (*fess*), green slanting down to the right (*bend*), purple slanting down to the left (*sinister*), gold in dots. Browns are cut level like wood; grays upright like a wall.

A wash laid over something is printed as clear lines over what lies beneath (a dark wash, slanting, is a shadow) or as a veil of paper. A painted stroke prints as ink, or as the plate mark's paper where it was a highlight; painted lettering likewise. Lettering set by the stylesheet is always ink, with red printed as the rubric (`RUBRIC` `#93321f`).

The stones' four colors are the one thing laid in by hand: a wash of pigment (`PIGMENT`) under light lines of their tincture, as a colorist laid watercolor over a printed plate, and a deeper pigment (`PIGMENT_LINE`) for a line or a letter. `STONE_PAINT` names the painted inks a wash replaces (oxblood, lapis, verdigris, gilt). The lines are SVG patterns (`patternMarkup`), named by `token()` and `patternId()`, at a spacing chosen by `gapIndex()` so they fall about 3.2 pixels apart on screen whatever the size of the drawing.

`tests/tincture.test.ts` covers every export: the inks (and that they match the drawing kit and the stylesheet), reading colors, the tinctures, tone, each cut, the names of lines, their spacing and the pattern markup.

**Drawings** (`svg.ts`). Every SVG that reaches the page is printed as it arrives, watched by a `MutationObserver`:

- Each element's fill and stroke are cut by the tinctures. The original colors are written on the element (`data-eg-fill`, `data-eg-stroke`), so a drawing can be cut again; one that was printed before it was shown is cut again at its real size when it first scrolls into view.
- When the game sets a new color on a printed drawing (a gauge that fills, a stone that changes color), that element is printed again.
- Filters are taken off. Masks and clipping paths are left as painted, as they are read for their shape.
- A stone's color is recognized by `data-tint`, or by a stone's painted ink inside something classed `.red`, `.blue`, `.green` or `.prismatic`, and printed as its wash.
- `data-eg-ground="paper"` on a fill prints it as bare paper (a field that lettering is set on).

**The stylesheet** (`css.ts`). Every painted rule is read once at load (and any sheet that arrives later) and printed in place: lettering in ink, red lettering as the rubric, backgrounds as paper, borders and outlines in ink, gradients taken off, shadows and glows taken off (`text-shadow` becomes a clearing of paper close round the letters), a dimming filter printed as a fainter opacity, and the fills and strokes of drawings named by class printed as paper, ink or `var(--eg-<token>)` lines. A rule's own color, stored in a custom property for its parts to use, is printed as ink or paper. Rules inside `@supports (--engraved: 1)` are skipped: that is how the press tells the edition's own stylesheet apart and leaves it as written.

The painted rules still apply after they are printed, so specificity matters: write engraved selectors from `:root.edition-engraved` and they win. The press writes its inks inline on painted SVG elements (as attributes or inline style), and only `!important` overrides those; avoid it if you can, and draw the part for the edition instead.

**Surfaces and frames** (`tiles.ts`, `src/art/engraved/frames.ts`). The painted surfaces (`--tex-*`: wood, felt, brass, lacquer) are set to `none`, and each is offered engraved as `--eg-tile-<name>`. The frames a rule can cut with `border-image` are set on the root: `--eg-slip` and `--eg-slip-lit` (a key, and a key under the hand), `--eg-moulding`, `--eg-oak`, `--eg-hatch` (a shadow in slanting lines), `--eg-paper`, `--eg-ware-window` and `--eg-note`.

**Leaving a drawing alone.** Two attributes tell the press a drawing is already engraved:

- `data-engraved` on an `<svg>`: the drawing and everything inside it pass through untouched (it is marked `data-eg="plate"`). Every drawing made with the kit's `plate()` carries it, and every plate below does.
- `data-eg-keep` on an element inside a painted drawing: that part (and its children) is left as drawn while the rest is printed. Use it for a part drawn for the engraved edition inside a painted drawing, as the Shopkeeper's sleeve is when he reaches for the coins after a sale.

## The plate as a screen

The screens are not pages with pictures on them. Each screen is a plate: one SVG leaf, 480 by 300 plate units, drawn once and cached, with the page's live parts (its type, its controls, its keys) set over the leaf where the plate puts them.

**The leaf.** An `<svg viewBox="0 0 480 300" preserveAspectRatio="none">` with the class `<name>-plate`, marked `data-engraved=""` and `aria-hidden="true"`, `color` set to `PRINT`, run through `unique()`, and drawn in this order:

- the leaf: a `LEAF` rectangle with `foxing()`; the plate mark, a `MARK` rectangle at 4.5 with corners of radius 3 and a `#b9a274` (`PLATE_EDGE`) rule of 0.55; and the highlight along its top and left edges (`M5.7 294V7.4Q5.7 5.7 7.4 5.7H474`, `#f8f1de`, 0.7);
- the plate's number, "Pl. N.", at (466, 13.4), italic, size 6.2, anchored at its end;

  the kit's `plateLeaf(className, number, body, foot, r)` draws these two and wraps the picture and the note at the foot in the svg, through `plate()`; a leaf laid over plate II is drawn with `looseLeaf()` instead;
- a running head on the baseline at 40 in Fell small capitals (size 6, letter spacing 0.6), over a rule at y 45 (0.8) and a fine one at y 47 (0.3), both from x 30 to 450;
- the title in IM Fell at size 22, on the baseline at 72 (usually set live by the page);
- panels ruled with `ruled()` and raised off the leaf by `hatchShadow()`, figures numbered with `figLabel()`;
- a printer's fist (`manicule()`) pointing at the main key;
- a note in the hand at the foot: `marginNote()` at about (30, 284), size 7, turned a degree, with one word struck through between `~~` marks. It is wry, in the voice of the prototype's notes ("Six green. I counted ~~twice~~ three times.", "He has ~~two~~ the one crocodile.", "Do not lift the tissue ~~at night~~ at all."), and it never states a rule.

The layout lives in one exported constant in plate units (`PREP`, `RECORD`, `REVEAL`, `TABLE_BOARD`), so the drawing and the stylesheet agree on where everything is.

**Inserting it.** `src/view.ts` puts the leaf in the screen's markup only in the engraved edition, in its own holder:

```ts
${ENGRAVED ? `<div class="record-leaf" aria-hidden="true">${egRecordPlate(stats.victory)}</div>` : ''}
```

**The sheet.** A stylesheet, `src/engraved/<name>-sheet.css`, lays the screen out on the plate. It works only when the window is wide enough for the leaf to be read:

```css
@media (min-width: 880px) and (min-aspect-ratio: 5/4) { ... }
```

Inside it, `--pu` is one plate unit: `calc(min(100vw, 160vh) / 480)`, a 480th of the largest 8 by 5 leaf the window can show. The font variables `--f-fell`, `--f-sc`, `--f-gar`, `--f-bod`, `--f-hand` and `--f-goth` are set beside it on `:root.edition-engraved` (in `table-sheet.css`, `workshop-sheet.css` and `omen-sheet.css`). The sheet is fixed in the middle of the window:

```css
position: fixed;
left: calc(50% - 240 * var(--pu));
top: calc(50% - 150 * var(--pu));
width: calc(480 * var(--pu));
height: calc(300 * var(--pu));
```

and every live part is positioned over it in plate units, `calc(N * var(--pu))`.

**Baselines.** A line of type is set on the plate's baseline. With `line-height: 0`, a face's baseline falls a fixed part of its size below the top of its line, so `top` is the baseline less that part times the size: `top = Y - K * size`.

| Face | Variable | K |
|---|---|---|
| IM Fell English | `--f-fell` | 0.27 |
| IM Fell English SC | `--f-sc` | 0.27 |
| EB Garamond | `--f-gar` | 0.35 |
| Bodoni Moda | `--f-bod` | 0.36 |
| Caveat | `--f-hand` | 0.33 |

So a running head in Fell small capitals at size 6 on the baseline at 40 has `top: calc(38.38 * var(--pu))`, and a title in IM Fell at size 22 on the baseline at 72 has `top: calc(66.06 * var(--pu))`.

**On the sheet and off it.**

- On the sheet the plate carries its own plate mark and number, so the page's are hidden for that screen: `body:has(...)::before { visibility: hidden; }` and `#app:has(...)::after { visibility: hidden; }`. Hide them, do not take them away (`display: none`, `content: none`): a pseudo-element that is not generated has its style worked out again on every frame in which anything on the page animates, and with `:has()` that is a walk of the whole page each time.
- Off the sheet (a narrow or tall window, such as a phone turned upright), the leaf is hidden and the screen is laid out as a page, with the page's plate mark round the window and its number set from `--plate-no` (for example `#app:has(> :where(#screen) > .end-screen) { --plate-no: "Pl. VI."; }`: ask only under `#screen`, where the screen stands, so the rule is not asked again at every change anywhere on the page). That page must stay legible: fix anything the press made unreadable there, such as ink on ink.
- Nothing scrolls the window on the sheet. Long copy is fitted (smaller type, two columns, or `fitOmenPage` in `view.ts`, which sets an Omen's page in smaller type until its key ends above the note) or scrolls inside a framed area of the leaf, never past the sheet.

**Keys are printed slips.** Copy the key block from `record-sheet.css`: `border-image-source: var(--eg-slip)` (`var(--eg-slip-lit)` for the primary key, `.gilt`, and for a key under the hand or focused), `border-image-slice: 6 10 10 6 fill`, widths `3.4 5.67 5.67 3.4` plate units, outset `0 2.27 2.27 0`, a diamond at each end drawn as `::before` and `::after`, and the key pressed down into its shadow on `:active`.

## The plates

### Drawn by the prototype's code

| Plate | Screen | Drawing | Sheet |
|---|---|---|---|
| Pl. I. | The study (the title, with New Attempt, the Codex and Settings) | `src/art/engraved/plates/study.ts`, through `src/art/study.ts` | `src/engraved/study.css` (the first sheet: it fits the leaf to the window on every shape and measures in `--u`, a 480th of the leaf) |
| Pl. II. | The table | `src/art/engraved/plates/table.ts`, with the live parts in `src/art/engraved/table.ts` | `src/engraved/table-sheet.css`, `src/engraved/table.css`, `src/engraved/board.css` |
| Pl. III. | The Workshop (his own room, the laboratory) | `src/art/engraved/plates/workshop.ts` (`egWorkshopPlate`) and `egKeeper` for the animated portrait | `src/engraved/workshop-sheet.css`, `src/engraved/workshop.css` |
| Pl. IV. | An Omen announced: a book open across the leaf, the Omen's plate under tissue | `src/art/engraved/plates/omen.ts`, through `src/omenview.ts` | `src/engraved/omen-sheet.css` |

These are the prototype's own pictures, drawn by the same code from the same seeds (`src/art/engraved/plates/proto.ts` is the prototype's small hands, copied exactly). The parts the page sets live are still drawn in the prototype's order and set aside, so every hatch the plate shows is cut as the prototype cut it.

### Drawn after the four

| Plate | Screen | Drawing | Sheet |
|---|---|---|---|
| Pl. V. | The preparation: a board and a device chosen | `src/art/engraved/plates/preparation.ts` (`PREP`) | `src/engraved/preparation-sheet.css` |
| Pl. VI. | The record of an Attempt, lost or with the Ninth complete | `src/art/engraved/plates/record.ts` (`RECORD`) | `src/engraved/record-sheet.css` |
| A leaf over Pl. II. | The bag opened, before the First Measure | `src/art/engraved/plates/reveal.ts` (`REVEAL`) | `src/engraved/reveal-sheet.css` |
| Leaves over the plates | The trays (the bag, a stone to choose, an engraving to cut), in plain CSS | none | `src/engraved/overlays.css` |
| A leaf over Pl. II. | The pause | `src/art/engraved/plates/pages.ts` (`egPauseLeaf`) | `src/engraved/pages-sheet.css` |
| Pl. VII. | Settings: five figures of the study's apparatus, each with its control | `src/art/engraved/plates/settings.ts` (`SETTINGS`) | `src/engraved/settings-sheet.css` |
| A leaf over Pl. II. | Settings opened from the pause | `src/art/engraved/plates/settings.ts` (`egPauseSettingsLeaf`) | `src/engraved/settings-sheet.css` |
| Pl. VIII. | The Codex, with contents or an inspected entry on the left and illustrated pages on the right | `src/folios.ts`, `src/reader.ts` | `src/reader.css` |
| A leaf over Pl. II. | The Formation Ledger, a gatefold | `src/art/engraved/plates/ledger.ts` (`LEDGER`) | `src/engraved/ledger-sheet.css` |
| A leaf over Pl. II. | The relic case, a catalog of the relics | `src/art/engraved/plates/ledger.ts` (`CASE`) | `src/engraved/ledger-sheet.css` |
| Frontispiece. | The opening, before a first Attempt | `src/art/engraved/plates/pages.ts` (`PAGES`, `egOpeningPlate`) | `src/engraved/pages-sheet.css` |
| Pl. IX. | The page after the Ninth | `src/art/engraved/plates/pages.ts` (`egBeyondPlate`) | `src/engraved/pages-sheet.css` |
| A leaf over Pl. II. | The question before leaving an Attempt | `src/art/engraved/plates/pages.ts` (`egLeaveLeaf`) | `src/engraved/pages-sheet.css` |

The rest of the game (the Workshop's four other rooms, the inspect sheet, tips and notices) is printed by the press and restyled by `src/engraved/base.css`, `book.css`, `study.css`, `table.css`, `board.css` and `workshop.css` until it is drawn.

### The prelude

The engraved opening is a nineteen-second shot of the Workshop. It fades in on the crocodile hanging from the rafters and pans slowly down to the counter. Against the high window the Shopkeeper winds a clock and sets it and a bottle of red ink out for sale. The view moves down to the study board. NINEFOLD appears on the counter above it, then the picture fades to the bare leaf. The sounds come from his work and the room around him.

`scripts/prelude/film-engraved.ts` shares `egKeeper` and `egWorkshopWindow` with plate III and takes the board, stones and desk objects from plate I. It shares `workshop.json` with the sound in `workshop.py`. Run `bash scripts/prelude/make.sh engraved` to rebuild `public/prelude-engraved.webm` and `public/prelude-engraved.mp4` (see `scripts/prelude/README.md`). The painted opening has its own timing and score. `src/prelude.ts` chooses the recording and handles skipping, mute and reduced motion.

## Drawing a new plate

1. **Study the plates first.** Look at the four prototype pictures and at the finished examples drawn after them: plate V (`preparation.ts` with `preparation-sheet.css`), plate VI (`record.ts` with `record-sheet.css`), the bag opened (`reveal.ts` with `reveal-sheet.css`), the leaves in `overlays.css`, and the table and the Omen's spread (`table.ts`, `table-sheet.css`, `omen.ts`, `omen-sheet.css`). A new plate should look as if it came out of the same book.
2. **Take pictures of the screen as it is**, in both editions, with the tour script (below). Save these as the "before".
3. **Lay the plate out in plate units.** Decide where the running head, the title, the panels, the figures and the keys fall on the 480 by 300 leaf, and write them in one exported constant (`export const SETTINGS = { ... } as const;`).
4. **Draw the leaf** in `src/art/engraved/plates/<name>.ts` with the kit (`src/art/engraved/kit.ts`: `plateLeaf`, `looseLeaf`, `openBook`, `tissueGuard`, `txt`, `para`, `ruled`, `hatchShadow`, `slip`, `diamond`, `manicule`, `foxing`, `figLabel`, `stoneFace`, `marginNote`, `FONT`, `LEAF`, `MARK`, `PRINT`, `RUBRIC`), the prototype's hands (`plates/proto.ts`), the burin (`src/art/ink.ts`: `toneLines`, `fill`, `lines`, `solid`, `pen`, `spline`, `poly`) and `sub` from `src/art/motifs.ts`. Seed it by name (`rand(hash('pw-<name>'))`) so it is the same picture every time, draw it once and cache the markup, and finish it as described under "The leaf" above. Write its doc comment as the others are written: plain sentences saying what the thing is in the world of the book.
5. **Insert it** in `src/view.ts` under `ENGRAVED` only, in a `<div class="<name>-leaf" aria-hidden="true">`, and leave the painted markup as it was.
6. **Write the sheet**, `src/engraved/<name>-sheet.css`, inside `@supports (--engraved: 1)`, every selector from `:root.edition-engraved`: the plate's number in `--plate-no` and the leaf hidden outside the media query; inside it, the page's mark and number hidden, the screen fixed as the sheet, and each live part positioned in `--pu` on its baseline. Copy the key block for the keys.
7. **Add it to the edition's stylesheet**: an `@import` in `src/engraved/index.css`, after the files it builds on, and a line in that file's list.
8. **Add a scene** for the tour if it has none (`scripts/engraved/scenes/<name>.cjs`), and photograph the screen at every size below. Look at each picture, and crop at twice the size to check the detail: baselines on their rules, nothing clipped, nothing scrolling, keys on their fist.
9. **Compare the painted edition** with its "before" pictures. It should not have changed at all.
10. **Run the checks**: `npx tsc --noEmit -p .`, `npx vitest run` and `npm run build`.

## The tour

`scripts/engraved/tour.cjs` photographs the engraved edition from the game itself: every screen and every overlay, from seeded Attempts, so the same pictures come out each time. With the dev server running:

```bash
NINEFOLD_URL=http://localhost:5173/ NINEFOLD_SIZE=1440x900 NINEFOLD_SCALE=1 \
  node scripts/engraved/tour.cjs <outDir> [scene ...]
```

- `NINEFOLD_URL` picks the page; give `.../painted.html` to photograph the painted edition the same way.
- `NINEFOLD_SIZE` is the window. Use 1440x900, 1280x800 and 1024x768 for the sheet, and 820x1180 for the narrow page it falls back to.
- `NINEFOLD_SCALE` is the pixel ratio; 2 is for cropping and checking detail.
- The scenes: `study`, `settings`, `contents` (the Codex's contents), `codex`, `preparation`, `table` (with a scoring moment), `workshop` (with the record of a Measure), `omen`, `overlays` (the bag, the ledger, the relic case, the discard pile, a stone's tip and the pause), `closing`, `victory`, and `rooms` (the Workshop in each of its five rooms). With no scene named, it takes them all.
- The press kit's scenes come from `scripts/press/screens.cjs`, which also exports the helpers a new scene uses: `open`, `debug`, `click`, `begin`, `midway`, `grant`, `step`, `shoot` and `SCENES`. A new scene goes in `scripts/engraved/scenes/<name>.cjs` and exports an object of scenes, each `async (browser, kit) => page`; the tour loads every file there.

## Style and copy

The rules every engraved drawing and stylesheet follows:

- **One leaf, one ink.** The paper is the leaf (`--leaf`), the plate's impression a shade deeper (`--mark`), everything printed in one warm black (`--print`), notes in a brown hand (`--hand-ink`), red for rubrics (`--rubric`). Nothing is white and there is no gray: a tone is lines, dots or hatching. Stones may wear their tinctures' washes, because play needs them.
- **No CSS filters, blurs, gradients, glows, `text-shadow` or `box-shadow` drop shadows.** A shadow is hatching: `hatchShadow()` in a drawing, or a `::after` with `background: var(--eg-hatch)` behind a box, as in `overlays.css`. Shadows fall down and to the right, away from a light above and to the left.
- **Lines follow form**: level for still things, upright for standing ones, slanting for shadow.
- **Type**: IM Fell for titles and text set on the plate, its small capitals for running heads, labels and keys, EB Garamond for reading, Bodoni for figures, Caveat for the hand, Grenze Gotisch where the prototype used it.
- **Copy**: American spelling; no em dashes; no quotation invented for a real person; never the words held, hold, holds, kept, keep, keeps or collection; flavor text never states a rule; the game's terms from `src/terms.ts` (an Attempt, a Measure, the purse, your stones). Existing game text is not changed for the edition.
- **Comments** in code describe what the thing is in the world of the book, as the doc comments in `preparation.ts` do.

The illustration language behind all of this is in [STYLE.md](../STYLE.md) ("Line, illustration and material" and the sections after it), and the kit's own header (`src/art/engraved/kit.ts`) restates it for the engraved edition.
