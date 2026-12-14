import { describe, expect, it } from 'vitest';
import { pressedSelector } from '../src/view';

// The view is drawn into a page, and the suite runs without one: what a mount resets is read from the source.
const { readFileSync } = await import('node:fs' as string);
const view: string = readFileSync(new URL('../src/view.ts', import.meta.url), 'utf8');

/** The text of a function or block, from its opening line to the brace that closes it. */
function block(text: string, head: string): string {
  const start = text.indexOf(head);
  expect(start, head).toBeGreaterThanOrEqual(0);
  const open = text.indexOf('{', start + head.length - 1);
  let depth = 0;
  for (let at = open; at < text.length; at += 1) {
    if (text[at] === '{') depth += 1;
    if (text[at] === '}') depth -= 1;
    if (depth === 0) return text.slice(start, at + 1);
  }
  throw new Error(`unclosed ${head}`);
}

const createView = block(view, 'export function createView(');
const paint = block(createView, 'function paint(next: Model) {');
/** What paint() does when the screen, or the play screen's board, is drawn again: every host in it is new and empty. */
const remount = block(paint, 'if (mounted !== next.screen || key !== mountKey) {');
/** What it puts away as the play screen is taken down. */
const teardown = block(remount, "if (mounted === 'play') {");
const resets = (name: string) => new RegExp(`(^|[^\\w.])${name} = `, 'm').test(remount);

describe('the play screen, mounted again for a new Attempt', () => {
  it('takes the Workshop\'s type off the page as the table is taken down', () => {
    // Left from the Workshop, the study, the Codex and the next table kept the Workshop's lettering.
    expect(teardown).toMatch(/document\.body\.classList\.remove\('at-den'\)/);
  });

  it('draws every host it memoizes again, whatever the last Attempt left in it', () => {
    // Each of these guards a write into a host the mount draws empty. Kept, a new Attempt whose first
    // value matched the last one's drew nothing: no Auspices for a whole Measure, or a hidden relic tray.
    const declared = [...createView.matchAll(/^ {2}let (\w+(?:Key|Stamp))\b/gm)].map((match) => match[1]);
    // The mount's own key; the cabinet's, set from the choice at every mount; and two hosts outside the
    // screen that a mount does not draw again (the Escape menu, and the debug panel's list of stones).
    const apart = new Set(['mountKey', 'cabinetKey', 'pauseKey', 'stoneKey']);
    const memos = declared.filter((name) => !apart.has(name));
    expect(memos).toEqual(expect.arrayContaining(['auspiceKey', 'trayKey', 'relicLinesKey', 'inversionKey', 'reflectionKey', 'recordKey', 'handKey', 'denKey']));
    expect(memos.filter((name) => !resets(name))).toEqual([]);
  });

  it('opens its hand as the first Attempt of a session does, with no stone taken for one already held', () => {
    // Stone ids start again at s01 in every Attempt, so the last hand's ids marked the new hand's stones as held.
    expect(remount).toMatch(/\bhandIds = \[\];/);
  });

  it('deals out the first stand afresh: its first ware picked, its rules folded, nothing just sold', () => {
    // The stand is keyed by Measure and restock count, which repeat in every Attempt; kept, the first
    // visit of the next looked like a redraw of the last, with the old pick and no deal or rare-ware cue.
    expect(remount).toMatch(/\bdenVisit = '';/);
    expect(remount).toMatch(/\bdenRestocks = 0;/);
    expect(remount).toMatch(/\bpick = null;/);
    expect(remount).toMatch(/\bpickStand = '';/);
    expect(remount).toMatch(/\brulesOpen = false;/);
    expect(remount).toMatch(/\bjustSold = null;/);
  });
});

describe('the cabinet, mounted again', () => {
  it('shows the slot pointed at, even the one chosen in the last Attempt', () => {
    // The notes are drawn with the fresh choice; the memo of what they showed kept the last choice, so the
    // first look at that slot again changed nothing.
    expect(remount).toMatch(/\blooking = '';/);
  });
});

describe('a settings page drawn again after a press', () => {
  const choice = { tempo: 'immediate', workshop: 'orrery' } as const;

  it('finds again the tempo, or the room, that was pressed, not the first of its row', () => {
    expect(pressedSelector('set-tempo', choice)).toBe('[data-tempo="immediate"]');
    expect(pressedSelector('set-workshop', choice)).toBe('[data-workshop="orrery"]');
    expect(pressedSelector('set-mute', choice)).toBe('[data-act="set-mute"]');
    expect(pressedSelector('set-still', choice)).toBe('[data-act="set-still"]');
  });

  it('keeps the focus so in the study and in the Escape menu alike', () => {
    // The study's page put the focus on Measured whichever tempo was chosen: a second Enter chose Measured.
    const settingsRestore = remount.slice(remount.indexOf("next.screen === 'settings') {"));
    expect(settingsRestore).toMatch(/screen\.querySelector<HTMLElement>\(pressedSelector\(lastAct, next\)\)\?\.focus\(\)/);
    expect(block(createView, 'function updatePause(next: Model) {')).toMatch(/pause\.querySelector<HTMLElement>\(pressedSelector\(lastAct, next\)\)/);
    expect(createView).not.toMatch(/querySelector[^;]*`\[data-act="\$\{lastAct\}"\]`/);
  });
});

describe('two purchases in quick succession', () => {
  it('lets the second reach finish: the first arm, overtaken, stops without clearing the shared arm', () => {
    // Each sale's arm runs its own frames over the one #snatch drawing and the den's `grabbing`; the
    // first, ending, emptied the drawing and took `grabbing` off while the second was still reaching.
    const snatch = block(createView, 'function snatch(kind: WareKind, offer: number) {');
    const serial = snatch.match(/const (\w+) = \+\+(\w+);/);
    expect(serial).toBeTruthy();
    const [, mine, counter] = serial as RegExpMatchArray;
    expect(createView).toMatch(new RegExp(`let ${counter} = 0;`));
    // The serial is taken after the still-motion return, so a still sale leaves an arm already reaching to end itself.
    expect(snatch.indexOf(`++${counter}`)).toBeGreaterThan(snatch.indexOf('if (prefersStill()) return;'));
    const frame = block(snatch, 'const frame = (now: number) => {');
    const firstLine = frame.split('\n')[1].trim();
    expect(firstLine).toBe(`if (${mine} !== ${counter}) return;`);
    // Only the current arm clears the drawing and the den's class.
    expect(frame.indexOf("svg.innerHTML = ''")).toBeGreaterThan(frame.indexOf(`${mine} !== ${counter}`));
  });
});
