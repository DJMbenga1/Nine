import { describe, expect, it } from 'vitest';
import { boardOf, emptyBoard, emptyEngravings } from '../src/game/board';
import { allStones, createRun, forceChallenge, grantEngraving, measureOf, placeStone, standingLineColors } from '../src/game/game';
import { ENGRAVING_DEFS, ENGRAVING_IDS, SPECIAL_TYPES, repeatCut, repeatMark } from '../src/game/defs';
import { OMEN_DEFS, OMEN_IDS } from '../src/game/omens';
import { RELIC_DEFS } from '../src/game/relics';
import type { Color, EngravingId, GameState, RelicId, Stone, StoneType } from '../src/game/types';
import { reckon, type Reckoned } from '../src/reckoning';
import {
  CODEX_UNITS, bagMarkup, caseMarkup, codexMarkup, lineMarkWait, pauseMarkup, positionTip, reckoningMarkup, recordMarkup, relicsQuiet,
  type Model, type RunStats,
} from '../src/view';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const source = (path: string): string => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

/* ───────────── A small reading of the markup: enough of HTML for the view's own pages ───────────── */

interface El { tag: string; classes: string[]; attrs: Record<string, string>; parent: El | null; children: (El | string)[] }

const VOID = new Set(['area', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

function parse(html: string): El {
  const root: El = { tag: '#root', classes: [], attrs: {}, parent: null, children: [] };
  let at = root;
  for (const match of html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g)) {
    if (match[4] != null) {
      at.children.push(match[4]);
      continue;
    }
    if (!match[2]) continue;
    const tag = match[2].toLowerCase();
    if (match[1]) {
      let open: El | null = at;
      while (open && open !== root && open.tag !== tag) open = open.parent;
      if (open && open !== root) at = open.parent!;
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const attr of match[3].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) attrs[attr[1]] = attr[2] ?? attr[3] ?? attr[4] ?? '';
    const el: El = { tag, classes: (attrs.class ?? '').split(/\s+/).filter(Boolean), attrs, parent: at, children: [] };
    at.children.push(el);
    if (!/\/\s*$/.test(match[3]) && !VOID.has(tag)) at = el;
  }
  return root;
}

function* elements(el: El): Generator<El> {
  for (const child of el.children) {
    if (typeof child === 'string') continue;
    yield child;
    yield* elements(child);
  }
}

/** One compound selector: a tag, classes, and `:not(.class)`. */
function compound(el: El, selector: string): boolean {
  const tag = selector.match(/^[a-z][\w-]*/)?.[0];
  if (tag && el.tag !== tag) return false;
  const nots = [...selector.matchAll(/:not\(\.([\w-]+)\)/g)].map((match) => match[1]);
  const classes = [...selector.replace(/:not\([^)]*\)/g, '').matchAll(/\.([\w-]+)/g)].map((match) => match[1]);
  return classes.every((name) => el.classes.includes(name)) && nots.every((name) => !el.classes.includes(name));
}

/** A selector list of compounds joined by `>`, the only combinator the Codex's units use. */
function matches(el: El, list: string): boolean {
  return list.split(',').some((selector) => {
    const parts = selector.trim().split(/\s*>\s*/);
    let node: El | null = el;
    for (let i = parts.length - 1; i >= 0; i--) {
      if (!node || !compound(node, parts[i])) return false;
      node = node.parent;
    }
    return true;
  });
}

const text = (el: El): string => el.children.map((child) => (typeof child === 'string' ? child : text(child))).join('');

/* ───────────── K121: the Codex's search reaches every line the Codex shows ───────────── */

describe('K121: finding in the Codex', () => {
  const pages = (met: readonly string[]) => [...elements(parse(codexMarkup(met)))].filter((el) => el.tag === 'article' && el.classes.includes('codex-page'));

  it('weighs every piece of text on a page, the Resistance and the figures included', () => {
    for (const selector of CODEX_UNITS.split(',')) expect(selector.trim(), 'only `>` is read here').not.toMatch(/[^>\s]\s+[^>\s]/);
    for (const met of [[], OMEN_IDS]) {
      for (const page of pages(met)) {
        const strays: string[] = [];
        const walk = (el: El, covered: boolean) => {
          // The page's headings and the margin's notes and slips are not the text searched.
          if (el.tag === 'h3' || (el.tag === 'h4' && el.classes.includes('codex-sub')) || el.classes.includes('margin') || el.attrs['aria-hidden'] === 'true') return;
          const inside = covered || matches(el, CODEX_UNITS);
          for (const child of el.children) {
            if (typeof child !== 'string') walk(child, inside);
            else if (!inside && child.trim()) strays.push(child.trim());
          }
        };
        walk(page, false);
        expect(strays, page.attrs.id).toEqual([]);
      }
    }
  });

  it('finds a line of the Resistance as one place of its own', () => {
    const omens = pages(OMEN_IDS).find((page) => page.attrs.id === 'codex-omens')!;
    const units = [...elements(omens)].filter((el) => matches(el, CODEX_UNITS));
    const line = 'Hermetic books say that the soul'.toLowerCase();
    const found = units.filter((unit) => text(unit).toLowerCase().includes(line));
    expect(found).toHaveLength(1);
    expect(found[0].tag).toBe('p');
    expect(found[0].parent?.classes).toContain('resistance');
  });

  it('keeps in view, while searching, whatever holds a found line', () => {
    // The rule that steps the rest of a page back, and what it spares.
    const css = source('style.css');
    const rule = css.match(/\.codex\.searching \.codex-page > ((?::not\([^)]*\))+) \{ display: none; \}/);
    expect(rule).toBeTruthy();
    const spared = [...rule![1].matchAll(/:not\(([^)]*)\)/g)].map((match) => match[1]);
    const kept = (el: El) => spared.some((selector) => compound(el, selector) || (selector === '.found' && matches(el, CODEX_UNITS)));
    for (const page of pages(OMEN_IDS)) {
      for (const child of page.children) {
        if (typeof child === 'string') continue;
        const holds = matches(child, CODEX_UNITS) || [...elements(child)].some((el) => matches(el, CODEX_UNITS));
        if (holds) expect(kept(child), `${page.attrs.id} > ${child.tag}.${child.classes.join('.')}`).toBe(true);
      }
    }
    // The Resistance steps back line by line, as entries and traditions do.
    expect(css).toContain('.codex.searching .resistance > p:not(.found)');
    expect(css).toContain('.codex.searching .resistance:not(:has(.found))');
  });
});

/* ───────────── K122: a stone's tip names a Trickster's swap only for a Trickster ───────────── */

describe("K122: a stone's tip and the Trickster", () => {
  const plain = (id: string, color: Color = 'red'): Stone => ({ id, color, type: 'ordinary', baseValue: 10, intrinsic: 'stone', rarity: 'common' });
  const tableModel = (extra: Partial<Model>): Model => {
    const board = emptyBoard(boardOf('classic'));
    board[0] = plain('a');
    board[1] = plain('b');
    board[9] = plain('c');
    return {
      board, boardId: 'classic', engravings: emptyEngravings(boardOf('classic')), reflections: [], ink: [], memo: [], strokes: [], moon: {}, wilds: [], auspices: [],
      phase: 'playing', challenge: { measure: null, closed: [] }, relics: [], selectedHand: null, selectedPos: null, legal: [], blocked: [], swaps: [], ...extra,
    } as unknown as Model;
  };

  it('keeps the point number at the top of inspection with or without a stone', () => {
    const model = tableModel({});
    model.board[1] = { ...plain('ghost'), spectral: true };
    model.board[2] = { ...plain('chalk'), chalk: true };
    for (const [pos, numeral] of ['I', 'II', 'III', 'IV'].entries()) {
      expect(positionTip(model, pos)).toMatch(new RegExp(`^<b>Point ${numeral}</b>`));
    }
  });

  it("names the lasting copy of The Other Hand for what it is, not a Phantom's ghost", () => {
    const model = tableModel({});
    model.board[4] = { ...plain('depth-shadow', 'blue'), spectral: true, ghostActions: 9999 };
    const tip = positionTip(model, 4);
    expect(tip).toContain('<b>The Other Hand’s copy</b><div class="meta">blue · base 10</div><p>Stays for the whole Measure.</p>');
    expect(tip).not.toMatch(/Phantom|9999/);
  });

  it('shows when an Omen silences ghost inscriptions unless Sanctuary protects them', () => {
    const model = tableModel({});
    model.board[1] = { ...plain('ghost'), spectral: true, ghostActions: 1, type: 'golden' };
    const measure = measureOf(forceChallenge(createRun(5, { keepsakes: false }), { omens: ['erasure'] }));
    model.challenge = { ...model.challenge, measure };
    expect(positionTip(model, 1)).toContain('Inscriptions inactive during The Unread Marks');
    model.engravings[1] = ['sanctuary'];
    expect(positionTip(model, 1)).not.toContain('Inscriptions inactive');
  });

  it('names a Weir’s line by the points the board shows', () => {
    const measure = measureOf(forceChallenge(createRun(5, { keepsakes: false }), { severity: 'severe', kinds: ['weir'] }))!;
    const to = boardOf('classic').mills.findIndex(line => line.join() === '5,13,21');
    const model = tableModel({});
    model.challenge = { ...model.challenge, measure: { ...measure, weir: [{ pos: 21, to }] } };
    expect(positionTip(model, 21)).toContain('by the arrow. Toward VI, XIV, XXII.');
  });

  it('says nothing of a Trickster on the stones a relic key waits on', () => {
    // The Retort (or The Lodestone, or The Procession) marks these stones; no Trickster is selected.
    const model = tableModel({ legal: [0, 1, 9], swaps: [] });
    for (const pos of [0, 1, 9]) expect(positionTip(model, pos)).not.toContain('Trickster');
  });

  it('scales each printed amount once when another amount matches the result', () => {
    const model = tableModel({});
    model.board[0] = { ...plain('a'), type: 'opal', enhancements: ['opal'] };
    model.engravings[0] = ['empowered', 'empowered', 'empowered', 'reservoir', 'reservoir', 'amplifying-seal', 'amplifying-seal'];
    const tip = positionTip(model, 0);
    expect(tip).toContain('Scores ×4 per different inscription on its partners, up to ×64');
    expect(tip).toContain('gains +90 points in a direct mill, or +270 in a Double. A shared stone gains this bonus once.');
    expect(tip).toContain('gains +40 points, plus +50 for each earlier');
    expect(tip).toContain('Per copy · After retention, this junction adds 10%');
  });

  it('tells two copies of every repeatable inscription and engraving from one', () => {
    const rule = (cuts: StoneType[], marks: EngravingId[]) => {
      const model = tableModel({});
      model.board[0] = { ...plain('a'), enhancements: cuts };
      model.engravings[0] = marks;
      return positionTip(model, 0).match(/<p><b>[^<]*\.<\/b> ([^<]+)/)?.[1];
    };
    for (const id of SPECIAL_TYPES.filter(repeatCut)) expect(rule([id, id], []), id).not.toBe(rule([id], []));
    for (const id of ENGRAVING_IDS.filter(repeatMark)) expect(rule([], [id, id]), id).not.toBe(rule([], [id]));
    expect(rule(['amethyst', 'amethyst'], [])).toBe('This stone adds 100 percentage points to the retention of resonance passing through it.');
  });

  it('scales the Sapphire cap, both Mercury rates and the new engraving amounts for duplicate cuts', () => {
    const model = tableModel({});
    model.board[0] = { ...plain('a'), type: 'sapphire', enhancements: ['sapphire', 'mercury', 'mercury'] };
    model.engravings[0] = ['anchor', 'anchor', 'discovery', 'discovery'];
    const tip = positionTip(model, 0);
    expect(tip).toContain('gains +50 points and +20 per formation mastery level above I, up to +150');
    expect(tip).toContain('Gains +100 points when its own move forms a mill, or +200');
    expect(tip).toContain('Gain +20 points per action');
    expect(tip).toContain('Gain +40 points here per distinct line');
    expect(tip).toContain('earn $4 for each new line scored here');
  });

  it('shows stacked Coffer and Infusion amounts for repeat scores and rebuilt partners', () => {
    const model = tableModel({});
    model.board[0] = plain('a');
    model.engravings[0] = ['gilded', 'gilded', 'infusion', 'infusion'];
    const tip = positionTip(model, 0);
    expect(tip).toContain('Earn $4 each time the stone here scores, including repeats.');
    expect(tip).toContain('gains +14 base value when it scores directly, once even if shared.');
    expect(tip).toContain('When the mill forms again, both partners gain +14 base value too.');
  });

  it('shows the last ordinary scoring color only on Contrast points', () => {
    const model = tableModel({ contrastColors: ['blue', null, 'red'] });
    model.engravings[0] = ['chromatic-seal'];
    model.engravings[1] = ['chromatic-seal'];
    expect(positionTip(model, 0)).toContain('Last scoring color here: <b>blue</b>');
    expect(positionTip(model, 1)).toContain('No scoring color yet.');
    expect(positionTip(model, 2)).not.toContain('Last scoring color');
  });

  it('still offers the swap beside a selected Trickster', () => {
    const model = tableModel({ selectedPos: 0, legal: [1, 3], swaps: [1] });
    expect(positionTip(model, 1)).toContain('Swap with the selected Trickster.');
    expect(positionTip(model, 9)).not.toContain('Trickster');
  });

  it('answers a placement in the point tip and clears it with the selection', () => {
    const model = tableModel({ selectedHand: 0, legal: [3], blocked: [{ pos: 4, text: 'Color Lock: blue or wild only' }] });
    expect(positionTip(model, 3)).toContain('Place here');
    expect(positionTip(model, 4)).toContain('Color Lock: blue or wild only');
    expect(positionTip(tableModel({}), 3)).toContain('empty');
  });
});

/* ───────────── K124: each mark on the lines leaves at its own time ───────────── */

describe("K124: the lines' passing marks", () => {
  it('look again at the soonest mark, not the one laid last', () => {
    const marks = new Map<number, { until: number }>();
    marks.set(0, { until: 1000 });
    expect(lineMarkWait(marks.values(), 0)).toBe(1020);
    // A longer mark laid a moment later on another line: the first still leaves on time.
    marks.set(8, { until: 1310 });
    expect(lineMarkWait(marks.values(), 10)).toBe(1010);
    marks.delete(0);
    expect(lineMarkWait(marks.values(), 1020)).toBe(310);
    // Overdue: looked at again at once. None left: nothing to wait for.
    expect(lineMarkWait([{ until: 5 }], 50)).toBe(20);
    expect(lineMarkWait([], 0)).toBeNull();
  });

  it('are scheduled that way when a mark is laid', () => {
    const body = source('view.ts').match(/function markLines\([\s\S]*?\n {2}\}\n/)?.[0] ?? '';
    expect(body).toContain('lineMarkWait(lineMarks.values()');
    expect(body).not.toMatch(/setTimeout\(expireLineMarks, ms/);
  });
});

/* ───────────── K125: every tip can be reached by the keys ───────────── */

/** True when the keys can reach this tip: its host takes the focus, or a key holding it does. */
function reachable(host: El): boolean {
  const focusable = (el: El) => el.tag === 'button' || (el.attrs.tabindex != null && Number(el.attrs.tabindex) >= 0);
  if (focusable(host)) return true;
  for (let up = host.parent; up; up = up.parent) {
    if (up.attrs['data-tip'] != null) return false;
    if (up.tag === 'button') return true;
  }
  return false;
}

describe('K125: tips for the keys', () => {
  const run = (): GameState => createRun(31, { challenges: false, keepsakes: false });

  it('reach every stone in the opened bag', () => {
    const game = run();
    const model = {
      phase: game.phase, stones: allStones(game), bag: game.bag, hand: game.hand, board: game.board, discard: game.discard, ashes: game.ashes,
      discards: [], relicMarks: {}, relics: [],
    } as unknown as Model;
    const hosts = [...elements(parse(bagMarkup(model)))].filter((el) => el.attrs['data-tip'] != null);
    expect(hosts.length).toBe(allStones(game).filter((stone) => !stone.spectral).length);
    for (const host of hosts) {
      expect(reachable(host), host.classes.join('.')).toBe(true);
      expect(host.attrs['aria-label']).toMatch(/, (red|blue|green|prismatic), base \d+$/);
    }
  });

  it("reach the closing record's relics and its most valuable stone", () => {
    const best: Stone = { id: 's99', color: 'blue', type: 'ordinary', baseValue: 40, intrinsic: 'stone', rarity: 'common' };
    const stats = {
      round: 4, endless: false, runScore: '1200', highest: '300', mills: 9, doubles: 1, relics: ['apprentice', 'the-retort'] as RelicId[], money: 7,
      seed: 31, victory: false, chain: 3, omens: 0, finalOmen: false, lastScore: '400', lastTarget: '500', ending: 'actions', stones: 14,
      bestStone: best, inscriptions: 0, engravings: 0,
    } satisfies RunStats;
    const model = { boardId: 'classic', instrumentId: 'astrolabe', challenge: { ended: null } } as unknown as Model;
    expect(recordMarkup(model, stats)).not.toContain('data-act="reckoning"');
    model.reckoning = { total: stats.highest } as Reckoned;
    const record = recordMarkup(model, stats);
    expect(record).toContain('data-act="reckoning"');
    expect(record).toContain('Inspect best action, 300 points');
    const stack = { ...best, type: 'onyx' as const, enhancements: Array(12).fill('unstable') };
    const stacked = recordMarkup(model, { ...stats, bestStone: stack });
    expect(stacked).toContain('Stone · 13 inscriptions');
    expect(stacked).toContain('aria-label="Most valuable stone, Stone · Onyx · Unstable ×12, blue, base 40"');
    const hosts = [...elements(parse(record))].filter((el) => el.attrs['data-tip'] != null);
    expect(hosts.map((el) => el.attrs['data-tip']).sort()).toEqual(['relic', 'relic', 'stone']);
    for (const host of hosts) expect(reachable(host), host.classes.join('.')).toBe(true);
  });

  it('reach the device fitted to the case', () => {
    const fitting = source('view.ts').match(/<div class="fitting-mount" id="fitting"[^>]*>/)?.[0] ?? '';
    expect(fitting).toContain('data-tip="instrument"');
    expect(fitting).toContain('tabindex="0"');
  });
});

/* ───────────── K127: relics are in effect again once their Measure is kept ───────────── */

describe('K127: the case over the record of a Hollow Measure', () => {
  const hollow = measureOf(forceChallenge(createRun(5, { keepsakes: false }), { omens: ['hollow'] }));
  const relics: RelicId[] = ['the-rosetta-stone', 'apprentice'];
  const modelAt = (phase: Model['phase']) => ({ phase, relics, challenge: { measure: hollow } } as unknown as Model);

  it('is built on a Measure under The Hollow', () => {
    expect(hollow?.omens).toEqual(['hollow']);
  });

  it('shows every relic in effect while the record of that Measure is shown', () => {
    for (const phase of ['shop', 'victory'] as const) {
      const shown = caseMarkup(modelAt(phase));
      expect(relicsQuiet(modelAt(phase))).toBeNull();
      expect(shown).not.toContain('omen-note');
      expect(shown).not.toContain('case-entry quiet');
    }
  });

  it('shows them inactive while that Measure is played', () => {
    const shown = caseMarkup(modelAt('playing'));
    expect(relicsQuiet(modelAt('playing'))).toBe(`Inactive during ${OMEN_DEFS.hollow.name}.`);
    expect(shown).toContain(`Inactive during ${OMEN_DEFS.hollow.name}.`);
    expect(shown.match(/case-entry quiet/g)).toHaveLength(relics.length);
  });

  it('agrees with the rack and the relic tips, which read the same rule', () => {
    const view = source('view.ts');
    expect(view).not.toMatch(/relicNote\(next\.challenge\.measure\)/);
    expect(view).not.toMatch(/held \? relicNote\(measure\)/);
    expect(view).toContain('const asleep = !!relicsQuiet(next);');
  });
});

describe('the case and the relics of the Deeper Measures', () => {
  const entries = (extra: Partial<Model>) => {
    const page = parse(caseMarkup({ phase: 'playing', relics: ['apprentice'], treasures: ['chess', 'garden'], challenge: { measure: null }, ...extra } as unknown as Model));
    const keys = [...elements(page)].filter((el) => el.attrs['data-act'] === 'return-treasure').map((el) => el.attrs['data-treasure']);
    const notes = [...elements(page)].filter((el) => el.classes.includes('case-entry'))
      .map((el) => [...elements(el)].filter((child) => child.classes.includes('omen-note')).map(text).join());
    return { page: text(page), keys, notes };
  };

  it('offers each of them for return under The Borrowed Shelf', () => {
    expect(entries({ loan: { back: [], owed: 1 } })).toMatchObject({ keys: ['chess', 'garden'], notes: ['Out on loan.', 'Out on loan.', 'Out on loan.'] });
    const one = entries({ loan: { back: [], treasures: ['chess'], owed: 0 } });
    expect(one).toMatchObject({ keys: [], notes: ['Out on loan.', '', 'Out on loan.'] });
    expect(one.page).toContain('2 relics are out on loan.');
    expect(entries({ loan: { back: ['apprentice'], treasures: ['chess', 'garden'], owed: 0 } }).page).toContain('Every relic is back.');
  });

  it('says which has answered under The Closed Eye', () => {
    expect(entries({ treasuresSpent: ['garden'] }).notes).toEqual(['', '', 'Trigger spent for this Measure.']);
  });
});

/* ───────────── K128 and K129: the reckoning sheet names what scored ───────────── */

/** A plain Attempt on the classic board: plain 10s in the colors given, the bag all green. */
function lay(opts: { board: Record<number, Color>; hand: Color[] }): GameState {
  const run = createRun(7, { challenges: false, keepsakes: false });
  const plain = allStones(run).map((entry): Stone => ({ ...entry, intrinsic: 'stone', rarity: 'common', type: 'ordinary', enhancements: undefined, baseValue: 10 }));
  let next = 0;
  const take = (color: Color): Stone => ({ ...plain[next++], color });
  const board = emptyBoard(boardOf('classic'));
  for (const [pos, color] of Object.entries(opts.board)) board[Number(pos)] = take(color);
  const hand = opts.hand.map(take);
  const bag = plain.slice(next).map((entry) => ({ ...entry, color: 'green' as Color }));
  const state: GameState = {
    ...run, board, hand, bag, discard: [], ashes: [], actions: 20, target: 100000, targetExact: '100000', relics: [], relicsAcquired: [], auspices: [], completedMills: [],
  };
  return { ...state, completedMills: standingLineColors(state).map((line) => line.millId) };
}

describe('K128: a Looking Glass reflection on the reckoning sheet', () => {
  it('is named as the reflection it is, and every other stone as before', () => {
    // Classic board: point 1 is opposite 5, and line 0 is [0, 1, 2].
    const state = grantEngraving(lay({ board: { 0: 'red', 5: 'red' }, hand: ['red'] }), 1, 'looking-glass');
    const result = placeStone(state, 0, 2);
    expect(result.ok).toBe(true);
    const record: Reckoned = {
      beats: reckon(result), board: result.snapshot!.board, before: '0', after: String(result.score!.points), total: result.score!.exact,
      round: result.state.round, action: 1, motion: result.motion!, mastery: { ...result.state.mastery },
    };
    const who = [...elements(parse(reckoningMarkup(record)))].filter((el) => el.classes.includes('who')).map((el) => text(el).trim());
    expect(who).toHaveLength(3);
    expect(who).not.toContain('a stone');
    expect(who.filter((name) => name === 'the red reflection in the Looking Glass')).toHaveLength(1);
    expect(who.filter((name) => name === 'red Stone')).toHaveLength(2);
  });

  it('names the copy of The Other Hand, which is no ghost of Phantom', () => {
    const state: GameState = { ...lay({ board: { 2: 'red', 3: 'red' }, hand: ['red'] }), treasures: ['mirror'] };
    const result = placeStone(state, 0, 0);
    const sheet = text(parse(reckoningMarkup({
      beats: reckon(result), board: result.snapshot!.board, before: '0', after: String(result.score!.points), total: result.score!.exact,
      round: result.state.round, action: 1, motion: result.motion!, mastery: { ...result.state.mastery },
    })));
    expect(sheet).toContain('The Other Hand’s red copy');
    expect(sheet).not.toContain('Phantom');
  });

  it('is named as the reflection when The Returning Note plays it once more', () => {
    // A standing red line [0, 1, 2] through the glass at 1 (opposite 5); placing at 7 forms [6, 7, 0], whose
    // resonance reaches it, and The Returning Note plays its highest stone: the reflection, first of the tie.
    const laid = grantEngraving({ ...lay({ board: { 0: 'red', 2: 'red', 5: 'red', 6: 'red' }, hand: ['red'] }), relics: ['the-returning-note'] }, 1, 'looking-glass');
    const state: GameState = { ...laid, completedMills: standingLineColors(laid).map((line) => line.millId) };
    expect(state.completedMills).toContain(0);
    const result = placeStone(state, 0, 7);
    expect(result.ok).toBe(true);
    expect(result.score?.returning?.stoneId).toBe('glass-1');
    const record: Reckoned = {
      beats: reckon(result), board: result.snapshot!.board, before: '0', after: String(result.score!.points), total: result.score!.exact,
      round: result.state.round, action: 1, motion: result.motion!, mastery: { ...result.state.mastery },
    };
    const sheet = text(parse(reckoningMarkup(record)));
    expect(sheet).toContain(`${RELIC_DEFS['the-returning-note'].name}: the reflection in the ${ENGRAVING_DEFS['looking-glass'].name} plays once more`);
    expect(sheet).not.toContain('a stone plays once more');
  });
});

describe('K129: a Magnetic pull on the reckoning sheet', () => {
  it('is named in the head of the sheet', () => {
    const record: Reckoned = {
      beats: [], board: [], before: '0', after: '30', total: '30', round: 4, action: 9,
      motion: { kind: 'pull', stoneId: 's01', from: 17, to: 9 }, mastery: {} as Reckoned['mastery'],
    };
    const sheet = reckoningMarkup(record);
    expect(sheet).toContain('The reckoning · Measure IV · a stone pulled');
    expect(sheet).not.toContain('an action');
  });
});

/* ───────────── K133: the leave page's way back ───────────── */

describe('K133: the page that asks before leaving the Attempt', () => {
  it('names its way back for where it leads: back to the menu', () => {
    const page = parse(pauseMarkup({ menu: 'leave' } as Model));
    const back = [...elements(page)].find((el) => el.attrs['data-act'] === 'menu-main');
    expect(back && text(back).trim()).toBe('Back');
    expect(pauseMarkup({ menu: 'leave' } as Model)).not.toContain('Return to the board');
  });
});

/* ───────────── K135: "Notes copied" belongs to the record it was pressed on ───────────── */

describe('K135: the playtest notes key on a later closing record', () => {
  it('is ready again once the Attempt goes Beyond the Ninth', () => {
    const main = source('main.ts');
    const endless = main.match(/\n {2}endless\(\) \{[\s\S]*?\n {2}\},\n/)?.[0] ?? '';
    expect(endless).toContain("playlogCopied = 'ready';");
    expect(endless).toContain('playlogRecord++');
    // A copy that settles after going Beyond does not mark the next record.
    const copy = main.match(/\n {2}copyPlaylog\(\) \{[\s\S]*?\n {2}\},\n/)?.[0] ?? '';
    expect(copy).toMatch(/record !== playlogRecord/);
  });
});
