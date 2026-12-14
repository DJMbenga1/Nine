import { describe, expect, it } from 'vitest';
import { moving } from '../src/lab-toys';
import { LINES, TOUCH_LINES, createVoice, type Occasion, type Touch } from '../src/shopkeeper';
import { pressedSelector, reachToward } from '../src/view';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

/** The body of a function in a source, from its head to the first line that closes it at its own indent. */
function body(text: string, head: string): string {
  const start = text.indexOf(head);
  expect(start, head).toBeGreaterThanOrEqual(0);
  const indent = text.slice(text.lastIndexOf('\n', start) + 1, start);
  const end = text.indexOf(`\n${indent}}\n`, start);
  return text.slice(start, end);
}

/** A small deterministic stand-in for Math.random. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('the snatching arm keeps to his reach in every room (K236)', () => {
  it('reaches the purse when it is near, and only so far toward it when it is not', () => {
    const shoulder = { x: 100, y: 100 };
    expect(reachToward(shoulder, { x: 160, y: 180 }, 200)).toEqual({ x: 160, y: 180 });
    const far = reachToward(shoulder, { x: 400, y: 500 }, 100);
    expect(far.x).toBeCloseTo(160);
    expect(far.y).toBeCloseTo(180);
    // Still toward the purse: on the line from his shoulder to it.
    expect((far.y - shoulder.y) / (far.x - shoulder.x)).toBeCloseTo(400 / 300);
  });

  it('caps the reach where a room is staged, at the stylesheet\'s own width for it, from the first frame', () => {
    const view = source('view.ts');
    const snatch = body(view, 'function snatch(');
    expect(snatch).toMatch(/const staged = den\.classList\.contains\('staged'\) && window\.matchMedia\('\(min-width: (\d+)px\)'\)\.matches;/);
    const width = snatch.match(/matchMedia\('\(min-width: (\d+)px\)'\)/)?.[1];
    expect(source('workshops.css')).toContain(`@media (min-width: ${width}px) {\n  .den.staged`);
    expect(snatch).toContain('const reach = staged ? reachToward(shoulder, at, ARM_REACH * scale) : at;');
    // Every frame takes its bearings from the capped reach, not from the purse.
    expect(snatch).not.toMatch(/\bat\.(x|y)\b[^\n]*\bk\b/);
    expect(view).toMatch(/\nconst ARM_REACH = \d+;/);
    // A first frame timed before the press does not fling the hand back behind his shoulder.
    expect(snatch).toContain('Math.max(0, (now - start) / duration)');
  });
});

describe('a choice on the study\'s Settings page keeps the focus where it was made (K237)', () => {
  const model = { tempo: 'brisk', workshop: 'seance' } as const;

  it('finds the choice now made in a row that shares one action, and any other key by its own', () => {
    expect(pressedSelector('set-workshop', model)).toBe('[data-workshop="seance"]');
    expect(pressedSelector('set-tempo', model)).toBe('[data-tempo="brisk"]');
    expect(pressedSelector('set-still', model)).toBe('[data-act="set-still"]');
    expect(pressedSelector('mute', model)).toBe('[data-act="mute"]');
  });

  it('is asked by the study\'s page and by the Escape menu alike, and matches the keys as drawn', () => {
    const view = source('view.ts');
    expect(view).toContain('screen.querySelector<HTMLElement>(pressedSelector(lastAct, next))?.focus();');
    expect(view).toContain('pause.querySelector<HTMLElement>(pressedSelector(lastAct, next))');
    expect(view).not.toContain('[data-act="${lastAct}"]');
    expect(view).toContain('data-act="set-workshop" data-workshop="${id}"');
    expect(view).toContain('data-act="set-tempo" data-tempo="${tempo}"');
  });
});

describe('a toy in the laboratory is not set going again while it still moves (K238)', () => {
  // Node has no animations of its own: stand-ins for the two kinds the stylesheet makes.
  const scope = globalThis as Record<string, unknown>;
  scope.CSSAnimation ??= class CSSAnimation {};
  scope.CSSTransition ??= class CSSTransition {};
  const css = (kind: 'CSSAnimation' | 'CSSTransition', playState: AnimationPlayState) =>
    Object.assign(Object.create((scope[kind] as { prototype: object }).prototype), { playState }) as Animation;
  const script = (playState: AnimationPlayState) => ({ playState }) as Animation;

  it('counts a motion set going by script, and never the room\'s own loops', () => {
    expect(moving([])).toBe(false);
    expect(moving([script('running')])).toBe(true);
    expect(moving([script('finished')])).toBe(false);
    expect(moving([script('idle')])).toBe(false);
    // The flames' licking and the crocodile's sway run for ever; a transition is not a press either.
    expect(moving([css('CSSAnimation', 'running'), css('CSSTransition', 'running')])).toBe(false);
    expect(moving([css('CSSAnimation', 'running'), script('running')])).toBe(true);
  });

  it('asks the whole of a thing pressed, and of an oddity, but lets the candle take its quick breaths', () => {
    const toys = source('lab-toys.ts');
    expect(toys).toContain("const busy = (el: SVGGElement) => moving(el.getAnimations({ subtree: el.dataset.toy !== 'candle' }));");
    expect(body(toys, 'export function wireLab(')).toContain('(!still() && busy(el))');
    expect(body(toys, 'export function wireOddities(')).toContain('moving(svg.getAnimations({ subtree: true }))');
    expect(toys).not.toMatch(/getAnimations\(\)\.some/);
  });
});

describe('the Shopkeeper never says the line he has just said (K239)', () => {
  const touches = Object.keys(TOUCH_LINES) as Touch[];

  it('about the same thing, however often it is taken up', () => {
    const repeats: string[] = [];
    for (let seed = 1; seed <= 200; seed++) {
      const voice = createVoice(seeded(seed));
      for (const thing of touches) {
        let last = '';
        for (let i = 0; i < 30; i++) {
          const line = voice.about(thing);
          if (line === last) repeats.push(`${thing}, seed ${seed}, remark ${i}`);
          last = line;
        }
      }
    }
    expect(repeats).toEqual([]);
  });

  it('across visits, four remarks at most to a visit and a greeting between', () => {
    const repeats: string[] = [];
    for (let seed = 1; seed <= 200; seed++) {
      const voice = createVoice(seeded(seed * 7 + 3));
      for (const thing of touches) {
        let last = '';
        for (let visit = 0; visit < 8; visit++) {
          voice.line('greet');
          for (let i = 0; i < 4; i++) {
            const line = voice.about(thing);
            if (line === last) repeats.push(`${thing}, seed ${seed}, visit ${visit}`);
            last = line;
          }
        }
      }
    }
    expect(repeats).toEqual([]);
  });

  it('on any occasion with more than one line, the Omens\' short pools included', () => {
    const occasions = (Object.keys(LINES) as Occasion[]).filter((occasion) => new Set(LINES[occasion]).size > 1);
    expect(occasions).toEqual(expect.arrayContaining(['lesser-omen', 'greater-omen', 'final-omen']));
    const repeats: string[] = [];
    for (let seed = 1; seed <= 100; seed++) {
      const voice = createVoice(seeded(seed));
      for (const occasion of occasions) {
        let last = '';
        for (let i = 0; i < 30; i++) {
          const line = voice.line(occasion);
          if (line === last) repeats.push(`${occasion}, seed ${seed}, line ${i}`);
          last = line;
        }
      }
    }
    expect(repeats).toEqual([]);
  });

  it('still says every line of a pool before any comes round again, and the same seed says the same', () => {
    for (const thing of touches) {
      const voice = createVoice(seeded(thing.length * 31));
      const pool = TOUCH_LINES[thing];
      for (let round = 0; round < 5; round++) {
        const said = pool.map(() => voice.about(thing));
        expect(new Set(said).size, thing).toBe(pool.length);
      }
    }
    const say = (seed: number) => {
      const voice = createVoice(seeded(seed));
      return Array.from({ length: 40 }, (_, i) => (i % 5 === 4 ? voice.line('greet') : voice.about('eye')));
    };
    expect(say(11)).toEqual(say(11));
  });
});
