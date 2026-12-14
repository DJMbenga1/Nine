import { describe, expect, it } from 'vitest';
import { codexArtArrived, fetchCodexArt, readyCodexArt } from '../src/art/codex/shelf';

const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

describe('the pictures in the books, which follow the game', () => {
  it('keeps a picture\'s place until the pictures arrive, and then draws it', async () => {
    expect(codexArtArrived()).toBe(false);
    expect(readyCodexArt('head-stones', 'cx-headpiece')).toBe('<i data-codex-art="head-stones" data-codex-class="cx-headpiece" hidden></i>');
    // The opening's picture is the first a new player sees, so it never waits.
    expect(readyCodexArt('head-arrival', 'opening-picture')).toMatch(/^<svg class="cx-art [^"]*opening-picture" data-cx="head-arrival"/);
    await fetchCodexArt();
    expect(codexArtArrived()).toBe(true);
    expect(readyCodexArt('head-stones', 'cx-headpiece')).toMatch(/^<svg class="cx-art [^"]*cx-headpiece" data-cx="head-stones"/);
  });

  it('comes into the game only through the shelf, so it stays out of the opening chunk', () => {
    for (const file of ['view.ts', 'main.ts', 'omenview.ts']) {
      expect(source(file), file).not.toMatch(/^import \{[^}]*\} from '\.\/art\/codex';$/m);
      expect(source(file), file).not.toMatch(/from '\.\/art\/codex\/(head|emblem|slip|closing)-/);
    }
  });
});
