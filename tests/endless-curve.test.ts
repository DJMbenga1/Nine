import { describe, expect, it } from 'vitest';
import { BALANCE, targetExactForRound } from '../src/game/defs';

const at = (round: number) => BigInt(targetExactForRound(round));

describe('Beyond the Ninth', () => {
  it('keeps X to XII at half again', () => {
    for (let round = 10; round <= 12; round++) expect(at(round)).toBe((at(round - 1) * 3n + 1n) / 2n);
    expect(at(9)).toBe(BigInt(BALANCE.targets[8]));
  });

  it('steepens from XIII and outgrows a doubling stone after XXII', () => {
    expect(at(13)).toBe((at(12) * 31n + 10n) / 20n);
    expect(at(22)).toBe(at(21) * 2n);
    for (let round = 23; round <= 60; round++) expect(at(round) > at(round - 1) * 2n).toBe(true);
  });
});
