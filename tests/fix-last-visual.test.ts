import { describe, expect, it } from 'vitest';
import { tagBack } from '../src/art/bellwork';
import { INK } from '../src/art/palette';
import { schoolScene } from '../src/art/school';
import { ashMarks } from '../src/ashTable';
import { BELLS } from '../src/fourthBell';
import { boardOf, withCrooked } from '../src/game/board';

// The suite runs without a page: what the sheets say is read from their source.
const { readFileSync } = await import('node:fs' as string);
const read = (file: string): string => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

type Rule = { media: string[]; selector: string; body: string };

/** Every rule of a sheet with the media queries it stands in, in the order written. */
function rules(css: string, media: string[] = []): Rule[] {
  const found: Rule[] = [];
  let from = 0;
  while (from < css.length) {
    const open = css.indexOf('{', from);
    if (open < 0) break;
    const head = css.slice(from, open).replace(/^[\s\S]*;/, '').trim();
    let depth = 1;
    let at = open + 1;
    for (; depth > 0; at += 1) depth += css[at] === '{' ? 1 : css[at] === '}' ? -1 : 0;
    const body = css.slice(open + 1, at - 1);
    if (/^@(media|supports|layer)/.test(head)) found.push(...rules(body, [...media, head]));
    else if (!head.startsWith('@')) found.push({ media, selector: head.replace(/\s+/g, ' '), body });
    from = at;
  }
  return found;
}

const sheets = new Map<string, Rule[]>();
const sheet = (file: string): Rule[] => {
  if (!sheets.has(file)) sheets.set(file, rules(read(file)));
  return sheets.get(file)!;
};

/** The last value a sheet gives a property for exactly this selector, in a media query holding these words (or in any). */
function value(file: string, selector: string, property: string, query = ''): string | null {
  const bodies = sheet(file).filter((rule) => rule.selector === selector && (!query || rule.media.some((one) => one.includes(query)))).map((rule) => rule.body).join(';');
  return [...bodies.matchAll(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+)`, 'g'))].at(-1)?.[1].trim() ?? null;
}

describe('the painted relic tray', () => {
  it('is held to the window in one column, where the table takes its width from what stands in it', () => {
    const width = value('style.css', ':root:not(.edition-engraved) .instrument .stage .relic-tray', 'max-width', '(max-width: 1060.98px) and (min-height: 561px)')!;
    const [, edge] = width.match(/^min\(100vw - (\d+)px, max\(480px, var\(--face\) \+ 44px\)\)$/)!.map(Number);
    // The room's edge, the instrument's own, and the frame's on either side.
    expect(edge).toBeGreaterThanOrEqual(60);
  });

  it('shows the words, the keys beside them and a row of choices in the room beneath a laptop’s board', () => {
    const cramped = '.relic-tray.cramped';
    const grid = `${cramped}.asking, ${cramped}.stone-picker`;
    expect(value('style.css', grid, 'display')).toBe('grid');
    expect(value('style.css', grid, 'grid-template-columns')).toBe('auto auto');
    expect(value('style.css', `${cramped}.asking > :is(.choices, .book-pages), ${cramped}.stone-picker > .choices`, 'order')).toBe('2');
    // Next and Cancel, then a choice, with what lies round them: 74px is the room at 1366x768.
    const edge = parseFloat(value('style.css', cramped, 'padding-block')!);
    const gap = parseFloat(value('style.css', grid, 'gap')!);
    expect(edge + 30 + gap + 32 + edge).toBeLessThanOrEqual(74);
  });

  it('keeps the other relics’ keys behind the choices', () => {
    const [waiting] = sheet('style.css').filter((rule) => rule.selector.startsWith('.relic-tray.cramped > .tray-row.waiting'));
    expect(waiting.body).toContain('order: 3');
    const view = read('view.ts');
    expect(view).toContain("const waiting = row(tray.keys.filter((key) => !own.includes(key)), ' waiting');");
    expect(view).toContain('`${pages}${waiting}${row(own)}${prompt}${choices}`');
    // The engraved tray scrolls as well, so there they are written after the choices, and stand after them.
    expect(view).toMatch(/\$\{choices\}\$\{beside \? [^\n]+\$\{waiting\}`\n/);
    const [choices, others] = [':is(.choices, .book-pages)', '.tray-row.waiting'].map((what) => Number(value('engraved/table.css', `:root.edition-engraved .relic-tray.asking > ${what}`, 'order')));
    expect(others).toBeGreaterThan(choices);
  });

  it('keeps its room when a Degree takes a row above the board', () => {
    const on = '.instrument:has(.degree-live:not([hidden]))';
    expect(value('style.css', '.instrument', '--degree-row')).toBe('0px');
    expect(sheet('style.css').find((rule) => rule.selector === on && !rule.media.length)!.body).toContain('--degree-row: 26px');
    // On a short window the row is taller, and the board stands at the top beside the side columns.
    expect(value('style.css', on, '--degree-row', 'max-height: 760px')).toBe('40px');
    expect(value('style.css', ':root:not(.edition-engraved) .instrument .stage', 'align-items', '(max-height: 760px) and (min-width: 1061px)')).toBe('start');
    const wide = sheet('style.css').filter((rule) => /(^|\s)\.instrument$/.test(rule.selector) && /--face:/.test(rule.body)
      && (!rule.media.length || rule.media.some((one) => one.includes('(max-height: 760px) and (min-width: 1061px)'))));
    expect(wide.length).toBeGreaterThanOrEqual(3);
    for (const rule of wide) expect(rule.body).toMatch(/--face: min\(calc\(100vh - \d+px - var\(--degree-row\)\)/);
  });
});

describe('the engraved table', () => {
  it('prints the Afflictions in light ink on an Omen’s black board', () => {
    const night = read('engraved/omen-night.css');
    const layer = night.slice(night.indexOf('.challenge-layer {'), night.indexOf('.ash-line.drawn'));
    const [lines, fills, gap] = layer.split('!important').map((rule) => rule.replace(/\s+/g, ' '));
    for (const kind of ['sealed', 'severance', 'dormant', 'fracture', 'binding', 'alternating', 'locked']) expect(lines).toContain(`.${kind}`);
    expect(lines).toMatch(/fill: none; stroke: rgb\(29, 22, 16\).*\{ stroke: var\(--print\)/);
    expect(fills).toMatch(/\.fracture.*fill: rgb\(29, 22, 16\); stroke: none.*\{ fill: var\(--print\)/);
    expect(gap).toMatch(/\.severance .*\{ stroke: var\(--mark\)/);
    expect(night).toMatch(/\.ash-line\.drawn \{ stroke: #999; \}/);
  });

  it('stands the word Purse over the amount at every width of the sheet', () => {
    expect(value('engraved/table-sheet.css', ':root.edition-engraved .instrument .purse', 'grid-auto-flow')).toBe('row');
  });
});

describe('The Firmament under the Omens nobody counts', () => {
  const board = boardOf('firmament');
  const arc = board.mills.findIndex((mill) => board.points[mill[0]].ring === board.points[mill[2]].ring);
  const spoke = board.mills.findIndex((mill) => board.points[mill[0]].ring !== board.points[mill[2]].ring);

  it('draws The Unfinished Figure round its rings and straight across them', () => {
    const [round, across] = [...ashMarks({ lines: [arc, spoke, arc, spoke], done: [false, false, false, false], count: 0 }, undefined, board)
      .matchAll(/ d="([^"]+)"/g)].map((found) => found[1]);
    const ends = board.mills[arc].map((pos) => board.points[pos]);
    const radius = Math.hypot(ends[1].x - 50, ends[1].y - 50);
    const [, wide, high, sweep] = round.match(/A([\d.]+) ([\d.]+) 0 (0 1) /)!;
    expect(Number(wide)).toBeCloseTo(radius, 6);
    expect(Number(high)).toBeCloseTo(radius, 6);
    expect(sweep).toBe('0 1');
    expect(across).not.toContain('A');
    expect(across.match(/L/g)).toHaveLength(2);
  });

  it('writes what The Afterimage holds on the ring, and not inside it', () => {
    const [, left, top] = ashMarks(undefined, { [arc]: '120' }, board).match(/left:([\d.]+)%;top:([\d.]+)%/)!.map(Number);
    const at = board.points[board.mills[arc][0]];
    expect(Math.hypot(left - 50, top - 50)).toBeCloseTo(Math.hypot(at.x - 50, at.y - 50), 6);
  });
});

it('writes what The Afterimage holds on a crooked line too, and shows every sum where lines share a place', () => {
  for (const id of ['classic', 'firmament'] as const) {
    const board = boardOf(id);
    const crooked = withCrooked(board);
    const held = Object.fromEntries(crooked.mills.map((_, line) => [line, String(1000 + line)]));
    const marks = ashMarks(undefined, held, board);
    expect(marks.match(/class="ash-sum"/g)).toHaveLength(crooked.mills.length);
    const places = [...marks.matchAll(/class="ash-sums[^"]*" style="([^"]+)"/g)].map((found) => found[1]);
    expect(places.length).toBeLessThan(crooked.mills.length);
    expect(new Set(places).size).toBe(places.length);
  }
});

it('covers none of its figures with the plate of another sum on a phone', () => {
  // The Nexus after ten actions, on a face 310px wide (a phone of 390px). A figure is half as wide as its type is high.
  const marks = ashMarks(undefined, { 10: '60', 14: '15', 61: '20', 62: '20', 63: '45', 64: '33', 65: '45' }, boardOf('nexus'));
  const crowded = '.ink:has(.ash-sum + .ash-sum) .ash-sum';
  const [size, face] = [11, 310];
  const [high, wide] = value('tenth.css', crowded, 'padding')!.split(' ').map((side) => 2 * size * parseFloat(side) + 2);
  const line = size * Number(value('tenth.css', crowded, 'line-height'));
  expect(value('tenth.css', `${crowded}s`, 'gap')).toBe('0');
  const plates = [...marks.matchAll(/class="ash-sums( upright)?" style="left:([\d.]+)%;top:([\d.]+)%">(.*?)<\/span><\/span>/g)].flatMap(([, upright, left, top, sums]) =>
    [...sums.matchAll(/>(\d+)/g)].map(([, sum], i, all) => {
      const [width, height] = [size * sum.length / 2, line + high];
      const along = i - (all.length - 1) / 2;
      return { x: face * Number(left) / 100 + (upright ? along * (width + wide) : 0), y: face * Number(top) / 100 + (upright ? 0 : along * height), width, height };
    }));
  expect(plates).toHaveLength(7);
  plates.forEach((under, i) => plates.slice(i + 1).forEach((over) => {
    const x = (under.width + over.width + wide) / 2 - Math.abs(under.x - over.x);
    const y = (size * 0.66 + over.height) / 2 - Math.abs(under.y - over.y);
    expect(Math.min(x, y)).toBeLessThan(1.5);
  }));
});

describe('what ran over what', () => {
  it('keeps the words of the opened case inside its frame on a phone', () => {
    expect(value('style.css', '.case-list', 'grid-template-columns')).toContain('minmax(min(300px, 100%), 1fr)');
    expect(value('style.css', '.reckon-sheet.case-sheet', 'padding-inline', 'max-width: 560px')).toBe('20px');
  });

  it('says that the opened case goes on below with reduced motion too', () => {
    const note = ':root.edition-engraved .overlay .case-sheet::after';
    // Stillness takes every animation away. This one only shows and hides the words, as the list is scrolled.
    expect(value('style.css', ':root[data-motion="still"] *, :root[data-motion="still"] *::before, :root[data-motion="still"] *::after', 'animation')).toBe('none !important');
    expect(value('engraved/ledger-sheet.css', note, 'animation')).toBe('eg-catchword linear both !important');
    expect(value('engraved/ledger-sheet.css', note, 'animation-timeline')).toBe('--specimens !important');
    expect(read('engraved/ledger-sheet.css').match(/@keyframes eg-catchword \{([^}]*\}[^}]*\})/)![1]).not.toMatch(/transform|translate|scale|rotate/);
  });

  it('leaves a relic’s choice more of the engraved laboratory’s shelf when one row is set apart on it', () => {
    const lab = ':root.edition-engraved .den[data-theme="lab"]';
    const units = (selector: string) => ['top', 'max-height'].map((property) => parseFloat(value('engraved/workshop-sheet.css', selector, property)!.match(/calc\(([\d.]+) \* var\(--pu\)\)/)![1]));
    const [full, one] = [units(`${lab} .with-bonus ~ .den-relics`), units(`${lab} .with-bonus:not(:has(.bonus-wares > :nth-child(3))) ~ .den-relics`)];
    expect(one[0] + one[1]).toBe(full[0] + full[1]);
    expect(one[1]).toBeGreaterThanOrEqual(42);
  });

  it('fits two painted Omens and their rules in a window of 861 to 1107px', () => {
    const plate = '.omen-page.with-plate.together .omen-plate';
    const width = value('style.css', plate, 'width', '(min-width: 861px) and (max-width: 1107px)')!;
    const [, rest] = width.match(/\(100vw - (\d+)px\) \/ 2/)!.map(Number);
    // The overlay's edges, the page's own, the gaps, and at least 280px of words.
    expect(rest).toBeGreaterThanOrEqual(280 + 34 + 14 + 26 + 34 + 48);
    expect(value('style.css', plate, 'height', '(min-width: 861px) and (max-width: 1107px)')).toBe('auto');
  });

  it('hangs an Omen’s ribbon clear of the Seal’s count', () => {
    const ribbon = ':root:not(.edition-engraved) .instrument:has(.degree-live:not([hidden])) .board-omen:not([hidden])';
    expect(value('style.css', ribbon, 'translate', 'min-width: 1061px')).toBe('-50% -25%');
  });

  it('gives the seed of a pictured record a line under its keys', () => {
    expect(value('style.css', '.certificate.pictured .record-seed', 'position')).toBe('static');
  });

  it('writes the four counts of an opened bag smaller on a phone', () => {
    expect(value('style.css', '.heap-count b', 'font-size', 'max-width: 400px')).toBe('22px');
    expect(value('style.css', '.heap-count span', 'font-size', 'max-width: 400px')).toBe('16px');
  });
});

describe('the mysteries’ pages', () => {
  it('keeps a mark on an empty point nearer to it than to the next ring', () => {
    const note = ':not(.tablet-strip) > .paper-board .paper-point:not(:has(svg)) .paper-note';
    const [right, bottom] = [value('copyists.css', note, 'right'), value('copyists.css', note, 'bottom')].map((edge) => parseFloat(edge!));
    // Past the middle of the key, so clear of the dot, and well inside its edge.
    for (const edge of [right, bottom]) {
      expect(edge).toBeGreaterThan(55);
      expect(edge).toBeLessThan(75);
    }
    expect(value('copyists.css', note, 'left')).toBe('auto');
  });

  it('lays the tablet’s numbers over the rings', () => {
    expect(value('school.css', '.tablet-strip .paper-point:has(.paper-note)', 'z-index')).toBe('1');
  });

  it('breaks a long word another player wrote, and never a numeral on its key', () => {
    expect(value('bell.css', '.bell-page', 'overflow-wrap')).toBe('anywhere');
    expect(value('copyists.css', '.bell-page .dispute-index button', 'overflow-wrap')).toBe('normal');
  });

  it('gives the panel under a room downstairs its whole width', () => {
    expect(value('bell.css', '.screen.below', 'place-items')).toBe('normal');
  });

  it('inks the empty hook on the painted tag, and gilds the numerals on the painted desks', () => {
    const hook = tagBack(BELLS.slice(0, 5).map((bell) => bell.weight)).match(/<path d="[^"]*q0 [^>]*stroke-linecap="round"[^>]*>/)![0];
    expect(hook).toContain(INK.lacquer);
    expect(hook).not.toContain(INK.brass);
    const numerals = [...schoolScene(3, false).matchAll(/<text [^>]*>[IVX]+<\/text>/g)].map((found) => found[0]);
    expect(numerals.length).toBeGreaterThanOrEqual(9);
    for (const numeral of numerals) expect(numeral).toContain(`fill="${INK.brass}"`);
  });
});

describe('small marks', () => {
  it('prints the coins at a relic’s foot in ink on the engraved leaf, the paid ones filled', () => {
    const coin = ':root.edition-engraved .mark-coin';
    expect(value('engraved/table.css', coin, 'border-color')).toBe('var(--print)');
    expect(value('engraved/table.css', `${coin}.paid`, 'background')).toBe('var(--print)');
  });

  it('shows only the controller’s own button in a hint, whatever size a sheet gives its letter', () => {
    expect(value('pad.css', ':root.using-pad kbd[data-pad]', 'font-size')).toBe('0 !important');
  });
});
