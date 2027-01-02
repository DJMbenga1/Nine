import { describe, expect, it } from 'vitest';
import { clearMeasure } from '../src/game/challenge';
import { plateMarkup } from '../src/omenview';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync, readdirSync } = await import('node:fs' as string);
const src = new URL('../src/', import.meta.url);
const files = (readdirSync(src, { recursive: true }) as string[]).filter((name) => /\.(css|ts)$/.test(name));
const source = (path: string): string => readFileSync(new URL(path, src), 'utf8');

describe('every window size has a layout', () => {
  // Browser zoom and Windows display scaling make widths such as 1060.8px, which neither
  // max-width: 1060px nor min-width: 1061px matches.
  it('leaves no fraction of a pixel between two breakpoints', () => {
    const from = new Set<string>();
    const upTo: { file: string; side: string; size: number }[] = [];
    for (const file of files) {
      for (const [, end, side, size] of source(file).matchAll(/\((min|max)-(width|height): ?([\d.]+)px\)/g)) {
        if (end === 'min') from.add(side + Number(size));
        else upTo.push({ file, side: side!, size: Number(size) });
      }
    }
    expect(upTo.length).toBeGreaterThan(100);
    expect(upTo.filter(({ side, size }) => from.has(side + (size + 1)))).toEqual([]);
  });

  // The Engraved Edition draws each page once as a whole plate and once in a column. Two sheets that disagree
  // on which of the two a window has would mix them: half a plate, with the other half's sizes.
  it('asks for the engraved plate in one way everywhere', () => {
    const plate = '(min-width: 880px) and (min-aspect-ratio: 5/4) and ((min-height: 561px) or (min-width: 1061px))';
    const asked = files.filter((file) => file.endsWith('.css')).flatMap((file) =>
      [...source(file).matchAll(/@media ?([^{]*\(min-width: 880px\) and \(min-aspect-ratio: 5\/4\)[^{]*)\{/g)].map((found) => ({ file, query: found[1]!.trim().replace('not all and ', '') })));
    expect(asked.length).toBeGreaterThan(15);
    // The lesson's leaf is as tall as its words, so it alone asks for a little more height.
    expect(asked.filter(({ query }) => query !== plate).map(({ file }) => file)).toEqual(['lesson.css']);
    expect(source('view.ts')).toContain(`const SHEET = '${plate}';`);
  });

  // The pages can scroll, so a low window has them in a column, in type of its own size, where the table
  // would shrink them to the plate's. All of a page's sheets have to agree on that too.
  it('asks for the engraved pages in one way, where their type can be read', () => {
    const page = '(min-width: 1024px) and (min-height: 620px) and (min-aspect-ratio: 5/4)';
    for (const sheet of ['settings', 'preparation', 'reveal', 'pages', 'record']) {
      const asked = [...source(`engraved/${sheet}-sheet.css`).matchAll(/@media ?([^{]*aspect-ratio[^{]*)\{/g)].map((found) => found[1]!.trim().replace('not all and ', ''));
      expect(asked.length, sheet).toBeGreaterThan(0);
      expect(asked.filter((query) => query !== page), sheet).toEqual([]);
    }
    for (const sheet of ['degree.css', 'practitioner.css', 'keeper.css', 'engraved/base.css']) expect(source(sheet), sheet).toContain(page);
  });
});

describe('the table with its board beside everything else', () => {
  const compact = source('compact.css');

  it('is one container, laid by the window, so its rules need no window of their own', () => {
    expect(compact.match(/container: beside( board-table)? \/ inline-size/g)!.length).toBeGreaterThanOrEqual(2);
    expect(compact).toContain('@container beside (min-width: 0px)');
    expect(source('stone-ui.css')).toContain('@container beside (min-width: 0px)');
  });

  it('leaves the painted case only a window it fits, on either side of every limit', () => {
    // Beside up to 1060 wide, and on any wider window under 651 high. The case has the rest.
    expect(compact).toContain('@media (min-width: 660px) and (max-width: 1060.98px) and (min-height: 561px), (min-width: 1061px) and (max-height: 650.98px)');
  });
});

describe('the record of a Measure on a small Painted board', () => {
  it('keeps its two keys in one row, so the purse total stays in view above them', () => {
    const narrow = source('style.css').split('@container (max-width: 343.98px) {')[1];
    expect(source('style.css')).toMatch(/@media \(min-width: 660px\) \{\s*:root:not\(\.edition-engraved\) \.kept-sheet \{ container-type: inline-size; \}/);
    expect(narrow).toMatch(/^\s*:root:not\(\.edition-engraved\) \.kept-keys \{ display: grid; grid-template-columns: auto auto;/);
    // With a scrollbar that takes its own width, two pixels too many would wrap the lines and hide the total again.
    expect(narrow).toMatch(/\.kept-body \{ padding-bottom: 3px; \}/);
    // On the narrowest sheets two formations share one line, and three close up.
    expect(narrow.split('@container (max-width: 299.98px) {')[1]).toMatch(/\.kept-formations \{ font-size: 15px; line-height: 1\.15; \}/);
    // The way down to a Deeper Measure is a third key, and has a row of its own.
    expect(narrow).toMatch(/\.kept-keys #dp-wager \{ grid-column: 1 \/ -1;/);
  });

  it('keeps the words of each key inside it, whichever of its three names the way on has', () => {
    const narrow = source('style.css').split('@container (max-width: 343.98px) {')[1];
    const key = narrow.match(/:root:not\(\.edition-engraved\) #world \.kept-keys \.key \{([^}]*)\}/)![1];
    expect(key).toContain('white-space: normal;');
    // Never narrower than its longest word, and with #world above it, so the larger type of compact.css does not win.
    expect(key).not.toContain('min-width');
    expect(key).toContain('font-size: 13px;');
    expect(source('compact.css')).toMatch(/\n\s*#world \.instrument \.kept-keys \.key \{[^}]*font-size: 15px;/);
  });
});

describe('a coming Omen named on the next Measure’s strip', () => {
  const style = source('style.css');
  const rooms = source('workshops.css');
  /** What the blocks for exactly these windows say, from a sheet as it is written. */
  const within = (sheet: string, query: string): string =>
    [...sheet.matchAll(/@media ([^{]+) \{((?:[^{}]|\{[^{}]*\})*)\}/g)].filter((found) => found[1] === query).map((found) => found[2]).join('');
  const tablet = '(min-width: 721px) and (max-width: 879.98px)';

  it('has a line of its own on a tablet, so the heading and the Afflictions keep theirs', () => {
    // Before, its name took the strip's width on any window over 720: at 744 wide the heading had 1px of it, and the list broke inside its words.
    expect(within(style, tablet)).toContain('.notice-line > .notice-later { order: 4; flex-basis: 100%; padding: 4px 0; }');
    expect(within(style, tablet)).toContain('.notice-line:has(> .notice-later) { flex-wrap: wrap; }');
    // The words take what the first line has left, and run on to a second line in it rather than move down whole.
    expect(within(style, tablet)).toContain('.notice-line:has(> .notice-later) > .notice-summary { flex-basis: 0; }');
  });

  it('stays beside them from 880px, where the window holds the whole room and a second row would make it scroll', () => {
    expect(within(style, '(min-width: 880px) and (max-width: 1060.98px)')).toContain('.den .omen-notice:not(.beyond) .notice-later { max-width: 254px; }');
    // With the icons and "Measure VIII" the heading was still cut up to 976px.
    expect(within(style, '(min-width: 880px) and (max-width: 999.98px)')).toContain('.den .omen-notice:not(.beyond):has(.notice-later) .notice-icons { display: none; }');
  });

  it('keeps to one row beyond the Ninth, where the icons are gone already', () => {
    const rules = within(style, tablet).split('\n').filter((line) => line.includes('.notice-line'));
    expect(rules).toHaveLength(4);
    for (const rule of rules) expect(rule).toContain('.omen-notice:not(.beyond) > .notice-line');
    expect(within(style, '(min-width: 721px) and (max-width: 1060.98px)')).toContain('.den .beyond .notice-later { max-width: 250px; }');
  });

  it('shares the height of the lab’s strip from 1061px, where the strip stands beside him and a taller one would make the stand scroll', () => {
    // Before, two Omens' names left the heading 0 to 125px of it up to 1440 wide, and the list fewer than it needs up to 1536.
    const lab = ':where(.den:not(.staged) .omen-notice:not(.beyond):has(.notice-later))';
    const desk = within(style, '(min-width: 1061px)');
    expect(desk).toContain(`${lab} .notice-line { padding-block: 1px; }`);
    expect(desk).toMatch(/\.notice-head i \{[^}]*-webkit-line-clamp: 2;[^}]*white-space: normal; \}/);
    expect(within(style, '(min-width: 1061px) and (max-width: 1259.98px)')).toContain(`${lab} .notice-target { grid-row: 2; }`);
    // The engraved plate has its own: a second line for the list, and room for both beside a shorter key.
    const plate = source('engraved/workshop-sheet.css');
    expect(plate).toMatch(/\.notice-line:has\(\.notice-later\) \.notice-head i \{[^}]*-webkit-line-clamp: 2;[^}]*white-space: normal; \}/);
    expect(plate).toMatch(/\.notice-line:has\(\.notice-later\) \.more-board \{ display: none; \}/);
  });

  it('holds the longest names, those of an Omen asked to the Ninth at Degree XVIII, in two lines', () => {
    // "and The Great Forgetting" is 173px wide, 162px in the narrowest strip, and the sign and the space beside it take 49px, or 12px without the sign.
    // A third line made the strip 77px tall, and ran through the frame of the engraved plate.
    const limit = (query: string) => Number(within(style, query).match(/:where\(\.den:not\(\.staged\) \.omen-notice:not\(\.beyond\)\) \.notice-later \{ max-width: (\d+)px;/)![1]);
    expect(limit('(min-width: 1061px)')).toBeGreaterThanOrEqual(173 + 49);
    expect(limit('(min-width: 1061px) and (max-width: 1389.98px)')).toBeGreaterThanOrEqual(173 + 12);
    expect(limit('(min-width: 1061px) and (max-width: 1259.98px)')).toBeGreaterThanOrEqual(162 + 12);
    // There "and The Alchemist's Folly" is the widest, 53.6 units of the plate. The strip is 272.7 across, inside its frame.
    const field = source('engraved/workshop-sheet.css').match(/\.notice-line > \.notice-later \{[^}]*inset: calc\(1 \* var\(--pu\)\) calc\(([\d.]+) \* var\(--pu\)\) calc\(1 \* var\(--pu\)\) calc\(([\d.]+) \* var\(--pu\)\);[^}]*padding: 0 calc\(([\d.]+) \* var\(--pu\)\);/)!.slice(1).map(Number);
    expect(272.7 - field[0] - field[1] - 2 * field[2] - 0.4).toBeGreaterThanOrEqual(53.6);
  });

  it('lets the icons go only for the lists that need their room', () => {
    const lab = ':where(.den:not(.staged) .omen-notice:not(.beyond):has(.notice-later)) .notice-icons';
    expect(within(style, '(min-width: 1061px) and (max-width: 1559.98px)')).toContain(`${lab}:has(> :nth-child(4)) { display: none; }`);
    expect(within(style, '(min-width: 1061px) and (max-width: 1439.98px)')).toContain(`${lab}:has(> :nth-child(3)) { display: none; }`);
    expect(style).not.toContain(`${lab} { display: none; }`);
  });

  it('takes the round ends off the strips that have them', () => {
    for (const room of ['orrery', 'seance']) {
      expect(within(rooms, tablet), room).toContain(`.den[data-theme="${room}"] .omen-notice:not(.beyond) > .notice-line:has(> .notice-later) { border-radius: 14px;`);
    }
  });
});

describe('a mouse that has not moved', () => {
  it('neither picks out the ware nor opens the tip that a new window size puts under it', () => {
    const view = source('view.ts');
    // Chromium fires pointerover before resize, so both look at the window's size.
    expect(view).toMatch(/window\.addEventListener\('resize', \(\) => \{\s+noticeWindow\(\);/);
    expect(view).toMatch(/root\.addEventListener\('pointerover', \(event\) => \{\s+if \(event\.pointerType === 'touch'\) return;\s+noticeWindow\(\);/);
    expect(view).toContain('if (!awaitTipMotion) overWare(event);');
    // Windows sends a move of its own when the window goes to another place under the mouse. Its place on the screen tells.
    expect(view).toContain('pointerAt = { x: event.screenX, y: event.screenY };');
    expect(view).toMatch(/noticeWindow\(\);\s+if \(atRest\(event\)\) return;/);
    // The first move afterwards does both.
    expect(view).toMatch(/awaitTipMotion = false;\s+if \([^\n]+\) \{\s+pointerTip\(event\);\s+if \(atDen\) overWare\(event\);/);
  });
});

describe('a table closed up for End Measure and the relics’ keys', () => {
  it('stays so while an action plays and both of them are away', () => {
    expect(source('view.ts')).toMatch(/if \(!next\.animating\) \{\s+const table = [^\n]+\n\s+table\?\.classList\.toggle\('can-end', next\.canEndRound\);/);
    expect(source('style.css')).toContain('.table.can-end #end-round[hidden] { display: inline-flex; visibility: hidden; }');
    for (const file of ['style.css', 'compact.css']) expect(source(file)).not.toMatch(/:has\(#end-round:not\(\[hidden\]\)|:has\([.#]relic-tray:not\(\[hidden\]\)/);
  });
});

describe('a board that stands still while an action plays', () => {
  const style = source('style.css');
  it('keeps the last score’s place from the first action on, and the relic keys’ room', () => {
    expect(style).toContain('.reckon-slip[hidden] { display: inline-block; visibility: hidden; }');
    expect(source('view.ts')).toContain('hidden><i>&nbsp;</i> <b>&nbsp;</b></button>');
    expect(style).toContain('.relic-tray[hidden] { visibility: hidden; }');
    expect(style).toContain('.table:not(.tray-out) .relic-tray[hidden] { display: none; }');
    expect(source('view.ts')).toMatch(/if \(next\.animating\) \{\s+if \(!trayKey\) return;\s+trayKey = 'away';/);
  });
  it('keeps the Affliction’s plate as tall on every turn of its countdown, whatever signs stand beside it', () => {
    const rooms = new Set<string>();
    for (let steps = 0; steps < 6; steps += 1) {
      const html = plateMarkup({ ...clearMeasure(4), kind: 'affliction', unstable: [2], alternating: [4], steps });
      const [, room, said] = html.match(/<i class="plate-turn" data-room="([^"]+)"><span>([^<]+)<\/span><\/i>/)!;
      expect(said.length).toBeLessThanOrEqual(room.length);
      rooms.add(room);
    }
    expect([...rooms]).toEqual(['opens in 3 · now green']);
    expect(style).toContain('.plate-turn > span, .plate-turn::after { grid-area: 1 / 1; }');
    expect(style).toContain('.plate-turn::after { content: attr(data-room); visibility: hidden; }');
  });
  it('says how to hurry an action right under the board, not under what stands below it', () => {
    // An area without an end reaches to the edge of the whole grid for what is placed absolutely.
    expect(style).toMatch(/\n\.hurry-hint \{[^}]*position: absolute;[^}]*grid-area: 1 \/ 1 \/ 2 \/ 2;/);
    expect(style).toContain('.instrument .stage :is(.frame, .hurry-hint) { grid-area: 2 / 1 / 3 / 2; }');
    expect(source('engraved/table-sheet.css')).toMatch(/\.instrument \.hurry-hint \{[^}]*grid-area: auto;/);
  });
  it('does not take the relics’ room for the Omen’s ornament or the lesson while an action plays', () => {
    const sheet = source('engraved/table-sheet.css');
    expect(sheet).toMatch(/\.table:not\(\.tray-out\) \.instrument:has\(\.relic-tray\[hidden\]\)[^{]*\.omen-foot \{/);
    expect(sheet.match(/body:has\(\.table:not\(\.tray-out\) \.relic-tray\[hidden\]\)[^{]*#lesson-note/g)).toHaveLength(2);
  });
});

describe('a phone turned on its side and back', () => {
  it('keeps the size of its type, which iOS would otherwise enlarge for good', () => {
    expect(source('style.css')).toContain('html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }');
    expect(source('../concepts/the-first-game/index.html')).toContain('-webkit-text-size-adjust:100%');
  });
});
