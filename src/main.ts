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
import { createMusic } from './music';
import { revealOrder, type WareKind } from './view';
import { hitStop, milestoneAt, slackLine } from './resonance';
import { farewell, greeting, thanks } from './trader';
import { startingActions, strainOf, surgeOf, type Tier } from './strain';
import { boardOf, emptyEngravings, millCenter } from './game/board';
import { FORMATION_DEFS, emptyFormationLevels, hasEnhancement } from './game/defs';
import { emptyInstrument } from './game/instruments';
import { simultaneousName, simultaneousShout } from './game/scoring';
import {
  buyEngraving,
  buyMastery,
  buyRelic,
  buyService,
  buyStone,
  buyStock,
  continueEndless,
  allStones,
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
import type { ActionResult, ActionScore, BoardId, Color, EngravingId, GameState, InstrumentId, MillBreakdown, MillColor, RelicId, Stone, StoneType } from './game/types';
import { createView, type Model, type Pace } from './view';

interface Session {
  screen: Model['screen'];
  game: GameState | null;
  muted: boolean;
  pace: Pace;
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
  reveal: { id: number; settled: boolean } | null;
  choice: { board: BoardId; instrument: InstrumentId };
  pendingSeed?: number;
  awake: boolean;
  chain: number;
  bestChain: number;
  strainOverride: Tier | null;
}

const COLOR_RANK = { red: 0, blue: 1, green: 2, prismatic: 3 };

const session: Session = {
  screen: 'title',
  game: null,
  muted: readFlag('ninefold-mute'),
  pace: readPace(),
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
  reveal: null,
  choice: { board: 'classic', instrument: 'astrolabe' },
  awake: false,
  chain: 0,
  bestChain: 0,
  strainOverride: null,
};

const sound = createSounds(() => session.muted);
const music = createMusic(() => session.muted);
const view = createView(document.querySelector('#app') as HTMLElement, {
  newRun,
  chooseBoard(id) { session.choice = { ...session.choice, board: id }; paint(); },
  chooseInstrument(id) { session.choice = { ...session.choice, instrument: id }; paint(); },
  beginRun() { startRun(); },
  howTo: () => { session.screen = 'howto'; paint(); },
  title: () => { music.stop(); session.screen = 'title'; paint(); },
  toggleMute() {
    session.muted = !session.muted;
    writeFlag('ninefold-mute', session.muted);
    if (!session.muted) unlockAudio();
    music.sync();
    paint();
  },
  togglePace() {
    session.pace = session.pace === 'tempo' ? 'fast' : session.pace === 'fast' ? 'skip' : 'tempo';
    writePace(session.pace);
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
    sold('mastery', offer);
    session.game = result.state;
    sound.buy();
    paint();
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
    const result = buyStone(game, session.picking.offer, id);
    if (!result.ok) return;
    sold('stone', session.picking.offer);
    session.game = result.state;
    session.picking = null;
    sound.buy();
    paint();
  },
  buyStock(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.animating) return;
    const result = buyStock(game, offer);
    if (!result.ok) return;
    sold('stock', offer);
    session.game = result.state;
    sound.buy();
    paint();
  },
  buyRelic(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop') return;
    const result = buyRelic(game, offer);
    if (!result.ok) return;
    sold('relic', offer);
    session.game = result.state;
    sound.buy();
    paint();
  },
  cancelPick() {
    session.picking = null;
    paint();
  },
  buyService() {
    const game = session.game;
    if (!game || game.phase !== 'shop' || !game.shop?.service || game.shop.service.sold) return;
    session.picking = { kind: 'service', stoneId: null, color: null };
    paint();
  },
  chooseServiceStone(id) {
    const picking = session.picking;
    if (picking?.kind !== 'service') return;
    session.picking = { kind: 'service', stoneId: id, color: picking.color };
    paint();
  },
  chooseServiceColor(color) {
    const picking = session.picking;
    if (picking?.kind !== 'service') return;
    session.picking = { kind: 'service', stoneId: picking.stoneId, color };
    paint();
  },
  confirmService() {
    const game = session.game;
    const picking = session.picking;
    if (!game || picking?.kind !== 'service') return;
    const result = buyService(game, picking.stoneId, picking.color);
    if (!result.ok) return;
    sold('service', 0);
    session.game = result.state;
    session.picking = null;
    sound.buy();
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
    sold('engraving', picking.offer);
    session.game = result.state;
    session.picking = null;
    sound.buy();
    paint();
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
    if (!session.game || session.game.phase !== 'shop') return;
    view.say(farewell(session.game.seed + session.game.round));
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
    clearSelection();
    adopt(restartRound(session.game));
  },
  debugHold() {
    if (!session.game || session.animating) return;
    adopt(setHoldRound(session.game, !session.game.holdRound));
  },
  debugResonance() {
    void resonanceDemo();
  },
  debugStrain(tier) {
    session.strainOverride = tier;
    paint();
  },
  advanceReveal() {
    advanceReveal();
  },
});

window.addEventListener('keydown', (event) => {
  if (event.key === '`' || event.code === 'Backquote') {
    event.preventDefault();
    session.debug = !session.debug;
    writeFlag('ninefold-debug', session.debug);
    paint();
    return;
  }
  if (!session.reveal) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest?.('input, textarea, select')) return;
  event.preventDefault();
  advanceReveal();
});

window.addEventListener('pointerdown', () => unlockAudio());
installTextures();
paint();

let revealSerial = 0;
const revealTimers: number[] = [];

function clearRevealTimers(): void {
  while (revealTimers.length) window.clearTimeout(revealTimers.pop());
}

function settleReveal(): void {
  if (!session.reveal || session.reveal.settled) return;
  clearRevealTimers();
  session.reveal = { ...session.reveal, settled: true };
  paint();
}

function advanceReveal(): void {
  if (!session.reveal) return;
  if (!session.reveal.settled) {
    settleReveal();
    return;
  }
  clearRevealTimers();
  session.reveal = null;
  paint();
}

function newRun(seed?: number) {
  music.stop();
  clearRevealTimers();
  session.chain = 0;
  session.bestChain = 0;
  session.pendingSeed = seed;
  session.choice = { board: 'classic', instrument: 'astrolabe' };
  session.game = null;
  session.screen = 'select';
  session.reveal = null;
  session.picking = null;
  session.bagOpen = false;
  session.ledgerOpen = false;
  clearSelection();
  clearFx();
  paint();
}

function startRun() {
  unlockAudio();
  clearRevealTimers();
  const seed = session.pendingSeed == null ? freshSeed() : session.pendingSeed >>> 0;
  session.game = createRun(seed, session.choice);
  session.chain = 0;
  music.start(session.choice.instrument);
  session.screen = 'play';
  session.shownScore = 0;
  session.picking = null;
  session.bagOpen = false;
  session.ledgerOpen = false;
  session.reveal = { id: ++revealSerial, settled: false };
  clearSelection();
  clearFx();
  paint();
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    settleReveal();
    return;
  }
  const count = allStones(session.game).length;
  const start = 480;
  const step = 90;
  const emerging = revealOrder(allStones(session.game));
  emerging.forEach((stone, i) => {
    revealTimers.push(window.setTimeout(() => sound.reveal(stone.rarity ?? 'common', i), start + i * step));
  });
  revealTimers.push(window.setTimeout(() => settleReveal(), start + Math.max(0, count - 1) * step + 760));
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
  clearSelection();
  if (result.motion.kind === 'place') sound.place();
  else if (result.motion.kind === 'move') sound.move();
  else sound.discard();
  paint();
  await wait(result.motion.kind === 'move' ? 200 : 170);

  const score = result.score;
  const scored = !!score && score.points > 0;
  if (!scored) {
    if (session.chain > 0) breakChain();
  } else if (score && score.mills.length === 0 && score.achievements.length === 0) {
    await connect([], 'red');
  }
  if (score && score.mills.length > 0) {
    const strain = strainOf(session.game, session.strainOverride);
    sound.mill({
      double: score.double || score.achievements.length > 0,
      tier: strain.tier,
      surge: surgeOf(score.points, session.game?.target ?? 60),
      count: score.mills.length,
      strings: true,
    });
    session.flash = score.relics.filter((id) => id !== 'opening-move');
    let cursor = session.shownScore;
    for (const mill of score.mills) {
      await connect([mill.millId], mill.color);
      session.awake = score.instrument.bonus > 0
      || score.instrument.note.length > 0
      || score.mills.some((mill) => mill.flats.some((flat) => flat.label === 'Astrolabe' || flat.label === 'Balance' || flat.label === 'Reckoner'));
    session.banner = mill.formation === 'double' ? simultaneousShout(score.mills.length) : FORMATION_DEFS[mill.formation].shout;
      session.shake = mill.formation === 'double';
      session.glow = [{ id: mill.millId, color: mill.color }];
      session.lit = [...new Set(mill.hits.map((hit) => hit.position))];
      paint();
      const crowded = session.pace !== 'tempo' && mill.parts.length > 6;
      const shownParts = crowded
        ? mill.parts.filter((part) => !part.notes.includes('Retrigger') && !part.notes.includes('Echo')).slice(0, 3)
        : mill.parts;
      for (const part of shownParts) {
        session.hot = part.stoneId;
        const again = part.notes.includes('Retrigger') || part.notes.includes('Echo') || part.notes.includes('Ember again');
        const tone = again ? 'retrigger' : part.notes.some((note) => note.startsWith('Royal')) ? 'royal' : part.color;
        const point = boardOf(session.game?.boardId ?? 'classic').points[part.position];
        const mark = part.notes.find((note) => note.includes('×') || note.startsWith('Mirrors') || note === 'Ember again' || note === 'Retrigger' || note === 'Echo');
        if (again) sound.retrigger();
        view.floatAt(point.x, point.y, mark ? `${mark} +${part.amount}` : `+${part.amount}`, tone);
        paint();
        await pace(70);
      }
      if (crowded && mill.parts.length > shownParts.length) {
        const center = millCenter(mill.millId, boardOf(session.game?.boardId ?? 'classic'));
        view.floatAt(center.x, center.y - 8, `+${mill.parts.length - shownParts.length} more`, 'retrigger');
        sound.retrigger();
        paint();
      }
      session.hot = null;
      const center = millCenter(mill.millId, boardOf(session.game?.boardId ?? 'classic'));
      const detail = breakdownLabel(mill);
      if (detail) view.floatAt(center.x, center.y - 4, detail, 'detail');
      view.floatAt(center.x, center.y + (detail ? 7 : 0), String(mill.total), mill.total >= 120 ? 'surge' : 'gold');
      paint();
      cursor += mill.total;
      await animateScore(cursor);
      await pace(mill.total >= 120 ? 120 : 70);
    }
    if (score.instrument.bonus > 0) {
      session.banner = score.instrument.label.toUpperCase();
      session.awake = true;
      session.glow = score.instrument.mills.map((id) => ({
        id,
        color: score.mills.find((mill) => mill.millId === id)?.color
          ?? score.highlight.find((mill) => mill.millId === id)?.color
          ?? 'red',
      }));
      view.floatAt(50, 30, `${score.instrument.label} +${score.instrument.bonus}`, 'surge');
      sound.pulse(score.instrument.mills.length, false);
      paint();
      cursor += score.instrument.bonus;
      await animateScore(cursor);
      await pace(150);
    }
    const resonance = [...score.resonance].sort((a, b) => a.distance - b.distance || a.millId - b.millId);
    for (const [step, award] of resonance.entries()) {
      const rising = award.retention > 100;
      session.banner = 'RESONANCE';
      session.shake = rising;
      session.glow = award.path.map((id) => ({ id, color: award.color }));
      session.lit = [award.position];
      session.flash = score.relics.filter((id) => id === 'perpetuity' || id === 'amplifier' || id === 'aftershock' || id === 'ouroboric-echo');
      const center = millCenter(award.millId, boardOf(session.game?.boardId ?? 'classic'));
      const road = award.road ? ` · road +${award.road}` : '';
      view.floatAt(center.x, center.y, `+${award.points + award.road}${road}`, rising ? 'rising' : 'resonance');
      sound.pulse(step, rising);
      paint();
      cursor += award.points + award.road;
      await animateScore(cursor);
      await pace(rising ? 160 : 110);
    }
    if (score.aftershock > 0) {
      const farthest = resonance.reduce((best, award) => (
        award.distance > best.distance || (award.distance === best.distance && award.millId < best.millId) ? award : best
      ));
      session.banner = 'AFTERSHOCK';
      const center = millCenter(farthest.millId, boardOf(session.game?.boardId ?? 'classic'));
      view.floatAt(center.x, center.y + 8, `Aftershock +${score.aftershock}`, 'rising');
      sound.pulse(resonance.length, true);
      paint();
      cursor += score.aftershock;
      await animateScore(cursor);
      await pace(140);
    }
    for (const award of score.achievements) {
      session.banner = award.id === 'spectrum' ? 'SPECTRUM' : 'PERFECT RING';
      session.shake = true;
      if (award.id === 'perfect-ring' && award.ring != null) {
        session.glow = boardOf(session.game?.boardId ?? 'classic').rings[award.ring].map((id) => ({ id, color: score.mills[0]?.color ?? 'red' }));
      }
      view.floatAt(50, 38, `${session.banner} +${award.points}`, 'surge');
      sound.mill({
        double: true,
        tier: strainOf(session.game, session.strainOverride).tier,
        surge: surgeOf(award.points, session.game?.target ?? 60),
        count: 1,
        strings: true,
      });
      await connect(award.id === 'perfect-ring' && award.ring != null ? boardOf(session.game?.boardId ?? 'classic').rings[award.ring] : [], millColor(score));
      paint();
      cursor += award.points;
      await animateScore(cursor);
      await pace(award.id === 'perfect-ring' ? 280 : 200);
    }
    showGrowth(score);
    if (score.removed.length > 0) {
      const board = session.snap?.board ?? [];
      for (const id of score.removed) {
        const pos = board.findIndex((stone) => stone?.id === id);
        if (pos < 0) continue;
        const point = boardOf(session.game?.boardId ?? 'classic').points[pos];
        view.floatAt(point.x, point.y + 9, 'Spent', 'detail');
      }
      paint();
    }
    if (score.rubyGains.length > 0 || score.infusionGains.length > 0 || score.money.length > 0) {
      paint();
      await pace(180);
    }
    for (const bonus of score.bonuses) {
      view.floatAt(50, 34, `${bonus.label} +${bonus.amount}`, 'gold');
      if (bonus.label === 'The Returning Note') sound.retrigger();
      paint();
      cursor += bonus.amount;
      await animateScore(cursor);
      await pace(session.pace === 'skip' ? 0 : 80);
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

  if (result.refunded) {
    session.awake = true;
    session.banner = 'Action returned';
    paint();
    await pace(160);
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
      const duration = session.pace === 'skip' ? 1 : session.pace === 'fast' ? 70 : 280;
      const t = Math.min(1, (now - start) / duration);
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

function currentTier(): Tier {
  return strainOf(session.game, session.strainOverride).tier;
}

/** One more link in the Resonance chain. The chain never changes a score. */
async function connect(lines: readonly number[], color: MillColor) {
  session.chain += 1;
  session.bestChain = Math.max(session.bestChain, session.chain);
  const chain = session.chain;
  const milestone = milestoneAt(chain);
  sound.pluck(chain, currentTier());
  if (milestone) sound.flourish(chain);
  view.resonate({ mills: lines, color, chain, milestone });
  const pause = hitStop(chain);
  if (pause > 0 && session.pace === 'tempo') await wait(pause);
}

function breakChain() {
  const held = session.chain;
  session.chain = 0;
  sound.slack(held);
  view.slack(held, slackLine(session.game?.seed ?? held));
}

function millColor(score: ActionScore): MillColor {
  return score.mills[0]?.color ?? 'red';
}

async function resonanceDemo() {
  if (session.animating) return;
  session.chain = 0;
  const geometry = boardOf(session.game?.boardId ?? 'classic');
  for (let i = 0; i < 8; i++) {
    const mill = geometry.mills[i % geometry.mills.length];
    await connect(mill ? [i % geometry.mills.length] : [], 'red');
    await wait(180);
  }
  breakChain();
}

function sold(kind: WareKind, offer: number) {
  view.snatch(kind, offer);
  view.say(thanks((session.game?.seed ?? 0) + offer + kind.length));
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
    pace: session.pace,
    debug: session.debug,
    seed: game?.seed ?? 0,
    round: game?.round ?? 1,
    shownScore: session.shownScore,
    scoreExact: game?.scoreExact ?? String(session.shownScore),
    target: game?.target ?? 60,
    targetExact: game?.targetExact ?? String(game?.target ?? 60),
    freeService: !!game && game.relics.includes('the-bargain') && !game.memory.bargain,
    actions: session.snap?.actions ?? game?.actions ?? 0,
    startActions: game ? startingActions(game) : 14,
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
    stats: game ? statsOf(game) : null,
    stones: game ? sortStones(allStones(game)) : [],
    reveal: session.screen === 'play' ? session.reveal : null,
    boardId: game?.boardId ?? session.choice.board,
    choice: session.choice,
    instrumentId: game?.instrumentId ?? session.choice.instrument,
    instrument: game?.instrument ?? emptyInstrument(),
    awake: session.awake,
    tier: strain.tier,
    level: strain.level,
    strainOverride: session.strainOverride,
    roundsKept: Math.max(0, (game?.round ?? 1) - 1),
    greeting: game ? greeting(strain.tier, game.seed + game.round) : null,
    chain: session.chain,
    quip: null,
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
  const names = [...new Set(score.mills.map((mill) => mill.formation === 'double' ? simultaneousName(score.mills.length) : FORMATION_DEFS[mill.formation].name))];
  for (const award of score.achievements) names.push(award.id === 'spectrum' ? 'Spectrum' : 'Perfect Ring');
  if (score.instrument.bonus > 0) names.push(`${score.instrument.label} +${score.instrument.bonus}`);
  if (score.instrument.note) names.push(score.instrument.note);
  const copies = new Set<string>();
  for (const mill of score.mills) {
    for (const part of mill.parts) {
      const copied = part.notes.find((note) => note.startsWith('Mirrors '));
      if (copied) copies.add(copied);
    }
  }
  for (const copied of copies) names.push(copied);
  if (score.removed.length > 0) names.push('Ember leaves the board');
  const resonance = score.resonance.reduce((sum, award) => sum + award.points + award.road, 0) + score.aftershock;
  for (const bonus of score.bonuses) names.push(`${bonus.label} +${bonus.amount}`);
  if (resonance > 0) names.push(`Resonance +${resonance}`);
  return names.join('\n');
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
    chain: session.bestChain,
  };
}

function sortStones(stones: Stone[]): Stone[] {
  return stones.slice().sort((a, b) => (
    COLOR_RANK[a.color] - COLOR_RANK[b.color]
    || (a.intrinsic ?? 'stone').localeCompare(b.intrinsic ?? 'stone')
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
  session.awake = false;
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
    const point = pos >= 0 ? boardOf(session.game?.boardId ?? 'classic').points[pos] : { x: 50, y: 50 };
    view.floatAt(point.x, Math.max(8, point.y - 8), `${gain.label ?? 'Growth'} +${gain.amount}`, 'ruby');
  }
  for (const gain of score.infusionGains) {
    const pos = board.findIndex((stone) => stone?.id === gain.stoneId);
    const point = pos >= 0 ? boardOf(session.game?.boardId ?? 'classic').points[pos] : { x: 50, y: 50 };
    view.floatAt(point.x, point.y + 7, `Infusion +${gain.amount}`, 'ruby');
  }
  for (const gain of score.money) {
    if ((gain.source !== 'Gilded' && gain.source !== 'Gold') || gain.position == null) continue;
    const point = boardOf(session.game?.boardId ?? 'classic').points[gain.position];
    view.floatAt(point.x, point.y + 8, `${gain.source} +$${gain.amount}`, 'purse');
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

function pace(ms: number): Promise<void> {
  if (session.pace === 'skip') return wait(0);
  if (session.pace === 'fast') return wait(Math.max(12, Math.round(ms * 0.28)));
  return wait(ms);
}

function readPace(): Pace {
  try {
    const saved = localStorage.getItem('ninefold-pace');
    if (saved === 'tempo' || saved === 'fast' || saved === 'skip') return saved;
    if (localStorage.getItem('ninefold-fast') === '1') return 'fast';
  } catch { /* private mode */ }
  return 'tempo';
}

function writePace(pace: Pace) {
  try { localStorage.setItem('ninefold-pace', pace); }
  catch { /* private mode */ }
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
