import { describe, expect, it } from 'vitest';
import { cutsceneMarkup } from '../src/cutscene';
import { MYSTERIES } from '../src/achievements';

// The view and the main loop are drawn into a page, and the suite runs without one: what they do is read from the source.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const view = source('view.ts');
const main = source('main.ts');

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

const paint = block(view, 'function paint(next: Model) {');

describe('the Omen\'s page', () => {
  const omens = block(view, 'function updateOmens(next: Model) {');

  it('opens at its title: its key, at the foot, takes the focus without scrolling the page to it', () => {
    const focus = omens.match(/omen-begin[^\n]*\.focus\((.*?)\)/);
    expect(focus?.[1]).toBe('{ preventScroll: true }');
    // Only as it opens: drawn again when its plates arrive, it keeps the reader's place.
    expect(omens).toMatch(/const opening = show && !introStamp\.startsWith\(`\$\{live\.round\}:`\);\s*introStamp = key;/);
    expect(omens).toMatch(/if \(opening\) intro\.scrollTop = 0;/);
  });

  it('leaves out the note at the foot of the leaf when the smallest type still reaches it, and only then', () => {
    const fit = block(view, 'function fitOmenPage(intro: HTMLElement) {');
    expect(fit.indexOf("classList.remove('crowded')")).toBeGreaterThan(0);
    expect(fit.indexOf("classList.remove('crowded')")).toBeLessThan(fit.indexOf('if (!sheet.matches) return;'));
    expect(fit.indexOf("classList.toggle('crowded', end() > 268)")).toBeGreaterThan(fit.indexOf('fit -= 0.04'));
    expect(source('engraved/omen-sheet.css')).toMatch(/\.eg-omen\.crowded \.omen-under \.plate-note \{ display: none; \}/);
  });

  it('does not set two names larger for having a Seal', () => {
    // The rule that makes one Omen's title smaller beside a Seal made two Omens' larger, and took the rules' room.
    expect(source('engraved/omen-sheet.css')).not.toMatch(/\.eg-omen:has\(\.seal-rule\) \.omen-title/);
  });
});

describe('Steam, as the game opens', () => {
  it('is told again of every Great Mystery already finished', () => {
    const startup = block(main, "// What was won before Steam was there to hear of it.\nif (desktop()) {");
    // The school and The First Game each tell their own, from the finds they keep.
    const own = [['tellSchool()', 'lastSchool.ts', 'export function tellSchool'], ['tellFirstGame()', 'firstGame.ts', 'export const tellFirstGame'], ['tellLamp()', 'firstGame.ts', 'export function tellLamp']];
    const told = [startup, ...own.map(([call, file, head]) => {
      expect(startup).toContain(call);
      const text = source(file);
      return text.slice(text.indexOf(head)).split(/\n(?=\S)/).slice(0, 2).join('\n');
    })].join('\n');
    expect(MYSTERIES.map(({ id }) => id).filter((id) => !told.includes(`tellMystery('${id}'`))).toEqual([]);
  });
});

describe('the Full screen key', () => {
  it('is named again at every paint, and when the window changes without it', () => {
    // Neither page is drawn afresh for the window's state, so the key kept its old word once pressed.
    expect(paint).toMatch(/\[data-act="set-fullscreen"\] span[\s\S]{0,80}fullscreenLabel\(\)/);
    expect(main).toMatch(/addEventListener\('resize', \(\) => \{[^}]*session\.screen === 'settings' \|\| session\.menu === 'settings'[^}]*setTimeout\(paint/);
  });
});

describe('the victory film', () => {
  /** The size the name of the Degree is set at. */
  const size = (level: number) => Number(cutsceneMarkup(true, level).match(/<text y="623" x="640" font-size="(\d+)"/)![1]);

  it('sets its longest Degree smaller, clear of the ornaments beside it', () => {
    // At 54, "Degree XVIII" is 331 wide in a gap of 332.
    expect(331 * size(18) / 54).toBeLessThan(300);
    for (const level of [0, 1, 10, 13, 17]) expect(size(level)).toBe(54);
  });
});

describe('the medals of "Yours to keep"', () => {
  const css = source('finale.css');
  /** The right end of a full row, in percent of the window, from the cap on its slots. */
  const end = (cap: number, count = 14) => 50 + cap * (1 + 0.405 * (count - 1) / count) / 2;

  it('end before "Reveal all", wherever that stands beside them', () => {
    const wide = Number(css.match(/--slot: min\(10\.7dvh, 88px, calc\((\d+)vw \/ var\(--count\)\)\)/)?.[1]);
    expect(end(wide)).toBeLessThan(82);
    // A short window moves the key back beside the row, so it needs a cap of its own.
    const short = css.slice(css.indexOf('@media (max-height: 560.98px) {\n    .prize-stage'), css.indexOf('@keyframes prize-in'));
    expect(short).toMatch(/\.prize-skip \{[^}]*right: 6%/);
    expect(end(Number(short.match(/calc\((\d+)vw \/ var\(--count\)\)/)?.[1]))).toBeLessThan(78);
  });
});

describe('Escape', () => {
  it('closes the sheet on top before what waits under it', () => {
    const keys = main.slice(main.indexOf("if (event.key === 'Escape' && !session.reveal) {"));
    const at = (test: string) => {
      const found = keys.indexOf(test);
      expect(found, test).toBeGreaterThan(0);
      return found;
    };
    for (const under of ['(session.relicMode)', '(session.sigilFrom)', '(session.sigilOpen)']) {
      for (const over of ['(session.curating)', '(session.sheetOpen)', '(session.caseOpen)', '(session.inspect != null)', '(session.bagOpen)', '(session.ledgerOpen)', '(session.picking)']) {
        expect(at(under), `${under} after ${over}`).toBeGreaterThan(at(over));
      }
      expect(at(under)).toBeLessThan(at("(session.screen === 'play') return openMenu()"));
    }
  });

  it('gives the focus back, as the menu it raised closes, to what had it', () => {
    // Taken before the page is put out of reach, which drops the focus.
    expect(paint).toMatch(/if \(next\.menu && !pauseKey\) \{\s*const from = focusHeld\(\);[\s\S]*?\}\s*screen\.inert = !!next\.menu;\s*updatePause\(next\);/);
    // Raised over an action, or from the table's own Pause key, it leaves the focus for the table to give to the hand.
    expect(paint).toMatch(/pauser = next\.phase === 'playing' && \(next\.animating \|\| from\?\.el\.dataset\.act === 'pause'\) \? null : from;/);
    const pause = block(view, 'function updatePause(next: Model) {');
    const closing = block(pause, 'if (!next.menu) {');
    expect(closing.indexOf('giveFocus(pauser)')).toBeGreaterThan(closing.indexOf("pause.innerHTML = ''"));
    // Not into the study, after Save and Quit.
    expect(closing).toMatch(/if \(next\.screen === 'play'\) giveFocus\(pauser\);/);
  });
});

describe('a room stilled by Reduced motion', () => {
  it('is drawn once as it is paused, so the Orrery\'s planets are on their wires', () => {
    expect(block(view, 'function updateRoom(next: Model) {')).toMatch(/svg\.pauseAnimations\(\);[^;]*svg\.setCurrentTime\(svg\.getCurrentTime\(\)\);/);
  });
});
