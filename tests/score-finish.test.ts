import { studyFormation } from '../src/game/lessonSteps';
import { describe, expect, it } from 'vitest';
import { placeStone } from '../src/game/game';
import { reckoningMarkup } from '../src/view';
import { firstLesson } from '../src/lesson';
import { gather, pointsOf, reckon, stoneSteps, totalOf, winReceipt, type Beat } from '../src/reckoning';

function onyxLine(cuts = 2) {
  let game = studyFormation(firstLesson());
  game.hand[1] = { ...game.hand[1], type: 'onyx', enhancements: Array(cuts).fill('unstable'), baseValue: 266 };
  game = placeStone(game, 0, 0).state;
  game = placeStone(game, 1, 1).state;
  const result = placeStone(game, 2, 2);
  const beats = reckon(result);
  const mill = beats.find(beat => beat.kind === 'mill')!;
  return { result, beats, stone: mill.touches[1] };
}

describe('a winning line', () => {
  it('separates a stone’s own multipliers from the other stones and flat bonuses', () => {
    const { result, beats, stone } = onyxLine();
    const sheet = reckoningMarkup({
      beats, board: result.snapshot!.board, before: '0', after: result.state.scoreExact, total: result.score!.exact,
      round: result.state.round, action: 3, motion: result.motion!, mastery: result.state.mastery,
    });
    expect(sheet.replace(/<[^>]*>/g, '')).toContain('266 ×3 = 798 → ×49 = 39102');
    expect(stoneSteps(stone)).toEqual([
      { label: 'Onyx ×3', before: 266n, factor: 3n, value: 798n },
      { label: 'Unstable ×49', before: 798n, factor: 49n, value: 39102n },
    ]);
    expect(stoneSteps(stone, 1)).toEqual([{ label: 'Unstable ×49', before: 798n, factor: 49n, value: 39102n }]);
    expect(stoneSteps(stone, 0)).toEqual([]);
    expect(totalOf(beats)).toBe(39102n + 10n + 10n + 30n);
    const receipt = winReceipt(beats);
    expect(receipt.details).toContain('shattered');
    expect(receipt.details).toContain('practice');
    expect([...receipt.folded].every(beat => pointsOf(beat) === 0n)).toBe(true);
    expect(totalOf(beats.filter(beat => !receipt.folded.has(beat)))).toBe(totalOf(beats));
  });

  it('keeps exact factors past the safe integer edge and skips grouped or older activations', () => {
    const { stone } = onyxLine(28);
    expect(stoneSteps(stone).at(-1)?.value).toBe(798n * 7n ** 28n);
    expect(stoneSteps(gather([stone, stone], 1)[0])).toEqual([]);
    expect(stoneSteps({ ...stone, scales: undefined })).toEqual([]);
  });

  it('keeps level-ups separate from the routine practice tally', () => {
    const beats: Beat[] = [
      { kind: 'mastery', relics: [], granted: [], practice: [{ id: 'simple', from: 1, to: 2, earned: 1, practice: 0, need: 4 }] },
      { kind: 'money', gains: [], total: 2, relics: [] },
    ];
    const receipt = winReceipt(beats);
    expect([...receipt.folded]).toEqual([beats[1]]);
    expect(receipt.details).toBe('+$2');
  });
});
