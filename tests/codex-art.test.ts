import { describe, expect, it } from 'vitest';
import { CODEX_ART, CODEX_ART_IDS, codexArt } from '../src/art/codex';
import { BOX, CX } from '../src/art/codex/frame';
import { keeperLamp, scorch, traditionMark } from '../src/art/codex/marks';
import { INK } from '../src/art/palette';
import { PIGMENT } from '../src/art/plates/frame';
import { CODEX_MARGINS } from '../src/lore';
import { codexMarkup } from '../src/view';

const BUDGET = { head: 32_000, emblem: 18_000, slip: 16_000 } as const;
const plain = (svg: string) => svg.replace(/(id="|url\(#|href="#)[^")]+/g, '$1');

describe('the Codex as its copyists left it', () => {
  const codex = codexMarkup();

  it('writes every margin note once, where it belongs, in the hand that wrote it', () => {
    const asides = codex.match(/<aside class="margin /g) ?? [];
    expect(asides).toHaveLength(CODEX_MARGINS.length);
    for (const note of CODEX_MARGINS) {
      const words = note.text.replace(/~~([^~]+)~~/g, '<s>$1</s>');
      expect(codex.split(words).length - 1, note.at).toBe(1);
      if (note.reply) expect(codex, note.at).toContain(`class="m-reply hand-${note.reply.hand}"`);
    }
    // The Shopkeeper signs each card with his lamp, and only one page is scorched.
    const cards = CODEX_MARGINS.filter((note) => note.hand === 'keeper').length;
    expect(codex.match(/class="keeper-lamp"/g)).toHaveLength(cards);
    expect(codex.match(/class="cx-scorch"/g)).toHaveLength(1);
  });

  it('lets the notes disagree, correct themselves and answer one another, without ever saying a rule', () => {
    expect(CODEX_MARGINS.filter((note) => note.reply).length).toBeGreaterThanOrEqual(4);
    expect(CODEX_MARGINS.filter((note) => note.text.includes('~~')).length).toBeGreaterThanOrEqual(2);
    for (const note of CODEX_MARGINS) {
      expect(note.text, note.at).not.toMatch(/\d+ points|\$\d|\baction(s)?\b|\bMeasure\b/);
      expect(note.text.length, note.at).toBeLessThanOrEqual(90);
    }
  });

  it('marks each section with the sign of the tradition that copied it out', () => {
    expect(codex.match(/class="cx-mark cx-mark-philosophy"/g)).toHaveLength(3);
    expect(codex.match(/class="cx-mark cx-mark-alchemy"/g)).toHaveLength(2);
    expect(codex.match(/class="cx-mark cx-mark-spirit"/g)).toHaveLength(2);
    expect(codex).not.toMatch(/NaN|undefined/);
  });
});

describe('the Codex pictures', () => {
  const allowed = new Set<string>([...Object.values(INK), ...Object.values(PIGMENT), ...Object.values(CX)].map((c) => c.toLowerCase()));
  allowed.delete(INK.ash);

  it('draws each picture the same way every time, in its own box, within its weight', () => {
    for (const id of CODEX_ART_IDS) {
      const art = CODEX_ART[id];
      if (!art) continue;
      const a = codexArt(id);
      expect(plain(codexArt(id)), id).toBe(plain(a));
      expect(a, id).toContain(`viewBox="0 0 ${BOX[art.kind].w} ${BOX[art.kind].h}"`);
      expect(a, id).not.toMatch(/NaN|undefined|Infinity|§/);
      // The record's corner pictures are still-lifes, a little denser than an emblem.
      expect(a.length, id).toBeLessThan(id.startsWith('closing-') ? 22_000 : BUDGET[art.kind]);
      expect(id.startsWith(art.kind) || id.startsWith('closing-'), `${id} is a ${art.kind}`).toBe(true);
    }
  });

  it('uses the book\'s inks and pigments, never ash, and nothing the page cannot print', () => {
    for (const id of CODEX_ART_IDS) {
      const svg = codexArt(id);
      for (const color of svg.match(/#[0-9a-f]{6}\b/gi) ?? []) expect(allowed.has(color.toLowerCase()), `${id} ${color}`).toBe(true);
      expect(svg, id).not.toMatch(/<image|Gradient|<filter|Math\.random/);
    }
  });

  it('draws the small marks cleanly', () => {
    for (const mark of [traditionMark('philosophy'), traditionMark('alchemy'), traditionMark('spirit'), keeperLamp(), scorch()]) {
      expect(mark).not.toMatch(/NaN|undefined/);
      expect(mark).toContain('aria-hidden="true"');
    }
  });
});

describe('the record of an Attempt', () => {
  it('has a picture either side of its title, drawn for how the Attempt ended', () => {
    for (const id of ['closing-bell', 'closing-candle', 'closing-fires', 'closing-lamp'] as const) {
      const art = CODEX_ART[id];
      expect(art, id).not.toBeNull();
      expect(art?.kind, id).toBe('emblem');
    }
    // The quiet pair has no flame in it, and the Ninth's pair no smoke from a wick put out.
    expect(codexArt('closing-bell') + codexArt('closing-candle')).not.toContain('cx-flame');
    expect(codexArt('closing-candle')).toContain('cx-ember');
    expect(codexArt('closing-candle')).toContain('cx-smoke');
    expect(codexArt('closing-fires').match(/class="cx-flame/g)).toHaveLength(9);
    expect(codexArt('closing-lamp')).toContain('cx-flame-lamp');
  });

  it('stacks the three stones of the last mill in one color, as every mill is', () => {
    // The stones are the picture's only washes laid at 0.62.
    const washes = [...codexArt('closing-candle').matchAll(/fill="(#[0-9a-f]{6})" opacity="0.62"/gi)].map((match) => match[1].toLowerCase());
    expect(washes).toHaveLength(3);
    expect(new Set(washes).size).toBe(1);
    expect([PIGMENT.oxblood, PIGMENT.lapis, PIGMENT.verdigris].map((c) => c.toLowerCase())).toContain(washes[0]);
  });
});

describe('the study\'s other pages', () => {
  it('pictures Settings with its apparatus, the candle under the jar burning perfectly still', () => {
    const art = CODEX_ART['head-settings'];
    expect(art?.kind).toBe('head');
    expect(codexArt('head-settings')).not.toContain('cx-flame');
  });

  it('pictures the opening where the story reaches the reader, with only his lamp alight', () => {
    const svg = codexArt('head-arrival');
    expect(CODEX_ART['head-arrival']?.kind).toBe('head');
    expect(svg.match(/class="cx-flame/g)).toHaveLength(1);
    expect(svg).toContain('THIS WAY UP');
  });
});
