import { afterEach, describe, expect, it, vi } from 'vitest';

const { readFileSync, readdirSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

type Host = { on: (e: string, f: (r: unknown) => void) => void; off: (e: string, f: (r: unknown) => void) => void };
const host = (globalThis as unknown as { process: Host }).process;

/** Collects the unhandled rejections raised while `body` runs, and a moment after. */
async function rejectionsDuring(body: () => Promise<void>): Promise<unknown[]> {
  const rejections: unknown[] = [];
  const note = (reason: unknown) => rejections.push(reason);
  host.on('unhandledRejection', note);
  try {
    await body();
    await new Promise((done) => setTimeout(done, 20));
  } finally {
    host.off('unhandledRejection', note);
  }
  return rejections;
}

/**
 * A page as small as the shelves need: elements kept as their markup, found by the data attributes
 * on their own tags, and replaced where they stand when their outerHTML is set.
 */
function page(...markup: string[]) {
  const nodes = markup.slice();
  const camel = (name: string) => name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  const document = {
    querySelectorAll(selector: string) {
      const wanted = [...selector.matchAll(/\[data-([a-z-]+)\]/g)].map((m) => m[1]);
      return nodes.flatMap((html, i) => {
        const tag = html.match(/^<[^>]*>/)?.[0] ?? '';
        const attrs = Object.fromEntries([...tag.matchAll(/data-([a-z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
        if (!wanted.some((name) => name in attrs)) return [];
        const dataset = Object.fromEntries(Object.entries(attrs).map(([k, v]) => [camel(k), v]));
        return [{ dataset, set outerHTML(next: string) { nodes[i] = next; } }];
      });
    },
  };
  return { document, nodes };
}

/** The next import of `path` fails as a dropped connection does; the ones after it come. */
function dropOnce(path: string): () => number {
  let asked = 0;
  vi.doMock(path, async (importOriginal) => {
    asked += 1;
    if (asked === 1) throw new TypeError('Failed to fetch dynamically imported module');
    return importOriginal();
  });
  return () => asked;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.doUnmock('../src/art/codex/index');
  vi.doUnmock('../src/art/relics/index');
  vi.resetModules();
});

describe('K249: a failed fetch of the books\' pictures is let go, and tried again', () => {
  it('keeps each picture\'s place quietly, asks again when a book is next opened, and fills the places then', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.resetModules();
    const asked = dropOnce('../src/art/codex/index');
    const { codexArtArrived, fetchCodexArt, readyCodexArt } = await import('../src/art/codex/shelf');
    const mark = '<i data-codex-art="head-stones" data-codex-class="cx-headpiece" hidden></i>';

    const rejections = await rejectionsDuring(async () => {
      // The fetch as the game opens fails: the call still settles, and the places stay kept.
      await expect(fetchCodexArt()).resolves.toBeUndefined();
      expect(asked()).toBe(1);
      expect(codexArtArrived()).toBe(false);
      expect(readyCodexArt('head-stones', 'cx-headpiece')).toBe(mark);
      // Not again at once: a book opened straight after does not ask.
      await expect(fetchCodexArt()).resolves.toBeUndefined();
      expect(asked()).toBe(1);

      // A moment later the connection is back: the Codex is opened, its places are kept, and opening it
      // asks again by itself (the game fetches only once as it opens, so nothing else would).
      vi.setSystemTime(Date.now() + 10_001);
      const { document, nodes } = page(readyCodexArt('head-stones', 'cx-headpiece'), readyCodexArt('emblem-alchemy', 'cx-tradition'));
      vi.stubGlobal('document', document);
      expect(nodes[0]).toBe(mark);
      // The pictures are a large module to import: give them time on a busy machine.
      await vi.waitFor(() => expect(codexArtArrived()).toBe(true), { timeout: 20_000, interval: 20 });
      expect(asked()).toBe(2);
      // Each place is filled where it stands.
      expect(nodes[0]).toMatch(/^<svg class="cx-art [^"]*cx-headpiece" data-cx="head-stones"/);
      expect(nodes[1]).toMatch(/^<svg class="cx-art [^"]*cx-tradition" data-cx="emblem-alchemy"/);
      expect(readyCodexArt('head-stones', 'cx-headpiece')).toMatch(/^<svg class="cx-art [^"]*cx-headpiece" data-cx="head-stones"/);

      // Once they are here they are kept: no more asking.
      await fetchCodexArt();
      readyCodexArt('head-settings', 'settings-head');
      expect(asked()).toBe(2);
    });
    expect(rejections).toEqual([]);
  }, 30_000);
});

describe('K251: a failed fetch of the relics\' drawings is let go, and tried again', () => {
  it('lets the medallions stand in, asks again after a pause, and puts the drawings in their places', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.resetModules();
    const asked = dropOnce('../src/art/relics/index');
    const { fetchRelicArt, relicMedallion } = await import('../src/art/sigils');
    const { relicBook, relicBookFailed } = await import('../src/art/relics/shelf');

    const rejections = await rejectionsDuring(async () => {
      const { document, nodes } = page(relicMedallion('ouroboros', 4));
      vi.stubGlobal('document', document);
      expect(nodes[0]).toBe('<i data-relic-wait="ouroboros" data-relic-seed="4" hidden></i>');

      // The fetch as the game opens fails: the kept place gets the old medallion, so the rack is never blank.
      await expect(fetchRelicArt()).resolves.toBeUndefined();
      expect(asked()).toBe(1);
      expect(relicBookFailed()).toBe(true);
      expect(relicBook()).toBeNull();
      expect(nodes[0]).toContain('<svg class="medallion rarity-');
      expect(nodes[0]).toContain('data-relic-stand="ouroboros" data-relic-seed="4"');
      expect(nodes[0]).not.toContain('relic-object');
      // A relic drawn now stands in the same way.
      nodes.push(relicMedallion('master-mason', 2));
      expect(nodes[1]).toContain('data-relic-stand="master-mason" data-relic-seed="2"');
      // Not again at once: a paint straight after does not ask.
      await fetchRelicArt();
      expect(asked()).toBe(1);
      expect(nodes[0]).toContain('data-relic-stand="ouroboros"');

      // A moment later the connection is back: the next paint asks again, and the medallions give way.
      vi.setSystemTime(Date.now() + 10_001);
      await fetchRelicArt();
      expect(asked()).toBe(2);
      expect(relicBookFailed()).toBe(false);
      expect(relicBook()).not.toBeNull();
      expect(nodes[0]).toContain('class="medallion relic-object');
      expect(nodes[0]).toContain('data-relic-art="ouroboros"');
      expect(nodes[1]).toContain('data-relic-art="master-mason"');
      expect(nodes.join('')).not.toContain('data-relic-stand');
      // The seed each was drawn with is kept: the object is tilted as it would have been.
      expect(nodes[0].replace(/k[0-9a-z]+h\d+/g, '')).toBe(relicMedallion('ouroboros', 4).replace(/k[0-9a-z]+h\d+/g, ''));

      // Once they are here they are kept: no more asking.
      await fetchRelicArt();
      expect(asked()).toBe(2);
    });
    expect(rejections).toEqual([]);
  });

  it('asks again on a later paint of the game while the medallions stand in', () => {
    // The game fetches the drawings once as it opens; only paint asks again, so the hook must be there.
    const paint = read('src/main.ts').match(/\nfunction paint\(\) \{[\s\S]*?\n\}\n/)?.[0] ?? '';
    expect(paint).toContain('view.paint(');
    expect(paint).toMatch(/if \(LOOK_NEW && relicBookFailed\(\)\) void fetchRelicArt\(\);/);
  });

  it('draws the medallions without the stand-in mark in the old look, which never fetches', async () => {
    vi.resetModules();
    vi.stubGlobal('location', { search: '?look=old' });
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    const { relicMedallion } = await import('../src/art/sigils');
    const { relicBookFailed } = await import('../src/art/relics/shelf');
    const medal = relicMedallion('ouroboros', 4);
    expect(medal).toMatch(/^<svg class="medallion rarity-/);
    expect(medal).not.toMatch(/data-relic-(wait|stand)/);
    expect(relicBookFailed()).toBe(false);
  });
});

describe('K250: a page that draws relics itself lays their drawings in first', () => {
  const pages = ['scripts/prelude/film.ts', 'concepts/workshop.ts'];

  it('the film and the Workshop concepts lay the drawings in before any relic is drawn', () => {
    for (const file of pages) {
      const source = read(file);
      const laid = source.indexOf('layInRelicBook(relicDrawings)');
      expect(laid, file).toBeGreaterThan(0);
      expect(source, file).toMatch(/^import \* as relicDrawings from '(\.\.\/)+src\/art\/relics';$/m);
      // The first relic drawn comes after the drawings are laid in, and the lay-in is at the top level.
      expect(laid, file).toBeLessThan(source.indexOf('relicMedallion('));
      expect(source.slice(source.lastIndexOf('\n', laid) + 1, laid), file).toBe('');
    }
  });

  it('every script or concept that draws a relic lays the drawings in', () => {
    const files = ['scripts/prelude', 'scripts/press', 'concepts'].flatMap((dir) =>
      (readdirSync(new URL(`../${dir}/`, import.meta.url)) as string[]).filter((name) => /\.(ts|cjs|js)$/.test(name)).map((name) => `${dir}/${name}`));
    for (const file of files) {
      const source = read(file);
      if (/\b(relicMedallion|relicSvg)\(/.test(source)) expect(source, file).toContain('layInRelicBook(');
    }
  });

  it('once laid in, a relic is drawn as its object, with no mark waiting for it', async () => {
    vi.resetModules();
    const { relicMedallion } = await import('../src/art/sigils');
    const { layInRelicBook } = await import('../src/art/relics/shelf');
    layInRelicBook(await import('../src/art/relics'));
    for (const id of ['the-ninth-bell', 'hourglass', 'twin-crown'] as const) {
      const svg = relicMedallion(id);
      expect(svg, id).toMatch(/^<svg class="medallion relic-object/);
      expect(svg, id).not.toContain('<i ');
    }
  });
});
