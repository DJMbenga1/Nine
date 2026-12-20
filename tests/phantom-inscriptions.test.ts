import { describe, expect, it } from 'vitest';
import { reckon, winReceipt } from '../src/reckoning';
import { reckoningMarkup } from '../src/view';
import { discardSlip } from '../src/discardview';
import { STONE_TYPES } from '../src/game/defs';
import {
  chalcedonyTargets, createRun, moveStone, moveTargets, placeStone,
  previewMove, previewPlace, pullTargets, standingLineColors,
} from '../src/game/game';
import type { StoneType } from '../src/game/types';
import { arrange, asOrdinary, stone } from './helpers';

function start(type: StoneType, origin = 1) {
  const run = asOrdinary(createRun(17, { keepsakes: false, challenges: false }));
  const state = arrange(run, { hand: run.hand.slice(0, 2).map(s => s.id), target: 10000 });
  state.relics = ['haunted-ground'];
  state.board[origin] = stone({ id: 'p', intrinsic: 'phantom', rarity: 'legendary', type, baseValue: 30 });
  state.hand[0] = stone({ id: state.hand[0].id });
  return state;
}

function slide(type: StoneType, to = 9) {
  const state = start(type);
  state.board[0] = stone({ id: 'a' });
  if (type === 'prism') state.board[1]!.color = 'blue';
  const result = moveStone(state, 1, to);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(previewMove(state, 1, to));
  expect(result.state.board[1]).toMatchObject({ type, spectral: true, ghostActions: 3 });
  return result;
}

function score(type: StoneType, extra: number[] = []) {
  const state = slide(type).state;
  for (const pos of extra) state.board[pos] = stone({ id: 'r' + pos });
  state.completedMills = standingLineColors(state).map(m => m.millId);
  if (type === 'obsidian') state.scoredLines = [0];
  if (type === 'opal') {
    state.board[0]!.type = 'golden';
    state.hand[0].type = 'emerald';
  }
  const result = placeStone(state, 0, 2);
  expect(result.ok).toBe(true);
  expect(result.score).toEqual(previewPlace(state, 0, 2));
  const part = result.score!.mills.flatMap(m => m.parts).find(p => p.stoneId === 'ghost-p-1')!;
  expect(part).toBeDefined();
  return { result, part };
}

describe('individual Phantom inscriptions', () => {
  it.each(STONE_TYPES.filter(t => t !== 'ordinary'))('%s on the ghost', type => {
    switch (type) {
      case 'golden':
        expect(score(type).result.score!.money).toContainEqual(expect.objectContaining({ stoneId: 'ghost-p-1', amount: 1 }));
        break;
      case 'ruby':
        expect(score(type).result.state.board[1]?.baseValue).toBe(40);
        break;
      case 'mercury': {
        const parts = slide(type, 2).score!.mills[0].parts;
        expect(parts.find(p => p.position === 1)?.amount).toBe(30);
        expect(parts.find(p => p.position === 2)?.amount).toBe(80);
        break;
      }
      case 'crown':
        expect(score(type, [3, 4]).part.amount).toBe(120);
        break;
      case 'hematite':
      case 'emerald':
        expect(score(type).part.amount).toBe(30);
        break;
      case 'sapphire':
        expect(score(type).part.amount).toBe(55);
        break;
      case 'prism':
        expect(score(type).result.score!.mills[0].color).toBe('red');
        break;
      case 'amethyst': {
        const state = start(type, 0);
        state.board[6] = stone({ id: 'a' });
        state.board[1] = stone({ id: 'b' });
        const next = moveStone(state, 0, 7).state;
        const result = placeStone(next, 0, 2);
        expect(result.score).toEqual(previewPlace(next, 0, 2));
        expect(result.score!.resonance[0]).toMatchObject({ amethyst: true, retention: 100 });
        break;
      }
      case 'onyx':
        expect(score(type).part.amount).toBe(90);
        expect(score(type, [6, 7]).part.amount).toBe(30);
        break;
      case 'quartz':
        expect(score(type, [6, 7]).part.amount).toBe(30);
        break;
      case 'opal':
        expect(score(type).part.amount).toBe(120);
        break;
      case 'amber':
        expect(score(type).result.state.board[1]?.baseValue).toBe(34);
        break;
      case 'jasper':
        expect(score(type).result.state.board[1]?.baseValue).toBe(30);
        break;
      case 'topaz': {
        const state = slide(type, 2).state;
        state.board[7] = stone({ id: 'b' });
        const result = placeStone(state, 0, 6);
        expect(result.score).toEqual(previewPlace(state, 0, 6));
        expect(result.score!.money).toContainEqual(expect.objectContaining({ stoneId: 'ghost-p-1', amount: 2 }));
        break;
      }
      case 'obsidian':
        expect(score(type).part.amount).toBe(90);
        break;
      case 'magnetic': {
        const state = slide(type).state;
        expect(moveTargets(state, 1)).toEqual([]);
        expect(pullTargets(state)).toEqual([]);
        break;
      }
      case 'unstable': {
        const { result, part } = score(type);
        expect(part.amount).toBe(210);
        expect(result.state.board[1]).toBeNull();
        expect(result.state.board[9]?.id).toBe('p');
        break;
      }
      case 'chalcedony':
        expect(chalcedonyTargets(slide(type, 2).state)).toEqual([2]);
        break;
      case 'lapis':
        expect(score(type, [6, 7]).part.amount).toBe(30);
        break;
      default:
        throw new Error('Missing ghost check for ' + type);
    }
  });
});

function sheet(result: ReturnType<typeof moveStone>) {
  return reckoningMarkup({
    beats: reckon(result), board: result.snapshot!.board, before: '0', after: result.state.scoreExact,
    total: result.score!.exact, round: result.state.round, action: 1, motion: result.motion!, mastery: result.state.mastery,
  });
}

describe('ghost scoring receipts', () => {
  it('separates temporary Growth from permanent Growth on the same slide', () => {
    const result = slide('ruby', 2);
    const markup = sheet(result);
    expect(markup).toMatch(/Until the ghost fades.*Phantom’s ghost.*Growth \+10/s);
    expect(markup.split('Lasts for the rest of the Attempt')[1]).not.toContain('Phantom’s ghost');
    expect(winReceipt(reckon(result)).details).toContain('1 stone grew · 1 ghost grew');
  });

  it('announces a ghost shattering independently of The Black Testament', () => {
    const state = start('unstable');
    state.board[0] = stone({ id: 'a' });
    state.relics.push('black-testament');
    const result = moveStone(state, 1, 2);
    expect(reckon(result)).toContainEqual(expect.objectContaining({
      kind: 'fate', fadedGhosts: [{ stoneId: 'ghost-p-1', position: 1 }],
      shattered: [{ stoneId: 'p', position: 2 }],
    }));
    expect(sheet(result)).toContain('Unstable shattered red Phantom’s ghost.');
    expect(winReceipt(reckon(result)).details).toContain('1 ghost shattered');
  });

  it('shows Amber while the ghost survives and skips gains on the action it fades', () => {
    const state = slide('amber').state;
    expect(discardSlip(state, 0)?.lines.some(line => line.text.includes('Ghost gains 2'))).toBe(true);
    state.board[1]!.ghostActions = 1;
    expect(discardSlip(state, 0)?.lines.some(line => line.text.includes('Ghost gains'))).toBe(false);
    const result = placeStone(state, 0, 2);
    expect(result.state.board[1]).toBeNull();
    expect(sheet(result)).not.toContain('Until the ghost fades');
    expect(winReceipt(reckon(result)).details).not.toContain('ghost grew');
  });
});
