import { describe, expect, it } from 'vitest';
import { rewardsMarkup } from '../src/finaleView';
import { finaleFor, prizeInterval } from '../src/finale';
import { leaves } from '../src/keeperBook';

const game = { boardId: 'classic', instrumentId: 'astrolabe', degree: 0 } as const;

describe('after the Ninth', () => {
  it('opens the nine ledger pages in order and then offers Beyond', () => {
    const wins = Array.from({ length: 12 }, (_, i) => finaleFor(game, i + 1, [], false));
    expect(wins.slice(0, 9).map(win => win.page)).toEqual(leaves);
    expect(wins[9].page).toBeUndefined();
    expect(wins[9].prizes.map(p => p.kind)).toEqual(['beyond']);
    expect(prizeInterval(wins[9].prizes[0])).toBe(0);
    expect(rewardsMarkup(wins[9], game.instrumentId, '')).not.toContain('prize-medal');
  });

  it('celebrates the rooms earned throughout the Attempt alongside the new Degree, page and pairing', () => {
    const first = finaleFor(game, 1, ['orrery', 'automaton', 'seance'], true, 1);
    expect(first.prizes.map(p => p.kind)).toEqual(['room', 'room', 'room', 'page', 'mastery', 'degree']);
    expect(first.prizes.at(-1)?.title).toBe('The Light Purse');
    expect(first.prizes.at(-2)?.detail).toBe('The Classic · The Astrolabe');
  });

  it('uses the earned medals on the summary and ends on the newly unlocked Degree', () => {
    const win = finaleFor({ ...game, degree: 4 }, 3, ['seance', 'lab', 'seance'], true, 5);
    const markup = rewardsMarkup(win, game.instrumentId, 'To the closing record');
    expect(win.prizes.map(p => p.title)).toEqual(['The Séance', 'The locked drawer', 'Degree IV', 'The Fading Light']);
    expect(markup.match(/class="prize-medal"/g)).toHaveLength(4);
    expect(markup).toContain('inst-astrolabe');
    expect(markup).toContain(leaves[2]);
    expect(markup.indexOf('New mastery mark')).toBeLessThan(markup.indexOf('Degree V unlocked'));
    const beats = win.prizes.map(prizeInterval);
    expect(beats.every(ms => ms > 0)).toBe(true);
    expect(beats.at(-1)).toBeGreaterThan(Math.max(...beats.slice(0, -1)));
  });

  it('shows only genuinely new rewards on a replay or a new pairing at a lower Degree', () => {
    expect(finaleFor(game, 2, [], false).prizes.map(p => p.kind)).toEqual(['page']);
    expect(finaleFor(game, 10, [], true).prizes.map(p => p.kind)).toEqual(['mastery']);
    const last = finaleFor({ ...game, degree: 9 }, 11, [], true);
    expect(last.prizes.map(p => p.title)).toEqual(['Degree IX']);
  });
});
