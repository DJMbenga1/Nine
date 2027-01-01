import { describe, expect, it } from 'vitest';
import { rewardsMarkup } from '../src/finaleView';
import { finaleFor, ladderFinale, prizeInterval } from '../src/finale';
import { leaves } from '../src/keeperBook';
import { DEEDS, FINDS } from '../src/game/unlocks';
import main from '../src/main.ts?raw';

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

  it('does not call the last page new when the signature has already opened it', () => {
    const last = (signed: boolean, improved = false) => finaleFor(game, 9, [], improved, undefined, [], signed);
    expect(last(false).prizes.map(p => p.detail)).toEqual(['Page IX of IX']);
    expect(last(true).prizes.map(p => p.kind)).toEqual(['beyond']);
    expect(last(true, true).prizes.map(p => p.kind)).toEqual(['mastery']);
    expect(last(true).page).toBe(leaves[8]);
    // It opens the ninth page only, and a page signed by this very victory is new.
    expect(finaleFor(game, 8, [], false, undefined, [], true).prizes.map(p => p.detail)).toEqual(['Page VIII of IX']);
    expect(main).toContain("secrets().has('signed') && playlog.freshLeaf !== 'signed')");
  });

  it('gives each deed on the ladder a medal, before the page and the Degree', () => {
    const win = finaleFor(game, 1, ['seance'], true, 1, ['ninth', 'measure-6', 'relics:the-pontifex']);
    expect(win.prizes.map(p => p.kind)).toEqual(['room', 'found', 'opened', 'opened', 'page', 'mastery', 'degree']);
    expect(win.prizes[1]).toMatchObject({ label: 'Relic unlocked', title: 'The Pontifex', detail: 'For scoring a Bridge' });
    expect(win.prizes[2]).toMatchObject({ label: 'Device unlocked', title: 'The Carillon', detail: 'For completing Measure VII' });
    expect(win.prizes[3].title).toBe('The Weaver');
    expect(ladderFinale(['degree-12', 'degree-15'])!.prizes).toMatchObject([
      { label: 'Nature unlocked', title: 'Geode', detail: 'For winning at Degree XIII' },
      { label: 'Nature unlocked', title: 'Chimera', detail: 'For winning at Degree XVI' },
    ]);
  });

  it('shows what a loss opened, without the victory crest', () => {
    expect(ladderFinale([])).toBeUndefined();
    const loss = ladderFinale(['measure-6', 'engravings:echo'])!;
    expect(loss.prizes.map(p => p.title)).toEqual(['The Echo', 'The Carillon']);
    expect(rewardsMarkup(loss, game.instrumentId, '')).not.toContain('victory-crest');
    // A room he never got to speak of still has its medal.
    expect(ladderFinale([], ['orrery'])!.prizes.map(p => p.title)).toEqual(['The Orrery']);
    expect(rewardsMarkup(finaleFor(game, 1, [], false), game.instrumentId, '')).toContain('victory-crest');
  });

  it('forgets the rooms once their medals are laid out, so a loss Beyond the Ninth does not show them again', () => {
    const laid = main.slice(main.indexOf('function showRewards()'), main.indexOf('function advanceFinale()'));
    expect(laid).toContain('markSeen(ladder, ...ladder.unseen);');
    expect(main).toContain('ladderFinale([...ladder.unseen], roomsIn(ladder.unseen))');
  });

  it('has words and art for every rung and every find', () => {
    const { prizes } = ladderFinale([...DEEDS, ...FINDS.map(find => find.key)])!;
    expect(prizes).toHaveLength(DEEDS.length + FINDS.length);
    for (const prize of prizes) expect(prize.title && prize.detail).toBeTruthy();
    expect(prizes.map(p => p.detail).join()).not.toMatch(/undefined|NaN/);
    expect(rewardsMarkup({ prizes }, game.instrumentId, '')).not.toContain('undefined');
  });
});
