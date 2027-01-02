import { describe, expect, it } from 'vitest';
import { numeralWidth, roman } from '../src/art';
import { noticeMarkup } from '../src/omenview';
import { keptMarkup, leaveMarkup, recordMarkup } from '../src/view';
import type { MeasureChallenge } from '../src/game/types';

// The suite runs without a page: what the sheets say is read from their source.
const { readFileSync } = await import('node:fs' as string);
const sheets = new Map<string, string>();
const read = (file: string): string => {
  if (!sheets.has(file)) sheets.set(file, (readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8') as string).replace(/\/\*[\s\S]*?\*\//g, ''));
  return sheets.get(file)!;
};

/** Every value the rules of exactly this selector give a property, in the order written. */
function values(file: string, selector: string, property: string): string[] {
  return [...read(file).matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    .filter((rule) => rule[1].trim().replace(/\s+/g, ' ') === selector)
    .flatMap((rule) => [...rule[2].matchAll(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+)`, 'g'))].map((one) => one[1].trim()));
}
const value = (file: string, selector: string, property: string): string => {
  const found = values(file, selector, property).at(-1);
  expect(found, `${selector} { ${property} }`).toBeTruthy();
  return found!;
};

/** A size as written, worked out for one numeral, in the unit the rule is written in. */
function sizeFor(css: string, round: number): number {
  const sum = css
    .replace(/var\(--len, 1\)/g, String(numeralWidth(round)))
    .replace(/ \* var\(--pu\)/g, '')
    .replace(/(\d)(px|cqi)/g, '$1')
    .replace(/calc\(/g, '(')
    .replace(/\b(min|max)\(/g, 'Math.$1(');
  expect(sum).toMatch(/^[\d\s.()+*/,Mathminx-]+$/);
  return Number(new Function(`return ${sum}`)());
}

const LAB = ':root.edition-engraved .den[data-theme="lab"]';
/** Each place with fixed room for a numeral: its size, the room it has, its size through the Ninth, and what else shares the line. */
const PLACES = [
  { name: "the engraved laboratory's field for the next Measure, before the rule", file: 'engraved/workshop-sheet.css', selector: `${LAB} .beyond .notice-measure b`, room: 53.4 - 5.6 - 2, low: 7.4, track: 0.4, words: 0 },
  { name: "the engraved laboratory's Start key, between its diamonds", file: 'engraved/workshop-sheet.css', selector: `${LAB} .lever`, room: 104 - 2 * 5, low: 7, track: 0.4, words: 7.43 },
  { name: "the Orrery's sun", file: 'workshops.css', selector: '.orrery-face b', room: 150 * 0.94, low: 56, track: 0, words: 0 },
  { name: "the Magus's sign", file: 'workshops.css', selector: '.den[data-theme="automaton"] .notice-measure b', room: 196 - 30, low: 30, track: 1.2, words: 0 },
  { name: "the Magus's Start plate", file: 'workshops.css', selector: '.den[data-theme="automaton"] .till .key.lever .lever-measure', room: 150 - 20, low: 18, track: 0.72, words: 0 },
  { name: "the inner ring of the engraved table's dial", file: 'engraved/table-sheet.css', selector: ':root.edition-engraved .instrument .measure-disc.beyond #round', room: 34, low: 15, track: 0, words: 0 },
  { name: 'the engraved record of an Attempt', file: 'engraved/record-sheet.css', selector: ':root.edition-engraved .end-screen .record-figures strong:has(small)', room: 90, low: 16, track: 0, words: 0 },
];
/** The letters' widest X, in ems, over the faces these places are set in. */
const EM = 0.79;

describe('a long Measure numeral', () => {
  it('is reckoned by its width, an I about half an X', () => {
    expect([1, 5, 8, 10, 38, 88, 188].map(numeralWidth)).toEqual([0.55, 1, 2.65, 1, 5.65, 6.65, 7.65]);
    // Nothing through the Ninth is wider than VIII.
    for (let n = 1; n <= 9; n += 1) expect(numeralWidth(n)).toBeLessThanOrEqual(numeralWidth(8));
  });

  for (const { name, file, selector, room, low, track, words } of PLACES) {
    it(`stays inside ${name}, at every Measure to CCC`, () => {
      const size = value(file, selector, 'font-size');
      for (let round = 1; round <= 300; round += 1) {
        const font = sizeFor(size, round);
        const letters = roman(round).length;
        expect(font * (words + EM * numeralWidth(round)) + track * letters, roman(round)).toBeLessThanOrEqual(room);
      }
      // As large as it ever was through the Ninth.
      for (let round = 1; round <= 9; round += 1) expect(sizeFor(size, round), roman(round)).toBe(low);
    });
  }

  it("is never set under 11px on the painted dial, which writes it on a band where the disc is small", () => {
    const size = value('style.css', '.measure-disc.beyond b', 'font-size');
    expect(size).toMatch(/^max\(11px, min\(22px, 58cqi \/ var\(--len, 1\)\)\)$/);
    expect(value('style.css', '.measure-disc.beyond b', 'background-color')).toBeTruthy();
    expect(value('engraved/table.css', ':root.edition-engraved .measure-disc.beyond b', 'background-color')).toBe('var(--leaf)');
  });
});

const measure = (round: number): MeasureChallenge => ({
  round, kind: 'affliction', severity: 'endless', omens: [], pale: null, afflictions: [], colorPoints: [], links: [], seals: [], overlay: null,
} as unknown as MeasureChallenge);
const clear = (round: number) => ({ ...measure(round), kind: 'clear' } as MeasureChallenge);

describe('the next Measure, in the Workshop', () => {
  it('reads as it always did through the Ninth', () => {
    const notice = noticeMarkup(clear(8), null, null, { target: '9500' });
    expect(notice).toContain('<span>Next</span><b>Measure VIII</b>');
    expect(notice).not.toContain('beyond');
    expect(leaveMarkup({ round: 7, workshop: 'lab' })).toContain('<span>Start <span class="lever-measure">Measure VIII</span></span>');
  });

  it('sets VIII, the widest before the Ninth, clear of the rule after it on the Engraved strip, and no other smaller', () => {
    const [, room] = readFileSync('src/engraved/workshop-sheet.css', 'utf8')
      .match(/\.notice-measure b \{ left: [^}]*?font: 400 min\(calc\(7\.4 \* var\(--pu\)\), calc\(([\d.]+) \* var\(--pu\) \/ var\(--len, 1\)\)\)/)!;
    const size = (round: number) => Math.min(7.4, Number(room) / numeralWidth(round));
    // Measured at 7.4: "Measure VIII" runs 43.2 and its spacing 4.8, from 5.6 to a rule at 53.4.
    expect(5.6 + 43.2 * size(8) / 7.4 + 4.8).toBeLessThan(51);
    for (const round of [1, 2, 3, 4, 5, 6, 7, 9]) expect(size(round), roman(round)).toBe(7.4);
  });

  it('gives the numeral a line of its own past the Ninth, and says how wide it is', () => {
    for (const round of [10, 30, 38, 188]) {
      const notice = noticeMarkup(clear(round), null, null, { target: '16.85T' });
      expect(notice).toMatch(/class="omen-notice [^"]*\bbeyond\b/);
      expect(notice).toContain(`<p class="notice-measure" style="--len:${numeralWidth(round)}"><span>Next Measure</span><b>${roman(round)}</b></p>`);
      expect(notice).toContain('style="--digits:6"');
      const key = leaveMarkup({ round: round - 1, workshop: 'automaton' });
      expect(key).toContain(`style="--len:${numeralWidth(round)}"`);
      expect(key).toContain(`Start Measure <span class="lever-measure">${roman(round)}</span>`);
      expect(key).toContain(`aria-label="Start Measure ${roman(round)}"`);
    }
  });

  it('sets a long target smaller, between its two rules', () => {
    const font = value('engraved/workshop-sheet.css', `${LAB} .notice-target b`, 'font');
    const [, full, share] = font.match(/min\(calc\(([\d.]+) \* var\(--pu\)\), calc\(([\d.]+) \* var\(--pu\) \/ var\(--digits, 1\)\)\)/)!.map(Number);
    // Figures are about half an em wide. The field runs from 53.4 to 84.85.
    for (let digits = 1; digits <= 9; digits += 1) expect(Math.min(full, share / digits) * 0.54 * digits, `${digits}`).toBeLessThan(29.5);
    expect(share / 5).toBeGreaterThan(full);
  });

  it("ends the Séance's notice above the board's numbers", () => {
    // Before the Ninth too, wherever a coming Omen is named.
    const seance = '.den.staged[data-theme="seance"] .omen-notice:is(.beyond, :has(.notice-later))';
    expect(value('workshops.css', `${seance} .notice-line`, 'flex-flow')).toBe('row wrap');
    expect(value('workshops.css', `${seance} .notice-head i`, '-webkit-line-clamp')).toBe('2');
    expect(value('workshops.css', `${seance} .notice-icons`, 'display')).toBe('none');
    expect(value('workshops.css', '.den.staged[data-theme="automaton"] .beyond .notice-icons', 'display')).toBe('none');
  });

  it('sets the rules of a long Affliction list closer, so their leaf opens inside the window', () => {
    // Before, six Afflictions carried the leaf up to 50px past the top of the Grimoire's and the Séance's windows.
    expect(value('workshops.css', '.den.staged .beyond .notice-rules', 'grid-template-columns')).toBe('minmax(0, 1fr) 170px');
    expect(parseFloat(value('workshops.css', '.den.staged .beyond .notice-kinds', 'font-size'))).toBeLessThan(16);
    expect(value('workshops.css', '.den.staged[data-theme="seance"] .beyond .notice-rules', 'width')).toBe('720px');
    expect(value('style.css', '.den:not(.staged) .beyond .notice-rules', 'max-height')).toBe('calc(100dvh - 190px)');
    expect(value('style.css', '.den:not(.staged) .beyond .notice-rules', 'overflow')).toBe('auto');
  });

  it('stops the leaf inside the window for the nine lines a late Measure can carry, and scrolls the rest', () => {
    // Six kinds of Seal and a Lock of each color are nine lines, which ran 35 to 61px past the window's edge in these rooms.
    expect(value('workshops.css', '.den.staged .beyond .notice-rules', 'overflow')).toBe('auto');
    // The room, in the stage's own px: up from the notice to the window's top, or down from it to the foot.
    for (const [room, most] of [['orrery', 490], ['seance', 458], ['grimoire', 607]] as const) {
      expect(parseFloat(value('workshops.css', `.den.staged[data-theme="${room}"] .beyond .notice-rules`, 'max-height')), room).toBeLessThan(most);
    }
  });

  it('gives a second line to the names of two Omens, so they leave room for the list and the Rules key', () => {
    expect(value('workshops.css', '.den.staged[data-theme="seance"] .notice-later', 'max-width')).toBe('268px');
    expect(value('style.css', ':root:not(.edition-engraved) .den:not(.staged) .beyond .notice-later', 'max-width')).toBe('250px');
  });

  it("keeps the counsel's key inside the window, and clear of the plate's number", () => {
    const magus = '.den[data-theme="automaton"] .counsel';
    expect(value('workshops.css', magus, 'position')).toBe('absolute');
    expect(parseFloat(value('workshops.css', magus, 'top'))).toBeGreaterThan(0);
    // The number's label takes the last 80px of the window, and the room is drawn at 0.74 of its size in the narrowest.
    expect(parseFloat(value('engraved/workshop.css', ':root.edition-engraved .den[data-theme="grimoire"] .den-bar', 'right'))).toBeGreaterThanOrEqual(80 / 0.74);
  });
});

describe('the record of an Attempt that went past the Ninth', () => {
  it('says when a figure is too long for its half of a phone', () => {
    const stats = (runScore: string) => ({ round: 188, endless: true, relics: [], mills: 0, doubles: 0, money: 0, stones: 12, inscriptions: 0, engravings: 0, victory: false, bestStone: null, chain: 0, runScore, highest: '1', omens: 0 });
    const model = { boardId: 'classic', instrumentId: 'astrolabe', challenge: { ended: null } };
    expect(recordMarkup(model as never, stats(`144${'0'.repeat(130)}`) as never)).toContain('<strong style="--digits:8" title=');
    expect(recordMarkup(model as never, stats('22166') as never)).toContain('<span>Total score</span><strong title=');
    expect(value('style.css', '.stats strong[style*="--digits"]', 'font-size')).toContain('var(--digits, 8)');
  });

  it('folds to a slip whose key makes way for the numeral at the foot of a small board', () => {
    const slip = (round: number) => keptMarkup({ folded: true, onward: 'shop', measure: { round, score: '9', target: '9' } } as never, 'The Classic');
    expect(slip(8)).toContain('<div class="kept-slip">');
    expect(slip(38)).toContain('<div class="kept-slip beyond">');
    expect(value('style.css', '.kept-slip.beyond', 'max-width')).toBe('100%');
    expect(value('style.css', '.kept-slip.beyond .key', 'white-space')).toBe('normal');
  });

  it("breaks the ledger's hundred-digit figures inside its page", () => {
    expect(value('keeper.css', '.keeper-page p', 'overflow-wrap')).toBe('anywhere');
  });


  it('says how wide its numeral is', () => {
    const stats = { round: 38, endless: true, relics: [], mills: 0, doubles: 0, money: 0, stones: 12, inscriptions: 0, engravings: 0, victory: false, bestStone: null, chain: 0, runScore: '1', highest: '1', omens: 0 };
    const model = { boardId: 'classic', instrumentId: 'astrolabe', challenge: { ended: null } };
    expect(recordMarkup(model as never, stats as never)).toContain(`<strong style="--len:${numeralWidth(38)}">XXXVIII <small>beyond the Ninth</small></strong>`);
  });
});
