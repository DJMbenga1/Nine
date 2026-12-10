import '@fontsource/limelight/400.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/bodoni-moda/700.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/600.css';
import { installTextures } from './art';
import { createSounds, unlockAudio } from './audio';
import { MILLS, RING_MILLS, emptyEngravings, millCenter, POSITIONS } from './game/board';
import { FORMATION_DEFS, emptyFormationLevels, hasEnhancement } from './game/defs';
import {
  buyEngraving,
  buyMastery,
  buyRelic,
  buyStone,
  continueEndless,
  createRun,
  discardStone,
  endRound,
  grantEngraving,
  grantMoney,
  grantRelic,
  leaveShop,
  moveStone,
  moveTargets,
  placeStone,
  placementTargets,
  previewMove,
  previewPlace,
  restartRound,
  setActions,
  setHoldRound,
  setTarget,
  upgradeStone,
} from './game/game';
import type { NoteKind } from './art/notes';
import type { ActionResult, ActionScore, Color, EngravingId, GameState, MillBreakdown, RelicId, Stone, StoneType } from './game/types';
import { quipFor, startingActions, strainOf, surgeOf, type Tier } from './strain';
import { farewell, greeting, thanks } from './trader';
import { hitStop, milestoneAt, slackLine } from './resonance';
import { createView, type Model, type WareKind } from './view';

interface Session {
  screen: Model['screen'];
  game: GameState | null;
  muted: boolean;
  debug: boolean;
  selectedHand: number | null;
  selectedPos: number | null;
  hover: number | null;
  bagOpen: boolean;
  ledgerOpen: boolean;
  picking: Model['picking'];
  animating: boolean;
  shownScore: number;
  scorePulse: boolean;
  glow: Model['glow'];
  flash: RelicId[];
  hot: string | null;
  pop: string | null;
  banner: string | null;
  lit: number[];
  dragEndedAt: number;
  shake: boolean;
  snap: ActionResult['snapshot'] | null;
  quip: string | null;
  strainOverride: Tier | null;
  actionCount: number;
  purchases: number;
  leaving: boolean;
  /** Mills and formations connected in a row: the Resonance chain. */
  chain: number;
  bestChain: number;
}

const COLOR_RANK = { red: 0, blue: 1, green: 2 };

const session: Session = {
  screen: 'title',
  game: null,
  muted: readFlag('ninefold-mute'),
  debug: new URLSearchParams(location.search).has('debug') || readFlag('ninefold-debug'),
  selectedHand: null,
  selectedPos: null,
  hover: null,
  bagOpen: false,
  ledgerOpen: false,
  picking: null,
  animating: false,
  shownScore: 0,
  scorePulse: false,
  glow: [],
  flash: [],
  hot: null,
  pop: null,
  banner: null,
  lit: [],
  dragEndedAt: 0,
  shake: false,
  snap: null,
  quip: null,
  strainOverride: readStrain(),
  actionCount: 0,
  purchases: 0,
  leaving: false,
  chain: 0,
  bestChain: 0,
};

installTextures();

const sound = createSounds(() => session.muted);
const view = createView(document.querySelector('#app') as HTMLElement, {
  newRun,
  howTo: () => { session.screen = 'howto'; paint(); },
  title: () => { session.screen = 'title'; paint(); },
  toggleMute() {
    session.muted = !session.muted;
    writeFlag('ninefold-mute', session.muted);
    if (!session.muted) unlockAudio();
    paint();
  },
  toggleDebug() {
    session.debug = !session.debug;
    writeFlag('ninefold-debug', session.debug);
    paint();
  },
  selectHand(index) {
    if (!playing() || swallowed()) return;
    session.selectedPos = null;
    session.selectedHand = session.selectedHand === index ? null : index;
    paint();
  },
  piece(pos) {
    if (!playing() || swallowed()) return;
    session.selectedHand = null;
    session.selectedPos = session.selectedPos === pos ? null : pos;
    paint();
  },
  seat(pos) {
    if (swallowed()) return;
    const game = session.game;
    if (!playing() || !game) return;
    if (session.selectedHand != null && placementTargets(game).includes(pos)) {
      void resolve(placeStone(game, session.selectedHand, pos));
      return;
    }
    if (session.selectedPos != null && moveTargets(game, session.selectedPos).includes(pos)) {
      void resolve(moveStone(game, session.selectedPos, pos));
      return;
    }
  },
  hover(pos) {
    if (session.animating) return;
    session.hover = pos;
    paint();
  },
  discard() {
    const game = session.game;
    if (!playing() || !game || session.selectedHand == null) return;
    const result = discardStone(game, session.selectedHand);
    if (result.ok) void resolve(result);
  },
  toggleBag() {
    if (session.animating || session.game?.phase !== 'playing') return;
    session.bagOpen = !session.bagOpen;
    session.ledgerOpen = false;
    paint();
  },
  closeBag() {
    session.bagOpen = false;
    paint();
  },
  toggleLedger() {
    if (session.animating || session.game?.phase !== 'playing') return;
    session.ledgerOpen = !session.ledgerOpen;
    session.bagOpen = false;
    paint();
  },
  closeLedger() {
    session.ledgerOpen = false;
    paint();
  },
  buyMastery(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.animating) return;
    const result = buyMastery(game, offer);
    if (!result.ok) return;
    session.game = result.state;
    sold('mastery', offer);
  },
  endRound() {
    const game = session.game;
    if (!game || session.animating) return;
    const next = endRound(game);
    if (next === game) return;
    session.ledgerOpen = false;
    session.shownScore = next.score;
    adopt(next);
  },
  buyStone(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.animating) return;
    const offerType = game.shop?.stones[offer]?.type;
    if (!offerType || !game.bag.some((stone) => !hasEnhancement(stone, offerType))) return;
    session.picking = { kind: 'stone', offer };
    paint();
  },
  chooseStone(id) {
    const game = session.game;
    if (!game || !session.picking || session.picking.kind !== 'stone') return;
    const offer = session.picking.offer;
    const result = buyStone(game, offer, id);
    if (!result.ok) return;
    session.game = result.state;
    session.picking = null;
    sold('stone', offer);
  },
  buyRelic(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop') return;
    const result = buyRelic(game, offer);
    if (!result.ok) return;
    session.game = result.state;
    sold('relic', offer);
  },
  cancelPick() {
    session.picking = null;
    paint();
  },
  buyEngraving(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || !game.shop) return;
    const item = game.shop.engravings[offer];
    if (!item || item.sold) return;
    session.picking = { kind: 'engraving', offer, pos: null };
    paint();
  },
  chooseEngraving(pos) {
    const game = session.game;
    const picking = session.picking;
    if (!game?.shop || picking?.kind !== 'engraving') return;
    const id = game.shop.engravings[picking.offer]?.id;
    if (!id || game.engravings[pos]?.includes(id)) return;
    session.picking = { kind: 'engraving', offer: picking.offer, pos };
    paint();
  },
  confirmEngraving() {
    const game = session.game;
    const picking = session.picking;
    if (!game || picking?.kind !== 'engraving' || picking.pos == null) return;
    const result = buyEngraving(game, picking.offer, picking.pos);
    if (!result.ok) return;
    session.game = result.state;
    session.picking = null;
    sold('engraving', picking.offer);
  },
  dragStart(token) {
    if (!playing()) return;
    const [kind, raw] = token.split(':');
    const index = Number(raw);
    if (!Number.isInteger(index)) return;
    session.selectedHand = kind === 'hand' ? index : null;
    session.selectedPos = kind === 'board' ? index : null;
    paint();
  },
  dragHover(pos) {
    if (session.hover === pos) return;
    session.hover = pos;
    paint();
  },
  canDrop(pos) {
    const game = session.game;
    if (!playing() || !game) return false;
    if (session.selectedHand != null) return placementTargets(game).includes(pos);
    if (session.selectedPos != null) return moveTargets(game, session.selectedPos).includes(pos);
    return false;
  },
  drop(pos) {
    const game = session.game;
    if (!playing() || !game) return;
    if (session.selectedHand != null && placementTargets(game).includes(pos)) {
      void resolve(placeStone(game, session.selectedHand, pos));
      return;
    }
    if (session.selectedPos != null && moveTargets(game, session.selectedPos).includes(pos)) {
      void resolve(moveStone(game, session.selectedPos, pos));
    }
  },
  dragEnd() {
    session.dragEndedAt = performance.now();
    if (!session.animating) {
      clearSelection();
      paint();
    }
  },
  leave() {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.leaving) return;
    session.leaving = true;
    session.picking = null;
    view.say(farewell(game.round + session.purchases), 1600);
    window.setTimeout(() => {
      session.leaving = false;
      if (session.game !== game) return;
      session.game = leaveShop(game);
      session.chain = 0;
      session.shownScore = 0;
      session.screen = 'play';
      paint();
    }, 520);
  },
  endless() {
    if (!session.game || session.game.phase !== 'victory') return;
    session.game = continueEndless(session.game);
    session.screen = 'play';
    session.shownScore = session.game.score;
    paint();
  },
  debugSeed(seed) { newRun(seed); },
  debugMoney(amount) {
    if (!session.game || session.animating) return;
    adopt(grantMoney(session.game, amount));
  },
  debugRelic(id) {
    if (!session.game || session.animating) return;
    adopt(grantRelic(session.game, id));
  },
  debugUpgrade(id, type: StoneType) {
    if (!session.game || session.animating) return;
    adopt(upgradeStone(session.game, id, type));
  },
  debugEngraving(id: EngravingId, pos: number) {
    if (!session.game || session.animating) return;
    adopt(grantEngraving(session.game, pos - 1, id));
  },
  debugTarget(target) {
    if (!session.game || session.animating) return;
    adopt(setTarget(session.game, target));
  },
  debugActions(actions) {
    if (!session.game || session.animating) return;
    adopt(setActions(session.game, actions));
  },
  debugRestart() {
    if (!session.game || session.animating) return;
    session.shownScore = 0;
    session.chain = 0;
    clearSelection();
    adopt(restartRound(session.game));
  },
  debugResonance() {
    void resonanceDemo();
  },
  debugHold() {
    if (!session.game || session.animating) return;
    adopt(setHoldRound(session.game, !session.game.holdRound));
  },
  debugStrain(tier) {
    session.strainOverride = tier;
    paint();
  },
});

window.addEventListener('keydown', (event) => {
  if (event.key !== '`' && event.code !== 'Backquote') return;
  event.preventDefault();
  session.debug = !session.debug;
  writeFlag('ninefold-debug', session.debug);
  paint();
});

window.addEventListener('pointerdown', () => unlockAudio());
if (session.debug) (window as unknown as { __ninefold?: unknown }).__ninefold = { sound };
paint();

function newRun(seed?: number) {
  unlockAudio();
  session.game = createRun(seed == null ? freshSeed() : seed >>> 0);
  session.chain = 0;
  session.bestChain = 0;
  session.screen = 'play';
  session.shownScore = 0;
  session.picking = null;
  session.bagOpen = false;
  session.ledgerOpen = false;
  clearSelection();
  clearFx();
  paint();
}

function adopt(next: GameState) {
  session.game = next;
  session.bagOpen = false;
  if (next.phase === 'victory') session.screen = 'victory';
  else if (next.phase === 'defeat') session.screen = 'defeat';
  else session.screen = 'play';
  if (!session.animating) session.shownScore = next.score;
  paint();
}

async function resolve(result: ActionResult) {
  if (!result.ok || !result.snapshot || !result.motion) return;
  session.game = result.state;
  session.animating = true;
  session.snap = result.snapshot;
  session.bagOpen = false;
  session.ledgerOpen = false;
  session.pop = result.motion.kind === 'place' ? result.motion.stoneId : null;
  session.actionCount += 1;
  clearSelection();
  const strain = strainOf(result.state, session.strainOverride);
  if (result.motion.kind === 'place') sound.place(strain.tier);
  else if (result.motion.kind === 'move') sound.move(strain.tier);
  else sound.discard();
  paint();
  await wait(result.motion.kind === 'move' ? 200 : 170);

  const hits = (result.score?.mills.length ?? 0) + (result.score?.achievements.length ?? 0);
  if (hits === 0 && session.chain > 0) breakChain();

  const score = result.score;
  if (score && score.mills.length > 0) {
    const target = result.state.target;
    const surge = surgeOf(score.points, target);
    const tier = strain.tier;
    sound.mill({ double: score.double || score.achievements.length > 0, tier, surge, count: score.mills.length, strings: true });
    if (tier >= 2) sound.rattle(Math.min(1, 0.3 + surge + tier * 0.1));
    view.notes(noteKind(tier, surge), Math.min(9, 1 + tier + Math.floor(surge * 4)));
    view.jolt(Math.min(1.3, tier * 0.18 + surge * 0.9 + (score.double ? 0.25 : 0)));
    if (surge >= 0.5 || (tier >= 3 && surge >= 0.25)) view.spin(Math.min(3, 1 + Math.floor(surge) + (tier >= 4 ? 1 : 0)));
    if (tier >= 3 && surge >= 0.2) view.popRivet();
    session.quip = quipFor(tier, (result.state.seed ^ (session.actionCount * 2654435761)) >>> 0, surge);
    session.flash = score.relics.filter((id) => id !== 'opening-move');
    let cursor = session.shownScore;
    const pace = tier >= 3 ? 0.85 : 1;
    for (const mill of score.mills) {
      await connect([mill.millId], mill.color, tier);
      session.banner = FORMATION_DEFS[mill.formation].shout;
      session.shake = mill.formation === 'double';
      session.glow = [{ id: mill.millId, color: mill.color }];
      session.lit = [...new Set(mill.hits.map((hit) => hit.position))];
      paint();
      for (const part of mill.parts) {
        session.hot = part.stoneId;
        const tone = part.notes.some((note) => note.startsWith('Royal')) ? 'royal' : part.color;
        view.floatAt(POSITIONS[part.position].x, POSITIONS[part.position].y, `+${part.amount}`, tone);
        paint();
        await wait(80 * pace);
      }
      session.hot = null;
      const center = millCenter(mill.millId);
      const detail = breakdownLabel(mill);
      if (detail) view.floatAt(center.x, center.y - 4, detail, 'detail');
      view.floatAt(center.x, center.y + (detail ? 7 : 0), String(mill.total), mill.total >= 120 ? 'surge' : 'gold');
      paint();
      cursor += mill.total;
      await animateScore(cursor);
      await wait((mill.total >= 120 ? 140 : 90) * pace);
    }
    for (const award of score.achievements) {
      const lines = award.id === 'perfect-ring' && award.ring != null ? [...RING_MILLS[award.ring]] : score.mills.map((mill) => mill.millId);
      await connect(lines, score.mills[0]?.color ?? 'red', tier);
      session.banner = award.id === 'spectrum' ? 'SPECTRUM' : 'PERFECT RING';
      session.shake = true;
      if (award.id === 'perfect-ring' && award.ring != null) {
        session.glow = RING_MILLS[award.ring].map((id) => ({ id, color: score.mills[0]?.color ?? 'red' }));
      }
      view.floatAt(50, 38, `${session.banner} +${award.points}`, 'surge');
      view.jolt(0.9);
      view.notes(noteKind(Math.max(3, tier) as Tier, 1), 6);
      sound.mill({ double: true, tier: Math.max(3, tier) as Tier, surge: 1, count: 2, strings: true });
      paint();
      cursor += award.points;
      await animateScore(cursor);
      await wait(award.id === 'perfect-ring' ? 320 : 240);
    }
    showGrowth(score);
    if (score.rubyGains.length > 0 || score.infusionGains.length > 0 || score.money.length > 0) {
      if (score.money.length > 0) sound.buy();
      paint();
      await wait(200);
    }
    if (score.openingMove) {
      session.flash = score.relics;
      view.floatAt(50, 44, 'Opening +30', 'gold');
      paint();
      cursor += score.openingMove;
      await animateScore(cursor);
    }
    if (score.double) {
      session.glow = score.mills.map((mill) => ({ id: mill.millId, color: mill.color }));
      paint();
      await wait(260);
    }
    if (session.quip) await wait(260 + tier * 60);
  }

  if (result.outcome === 'win') {
    sound.win(strain.tier);
    session.banner = 'Target reached';
    session.quip = null;
    session.shake = false;
    paint();
    await wait(700);
  } else if (result.outcome === 'lose') {
    sound.lose();
    session.banner = 'Out of actions';
    session.quip = 'The spring is spent.';
    paint();
    await wait(620);
  }

  session.animating = false;
  session.snap = null;
  clearFx();
  if (session.game?.phase === 'victory') session.screen = 'victory';
  else if (session.game?.phase === 'defeat') session.screen = 'defeat';
  else session.screen = 'play';
  session.shownScore = session.game?.score ?? 0;
  paint();
}

/** One more link in the Resonance chain: a string a step higher, and the screen answers. */
async function connect(lines: number[], color: Color, tier: Tier) {
  session.chain += 1;
  session.bestChain = Math.max(session.bestChain, session.chain);
  const chain = session.chain;
  const milestone = milestoneAt(chain);
  sound.pluck(chain, tier);
  if (milestone) sound.flourish(chain);
  view.resonate({ mills: lines, color, chain, milestone });
  paint();
  const pause = hitStop(chain);
  if (pause) await wait(pause);
}

/** An action that connects nothing lets the strings go slack. */
function breakChain() {
  const held = session.chain;
  session.chain = 0;
  if (held >= 2) {
    sound.slack(held);
    view.slack(held, slackLine(session.actionCount + held));
  }
  paint();
}

/** Debug: play a whole chain on random lines, then let it go. */
async function resonanceDemo() {
  const game = session.game;
  if (!game || game.phase !== 'playing' || session.animating) return;
  session.animating = true;
  session.chain = 0;
  paint();
  const tier = strainOf(game, session.strainOverride).tier;
  const colors: Color[] = ['red', 'blue', 'green'];
  for (let i = 0; i < 13; i++) {
    const line = (i * 7) % MILLS.length;
    session.glow = [{ id: line, color: colors[i % 3] }];
    await connect([line], colors[i % 3], tier);
    await wait(Math.max(260, 560 - i * 18));
  }
  session.glow = [];
  await wait(500);
  breakChain();
  await wait(900);
  session.animating = false;
  paint();
}

function noteKind(tier: Tier, surge: number): NoteKind {
  const level = tier + (surge >= 1 ? 1 : 0);
  if (level >= 4) return 'flourish';
  if (level === 3) return 'run';
  if (level === 2) return 'beamed';
  if (level === 1) return 'quaver';
  return 'crotchet';
}

function animateScore(target: number): Promise<void> {
  const from = session.shownScore;
  const start = performance.now();
  return new Promise((resolve) => {
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 280);
      const eased = 1 - (1 - t) ** 2;
      session.shownScore = Math.round(from + (target - from) * eased);
      session.scorePulse = false;
      paint();
      if (t < 1) requestAnimationFrame(step);
      else {
        session.scorePulse = true;
        paint();
        session.scorePulse = false;
        resolve();
      }
    };
    requestAnimationFrame(step);
  });
}

function paint() {
  view.paint(present());
}

/** A sale: he snatches the coins, the ware drops down to the instrument. */
function sold(kind: WareKind, offer: number) {
  session.purchases += 1;
  view.snatch(kind, offer);
  sound.buy();
  paint();
  window.setTimeout(() => view.say(thanks(session.purchases * 13 + (session.game?.round ?? 0)), 1900), 420);
}

function present(): Model {
  const game = session.game;
  const board = session.snap?.board ?? game?.board ?? [];
  const hand = session.snap?.hand ?? game?.hand ?? [];
  const phase = game?.phase ?? 'none';
  const playingNow = !!game && phase === 'playing' && !session.animating;
  const legal = legalTargets(game, playingNow);
  const preview = previewOf(game, playingNow, legal);
  const bag = sortStones(game?.bag ?? []);
  const strain = strainOf(game, session.strainOverride);
  return {
    screen: session.screen,
    muted: session.muted,
    debug: session.debug,
    seed: game?.seed ?? 0,
    round: game?.round ?? 1,
    shownScore: session.shownScore,
    target: game?.target ?? 60,
    actions: session.snap?.actions ?? game?.actions ?? 0,
    startActions: game ? startingActions(game) : 14,
    tier: strain.tier,
    level: strain.level,
    strainOverride: session.strainOverride,
    roundsKept: game ? Math.min(9, game.round - 1 + (game.phase === 'shop' || game.phase === 'victory' ? 1 : 0)) : 0,
    quip: session.quip,
    chain: session.chain,
    greeting: game?.phase === 'shop' ? greeting(strain.tier, game.round * 7 + game.seed) : null,
    money: session.snap?.money ?? game?.money ?? 0,
    relics: game?.relics ?? [],
    millUpgrade: game?.millUpgrade ?? 0,
    engravings: game?.engravings ?? emptyEngravings(),
    lit: session.lit,
    board,
    hand,
    bagCount: session.snap?.bagCount ?? game?.bag.length ?? 0,
    discardCount: session.snap?.discardCount ?? game?.discard.length ?? 0,
    onBoard: board.filter(Boolean).length,
    bag,
    selectedHand: session.selectedHand,
    selectedPos: session.selectedPos,
    legal,
    scoring: scoringTargets(game, playingNow, legal),
    preview: preview.mills,
    glow: session.glow,
    forecast: preview.forecast,
    ghost: preview.ghost,
    hotStone: session.hot,
    liftId: liftId(game),
    popId: session.pop,
    flash: session.flash,
    banner: session.banner,
    shake: session.shake,
    animating: session.animating,
    phase,
    bagOpen: session.bagOpen,
    ledgerOpen: session.ledgerOpen,
    mastery: game?.mastery ?? emptyFormationLevels(1),
    formationCounts: game?.formationCounts ?? emptyFormationLevels(0),
    holdRound: !!game?.holdRound,
    canEndRound: !!game && game.phase === 'playing' && game.holdRound && game.score >= game.target && !session.animating,
    shop: game?.shop ?? null,
    picking: session.picking,
    eligible: eligibleStones(game),
    lastReward: game?.lastReward ?? 0,
    roundScore: game?.score ?? 0,
    scorePulse: session.scorePulse,
    stats: game ? { ...statsOf(game), chain: session.bestChain } : null,
    stones: game ? sortStones([...game.bag, ...game.hand, ...game.discard, ...game.board.filter((stone): stone is Stone => !!stone)]) : [],
  };
}

function eligibleStones(game: GameState | null): Stone[] {
  if (!game?.shop || session.picking?.kind !== 'stone') return [];
  const type = game.shop.stones[session.picking.offer]?.type;
  if (!type) return [];
  return sortStones(game.bag.filter((stone) => !hasEnhancement(stone, type)));
}

function scoringTargets(game: GameState | null, playingNow: boolean, legal: number[]): number[] {
  if (!game || !playingNow) return [];
  if (session.selectedHand != null) {
    const index = session.selectedHand;
    return legal.filter((pos) => (previewPlace(game, index, pos)?.mills.length ?? 0) > 0);
  }
  if (session.selectedPos == null) return [];
  const from = session.selectedPos;
  return legal.filter((pos) => (previewMove(game, from, pos)?.mills.length ?? 0) > 0);
}

function legalTargets(game: GameState | null, playingNow: boolean): number[] {
  if (!game || !playingNow) return [];
  if (session.selectedHand != null) return placementTargets(game);
  if (session.selectedPos != null) return moveTargets(game, session.selectedPos);
  return [];
}

function previewOf(game: GameState | null, playingNow: boolean, legal: number[]) {
  const empty = { mills: [] as Model['preview'], forecast: null, ghost: null as Model['ghost'] };
  if (!game || !playingNow || session.hover == null || !legal.includes(session.hover)) return empty;
  const score = session.selectedHand != null
    ? previewPlace(game, session.selectedHand, session.hover)
    : session.selectedPos != null
      ? previewMove(game, session.selectedPos, session.hover)
      : null;
  const stone = session.selectedHand != null ? game.hand[session.selectedHand] : game.board[session.selectedPos ?? -1];
  const lines = score?.highlight.length ? score.highlight : score?.mills ?? [];
  return {
    mills: lines.map((mill) => ({ id: mill.millId, color: mill.color })),
    forecast: score && score.points > 0 ? { pos: session.hover, points: score.points, label: forecastLabel(score) } : null,
    ghost: stone ? { pos: session.hover, stone } : null,
  };
}

function forecastLabel(score: ActionScore): string {
  const names = [...new Set(score.mills.map((mill) => FORMATION_DEFS[mill.formation].name))];
  for (const award of score.achievements) names.push(award.id === 'spectrum' ? 'Spectrum' : 'Perfect Ring');
  return names.join('\n');
}

function liftId(game: GameState | null): string | null {
  if (!game || session.selectedPos == null || session.animating) return null;
  return game.board[session.selectedPos]?.id ?? null;
}

function statsOf(game: GameState): Omit<NonNullable<Model['stats']>, 'chain'> {
  return {
    round: game.round,
    endless: game.endless,
    runScore: game.runScore,
    highest: game.highestAction,
    mills: game.totalMills,
    doubles: game.totalDoubles,
    relics: game.relicsAcquired,
    money: game.money,
    seed: game.seed,
    victory: game.phase === 'victory',
  };
}

function sortStones(stones: Stone[]): Stone[] {
  return stones.slice().sort((a, b) => (
    COLOR_RANK[a.color] - COLOR_RANK[b.color]
    || a.type.localeCompare(b.type)
    || a.id.localeCompare(b.id)
  ));
}

function playing(): boolean {
  return !!session.game && session.game.phase === 'playing' && !session.animating && session.screen === 'play';
}

function clearSelection() {
  session.selectedHand = null;
  session.selectedPos = null;
  session.hover = null;
}

function clearFx() {
  session.glow = [];
  session.flash = [];
  session.hot = null;
  session.pop = null;
  session.banner = null;
  session.lit = [];
  session.shake = false;
  session.scorePulse = false;
  session.quip = null;
}

function breakdownLabel(mill: MillBreakdown): string {
  const flats = mill.flats
    .filter((flat) => flat.label !== 'Movement')
    .map((flat) => `${flat.label} ${flat.amount < 0 ? '−' : '+'}${Math.abs(flat.amount)}`);
  const multipliers = mill.multipliers.map((mult) => `${mult.label} ×${mult.factor}`);
  return [...flats, ...multipliers].join('\n');
}

function showGrowth(score: ActionScore) {
  const board = session.snap?.board ?? [];
  for (const gain of score.rubyGains) {
    const pos = board.findIndex((stone) => stone?.id === gain.stoneId);
    const point = pos >= 0 ? POSITIONS[pos] : { x: 50, y: 50 };
    view.floatAt(point.x, Math.max(8, point.y - 8), `Ruby +${gain.amount}`, 'ruby');
  }
  for (const gain of score.infusionGains) {
    const pos = board.findIndex((stone) => stone?.id === gain.stoneId);
    const point = pos >= 0 ? POSITIONS[pos] : { x: 50, y: 50 };
    view.floatAt(point.x, point.y + 7, `Infusion +${gain.amount}`, 'ruby');
  }
  for (const gain of score.money) {
    if (gain.source !== 'Gilded' || gain.position == null) continue;
    const point = POSITIONS[gain.position];
    view.floatAt(point.x, point.y + 8, `Gilded +$${gain.amount}`, 'purse');
  }
  const purse = score.money.reduce((sum, gain) => sum + gain.amount, 0);
  if (purse > 0) view.floatAt(50, 14, `+$${purse}`, 'purse');
}

function swallowed(): boolean {
  return performance.now() - session.dragEndedAt < 350;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function freshSeed(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0];
}

function readStrain(): Tier | null {
  const raw = new URLSearchParams(location.search).get('strain');
  if (raw == null || raw === '') return null;
  const tier = Number(raw);
  return Number.isInteger(tier) && tier >= 0 && tier <= 4 ? (tier as Tier) : null;
}

function readFlag(key: string): boolean {
  try { return localStorage.getItem(key) === '1'; }
  catch { return false; }
}

function writeFlag(key: string, on: boolean) {
  try { localStorage.setItem(key, on ? '1' : '0'); }
  catch { /* private mode */ }
}
