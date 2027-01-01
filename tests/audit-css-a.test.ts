import { describe, expect, it } from 'vitest';
import { gradeOf, milestoneAt, type Grade } from '../src/crescendo';
import { calloutLife } from '../src/view';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const css = (readFileSync(new URL('../src/style.css', import.meta.url), 'utf8') as string).replace(/\/\*[\s\S]*?\*\//g, '');

/** The bodies of every block opened by `head` (an at-rule or a selector), its braces matched. */
function blocks(source: string, head: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (;;) {
    const at = source.indexOf(`${head} {`, from);
    if (at < 0) return out;
    const open = source.indexOf('{', at);
    let depth = 0;
    let end = open;
    for (; end < source.length; end++) {
      if (source[end] === '{') depth += 1;
      if (source[end] === '}' && --depth === 0) break;
    }
    out.push(source.slice(open + 1, end));
    from = end;
  }
}

/** The top-level rules of a stylesheet (at-rules left out), as their selectors and declarations. */
function rules(source: string): { selectors: string[]; body: string }[] {
  const out: { selectors: string[]; body: string }[] = [];
  let depth = 0;
  let start = 0;
  let head = '';
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '{') {
      if (depth === 0) {
        head = source.slice(start, i).trim();
        start = i + 1;
      }
      depth += 1;
    } else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        if (!head.startsWith('@')) out.push({ selectors: head.split(',').map((s) => s.trim()), body: source.slice(start, i) });
        start = i + 1;
      }
    }
  }
  return out;
}

/** A declaration's value in a rule's body. */
const declared = (body: string, property: string): string | null => body.match(new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;]+)`))?.[1].trim() ?? null;

describe('a crescendo callout stays as long as its stamp runs (K175)', () => {
  /**
   * The duration of the first animation (`hit-in`) on a callout with these classes, by the cascade of the
   * rules made only of `.hit` and its classes: the more classes, the later it applies; then source order.
   */
  function stampFor(classes: string[]): number {
    let best: { weight: number; order: number; ms: number } | null = null;
    rules(css).forEach((rule, order) => {
      for (const selector of rule.selectors) {
        if (!/^\.hit(\.[\w-]+)*$/.test(selector)) continue;
        const names = selector.slice(1).split('.');
        if (!names.every((name) => classes.includes(name))) continue;
        const long = declared(rule.body, 'animation-duration') ?? declared(rule.body, 'animation');
        const ms = long?.match(/(\d+)ms/)?.[1];
        if (!ms) continue;
        const weight = names.length;
        if (!best || weight > best.weight || (weight === best.weight && order >= best.order)) best = { weight, order, ms: Number(ms) };
      }
    });
    if (!best) throw new Error(`no hit-in duration for .${classes.join('.')}`);
    return (best as { ms: number }).ms;
  }

  it('is removed only when hit-in has run, for every grade, milestone or not', () => {
    for (const grade of [1, 2, 3, 4, 5] as Grade[]) {
      for (const milestone of [false, true]) {
        const classes = ['hit', `g${grade}`, ...(milestone ? ['milestone'] : [])];
        expect(calloutLife(grade, milestone), classes.join('.')).toBe(stampFor(classes));
      }
    }
  });

  it('holds the loudest grade between milestones for its whole stamp (chains 17 to 20 and 22 on)', () => {
    for (const chain of [17, 18, 19, 20, 22, 30]) {
      expect(milestoneAt(chain)).toBeNull();
      expect(gradeOf(chain)).toBe(5);
      expect(calloutLife(gradeOf(chain), false)).toBe(stampFor(['hit', 'g5']));
    }
    expect(calloutLife(gradeOf(17), false)).toBe(1700);
  });
});

describe('the board on a short narrow window (K172)', () => {
  /** The narrow layout's board size at a window of w by h, its min/max/calc worked out in pixels. */
  function faceAt(w: number, h: number): number {
    const narrow = blocks(css, '@media (max-width: 1060.98px)').map((body) => blocks(body, '.instrument')).flat();
    const face = narrow.map((body) => declared(body, '--face')).find((value) => value != null);
    expect(face).toBeTruthy();
    const expression = (face as string)
      .replace(/calc\(/g, '(')
      .replace(/min\(/g, 'Math.min(')
      .replace(/max\(/g, 'Math.max(')
      .replace(/(\d+(?:\.\d+)?)vw/g, (_, n) => String((Number(n) * w) / 100))
      .replace(/(\d+(?:\.\d+)?)vh/g, (_, n) => String((Number(n) * h) / 100))
      .replace(/(\d+(?:\.\d+)?)px/g, '$1');
    expect(expression.replace(/Math\.(min|max)/g, '')).toMatch(/^[\d\s.+\-*/(),]+$/);
    return Number(new Function(`return ${expression};`)());
  }

  it('keeps a board large enough to play, whole in the window, when a phone lies on its side', () => {
    // The frame is the face and 34px of bezel: it must fit the window once the page is scrolled to it.
    for (const [w, h] of [[844, 390], [667, 375], [1000, 400], [932, 430], [844, 500]]) {
      const face = faceAt(w, h);
      expect(face, `${w}x${h}`).toBeGreaterThanOrEqual(280);
      expect(face + 34, `${w}x${h}`).toBeLessThanOrEqual(h);
    }
  });

  it('leaves the board as it was on a phone held upright and on a tablet', () => {
    expect(faceAt(390, 844)).toBe(310);
    expect(faceAt(1024, 768)).toBe(348);
    expect(faceAt(1060, 1400)).toBe(700);
  });
});

describe("the Shopkeeper's slip on a narrow Workshop (K178)", () => {
  it('never takes a tap, so the key back to the board answers while he talks', () => {
    const narrow = blocks(css, '@media (max-width: 1060.98px)').map((body) => rules(body)).flat();
    const slip = narrow.filter((rule) => rule.selectors.includes('.speech'));
    expect(slip.length).toBeGreaterThan(0);
    expect(slip.some((rule) => declared(rule.body, 'pointer-events') === 'none')).toBe(true);
  });
});
