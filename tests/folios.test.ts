import { HIDDEN_RELICS } from '../src/game/relics';
import { expect, it } from 'vitest';
import { catalog, index } from '../src/folios';
import { FORMATION_IDS, availableRelic, RELIC_IDS } from '../src/game/defs';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { OMEN_DEFS, omenRule } from '../src/omens';
import { OMEN_POOLS } from '../src/game/omens';

it('makes every chapter reachable once from the contents', () => {
  const book = catalog([]);
  expect(index.flatMap(([, ...keys]) => keys).sort()).toEqual(Object.keys(book).sort());
  expect(book.formations.entries).toHaveLength(9);
  expect(book.formations.entries).toHaveLength(FORMATION_IDS.length);
  expect(book.relics.entries).toHaveLength(RELIC_IDS.filter(availableRelic).length - HIDDEN_RELICS.length);
  expect(book.stones.entries).toHaveLength(INTRINSIC_IDS.length);
});

it('uses the four shop rarities for relics and natures, and the three Omen tiers', () => {
  const book = catalog([]);
  expect(book.omens.tiers).toEqual(['lesser', 'greater', 'final']);
  for (const ch of [book.relics, book.stones]) {
    expect(ch.tiers).toEqual(['common', 'uncommon', 'rare', 'legendary']);
    expect(new Set(ch.entries.map((e) => e.group))).toEqual(new Set(ch.tiers));
  }
  for (const ch of Object.values(book)) {
    if (!ch.tiers) expect(ch.entries.every((e) => !e.group)).toBe(true);
  }
});

it('leaves only the signs of unmet Omens in the book and out of search', () => {
  const id = OMEN_POOLS.greater[0];
  const entries = catalog([id]).omens.entries;
  expect(entries).toHaveLength(Object.values(OMEN_POOLS).flat().length);
  expect(entries.filter((e) => !e.secret)).toEqual([
    expect.objectContaining({ name: OMEN_DEFS[id].name, group: 'greater', rule: omenRule(id, null) }),
  ]);
  for (const entry of entries.filter((e) => e.secret)) {
    expect(entry.name + entry.rule + (entry.note ?? '')).toBe('');
  }
});
