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
  expect(before).toMatch(/data-pos="1"[^>]*disabled/);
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
