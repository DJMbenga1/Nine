# Ninefold: the art overhaul

*A collection of forbidden scientific instruments, illustrated by an eccentric Victorian occultist with a rather questionable sense of humor.*

The artwork should be as eccentric as the writing. Before this pass, most of Ninefold's pictures were tidy vector icons: one outline weight on everything, flat fills, an even 45° hatch, a gold rim round every container, sunbursts behind the crest and the board, and relics drawn as symbols adapted from an icon library inside enamel medallions. The game read as competent and generic. This pass draws the world as the objects in it, engraved by one recognizable hand, and gives most pictures one peculiar thing that nobody mentions.

Nothing here changes a rule, a number, the seed, saves, the keys, pointer or touch handling, or what a screen reader is told. Every picture is authored SVG, built from a seed named for it and cached. Decoration is `aria-hidden` and never takes the pointer; an Omen's plate is labeled with a line describing its scene. No image service, external asset or new runtime dependency was used. The old look is still there behind `?look=old`.

The rules of the illustration language are in [STYLE.md](../STYLE.md) ("Line, illustration and material" and the sections after it), and the art bible (`bible.html`, `npm run dev` then `/bible.html`) shows every system on one page.

## What changed

**One hand, engraved, not wobbled.** `src/art/ink.ts` is the toolkit every new picture is drawn with: a pen stroke that swells and lifts and is heavier on the side away from the light, shading as lines that follow the form (blended between guides, bowed round cylinders, trimmed to a shape so their ends taper), tone as engraved lines cut to a dozen fixed depths, and color as a thin wash laid by hand a little off the line. There is no global wobble, no noise overlay and no filter. `src/art/motifs.ts` holds the small figures, birds, trees, buildings and furniture the plates share.

**The Omens' plates.** Every one of the 29 Omens has an engraved plate of its own (`src/art/plates/`, one file per Omen), tipped into the Omen's page when it is revealed: a scene, never an emblem in a box, printed in old ink with at most one pigment, with one thing in it that ought not to be there, and the rule findable in the picture by someone who knows it. A margin note in a brown hand sits under each (`PLATE_NOTES` in `src/lore.ts`), often with a correction struck through. The plates load in a chunk of their own, in idle moments before they are needed; an Omen whose plate has not arrived shows its sign. The motif line for each Omen (`src/game/omens.ts`) now describes its plate and is the plate's accessible label.

**Afflictions as things done to the board** (`src/art/afflictions.ts`): wax poured into a Sealed Point, a cobweb with its tenant for Dormancy, a cord wound and nailed for Binding, a sewn felt collar for Insulation, iron staples across a Severance, a twitching iris shutter for Instability, a point inked out of the diagram with the pen's spatter. The table answers each Omen in its own small way (`data-omen` on the table).

**Relics are the objects they are.** All 180 relics are drawn as things from a collector's cabinet (`src/art/relics/`, fifteen drawers of twelve, on the kit in `kit.ts`), each with its own silhouette, construction and material, a printed shadow, and exactly one peculiarity: a speaking trumpet with a smaller trumpet fitted to its mouthpiece, a hermit inside the horn lanthorn warming their hands, a bar of the alchemists' gold whose far end is still lead, a snail outpacing Flamel's hourglass. A collector's pin goes through each, and the shape of its head tells the rarity as well as its color. Every drawing is checked at 23 pixels, the smallest the rack hangs it; fine engraving drops out when the rack packs close. The rack never hides a relic, and the case lays them all out.

**The six devices** are engraved as a maker would have engraved them for a catalogue (`src/art/devices/`), each with one small wrongness: a star bent out past the astrolabe's rim, a bat hanging in the carillon's great bell for its clapper, a skull among the reckoner's beads.

**Stones**: every nature has its own material and inlay (an ingot for Gold, a layered pearl, a flame within cracks for Ember, a coronet for Crown, a dark recess for Void), drawn at two distances: the board's, and the inspect sheet's, where the bezel shows its rarity. An inactive mark is grayed, never removed.

**The study** behind the main menu is the practitioner's room at night by the candle alone, and it is lived in: a robin in spectacles it does not need, one ordinary red stone under a bell jar like a prize, a neighbor watching back through a telescope from across the street, the mended board, a notebook with its theory struck through.

**The Shopkeeper** was drawn again: his hands, his things, and eight moods his face takes from what he says. **The Workshop** has a glass case of things he will not explain, and each of the four earned rooms keeps one thing it does not explain either (the Orrery's sky joined up by its numbers into a hat, a pair of white kid boots on a slack rope in the Magus's tent, a tambourine jingling on a visible thread at the Séance, a hare in the Grimoire's margin rolling a gilt coin off toward the gutter).

**The table**: the crest became a maker's plaque, the board lost its sunburst and gained the history of its material, the purse is leather, the bezel tarnished. Gilt is now kept for what matters.

**The practitioner's books.** The Codex was copied by three traditions, and each draws in its own manner: the philosopher's ruled constructions in lapis, the alchemist's washed emblems, the mystic's spheres and rays (`src/art/codex/`). Three unsigned hands argue in its margins, a theory is struck through, and slips are pasted in. The record of a Measure has the gauge penciled in its margin as it stood (`src/art/reading.ts`); the record of an Attempt has a picture either side of its title for each ending; Settings and the opening story each have a picture printed in the Codex's manner.

**Docs and press.** STYLE.md describes the illustration language and every system above. The art bible shows the inks, the type, the stones, the relics, the devices, the Workshop and its rooms, the Omens' plates and Afflictions, the books and the study. The press screenshots, the key art and the prelude film were made again from the new art.

## Pictures

Before and after, at 1440 × 900, the same seeded game captured by the press script before the pass and after it (`docs/screens/art/before-after/`):

| | |
|---|---|
| Study | ![](screens/art/before-after/01-study.jpg) |
| Preparation | ![](screens/art/before-after/02-preparation.jpg) |
| Table | ![](screens/art/before-after/03-table.jpg) |
| Scoring | ![](screens/art/before-after/04-scoring.jpg) |
| Record of a Measure | ![](screens/art/before-after/05-record.jpg) |
| Workshop | ![](screens/art/before-after/06-workshop.jpg) |
| Omen revealed | ![](screens/art/before-after/07-omen.jpg) |
| Under an Omen | ![](screens/art/before-after/08-under-omen.jpg) |
| Codex | ![](screens/art/before-after/09-codex.jpg) |
| Closing record | ![](screens/art/before-after/10-closing.jpg) |

The record of an Attempt that completed the Ninth, a scene the press script gained in this pass: ![](screens/art/victory.jpg)

The Omens' plates, all 29: ![](screens/art/omen-plates.jpg)

The relics, all 180, by rarity: ![](screens/art/relics-1.jpg) ![](screens/art/relics-2.jpg) ![](screens/art/relics-3.jpg)

The stones and the devices: ![](screens/art/stones.jpg) ![](screens/art/devices.jpg)

## Tests

`npx vitest run`: 105 test files, 1,261 tests, all passing. `npm run build` (`tsc --noEmit` and the Vite build of the game, the press page and the art bible) passes. Both ran before every push of this pass.

The pictures are held to their rules by tests of their own, added in this pass:

- `omen-plates.test.ts`: every Omen has a plate, printed on its leaf with an accessible label, engraved the same way every time, within a size budget, in the inks and its one accent only (no gradient, filter or borrowed picture), with ids of its own for every copy; the plates arrive on their shelf after the game has started.
- `relic-objects.test.ts`: every relic is drawn, no two alike, each with exactly one peculiarity and one pin, in the nine inks (no ash, gradient or filter), the same every time; the drawings follow the game and keep each relic's place until they arrive.
- `device-art.test.ts`, `study-room.test.ts`, `shopkeeper-art.test.ts`, `oddities.test.ts`, `affliction-marks.test.ts`, `reading-sketch.test.ts`, `omen-table.test.ts`, `codex-art.test.ts`, `codex-shelf.test.ts`: the devices, the study, the Shopkeeper's moods, the oddities case, the Afflictions, the record's margin sketch, the table under each Omen, the Codex's pictures and margins, and the books' pictures following the game.
- `workshop-themes.test.ts` gained a test that each earned room keeps exactly one unexplained thing, in the nine inks and never in a gradient.
- `language.test.ts` reads the plates' margin notes and the Codex's margins with the same rules as the rest of the game's words.

## Performance

Every picture is drawn once from its seed and cached, and every decorative layer is `aria-hidden` with `pointer-events: none`. Motion stays a few frames at a time (a flame, a clapper, a needle), and reduced motion stills it.

The new art is a lot of authored SVG, so most of it follows the game rather than coming with it. What the game loads before its first screen, measured from `npm run build`:

| | script, raw | script, gzip |
|---|---|---|
| Before this pass | 925 kB | 308 kB |
| Now, at the first screen | 1,197 kB | 402 kB |
| Fetched after the game opens: the Omens' plates | 551 kB | 220 kB |
| the relics' drawings | 339 kB | 114 kB |
| the books' pictures | 153 kB | 57 kB |

The Omens' plates are engraved ahead of time, one at a time when the page has a moment, for the Omens that are coming, so an Omen's page does not stop to engrave its plate. Until the plates arrive an Omen shows its sign, and a page opened without them is set again when they come; a fetch that fails is tried again later. Until the relics' drawings or the books' pictures arrive, each one's place is kept and filled where it stands; while the relics' drawings cannot be fetched, the old medallions stand in. A failed fetch of either is tried again later too (the relics' on a later paint, the books' when a book is next opened), and what is on the page takes them in where it stands when they come.

## What a human illustrator would still improve

Everything above was drawn in code, by one hand working at the scale of a whole game in a short time. It is consistent and it is checked, but it is not the work of an illustrator who could spend a day on one picture. Where one would make the most difference:

- **The people in the plates.** The figures are built from a small set of posed bodies (`src/art/motifs.ts`) and their faces and hands are a few strokes. They act their part, but none has the gesture or the expression a drawn figure would; an illustrator redrawing the plates' people, keeping the compositions, would lift every plate.
- **The plates up close.** The scenes are composed and engraved, but several read as diagrams rather than drawings when opened large (the hand of the Empty Hand, the figures of the False Geometry), and some of their small things are smaller than they should be at the size the Omen's page shows a plate (about 460 pixels across in a 1440 × 900 window): the toad watching from the Alchemist's Folly's shelf is plain at twice that size and only a pair of eyes at it.
- **Relics at the rack's smallest size.** Every drawing is checked at 23 pixels and the ten weakest were drawn again, but at that size most are a silhouette and a color, and their jokes wait for a larger size: the Survivor's notch is a dark mark, the Changeling's nose a speck, the line Chalk drew round itself shows from about 52 pixels, and the Empty Throne's hole reads as somebody sitting in it. A hand-tuned set of small drawings would serve the packed rack better than the large drawing made small.
- **The four earned Workshop rooms** (the Orrery, the Magus's tent, the Séance and the Grimoire) are the older, flatter storybook pictures, each given one oddity but not drawn again. Beside the laboratory they look like another book.
- **Motion** is a few drawn states at a time (a flame, a clapper, a needle, the Shopkeeper's moods). Nothing is animated as a sequence of drawings.
- **Color.** Each plate takes one pigment and the rest of the game its nine inks. That restraint is the style, but a colorist could do more with the washes than the code does.

Things that were left as they were, on purpose or because they were there before:

- The first screen loads more script than it did (402 kB gzipped against 308 kB): the study, the stones, the Shopkeeper and his rooms are drawn as the game opens. The rest follows it.
- At 1,060 pixels wide and below the table is a single scrolling column, as it was before this pass.
- The Codex shows each Omen's sign, not its plate; the plate belongs to the moment the Omen is revealed.
- The Séance's speech passes over the painted "No" on its board, and a long ware card can cover a room's oddity. Both are decoration giving way to the ware.
