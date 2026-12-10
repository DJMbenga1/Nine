import { createSounds, unlockAudio } from './audio';
import { millCenter, POSITIONS } from './game/board';
import { MOVEMENT_BONUS } from './game/defs';
import {
  buyMill,
  buyRelic,
  buyStone,
  continueEndless,
  createRun,
  discardStone,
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
  setTarget,
  upgradeStone,
} from './game/game';
import type { ActionResult, ActionScore, GameState, MillBreakdown, RelicId, Stone, StoneType } from './game/types';
import { createView, type Model } from './view';

interface Session {
  screen: Model['screen'];
  game: GameState | null;
  muted: boolean;
  debug: boolean;
  selectedHand: number | null;
  selectedPos: number | null;
  hover: number | null;
  bagOpen: boolean;
  picking: Model['picking'];
  animating: boolean;
  shownScore: number;
  scorePulse: boolean;
  glow: Model['glow'];
  flash: RelicId[];
  hot: string | null;
  pop: string | null;
  banner: string | null;
  shake: boolean;
  snap: ActionResult['snapshot'] | null;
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
  picking: null,
  animating: false,
  shownScore: 0,
  scorePulse: false,
  glow: [],
  flash: [],
  hot: null,
  pop: null,
  banner: null,
  shake: false,
  snap: null,
};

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
    if (!playing()) return;
    session.selectedPos = null;
    session.selectedHand = session.selectedHand === index ? null : index;
    paint();
  },
  piece(pos) {
    if (!playing()) return;
    session.selectedHand = null;
    session.selectedPos = session.selectedPos === pos ? null : pos;
    paint();
  },
  seat(pos) {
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
    paint();
  },
  closeBag() {
    session.bagOpen = false;
    paint();
  },
  buyStone(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.animating) return;
    if (!game.bag.some((stone) => stone.type === 'ordinary')) return;
    session.picking = { kind: 'stone', offer };
    paint();
  },
  chooseStone(id) {
    const game = session.game;
    if (!game || !session.picking || session.picking.kind !== 'stone') return;
    const result = buyStone(game, session.picking.offer, id);
    if (!result.ok) return;
    session.game = result.state;
    session.picking = null;
    sound.buy();
    paint();
  },
  buyRelic(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop') return;
    const result = buyRelic(game, offer);
    if (!result.ok) return;
    session.game = result.state;
    sound.buy();
    paint();
  },
  cancelPick() {
    session.picking = null;
    paint();
  },
  buyMill() {
    const game = session.game;
    if (!game) return;
    const result = buyMill(game);
    if (!result.ok) return;
    session.game = result.state;
    sound.buy();
    paint();
  },
  leave() {
    if (!session.game || session.game.phase !== 'shop') return;
    session.game = leaveShop(session.game);
    session.shownScore = 0;
    session.picking = null;
    session.screen = 'play';
    paint();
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
    clearSelection();
    adopt(restartRound(session.game));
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
paint();

function newRun(seed?: number) {
  unlockAudio();
  session.game = createRun(seed == null ? freshSeed() : seed >>> 0);
  session.screen = 'play';
  session.shownScore = 0;
  session.picking = null;
  session.bagOpen = false;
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
  session.pop = result.motion.kind === 'place' ? result.motion.stoneId : null;
  clearSelection();
  if (result.motion.kind === 'place') sound.place();
  else if (result.motion.kind === 'move') sound.move();
  else sound.discard();
  paint();
  await wait(result.motion.kind === 'move' ? 200 : 170);

  const score = result.score;
  if (score && score.mills.length > 0) {
    sound.mill(score.double);
    session.flash = score.relics.filter((id) => id !== 'opening-move');
    if (score.double) {
      session.shake = true;
      session.banner = 'Double mill';
    }
    let cursor = session.shownScore;
    for (const mill of score.mills) {
      session.glow = [{ id: mill.millId, color: mill.color }];
      paint();
      for (const part of mill.parts) {
        session.hot = part.stoneId;
        view.floatAt(POSITIONS[part.position].x, POSITIONS[part.position].y, `+${part.amount}`, part.color);
        paint();
        await wait(70);
      }
      session.hot = null;
      const center = millCenter(mill.millId);
      const movement = mill.flats.find((flat) => flat.label === 'Movement');
      if (movement) {
        view.floatAt(center.x, Math.max(8, center.y - 10), `Move +${movement.amount}`, 'move');
      }
      const detail = breakdownLabel(mill);
      if (detail) view.floatAt(center.x, center.y - 4, detail, 'detail');
      view.floatAt(center.x, center.y + (detail ? 7 : 0), String(mill.total), mill.total >= 120 ? 'surge' : 'gold');
      paint();
      cursor += mill.total;
      await animateScore(cursor);
      await wait(mill.total >= 120 ? 120 : 70);
    }
    showGrowth(score);
    if (score.rubyGains.length > 0 || score.money.length > 0) {
      paint();
      await wait(180);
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
      await wait(240);
    }
  }

  if (result.outcome === 'win') {
    sound.win();
    session.banner = 'Target reached';
    session.shake = false;
    paint();
    await wait(640);
  } else if (result.outcome === 'lose') {
    sound.lose();
    session.banner = 'Out of actions';
    paint();
    await wait(460);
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

function present(): Model {
  const game = session.game;
  const board = session.snap?.board ?? game?.board ?? [];
  const hand = session.snap?.hand ?? game?.hand ?? [];
  const phase = game?.phase ?? 'none';
  const playingNow = !!game && phase === 'playing' && !session.animating;
  const legal = legalTargets(game, playingNow);
  const preview = previewOf(game, playingNow, legal);
  const bag = sortStones(game?.bag ?? []);
  return {
    screen: session.screen,
    muted: session.muted,
    debug: session.debug,
    seed: game?.seed ?? 0,
    round: game?.round ?? 1,
    shownScore: session.shownScore,
    target: game?.target ?? 60,
    actions: session.snap?.actions ?? game?.actions ?? 0,
    money: session.snap?.money ?? game?.money ?? 0,
    relics: game?.relics ?? [],
    millUpgrade: game?.millUpgrade ?? 0,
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
    shop: game?.shop ?? null,
    picking: session.picking,
    lastReward: game?.lastReward ?? 0,
    roundScore: game?.score ?? 0,
    scorePulse: session.scorePulse,
    stats: game ? statsOf(game) : null,
    stones: game ? sortStones([...game.bag, ...game.hand, ...game.discard, ...game.board.filter((stone): stone is Stone => !!stone)]) : [],
    ordinary: bag.filter((stone) => stone.type === 'ordinary'),
  };
}

function scoringTargets(game: GameState | null, playingNow: boolean, legal: number[]): number[] {
  if (!game || !playingNow || session.selectedPos == null) return [];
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
  return {
    mills: score?.mills.map((mill) => ({ id: mill.millId, color: mill.color })) ?? [],
    forecast: score && score.points > 0
      ? {
          pos: session.hover,
          points: score.points,
          move: score.mills.some((mill) => mill.flats.some((flat) => flat.amount === MOVEMENT_BONUS && flat.label === 'Movement')),
        }
      : null,
    ghost: stone ? { pos: session.hover, stone } : null,
  };
}

function liftId(game: GameState | null): string | null {
  if (!game || session.selectedPos == null || session.animating) return null;
  return game.board[session.selectedPos]?.id ?? null;
}

function statsOf(game: GameState): NonNullable<Model['stats']> {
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
  session.shake = false;
  session.scorePulse = false;
}

function breakdownLabel(mill: MillBreakdown): string {
  const flats = mill.flats
    .filter((flat) => flat.label !== 'Movement')
    .map((flat) => `${flat.label} +${flat.amount}`);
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
  const purse = score.money.reduce((sum, gain) => sum + gain.amount, 0);
  if (purse > 0) view.floatAt(50, 14, `+$${purse}`, 'purse');
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function freshSeed(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0];
}

function readFlag(key: string): boolean {
  try { return localStorage.getItem(key) === '1'; }
  catch { return false; }
}

function writeFlag(key: string, on: boolean) {
  try { localStorage.setItem(key, on ? '1' : '0'); }
  catch { /* private mode */ }
}
