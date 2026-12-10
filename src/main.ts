import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/bodoni-moda/700.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/600.css';
import { installTextures } from './art';
import { createSounds, setEffectsVolume, unlockAudio } from './audio';
import { applyMotion, loadSettings, motionStill, saveSettings, type Settings } from './settings';
import { createMusic } from './music';
import { boardOf, emptyEngravings, millCenter, type BoardGeometry } from './game/board';
import { FORMATION_DEFS, emptyFormationLevels, hasEnhancement } from './game/defs';
import { INSTRUMENT_IDS, emptyInstrument } from './game/instruments';
import { intrinsicOf, rarityOf } from './game/intrinsic';
import { simultaneousName, simultaneousShout } from './game/scoring';
import {
  allStones,
  buyEngraving,
  buyMastery,
  buyRelic,
  buyService,
  buyStock,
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
import type { ActionResult, ActionScore, BoardId, EngravingId, GameState, InstrumentId, MillBreakdown, MillColor, RelicId, Stone, StoneType } from './game/types';
import { quipFor, startingActions, strainOf, surgeOf, type Tier } from './strain';
import { arrivalOccasion, createVoice, departureOccasion, gazeFor, type Visit } from './shopkeeper';
import { hitStop, milestoneAt, slackLine } from './crescendo';
import { createView, revealOrder, type Model, type WareKind } from './view';

interface Session {
  screen: Model['screen'];
  game: GameState | null;
  muted: boolean;
  settings: Settings;
  /** Tempo: shorter pauses between scoring beats. */
  fast: boolean;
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
  /** Mills, resonance and formations connected in a row: the Crescendo. */
  chain: number;
  bestChain: number;
  /** The bag pours out its fifteen stones at the start of a run. */
  reveal: { id: number; settled: boolean } | null;
  /** What the cabinet has chosen for the next run. */
  choice: { board: BoardId; instrument: InstrumentId };
  pendingSeed?: number;
  /** The instrument just did something. */
  awake: boolean;
  /** The Shopkeeper's line on arrival, chosen once per visit. */
  greeting: string | null;
  visitKey: string;
  /** When he last spoke, so he never talks over himself or crowds the player. */
  lastSpoke: number;
  /** Peculiar remarks this visit; he wanders off at most twice. */
  peculiar: number;
  /** Legendary stones he has already exclaimed over this Attempt. */
  remarked: Set<string>;
  /** When he last remarked on a ware the practitioner was looking at. */
  lastExamined: number;
  /** When he last answered a price the purse could not meet. */
  lastShort: number;
  /** A point engraved this visit: it catches the light when the table comes back into view. */
  freshMark: number | null;
  /** The burin is mid-cut; a second press waits for it. */
  cutting: boolean;
  /** Whether a music track was found for any instrument. */
  musicSupplied: boolean;
}

const COLOR_RANK = { red: 0, blue: 1, green: 2, prismatic: 3 };

const session: Session = {
  screen: 'title',
  game: null,
  muted: readFlag('ninefold-mute'),
  settings: loadSettings(),
  fast: readFlag('ninefold-fast'),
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
  reveal: null,
  choice: { board: 'classic', instrument: 'astrolabe' },
  awake: false,
  greeting: null,
  visitKey: '',
  lastSpoke: 0,
  peculiar: 0,
  remarked: new Set(),
  lastExamined: 0,
  lastShort: 0,
  freshMark: null,
  cutting: false,
  musicSupplied: false,
};

/** The Shopkeeper's voice. Cosmetic: it draws on Math.random, never on the game's seed. */
const voice = createVoice();

installTextures();

const sound = createSounds(() => session.muted);
const music = createMusic(() => session.muted);
// The practitioner's settings apply before anything is drawn or heard.
applyMotion(session.settings.still);
setEffectsVolume(session.settings.effects);
music.volume(session.settings.music);
// Find out, once and quietly, whether any music has been supplied with this copy.
window.setTimeout(() => {
  void music.probe(INSTRUMENT_IDS).then((found) => {
    session.musicSupplied = found;
    if (found && session.screen === 'settings') paint();
  });
}, 1200);
const view = createView(document.querySelector('#app') as HTMLElement, {
  newRun,
  chooseBoard(id) { session.choice = { ...session.choice, board: id }; paint(); },
  chooseInstrument(id) { session.choice = { ...session.choice, instrument: id }; paint(); },
  beginRun() { startRun(); },
  codex: () => { session.screen = 'codex'; sound.page(); paint(); window.scrollTo(0, 0); },
  settings: () => { session.screen = 'settings'; paint(); window.scrollTo(0, 0); },
  beginStudies() {
    writeFlag('ninefold-opened', true);
    session.screen = 'select';
    paint();
    window.scrollTo(0, 0);
  },
  setLevel(kind, level) {
    session.settings = { ...session.settings, [kind]: level };
    saveSettings(session.settings);
    if (kind === 'music') music.volume(level);
    else {
      setEffectsVolume(level);
      unlockAudio();
      sound.clack(Math.round(level * 10));
    }
  },
  toggleStill() {
    session.settings = { ...session.settings, still: !session.settings.still };
    saveSettings(session.settings);
    applyMotion(session.settings.still);
    paint();
  },
  title: () => { music.stop(); session.screen = 'title'; paint(); window.scrollTo(0, 0); },
  toggleMute() {
    session.muted = !session.muted;
    writeFlag('ninefold-mute', session.muted);
    if (!session.muted) unlockAudio();
    music.sync();
    paint();
  },
  togglePace() {
    session.fast = !session.fast;
    writeFlag('ninefold-fast', session.fast);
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
    // The pointer crosses many edges inside one seat; only a new seat changes anything.
    if (session.animating || session.hover === pos) return;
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
    if (session.ledgerOpen) sound.page();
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
  buyStock(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.animating) return;
    const result = buyStock(game, offer);
    if (!result.ok) return;
    session.game = result.state;
    sold('stock', offer);
  },
  buyRelic(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop') return;
    const result = buyRelic(game, offer);
    if (!result.ok) return;
    session.game = result.state;
    sold('relic', offer);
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
    session.game = result.state;
    session.picking = null;
    sold('service', 0);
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
    if (!game || picking?.kind !== 'engraving' || picking.pos == null || session.cutting) return;
    const pos = picking.pos;
    const offer = picking.offer;
    if (!buyEngraving(game, offer, pos).ok) return;
    // The cut itself: the burin bites, sparks fly, then the tray is put away.
    session.cutting = true;
    sound.engrave();
    view.engraveCut(pos);
    window.setTimeout(() => {
      session.cutting = false;
      if (session.game !== game) return;
      const result = buyEngraving(game, offer, pos);
      if (!result.ok) return;
      session.game = result.state;
      session.picking = null;
      session.freshMark = pos;
      sold('engraving', offer);
    }, motionStill() ? 0 : 640);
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
  examine() {
    // Now and then, not every time a ware is looked at.
    const now = performance.now();
    if (session.game?.phase !== 'shop' || now - session.lastExamined < 9000 || !quiet(4200) || Math.random() > 0.35) return;
    session.lastExamined = now;
    speak(voice.line('examine'), 2000);
  },
  declined(reason) {
    // Only for a price the purse cannot meet: nothing else has happened that he could comment on.
    const now = performance.now();
    if (session.game?.phase !== 'shop' || !reason.startsWith('short') || now - session.lastShort < 2600) return;
    session.lastShort = now;
    speak(voice.line('short'), 2200, true);
  },
  cue(kind) {
    if (kind === 'arrive') sound.bell();
    else if (kind === 'measure') sound.ratchet();
    else sound.page();
  },
  beyond() {
    if (session.game?.phase !== 'victory') return;
    session.screen = 'beyond';
    sound.page();
    paint();
    window.scrollTo(0, 0);
  },
  idle() {
    // He drifts off at most twice a visit, and only if the room has been quiet for a while.
    if (session.game?.phase !== 'shop' || session.leaving || session.peculiar >= 2 || !quiet(12000) || Math.random() > 0.45) return;
    session.peculiar += 1;
    const line = voice.line('peculiar');
    speak(line, 3200, true);
    view.gaze(gazeFor(line), 3000);
  },
  leave() {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.leaving) return;
    session.leaving = true;
    session.picking = null;
    speak(voice.line(departureOccasion(visitOf(game))), 1600, true);
    window.setTimeout(() => {
      session.leaving = false;
      // The fresh engraving shines once, as the table comes back into view; then it is just a mark.
      window.setTimeout(() => { session.freshMark = null; }, 4000);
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
  debugCrescendo() {
    void crescendoDemo();
  },
  debugHold() {
    if (!session.game || session.animating) return;
    adopt(setHoldRound(session.game, !session.game.holdRound));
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
  // Escape leaves a manuscript page, then closes whatever is open over the table or the counter.
  if (event.key === 'Escape' && (session.screen === 'codex' || session.screen === 'settings' || session.screen === 'intro')) {
    session.screen = 'title';
    paint();
    window.scrollTo(0, 0);
    return;
  }
  if (event.key === 'Escape' && !session.reveal) {
    if (session.bagOpen) session.bagOpen = false;
    else if (session.ledgerOpen) session.ledgerOpen = false;
    else if (session.picking && !session.cutting) session.picking = null;
    else return;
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
if (session.debug) (window as unknown as { __ninefold?: unknown }).__ninefold = { sound };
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
  sound.cloth(true);
  paint();
}

/** A new Attempt opens with preparation: a board and an instrument first, and the opening pages the first time. */
function newRun(seed?: number) {
  music.stop();
  clearRevealTimers();
  session.pendingSeed = seed;
  session.choice = { board: 'classic', instrument: 'astrolabe' };
  session.game = null;
  session.screen = readFlag('ninefold-opened') ? 'select' : 'intro';
  if (session.screen === 'intro') sound.page();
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
  music.start(session.choice.instrument);
  session.remarked = new Set();
  session.visitKey = '';
  session.greeting = null;
  session.chain = 0;
  session.bestChain = 0;
  session.screen = 'play';
  session.shownScore = 0;
  session.picking = null;
  session.bagOpen = false;
  session.ledgerOpen = false;
  session.reveal = { id: ++revealSerial, settled: false };
  clearSelection();
  clearFx();
  paint();
  sound.cloth();
  if (motionStill()) {
    settleReveal();
    return;
  }
  const emerging = revealOrder(allStones(session.game));
  const start = 520;
  const step = 90;
  emerging.forEach((stone, i) => {
    revealTimers.push(window.setTimeout(() => sound.reveal(stone.rarity ?? 'common', i), start + i * step));
  });
  revealTimers.push(window.setTimeout(() => settleReveal(), start + Math.max(0, emerging.length - 1) * step + 780));
}

function geometry(): BoardGeometry {
  return boardOf(session.game?.boardId ?? session.choice.board);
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

  const hits = (result.score?.mills.length ?? 0) + (result.score?.achievements.length ?? 0) + (result.score?.resonance.length ?? 0);
  if (hits === 0 && session.chain > 0) breakChain();

  const score = result.score;
  const board = geometry();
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
    session.awake = score.instrument.bonus > 0
      || score.instrument.note.length > 0
      || score.mills.some((mill) => mill.flats.some((flat) => flat.label === 'Astrolabe' || flat.label === 'Balance' || flat.label === 'Reckoner'));
    let cursor = session.shownScore;
    const brisk = tier >= 3 ? 0.85 : 1;
    for (const mill of score.mills) {
      await connect([mill.millId], mill.color, tier);
      session.banner = mill.formation === 'double' ? simultaneousShout(score.mills.length) : FORMATION_DEFS[mill.formation].shout;
      session.shake = mill.formation === 'double';
      session.glow = [{ id: mill.millId, color: mill.color }];
      session.lit = [...new Set(mill.hits.map((hit) => hit.position))];
      paint();
      for (const part of mill.parts) {
        session.hot = part.stoneId;
        const tone = part.notes.some((note) => note.startsWith('Royal')) ? 'royal' : part.color;
        const point = board.points[part.position];
        const mark = part.notes.find((note) => note.includes('×') || note.startsWith('Mirrors') || note === 'Ember again' || note === 'Retrigger');
        view.floatAt(point.x, point.y, mark ? `${mark} +${part.amount}` : `+${part.amount}`, tone);
        paint();
        await pace(80 * brisk);
      }
      session.hot = null;
      const center = millCenter(mill.millId, board);
      const detail = breakdownLabel(mill);
      if (detail) view.floatAt(center.x, center.y - 4, detail, 'detail');
      view.floatAt(center.x, center.y + (detail ? 7 : 0), String(mill.total), mill.total >= 120 ? 'surge' : 'gold');
      paint();
      cursor += mill.total;
      await animateScore(cursor);
      await pace((mill.total >= 120 ? 140 : 90) * brisk);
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
      view.jolt(0.5);
      sound.pulse(score.instrument.mills.length, false);
      paint();
      cursor += score.instrument.bonus;
      await animateScore(cursor);
      await pace(160);
    }
    const resonance = [...score.resonance].sort((a, b) => a.distance - b.distance || a.millId - b.millId);
    for (const award of resonance) {
      const rising = award.retention > 100;
      await connect(award.path, award.color, tier);
      session.banner = 'RESONANCE';
      session.shake = rising;
      session.glow = award.path.map((id) => ({ id, color: award.color }));
      session.lit = [award.position];
      session.flash = score.relics.filter((id) => id === 'perpetuity' || id === 'amplifier' || id === 'aftershock' || id === 'ouroboric-echo');
      const center = millCenter(award.millId, board);
      view.floatAt(center.x, center.y, `+${award.points}`, rising ? 'rising' : 'resonance');
      paint();
      cursor += award.points;
      await animateScore(cursor);
      await pace(rising ? 170 : 120);
    }
    if (score.aftershock > 0 && resonance.length > 0) {
      const farthest = resonance.reduce((best, award) => (
        award.distance > best.distance || (award.distance === best.distance && award.millId < best.millId) ? award : best
      ));
      session.banner = 'AFTERSHOCK';
      const center = millCenter(farthest.millId, board);
      view.floatAt(center.x, center.y + 8, `Aftershock +${score.aftershock}`, 'rising');
      view.jolt(0.8);
      sound.pulse(resonance.length, true);
      paint();
      cursor += score.aftershock;
      await animateScore(cursor);
      await pace(150);
    }
    for (const award of score.achievements) {
      const lines = award.id === 'perfect-ring' && award.ring != null && board.rings[award.ring] ? [...board.rings[award.ring]] : score.mills.map((mill) => mill.millId);
      await connect(lines, score.mills[0]?.color ?? 'red', tier);
      session.banner = award.id === 'spectrum' ? 'SPECTRUM' : 'PERFECT RING';
      session.shake = true;
      if (award.id === 'perfect-ring' && award.ring != null && board.rings[award.ring]) {
        session.glow = board.rings[award.ring].map((id) => ({ id, color: score.mills[0]?.color ?? 'red' }));
      }
      view.floatAt(50, 38, `${session.banner} +${award.points}`, 'surge');
      view.jolt(0.9);
      view.notes(noteKind(Math.max(3, tier) as Tier, 1), 6);
      sound.mill({ double: true, tier: Math.max(3, tier) as Tier, surge: 1, count: 2, strings: true });
      paint();
      cursor += award.points;
      await animateScore(cursor);
      await pace(award.id === 'perfect-ring' ? 320 : 240);
    }
    showGrowth(score);
    if (score.removed.length > 0) {
      const before = session.snap?.board ?? [];
      for (const id of score.removed) {
        const pos = before.findIndex((stone) => stone?.id === id);
        if (pos < 0) continue;
        const point = board.points[pos];
        view.floatAt(point.x, point.y + 9, 'Spent', 'detail');
      }
      paint();
    }
    if (score.rubyGains.length > 0 || score.infusionGains.length > 0 || score.money.length > 0) {
      if (score.money.length > 0) sound.buy();
      paint();
      await pace(200);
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
      await pace(260);
    }
    if (session.quip) await pace(260 + tier * 60);
  }

  if (result.refunded) {
    session.awake = true;
    session.banner = 'Action returned';
    view.floatAt(50, 30, 'The Automaton returns an action', 'detail');
    paint();
    await pace(200);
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
    session.quip = null;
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

/** One more link in the Crescendo: a string a step higher, and the screen answers. */
async function connect(lines: number[], color: MillColor, tier: Tier) {
  session.chain += 1;
  session.bestChain = Math.max(session.bestChain, session.chain);
  const chain = session.chain;
  const milestone = milestoneAt(chain);
  sound.pluck(chain, tier);
  if (milestone) sound.flourish(chain);
  view.crescendo({ mills: lines, color, chain, milestone });
  paint();
  const pause = hitStop(chain);
  if (pause) await pace(pause);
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
async function crescendoDemo() {
  const game = session.game;
  if (!game || game.phase !== 'playing' || session.animating) return;
  session.animating = true;
  session.chain = 0;
  paint();
  const tier = strainOf(game, session.strainOverride).tier;
  const colors: MillColor[] = ['red', 'blue', 'green'];
  for (let i = 0; i < 13; i++) {
    const line = (i * 7) % geometry().mills.length;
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
      if (t < 1) {
        view.roll(session.shownScore);
        requestAnimationFrame(step);
      } else {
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
  const game = session.game;
  const stone = kind === 'stock' ? game?.shop?.stock?.[offer]?.stone : null;
  if (stone && (stone.rarity ?? rarityOf(intrinsicOf(stone))) === 'legendary') {
    session.remarked.add(stone.id);
    window.setTimeout(() => speak(voice.line('legendary'), 2600, true), 420);
  } else if (Math.random() < 0.5) {
    // Not every purchase needs a word: browsing should stay quiet.
    window.setTimeout(() => speak(voice.line('bought'), 1900), 420);
  }
}

/** What has really happened since the Shopkeeper last saw the practitioner. */
function visitOf(game: GameState): Visit {
  const stones = allStones(game);
  return {
    measure: game.round,
    beyond: game.endless || game.round > 9,
    scored: game.score,
    target: game.target,
    met: readFlag('ninefold-met'),
    newLegendary: stones.some((stone) => (stone.rarity ?? rarityOf(intrinsicOf(stone))) === 'legendary' && !session.remarked.has(stone.id)),
  };
}

/** His greeting for this visit, chosen once when the Workshop opens. */
function arrive(game: GameState): string {
  const key = `${game.seed}:${game.round}:${game.endless}`;
  if (session.visitKey === key && session.greeting) return session.greeting;
  const visit = visitOf(game);
  session.visitKey = key;
  session.peculiar = 0;
  session.greeting = voice.line(arrivalOccasion(visit));
  session.lastSpoke = performance.now() + 1250;
  if (!visit.met) writeFlag('ninefold-met', true);
  for (const stone of allStones(game)) {
    if ((stone.rarity ?? rarityOf(intrinsicOf(stone))) === 'legendary') session.remarked.add(stone.id);
  }
  return session.greeting;
}

/** Has he been silent for at least this long? */
function quiet(ms: number): boolean {
  return performance.now() - session.lastSpoke >= ms;
}

/** Say a line unless he spoke a moment ago. An urgent line (a goodbye, a legendary stone) always gets through. */
function speak(line: string, hold = 2200, urgent = false) {
  const now = performance.now();
  if (!urgent && now - session.lastSpoke < 4200) return;
  session.lastSpoke = now;
  view.say(line, hold);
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
    settings: session.settings,
    musicSupplied: session.musicSupplied,
    debug: session.debug,
    seed: game?.seed ?? 0,
    round: game?.round ?? 1,
    beyond: !!game && (game.endless || game.round > 9),
    shownScore: session.shownScore,
    scoreExact: game?.scoreExact ?? String(session.shownScore),
    target: game?.target ?? 60,
    targetExact: game?.targetExact ?? String(game?.target ?? 60),
    actions: session.snap?.actions ?? game?.actions ?? 0,
    startActions: game ? startingActions(game) : 14,
    tier: strain.tier,
    level: strain.level,
    strainOverride: session.strainOverride,
    roundsKept: game ? Math.min(9, game.round - 1 + (game.phase === 'shop' || game.phase === 'victory' ? 1 : 0)) : 0,
    freshMark: session.freshMark,
    fast: session.fast,
    quip: session.quip,
    chain: session.chain,
    greeting: game?.phase === 'shop' ? arrive(game) : null,
    money: session.snap?.money ?? game?.money ?? 0,
    freeService: !!game && game.relics.includes('the-bargain') && !game.memory.bargain,
    relics: game?.relics ?? [],
    millUpgrade: game?.millUpgrade ?? 0,
    engravings: game?.engravings ?? emptyEngravings(geometry()),
    lit: session.lit,
    board,
    hand,
    bagCount: session.snap?.bagCount ?? game?.bag.length ?? 0,
    discardCount: session.snap?.discardCount ?? game?.discard.length ?? 0,
    onBoard: board.filter(Boolean).length,
    bag,
    discard: sortStones(game?.discard ?? []),
    ashes: sortStones(game?.ashes ?? []),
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
    stones: game ? sortStones(allStones(game)) : [],
    reveal: session.screen === 'play' ? session.reveal : null,
    boardId: game?.boardId ?? session.choice.board,
    choice: session.choice,
    instrumentId: game?.instrumentId ?? session.choice.instrument,
    instrument: game?.instrument ?? emptyInstrument(),
    awake: session.awake,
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
  const resonance = score.resonance.reduce((sum, award) => sum + award.points, 0) + score.aftershock;
  if (resonance > 0) names.push(`Resonance +${resonance}`);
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
  session.quip = null;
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
  const points = geometry().points;
  for (const gain of score.rubyGains) {
    const pos = board.findIndex((stone) => stone?.id === gain.stoneId);
    const point = pos >= 0 ? points[pos] : { x: 50, y: 50 };
    view.floatAt(point.x, Math.max(8, point.y - 8), `${gain.label ?? 'Growth'} +${gain.amount}`, 'ruby');
  }
  for (const gain of score.infusionGains) {
    const pos = board.findIndex((stone) => stone?.id === gain.stoneId);
    const point = pos >= 0 ? points[pos] : { x: 50, y: 50 };
    view.floatAt(point.x, point.y + 7, `Infusion +${gain.amount}`, 'ruby');
  }
  for (const gain of score.money) {
    if ((gain.source !== 'Gilded' && gain.source !== 'Gold') || gain.position == null) continue;
    const point = points[gain.position];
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

/** A scoring beat. Tempo shortens every beat to two fifths. */
function pace(ms: number): Promise<void> {
  return wait(session.fast ? Math.max(16, Math.round(ms * 0.4)) : ms);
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
