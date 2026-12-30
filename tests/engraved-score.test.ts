import { describe, expect, it } from 'vitest';
import { lineEntries, lineFormula, linePins, previewLines } from '../src/art/engraved/score';
import { allStones, createRun, placeStone, playGeometry, setTarget } from '../src/game/game';
import { BOARD_IDS, boardOf } from '../src/game/board';
import { stoneSealPosition } from '../src/art/engraved/mill';
import { gather, reckon } from '../src/reckoning';
import { arrange, asOrdinary, stone } from './helpers';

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
  it('does not claim an exact equality between abbreviated or rounded figures', () => {
    expect(lineFormula(340n, '×3', 1020n)).toBe('340 ×3 = 1020');
    expect(lineFormula(1005000n, '×2', 2010000n)).toBe('1M ×2 → 2.01M');
    expect(lineFormula(999999n, '×2', 1999998n)).toBe('999999 ×2 → 1.99M');
    expect(lineFormula(41n, '×½', 20n)).toBe('41 ×½ → 20');
    expect(lineFormula(42n, '×½', 21n)).toBe('42 ×½ = 21');
    expect(lineFormula(25n, '+10%', 27n)).toBe('25 +10% → 27');
  });

  it('keeps the two arms separate and applies the instrument before the named relics', () => {
    const { lines, total } = double();
    const [first, second] = lines.map(lineEntries);
    expect(lines.map(line => line.bonusIndex)).toEqual([0, 1]);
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

  it('points to the formation strike between two copies of the same relic', () => {
    const { game } = double();
    game.relics = ['the-hermit', 'the-hermit'];
    game.mastery.double = 2;
    const lines = reckon(placeStone(game, 0, 1)).filter(b => b.kind === 'mill');
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      const i = line.bonusIndex!;
      expect(i).toBeGreaterThan(0);
      expect(line.flats[i].label).toBe('Double Mill');
      expect(line.flats[0].relic).toBe('the-hermit');
      expect(line.flats[i + 1].relic).toBe('the-hermit');
      expect(lineEntries(line).find(row => row.step === 'flat' + i)?.mark).toBe('+110');
    }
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

  it('shows only Reflection when it is completed with a second line', () => {
    const { game } = double();
    game.relics = [];
    game.board.fill(null);
    for (const pos of [1, 2, 4, 5, 6, 7]) game.board[pos] = stone({ id: 's' + pos });
    game.hand[0].color = game.board[6]!.color = 'prismatic';
    game.board[7]!.color = 'blue';
    game.completedMills = [2];
    game.scoredLines = [2];
    const played = placeStone(game, 0, 0);
    const lines = reckon(played).filter(b => b.kind === 'mill');
    expect(lines.map(line => line.formation)).toEqual(['reflection', 'reflection']);
    for (const line of lines) expect(line).toMatchObject({ name: 'Stone Score', bonus: 0, mastery: null });
    expect(reckon(played).filter(b => b.kind === 'formation')).toMatchObject([{ id: 'reflection', points: 300n }]);
    const preview = previewLines(lines, played.score!.exact,
      ['Reflection · Mastery I +300'], false, 'Point I');
    expect(preview).toContain('<header>Reflection</header>');
    expect(preview).not.toContain('Double Mill');
    expect(preview.match(/\+300/g)).toHaveLength(1);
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

describe('visibility during stone scoring', () => {
  it('leaves the wheel centred when the line is clear', () => {
    const board = boardOf('classic');
    expect(stoneSealPosition(board.mills[0].map(p => board.points[p]), 49))
      .toEqual({ x: 50, y: 50, diameter: 49 });
  });

  it.each(BOARD_IDS)('keeps the wheel off all four sides of every ring on %s', id => {
    const board = boardOf(id);
    for (const ring of board.rings) {
      const points = ring.flatMap(i => board.mills[i].map(p => board.points[p]));
      for (const width of [49, 54, 59, 64]) {
        const { x, y, diameter } = stoneSealPosition(points, width);
        expect(diameter).toBeGreaterThan(25);
        expect(diameter).toBeLessThanOrEqual(width);
        expect(Math.min(x, y, 100 - x, 100 - y)).toBeGreaterThanOrEqual(diameter / 2);
        for (const p of points) expect(Math.hypot(p.x - x, p.y - y)).toBeGreaterThanOrEqual(diameter / 2 + 8);
      }
    }
  });

  it('shows every inner ring partner when Eternal repeats are grouped at either tempo', () => {
    const start = asOrdinary(createRun(17, { challenges: false, keepsakes: false }));
    const stones = allStones(start);
    for (const stone of stones) stone.color = 'red';
    stones[7].intrinsic = 'eternal';
    const game = arrange(start, {
      hand: [stones[7].id],
      board: Object.fromEntries(stones.slice(0, 7).map((stone, i) => [16 + i, stone.id])),
      scoredLines: [8, 9, 10], firstMillScored: true, relics: [], target: 999999,
    });
    const [beat] = reckon(placeStone(game, 0, 23)).filter(b => b.kind === 'mill');
    expect(beat.formation).toBe('perfect-ring');
    for (const limit of [6, 9]) {
      const strikes = gather(beat.touches, limit).sort((a, b) => a.position - b.position);
      expect(strikes.map(t => t.position)).toEqual([16, 17, 18, 19, 20, 21, 22, 23]);
      expect(strikes.map(t => t.count)).toEqual([2, 2, 2, 2, 2, 2, 2, 1]);
    }
  });
});
