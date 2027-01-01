import { beforeEach, describe, expect, it, vi } from 'vitest';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => kept.set(key, value),
  removeItem: (key: string) => kept.delete(key),
});

const P = await import('../src/practitioner');
const { resetBell, bellFinds, goDown } = await import('../src/fourthBell');
const { resetCopyists } = await import('../src/copyists') as unknown as { resetCopyists(): void };
const { counterWords, recordKey, strokeMarkup } = await import('../src/practitionerView');
const { downstairsMarkup, pieces } = await import('../src/bellView');
const { recordBack, farRoom, intentArt } = await import('../src/art/farside');
const { catalog } = await import('../src/folios');
const { BOARD_IDS, HIDDEN_BOARD_IDS } = await import('../src/game/boards');
const { boardOf } = await import('../src/game/board');
const { challengeFor, createRun, markedBy } = await import('../src/game/game');
const { playOut, reach, setOut } = await import('../src/game/disputes');
const C = await import('../src/game/correspondence');
const B = await import('../src/pairBook');
const { RELIC_DEFS, STONE_DEFS } = await import('../src/game/defs');
import type { Play } from '../src/game/disputes';
import type { PairTable } from '../src/game/correspondence';

const KEY = 'ninefold-other-practitioner-v1';
const BELL = 'ninefold-fourth-bell-v1';
const found = (visits = 1) => {
  kept.set(BELL, JSON.stringify({ turned: true, rung: true, open: true, visits }));
  kept.set(COPY, JSON.stringify({ matched: true }));
  resetBell();
  resetCopyists();
};
const COPY = 'ninefold-three-copyists-v1';

beforeEach(() => {
  kept.clear();
  P.resetPractitioner(true);
  resetBell();
  resetCopyists();
  B.resetPairBook();
});

/** Every way the player could leave a page. */
function lines(index: number, depth = P.LETTERS[index].set.actions): Play[][] {
  const { set } = P.LETTERS[index];
  let now: Play[][] = [[]];
  const all: Play[][] = [[]];
  for (let d = 0; d < Math.min(depth, 2); d++) {
    now = now.flatMap((plays) => {
      const line = playOut(set, plays)!;
      const state = line.steps.length ? line.steps[line.steps.length - 1].result.state : setOut(set);
      return [
        ...state.hand.flatMap((_, hand) => reach(state, { hand }).map((to) => [...plays, { place: hand, to }])),
        ...state.board.flatMap((stone, at) => (stone ? reach(state, { at }).map((to) => [...plays, { from: at, to }]) : [])),
      ];
    });
    all.push(...now);
  }
  return all;
}
const ANSWERS: Play[][] = [[{ place: 0, to: 21 }], [{ from: 2, to: 1 }], [{ place: 0, to: 21 }], [{ place: 0, to: 2 }], [{ from: 17, to: 18 }]];

describe('the strokes', () => {
  it('go one groove at a time, one to a Measure, and close a line at the third, fifth, seventh and ninth', () => {
    for (const board of [...BOARD_IDS, ...HIDDEN_BOARD_IDS]) for (let seed = 1; seed < 40; seed++) {
      P.resetPractitioner();
      const walk = P.strokeWalk(createRun(seed * 7717, { board }));
      const { connections, mills } = boardOf(board);
      expect(walk).toHaveLength(9);
      for (let i = 1; i < 9; i++) expect(connections.some(([a, b]) => (a === walk[i] && b === walk[i - 1]) || (b === walk[i] && a === walk[i - 1])), `${board} ${seed}`).toBe(true);
      // It never turns back the way it came.
      for (let i = 2; i < 9; i++) expect(walk[i], `${board} ${seed}`).not.toBe(walk[i - 2]);
      for (const end of [2, 4, 6, 8]) expect(mills.some((line) => [end - 2, end - 1, end].every((i) => line.includes(walk[i])))).toBe(true);
    }
  });

  it('begin beside one of the first Measure’s marks when a line ends on one', () => {
    let beside = 0;
    for (let seed = 1; seed < 30; seed++) {
      P.resetPractitioner();
      const run = createRun(seed, { board: 'classic' });
      const marked = markedBy(challengeFor(run, 1)).points;
      if (!marked.some((point) => point % 2 === 0)) continue;
      expect(marked).toContain(P.strokeWalk(run)[0]);
      beside++;
    }
    expect(beside).toBeGreaterThan(5);
  });

  it('wait for the stair and the copyists’ ink, change nothing, and are the same after a reload', () => {
    const run = createRun(12, { board: 'weaver' });
    expect(P.strokesOf(run)).toEqual([]);
    found();
    const before = JSON.stringify(run);
    const seen = P.strokesOf({ ...run, round: 4 });
    expect(seen).toHaveLength(4);
    expect(JSON.stringify(run)).toBe(before);
    P.resetPractitioner();
    expect(P.strokesOf({ ...run, round: 4 })).toEqual(seen);
    expect(P.strokesOf({ ...run, round: 14 })).toHaveLength(9);
    expect(P.strokesOf({ ...run, lesson: {} })).toEqual([]);
  });

  it('are on the back of the record, and need three before anybody writes', () => {
    found();
    expect(recordKey([])).toBe('');
    expect(recordKey([1])).toContain('data-act="record-back"');
    expect(strokeMarkup(null, [])).toBe('');
    P.turnRecord('classic', [0, 1]);
    expect(P.counterState()).toBe('bare');
    P.turnRecord('classic', [0, 1, 2]);
    expect(P.counterState()).toBe('letter');
    expect(recordBack('classic', [0, 1, 2], 3, 'x')).toContain('rotate(180 50 50)');
  });
});

describe('the letters', () => {
  it('can each be answered as asked, and the first thing you would do is not always it', () => {
    P.LETTERS.forEach((letter, i) => {
      const all = lines(i);
      const good = all.filter((plays) => P.answerTo(i, plays).good);
      expect(good.length, letter.ask).toBeGreaterThan(0);
      expect(good.length, letter.ask).toBeLessThan(all.length / 2);
      expect(P.answerTo(i, ANSWERS[i]).good, letter.ask).toBe(true);
      expect(P.answerTo(i, []).good, letter.ask).toBe(false);
    });
    // The corner scores more for you and leaves them nothing.
    const greedy = P.answerTo(0, [{ place: 0, to: 2 }]);
    expect(greedy.steps[0].lines.length).toBe(2);
    expect(greedy.good).toBe(false);
    // A mill is there to be made instead of leaving the middle one.
    expect(P.answerTo(4, [{ place: 0, to: 28 }]).steps[0].lines.length).toBe(1);
    // Breaking it at an end is a Restoration for them, but not the one they asked for.
    expect(P.answerTo(4, [{ from: 9, to: 8 }]).good).toBe(false);
  });

  it('ask twice, two apart and off The Classic, for a stone moved out of a mill and left there', () => {
    const left = P.LETTERS.map((letter) => !!letter.set.scored);
    expect(left).toEqual([false, true, false, false, true]);
    for (const letter of P.LETTERS) expect(letter.set.board).not.toBe('classic');
    expect(P.LETTERS[1].set.actions).toBeGreaterThan(1);
  });

  it('are answered by the next visit, and a wrong answer costs nothing', () => {
    found(3);
    P.turnRecord('nexus', [0, 1, 2]);
    expect(P.takeReply()).toBe(false);
    expect(P.sendPage([{ place: 0, to: 2 }])).toBe(true);
    expect(P.counterState()).toBe('away');
    expect(P.sendPage(ANSWERS[0])).toBe(false);
    expect(P.takeReply()).toBe(false);
    goDown();
    expect(P.counterState()).toBe('back');
    expect(P.takeReply()).toBe(false);
    expect(P.practitionerFinds().missed).toEqual([{ place: 0, to: 2 }]);
    expect(P.counterState()).toBe('letter');
    for (const answer of ANSWERS) {
      expect(P.takeChair()).toBe(false);
      expect(P.sendPage(answer)).toBe(true);
      goDown();
      P.resetPractitioner();
      resetBell();
      expect(P.takeReply()).toBe(true);
    }
    expect(P.counterState()).toBe('chair');
    expect(P.takeChair()).toBe(true);
    expect(P.counterState()).toBe('open');
    P.resetPractitioner();
    expect(P.practitionerFinds().open).toBe(true);
    expect(bellFinds().visits).toBe(9);
  });

  it('forget what was not kept properly', () => {
    for (const bad of ['nonsense', '7', '{"open":true}', '{"answered":[[{"place":0,"to":2}]],"open":true}', '{"record":{"board":"moon","points":[0,1,2]}}', '{"record":{"board":"ascetic","points":[0,1,99]}}', '{"sent":{"visit":-1,"plays":[]}}']) {
      kept.set(KEY, bad);
      P.resetPractitioner();
      const finds = P.practitionerFinds();
      expect(finds.open).toBe(false);
      expect(finds.answered).toEqual([]);
      expect(finds.record).toBeNull();
    }
  });

  it('show downstairs, on the examination table and in the Codex', () => {
    found();
    expect(downstairsMarkup(1, P.counterState())).not.toContain('envelope');
    P.turnRecord('classic', [0, 1, 2]);
    expect(downstairsMarkup(1, P.counterState())).toContain('I assumed you knew one another');
    expect(downstairsMarkup(1, 'letter')).toContain('below-post');
    expect(pieces().map(({ id }) => id)).toContain('record');
    const leaves = () => catalog([]).leaves.entries.map(({ name }) => name);
    expect(leaves()).not.toContain('Letters from the other counter');
    kept.set(KEY, JSON.stringify({ record: { board: 'classic', points: [0, 1, 2] }, answered: ANSWERS, open: true }));
    P.resetPractitioner();
    expect(leaves()).toContain('Letters from the other counter');
    expect(pieces().map(({ id }) => id)).toContain('far');
    expect(counterWords().key).toBe('Take the second chair');
    expect(farRoom('x')).not.toMatch(/NaN|undefined/);
  });
});

describe('Correspondence', () => {
  it('draws the whole arrow for a stone from the hand, over the top row too', () => {
    for (const board of [...BOARD_IDS, ...HIDDEN_BOARD_IDS]) for (const at of boardOf(board).points.keys()) {
      const from = Number(intentArt(board, undefined, null, at).match(/<path d="M-?[\d.]+ (-?[\d.]+)L/)![1]);
      expect(from, `${board} ${at}`).toBeGreaterThanOrEqual(0);
      expect(from, `${board} ${at}`).toBeLessThanOrEqual(100);
    }
  });

  const play = (table: PairTable, limit = 400) => {
    let now = table;
    for (let i = 0; i < limit && (now.phase === 'play' || now.phase === 'gifts'); i++) {
      if (now.phase === 'gifts') { now = C.takeGift(now, 0)!; continue; }
      const act = C.choose(now, now.turn)!;
      expect(act).toBeTruthy();
      const done = C.takeAct(now, act)!;
      expect(done.step.who).toBe(now.turn);
      now = done.table;
    }
    return now;
  };
  const owned = (table: PairTable) => [...C.stonesOf(table, 'you'), ...C.stonesOf(table, 'them')].map(({ id }) => id).sort();

  it('gives each side its own bag, hand and device, and one board, target and count of actions', () => {
    const table = C.openTable(5, 'geometer', 'nexus', 'prism');
    expect(table.you.hand).toHaveLength(4);
    expect(table.them.hand).toHaveLength(4);
    expect(new Set(owned(table)).size).toBe(24);
    expect(C.stonesOf(table, 'them').every((stone) => C.ownerOf(stone) === 'them')).toBe(true);
    expect([table.you.instrumentId, table.them.instrumentId]).toEqual(['prism', 'carillon']);
    const { table: next } = C.takeAct(table, { place: 0, to: 4 })!;
    expect(next.turn).toBe('them');
    expect(next.state.actions).toBe(C.PAIR_ACTIONS - 1);
    expect(C.seat(next, 'them').board[4]?.id).toBe(table.you.hand[0].id);
  });

  it('scores a mill whoever its stones belong to, and lets nobody slide what is not theirs', () => {
    let table = C.openTable(5, 'pencil', 'classic', 'astrolabe');
    const blue = (id: string) => ({ ...table.you.hand[0], id, color: 'blue' as const });
    table = { ...table, you: { ...table.you, hand: [blue('s90'), blue('s91')] }, them: { ...table.them, hand: [blue('o-s92'), blue('o-s93')] } };
    table = C.takeAct(table, { place: 0, to: 0 })!.table;
    table = C.takeAct(table, { place: 0, to: 1 })!.table;
    expect(C.pairReach(table, { at: 1 })).toEqual([]);
    expect(C.takeAct(table, { from: 1, to: 9 })).toBeNull();
    const done = C.takeAct(table, { place: table.you.hand.findIndex(({ color }) => color === 'blue'), to: 2 })!;
    expect(done.step.names).toContain('simple');
    expect(done.step.points).toBeGreaterThan(0n);
    expect(C.pairScore(done.table)).toBe(done.step.points);
  });

  it.each(C.PARTNER_IDS)('plays through with %s, keeps every stone with its owner, and always answers alike', (partner) => {
    const table = C.openTable(31, partner, 'classic', 'astrolabe');
    const end = play(table);
    expect(['won', 'lost']).toContain(end.phase);
    expect(owned(end)).toEqual(owned(table));
    expect(JSON.stringify(C.choose(table, 'them'))).toBe(JSON.stringify(C.choose(JSON.parse(JSON.stringify(table)), 'them')));
  }, 30000);

  it.each([...BOARD_IDS, ...HIDDEN_BOARD_IDS])('runs on %s', (board) => {
    const end = play(C.openTable(77, 'pencil', board, 'automaton'), 30);
    expect(owned(end)).toHaveLength(24);
  }, 30000);

  it('gives one thing between Measures, two with the Shopkeeper, and only what has been found', () => {
    const finish = (partner: 'pencil' | 'keeper', pool?: PairTable['pool']) => {
      let table = C.openTable(9, partner, 'classic', 'astrolabe', pool);
      table = { ...table, state: { ...table.state, scoreExact: '99' } };
      for (let i = 0; i < 14 && table.phase === 'play'; i++) table = C.takeAct(table, C.choose(table, table.turn)!)!.table;
      return table;
    };
    const table = finish('pencil');
    expect(table.phase).toBe('gifts');
    expect(table.gifts).toHaveLength(3);
    expect(table.them.relics).toEqual(['ouroboros']);
    const next = C.takeGift(table, 0)!;
    expect([next.phase, next.round, next.turn]).toEqual(['play', 2, 'you']);
    expect(next.you.relics).toHaveLength(1);
    expect(C.pairScore(next)).toBe(0n);
    const kind = finish('keeper');
    expect([kind.took, kind.picks]).toEqual([null, 2]);
    expect(C.takeGift(C.takeGift(kind, 0)!, 0)!.round).toBe(2);
    const few = finish('pencil', { relics: ['twin-crown'], inscriptions: ['ruby'] });
    expect(few.gifts.every((gift) => (gift.kind === 'relic' ? gift.relic === 'twin-crown' : gift.cut === 'ruby'))).toBe(true);
  });

  it('offers only relics and inscriptions the game has', () => {
    for (const id of [...C.PAIR_RELICS, ...C.PARTNER_IDS.flatMap((who) => C.PARTNERS[who].wants)]) {
      expect(RELIC_DEFS[id], id).toBeTruthy();
      expect(RELIC_DEFS[id].effect).not.toMatch(/\$|purse|Workshop/);
    }
    for (const id of C.PAIR_CUTS) expect(STONE_DEFS[id]?.special, id).toBe(true);
  });

  it('is kept between visits, and brings the others one at a time, the Shopkeeper last', () => {
    expect(B.partnersOpen()).toEqual(['pencil']);
    const table = C.openTable(4, 'pencil', 'classic', 'astrolabe');
    B.keepTable(table);
    B.resetPairBook();
    expect(B.pairTable()).toEqual(JSON.parse(JSON.stringify(table)));
    expect(B.keepTable({ ...table, round: 3, phase: 'gifts' })).toEqual(['geometer']);
    expect(B.keepTable({ ...table, round: 6, phase: 'gifts' })).toEqual(['alchemist']);
    expect(B.keepTable({ ...table, round: 9, phase: 'won' })).toEqual([]);
    expect(B.pairTable()).toBeNull();
    B.keepTable({ ...table, partner: 'geometer', round: 9, phase: 'won' });
    expect(B.keepTable({ ...table, partner: 'alchemist', round: 9, phase: 'won' })).toEqual(['keeper']);
    kept.set('ninefold-correspondence-v1', JSON.stringify({ table: { v: 1, partner: 'pencil', state: { boardId: 'classic', board: [] } }, best: { pencil: 40, keeper: 2 } }));
    B.resetPairBook();
    expect(B.pairTable()).toBeNull();
    expect(B.pairBest('pencil')).toBe(0);
  });
});
