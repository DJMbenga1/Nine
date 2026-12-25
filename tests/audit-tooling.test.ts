import { afterEach, describe, expect, it } from 'vitest';
import { BOARD_IDS } from '../src/game/boards';
import { BALANCE, BALANCE_PRESETS, DEFAULT_BALANCE, PRICES, useBalance, type BalanceConfig } from '../src/game/defs';
import { createRun, setTarget } from '../src/game/game';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import type { GameState, RelicId, ServiceId } from '../src/game/types';
import { purchases } from '../scripts/balance/bots';

// The balance lab and the sims play through the real rules; these keep them measuring what they say they measure.

// By a path the type-check does not follow: the lab and the engagement sim use Node's own modules, whose types are not installed.
const { buildBalance } = (await import('../scripts/balance/lab' as string)) as { buildBalance: (preset: string, sets: string[]) => BalanceConfig };
const { parse: parseEngagement } = (await import('../sim/engagement' as string)) as {
  parse: (argv: string[]) => { seeds: number; boards: string[]; instruments: string[]; workers: number };
};

describe('K181: the balance lab plays the preset it names', () => {
  afterEach(() => {
    useBalance(DEFAULT_BALANCE);
  });

  /** What a preset decides about the opening: the redraw, the quiet keepsakes, and so the first hands and relics. */
  const opening = () => ({
    duplication: BALANCE.duplication ?? 'none',
    redraw: BALANCE.openingRedraw ?? false,
    quiet: [...(BALANCE.quietKeepsakes ?? [])],
    runs: Array.from({ length: 20 }, (_, k) => {
      const state = createRun(k + 1);
      return { hand: state.hand.map((entry) => entry.id), relics: [...state.relics] };
    }),
  });

  it.each(Object.keys(BALANCE_PRESETS))('%s', (id) => {
    // The worker gets the config through postMessage and lays it over the default preset.
    useBalance(structuredClone(buildBalance(id, [])));
    const lab = opening();
    useBalance(id);
    expect(lab).toEqual(opening());
  });

  // The cause, not only the opening: a field the default preset sets and the lab's config leaves out is
  // lent by the default, as the redraw and the quiet keepsakes were, and the relic odds before them.
  it('spells out every field the default preset sets, so the overlay lends none', () => {
    for (const id of Object.keys(BALANCE_PRESETS)) {
      const lab = structuredClone(buildBalance(id, []));
      const missing = Object.keys(BALANCE_PRESETS[DEFAULT_BALANCE]).filter((key) => !(key in lab));
      expect(missing, id).toEqual([]);
    }
  });
});

describe('K182: the engagement sim reads each option once', () => {
  it('takes a list of boards or instruments and goes on to the next flag', () => {
    expect(parseEngagement(['--boards', 'classic,weaver', '--seeds', '10'])).toMatchObject({ boards: ['classic', 'weaver'], seeds: 10 });
    expect(parseEngagement(['--seeds', '10', '--boards', 'classic'])).toMatchObject({ boards: ['classic'], seeds: 10 });
    expect(parseEngagement(['--instruments', 'astrolabe', '--seeds', '3'])).toMatchObject({ instruments: ['astrolabe'], seeds: 3 });
    expect(parseEngagement(['--boards', 'classic', '--instruments', 'astrolabe,prism', '--workers', '1'])).toMatchObject({
      boards: ['classic'],
      instruments: ['astrolabe', 'prism'],
      workers: 1,
    });
  });

  it('still takes all', () => {
    const every = parseEngagement(['--boards', 'all', '--instruments', 'all', '--seeds', '2']);
    expect([...every.boards].sort()).toEqual([...BOARD_IDS].sort());
    expect([...every.instruments].sort()).toEqual([...INSTRUMENT_IDS].sort());
    expect(every.seeds).toBe(2);
  });
});

describe("K185: the lab's shopper pays what the Workshop asks for a service", () => {
  function workshop(relics: RelicId[], money: number, ids: ServiceId[]): GameState {
    const opened = setTarget(createRun(3, { keepsakes: false }), 0);
    return { ...opened, relics, money, shop: { ...opened.shop!, services: ids.map((id) => ({ id, sold: false })) } };
  }
  const offered = (state: GameState, id: ServiceId) => purchases(state).filter((entry) => entry.kind === 'service' && entry.id === id);

  it("sees Faust's Contract's free cull, whatever the purse holds", () => {
    for (const money of [0, 2, 6]) {
      const state = workshop(['devils-contract'], money, ['cull']);
      const culls = offered(state, 'cull');
      expect(culls).toHaveLength(1);
      expect(culls[0].price).toBe(0);
      const bought = culls[0].buy(state);
      expect(bought.ok).toBe(true);
      expect(bought.state.money).toBe(money);
    }
    // The Contract frees the cull alone.
    const dye = offered(workshop(['devils-contract'], 6, ['dye']), 'dye');
    expect(dye.map((entry) => entry.price)).toEqual([PRICES.dye]);
  });

  it("prices the Bargain's first service at nothing, and every other at its price", () => {
    const ids: ServiceId[] = ['cull', 'dye', 'polish', 'replicate', 'carve'];
    const services = (state: GameState) => purchases(state).filter((entry) => entry.kind === 'service');
    const bargain = services(workshop(['the-bargain'], 0, ids));
    expect(bargain.map((entry) => entry.id).sort()).toEqual([...ids].sort());
    for (const entry of bargain) expect(entry.price).toBe(0);
    // Once the Bargain is spent, and without it, each service costs its price.
    const spent = workshop(['the-bargain'], 40, ids);
    for (const state of [{ ...spent, memory: { ...spent.memory, bargain: true } }, workshop([], 40, ids)]) {
      const listed = services(state);
      expect(listed).toHaveLength(ids.length);
      for (const entry of listed) expect(entry.price).toBe(PRICES[entry.id as ServiceId]);
    }
  });
});

// `npm run build` type-checks src and tests only; the sims and the lab are bundled by esbuild as they
// are, so nothing else would notice them drift from the game (sim/balance.ts read a PRICES.relic that
// no longer exists).
describe('K186: the sims and the balance lab type-check against the game', () => {
  it('use only what src exports, as it is now', async () => {
    const { readdirSync } = await import('node:fs' as string);
    const { builtinModules } = await import('node:module' as string);
    const { fileURLToPath } = await import('node:url' as string);
    const ts = (await import('typescript')).default;
    const root: string = fileURLToPath(new URL('..', import.meta.url));
    const files = ['sim/', 'scripts/balance/'].flatMap((dir) =>
      (readdirSync(root + dir) as string[]).filter((name) => name.endsWith('.ts')).map((name) => root + dir + name),
    );
    const project = ts.parseJsonConfigFileContent(ts.readConfigFile(root + 'tsconfig.json', ts.sys.readFile).config, ts.sys, root);
    // Node's own types are not installed, so whatever comes from Node is `any`, and an implicit any is let pass.
    const program = ts.createProgram(files, { ...project.options, noImplicitAny: false });
    // Only the tools' own files: the build checks src.
    const problems = files
      .flatMap((file) => {
        const source = program.getSourceFile(file);
        return [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)];
      })
      .map((diagnostic) => ({ diagnostic, text: ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ') }))
      .filter(({ diagnostic, text }) => {
        // Cannot find name 'process' (or another Node global): do you need to install type definitions for node?
        if (diagnostic.code === 2580 || diagnostic.code === 2591) return false;
        const specifier = diagnostic.code === 2307 ? /'([^']+)'/.exec(text)?.[1] : undefined;
        return !(specifier && (builtinModules as string[]).includes(specifier.replace(/^node:/, '')));
      })
      .map(({ diagnostic, text }) => {
        const where = diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start) : null;
        return `${diagnostic.file?.fileName.replace(root, '') ?? ''}${where ? `:${where.line + 1}` : ''} TS${diagnostic.code} ${text}`;
      });
    expect(problems).toEqual([]);
  }, 120_000);
});
