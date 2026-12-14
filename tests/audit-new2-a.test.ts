import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLATES, omenPlate } from '../src/art/plates';
import { fetchPlates, platesArrived, readyPlate, setPlateLoader, whenPlatesArrive } from '../src/art/plates/shelf';
import { OMEN_IDS } from '../src/game/omens';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

/** The declarations of the stylesheet's rule that names this selector among its own. */
function ruleFor(css: string, selector: string): string | null {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of plain.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    if (match[1].split(',').map((part) => part.trim().replace(/\s+/g, ' ')).includes(selector)) return match[2];
  }
  return null;
}

/** The declarations of every rule that names this selector among its own, in the stylesheet's order, media blocks included. */
function rulesFor(css: string, selector: string): string[] {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  for (const match of plain.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    if (match[1].split(',').map((part) => part.trim().replace(/\s+/g, ' ')).includes(selector)) out.push(match[2]);
  }
  return out;
}

/** A property's value in a run of declarations, or null. */
function valueOf(rule: string | null, property: string): string | null {
  return new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(rule ?? '')?.[1].trim() ?? null;
}

/** An animation's delay, in ms: the second time in the shorthand. */
function delayOf(rule: string | null): number {
  const animation = /animation:\s*([^;]+)/.exec(rule ?? '')?.[1] ?? '';
  const times = [...animation.matchAll(/(\d+(?:\.\d+)?)(ms|s)\b/g)].map((m) => Number(m[1]) * (m[2] === 's' ? 1000 : 1));
  return times[1] ?? 0;
}

/** What the plate draws after its number, inside the skew of the impression: the marks over the border. */
function overMarks(svg: string): string {
  const no = svg.indexOf('>Pl. ');
  const from = svg.indexOf('</text>', no) + '</text>'.length;
  return svg.slice(from, svg.indexOf('\n</g>\n', from));
}

/** The opening tags at the top level of a run of markup, and any bare text there. */
function topLevel(markup: string): string[] {
  const out: string[] = [];
  let depth = 0;
  for (const match of markup.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>|([^<]+)/g)) {
    if (match[4] !== undefined) {
      if (depth === 0 && match[4].trim()) out.push(`text:${match[4].trim()}`);
      continue;
    }
    if (match[1]) depth -= 1;
    else {
      if (depth === 0) out.push(match[0]);
      if (!match[3]) depth += 1;
    }
  }
  return out;
}

describe('K241: the marks over a plate come up with what they belong to', () => {
  const marked = OMEN_IDS.filter((id) => PLATES[id]?.over || PLATES[id]?.pencil);

  it('wraps every over-mark in the print\'s group or the pencil\'s, never bare on the leaf', () => {
    expect(marked.length).toBeGreaterThanOrEqual(7);
    for (const id of marked) {
      const tags = topLevel(overMarks(omenPlate(id)!));
      expect(tags.length, id).toBeGreaterThan(0);
      for (const tag of tags) expect(tag, id).toMatch(/^<g class="plate-(over|pencil)">$/);
    }
  });

  it('puts the pencilled arrows and the tally with the pencil, and the moth and the stream with the print', () => {
    for (const id of ['black-sun', 'dimmed-instrument', 'division', 'great-silence', 'missing-points'] as const) {
      expect(topLevel(overMarks(omenPlate(id)!)), id).toEqual(['<g class="plate-pencil">']);
    }
    for (const id of ['erasure', 'unison'] as const) {
      expect(topLevel(overMarks(omenPlate(id)!)), id).toEqual(['<g class="plate-over">']);
    }
  });

  it('inks the print\'s marks with the picture and the pencil\'s with the note, on the Omen\'s page only', () => {
    const css = source('style.css');
    const picture = ruleFor(css, '.omen-leaf .omen-plate .picture');
    const note = ruleFor(css, '.omen-leaf .omen-plate .plate-note');
    expect(ruleFor(css, '.omen-leaf .omen-plate .plate-over')).toBe(picture);
    expect(ruleFor(css, '.omen-leaf .omen-plate .plate-pencil')).toBe(note);
    expect(delayOf(note)).toBeGreaterThan(delayOf(picture));
  });
});

describe('K243: the reading sketched beside the record\'s figures gives way to them', () => {
  // The layout itself is measured in a browser; these are the guards on what made it overflow.
  const css = source('style.css');

  it('never lets the record\'s figures scroll sideways', () => {
    // overflow-y: auto alone makes overflow-x auto too, and the sketch's turn then scrolls the record sideways.
    expect(['hidden', 'clip']).toContain(valueOf(ruleFor(css, '.kept-body'), 'overflow-x'));
  });

  it('keeps the sketch inside the line, where it can shrink to nothing, at every size of board', () => {
    const rules = rulesFor(css, '.kept-score .kept-reading');
    expect(rules.length).toBeGreaterThanOrEqual(2);
    for (const rule of rules) {
      // The shorthand's second length is the right margin: never pulled past the edge of the figures' box.
      const margin = valueOf(rule, 'margin');
      if (margin) expect(margin.split(/\s+/)[1], rule).not.toMatch(/^-/);
      expect(valueOf(rule, 'margin-right') ?? '0', rule).not.toMatch(/^-/);
    }
    expect(valueOf(rules[0], 'min-width')).toMatch(/^0(px)?$/);
  });

  it('never squeezes the score or its target, nor breaks "of" from the target', () => {
    for (const part of ['.kept-score > b', '.kept-score > span']) {
      const flex = rulesFor(css, part).map((rule) => valueOf(rule, 'flex') ?? (valueOf(rule, 'flex-shrink') === '0' ? 'none' : null)).filter(Boolean);
      expect(flex.at(-1), part).toMatch(/^(none|0 0 auto)$/);
    }
    expect(valueOf(ruleFor(css, '.kept-score > span'), 'white-space')).toBe('nowrap');
  });
});

describe('K242: a failed fetch of the plates is let go, and tried again', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('leaves the signs standing quietly, then brings the plates on a later call', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const rejections: unknown[] = [];
    const note = (reason: unknown) => rejections.push(reason);
    const host = (globalThis as unknown as { process: { on: (e: string, f: (r: unknown) => void) => void; off: (e: string, f: (r: unknown) => void) => void } }).process;
    host.on('unhandledRejection', note);
    try {
      let asked = 0;
      setPlateLoader(() => {
        asked += 1;
        return Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
      });
      let arrived = 0;
      whenPlatesArrive(() => (arrived += 1));

      // The fetch fails: the call still settles, and the sign stands in.
      await expect(fetchPlates(['black-sun'])).resolves.toBeUndefined();
      await expect(fetchPlates()).resolves.toBeUndefined();
      expect(asked).toBe(1);
      expect(platesArrived()).toBe(false);
      expect(readyPlate('black-sun')).toBeNull();

      // A moment later the connection is back: the next call asks again, and the plates come.
      vi.setSystemTime(Date.now() + 10_001);
      const engraved: string[] = [];
      setPlateLoader(async () => {
        asked += 1;
        const real = await import('../src/art/plates/index');
        return { ...real, omenPlate: (id, className) => (engraved.push(id), real.omenPlate(id, className)) };
      });
      await fetchPlates(['black-sun']);
      expect(asked).toBe(2);
      expect(platesArrived()).toBe(true);
      // The Omen named while the fetch was failing is engraved ahead now, as if it had never been asked for.
      expect(engraved).toEqual(['black-sun']);
      expect(readyPlate('black-sun')).toContain('<svg class="omen-plate"');
      await Promise.resolve();
      expect(arrived).toBe(1);

      // Once they are here they are kept: no more asking.
      await fetchPlates(['erasure']);
      expect(asked).toBe(2);
      await new Promise((done) => setTimeout(done, 20));
      expect(rejections).toEqual([]);
    } finally {
      host.off('unhandledRejection', note);
    }
  });
});
