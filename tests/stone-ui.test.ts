import { describe, expect, it } from 'vitest';
import { handCard, instrumentStatus, tipHtml, wildSource, type Model } from '../src/view';
import { stoneSvg } from '../src/art/stones';
import { stone } from './helpers';

const hand = [
  stone({ id: 'a', type: 'amber', intrinsic: 'moonstone', enhancements: ['amber', 'amber', 'golden', 'topaz', 'onyx'] }),
  stone({ id: 'b', type: 'prism' }),
  stone({ id: 'c', color: 'prismatic' }),
  stone({ id: 'd' }),
];

function table(wilds: string[] = [], erasure = false): Model {
  return {
    phase: 'playing', hand, moon: { a: 2 }, tithes: { a: 25 }, instrumentId: 'prism',
    wilds, instrument: { wilds }, engravings: [['prismatic'], ['sanctuary'], ['sanctuary']],
    challenge: { measure: erasure ? { kind: 'omen', omens: ['erasure'], dormant: [2] } : null },
  } as unknown as Model;
}

describe('Reading stones in the hand', () => {
  it('bounds the caption without losing the names, effects, counts or charge information', () => {
    const model = table(['a']);
    const card = handCard(model, hand[0], 0);
    expect(card).toContain('<span class="cut-label">6 cuts</span>');
    expect(card).toMatch(/aria-label="1\. Moonstone · Amber ×3 · Gilded · Topaz · Onyx, red, base 10, 2 charges, \$25 back on first score"/);
    const attrs = card.slice(0, card.indexOf('>'));
    const dataset = Object.fromEntries(Array.from(attrs.matchAll(/data-(\w+)="([^"]*)"/g), m => [m[1], m[2]]));
    dataset.wild = wildSource(model, hand[0]);
    const text = tipHtml({ dataset, closest: () => null } as unknown as HTMLElement, model);
    expect(text).toContain('Wild from the Prism');
    expect(text).toContain('6 inscriptions');
    expect(text.match(/Amber ×3/g)).toHaveLength(1);
    expect(text).toContain('gains 6 base value');
    expect(text).toContain('Onyx.');
    expect(text).toContain('2 charges');
  });

  it('keeps a single short inscription name and the exact uninscribed nature', () => {
    const model = table();
    expect(handCard(model, hand[1], 1)).toContain('<span class="cut-label">Tourmaline</span>');
    expect(handCard(model, hand[3], 3)).toContain('<span class="name">Stone</span>');
  });

  it('locates actual Prism grants by identity after a change of slot', () => {
    const model = table(['a']);
    expect(instrumentStatus(model)).toBe('Slot 1 is wild');
    model.hand = [...hand].reverse();
    expect(instrumentStatus(model)).toBe('Slot 4 is wild');
    model.instrument.wilds = model.wilds = ['a', 'd'];
    expect(instrumentStatus(model)).toBe('Wild · 1, 4');
    model.wilds = [];
    expect(instrumentStatus(model)).toBe('No wilds granted');
    expect(wildSource(model, hand[0])).toBe('');
  });

  it('distinguishes temporary grants, color, Tourmaline and point effects even when marks are silenced', () => {
    const model = table(['a']);
    model.wilds = ['a', 'd'];
    expect(hand.map(s => wildSource(model, s))).toEqual(['prism', 'tourmaline', 'natural', 'temporary']);
    const quiet = table(['a'], true);
    expect(hand.map(s => wildSource(quiet, s))).toEqual(['prism', '', 'natural', '']);
    expect(wildSource(quiet, hand[3], 0)).toBe('point');
    expect(wildSource(quiet, hand[1], 1)).toBe('tourmaline');
    expect(wildSource(quiet, hand[1], 2)).toBe('');
  });
});

describe('The Geode and the Chimera', () => {
  const art = (over: object) => stoneSvg({ id: 'same', color: 'blue', type: 'ordinary', ...over }).replace(/ id="[^"]*"|url\(#[^)]*\)/g, '');
  it('shows how far a Geode has cracked', () => {
    const drawn = [0, 1, 2].map(cracks => art({ intrinsic: 'geode', cracks }));
    expect(new Set(drawn).size).toBe(3);
    expect(art({ intrinsic: 'geode' })).toBe(drawn[0]);
  });
  it('keeps the Chimera’s scales under the nature it wears', () => {
    expect(art({ intrinsic: 'gold', chimera: true })).not.toBe(art({ intrinsic: 'gold' }));
  });
});
