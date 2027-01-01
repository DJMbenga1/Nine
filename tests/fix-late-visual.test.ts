import { describe, expect, it } from 'vitest';
import app from '../concepts/the-first-game/source/app.js?raw';
import built from '../concepts/the-first-game/index.html?raw';
import { egStudyScene } from '../src/art/engraved/plates/study';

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
    if (/^@(media|container|supports|layer)/.test(head)) found.push(...rules(body, [...media, head]));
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
const inside = (rule: Rule, query: string) => rule.media.some((one) => one.includes(query));

/** The last value a sheet gives a property for exactly this selector, in a media query holding these words (or in any). */
function value(file: string, selector: string, property: string, query = ''): string | null {
  const bodies = sheet(file).filter((rule) => rule.selector === selector && (!query || inside(rule, query))).map((rule) => rule.body).join(';');
  return [...bodies.matchAll(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+)`, 'g'))].at(-1)?.[1].trim() ?? null;
}

const OFF_THE_SHEET = 'not all and (min-width: 880px) and (min-aspect-ratio: 5/4) and ((min-height: 561px) or (min-width: 1061px))';

describe('the Workshop', () => {
  it('keeps the engraved counter at the foot of a small window, where its Start key is', () => {
    const till = sheet('engraved/illumination.css').filter((rule) => /\.den \.till$/.test(rule.selector));
    expect(till.length).toBeGreaterThan(0);
    for (const rule of till) expect(rule.body).not.toMatch(/position:/);
  });

  it("keeps a large study's figures inside the Magus' window", () => {
    expect(value('workshops.css', '.den[data-theme="automaton"] .wares > .ware .ware-gain b', 'font-size')).toBe('16px');
    expect(value('workshops.css', '.den[data-theme="automaton"] .advanced-ware .ware-badge', 'display')).toBe('none');
  });

  it('gives the painted laboratory cards that leave room for the ware picked out', () => {
    const lab = ':root:not(.edition-engraved) .den[data-theme="lab"]';
    const [, low, share, less, high] = value('style.css', `${lab} .wares`, '--art', 'min-width: 1061px')!
      .match(/clamp\((\d+)px, calc\((\d+)vh - (\d+)px\), (\d+)px\)/)!.map(Number);
    const art = (height: number) => Math.min(high, Math.max(low, (share / 100) * height - less));
    // What the room measured: the art at each height with which the panel ends on the stand.
    for (const [height, most] of [[720, 75], [768, 75], [820, 96], [900, 156], [1080, 184]]) expect(art(height), `${height}`).toBeLessThanOrEqual(most);
    expect(value('style.css', `${lab} :is(.ware-lot, .detail-quick)`, 'display', 'max-height: 780px')).toBe('none');
  });

  it('never lets the purse be squeezed under Restock on a narrow phone', () => {
    const phone = 'max-width: 659.98px';
    expect(value('compact.css', '#world .den .den-purse', 'flex', phone)).toBe('none');
    expect(value('compact.css', '#world .den .till', 'flex-wrap', phone)).not.toBe('nowrap');
  });

  it("shows which of the Living Board's mills is chosen, on a slip with no paper over the tint", () => {
    const chosen = ':root.edition-engraved .den-relic .key.on';
    expect(sheet('engraved/table.css').some((rule) => /:is\(\.relic-tray, \.den-relic\) \.key\.on$/.test(rule.selector) && /background: color-mix/.test(rule.body))).toBe(true);
    expect(value('engraved/table.css', chosen, 'border-image')).toBe('none');
    expect(value('engraved/table.css', chosen, 'box-shadow')).toContain('var(--rubric)');
  });
});

describe('the table', () => {
  it('keeps the folded record on the board of a phone on its side, and in the window under a tall board', () => {
    expect(value('compact.css', '#world .measure-record.folded .kept-slip', 'transform', 'max-height: 650.98px')).toBe('translateY(9px)');
    expect(value('style.css', '.kept-slip', 'transform')).toBe('translateY(min(50%, 17px))');
  });

  it('keeps the painted relic tray between the keys beside the board', () => {
    const width = value('style.css', ':root:not(.edition-engraved) .instrument .stage .relic-tray', 'max-width', 'min-width: 1061px')!;
    // The columns stand 20px off the board on either side.
    const [, most, over] = width.match(/min\((\d+)px, 100% \+ (\d+)px\)/)!.map(Number);
    expect(most).toBe(760);
    expect(over).toBeLessThan(40);
  });

  it("prints the engraved relic case in the sheet's own inks, which an Omen turns over", () => {
    expect(value('engraved/table.css', ':root.edition-engraved .medals', 'background-color')).toBe('var(--mark)');
    expect(value('engraved/table.css', ':root.edition-engraved .medals', 'border-color')).toBe('var(--print)');
  });

  it('lays only the board’s own ink over the board', () => {
    expect(value('style.css', '.ink', 'position')).toBeNull();
    expect(value('style.css', '.face > .ink', 'position')).toBe('absolute');
  });
});

describe('the pages', () => {
  it('ends the last page of the painted Ledger above its ribbon', () => {
    const page = ':root:not(.edition-engraved) .gatefold .page.right';
    expect(parseFloat(value('style.css', page, 'padding-bottom') ?? '0')).toBeGreaterThanOrEqual(70);
  });

  it('rules an edge round the engraved Ledger and relic case where no leaf is drawn, and only there', () => {
    expect(value('engraved/ledger-sheet.css', ':root.edition-engraved .overlay .reckon-sheet.case-sheet', 'border', OFF_THE_SHEET)).toBe('3px double var(--print)');
    expect(value('engraved/ledger-sheet.css', ':root.edition-engraved .overlay .notebook.gatefold', 'border', 'not all and (min-width: 1056px)')).toBe('3px double var(--print)');
    // The heading that stays at the top covers what passes under it, not the rule above it.
    expect(value('engraved/ledger-sheet.css', ':root.edition-engraved .overlay .gatefold .ledger-heading', 'box-shadow', 'not all and (min-width: 1056px)')).not.toMatch(/0 0 0 5px/);
  });

  it('lets the plate number scroll away with the head of a page off the sheet', () => {
    expect(value('engraved/base.css', '.edition-engraved #app::after', 'position', OFF_THE_SHEET)).toBe('absolute');
    expect(parseFloat(value('engraved/preparation-sheet.css', ':root.edition-engraved .cabinet-head', 'padding-top', 'max-width: 559px') ?? '0')).toBeGreaterThanOrEqual(12);
  });

  it("stacks the Codex's rarity marks over their words on a short window", () => {
    expect(value('reader.css', '.f-tiers button', 'flex-direction', 'max-height: 580px')).toBe('column');
  });

  it('sets the Degrees in the book’s faces in either edition, and the key in one line', () => {
    const css = read('degree.css');
    expect(css).not.toMatch(/var\(--f-(fell|sc),\s*serif\)/);
    expect(css).toMatch(/var\(--f-fell, 'IM Fell English', serif\)/);
    expect(value('degree.css', '.degree-rows b', 'font')).toContain('IM Fell English');
    expect(value('degree.css', '.cabinet .degree-key', 'white-space')).toBe('nowrap');
  });
});

describe('the keys on the study', () => {
  const beside = '.tenth-key[data-act="tenth-sight"] + .school-key';

  it('stand side by side under a wide plate, and share the foot of a small window', () => {
    expect(value('school.css', beside, 'bottom', 'min-width: 1001px')).toBe('14px');
    expect(parseFloat(value('school.css', beside, 'right', 'min-width: 1001px')!)).toBeGreaterThanOrEqual(124);
    expect(value('school.css', '.tenth-key:not(.narrow) + .school-key', 'bottom')).toBe('66px');
    expect(value('bell.css', '.study-foot', 'display', 'max-width: 760.98px')).toBe('flex');
    expect(value('bell.css', '.study-foot', 'flex-wrap', 'max-width: 760.98px')).toBe('wrap');
  });

  it('take the place of the remark written there', () => {
    expect(egStudyScene([])).toMatch(/<g class="foot-note">(?:(?!<\/g>)[\s\S])*Nobody else has a key/);
    expect(value('engraved/study.css', ':root.edition-engraved .study:has(.tenth-key:not(.narrow)) .foot-note', 'display')).toBe('none');
  });
});

describe("the end of the Shopkeeper's game", () => {
  it('opens ready for Enter to play another', () => {
    for (const source of [app, built]) {
      const end = source.slice(source.indexOf('A draw'));
      expect(end.slice(0, 900)).toMatch(/rematch['"]\)\.focus\(\{\s*preventScroll:\s*(true|!0)\s*\}\)/);
    }
  });
});
