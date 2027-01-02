import { beforeEach, describe, expect, it, vi } from 'vitest';
import { showExamination } from '../src/bellView';
import { justOpened } from '../src/doubleTap';
import { forecastWords, slipPlace, standKey } from '../src/view';
import { tinyPage } from './tinyDom';

// The view and its sheets are drawn into a page, and the suite runs without one: what they do is read from the source.
const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const view = read('view.ts');

/** The text of a function or listener, from its opening line to the brace that closes it. */
function block(head: string, from = 0): string {
  const start = view.indexOf(head, from);
  expect(start, head).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let at = view.indexOf('{', start + head.length - 1); at < view.length; at += 1) {
    if (view[at] === '{') depth += 1;
    if (view[at] === '}') depth -= 1;
    if (depth === 0) return view.slice(start, at + 1);
  }
  throw new Error(`unclosed ${head}`);
}

describe('the two storeys', () => {
  it('cannot be scrolled by a control given the focus on the storey out of view', () => {
    const world = /^\.world \{([^}]*)\}/m.exec(read('style.css'))![1];
    expect(world).toContain('overflow: clip');
    // The relic tray tells the fixed table from the long page by the same value.
    expect(view).toContain("getComputedStyle(world).overflowY === 'clip'");
  });

  it('give the keys an open record first, then the hand, and bring either into the window', () => {
    const settle = block('const settle = () => {');
    const record = settle.indexOf('[data-act="record-onward"]');
    expect(record).toBeGreaterThan(0);
    expect(settle.indexOf("'#hand .card'")).toBeGreaterThan(record);
    expect(settle).toContain("scrollIntoView({ block: 'nearest' })");
  });
});

describe('the study by touch', () => {
  it('lets a finger drag a stone: an inline element has no touch-action, and the page would pan', () => {
    expect(read('style.css')).toMatch(/\.study-scene \.study-stone \{ display: block; cursor: grab; touch-action: none; \}/);
  });

  it('keeps the value of a stone on one line, and off the small stones of a returned letter', () => {
    expect(/^\.paper-worth \{([^}]*)\}/m.exec(read('copyists.css'))![1]).toContain('white-space: nowrap');
    const narrow = read('practitioner.css').split('@media (max-width: 700px) {')[1];
    expect(narrow).toMatch(/\.far-back \.paper-worth \{ right: -50%; bottom: -55%;/);
  });
});

describe('a finger on the table', () => {
  it('lifts no stone, so a scroll that begins on one keeps the choice', () => {
    const lift = block("root.addEventListener('pointerdown', (event) => {", view.indexOf('let pointerDrag:'));
    expect(lift).toContain('pointerDrag = {');
    expect(lift.slice(0, lift.indexOf('return;'))).toContain("event.pointerType === 'touch'");
  });

  it('held on a point asks for its forecast, which goes with the tip', () => {
    expect(block('pressTimer = window.setTimeout(() => {')).toMatch(/matches\(POINTED\)\) hooks\.hover\(Number\(/);
    expect(block('const endHold = () => {')).toMatch(/hideTip\(\);\s*hooks\.hover\(null\);/);
    // At a touch elsewhere, at Escape, and when the phone is turned.
    expect(view.match(/if \(tipBy === 'touch'[^\n]*endHold\(\)/g)).toHaveLength(3);
    expect(block("window.addEventListener('resize', () => {")).toMatch(/if \(tipBy === 'touch'\) endHold\(\);\s*else hideTip\(\);/);
  });

  it('hurries an action as it lifts, so a scroll that begins on the table leaves the scoring alone', () => {
    const down = block("root.addEventListener('pointerdown', event => {");
    expect(down).toMatch(/if \(event\.pointerType === 'touch'\) hurrying = [^\n]*\n\s*else hooks\.hurry\(\);/);
    const up = block("root.addEventListener('pointerup', event => {");
    expect(up).toMatch(/hurrying\?\.id === event\.pointerId && Math\.hypot\([^\n]* <= 10\) hooks\.hurry\(\);/);
    expect(view.match(/hooks\.hurry\(\)/g)).toHaveLength(2);
  });

  it('sees the engraved forecast reach inward from the side of the board', () => {
    const slip = /:root\.edition-engraved \.forecast \{([^}]*)\}/.exec(read('engraved/table.css'))![1];
    expect(slip).toContain('translate: calc(-1 * var(--at, 50%))');
  });
});

describe('the forecast near the top of the window', () => {
  const size = { w: 160, h: 100 };
  /** A landscape phone's board: its top row 50px down. */
  const at = (x: number, y = 50) => ({ x: 380 * x, y, at: x, half: 20 });

  it('stays over its point while there is room', () => {
    expect(slipPlace(at(0.86, 300), size, 844)).toMatchObject({ aside: 0, down: 0, top: 175, bottom: 275 });
  });

  it('comes down into view beside the point, never over it', () => {
    for (const x of [0.14, 0.5, 0.86]) {
      const point = at(x), slip = slipPlace(point, size, 844);
      expect(slip.top).toBeGreaterThanOrEqual(0);
      expect(slip.left).toBeGreaterThanOrEqual(0);
      expect(slip.right <= point.x - point.half || slip.left >= point.x + point.half, String(x)).toBe(true);
    }
  });

  it('keeps to a narrow window before it keeps clear of the point', () => {
    const slip = slipPlace({ x: 195, y: 50, at: 0.5, half: 20 }, { w: 220, h: 100 }, 390);
    expect(slip.right).toBeLessThanOrEqual(382);
    expect(slip.left).toBeGreaterThanOrEqual(8);
  });

  it('is set in place as it is drawn, and the tip gives way to it', () => {
    expect(block('function updateGhost(next: Model) {')).toContain('keepSlip(');
    expect(block('function placeTip(x: number, y: number) {')).toContain('slipBox');
  });
});

describe('the focus', () => {
  it('stays among the relic keys in both editions, or goes to the hand', () => {
    const tray = block('function updateTray(next: Model) {');
    expect(tray).not.toContain('ENGRAVED');
    expect(tray).toContain('trayLeft = !!focused');
    expect(block('function updatePlay(next: Model) {')).toMatch(/updateHand\(next\);\s*if \(trayLeft/);
  });

  it('comes back to the relic key pressed in the Workshop, or to the next step of its relic', () => {
    expect(block('function keySelector(el: Element | null): string | null {')).toContain('[data-relic="${relic}"][data-arg="${CSS.escape(arg)}"]');
    const stand = block('function standKey(host: HTMLElement, selector: string | null): HTMLElement | null {');
    expect(stand.indexOf('querySelector(relic)')).toBeGreaterThan(stand.indexOf('querySelector(selector)'));
    expect(stand.indexOf('.ware-buy')).toBeGreaterThan(stand.indexOf('querySelector(relic)'));
  });

  it('goes to the stand in the Workshop whatever is left to buy there', () => {
    const key = (name: string, more = '') => `<button type="button" class="${name}" ${more}></button>`;
    const ware = (buy: string, ...more: string[]) => `<div class="ware picked">${key('ware-pick', more[0])}</div>${buy}${key('restock-key', more[1])}${key('lever')}`;
    const taken = (markup: string) => standKey(tinyPage(markup) as unknown as HTMLElement, null)?.className;
    expect(taken(ware(key('ware-buy')))).toBe('ware-buy');
    expect(taken(ware(''))).toBe('ware-pick');
    expect(taken(ware(key('ware-buy', 'aria-disabled="true"')))).toBe('ware-pick');
    // Under the open rules neither answers.
    expect(taken(ware(key('ware-buy', 'inert'), 'inert'))).toBe('restock-key');
    expect(taken(key('restock-key', 'disabled') + key('lever'))).toBe('lever');
    vi.unstubAllGlobals();
  });

  it('goes there on coming up, and as the last sheet of the First Lesson closes', () => {
    expect(block('const settle = () => {')).toContain('if (inDen) focusStand();');
    expect(block('function focusStand() {')).toMatch(/document\.activeElement === document\.body\)\) standKey\(stand, null\)\?\.focus\(/);
    const lesson = read('main.ts').split('workshopLesson(g, next => {')[1];
    expect(lesson.slice(0, lesson.indexOf('    });'))).toMatch(/paint\(\);\s+(\/\/[^\n]+\s+)?view\.focusStand\(\);/);
  });

  it('can be led down from a sold ware, which has no key of its own', () => {
    const down = block("} else if (event.key === 'ArrowDown' && document.activeElement?.matches('.ware-pick')) {");
    expect(down.indexOf('if (!buy) return;')).toBeGreaterThan(-1);
    expect(down.indexOf('if (!buy) return;')).toBeLessThan(down.indexOf('event.preventDefault();'));
  });

  it('goes to the title of a page that opens, and back to the key in the study that led away', () => {
    for (const id of ['settings-title', 'cabinet-title', 'opening-title', 'beyond-title', 'end-title']) expect(view).toContain(`id="${id}" tabindex="-1"`);
    const arriving = block('if (arriving && document.activeElement === document.body) {');
    expect(arriving).toContain('ledAway');
    expect(arriving).toContain('.study-menu .plate');
    expect(arriving).toContain(':is(h1, h2)[tabindex="-1"]');
  });
});

describe('what a screen reader is told', () => {
  it('is the forecast at the point the keys are on, then what the action scored', () => {
    expect(view).toContain('id="score-said" role="status"');
    expect(block('function updateReckoning(next: Model) {')).toContain('sayScore(next, slip);');
    const say = block('function sayScore(next: Model, slip: HTMLElement | null) {');
    expect(say).toContain('forecastWords(next.forecast)');
    expect(say).toContain('slip?.title');
  });

  it('names the points, what makes them, and the end of the Measure', () => {
    const plain = { points: '30', label: 'Simple Mill · Mastery I', headline: null, mults: [], completes: false };
    expect(forecastWords(plain)).toBe('+30. Simple Mill · Mastery I');
    expect(forecastWords({ ...plain, points: '1200', headline: 'Double Mill', label: 'Mastery I\nLamp ×2', mults: ['Crown ×2'], effects: ['Ember leaves the board'], completes: true }))
      .toBe('+1,200. Double Mill. Ember leaves the board. Crown ×2. Mastery I. Lamp ×2. Completes the Measure');
  });

  it('has the inspected point described by its tip while the tip is open', () => {
    expect(view).toContain("target.setAttribute('aria-describedby', tip.id)");
    expect(block('const hideTip = () => {')).toContain("removeAttribute('aria-describedby')");
  });
});

/** As much of an element as the examination table asks for. */
class Host {
  heard = new Map<string, ((event: unknown) => void)[]>();
  parts = new Map<string, Host>();
  dataset: Record<string, string> = {};
  style: Record<string, string> = {};
  innerHTML = '';
  textContent = '';
  firstChild = {};
  classList = { toggle() {}, add() {}, remove() {}, contains: () => false };
  addEventListener(type: string, fn: (event: unknown) => void) { this.heard.set(type, [...(this.heard.get(type) ?? []), fn]); }
  tell(type: string, event: Record<string, unknown>) { for (const fn of this.heard.get(type) ?? []) fn(event); }
  setAttribute() {}
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, right: 400, top: 0, bottom: 300, width: 400, height: 300 }; }
  closest(selector: string) { return selector === '[data-piece]' && this.dataset.piece ? this : null; }
  append() {}
  remove() {}
  focus() {}
  close() {}
  showModal() {}
  querySelector(selector: string): Host {
    if (!this.parts.has(selector)) this.parts.set(selector, new Host());
    return this.parts.get(selector)!;
  }
}

describe('the examination table, under two fingers', () => {
  let dialog: Host;
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
    vi.stubGlobal('document', {
      createElement: () => (dialog = new Host()), body: { append() {} }, querySelector: () => null, activeElement: null,
      documentElement: { dataset: {}, classList: { contains: () => false } },
    });
  });

  it('moves only the paper the first finger took hold of, until that finger lifts', () => {
    showExamination(() => {});
    const cloth = dialog.querySelector('.exam-cloth');
    const paper = (id: string) => { const el = cloth.querySelector(`[data-piece="${id}"]`); el.dataset.piece = id; return el; };
    const lies = () => ['tag', 'figure'].map((id) => paper(id).style.left);
    const [tag, figure] = lies();
    const at = (pointerId: number, clientX: number, target = cloth) => ({ pointerId, clientX, clientY: 60, button: 0, target });
    cloth.tell('pointerdown', at(1, 40, paper('tag')));
    cloth.tell('pointerdown', at(2, 200, paper('figure')));
    cloth.tell('pointermove', at(2, 240));
    expect(lies()).toEqual([tag, figure]);
    cloth.tell('pointerup', at(2, 240));
    cloth.tell('pointermove', at(1, 80));
    const [moved, still] = lies();
    expect(parseFloat(moved)).toBeCloseTo(parseFloat(tag) + 10);
    expect(still).toBe(figure);
    cloth.tell('pointerup', at(1, 80));
    cloth.tell('pointermove', at(1, 120));
    expect(lies()).toEqual([moved, figure]);
  });

  it('lets a pointer whose release was never heard take hold again', () => {
    showExamination(() => {});
    const cloth = dialog.querySelector('.exam-cloth');
    const paper = (id: string) => { const el = cloth.querySelector(`[data-piece="${id}"]`); el.dataset.piece = id; return el; };
    const at = (clientX: number, target = cloth) => ({ pointerId: 1, clientX, clientY: 60, button: 0, target });
    cloth.tell('pointerdown', at(40, paper('tag')));
    cloth.tell('pointerdown', at(200, paper('figure')));
    const before = parseFloat(paper('figure').style.left);
    cloth.tell('pointermove', at(240));
    expect(parseFloat(paper('figure').style.left)).toBeCloseTo(before + 10);
  });
});

describe('a double tap on a key that opens a page', () => {
  const tap = (timeStamp: number, detail = 1) => ({ timeStamp, detail }) as MouseEvent;

  it('is told from a choice made on that page', () => {
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    const fresh = justOpened();
    vi.restoreAllMocks();
    // The second tap can come before a slow phone has drawn the page, and counts as a first one on the new key.
    expect([980, 1090, 1170, 1450].map((at) => fresh(tap(at)))).toEqual([true, true, true, true]);
    expect(fresh(tap(1150, 2))).toBe(true);
    expect(fresh(tap(1600))).toBe(false);
    // A click from the keyboard or a controller.
    expect(fresh(tap(1050, 0))).toBe(false);
  });

  it('never ends the Attempt', () => {
    expect(view).toMatch(/act === 'menu-leave-confirm'\) \{\s*if \(!pauseFresh\(event\)\) hooks\.abandon\(\);/);
    expect(view.match(/hooks\.abandon\(\)/g)).toHaveLength(1);
    expect(block('function updatePause(next: Model) {')).toMatch(/if \(samePage\)[^\n]*\n\s*else pauseFresh = justOpened\(\);/);
  });

  it('never concedes a Deeper Measure, which ends the Attempt too', () => {
    const deeper = read('deeper.ts');
    expect(deeper).toContain("if (!action || action==='confirm' && asked(e)) return;");
    expect(deeper).toMatch(/if \(action==='quit'\) \{\s*asked=justOpened\(\);/);
  });
});
