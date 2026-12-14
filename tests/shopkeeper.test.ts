import { describe, expect, it } from 'vitest';
import { LINES, arrivalOccasion, createVoice, departureOccasion, gazeFor, isRemarkable, type Occasion, type Visit } from '../src/shopkeeper';

const visit = (over: Partial<Visit> = {}): Visit => ({
  measure: 4,
  beyond: false,
  scored: 300,
  target: 250,
  met: true,
  newLegendary: false,
  ...over,
});

/** A small deterministic stand-in for Math.random. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('the Shopkeeper chooses what to say', () => {
  it('meets a new practitioner before anything else', () => {
    expect(arrivalOccasion(visit({ met: false, newLegendary: true, scored: 9999, measure: 8 }))).toBe('first');
  });

  it('puts what really happened ahead of the calendar', () => {
    expect(arrivalOccasion(visit({ newLegendary: true, measure: 3 }))).toBe('legendary');
    expect(arrivalOccasion(visit({ scored: 500, target: 250, measure: 6 }))).toBe('big');
    expect(arrivalOccasion(visit({ beyond: true, measure: 11 }))).toBe('beyond');
  });

  it('marks the third, the sixth and the eve of the ninth', () => {
    expect(arrivalOccasion(visit({ measure: 3 }))).toBe('third');
    expect(arrivalOccasion(visit({ measure: 6 }))).toBe('sixth');
    expect(arrivalOccasion(visit({ measure: 8 }))).toBe('ninth');
    expect(arrivalOccasion(visit({ measure: 1 }))).toBe('early');
    expect(arrivalOccasion(visit({ measure: 2 }), () => 0.9)).toBe('greet');
    expect(arrivalOccasion(visit({ measure: 5 }))).toBe('greet');
  });

  it('calls a Measure remarkable only at twice its target', () => {
    expect(isRemarkable({ scored: 499, target: 250 })).toBe(false);
    expect(isRemarkable({ scored: 500, target: 250 })).toBe(true);
    expect(isRemarkable({ scored: 10, target: 0 })).toBe(false);
  });

  it('speaks of an Omen before it and is delighted after it', () => {
    expect(arrivalOccasion(visit({ measure: 2, omen: 'lesser-omen' }))).toBe('lesser-omen');
    expect(arrivalOccasion(visit({ measure: 5, omen: 'greater-omen' }))).toBe('greater-omen');
    // The Third, the Sixth and the eve of the Ninth share these visits with the Omen lines.
    expect(arrivalOccasion(visit({ measure: 8, omen: 'final-omen' }), () => 0.9)).toBe('final-omen');
    expect(arrivalOccasion(visit({ measure: 3, overcame: true }), () => 0.9)).toBe('overcome');
    expect(arrivalOccasion(visit({ measure: 6, overcame: true, scored: 9999 }), () => 0.9)).toBe('overcome');
    expect(arrivalOccasion(visit({ measure: 3, overcame: true, newLegendary: true }))).toBe('legendary');
    expect(departureOccasion({ measure: 8, beyond: false, omen: 'final-omen' })).toBe('final-omen');
    expect(departureOccasion({ measure: 5, beyond: false, omen: 'greater-omen' })).toBe('greater-omen');
  });

  it('uses the brief\'s own lines for the Omens', () => {
    expect(LINES['lesser-omen']).toEqual(['Oh. I have seen that marking before.', 'Here, have a look at this.', 'I think I\'ve a manuscript concerning that one.', 'Take your time with the arrangement.']);
    expect(LINES['greater-omen']).toEqual(['I\'ve read about this. I wonder how you\'ll find it.', 'Perhaps another arrangement will work.', 'I should very much like to hear what happens.']);
    expect(LINES['final-omen']).toEqual(['Will you come back and tell me what you find?', 'I wish I could go with you.', 'Listen carefully.', 'Don\'t be frightened.', 'I shall be waiting.']);
    expect(LINES.overcome).toEqual(['You\'ve done it!', 'Oh, wonderful!', 'Come and tell me about it.', 'I must write this down.']);
  });

  it('says goodbye tenderly only before the Ninth', () => {
    expect(departureOccasion({ measure: 8, beyond: false })).toBe('ninth');
    expect(departureOccasion({ measure: 4, beyond: false })).toBe('leave');
    expect(departureOccasion({ measure: 12, beyond: true })).toBe('leave');
  });
});

describe('the Shopkeeper does not repeat himself', () => {
  it('works through a whole pool before any line comes round again', () => {
    for (const occasion of Object.keys(LINES) as Occasion[]) {
      const voice = createVoice(seeded(occasion.length * 97));
      const said = LINES[occasion].map(() => voice.line(occasion));
      expect(new Set(said).size).toBe(LINES[occasion].length);
      for (const line of said) expect(LINES[occasion]).toContain(line);
    }
  });

  it('does not open a refilled pool with the line just said', () => {
    for (let seed = 1; seed < 40; seed++) {
      const voice = createVoice(seeded(seed));
      let last = '';
      for (let i = 0; i < 60; i++) {
        const line = voice.line('bought');
        expect(line).not.toBe(last);
        last = line;
      }
    }
  });

  it('knows where to look for every peculiar thought', () => {
    const places = new Set(['shelf-left', 'shelf-right', 'floor', 'ceiling', 'you']);
    for (const line of LINES.peculiar) expect(places.has(gazeFor(line))).toBe(true);
  });

  it('speaks inside the world, never about the game', () => {
    const outside = /\b(game|player|click|loot|shop|boss|level up|run|(this|next|last|a|the) round)\b/i;
    for (const pool of Object.values(LINES)) {
      for (const line of pool) expect(line).not.toMatch(outside);
    }
  });

  it('never remarks on the practitioner\'s money, even when a price is out of reach (0.11)', () => {
    const purse = /(\$|\b(money|purse|coins?|dollars?|afford|enough|cheap|expensive|poor|rich|count that)\b|a little more)/i;
    for (const pool of Object.values(LINES)) {
      for (const line of pool) expect(line).not.toMatch(purse);
    }
  });
});
