import { onTestFinished } from 'vitest';
import { balanceId, useBalance } from '../src/game/defs';

export function legacyPool() {
  const previous = balanceId;
  useBalance('playtest-8');
  onTestFinished(() => { useBalance(previous); });
}
