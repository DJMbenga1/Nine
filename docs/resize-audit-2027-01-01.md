# Ninefold at every size, 1 January 2027

Every screen of the Engraved and Painted Editions, looked at while its window changes size: the desktop app on Windows and a Mac, the browser, and phones and tablets turned round. Three rounds of looking and fixing.

## What decides a layout

- **No width between two layouts.** Browser zoom and Windows display scaling give the page sizes such as 1060.8px, which neither `max-width: 1060px` nor `min-width: 1061px` matches. An upper limit that meets a lower one ends at `.98px`.
- **One question for the engraved plate.** The table, the Workshop, the Codex and the Ledger all ask `(min-width: 880px) and (min-aspect-ratio: 5/4) and ((min-height: 561px) or (min-width: 1061px))`. `SHEET` in `src/view.ts` is the same words.
- **One question for the engraved pages.** Settings, preparation, the bag reveal, the opening, the pause and the closing record can scroll, so they are drawn on their plate only where it can be read: `(min-width: 1024px) and (min-height: 620px) and (min-aspect-ratio: 5/4)`. A smaller window has them in a column.
- **One container beside the board.** A window too small for the whole table, and not upright, has the board on the left and everything else in a container called `beside` (`src/compact.css`). Its rules ask for the container's width, so both editions share them.

`tests/resize.test.ts` holds all four.

## What was wrong

- **Table.** Windows of 1061 to 1240 wide, short windows and square ones cut the painted case off or ran its keys off the edge. An Omen pushed the hand off the screen. A long score, target or purse ran over its neighbour. The Crescendo plate, an Omen's name and the folded record lay on the board's points. End Measure could be below the window.
- **Table, while playing.** With End Measure showing, the painted table grew and shrank again at every action in a short window. On phones and tablets the slip with the last score and the relics' keys went while an action played, and the board and everything under them moved up and down again. An Affliction's countdown that broke into a second line on some turns moved the board by a few pixels. The line that says how to hurry an action stood at the foot of the page on phones, out of sight; it stands under the board now. On phones held sideways the Engraved one was cut by the foot of the window.
- **Workshop.** With a Proposition on offer and a long purse, the till lost a key at some widths. The Shopkeeper's words, the lamp, the Reserve key and Return to the board covered one another in short windows.
- **Pages.** Engraved settings and opening pages shrank to 8px type in low windows. On phones the Codex contents, the Ledger's rings, the Mastery table, the closing record and the study's news and small keys were cut off or covered one another.
- **iPhone.** Safari enlarged long lines when the phone was turned on its side, and left them so when it was turned back. The Engraved relic case grew by two thirds.
- **While resizing.** A tip, a forecast or a relic's question stayed where the old layout had been. A new layout, or a window maximized, under a resting mouse changed the ware picked out.
- **Desktop.** The window's smallest height was more than some screens have: 1080p at 200% leaves 540. The smallest size now gives way to the screen.

## Looking again

`scripts/resize` opens 22 screens of each edition, changes the window's size under each, and reports words and keys that are cut off, covered or out of reach. A report is a lead. The pictures decide.

```sh
npm run dev
node scripts/resize/saves.cjs saves.json
node scripts/resize/check.cjs chromium saves.json looked
node scripts/resize/sheets.cjs looked
```

**Actions → Ninefold at every size → Run workflow** does the same in the desktop app on Windows (at 100% and 150%) and on a Mac, in Edge, in Safari, in WebKit, and in Safari on a simulated iPhone 17 and iPad. The pictures are kept with the run for a week.

## Left as they are

- The painted board is larger beside its controls than in the full case, so it changes size at 650/651 high and 1060/1061 wide.
- An engraved window 1061 or more wide and narrower than 5:4 has a smaller board.
- The whole-room Workshops have small type in short, wide windows, and so has the First Game on a phone held sideways.
- The study's picture is cropped on phones and in square windows. On a phone under 400 high held sideways, the engraved menu covers the bells. Held upright, it does not.
- A page that changes layout does not keep its place in the scroll.
