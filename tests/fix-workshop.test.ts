import { describe, expect, it, vi } from 'vitest';
import { stencilPlate } from '../src/art/bench';
import * as viewModule from '../src/view';
import { tinyPage } from './tinyDom';

// The suite runs without a page: what the view does with a pointer, and what a room's sheet says, is read from the source.
const { readFileSync } = await import('node:fs' as string);
const read = (file: string): string => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const view = read('view.ts');
const plain = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const sheet = {
  style: plain(read('style.css')),
  rooms: plain(read('workshops.css')),
  plate: plain(read('engraved/workshop-sheet.css')),
  overlays: plain(read('engraved/overlays.css')),
  compact: plain(read('compact.css')),
  secrets: plain(read('secrets.css')),
};

/** The text of a function or block, from its opening line to the brace that closes it. */
function block(text: string, head: string): string {
  const start = text.indexOf(head);
  expect(start, head).toBeGreaterThanOrEqual(0);
  const open = text.indexOf('{', start + head.length - 1);
  let depth = 0;
  for (let at = open; at < text.length; at += 1) {
    if (text[at] === '{') depth += 1;
    if (text[at] === '}') depth -= 1;
    if (depth === 0) return text.slice(start, at + 1);
  }
  throw new Error(`unclosed ${head}`);
}

/** All that a sheet declares for one selector, in the order written. */
function declared(css: string, selector: string): string {
  const bodies = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    .filter((match) => match[1].split(/,(?![^(]*\))/).some((one) => one.trim() === selector))
    .map((match) => match[2]);
  return bodies.join(' ');
}

/** The last value a sheet gives a property for one selector, or null. */
function value(css: string, selector: string, property: string): string | null {
  return [...declared(css, selector).matchAll(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+)`, 'g'))].at(-1)?.[1].trim() ?? null;
}

const px = (css: string, selector: string, property: string) => parseFloat(value(css, selector, property) ?? 'NaN');

describe('the ware picked out, as the pointer goes to its Buy key', () => {
  const panel = { left: 700, top: 500, right: 1200, bottom: 700 };
  const heads = (from: [number, number], by: [number, number]) =>
    viewModule.headsFor({ x: from[0], y: from[1] }, { x: by[0], y: by[1] }, panel);

  it('knows a pointer on its way to the panel from one going elsewhere', () => {
    expect(heads([400, 300], [500, 350]), 'over the next ware, down to Buy').toBe(true);
    expect(heads([900, 300], [900, 340]), 'straight down').toBe(true);
    expect(heads([400, 300], [500, 300]), 'along the wares').toBe(false);
    expect(heads([400, 300], [300, 250]), 'away from it').toBe(false);
    expect(heads([400, 300], [400, 400]), 'down, and wide of it').toBe(false);
    expect(heads([400, 300], [400, 300]), 'at rest').toBe(false);
  });

  it('keeps a ware chosen with a click or a key when the pointer crosses another', () => {
    const hover = block(view, 'function hoverWare(card: HTMLElement, at: { clientX: number; clientY: number }) {');
    expect(hover).toMatch(/if \(pinned && [^\n]*\.ware\.picked:not\(\.sold\)[^\n]*\) return;/);
    expect(hover).toContain('headsFor(pickedAt');
    expect(hover).toContain('HOVER_REST_MS');
    expect(block(view, 'function pickWare(')).toContain("pinned = source !== 'hover';");
    // Every hover goes through it.
    expect(view.match(/pickWare\([^\n]*'hover'\)/g)).toHaveLength(1);
    expect(hover).toMatch(/pickWare\([^\n]*'hover'\)/);
  });

  it('lets go of the choice with a fresh stand', () => {
    expect(view).toMatch(/pick = firstPick\(next\);\s+pinned = false;/);
    expect(view).toMatch(/pick = null;\s+pinned = false;/);
  });
});

describe('a double-click on a key that opens a tray', () => {
  it('does not close the tray with its second click', () => {
    const guard = view.indexOf("if (event.detail > 1 && /^(pause-)?backdrop$/.test(target.dataset.act ?? '')) return;");
    expect(guard).toBeGreaterThan(0);
    expect(guard).toBeLessThan(view.indexOf("target.dataset.act === 'pause-backdrop'"));
    expect(guard).toBeLessThan(view.indexOf("target.dataset.act === 'backdrop'"));
  });

  it('buys nothing with a key that the first click uncovered', () => {
    for (const act of ['choose-stone', 'buy-ware', 'restock']) {
      expect(viewModule.strayPress(act, 1160, 1000), act).toBe(true);
      expect(viewModule.strayPress(act, 1600, 1000), `${act}, later`).toBe(false);
      expect(viewModule.strayPress(act, 1160, -Infinity), `${act}, nothing uncovered`).toBe(false);
    }
    for (const act of ['service-stone', 'cancel-pick', 'pick-ware', 'leave', undefined]) {
      expect(viewModule.strayPress(act, 1160, 1000), act).toBe(false);
    }
    // It is asked before any key is answered.
    const guard = view.indexOf('if (strayPress(act, event.timeStamp, uncovered)) return;');
    expect(guard).toBeGreaterThan(0);
    for (const act of ['choose-stone', 'buy-ware', 'restock']) expect(guard).toBeLessThan(view.indexOf(`else if (act === '${act}')`));
  });

  it('counts from a press in a dialog, which may be the one that closes it', () => {
    const dialogs = view.indexOf("document.addEventListener('click', (event) => {");
    expect(dialogs).toBeGreaterThan(0);
    // Before the dialog's own key answers and takes it off the page.
    expect(view.slice(dialogs)).toMatch(/^[^\n]+\n\s+if \(\(event\.target as Element\)\.closest\('dialog'\)\) uncovered = event\.timeStamp;\n\s+\}, true\);/);
  });

  it('counts from a tray that opens, a tray that closes and a stand that is restocked', () => {
    const overlay = block(view, 'function updateOverlay(next: Model) {');
    expect(overlay).toMatch(/if \(overlay\.hidden\) \{\s+uncovered = performance\.now\(\);/);
    expect(overlay).toMatch(/if \(!overlay\.hidden\) \{\s+reopen = true;\s+uncovered = performance\.now\(\);/);
    expect(view).toContain("if (act === 'restock') uncovered = event.timeStamp;");
  });
});

describe('the focus in the Workshop', () => {
  it('shows on a ware that is not picked out, in the painted laboratory as elsewhere', () => {
    // The mount lies over a line drawn inside the card.
    expect(value(sheet.style, '.ware-mount', 'position')).toBe('relative');
    const card = ':root:not(.edition-engraved) .den[data-theme="lab"] .ware:not(.picked):has(.ware-pick:focus-visible)';
    expect(value(sheet.style, card, 'outline')).toBe('2px dashed var(--gilt)');
    expect(px(sheet.style, card, 'outline-offset')).toBeGreaterThan(0);
  });

  it('goes to the stand when the key of a declined offer is taken away', () => {
    const controls = block(read('deeper.ts'), 'export function deeperControls(g:GameState|null,record:boolean,update:Update,menu=false) {');
    const asked = controls.indexOf("document.activeElement?.id==='dp-deal'");
    const removed = controls.indexOf("attach('deal',");
    const handed = controls.indexOf(".focus({preventScroll:true})");
    expect(asked).toBeGreaterThan(0);
    expect(removed).toBeGreaterThan(asked);
    expect(handed).toBeGreaterThan(removed);
  });

  it('goes to whatever is left to buy', () => {
    const key = (name: string, more = '') => `<button type="button" class="${name}" ${more}></button>`;
    const ware = (buy: string, ...more: string[]) => `<div class="ware picked">${key('ware-pick', more[0])}</div>${buy}${key('restock-key', more[1])}${key('lever')}`;
    const taken = (markup: string) => viewModule.standKey(tinyPage(markup) as unknown as HTMLElement, null)?.className;
    expect(taken(ware(key('ware-buy')))).toBe('ware-buy');
    expect(taken(ware(''))).toBe('ware-pick');
    expect(taken(ware(key('ware-buy', 'aria-disabled="true"')))).toBe('ware-pick');
    // Under the open rules neither answers.
    expect(taken(ware(key('ware-buy', 'inert'), 'inert'))).toBe('restock-key');
    expect(taken(key('restock-key', 'disabled') + key('lever'))).toBe('lever');
    vi.unstubAllGlobals();
  });
});

describe('the next Measure\'s rules', () => {
  it('stay open under the board they show, however it is put away', () => {
    expect(view).toContain("if (atDen && rulesOpen && !target.closest('.omen-notice, #overlay')) foldRules(false);");
  });
});

describe('the engraving tray', () => {
  it('gives the stencil no class that the sheet uses for something else', () => {
    const names = stencilPlate('royal').match(/^<svg class="([^"]+)"/)![1].split(' ');
    expect(names).toContain('ware-art');
    for (const name of names.filter((one) => one !== 'ware-art')) {
      expect(Object.values(sheet).some((css) => new RegExp(`\\.${name}(?![\\w-])`).test(css)), name).toBe(false);
    }
  });

  it('prints the badge on the chosen point in ink on the leaf', () => {
    const badge = ':root.edition-engraved .install-face:has(.challenge-layer) .pick-new';
    expect(value(sheet.overlays, badge, 'background')).toBe('var(--leaf)');
    expect(value(sheet.overlays, badge, 'color')).toBe('var(--print)');
  });
});

describe('the engraved rooms', () => {
  const lab = ':root.edition-engraved .den[data-theme="lab"]';

  it('print the key back to the board on a slip of the leaf', () => {
    const back = ':root.edition-engraved .den.staged .den-back';
    expect(value(sheet.plate, back, 'background')).toBe('var(--leaf)');
    expect(value(sheet.plate, back, 'color')).toBe('var(--print)');
  });

  it('print the heading of what is set apart in the Orrery on the leaf, clear of the dome', () => {
    expect(value(sheet.plate, ':root.edition-engraved .den[data-theme="orrery"] .bonus-head', 'background')).toBe('var(--leaf)');
  });

  it('set the purse\'s caption after its figure, however long the figure', () => {
    expect(value(sheet.plate, `${lab} .den-purse p`, 'display')).toBe('flex');
    for (const part of ['b', 'span']) {
      expect(value(sheet.plate, `${lab} .den-purse p ${part}`, 'position'), part).toBeNull();
      expect(value(sheet.plate, `${lab} .den-purse p ${part}`, 'left'), part).toBeNull();
    }
  });

  it('drop the caption where a large sum has no room for it', () => {
    expect(view).toContain("den-purse${model.money >= 1000 ? ' wide' : ''}");
    expect(value(sheet.plate, `${lab}:has(.nine-lamp) .den-purse.wide p span`, 'visibility')).toBe('hidden');
    expect(value(sheet.rooms, '.den[data-theme="seance"] .den-purse.wide p span', 'display')).toBe('none');
  });

  it('leave the purse of a narrow window clear of the nine-flame lamp', () => {
    const wide = block(sheet.secrets, '@media (min-width: 1061px) {');
    expect(wide).toContain('.till .nine-lamp { position: absolute; left: 40px;');
  });

  it('place the nine-flame lamp by the plate\'s unit only where the plate is shown, so that it does not grow over the Buy key', () => {
    const shown = '@media (min-width: 880px) and (min-aspect-ratio: 5/4) and ((min-height: 561px) or (min-width: 1061px)) {';
    expect(block(sheet.plate, shown)).toMatch(/--pu: /);
    const placed = sheet.secrets.indexOf(`${lab} .till .nine-lamp { position: absolute;`);
    expect(placed).toBeGreaterThan(0);
    expect(block(sheet.secrets, shown)).toContain('.till .nine-lamp { position: absolute;');
    expect(sheet.secrets).not.toContain('@supports (width: calc(1 * var(--pu)))');
  });

  it('set the laboratory\'s extra wares two to a row beside a relic\'s choice, and keep the panels apart', () => {
    expect(value(sheet.plate, `${lab}:has(.den-relics) .bonus-wares`, 'grid-template-columns')).toMatch(/^repeat\(2,/);
    const units = (text: string | null) => Number(text?.match(/calc\((\d+(?:\.\d+)?) \* var\(--pu\)\)/)?.[1]);
    const foot = units(value(sheet.plate, `${lab} :is(.den-bonus, .den-relics)`, 'top')) + units(value(sheet.plate, `${lab}:has(.den-relics) .den-bonus`, 'max-height'));
    expect(foot).toBeLessThanOrEqual(units(value(sheet.plate, `${lab} .with-bonus ~ .den-relics`, 'top')));
  });
});

describe('what is set apart, and a relic\'s choice, on the stage', () => {
  // The stage is 1440 by 900 before it is scaled.
  const room = (theme: string, rest: string) => `.den[data-theme="${theme}"] ${rest}`;

  it('Automaton: share one column, one above the other', () => {
    const column = room('automaton', '.stand-foot.with-bonus');
    expect(value(sheet.rooms, column, 'flex-direction')).toBe('column');
    for (const part of ['.ware-detail', '.den-bonus']) expect(value(sheet.rooms, `${column} > ${part}`, 'position'), part).toBe('static');
    const relics = px(sheet.rooms, room('automaton', '.den-relics'), 'bottom') + px(sheet.rooms, room('automaton', '.with-bonus ~ .den-relics'), 'max-height');
    expect(px(sheet.rooms, room('automaton', '.stand:has(.den-relics) .stand-foot.with-bonus'), 'bottom')).toBeGreaterThan(relics);
  });

  it('Grimoire: the choice begins below what is set apart, and both below the catalogue', () => {
    const top = px(sheet.rooms, room('grimoire', '.stand:has(.den-relics) .den-bonus'), 'top');
    const foot = top + px(sheet.rooms, room('grimoire', '.stand:has(.den-relics) .den-bonus'), 'max-height');
    const relics = 900 - px(sheet.rooms, room('grimoire', '.den-relics'), 'bottom') - px(sheet.rooms, room('grimoire', '.with-bonus ~ .den-relics'), 'max-height');
    expect(foot).toBeLessThanOrEqual(relics);
    expect(px(sheet.rooms, room('grimoire', '.stand:has(.den-relics) .wares > .ware'), 'height')).toBeLessThan(100);
  });

  it('Orrery: the choice lies at the right, under the star chart, and not among the planets', () => {
    expect(value(sheet.rooms, room('orrery', '.den-relics'), 'left')).toBeNull();
    const top = 900 - px(sheet.rooms, room('orrery', '.den-relics'), 'bottom') - px(sheet.rooms, room('orrery', '.den-relics'), 'max-height');
    const chart = px(sheet.rooms, room('orrery', '.ware-detail'), 'top') + px(sheet.rooms, room('orrery', '.stand:has(.den-relics) .ware-detail'), 'max-height');
    expect(chart).toBeLessThanOrEqual(top);
  });

  it('Séance: what is set apart ends above the purse', () => {
    const foot = px(sheet.rooms, room('seance', '.den-bonus'), 'top') + px(sheet.rooms, room('seance', '.den-bonus'), 'max-height');
    const purse = 900 - px(sheet.rooms, room('seance', '.den-purse'), 'bottom') - px(sheet.rooms, room('seance', '.den-purse'), 'height');
    expect(foot).toBeLessThanOrEqual(purse);
  });

  it('puts the Scribe\'s keys under his map where they would be cut beside it', () => {
    expect(value(sheet.rooms, '.den.staged .strip-row', 'flex-wrap')).toBe('wrap');
    expect(value(sheet.rooms, '.den.staged .strip-row .tray-row', 'min-width')).toBe('min-content');
  });
});

describe('a part of the stand that scrolls', () => {
  it('shows that there is more below, until its foot is reached', () => {
    expect(value(sheet.style, '.den .more-below', 'mask-image')).toContain('linear-gradient');
    expect(value(sheet.style, '.stand.more-below::after', 'content')).toContain('More below');
    expect(view).toMatch(/const markMore =[\s\S]{0,80}classList\.toggle\('more-below', panel\.scrollHeight - panel\.clientHeight - panel\.scrollTop > 4/);
    for (const panel of ['.stand', '.den-bonus', '.den-relics', '.ware-detail']) {
      expect(view.match(/const DEN_PANELS = '([^']+)'/)![1].split(', ')).toContain(panel);
    }
    // Drawn again, and picked again, the parts are new: they are measured again.
    expect(block(view, 'function pickWare(')).toContain('fitPanels();');
    expect(view).toMatch(/host\.innerHTML = denWaresMarkup\([^\n]+\n[^\n]+scrollTo\([^\n]+\n\s+fitPanels\(\);/);
  });

  it('is not held to a height of its own on a phone, where the page scrolls', () => {
    const capped = [...sheet.compact.matchAll(/#world \.den \.den-bonus \{[^}]*max-height/g)];
    expect(capped).toHaveLength(1);
    const short = '@media (min-width: 660px) and (max-width: 1060.98px) and (max-height: 560.98px) {';
    const blocks = sheet.compact.split(short).slice(1).map((rest) => block(`${short}${rest}`, short));
    expect(blocks.some((text) => text.includes(capped[0][0]))).toBe(true);
  });
});

describe('the Workshop\'s tools on a phone', () => {
  it('wrap onto another row, so that Lamplight does not push them off the screen', () => {
    const phone = '@media (max-width: 659.98px) {';
    const blocks = sheet.compact.split(phone).slice(1).map((rest) => block(`${phone}${rest}`, phone));
    expect(blocks.map((text) => value(text.slice(phone.length), '#world .den .den-tools', 'flex-wrap'))).toContain('wrap');
  });
});
