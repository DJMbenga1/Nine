// See docs/engraving-purchase-audit.md for the experiment and reproduction commands.
// Shards partition seeds. Each JSON line records one branch from a shared position.
import { argv } from 'node:process';
import { progressOf } from '../../src/game/mastery';
import { BOARD_IDS, boardOf } from '../../src/game/boards';
import { INSTRUMENT_IDS } from '../../src/game/instruments';
import { ENGRAVING_DEFS, ENGRAVING_IDS, pairedEngraving, RELIC_DEFS, RELIC_IDS, SPECIAL_TYPES, emptyFormationLevels, hasEnhancement, inscriptionPrice, relicPrice } from '../../src/game/defs';
import { allStones, buyEngraving, buyRelic, buyStone, createRun, leaveShop, setHoldRound, setTarget, wormholeSeats } from '../../src/game/game';
import type { GameState, Stone } from '../../src/game/types';
import { playGreedy, setRecorder, shopNaively } from './bots';
import { emptyStats, tally } from './simulate';

function play(s: GameState) {
  // Spend the full action budget and advance even after missing the live target.
  const end = playGreedy(setTarget(setHoldRound(s, true), 0));
  if (end.phase !== (s.round === 9 ? 'victory' : 'shop')) throw Error(end.phase);
  const ids = allStones(end).map(stone => stone.id);
  if (new Set(ids).size !== ids.length || allStones(end).some(stone => stone.borrowed || stone.baseValue < 1)) throw Error('invalid bank');
  return end;
}

function pair(s: GameState, seed: number) {
  const geometry = boardOf(s.boardId);
  const points = geometry.points.map(p => p.id).sort((a, b) => geometry.millsAt[b].length - geometry.millsAt[a].length ||
    geometry.neighbors[b].length - geometry.neighbors[a].length);
  const stock = {
    ...s.shop!, engravings: ENGRAVING_IDS.map(id => ({ id, sold: false })),
    relics: RELIC_IDS.map(id => ({ id, sold: false })), stones: SPECIAL_TYPES.map(type => ({ type, sold: false }))
  };
  const start = { ...s, shop: stock, money: 12 };
  function run(item: string, bought: GameState) {
    if (item !== 'skip' && bought.money === start.money) throw Error(item);
    const second = play(leaveShop(bought));
    const third = play(leaveShop(second));
    console.log(JSON.stringify({
      seed, board: s.boardId, shop: s.round, item, price: 12 - bought.money,
      points: second.score + third.score, cash: third.money, first: second.score
    }));
  }
  run('skip', start);
  for (const [i, id] of ENGRAVING_IDS.entries()) {
    const pos = points.find(p => !s.engravings[p].includes(id))!;
    const distance = (p: number) => Math.hypot(geometry.points[p].x - geometry.points[pos].x, geometry.points[p].y - geometry.points[pos].y);
    const other = wormholeSeats(start, pos).sort((a, b) => distance(b) - distance(a))[0];
    run(ENGRAVING_DEFS[id].name, buyEngraving(start, i, pos, other).state);
    if (pairedEngraving(id)) {
      const eligible = wormholeSeats(start, pos).filter(p => !geometry.neighbors[pos].includes(p));
      const hub = points.find(p => eligible.includes(p)) ?? other;
      run(ENGRAVING_DEFS[id].name + ' hub', buyEngraving(start, i, pos, hub).state);
    }
  }
  for (const price of [5, 7]) {
    const ids = RELIC_IDS.filter(id => relicPrice(id) === price && !s.relics.includes(id) && !(s.boardId === 'ascetic' && id === 'spindle'));
    const id = ids[(seed * 7919) % ids.length];
    run('relic' + price, buyRelic(start, RELIC_IDS.indexOf(id)).state);
  }
  for (const price of [4, 5]) {
    const ids = SPECIAL_TYPES.filter(t => inscriptionPrice(t) === price && s.bag.some(stone => !hasEnhancement(stone, t)));
    const id = ids[(seed * 7919) % ids.length];
    const best = s.bag.filter(stone => !hasEnhancement(stone, id)).sort((a, b) => b.baseValue - a.baseValue)[0];
    run('inscription' + price, buyStone(start, SPECIAL_TYPES.indexOf(id), best.id).state);
  }
}

function economy(s: GameState, seed: number) {
  const strip = (fn: (stone: Stone) => Stone): GameState => ({ ...s, bag: s.bag.map(fn), hand: s.hand.map(fn), board: s.board.map(x => x && !x.spectral ? fn(x) : x) });
  // Remove one source after dealing. Prior purchases and their permanent rewards persist.
  const variants: Record<string, GameState> = {
    normal: s,
    levelOne: { ...s, mastery: emptyFormationLevels(1), progress: { ...progressOf(s), breakthroughs: emptyFormationLevels(0) } },
    lowerRarity: { ...s, relics: s.relics.filter(id => ['common', 'uncommon'].includes(RELIC_DEFS[id].rarity)) },
    plain: { ...s, relics: [], relicGrowth: {} },
    noInscriptions: strip(stone => ({ ...stone, type: 'ordinary', enhancements: [] })),
    noNatures: strip(stone => ({ ...stone, intrinsic: 'stone' })),
    baseTen: strip(stone => ({ ...stone, baseValue: 10 })),
    noCuts: { ...s, engravings: s.engravings.map(() => []), wormholes: [], aqueducts: [] },
  };
  let next = s;
  for (const [variant, state] of Object.entries(variants)) {
    const stats = emptyStats();
    const counts = {};
    setRecorder(result => tally(stats, counts, result));
    const end = play(state);
    setRecorder(null);
    // Only the unmodified branch supplies the following Workshop.
    if (variant === 'normal') next = end;
    console.log(JSON.stringify({
      seed, round: s.round, variant, score: end.score, target: s.target,
      ...(variant === 'normal' ? { forms: stats.formations, omens: s.challenge.measure?.omens } : {})
    }));
  }
  return next;
}

const shard = Number(argv.at(-1));
if (!Number.isInteger(shard) || shard < 0 || shard > 3) throw Error('Expected shard 0 through 3');
for (let i = shard; i < 72; i += 4) {
  const seed = 3101 + i;
  let s = createRun(seed, { board: BOARD_IDS[i % 6], instrument: INSTRUMENT_IDS[Math.floor(i / 6) % 6] });
  for (let r = 1; r <= 9; r++) {
    s = r >= 5 ? economy(s, seed) : play(s);
    if (r === 9) break;
    if (i < 36 && r === (Math.floor(i / 6) % 2 ? 4 : 1)) pair(s, seed);
    s = leaveShop(shopNaively(s, 6, undefined, true).state);
  }
}
