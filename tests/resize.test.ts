import { describe, expect, it } from 'vitest';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync, readdirSync } = await import('node:fs' as string);
const src = new URL('../src/', import.meta.url);
const files = (readdirSync(src, { recursive: true }) as string[]).filter((name) => /\.(css|ts)$/.test(name));
const source = (path: string): string => readFileSync(new URL(path, src), 'utf8');

describe('every window size has a layout', () => {
  // Browser zoom and Windows display scaling make widths such as 1060.8px, which neither
  // max-width: 1060px nor min-width: 1061px matches.
  it('leaves no fraction of a pixel between two breakpoints', () => {
    const from = new Set<string>();
    const upTo: { file: string; side: string; size: number }[] = [];
    for (const file of files) {
      for (const [, end, side, size] of source(file).matchAll(/\((min|max)-(width|height): ?([\d.]+)px\)/g)) {
        if (end === 'min') from.add(side + Number(size));
        else upTo.push({ file, side: side!, size: Number(size) });
      }
    }
    expect(upTo.length).toBeGreaterThan(100);
    expect(upTo.filter(({ side, size }) => from.has(side + (size + 1)))).toEqual([]);
  });
});
