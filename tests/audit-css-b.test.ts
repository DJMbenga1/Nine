import { describe, expect, it } from 'vitest';
import { denScene } from '../src/art/den';
import { studyScene } from '../src/art/study';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync, readdirSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const css = source('style.css');

/** Every innermost rule of a stylesheet: its selectors, split at top-level commas, and its declarations. */
function rules(sheet: string): { selectors: string[]; body: string }[] {
  const out: { selectors: string[]; body: string }[] = [];
  const plain = sheet.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const head = match[1].trim();
    if (!head || head.startsWith('@')) continue;
    const selectors: string[] = [];
    let depth = 0;
    let part = '';
    for (const ch of head) {
      if (ch === '(') depth += 1;
      if (ch === ')') depth -= 1;
      if (ch === ',' && depth === 0) {
        selectors.push(part.trim());
        part = '';
      } else part += ch;
    }
    selectors.push(part.trim());
    out.push({ selectors, body: match[2] });
  }
  return out;
}

/** The class names an HTML or SVG string draws. */
function classesIn(markup: string): Set<string> {
  const out = new Set<string>();
  for (const match of markup.matchAll(/class="([^"]*)"/g)) for (const name of match[1].split(/\s+/)) if (name) out.add(name);
  return out;
}

describe('the dust in the light and the beads carried to the counter', () => {
  const mote = /\.mote(?![\w-])/;
  const moteRules = rules(css).flatMap((rule) => rule.selectors.filter((selector) => mote.test(selector)).map((selector) => ({ selector, body: rule.body })));

  it('keeps every rule for a .mote to its own layer, so neither kind is drawn as the other', () => {
    expect(moteRules.length).toBeGreaterThan(0);
    const layered = /\.motes\s*>\s*\.mote|\.den-lights\s+\.mote|\.scene-lights\s+\.mote|\.den\b[^,]*\s\.mote/;
    expect(moteRules.filter(({ selector }) => !layered.test(selector)).map(({ selector }) => selector)).toEqual([]);
  });

  it('sizes the dust by its own --m, in the layers that draw it', () => {
    const dust = moteRules.filter(({ body }) => /width:\s*var\(--m\)/.test(body)).map(({ selector }) => selector);
    expect(dust).toEqual(expect.arrayContaining(['.den-lights .mote', '.scene-lights .mote']));
    // The Workshop's and the study's dust are drawn inside those layers, and nowhere else.
    const [den, denLights] = denScene().split('<div class="den-lights"');
    expect(classesIn(den).has('mote')).toBe(false);
    expect(classesIn(denLights).has('mote')).toBe(true);
    const [study, sceneLights] = studyScene().split('<div class="scene-lights"');
    expect(classesIn(study).has('mote')).toBe(false);
    expect(classesIn(sceneLights).has('mote')).toBe(true);
  });

  it('gives the 8px lacquer-ringed bead only to the beads in the flying layer', () => {
    const beads = moteRules.filter(({ body }) => /width:\s*8px/.test(body)).map(({ selector }) => selector);
    expect(beads).toEqual(['.motes > .mote']);
    // The dust's opacity: 0 once reached the beads by accident; scoped apart, the bead keeps it itself,
    // so outside its animated flight a bead is never drawn where it started.
    expect(moteRules.find(({ selector }) => selector === '.motes > .mote')?.body).toMatch(/opacity:\s*0\s*;/);
  });
});

describe('the Workshop quickens with the instrument', () => {
  const strained = rules(css).flatMap((rule) => rule.selectors.filter((selector) => selector.startsWith('.den[data-strain=')).map((selector) => ({ selector, body: rule.body })));

  it('keys its strain rules only on things the game draws somewhere', () => {
    // A class no script names is drawn by nothing, as the lamplight's old `.torchlight` was. The whole of
    // src/ is searched, not only the laboratory's art, so a strain rule for the Workshop's stand, his speech
    // or another room is not mistaken for a dead one.
    const scripts = (readdirSync(new URL('../src/', import.meta.url), { recursive: true }) as string[])
      .filter((name) => name.endsWith('.ts'))
      .map((name) => source(name))
      .join('\n');
    expect(strained.length).toBeGreaterThan(0);
    const named = (name: string) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(scripts);
    const missing = strained.flatMap(({ selector }) => [...selector.replace(/^\.den\[[^\]]*\]/, '').matchAll(/\.([\w-]+)/g)].map((m) => m[1])).filter((name) => !named(name));
    expect(missing).toEqual([]);
  });

  it('breathes the lamplight faster at strain 4', () => {
    const lamps = strained.find(({ selector }) => selector === '.den[data-strain="4"] .den-light');
    expect(lamps?.body).toMatch(/animation-duration:\s*0\.9s/);
    expect(classesIn(denScene()).has('den-light')).toBe(true);
  });
});

describe('the keepsake case, the Brush\'s float, the relic tray, a ghost and a reflection keep the house rules', () => {
  // The nine inks and the tenth, as :root sets them.
  const inks = new Map<string, string>();
  for (const match of css.matchAll(/--(lacquer|umber|bone|vellum|brass|gilt|oxblood|lapis|verdigris|ash):\s*#([0-9a-f]{6});/g)) {
    if (!inks.has(match[1])) inks.set(match[1], match[2]);
  }
  const triples = new Set([...inks.values()].map((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')));
  const elements = ['.keepsakes', '.keepsake-medal', '.float.wild', '.relic-tray', '.piece.spectral', '.reflection'];
  const owned = rules(css).flatMap((rule) => rule.selectors
    .filter((selector) => elements.some((name) => selector === name || selector.startsWith(`${name}:has(`) || selector.startsWith(`${name}::`) || selector === `.reveal.settled ${name}`))
    .map((selector) => ({ selector, body: rule.body })));

  /** Each shadow of a box-shadow or filter value, with its colors taken out, as its lengths. */
  function shadowLengths(body: string): { shadow: string; lengths: string[] }[] {
    const out: { shadow: string; lengths: string[] }[] = [];
    const strip = (value: string) => value.replace(/var\([^()]*\)/g, 'C').replace(/(?:rgba?|color-mix)\([^()]*\)/g, 'C');
    for (const match of body.matchAll(/box-shadow:\s*([^;]+)/g)) {
      for (const shadow of strip(match[1]).split(',')) out.push({ shadow, lengths: shadow.match(/-?[\d.]+(?:px|em|rem)?/g) ?? [] });
    }
    for (const match of body.matchAll(/drop-shadow\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) {
      const shadow = strip(match[1]);
      out.push({ shadow, lengths: shadow.match(/-?[\d.]+(?:px|em|rem)?/g) ?? [] });
    }
    return out;
  }

  it('finds each element\'s rules', () => {
    for (const name of elements) expect(owned.some(({ selector }) => selector === name)).toBe(true);
  });

  it('paints no gradients and rounds no corners', () => {
    expect(owned.filter(({ body }) => /gradient\(/.test(body)).map(({ selector }) => selector)).toEqual([]);
    // Only round things are round: the ghost's ring of dots is a circle.
    expect(owned.filter(({ selector, body }) => /border-radius/.test(body) && selector !== '.piece.spectral::before').map(({ selector }) => selector)).toEqual([]);
  });

  it('prints its shadows: hard offsets, never blurred', () => {
    const blurred = owned.flatMap(({ selector, body }) => shadowLengths(body).filter(({ lengths }) => lengths.length >= 3 && parseFloat(lengths[2]) !== 0).map(({ shadow }) => `${selector}: ${shadow.trim()}`));
    expect(blurred).toEqual([]);
  });

  it('keeps to the inks: no hex of its own and no rgba outside the palette', () => {
    expect(inks.size).toBe(10);
    const hex = owned.filter(({ body }) => /#[0-9a-fA-F]{3,8}\b/.test(body)).map(({ selector }) => selector);
    expect(hex).toEqual([]);
    const foreign = owned.flatMap(({ selector, body }) => [...body.matchAll(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/g)].map((m) => `${m[1]},${m[2]},${m[3]}`).filter((rgb) => !triples.has(rgb)).map((rgb) => `${selector}: ${rgb}`));
    expect(foreign).toEqual([]);
  });

  it('keeps the keepsake\'s rarity in its frame, in the rarity\'s own ink', () => {
    const band = (selector: string) => owned.find((rule) => rule.selector === selector)?.body.match(/--band:\s*([^;]+)/)?.[1].trim();
    expect(band('.keepsakes')).toBe('var(--verdigris)');
    expect(band('.keepsakes:has(.rarity-rare)')).toBe('var(--lapis)');
    expect(band('.keepsakes:has(.rarity-legendary)')).toBe('var(--oxblood)');
  });
});

describe('leaving an Attempt while an action is reckoned', () => {
  it('brings the music back up, since the cut-off action never reaches its own settling', () => {
    const main = source('main.ts');
    const body = main.match(/\nfunction endAttempt\(\) \{\n([\s\S]*?)\n\}\n/)?.[1];
    expect(body).toBeTruthy();
    // The duck is set while a scoring action is reckoned...
    expect(main).toMatch(/music\.duck\(level >= 5 \? 0\.55 : 0\.75\)/);
    // ...and ending the Attempt lifts it, wherever the action was cut off.
    expect(body).toMatch(/music\.duck\(1\)/);
  });
});
