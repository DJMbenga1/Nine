import { describe, expect, it } from 'vitest';
import { cutsceneMarkup } from '../src/cutscene';
import { degreeName } from '../src/degreeView';
import { DEGREES } from '../src/game/degrees';
import { finaleFor } from '../src/finale';

const { statSync } = await import('node:fs' as string);

describe('the Shopkeeper’s mark', () => {
  it.each(DEGREES.map(([name], level) => ({ name, level })))('shows $name at the completed level', ({ name, level }) => {
    const markup = cutsceneMarkup(true, level);
    expect(markup).toContain('class="film-skip"');
    expect(markup).toContain(`>${degreeName(level)}</text>`);
    expect(markup).toContain(`>${name}</text>`);
    if (level) {
      expect(markup).toContain(`rotate(${(level - 1) * 40})`);
      expect(markup).toContain('class="degree-plate"');
    } else {
      expect(markup).not.toContain('class="film-sigil"');
      expect(markup).not.toContain('Degree 0');
    }
  });

  it('stamps the completed Degree even when the next one opens', () => {
    const game = { boardId: 'classic', instrumentId: 'astrolabe', degree: 4 } as const;
    const rewards = finaleFor(game, 5, [], true, 5);
    expect(rewards.prizes.at(-1)?.label).toBe('Degree V unlocked');
    expect(cutsceneMarkup(true, game.degree)).toContain('>IV</text>');
    expect(cutsceneMarkup(true, game.degree)).not.toContain('Degree V');
  });

  it('shows Lights Out on defeat with a working skip action and no Degree', () => {
    const loss = cutsceneMarkup(false, 9);
    expect(loss).toContain('The Shopkeeper shakes his head and blows out the torch.');
    expect(loss).toContain('data-act="advance-finale">Skip</button>');
    expect(loss).not.toContain('film-mark');
    expect(loss).not.toContain('Degree IX');
  });

  it('ships the two films in both formats and a still for each', () => {
    for (const name of ['mark.mp4', 'mark.webm', 'lights-out.mp4', 'lights-out.webm', 'wheel.webp', 'lights-out.webp']) {
      expect(statSync(new URL(`../public/films/${name}`, import.meta.url)).size, name).toBeGreaterThan(10_000);
    }
  });
});
