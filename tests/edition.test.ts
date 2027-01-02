import { afterEach, describe, expect, it, vi } from 'vitest';
import { EDITION, ENGRAVED, otherEdition, type Edition } from '../src/edition';

// The pages as written: the project carries no Node types, so node:fs is reached the way the other tests reach it.
const { existsSync, readFileSync } = await import('node:fs' as string);
const page = (name: string): string => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

/** The edition a page names on its root element, read the way src/edition.ts reads it in a browser. */
function editionOfPage(html: string): Edition {
  const root = /<html\b[^>]*>/i.exec(html)?.[0] ?? '';
  return /\sdata-edition="engraved"/.test(root) ? 'engraved' : 'painted';
}

/** src/edition.ts read afresh, as a page whose root element carries `dataset` would read it. */
async function editionWith(dataset: Record<string, string> | undefined) {
  vi.stubGlobal('document', { documentElement: { dataset: dataset ?? {} } });
  vi.resetModules();
  return import('../src/edition');
}

describe('the edition flag', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('keeps the balance slot on the trip in either direction', () => {
    expect(otherEdition('painted', 'playtest-10').href).toBe('./index.html?balance=playtest-10');
    expect(otherEdition('engraved', 'original').href).toBe('./painted.html?balance=original');
  });

  it('is the painted edition outside a browser (the tests, the simulator)', () => {
    expect(typeof document).toBe('undefined');
    expect(EDITION).toBe('painted');
    expect(ENGRAVED).toBe(false);
  });

  it('is the engraved edition when the root element says so', async () => {
    const fresh = await editionWith({ edition: 'engraved' });
    expect(fresh.EDITION).toBe('engraved');
    expect(fresh.ENGRAVED).toBe(true);
  });

  it('is the painted edition when the root element names no edition', async () => {
    const fresh = await editionWith(undefined);
    expect(fresh.EDITION).toBe('painted');
    expect(fresh.ENGRAVED).toBe(false);
  });

  it('is the painted edition when the root element names it outright', async () => {
    const fresh = await editionWith({ edition: 'painted' });
    expect(fresh.EDITION).toBe('painted');
    expect(fresh.ENGRAVED).toBe(false);
  });

  it('reads the attribute exactly: anything but "engraved" is the painted edition', async () => {
    for (const odd of ['Engraved', 'ENGRAVED', ' engraved', 'engraved ', 'engrave', '', 'true']) {
      const fresh = await editionWith({ edition: odd });
      expect(fresh.EDITION, JSON.stringify(odd)).toBe('painted');
      expect(fresh.ENGRAVED, JSON.stringify(odd)).toBe(false);
    }
  });

  it('is read once, when the module loads, and not asked again', async () => {
    const dataset: Record<string, string> = { edition: 'engraved' };
    const fresh = await editionWith(dataset);
    dataset.edition = 'painted';
    expect(fresh.EDITION).toBe('engraved');
    expect(fresh.otherEdition().href).toBe('./painted.html');
  });

  it('gives the other edition from the one it was loaded as', async () => {
    const engraved = await editionWith({ edition: 'engraved' });
    expect(engraved.otherEdition()).toEqual({ href: './painted.html', name: 'the painted edition' });
    const painted = await editionWith({});
    expect(painted.otherEdition()).toEqual({ href: './index.html', name: 'the engraved edition' });
  });
});

describe('the other edition', () => {
  it('from the painted edition is the engraved one, and from the engraved the painted', () => {
    expect(otherEdition('painted')).toEqual({ href: './index.html', name: 'the engraved edition' });
    expect(otherEdition('engraved')).toEqual({ href: './painted.html', name: 'the painted edition' });
  });

  it('defaults to the edition this page is: the painted edition here', () => {
    expect(otherEdition()).toEqual(otherEdition('painted'));
  });

  it('is named in words a sentence can take after "Open"', () => {
    for (const edition of ['painted', 'engraved'] as const) {
      const { name } = otherEdition(edition);
      expect(name).toMatch(/^the (painted|engraved) edition$/);
      expect(name).not.toContain(edition);
    }
  });

  it('is a relative address, so the game plays from any folder (GitHub Pages serves it under /Nine/)', () => {
    for (const edition of ['painted', 'engraved'] as const) {
      const { href } = otherEdition(edition);
      expect(href.startsWith('./')).toBe(true);
      expect(href).not.toMatch(/[?#]/);
      expect(new URL(href, 'https://example.org/Nine/engraved.html').pathname).toMatch(/^\/Nine\/[a-z]+\.html$/);
    }
  });

  it('is a page in the repository that the build publishes', () => {
    const config = page('vite.config.ts');
    for (const edition of ['painted', 'engraved'] as const) {
      const file = otherEdition(edition).href.slice(2);
      expect(existsSync(new URL(`../${file}`, import.meta.url)), file).toBe(true);
      expect(config, `vite.config.ts builds ${file}`).toContain(`'${file}'`);
    }
  });

  it('leads to a page of that edition, whose own link leads back', () => {
    for (const from of ['painted', 'engraved'] as const) {
      const there = otherEdition(from).href.slice(2);
      const arrived = editionOfPage(page(there));
      expect(arrived, `${there} is the other edition`).not.toBe(from);
      const back = otherEdition(arrived).href.slice(2);
      expect(editionOfPage(page(back)), `${there} links back`).toBe(from);
    }
  });
});

describe('the edition pages', () => {
  const painted = page('painted.html');
  const engraved = page('index.html');

  it('keeps the old engraved address as a working entry', () => {
    expect(editionOfPage(page('engraved.html'))).toBe('engraved');
    expect(page('engraved.html')).toContain('/src/main.ts');
    expect(page('vite.config.ts')).toContain("'engraved.html'");
  });

  it('name their edition on the root element, before any script runs', () => {
    expect(editionOfPage(painted)).toBe('painted');
    expect(editionOfPage(engraved)).toBe('engraved');
    // The engraved stylesheet scopes every rule under this class, so it is on the page from the start.
    expect(/<html\b[^>]*class="[^"]*\bedition-engraved\b/.test(engraved)).toBe(true);
    expect(/<html\b[^>]*edition-engraved/.test(painted)).toBe(false);
  });

  it('run the same game: one script, the same painted stylesheets, in the same order', () => {
    const scripts = (html: string) => [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    const sheets = (html: string) => [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    expect(scripts(engraved)).toEqual(scripts(painted));
    expect(scripts(painted)).toEqual(['/src/main.ts']);
    const own = sheets(engraved).filter((href) => !sheets(painted).includes(href));
    expect(sheets(engraved).slice(0, sheets(painted).length)).toEqual(sheets(painted));
    // The engraved edition adds one stylesheet of its own, after the painted ones, so it is read last and wins.
    expect(own).toEqual(['/src/engraved/index.css']);
    expect(sheets(engraved).at(-1)).toBe('/src/engraved/index.css');
  });

  it('share the same mount point and the same description of the game', () => {
    const description = (html: string) => /<meta name="description" content="([^"]*)"/.exec(html)?.[1];
    expect(engraved).toContain('<div id="app"></div>');
    expect(painted).toContain('<div id="app"></div>');
    expect(description(engraved)).toBe(description(painted));
  });

  it('say which edition the engraved page is in its title', () => {
    expect(/<title>([^<]*)<\/title>/.exec(engraved)?.[1]).toMatch(/engraved edition/);
  });
});
