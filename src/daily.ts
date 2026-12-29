// Also imported by the Node service. Bump the rules tag when daily rules change.
export const rules = 'observance-2';
export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

export function challenge(day: string) {
  const boards = ['classic', 'weaver', 'nexus', 'labyrinth', 'ascetic', 'fractured'] as const;
  const instruments = ['astrolabe', 'carillon', 'balance', 'automaton', 'prism', 'reckoner'] as const;
  // Mix the UTC day number independently of the game's random streams.
  let n = Date.parse(day + 'T00:00:00Z') / 86400000;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  const seed = (n ^ (n >>> 16)) >>> 0;
  return { day, rules, seed, board: boards[seed % 6], instrument: instruments[Math.floor(seed / 6) % 6] };
}

export type Receipt = ReturnType<typeof challenge> & { recording?: import('./replay').Recording; scores: string[]; victory: boolean };

export function result(r: Receipt, today: string) {
  const expected = challenge(today);
  if (!r || r.day !== today || r.rules !== rules || r.seed !== expected.seed ||
      r.board !== expected.board || r.instrument !== expected.instrument ||
      typeof r.victory !== 'boolean' || !Array.isArray(r.scores) ||
      r.scores.length < 1 || r.scores.length > 9 || (r.victory && r.scores.length !== 9) ||
      r.scores.some(s => typeof s !== 'string' || !/^(0|[1-9][0-9]{0,127})$/.test(s))) {
    throw new Error('Invalid or expired result');
  }
  return {
    kept: r.scores.length - (r.victory ? 0 : 1),
    total: r.scores.reduce((sum, s) => sum + BigInt(s), 0n).toString(),
  };
}
