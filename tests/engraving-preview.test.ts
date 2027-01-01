import { BOARD_IDS, boardOf } from '../src/game/boards';
import { stone } from './helpers';
import { expect, it } from 'vitest';
import { clearMeasure } from '../src/game/challenge';
import type { MeasureChallenge } from '../src/game/types';
import { engravingPickMarkup } from '../src/view';

function tray(upcoming: MeasureChallenge | null, pos: number | null) {
  return engravingPickMarkup({
    boardId: 'classic', picking: { kind: 'engraving', offer: 0, pos },
    shop: { engravings: [{ id: 'empowered', sold: false }] },
    engravings: [[], ['empowered']], challenge: { upcoming },
  });
}

it('shows marks before selection and lets a temporarily sealed point take a cut', () => {
  const next: MeasureChallenge = { ...clearMeasure(5), kind: 'affliction', sealed: [0], severed: [[0, 1]] };
  const before = tray(next, null);
  expect(before).toContain('class="aff sealed"');
  expect(before).toContain('class="aff severance"');
  expect(before).toMatch(/data-pos="0"[^>]*aria-label="Point 1\. Sealed Point/);
  expect(before).not.toMatch(/data-pos="0"[^>]*disabled/);
  expect(before).not.toMatch(/data-pos="1"[^>]*disabled/);
  expect(tray(next, 1)).toContain("Empowered ×2");
  const selected = tray(next, 0);
  expect(selected).toMatch(/cut-forecast.*Measure V.*Sealed Point.*Severance/);
  expect(selected).not.toMatch(/data-act="confirm-engraving"[^>]*disabled/);
});

it('shows Omen suppression and seal conditions, and leaves clear boards alone', () => {
  const next: MeasureChallenge = { ...clearMeasure(9), kind: 'omen', omens: ['unwritten'],
    seals: [{ pos: 2, kind: 'jade', open: false }] };
  expect(tray(next, 2)).toMatch(/cut-forecast.*Inactive during.*Jade.*green/);
  for (const clear of [null, clearMeasure(10)]) expect(tray(clear, null)).not.toMatch(/challenge-layer|cut-forecast/);
});

it('names the next Measure’s Weir line by its points', () => {
  const to = boardOf('classic').mills.findIndex(line => line.join() === '5,13,21');
  expect(tray({ ...clearMeasure(5), kind: 'affliction', weir: [{ pos: 21, to }] }, 21)).toContain('by the arrow. Toward VI, XIV, XXII.');
});

it('asks for a Wormhole at two points, the second with no engraving, and draws the way between them', () => {
  const engravings = Array.from({ length: 24 }, (_, pos) => (pos === 1 ? ['empowered' as const] : []));
  const wormhole = (pos: number | null, pair: number | null) => engravingPickMarkup({
    boardId: 'classic', picking: { kind: 'engraving', offer: 0, pos, pair },
    shop: { engravings: [{ id: 'wormhole', sold: false }] },
    engravings, challenge: { upcoming: null },
  });
  const first = wormhole(null, null);
  expect(first).toContain('Choose the first point on the board.');
  expect(first).not.toMatch(/data-pos="1"[^>]*disabled/);
  const second = wormhole(1, null);
  expect(second).toContain('Now choose the second point, one with no engraving.');
  expect(second).not.toMatch(/data-pos="1"[^>]*disabled/);
  expect(second).toMatch(/data-act="confirm-engraving"[^>]*disabled/);
  const both = wormhole(1, 20);
  expect(both).toContain('Points II and XXI, joined.');
  expect(both).toContain('class="wormhole-link"');
  expect(both).not.toMatch(/data-act="confirm-engraving"[^>]*disabled/);
  // A point already engraved cannot take the second end.
  const marked = engravingPickMarkup({
    boardId: 'classic', picking: { kind: 'engraving', offer: 0, pos: 0, pair: null },
    shop: { engravings: [{ id: 'wormhole', sold: false }] },
    engravings, challenge: { upcoming: null },
  });
  expect(marked).toMatch(/data-pos="1"[^>]*disabled/);
});

it('warns on single-line points without blocking the cut', () => {
  const boardId = BOARD_IDS.find(id => boardOf(id).millsAt.some(lines => lines.length === 1))!;
  const pos = boardOf(boardId).millsAt.findIndex(lines => lines.length === 1);
  for (const id of ['convergence', 'conductor', 'amplifying-seal'] as const) {
    const preview = engravingPickMarkup({
      boardId, picking: { kind: 'engraving', offer: 0, pos },
      shop: { engravings: [{ id, sold: false }] },
      engravings: [], challenge: { upcoming: null },
    });
    expect(preview).toMatch(/role="status".*no effect here/);
    expect(preview).not.toMatch(/data-act="confirm-engraving"[^>]*disabled/);
  }
});

it('lists the Lens stones at both thresholds', () => {
  const preview = engravingPickMarkup({
    boardId: 'classic', picking: { kind: 'engraving', offer: 0, pos: null },
    shop: { engravings: [{ id: 'lens', sold: false }] },
    engravings: [], challenge: { upcoming: null },
    stones: [29, 30, 60].map(baseValue => stone({ id: String(baseValue), baseValue })),
  });
  expect(preview).toContain('30 ×2');
  expect(preview).toContain('60 ×3');
  expect(preview).not.toContain('29 ×');
});
