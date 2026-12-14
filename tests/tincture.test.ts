import { describe, expect, it } from 'vitest';
import {
  HAND, HATCHES, LEAF, MARK, PIGMENT, PIGMENT_LINE, PRINT, ROTATE, RUBRIC, STONE_PAINT, TINTS, TONES,
  cutCssText, cutFill, cutStroke, cutText, cutTint, gapIndex, gapOf, hueSat, lightness, parseColor,
  patternId, patternMarkup, stoneTintOf, tinctureOf, toneOf, token, withAlpha,
  type Cut, type Hatch, type Rgba, type Tint,
} from '../src/art/engrave/tincture';
import { HAND as KIT_HAND, LEAF as KIT_LEAF, MARK as KIT_MARK, PRINT as KIT_PRINT, RUBRIC as KIT_RUBRIC } from '../src/art/engraved/kit';
import { INK, STONE_INK } from '../src/art/palette';

// The stylesheets as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const base: string = readFileSync(new URL('../src/engraved/base.css', import.meta.url), 'utf8');

const rgb = (hex: string): Rgba => {
  const c = parseColor(hex);
  if (!c) throw new Error(`not a color: ${hex}`);
  return c;
};
type Lines = Extract<Cut, { kind: 'lines' }>;
const lines = (cut: Cut): Lines => {
  if (cut.kind !== 'lines') throw new Error(`not lines: ${JSON.stringify(cut)}`);
  return cut;
};
/** The numbers an attribute takes in a piece of markup, in order. */
const attrs = (markup: string, name: string) => [...markup.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map((m) => m[1]);

describe('the inks', () => {
  it('are the leaf, the plate mark, the printing ink, the hand and the rubric', () => {
    expect(LEAF).toBe('#efe5ca');
    expect(MARK).toBe('#e9ddbf');
    expect(PRINT).toBe('#1d1610');
    expect(HAND).toBe('#5a3d26');
    expect(RUBRIC).toBe('#93321f');
  });

  it('are the same inks the drawing kit draws in', () => {
    expect(KIT_LEAF).toBe(LEAF);
    expect(KIT_MARK).toBe(MARK);
    expect(KIT_PRINT).toBe(PRINT);
    expect(KIT_HAND).toBe(HAND);
    expect(KIT_RUBRIC).toBe(RUBRIC);
  });

  it('are the same inks the engraved stylesheet sets on the page', () => {
    const prop = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(base)?.[1]?.toLowerCase();
    expect(prop('print')).toBe(PRINT);
    expect(prop('leaf')).toBe(LEAF);
    expect(prop('mark')).toBe(MARK);
    expect(prop('hand-ink')).toBe(HAND);
    expect(prop('rubric')).toBe(RUBRIC);
    expect(prop('pigment-red')).toBe(PIGMENT.red);
    expect(prop('pigment-blue')).toBe(PIGMENT.blue);
    expect(prop('pigment-green')).toBe(PIGMENT.green);
    expect(prop('pigment-gold')).toBe(PIGMENT.prismatic);
  });

  it('go from paper to ink: the leaf lightest, the plate mark a shade deeper, then the hand, the rubric and the ink', () => {
    const y = (hex: string) => lightness(rgb(hex));
    expect(y(LEAF)).toBeGreaterThan(y(MARK));
    expect(y(MARK)).toBeGreaterThan(y(HAND));
    expect(y(HAND)).toBeGreaterThan(y(PRINT));
    expect(y(RUBRIC)).toBeGreaterThan(y(PRINT));
  });
});

describe('the stones’ colors', () => {
  it('are the four colors a stone can be', () => {
    expect([...TINTS]).toEqual(['red', 'blue', 'green', 'prismatic']);
    for (const table of [PIGMENT, PIGMENT_LINE, STONE_PAINT]) expect(Object.keys(table).sort()).toEqual([...TINTS].sort());
  });

  it('are painted, in the painted edition, in the stones’ own inks', () => {
    for (const t of TINTS) expect(STONE_PAINT[t]).toBe(STONE_INK[t]);
    expect(STONE_PAINT).toEqual({ red: INK.oxblood, blue: INK.lapis, green: INK.verdigris, prismatic: INK.gilt });
  });

  it('each have a wash, and a deeper pigment for a line, both written as six-digit colors', () => {
    for (const t of TINTS) {
      expect(PIGMENT[t]).toMatch(/^#[0-9a-f]{6}$/);
      expect(PIGMENT_LINE[t]).toMatch(/^#[0-9a-f]{6}$/);
      expect(lightness(rgb(PIGMENT_LINE[t])), t).toBeLessThan(lightness(rgb(PIGMENT[t])));
    }
  });

  it('are told apart by their washes and their paints alike', () => {
    for (const table of [PIGMENT, PIGMENT_LINE, STONE_PAINT]) expect(new Set(Object.values(table)).size).toBe(TINTS.length);
  });

  it('are found again from the painted stone inks, and from nothing else in the painted palette', () => {
    for (const t of TINTS) expect(stoneTintOf(rgb(STONE_PAINT[t]))).toBe(t);
    for (const [name, hex] of Object.entries(INK)) {
      const t = stoneTintOf(rgb(hex));
      if (['oxblood', 'lapis', 'verdigris', 'gilt'].includes(name)) expect(t, name).not.toBeNull();
      else expect(t, name).toBeNull();
    }
    for (const hex of [LEAF, MARK, PRINT, HAND]) expect(stoneTintOf(rgb(hex)), hex).toBeNull();
    // The rubric is the oxblood a shade off, near enough to be read as a red stone's. The press writes it only
    // as the color of lettering, so this touches only a drawing in currentColor, in red lettering, inside something red.
    expect(stoneTintOf(rgb(RUBRIC))).toBe('red');
  });

  it('are found within a near miss of the paint, and not past it', () => {
    const red = rgb(STONE_PAINT.red);
    expect(stoneTintOf({ ...red, r: red.r + 5, g: red.g - 5, b: red.b + 5 })).toBe('red');
    expect(stoneTintOf({ ...red, r: red.r + 18 })).toBeNull();
    // The wash and the line pigment are the edition's own, not the painted paint: they are not read as stones.
    for (const t of TINTS) expect(stoneTintOf(rgb(PIGMENT[t])), t).toBeNull();
  });

  it('are cut in their heraldic hatching: red upright, blue level, green slanting, gold in dots', () => {
    expect(cutTint('red')).toEqual({ kind: 'lines', hatch: 'pale', tone: 2, clear: false, tint: 'red' });
    expect(cutTint('blue')).toEqual({ kind: 'lines', hatch: 'fess', tone: 2, clear: false, tint: 'blue' });
    expect(cutTint('green')).toEqual({ kind: 'lines', hatch: 'bend', tone: 2, clear: false, tint: 'green' });
    expect(cutTint('prismatic')).toEqual({ kind: 'lines', hatch: 'dots', tone: 3, clear: false, tint: 'prismatic' });
  });

  it('are cut in the same hatching the press would give their paints and their washes', () => {
    for (const t of TINTS) {
      expect(tinctureOf(rgb(STONE_PAINT[t])), `${t} paint`).toBe(lines(cutTint(t)).hatch);
      expect(tinctureOf(rgb(PIGMENT[t])), `${t} wash`).toBe(lines(cutTint(t)).hatch);
    }
  });
});

describe('reading a color', () => {
  it('reads six- and three-digit hex, in either case', () => {
    expect(parseColor('#1d1610')).toEqual({ r: 29, g: 22, b: 16, a: 1 });
    expect(parseColor('#1D1610')).toEqual({ r: 29, g: 22, b: 16, a: 1 });
    expect(parseColor('#fa0')).toEqual({ r: 255, g: 170, b: 0, a: 1 });
    expect(parseColor('  #FFF  ')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
  });

  it('reads eight- and four-digit hex with their opacity', () => {
    expect(parseColor('#00000080')).toEqual({ r: 0, g: 0, b: 0, a: 128 / 255 });
    expect(parseColor('#f008')).toEqual({ r: 255, g: 0, b: 0, a: 0x88 / 255 });
    expect(parseColor('#ffffff00')!.a).toBe(0);
  });

  it('reads rgb() and rgba(), with commas or spaces, a slash, and percentages', () => {
    expect(parseColor('rgb(29, 22, 16)')).toEqual({ r: 29, g: 22, b: 16, a: 1 });
    expect(parseColor('rgba(29,22,16,0.5)')).toEqual({ r: 29, g: 22, b: 16, a: 0.5 });
    expect(parseColor('rgb(29 22 16 / 25%)')).toEqual({ r: 29, g: 22, b: 16, a: 0.25 });
    expect(parseColor('rgb(100%, 0%, 50%)')).toEqual({ r: 255, g: 0, b: 127.5, a: 1 });
    expect(parseColor('RGBA(0, 0, 0, .3)')).toEqual({ r: 0, g: 0, b: 0, a: 0.3 });
    // What a browser hands back from getComputedStyle for a resolved currentColor.
    expect(parseColor('rgb(147, 50, 31)')).toEqual(rgb(RUBRIC));
  });

  it('reads the named colors the painted drawings use', () => {
    expect(parseColor('black')).toEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(parseColor('White')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('red')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor('green')).toEqual({ r: 0, g: 128, b: 0, a: 1 });
    expect(parseColor('grey')).toEqual(parseColor('gray'));
    for (const name of ['blue', 'gold', 'silver', 'yellow', 'orange', 'brown', 'purple']) expect(parseColor(name), name).not.toBeNull();
  });

  it('gives nothing for no color, a reference, a variable, or what it cannot read', () => {
    for (const none of [null, undefined, '', '   ', 'none', 'transparent', 'currentColor', 'currentcolor', 'inherit', 'url(#grad)', 'var(--lacquer)',
      '#12', '#12345', '#1234567', '#ggg', 'rgb()', 'rgb(1, 2)', 'rgb(a, b, c)', 'hsl(0, 100%, 50%)', 'rebeccapurple', 'tomato']) {
      expect(parseColor(none), String(none)).toBeNull();
    }
  });

  it('weighs lightness by how bright each primary looks', () => {
    expect(lightness(rgb('#000'))).toBe(0);
    expect(lightness(rgb('#fff'))).toBeCloseTo(1, 12);
    expect(lightness(rgb('#0f0'))).toBeGreaterThan(lightness(rgb('#f00')));
    expect(lightness(rgb('#f00'))).toBeGreaterThan(lightness(rgb('#00f')));
    expect(lightness(rgb('#808080'))).toBeCloseTo(128 / 255, 12);
    // Opacity is not lightness.
    expect(lightness(rgb('#80808080'))).toBe(lightness(rgb('#808080')));
  });

  it('gives hue, saturation and lightness as HSL does', () => {
    const at = (hex: string) => hueSat(rgb(hex));
    expect(at('#ff0000')).toEqual({ h: 0, s: 1, l: 0.5 });
    expect(at('#ffff00').h).toBeCloseTo(60, 9);
    expect(at('#00ff00').h).toBeCloseTo(120, 9);
    expect(at('#00ffff').h).toBeCloseTo(180, 9);
    expect(at('#0000ff').h).toBeCloseTo(240, 9);
    expect(at('#ff00ff').h).toBeCloseTo(300, 9);
    // A red leaning to blue wraps round to just under 360, never below 0.
    expect(at('#ff0001').h).toBeGreaterThan(359);
    expect(at('#ff0001').h).toBeLessThan(360);
    expect(at('#808080')).toEqual({ h: 0, s: 0, l: 128 / 255 });
    expect(at('#000000')).toEqual({ h: 0, s: 0, l: 0 });
    expect(at('#ffffff')).toEqual({ h: 0, s: 0, l: 1 });
    const brown = at('#8b5a2b');
    expect(brown.h).toBeCloseTo(29.4, 1);
    expect(brown.s).toBeCloseTo(0.528, 2);
    expect(brown.l).toBeCloseTo(0.357, 2);
  });

  it('keeps saturation between 0 and 1 for every color', () => {
    for (let r = 0; r <= 255; r += 17) for (let g = 0; g <= 255; g += 17) for (let b = 0; b <= 255; b += 17) {
      const { h, s, l } = hueSat({ r, g, b, a: 1 });
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(360);
      expect(l).toBeGreaterThanOrEqual(0);
      expect(l).toBeLessThanOrEqual(1);
    }
  });
});

describe('the tinctures', () => {
  it('are the five hatchings, each cut at its own angle', () => {
    expect([...HATCHES]).toEqual(['pale', 'fess', 'bend', 'sinister', 'dots']);
    expect(Object.keys(ROTATE).sort()).toEqual([...HATCHES].sort());
    expect(ROTATE).toEqual({ pale: 0, fess: 90, bend: -45, sinister: 45, dots: 0 });
  });

  it('turn upright lines the way their names say, in SVG’s downward y', () => {
    // An upright line, turned by `ROTATE`, runs in the direction (-sin, cos).
    const run = (hatch: Hatch) => {
      const a = (ROTATE[hatch] * Math.PI) / 180;
      return { x: -Math.sin(a), y: Math.cos(a) };
    };
    expect(run('pale').x).toBeCloseTo(0, 12);
    expect(Math.abs(run('fess').y)).toBeCloseTo(0, 12);
    // Bend: down and to the right. Sinister: down and to the left.
    expect(Math.sign(run('bend').x)).toBe(Math.sign(run('bend').y));
    expect(Math.sign(run('sinister').x)).toBe(-Math.sign(run('sinister').y));
  });

  it('follow heraldry: red upright, blue level, green to the right, purple to the left, gold in dots', () => {
    expect(tinctureOf(rgb('#c8102e'))).toBe('pale');
    expect(tinctureOf(rgb('#1f4e9c'))).toBe('fess');
    expect(tinctureOf(rgb('#2e8b57'))).toBe('bend');
    expect(tinctureOf(rgb('#6a2c91'))).toBe('sinister');
    expect(tinctureOf(rgb('#d4a017'))).toBe('dots');
    expect(tinctureOf(rgb('#e6c200'))).toBe('dots');
  });

  it('cut browns level like wood and grays upright like a wall', () => {
    for (const brown of ['#8b5a2b', '#5c3a1e', '#3b2a1d', '#6f4e37']) expect(tinctureOf(rgb(brown)), brown).toBe('fess');
    for (const gray of ['#808080', '#3a3a3a', '#a9a9a9', '#74677f']) expect(tinctureOf(rgb(gray)), gray).toBe('pale');
  });

  it('read the painted palette as an engraver would', () => {
    expect(tinctureOf(rgb(INK.umber))).toBe('fess');
    expect(tinctureOf(rgb(INK.vellum))).toBe('fess');
    expect(tinctureOf(rgb(INK.brass))).toBe('dots');
    expect(tinctureOf(rgb(INK.gilt))).toBe('dots');
    expect(tinctureOf(rgb(INK.oxblood))).toBe('pale');
    expect(tinctureOf(rgb(INK.lapis))).toBe('fess');
    expect(tinctureOf(rgb(INK.verdigris))).toBe('bend');
    // Ash, the tenth ink, is a gray with a little violet in it: a wall.
    expect(tinctureOf(rgb(INK.ash))).toBe('pale');
  });

  it('cover the whole wheel, every hue landing in one of the five', () => {
    for (let h = 0; h < 360; h += 3) {
      const a = (h / 60) % 6;
      const x = 1 - Math.abs((a % 2) - 1);
      const [r, g, b] = a < 1 ? [1, x, 0] : a < 2 ? [x, 1, 0] : a < 3 ? [0, 1, x] : a < 4 ? [0, x, 1] : a < 5 ? [x, 0, 1] : [1, 0, x];
      expect(HATCHES).toContain(tinctureOf({ r: r * 200, g: g * 200, b: b * 200, a: 1 }));
    }
  });
});

describe('tone', () => {
  it('runs from bare paper for pale colors to 0.8 for black, and no further', () => {
    expect(toneOf(rgb('#ffffff'))).toBe(0);
    expect(toneOf(rgb(LEAF))).toBe(0);
    expect(toneOf(rgb('#000000'))).toBeCloseTo(0.8, 12);
    expect(toneOf(rgb(PRINT))).toBeCloseTo(0.8, 12);
  });

  it('grows as a color darkens, and is eased so the middle tones print light', () => {
    let last = -1;
    for (let v = 255; v >= 0; v -= 5) {
      const t = toneOf({ r: v, g: v, b: v, a: 1 });
      expect(t).toBeGreaterThanOrEqual(last);
      last = t;
    }
    // A middle gray prints at well under half of the darkest tone.
    expect(toneOf(rgb('#808080'))).toBeLessThan(0.4 * 0.8);
  });

  it('has ten steps', () => {
    expect(TONES).toBe(10);
  });
});

describe('a painted fill, printed', () => {
  it('is nothing where it was nearly invisible', () => {
    expect(cutFill(rgb('#00000000'))).toEqual({ kind: 'none' });
    expect(cutFill(rgb('#000000'), 0.05)).toEqual({ kind: 'none' });
    expect(cutFill({ ...rgb('#000000'), a: 0.5 }, 0.1)).toEqual({ kind: 'none' });
  });

  it('is paper where it was pale', () => {
    for (const pale of ['#ffffff', LEAF, MARK, INK.bone, '#f5deb3', '#d0d0d0']) expect(cutFill(rgb(pale)), pale).toEqual({ kind: 'solid', color: LEAF, alpha: 1 });
  });

  it('is ink where it was nearly black', () => {
    for (const black of ['#000000', INK.lacquer, '#150f13']) expect(cutFill(rgb(black)), black).toEqual({ kind: 'solid', color: PRINT, alpha: 1 });
  });

  it('is ink where it was already in the printing ink, so a drawing made in ink prints its solids solid', () => {
    expect(cutFill(rgb(PRINT))).toEqual({ kind: 'solid', color: PRINT, alpha: 1 });
    // A part drawn in currentColor, on a page whose lettering the press has set in ink, reads back as this.
    expect(cutFill(rgb('rgb(29, 22, 16)'))).toEqual({ kind: 'solid', color: PRINT, alpha: 1 });
    // A shade lighter than the ink is a tone, cut in lines.
    expect(cutFill(rgb('#251912')).kind).toBe('lines');
  });

  it('is lines otherwise, in its tincture, as heavy as it was dark', () => {
    const umber = lines(cutFill(rgb(INK.umber)));
    expect(umber).toMatchObject({ hatch: 'fess', clear: false });
    expect(umber.tint).toBeUndefined();
    expect(lines(cutFill(rgb(INK.verdigris))).hatch).toBe('bend');
    expect(lines(cutFill(rgb(INK.brass))).hatch).toBe('dots');
    expect(lines(cutFill(rgb(INK.lapis))).tone).toBeGreaterThan(lines(cutFill(rgb(INK.vellum))).tone);
    let last = -1;
    for (let v = 186; v >= 40; v -= 4) {
      const tone = lines(cutFill({ r: v, g: v, b: v, a: 1 })).tone;
      expect(tone).toBeGreaterThanOrEqual(last);
      last = tone;
    }
  });

  it('keeps its tone a whole step from 0 to 9', () => {
    for (let v = 0; v <= 255; v += 3) for (const a of [1, 0.9, 0.6, 0.3, 0.1]) {
      const cut = cutFill({ r: v, g: Math.max(0, v - 20), b: Math.max(0, v - 40), a });
      if (cut.kind !== 'lines') continue;
      expect(Number.isInteger(cut.tone)).toBe(true);
      expect(Object.is(cut.tone, -0)).toBe(false);
      expect(cut.tone).toBeGreaterThanOrEqual(0);
      expect(cut.tone).toBeLessThan(TONES);
    }
  });

  it('takes an opacity laid on it as its own', () => {
    const c = rgb(INK.umber);
    expect(cutFill(c, 0.5)).toEqual(cutFill({ ...c, a: 0.5 }));
    expect(cutFill(c, 0.95)).toEqual(cutFill(c));
  });

  it('is a veil of paper where a pale wash was laid over something', () => {
    expect(cutFill(rgb('#ffffff'), 0.5)).toEqual({ kind: 'solid', color: LEAF, alpha: 0.5 });
    expect(cutFill(rgb(INK.bone), 0.93)).toEqual({ kind: 'solid', color: LEAF, alpha: 0.9 });
  });

  it('is clear lines where a dark wash was laid over something: a shadow, slanting', () => {
    const shadow = lines(cutFill(rgb('#000000'), 0.4));
    expect(shadow).toEqual({ kind: 'lines', hatch: 'sinister', tone: 4, clear: true });
    const tinted = lines(cutFill(rgb(INK.lapis), 0.5));
    expect(tinted.clear).toBe(true);
    expect(tinted.hatch).toBe('fess');
    // The heavier the wash, the heavier the lines.
    expect(lines(cutFill(rgb('#000000'), 0.8)).tone).toBeGreaterThan(shadow.tone);
  });

  it('leaves a wash too faint to cut', () => {
    expect(cutFill(rgb('#404040'), 0.1)).toEqual({ kind: 'none' });
  });
});

describe('painted lines and lettering, printed', () => {
  it('are ink, or paper where they were highlights', () => {
    expect(cutStroke(rgb('#000000'))).toEqual({ kind: 'solid', color: PRINT, alpha: 1 });
    expect(cutStroke(rgb(INK.oxblood))).toEqual({ kind: 'solid', color: PRINT, alpha: 1 });
    expect(cutStroke(rgb('#ffffff'))).toEqual({ kind: 'solid', color: MARK, alpha: 1 });
    expect(cutText(rgb(INK.lacquer))).toEqual({ kind: 'solid', color: PRINT, alpha: 1 });
    expect(cutText(rgb(INK.bone))).toEqual({ kind: 'solid', color: MARK, alpha: 1 });
  });

  it('keep their opacity, and vanish where it was nearly none', () => {
    expect(cutStroke(rgb('#000000'), 0.5)).toEqual({ kind: 'solid', color: PRINT, alpha: 0.5 });
    expect(cutText({ ...rgb('#000000'), a: 0.5 }, 0.5)).toEqual({ kind: 'solid', color: PRINT, alpha: 0.25 });
    expect(cutStroke(rgb('#000000'), 0.05)).toEqual({ kind: 'none' });
    expect(cutText(rgb('#000000'), 0.05)).toEqual({ kind: 'none' });
  });

  it('turn to paper at about the same lightness, lettering a little sooner', () => {
    const at = (y: number) => ({ r: y * 255, g: y * 255, b: y * 255, a: 1 });
    expect(cutStroke(at(0.63))).toMatchObject({ color: PRINT });
    expect(cutStroke(at(0.65))).toMatchObject({ color: MARK });
    expect(cutText(at(0.61))).toMatchObject({ color: PRINT });
    expect(cutText(at(0.63))).toMatchObject({ color: MARK });
  });
});

describe('lettering set on a page', () => {
  it('is always ink, even where it was pale', () => {
    for (const hex of ['#000000', INK.lacquer, INK.umber, INK.bone, INK.gilt, INK.lapis, INK.verdigris, '#ffffff']) expect(cutCssText(rgb(hex)), hex).toBe(PRINT);
  });

  it('keeps red for rubrics', () => {
    for (const hex of [INK.oxblood, '#a02020', '#8b0000', RUBRIC]) expect(cutCssText(rgb(hex)), hex).toBe(RUBRIC);
    // A pale red, a pink or a brownish red is lettering in ink.
    for (const hex of ['#ff9999', '#ffc0cb', '#7a5a50']) expect(cutCssText(rgb(hex)), hex).toBe(PRINT);
  });

  it('prints the inks as themselves', () => {
    expect(cutCssText(rgb(PRINT))).toBe(PRINT);
    expect(cutCssText(rgb(RUBRIC))).toBe(RUBRIC);
  });

  it('keeps its opacity', () => {
    expect(cutCssText(rgb('#00000080'))).toBe('rgba(29, 22, 16, 0.502)');
    expect(cutCssText({ ...rgb(INK.oxblood), a: 0.5 })).toBe('rgba(147, 50, 31, 0.5)');
  });
});

describe('an ink with an opacity', () => {
  it('is the ink itself when it is opaque', () => {
    expect(withAlpha(PRINT, 1)).toBe(PRINT);
    expect(withAlpha(LEAF, 0.9995)).toBe(LEAF);
  });

  it('is rgba() otherwise, to a thousandth', () => {
    expect(withAlpha(PRINT, 0.5)).toBe('rgba(29, 22, 16, 0.5)');
    expect(withAlpha(LEAF, 0.12345)).toBe('rgba(239, 229, 202, 0.123)');
    expect(withAlpha(MARK, 0)).toBe('rgba(233, 221, 191, 0)');
    expect(parseColor(withAlpha(RUBRIC, 0.25))).toEqual({ ...rgb(RUBRIC), a: 0.25 });
  });
});

describe('the names of lines', () => {
  const every: Lines[] = HATCHES.flatMap((hatch) => Array.from({ length: TONES }, (_, tone) => tone).flatMap((tone) =>
    [false, true].flatMap((clear) => [undefined, ...TINTS].map((tint) => ({ kind: 'lines' as const, hatch, tone, clear, ...(tint ? { tint } : {}) })))));

  it('say the hatching, the tone, whether the lines are clear, and the stone’s color', () => {
    expect(token({ kind: 'lines', hatch: 'pale', tone: 3, clear: false })).toBe('pale-3');
    expect(token({ kind: 'lines', hatch: 'sinister', tone: 4, clear: true })).toBe('sinister-4-c');
    expect(token(lines(cutTint('green')))).toBe('bend-2-green');
    expect(token({ kind: 'lines', hatch: 'dots', tone: 9, clear: true, tint: 'prismatic' })).toBe('dots-9-c-prismatic');
  });

  it('are different for every set of lines, and fit in a custom property’s name', () => {
    const names = every.map(token);
    expect(new Set(names).size).toBe(every.length);
    for (const n of names) expect(`--eg-${n}`).toMatch(/^--[a-z0-9-]+$/);
  });

  it('give each pattern an id of its own for each spacing, negative spacings included', () => {
    const cut = lines(cutTint('red'));
    expect(patternId(cut, 7)).toBe('eg-pale-2-red-g7');
    expect(patternId(cut, -3)).toBe('eg-pale-2-red-gm3');
    expect(patternId(cut, 0)).toBe('eg-pale-2-red-g0');
    const ids = new Set<string>();
    for (const c of every) for (let gi = -12; gi <= 40; gi++) ids.add(patternId(c, gi));
    expect(ids.size).toBe(every.length * 53);
    for (const id of ids) expect(id).toMatch(/^eg-[a-z0-9-]+$/);
  });
});

describe('the spacing of lines', () => {
  it('is about 3.2 pixels on screen at any scale', () => {
    for (const scale of [0.05, 0.25, 0.5, 1, 1.7, 3, 8]) {
      const gap = gapOf(gapIndex(scale));
      expect(gap * scale, `scale ${scale}`).toBeGreaterThan(3.2 / 2 ** (1 / 8) - 1e-9);
      expect(gap * scale, `scale ${scale}`).toBeLessThan(3.2 * 2 ** (1 / 8) + 1e-9);
    }
  });

  it('can be asked for at another pixel spacing', () => {
    expect(gapOf(gapIndex(1, 6.4))).toBeCloseTo(2 * gapOf(gapIndex(1)), 9);
  });

  it('comes in quarter octaves, closer as the drawing grows', () => {
    expect(gapOf(0)).toBe(1);
    expect(gapOf(4)).toBe(2);
    expect(gapOf(-4)).toBe(0.5);
    let last = Infinity;
    for (let s = 0.02; s < 50; s *= 1.3) {
      const gi = gapIndex(s);
      expect(Number.isInteger(gi)).toBe(true);
      expect(gi).toBeLessThanOrEqual(last);
      last = gi;
    }
  });

  it('stays within bounds for a drawing not drawn at all, or drawn enormous', () => {
    expect(gapIndex(0)).toBe(40);
    expect(gapIndex(-1)).toBe(40);
    expect(gapIndex(1e-9)).toBe(40);
    expect(gapIndex(1e9)).toBe(-12);
    expect(gapIndex(Infinity)).toBe(-12);
  });
});

describe('a pattern of lines', () => {
  const pattern = (hatch: Hatch, tone = 4, clear = false, gi = 4, tint?: Tint) => patternMarkup('p', hatch, tone, clear, gi, tint);

  it('is one pattern, laid in the drawing’s own units, with the id it is given', () => {
    for (const hatch of HATCHES) {
      const m = patternMarkup('eg-test', hatch, 5, false, 6);
      expect(m.startsWith('<pattern id="eg-test" patternUnits="userSpaceOnUse"')).toBe(true);
      expect(m.endsWith('</pattern>')).toBe(true);
      expect(m.match(/<pattern\b/g)).toHaveLength(1);
      // Every element inside is closed.
      expect(m.replace(/<pattern[^>]*>|<\/pattern>/g, '').replace(/<[a-z]+\b[^>]*\/>/g, '')).toBe('');
      for (const n of [...attrs(m, 'width'), ...attrs(m, 'height'), ...attrs(m, 'x'), ...attrs(m, 'y'), ...attrs(m, 'r')]) expect(Number.isFinite(Number(n)), n).toBe(true);
    }
  });

  it('is a tile one step wide for lines, and a little wider for dots', () => {
    const gap = gapOf(4);
    expect(attrs(pattern('pale'), 'width')[0]).toBe(String(gap));
    expect(attrs(pattern('pale'), 'height')[0]).toBe(String(gap));
    expect(Number(attrs(pattern('dots'), 'width')[0])).toBeCloseTo(gap * 1.15, 3);
  });

  it('is turned to its tincture’s angle, and not turned at all when upright', () => {
    expect(pattern('pale')).not.toContain('patternTransform');
    expect(pattern('dots')).not.toContain('patternTransform');
    expect(pattern('fess')).toContain('patternTransform="rotate(90)"');
    expect(pattern('bend')).toContain('patternTransform="rotate(-45)"');
    expect(pattern('sinister')).toContain('patternTransform="rotate(45)"');
  });

  it('lays the plate mark’s paper behind its lines, unless they are clear', () => {
    for (const hatch of HATCHES) {
      expect(pattern(hatch, 4, false)).toContain(`fill="${MARK}"`);
      expect(pattern(hatch, 4, true)).not.toContain(`fill="${MARK}"`);
      expect(pattern(hatch, 4, true)).toContain(`fill="${PRINT}"`);
    }
  });

  it('lays a stone’s wash over the paper and under the lines', () => {
    for (const t of TINTS) {
      const m = pattern(lines(cutTint(t)).hatch, 2, false, 4, t);
      const paper = m.indexOf(`fill="${MARK}"`);
      const wash = m.indexOf(`fill="${PIGMENT[t]}" fill-opacity="0.78"`);
      const ink = m.indexOf(`fill="${PRINT}"`);
      expect(paper).toBeGreaterThan(-1);
      expect(wash).toBeGreaterThan(paper);
      expect(ink).toBeGreaterThan(wash);
    }
    expect(pattern('pale')).not.toContain('fill-opacity');
  });

  it('cuts its lines heavier as the tone deepens, and leaves paper between even the darkest', () => {
    const gap = gapOf(4);
    let last = 0;
    for (let tone = 0; tone < TONES; tone++) {
      const m = pattern('pale', tone, true);
      const w = Number(attrs(m, 'width')[1]);
      const x = Number(attrs(m, 'x')[0]);
      expect(w).toBeGreaterThan(last);
      expect(w).toBeLessThan(gap * 0.7);
      // Centered in its step, and running past the tile's ends so the lines join.
      expect(x + w / 2).toBeCloseTo(gap / 2, 2);
      expect(attrs(m, 'y')[0]).toBe('-1');
      expect(Number(attrs(m, 'height')[1])).toBeCloseTo(gap + 2, 3);
      last = w;
    }
  });

  it('sets its dots larger as the tone deepens, two to a tile', () => {
    let last = 0;
    for (let tone = 0; tone < TONES; tone++) {
      const m = pattern('dots', tone, true);
      expect(m.match(/<circle\b/g)).toHaveLength(2);
      const [r1, r2] = attrs(m, 'r').map(Number);
      expect(r1).toBe(r2);
      expect(r1).toBeGreaterThan(last);
      last = r1;
    }
  });
});
