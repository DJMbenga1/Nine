import { describe, expect, it } from 'vitest';
import { CHALLENGE_CONFIG, omenReward } from '../src/game/challenge';
import { BALANCE_PRESETS, DEFAULT_BALANCE, DISCARD_RELICS, RELIC_DEFS, RELIC_OFFER_WEIGHTS } from '../src/game/defs';
import { createRun, KEEPSAKES, meagreHand } from '../src/game/game';
import type { GameState, MeasureChallenge, RelicId, Stone } from '../src/game/types';
import { relicMarks } from '../src/discardview';
import { thirtyMarks } from '../src/relictray';
import { stone } from './helpers';

// The sources as written: the project carries no Node types.
const { readFileSync, readdirSync } = await import('node:fs' as string);
const readme: string = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

/** A Measure in play holding only these relics, with no Omen to silence them. */
function held(...relics: RelicId[]): GameState {
  const state = createRun(7, { keepsakes: false, challenges: false });
  return { ...state, relics, relicsAcquired: relics, auspices: [] };
}

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

/** A number as the README spells it: "fifteen", "Twenty-two". */
function number(word: string): number {
  return word.toLowerCase().split('-').reduce((sum, part) => sum + (WORDS[part] ?? NaN), 0);
}

/** The presets a README list names: "Playtest 1, 2, 2 steep and 3, and Original". */
function presets(list: string): string[] {
  return list.replace(/Playtest /g, '').split(/,\s*(?:and\s+)?|\s+and\s+/).map((item) => item.trim()).filter(Boolean)
    .map((item) => (item === 'Original' ? 'original' : `playtest-${item.replace(' steep', '-steep')}`));
}

const sorted = (ids: Iterable<string>) => [...ids].sort();

describe('the medallions say what each once-relic has left (K90, K91)', () => {
  it('Last Rites is used for the Attempt, Glass House broken, the others used this Measure', () => {
    const base = held('last-rites', 'glass-house', 'springboard');
    expect(relicMarks(base)['last-rites']).toEqual({ state: 'ready', note: 'Ready.' });
    const marks = relicMarks({ ...base, ritesSpent: true, memory: { ...base.memory, shattered: true, jumped: true } });
    expect(marks['last-rites']).toEqual({ state: 'spent', note: 'Used this Attempt.' });
    expect(marks['glass-house']).toEqual({ state: 'spent', note: 'Broken this Measure.' });
    expect(marks.springboard).toEqual({ state: 'spent', note: 'Used this Measure.' });
  });

  it('The Ninth Bell says whether it has rung this Measure', () => {
    const base = held('the-ninth-bell');
    expect(relicMarks(base)['the-ninth-bell']).toMatchObject({ state: 'ready' });
    expect(relicMarks({ ...base, memory: { ...base.memory, bell: true } })['the-ninth-bell']).toEqual({ state: 'spent', note: 'Rung this Measure.' });
  });

  it('The Rekindling counts the rekindlings left this Measure', () => {
    const base = held('second-life');
    const at = (count: number) => relicMarks({ ...base, memory: { ...base.memory, secondLife: count } })['second-life'];
    expect(at(0)).toEqual({ figure: '2', note: '2 of 2 rekindlings left this Measure.' });
    expect(at(1)).toEqual({ figure: '1', note: '1 of 2 rekindlings left this Measure.' });
    expect(at(2)).toEqual({ state: 'spent', note: 'Both rekindlings used this Measure.' });
  });
});

describe('The Second Sun tells none acted from all acted twice (K77)', () => {
  const sun = (auspices: GameState['auspices']) => thirtyMarks({ ...held('the-second-sun'), auspices })['the-second-sun'];

  it('reads each state of the Auspices', () => {
    expect(sun([{ pos: 1, kind: 'tide' }, { pos: 5, kind: 'lamp' }])?.note).toBe('No Auspice has acted yet this Measure.');
    expect(sun([{ pos: 1, kind: 'tide', spent: true }, { pos: 5, kind: 'lamp' }])).toEqual({ figure: '1', note: '1 used Auspice may act once more, through a different line.' });
    const both = sun([{ pos: 1, kind: 'tide', spent: true, again: true }, { pos: 5, kind: 'lamp', spent: true, again: true }]);
    expect(both?.note).not.toContain('No Auspice has acted');
    expect(both?.note).toBe('The 2 Auspices that acted have acted twice this Measure.');
    const one = sun([{ pos: 1, kind: 'tide', spent: true, again: true }, { pos: 5, kind: 'lamp' }]);
    expect(one?.note).toBe('The Auspice that acted has acted twice this Measure.');
  });
});

describe('the sources call the Omen by its name (K151)', () => {
  it('no file under src/ still says The Empty House', () => {
    const files = (readdirSync(new URL('../src/', import.meta.url), { recursive: true }) as string[]).filter((path) => /\.(ts|css|html)$/.test(path));
    expect(files.length).toBeGreaterThan(10);
    const stale = files.filter((path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8').includes('Empty House'));
    expect(stale).toEqual([]);
  });
});

describe('the README states the balance as the presets have it (K146, K147, K148, K150)', () => {
  const row = readme.split('\n').find((line) => line.startsWith('| Playtest 6 |')) ?? '';
  const paragraph = readme.split('\n').find((line) => line.startsWith('A Ninth under The Hollow asks')) ?? '';

  it('counts and names every quiet keepsake', () => {
    const quiet = BALANCE_PRESETS['playtest-6'].quietKeepsakes ?? [];
    expect(BALANCE_PRESETS[DEFAULT_BALANCE].quietKeepsakes).toEqual(quiet);
    const said = row.match(/(\S+) keepsakes that rarely change the first two Measures/)?.[1] ?? '';
    expect(number(said)).toBe(quiet.length);
    const discard = quiet.filter((id) => DISCARD_RELICS.includes(id));
    // Every discard relic that could open an Attempt is quiet, so the README may name them together.
    expect(KEEPSAKES.filter((id) => DISCARD_RELICS.includes(id))).toEqual(expect.arrayContaining(discard));
    expect(KEEPSAKES.filter((id) => DISCARD_RELICS.includes(id))).toHaveLength(discard.length);
    // There are more discard relics than eight: the README names the uncommon and rare ones, which are exactly these.
    const middling = DISCARD_RELICS.filter((id) => RELIC_DEFS[id].rarity === 'uncommon' || RELIC_DEFS[id].rarity === 'rare');
    expect(DISCARD_RELICS.length).toBeGreaterThan(discard.length);
    expect(sorted(middling)).toEqual(sorted(discard));
    expect(number(row.match(/the (\S+) uncommon and rare discard relics/)?.[1] ?? '')).toBe(discard.length);
    const list = row.match(/`quietKeepsakes`: ([^)]*)\)/)?.[1] ?? '';
    for (const id of quiet.filter((relic) => !discard.includes(relic))) expect(list).toContain(RELIC_DEFS[id].name);
    // The keepsake paragraph says the same of the default balance, and what is left in the pool.
    const left = (['uncommon', 'rare', 'legendary'] as const).map((rarity) => KEEPSAKES.filter((id) => RELIC_DEFS[id].rarity === rarity && !quiet.includes(id)).length);
    const pool = readme.match(/under the default balance, (\S+) of them that rarely do are left out, which leaves (\d+), (\d+) and (\d+)\./);
    expect(pool).not.toBeNull();
    expect(number(pool![1])).toBe(quiet.length);
    expect(pool!.slice(2).map(Number)).toEqual(left);
  });

  it('names which presets share the moving relic odds and which keep 45/35/17/3', () => {
    const odds = paragraph.match(/(?:\. )([^.;]+) use the same odds; ([^.;]+?),? keep 45\/35\/17\/3 throughout\./);
    expect(odds).not.toBeNull();
    const moving = Object.keys(BALANCE_PRESETS).filter((id) => BALANCE_PRESETS[id].relicOdds);
    for (const id of moving) expect(BALANCE_PRESETS[id].relicOdds).toEqual(BALANCE_PRESETS[DEFAULT_BALANCE].relicOdds);
    expect(sorted([DEFAULT_BALANCE, ...presets(odds![1])])).toEqual(sorted(moving));
    expect(sorted(presets(odds![2]))).toEqual(sorted(Object.keys(BALANCE_PRESETS).filter((id) => !BALANCE_PRESETS[id].relicOdds)));
    expect(RELIC_OFFER_WEIGHTS.map((entry) => entry.weight)).toEqual([45, 35, 17, 3]);
  });

  it('gives each preset its relic prices, and claims sameness only for the rest', () => {
    expect(paragraph).not.toContain('the prices and the rules themselves are the same under every preset');
    const prices = paragraph.match(/Relics cost the same under ([^;]+); under ([^.]+?) every relic is \$(\d+), and under ([^.]+?) \$(\d+)\./);
    expect(prices).not.toBeNull();
    const standard = BALANCE_PRESETS[DEFAULT_BALANCE].relicPrices;
    for (const id of presets(prices![1])) expect(BALANCE_PRESETS[id].relicPrices).toEqual(standard);
    const flat = (id: string, price: number) => expect(Object.values(BALANCE_PRESETS[id].relicPrices)).toEqual([price, price, price, price]);
    for (const id of presets(prices![2])) flat(id, Number(prices![3]));
    for (const id of presets(prices![4])) flat(id, Number(prices![5]));
    const named = [DEFAULT_BALANCE, ...presets(prices![1]), ...presets(prices![2]), ...presets(prices![4])];
    expect(sorted(named)).toEqual(sorted(Object.keys(BALANCE_PRESETS)));
  });

  it('gives the meagre opening about the rate the starting bags deal it', () => {
    // Every hand of four from every starting bag, weighted as the bags are drawn: no seed sample to run high.
    const bags = BALANCE_PRESETS['playtest-6'].startingBags;
    const total = bags.reduce((sum, bag) => sum + bag.weight, 0);
    let rate = 0;
    for (const bag of bags) {
      const colors = ['red', 'blue', 'green'] as const;
      const pool: Stone[] = bag.counts.flatMap((count, c) => Array.from({ length: count }, (_, i) => stone({ id: `${colors[c]}${i}`, color: colors[c] })));
      let meagre = 0;
      let hands = 0;
      const n = pool.length;
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
        hands += 1;
        if (meagreHand([pool[a], pool[b], pool[c], pool[d]], pool)) meagre += 1;
      }
      rate += (bag.weight / total) * (meagre / hands);
    }
    // About one in fifty-four before a keepsake makes a stone wild; a little rarer with one.
    expect(1 / rate).toBeGreaterThan(50);
    expect(1 / rate).toBeLessThan(60);
    const said = row.match(/about one Attempt in (\S+)\)/)?.[1] ?? '';
    const ratio = (1 / number(said)) / rate;
    expect(ratio).toBeGreaterThan(0.8);
    expect(ratio).toBeLessThan(1.2);
  });
});

describe('the README pays Omens Beyond the Ninth as omenReward does (K149)', () => {
  it('names the $1 rise every nine Measures past the Twelfth', () => {
    const final = (round: number) => ({ kind: 'omen', tier: 'final', round }) as MeasureChallenge;
    const { endless, endlessStep } = CHALLENGE_CONFIG.rewards;
    expect(omenReward(final(12)).money).toBe(endless);
    expect(omenReward(final(21)).money).toBe(endless + 1);
    expect(omenReward(final(30)).money).toBe(endless + 2);
    const bullet = readme.split('\n').find((line) => line.startsWith('- **Rewards.**')) ?? '';
    expect(bullet).toContain(`Beyond the Ninth each Omen kept pays $${endless} and one more relic`);
    expect(bullet).toContain(`$1 for every ${Object.keys(WORDS).find((word) => WORDS[word] === endlessStep)} Measures past the Twelfth`);
    expect(bullet).toContain(`$${omenReward(final(12 + endlessStep)).money} from Measure XXI, $${omenReward(final(12 + 2 * endlessStep)).money} from XXX`);
  });
});
