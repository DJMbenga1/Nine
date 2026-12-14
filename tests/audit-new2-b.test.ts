import { describe, expect, it } from 'vitest';
import { CODEX_MARGINS, LINEAGE, TRADITIONS } from '../src/lore';
import { CODEX_UNITS, codexMarkup, findable } from '../src/view';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

/** The body of one at-rule of the stylesheet, comments left out, found by its head. */
function atRule(css: string, head: string): string {
  const start = css.indexOf(`${head} {`);
  expect(start, head).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}' && --depth === 0) return css.slice(css.indexOf('{', start) + 1, i);
  }
  throw new Error(`${head} is not closed`);
}

/** Every rule of a stretch of stylesheet as [selector, body]. */
const rules = (css: string): [string, string][] => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => [match[1].trim(), match[2]]);

const css = source('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
const codex = codexMarkup();
/** A note's words as the page shows them: struck-out words still there, only the strike gone. */
const shown = (text: string) => text.replace(/~~/g, '').toLowerCase();
/** The notes written beside a passage of the page, not into a school's or a tradition's box. */
const beside = CODEX_MARGINS.filter((note) => !note.at.startsWith('lineage-') && !note.at.startsWith('tradition-'));

describe('K245: the find in the Codex reads its passages, never its margins', () => {
  it('finds none of the notes, the struck-out words and the replies included', () => {
    const read = findable(codex);
    for (const note of CODEX_MARGINS) {
      expect(read.includes(shown(note.text)), note.at).toBe(false);
      // A struck-out phrase (a single struck word, like "never", the rules may well use themselves).
      for (const struck of (note.text.match(/~~[^~]+~~/g) ?? []).filter((words) => words.includes(' '))) expect(read.includes(shown(struck)), struck).toBe(false);
      if (note.reply) expect(read.includes(shown(note.reply.text)), note.at).toBe(false);
    }
    // The finds that used to answer from a margin, and those that never could. (Prop. III is left out:
    // the formations' headpiece letters it, and a headpiece is no passage the find reads.)
    for (const words of ['ten points', 'hush', 'he heard it ring', 'kettle', 'strings are not pleased', 'forty years']) {
      expect(read.includes(words), words).toBe(false);
    }
  });

  it('still reads each school and tradition by its own words, though a note is written into its box', () => {
    const boxes = codex.match(/<div class="tradition">[\s\S]*?<\/div>/g) ?? [];
    expect(boxes).toHaveLength(LINEAGE.length + TRADITIONS.length);
    for (const [i, school] of [...LINEAGE, ...TRADITIONS].entries()) {
      expect(findable(boxes[i]), school.name).toContain(school.name.toLowerCase());
      expect(findable(boxes[i]), school.name).toContain(school.text.toLowerCase().slice(0, 60));
      expect(findable(boxes[i]), school.name).not.toContain('class=');
    }
    const theosophists = findable(boxes.find((box) => box.includes('The Theosophical Society'))!);
    expect(theosophists).toContain('blavatsky');
    expect(theosophists).not.toContain('read standing up');
    expect(findable(boxes.find((box) => box.includes('Dr. John Dee'))!)).not.toContain('ten points');
  });

  it('reads a passage as the page shows it', () => {
    expect(findable('<p>Salt &amp; Sulphur&nbsp;<em>&lt;Mercury&gt;</em></p>')).toBe('salt & sulphur\u00a0<mercury>');
  });

  it('is what the find reads in a box with a note in it', () => {
    const handler = source('view.ts').match(/id !== 'codex-find'[\s\S]*?unit\.classList\.toggle\('found', hit\)/)?.[0] ?? '';
    expect(handler).toContain('findable(unit.innerHTML)');
    expect(handler).not.toMatch(/textContent \?\? ''\)\.toLowerCase\(\)\.includes\(query\)/);
    // A paragraph kept with its note is still a passage the find reads.
    expect(handler).toContain('CODEX_UNITS');
    expect(CODEX_UNITS.split(', ')).toContain('.noted > p');
  });
});

describe('K246: on a narrower window each margin note falls in under the passage it answers', () => {
  it('keeps every note beside a passage together with that passage, the note first for the wide float', () => {
    expect(codex.match(/<aside class="margin /g)).toHaveLength(CODEX_MARGINS.length);
    expect(codex.match(/<div class="noted"><aside class="margin /g)).toHaveLength(beside.length);
    for (const note of beside) {
      const at = codex.indexOf(`<p>${note.text.replace(/~~([^~]+)~~/g, '<s>$1</s>')}</p>`);
      expect(at, note.at).toBeGreaterThan(0);
      const open = codex.lastIndexOf('<aside class="margin ', at);
      expect(codex.slice(open - '<div class="noted">'.length, open), note.at).toBe('<div class="noted">');
      // What follows the note inside its wrapper is the passage: a paragraph, a list, the Resistance or the tiers.
      const after = codex.slice(codex.indexOf('</aside>', at) + '</aside>'.length).trimStart();
      expect(after, note.at).toMatch(/^<(p>|div class="c-entries"|div class="resistance"|h4 class="codex-sub")/);
    }
  });

  it('lays the note after its passage below the wide margin, and floats it beside the passage above it', () => {
    const narrow = rules(atRule(css, '@media (max-width: 1199.98px)'));
    const wrapper = narrow.find(([selector]) => /\.noted$/.test(selector));
    expect(wrapper?.[1]).toMatch(/display:\s*flex/);
    expect(wrapper?.[1]).toMatch(/flex-direction:\s*column(?!-)/);
    expect(narrow.find(([selector]) => /\.noted > \.margin$/.test(selector))?.[1]).toMatch(/order:\s*1\b/);
    const wide = rules(atRule(css, '@media (min-width: 1200px)'));
    expect(wide.find(([selector]) => selector.includes('.noted) > .margin') && !selector.includes('keeper'))?.[1]).toMatch(/float:\s*right/);
  });

  it('keeps a passage kept with its note to the measure and the spacing of the rest of the page', () => {
    // The paragraphs' measure reaches a paragraph kept with its note, as it reaches every other.
    const measure = rules(css).find(([, body]) => /max-width:\s*38em/.test(body));
    expect(measure?.[0]).toMatch(/\.codex-page\b/);
    expect(measure?.[0]).toMatch(/\.noted\b/);
    // In a flex box margins add where elsewhere they meet: the space after the note and before the
    // passage are the box's own, so they meet the neighbours' (the Discarding heading, the next page).
    const narrow = rules(atRule(css, '@media (max-width: 1199.98px)'));
    const body = (selector: RegExp) => narrow.find(([s]) => selector.test(s))?.[1] ?? '';
    expect(body(/\.noted$/)).toMatch(/margin-bottom:\s*14px/);
    expect(body(/\.noted > \.margin$/)).toMatch(/margin:\s*-?\d+px 0 0 /);
    expect(body(/\.noted > \.margin \+ :not\(\.margin\)$/)).toMatch(/margin-top:\s*0\b/);
    expect(body(/\.noted:has\(> \.margin \+ \.codex-sub\)$/)).toMatch(/margin-top:\s*22px/);
  });

  it('lets the find show a kept passage and step its note back', () => {
    const searching = rules(css).filter(([selector]) => selector.includes('.codex.searching') && selector.includes('.noted'));
    expect(searching.some(([selector, body]) => /\.noted > :not\(\.found\)/.test(selector) && /display:\s*none/.test(body))).toBe(true);
    expect(rules(css).some(([selector]) => selector.includes('.codex.searching .codex-page >') && selector.includes(':not(.noted)'))).toBe(true);
  });
});

describe('K247: the pasted slips are left out where there is no wide margin', () => {
  it('floats a slip only in the wide margin, and hides it on any narrower window', () => {
    const wide = atRule(css, '@media (min-width: 1200px)');
    const elsewhere = rules(css.replace(wide, ''));
    const slips = elsewhere.filter(([selector]) => /\.slip(?![\w-])/.test(selector));
    for (const [selector, body] of slips) expect(body, selector).not.toMatch(/float\s*:/);
    const narrow = rules(atRule(css, '@media (max-width: 1199.98px)'));
    expect(narrow.find(([selector]) => /\.codex-page > \.slip$/.test(selector))?.[1]).toMatch(/display:\s*none/);
  });
});
