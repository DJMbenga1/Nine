import { afterEach, expect, it, vi } from 'vitest';
import { openCodex } from '../src/reader';
import { tinyPage } from './tinyDom';

const { readFileSync } = await import('node:fs' as string);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('leaves nothing of a closed Codex in the window', () => {
  const body = tinyPage('<div id="screen"></div>');
  const held = new Set<unknown>();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: (_: string, run: unknown) => held.add(run),
    removeEventListener: (_: string, run: unknown) => held.delete(run),
  }));
  const host = body.querySelector('#screen') as unknown as HTMLElement;
  for (let opening = 0; opening < 3; opening += 1) {
    const leave = openCodex(host, [], () => {});
    expect(held.size).toBe(1);
    leave();
    expect(held.size).toBe(0);
  }
  // The view does so on the way to any other screen.
  const view: string = readFileSync(new URL('../src/view.ts', import.meta.url), 'utf8');
  expect(view).toMatch(/leaveCodex = openCodex\(/);
  expect(view).toMatch(/if \(mounted !== next\.screen \|\| key !== mountKey\) \{[^}]*leaveCodex\?\.\(\);/);
});
