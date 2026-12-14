/** Whole-point arithmetic that stays exact past the safe integer range. */

const MAX = BigInt(Number.MAX_SAFE_INTEGER);

export function toBig(value: number | string | bigint | null | undefined): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0n;
    return BigInt(Math.trunc(value));
  }
  if (typeof value === 'string' && /^-?\d+$/.test(value)) return BigInt(value);
  return 0n;
}

/** A JavaScript number when it is exact, otherwise the safe-integer edge. */
export function publish(value: bigint): number {
  if (value > MAX) return Number.MAX_SAFE_INTEGER;
  if (value < -MAX) return Number.MIN_SAFE_INTEGER;
  return Number(value);
}

export function pack(value: bigint): { n: number; exact: string } {
  return { n: publish(value), exact: value.toString() };
}

export function exactAdd(a: number | string, b: number | string): { n: number; exact: string } {
  return pack(toBig(a) + toBig(b));
}

export function exactSub(a: number | string, b: number | string): { n: number; exact: string } {
  return pack(toBig(a) - toBig(b));
}

export function cmpExact(a: number | string, b: number | string): number {
  const left = toBig(a);
  const right = toBig(b);
  if (left === right) return 0;
  return left > right ? 1 : -1;
}

/** Meter fill from 0 to 1, exact for large totals. */
export function ratioExact(score: number | string, target: number | string): number {
  const goal = toBig(target);
  if (goal <= 0n) return 1;
  const have = toBig(score);
  if (have >= goal) return 1;
  if (have <= 0n) return 0;
  return Number((have * 10000n) / goal) / 10000;
}

/**
 * The tally needle's reading, exact for large totals: score over target, not stopped at 1, so a
 * score past its target carries the needle on into the oxblood overload zone. Held at `cap`, where
 * the zone ends.
 */
export function needleRatio(score: number | string, target: number | string, cap = 2.5): number {
  const goal = toBig(target);
  if (goal <= 0n) return 1;
  const have = toBig(score);
  if (have <= 0n) return 0;
  const scaled = (have * 10000n) / goal;
  const top = BigInt(Math.round(cap * 10000));
  return Number(scaled < top ? scaled : top) / 10000;
}

const UNITS = ['', 'K', 'M', 'B', 'T'] as const;

/** Full digits with separators, for a tooltip beside an abbreviation. */
export function fullPoints(value: number | string): string {
  const exact = typeof value === 'number' ? String(Math.trunc(value)) : value;
  if (!/^-?\d+$/.test(exact)) return '0';
  const negative = exact.startsWith('-');
  const digits = negative ? exact.slice(1) : exact;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return negative ? `-${grouped}` : grouped;
}

/**
 * Ordinary totals stay plain. Larger totals abbreviate, then use scientific notation.
 * The full digit string remains available through fullPoints.
 */
export function formatPoints(value: number | string): string {
  const exact = typeof value === 'number' ? String(Math.trunc(value)) : value;
  if (!/^-?\d+$/.test(exact)) return '0';
  const negative = exact.startsWith('-');
  const digits = negative ? exact.slice(1) : exact;
  if (digits === '0') return '0';
  if (digits.length <= 6) return exact;
  const tier = Math.floor((digits.length - 1) / 3);
  if (tier >= UNITS.length || digits.length > 15) {
    const exp = digits.length - 1;
    const frac = digits.slice(1, 3).replace(/0+$/, '');
    return `${negative ? '-' : ''}${digits[0]}${frac ? `.${frac}` : ''}e${exp}`;
  }
  const cut = digits.length - tier * 3;
  const whole = digits.slice(0, cut);
  const frac = digits.slice(cut, cut + 2).replace(/0+$/, '');
  return `${negative ? '-' : ''}${whole}${frac ? `.${frac}` : ''}${UNITS[tier]}`;
}
