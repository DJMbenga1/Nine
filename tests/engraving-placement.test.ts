import { expect, it } from 'vitest';
import { stone } from './helpers';
import { catalog } from '../src/folios';
import { ENGRAVING_DEFS, ENGRAVING_IDS, SPECIAL_TYPES, STONE_DEFS, inscriptionPrice } from '../src/game/defs';
import { buyEngraving, createRun, engraveCopy, placeStone, relocateEngraving, setTarget } from '../src/game/game';
import { inventoryReport } from '../src/game/workshop';
import { denTray, relicTray } from '../src/relictray';
import { codexMarkup, engravingPickMarkup } from '../src/view';

function shop(id: 'looking-glass' | 'wormhole') {
  const game = setTarget(createRun(11, { board: 'nexus', challenges: false, keepsakes: false }), 0);
  game.money = 3;
  game.shop!.engravings = [{ id, sold: false }];
  return game;
}

function picker(game: ReturnType<typeof shop>, pos: number | null, pair?: number) {
  return engravingPickMarkup({ ...game, picking: { kind: 'engraving', offer: 0, pos, pair }, challenge: { upcoming: null } });
}

it('rejects the self-opposite center for Looking Glass before payment and in the picker', () => {
  const game = shop('looking-glass');
  expect(buyEngraving(game, 0, 24)).toMatchObject({ ok: false, state: { money: 3 } });
  expect(picker(game, null)).toMatch(/data-pos="24"[^>]*disabled/);
  expect(picker(game, 24)).toMatch(/data-act="confirm-engraving"[^>]*disabled/);
  expect(buyEngraving(game, 0, 0).ok).toBe(true);
  game.engravings.forEach((marks, i) => { if (i !== 24) marks.push('looking-glass'); });
  expect(inventoryReport(game).pools.engraving.map(x => x.id)).not.toContain('looking-glass');
});

it('keeps the last bare point available as the second Wormhole end only', () => {
  const game = shop('wormhole');
  game.engravings.forEach((marks, i) => { if (i !== 24) marks.push('echo'); });
  expect(picker(game, null)).toMatch(/data-pos="24"[^>]*disabled/);
  expect(picker(game, 1)).not.toMatch(/data-pos="24"[^>]*disabled/);
  expect(picker(game, 1, 1)).toMatch(/data-act="confirm-engraving"[^>]*disabled/);
  expect(picker(game, 1, 24)).not.toMatch(/data-act="confirm-engraving"[^>]*disabled/);
  expect(buyEngraving(game, 0, 1, 24).ok).toBe(true);
});

it('filters invalid Looking Glass relic destinations while allowing other engravings at the center', () => {
  const game = shop('looking-glass');
  game.relics = ['the-wandering-sigil'];
  game.engravings[0] = ['looking-glass', 'echo'];
  expect(relocateEngraving(game, 0, 24, 'looking-glass').ok).toBe(false);
  expect(relocateEngraving(game, 0, 24, 'echo').ok).toBe(true);
  expect(denTray(game, { pos: 0, id: 'looking-glass' })?.sigil?.points.map(x => x.pos)).not.toContain(24);
});

it('offers Burin copies only when the chosen engraving works at the destination', () => {
  const run = setTarget(createRun(11, { board: 'nexus', challenges: false, keepsakes: false }), 99999);
  run.relics = ['the-self-cutting-burin'];
  run.auspices = [];
  run.board[23] = stone({ id: 'left' });
  run.board[19] = stone({ id: 'right' });
  run.hand[0] = stone({ id: run.hand[0].id });
  run.engravings[23] = ['looking-glass'];
  run.engravings[19] = ['looking-glass'];
  expect(placeStone(run, 0, 24).state.memory.burin).toBeNull();
  run.engravings[23].push('echo');
  const formed = placeStone(run, 0, 24).state;
  expect(engraveCopy(formed, 23, 24, 'looking-glass').ok).toBe(false);
  expect(engraveCopy(formed, 23, 24, 'echo').ok).toBe(true);
  const offered = relicTray(formed, null, null)?.choices.map(x => x.arg);
  expect(offered).toContain('23:24:echo');
  expect(offered).not.toContain('23:24:looking-glass');
});

it('shows current prices and names in both Codex layouts', () => {
  const entries = catalog([]).engravings.entries;
  expect(entries).toHaveLength(13);
  const markup = codexMarkup();
  for (const id of ENGRAVING_IDS) {
    const { name, effect } = ENGRAVING_DEFS[id];
    expect(entries.find(e => e.name === name)).toMatchObject({ rule: effect, price: 3 });
    expect(markup.includes('<h4>' + name + ' <small>$3</small>')).toBe(true);
  }
  for (const type of SPECIAL_TYPES) {
    expect(markup.includes(`<h4>${STONE_DEFS[type].name} <small>$${inscriptionPrice(type)}</small>`)).toBe(true);
  }
  expect(markup.includes('Three Ambers')).toBe(false);
  expect(markup.includes('a Prismatic engraving')).toBe(false);
});
