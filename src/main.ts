import './relief.css';
import { tableCommand, tableControls } from './tableKeys';
import './controls.css';
import { storage } from './storage';
import './keeper.css';
import './ledgerPage.css';
import { keptBook, saveBook, closeBook, inscribe, parting, greeting as keeperGreeting, encounter } from './keeperBook';
import { showBook, preparations } from './keeperPages';
import { lessonStep, studyFormation } from './game/lessonSteps';
import { firstLesson, lessonEffects, showLessonEffects, lessonHint, lessonOffers, giftDialog, acceptGift, workshopLesson, workshopStep } from './lesson';
import './lesson.css';
import { noteAction } from './bestActions';
import { noteStars, skyFinds } from './constellation';
import { FORMATION_IDS } from './game/defs';
import './compact.css';
import './stone-ui.css';
import { afterimageOf, figureOf as ashFigure, loanOf } from './game/ash';
import { noteBeyond, tenthFinds } from './tenthInk';
import { schoolFinds, tellSchool } from './lastSchool';
import { drawerTablet, showTablet } from './schoolView';
import { showSightOnRoot } from './tenthView';
import { bargainReady, returnRelic } from './game/game';
import { copies, pairedEngraving, repeatCut } from './game/defs';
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
import '@fontsource/grenze-gotisch/600.css';
import { offerSpool } from './spool';
import { chooseInvestment } from './malachite';
import { chooseOffering } from './pyre';
import { installTextures } from './art';
import { LOOK_NEW } from './look';
import { automatonFinds, watchAction } from './automaton';
import { memoKey } from './automatonView';
import { noteMeasure } from './measures';
import { practitionerFinds, strokesOf } from './practitioner';
import { cabinetIds, classicOnly, isLocked } from './found';
import { bellFinds, goDown } from './fourthBell';
import { noteGone, noteLeft, noteRack } from './lostThings';
import { ENGRAVED } from './edition';
import { installEngraving } from './art/engrave';
import { fetchPlates, whenPlatesArrive } from './art/plates/shelf';
import { fetchCodexArt } from './art/codex/shelf';
import { keepAhead, settleAhead } from './art/ahead';
import { settingsKey } from './art/engraved/plates/settings';
import { fetchRelicArt } from './art/sigils';
import { relicBookFailed } from './art/relics/shelf';
import { createSounds, liveVoices, setEffectsMuted, setEffectsVolume, unlockAudio, type Feel, type ServiceSound } from './audio';
import { TEMPOS, applyMotion, loadSettings, motionStill, saveSettings, type Settings, type Tempo } from './settings';
import { descentEnding } from './game/depths';
import { deeperControls, previewGame, showTrial } from './deeper';
import { TERMS as PROPOSITIONS } from './game/propositions';
import { playPrelude, wantsPrelude } from './prelude';
import { createMusic, type MusicScene } from './music';
import { boardOf, emptyEngravings, millCenter, wildAtPoint, type BoardGeometry } from './game/board';
import { AUSPICE_DEFS, BALANCE_PRESETS, BOARD_FORMATIONS, BREAKTHROUGHS, RELIC_DEFS, FORMATION_DEFS, STONE_DEFS, STUDY_LEVELS, actionsForRound, breakthroughFactor, emptyFormationLevels, enhancementsOf, exactFormationBonus, formationLevels, hasEnhancement, isDirectFormation, targetForRound, useBalance } from './game/defs';
import { INSTRUMENT_DEFS, emptyInstrument, inkAhead } from './game/instruments';
import { INTRINSIC_DEFS, intrinsicOf, rarityOf } from './game/intrinsic';
import { actionFormationName, EQUILIBRIUM_FACTOR } from './game/scoring';
import {
  targetReached,
  allStones,
  buyEngraving,
  buyMastery,
  buyRelic,
  buyService,
  buyStock,
  buyStone,
  challengeFor,
  chooseCrucible,
  chooseNature,
  natureTargets,
  pendingNature,
  activeInstrument,
  boardNow,
  chooseRing,
  circlePlacement,
  closedNow,
  continueEndless,
  createRun,
  debugLayout,
  discardStone, discardPockets, pointNeedle, drawChalk, chalkTargets,
  temporaryWilds,
  editMeasure,
  endRound,
  forceChallenge,
  grantEngraving,
  grantMoney,
  grantRelic,
  leaveShop,
  measureOf,
  moveStone,
  moveBlock,
  moveEntryBlock,
  moveTargets,
  moveRefusals,
  placeStone,
  placeBlock,
  placementTargets,
  compassPlacement, squarePlacement, placeVirtue, virtueTargets,
  previewMove,
  previewPlace,
  previewVanishing,
  restartRound,
  holdLamp,
  lamplit,
  reserveWare,
  restockShop,
  setActions,
  setChallenges,
  setCombinedFrom,
  setHoldRound,
  setSchedule,
  setTarget,
  upgradeStone,
  arrangeBag,
  buyAction,
  engraveCopy,
  exchangeStone,
  exchangeTargets,
  holdsMeasure,
  invertWorld,
  openPages,
  playGeometry,
  previewExchange,
  previewInvert,
  previewProcession,
  previewWheel,
  turnWheel,
  wheelTurns,
  processionMove,
  processionSteps,
  relocateEngraving,
  chooseCopy, copySources, reverseStones, reversalSteps, springStone, chalcedonyStone,
  retortStone,
  retortTargets,
  sacrificeStone,
  standingLineColors,
  transmuteStone,
  declineWhirlpool, pullStone,
  reflectionsOn,
  wormholeOf, wormholeSeats,
  unlockAffliction,
  chooseLiving,
  activeRelics,
  type ForecastStep,
  answeringRelics,
  openingReserved,
  type RunOptions,
} from './game/game';
import { denTray, keyFromArg, virtueChoice, relicTray, thirtyMarks, type RelicMode, type TraySource } from './relictray';
import type { NoteKind } from './art/notes';
import type { ActionResult, ActionScore, AfflictionKind, BoardId, EngravingId, FormationId, GameState, InstrumentId, MeasureChallenge, MeasureRecord, MillColor, RelicId, SealKind, Stone, StoneType } from './game/types';
import { ORDINARY_COLORS, alternationColor, winningColor } from './game/color';
import { AFFLICTION_DEFS, POINT_MARKS, SEAL_DEFS, recordSlides, cracksBy, drawSchedule, omensAt, overcomeCount, sealsOpenedBy, suppressionFor, tierAt } from './game/challenge';
import { OMEN_DEFS } from './game/omens';
import { NO_CHALLENGE, tableMeasure, type ChallengeModel, type OmenSocket } from './omenview';
import { rosettaDoubles, ruleContext } from './omens';
import { showProgressNote, startingActions, strainOf, type Tier } from './strain';
import { STAGED, millTiming, crossingOf, joltOf, notesOf, paceOf, quicken, ratio, readAction, readOf, remember, rollOf, rolled, shownTier, surgeTier, tempoScale, verdictOf, type Level } from './intensity';
import { arrivalOccasion, createVoice, departureOccasion, gazeFor, type Visit } from './shopkeeper';
import { THEME_INFO, WORKSHOP_THEMES, askedTheme, loadEarned, noteRooms, roomsIn, themeShown, type WorkshopTheme } from './themes';
import { type Chain, NO_CHAIN, heldLine, hitStop, linkGap, milestoneAt, resonanceTiming, slackLine, stepChain } from './crescendo';
import { formatPoints, toBig } from './game/points';
import { practiceFrom, practiceNeeded, progressOf, studyBonuses } from './game/mastery';
import { awardLinks, inspectionLinks, relicForecast, type RelicLink } from './reliclinks';
import { STONE_SCORE, geodeReward, bareLabel, cascadeOf, stoneSteps, winReceipt, flatsGist, forecastMultipliers, forecastReturningNote, gather, lengthOf, paysPoints, pointsOf, practiceToward, reckon, recordsReckoning, type Beat, type CascadeStep, type MasteryBeat, type Reckoned } from './reckoning';
import { curatorOffer, discardSlip, painterResult, relicMarks, type CuratorOffer } from './discardview';
import { choosesEdition, createView, revealOrder, sitWithHim, type DebugChallenge, type Model, type RelicLines, type Tally, type WareKind } from './view';
import { canStartEngraving, inventoryReport, type InventoryReport } from './game/workshop';
import './degree.css';
import './unlock.css';
import './finale.css';
import { ladderOn, loadLadder, markSeen, giveFind, loadProfile, noteDeeds, noteFinds, opened, oweRooms, retryProfile, roomKey, syncLadder } from './profile';
import { finaleFor, ladderFinale, stillUnseen, type Finale } from './finale';
import { forget } from './copies';
import { concessionDue, hasLamp, sitDown, tellFirstGame, tellLamp, withHis } from './firstGame';
import { bestMark, loadDegrees, keepNinth, saveDegrees, syncDegrees } from './degrees';
import { validDegree } from './game/degrees';
import { AttemptSlot, grantFound, loadAttempt, resumable } from './attempt';
import { bareMill, endingsFor, nextSlip, noteOmens, noteProgress, noteSecrets, oweLeaf, owedLeaves } from './secrets';
import { showLeaves } from './secretView';
import { FINDS_PER_ATTEMPT, deedsIn } from './game/unlocks';
import { allSettled, copyFinds } from './copyists';
import { earnedIds, tellMystery, tellSteam } from './achievements';
import { desktop, isRelease, switches } from './desktop';
import { profileRecovery } from './profileRecovery';
import { askReplace, showRecovery } from './saveDialog';
import { watchPads } from './pad';
import './pad.css';
import './largeText.css';
import { createPlaylog, notePurchase, observe, playlogText, wareLabel } from './playlog';
import { drawnRarity, purchaseWork, slides } from './cues';

// A playtest chooses its balance preset in the address, e.g. ?balance=original. Without one, the default plays.
const trial = (import.meta as ImportMeta & {env:{DEV:boolean}}).env.DEV && new URLSearchParams(switches()).get('showcase');
const balanceChoice = new URLSearchParams(switches()).get('balance');
if (balanceChoice && !useBalance(balanceChoice)) {
  console.warn(`Unknown balance preset "${balanceChoice}". Choose one of: ${Object.keys(BALANCE_PRESETS).join(', ')}.`);
}
let checkpoint: GameState | null = null;
let slot = new AttemptSlot();
let warnedSave = false;
let guidedFocus: HTMLElement | null = null;

function replaceAttempt(message: string, proceed: () => void) {
  const next = new AttemptSlot();
  const saved = next.open();
  const claim = () => {
    if (saved?.playlog.newRooms) oweRooms(ladder, saved.playlog.newRooms);
    slot = next;
    warnedSave = false;
    proceed();
  };
  if (!next.hasCheckpoint()) return claim();
  askReplace(saved ? message : 'This saved Attempt cannot be read by this version of Ninefold. Replace it anyway?', () => {
    // Another tab may have saved while the question was open.
    if (next.changed()) return replaceAttempt(message, proceed);
    claim();
  });
}
// Playback animates links one by one. A mid-animation save needs the settled chain.
let pendingChain: Chain | null = null;
/** Notes on each Measure, copied from the closing record of a playtest (one chosen with ?balance=, or with debugging on). */
/** The old game was sat down to on the Cold Floor, so that is where it is left for. */
let gameBelow = false;
let playlog = createPlaylog();
let bookSaved = true;
let recordedEnding = false;
let playlogCopied: 'ready' | 'copied' | 'failed' = 'ready';
/** Which closing record the notes were copied on: going Beyond the Ninth leads on to another. */
let playlogRecord = 0;

interface Session {
  screen: Model['screen'];
  game: GameState | null;
  muted: boolean;
  settings: Settings;
  /** The practitioner asked the table to get on with the action being played out. */
  hurry: boolean;
  /** A long sequence is playing: say, quietly, that it can be hurried. */
  hurryHint: boolean;
  /** The last action that scored, read back line by line on the reckoning sheet. */
  reckoning: Reckoned | null;
  /** Last Rites can discard a whole Measure, so keep the previous best until it is banked. */
  bestReckoning: Reckoned | null;
  bestBeforeMeasure: Reckoned | null;
  sheetOpen: boolean;
  caseOpen: boolean;
  /** The menu raised with Escape over the table. */
  menu: Model['menu'];
  debug: boolean;
  selectedHand: number | null;
  selectedPos: number | null;
  hover: number | null;
  bagOpen: boolean;
  ledgerOpen: boolean;
  /** The Curator's tray, open for one discard. Nothing is drawn until a stone is chosen. */
  curating: CuratorOffer | null;
  picking: Model['picking'];
  /** He has taken the case away to fill it again. */
  restocking: boolean;
  animating: boolean;
  /** The figure on the odometer, exact: it counts up beat by beat and ends on the score. */
  shownScore: string;
  scorePulse: boolean;
  glow: Model['glow'];
  links?: RelicLink[];
  flash: RelicId[];
  hot: string | null;
  pop: string | null;
  flight?: Model['flight'];
  banner: string | null;
  /** Under the banner: the formation's mastery, its bonus and its breakthrough, as the line scored. */
  bannerNote: string | null;
  celebrating: boolean;
  receipt?: Model['receipt'];
  /** The Ledger's key glows until then: the action just played taught something. */
  ledgerGlowUntil: number;
  lit: number[];
  shake: boolean;
  snap: ActionResult['snapshot'] | null;
  /** How The Firmament's rings stood before the stone just set, until its ring turns. */
  turnHold: readonly number[] | null;
  investmentMoney?: number;
  quip: string | null;
  /** A color rule's refusal, shown beside the point a stone was offered to. */
  entryNote: { pos: number; text: string; until: number } | null;
  strainOverride: Tier | null;
  actionCount: number;
  purchases: number;
  leaving: boolean;
  /** Mills, resonance and formations connected in a row: the Crescendo. */
  chain: number;
  /** The Crescendo is held through one action that scored nothing (src/crescendo.ts, `stepChain`). */
  chainHeld: boolean;
  bestChain: number;
  /** Shares of the target taken by recent scoring actions, for the intensity reading's sense of the usual. */
  recentShares: number[];
  /** The tier the apparatus briefly answers at after an exceptional action (src/intensity.ts). */
  surge: Tier;
  /** Relics behind a large share of the action just played: they stand up from the rack. */
  flashMajor: RelicId[];
  /** When an exceptional forecast last sparkled, so hovering about does not keep chiming. */
  sparkledAt: number;
  /** Played briefly, the last link of the action, not yet plucked: it sounds once the links are all counted. */
  owedPluck: { chain: number; tier: Tier } | null;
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
  /** His remarks this visit on things of his the practitioner has handled. */
  fiddles: number;
  /** When he last answered a price the purse could not meet. */
  lastShort: number;
  /** A point engraved this visit: it catches the light when the table comes back into view. */
  freshMark: number | null;
  /** The burin is mid-cut; a second press waits for it. */
  cutting: boolean;
  /** Whether a music track was found for any instrument. */
  musicSupplied: boolean;
  /** The Omen Measure whose page has been set aside, as seed:round. */
  omenRead: string;
  /** The Measure open on the inspection sheet. */
  inspect: number | null;
  /** Measures prepared for inspection, so the sheet does not draw them afresh on every paint. */
  inspected: Map<string, MeasureChallenge>;
  /** Debug: the last schedule simulation. */
  simulated: string;
  /**
   * The record of the Measure just kept, over its board. A review from the Workshop or closing
   * record has no opening delay and takes the practitioner back to the same page.
   */
  record: { folded: boolean; review: boolean; waiting: boolean } | null;
  /** His line for coming back up from the record, said once the Workshop is in view again. */
  backLine: string | null;
  /** What the board waits for after a relic key was pressed: a stone to take back, a lead, a mark to lift. */
  relicMode: RelicMode | null;
  /** The Wandering Sigil: the engraving chosen to move, before its new point is chosen. */
  sigilFrom: { pos: number; id: EngravingId } | null;
  /** The Wandering Sigil's map is open in the Workshop. */
  sigilOpen: boolean;
}

const COLOR_RANK = { red: 0, blue: 1, green: 2, prismatic: 3 };

const session: Session = {
  screen: 'title',
  game: null,
  muted: readFlag('ninefold-mute'),
  settings: loadSettings(),
  hurry: false,
  hurryHint: false,
  reckoning: null,
  bestReckoning: null,
  bestBeforeMeasure: null,
  sheetOpen: false,
  caseOpen: false,
  menu: null,
  debug: new URLSearchParams(switches()).has('debug') || (!isRelease() && readFlag('ninefold-debug')),
  selectedHand: null,
  selectedPos: null,
  hover: null,
  bagOpen: false,
  ledgerOpen: false,
  curating: null,
  picking: null,
  restocking: false,
  animating: false,
  shownScore: '0',
  scorePulse: false,
  glow: [],
  flash: [],
  hot: null,
  pop: null,
  banner: null,
  bannerNote: null,
  celebrating: false,
  ledgerGlowUntil: 0,
  lit: [],
  shake: false,
  snap: null,
  turnHold: null,
  quip: null,
  entryNote: null,
  strainOverride: readStrain(),
  actionCount: 0,
  purchases: 0,
  leaving: false,
  chain: 0,
  chainHeld: false,
  bestChain: 0,
  recentShares: [],
  surge: 0,
  flashMajor: [],
  sparkledAt: 0,
  owedPluck: null,
  reveal: null,
  choice: { board: 'classic', instrument: 'astrolabe' },
  awake: false,
  greeting: null,
  visitKey: '',
  lastSpoke: 0,
  peculiar: 0,
  remarked: new Set(),
  lastExamined: 0,
  fiddles: 0,
  lastShort: 0,
  freshMark: null,
  cutting: false,
  musicSupplied: false,
  omenRead: '',
  inspect: null,
  inspected: new Map(),
  simulated: '',
  record: null,
  backLine: null,
  relicMode: null,
  sigilFrom: null,
  sigilOpen: false,
};

const recovery = profileRecovery();
/** Every room of the Workshop earned in this browser, and one asked for in the address to look at. */
const earnedRooms = loadEarned();
const degreeBook = loadDegrees(earnedRooms.has('seance') || earnedRooms.has('grimoire'));
const ladder = loadLadder(ladderOn(switches()), keptBook());
let selectedDegree = degreeBook.unlocked;
let finale: Finale | undefined;
let newDegree: number | undefined;
let unsavedDegree = false;
const askedRoom = askedTheme(switches());

/** The Shopkeeper's voice. Cosmetic: it draws on Math.random, never on the game's seed. */
const voice = createVoice();

installTextures();
// The table's look (src/look.ts): the new one unless `?look=old` asked for the earlier.
if (LOOK_NEW) document.documentElement.classList.add('look-new');
showSightOnRoot();
// The engraved edition (src/edition.ts) prints every surface, rule and drawing as an engraving.
if (ENGRAVED) installEngraving();

// A skip resolves the remaining beats in a burst. Let existing notes ring out without starting more.
const sound = createSounds(() => session.muted || session.hurry);
const music = createMusic(() => session.muted, Math.random,
  () => themeShown(session.settings.workshop, earnedRooms, askedRoom));
// The practitioner's settings apply before anything is drawn or heard.
applyMotion(session.settings.still);
document.documentElement.classList.toggle('large-text', session.settings.largeText);
setEffectsVolume(session.settings.effects);
setEffectsMuted(session.muted);
music.volume(session.settings.music);
/** A touch of the page: the sounds may begin, and the music with them. */
function rouse() {
  unlockAudio();
  music.sync();
}
/** The opening film is showing: it has its own sound, and the music waits for it. */
let preludeShowing = false;
// A first deal is always shown, even if the player visits Settings before starting.
let returning = readFlag('ninefold-opened');
// Find out, once and quietly, whether the music is in this copy.
window.setTimeout(() => {
  void music.probe().then((found) => {
    session.musicSupplied = found;
    // The leaves Settings is printed on for the other answer will never be wanted.
    for (const edition of [true, false]) settleAhead(`plate:${settingsKey(!found, edition)}`);
    settleAhead(`plate:pause-settings:${!found}`);
    if (found && session.screen === 'settings') paint();
  });
}, 1200);
const app = document.querySelector<HTMLElement>('#app')!;
const controls = tableControls(app, () => {
  clearSelection();
  sound.lower();
  paint();
}, pos => {
  if (session.hover === pos || !playing()) return;
  session.hover = pos;
  paint();
});
const view = createView(app, {
  newRun,
  advanceFinale,
  prizeCue(cue, index, degree) {
    if (cue === 'open') sound.prize(index, degree);
    else if (cue === 'land') sound.lower();
    else sound.page();
  },
  continueAttempt() {
    slot = new AttemptSlot();
    warnedSave = false;
    const saved = slot.open();
    if (!saved) return toStudy();
    endAttempt();
    const { game, playlog: log, chain, chainHeld, bestChain, actionCount, purchases } = saved;
    game.pendingNatures ??= [];
    // The stair may have been found since this Attempt was set aside.
    grantFound(saved, { bell: bellFinds().open, lamp: hasLamp() });
    Object.assign(session, { game, chain, chainHeld, bestChain, actionCount, purchases });
    session.reckoning = saved.lastAction ?? null;
    session.bestReckoning = saved.bestActions?.find(record => record.total === game.highestExact) ?? null;
    session.bestBeforeMeasure = saved.bestActions?.find(record => record.total === game.bestExactAtRoundStart) ?? null;
    session.choice = { board: game.boardId, instrument: game.instrumentId };
    returning = true;
    session.screen = 'play';
    session.shownScore = game.scoreExact;
    session.remarked = new Set();
    session.visitKey = '';
    session.greeting = null;
    session.relicMode = null;
    playlog = log;
    playlog.attempt ??= `${Date.now().toString(36)}-${game.seed.toString(36)}`;
    if (log.newRooms) oweRooms(ladder, log.newRooms);
    delete log.newRooms;
    playlogCopied = 'ready';
    if (game.lesson?.effects || (game.wager && !game.wager.outcome)) openRecord();
    paint();
    window.scrollTo(0, 0);
  },
  saveAndQuit() {
    if (trial) { location.search='?showcase=all';return; }
    if (!session.game || session.animating || !resumable(session.game)) return;
    const game = session.game;
    const save = () => {
      if (storeRun(game)) toStudy();
      else window.alert('Could not save this Attempt. Check your storage and try again.');
    };
    if (slot.changed()) replaceAttempt('Another tab changed the save. Replace it with this Attempt?', save);
    else save();
  },
  chooseDegree(n) {
    if (session.screen !== 'select' || !validDegree(n) || n > degreeBook.unlocked) return;
    selectedDegree = n;
    sound.page();
    paint();
  },
  chooseBoard(id) {
    if (isLocked(opened(ladder)?.boards, id)) return;
    if (session.choice.board !== id) sound.board(cabinetIds().boards.indexOf(id));
    session.choice = { ...session.choice, board: id };
    paint();
  },
  chooseInstrument(id) {
    if (isLocked(opened(ladder)?.devices, id)) return;
    if (session.choice.instrument !== id) sound.device(cabinetIds().devices.indexOf(id));
    session.choice = { ...session.choice, instrument: id };
    paint();
  },
  keeperBook() {
    const game = session.game;
    const done = game && (session.screen === 'defeat' || session.screen === 'victory');
    sound.page();
    showBook(keptBook(), bookSaved, done ? { game, log: playlog, retry() {
      replaceAttempt('Replace your saved Attempt with this retry?', () => {
        const lesson = playlog.lesson || game.lesson;
        endAttempt();
        session.choice = { board: game.boardId, instrument: game.instrumentId };
        session.pendingSeed = game.seed;
        selectedDegree = game.degree ?? 0;
        // The same seed is only the same Attempt from the same pool, with the same guest at the Ninth.
        startRun(lesson ? firstLesson() : undefined, { pool: game.pool, invited: game.challenge.invited });
        window.scrollTo(0, 0);
      });
    } } : undefined, () => giveFind(ladder, 'relics:shopkeepers-ledger'),
    done ? undefined : { markup: drawerTablet(), look: () => showTablet((kind, step) => sound.toy(kind, step), enterSchool) });
  },
  counsel() {
    const game = session.game;
    if (!game || game.phase !== 'shop' || !browsing() || session.animating || session.record) return;
    const c = challengeOf(game);
    const next = c.upcoming?.kind === 'omen' ? c.upcoming : c.later;
    if (!next) return;
    sound.page();
    preparations(game, next.round, next.omens, c.rules);
  },
  firstLesson() {
    replaceAttempt('Replace your saved Attempt with The First Lesson?', () => {
      endAttempt();
      session.choice = { board: 'classic', instrument: 'astrolabe' };
      session.pendingSeed = undefined;
      startRun(firstLesson());
      window.scrollTo(0, 0);
    });
  },
  beginRun() {
    replaceAttempt('Replace your saved Attempt with a new one?', () => {
      if (session.screen === 'intro') writeFlag('ninefold-opened', true);
      startRun();
    });
  },
  codex: () => { session.screen = 'codex'; sound.page(); paint(); window.scrollTo(0, 0); },
  settings: () => { session.screen = 'settings'; sound.page(); paint(); window.scrollTo(0, 0); },
  beginStudies() {
    writeFlag('ninefold-opened', true);
    prepareAttempt();
    paint();
    window.scrollTo(0, 0);
  },
  setLevel(kind, level) {
    prefer({ [kind]: level });
    if (kind === 'music') music.volume(level);
    else {
      setEffectsVolume(level);
      rouse();
      sound.clack(Math.round(level * 10));
    }
  },
  toggleLargeText() {
    prefer({ largeText: !session.settings.largeText });
    document.documentElement.classList.toggle('large-text', session.settings.largeText);
    sound.flick();
    paint();
  },
  toggleQuickAttempts() {
    prefer({ quickAttempts: !session.settings.quickAttempts });
    sound.flick();
    paint();
  },
  toggleStill() {
    prefer({ still: !session.settings.still });
    applyMotion(session.settings.still);
    sound.flick();
    paint();
  },
  title: toStudy,
  downstairs,
  school: enterSchool,
  coldFloor,
  firstGame() {
    const below = session.screen === 'cold-floor';
    if (below ? !hasLamp() : session.screen !== 'title' || !sitDown()) return;
    gameBelow = below;
    sound.toy('lift');
    session.screen = 'first-game';
    paint();
    window.scrollTo(0, 0);
  },
  firstGameRoom: {
    leave: leaveFirstGame,
    below: () => gameBelow,
    volume: () => (session.muted ? 0 : session.settings.effects),
    muted: () => session.muted,
    toggleSound: toggleMute,
    still: () => motionStill(),
  },
  reserve(kind, offer) {
    const game = session.game;
    if (!game || session.leaving || session.restocking || session.picking || session.animating) return;
    const result = reserveWare(game, kind, offer);
    if (!result.ok) return;
    session.game = result.state;
    notePurchase(playlog, `Reserve ${wareLabel(game, kind, offer)}`);
    sound.toy('paper');
    paint();
    speak('I will keep it behind the counter for you.', 2600, true);
  },
  holdLamp(id) {
    const game = session.game;
    if (!game || session.leaving || session.restocking || session.picking || session.animating) return;
    const result = holdLamp(game, id);
    if (!result.ok) return;
    session.game = result.state;
    notePurchase(playlog, `Lamplight ${RELIC_DEFS[id].name}`);
    sound.toy('chime');
    paint();
    speak('There it is. I had it behind the others, where I would not have to look at it.', 3200, true);
  },
  menu: setMenu,
  abandon() {
    const abandonedLesson = session.game?.lesson && !slot.changed();
    if (slot.abandon()) {
      if (abandonedLesson) writeFlag('ninefold-opened', false);
      toStudy();
    } else window.alert('Could not remove the saved Attempt. Check your browser storage and try again.');
  },
  toggleMute,
  togglePace() {
    // The key on the table steps through the three tempos; Settings offers them side by side.
    const next = TEMPOS[(TEMPOS.indexOf(session.settings.tempo) + 1) % TEMPOS.length];
    sound.ratchet();
    setTempo(next);
  },
  setTempo(tempo) {
    if (tempo !== session.settings.tempo) sound.flick();
    setTempo(tempo);
  },
  setWorkshop(theme) {
    if (!earnedRooms.has(theme) && askedRoom !== theme) return;
    if (theme !== session.settings.workshop) sound.flick();
    prefer({ workshop: theme });
    paint();
  },
  hurry() {
    hurry();
  },
  openReckoning() {
    if (!visibleReckoning() || session.animating || introShowing()) return;
    session.sheetOpen = !session.sheetOpen;
    session.bagOpen = false;
    session.ledgerOpen = false;
    session.caseOpen = false;
    sound[session.sheetOpen ? 'page' : 'setDown']();
    paint();
  },
  closeReckoning() {
    if (session.sheetOpen) sound.setDown();
    session.sheetOpen = false;
    paint();
  },
  openCase() {
    if (session.animating || session.screen !== 'play' || introShowing() || session.picking || session.restocking) return;
    session.caseOpen = !session.caseOpen;
    session.sheetOpen = false;
    session.bagOpen = false;
    session.ledgerOpen = false;
    sound[session.caseOpen ? 'page' : 'setDown']();
    paint();
  },
  closeCase() {
    if (session.caseOpen) sound.setDown();
    session.caseOpen = false;
    paint();
  },
  returnRelic(id) {
    if (!session.game || session.animating) return;
    const next = returnRelic(session.game, id);
    if (!next) return;
    sound.setDown();
    if (!loanOf(next)?.owed) session.caseOpen = false;
    adopt(next);
  },
  setFullscreen(on) {
    desktop()?.setFullscreen(on);
    // The window changes a moment after it is asked.
    window.setTimeout(paint, 400);
  },
  toggleDebug() {
    if (isRelease()) return;
    session.debug = !session.debug;
    writeFlag('ninefold-debug', session.debug);
    paint();
  },
  selectHand(index) {
    if (!playing()) return;
    session.entryNote = null;
    session.selectedPos = null;
    session.selectedHand = session.selectedHand === index ? null : index;
    if (session.selectedHand == null) sound.lower();
    else sound.lift();
    // The Lodestone and the Altar work on the stone in hand; every other relic mode is set aside.
    const mode = session.relicMode?.kind;
    if (mode && (session.selectedHand == null || (mode !== 'lodestone' && mode !== 'altar'))) session.relicMode = null;
    paint();
  },
  piece(pos) {
    if (!playing()) return;
    const game = session.game;
    if (!game || game.board[pos]?.spectral || closedNow(game).has(pos)) return;
    if (relicPiece(game, pos)) return;
    if (session.selectedPos != null && moveTargets(game, session.selectedPos).includes(pos)) {
      void resolve(moveStone(game, session.selectedPos, pos));
      return;
    }
    // A Trickster's swap a color rule refuses: the press says why, as it does on a refused empty point.
    if (session.selectedPos != null && blockedTargets(game, true).some((entry) => entry.pos === pos)) {
      noteRefusal(game, pos);
      return;
    }
    session.selectedHand = null;
    session.selectedPos = session.selectedPos === pos ? null : pos;
    session.entryNote = null;
    if (session.selectedPos == null) sound.lower();
    else sound.lift(true);
    paint();
  },
  seat(pos) {
    const game = session.game;
    if (!playing() || !game) return;
    if (relicSeat(game, pos)) return;
    if (session.selectedHand != null && placementTargets(game, session.selectedHand).includes(pos)) {
      void resolve(placeStone(game, session.selectedHand, pos));
      return;
    }
    if (session.selectedPos != null && moveTargets(game, session.selectedPos).includes(pos)) {
      void resolve(moveStone(game, session.selectedPos, pos));
      return;
    }
    noteRefusal(game, pos);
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
    // The Curator: the choice is made in its tray first, so a cancelled choice never reaches the rules.
    const offer = curatorOffer(game, session.selectedHand);
    if (offer) {
      session.curating = offer;
      sound.page();
      paint();
      return;
    }
    const result = discardStone(game, session.selectedHand);
    if (result.ok) void resolve(result);
  },
  curate(pick) {
    const game = session.game;
    const offer = session.curating;
    if (!game || !offer || session.animating || game.phase !== 'playing') return;
    session.curating = null;
    const result = discardStone(game, offer.slot, { pick });
    if (result.ok) void resolve(result);
    else paint();
  },
  cancelCurate() {
    if (!session.curating) return;
    session.curating = null;
    sound.setDown();
    paint();
  },
  openPile() {
    if (session.animating || !browsing() || introShowing()) return;
    if (!session.bagOpen) sound.cloth();
    session.bagOpen = true;
    session.ledgerOpen = false;
    session.caseOpen = false;
    paint();
    requestAnimationFrame(() => document.getElementById('discard-history')?.scrollIntoView({ block: 'nearest' }));
  },
  toggleBag() {
    if (session.animating || !browsing() || introShowing()) return;
    session.bagOpen = !session.bagOpen;
    sound.cloth(!session.bagOpen);
    session.ledgerOpen = false;
    session.caseOpen = false;
    paint();
  },
  closeBag() {
    if (session.bagOpen) sound.cloth(true);
    session.bagOpen = false;
    paint();
  },
  toggleLedger() {
    if (session.animating || !browsing() || introShowing()) return;
    if (session.game && playing() && lessonStep(session.game)?.kind === 'ledger') {
      session.game = studyFormation(session.game);
      clearSelection();
    }
    session.ledgerOpen = !session.ledgerOpen;
    session.bagOpen = false;
    session.caseOpen = false;
    sound[session.ledgerOpen ? 'page' : 'setDown']();
    paint();
  },
  closeLedger() {
    if (session.ledgerOpen) sound.setDown();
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
    announceStudy(game, result.state, offer);
  },
  relic(relic, arg) {
    const game = session.game;
    if (!game || session.animating) return;
    if (lessonStep(game)) return;
    if (relic === 'scribe') {
      const next = circlePlacement(game, Number(arg));
      if (next === game || next.strip!.chosen.length === game.strip!.chosen.length) return;
      sound.page();
      adopt(next);
      return;
    }
    if (relic === 'ring') {
      if (!playing()) return;
      session.game = chooseRing(game, arg === 'own' ? null : Number(arg));
      sound.flick();
      paint();
      return;
    }
    if (game.phase === 'shop') { if (relic !== 'magnetic' && relic !== 'cut') workshopRelic(game, relic, arg); }
    else if (playing()) relicKey(game, relic, arg);
  },
  crucible(kind, value) {
    const game = session.game;
    const picking = session.picking;
    if (!game || picking?.kind !== 'service') return;
    // Another inscription keeps the heir only while the heir still lacks it.
    session.picking = { ...picking, crucible: chooseCrucible(game, picking.stoneId, picking.crucible ?? { inscription: null, to: null }, kind, value) };
    paint();
  },
  endRound() {
    const game = session.game;
    if (!game || session.animating) return;
    const next = endRound(game);
    if (next === game) return;
    // Ended by its key rather than by an action: the selection and any relic mode are set down here.
    clearSelection();
    session.ledgerOpen = false;
    adopt(next, true);
  },
  buyStone(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.animating) return;
    const offerType = game.shop?.stones[offer]?.type;
    if (!offerType || !game.bag.some((stone) => repeatCut(offerType) || !hasEnhancement(stone, offerType))) return;
    session.picking = { kind: 'stone', offer };
    sound.page();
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
  buyRelic(offer, bonus = false) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.restocking || session.picking) return;
    const result = buyRelic(game, offer, bonus);
    if (!result.ok) return;
    const gift = pendingNature(result.state);
    const item = bonus ? game.shop?.bonus?.[offer] : game.shop?.relics[offer];
    // Preview the purchase without charging. A separate Cabinet gift is revealed only after buying.
    if (gift && item?.id === gift.relic) {
      session.picking = { kind: 'nature', ...gift, selected: [], purchase: { offer, bonus } };
      sound.page();
      paint();
      return;
    }
    session.game = result.state;
    sold(bonus ? 'bonus' : 'relic', offer);
  },
  chooseNatureStone(id) {
    const pick = session.picking;
    const game = session.game;
    if (!game || pick?.kind !== 'nature' || !natureTargets(game, pick.relic).some(stone => stone.id === id)) return;
    const selected = pick.selected.includes(id) ? pick.selected.filter(x => x !== id)
      : [...pick.selected, id].slice(-pick.count);
    session.picking = { ...pick, selected, focused: id };
    sound.lift();
    paint();
  },
  confirmNature() {
    const game = session.game;
    const pick = session.picking;
    if (!game || pick?.kind !== 'nature') return;
    const { purchase } = pick;
    const bought = purchase ? buyRelic(game, purchase.offer, purchase.bonus) : null;
    if (bought && !bought.ok) return;
    const source = bought?.state ?? game;
    if (pendingNature(source)?.relic !== pick.relic) return;
    const chosen = chooseNature(source, pick.selected);
    if (chosen === source) return;
    session.picking = null;
    session.game = chosen;
    if (purchase) sold(purchase.bonus ? 'bonus' : 'relic', purchase.offer);
    else {
      sound.acquire(rarityOf(pick.nature));
      paint();
    }
  },
  buyService(offer) {
    const game = session.game;
    const item = game?.phase === 'shop' ? game.shop?.services[offer] : undefined;
    if (!item || item.sold) return;
    // The cull may be begun from the opened bag: the bag gives way to the tray it is chosen on.
    session.bagOpen = false;
    session.picking = { kind: 'service', offer, stoneId: null, color: null };
    sound.page();
    paint();
  },
  chooseServiceStone(id) {
    const game = session.game;
    const picking = session.picking;
    if (picking?.kind !== 'service') return;
    const stone = session.game?.bag.find((entry) => entry.id === id);
    if (!stone) return;
    const kept = game?.shop?.services[picking.offer]?.id === 'cull' ? enhancementsOf(stone) : [];
    session.picking = {
      ...picking, stoneId: id, color: null,
      // The Copper Alembic: the culled stone's first inscription is offered until another is chosen.
      ...(game?.relics.includes('the-copper-crucible') && kept.length ? { crucible: { inscription: kept[0], to: null } } : { crucible: undefined }),
    };
    sound.lift();
    paint();
  },
  chooseServiceColor(color) {
    const picking = session.picking;
    if (picking?.kind !== 'service') return;
    if (picking.color !== color) sound.flick();
    session.picking = { ...picking, color };
    paint();
  },
  confirmService() {
    const game = session.game;
    const picking = session.picking;
    if (!game || picking?.kind !== 'service') return;
    const offerId = game.shop?.services[picking.offer]?.id;
    const transfer = offerId === 'cull' && picking.crucible?.inscription && picking.crucible.to
      ? { inscription: picking.crucible.inscription, to: picking.crucible.to } : undefined;
    const result = buyService(game, picking.offer, picking.stoneId, picking.color, transfer);
    if (!result.ok) return;
    if (offerId === 'cull') noteGone(game, result.state, true, transfer?.inscription);
    session.game = result.state;
    session.picking = null;
    sold('service', picking.offer);
  },
  cancelPick() {
    if (session.cutting || (session.picking?.kind === 'nature' && !session.picking.purchase)) return;
    if (session.picking) sound.setDown();
    session.picking = null;
    paint();
  },
  buyEngraving(offer) {
    const game = session.game;
    if (!game || game.phase !== 'shop' || !game.shop) return;
    const item = game.shop.engravings[offer];
    if (!item || item.sold) return;
    session.picking = { kind: 'engraving', offer, pos: null };
    sound.page();
    paint();
  },
  chooseEngraving(pos) {
    if (session.cutting) return;
    const game = session.game;
    const picking = session.picking;
    if (!game?.shop || picking?.kind !== 'engraving') return;
    const id = game.shop.engravings[picking.offer]?.id;
    if (!id) return;
    if (pairedEngraving(id) && picking.pos != null) {
      // The first end pressed again lets it go; any other point with no engraving takes the second.
      if (pos === picking.pos) session.picking = { kind: 'engraving', offer: picking.offer, pos: null, pair: null };
      else if (wormholeSeats(game, picking.pos).includes(pos)) {
        if (picking.pair !== pos) sound.lift(true);
        session.picking = { ...picking, pair: pos };
      } else return;
      paint();
      return;
    }
    if (!canStartEngraving(game, id, pos)) return;
    if (picking.pos !== pos) sound.lift(true);
    session.picking = { kind: 'engraving', offer: picking.offer, pos };
    paint();
  },
  confirmEngraving() {
    const game = session.game;
    const picking = session.picking;
    if (!game || picking?.kind !== 'engraving' || picking.pos == null || session.cutting) return;
    const pos = picking.pos;
    const offer = picking.offer;
    const result = buyEngraving(game, offer, pos, picking.pair ?? undefined);
    if (!result.ok) return;
    // The cut itself: the burin bites, sparks fly, then the tray is put away.
    session.cutting = true;
    sound.engrave();
    view.engraveCut(pos);
    if (picking.pair != null) view.engraveCut(picking.pair);
    later(() => {
      session.cutting = false;
      if (session.game !== game) return;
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
    // A carried stone is dropped as an ordinary placement or move: any relic mode is set aside, as a press would.
    session.relicMode = null;
    session.entryNote = null;
    session.selectedHand = kind === 'hand' ? index : null;
    session.selectedPos = kind === 'board' ? index : null;
    sound.lift(kind === 'board');
    paint();
  },
  dragHover(pos) {
    if (session.hover === pos) return;
    session.hover = pos;
    paint();
  },
  drop(pos) {
    const game = session.game;
    if (!playing() || !game) return;
    if (session.selectedHand != null && placementTargets(game, session.selectedHand).includes(pos)) {
      void resolve(placeStone(game, session.selectedHand, pos));
      return;
    }
    if (session.selectedPos != null && moveTargets(game, session.selectedPos).includes(pos)) {
      void resolve(moveStone(game, session.selectedPos, pos));
      return;
    }
    // A drop on a point the color rules refuse: the stone goes back, and the reason stays a moment.
    noteRefusal(game, pos);
  },
  dragEnd() {
    if (!session.animating) {
      // Released short of a point that will take it: the stone goes back where it was.
      sound.lower();
      clearSelection(true);
      paint();
    }
  },
  restock() {
    const game = session.game;
    if (!game || game.phase !== 'shop' || session.leaving || session.restocking || session.picking || session.animating) return;
    const result = restockShop(game);
    if (!result.ok) return;
    // He lowers the case, turns to the shelves behind him, and sets it down again, filled.
    session.restocking = true;
    session.bagOpen = false;
    session.ledgerOpen = false;
    session.caseOpen = false;
    sound.restock(ENGRAVED);
    paint();
    later(() => {
      session.restocking = false;
      if (session.game !== game) {
        paint();
        return;
      }
      noteLeft(game.shop, true);
      session.game = result.state;
      const fee = game.money - result.state.money;
      notePurchase(playlog, fee ? `Restock ($${fee})` : 'Restock (free)');
      paint();
      const first = (result.state.shop?.visit?.restocks ?? 0) === 1;
      later(() => speak(voice.line('restock'), 2400, first), 160);
    }, motionStill() ? 0 : session.settings.quickAttempts ? 100 : 320);
  },
  examine() {
    // Now and then, not every time a ware is looked at.
    const now = performance.now();
    if (session.game?.phase !== 'shop' || now - session.lastExamined < 9000 || !quiet(4200) || Math.random() > 0.35) return;
    session.lastExamined = now;
    speak(voice.line('examine'), 2000);
  },
  declined(reason) {
    if (reason.startsWith('short')) sound.short();
    else sound.refuse();
    // He speaks only to a price the purse cannot meet: nothing else has happened that he could comment on.
    const now = performance.now();
    if (session.game?.phase !== 'shop' || !reason.startsWith('short') || now - session.lastShort < 2600) return;
    session.lastShort = now;
    speak(voice.line('short'), 2200, true);
  },
  toy(kind, step) {
    sound.toy(kind, step);
  },
  fiddle(thing) {
    // The first thing of his you take up, he always has something to say about, if he is not already
    // talking; after that, now and then, and not more than four times a visit.
    if (session.game?.phase !== 'shop' || session.record || session.leaving || session.animating) return;
    if (session.fiddles >= 4 || !quiet(5000) || (session.fiddles > 0 && Math.random() > 0.35)) return;
    session.fiddles += 1;
    speak(voice.about(thing), 2800);
  },
  wareArrival(rank, index, voice, id) {
    if (voice && rank === 'legendary') music.reveal();
    sound.wareArrival(rank, index, voice, id);
  },
  inspectWare: (voice, id, action) => sound.inspectWare(voice, id, action),
  cue(kind) {
    if (kind === 'page') sound.page();
    else sound.passage(kind === 'enter-workshop');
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
    if (session.game?.phase !== 'shop' || session.record || session.leaving || session.peculiar >= 2 || !quiet(12000) || Math.random() > 0.45) return;
    session.peculiar += 1;
    const line = voice.line('peculiar');
    speak(line, 3200, true);
    view.gaze(gazeFor(line), 3000);
  },
  leave: function leave() {
    const game = session.game;
    if (!game || game.phase !== 'shop' || !browsing() || session.animating || session.record) return;
    if (workshopStep(game)) return;
    if (lessonOffers(game).length) {
      if (!document.querySelector('.lesson-gift[open]')) giftDialog(game, id => {
        if (session.game !== game) return;
        session.game = acceptGift(game, id);
        sound.acquire(RELIC_DEFS[id].rarity);
        leave();
      });
      return;
    }
    session.leaving = true;
    session.backLine = null;
    paint();
    speak(voice.line(departureOccasion(visitOf(game))), 1600, true);
    later(() => {
      session.leaving = false;
      if (session.screen !== 'play' || session.game !== game) {
        paint();
        return;
      }
      session.inspect = null;
      // Nothing chosen in the Workshop or at the last table is carried to the new Measure: no stone, no relic
      // mode, no half-made move of The Wandering Sigil.
      clearSelection();
      session.sigilOpen = false;
      session.sigilFrom = null;
      // The fresh engraving shines once, as the table comes back into view; then it is just a mark.
      later(() => { session.freshMark = null; }, 4000);
      session.bestBeforeMeasure = session.bestReckoning;
      noteLeft(game.shop);
      session.game = leaveShop(game);
      session.chain = 0;
      session.chainHeld = false;
      session.shownScore = '0';
      // A fresh Measure has no last action yet: the slip would otherwise show the last Measure's.
      session.reckoning = null;
      session.sheetOpen = false;
      session.caseOpen = false;
      session.screen = 'play';
      session.bagOpen = false;
      session.ledgerOpen = false;
      paint();
    }, motionStill() ? 0 : session.settings.quickAttempts ? 120 : 520);
  },
  copyPlaylog() {
    const game = session.game;
    if (!game) return;
    const text = playlogText(playlog, { board: boardOf(game.boardId).name, instrument: INSTRUMENT_DEFS[game.instrumentId].name });
    console.info(text);
    const owner = attempt;
    const record = playlogRecord;
    const done = (state: 'copied' | 'failed') => {
      if (owner !== attempt || record !== playlogRecord) return;
      playlogCopied = state;
      paint();
    };
    if (!navigator.clipboard) done('failed');
    else navigator.clipboard.writeText(text).then(() => done('copied'), () => done('failed'));
  },
  endless() {
    if (!session.game || session.game.phase !== 'victory') return;
    session.game = continueEndless(session.game);
    recordedEnding = false;
    noteBeyond();
    // The next closing record has later Measures in its notes, not yet copied.
    playlogRecord++;
    playlogCopied = 'ready';
    sound.beyond();
    session.screen = 'play';
    session.shownScore = session.game.scoreExact || String(session.game.score);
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
  debugLayout(id) {
    if (!session.game || session.animating) return;
    clearSelection();
    adopt(debugLayout(session.game, id));
  },
  debugRestart() {
    if (!session.game || session.animating || session.game.phase === 'shop' || session.game.phase === 'victory') return;
    session.shownScore = '0';
    session.chain = 0;
    session.chainHeld = false;
    resetMeasureReckoning();
    clearSelection();
    adopt(restartRound(session.game));
  },
  debugCrescendo() {
    void crescendoDemo().catch(ignoreCancellation);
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
  dismissOmen() {
    dismissOmen();
  },
  inspect(round) {
    const game = session.game;
    if (round == null || !game) {
      if (session.inspect == null) return;
      session.inspect = null;
      sound.setDown();
      paint();
      return;
    }
    if (session.animating || !inspectable(game, round)) return;
    session.inspect = round;
    session.bagOpen = false;
    session.ledgerOpen = false;
    sound.page();
    paint();
    // In the Workshop he has something to say about what is on the sheet.
    const occasion = game.phase === 'shop' && !session.record ? omenOccasion(game) : null;
    if (occasion && quiet(3000)) speak(voice.line(occasion), 2600);
  },
  record(step) {
    const game = session.game;
    if (step === 'open') {
      // From the Workshop or the closing record, back to the board as it stood.
      if (!canReviewBoard(game)) return;
      if (session.record || session.leaving || session.restocking || session.picking || session.animating) return;
      session.screen = 'play';
      session.record = { folded: false, review: true, waiting: false };
      closeSheets();
      sound.page();
      paint();
      return;
    }
    const record = session.record;
    if (!record || !recordShowing()) return;
    if (step === 'fold' || step === 'unfold') {
      record.folded = step === 'fold';
      sound.page();
      paint();
      return;
    }
    // On to the Workshop, or back to the closing record after reviewing the Ninth.
    if (record.waiting) return;
    if (game?.wager && !game.wager.outcome && !game.descent) session.game={...game,wager:{...game.wager,outcome:'passed'}};
    session.record = null;
    closeSheets();
    if (game?.phase === 'victory') {
      session.screen = 'victory';
      sound.page();
      paint();
      window.scrollTo(0, 0);
      return;
    }
    if (record.review) session.backLine = voice.line('back');
    paint();
  },
  debugChallenge(command) {
    debugChallenge(command);
  },
});

/** A key pressed this soon after the record appears (a Space still held from hurrying, say) does not go on from it. */
const RECORD_GRACE_MS = 450;

function canReviewBoard(game: GameState | null): boolean {
  if (!game || (game.phase !== 'shop' && session.screen !== 'victory')) return false;
  return game.lastMeasure?.round === game.round && game.lastMeasure.endless === game.endless;
}

/** The record of the Measure just kept, if the table is holding on it. */
function recordShowing(): MeasureRecord | null {
  const game = session.game;
  if (!session.record || !game || session.screen !== 'play') return null;
  if (game.phase !== 'shop' && game.phase !== 'victory') return null;
  const kept = game.lastMeasure;
  return kept && kept.round === game.round && kept.endless === game.endless ? kept : null;
}

/** Lay the record of the Measure just kept over its board. */
function openRecord() {
  const game = session.game;
  // The Ninth goes straight to the Shopkeeper. Its board can be studied from the closing record.
  if (game?.phase !== 'shop' || game.lastMeasure?.round !== game.round) return;
  const record = session.record = { folded: false, review: false, waiting: true };
  later(() => {
    if (session.record !== record) return;
    session.record.waiting = false;
    paint();
  }, RECORD_GRACE_MS);
  sound.page();
  // The purse lines are counted in one after another (the record's own stagger); the coins follow them.
  const kept = game.lastMeasure;
  if (!motionStill()) {
    const lines = 1 + (kept.spare > 0 ? 1 : 0) + (kept.omenMoney > 0 ? 1 : 0);
    later(() => { if (session.record && !session.record.folded) sound.coins(Math.min(6, lines + 1)); }, 520);
  }
}

/** Every sheet, tray and book laid over the table or the counter is put away. */
function closeSheets() {
  session.inspect = null;
  session.bagOpen = false;
  session.ledgerOpen = false;
  session.caseOpen = false;
  session.sheetOpen = false;
  // The Wandering Sigil's map is folded too: out of sight, it would only take the next Escape.
  session.sigilOpen = false;
  session.sigilFrom = null;
}

// A scoring choice can open while Enter is still held. Native dialogs stop
// bubbling, so intercept repeats before they activate the newly focused button.
window.addEventListener('keydown', event => {
  if (!event.repeat || !['Enter', ' ', 'Escape'].includes(event.key)) return;
  if ((event.target as Element | null)?.closest?.('dialog[open] button')) event.preventDefault();
}, true);

window.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
  // A key is a touch as well: the sounds may begin.
  if (!session.muted && !event.repeat) rouse();
  // Keys typed into a text field are the field's: a backtick is a character, and Escape clears the box
  // first. A slider, a box to tick or a list is not typed into, and Escape still leaves the page.
  if ((event.target as HTMLElement | null)?.closest?.('select, [contenteditable]')) return;
  const field = (event.target as HTMLElement | null)?.closest?.('textarea, input') as HTMLInputElement | null;
  const typing = !!field && (field.tagName === 'TEXTAREA' || ['text', 'search', 'number', 'email', 'url', 'tel', 'password'].includes(field.type));
  if (typing && !(event.key === 'Escape' && !field!.value)) return;
  // A key held down acts once. Its repeats would land on whatever takes focus next: the Curator's
  // first stone, the record's onward key, the Omen's page.
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    return;
  }
  if (!isRelease() && !event.repeat && (event.key === '`' || event.code === 'Backquote')) {
    event.preventDefault();
    session.debug = !session.debug;
    writeFlag('ninefold-debug', session.debug);
    paint();
    return;
  }
  if (event.key === 'Escape' && event.repeat) { event.preventDefault(); return; }
  if ((session.screen === 'cutscene' || session.screen === 'rewards')
    && ['Escape', 'Enter', ' '].includes(event.key) && !event.altKey && !event.ctrlKey && !event.metaKey
    && (event.key === 'Escape' || !(event.target as HTMLElement)?.closest('button'))) {
    event.preventDefault();
    advanceFinale();
    return;
  }
  // Escape leaves a manuscript page, then closes whatever is open over the table or the counter.
  if (event.key === 'Escape' && session.screen === 'cold-floor') {
    downstairs();
    return;
  }
  // The game minds its own keys. This is for when the focus is not in it, or it has not come.
  if (event.key === 'Escape' && session.screen === 'first-game') {
    leaveFirstGame();
    return;
  }
  if (event.key === 'Escape' && (session.screen === 'codex' || session.screen === 'downstairs' || session.screen === 'school' || session.screen === 'settings' || session.screen === 'intro' || session.screen === 'select')) {
    session.screen = 'title';
    paint();
    window.scrollTo(0, 0);
    return;
  }
  // While the menu is up nothing reaches the table; Escape steps back out of it a page at a time.
  if (session.menu && session.screen === 'play') {
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(session.menu === 'main' ? null : 'main');
    }
    return;
  }
  if (introShowing() && (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    dismissOmen();
    return;
  }
  // Space or Enter while an action plays out: the rest of it resolves at once.
  if (session.animating && session.screen === 'play' && (event.key === ' ' || event.key === 'Enter')) {
    event.preventDefault();
    if (!event.repeat) hurry();
    return;
  }
  if (!field && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && playing()) {
    const command = tableCommand(event.key);
    // A pointer still holding a stone owns the selection. Never let a key
    // substitute another stone before the pointer comes up.
    if (command && view.cancelDrag()) {
      event.preventDefault();
      clearSelection();
      if (command === 'back') openMenu();
      else paint();
      return;
    }
    if (command && (event.repeat && (typeof command === 'object' || command === 'discard') || controls.command(command))) {
      event.preventDefault();
      return;
    }
  }
  // The Curator's tray: arrows move between its two stones; Escape keeps the hand.
  if (session.curating && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    const picks = [...document.querySelectorAll<HTMLButtonElement>('.curate-pick')];
    const at = picks.indexOf(document.activeElement as HTMLButtonElement);
    picks[(at + (event.key === 'ArrowRight' ? 1 : picks.length - 1)) % picks.length]?.focus();
    event.preventDefault();
    return;
  }
  if (event.key === 'Escape' && !session.reveal) {
    if (session.curating) session.curating = null;
    else if (session.sheetOpen) session.sheetOpen = false;
    else if (session.caseOpen) session.caseOpen = false;
    else if (session.inspect != null) session.inspect = null;
    else if (session.bagOpen) {
      session.bagOpen = false;
      sound.cloth(true);
      paint();
      return;
    } else if (session.ledgerOpen) session.ledgerOpen = false;
    else if (session.picking) {
      if (session.cutting || (session.picking.kind === 'nature' && !session.picking.purchase)) return;
      session.picking = null;
    }
    // A relic waiting at the table and the Sigil's map at the counter lie under any sheet, and wait for the next Escape.
    else if (session.relicMode) session.relicMode = null;
    else if (session.sigilFrom) session.sigilFrom = null;
    else if (session.sigilOpen) session.sigilOpen = false;
    else if (session.screen === 'play') return openMenu();
    else return;
    sound.setDown();
    paint();
    return;
  }
  // The bag still pouring out at the start of an Attempt: Escape raises the menu rather than hurrying it.
  if (event.key === 'Escape' && session.screen === 'play') return openMenu();
  if (!session.reveal) return;
  // Only Space and Enter hurry the bag; Tab, a reload and the like keep their own meaning.
  if ((event.key !== ' ' && event.key !== 'Enter') || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  advanceReveal();
});

// In the engraved edition the keys that read a page down, where the game had no use for them, read down the
// frame a long text is set in on the sheet (src/view.ts, readOn).
if (ENGRAVED) window.addEventListener('keydown', (event) => {
  if (!document.querySelector('dialog[open]')) view.readOn(event);
});

/** Escape with nothing open over the table: an action playing out resolves at once, and the menu comes up. */
function openMenu(): void {
  if (session.animating) hurry();
  setMenu('main');
}

function setMenu(page: Model['menu']): void {
  if (session.screen !== 'play') return;
  if (page && !session.menu) sound.page();
  session.menu = page;
  paint();
}

// A delayed sale, score frame or pause belongs only to the Attempt that scheduled it.
let attempt = 0;
const cancelled = Symbol('Attempt ended');

function ignoreCancellation(error: unknown) {
  if (error !== cancelled) throw error;
}

function later(task: () => void, ms: number) {
  const owner = attempt;
  return window.setTimeout(() => {
    if (owner === attempt) task();
  }, ms);
}

function endAttempt() {
  finale = undefined;
  recordedEnding = false;
  newDegree = undefined;
  unsavedDegree = false;
  attempt++;
  for (const wake of [...sleepers]) wake();
  clearRevealTimers();
  session.menu = null;
  session.game = null;
  checkpoint = null;
  pendingChain = null;
  session.reveal = null;
  session.picking = null;
  session.curating = null;
  session.restocking = session.leaving = session.cutting = false;
  session.bagOpen = session.ledgerOpen = session.sheetOpen = session.caseOpen = false;
  session.inspect = null;
  session.inspected.clear();
  session.sigilOpen = false;
  session.sigilFrom = null;
  session.omenRead = '';
  session.record = null;
  session.backLine = null;
  session.animating = session.hurry = session.hurryHint = false;
  // An action cut off mid-reckoning never reaches its own settling: the music comes back up here.
  paceLevel = 2;
  music.duck(1);
  session.investmentMoney = undefined;
  session.turnHold = null;
  session.snap = session.freshMark = session.reckoning = session.owedPluck = null;
  session.bestReckoning = session.bestBeforeMeasure = null;
  session.actionCount = session.purchases = 0;
  session.surge = 0;
  session.recentShares = [];
  counterStop();
  session.simulated = '';
  clearSelection();
  clearFx();
}

function toStudy(): void {
  endAttempt();
  session.screen = 'title';
  paint();
  window.scrollTo(0, 0);
}

window.addEventListener('pointerdown', (event) => {
  // Muted, the sounds are not made ready at all; unmuting makes them ready then.
  if (!session.muted) rouse();
});
// A finger counts as a touch of the page only as it is lifted: a browser lets the sounds begin then, not as it
// comes down. So they are woken again there, and the music with them (older iPhones know only the touch's end).
for (const lifted of ['pointerup', 'touchend']) {
  window.addEventListener(lifted, () => { if (!session.muted) rouse(); }, { passive: true });
}
if (session.debug) {
  // Debug only: a handle for automated checks of the table. Nothing here is reachable in play.
  (window as unknown as { __ninefold?: unknown }).__ninefold = {
    sound,
    game: () => session.game,
    busy: () => session.animating,
    shown: () => session.shownScore,
    tempo: (tempo: Tempo) => setTempo(tempo),
    voices: () => liveVoices(),
    music: () => music.describe(),
    adopt: (edit: (game: GameState) => GameState) => { if (session.game && !session.animating) adopt(edit(session.game)); },
    /** The best scoring placement or move on the table now, by the same preview the table shows. */
    best: () => {
      const game = session.game;
      if (!game || game.phase !== 'playing') return null;
      let best: { kind: 'place' | 'move'; a: number; b: number; points: number } | null = null;
      for (let hand = 0; hand < game.hand.length; hand++) {
        for (const pos of placementTargets(game, hand)) {
          const points = previewPlace(game, hand, pos)?.points ?? 0;
          if (!best || points > best.points) best = { kind: 'place', a: hand, b: pos, points };
        }
      }
      for (let from = 0; from < game.board.length; from++) {
        if (!game.board[from]) continue;
        for (const to of moveTargets(game, from)) {
          const points = previewMove(game, from, to)?.points ?? 0;
          if (!best || points > best.points) best = { kind: 'move', a: from, b: to, points };
        }
      }
      return best;
    },
    act: (kind: 'place' | 'move', a: number, b: number) => {
      const game = session.game;
      if (!game || !playing()) return false;
      void resolve(kind === 'place' ? placeStone(game, a, b) : moveStone(game, a, b));
      return true;
    },
  };
}
paint();
// The relics' drawings follow the game too, and are wanted first: each relic's place is kept until they come.
const relicsCome = LOOK_NEW ? fetchRelicArt().catch(() => undefined) : Promise.resolve();
// The Omens' plates follow the game in a chunk of their own; whatever is open when they arrive is set again with them,
// whichever fetch brings them (one that fails is tried again while an Omen is near).
if (LOOK_NEW) {
  whenPlatesArrive(paint);
  void fetchPlates();
}
// So do the pictures in the books, each filled in where its place was kept.
const codexArtComes = LOOK_NEW ? fetchCodexArt() : Promise.resolve();
// The longest drawings are drawn off the page's thread while the game opens, and kept for when they are
// wanted. The drawer is sent for once the page's own drawings have come, so they have the line to themselves.
void Promise.all([relicsCome, codexArtComes]).then(() => new Promise<void>((done) => {
  if (!LOOK_NEW || typeof Worker !== 'function') { done(); return; }
  // His laboratory is wanted only while it is the room he keeps shop in; were it chosen again later, the
  // page would draw it then.
  if (themeShown(session.settings.workshop, earnedRooms, askedRoom) !== 'lab') {
    settleAhead('den:5');
    settleAhead('plate:workshop');
  }
  // Nor the leaf Settings has with an edition to choose, where there is none, or the other way about.
  for (const music of [true, false]) settleAhead(`plate:${settingsKey(music, !choosesEdition({ open: opened(ladder) }))}`);
  // The opening is read once, on the first visit.
  if (readFlag('ninefold-opened')) settleAhead('plate:opening');
  try {
    const drawer = new Worker(new URL('./art/drawer.ts', import.meta.url), { type: 'module', name: ENGRAVED ? 'engraved' : 'painted' });
    drawer.onmessage = (event: MessageEvent<[string, string] | null>) => {
      if (!event.data) { done(); return; }
      const [key, inner] = event.data;
      keepAhead(key, inner);
    };
    drawer.onerror = () => {
      drawer.terminate();
      done();
    };
  } catch {
    // Drawn on the page when they are wanted, as before.
    done();
  }
}));
// The Shopkeeper's short film plays over the study as the game opens.
if (recovery) showRecovery(recovery);
else if (!trial && !(returning && session.settings.quickAttempts) && wantsPrelude(motionStill(), switches())) {
  preludeShowing = true;
  followMusic();
  playPrelude({
    app: document.querySelector('#app') as HTMLElement,
    muted: session.muted,
    effects: session.settings.effects,
    onDone: () => {
      preludeShowing = false;
      followMusic();
    },
  });
}

// What was won before Steam was there to hear of it.
if (desktop()) {
  tellSteam(earnedIds(loadProfile()));
  tellMystery('FOURTH_BELL', bellFinds().open);
  tellMystery('THREE_COPYISTS', copyFinds().bound);
  tellMystery('DISPUTES', allSettled());
  tellMystery('MISSING_CONSTELLATION', skyFinds().opened);
  tellMystery('SLEEPING_AUTOMATON', automatonFinds().opened);
  tellMystery('OTHER_PRACTITIONER', practitionerFinds().open);
  tellMystery('TENTH_INK', tenthFinds().ink);
  tellSchool();
  tellFirstGame();
  tellLamp();
  // F11, the Game menu and a slow transition change the window without the key in Settings: its word is read again.
  let resized = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resized);
    if (session.screen === 'settings' || session.menu === 'settings') resized = window.setTimeout(paint, 200);
  });
}
watchPads();

// Another tab has written something, or the browser has brought back a page it had put away.
function heardFromAnother(key: string | null) {
  forget(key);
  catchUp();
  if (session.screen === 'title' || session.screen === 'select') paint();
}
window.addEventListener('storage', ({ key }) => { if (key === null || key.startsWith('ninefold-')) heardFromAnother(key); });
window.addEventListener('pageshow', ({ persisted }) => { if (persisted) heardFromAnother(null); });

// The desktop shell permits autoplay, even on a launch that skips the film.
// On the web the first gesture still unlocks the shared context.
if (window.ninefoldStorage && !session.muted) rouse();

let revealSerial = 0;
const revealTimers: number[] = [];

function clearRevealTimers(): void {
  while (revealTimers.length) window.clearTimeout(revealTimers.pop());
}

function settleReveal(): void {
  if (!session.reveal || session.reveal.settled) return;
  clearRevealTimers();
  session.reveal = { ...session.reveal, settled: true };
  const keepsake = session.game?.startingRelic;
  if (keepsake) sound.reveal(RELIC_DEFS[keepsake].rarity, 1);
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
  const hand = session.game?.hand.length ?? 0;
  if (hand) later(() => sound.deal(hand), 300);
  paint();
}

/** A new Attempt opens with preparation: a board and an instrument first, and the opening pages the first time. */
function newRun(seed?: number) {
  endAttempt();
  session.pendingSeed = seed;
  retryProfile();
  catchUp();
  session.choice = { board: 'classic', instrument: 'astrolabe' };
  // Look without claiming the slot. Only a confirmed start may replace the save.
  // The log remembers the lesson even after the guided Measures have ended.
  const lesson = !readFlag('ninefold-opened') || !!loadAttempt()?.game.lesson;
  // A single setup needs no cabinet visit. Still show rewards, secret choices and Degrees.
  const open = opened(ladder);
  const simple = classicOnly(open, degreeBook.unlocked) && !ladder.unseen.size;
  if (!lesson && simple && !slot.changed() && !loadAttempt()) {
    replaceAttempt('Replace your saved Attempt with a new one?', () => startRun());
    return;
  }
  prepareAttempt(lesson);
  paint();
}

function prepareAttempt(offerLesson = false) {
  session.screen = offerLesson ? 'intro' : 'select';
  // An Attempt left early shows what it opened before the next choice.
  finale = session.screen === 'select' ? ladderFinale([...ladder.unseen], roomsIn(ladder.unseen)) : undefined;
  if (finale) showRewards();
  if (session.screen === 'intro') sound.page();
}

function startRun(lesson?: GameState, { pool, invited }: Pick<RunOptions, 'pool' | 'invited'> = { pool: withHis(opened(ladder)?.pool), invited: tenthFinds().invited ?? undefined }) {
  if (!session.muted) rouse();
  clearRevealTimers();
  const seed = session.pendingSeed == null ? freshSeed() : session.pendingSeed >>> 0;
  const dealt = lesson ? { ...lesson, ...(pool ? { pool } : {}) }
    : createRun(seed, { ...session.choice, degree: selectedDegree, pool, reservation: bellFinds().open, lamplight: hasLamp(), invited });
  // The keepsake has already chosen its stone and reserved it for the opening hand.
  session.game = { ...dealt, pendingNatures: [] };
  playlog = createPlaylog();
  playlog.lesson = !!lesson;
  if (lesson) writeFlag('ninefold-opened', true);
  playlog.attempt = `${Date.now().toString(36)}-${seed.toString(36)}`;
  playlogCopied = 'ready';
  session.remarked = new Set();
  session.visitKey = '';
  session.greeting = null;
  session.chain = 0;
  session.chainHeld = false;
  session.bestChain = 0;
  session.recentShares = [];
  session.surge = 0;
  session.screen = 'play';
  session.shownScore = '0';
  session.reckoning = null;
  session.sheetOpen = false;
  session.caseOpen = false;
  session.picking = null;
  session.restocking = false;
  session.relicMode = null;
  session.sigilFrom = null;
  session.sigilOpen = false;
  session.bagOpen = false;
  session.ledgerOpen = false;
  session.inspect = null;
  session.inspected.clear();
  session.omenRead = '';
  const quick = returning && session.settings.quickAttempts && !lesson;
  returning = true;
  session.reveal = quick ? null : { id: ++revealSerial, settled: false };
  clearSelection();
  clearFx();
  paint();
  window.scrollTo(0, 0);
  if (quick) {
    sound.deal(session.game.hand.length);
    return;
  }
  sound.cloth();
  if (motionStill()) {
    settleReveal();
    return;
  }
  const emerging = revealOrder(allStones(session.game));
  const start = 420;
  const step = 72;
  emerging.forEach((stone, i) => {
    revealTimers.push(window.setTimeout(() => sound.reveal(stone.rarity ?? 'common', i), start + i * step));
  });
  revealTimers.push(window.setTimeout(() => settleReveal(), start + Math.max(0, emerging.length - 1) * step + 600));
}

/** The board's lines as this Measure reads them: The Crooked Rule's included while it answers. */
function geometry(): BoardGeometry {
  if (!session.game) return boardOf(session.choice.board);
  // A kept Measure sets The Firmament's rings back to rest, while its last action still plays on the board as it was.
  return playGeometry(session.snap?.turns ? { ...session.game, turns: session.snap.turns } : session.game);
}

/** Take up what another copy of the game has kept since this one read it, so that nothing is unlocked twice. */
function catchUp() {
  for (const id of loadEarned()) earnedRooms.add(id);
  syncDegrees(degreeBook);
  syncLadder(ladder);
}

/** Save progress as it happens. Capture the rewards once, before the victory screens redraw. */
function noteEarned(game: GameState) {
  let entered = true;
  if (!recordedEnding && (game.phase === 'victory' || game.phase === 'defeat')) {
    recordedEnding = true;
    retryProfile();
    catchUp();
    const book = keptBook();
    entered = closeBook(book, game, playlog.attempt);
    bookSaved = saveBook(book);
    if (entered && !game.endless) noteRack(game);
    // Another tab has ended this same Attempt, and it has had its share.
    if (!entered) playlog.finds = FINDS_PER_ATTEMPT;
  }
  noteProgress(game);
  const fresh = noteRooms(earnedRooms, { overcome: game.challenge.overcome, round: game.round, phase: game.phase, degree: game.degree });
  if (fresh.length) {
    playlog.freshRoom = fresh[fresh.length - 1];
    for (const room of fresh) ladder.unseen.add(roomKey(room));
  }
  if (noteOmens(game)) oweLeaf(playlog.freshLeaf = 'signed');
  if (!ladder.deeds.has('black-sun') && deedsIn(game).includes('black-sun')) oweLeaf('black-sun');
  // An Attempt has one share of finds, whether it ends at the Ninth, short of it or Beyond.
  const finds = noteFinds(ladder, game, playlog.finds);
  if (finds) playlog.finds = (playlog.finds ?? 0) + finds;
  if (game.phase === 'victory' && !finale) {
    const previous = bestMark(degreeBook, game.boardId, game.instrumentId);
    if (keepNinth(degreeBook, game.boardId, game.instrumentId, game.degree ?? 0)) {
      newDegree = selectedDegree = degreeBook.unlocked;
    }
    const improved = bestMark(degreeBook, game.boardId, game.instrumentId) > previous;
    unsavedDegree = !saveDegrees(degreeBook);
    noteDeeds(ladder, game, degreeBook.marks);
    finale = finaleFor(game, entered ? keptBook().wins : 0, roomsIn(ladder.unseen), improved, newDegree, [...ladder.unseen]);
    delete playlog.freshRoom;
  }
  noteDeeds(ladder, game, degreeBook.marks);
}

function closingScreen(game: GameState | null): 'play' | 'cutscene' {
  return game?.phase === 'victory' || game?.phase === 'defeat' ? 'cutscene' : 'play';
}

/** Lay out the medals. What the ladder opened counts as shown from here, and so do the rooms: a loss Beyond the Ninth has its own. */
function showRewards() {
  session.screen = 'rewards';
  markSeen(ladder, ...ladder.unseen);
  // Laying them out writes the profile again, and takes along what storage refused at the win.
  if (unsavedDegree) unsavedDegree = !saveDegrees(degreeBook);
  sound.cloth();
  if (motionStill()) sound.reveal('legendary', 0);
}

/** Something is found during an Attempt: he mentions it at the next visit, and the leaf turns up at its end (oweLeaf). */
const LEAF_LINES = {
  figure: 'Somebody finally sat for that picture. I’ve sent it round to your study. Mind the wet paint.',
  signed: 'That’s all of them. Every Omen there is. I believe there’s a page wants your name on it.',
};

function advanceFinale() {
  const phase = session.game?.phase;
  // Another tab may have shown some of it during the film.
  if (session.screen === 'cutscene') syncLadder(ladder);
  if (session.screen === 'cutscene' && phase === 'defeat') {
    // A loss can still have opened something.
    finale = ladderFinale([...ladder.unseen], roomsIn(ladder.unseen));
    if (finale) showRewards();
    else session.screen = 'defeat';
  } else if (session.screen === 'cutscene' && phase === 'victory' && finale) {
    finale = stillUnseen(finale, ladder.unseen);
    showRewards();
  } else if (session.screen === 'rewards') {
    if (view.revealAll()) return;
    session.screen = phase === 'victory' || phase === 'defeat' ? phase : 'select';
    // Left in place, it would stand in for the next victory's.
    if (phase !== 'victory') finale = undefined;
    sound.page();
  } else return;
  paint();
  window.scrollTo(0, 0);
  if (session.screen === 'defeat') showLeaves(owedLeaves());
  // An ending belongs to the victory that earned it, and is asked for only over that victory's record.
  else if (session.screen === 'victory') showLeaves([...owedLeaves(), ...endingsFor(session.game?.degree ?? 0)]);
}

function resetAfterRites() {
  resetMeasureReckoning();
  session.chain = 0;
  session.chainHeld = false;
}

function adopt(next: GameState, showRecord = false) {
  // A declined Whirlpool pull can settle a Measure without action playback.
  const prior = session.game;
  const replayed = (next.ritesSpentUses ?? 0) > (prior?.ritesSpentUses ?? 0);
  if (replayed) resetAfterRites();
  const was = session.screen;
  session.game = next;
  if (showRecord) openRecord();
  session.bagOpen = false;
  session.screen = closingScreen(next);
  if (!session.animating) {
    counterStop();
    session.shownScore = next.scoreExact || String(next.score);
  }
  paint();
  if (session.screen !== was && session.screen !== 'play') window.scrollTo(0, 0);
  if (replayed) announceRites();
}

function resolve(result: ActionResult) {
  if (result.pyre && session.game) {
    const game = session.game;
    return chooseOffering(game, result, chosen => {
      if (session.game === game && !session.animating) offerSpool(chosen, offerInvestment);
    });
  }
  return offerSpool(result, offerInvestment);
}

function offerInvestment(result: ActionResult) {
  const game = session.game;
  if (game && result.investment) {
    // Show mill income while the choice is open, without committing the move until it is answered.
    session.investmentMoney = result.investment.money;
    paint();
    return chooseInvestment(result.investment, result, chosen => {
      session.investmentMoney = undefined;
      if (session.game === game && !session.animating) void resolveChosen(chosen);
    });
  }
  return resolveChosen(result);
}

function resolveChosen(result: ActionResult) {
  const owner = attempt;
  return playAction(result).catch((error) => {
    if (error === cancelled) return;
    // A fault while the action plays out must not leave the table busy for good: the rules have
    // already settled the action, so the table settles on it too, and the fault is still reported.
    console.error(error);
    if (owner === attempt && session.animating) settleAction(result);
  });
}

/**
 * The Crescendo holds through one quiet action before it breaks (src/crescendo.ts, `stepChain`).
 * `?crescendo=strict` plays the earlier rule, where any action that scores nothing breaks it, for comparison.
 */
const CRESCENDO_HOLDS = new URLSearchParams(switches()).get('crescendo') !== 'strict';

async function playAction(result: ActionResult) {
  if (!result.ok || !result.snapshot || !result.motion) return;
  const owner = attempt;
  const prior = session.game;
  if (prior && !result.replayed) noteGone(prior, result.state);
  session.game = result.state;
  session.animating = true;
  session.hurry = false;
  session.hurryHint = false;
  session.sheetOpen = false;
  session.caseOpen = false;
  session.snap = result.snapshot;
  session.turnHold = result.motion.turned ? prior?.turns ?? null : null;
  session.bagOpen = false;
  session.ledgerOpen = false;
  session.pop = result.motion.kind === 'place' ? result.motion.stoneId : null;
  session.flight = result.motion.flying && !motionStill()
    ? { id: result.motion.stoneId, ms: Math.round(360 * holdScale()) } : undefined;
  session.owedPluck = null;
  session.actionCount += 1;
  // The last action's quip and surge were its own: an action that scores nothing does not carry them on.
  session.quip = null;
  if (ENGRAVED) view.fade();
  session.surge = 0;
  clearSelection();
  if (!session.debug) {
    if (watchAction(prior, result)) sound.toy('chime', 2);
    noteMeasure(prior, result);
  }
  const strain = strainOf(result.state, session.strainOverride);
  const tier = strain.tier;
  const score = result.score;
  const target = toBig(result.state.targetExact || result.state.target);
  // One reading of how much this action matters, shared by everything that answers it (src/intensity.ts).
  // It is read from the action the rules already resolved; it never changes a score.
  const reading = readAction(score, { target, recent: session.recentShares }, { kept: keptBeyondPoints(result) });
  const level = reading.level;
  paceLevel = level;
  if (score && toBig(score.exact || score.points) > 0n) session.recentShares = remember(session.recentShares, reading.share);

  // The first frame autosaves the resolved game, even if the player quits during playback.
  let marked = false;
  const beats = reckon(result);
  // Save the explanation with the action, including when playback is skipped.
  const effects = prior?.lesson && lessonEffects(prior, result, beats);
  if (effects) session.game = { ...result.state, lesson: { ...result.state.lesson, effects } };
  const links = beats.filter((beat) => beat.kind === 'mill' || beat.kind === 'formation' || beat.kind === 'resonance').length;
  const step = stepChain({ length: session.chain, held: session.chainHeld }, links, CRESCENDO_HOLDS);
  pendingChain = result.replayed ? NO_CHAIN : step.chain;
  if (result.replayed) resetMeasureReckoning();
  const receipt = result.outcome === 'win' && score?.mills.length ? winReceipt(beats) : null;
  const settled = toBig(result.state.scoreExact || result.state.score);
  const before = prior && prior.phase === 'playing' && prior.round === result.state.round
    ? prior.scoreExact || String(prior.score)
    : session.shownScore;
  if (result.state.endless && bareMill(score, result.snapshot.board, result.state.engravings) && noteSecrets('figure')) oweLeaf(playlog.freshLeaf = 'figure');
  if (!result.replayed && score && recordsReckoning(result, beats)) {
    session.reckoning = {
      beats,
      board: result.snapshot.board,
      ...(result.snapshot.turns ? { turns: result.snapshot.turns } : {}),
      before,
      after: settled.toString(),
      total: score.exact,
      round: result.state.round,
      action: session.actionCount,
      motion: result.motion,
      mastery: { ...result.state.mastery },
    };
    if (target > 0n && toBig(score.exact) >= 2n * target) {
      playlog.greatAction = { round: result.state.round, total: score.exact };
      const book = keptBook();
      marked = inscribe(book, result.state, session.reckoning);
      if (marked) bookSaved = saveBook(book);
    }
    if (!result.state.lesson && !session.debug) {
      noteAction(session.reckoning, result.state.boardId);
      noteStars(FORMATION_IDS.filter((id) => result.state.formationCounts[id] > 0));
    }
    if (score.exact === result.state.highestExact && score.exact !== '0' && score.exact !== session.bestReckoning?.total) {
      session.bestReckoning = session.reckoning;
    }
  }

  // The stone itself: its nature's own knock, a swap's crossing, a glide's length, a ghost's breath.
  const feel = feelOf(prior, result);
  const kind = result.motion.kind;
  if (kind === 'place' || kind === 'exchange') sound.place(tier, feel);
  else if (slides(kind)) sound.move(tier, feel);
  else if (kind === 'invert') sound.reveal('legendary', 3);
  else if (kind === 'altar' || kind === 'transmute') sound.reveal('rare', 2);
  else sound.discard();
  const drawn = drawnRarity(prior, result);
  const drawTimer = drawn ? later(() => sound.draw(drawn), 150) : undefined;
  if (kind === 'invert') {
    // The Smaragdine Tablet: the stones lift, turn half a circle and settle before anything scores.
    // The turn is a hold like any stone's settling: the tempo shortens it, and a hurry sets the stones down.
    const turning = view.invert(Math.round(1150 * holdScale()));
    paint();
    await outlast(turning.done, turning.finish);
    view.jolt(0.6);
  } else {
    paint();
    if (session.flight) await sleep(session.flight.ms);
    else await hold(slides(kind) ? 170 : 140);
  }

  if (session.turnHold) {
    // The stone has landed: its ring turns, and only then does anything score.
    session.turnHold = null;
    session.pop = null;
    sound.ring(result.motion.turned!.ring);
    paint();
    await hold(480);
  }

  if (step.event === 'hold') {
    session.chainHeld = true;
    if (session.chain >= 2) {
      sound.hold(session.chain);
      view.hold(session.chain, heldLine(session.chain));
    }
  } else if (step.event === 'resume') {
    session.chainHeld = false;
    if (session.chain >= 2) sound.resume(session.chain);
  } else if (step.event === 'break') breakChain();

  const at: Playback = {
    board: geometry(), tier, level, target, result, cursor: toBig(before),
    summary: { names: [], points: 0n }, line: 0, lines: beats.filter(b => b.kind === 'mill').length,
    beat: 0, last: null, chainEnd: step.chain.length, hops: 0, touch: 0, stoneFactors: 0, heard: new Set(),
  };
  counterStart(at.cursor);
  // The moment the counter passes the target: narrow, clear, or overwhelming.
  if (toBig(before) < target && settled >= target && target > 0n) {
    const kind = crossingOf(settled, target);
    counter.watch = { at: target, fire: () => { view.crossTarget(kind); sound.cross(kind); } };
  }
  if (score && score.mills.length > 0) {
    // The placement animation also owns transform. Release it before the
    // first scoring lift, even when the placed stone plays first.
    session.pop = null;
    // The persistent tier colours the timbre; the physical answer (notes, jolt, rivets) is the action's own.
    sound.mill({ double: score.double, tier, surge: reading.share, count: score.mills.length,
      color: score.mills[0].color, reformed: score.mills.some(m => m.reformed) });
    if (level >= 4) sound.rattle(Math.min(1, 0.15 + reading.weight * 0.8));
    const notes = notesOf(level, tier);
    if (notes) view.notes(noteKindOf(level), notes);
    const jolt = joltOf(level, tier);
    if (jolt) view.jolt(jolt);
    if (level >= 5) {
      view.spin(level >= 6 ? 3 : 1);
      view.popRivet();
    }
    session.surge = surgeTier(level);
    if (level >= 3 && !result.outcome && !result.replayed && settled < target &&
        showProgressNote(shownTier(tier, level), (result.state.seed ^ (session.actionCount * 2654435761)) >>> 0, reading.share)) {
      const remaining = target - settled;
      session.quip = `${pts(remaining)} ${remaining === 1n ? 'point' : 'points'} to target`;
    }
    session.awake = beats.some((beat) => beat.kind === 'instrument' || (beat.kind === 'mill' && beat.instrument));
    // A long action, or a staged one, which takes its time: the table says it can be hurried.
    session.hurryHint = !brief() && (lengthOf(beats) >= 10 || level >= STAGED);
  }

  // The music draws back a little while a scoring action is reckoned, further for the very largest.
  if (score && score.mills.length > 0) music.duck(level >= 5 ? 0.55 : 0.75);
  // What the action taught is said once it has resolved, after the counter (below).
  for (const beat of beats) {
    if (beat.kind === 'mastery') continue;
    if (receipt?.folded.has(beat)) {
      await lightRelics(beat, at);
      if (beat.kind === 'money') sound.coins(Math.min(6, beat.gains.length));
      continue;
    }
    await playBeat(beat, at);
    if (ENGRAVED) await readHeading();
  }
  // A staged action's last line has been read: its standing figures give way.
  session.links = undefined;
  if (level >= STAGED) view.fade(STANDING);
  payPluck();
  // A link that carried the chain past three ends the action on a cadence, not a cut.
  if (links > 0 && session.chain >= 3) {
    sound.resolve(session.chain, level);
    view.resolveChain(session.chain);
  }
  // Played briefly, the effects beyond the lines are said once, together, in the middle of the board.
  if (at.summary.names.length) {
    // Below the banner and the quip, clear of the Crescendo's figure above them.
    await scoreNotice(50, 69, `${[...new Set(at.summary.names)].join(' · ')}\n+${pts(at.summary.points)}`, 'summary', 1500);
    paint();
  }

  if (score?.double && !brief() && !receipt) {
    session.glow = score.mills.map((mill) => ({ id: mill.millId, color: mill.color }));
    paint();
    await pace(220);
  }
  // The counter has been taking the points in as they arrived; it is let finish, or, played briefly or
  // hurried, rolled once from wherever it stood. Either way it ends on the exact score. A Measure that
  // Last Rites begins again waits for its count too: the failed figure is read before the score goes
  // back to the fresh Measure's.
  await settleCounter(at.cursor, ENGRAVED || !!result.outcome || !!result.replayed);
  music.duck(1);
  if (at.cursor !== settled && !result.replayed) console.warn(`Reckoning ended on ${at.cursor}, score is ${settled}`);
  const taught = beats.find((beat): beat is MasteryBeat => beat.kind === 'mastery');
  if (ENGRAVED && session.quip && !brief() && !result.outcome) await readScore(session.quip);
  if (taught) {
    await lightRelics(taught, at);
    if (receipt?.folded.has(taught)) {
      session.ledgerGlowUntil = performance.now() + 1400;
      later(() => paint(), 1450);
    } else await playMastery(taught);
  }
  if (marked && !brief() && !receipt) {
    await readScore('“That one goes in the book.”', 'Shopkeeper · New mark in the ledger', 1450);
  }
  if (ENGRAVED && result.replayed) {
    sound.reveal('legendary', 2);
    await readScore(RELIC_DEFS['last-rites'].name, 'Measure replayed with 5 extra actions', 1800);
  }

  // The finishing chord and the verdict land together on the settled figure.
  if (score?.mills.length && level >= 5) {
    if (!brief() && level === 5) view.jolt(.42, true);
    view.culminate(level);
    sound.culminate(level);
  }
  if (result.outcome === 'win') {
    sound.win(strain.tier);
    session.celebrating = true;
    const award = score ? toBig(score.exact || score.points) : 0n;
    const multiple = target > 0n ? award * 100n / target : 0n;
    const fraction = String(multiple % 100n).padStart(2, '0').replace(/0+$/, '');
    const headline = multiple >= 200n
      ? `${pts(multiple / 100n)}${fraction && multiple < 100000n ? '.' + fraction : ''}× target`
      : 'Target reached';
    if (receipt && (marked || receipt.details)) session.receipt = { marked, details: receipt.details };
    verdict(headline, score);
    paint();
    await holdVerdict(level);
  } else if (result.outcome === 'lose') {
    sound.lose();
    verdict(result.state.actions > 0 ? 'No move remains' : 'Out of actions', score);
    paint();
    await holdVerdict(level);
  }

  // An Attempt left during playback must not bring the old table back.
  if (owner !== attempt) throw cancelled;
  // A skip during placement can finish before the replacement stone's delayed cue.
  if (session.hurry) window.clearTimeout(drawTimer);
  settleAction(result, prior?.actions);
  // A line now two compatible stones and an open point: traced faintly, with a quiet harmonic.
  if (!score?.mills.length && result.motion.kind !== 'discard' && result.motion.to != null && session.game?.phase === 'playing') {
    const forming = formingLines(session.game, result.motion.to);
    if (forming.length) {
      view.forming(forming);
      sound.prepare(forming.length);
    }
  }
}

/** The table at rest after an action: the record of a kept Measure, the right screen, the score as it stands. */
/** `before` is how many actions the Measure had before this one: the last-action sound plays on the step down to one. */
function settleAction(result: ActionResult, before?: number) {
  if (pendingChain) {
    session.chain = pendingChain.length;
    session.chainHeld = pendingChain.held;
    session.bestChain = Math.max(session.bestChain, session.chain);
    pendingChain = null;
  }
  checkpoint = null;
  session.animating = false;
  paceLevel = 2;
  music.duck(1);
  session.hurry = false;
  session.hurryHint = false;
  session.snap = null;
  // The quip stays a moment after control returns; it no longer holds the table while it is read.
  const quip = result.outcome ? null : session.quip;
  clearFx();
  const serial = session.actionCount;
  if (quip) {
    session.quip = quip;
    later(() => {
      if (session.actionCount !== serial || session.quip !== quip) return;
      session.quip = null;
      paint();
    }, 1400);
  }
  // The surge glows on a moment after the action, then the apparatus settles back to the build's own tier.
  if (session.surge) {
    const glow = 700 + session.surge * 350;
    later(() => {
      if (session.actionCount !== serial || !session.surge) return;
      session.surge = 0;
      paint();
    }, glow);
  }
  // A kept Measure: its record lies over the board it was kept on, before the way up to the Workshop.
  if (result.outcome === 'win') openRecord();
  const was = session.screen;
  session.screen = closingScreen(session.game);
  if (session.screen !== 'play') session.menu = null;
  // Last Rites begins the Measure again from the start: like any fresh Measure, its count starts from
  // the new score, and it has no last action and no crescendo yet.
  if (result.replayed) {
    counterStop();
    resetAfterRites();
  }
  // A counter still taking in the last points finishes on its own, on the exact score; control does not wait for it.
  if (!counterBusy()) session.shownScore = session.game?.scoreExact || String(session.game?.score ?? 0);
  paint();
  // The record of the Attempt opens at its head, as every screen does, not where the table was scrolled to.
  if (session.screen !== was && session.screen !== 'play') window.scrollTo(0, 0);
  // One action left, as control comes back: the last peg, once. Not when the action ended the Measure,
  // and not again until the count has risen and come back down.
  const game = session.game;
  if (game?.phase === 'playing' && session.screen === 'play' && game.actions === 1 && (before ?? 0) > 1) later(() => { if (!session.animating) sound.lastAction(); }, 120);
  if (!ENGRAVED && result.replayed) announceRites();
}

function announceRites() {
  sound.reveal('legendary', 2);
  view.floatAt(50, 40, `${RELIC_DEFS['last-rites'].name} · Measure replayed with 5 extra actions`, 'action', 3000);
}

/**
 * The action that kept or lost the Measure, shown before its record covers the board. The figures of
 * the reckoning clear away; every line the action scored on stays lit; the banner gives the verdict
 * and, beneath it, what this action alone brought.
 */
function verdict(word: string, score: ActionResult['score']) {
  view.fade();
  session.banner = word;
  const total = score ? toBig(score.exact || score.points) : 0n;
  session.bannerNote = total > 0n ? `${session.celebrating ? '' : 'This action '}+${pts(total)}` : null;
  session.glow = score?.highlight.map((line) => ({ id: line.millId, color: line.color })) ?? [];
  session.lit = [];
  session.hot = null;
  session.quip = null;
  session.shake = false;
}

/** The table holds on the verdict for as long as the tempo and the action ask. A press hurries it. */
function holdVerdict(level: Level): Promise<void> {
  return session.hurry ? Promise.resolve() : sleep(verdictOf(session.settings.tempo, level));
}

interface Playback {
  board: BoardGeometry;
  tier: Tier;
  /** The action's place in the reward hierarchy (src/intensity.ts). */
  level: Level;
  target: bigint;
  result: ActionResult;
  /** The exact figure the odometer is heading for: the score before, plus every beat so far. */
  cursor: bigint;
  /** Played briefly, the effects beyond the lines are gathered here and said once. */
  summary: { names: string[]; points: bigint };
  /** Beats played so far: each comes a little sooner than the last. */
  beat: number;
  line: number;
  lines: number;
  /** The kind of the beat played last, so a run of resonance hops is cleared for once, not hop by hop. */
  last: Beat['kind'] | null;
  chainEnd: number;
  hops: number;
  /** Activations counted so far, for the ascending voicing of the stones. */
  touch: number;
  stoneFactors: number;
  /** Relics already heard this action: each is struck once. */
  heard: Set<RelicId>;
}

const pts = (value: bigint) => formatPoints(value.toString());

/** Something kept beyond the points: growth, money, an action given back. */
function keptBeyondPoints(result: ActionResult): boolean {
  return !!result.extraActions?.length || !!result.refunded || !!result.circlet || !!result.compass || !!result.motion?.compass || !!result.phoenix;
}

/** How a beat's own points weigh, capped by the action it belongs to. */
function beatLevel(points: bigint, at: Playback): Level {
  const share = ratio(points, at.target);
  const own: Level = share >= 2 ? 6 : share >= 1 ? 5 : share >= 0.35 ? 4 : share >= 0.1 ? 3 : 2;
  return Math.max(2, Math.min(at.level, own)) as Level;
}

/** Points leave the board for the counter: a bead travels, and the counter takes them in when it lands. */
function send(at: Playback, x: number, y: number, points: bigint) {
  if (points <= 0n || brief()) return;
  const level = beatLevel(points, at);
  const travel = motionStill() ? 0 : view.deliver(x, y, level);
  scheduleLanding(at.cursor, travel, level);
}

/*
 * The counter. It no longer stops the reckoning at every beat: it chases the points as they land, one
 * continuous roll that is retargeted each time something arrives, and the beats go on meanwhile. It
 * never shows a figure the rules did not reach, and it never counts down.
 */
const counter = {
  goal: 0n,
  from: 0n,
  start: 0,
  ms: 1,
  frame: 0,
  /** When the last landing will have finished rolling. */
  due: 0,
  timers: [] as number[],
  watch: null as { at: bigint; fire: () => void } | null,
  /** Where the action ends, while its last points are still coming in after control has returned. */
  final: null as bigint | null,
};

function counterStart(value: bigint) {
  // A target the last action crossed but the counter had not yet reached is still marked on the way up.
  const owed = counter.watch;
  counterStop();
  counter.goal = value;
  counter.due = 0;
  counter.watch = owed && toBig(session.shownScore) < owed.at && value >= owed.at ? owed : null;
  // A counter overtaken while it was still rolling is brought to where the last action left it.
  if (toBig(session.shownScore) !== value) rollCounter(value, 140);
}

function counterBusy(): boolean {
  return counter.frame !== 0 || counter.timers.length > 0;
}

function counterStop() {
  for (const timer of counter.timers) window.clearTimeout(timer);
  counter.timers = [];
  if (counter.frame) cancelAnimationFrame(counter.frame);
  counter.frame = 0;
  counter.final = null;
}

function scheduleLanding(goal: bigint, travel: number, level: Level) {
  const owner = attempt;
  const roll = Math.round(rollOf(level) * (session.settings.tempo === 'measured' ? 1.3 : 1));
  counter.due = Math.max(counter.due, performance.now() + travel + roll);
  const serial = session.actionCount;
  const land = () => {
    counter.timers = counter.timers.filter((timer) => timer !== handle);
    if (owner !== attempt || serial !== session.actionCount) return;
    rollCounter(goal, roll);
    view.receive(level);
    sound.land(level);
  };
  let handle = 0;
  if (travel > 0) {
    handle = window.setTimeout(land, travel);
    counter.timers.push(handle);
  } else land();
}

function rollCounter(goal: bigint, ms: number) {
  if (goal > counter.goal) counter.goal = goal;
  // Under stilled motion the counter does not roll: it is set to the figure the points have reached.
  if (motionStill() || session.hurry) {
    if (counter.frame) cancelAnimationFrame(counter.frame);
    counter.frame = 0;
    session.shownScore = counter.goal.toString();
    view.roll(session.shownScore);
    watchCrossing(counter.goal);
    return;
  }
  counter.from = toBig(session.shownScore);
  counter.start = performance.now();
  counter.ms = Math.max(1, ms);
  if (!counter.frame) counter.frame = requestAnimationFrame(counterStep);
}

function counterStep(now: number) {
  counter.frame = 0;
  const t = (now - counter.start) / counter.ms;
  const value = rolled(counter.from, counter.goal, t);
  session.shownScore = value.toString();
  view.roll(session.shownScore);
  watchCrossing(value);
  if (t < 1) counter.frame = requestAnimationFrame(counterStep);
}

function watchCrossing(value: bigint) {
  const watch = counter.watch;
  if (!watch || value < watch.at) return;
  counter.watch = null;
  watch.fire();
}

/**
 * The end of an action's count. Played in full, control returns as soon as the beats are done: the
 * last beads land and the counter finishes its roll while the next move is being chosen. A kept or
 * lost Measure waits for the count, so its word comes after the figure. Played briefly, one roll.
 * Every way ends on the exact score.
 */
async function settleCounter(goal: bigint, wait: boolean) {
  if (!brief() && !motionStill()) {
    const left = counter.due - performance.now();
    if (!wait) {
      // A last word in case a bead was lost (a hurried press between landings): the figure is made exact.
      const serial = session.actionCount;
      const owner = attempt;
      const handle = window.setTimeout(() => {
        counter.timers = counter.timers.filter((timer) => timer !== handle);
        if (owner !== attempt || serial !== session.actionCount) return;
        if (toBig(session.shownScore) !== goal) rollCounter(goal, 120);
        watchCrossing(goal);
      }, Math.max(0, left) + 30);
      counter.timers.push(handle);
      counter.final = goal;
      return;
    }
    if (left > 0) await sleep(left);
  }
  counterStop();
  if (toBig(session.shownScore) !== goal) await animateScore(goal, true);
  else paint();
  watchCrossing(goal);
}

/** The steps of the lamp: a great action quickens as it goes, so the count rises in pitch and speed. */
function noteKindOf(level: Level): NoteKind {
  if (level >= 6) return 'flourish';
  if (level === 5) return 'run';
  if (level === 4) return 'beamed';
  if (level === 3) return 'quaver';
  return 'crotchet';
}

/** What the hand and ear feel of the stone just played: its nature and rarity, the brass under it, a swap, a glide, a ghost. */
function feelOf(prior: GameState | null, result: ActionResult): Feel {
  const motion = result.motion;
  if (!motion || motion.kind === 'discard') return {};
  const stone = allStones(result.state).find((entry) => entry.id === motion.stoneId)
    ?? (motion.to != null ? result.state.board[motion.to] : null);
  const nature = stone ? intrinsicOf(stone) : undefined;
  const board = boardOf(result.state.boardId, result.snapshot?.turns);
  const point = motion.to == null ? undefined : board.points[motion.to];
  const feel: Feel = {
    pan: point ? (point.x - 50) / 100 : 0, ring: point?.ring,
    nature,
    rarity: stone ? stone.rarity ?? rarityOf(intrinsicOf(stone)) : undefined,
    engraved: motion.to != null && (result.state.engravings?.[motion.to]?.length ?? 0) > 0,
  };
  if ((motion.kind === 'move' || motion.kind === 'pull') && motion.from != null && motion.to != null) {
    const near = board.neighbors[motion.from]?.includes(motion.to);
    if (!near) {
      const a = board.points[motion.from];
      const b = board.points[motion.to];
      const step = Math.min(...board.neighbors[motion.from].map((pos) => Math.hypot(board.points[pos].x - a.x, board.points[pos].y - a.y)).filter((d) => d > 0), 12);
      feel.distance = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / step));
    }
    const was = prior?.board[motion.to];
    feel.swap = !!was && !was.spectral;
    feel.ghost = !!result.state.board[motion.from]?.spectral;
  }
  return feel;
}

/**
 * Lines through a point that now hold two stones that could close together, with the third point open
 * and usable. Read from the board as it stands with the rules' own color test; it decides nothing.
 */
function formingLines(game: GameState, pos: number): number[] {
  const board = boardNow(game);
  const closed = closedNow(game);
  const wilds = temporaryWilds(game);
  const out: number[] = [];
  board.mills.forEach((mill, id) => {
    if (!mill.includes(pos)) return;
    const open = mill.filter((point) => !game.board[point]);
    if (open.length !== 1 || mill.some(point => closed.has(point))) return;
    const stones = mill.map((point) => game.board[point] ?? game.board[pos]);
    if (stones.some((stone) => !stone || stone.spectral)) return;
    const wildAt = mill.map((point) => point === open[0] || wildAtPoint(game.board[point], game.engravings?.[point], wilds, true, false));
    if (winningColor(stones, wildAt)) out.push(id);
  });
  return out;
}

// Consecutive activations of the same stone need a visible release between
// strikes. Otherwise both paints leave the same highlight on the board.
async function releaseStone() {
  session.hot = null;
  paint();
  await hold(120);
}

/** One running figure per engraved mill. Stone strikes build the base,
 * then each relic turns the same wheel. The last hit holds the exact award. */
async function strikeMill(beat: Extract<Beat, { kind: 'mill' }>, at: Playback, bell: boolean) {
  if (session.hurry) return;
  const lastLine = ++at.line === at.lines;
  // A long chain can carry a modest line. Give it weight without changing its artwork.
  const weight = at.level === 4 && session.chain >= 12 ? 5 : at.level;
  const timing = millTiming(weight, lastLine);
  const seal = view.millSeal(beat, at.level, brief() ? 0 : holdScale(), at.line, at.lines);
  const steps = cascadeOf(beat);
  const flatTotal = beat.flats.reduce((sum, flat) => sum + toBig(flat.exact ?? flat.amount), 0n);
  const separate = steps[0].value === beat.raw && (beat.bonusIndex != null || beat.flats.some(flat => flat.relic));
  const bonusIndex = separate ? beat.bonusIndex : undefined;
  const endsOnBonus = bonusIndex === beat.flats.length - 1;
  const flatLabel = (flat: typeof beat.flats[number]) =>
    flat.label + ' ' + (flat.amount >= 0 ? '+' : '') + pts(toBig(flat.exact ?? flat.amount));
  const flats = separate ? flatLabel(beat.flats.at(-1)!) :
    beat.flats.length > 1 ? `Bonuses ${flatTotal >= 0 ? '+' : ''}${pts(flatTotal)}` : flatsText(beat);
  const fast = session.settings.tempo === 'brisk';
  try {
    if (!brief()) {
      const touches = gather(beat.touches, fast ? 6 : 9);
      let subtotal = 0n;
      for (const [i, touch] of touches.entries()) {
        if (session.hurry) return;
        if (session.hot === touch.stoneId) {
          await releaseStone();
          if (session.hurry) return;
        }
        session.hot = touch.stoneId;
        paint();
        const scales = stoneSteps(touch, (fast ? 4 : 7) - at.stoneFactors);
        // Only the current stone grows. The seal keeps the running line total.
        const base = scales[0]?.before ?? touch.amount;
        const mark = scales.length || (touch.count === 1 && touch.scales) ? 'Stone' : touch.mark ?? '';
        sound.stoneNote(touch.color, at.touch++, at.board.points[touch.position].x, touch.quiet);
        seal.strike(subtotal + base, `${mark} +${pts(base)}`.trim(), 'stone', 'stones');
        await hold((scales.length ? 440 : timing.stone) * quicken(i, .75));
        for (const step of scales) {
          if (session.hurry) return;
          sound.multiply(Number(step.factor), at.stoneFactors, at.level);
          seal.strike(subtotal + step.value, `${step.label} · +${pts(step.value)}`, 'factor', 'stones');
          await hold(560 * quicken(at.stoneFactors++, .52));
        }
        subtotal += touch.amount;
      }
      session.hot = null;
      paint();
      // Strike each formation in its own right, even among relic and instrument
      // additions. The running subtotal, not the bonus, goes on to the factors.
      if (separate) {
        for (const [i, flat] of beat.flats.entries()) {
          if (session.hurry) return;
          const amount = toBig(flat.exact ?? flat.amount);
          subtotal += amount;
          if (i === bonusIndex) {
            seal.bonus(subtotal);
            sound.clack(at.line);
            await hold(620);
            continue;
          }
          if (flat.relic) strikeRelic(flat.relic, at, 50, 50);
          if (i === beat.flats.length - 1 && steps.length === 1) break;
          if (!amount) continue;
          seal.strike(subtotal, flatLabel(flat), 'stone', 'flat' + i);
          await pace(360 * quicken(i, .55));
        }
      } else if (steps.length > 1 && (flats || steps[0].value !== subtotal)) {
        seal.strike(steps[0].value, flats || 'Subtotal', 'stone', 'flats');
        await hold(timing.subtotal);
      }
    }
    const factors = !brief() && steps.length > 1;
    const awards = factors ? steps.slice(1) : [steps[0]];
    for (const [i, step] of awards.entries()) {
      if (session.hurry) return;
      const last = i === awards.length - 1;
      const windup = last && !brief() ? timing.windup : 0;
      if (step.relic) {
        strikeRelic(step.relic, at, 50, 50);
        if (bell && step.relic === 'the-ninth-bell') sound.bell();
      }
      if (step.breakthrough) sound.breakthrough(step.factor - 1, true);
      else if (factors) sound.multiply(step.factor, i, at.level);
      if (factors) {
        const label = step.label === beat.name + ' Breakthrough' ? 'Breakthrough' : step.label;
        seal.strike(step.value, `${label} ${step.mark}`, last ? 'finish' : 'factor', 'factor' + i, windup);
      } else if (brief() && bonusIndex != null) {
        seal.bonus(beat.points, true);
      } else if (endsOnBonus) {
        seal.strike(beat.points, 'Line total', 'finish', '', windup);
      } else {
        seal.strike(beat.points, brief() ? 'Points' : flats || 'Points', 'finish',
          brief() ? '' : separate ? 'flat' + (beat.flats.length - 1) : 'flats', windup);
      }
      if (windup) {
        await hold(windup);
        if (session.hurry) return;
        seal.land();
      }
      if (last && at.level >= 3) {
        view.jolt(.22 + at.level * .08);
        view.notes(noteKindOf(at.level), at.level);
      }
      await hold(brief() ? 620 : last ? timing.finish - windup : timing.factor * quicken(i, .5));
    }
  } finally {
    seal.remove();
    session.shake = false;
    session.hot = null;
  }
}

/** A board award has its own breakthrough. It never multiplies the preceding stones. */
async function strikeFormation(beat: Extract<Beat, { kind: 'formation' }>, at: Playback) {
  if (session.hurry) return;
  const quick = brief();
  const seal = view.millSeal(beat, at.level, quick ? 0 : holdScale());
  try {
    if (!quick && beat.points > 0n) {
      view.jolt(at.level >= 5 ? 0.8 : 0.45);
      view.notes(noteKindOf(Math.max(4, at.level) as Level), 5);
      if (beat.id === 'reflection') sound.figure('reflection');
      else sound.mill({ double: true, tier: Math.max(3, at.tier) as Tier, surge: 1, count: 2 });
      if (beat.breakthrough > 1) {
        seal.bonus(beat.base);
        await hold(700);
        if (session.hurry) return;
        sound.breakthrough(beat.breakthrough - 1, true);
      }
    }
    seal.bonus(beat.points);
    await hold(quick ? 820 : Math.max(1100, millTiming(at.level, true).finish));
  } finally {
    seal.remove();
  }
}

function strikeRelic(id: RelicId, at: Playback, x: number, y: number) {
  session.flash = [id];
  if (!at.heard.has(id) && at.level >= 3 && id !== 'the-ninth-bell') sound.relic(RELIC_DEFS[id].rarity);
  at.heard.add(id);
  paint();
  if (!motionStill()) view.tether(id, x, y);
}

async function lightRelics(beat: Beat, at: Playback) {
  session.flashMajor = at.level >= 4 && ratio(pointsOf(beat), at.target) >= .25 ? beat.relics : [];
  session.flash = brief() ? beat.relics : [];
  if (brief() || !beat.relics.length) return;
  // Defer to the line itself when its individual additions and factors are shown.
  const deferred = new Set<RelicId>();
  if (beat.kind === 'mill' && (ENGRAVED || at.level >= 3 || beat.breakthrough > 1)) {
    const steps = cascadeOf(beat);
    for (const step of steps) if (step.relic) deferred.add(step.relic);
    if (ENGRAVED && steps[0].value === beat.raw) {
      for (const flat of beat.flats) if (flat.relic) deferred.add(flat.relic);
    }
  }
  for (const id of new Set(beat.relics)) {
    if (brief() || deferred.has(id)) continue;
    if (at.heard.has(id)) { session.flash = [id]; continue; }
    strikeRelic(id, at, 50, 50);
    if (beat.relics.length > 1) await pace(225 * quicken(at.heard.size - 1, .65));
  }
}

/** One beat of the reckoning on the table: light, float, and the points sent on to the counter. */
async function playBeat(beat: Beat, at: Playback) {
  const quick = brief();
  const board = at.board;
  const stage = staged(at);
  // Deep in a long action each beat comes a little sooner than the last; a great action is given a
  // little more room at its start, for anticipation, and its later beats do not run together.
  const scale = paceOf(at.level) * quicken(at.beat++, stage ? 0.6 : undefined);
  // Staged, a line or a formation clears the figures of the one before; a run of resonance is
  // cleared for at its first hop and then gathers, hop by hop. A bonus or the instrument, said in the
  // middle of the board, clears only what still stands there; rising figures leave on their own.
  // Illuminate the particular replay or last resonance hop that is paying now.
  session.links = undefined;
  if (at.result.score && (beat.kind === 'resonance' || beat.kind === 'mill')) {
    const kind = beat.kind === 'resonance' ? 'thread' : beat.relics.includes('the-silver-diptych') ? 'silver-diptych' : 'opposition';
    if (beat.relics.includes(kind === 'thread' ? 'the-invisible-thread' : `the-${kind}`)) {
      session.links = awardLinks(at.result.score, board).filter(link => link.kind === kind && link.to === board.mills[beat.millId]);
    }
  }
  const previous = at.last;
  at.last = beat.kind;
  if (beat.kind !== 'resonance') at.hops = 0;
  if (stage && previous) {
    if (beat.kind === 'mill' || beat.kind === 'formation' || (beat.kind === 'resonance' && previous !== 'resonance')) view.fade();
    else if (beat.kind === 'bonus' || beat.kind === 'instrument') view.fade(STANDING);
  }
  // The Ninth Bell rings once an action, with the first line its ×4 multiplied.
  const bell = !quick && beat.kind === 'mill' && !at.heard.has('the-ninth-bell') && beat.multipliers.some((mult) => mult.relic === 'the-ninth-bell');
  // Clear the last pulse before a bonus takes over the board. Light
  // resonance relics only once the incoming path is in place below.
  const pulse = beat.kind === 'resonance' || beat.kind === 'aftershock';
  if (pulse || previous === 'resonance' || previous === 'aftershock') {
    session.banner = session.bannerNote = null;
    session.shake = false;
    session.lit = [];
    session.glow = [];
    session.flash = [];
  }
  if (!pulse) await lightRelics(beat, at);
  const deliver = (x: number, y: number) => {
    const points = pointsOf(beat);
    at.cursor += points;
    send(at, x, y, points);
  };
  switch (beat.kind) {
    case 'mill': {
      await connect([beat.millId], beat.color, at.tier);
      session.banner = ENGRAVED ? null : beat.shout;
      session.bannerNote = ENGRAVED ? null : at.lines > 1 && beat.name === STONE_SCORE
        ? FORMATION_DEFS[beat.formation].name
        : masteryLine(beat.mastery, beat.bonus, beat.breakthrough, beat.formation === 'double' && doubleArms(at.result.score).length > 1);
      session.shake = beat.formation === 'double';
      // A wild junction can connect partners of different colors.
      session.glow = [beat.millId, ...beat.joins, ...beat.leaves].map(id => ({
        id, color: at.result.score?.highlight.find(line => line.millId === id)?.color ?? beat.color,
      }));
      if (!quick) figureOf(beat, at);
      if (!quick && (beat.formation === 'exchange' || beat.formation === 'bridge')) sound.figure(beat.formation);
      session.lit = [...new Set(beat.hits.map((hit) => hit.position))];
      paint();
      if (ENGRAVED) {
        await strikeMill(beat, at, bell);
        deliver(50, 50);
        return;
      }
      if (!quick) {
        // A long run of retriggers is gathered to one float per stone; the total is unchanged. A great
        // action's activations click upward in pitch and quicken as they go.
        const fast = session.settings.tempo === 'brisk';
        const touches = gather(beat.touches, fast ? 6 : 9);
        let i = 0;
        for (const touch of touches) {
          if (session.hurry) break;
          if (session.hot === touch.stoneId) {
            await releaseStone();
            if (session.hurry) break;
          }
          session.hot = touch.stoneId;
          const point = board.points[touch.position];
          const scales = stoneSteps(touch, (fast ? 4 : 7) - at.stoneFactors);
          const amount = `+${pts(scales[0]?.before ?? touch.amount)}`;
          const tone = touch.quiet ? 'quiet' : touch.royal ? 'royal' : touch.color;
          const label = (touch.count > 1 || !touch.scales) && touch.mark ? `${touch.mark} ${amount}` : amount;
          sound.stoneNote(touch.color, at.touch++, point.x, touch.quiet);
          view.floatAt(point.x, point.y, label, `${tone} touch`);
          paint();
          // Leave enough time for the lift even late in a brisk Spectrum.
          if (scales.length) await pace(340 * scale * quicken(i));
          else await hold(150 * quicken(i, .75));
          i++;
          for (const step of scales) {
            if (session.hurry) break;
            view.fade('.touch');
            sound.multiply(Number(step.factor), at.stoneFactors, at.level);
            view.floatAt(point.x, point.y, `${step.label} · +${pts(step.value)}`, `${tone} touch`);
            await pace(560 * quicken(at.stoneFactors++, .52));
          }
        }
        session.hot = null;
        paint();
      }
      const center = millCenter(beat.millId, board);
      const own = beatLevel(beat.points, at);
      const tone = own >= 4 ? 'surge' : 'gold';
      // A notable line works its multipliers out where it stands: subtotal, each factor, the new value.
      // A breakthrough always does: it is the formation's own beat.
      const steps = cascadeOf(beat);
      const cascade = !quick && steps.length > 1 && (at.level >= 3 || beat.breakthrough > 1);
      const flats = flatsText(beat);
      const mults = cascade ? '' : multipliersLabel(beat);
      // Staged, the stones' own figures are gathered into the line's, a moment after the last of them,
      // and its sums and factors stand beside it until the next line clears them.
      if (stage) {
        await pace(140);
        view.fade('.touch');
      }
      const held = stage ? ' stand' : '';
      const life = stage ? 6000 : undefined;
      if (!quick && flats) await scoreNotice(center.x, center.y - (mults || cascade ? 11 : 5), flats, `detail${held}`, life);
      if (!quick && mults) await scoreNotice(center.x, center.y - 3, mults, `mult${held}`, life);
      if (cascade) {
        const figure = await playCascade(steps, center, at, tone, stage, bell);
        paint();
        deliver(center.x, center.y + 7);
        if (stage) {
          await pace(readOf(at.level));
          figure.release(tone, 700);
        } else await pace(90 * scale);
        return;
      }
      if (bell) ringBell();
      // Played briefly there is nothing above it, so the line's figure sits on the line itself.
      await scoreNotice(center.x, quick ? center.y : center.y + 7, pts(beat.points), `${tone}${held}`, life);
      paint();
      deliver(center.x, center.y + 7);
      await pace(stage ? readOf(at.level) : 90 * scale);
      return;
    }
    case 'formation': {
      const ring = beat.id === 'perfect-ring' && beat.ring != null ? board.rings[beat.ring] : null;
      const color = at.result.score?.mills[0]?.color ?? 'red';
      const lines = ring ? [...ring] : beat.mills.length ? beat.mills : (at.result.score?.mills.map(mill => mill.millId) ?? []);
      await connect(lines, color, at.tier);
      session.shake = true;
      if (ring) session.glow = ring.map((id) => ({ id, color }));
      // Light just this pair or set, even when a single action completed several.
      if (beat.mills.length) {
        const shown = at.result.score?.highlight ?? [];
        session.glow = beat.mills.map(id => ({ id, color: shown.find(line => line.millId === id)?.color ?? color }));
      }
      if (!quick) {
        view.figure(beat.id, lines);
        if (ring) sound.flourish(4);
      }
      if (ENGRAVED) {
        paint();
        await strikeFormation(beat, at);
        session.shake = false;
        deliver(50, 50);
        return;
      }
      session.banner = FORMATION_DEFS[beat.id].shout;
      session.bannerNote = masteryLine(beat.mastery, String(beat.base), beat.breakthrough, false);
      const held = stage ? ' stand' : '';
      if (quick) gist(at, beat.name, beat.points);
      else if (beat.breakthrough > 1) {
        // The award, then its breakthrough as a beat of its own.
        await scoreNotice(50, 38, `${beat.name} +${pts(beat.base)}`, `surge${held}`, stage ? 6000 : undefined);
        view.jolt(at.level >= 5 ? 0.8 : 0.45);
        sound.mill({ double: true, tier: Math.max(3, at.tier) as Tier, surge: 1, count: 2 });
        paint();
        await pace(260 * scale);
        await scoreNotice(50, 30, `Breakthrough ×${beat.breakthrough}  +${pts(beat.points)}`, 'breakthrough', 1500);
        view.notes(noteKindOf(Math.max(4, at.level) as Level), 6);
        sound.breakthrough(beat.breakthrough - 1, true);
      } else {
        await scoreNotice(50, 38, `${beat.name} +${pts(beat.points)}`, `surge${held}`, stage ? 6000 : undefined);
        view.jolt(at.level >= 5 ? 0.8 : 0.45);
        view.notes(noteKindOf(Math.max(4, at.level) as Level), 5);
        if (beat.id === 'reflection') sound.figure('reflection');
        else sound.mill({ double: true, tier: Math.max(3, at.tier) as Tier, surge: 1, count: 2 });
      }
      paint();
      deliver(50, 38);
      await pace(stage ? readOf(at.level) : (beat.id === 'perfect-ring' ? 320 : 240) * scale);
      return;
    }
    case 'resonance': {
      const chain = session.chain + 1;
      const timing = ENGRAVED && !quick && at.level >= 4 && at.chainEnd >= 8
        ? resonanceTiming(chain, at.chainEnd, at.hops++) : null;
      if (timing?.breath) await hold(timing.breath);
      await connect(beat.path, beat.color, at.tier);
      // An Aqueduct or a wild junction can connect differently colored mills.
      session.glow = beat.path.map(id => ({
        id, color: at.result.score?.highlight.find(line => line.millId === id)?.color ?? beat.color,
      }));
      session.lit = [beat.position];
      await lightRelics(beat, at);
      // Keep all contributing medals lit together, including on later hops
      // when their individual sounds and tethers have already played.
      session.flash = beat.relics;
      const center = millCenter(beat.millId, board);
      const source = beat.aqueduct ? 'Resonance · The Aqueduct'
        : beat.relics.includes('the-invisible-thread') ? RELIC_DEFS['the-invisible-thread'].name : 'Resonance';
      if (quick) {
        gist(at, source, beat.points);
        if (beat.road > 0n) gist(at, RELIC_DEFS['the-long-road'].name, beat.road);
      } else {
        session.banner = source.toUpperCase();
        session.bannerNote = null;
        session.shake = beat.rising;
        if (timing) await readScore(`+${pts(beat.points)}`, null, timing.read);
        else await scoreNotice(center.x, center.y, `+${pts(beat.points)}`, beat.rising ? 'rising' : 'resonance');
        if (beat.road > 0n) await scoreNotice(center.x, center.y + 8, `${RELIC_DEFS['the-long-road'].name} +${pts(beat.road)}`, 'detail');
      }
      paint();
      deliver(center.x, center.y);
      // Staged, the resonance travels hop by hop where it can be followed.
      await pace((beat.rising ? 170 : 120) * (stage ? 1.8 : 1) * scale);
      return;
    }
    case 'aftershock': {
      // A distance tie goes to the lower mill id, not the last pulse shown.
      session.glow = [{ id: beat.millId, color: beat.color }];
      await lightRelics(beat, at);
      const center = millCenter(beat.millId, board);
      if (quick) gist(at, RELIC_DEFS.aftershock.name, beat.points);
      else {
        session.banner = RELIC_DEFS.aftershock.name.toUpperCase();
        session.bannerNote = null;
        await scoreNotice(center.x, center.y + 8, `${RELIC_DEFS.aftershock.name} +${pts(beat.points)}`, 'rising');
        view.jolt(at.level >= 4 ? 0.6 : 0.3);
        sound.pulse(at.result.score?.resonance.length ?? 1, true);
      }
      paint();
      deliver(center.x, center.y + 8);
      await pace(150 * (stage ? 1.8 : 1) * scale);
      return;
    }
    case 'bonus': {
      const first = !keptBook().ledgerSigned;
      const page = beat.page && !quick ? view.ledgerPage(beat.page, first, session.settings.tempo === 'brisk') : null;
      if (page && beat.page) {
        try {
          sound.page();
          await pace(225);
          for (const [i, entry] of beat.page.entries()) {
            if (brief()) break;
            page.enter(i);
            sound.stoneNote(entry.color, i, i < 5 ? 30 : 70, false);
            await pace(125 - i * 5);
          }
          page.total();
          await pace(490);
          page.stamp();
          if (!brief()) {
            sound.clack(9);
            if (first) {
              const book = keptBook();
              book.ledgerSigned = true;
              bookSaved = saveBook(book);
            }
          }
          deliver(50, 70);
          await pace(first ? 2100 : 800);
          page.turn();
          if (!brief() && !motionStill()) {
            sound.page();
            await pace(360);
          }
        } finally {
          page.remove();
        }
        return;
      }
      const label = beat.relics.includes('equilibrium') ? `${beat.label} ×${EQUILIBRIUM_FACTOR}` : beat.label;
      let from = { x: 50, y: 44 };
      if (quick) gist(at, label, beat.points);
      else if (beat.position != null) {
        from = board.points[beat.position];
        session.hot = at.result.score?.returning?.stoneId ?? null;
        session.banner = beat.label.toUpperCase();
        session.bannerNote = null;
        sound.pulse(2, false);
        await scoreNotice(from.x, from.y, `${beat.label} +${pts(beat.points)}`, 'resonance');
      } else {
        await scoreNotice(from.x, from.y, `${label} +${pts(beat.points)}`, 'gold');
      }
      paint();
      deliver(from.x, from.y);
      await pace(200 * scale);
      if (beat.position != null && session.hot) await releaseStone();
      return;
    }
    case 'instrument': {
      const score = at.result.score;
      session.awake = true;
      session.glow = beat.mills.map((id) => ({
        id,
        color: score?.mills.find((mill) => mill.millId === id)?.color
          ?? score?.highlight.find((mill) => mill.millId === id)?.color
          ?? 'red',
      }));
      if (quick) gist(at, beat.label, beat.points);
      else {
        session.banner = beat.label.toUpperCase();
        session.bannerNote = null;
        await scoreNotice(50, 30, `${beat.label} +${pts(beat.points)}`, 'surge');
        view.jolt(0.4);
        sound.pulse(beat.mills.length, false);
      }
      paint();
      deliver(50, 30);
      await pace(160 * scale);
      return;
    }
    case 'growth': {
      // Growth is pinned beside the stone, not thrown up like points, and it has its
      // own rising interval rather than the sound of points.
      for (const grown of beat.stones) {
        // A stone in the hand has no point: its tag is pinned at the board's foot, by the drawer.
        const point = grown.position != null ? board.points[grown.position] : grown.slot != null ? { x: 50, y: 99 } : { x: 50, y: 50 };
        if (grown.slot != null) session.hot = grown.stoneId;
        const why = grown.sources.map((source) => `${source.label} ${source.amount > 0 ? '+' : ''}${source.amount}`).join(' · ');
        // Towards the middle of the board, so it never covers the line's own figure.
        await scoreNotice(point.x, point.y > 50 ? point.y - 11 : point.y + 11, `${grown.temporary ? 'Ghost base' : 'base'} ${grown.before} → ${grown.after}\n${why}`, 'growth', 1800);
      }
      // A relic's own growth is pinned by its medallion in the rack: what it now adds to every later mill and replay.
      for (const gain of beat.relicGains ?? []) {
        const text = `+${gain.total - gain.amount} → +${gain.total}\n${RELIC_DEFS[gain.relic].name}`;
        if (ENGRAVED) await readScore(text);
        else view.pin(gain.relic, text, 1800);
      }
      if (!quick) sound.grow();
      paint();
      await pace(240);
      return;
    }
    case 'mastery':
      // Played on its own once the action has resolved (`playMastery`).
      return;
    case 'money': {
      // The Malachite offer already showed this income, even if the player passed.
      if (beat.shownInOffer) {
        if (quick || motionStill()) return;
        const positions = new Set(beat.gains.flatMap(gain => gain.position == null ? [] : [gain.position]));
        if (positions.size) {
          const duration = Math.round(850 * holdScale());
          view.glowIncome(positions, duration);
          await sleep(duration);
        }
        return;
      }
      if (ENGRAVED) {
        sound.coins(Math.min(6, Math.max(1, beat.gains.length)));
        const sources = [...new Set(beat.gains.map(gain => gain.source))];
        await readScore(`+$${beat.total}`, sources.length <= 3 ? sources.join(' · ') : 'To the purse', 850);
        return;
      }
      if (!quick && beat.gains.length <= 8) {
        for (const gain of beat.gains) {
          if (gain.position == null) continue;
          const point = board.points[gain.position];
          await scoreNotice(point.x, point.y + 8, `${gain.source} +$${gain.amount}`, 'coin');
        }
      }
      await scoreNotice(50, 14, `+$${beat.total}`, 'purse');
      sound.coins(Math.max(1, Math.min(6, beat.gains.length)));
      paint();
      await pace(180);
      return;
    }
    case 'fate': {
      for (const place of beat.spent) await floatOnStone(board, place.position, 'Burnt out', 'detail');
      for (const place of beat.absorbed) await floatOnStone(board, place.position, 'Absorbed', 'detail');
      for (const place of beat.fadedGhosts ?? []) await floatOnStone(board, place.position, 'Ghost shattered', 'detail');
      for (const place of beat.shattered) await floatOnStone(board, place.position, beat.relics.includes('black-testament') ? 'Shattered · returns next Measure' : 'Shattered forever', 'detail');
      for (const place of beat.spared) await floatOnStone(board, place.position, 'Sanctuary: it stays', 'detail');
      for (const place of beat.returned) await floatOnStone(board, place.position, `${RELIC_DEFS['second-life'].name}: it returns`, 'detail');
      paint();
      await pace(220);
      return;
    }
    case 'silent': {
      for (const id of beat.lines) {
        const center = millCenter(id, board);
        await scoreNotice(center.x, center.y, 'Silent', 'ash');
      }
      paint();
      await pace(220);
      return;
    }
    case 'seals': {
      session.banner = beat.opened.length === 1 ? 'A SEAL OPENS' : 'THE SEALS OPEN';
      session.bannerNote = null;
      for (const seal of beat.opened) {
        const point = board.points[seal.pos];
        await scoreNotice(point.x, point.y - 6, `${SEAL_DEFS[seal.kind].name} opens`, 'ash');
      }
      sound.page();
      paint();
      await pace(380);
      return;
    }
    case 'geodes': {
      session.banner = beat.opened.length === 1 ? 'A GEODE OPENS' : 'THE GEODES OPEN';
      session.bannerNote = beat.opened.map(geodeReward).join(' · ');
      for (const { position, nature, amount } of beat.opened) {
        await floatOnStone(board, position, `${INTRINSIC_DEFS[nature].name} · +${amount} base value`, 'detail');
      }
      sound.page();
      paint();
      await pace(420);
      return;
    }
    case 'cracked': {
      for (const pos of beat.positions) await floatOnStone(board, pos, 'Cracked', 'ash');
      paint();
      await pace(160);
      return;
    }
    case 'vanished': {
      for (const pos of beat.positions) {
        const point = board.points[pos];
        await scoreNotice(point.x, point.y, 'Vanished', 'ash');
      }
      paint();
      await pace(320);
      return;
    }
    case 'auspice': {
      // The point that favored the action answers first, in gilt, and an extra action is a verdigris peg.
      for (const boon of beat.boons) {
        // Money is sounded and credited once, with the other purse gains.
        if (ENGRAVED && boon.actions === 0 && boon.money > 0) continue;
        const point = board.points[boon.pos];
        const def = AUSPICE_DEFS[boon.kind];
        await scoreNotice(point.x, point.y - 4, `${def.name} ${def.short}`, boon.actions > 0 ? 'action' : 'purse', 1500);
      }
      if (!quick) sound.reveal('uncommon', 1);
      paint();
      await pace(quick ? 80 : 240);
      return;
    }
    case 'action': {
      session.awake = beat.source === 'automaton' || session.awake;
      if (beat.source === 'kaleidoscope') {
        if (!quick) {
          session.banner = RELIC_DEFS['the-kaleidoscope'].name.toUpperCase();
          session.bannerNote = null;
        }
        await scoreNotice(50, quick ? 81 : 36, `+${beat.count} actions`, 'action', 1700);
        if (!quick) sound.reveal('rare', 2);
        paint();
        await pace(240);
        return;
      }
      if (!quick) {
        session.banner = 'Action returned';
        session.bannerNote = null;
      }
      await scoreNotice(50, quick ? 81 : beat.source === 'automaton' ? 30 : 36, beat.source === 'automaton' ? 'The Automaton returns an action' : `${RELIC_DEFS[beat.relics[0]].name} +${beat.count} ${beat.count === 1 ? 'action' : 'actions'}`, 'action', 1500);
      paint();
      await pace(200);
      return;
    }
    case 'equilibrium': {
      await scoreNotice(50, 38, `Equilibrium · later scores ×${EQUILIBRIUM_FACTOR}`, 'gold', 1600);
      paint();
      await pace(quick ? 120 : 240);
      return;
    }
    case 'free': {
      // Written by the pegs, in the ink extra actions use: the discard took none.
      await scoreNotice(50, quick ? 81 : 84, `Free: ${RELIC_DEFS['the-wastebasket'].name}`, 'action', 1400);
      paint();
      await pace(quick ? 120 : 220);
      return;
    }
    case 'painted': {
      session.hot = beat.stoneId;
      const label = RELIC_DEFS.painter.name;
      const change = painterResult(beat.dye);
      if (!quick) sound.reveal('uncommon', 1);
      if (ENGRAVED) await readScore(label, change, 1650);
      else {
        paint();
        await scoreNotice(50, 81, `${label}\n${change}`, 'wild', 1650);
        await pace(quick ? 120 : 240);
      }
      session.hot = null;
      return;
    }
    case 'brushed': {
      session.hot = beat.stoneId;
      await scoreNotice(50, quick ? 81 : 88, `${RELIC_DEFS['the-limners-brush'].name}: the drawn stone is wild`, 'wild', 1500);
      if (!quick) sound.reveal('rare', 1);
      paint();
      await pace(quick ? 120 : 240);
      session.hot = null;
      return;
    }
    case 'circlet':
    case 'compass':
      await scoreNotice(50, quick ? 81 : 74, RELIC_DEFS[beat.kind === 'compass' ? 'the-compass' : 'the-circlet'].name + ' · ' + beat.message, 'growth', 1600);
      if (beat.drawn) view.flareBag();
      paint();
      await pace(quick ? 120 : 240);
      return;
    case 'phoenix': {
      const count = beat.returned.length;
      if (!quick) {
        session.banner = RELIC_DEFS['the-phoenix'].name.toUpperCase();
        session.bannerNote = null;
      }
      await scoreNotice(50, quick ? 74 : 44, `${count} ${count === 1 ? 'stone returns' : 'stones return'} to the bag\nbase +${beat.amount} each`, 'growth', 1900);
      view.flareBag();
      if (!quick) sound.reveal('legendary', count);
      paint();
      await pace(quick ? 160 : 420);
      return;
    }
  }
}

/**
 * A line's multipliers worked out in place: the subtotal, then each factor stamped above it as the
 * figure is struck again with the new value. A large factor is preceded by a short freeze, and a relic's
 * factor is fetched from its medal. The figures are the scorer's own steps (`cascadeOf`), exact.
 */
async function playCascade(steps: CascadeStep[], center: { x: number; y: number }, at: Playback, tone: string, keep = false, bell = false): Promise<Tally> {
  const figure = view.tally(center.x, center.y + 7, pts(steps[0].value), tone);
  // Kept, the stamps stand as long as the figure does, and the caller lets it go once it is read.
  const markLife = keep ? 6000 : undefined;
  const roll = session.settings.tempo === 'measured' ? 260 : 170;
  for (let i = 1; i < steps.length; i++) {
    if (session.hurry) break;
    const step = steps[i];
    const big = step.factor >= 3 || (i === steps.length - 1 && at.level >= 5);
    if (big) await pace(at.level >= 5 ? 150 : 90);
    if (step.relic) {
      strikeRelic(step.relic, at, center.x, center.y + 7);
    }
    if (bell && step.relic === 'the-ninth-bell') ringBell();
    figure.stamp(step.mark, i - 1, step.factor >= 10 ? 4 : step.factor >= 4 ? 3 : step.factor >= 2 ? 2 : 1, markLife);
    if (step.breakthrough) {
      // The formation's own secret: named above the figure, with its seal.
      // Above the line, or below it when the line runs along the board's top edge.
      view.floatAt(center.x, center.y < 22 ? center.y + 17 : center.y - 4, `${step.label} ${step.mark}`, 'breakthrough', 1300);
      sound.breakthrough(step.factor - 1, true);
      await pace(120);
    } else sound.multiply(step.factor, i - 1, at.level);
    await figure.roll(steps[i - 1].value, step.value, brief() ? 0 : Math.round(roll * quicken(i - 1)));
  }
  // Hurried part-way, the figure is struck once with the line's own total.
  const last = steps[steps.length - 1].value;
  await figure.roll(last, last, 0);
  if (!keep) figure.release(tone, 900);
  return figure;
}

/** The Ninth Bell, struck as its ×4 falls on the line: its name across the table, and the bell itself. */
function ringBell() {
  session.banner = RELIC_DEFS['the-ninth-bell'].name.toUpperCase();
  session.bannerNote = null;
  sound.bell();
  paint();
}

/**
 * The engraved board has one notification slot. Its lifetime belongs to
 * playback, so leaving the Attempt cancels the wait and a hurry can finish
 * it without leaving a timer over the verdict or the next action.
 */
async function readHeading(ms = 850) {
  if (!session.banner) return;
  if (!session.hurry) {
    paint();
    await hold(ms);
  }
  session.banner = null;
  session.celebrating = false;
  session.bannerNote = null;
  session.shake = false;
  paint();
}

async function readScore(text: string, note: string | null = null, ms = 0) {
  // A named bonus with a value reads as a single strike.
  if (session.banner && !session.bannerNote && !note) {
    if (!text.toUpperCase().startsWith(session.banner.toUpperCase())) note = session.banner;
    session.banner = null;
  }
  await readHeading();
  if (session.hurry) return;
  session.banner = text;
  session.bannerNote = note;
  await readHeading(ms || Math.min(1800, 500 + text.length * 24));
}

async function scoreNotice(x: number, y: number, text: string, tone: string, life?: number) {
  if (!ENGRAVED) return view.floatAt(x, y, text, tone, life);
  if (tone.startsWith('detail') || tone.startsWith('mult')) {
    for (const line of text.split('\n')) await readScore(line);
  } else await readScore(text);
}

/**
 * What an action taught, once it has resolved: a quiet tick for practice earned, and for a level
 * reached (by practice or a relic's grant) a larger "Mastery increased" with the bonus it brings.
 * Several formations are said together in one float. The Ledger's key glows a moment after.
 */
async function playMastery(beat: MasteryBeat) {
  // As the Ledger reads it: The Hollow silences the Corpus Hermeticum for the Measure in play.
  const game = session.game;
  const rosetta = !!game && rosettaDoubles(game.relics, game.phase, game.challenge?.measure, game.memory.relicsSpent) ? copies(game.relics, 'the-rosetta-stone') : 0;
  const rises = new Map<FormationId, { from: number; to: number; relics: RelicId[] }>();
  for (const gain of beat.practice) if (gain.to > gain.from) rises.set(gain.id, { from: gain.from, to: gain.to, relics: [] });
  for (const grant of beat.granted) {
    const held = rises.get(grant.id);
    if (held) rises.set(grant.id, { from: held.from, to: Math.max(held.to, grant.to), relics: [...held.relics, grant.relic] });
    else rises.set(grant.id, { from: grant.from, to: grant.to, relics: [grant.relic] });
  }
  const ticks = beat.practice.filter((gain) => gain.to === gain.from);
  session.ledgerGlowUntil = performance.now() + (rises.size ? 2600 : 1400);
  later(() => paint(), rises.size ? 2650 : 1450);
  if (rises.size) {
    const lines = [...rises].map(([id, rise]) => {
      const bonus = `${signed(exactFormationBonus(id, rise.from, rosetta))} → ${signed(exactFormationBonus(id, rise.to, rosetta))}${id === 'double' ? ' per line' : ''}`;
      const by = rise.relics.length ? ` · ${[...new Set(rise.relics)].map((relic) => RELIC_DEFS[relic].name).join(', ')}` : '';
      return `${FORMATION_DEFS[id].name} ${roman(rise.from)} → ${roman(rise.to)} · ${bonus}${by}`;
    });
    sound.mastery([...rises.values()].reduce((sum, rise) => sum + rise.to - rise.from, 0));
    if (ENGRAVED) {
      for (const line of lines) await readScore('Mastery increased', line, 1500);
    } else {
      view.floatAt(50, 44, `MASTERY INCREASED\n${lines.join('\n')}`, 'mastery-up', 2600);
    }
  }
  if (ticks.length) {
    const lines = ticks.map((gain) => `+${gain.earned} practice · ${FORMATION_DEFS[gain.id].name} ${gain.practice}/${gain.need} toward ${roman(practiceToward(beat, gain))}`);
    if (!rises.size) sound.practice();
    if (ENGRAVED) {
      for (const line of lines) await readScore(line, null, 1000);
    } else view.floatAt(50, rises.size ? 64 : 60, lines.join('\n'), 'practice', 1700);
  }
  paint();
  await pace(rises.size ? 560 : 140);
}

// An arm claimed by a board formation earns no Double Mill bonus or flash.
function doubleArms(score: ActionResult['score']) {
  return score?.mills.filter(mill => mill.formation === 'double').map(mill => mill.millId) ?? [];
}

/**
 * The line beneath a formation's banner: the mastery it was played at, the bonus that brought and its
 * breakthrough. Empty when the action does not say.
 */
function masteryLine(level: number | null, bonus: number | string, breakthrough: number, perLine: boolean): string | null {
  if (level == null) return breakthrough > 1 ? `Breakthrough ×${breakthrough}` : null;
  const parts = [`Mastery ${roman(level)}`];
  if (toBig(bonus) !== 0n) parts.push(`${signed(bonus)}${perLine ? ' a line' : ''}`);
  if (breakthrough > 1) parts.push(`Breakthrough ×${breakthrough}`);
  return parts.join(' · ');
}

function signed(amount: number | string | bigint): string {
  if (typeof amount === 'bigint') return amount < 0n ? `−${-amount}` : `+${amount}`;
  if (typeof amount === 'string') return (amount.startsWith('-') ? '−' : '+') + formatPoints(amount.replace(/^-/, ''));
  return amount < 0 ? `−${Math.abs(amount)}` : `+${amount}`;
}

/**
 * A formation's own figure on the grooves: a Simple Mill pulses; a Linked Mill's light runs into the
 * partner it scored with; a Restoration rekindles; a Double Mill lights both lines at once; an Exchange
 * carries light from the line abandoned to the line made; a Bridge lights the two mills it joined.
 */
function figureOf(beat: Extract<Beat, { kind: 'mill' }>, at: Playback) {
  switch (beat.formation) {
    case 'double':
      view.figure('double', doubleArms(at.result.score));
      return;
    case 'linked':
      view.figure('linked', [beat.millId], beat.joins);
      return;
    case 'exchange':
      view.figure('exchange', [beat.millId], beat.leaves);
      return;
    case 'bridge':
      view.figure('bridge', [beat.millId], beat.joins);
      return;
    default:
      if (isDirectFormation(beat.formation)) view.figure(beat.formation, [beat.millId]);
  }
}

/** Played briefly: an effect beyond the lines joins the one summary said at the end. */
function gist(at: Playback, name: string, points: bigint) {
  at.summary.names.push(name);
  at.summary.points += points;
}

async function floatOnStone(board: BoardGeometry, pos: number | null, text: string, tone: string) {
  const point = pos != null ? board.points[pos] : { x: 50, y: 50 };
  await scoreNotice(point.x, point.y + 9, text, tone);
}

/** A line's flat bonuses on the table: the two largest by name, any others as one sum. The sheet keeps them all. */
function flatsText(beat: Extract<Beat, { kind: 'mill' }>): string {
  const gist = flatsGist(beat.flats);
  const sign = (amount: number, exact?: string) => (amount >= 0 ? '+' : '') + pts(toBig(exact ?? amount));
  const lines = gist.shown.map((flat) => `${flat.label} ${sign(flat.amount, flat.exact)}`);
  if (gist.restCount) lines.push(`${gist.restCount} more ${sign(gist.rest)}`);
  return lines.join('\n');
}

function multipliersLabel(beat: Extract<Beat, { kind: 'mill' }>): string {
  return [
    ...beat.multipliers.map((mult) => `${bareLabel(mult.label)} ×${mult.factor}`),
    ...(beat.boost ? [`${beat.boost.label.replace(/^The /, '')} +${beat.boost.percent}%`] : []),
    ...beat.penalties,
  ].join('\n');
}

function roman(n: number): string {
  const table: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  let left = Math.max(0, Math.floor(n));
  for (const [value, mark] of table) {
    while (left >= value) {
      out += mark;
      left -= value;
    }
  }
  return out || '0';
}

/** One more link in the Crescendo: a string a step higher, and the screen answers. */
async function connect(lines: number[], color: MillColor, tier: Tier) {
  session.chain += 1;
  session.chainHeld = false;
  session.bestChain = Math.max(session.bestChain, session.chain);
  const chain = session.chain;
  const milestone = milestoneAt(chain);
  // Immediate tempo keeps milestones and the last pluck. A manual skip counts links silently.
  if (!brief() || milestone) {
    sound.pluck(chain, tier);
    session.owedPluck = null;
  } else session.owedPluck = { chain, tier };
  if (milestone) sound.flourish(chain);
  view.crescendo({ mills: lines, color, chain, milestone, trace: !brief() });
  if (ENGRAVED && milestone) await readScore(`Crescendo · ${chain} notes`, milestone);
  paint();
  // A milestone gets its freeze; an ordinary link a gap that shortens as the chain runs on.
  const pause = milestone ? hitStop(chain) : linkGap(chain);
  if (pause) await pace(pause);
}

/** Played briefly, the last link of a burst is plucked once the burst is counted. */
function payPluck() {
  const owed = session.owedPluck;
  session.owedPluck = null;
  if (owed) sound.pluck(owed.chain, owed.tier);
}

/** A second action that connects nothing lets the strings go slack. */
function breakChain() {
  const held = session.chain;
  session.chain = 0;
  session.chainHeld = false;
  if (held >= 2) {
    sound.slack(held);
    view.slack(held, slackLine(held));
  }
  paint();
}

/**
 * Debug: play a whole chain on random lines, then let it go. A demonstration leaves the Attempt as it
 * found it: its own Crescendo, the longest the closing record keeps, and no hurry left behind.
 */
async function crescendoDemo() {
  const game = session.game;
  if (!game || game.phase !== 'playing' || session.animating) return;
  const owner = attempt;
  const kept = { chain: session.chain, held: session.chainHeld, best: session.bestChain };
  session.animating = true;
  session.chain = 0;
  session.chainHeld = false;
  paint();
  try {
    const tier = strainOf(game, session.strainOverride).tier;
    const colors: MillColor[] = ['red', 'blue', 'green'];
    for (let i = 0; i < 13; i++) {
      const line = (i * 7) % geometry().mills.length;
      session.glow = [{ id: line, color: colors[i % 3] }];
      await connect([line], colors[i % 3], tier);
      payPluck();
      await sleep(Math.max(260, 560 - i * 18));
    }
    session.glow = [];
    sound.resolve(13, 4);
    view.resolveChain(13);
    await sleep(700);
    breakChain();
    await sleep(900);
  } finally {
    // An Attempt begun meanwhile has its own Crescendo: nothing is given back to it.
    if (owner === attempt) {
      session.chain = kept.chain;
      session.chainHeld = kept.held;
      session.bestChain = kept.best;
      session.glow = [];
      session.hurry = false;
      session.hurryHint = false;
      session.animating = false;
      paint();
    }
  }
}

/**
 * The odometer rolls to an exact figure. Its length follows the tempo; under stilled motion, or
 * once hurried, it is simply set. With `last`, it is the final roll of an Immediate
 * action: one short count from wherever the figures stood.
 */
function animateScore(target: bigint, last = false): Promise<void> {
  const from = toBig(session.shownScore);
  if (from === target) return Promise.resolve();
  const tempo = session.settings.tempo;
  const duration = motionStill() || session.hurry ? 0 : last ? 220 : tempo === 'measured' ? 280 : tempo === 'brisk' ? 150 : 0;
  if (duration === 0) {
    session.shownScore = target.toString();
    session.scorePulse = true;
    paint();
    session.scorePulse = false;
    return Promise.resolve();
  }
  const start = performance.now();
  const owner = attempt;
  return new Promise((resolve, reject) => {
    const step = (now: number) => {
      if (owner !== attempt) return reject(cancelled);
      const t = session.hurry ? 1 : (now - start) / duration;
      session.shownScore = rolled(from, target, t).toString();
      session.scorePulse = false;
      if (t < 1) {
        view.roll(session.shownScore);
        watchCrossing(toBig(session.shownScore));
        requestAnimationFrame(step);
      } else {
        session.shownScore = target.toString();
        session.scorePulse = true;
        paint();
        session.scorePulse = false;
        resolve();
      }
    };
    requestAnimationFrame(step);
  });
}

function storeRun(game: GameState): boolean {
  const { actionCount, purchases } = session;
  const chain = pendingChain?.length ?? session.chain;
  const chainHeld = pendingChain?.held ?? session.chainHeld;
  const bestChain = Math.max(session.bestChain, chain);
  const bestActions = session.bestReckoning ? [session.bestReckoning] : [];
  if (session.bestBeforeMeasure && session.bestBeforeMeasure !== session.bestReckoning) bestActions.push(session.bestBeforeMeasure);
  return slot.save({ game, playlog, chain, chainHeld, bestChain, actionCount, purchases, bestActions, lastAction: session.reckoning ?? undefined });
}

function paintLesson() {
  const g = session.game;
  if (g?.lesson?.effects && !session.animating && !session.menu &&
      (session.screen === 'play' || session.screen === 'cutscene') &&
      !document.querySelector('dialog[open], .lesson-effects')) {
    showLessonEffects(g.lesson.effects, () => {
      if (session.game !== g) return;
      session.game = { ...g, lesson: { ...g.lesson, effects: undefined } };
      paint();
    });
  }
  if (g && workshopStep(g) && session.screen === 'play' && !session.animating &&
      !session.record && !session.menu && !document.querySelector('dialog[open], .lesson-workshop')) {
    workshopLesson(g, next => {
      if (session.game !== g) return;
      const point = next.lesson?.workshop?.point;
      if (point != null && g.lesson?.workshop?.point == null) {
        session.freshMark = point;
        sound.engrave();
      } else sound.page();
      session.game = next;
      paint();
    });
  }
  const hint = g?.lesson && playing() ? lessonHint(g, session.selectedHand) : null;
  let note = document.querySelector<HTMLElement>('#lesson-note');
  if (!hint && !note) return;
  if (!note) {
    note = document.createElement('aside');
    note.id = 'lesson-note';
    note.setAttribute('role', 'status');
    document.body.prepend(note);
  }
  note.hidden = !hint && !(g?.lesson && g.phase === 'playing' && session.animating);
  note.style.visibility = hint ? 'visible' : 'hidden';
  const book = document.querySelector<HTMLButtonElement>('.book-key');
  book?.classList.toggle('lesson-key', !!hint?.openLedger);
  if (hint && note.dataset.hint !== hint.text) {
    note.dataset.hint = hint.text;
    note.textContent = hint.text;
    // On a phone the table's Ledger key can be a screen below the lesson.
    if (hint.openLedger && book) {
      const open = document.createElement('button');
      open.type = 'button';
      open.textContent = 'Open the Ledger';
      open.setAttribute('aria-haspopup', 'dialog');
      open.onclick = () => book.click();
      note.append(' ', open);
    }
  }
  // Use the non-interactive cue layer so seals and stones can't cover the lesson.
  const cues = document.querySelector('.face .point-cues');
  cues?.querySelectorAll('.lesson-point').forEach(ring => ring.remove());
  if (cues && hint?.points) {
    const board = geometry();
    for (const pos of hint.points) {
      if (pos === session.selectedPos) continue;
      const ring = document.createElement('i');
      ring.className = 'lesson-point';
      ring.dataset.pos = String(pos);
      ring.style.left = board.points[pos].x + '%';
      ring.style.top = board.points[pos].y + '%';
      cues.append(ring);
    }
  }
  for (const card of document.querySelectorAll<HTMLElement>('#hand .card')) {
    const index = Number(card.dataset.index);
    const growth = hint?.growthIndex === index;
    card.classList.toggle('lesson-growth', growth);
    card.classList.toggle('lesson-choice', !!hint?.chooseBlue &&
      (hint.growthIndex != null ? growth : g?.hand[index]?.color === 'blue'));
  }
  if (!g?.lesson) note.remove();
}

function updateDepth(next:GameState, action?:ActionResult) {
  if (action) { resolve(action);return; }
  if (session.game?.descent && !next.descent) {
    session.record=null;
    closeSheets();
    if (next.phase === 'defeat') sound.lose();
    else if (next.wager?.outcome==='won') sound.acquire('legendary');
  } else if (next.proposition?.accepted && !session.game?.proposition?.accepted) {
    if ('money' in PROPOSITIONS[next.proposition.kind].reward) sound.coins(4);
    else sound.page();
  } else if (next.descent && !session.game?.descent) sound.page();
  else if (next.descent) sound.lower();
  clearSelection();
  adopt(next);
}

function paint() {
  // Free relics, cull inheritances and resumed choices wait until the Measure record closes.
  if (session.game && session.screen === 'play' && !session.animating && !session.record && !session.picking) {
    const gift = pendingNature(session.game);
    if (gift) session.picking = { kind: 'nature', ...gift, selected: [] };
  }
  if (!trial && session.game) noteEarned(session.game);
  if (!playing() && view.cancelDrag()) clearSelection();
  observe(playlog, session.game);
  // Meet the Shopkeeper before saving so his greeting survives a resumed visit.
  const next = present();
  // Rules return a new state on each move or purchase. Ignore redraws of the same state.
  if (session.game && session.game !== checkpoint) {
    if (trial || storeRun(session.game)) {
      checkpoint = session.game;
      if (!trial && session.game.lesson && session.game.phase === 'defeat') writeFlag('ninefold-opened', false);
      warnedSave = false;
    } else if (!warnedSave && resumable(session.game)) {
      warnedSave = true;
      window.alert(slot.changed()
        ? 'Another tab changed the save. This Attempt will not autosave. Use Save and Quit to keep this version instead.'
        : 'This Attempt could not be saved. Check your storage and use Save and Quit before closing the game.');
    }
  }
  view.paint(next);
  const visible = session.screen==='play' && !session.animating && !session.menu && !session.picking && !session.leaving;
  deeperControls(visible ? session.game : null, !!session.record, updateDepth);
  paintLesson();
  controls.sync(next, playing());
  // The Ledger sits outside the hand and board. Give the player the next
  // legal control after the reveal, a resume or closing the book.
  if (playing() && session.game?.lesson && !document.querySelector('dialog[open]')) {
    const step = lessonStep(session.game);
    const target = step?.kind === 'ledger' ? document.querySelector<HTMLElement>('#lesson-note button')
      : step?.kind === 'place' && session.selectedHand == null ? document.querySelector<HTMLElement>('#hand .lesson-choice') : null;
    if (target && guidedFocus !== target) target.focus({ preventScroll: true });
    guidedFocus = target;
  } else guidedFocus = null;
  // Should the relics' drawings have failed to come, the medallions stand in, and a later paint asks for them
  // again (the shelf waits a little between asks); when they come they take the medallions' places.
  if (LOOK_NEW && relicBookFailed()) void fetchRelicArt();
  followMusic();
}

/**
 * The music follows the practitioner: the study's piece in the study, its pages and the room under it, the table's at the table
 * (under an Omen, its darker twin), the Shopkeeper's once the Workshop is in view (not while the record of the
 * Measure just kept still lies over the table) and over the rewards, the lament on the loss record.
 * The films supply their own audio. The closing victory record is silent. The drums follow how tense the Measure is.
 */
function followMusic() {
  music.scene(musicScene());
  music.intensity(tension());
}

/**
 * How tense the Measure is, for the table's drums: nothing while it is easy, rising as the actions run out
 * short of the target, and raised throughout by the current intensity tier. A Measure
 * kept is at ease again.
 */
function tension(): number {
  const game = session.game;
  if (!game || session.screen !== 'play' || game.phase !== 'playing') return 0;
  const target = toBig(game.targetExact || game.target);
  const score = toBig(game.scoreExact || game.score);
  if (target <= 0n || score >= target) return 0;
  const short = 1 - Math.min(1, ratio(score, target));
  const spent = Math.min(1, Math.max(0, 1 - game.actions / Math.max(1, startingActions(game))));
  const pressure = Math.min(1, 1.7 * short * spent ** 1.5);
  const stir = (strainOf(game, session.strainOverride).tier / 4) * 0.5;
  return 1 - (1 - pressure) * (1 - stir);
}

function toggleMute() {
  session.muted = !session.muted;
  writeFlag('ninefold-mute', session.muted);
  // Off hushes the effects already under way too, as it puts the music away.
  setEffectsMuted(session.muted);
  if (!session.muted) {
    rouse();
    sound.flick();
  }
  music.sync();
  paint();
}

/** The room under the study. */
function downstairs() {
  if (!['title', 'cold-floor'].includes(session.screen)) return;
  // The way down to the Cold Floor is through here, so whoever has his lamp can always come back up.
  if (!bellFinds().open && !hasLamp()) return;
  if (session.screen === 'title') goDown();
  sound.page();
  session.screen = 'downstairs';
  paint();
  window.scrollTo(0, 0);
}

/** Under that, once his lamp is yours. */
function coldFloor() {
  if (!['title', 'downstairs'].includes(session.screen) || !hasLamp()) return;
  sound.toy('stair');
  session.screen = 'cold-floor';
  paint();
  window.scrollTo(0, 0);
}

/** Up from his old board, to wherever it was opened from. */
function leaveFirstGame() {
  if (session.screen !== 'first-game') return;
  sound.toy('return');
  if (gameBelow) {
    session.screen = 'cold-floor';
    paint();
    return;
  }
  toStudy();
  if (concessionDue()) sitWithHim((toy) => sound.toy(toy), coldFloor);
}

/** Through the door in the tablet. */
function enterSchool() {
  if (!['title', 'downstairs', 'codex'].includes(session.screen) || !schoolFinds().open) return;
  sound.page();
  session.screen = 'school';
  paint();
  window.scrollTo(0, 0);
}

function musicScene(): MusicScene | null {
  if (preludeShowing) return null;
  const game = session.game;
  switch (session.screen) {
    case 'title':
    case 'intro':
    case 'select':
    case 'codex':
    case 'settings':
    case 'downstairs':
      return 'study';
    case 'school':
    case 'cold-floor':
    case 'first-game':
      return 'school';
    case 'rewards':
      return 'workshop';
    case 'defeat':
      return 'defeat';
    case 'play':
      // The Workshop's own sound only once the Workshop is on screen, by the view's own test: the game is in
      // the Workshop as soon as a Measure is kept, but the winning action plays out and its record is read
      // at the table first, and the table's music stays with them.
      if (game?.phase === 'shop' && game.shop && !session.animating && !session.record) return 'workshop';
      // A Measure played under an Omen has its own, darker piece, from the Omen's page to the record.
      return game?.challenge?.enabled && game.challenge.measure?.kind === 'omen' ? 'omen' : 'table';
    default:
      return null;
  }
}

/** At the table, or in the Workshop with nothing else under way: the bag and the ledger may be opened. */
function browsing(): boolean {
  const phase = session.game?.phase;
  if (phase === 'playing') return true;
  return phase === 'shop' && !session.picking && !session.leaving && !session.restocking;
}

/** A sale: he snatches the coins, the ware drops down to the instrument. */
function sold(kind: WareKind, offer: number) {
  session.purchases += 1;
  if (session.game) notePurchase(playlog, wareLabel(session.game, kind, offer));
  view.snatch(kind, offer, kind === 'service' ? session.game?.shop?.services[offer] : undefined);
  sound.buy(ENGRAVED);
  paint();
  const game = session.game;
  const stone = kind === 'stock' ? game?.shop?.stock?.[offer]?.stone : null;
  // Each kind of purchase has its own answer: a relic or a stone by its rarity, a service by its work.
  const relic = kind === 'relic' ? game?.shop?.relics[offer]?.id : kind === 'bonus' ? game?.shop?.bonus?.[offer]?.id : null;
  if (relic) later(() => sound.acquire(RELIC_DEFS[relic].rarity), 140);
  else if (stone) later(() => sound.acquire(stone.rarity ?? rarityOf(intrinsicOf(stone))), 140);
  else {
    // A breakthrough is answered by its own seal (`announceStudy`), not the page of a study, and an
    // engraving by the burin as it is cut (`confirmEngraving`), so it is not cut twice (src/cues.ts).
    const work = purchaseWork(kind, game?.shop, offer);
    if (work) later(() => sound.service(work), 140);
  }
  if (game && stone && (stone.rarity ?? rarityOf(intrinsicOf(stone))) === 'legendary') {
    // The stone joins the bag under a new name, so it is the bag he has remarked on, not the offer:
    // otherwise he would greet the same stone again at the next visit.
    for (const owned of allStones(game)) {
      if ((owned.rarity ?? rarityOf(intrinsicOf(owned))) === 'legendary') session.remarked.add(owned.id);
    }
    later(() => speak(voice.line('legendary'), 2600, true), 420);
  } else if (Math.random() < 0.5) {
    // Not every purchase needs a word: browsing should stay quiet.
    later(() => speak(voice.line('bought'), 1900), 420);
  }
}

/**
 * A study or breakthrough bought: a brief card over the counter. A study shows the level and bonus it
 * brought and that the practice already earned is kept; a breakthrough presses its seal and turns the
 * formation's multiplier over, with a fuller sound.
 */
function announceStudy(before: GameState, after: GameState, offer: number) {
  const item = before.shop?.mastery[offer];
  if (!item) return;
  const id = item.id;
  const name = FORMATION_DEFS[id].name;
  const kind = item.type ?? 'study';
  if (kind === 'breakthrough') {
    const was = progressOf(before).breakthroughs[id];
    const now = progressOf(after).breakthroughs[id];
    const factor = breakthroughFactor(now);
    const board = BOARD_FORMATIONS.includes(id);
    later(() => {
      view.learned({
        kind, name, tier: now,
        head: BREAKTHROUGHS[now - 1]?.name ?? 'Breakthrough',
        from: `×${breakthroughFactor(was)}`,
        to: `×${factor}`,
        note: board ? `Every ${name} award ×${factor}` : `Every ${name}${id === 'double' ? ' line' : ''} ×${factor}, stones and bonus alike`,
      });
      sound.breakthrough(now);
    }, 220);
    return;
  }
  const rosetta = copies(before.relics, 'the-rosetta-stone');
  const from = before.mastery[id];
  const to = after.mastery[id];
  const progress = progressOf(after);
  const bonus = studyBonuses(id, from, to, progress.breakthroughs[id], rosetta);
  const need = practiceNeeded(id);
  later(() => {
    view.learned({
      kind, name,
      head: `Mastery ${roman(from)} → ${roman(to)}`,
      from: signed(bonus.from),
      to: `${signed(bonus.to)}${id === 'double' ? ' a line' : ''}`,
      note: `practice ${progress.practice[id]}/${need} toward ${roman(to + 1)}`,
    });
    if (kind === 'advanced') later(() => sound.mastery(STUDY_LEVELS.advanced), 120);
  }, 220);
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
    omen: omenOccasion(game),
    overcame: game.phase === 'shop' && !!game.challenge?.overcome.includes(game.round),
  };
}

/** His greeting for this visit, chosen once when the Workshop opens. */
function arrive(game: GameState): string {
  const key = `${game.seed}:${game.round}:${game.endless}`;
  if (session.visitKey === key && session.greeting) return session.greeting;
  const visit = visitOf(game);
  session.visitKey = key;
  session.peculiar = 0;
  session.fiddles = 0;
  session.bagOpen = false;
  session.ledgerOpen = false;
  session.caseOpen = false;
  const remembered = playlog.keeperLine?.round === game.round ? playlog.keeperLine.text : null;
  const personal = () => keeperGreeting(keptBook(), game,
    playlog.greatAction?.round === game.round ? playlog.greatAction.total : null, playlog.remarkedPairs ??= []);
  const strange = () => {
    const book = keptBook();
    const line = encounter(book, game);
    if (line) bookSaved = saveBook(book);
    return line;
  };
  // What was found and not yet mentioned. It waits for a visit when he has nothing nearer to say, but a leaf
  // already read needs no word from him.
  const found = () => {
    const { freshRoom, freshLeaf } = playlog;
    delete playlog.freshRoom;
    // What he has said is open gets no medal as well, and one that had its medal needs no word: each room is announced once.
    syncLadder(ladder);
    if (freshRoom && ladder.unseen.has(roomKey(freshRoom))) {
      markSeen(ladder, roomKey(freshRoom));
      return THEME_INFO[freshRoom].line;
    }
    delete playlog.freshLeaf;
    return freshLeaf && owedLeaves().includes(freshLeaf) ? LEAF_LINES[freshLeaf] : undefined;
  };
  // Once an Attempt he takes you for somebody else.
  const misname = () => {
    const slip = game.round >= 2 && !game.lesson && !playlog.misnamed ? nextSlip() : undefined;
    if (!slip) return null;
    playlog.misnamed = true;
    noteSecrets(`name:${slip.id}`);
    return slip.line;
  };
  session.greeting = remembered ?? (game.lesson && game.round === 1 ? 'Browse as you please. I have a gift for you before you go.'
    : game.lesson && game.round === 3 ? 'That ends our lesson. Six Measures remain. Surprise me.'
    : personal() ?? found() ?? misname() ?? strange() ?? voice.line(arrivalOccasion(visit)));
  if (!remembered) {
    playlog.keeperLine = { round: game.round, text: session.greeting };
    checkpoint = null;
  }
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

function resetMeasureReckoning() {
  session.reckoning = null;
  session.bestReckoning = session.bestBeforeMeasure;
  session.sheetOpen = false;
}

function visibleReckoning(): Reckoned | null {
  if (session.screen === 'play') return session.reckoning;
  if (session.screen !== 'defeat' && session.screen !== 'victory') return null;
  const best = session.bestReckoning;
  return best && best.total === session.game?.highestExact ? best : null;
}

function present(): Model {
  const reckoning = visibleReckoning();
  const game = session.game;
  // While its record shows, the table holds on the Measure just kept: its board and hand as they stood.
  const kept = recordShowing();
  const board = session.snap?.board ?? kept?.board ?? game?.board ?? [];
  const hand = session.snap?.hand ?? kept?.hand ?? game?.hand ?? [];
  const phase = game?.phase ?? 'none';
  const playingNow = !!game && phase === 'playing' && !session.animating;
  const step = game && lessonStep(game);
  const legal = legalTargets(game, playingNow);
  const blocked = blockedTargets(game, playingNow);
  const preview = previewOf(game, playingNow, legal);
  const relicLines = kept ? { lines: [], notches: [] } : relicLinesOf(game, preview.mills, preview.links);
  const bag = sortStones(game?.bag ?? []);
  const strain = strainOf(game, session.strainOverride);
  return {
    screen: session.screen,
    finale,
    lesson: game?.lesson ? {
      guided: step?.kind === 'place',
      goal: step ? game.lesson.studied : undefined,
      reservedStone: game.round === 1 ? game.lesson.workshop?.stone : undefined,
      showingEffects: !!game.lesson.effects,
    } : undefined,
    parting: game && phase === 'defeat' ? parting(keptBook(), game) : undefined,
    degrees: {
      book: degreeBook, level: game ? game.degree ?? 0 : selectedDegree,
      lines: game?.scoredLines.length ?? 0, unlocked: newDegree, unsaved: unsavedDegree, open: opened(ladder),
    },
    open: opened(ladder),
    canContinue: session.screen === 'title' && !!loadAttempt(),
    muted: session.muted,
    settings: session.settings,
    quickStart: returning && session.settings.quickAttempts,
    workshop: themeShown(session.settings.workshop, earnedRooms, askedRoom),
    workshops: WORKSHOP_THEMES.map((id) => ({ id, earned: earnedRooms.has(id) || askedRoom === id })),
    musicSupplied: session.musicSupplied,
    debug: session.debug,
    playlogShown: balanceChoice !== null || session.debug,
    playlog: playlogCopied,
    seed: game?.seed ?? 0,
    round: game?.round ?? 1,
    beyond: !!game && (game.endless || game.round > 9),
    shownScore: session.shownScore,
    scoreExact: game?.scoreExact ?? session.shownScore,
    // No count without a game (the study's first paint comes before the counter is set up).
    counting: !!game && counterBusy(),
    target: game?.target ?? targetForRound(1),
    targetExact: game?.targetExact ?? String(game?.target ?? targetForRound(1)),
    actions: session.snap?.actions ?? game?.actions ?? 0,
    startActions: game ? startingActions(game) : actionsForRound(1),
    tier: strain.tier,
    level: strain.level,
    strainOverride: session.strainOverride,
    roundsKept: game ? Math.min(9, game.round - 1 + (game.phase === 'shop' || game.phase === 'victory' ? 1 : 0)) : 0,
    freshMark: session.freshMark,
    tempo: session.settings.tempo,
    hurryHint: session.hurryHint && session.animating && !session.hurry,
    reckoning,
    personalBest: !!reckoning && reckoning === session.bestReckoning,
    sheetOpen: session.sheetOpen && !!reckoning && !session.animating,
    caseOpen: session.caseOpen && !session.animating && session.screen === 'play',
    menu: session.screen === 'play' ? session.menu : null,
    quip: ENGRAVED ? null : session.quip,
    chain: session.chain,
    chainHeld: session.chainHeld,
    surge: session.surge,
    greeting: game?.phase === 'shop' && !kept && !session.animating ? session.backLine ?? arrive(game) : null,
    money: session.investmentMoney ?? session.snap?.money ?? game?.money ?? 0,
    freeService: !!game && bargainReady(game),
    startingRelic: game?.startingRelic,
    relics: game?.relics ?? [],
    treasures: game?.treasures,
    relicsSpent: game?.phase === 'playing' ? game.memory.relicsSpent : undefined,
    loan: game?.phase === 'playing' && !kept ? loanOf(game) : undefined,
    figure: game?.phase === 'playing' && !kept ? ashFigure(game, game.scoredLines) : undefined,
    afterimage: game?.phase === 'playing' && !kept ? afterimageOf(game) : undefined,
    millUpgrade: game?.millUpgrade ?? 0,
    engravings: game?.engravings ?? emptyEngravings(geometry()),
    contrastColors: game?.memory.seal,
    aqueducts: game?.aqueducts ?? [],
    wormholes: game?.phase === 'playing'
      ? game.wormholes?.filter(([a, b]) => wormholeOf(game, a) === b) ?? []
      : game?.wormholes ?? [],
    reflections: game && !kept ? reflectionsOn(game, board) : [],
    turns: session.turnHold ?? session.snap?.turns ?? kept?.turns ?? game?.turns,
    turnHeld: !!session.turnHold,
    turning: preview.turning,
    ink: game?.phase === 'playing' && !kept && activeInstrument(game) === 'scribe' ? inkAhead(game.instrument) : [],
    memo: game?.phase === 'playing' && !kept && !game.lesson && activeInstrument(game) === 'automaton' ? memoKey(game.boardId, game.instrument.strokes) : [],
    strokes: strokesOf(game),
    tithes: game?.tithes,
    ovidFaces: [...new Set(Object.values(game?.virtues?.faces ?? {}).flat())],
    compassStone: game?.phase === 'playing' ? game.memory.compassStone : undefined,
    understudies: game?.phase === 'playing' ? game.memory.understudies : undefined,
    moon: game?.phase === 'playing' ? game.memory.moon ?? {} : {},
    lit: session.lit,
    auspices: game?.auspices ?? [],
    waking: preview.waking,
    // A Living Board stone set aside opens on its point, not in hand.
    reserved: game ? openingReserved(game) : [],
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
    swaps: swapTargets(game, legal),
    blocked,
    entryNote: entryNoteOf(blocked),
    scoring: scoringTargets(game, playingNow, legal),
    preview: preview.mills,
    glow: session.glow,
    forecast: preview.forecast,
    echo: preview.echo,
    foretold: preview.foretold,
    ghost: preview.ghost,
    hotStone: session.hot,
    liftId: liftId(game),
    popId: session.pop,
    flight: session.flight,
    flash: session.flash,
    flashMajor: session.flashMajor,
    banner: session.banner,
    bannerNote: session.bannerNote,
    celebrating: session.celebrating,
    receipt: session.receipt,
    ledgerGlow: performance.now() < session.ledgerGlowUntil,
    progress: progressOf(game ?? { mastery: emptyFormationLevels(1) }),
    shake: session.shake,
    animating: session.animating,
    phase,
    bagOpen: session.bagOpen,
    ledgerOpen: session.ledgerOpen,
    mastery: formationLevels(game?.mastery, 1),
    formationCounts: formationLevels(game?.formationCounts, 0),
    boardAwards: game?.phase === 'playing' ? {
      spectrum: game.roundFormationCounts.spectrum ?? 0,
      reflection: game.roundFormationCounts.reflection ?? 0,
      rings: game.ringsAwarded,
    } : undefined,
    holdRound: !!game?.holdRound,
    canEndRound: !!game && game.phase === 'playing' && holdsMeasure(game) && targetReached(game) && !session.animating,
    shop: game?.shop ?? null,
    reservation: game?.reservation,
    lamplit: game ? lamplit(game) : [],
    fires: Math.max(0, bestMark(degreeBook)),
    picking: session.picking,
    restocking: session.restocking,
    leaving: session.leaving,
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
    challenge: challengeOf(game, kept),
    wilds: game ? temporaryWilds(game) : [],
    discardSlip: playingNow && session.selectedHand != null ? discardSlip(game, session.selectedHand) : null,
    curating: session.screen === 'play' ? session.curating : null,
    relicMarks: game && !kept ? { ...relicMarks(game), ...thirtyMarks(game) } : {},
    discards: game?.phase === 'playing' ? game.memory.discards ?? [] : [],
    record: kept && session.record ? {
      measure: kept,
      folded: session.record.folded,
      waiting: session.record.waiting,
      onward: game?.phase === 'victory' ? 'victory' : session.record.review ? 'return' : 'workshop',
      purse: game?.money ?? 0,
      attemptBest: !!game && attemptBest(kept, game),
    } : null,
    recordable: !kept && canReviewBoard(game),
    challengeDump: challengeDump(game),
    metOmens: session.screen === 'codex' ? [...metOmens()] : [],
    tray: playingNow && !kept && !step ? relicTray(game, session.relicMode, session.selectedHand) : null,
    denTray: game?.phase === 'shop' && !kept ? denTray(game, session.sigilFrom, session.sigilOpen) : null,
    inversion: playingNow && session.relicMode?.kind === 'wheel' ? (() => {
      const preview = previewWheel(game, session.relicMode.turn);
      return preview ? { board: preview.board, illegal: [] } : null;
    })() : playingNow && session.relicMode?.kind === 'invert' ? (() => {
      const turned = previewInvert(game);
      return { board: turned.board, illegal: turned.illegal };
    })() : null,
    relicLines,
  };
}

/**
 * Lines the board's grooves do not hold: crooked and empty-seat mills standing or foreseen, and
 * The Scraped Leaf's notches. Read from the engine's own standing lines; nothing is decided here.
 */
function relicLinesOf(game: GameState | null, foreseen: Model['preview'], awards: RelicLink[]): RelicLines {
  if (!game || game.phase !== 'playing') return { lines: [], notches: [], links: session.links };
  const lines = playGeometry(game);
  const base = boardOf(game.boardId).mills.length;
  const drawn: RelicLines['lines'] = [];
  const standing = standingLineColors(game);
  for (const { millId, color } of standing) {
    const points = [...lines.mills[millId]];
    const seat = points.some((pos) => !game.board[pos]);
    if (millId < base && !seat) continue;
    drawn.push({ points, color, kind: seat ? 'seat' : 'crooked', preview: false });
  }
  for (const mill of foreseen) {
    if (mill.id < base || !lines.mills[mill.id]) continue;
    drawn.push({ points: [...lines.mills[mill.id]], color: mill.color, kind: 'crooked', preview: true });
  }
  const relics = activeRelics(game);
  const notches: RelicLines['notches'] = relics.includes('the-palimpsest')
    ? (game.lineColors ?? []).flatMap((colors, id) => (colors?.length && lines.mills[id] ? [{ points: [...lines.mills[id]], colors: [...colors] }] : []))
    : [];
  // Only broken lines need a reminder. Use the other half of the groove so
  // the diamond stays distinct from The Scraped Leaf's permanent notches.
  if (relics.includes('the-philosophers-stone')) {
    for (const [key, color] of Object.entries(game.memory.lastLineColor ?? {})) {
      const id = Number(key);
      if (color && color !== 'trinity' && lines.mills[id] && !game.completedMills.includes(id)) {
        notches.push({ points: [...lines.mills[id]], colors: [color], diamond: true });
      }
    }
  }
  const links = session.animating ? session.links : awards.length || foreseen.length ? awards : inspectionLinks(game, lines, standing);
  return { lines: drawn, notches, links };
}

/** A relic key pressed while a Measure is played. */
function relicKey(game: GameState, relic: TraySource, arg: string) {
  const mode = session.relicMode;
  const toggle = (next: RelicMode) => {
    session.relicMode = mode?.kind === next.kind ? null : next;
    session.selectedPos = null;
    if (next.kind !== 'lodestone' && next.kind !== 'altar') session.selectedHand = null;
    sound.page();
    paint();
  };
  const settle = (result: ActionResult, line: string) => {
    session.relicMode = null;
    if (!result.ok) {
      paint();
      return;
    }
    if (result.motion && result.snapshot) {
      void resolve(result);
      return;
    }
    adopt(result.state, result.outcome === 'win');
    view.floatAt(50, 88, line, 'action', 1600);
  };
  switch (relic) {
    case 'the-silver-purse': {
      const result = buyAction(game);
      if (result.ok) sound.coins(1);
      settle(result, 'The Silver Purse · +1 action');
      return;
    }
    case 'camera-obscura':
    case 'still-point':
    case 'picos-chameleon':
    case 'last-tessera':
    case 'trestle':
      session.selectedHand = session.selectedPos = null;
      session.relicMode = virtueChoice(game, relic, arg, mode);
      sound.page();
      paint();
      return;
    case 'chalk': return toggle({ kind: 'chalk' });
    case 'needle': {
      if (arg === 'mode') return toggle({ kind: 'needle', page: 0 });
      if (mode?.kind !== 'needle') return;
      if (arg.startsWith('draw:')) return settle(pointNeedle(game, arg.slice(5)), 'Compass Needle · Next draw chosen');
      session.relicMode = { kind: 'needle', page: mode.page + (arg === 'next' ? 1 : -1) };
      paint();
      return;
    }
    case 'three-pockets': {
      if (arg === 'mode') return toggle({ kind: 'pockets', slots: [], picks: [] });
      if (mode?.kind !== 'pockets') return;
      const { slots, picks } = mode;
      const [command, value] = arg.split(':');
      const index = Number(value);
      if (command === 'confirm') return settle(discardPockets(game, slots, picks), 'Three Pockets');
      if (command === 'slot' && game.hand[index]) {
        const color = game.hand[index].color;
        const rest = slots.filter(i => i !== index && (color === 'prismatic' || game.hand[i].color !== color));
        session.relicMode = { kind: 'pockets', slots: slots.includes(index) ? rest : [...rest, index], picks: [] };
      } else if (command === 'pick') session.relicMode = { ...mode, picks: [...picks, index] };
      else session.relicMode = { kind: 'pockets', slots: [], picks: [] };
      paint();
      return;
    }
    case 'the-open-book': {
      if (arg === 'mode') return toggle({ kind: 'book', order: [] });
      if (mode?.kind !== 'book' || !arg.startsWith('page:')) return;
      const order = [...mode.order, Number(arg.slice(5))];
      const count = openPages(game).length;
      // The last page has only one place left: the order is complete with it.
      if (order.length >= count - 1) {
        const rest = Array.from({ length: count }, (_, index) => index).filter((index) => !order.includes(index));
        sound.page();
        settle(arrangeBag(game, [...order, ...rest]), 'The Cipher Manuscript · Draw order updated');
        return;
      }
      session.relicMode = { kind: 'book', order };
      sound.page();
      paint();
      return;
    }
    case 'the-retort': return toggle({ kind: 'retort' });
    case 'the-procession': return toggle({ kind: 'procession', lead: null });
    case 'the-lodestone':
      if (session.selectedHand == null) return;
      return toggle({ kind: 'lodestone' });
    case 'the-sacrificial-altar':
      if (arg === 'mode') {
        if (session.selectedHand == null) return;
        return toggle({ kind: 'altar' });
      }
      if (session.selectedHand == null) return;
      settle(sacrificeStone(game, session.selectedHand, Number(arg)), 'The Sacrificial Altar · Gave up a stone to replay the mill');
      return;
    case 'the-black-key': {
      if (arg === 'mode') return toggle({ kind: 'key' });
      const target = keyFromArg(arg);
      if (!target) return;
      const result = unlockAffliction(game, target);
      if (result.ok) sound.reveal('rare', 1);
      settle(result, 'The Black Key · Affliction removed');
      return;
    }
    case 'revolving-door': {
      const turns = wheelTurns(game);
      if (!turns.length) return;
      if (arg === 'mode') return toggle({ kind: 'wheel', turn: turns[0] });
      if (mode?.kind !== 'wheel') return;
      if (arg === 'go') return settle(turnWheel(game, mode.turn), 'Llull’s Wheels · Ring turned');
      if (arg === 'cancel') return toggle(mode);
      const ring = arg === 'next'
        ? (turns.find(t => t.ring > mode.turn.ring) ?? turns[0]).ring : mode.turn.ring;
      const turn = turns.find(t => t.ring === ring && (arg === 'reverse' ?
        t.direction !== mode.turn.direction : t.direction === mode.turn.direction)) ?? turns.find(t => t.ring === ring);
      if (turn) session.relicMode = { kind: 'wheel', turn };
      paint();
      return;
    }
    case 'the-inverted-world':
      if (arg === 'mode') return toggle({ kind: 'invert' });
      if (arg === 'cancel') {
        session.relicMode = null;
        paint();
        return;
      }
      settle(invertWorld(game), 'The Smaragdine Tablet · Stones rotated 180°');
      return;
    case 'the-self-cutting-burin': {
      const [from, to, id] = arg.split(':');
      const result = engraveCopy(game, Number(from), Number(to), id as EngravingId);
      if (result.ok) {
        session.freshMark = Number(to);
        sound.page();
      }
      settle(result, 'The Self-Cutting Burin · an engraving copied');
      return;
    }
    case 'the-great-transmutation': {
      const [offer, pos] = arg.split(':').map(Number);
      settle(transmuteStone(game, offer, pos), 'The Great Work · Stone color changed until the Measure ends');
      return;
    }
    case 'cut': {
      const [command, a, b] = arg.split(':');
      if (command === 'copy') return toggle({ kind: 'copy' });
      if (command === 'swap-source') return toggle({ kind: 'swap-source' });
      if (command === 'reverse') {
        if (mode?.kind === 'reverse' && mode.from !== Number(a)) session.relicMode = null;
        return toggle({ kind: 'reverse', from: Number(a) });
      }
      if (command === 'skip-pull') {
        clearSelection();
        adopt(declineWhirlpool(game), true);
        return;
      }
      if (command === 'chalcedony') settle(chalcedonyStone(game, Number(a)), 'Chalcedony');
      if (command === 'spring') settle(springStone(game, Number(a)), 'The Spring');
      if (command === 'swap') settle(reverseStones(game, Number(a), Number(b)), game.relics.includes('the-reversal') ? RELIC_DEFS['the-reversal'].name : 'The Reversal');
      if (command === 'face' || command === 'clear') {
        session.relicMode = null;
        adopt(chooseCopy(game, command === 'clear' ? undefined : Number(a)));
      }
      return;
    }
    case 'magnetic': {
      const result = pullStone(game, Number(arg));
      if (result.ok) sound.page();
      settle(result, `${game.memory.magnet?.wake ? 'The Wake' : game.memory.magnet?.whirlpool ? 'The Whirlpool' : STONE_DEFS.magnetic.name} · a stone pulled`);
      return;
    }
  }
}

/** A stone on the board pressed while a relic mode waits for one. True when the mode took it. */
function relicPiece(game: GameState, pos: number): boolean {
  const mode = session.relicMode;
  if (!mode) return false;
  if (mode.kind === 'virtue' && mode.relic === 'still-point') return relicSeat(game, pos);
  // A stone the mode cannot use sets the mode aside, like any other mode below.
  if (mode.kind === 'copy' && copySources(game).includes(pos)) {
    relicKey(game, 'cut', 'face:' + pos);
    return true;
  }
  if (mode.kind === 'swap-source' && reversalSteps(game).some(step => step.from === pos)) {
    relicKey(game, 'cut', 'reverse:' + pos);
    return true;
  }
  if (mode.kind === 'reverse' && reversalSteps(game).some(step => step.from === mode.from && step.to === pos)) {
    relicKey(game, 'cut', 'swap:' + mode.from + ':' + pos);
    return true;
  }
  if (mode.kind === 'retort') {
    session.relicMode = null;
    if (!retortTargets(game).includes(pos)) return false;
    void resolve(retortStone(game, pos));
    return true;
  }
  if (mode.kind === 'lodestone' && session.selectedHand != null) {
    session.relicMode = null;
    if (!exchangeTargets(game, session.selectedHand).includes(pos)) return false;
    void resolve(exchangeStone(game, session.selectedHand, pos));
    return true;
  }
  if (mode.kind === 'procession') {
    const leads = new Set(processionSteps(game).map((step) => step.lead));
    if (!leads.has(pos)) {
      session.relicMode = null;
      return false;
    }
    session.relicMode = { kind: 'procession', lead: mode.lead === pos ? null : pos };
    session.selectedPos = null;
    paint();
    return true;
  }
  // Any other mode is set aside by pressing a stone, which is then chosen as usual.
  session.relicMode = null;
  return false;
}

/** An empty point pressed while a relic mode waits for one. True when the mode took it. */
function relicSeat(game: GameState, pos: number): boolean {
  const mode = session.relicMode;
  // The Lodestone offers only exchanges. An unmarked empty point must not spend a placement.
  if (mode?.kind === 'lodestone') return true;
  if (mode?.kind === 'virtue') {
    const result = placeVirtue(game, mode, pos);
    if (result.ok) {
      session.relicMode = null;
      void resolve(result);
    }
    return true;
  }
  if (mode?.kind === 'chalk') {
    const result = drawChalk(game, pos);
    if (result.ok) {
      session.relicMode = null;
      void resolve(result);
    }
    return true;
  }
  if (mode?.kind !== 'procession' || mode.lead == null) return false;
  const step = processionSteps(game).find((entry) => entry.lead === mode.lead && entry.to === pos);
  if (!step) return false;
  session.relicMode = null;
  void resolve(processionMove(game, step));
  return true;
}

/** A relic key pressed in the Workshop: The Living Board's choice, The Wandering Sigil's move. */
function workshopRelic(game: GameState, relic: RelicId, arg: string) {
  if (relic === 'the-living-board') {
    const next = chooseLiving(game, arg === 'none' ? null : Number(arg));
    if (next === game) return;
    sound.page();
    adopt(next);
    return;
  }
  if (relic !== 'the-wandering-sigil') return;
  if (arg === 'open') {
    session.sigilOpen = true;
    sound.page();
    paint();
    return;
  }
  if (arg === 'back') {
    // One step back: from the destination to the choice of engraving, and from there closed.
    if (session.sigilFrom) session.sigilFrom = null;
    else session.sigilOpen = false;
    paint();
    return;
  }
  const [step, pos, id] = arg.split(':');
  if (step === 'from') {
    session.sigilFrom = { pos: Number(pos), id: id as EngravingId };
    sound.page();
    paint();
    return;
  }
  if (step !== 'to' || !session.sigilFrom) return;
  const result = relocateEngraving(game, session.sigilFrom.pos, Number(pos), session.sigilFrom.id);
  session.sigilFrom = null;
  session.sigilOpen = false;
  if (!result.ok) {
    paint();
    return;
  }
  session.freshMark = Number(pos);
  sound.page();
  speak('The sigil sits well there.');
  adopt(result.state);
}

function eligibleStones(game: GameState | null): Stone[] {
  if (game && session.picking?.kind === 'nature') return sortStones(natureTargets(game, session.picking.relic));
  if (!game?.shop || session.picking?.kind !== 'stone') return [];
  const type = game.shop.stones[session.picking.offer]?.type;
  if (!type) return [];
  return sortStones(game.bag.filter((stone) => repeatCut(type) || !hasEnhancement(stone, type)));
}

function scoringTargets(game: GameState | null, playingNow: boolean, legal: number[]): number[] {
  if (!game || !playingNow) return [];
  const mode = session.relicMode;
  if (mode?.kind === 'swap-source') return [];
  if (mode?.kind === 'reverse') return legal.filter(pos => paysPoints(reverseStones(game, mode.from, pos).score));
  if (mode?.kind === 'retort' || (mode?.kind === 'procession' && mode.lead == null)) return [];
  if (mode?.kind === 'lodestone' && session.selectedHand != null) {
    const index = session.selectedHand;
    return legal.filter((pos) => paysPoints(previewExchange(game, index, pos)));
  }
  if (mode?.kind === 'procession') {
    const steps = processionSteps(game).filter((entry) => entry.lead === mode.lead);
    return legal.filter((pos) => steps.some((entry) => entry.to === pos && paysPoints(previewProcession(game, entry))));
  }
  if (session.selectedHand != null) {
    const index = session.selectedHand;
    return legal.filter((pos) => paysPoints(previewPlace(game, index, pos)));
  }
  if (session.selectedPos == null) return [];
  const from = session.selectedPos;
  // A slide scores whether it forms a mill or breaks one The Broken Circle pays for.
  return legal.filter((pos) => paysPoints(previewMove(game, from, pos)));
}

/**
 * Points the selected stone could reach but for a color rule (Color Lock, Alternation, Discord), each
 * with the rule's reason, so the table can say why instead of staying silent.
 */
function blockedTargets(game: GameState | null, playingNow: boolean): { pos: number; text: string }[] {
  if (!game || !playingNow || session.relicMode?.kind === 'lodestone') return [];
  const out: { pos: number; text: string }[] = [];
  if (session.selectedHand != null) {
    for (const pos of placementTargets(game)) {
      const block = placeBlock(game, session.selectedHand, pos);
      if (block) out.push({ pos, text: block.text });
    }
  } else if (session.selectedPos != null && !moveBlock(game, session.selectedPos)) {
    // The stone's whole reach, including swaps, glides, flights, Wormholes and passages.
    out.push(...moveRefusals(game, session.selectedPos));
  }
  return out;
}

/** The reason shown beside a point: while it is hovered or dragged over, and for a moment after a refused click or drop. */
function entryNoteOf(blocked: readonly { pos: number; text: string }[]): { pos: number; text: string } | null {
  const hovered = session.hover == null ? null : blocked.find((entry) => entry.pos === session.hover);
  if (hovered) return hovered;
  const held = session.entryNote;
  if (held && performance.now() < held.until) {
    // A refused drop has already put the stone back and cleared its targets.
    if (session.selectedHand == null && session.selectedPos == null && !session.relicMode) return held;
    return blocked.find(entry => entry.pos === held.pos) ?? null;
  }
  return null;
}

/** A click or drop on a point a color rule refuses: say why beside it, for a moment. */
function noteRefusal(game: GameState, pos: number) {
  // Only a point the stone could reach but for the rule: the knock and the note always come together.
  const block = blockedTargets(game, true).find((entry) => entry.pos === pos);
  if (!block) return;
  const until = performance.now() + 1800;
  session.entryNote = { pos, text: block.text, until };
  sound.refuse();
  paint();
  window.setTimeout(() => {
    if (session.entryNote?.until === until) {
      session.entryNote = null;
      paint();
    }
  }, 1850);
}

function legalTargets(game: GameState | null, playingNow: boolean): number[] {
  if (!game || !playingNow) return [];
  const mode = session.relicMode;
  if (mode?.kind === 'virtue') return virtueTargets(game, mode);
  if (mode?.kind === 'chalk') return chalkTargets(game);
  if (mode?.kind === 'copy') return copySources(game);
  if (mode?.kind === 'swap-source') return [...new Set(reversalSteps(game).map(step => step.from))];
  if (mode?.kind === 'reverse') return reversalSteps(game).filter(step => step.from === mode.from).map(step => step.to);
  if (mode?.kind === 'retort') return retortTargets(game);
  if (mode?.kind === 'lodestone' && session.selectedHand != null) return exchangeTargets(game, session.selectedHand);
  if (mode?.kind === 'procession') {
    const steps = processionSteps(game);
    return mode.lead == null ? [...new Set(steps.map((step) => step.lead))] : steps.filter((step) => step.lead === mode.lead).map((step) => step.to);
  }
  if (session.selectedHand != null) return placementTargets(game, session.selectedHand);
  if (session.selectedPos != null) return moveTargets(game, session.selectedPos);
  return [];
}

/**
 * The occupied points among the targets: a Trickster's swaps. Only while the targets are the selected
 * board stone's own moves; a relic key's targets (The Retort, The Procession) are stones too.
 */
function swapTargets(game: GameState | null, legal: number[]): number[] {
  const mode = session.relicMode?.kind;
  if (!game || session.selectedPos == null || session.selectedHand != null || mode === 'retort' || mode === 'procession') return [];
  return legal.filter((pos) => game.board[pos] != null);
}

function previewOf(game: GameState | null, playingNow: boolean, legal: number[]) {
  const empty = {
    mills: [] as Model['preview'], forecast: null as Model['forecast'], ghost: null as Model['ghost'], waking: [] as number[],
    echo: [] as Model['echo'], foretold: [] as RelicId[], links: [] as RelicLink[],
    turning: null as Model['turning'],
  };
  if (!game || !playingNow || session.hover == null || !legal.includes(session.hover)) return empty;
  const mode = session.relicMode;
  if (mode?.kind === 'retort' || (mode?.kind === 'procession' && mode.lead == null)) return empty;
  const step = mode?.kind === 'procession' ? processionSteps(game).find((entry) => entry.lead === mode.lead && entry.to === session.hover) : null;
  const special = mode?.kind === 'virtue' ? placeVirtue(game, mode, session.hover)
    : mode?.kind === 'chalk' ? drawChalk(game, session.hover)
    : mode?.kind === 'reverse' ? reverseStones(game, mode.from, session.hover) : null;
  const score = special ? special.score : mode?.kind === 'lodestone' && session.selectedHand != null
    ? previewExchange(game, session.selectedHand, session.hover)
    : step ? previewProcession(game, step)
    : session.selectedHand != null
    ? previewPlace(game, session.selectedHand, session.hover)
    : session.selectedPos != null
      ? previewMove(game, session.selectedPos, session.hover)
      : null;
  // The same step, for what the forecast says follows it on the board (The Vanishing).
  const forecastStep: ForecastStep | null = mode?.kind === 'virtue' ? { kind: 'virtue', pick: mode, to: session.hover }
    : mode?.kind === 'chalk' ? { kind: 'chalk', to: session.hover } : mode?.kind === 'reverse'
    ? { kind: 'move', from: mode.from, to: session.hover, free: true }
    : mode?.kind === 'lodestone' && session.selectedHand != null
    ? { kind: 'exchange', hand: session.selectedHand, to: session.hover }
    : step ? { kind: 'procession', step }
    : session.selectedHand != null
    ? { kind: 'place', hand: session.selectedHand, to: session.hover }
    : session.selectedPos != null
      ? { kind: 'move', from: session.selectedPos, to: session.hover }
      : null;
  // The same action resolved on a copy, as the click would resolve it, for the relics that would answer it
  // beyond its points: with more actions, or by growing.
  const played = special ?? (!score ? null
    : mode?.kind === 'lodestone' && session.selectedHand != null ? exchangeStone(game, session.selectedHand, session.hover)
    : step ? processionMove(game, step)
    : session.selectedHand != null ? placeStone(game, session.selectedHand, session.hover)
    : session.selectedPos != null ? moveStone(game, session.selectedPos, session.hover)
    : null);
  const stone = played?.snapshot?.board[session.hover] ?? (step ? game.board[step.lead] : session.selectedHand != null ? game.hand[session.selectedHand] : game.board[session.selectedPos ?? -1]);
  const lines = score?.highlight.length ? score.highlight.filter(line => !line.resonanceOnly) : score?.mills ?? [];
  const direct = new Set(lines.map((mill) => mill.millId));
  // Lines reached only by resonance are drawn apart from the lines the action closes itself.
  const echo: Model['echo'] = [];
  for (const award of score?.resonance ?? []) {
    for (const id of award.path) {
      if (direct.has(id) || echo.some((line) => line.id === id)) continue;
      echo.push({ id, color: score?.highlight.find(line => line.millId === id)?.color ?? 'red' });
    }
  }
  return {
    turning: played?.motion?.turned && played.snapshot?.turns
      ? { ...played.motion.turned, turns: played.snapshot.turns, board: played.snapshot.board } : null,
    links: score ? awardLinks(score, playGeometry(game)) : [],
    mills: lines.map((mill) => ({ id: mill.millId, color: mill.color })),
    forecast: score && forecastStep && (score.points > 0 || score.mills.length > 0 || score.suppressed.length > 0) ? forecastOf(score, game, session.hover, forecastStep, played) : null,
    ghost: stone && !game.board[session.hover] ? { pos: session.hover, stone } : null,
    waking: (score?.boons ?? []).map((boon) => boon.pos),
    echo,
    // The relics that would answer, ringed in the rack before anything is played: those that change the
    // points, and those that give actions or grow, by the rules' own resolution of the action.
    foretold: score ? [...new Set([...score.relics, ...(played ? answeringRelics(game, played) : [])])] : [],
  };
}

/**
 * The forecast's tag. Its prominence is the reward level the action would earn, read as the reckoning
 * will read it, with the history of past actions only looked at, never changed. It reads the score
 * alone: what the action keeps beyond it (an action given back, a refund, the Phoenix) is known only
 * once it is played, and lifts the reckoning's reading at most to 3, which the tag draws like 1 and 2
 * (tests/audit-beats.test.ts). It describes this one action: it never ranks it against the other moves
 * on the board.
 */
function forecastOf(score: ActionScore, game: GameState, pos: number, step: ForecastStep, played: ActionResult | null): NonNullable<Model['forecast']> {
  const projected = played?.state.targetExact;
  const target = toBig(projected || game.targetExact || game.target);
  const level = readAction(score, { target, recent: session.recentShares }).level;
  const names = forecastLabel(score, game, step).split('\n').filter(Boolean);
  if (projected && target < toBig(game.targetExact)) names.push(`${ashFigure(game, game.scoredLines) ? 'Target' : 'Seal · Target'} falls to ${formatPoints(projected)}`);
  // A notable action names itself first, drawn as a heading, instead of in the list below it; the
  // mastery, bonus and breakthrough it is played at stay in the list.
  const headline = level >= 4 && names.length ? names[0].split(' · ')[0] : null;
  const details = headline ? names[0].slice(headline.length + 3) : '';
  // Compact previews have no itemized line table. Board bonuses exclude the
  // points from the closing lines, so show that subtotal separately.
  const compact = headline ? [details, ...names.slice(1)].filter(Boolean) : [...names];
  const boardLines = score.mills.filter(mill => !isDirectFormation(mill.formation));
  if (boardLines.length) {
    const subtotal = boardLines.reduce((sum, mill) => sum + toBig(mill.exact ?? mill.total), 0n);
    compact.splice(1, 0, `${STONE_SCORE} ${signed(String(subtotal))}`);
  }
  const label = compact.join('\n');
  const effects = relicForecast(score, game);
  const linked = effects.length > 0 || !!score.opposition?.length || !!score.diptych?.length || score.resonance.some(a => a.thread);
  const factors = new Set(score.mills.flatMap(m => m.multipliers.map(f => f.relic)));
  const namedProduct = factors.size === 1 && (factors.has('twin-crown') || factors.has('the-tripod')) && effects.length > 0;
  const mults = level >= 4 && !namedProduct ? forecastMultipliers(score.mills) : [];
  const now = toBig(game.scoreExact || game.score);
  const completes = target > 0n && now < toBig(game.targetExact || game.target) && now + toBig(score.exact || score.points) >= target;
  if (level >= 5 && performance.now() - session.sparkledAt > 1200) {
    session.sparkledAt = performance.now();
    sound.sparkle();
  }
  // The hover already resolves an action on a copy. Read its direct lines
  // once, leaving replays and other awards in the notes below them.
  const lines = ENGRAVED && played?.score && score.mills.length && played.score.exact === score.exact
    ? reckon(played).filter(beat => beat.kind === 'mill').slice(0, score.mills.length) : [];
  const peal = lines.length && score.instrument.label === 'Carillon' && score.instrument.bonus > 0
    ? formatPoints(score.instrument.exact ?? score.instrument.bonus) : undefined;
  const notes = lines.length ? [...effects, ...names.filter(name => !peal || name !== 'Carillon +' + peal)] : [];
  return { pos, points: score.exact, label, level, headline, mults, completes, linked, effects, lines, notes, peal };
}

/** The Measure's largest action was the Attempt's largest so far, by a clear stretch (a fifth more). */
function attemptBest(kept: MeasureRecord, game: GameState): boolean {
  const before = toBig(game.bestExactAtRoundStart || '0');
  const best = toBig(kept.best);
  return kept.round > 1 && before > 0n && best * 5n >= before * 6n;
}

function forecastLabel(score: ActionScore, game: GameState, step: ForecastStep): string {
  // Each formation with the mastery it would be played at, its bonus and its breakthrough, as the rules
  // read them now: "Restoration · Mastery III +95 ×2".
  const measure = measureOf(game);
  const silenced = !!suppressionFor(measure).formations;
  const levels = formationLevels(game.mastery, 1);
  const describe = (name: string, id: FormationId, bonus: number | string, breakthrough: number, perLine: boolean) => {
    const parts = [`Mastery ${roman(silenced ? 1 : levels[id])}`];
    if (toBig(bonus) !== 0n) parts.push(`${signed(bonus)}${perLine ? ' a line' : ''}`);
    if (breakthrough > 1) parts.push(`×${breakthrough}`);
    return `${name} · ${parts.join(' ')}`;
  };
  const named = new Set<string>();
  const names: string[] = [];
  for (const mill of score.mills) {
    if (!isDirectFormation(mill.formation)) continue;
    const name = actionFormationName(score.mills, mill.formation);
    if (named.has(name)) continue;
    named.add(name);
    const flat = mill.flats.find((flat) => flat.label === name);
    const bonus = flat?.exact ?? flat?.amount ?? 0;
    const breakthrough = mill.multipliers.find((mult) => mult.breakthrough)?.factor ?? 1;
    names.push(describe(name, mill.formation, bonus, breakthrough, score.mills.filter(other => other.formation === mill.formation).length > 1));
  }
  for (const award of score.achievements) {
    const name = award.id === 'reflection' && award.mixed
      ? `Reflection · ${RELIC_DEFS['the-dichroscope'].name}` : FORMATION_DEFS[award.id].name;
    names.push(describe(name, award.id, award.baseExact ?? award.base ?? award.exact ?? award.points, award.breakthrough ?? 1, false));
  }
  // After the formation, which heads the forecast.
  if (step.kind === 'place' && compassPlacement(game, step.hand)) names.push('The Compass · Free placement');
  else if (step.kind === 'place' && squarePlacement(game, step.to)) names.push('The Carpenter’s Square · Free placement');
  if (step.kind === 'virtue') names.push(RELIC_DEFS[step.pick.relic].name);
  for (const [name, replays] of [
    ['Three Principles', score.principles],
    ['The Opposition', score.opposition],
    [RELIC_DEFS['the-first-stone'].name, score.firstStone],
    [RELIC_DEFS['weavers-shuttle'].name, score.shuttle],
    [RELIC_DEFS['eurydices-farewell'].name, score.farewell],
    [RELIC_DEFS['the-silver-diptych'].name, score.diptych],
  ] as const) {
    if (!replays) continue;
    const extra = replays.reduce((sum, mill) => sum + toBig(mill.exact ?? mill.total), 0n);
    names.push(`${name} +${formatPoints(String(extra))}`);
  }
  if (score.instrument.bonus > 0) names.push(`${score.instrument.label} +${formatPoints(score.instrument.exact ?? score.instrument.bonus)}`);
  if (score.instrument.note) names.push(score.instrument.note);
  const copies = new Set<string>();
  for (const mill of score.mills) {
    for (const part of mill.parts) {
      const copied = part.notes.find((note) => note.startsWith('Mirrors '));
      if (copied) copies.add(copied);
    }
  }
  for (const copied of copies) names.push(copied);
  if (score.forge?.length) names.push('Forge · ' + score.forge.map(g => 'point ' + roman(g.position + 1) + ' ' + (g.amount > 0 ? '+' : '') + g.amount).join(', '));
  if (score.resonance.some(award => award.bell)) names.push('The Bell');
  for (const boon of score.boons ?? []) names.push(`${AUSPICE_DEFS[boon.kind].name} ${AUSPICE_DEFS[boon.kind].short}`);
  const taken = new Set(score.absorbed ?? []);
  const broken = new Set(score.shattered ?? []);
  if (score.fadedGhosts?.length) names.push(score.fadedGhosts.length === 1 ? 'Unstable shatters a ghost' : `Unstable shatters ${score.fadedGhosts.length} ghosts`);
  const absorbed = score.removed.filter((id) => taken.has(id) && !broken.has(id)).length;
  const shattered = score.removed.filter((id) => broken.has(id)).length;
  if (score.removed.length > absorbed + shattered) names.push('Ember leaves the board');
  if (absorbed > 0) names.push(`${INTRINSIC_DEFS.eclipse.name} absorbs ${absorbed === 1 ? 'a stone' : `${absorbed} stones`}`);
  if (score.relics.includes('the-penumbra')) names.push('The Penumbra preserves the partners');
  if (score.urnBanked) names.push(`The Funeral Urn banks +${pts(BigInt(score.urnBanked))}`);
  if (score.relics.includes('black-testament')) names.push('Shattered stones return next Measure');
  else if (shattered > 0) names.push(`${STONE_DEFS.unstable.name} permanently destroys ${shattered === 1 ? 'a stone' : `${shattered} stones`}`);
  // Exact, as the reckoning will count it, and written like every other figure.
  const resonance = score.resonance.reduce((sum, award) => sum + toBig(award.exact ?? award.points), 0n) + toBig(score.aftershockExact ?? score.aftershock);
  if (resonance > 0n) {
    const channel = score.resonance.reduce((sum, a) => sum + (a.aqueduct ? toBig(a.exact ?? a.points) : 0n), 0n);
    const threaded = score.resonance.reduce((sum, a) => sum + (a.thread ? toBig(a.exact ?? a.points) : 0n), 0n);
    const label = channel === resonance ? 'The Aqueduct' : threaded === resonance ? 'The Invisible Thread' : 'Resonance';
    names.push(`${label} +${pts(resonance)}`);
    if (channel && channel !== resonance) names.push(`Including ${pts(channel)} via The Aqueduct`);
    if (threaded && threaded !== resonance) names.push(`Including ${pts(threaded)} via The Invisible Thread`);
  }
  const returning = forecastReturningNote(score);
  if (returning) names.push(returning);
  if (score.aftermath.equilibriumActive) names.push(`Equilibrium · later scores ×${EQUILIBRIUM_FACTOR}`);
  if (score.relics.includes('equilibrium')) {
    const subtotal = toBig(score.exact) / BigInt(EQUILIBRIUM_FACTOR);
    names.push(`Equilibrium · ${formatPoints(String(subtotal))} ×${EQUILIBRIUM_FACTOR} on the whole action`);
  }
  // A level this action would reach, from the next action on. Read only: nothing is practised yet.
  for (const gain of practiceFrom(game, score)) {
    if (gain.to > gain.from) names.push(`${FORMATION_DEFS[gain.id].name} mastery rises to ${roman(gain.to)}`);
  }
  // What the Measure's challenge will do with this action, said plainly before it is made.
  if (measure) {
    const penalties = new Set(score.mills.flatMap((mill) => mill.penalties ?? []));
    for (const penalty of penalties) names.push(penalty);
    if (score.suppressed.length) names.push(score.suppressed.length === 1 ? 'A mill the Omen stops from scoring' : `${score.suppressed.length} mills the Omen stops from scoring`);
    const slides = step.kind === 'move' ? [step.from, step.to] : step.kind === 'procession' ? [step.step.lead, step.step.follow] : [];
    const future = recordSlides(measure, slides.flatMap(pos => {
      const stone = game.board[pos];
      return stone && !stone.spectral ? [stone.id] : [];
    }));
    for (const seal of sealsOpenedBy(future, score)) names.push(`Opens the ${SEAL_DEFS[seal.kind].name}`);
    const cracks = cracksBy(measure, score, geometry()).length;
    if (cracks) names.push(cracks === 1 ? 'Cracks a Fracture' : `Cracks ${cracks} Fractures`);
    // One point a mill, while an empty point is left to seal once the step has resolved.
    const sealed = previewVanishing(game, step, score);
    if (sealed) names.push(sealed === 1 ? `${OMEN_DEFS.vanishing.name} seals a point` : `${OMEN_DEFS.vanishing.name} seals ${sealed} points`);
  }
  return names.join('\n');
}

function liftId(game: GameState | null): string | null {
  if (!game || session.selectedPos == null || session.animating) return null;
  return game.board[session.selectedPos]?.id ?? null;
}

function statsOf(game: GameState): Omit<NonNullable<Model['stats']>, 'chain'> {
  const stones = allStones(game);
  return {
    round: game.round,
    endless: game.endless,
    runScore: game.runExact || String(game.runScore),
    highest: game.highestExact || String(game.highestAction),
    mills: game.totalMills,
    doubles: game.totalDoubles,
    relics: game.relicsAcquired,
    money: game.money,
    seed: game.seed,
    victory: game.phase === 'victory',
    omens: game.challenge ? overcomeCount(game.challenge, game.seed) : 0,
    finalOmen: !!game.challenge?.overcome.includes(9),
    descentEnding: descentEnding(game.wager),
    lastScore: game.scoreExact || String(game.score),
    lastTarget: game.targetExact || String(game.target),
    ending: game.phase !== 'defeat' ? null : game.actions <= 0 ? 'actions' : 'stuck',
    stones: stones.length,
    bestStone: stones.reduce<Stone | null>((best, stone) => (!best || stone.baseValue > best.baseValue ? stone : best), null),
    inscriptions: stones.reduce((sum, stone) => sum + enhancementsOf(stone).length, 0),
    engravings: game.engravings.reduce((sum, marks) => sum + marks.length, 0),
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
  return !!session.game && session.game.phase === 'playing' && !session.animating && session.screen === 'play' && !introShowing()
    && !session.menu && !session.reveal && session.inspect == null && !session.bagOpen
    && !session.ledgerOpen && !session.sheetOpen && !session.caseOpen && !session.curating && !session.picking;
}

/* ───────────── Omens ───────────── */

const MET_OMENS = 'ninefold-omens-met';

function metOmens(): Set<string> {
  try {
    const stored: unknown = JSON.parse(storage().getItem(MET_OMENS) ?? '[]');
    return new Set(Array.isArray(stored)
      ? stored.filter(id => typeof id === 'string' && Object.hasOwn(OMEN_DEFS, id))
      : []);
  } catch { return new Set(); }
}

function meetOmens(ids: readonly string[]) {
  const met = metOmens();
  for (const id of ids) met.add(id);
  try { storage().setItem(MET_OMENS, JSON.stringify([...met])); }
  catch { /* private mode */ }
}

function omenKey(game: GameState): string {
  return `${game.seed}:${game.round}:${game.endless}`;
}

/** The Omen's page stands over the table until it is set aside; the Measure waits for it. */
function introShowing(): boolean {
  const game = session.game;
  if (!game || game.phase !== 'playing' || session.screen !== 'play' || session.reveal) return false;
  return measureOf(game)?.kind === 'omen' && session.omenRead !== omenKey(game);
}

function dismissOmen() {
  const game = session.game;
  if (!game || !introShowing()) return;
  session.omenRead = omenKey(game);
  meetOmens(measureOf(game)?.omens ?? []);
  sound.cloth(true);
  paint();
}

/** The Measure numbers whose challenge the practitioner may look at now. */
function inspectable(game: GameState, round: number): boolean {
  return !!inspectMeasure(game, round);
}

function inspectMeasure(game: GameState, round: number): MeasureChallenge | null {
  const challenge = game.challenge;
  if (!challenge) return null;
  const live = measureOf(game);
  if (game.phase === 'playing' && live && live.round === round) return live;
  const kept = recordShowing();
  if (kept?.measure && kept.measure.round === round) return kept.measure;
  if (challenge.upcoming && challenge.upcoming.round === round) return challenge.upcoming;
  if (!challenge.enabled || !challenge.revealed.includes(round) || challenge.overcome.includes(round) || round < game.round) return null;
  const key = `${game.seed}:${round}:${game.boardId}:${omensAt(challenge, game.seed, round).join(',')}:${challenge.pale}:${challenge.combinedFrom}:${challenge.enabled}`;
  let measure = session.inspected.get(key);
  if (!measure) {
    measure = challengeFor(game, round);
    session.inspected.set(key, measure);
  }
  return measure;
}

/** The Omen sockets on the Measure disc: III, VI and IX, or the next one Beyond the Ninth. */
function socketsOf(game: GameState): OmenSocket[] {
  const challenge = game.challenge;
  if (!challenge?.enabled) return [];
  const beyond = game.endless || game.round > 9;
  const coming = game.phase === 'shop' ? game.round + 1 : game.round;
  let rounds = [3, 6, 9];
  if (beyond) {
    let round = coming;
    while (!tierAt(round)) round += 1;
    rounds = [round];
  }
  return rounds.map((round) => ({
    round,
    tier: tierAt(round) ?? 'final',
    omens: challenge.revealed.includes(round) ? omensAt(challenge, game.seed, round) : null,
    kept: challenge.overcome.includes(round),
    now: game.phase === 'playing' && game.round === round,
  }));
}

function challengeOf(game: GameState | null, kept: MeasureRecord | null = null): ChallengeModel {
  const challenge = game?.challenge;
  if (!game || !challenge) return NO_CHALLENGE;
  const live = tableMeasure(game.phase, measureOf(game), kept?.measure ?? null, session.animating);
  const coming = game.phase === 'shop' ? game.round + 1 : game.round;
  const later = challenge.revealed
    .filter((round) => round > coming && !challenge.overcome.includes(round))
    .map((round) => ({ round, omens: omensAt(challenge, game.seed, round), tier: tierAt(round) ?? 'final' as const }))
    .find(({ omens }) => omens.length > 0) ?? null;
  const inspect = session.inspect != null ? inspectMeasure(game, session.inspect) : null;
  const omens = live?.omens ?? [];
  const met = omens.length ? metOmens() : null;
  return {
    measure: live,
    closed: live ? [...closedNow(kept ? { ...game, board: kept.board } : game)] : [],
    upcoming: game.phase === 'shop' ? challenge.upcoming : null,
    later,
    sockets: socketsOf(game),
    inspect,
    intro: introShowing(),
    familiar: !!met && omens.every((id) => met.has(id)),
    reward: game.phase === 'shop' ? challenge.lastReward : 0,
    extraRelics: game.phase === 'shop' ? challenge.extraRelics : 0,
    overcome: challenge.overcome.length,
    finalOvercome: challenge.overcome.includes(9),
    ended: game.phase === 'victory' || (game.phase === 'defeat' && !game.wager?.loss) ? measureOf(game) : null,
    rules: ruleContext(allStones(game), game.relics, game.engravings, game.mastery, game.instrumentId),
    pale: challenge.pale,
  };
}

/** What he says about the Measure being prepared, if it carries an Omen. */
function omenOccasion(game: GameState): 'lesser-omen' | 'greater-omen' | 'final-omen' | null {
  const upcoming = game.challenge?.upcoming;
  if (game.phase !== 'shop' || upcoming?.kind !== 'omen') return null;
  if (upcoming.round === 9) return 'final-omen';
  return upcoming.tier === 'lesser' ? 'lesser-omen' : 'greater-omen';
}

/** The debug panel's account of the Workshop's case: how it was drawn and what it would weigh now. */
function workshopDump(game: GameState): string[] {
  const report = inventoryReport(game);
  const odds = (rows: InventoryReport['relicOdds']) => rows.map(r => `${r.rarity} ${r.weight}%`).join(' · ');
  const lines = [
    `workshop · Measure ${report.measure} · restocks ${report.visit.restocks} (next $${report.nextRestock}) · studied ${report.visit.studied} · served ${report.visit.served.join(',') || '-'}`,
    `  bays ${report.bays.map((bay) => `${bay.kind}:${bay.id}${bay.standIn ? '(stand-in)' : ''}${bay.sold ? '[sold]' : ''}`).join(' ')}`,
    `  omen relics ${report.bonus.map((offer) => `${offer.id}${offer.sold ? '[sold]' : ''}`).join(' ') || '-'}`,
    `  stone rarity ${odds(report.stockOdds)}`,
    `  relic rarity ${odds(report.relicOdds)}`,
  ];
  for (const [kind, rows] of Object.entries(report.pools)) lines.push(`  ${kind} ${rows.length} eligible`);
  if (report.rejected.length) lines.push(`  left out ${report.rejected.filter((line) => !line.startsWith('relic ')).join('; ') || '-'} · owned relics ${report.rejected.filter((line) => line.startsWith('relic ')).length}`);
  return lines;
}

/** The debug panel's plain account of the challenge state. */
function challengeDump(game: GameState | null): string {
  if (!session.debug || !game?.challenge) return '';
  const c = game.challenge;
  const names = (ids: readonly string[]) => ids.map((id) => OMEN_DEFS[id as keyof typeof OMEN_DEFS]?.name ?? id).join(' + ');
  const describe = (m: MeasureChallenge | null, label: string): string[] => {
    if (!m) return [`${label}: none`];
    const counts = [
      ['sealed', m.sealed.length], ['severed', m.severed.length], ['dormant', m.dormant.length], ['bound', m.bound.length],
      ['insulated', m.insulated.length], ['fracture', m.fracture.length], ['seals', m.seals.length], ['unstable', m.unstable.length],
      ...POINT_MARKS.map(k => [k, m[k]?.length ?? 0]), ['weir', m.weir?.length], ['ratchet', m.ratchet?.length],
      ['fading', m.stained?.filter(p => p.fading).length], ['stained', m.stained?.filter(p => !p.fading).length], ['locked', m.locked?.length ?? 0], ['discord', m.discord?.length ?? 0], ['alternating', m.alternating?.length ?? 0],
    ].filter(([, n]) => n).map(([k, n]) => `${k}×${n}`).join(' ');
    const sup = suppressionFor(m);
    const flags = Object.entries(sup).filter(([, v]) => v && v !== 0).map(([k, v]) => (v === true ? k : `${k}=${v}`)).join(' ');
    const r = m.report;
    return [
      `${label}: Measure ${m.round} · ${m.kind}${m.tier ? ` (${m.tier})` : ''}${m.severity ? ` · ${m.severity}` : ''}${m.omens.length ? ` · ${names(m.omens)}` : ''}${m.pale ? ` · pale ${m.pale}` : ''}`,
      counts ? `  marks ${counts}` : '  no marks',
      m.seals.length ? `  seals ${m.seals.map((seal) => `${seal.pos + 1}:${seal.kind}${seal.open ? '(open)' : ''}`).join(' ')}` : '',
      m.vanished.length || m.cracked.length ? `  vanished ${m.vanished.map((p) => p + 1).join(',') || '-'} · cracked ${m.cracked.map((p) => p + 1).join(',') || '-'}` : '',
      `  steps ${m.steps}${m.alternating?.length ? ` · turn ${alternationColor(m.steps)}` : ''}${flags ? ` · rules ${flags}` : ''}`,
      m.stained?.length || m.locked?.length ? `  colors ${[...(m.stained ?? []).map((p) => `glass ${p.pos + 1}:${p.color}`), ...(m.locked ?? []).map((p) => `lock ${p.pos + 1}:${p.color}`)].join(' ')}` : '',
      m.discord?.length ? `  discord ${m.discord.map(([a, b]) => `${a + 1}-${b + 1}`).join(' ')}` : '',
      r ? `  budget ${r.budget} · affected ${r.positions}p ${r.connections}c · usable ${r.usableMills}/${r.totalMills} · reachable ${r.reachableMills} · rings ${r.rings} · region ${r.largestRegion}/${r.openPositions} · tries ${r.attempts}${r.reduced ? ' · REDUCED' : ''}` : '',
      r?.colorMills ? `  open to red ${r.colorMills.red} · blue ${r.colorMills.blue} · green ${r.colorMills.green} · opening ${r.opening?.toFixed(2) ?? '-'}` : '',
    ].filter(Boolean);
  };
  const lines = [
    `challenges ${c.enabled ? 'on' : 'off'} · two Omens from ${c.combinedFrom ?? 'never'}`,
    `schedule ${c.schedule.map((id) => id ? OMEN_DEFS[id].name : 'pending').join(' · ')} · pale ${c.pale}`,
    `revealed ${c.revealed.join(',') || '-'} · overcome ${c.overcome.join(',') || '-'} · reward $${c.lastReward} · extra relics ${c.extraRelics}`,
    ...describe(game.phase === 'playing' ? c.measure : null, 'now'),
    ...(game.phase === 'shop' ? describe(c.upcoming, 'next') : []),
    game.phase === 'playing' ? `closed now ${[...closedNow(game)].map((p) => p + 1).join(',') || '-'}` : '',
    ...(game.phase === 'shop' ? workshopDump(game) : []),
    session.simulated,
  ];
  return lines.filter(Boolean).join('\n');
}

function debugChallenge(command: DebugChallenge) {
  const game = session.game;
  if (command.kind === 'simulate') {
    const base = game?.seed ?? 1;
    session.simulated = ['unweighted schedules from this seed:', ...Array.from({ length: command.count }, (_, i) => {
      const drawn = drawSchedule((base + i) >>> 0);
      return `  ${(base + i) >>> 0}: ${drawn.schedule.map((id) => OMEN_DEFS[id].name).join(' · ')} (pale ${drawn.pale})`;
    })].join('\n');
    paint();
    return;
  }
  if (!game || session.animating) return;
  // Marks, the clock and the Seals belong to the Measure in play. In the Workshop they would change the
  // Measure already kept, while the next begins from its own drawn overlay, so the edit would be lost.
  const local = command.kind === 'mark' || command.kind === 'sever' || command.kind === 'step' || command.kind === 'open-seals';
  if (local && game.phase !== 'playing') return;
  const fieldOf: Partial<Record<AfflictionKind, 'sealed' | 'dormant' | 'bound' | 'insulated' | 'fracture' | 'unstable'>> = {
    sealed: 'sealed', dormant: 'dormant', binding: 'bound', insulated: 'insulated', fracture: 'fracture', unstable: 'unstable',
  };
  const toggle = (list: number[], pos: number) => (list.includes(pos) ? list.filter((p) => p !== pos) : [...list, pos]);
  const marked = (m: MeasureChallenge, kind: AfflictionKind): MeasureChallenge => ({
    ...m,
    kind: m.kind === 'clear' ? 'affliction' : m.kind,
    severity: m.severity ?? 'minor',
    afflictions: m.afflictions.includes(kind) ? m.afflictions : [...m.afflictions, kind],
  });
  let next: GameState = game;
  if (command.kind === 'omen') {
    if (game.phase !== 'playing') return;
    next = forceChallenge(game, { omens: [command.id] });
    session.omenRead = '';
  } else if (command.kind === 'affliction') {
    if (game.phase !== 'playing') return;
    next = forceChallenge(game, { severity: command.severity, kinds: command.kinds.length ? command.kinds : undefined });
  } else if (command.kind === 'clear') {
    if (game.phase !== 'playing') return;
    next = forceChallenge(game, { severity: null });
  } else if (command.kind === 'mark') {
    const points = geometry().points.length;
    if (!Number.isInteger(command.pos) || command.pos < 0 || command.pos >= points) return;
    if (command.mark.startsWith('seal:')) {
      const kind = command.mark.slice(5) as SealKind;
      if (!SEAL_DEFS[kind]) return;
      next = editMeasure(game, (m) => {
        const has = m.seals.some((seal) => seal.pos === command.pos);
        return { ...marked(m, 'seal'), seals: has ? m.seals.filter((seal) => seal.pos !== command.pos) : [...m.seals, { pos: command.pos, kind, open: false }] };
      });
    } else if (command.mark === 'weir') {
      const lines = geometry().millsAt[command.pos];
      if (lines.length !== 2) return;
      next = editMeasure(game, m => {
        const other = m.weir?.filter(w => w.pos !== command.pos) ?? [];
        const here = m.weir?.find(w => w.pos === command.pos);
        const to = here ? lines[lines.indexOf(here.to) + 1] : lines[0];
        return { ...marked(m, 'weir'), weir: to == null ? other : [...other, { pos: command.pos, to }] };
      });
    } else if (command.mark === 'stained' || command.mark === 'locked' || command.mark === 'fading') {
      // A color mark toggles off when it is already there in this color, and repaints when it is there in another.
      const kind = command.mark;
      const color = command.color;
      if (!ORDINARY_COLORS.includes(color)) return;
      next = editMeasure(game, (m) => {
        const field = kind === 'fading' ? 'stained' : kind;
        const list = m[field] ?? [];
        const here = list.find((point) => point.pos === command.pos);
        const rest = list.filter((point) => point.pos !== command.pos);
        const fading = kind === 'fading';
        return { ...marked(m, kind), [field]: here?.color === color && !!here.fading === fading
          ? rest : [...rest, { pos: command.pos, color, fading }] };
      });
    } else if (command.mark === 'alternating') {
      next = editMeasure(game, (m) => ({ ...marked(m, 'alternating'), alternating: toggle(m.alternating ?? [], command.pos) }));
    } else {
      const kind = command.mark as AfflictionKind;
      const point = POINT_MARKS.find(k => k === kind);
      const field = point ?? fieldOf[kind];
      if (!field || !AFFLICTION_DEFS[kind]) return;
      next = editMeasure(game, (m) => ({ ...marked(m, kind), [field]: toggle(m[field] ?? [], command.pos) }));
    }
  } else if (command.kind === 'sever') {
    const [a, b] = [Math.min(command.a, command.b), Math.max(command.a, command.b)];
    // Either way round: a mark laid before connections were stored low id first is still found.
    const same = ([x, y]: readonly [number, number]) => (x === a && y === b) || (x === b && y === a);
    if (!geometry().connections.some(same)) return;
    const kind = command.mark;
    const field = kind === 'severance' ? 'severed' : kind;
    next = editMeasure(game, (m) => {
      const list = m[field] ?? [];
      const has = list.some(same);
      return { ...marked(m, kind), [field]: has ? list.filter((edge) => !same(edge)) : [...list, [command.a, command.b]] };
    });
  } else if (command.kind === 'step') {
    next = editMeasure(game, (m) => ({ ...m, steps: m.steps + 1 }));
  } else if (command.kind === 'open-seals') {
    next = editMeasure(game, (m) => ({ ...m, seals: m.seals.map((seal) => ({ ...seal, open: true })) }));
  } else if (command.kind === 'schedule') {
    next = setSchedule(game, command.ids);
  } else if (command.kind === 'enabled') {
    next = setChallenges(game, command.on);
  } else if (command.kind === 'combined') {
    const from = command.from;
    if (from != null && (!Number.isInteger(from) || from < 1)) return;
    next = setCombinedFrom(game, from);
  }
  session.inspected.clear();
  if (command.kind === 'omen' || command.kind === 'affliction' || command.kind === 'clear') {
    // The Measure is begun again, as debugRestart begins it: no last action yet.
    session.shownScore = '0';
    session.chain = 0;
    session.chainHeld = false;
    resetMeasureReckoning();
    clearSelection();
  }
  adopt(next);
}

function clearSelection(keepRefusal = false) {
  if (!keepRefusal) session.entryNote = null;
  session.curating = null;
  session.relicMode = null;
  session.selectedHand = null;
  session.selectedPos = null;
  session.hover = null;
}

function clearFx() {
  session.links = undefined;
  session.glow = [];
  session.flash = [];
  session.flashMajor = [];
  session.hot = null;
  session.pop = null;
  session.flight = undefined;
  session.banner = null;
  session.receipt = undefined;
  session.celebrating = false;
  session.bannerNote = null;
  session.lit = [];
  session.shake = false;
  session.scorePulse = false;
  session.quip = null;
  session.awake = false;
}

/** Pauses of a sequence being played out. Hurrying wakes every one of them at once. */
const sleepers = new Set<() => void>();

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  const owner = attempt;
  return new Promise((resolve, reject) => {
    const wake = () => {
      sleepers.delete(wake);
      window.clearTimeout(timer);
      // Escape can hurry a beat and end the Attempt in the same turn.
      queueMicrotask(() => {
        if (owner !== attempt) reject(cancelled);
        else resolve();
      });
    };
    const timer = window.setTimeout(wake, ms);
    sleepers.add(wake);
  });
}

/**
 * A great action played in full is staged (`STAGED`): each line, formation and run of resonance has
 * the board to itself, and a line's total stands while it is read. Hurried, it is played briefly.
 */
function staged(at: Playback): boolean {
  return at.level >= STAGED && !brief();
}

/** Immediate tempo, or a hurried action: no pauses between beats, one summary per line. */
function brief(): boolean {
  return session.hurry || session.settings.tempo === 'immediate';
}

/** A staged action's figures that stand until they are cleared: a line's sums, factors and total, a formation's award. */
const STANDING = '.stand, .stamped, .cascade';

/** The level of the action playing out: Brisk keeps more of a great action's pauses (`tempoScale`). */
let paceLevel: Level = 2;

/**
 * A scoring beat's pause. Brisk shortens it, to two fifths for an ordinary action and less for a great
 * one; Immediate and hurrying remove it.
 */
function pace(ms: number): Promise<void> {
  if (brief()) return Promise.resolve();
  const tempo = session.settings.tempo;
  return sleep(tempo === 'brisk' ? Math.max(16, Math.round(ms * tempoScale(tempo, paceLevel))) : ms);
}

/** A hold that is not a beat: the stone settling, the Measure's last word. A deliberate press removes it. */
function hold(ms: number): Promise<void> {
  return sleep(Math.round(ms * holdScale()));
}

/** How much of a hold the tempo keeps: all of it Measured, less Brisk, least Immediate, none hurried. */
function holdScale(): number {
  return session.hurry ? 0 : session.settings.tempo === 'measured' ? 1 : session.settings.tempo === 'brisk' ? 0.6 : 0.35;
}

/**
 * A wait on a motion the view plays out (the Smaragdine Tablet's turn), held as a sleep is held: a hurry
 * ends the motion at once, and an Attempt ended meanwhile cancels the sequence waiting on it.
 */
function outlast(done: Promise<void>, finish: () => void): Promise<void> {
  const owner = attempt;
  return new Promise((resolve, reject) => {
    const wake = () => {
      if (!sleepers.delete(wake)) return;
      finish();
      queueMicrotask(() => {
        if (owner !== attempt) reject(cancelled);
        else resolve();
      });
    };
    sleepers.add(wake);
    void done.then(wake);
  });
}

/** Space, Enter or a press on the table while an action plays out: the rest resolves at once. */
function hurry() {
  if (!session.animating || session.hurry || session.screen !== 'play') return;
  session.hurry = true;
  session.hurryHint = false;
  // A count still taking in the last points after the beats is not dropped: it jumps to where the
  // action ends, and a target it passes on the way is still marked.
  const tail = counterBusy() ? counter.final : null;
  counterStop();
  if (tail != null) rollCounter(tail, 0);
  for (const wake of [...sleepers]) wake();
  paint();
}

function prefer(change: Partial<Settings>) {
  session.settings = { ...session.settings, ...change };
  return saveSettings(change);
}

function setTempo(tempo: Tempo) {
  if (prefer({ tempo })) {
    try { storage().removeItem('ninefold-fast'); } catch { /* private mode */ }
  }
  paint();
}

function freshSeed(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0];
}

function readStrain(): Tier | null {
  const raw = new URLSearchParams(switches()).get('strain');
  if (raw == null || raw === '') return null;
  const tier = Number(raw);
  return Number.isInteger(tier) && tier >= 0 && tier <= 4 ? (tier as Tier) : null;
}

function readFlag(key: string): boolean {
  try { return storage().getItem(key) === '1'; }
  catch { return false; }
}

function writeFlag(key: string, on: boolean) {
  try { storage().setItem(key, on ? '1' : '0'); }
  catch { /* private mode */ }
}

// Dev-only jump points for reviewing a wager or a particular proposition without touching the live save.
if (trial) {
  const test = previewGame(trial);
  if (test) {
    session.screen='play';
    session.game=test;
    session.shownScore=test.scoreExact;
    if (test.wager) openRecord();
    paint();
    showTrial(test,updateDepth);
  }
}
