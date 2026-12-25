import { describe, expect, it } from 'vitest';
import { RELIC_DEFS } from '../src/game/defs';
import { medalLabel, settlePeg, swallowToldPress, trayFit } from '../src/view';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

/** Every selector of the stylesheet, split at its top-level commas, comments and at-rule heads left out. */
function selectors(css: string): string[] {
  const out: string[] = [];
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of plain.matchAll(/([^{}]+)\{/g)) {
    const head = match[1].trim();
    if (!head || head.startsWith('@')) continue;
    let depth = 0;
    let part = '';
    for (const ch of head) {
      if (ch === '(') depth += 1;
      if (ch === ')') depth -= 1;
      if (ch === ',' && depth === 0) {
        out.push(part.trim());
        part = '';
      } else part += ch;
    }
    out.push(part.trim());
  }
  return out;
}

/** A small stand-in for an element's class list. */
// A restarted animation has its element's style worked out between its class going and coming back.
(globalThis as { getComputedStyle?: unknown }).getComputedStyle ??= () => ({ animationName: 'none' });

function fakeNode() {
  const classes = new Set<string>();
  const classList = {
    add: (name: string) => void classes.add(name),
    remove: (name: string) => void classes.delete(name),
    contains: (name: string) => classes.has(name),
    toggle: (name: string, on?: boolean) => {
      const want = on ?? !classes.has(name);
      if (want) classes.add(name);
      else classes.delete(name);
      return want;
    },
  };
  return { classList, offsetWidth: 26, classes } as unknown as Element & { classes: Set<string> };
}

describe('the Codex search marks what it finds with a class of its own', () => {
  it('styles its matches only inside the Codex, so no stamp or other rule takes them out of the page', () => {
    const marker = source('view.ts').match(/codex-find[\s\S]*?unit\.classList\.toggle\('([\w-]+)', hit\)/)?.[1];
    expect(marker).toBeTruthy();
    const named = new RegExp(`\\.${marker}(?![\\w-])`);
    const rules = selectors(source('style.css')).filter((selector) => named.test(selector));
    // The search's own rules key on the marker...
    expect(rules.some((selector) => selector.startsWith('.codex.searching'))).toBe(true);
    // ...and nothing outside the Codex does (the crescendo's stamp is `.hit`, absolutely placed and faded out).
    expect(rules.filter((selector) => !selector.includes('.codex'))).toEqual([]);
  });
});

describe('the starting relic on a short window', () => {
  // At 820px high or less the rack's label for the starting relic folds away; its medallion still says what it is.
  it('is named the starting relic on its medallion, whatever progress the medallion reads out', () => {
    const id = 'apprentice';
    expect(medalLabel(id, true)).toBe(`Starting relic, ${RELIC_DEFS[id].name}, ${RELIC_DEFS[id].rarity}`);
    expect(medalLabel(id, true, '+0 per direct mill.')).toBe(`Starting relic, ${RELIC_DEFS[id].name}, ${RELIC_DEFS[id].rarity}. +0 per direct mill.`);
    expect(medalLabel(id, false, '+0 per direct mill.')).toBe(`${RELIC_DEFS[id].name}, ${RELIC_DEFS[id].rarity}. +0 per direct mill.`);
  });

  it('keeps that name when the rack reads out progress', () => {
    // The marks update relabels every medallion; it used to drop the starting relic's name as it did.
    const relabels = [...source('view.ts').matchAll(/chip\.setAttribute\('aria-label', ([^;]+)\);/g)].map((match) => match[1]);
    expect(relabels.length).toBeGreaterThan(0);
    for (const call of relabels) expect(call).toMatch(/^medalLabel\(id, id === next\.startingRelic\b/);
  });
});

describe('a long press that shows a tip does not also act', () => {
  const press = (root: EventTarget, isPrimary = true) => root.dispatchEvent(Object.assign(new Event('pointerdown'), { isPrimary }));
  const click = (root: EventTarget) => {
    const event = new Event('click', { cancelable: true });
    root.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('swallows the one click its release brings, and no other', () => {
    const root = new EventTarget();
    const told = swallowToldPress(root);
    let acted = 0;
    root.addEventListener('click', () => (acted += 1));
    // An ordinary tap acts.
    press(root);
    expect(click(root)).toBe(false);
    expect(acted).toBe(1);
    // A long press shows its tip: the click on release discards nothing, plays nothing.
    press(root);
    told();
    expect(click(root)).toBe(true);
    expect(acted).toBe(1);
    // The next tap acts again.
    press(root);
    click(root);
    expect(acted).toBe(2);
  });

  it('leaves no dead tap where the browser ate that click itself', () => {
    const root = new EventTarget();
    const told = swallowToldPress(root);
    let acted = 0;
    root.addEventListener('click', () => (acted += 1));
    press(root);
    told();
    // No click came; a second finger does not end the press, the next press does.
    press(root, false);
    press(root);
    click(root);
    expect(acted).toBe(1);
    // A key after a long press clears the mark as well.
    press(root);
    told();
    root.dispatchEvent(new Event('keydown'));
    click(root);
    expect(acted).toBe(2);
  });

  it('keeps the browser menu from opening over the tip', () => {
    const root = new EventTarget();
    const told = swallowToldPress(root);
    const menu = () => {
      const event = new Event('contextmenu', { cancelable: true });
      root.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(menu()).toBe(false);
    told();
    expect(menu()).toBe(true);
  });
});

describe('the relic tray never rises over a point of the board', () => {
  it('rises only as far as it would leave the window', () => {
    // Hangs within the window: stays where it hangs.
    expect(trayFit(600, 690, 712, 602)).toEqual({ lift: 0, room: null });
    // One row of keys on a short window: lifted over the frame's foot, clear of the points.
    expect(trayFit(663, 708 + 33, 712, 606)).toEqual({ lift: 29, room: null });
  });

  it('stops at the foot of the lowest point, and scrolls in the room left beneath it', () => {
    // A prompt, its choices and the keys (145px) at 1280x720: the old lift of 96px covered points 5, 6 and 7.
    const fit = trayFit(663, 808, 712, 606);
    expect(663 - fit.lift).toBeGreaterThanOrEqual(606);
    expect(fit).toEqual({ lift: 57, room: 106 });
    // A tray that already hangs at the foot does not rise at all.
    expect(trayFit(606, 751, 712, 606)).toEqual({ lift: 0, room: 106 });
  });
});

describe('the action pegs', () => {
  it('put a pin back in its hole when its action is no longer spent', () => {
    const node = fakeNode();
    settlePeg(node, true, false);
    expect([...node.classes].sort()).toEqual(['pull', 'spent']);
    // Spent still: the pull is not played again.
    settlePeg(node, true, false);
    expect([...node.classes].sort()).toEqual(['pull', 'spent']);
    // A new Measure (or the Workshop, or an action given back): the pin stands in its hole again.
    settlePeg(node, false, false);
    expect([...node.classes]).toEqual([]);
    // Spending it later pulls it once more.
    settlePeg(node, true, false);
    expect([...node.classes].sort()).toEqual(['pull', 'spent']);
  });

  it('marks the last pins without pulling them', () => {
    const node = fakeNode();
    settlePeg(node, false, true);
    expect([...node.classes]).toEqual(['last']);
  });
});
