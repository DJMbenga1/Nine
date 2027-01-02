import { describe, expect, it } from 'vitest';
import { refusesEscape } from '../src/lockedDialog';

const key = (name: string) => ({ key: name }) as KeyboardEvent;
/** A page whose dialogs lie in this order, the last one on top. */
function page(...dialogs: { open?: boolean; locked?: boolean }[]): ParentNode {
  const found = dialogs.filter(d => d.open || d.locked).map(d => ({ dataset: d.locked ? { locked: '' } : {} }));
  return { querySelectorAll: () => found } as unknown as ParentNode;
}

describe('a dialog that waits for an answer', () => {
  it('keeps Escape from the browser and the table', () => {
    expect(refusesEscape(key('Escape'), page({ open: true, locked: true }))).toBe(true);
    expect(refusesEscape(key('Enter'), page({ open: true, locked: true }))).toBe(false);
  });
  it('keeps it also while the browser has the dialog closed and has not told of it yet', () => {
    expect(refusesEscape(key('Escape'), page({ locked: true }))).toBe(true);
  });
  it('lets Escape close a page that lies over it', () => {
    expect(refusesEscape(key('Escape'), page({ open: true, locked: true }, { open: true }))).toBe(false);
  });
  it('leaves every other page to Escape', () => {
    expect(refusesEscape(key('Escape'), page())).toBe(false);
    expect(refusesEscape(key('Escape'), page({ open: true }))).toBe(false);
  });
});
