import { describe, expect, it } from 'vitest';
import { lineEntries, linePins, previewLines } from '../src/art/engraved/score';
import { createRun, placeStone, playGeometry, setTarget } from '../src/game/game';
import { reckon } from '../src/reckoning';
import { asOrdinary, stone } from './helpers';

function double() {
  const game = setTarget(asOrdinary(createRun(7, { challenges: false, keepsakes: false, instrument: 'astrolabe' })), 8000);
  game.auspices = [];
  game.relics = ['empty-throne', 'twin-crown'];
  for (const pos of [0, 2, 9, 17]) game.board[pos] = stone({ id: 's' + pos, color: 'red', baseValue: 10 });
  game.hand[0] = stone({ id: 'played', color: 'red', baseValue: 10 });
  const played = placeStone(game, 0, 1);
  const lines = reckon(played).filter(b => b.kind === 'mill');
  return { game, lines, total: played.score!.exact };
}

describe('engraved score in the margin', () => {
  it('keeps the two arms separate and applies the instrument before the named relics', () => {
    const { lines, total } = double();
    const [first, second] = lines.map(lineEntries);
    expect(first.map(r => r.mark)).toEqual(['30', '+55', '×4', '×3']);
    expect(second.map(r => r.mark)).toEqual(['20', '+20', '+55', '×4', '×3']);
    expect(second.slice(-2).map(r => [r.relic, r.before])).toEqual([['twin-crown', 95n], ['empty-throne', 380n]]);
    const preview = previewLines(lines, total, ['Twin Crown ×4 per line', 'Double Mill · Mastery I +55 a line', 'Practice gained'], true, 'Point II');
    expect(preview).not.toContain('paired-score');
    expect(preview).toContain('+2160');
    expect(preview).toContain('+1020');
    expect(preview).toContain('+1140');
    expect(preview).not.toContain('per line');
    expect(preview).toContain('Practice gained');
    expect(preview).toContain('Completes the Measure');
  });

  it('shows both Restoration bonuses when neither line is new', () => {
    const { game } = double();
    game.scoredLines = [0, 12];
    game.relics = ['twin-crown', 'ouroboros'];
    const played = placeStone(game, 0, 1);
    const lines = reckon(played).filter(b => b.kind === 'mill');
    const preview = previewLines(lines, played.score!.exact, [], false, 'Point II');
    expect(preview).toContain('2 Restorations · Mastery I');
    expect(preview).toContain('Restoration</th><td>+15</td><td>+15</td>');
    expect(preview).toContain('Ouroboros</th><td>×2</td><td>×2</td>');
    expect(preview).not.toContain('Twin Crown');
    expect(played.score?.points).toBe(160);
  });

  it('shows a new Perfect Ring above the returning line and keeps the board bonus visible once', () => {
    const { game } = double();
    game.relics = [];
    game.board.fill(null);
    for (const pos of [0, 2, 3, 4, 5, 6, 7]) game.board[pos] = stone({ id: 's' + pos });
    game.completedMills = [1, 2, 3];
    game.scoredLines = [0, 1, 2, 3];
    const played = placeStone(game, 0, 1);
    const beats = reckon(played);
    const lines = beats.filter(b => b.kind === 'mill');
    const preview = previewLines(lines, played.score!.exact, ['Perfect Ring · Mastery I +1000'], false, 'Point II');
    expect(preview).toContain('<header>Perfect Ring</header>');
    expect(preview).toContain('Stone Score</span>');
    expect(lines[0]).toMatchObject({ name: 'Stone Score', shout: 'STONE SCORE' });
    expect(preview.match(/\+1000/g)).toHaveLength(1);
    expect(preview).not.toContain('Restoration');
    expect(beats.filter(b => b.kind === 'formation')).toMatchObject([{ id: 'perfect-ring', points: 1000n }]);
  });

  it('compares matching sources in one row and keeps both line totals', () => {
    const { lines: [arm] } = double();
    const preview = previewLines([arm, arm], '2040', ['Twin Crown ×4 per line', 'Seal · Target falls to 867'], true, 'Point II');
    expect(preview).toContain('paired-score');
    expect(preview.match(/Twin Crown/g)).toHaveLength(1);
    expect(preview).toContain('<td>×4</td><td>×4</td>');
    expect(preview).toContain('<td>1020</td><td>1020</td>');
    expect(preview).toContain('Target falls to 867');
  });

  it('attributes repeated stone bonuses after the stone multiplier without counting them twice', () => {
    const { game } = double();
    game.relics = ['ancient-foundation', 'ancient-foundation'];
    game.board[0] = stone({ id: 's0', type: 'crown' });
    game.memory.tenure[0] = 2;
    const [line] = reckon(placeStone(game, 0, 1)).filter(b => b.kind === 'mill');
    // (10 + 2 × 6 × 2) × 4, plus the two ordinary stones.
    expect(lineEntries(line)[0].mark).toBe('156');
    const preview = previewLines([line], String(line.points), [], false, 'Point II');
    expect(preview).toContain('Stones</span><b>60');
    expect(preview).toContain('The Temple Step</span><b>+96');
    expect(preview).toContain('Line total</span><b>+211');
  });

  it('keeps one-sided bonuses in order on a crowded Double Mill', () => {
    const { game } = double();
    game.relics.push('low-tide', 'mortar', 'ancient-foundation');
    game.memory.tenure[0] = 2;
    const played = placeStone(game, 0, 1);
    const lines = reckon(played).filter(b => b.kind === 'mill');
    const preview = previewLines(lines, played.score!.exact, [], true, 'Point II');
    expect(preview).toContain('The Temple Step</th><td>+12</td><td>—</td>');
    expect(preview).toContain('Astrolabe</th><td>—</td><td>+20</td>');
    expect(preview).toContain('Twin Crown</th><td>×4</td><td>×4</td>');
    expect(preview).toContain(`<td>${lines[0].points}</td><td>${lines[1].points}</td>`);
  });

  it('numbers both preview grooves clear of the selected point', () => {
    const { game, lines } = double();
    const board = playGeometry(game);
    const pins = linePins(lines, board, 1);
    expect(pins).toContain('>I<');
    expect(pins).toContain('>II<');
    for (const [, x, y] of pins.matchAll(/left:([\d.]+)%;top:([\d.]+)%/g)) {
      expect(Math.hypot(+x - board.points[1].x, +y - board.points[1].y)).toBeGreaterThan(10);
    }
    expect(linePins(lines.slice(0, 1), board, 1)).toBe('');
  });

  it('does not show a spurious calculation when an old award cannot be reconstructed', () => {
    const { lines } = double();
    expect(lineEntries({ ...lines[0], points: 912n })).toEqual([]);
  });
});
