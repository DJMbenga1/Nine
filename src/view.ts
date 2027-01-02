import { secrets } from './secrets';
import { pressKey } from './game/receipts';
import { DEPTHS, ALL_DEPTH_IDS, DEPTH_IDS, type DepthId } from './game/depths';
import { treasureArt } from './art/treasures';
import type { Finale } from './finale';
import { cutsceneMarkup, playCutscene } from './cutscene';
import { playRewards, rewardsMarkup, type PrizeCue } from './finaleView';
import { ninthBellRule, relicNatureGift } from './game/relics';
import { contributions, oddities } from './keeperBook';
import { canOwn, availableRelic, copies, repeatCut, repeatMark, pairedEngraving, stacking, stackName, uniqueRelics } from './game/defs';
import { LENS, EQUILIBRIUM_FACTOR, RETURNING_NOTE_FACTOR } from './game/scoring';
import {
  INK,
  boardPlate,
  coinStack,
  cog,
  composureAngle,
  composureDial,
  cushion,
  denScene,
  auspiceMark,
  breakthroughSeal,
  engravingMark,
  cornerInlay,
  faceArt,
  formationSketch, studySketch,
  grabHand,
  instrumentArt,
  intrinsicSigil,
  millLines,
  miniFace,
  musicNote,
  notebookIcon,
  peg,
  pouch,
  punchDie,
  rarityMark,
  relicMedallion,
  rivet,
  numeralWidth,
  roman,
  seatArt,
  serviceSigil,
  serviceTicket,
  stencilPlate,
  stoneSvg,
  tallyAngle,
  tallyDial,
  tallySvg,
  trader,
  underline,
  wordmark,
} from './art';
import { emblem, plaqueRays, plateArt, plateJewel, studyScene, titleChain, type PlateTone } from './art/study';
import { egBeyondPlate, egLeaveLeaf, egOpeningPlate, egPauseLeaf } from './art/engraved/plates/pages';
import type { StudyToy } from './audio';
import { studyDoor, studyLayout, studyLit, wireStudy } from './study-toys';
import { studyBells } from './art/bellwork';
import { quillDrop } from './art/copywork';
import { copyFinds } from './copyists';
import { showBest, showBinding, showDisputes, showHand, showLaying } from './copyistView';
import { studyHands, quillButton, askAboutChair, downstairsMarkup, showCabinet, showExamination, showFigure, showTag, wireDownstairs } from './bellView';
import { NINTH_STEP, bellFinds } from './fourthBell';
import { wireLab, wireOddities } from './lab-toys';
import { crankArt, leverArt, planchetteArt, stageBack, standDress, workshopRoom } from './art/workshops';
import { THEME_INFO, type WorkshopTheme } from './themes';
import { omenNight } from './art/omen-night';
import { omenSign, sealIcon, unknownSign } from './art/omens';
import { boardWear, denWear, frameWear, wearOf } from './art/wear';
import { caseLight, caseProps, measureDial, tableProps } from './art/props';
import { odditiesCase } from './art/oddities';
import { bezelRub, plaqueArt, purseArt, purseFill, stoneBag } from './art/case';
import { LOOK_NEW } from './look';
import { STROKE_WORDS, recordKey, showCounter, showLetters, showRecordBack, strokeMarkup } from './practitionerView';
import { counterState } from './practitioner';
import { cabinetIds, foundBoards, foundDevices, isLocked } from './found';
import { allLit, skyFinds } from './constellation';
import { celestialWall, showAstrolabe, showChart, showDisc, showSky, skyButton, skyNews, windowSky } from './constellationView';
import { automatonDen, memoWords, portraitButton, portraitNews, showAutomaton, showMeasures, type MemoMark } from './automatonView';
import { portraitState } from './automaton';
import { STROKE_NUMERALS } from './art/headwork';
import { discMark, starMark } from './art/skywork';
import { RING_NAMES, inkMarkup, inkWhen, memoMarkup, turnLine, turnPreviewMarkup, turnRings, type TurnPreview } from './ringview';
import { EDITION, ENGRAVED, otherEdition } from './edition';
import { openLedger } from './ledgerPage';
import { UNKNOWN, lockedSlot } from './unlockView';
import { nineLamp } from './art/secretArt';
import { showLeaves } from './secretView';
import { showCredits } from './creditsView';
import { desktop } from './desktop';
import { ignoreDoublePresses, turnPage } from './doubleTap';
import { updateGame, updateSettings, watchUpdates } from './updates';
import type { Opened } from './game/unlocks';
import type { Reservation, InkMark, LedgerEntry, NatureGift } from './game/types';
import { linePins, previewLines, scoreStage } from './art/engraved/score';
import { millSeal } from './art/engraved/mill';
import { radiance, victoryCrest } from './art/engraved/radiance';
import { egTablePlate } from './art/engraved/plates/table';
import { habit, react } from './art/engraved/shopkeeper';
import type { MotionId } from './art/engraved/motions';
import { handleWare, wareVoice, type WareVoice } from './art/engraved/handling';
import { breakthroughArt } from './art/engraved/breakthrough';
import { dealPrint, dealWares } from './art/engraved/deal';
import { shelfBookmark } from './art/engraved/finishes';
import { egDevice } from './art/engraved/devices';
import { egKeeper, egWorkshopPlate, egWorkshopWindow } from './art/engraved/plates/workshop';
import { badge, degreeKey, degreeName, sealLabel, showDegrees, type DegreeDisplay } from './degreeView';
import { bestMark } from './degrees';
import { LAST_DEGREE, openingTarget, sealSize } from './game/degrees';
import { figureOpening, figureTarget, type Figure, type Loan } from './game/ash';
import { ashMarks, loanLine } from './ashTable';
import { morningStudy } from './art/school';
import { showCompose } from './composeView';
import { morning } from './lastSchool';
import { firstGameNews, spokenOf } from './firstGame';
import { coldFloorMarkup, concessionButton, concessionNews, liftLastStone, showConcession, showLamplight } from './coldFloorView';
import { firstGameMarkup, wireFirstGame } from './firstGameView';
import { schoolButton, schoolMarkup, schoolNews, showArchive, showComposition, showFires, showSchoolEnding, showTablet, toggleMorning } from './schoolView';
import { showMark, showOmens, showPicture, showStill, sightWords, tenthButton, tenthNews, toggleSight } from './tenthView';
import { egPreparationPlate } from './art/engraved/plates/preparation';
import { egRevealLeaf } from './art/engraved/plates/reveal';
import { egRecordPlate } from './art/engraved/plates/record';
import { egCaseLeaf, egLedgerLeaf, egLedgerSketch } from './art/engraved/plates/ledger';
import { LEAF, PIGMENT_LINE, PRINT } from './art/engrave/tincture';
import { hash, rand, roughCircle, roughLine } from './art/rough';
import { AFFLICTION_FLAVOR, AUSPICE_FLAVOR, BEYOND, BOARD_FLAVOR, CODEX_MARGINS, DEFEAT, ENGRAVING_FLAVOR, INSCRIPTION_FLAVOR, INSTRUMENT_FLAVOR, LINEAGE, LINEAGE_NOTE, NATURE_FLAVOR, OPENING, RELIC_FLAVOR, RESISTANCE, SERVICE_FLAVOR, TRADITIONS, TRADITIONS_NOTE, VICTORY, type MarginNote } from './lore';
import type { CodexArtId } from './art/codex';
import { readyCodexArt as codexArt } from './art/codex/shelf';
import { readingSketch } from './art/reading';
import { fetchPlates, platesArrived } from './art/plates/shelf';
import { takeAhead } from './art/ahead';
import type { Manner } from './art/codex/frame';
import { keeperLamp, scorch, traditionMark } from './art/codex/marks';
import { openCodex } from './reader';
import { SCORING_GUIDE, TERMS } from './terms';
import { OMEN_DEFS, OMEN_IDS, TIER_NAMES as OMEN_TIER_NAMES, degreeNote, engravingNote, omenNames, omenRule, ruleKey, inscriptionNote, instrumentNote, masteryNote, natureNote, pointNotes, prismaticCutNote, relicNote, rosettaDoubles, colorMarksLine } from './omens';
import { NO_CHALLENGE, boardLayer, discSigns, kindIcon, inspectMarkup, layerKey, markedTargets, measureHeading, noticeMarkup, omenIntroMarkup, plateKey, plateMarkup, plateTip, recordChallengeMarkup, socketKey, socketTip, warmOmenSpread, type ChallengeModel } from './omenview';
import { AFFLICTION_KINDS, AFFLICTION_DEFS, CHALLENGE_CONFIG, SEAL_KINDS, SEAL_DEFS, suppressionFor } from './game/challenge';
import { awake } from './game/auspices';
import { OMEN_POOLS } from './game/omens';
import { curatorMarkup, historyMarkup, markMarkup, marksKey, painterResult, type CuratorOffer, type DiscardSlip, type RelicMark } from './discardview';
import { TEMPOS, motionStill, type Settings, type Tempo } from './settings';
import { egPauseSettingsLeaf, egSettingsPlate } from './art/engraved/plates/settings';
import type { RelicLink } from './reliclinks';
import { STONE_SCORE, geodeReward, bareLabel, cascadeOf, stoneSteps, type Touch as ScoreTouch, gather, millHeading, pointsOf, practiceToward, type Beat, type FormationBeat, type MillBeat, type Reckoned } from './reckoning';
import type { NoteKind } from './art/notes';
import { RING_DIRECTION, BOARD_IDS, activeBoard, boardOf, completeMillIds, millCenter, millsSharePosition, withCrooked, wildAtPoint, type BoardGeometry, type Point } from './game/board';
import { stainedWilds, tintBoard } from './game/color';
import { AUSPICE_DEFS, AUSPICE_KINDS, BALANCE, BOARD_FORMATIONS, BREAKTHROUGHS, DEFAULT_BALANCE, ENGRAVING_DEFS, ENGRAVING_IDS, FORMATION_DEFS, FORMATION_IDS, BASE_VALUE, LAPIDARY_GROWTH, WHETSTONE_GROWTH, FORMATION_ROWS, MIN_BAG, STUDY_LEVELS, STUDY_PRICES, inheritanceBonus, PRICES, RELIC_DEFS, RELIC_IDS, SERVICE_DEFS, STONE_DEFS, STONE_TYPES, actionsForRound, balanceId, breakthroughFactor, enhancementsOf, exactFormationBonus, hasEnhancement, inscriptionPrice, nextBreakthrough, standardRetention, stoneTitle, targetForRound, relicPrice } from './game/defs';
import { DISCARD_RELICS, HIDDEN_RELICS, censusBonus } from './game/relics';
import { practiceNeeded, studyBonuses } from './game/mastery';
import { limitInventory } from './game/inventory';
import { GEODE, rodNature, ROD_GIFTS, WONDERS, INTRINSIC_DEFS, INTRINSIC_IDS, canGainNature, intrinsicOf, moonFactor, natureName, rarityOf } from './game/intrinsic';
import { baysOf, butcherShares, canStartEngraving, engravable, restockCost } from './game/workshop';
import { moodFor, type Gaze, type Mood, type Touch } from './shopkeeper';
import { ELBOW } from './art/shopkeeper';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS, balanceBonus, carriedKnowledge, emptyInstrument } from './game/instruments';
import { formatPoints, fullPoints, needleRatio, toBig } from './game/points';
import type { AfflictionKind, Auspice, BoardId, Color, DiscardRecord, EngravingId, FormationId, FormationLevels, FormationProgress, StudyKind, InstrumentId, InstrumentState, IntrinsicId, MeasureRecord, MillColor, OmenId, OrdinaryColor, Phase, Rarity, RelicId, ServiceId, Severity, Shop, ShopServiceOffer, Stone, StoneType } from './game/types';
import { TIER_NAMES, type Tier } from './strain';
import { crossingOf, type Level } from './intensity';
import { gradeOf, heldLine, MILESTONES, type Grade } from './crescendo';
import type { DenTray, RelicTray, TrayKey, TraySource } from './relictray';

/**
 * The inks the canvas draws with, which the engraved edition's press cannot reach: the painted inks,
 * or in the engraved edition the printing ink, the paper, and the stones' pigments.
 */
const CANVAS_INK = ENGRAVED
  ? { gilt: PRINT, lacquer: PRINT, bone: LEAF, oxblood: PIGMENT_LINE.red, lapis: PIGMENT_LINE.blue, verdigris: PIGMENT_LINE.green }
  : { gilt: INK.gilt, lacquer: INK.lacquer, bone: INK.bone, oxblood: INK.oxblood, lapis: INK.lapis, verdigris: INK.verdigris };

/**
 * The window in which the engraved edition lays a screen out on its plate, in the plate's own measure (the
 * stylesheets' media query); a window narrower or taller than this reads the screen as a page instead.
 */
const SHEET = '(min-width: 880px) and (min-aspect-ratio: 5/4) and ((min-height: 561px) or (min-width: 1061px))';

export interface RunStats {
  round: number;
  endless: boolean;
  /** Exact digits: totals can pass the safe integer edge. */
  runScore: string;
  highest: string;
  mills: number;
  doubles: number;
  /** The relics in the case at the close, every copy, and the exclusive ones from the Deeper Measures. */
  relics: RelicId[];
  treasures?: DepthId[];
  money: number;
  seed: number;
  victory: boolean;
  /** The longest crescendo of the run. */
  chain: number;
  /** Omen Measures kept, and whether the Ninth's was one of them. */
  omens: number;
  finalOmen: boolean;
  /** Score and target for the last Measure. */
  lastScore: string;
  lastTarget: string;
  descentEnding?: string;
  /** Why an Attempt that was not won ended: its actions were spent, or nothing more could be done. */
  ending: 'actions' | 'stuck' | null;
  /** Your stones at the close: how many, the most valuable, what was cut into them. */
  stones: number;
  bestStone: Stone | null;
  inscriptions: number;
  engravings: number;
}

export interface Model {
  treasures?: DepthId[];
  /** What is open to the player. Absent in the complete edition, where nothing is locked. */
  open?: Opened;
  /** The Borrowed Shelf: what has come back, and how many may be chosen now. */
  loan?: Loan;
  /** The Unfinished Figure: its lines, and those drawn over. */
  figure?: Figure;
  /** The Afterimage: what is written on each line. */
  afterimage?: Readonly<Record<number, string>>;
  lesson?: { goal?: 'simple' | 'double'; reservedStone?: string; showingEffects?: boolean };
  parting?: string;
  finale?: Finale;
  degrees?: DegreeDisplay;
  canContinue: boolean;
  screen: 'title' | 'downstairs' | 'cold-floor' | 'school' | 'first-game' | 'intro' | 'select' | 'codex' | 'settings' | 'play' | 'cutscene' | 'rewards' | 'victory' | 'beyond' | 'defeat';
  muted: boolean;
  settings: Settings;
  quickStart: boolean;
  /** How a scoring action is played out: Measured, Brisk or Immediate. */
  tempo: Tempo;
  /** The room the Workshop is set out in, and every room with whether it has been earned (themes.ts). */
  workshop: WorkshopTheme;
  workshops: { id: WorkshopTheme; earned: boolean }[];
  /** A long action is playing out: a quiet line says it can be hurried. */
  hurryHint: boolean;
  /** The latest scoring action during play, or the best action on the closing record. */
  reckoning: Reckoned | null;
  personalBest?: boolean;
  sheetOpen: boolean;
  /** The menu raised with Escape over the table, and which of its pages is showing. */
  menu: MenuPage | null;
  /** The case: every relic held, at full size, with what each does and whether it is in effect. */
  caseOpen: boolean;
  debug: boolean;
  /** Playtest notes on the closing record: whether they are offered, and whether they were just copied. */
  playlogShown: boolean;
  playlog: 'ready' | 'copied' | 'failed';
  seed: number;
  round: number;
  /** Past the Ninth Measure, in the Attempt's continuation. */
  beyond: boolean;
  /** The odometer's figure while an action plays out, exact. */
  shownScore: string;
  /** Exact totals, including amounts past the safe integer range. */
  scoreExact: string;
  /** The counter is still taking in an action's last points after control has returned. */
  counting: boolean;
  target: number;
  targetExact: string;
  actions: number;
  startActions: number;
  money: number;
  /** Settings offers a music volume only when there is music to hear. */
  musicSupplied: boolean;
  /** The Bargain makes the first Workshop service of this visit free. */
  freeService: boolean;
  startingRelic?: RelicId;
  relics: RelicId[];
  relicsSpent?: readonly RelicId[];
  treasuresSpent?: readonly DepthId[];
  millUpgrade: number;
  engravings: EngravingId[][];
  contrastColors?: (OrdinaryColor | null)[];
  /** The Wormholes cut so far, each the two points it joins. */
  wormholes: [number, number][];
  aqueducts?: [number, number][];
  /** The Firmament: how its rings stand, in eighths. While `turnHeld`, a stone has landed and its ring has yet to turn. */
  turns?: readonly number[];
  turnHeld?: boolean;
  /** What the placement under the pointer would do to the rings. */
  turning: TurnPreview | null;
  /** The Scribe's ink still to be drawn this Measure. */
  ink: (InkMark & { in: number })[];
  /** The Automaton's strip, as much of it as is unanswered. */
  memo: MemoMark[];
  /** The Other Practitioner's strokes this Attempt, a point for each Measure so far. The last is this Measure's. */
  strokes: number[];
  /** What each Looking Glass shows now: on an empty glass point, the stone opposite it. */
  reflections: { pos: number; from: number; stone: Stone }[];
  /** The charges each Moonstone has gathered this Measure, by stone id. */
  understudies?: string[];
  moon: Record<string, number>;
  tithes?: Record<string, number>;
  ovidFaces?: IntrinsicId[];
  compassStone?: string;
  lit: number[];
  /** This Measure's Auspices, spent ones included so they can fade. */
  auspices: Auspice[];
  /** Auspices the action being considered would wake. */
  waking: number[];
  /** Stones set aside in the Workshop to open the next Measure in hand. */
  reserved: Stone[];
  board: (Stone | null)[];
  hand: Stone[];
  bagCount: number;
  discardCount: number;
  onBoard: number;
  bag: Stone[];
  discard: Stone[];
  ashes: Stone[];
  selectedHand: number | null;
  selectedPos: number | null;
  legal: number[];
  /** The stones the selected Trickster could trade places with. Empty while a relic key waits on the board. */
  swaps: number[];
  /** Points the selected stone could reach but for a color rule, with the rule's reason. */
  blocked: { pos: number; text: string }[];
  /** The reason shown beside a refused point, while it is hovered or just after a refused drop. */
  entryNote: { pos: number; text: string } | null;
  scoring: number[];
  preview: { id: number; color: MillColor }[];
  glow: { id: number; color: MillColor }[];
  /**
   * The points an action would score, exact, and what it would do. `level` is the reward it would earn
   * (src/intensity.ts): an exceptional forecast is drawn larger, with its headline ("Double Mill"), its
   * multipliers, and whether it would complete the Measure.
   */
  forecast: Forecast | null;
  /** Resonance paths the action being considered would sound, drawn fainter than the lines it scores. */
  echo: { id: number; color: MillColor }[];
  /** Relics that would contribute to the action being considered: their medallions catch the light. */
  foretold: RelicId[];
  ghost: { pos: number; stone: Stone } | null;
  hotStone: string | null;
  liftId: string | null;
  popId: string | null;
  flight?: { id: string; ms: number };
  flash: RelicId[];
  /** Relics whose contribution is large enough to be felt: a multiplier, or most of a line. */
  flashMajor: RelicId[];
  banner: string | null;
  /** Beneath the banner: the formation's mastery, bonus and breakthrough as the line scored. */
  bannerNote: string | null;
  celebrating: boolean;
  receipt?: { marked: boolean; details: string };
  /** The Ledger's key glows: the action just played taught something. */
  ledgerGlow: boolean;
  quip: string | null;
  shake: boolean;
  animating: boolean;
  phase: Phase | 'none';
  bagOpen: boolean;
  ledgerOpen: boolean;
  mastery: FormationLevels;
  /** Practice, studies, grants and breakthroughs, every entry filled (src/game/mastery.ts). */
  progress: FormationProgress;
  formationCounts: FormationLevels;
  /** Board bonuses already collected in the active Measure. */
  boardAwards?: { spectrum: number; reflection: number; rings: readonly boolean[] };
  holdRound: boolean;
  canEndRound: boolean;
  shop: Shop | null;
  /** Reservation, if he offers it in this Attempt. */
  reservation?: Reservation;
  /** What his lamp would find on this visit. Empty when Lamplight is not offered or is used. */
  lamplit?: readonly RelicId[];
  /** The best Degree kept: the flames of the lamp on his counter. */
  fires?: number;
  /** He has taken the case away to fill it again; it comes back with the next paint. */
  restocking: boolean;
  leaving: boolean;
  picking: null | { kind: 'stone'; offer: number }
    | (NatureGift & { kind: 'nature'; selected: string[]; focused?: string; purchase?: { offer: number; bonus: boolean } })
    | { kind: 'engraving'; offer: number; pos: number | null; pair?: number | null } | { kind: 'service'; offer: number; stoneId: string | null; color: Color | null; crucible?: { inscription: StoneType | null; to: string | null } };
  eligible: Stone[];
  lastReward: number;
  roundScore: number;
  scorePulse: boolean;
  stats: RunStats | null;
  stones: Stone[];
  tier: Tier;
  level: number;
  strainOverride: Tier | null;
  roundsKept: number;
  /** A point engraved during this visit, to catch the light when the table comes back into view. */
  freshMark: number | null;
  greeting: string | null;
  /** The live crescendo. */
  chain: number;
  /** The crescendo is held through one action that scored nothing. */
  chainHeld: boolean;
  /**
   * The tier the apparatus briefly answers at while an exceptional action plays out (src/intensity.ts).
   * It lights the instrument above the build's own tier for a moment, and it alone drives the loops
   * that shake. 0 when nothing is surging.
   */
  surge: Tier;
  reveal: { id: number; settled: boolean } | null;
  boardId: BoardId;
  choice: { board: BoardId; instrument: InstrumentId };
  instrumentId: InstrumentId;
  instrument: InstrumentState;
  /** The device fitted to the case did something this action. */
  awake: boolean;
  /** The Omens and Afflictions, as the table, the Workshop and the records show them. */
  challenge: ChallengeModel;
  /** The record of the Measure just kept, laid over its board while the table holds on it; null otherwise. */
  record: RecordModel | null;
  /** In the Workshop or on the closing record, the last board can be revisited. */
  recordable: boolean;
  /** The debug panel's account of the challenge state. Empty unless debugging. */
  challengeDump: string;
  /** The Omens this player has met in any Attempt; the Codex names only these. */
  metOmens: readonly string[];
  /** Stones wild for now, not by nature: the Prism's and The Limner's Brush's, as this Measure allows. */
  wilds: string[];
  /** What discarding the selected stone would do. */
  discardSlip: DiscardSlip | null;
  /** The Curator's tray, open for one discard. */
  curating: CuratorOffer | null;
  /** Progress on the held discard relics, hung on their medallions. */
  relicMarks: Partial<Record<RelicId, RelicMark>>;
  /** This Measure's discards, in order. */
  discards: DiscardRecord[];
  /** The relic keys beneath the board, and what a pressed one waits for. */
  tray: RelicTray | null;
  /** The Workshop's relic choices: The Living Board, The Wandering Sigil. */
  denTray: DenTray | null;
  /** The Smaragdine Tablet's preview: where each stone would stand, the points it may not, and the projected score. */
  inversion: { board: (Stone | null)[]; illegal: number[] } | null;
  /** Lines the base board does not draw: crooked and empty-seat mills standing or foreseen, and The Scraped Leaf's notches. */
  relicLines: RelicLines;
}

/** Lines drawn over the board for the relics that change what a line is. */
export interface RelicLines {
  links?: RelicLink[];
  /** Each line's three points, its color, and whether it stands or is only foreseen. */
  lines: { points: number[]; color: MillColor; kind: 'crooked' | 'seat'; preview: boolean }[];
  /** The Scraped Leaf keeps a tally of colors. The Philosopher's Stone marks the last one. */
  notches: { points: number[]; colors: OrdinaryColor[]; diamond?: boolean }[];
}

/** The record of a kept Measure, as the table shows it over the board it was kept on. */
export interface RecordModel {
  measure: MeasureRecord;
  /** Folded down to a slip at the foot of the board, so the board can be studied. */
  folded: boolean;
  /** Where its gilt key leads: up to the Workshop, back up to it, or on to the closing record after the Ninth. */
  onward: 'workshop' | 'return' | 'victory';
  waiting?: boolean;
  /** The purse as it stands now. */
  purse: number;
  /** Its largest action was Best this Attempt, by a clear stretch. */
  attemptBest?: boolean;
}

/** The debug panel's hand on the challenge. Never offered outside debug mode. */
export type DebugChallenge =
  | { kind: 'omen'; id: OmenId }
  | { kind: 'affliction'; severity: Severity; kinds: AfflictionKind[] }
  | { kind: 'clear' }
  | { kind: 'mark'; mark: string; pos: number; color: OrdinaryColor }
  | { kind: 'sever'; a: number; b: number; mark: 'severance' | 'discord' | 'ratchet' }
  | { kind: 'step' }
  | { kind: 'open-seals' }
  | { kind: 'schedule'; ids: OmenId[] }
  | { kind: 'enabled'; on: boolean }
  | { kind: 'combined'; from: number | null }
  | { kind: 'simulate'; count: number };

export type MenuPage = 'main' | 'settings' | 'leave';

export interface Hooks {
  newRun(seed?: number): void;
  continueAttempt(): void;
  saveAndQuit(): void;
  chooseDegree(level: number): void;
  chooseBoard(id: BoardId): void;
  chooseInstrument(id: InstrumentId): void;
  beginRun(): void;
  keeperBook(): void;
  counsel(): void;
  firstLesson(): void;
  /** From the opening pages on to the preparation of the board. */
  beginStudies(): void;
  codex(): void;
  settings(): void;
  setLevel(kind: 'music' | 'effects', level: number): void;
  toggleStill(): void;
  toggleQuickAttempts(): void;
  title(): void;
  /** Opens the Escape menu at a page, or closes it with null. */
  menu(page: MenuPage | null): void;
  /** Abandons the Attempt in hand for the study. */
  abandon(): void;
  toggleMute(): void;
  togglePace(): void;
  setTempo(tempo: Tempo): void;
  /** Set the Workshop out in another room, one already earned. */
  setWorkshop(theme: WorkshopTheme): void;
  /** Resolve the rest of the action being played out at once. */
  hurry(): void;
  /** The reckoning sheet: how the last scoring action was reached. */
  openReckoning(): void;
  closeReckoning(): void;
  openCase(): void;
  closeCase(): void;
  /** The Borrowed Shelf: bring one relic back. */
  returnRelic(id: RelicId): void;
  returnTreasure(id: DepthId): void;
  setFullscreen(on: boolean): void;
  toggleDebug(): void;
  selectHand(index: number): void;
  seat(pos: number): void;
  piece(pos: number): void;
  hover(pos: number | null): void;
  discard(): void;
  /** The Curator's tray: draw the stone at `pick` (0 the top of the bag, 1 the second), or keep the hand. */
  curate(pick: number): void;
  cancelCurate(): void;
  /** Open the bag at this Measure's discards. */
  openPile(): void;
  toggleBag(): void;
  closeBag(): void;
  toggleLedger(): void;
  closeLedger(): void;
  buyMastery(offer: number): void;
  endRound(): void;
  buyStone(offer: number): void;
  buyStock(offer: number): void;
  chooseStone(id: string): void;
  chooseNatureStone(id: string): void;
  confirmNature(): void;
  /** A relic from the case, or with `bonus` one the Omen earned (or The Appraiser's), kept apart from it. */
  buyRelic(offer: number, bonus?: boolean): void;
  buyEngraving(offer: number): void;
  buyService(offer: number): void;
  chooseServiceStone(id: string): void;
  chooseServiceColor(color: Color): void;
  confirmService(): void;
  chooseEngraving(pos: number): void;
  confirmEngraving(): void;
  cancelPick(): void;
  /** The practitioner is looking at a ware on the counter. */
  examine(kind: WareKind): void;
  /** Have the case taken away and filled again, for the fee on its key. */
  restock(): void;
  /** A price tag was pressed that cannot be paid; the reason is written on the tag. */
  declined(reason: string): void;
  /** The Workshop has been quiet for a while. */
  idle(): void;
  /** From the record of a completed Attempt to the page that leads past the Ninth. */
  beyond(): void;
  advanceFinale(): void;
  prizeCue: PrizeCue;
  /** One of the small things of the study behind the main menu, or of the laboratory behind the Shopkeeper, pressed: its sound (`step` counts the sign's letters). */
  toy(kind: StudyToy, step?: number): void;
  /** Down the stair behind the study's desk. */
  downstairs(): void;
  school(): void;
  coldFloor(): void;
  firstGame(): void;
  firstGameRoom: Parameters<typeof wireFirstGame>[1];
  /** Reservation: set a ware apart for the next Workshop. */
  reserve(kind: WareKind, offer: number): void;
  /** Lamplight: stand one of his own relics beside the others. */
  holdLamp(id: RelicId): void;
  /** Something of his in the laboratory has been handled: he may have something to say about it. */
  fiddle(thing: Touch): void;
  wareArrival(rank: Rarity, index: number, voice?: WareVoice, id?: MotionId): void;
  inspectWare(voice: WareVoice, id: MotionId, action: 'hover' | 'select'): void;
  cue(kind: 'page' | 'enter-workshop' | 'leave-workshop'): void;
  leave(): void;
  dragStart(token: string): void;
  dragHover(pos: number | null): void;
  drop(pos: number): void;
  dragEnd(): void;
  endless(): void;
  /** Copy the Attempt's playtest notes from its closing record. */
  copyPlaylog(): void;
  debugSeed(seed: number): void;
  debugMoney(amount: number): void;
  debugRelic(id: RelicId): void;
  debugUpgrade(id: string, type: StoneType): void;
  debugEngraving(id: EngravingId, pos: number): void;
  debugTarget(target: number): void;
  debugActions(actions: number): void;
  /** Lay the board out one action short of a formation. */
  debugLayout(id: FormationId): void;
  debugRestart(): void;
  debugHold(): void;
  debugCrescendo(): void;
  debugStrain(tier: Tier | null): void;
  advanceReveal(): void;
  /** The Omen's page is set aside and the Measure begins. */
  dismissOmen(): void;
  /** Open the inspection sheet for a Measure, or close it. */
  inspect(round: number | null): void;
  /** The record of the Measure just kept: fold it to a slip, open it again, go on from it, or bring it back from the Workshop. */
  record(step: 'fold' | 'unfold' | 'onward' | 'open'): void;
  debugChallenge(command: DebugChallenge): void;
  /** A relic key: one of the thirty relics that act on request. `arg` says which choice. */
  relic(relic: TraySource, arg: string): void;
  /** The Copper Alembic's choice at a cull: the inscription kept, or the stone it goes to. */
  crucible(kind: 'type' | 'heir', value: string): void;
}

/** A forecast of the action being considered. */
export interface Forecast {
  pos: number;
  points: string;
  label: string;
  /** The reward level it would earn, 1 to 6. */
  level: number;
  /** "Double Mill", "Bridge", "Perfect Ring": named only when the action is notable. */
  headline: string | null;
  /** The multipliers it would carry, largest first: "Crown ×2", "Lamp ×2". */
  mults: string[];
  linked?: boolean;
  effects?: string[];
  lines?: MillBeat[];
  peal?: string;
  notes?: string[];
  /** It would reach the Measure's target. */
  completes: boolean;
}

/** The forecast as it is read out: the points, what makes them, and whether they complete the Measure. */
export function forecastWords(f: Pick<Forecast, 'points' | 'label' | 'headline' | 'mults' | 'effects' | 'completes'>): string {
  return [`+${fullPoints(f.points)}`, f.headline, ...(f.effects ?? []), ...f.mults, ...f.label.split('\n'), f.completes ? 'Completes the Measure' : ''].filter(Boolean).join('. ');
}

export interface SlipPlace { left: number; top: number; right: number; bottom: number; aside: number; down: number }

/**
 * Where the forecast's slip stands in the window, and how far it moves from its place over the point. `at` is how
 * much of it lies left of the point, `half` how far the point reaches. It moves only where the window ends above it.
 */
export function slipPlace(point: { x: number; y: number; at: number; half: number }, { w, h }: { w: number; h: number }, width: number): SlipPlace {
  // It hangs askew, and a great one is drawn a little larger.
  const edge = 8 + Math.round(h * 0.06);
  const left = point.x - w * point.at, top = point.y - h * 1.25;
  const down = Math.max(0, Math.round(edge - top));
  let aside = 0;
  if (down && top + down + h > point.y - point.half) {
    aside = point.at > 0.5 ? point.x - point.half - edge - (left + w) : point.x + point.half + edge - left;
    aside = Math.round(Math.max(edge - left, Math.min(aside, width - edge - left - w)));
  }
  return { left: left + aside, top: top + down, right: left + aside + w, bottom: top + down + h, aside, down };
}

/** A figure that stays on a line while its multipliers are applied, then rises away. */
export interface Tally {
  /** Roll the figure to a new value over `ms`. */
  roll(from: bigint, to: bigint, ms: number): Promise<void>;
  /** Stamp a multiplier beside the figure. `life` is how long the stamp stays, in milliseconds. */
  stamp(text: string, index: number, size: number, life?: number): void;
  /** Let it go: it rises and fades. */
  release(tone: string, life?: number): void;
}

export interface View {
  revealAll(): boolean;
  ledgerPage(entries: LedgerEntry[], first: boolean, brisk: boolean): ReturnType<typeof openLedger> | null;
  millSeal(beat: MillBeat | FormationBeat, level: Level, motion: number, index?: number, count?: number): ReturnType<typeof millSeal>;
  cancelDrag(): boolean;
  paint(model: Model): void;
  /** Gives the focus to the stand if nothing has it. */
  focusStand(): void;
  /** Goes by the open record again: a key set into it after the view has drawn it makes it taller. */
  passCovered(): void;
  /**
   * In the engraved edition, on the sheet: a key that reads a page down, given to the frame the text is
   * read through (the Codex's page, the case's list), since the window there never scrolls.
   */
  readOn(event: KeyboardEvent): void;
  /** The score figures and needle only, for each frame of the score rolling up. Exact digits. */
  roll(shown: string): void;
  /** A figure or word over the board. `life` is how long it stays, in milliseconds. */
  glowIncome(positions: Set<number>, duration: number): void;
  floatAt(x: number, y: number, text: string, tone: string, life?: number): void;
  /**
   * Clear the board's figures for what comes next: each fades out quickly. `only` limits it to figures
   * that match a selector. Tags, pegs, coins and summaries stay, because they say what was kept.
   */
  fade(only?: string): void;
  /** Musical notes escaping the grille. */
  notes(kind: NoteKind, count: number): void;
  /** The board jolts in its brass frame, or with `whole` the entire case. 0 is a nudge, 1 is a slam. */
  jolt(power: number, whole?: boolean): void;
  /** The tally needle whips round this many times before settling. */
  spin(turns: number): void;
  /** One rivet leaves its hole and comes back. */
  popRivet(): void;
  /** The pouch flares gilt: The Phoenix returned the discard pile to it. */
  flareBag(): void;
  /** The trader's arm shoots out, takes the coins, and the ware drops to the device. */
  snatch(kind: WareKind, offer: number, service?: ShopServiceOffer): void;
  /** The Shopkeeper says something. */
  say(line: string, hold?: number): void;
  /** The burin bites into a point on the engraving tray's miniature board. */
  engraveCut(pos: number): void;
  /** His eyes go somewhere other than the pointer for a while. */
  gaze(where: Gaze, hold?: number): void;
  /** A mill, a resonance hop or a formation connects: one more note in the crescendo. */
  crescendo(hit: CrescendoHit): void;
  /** The chain breaks. */
  slack(held: number, line: string): void;
  /** The chain is held through an action that scored nothing. */
  hold(held: number, line: string): void;
  /** The chain's last link of an action resolves. */
  resolveChain(chain: number): void;
  /** Points travel from the board to the counter; the counter answers when they arrive. Returns the travel time. */
  deliver(x: number, y: number, level: number): number;
  /** The counter takes a delivery: a small knock, or a heavy one. */
  receive(level: number): void;
  /** A figure on a line that is multiplied in place. */
  tally(x: number, y: number, value: string, tone: string): Tally;
  /** A relic's medallion sends its contribution to a point on the board. */
  tether(relic: RelicId, x: number, y: number): void;
  /** A growth tag pinned by a relic's medallion in the rack: what that relic keeps for the rest of the Attempt. */
  pin(relic: RelicId, text: string, life?: number): void;
  /** The target has just been crossed. */
  crossTarget(kind: 'narrow' | 'clear' | 'overwhelming'): void;
  /** The whole apparatus answers an extraordinary action. */
  culminate(level: number): void;
  /** The connections through a point catch the light as a stone settles there. */
  touchLines(ids: number[]): void;
  /** Lines just brought within one stone of a mill. */
  forming(ids: number[]): void;
  /**
   * The Smaragdine Tablet: the stones lift, turn half a circle about the center, and settle, over `ms`.
   * `done` resolves once they have settled; `finish` sets them down at once.
   */
  invert(ms: number): { done: Promise<void>; finish(): void };
  /**
   * A formation's own figure on the grooves as it scores: `lines` carry it, `from` are the lines it
   * draws on (the mills a Bridge joins, the line an Exchange left, the mills a Linked Mill touches).
   */
  figure(kind: FormationId, lines: number[], from?: number[]): void;
  /** A study or breakthrough just bought, said over the counter a moment: what changed, and that practice is kept. */
  learned(card: LearnedCard): void;
}

/** What a study or a breakthrough bought in the Workshop changed, for its brief card over the counter. */
export interface LearnedCard {
  kind: StudyKind;
  name: string;
  /** "Mastery II → III", "First Breakthrough". */
  head: string;
  /** The bonus, or the multiplier, before and after: "+75" and "+120", "×1" and "×2". */
  from: string;
  to: string;
  note: string;
  /** A breakthrough's tier, for its seal. */
  tier?: number;
}

export interface CrescendoHit {
  trace?: boolean;
  mills: number[];
  color: MillColor;
  chain: number;
  milestone: string | null;
}

/** A kind of ware in the case; `bonus` is a relic an Omen earned, or The Appraiser's, which stands apart from it. */
export type WareKind = 'relic' | 'stone' | 'stock' | 'engraving' | 'mastery' | 'service' | 'bonus';

type Surface = {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
};
const surfaces = new WeakMap<HTMLCanvasElement, Surface | null>();

/**
 * The drawing surface behind one of the effect canvases (the ringing strings, the ripples). Where the
 * browser allows, the canvas hands its drawing to an offscreen surface whose frames go straight to the
 * compositor: drawn on the page's own canvas, each frame of a long crescendo had the page wait while
 * the whole bitmap was handed over, and that wait was most of the frame.
 */
function surfaceOf(el: HTMLCanvasElement): Surface | null {
  if (surfaces.has(el)) return surfaces.get(el) ?? null;
  let canvas: HTMLCanvasElement | OffscreenCanvas = el;
  if (typeof el.transferControlToOffscreen === 'function') {
    try {
      canvas = el.transferControlToOffscreen();
    } catch {
      canvas = el;
    }
  }
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  const surface = ctx ? { canvas, ctx } : null;
  surfaces.set(el, surface);
  return surface;
}

/**
 * Shows or hides an element, writing only when that changes: the view is painted on every hover and
 * every beat, and each write of `hidden`, even of the same value, sends the element to be restyled.
 */
function setHidden(el: HTMLElement | null | undefined, hidden: boolean) {
  if (el && el.hidden !== hidden) el.hidden = hidden;
}

/**
 * The way between the table and the Workshop is a blink, not a climb: the room darkens to lacquer,
 * the storeys change places while nothing can be seen, and the light comes back. Nothing large ever
 * slides across the screen, so the passage is easy on the eyes and costs the compositor one layer.
 */
const DIM_MS = 300;
const DARK_MS = 90;
const LIFT_MS = 460;
/** The whole passage, from the first shade to the last. */
const PAN_MS = DIM_MS + DARK_MS + LIFT_MS;
/** How long the pointer rests on a ware it crosses toward the panel before that ware is picked out. */
const HOVER_REST_MS = 120;
/** The parts of the stand that may scroll. */
const DEN_PANELS = '.stand, .den-bonus, .den-relics, .ware-detail, .detail-words';
const passageScale = (next: Model) => prefersStill() ? 0 : next.settings.quickAttempts ? .24 : 1;

export function createView(root: HTMLElement, hooks: Hooks): View {
  watchUpdates();
  root.innerHTML = `<div id="screen"></div><div id="pause" class="overlay pause-mode" data-act="pause-backdrop" hidden></div><aside id="debug" class="debug" hidden></aside><div id="tip" class="tip" role="tooltip" hidden></div>`;
  const screen = root.querySelector('#screen') as HTMLElement;
  const pause = root.querySelector('#pause') as HTMLElement;
  const debug = root.querySelector('#debug') as HTMLElement;
  const tip = root.querySelector('#tip') as HTMLElement;
  tip.setAttribute('role', 'tooltip');
  tip.tabIndex = -1;
  debug.innerHTML = debugMarkup();

  let revealAll: (() => boolean) | undefined;
  let stopFilm: (() => void) | undefined;
  let leaveCodex: (() => void) | undefined;
  let mounted: Model['screen'] | null = null;
  let mountKey = '';
  /** The key in the study that led away from it, for the focus on the way back. */
  let ledAway: string | null = null;
  /** The board and instrument the cabinet shows as chosen. */
  let cabinetKey = '';
  let model: Model | null = null;
  let geometry: BoardGeometry = boardOf('classic');
  let millEls: SVGGElement[] = [];
  let ringAngles = [0, 0, 0];
  let turnKey = '';
  let turnGhostKey = '';
  let inkKey = '';
  let millClass: string[] = [];
  let strainLevel = '';
  let revealKey = '';
  let auspiceKey = '';
  let wearStamp = '';
  let instrumentKey = '';
  let lookFrame = 0;
  let tipW = 0;
  let tipH = 0;
  let tipPoint: DOMRect | null = null;
  let tipFrame: DOMRect | null = null;
  let previewBottom = 0;
  /** The window the open tip was placed in. */
  let tipWindow = { width: 0, height: 0 };
  /** Where the forecast's slip stands in the window, for the tip to keep clear of. */
  let slipBox: SlipPlace | null = null;
  let lookX = 0;
  let lookY = 0;
  let handKey = '';
  let handIds: string[] = [];
  let prismIds: readonly string[] = [];
  let relicKey = '';
  let markKey = '';
  /** The discard relics' marks on their medallions, apart from the engravings' `markKey`. */
  let relicMarkKey = '';
  let overlayKey = '';
  let recordKey = '';
  let pauseKey = '';
  let socketStamp = '';
  let plateStamp = '';
  let layerStamp = '';
  let ghostStamp = '';
  let introStamp = '';
  let stoneKey = '';
  let pegKey = '';
  let purseKey = '';
  let tierKey = -1;
  let spinning = false;
  let denKey = '';
  /** Watches the den's size, to fit a room's picture to it; and the den it watches. */
  let stageFit: ResizeObserver | null = null;
  let stageDen: HTMLElement | null = null;
  /** The visit the case was last drawn for, and how often it had been restocked by then. */
  let denVisit = '';
  let denRestocks = 0;
  /** The ware picked out on the stand, and the stand it was picked on: a fresh stand picks again. */
  let pick: WarePick | null = null;
  /** Whether the ware was picked with a click or a key. The pointer passing over another then leaves it. */
  let pinned = false;
  /** Where the pointer last was on the ware picked out, and the ware it rests on on its way to the panel. */
  let pickedAt: { x: number; y: number } | null = null;
  let restTimer = 0;
  let firstWareClick: HTMLElement | null = null;
  let pickStand = '';
  /** Whether the next Measure's rules are folded out. Folded again on every visit. */
  let rulesOpen = false;
  /** The ware just bought, so its card is stamped as it is drawn again. */
  let justSold: string | null = null;
  /** The key on the stand that had the focus as a restock began, for the focus to come back to after. */
  let heldFocus: string | null = null;
  /** What had the focus as a sheet or a tray opened over the floors, to be given it again as it closes. */
  let opener: FocusHeld | null = null;
  /** The same, for the Escape menu. */
  let pauser: FocusHeld | null = null;
  /** Set as the sheet closes; the focus goes back once the floors are no longer inert. */
  let reopen = false;
  let atDen = false;
  let panUntil = 0;
  /** Bumped by every pan, so a pan overtaken by another does not finish. */
  let panSerial = 0;
  /** Ambient loops held while out of view or while the room is dark between storeys. */
  const held = new Set<Animation>();
  /**
   * The table's ambient loops, hushed while a long crescendo plays out (see hush()). Kept apart from
   * `held`, which is the passage's, so the one never wakes what the other is holding.
   */
  const hushed = new Set<Animation>();
  let hushing = false;
  let settling = false;
  let slackTimer = 0;
  let lastFlash = 0;
  let ripplesSeed = 1;
  let rippleFrame = 0;
  let rippleScale = 1;
  let rippleBox: [number, number, number, number] | null = null;
  const rings: Ring[] = [];
  const ringPaths = Array.from({ length: 8 }, (_, i) => new Path2D(roughCircle(0, 0, 47, rand(900 + i), 1.4, 28)));
  let speechTimer = 0;
  let lastAct = '';
  let gazeTimer = 0;
  let gazeUntil = 0;
  /** Bumped by every change of his face, so an older one does not clear a newer. */
  let moodToken = 0;
  let pointTimer = 0;
  let idleTimer = 0;
  let eerieTimer = 0;
  let eerieEnd = 0;
  let lastWare: HTMLElement | null = null;
  let stringFrame = 0;
  const strings: Wire[] = [];
  const pieces = new Map<string, HTMLButtonElement>();

  ignoreDoublePresses();
  // Where words can be selected, the second press of a double click must not mark one on the page the first one opened. The dialogs stand outside the root.
  let pressed: EventTarget | null = null;
  document.addEventListener('mousedown', (event) => {
    if (event.detail > 1 && event.target !== pressed && !(event.target as Element).closest('button, input, select, textarea')) event.preventDefault();
    else pressed = event.target;
  });

  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target.closest('[inert]')) return;
    if (target.dataset.act === 'pause-backdrop') {
      hooks.menu(null);
      return;
    }
    if (target.dataset.act === 'backdrop') {
      if (model?.curating) hooks.cancelCurate();
      else if (model?.sheetOpen) hooks.closeReckoning();
      else if (model?.caseOpen) hooks.closeCase();
      else if (model?.challenge.inspect) hooks.inspect(null);
      else if (model?.bagOpen) hooks.closeBag();
      else if (model?.ledgerOpen) hooks.closeLedger();
      else if (model?.picking) hooks.cancelPick();
      return;
    }
    // A familiar Omen's page is set aside by a click anywhere on it.
    if (model?.challenge.intro && model.challenge.familiar && target.closest('#omen-intro') && !target.closest('[data-act="omen-begin"]')) {
      hooks.dismissOmen();
      return;
    }
    // The next Measure's rules, folded out over the stand, fold away at a click anywhere else but in a sheet opened from them.
    if (atDen && rulesOpen && !target.closest('.omen-notice, #overlay')) foldRules(false);
    const actEl = target.closest('[data-act]') as HTMLElement | null;
    if (!actEl || !model) return;
    if ((actEl as HTMLButtonElement).disabled) return;
    if (actEl.getAttribute('aria-disabled') === 'true') {
      if (actEl.dataset.why) hooks.declined(actEl.dataset.why);
      return;
    }
    const act = actEl.dataset.act;
    lastAct = act ?? '';
    if (act === 'sheet') return;
    if ((act === 'degrees' || act === 'mastery') && model.degrees) {
      showDegrees(model.degrees, model.screen === 'select' ? hooks.chooseDegree : undefined, act === 'mastery');
      return;
    }
    if (act === 'choose-board') hooks.chooseBoard((actEl.dataset.board ?? 'classic') as BoardId);
    else if (act === 'choose-instrument') hooks.chooseInstrument((actEl.dataset.instrument ?? 'astrolabe') as InstrumentId);
    else if (act === 'keeper-book') hooks.keeperBook();
    else if (act === 'counsel') hooks.counsel();
    else if (act === 'first-lesson') hooks.firstLesson();
    else if (act === 'begin-chosen') hooks.beginRun();
    else if (act === 'continue-attempt') hooks.continueAttempt();
    else if (act === 'save-quit') hooks.saveAndQuit();
    else if (act === 'new-run') {
      const raw = (root.querySelector('#title-seed-input') as HTMLInputElement | null)?.value ?? '';
      const parsed = Number(raw);
      hooks.newRun(model.debug && raw.trim() !== '' && Number.isFinite(parsed) ? parsed : undefined);
    } else if (act === 'codex') hooks.codex();
    else if (act === 'settings') hooks.settings();
    else if (act === 'begin-studies') hooks.beginStudies();
    else if (act === 'title') hooks.title();
    else if (act === 'ending-9' || act === 'ending-18') showLeaves([act]);
    else if (act === 'bell-tag') showTag(hooks.toy);
    else if (act === 'bell-figure') showFigure(hooks.toy);
    else if (act === 'downstairs') hooks.downstairs();
    else if (act === 'school') hooks.school();
    else if (act === 'first-game') hooks.firstGame();
    else if (act === 'cold-floor') hooks.coldFloor();
    else if (act === 'concession') sitWithHim(hooks.toy, hooks.coldFloor);
    else if (act === 'last-stone') liftLastStone(screen, hooks.toy, hooks.firstGameRoom.still);
    else if (act === 'lamplight') showLamplight(hooks.toy, model?.lamplit ?? [], model?.degrees?.level, hooks.holdLamp);
    else if (act === 'tablet') showTablet(hooks.toy, hooks.school);
    else if (act === 'school-fire') {
      showFires(hooks.toy, Number(actEl.dataset.n), () => {
        if (model?.screen === 'school') redrawRoom(schoolMarkup(), 'nav [data-act="school-fire"]');
      });
    } else if (act === 'school-compose') showCompose(hooks.toy);
    else if (act === 'school-archive') showArchive(hooks.toy, (code) => showComposition(hooks.toy, code));
    else if (act === 'school-ending') showSchoolEnding(hooks.toy);
    else if (act === 'school-morning') {
      toggleMorning(hooks.toy);
      redrawRoom(schoolMarkup(), 'nav [data-act="school-morning"]');
    }
    else if (act === 'lost-things') showCabinet(hooks.toy);
    else if (act === 'examination') showExamination(hooks.toy);
    else if (act === 'copy-hand') {
      const { ink } = copyFinds();
      if (ink !== 'all') showHand(hooks.toy, ink);
    } else if (act === 'copy-lay') showLaying(hooks.toy);
    else if (act === 'copy-bound') showBinding(hooks.toy);
    else if (act === 'disputes') showDisputes(hooks.toy);
    else if (act === 'best-actions') showBest(hooks.toy);
    else if (act === 'sky') showSky(hooks.toy);
    else if (act === 'sky-astrolabe') showAstrolabe(hooks.toy);
    else if (act === 'sky-chart') showChart(hooks.toy);
    else if (act === 'sky-disc') showDisc(hooks.toy, () => hooks.chooseBoard('firmament'));
    else if (act === 'automaton') showAutomaton(hooks.toy, { blackKey: model.relics.includes('the-black-key'), workshop: model.phase === 'shop' });
    else if (act === 'measures') showMeasures(hooks.toy);
    else if (act === 'tenth-moth') showMark(hooks.toy);
    else if (act === 'tenth-picture') showPicture(hooks.toy);
    else if (act === 'tenth-omens') showOmens(hooks.toy);
    else if (act === 'tenth-sight') {
      const words = toggleSight(hooks.toy);
      const said = root.querySelector<HTMLElement>('.study-news');
      if (said) said.textContent = words;
      if (model.screen === 'codex') actEl.textContent = sightWords();
    } else if (act === 'tenth-still') {
      showStill(hooks.toy, () => {
        if (model?.screen === 'downstairs') redrawRoom(downstairsMarkup(bellFinds().visits, counterState()), '#below-title');
      });
    } else if (act === 'record-back') showRecordBack(hooks.toy, model.boardId, model.strokes);
    else if (act === 'letters') showLetters(hooks.toy);
    else if (act === 'other-counter') {
      const again = () => {
        if (model?.screen === 'downstairs') redrawRoom(downstairsMarkup(bellFinds().visits, counterState()), 'nav [data-act="other-counter"]');
      };
      if (!showCounter(hooks.toy, model.open, again)) {
        hooks.toy('creak');
        askAboutChair(screen);
      }
    } else if (act === 'ninth-bell') {
      hooks.toy('bell', NINTH_STEP);
      const swing = screen.querySelector('.below-bell .swing');
      swing?.classList.remove('ringing');
      void swing?.getBoundingClientRect();
      swing?.classList.add('ringing');
    }
    else if (act === 'reserve-ware') hooks.reserve((actEl.dataset.kind ?? 'relic') as WareKind, Number(actEl.dataset.offer));
    else if (act === 'menu-resume') hooks.menu(null);
    else if (act === 'menu-main' || act === 'pause') hooks.menu('main');
    else if (act === 'menu-settings') hooks.menu('settings');
    else if (act === 'menu-leave') hooks.menu('leave');
    else if (act === 'menu-leave-confirm') hooks.abandon();
    else if (act === 'mute' || act === 'set-mute') hooks.toggleMute();
    else if (act === 'pace') hooks.togglePace();
    else if (act === 'set-tempo') hooks.setTempo((actEl.dataset.tempo ?? 'measured') as Tempo);
    else if (act === 'set-workshop') hooks.setWorkshop((actEl.dataset.workshop ?? 'lab') as WorkshopTheme);
    else if (act === 'reckoning') hooks.openReckoning();
    else if (act === 'close-reckoning') hooks.closeReckoning();
    else if (act === 'case') {
      hooks.openCase();
      const id = actEl.dataset.relic;
      if (id) {
        const entry = root.querySelector<HTMLElement>(`.case-entry[data-specimen="${id}"]`);
        entry?.classList.add('indicated');
        entry?.scrollIntoView({ block: 'nearest' });
      }
    }
    else if (act === 'close-case') hooks.closeCase();
    else if (act === 'return-relic') hooks.returnRelic(actEl.dataset.relic as RelicId);
    else if (act === 'return-treasure') hooks.returnTreasure(actEl.dataset.treasure as DepthId);
    else if (act === 'set-quick') hooks.toggleQuickAttempts();
    else if (act === 'set-still') hooks.toggleStill();
    else if (act === 'record-fold') hooks.record('fold');
    else if (act === 'record-unfold') hooks.record('unfold');
    else if (act === 'record-onward') hooks.record('onward');
    else if (act === 'record-open') hooks.record('open');
    else if (act === 'codex-go') {
      const page = root.querySelector(`#codex-${actEl.dataset.page ?? ''}`) as HTMLElement | null;
      hooks.cue('page');
      page?.scrollIntoView({ behavior: motionStill() ? 'auto' : 'smooth', block: 'start' });
    }
    else if (act === 'hand') hooks.selectHand(Number(actEl.dataset.index));
    else if (act === 'seat') hooks.seat(Number(actEl.dataset.pos));
    else if (act === 'piece') hooks.piece(Number(actEl.dataset.pos));
    else if (act === 'discard') hooks.discard();
    else if (act === 'curate') hooks.curate(Number(actEl.dataset.pick ?? 0));
    else if (act === 'cancel-curate') hooks.cancelCurate();
    else if (act === 'pile') hooks.openPile();
    else if (act === 'bag') hooks.toggleBag();
    else if (act === 'close-bag') hooks.closeBag();
    else if (act === 'ledger') hooks.toggleLedger();
    else if (act === 'close-ledger') hooks.closeLedger();
    else if (act === 'end-round') hooks.endRound();
    else if (act === 'relic') hooks.relic(actEl.dataset.relic as TraySource, actEl.dataset.arg ?? '');
    else if (act === 'crucible-type') hooks.crucible('type', actEl.dataset.type ?? '');
    else if (act === 'crucible-heir') hooks.crucible('heir', actEl.dataset.id ?? '');
    else if (act === 'restock') hooks.restock();
    else if (act === 'pick-ware') {
      // Use the browser's double-click interval, but never pair clicks across cards or restocks.
      const twice = ENGRAVED && event.detail === 2 && firstWareClick === actEl;
      firstWareClick = ENGRAVED && event.detail === 1 && !event.shiftKey &&
        (!('pointerType' in event) || event.pointerType !== 'touch') ? actEl : null;
      if (!twice || actEl.getAttribute('aria-pressed') !== 'true') {
        pickWare({ kind: actEl.dataset.kind as WareKind, offer: Number(actEl.dataset.offer) });
      }
      if (event.shiftKey || twice) quickBuy();
    }
    else if (act === 'den-rules') foldRules(!rulesOpen);
    else if (act === 'buy-ware') {
      const offer = Number(actEl.dataset.offer);
      const kind = actEl.dataset.kind as WareKind;
      if (kind === 'stock') hooks.buyStock(offer);
      else if (kind === 'stone') hooks.buyStone(offer);
      else if (kind === 'service') hooks.buyService(offer);
      else if (kind === 'relic') hooks.buyRelic(offer);
      else if (kind === 'bonus') hooks.buyRelic(offer, true);
      else if (kind === 'engraving') hooks.buyEngraving(offer);
      else if (kind === 'mastery') hooks.buyMastery(offer);
    }
    else if (act === 'service-back') hooks.buyService(Number(actEl.dataset.offer));
    else if (act === 'service-stone') hooks.chooseServiceStone(actEl.dataset.id ?? '');
    else if (act === 'service-color') hooks.chooseServiceColor((actEl.dataset.color ?? 'red') as Color);
    else if (act === 'confirm-service') hooks.confirmService();
    else if (act === 'begin-run' || (act === 'reveal' && event.detail <= 1)) hooks.advanceReveal();
    else if (act === 'engrave-pos') hooks.chooseEngraving(Number(actEl.dataset.pos));
    else if (act === 'confirm-engraving') hooks.confirmEngraving();
    else if (act === 'leave') hooks.leave();
    else if (act === 'endless') hooks.endless();
    else if (act === 'reveal-all') revealAll?.();
    else if (act === 'advance-finale') hooks.advanceFinale();
    else if (act === 'credits') void showCredits();
    else if (act === 'update-game') updateGame();
    else if (act === 'set-fullscreen') hooks.setFullscreen(!desktop()?.isFullscreen());
    else if (act === 'quit-game') desktop()?.quit();
    else if (act === 'beyond') hooks.beyond();
    else if (act === 'copy-playlog') hooks.copyPlaylog();
    else if (act === 'cancel-pick') hooks.cancelPick();
    else if (act === 'choose-stone') hooks.chooseStone(actEl.dataset.id ?? '');
    else if (act === 'nature-stone') hooks.chooseNatureStone(actEl.dataset.id ?? '');
    else if (act === 'confirm-nature') hooks.confirmNature();
    else if (act === 'debug-seed') hooks.debugSeed(readNumber('#dbg-seed'));
    else if (act === 'debug-money') hooks.debugMoney(readNumber('#dbg-money'));
    else if (act === 'debug-relic') {
      const id = (root.querySelector('#dbg-relic') as HTMLSelectElement).value as RelicId;
      hooks.debugRelic(id);
    } else if (act === 'debug-upgrade') {
      const id = (root.querySelector('#dbg-stone') as HTMLSelectElement).value;
      const type = (root.querySelector('#dbg-type') as HTMLSelectElement).value as StoneType;
      hooks.debugUpgrade(id, type);
    } else if (act === 'debug-engraving') {
      const id = (root.querySelector('#dbg-engraving') as HTMLSelectElement).value as EngravingId;
      hooks.debugEngraving(id, readNumber('#dbg-engraving-pos'));
    } else if (act === 'debug-target') hooks.debugTarget(readNumber('#dbg-target'));
    else if (act === 'debug-actions') hooks.debugActions(readNumber('#dbg-actions'));
    else if (act === 'debug-layout') hooks.debugLayout((root.querySelector('#dbg-formation') as HTMLSelectElement).value as FormationId);
    else if (act === 'debug-restart') hooks.debugRestart();
    else if (act === 'debug-hold') hooks.debugHold();
    else if (act === 'debug-crescendo') hooks.debugCrescendo();
    else if (act === 'omen-begin') hooks.dismissOmen();
    else if (act === 'inspect') hooks.inspect(Number(actEl.dataset.round));
    else if (act === 'close-inspect') hooks.inspect(null);
    else if (act === 'debug-omen') hooks.debugChallenge({ kind: 'omen', id: (root.querySelector('#dbg-omen') as HTMLSelectElement).value as OmenId });
    else if (act === 'debug-affliction') {
      const severity = (root.querySelector('#dbg-severity') as HTMLSelectElement).value as Severity;
      const kinds = [...root.querySelectorAll<HTMLInputElement>('.dbg-kinds input:checked')].map((box) => box.value as AfflictionKind);
      hooks.debugChallenge({ kind: 'affliction', severity, kinds });
    } else if (act === 'debug-clear') hooks.debugChallenge({ kind: 'clear' });
    else if (act === 'debug-mark') hooks.debugChallenge({ kind: 'mark', mark: (root.querySelector('#dbg-mark') as HTMLSelectElement).value, pos: readNumber('#dbg-mark-pos') - 1, color: (root.querySelector('#dbg-mark-color') as HTMLSelectElement).value as OrdinaryColor });
    else if (act === 'debug-sever') hooks.debugChallenge({ kind: 'sever', a: readNumber('#dbg-sever-a') - 1, b: readNumber('#dbg-sever-b') - 1, mark: (root.querySelector('#dbg-link') as HTMLSelectElement).value as 'severance' | 'discord' | 'ratchet' });
    else if (act === 'debug-step') hooks.debugChallenge({ kind: 'step' });
    else if (act === 'debug-open-seals') hooks.debugChallenge({ kind: 'open-seals' });
    else if (act === 'debug-schedule') {
      const ids = ['#dbg-lesser', '#dbg-greater', '#dbg-final'].map((id) => (root.querySelector(id) as HTMLSelectElement).value as OmenId);
      hooks.debugChallenge({ kind: 'schedule', ids });
    } else if (act === 'debug-challenges') hooks.debugChallenge({ kind: 'enabled', on: actEl.dataset.on === '1' });
    else if (act === 'debug-combined') {
      const raw = (root.querySelector('#dbg-combined') as HTMLInputElement).value.trim();
      hooks.debugChallenge({ kind: 'combined', from: raw === '' ? null : Number(raw) });
    } else if (act === 'debug-simulate') hooks.debugChallenge({ kind: 'simulate', count: 12 });
    else if (act === 'debug-strain') {
      const raw = actEl.dataset.tier ?? '';
      hooks.debugStrain(raw === 'auto' ? null : (Number(raw) as Tier));
    }
  });

  const dragGhost = document.createElement('div');
  dragGhost.className = 'drag-ghost';
  dragGhost.hidden = true;
  document.body.appendChild(dragGhost);
  let pointerDrag: { id: number; token: string; x: number; y: number; active: boolean } | null = null;

  // A finger chooses with taps. Moved, it scrolls the page, and the choice already made is kept.
  root.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary || pointerDrag) return;
    const el = (event.target as HTMLElement).closest?.('[data-drag]') as HTMLElement | null;
    if (!el) return;
    pointerDrag = { id: event.pointerId, token: el.dataset.drag ?? '', x: event.clientX, y: event.clientY, active: false };
  });

  window.addEventListener('pointermove', (event) => {
    if (pointerDrag?.id !== event.pointerId) return;
    const dx = event.clientX - pointerDrag.x;
    const dy = event.clientY - pointerDrag.y;
    if (!pointerDrag.active && dx * dx + dy * dy < 36) return;
    if (!pointerDrag.active) {
      pointerDrag.active = true;
      tip.hidden = true;
      hooks.dragStart(pointerDrag.token);
      const source = root.querySelector(`[data-drag="${pointerDrag.token}"]`);
      dragGhost.innerHTML = source?.querySelector('svg.stone-art')?.outerHTML ?? '';
      dragGhost.classList.toggle('wild', !!source?.classList.contains('wild'));
      dragGhost.hidden = false;
    }
    // Moved by transform alone, so following the pointer never asks for a layout.
    const tiltX = Math.max(-14, Math.min(14, dx * 0.04));
    dragGhost.style.transform = `translate(${event.clientX}px, ${event.clientY}px) translate(-50%, -60%) rotate(${tiltX.toFixed(1)}deg)`;
    const seat = nearestDropSeat(event.clientX, event.clientY);
    hooks.dragHover(seat ? Number(seat.dataset.pos) : null);
  });

  window.addEventListener('pointerup', (event) => {
    if (pointerDrag?.id !== event.pointerId) return;
    if (!cancelDrag()) return;
    const seat = nearestDropSeat(event.clientX, event.clientY);
    if (seat) hooks.drop(Number(seat.dataset.pos));
    pressTold();
    hooks.dragEnd();
  });

  /** Include refused points so dragging can explain them too. The drop handler checks legality. */
  function nearestDropSeat(clientX: number, clientY: number): HTMLElement | null {
    const seats = [...root.querySelectorAll<HTMLElement>('.face > .seats > .seat')];
    const centers = seats.map((seat) => {
      const rect = seat.getBoundingClientRect();
      return { seat, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });
    let best: { seat: HTMLElement; dist: number } | null = null;
    for (const entry of centers) {
      let neighbor = Infinity;
      for (const other of centers) {
        if (other === entry) continue;
        const gap = Math.hypot(entry.x - other.x, entry.y - other.y);
        if (gap > 0 && gap < neighbor) neighbor = gap;
      }
      const dist = Math.hypot(clientX - entry.x, clientY - entry.y);
      const reach = neighbor * 0.48;
      if (dist <= reach && (!best || dist < best.dist)) best = { seat: entry.seat, dist };
    }
    return best?.seat ?? null;
  }

  /** Pointing at or focusing a slot in the cabinet shows it in its drawer's line; leaving puts the choice back. */
  let looking = '';
  function previewSlot(slot: HTMLElement | null) {
    const boardNote = root.querySelector('#board-note') as HTMLElement | null;
    const deviceNote = root.querySelector('#device-note') as HTMLElement | null;
    if (!boardNote || !deviceNote || !model) return;
    const boardId = (slot?.dataset.board as BoardId | undefined) ?? model.choice.board;
    const instrumentId = (slot?.dataset.instrument as InstrumentId | undefined) ?? model.choice.instrument;
    const key = `${boardId}|${instrumentId}`;
    if (key === looking) return;
    looking = key;
    boardNote.innerHTML = cabinetNote('board', boardId, boardId !== model.choice.board, model.open);
    deviceNote.innerHTML = cabinetNote('instrument', instrumentId, instrumentId !== model.choice.instrument, model.open);
  }
  root.addEventListener('pointerover', (event) => {
    const slot = (event.target as HTMLElement).closest?.('.cabinet .slot') as HTMLElement | null;
    if (slot) previewSlot(slot);
  });
  root.addEventListener('pointerout', (event) => {
    const slot = (event.target as HTMLElement).closest?.('.cabinet .slot');
    if (slot && !(event.relatedTarget as HTMLElement | null)?.closest?.('.cabinet .slot')) previewSlot(null);
  });
  root.addEventListener('focusin', (event) => {
    const slot = (event.target as HTMLElement).closest?.('.cabinet .slot') as HTMLElement | null;
    if (slot) previewSlot(slot);
  });
  root.addEventListener('focusout', (event) => {
    if ((event.target as HTMLElement).closest?.('.cabinet .slot') && !(event.relatedTarget as HTMLElement | null)?.closest?.('.cabinet .slot')) previewSlot(null);
  });

  /*
   * Tips for keys and fingers as well as the pointer. A keyboard focus shows the tip of what is
   * focused; a touch shows it on a long press, or on a tap where
   * the thing only has words to give; Escape, or a touch elsewhere, puts it away.
   */
  let tipBy: 'pointer' | 'focus' | 'touch' | null = null;
  let pressTimer = 0;
  let press: { id: number; x: number; y: number; host: HTMLElement } | null = null;
  /** What a pointer over the board asks about: a point, or a stone the chosen one would change places with. */
  const POINTED = '.seat, .piece.swap-target, .piece.swap-refused';
  const pressTold = swallowToldPress(root);
  // A hurry consumes just its own release. A new press can select a stone immediately.
  let hurrying: { id: number; x: number; y: number } | null = null;
  root.addEventListener('pointerdown', event => {
    hurrying = null;
    if (!event.isPrimary || event.button !== 0 || !model?.animating || model.menu ||
        !(event.target as Element)?.closest('.table')) return;
    event.stopImmediatePropagation();
    pressTold();
    // A finger may be about to scroll the page, so it hurries as it lifts from where it came down.
    if (event.pointerType === 'touch') hurrying = { id: event.pointerId, x: event.clientX, y: event.clientY };
    else hooks.hurry();
  }, true);
  root.addEventListener('pointerup', event => {
    if (hurrying?.id === event.pointerId && Math.hypot(event.clientX - hurrying.x, event.clientY - hurrying.y) <= 10) hooks.hurry();
    hurrying = null;
  }, true);
  // A key with no tip of its own shows the one it holds: the Curator's keys, each holding a stone.
  const tipHostOf = (el: HTMLElement | null): HTMLElement | null => (el?.closest?.('[data-tip]') as HTMLElement | null)
    ?? (el?.matches?.('button') ? el.querySelector<HTMLElement>('[data-tip]') : null);
  let linkHost: HTMLElement | null = null;
  function inspectLinks(host: HTMLElement | null) {
    linkHost = host;
    const pos = host?.dataset.tip === 'position' ? Number(host.dataset.pos) : -1;
    const relic = host?.closest('#relics') ? host.dataset.relic : null;
    root.querySelectorAll<SVGGElement>('#relic-lines .relic-link:not(.paying)').forEach((el) => {
      const link = model?.relicLines.links?.[Number(el.dataset.index)];
      if (!link) return;
      const id = link.kind === 'thread' ? 'the-invisible-thread' : 'the-' + link.kind;
      el.classList.toggle('inspected', id === relic || link.from.includes(pos) || link.to.includes(pos));
    });
  }
  /** The stone or point inspected with I: it is described by the tip while the tip is open. */
  let inspected: HTMLElement | null = null;
  const hideTip = () => {
    if (linkHost) inspectLinks(null);
    tip.hidden = true;
    tipBy = null;
    inspected?.removeAttribute('aria-describedby');
    inspected = null;
  };
  /** A tip a finger raised goes, and the forecast raised with it. */
  const endHold = () => {
    hideTip();
    hooks.hover(null);
  };
  function describeFocus(target: HTMLElement) {
    const host = tipHostOf(target);
    if (!host) return;
    const rect = host.getBoundingClientRect();
    showTip(host, rect.left + rect.width / 2, rect.bottom - 8, false, true);
    tipBy = 'focus';
    if (!tip.hidden && host.dataset.tip === 'measure') {
      inspected = host;
      host.setAttribute('aria-describedby', tip.id);
    }
  }
  // The table moves focus after every move. Keep the score and legal destinations
  // clear until the player asks to inspect the focused stone or point.
  root.addEventListener('focusin', (event) => {
    const target = event.target as HTMLElement;
    if (target.matches('.face .seat, .face .piece')) {
      const cursor = root.querySelector<HTMLElement>('.point-cursor')!;
      const point = geometry.points[Number(target.dataset.pos)];
      cursor.style.left = `${point.x}%`;
      cursor.style.top = `${point.y}%`;
      cursor.dataset.ring = String(point.ring);
    }
    if (target.matches?.(':focus-visible') && !target.closest('#hand, .face')) describeFocus(target);
  });
  // One tab stop for the wheel. Keep the arrow keys local to it, as in the hand.
  root.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.tip !== 'measure' || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    const wheel = target.closest('.measure-disc')!;
    const ports = [...wheel.querySelectorAll<HTMLElement>('.disc-port')];
    const centre = wheel.querySelector<HTMLElement>('.disc-centre')!;
    // During the first nine, a click in the centre starts at the matching mark.
    // Beyond the Ninth, include the live Measure even when it has no mark.
    if (!ports.some(port => port.dataset.round === centre.dataset.round)) ports.unshift(centre);
    const at = ports.findIndex(port => port.dataset.round === target.dataset.round);
    const next = ports[(at + step + ports.length) % ports.length];
    event.preventDefault();
    event.stopPropagation();
    for (const port of ports) port.tabIndex = port === next ? 0 : -1;
    next.focus();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'i' || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    if (!target.matches('#hand .card, .face .seat, .face .piece')) return;
    event.preventDefault();
    if (tipBy === 'focus') hideTip();
    else {
      describeFocus(target);
      if (tip.hidden) return;
      inspected = target;
      target.setAttribute('aria-describedby', tip.id);
    }
  });
  root.addEventListener('focusout', () => {
    if (tipBy === 'focus') hideTip();
  });
  window.addEventListener('keydown', (event) => {
    if (tip.hidden) return;
    if (tip.classList.contains('scrollable') && (event.key === 'PageUp' || event.key === 'PageDown')
        && !event.altKey && !event.ctrlKey && !event.metaKey) {
      tip.scrollTop += (event.key === 'PageUp' ? -1 : 1) * tip.clientHeight * .8;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key !== 'Escape') return;
    if (tipBy === 'touch') endHold();
    else hideTip();
    if ((event.target as Element)?.closest?.('#hand, .face')) return;
    event.stopPropagation();
    event.preventDefault();
  }, true);
  // Mouse tips let clicks through to the stone. Keep the wheel on the list
  // while the pointer is over that stone, then let the page scroll as usual.
  root.addEventListener('wheel', (event) => {
    if (tip.hidden || !tip.classList.contains('scrollable') || event.ctrlKey || event.metaKey) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? tip.clientHeight : 1;
    const before = tip.scrollTop;
    tip.scrollTop += event.deltaY * unit;
    if (tip.scrollTop !== before) event.preventDefault();
  }, { passive: false });
  function cancelGesture(id?: number) {
    if (press && (id == null || press.id === id)) {
      window.clearTimeout(pressTimer);
      press = null;
    }
    if (!pointerDrag || (id != null && pointerDrag.id !== id)) return;
    if (cancelDrag()) hooks.dragEnd();
  }

  function cancelDrag(): boolean {
    if (!pointerDrag) return false;
    const active = pointerDrag.active;
    pointerDrag = null;
    dragGhost.hidden = true;
    return active;
  }
  window.addEventListener('pointercancel', (event) => cancelGesture(event.pointerId));
  window.addEventListener('blur', () => cancelGesture());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelGesture();
  });
  // His blink is moved by the compositor, off the page's own thread, but a mood that ends starts it again
  // while his lid is still easing back, and the browser then keeps it on the page's thread, painting his
  // face every frame for as long as the Workshop is open. Once the lid has settled the blink is handed
  // back, where it was: pausing and playing it at once keeps its time.
  root.addEventListener('transitionend', (event) => {
    const lid = event.target;
    if (event.propertyName !== 'transform' || !(lid instanceof SVGElement) || !lid.classList.contains('lid')) return;
    for (const blink of lid.getAnimations()) {
      if (blink instanceof CSSAnimation && blink.animationName === 'blink' && blink.playState === 'running') { blink.pause(); blink.play(); }
    }
  });
  root.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    if (tipBy === 'touch' && !tip.contains(event.target as Node)) endHold();
    const host = tipHostOf(event.target as HTMLElement);
    window.clearTimeout(pressTimer);
    press = host ? { id: event.pointerId, x: event.clientX, y: event.clientY, host } : null;
    if (!host) return;
    pressTimer = window.setTimeout(() => {
      if (!press || pointerDrag?.active || !press.host.isConnected || press.host.closest('[inert]')) return;
      // Held on a point, a finger asks what a pointer over it does: what the chosen stone would score there.
      if (press.host.matches(POINTED)) hooks.hover(Number(press.host.dataset.pos));
      showTip(press.host, press.x, press.y - 60, true);
      tipBy = 'touch';
      pressTold();
      press = null;
    }, 420);
  });
  root.addEventListener('pointermove', (event) => {
    if (press?.id !== event.pointerId) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (dx * dx + dy * dy > 100) {
      window.clearTimeout(pressTimer);
      press = null;
    }
  });
  root.addEventListener('pointerup', (event) => {
    if (press?.id !== event.pointerId) return;
    window.clearTimeout(pressTimer);
    // A tap on something that only has words to give (a relic, an Omen's mark, a record) shows them at once.
    if (!press.host.closest('[data-act], [data-drag], button')) {
      showTip(press.host, press.x, press.y - 60, true);
      tipBy = 'touch';
    }
    press = null;
  });

  // Closing a sheet or changing the window's size can put a stone, a plate or a ware under a stationary cursor,
  // and fire pointerover on it. Let the pointer move before a tip shows or the ware is picked out.
  let awaitTipMotion = false;
  let pointedIn = { width: innerWidth, height: innerHeight };
  /** Called on the pointer's events too: a browser can fire those of a new size before it says the size is new. */
  function noticeWindow() {
    if (innerWidth === pointedIn.width && innerHeight === pointedIn.height) return;
    pointedIn = { width: innerWidth, height: innerHeight };
    awaitTipMotion = windowMoved = true;
  }
  /*
   * Windows also sends a pointermove when a window moves under a mouse at rest, as it does when it is maximized.
   * So after a new size the mouse has moved once it is at another place on the screen, not in the page.
   */
  let windowMoved = false;
  let pointerAt: { x: number; y: number } | null = null;
  function atRest(event: PointerEvent): boolean {
    const was = pointerAt;
    pointerAt = { x: event.screenX, y: event.screenY };
    if (windowMoved && (!was || (was.x === pointerAt.x && was.y === pointerAt.y))) return true;
    windowMoved = false;
    return false;
  }
  function pointerTip(event: PointerEvent) {
    const host = (event.target as HTMLElement).closest?.('[data-tip]') as HTMLElement | null;
    // Only the storey in view answers, but a tray laid over either one (the bag, a stone to choose) always does.
    if (host && (!!host.closest('.den') === atDen || !!host.closest('#overlay'))) {
      if (tipBy === 'pointer' && !tip.hidden && host.contains(event.relatedTarget as Node | null)) return;
      showTip(host, event.clientX, event.clientY);
      tipBy = 'pointer';
    }
  }

  root.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    noticeWindow();
    // While a stone is carried, the drag decides the seat under it; no tips pop up along the way.
    if (performance.now() < panUntil || pointerDrag?.active) return;
    if (!awaitTipMotion) pointerTip(event);
    if (atDen) {
      if (!awaitTipMotion) overWare(event);
      return;
    }
    const seat = (event.target as HTMLElement).closest?.(POINTED) as HTMLElement | null;
    if (seat && model && !model.animating) hooks.hover(Number(seat.dataset.pos));
  });

  function overWare(event: PointerEvent) {
    noticeWare(event.target as HTMLElement);
    if (!ENGRAVED || event.buttons) return;
    const card = (event.target as Element).closest<HTMLElement>('#den-wares .ware');
    if (card && !card.closest('[inert], .offstage, .picked, .sold') && !card.contains(event.relatedTarget as Node | null)) hoverWare(card, event);
  }

  /**
   * The pointer comes onto another ware. A ware chosen with a click or a key keeps its place until it is
   * sold; one only pointed at gives way at once, unless the pointer is crossing the stand on its way to
   * the panel that describes it. Then the ware crossed is picked out only if the pointer rests there.
   */
  function hoverWare(card: HTMLElement, at: { clientX: number; clientY: number }) {
    window.clearTimeout(restTimer);
    if (pinned && root.querySelector('#den-wares .ware.picked:not(.sold)')) return;
    const choose = () => pickWare({ kind: card.dataset.kind as WareKind, offer: Number(card.dataset.offer) }, 'hover');
    const panel = root.querySelector('#ware-detail')?.getBoundingClientRect();
    if (!panel || !pickedAt || !headsFor(pickedAt, { x: at.clientX, y: at.clientY }, panel)) {
      choose();
      return;
    }
    restTimer = window.setTimeout(() => {
      if (!pinned && atDen && card.isConnected && card.matches(':hover') && !card.closest('[inert], .picked, .sold')) choose();
    }, HOVER_REST_MS);
  }

  root.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) pointerAt = null;
    if (pointerDrag?.active || event.pointerType === 'touch') return;
    const host = (event.target as HTMLElement).closest?.('[data-tip]') as HTMLElement | null;
    if (host && tipBy !== 'focus') {
      const next = event.relatedTarget as Node | null;
      if (!next || !host.contains(next)) hideTip();
    }
    const seat = (event.target as HTMLElement).closest?.(POINTED) as HTMLElement | null;
    if (seat) {
      const next = event.relatedTarget as HTMLElement | null;
      if (!next?.closest?.(POINTED)) hooks.hover(null);
    }
  });

  root.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'touch') {
      noticeWindow();
      if (atRest(event)) return;
    }
    if (awaitTipMotion && event.pointerType !== 'touch') {
      awaitTipMotion = false;
      if (!pointerDrag?.active && performance.now() >= panUntil) {
        pointerTip(event);
        if (atDen) overWare(event);
      }
    }
    if (!tip.hidden && tipBy === 'pointer') placeTip(event.clientX, event.clientY);
    if (!ENGRAVED || !atDen || event.pointerType === 'touch') return;
    const card = (event.target as Element).closest<HTMLElement>('#den-wares .ware');
    if (card?.matches('.picked')) pickedAt = { x: event.clientX, y: event.clientY };
    else if ((event.target as Element).closest('#ware-detail')) pickedAt = null;
    else if (card && restTimer && !event.buttons) hoverWare(card, event);
  });

  root.addEventListener('input', (event) => {
    const slider = event.target as HTMLInputElement;
    const kind = slider.dataset?.level;
    if (kind !== 'music' && kind !== 'effects') return;
    const level = Number(slider.value) / 100;
    const readout = slider.parentElement?.querySelector('output');
    if (readout) readout.textContent = `${Math.round(level * 100)}%`;
    hooks.setLevel(kind, level);
  });

  // An Omen picked in the debug panel has its plate engraved ahead, as one drawing near in play has,
  // so forcing it opens its page the way play does rather than drawing the plate on the spot.
  root.addEventListener('change', (event) => {
    const pick = event.target as HTMLSelectElement;
    if (pick.id !== 'dbg-omen') return;
    if (LOOK_NEW) void fetchPlates([pick.value as OmenId]);
    warmOmenSpread([pick.value as OmenId]);
  });

  root.addEventListener('focusin', (event) => {
    if (atDen) noticeWare(event.target as HTMLElement);
  });

  /**
   * Finding in the Codex: every entry, tradition, paragraph and figure that holds the words stays; the
   * rest of the page steps back, and pages with nothing to show are passed over. Clearing the box puts
   * the whole Codex back. The margins are not read: a box with a note written into it is read without it.
   */
  root.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.id !== 'codex-find') return;
    const codex = root.querySelector('.codex') as HTMLElement | null;
    if (!codex) return;
    const query = input.value.trim().toLowerCase();
    codex.classList.toggle('searching', query.length > 0);
    let found = 0;
    codex.querySelectorAll<HTMLElement>('.codex-page').forEach((page) => {
      let any = false;
      page.querySelectorAll<HTMLElement>(CODEX_UNITS).forEach((unit) => {
        const words = unit.querySelector('.margin') ? findable(unit.innerHTML) : (unit.textContent ?? '').toLowerCase();
        const hit = query.length > 0 && words.includes(query);
        unit.classList.toggle('found', hit);
        if (hit) {
          any = true;
          found += 1;
        }
      });
      page.classList.toggle('has-hit', any);
    });
    const label = root.querySelector('#codex-found') as HTMLElement | null;
    if (label) label.textContent = !query ? '' : found === 0 ? 'No matches' : found === 1 ? '1 match' : `${found} matches`;
  });

  /** The case's long list of specimens scrolls independently on the engraved sheet. */
  function readingFrame(): HTMLElement | null {
    if (!ENGRAVED || !window.matchMedia(SHEET).matches) return null;
    const overlay = root.querySelector<HTMLElement>('#overlay');
    const frame = overlay && !overlay.hidden
      ? overlay.querySelector<HTMLElement>('.case-sheet .case-list')
      : null;
    return frame && frame.scrollHeight > frame.clientHeight + 1 ? frame : null;
  }

  /**
   * The keys that read a page down read the frame down instead, wherever the focus is on the sheet, as
   * they read the window down in the painted edition: Page Up and Page Down, the arrows, Home and End,
   * and Space where it presses nothing. Called after the game's own keys have had their say.
   */
  function readOn(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const frame = readingFrame();
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!frame || (target && frame.contains(target))) return;
    const typing = !!target?.closest('input, textarea, select, [contenteditable]');
    const pressable = !!target?.closest('button, a[href], summary, input, select, textarea, [role="button"]');
    const page = Math.max(frame.clientHeight * 0.875, frame.clientHeight - 40);
    let top: number;
    if (event.key === 'PageDown') top = frame.scrollTop + page;
    else if (event.key === 'PageUp') top = frame.scrollTop - page;
    else if (event.key === ' ' && !pressable) top = frame.scrollTop + (event.shiftKey ? -page : page);
    else if (typing) return;
    else if (event.key === 'ArrowDown') top = frame.scrollTop + 40;
    else if (event.key === 'ArrowUp') top = frame.scrollTop - 40;
    else if (event.key === 'Home') top = 0;
    else if (event.key === 'End') top = frame.scrollHeight;
    else return;
    event.preventDefault();
    frame.scrollTo({ top, behavior: motionStill() ? 'auto' : 'smooth' });
  }

  // The wheel turned anywhere on the leaf reads its frame down, as it reads the painted page down from anywhere.
  if (ENGRAVED) {
    root.addEventListener('wheel', (event) => {
      if (event.ctrlKey) return;
      const frame = readingFrame();
      const target = event.target instanceof Element ? event.target : null;
      if (!frame || !target || frame.contains(target)) return;
      if (!target.closest(frame.classList.contains('case-list') ? '.case-sheet' : '#screen')) return;
      const step = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 40 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? frame.clientHeight : 1;
      frame.scrollBy({ top: event.deltaY * step, behavior: 'auto' });
    }, { passive: true });
  }

  /**
   * The case's list is a stop for the keyboard only while it has more to show than its frame shows, and
   * is measured again whenever its frame changes size.
   */
  let caseFit: ResizeObserver | null = null;
  function fitCaseList(): void {
    caseFit?.disconnect();
    caseFit = null;
    const list = root.querySelector<HTMLElement>('#overlay .case-sheet .case-list');
    if (!ENGRAVED || !list) return;
    const fit = () => {
      if (list.scrollHeight > list.clientHeight + 1) list.tabIndex = 0;
      else list.removeAttribute('tabindex');
    };
    fit();
    if (typeof ResizeObserver !== 'undefined') {
      // The frame, and each specimen in it, whose type and medallion may arrive after the list is drawn.
      caseFit = new ResizeObserver(fit);
      for (const el of [list, ...list.children]) caseFit.observe(el);
    }
  }

  /** Entering a different ware on the counter: he may say something about it. */
  let nextBrush = 0;
  function noticeWare(target: HTMLElement) {
    const ware = target.closest?.(ENGRAVED ? '.den .ware,.den .cull-tool.ware-tool' : '.den .ware') as HTMLElement | null;
    if (!ware || ware === lastWare) return;
    lastWare = ware;
    if (ENGRAVED && !ware.matches('.sold,.dealing') && performance.now() >= nextBrush) {
      const voice = wareVoice(ware);
      if (ware.matches('.cull-tool') && !prefersStill()) handleWare(ware, voice);
      hooks.inspectWare(voice, ware.dataset.motionId as MotionId, 'hover');
      nextBrush = performance.now() + 210;
    }
    const kind = ware.dataset.kind as WareKind | undefined;
    if (kind && !ware.matches('.cull-tool')) hooks.examine(kind);
  }

  // The Shopkeeper's eyes follow the pointer, at most once a frame, unless they are busy elsewhere.
  window.addEventListener('pointermove', (event) => {
    if (!atDen) return;
    lookX = event.clientX;
    lookY = event.clientY;
    if (lookFrame || performance.now() < gazeUntil) return;
    lookFrame = requestAnimationFrame(() => {
      lookFrame = 0;
      lookAt(lookX, lookY);
    });
  });

  function lookAt(x: number, y: number) {
    const art = root.querySelector('.trader-art') as SVGSVGElement | null;
    if (!art) return;
    const rect = art.getBoundingClientRect();
    const scale = rect.width / 320;
    art.querySelectorAll<SVGGElement>('.eye').forEach((eye) => {
      const cx = rect.left + Number(eye.dataset.cx) * scale;
      const cy = rect.top + (Number(eye.dataset.cy) + 20) * scale;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Number(eye.dataset.reach) * Math.min(1, dist / 260);
      const pupil = eye.querySelector('.pupil') as SVGGElement;
      pupil.style.transform = `translate(${((dx / dist) * reach).toFixed(2)}px, ${((dy / dist) * reach).toFixed(2)}px)`;
    });
  }

  function paint(next: Model) {
    const selectionChanged = next.selectedHand !== model?.selectedHand || next.selectedPos !== model?.selectedPos;
    if ((next.animating && !model?.animating) || selectionChanged) hideTip();
    model = next;
    document.body.classList.toggle('debug-on', next.debug);
    setHidden(debug, !next.debug);
    let arriving = false;
    // A new choice in the cabinet is marked in place (see updateCabinet), so the cabinet keeps its scroll and focus.
    const key = next.screen === 'title' ? String(next.canContinue)
      : next.screen === 'play' ? next.boardId
      : next.screen === 'settings' ? `${next.muted}:${next.tempo}:${next.settings.still}:${next.settings.quickAttempts}:${next.musicSupplied}:${next.workshop}` : '';
    if (mounted !== next.screen || key !== mountKey) {
      revealAll?.();
      revealAll = undefined;
      stopFilm?.();
      stopFilm = undefined;
      leaveCodex?.();
      leaveCodex = undefined;
      if (mounted === 'play') {
        ambience(false);
        window.clearTimeout(speechTimer);
        window.clearTimeout(gazeTimer);
        window.clearTimeout(slackTimer);
        window.clearTimeout(pressTimer);
        press = null;
        cancelAnimationFrame(stringFrame);
        stringFrame = 0;
        strings.length = 0;
        held.clear();
        hushed.clear();
        panUntil = 0;
        lastWare = null;
        // The Workshop's type is the page's while up there: the study, and the next Attempt's table, are not in it.
        document.body.classList.remove('at-den');
      }
      const fresh = mounted !== next.screen;
      if (fresh) turnPage();
      const from = focusHeld();
      arriving = fresh && !!from;
      if (mounted === 'title') ledAway = from?.selector ?? null;
      else if (next.screen === 'play') ledAway = null;
      mounted = next.screen;
      mountKey = key;
      // Every host is drawn again empty, so nothing remembered of what the last one showed still holds: an
      // Attempt's stone ids, Auspices and stand repeat in the next, and would be taken as drawn already.
      handKey = '';
      handIds = [];
      prismIds = [];
      relicKey = '-';
      overlayKey = '';
      socketStamp = '';
      plateStamp = '';
      layerStamp = '';
      ghostStamp = '';
      introStamp = '';
      markKey = '';
      relicMarkKey = '';
      pegKey = '';
      purseKey = '';
      recordKey = '';
      auspiceKey = '';
      trayKey = '';
      relicLinesKey = '';
      saidAction = next.reckoning?.action ?? -1;
      slipStamp = '';
      slipBox = null;
      inversionKey = '';
      reflectionKey = '';
      looking = '';
      denKey = '';
      // The stand of a new Attempt's first visit is a fresh one: dealt out, its first ware picked, its rules folded.
      denVisit = '';
      denRestocks = 0;
      pick = null;
      pinned = false;
      pickStand = '';
      rulesOpen = false;
      justSold = null;
      revealKey = '';
      wearStamp = '';
      instrumentKey = '';
      strainLevel = '';
      atDen = false;
      tierKey = -1;
      pieces.clear();
      millEls = [];
      millClass = [];
      tip.hidden = true;
      geometry = boardOf(next.screen === 'select' ? next.choice.board : next.boardId);
      ringAngles = [0, 0, 0];
      turnKey = '0,0,0';
      turnGhostKey = inkKey = '';
      if (next.screen === 'title') {
        screen.innerHTML = titleMarkup(next.choice.instrument, next.canContinue);
        wireTitle(screen);
        wireStudy(screen, hooks.toy, hooks.firstGame);
      }
      else if (next.screen === 'downstairs') {
        screen.innerHTML = downstairsMarkup(bellFinds().visits, counterState());
        wireDownstairs(screen);
      }
      else if (next.screen === 'cold-floor') {
        screen.innerHTML = coldFloorMarkup();
        wireDownstairs(screen);
      }
      else if (next.screen === 'school') {
        screen.innerHTML = schoolMarkup(++schoolVisits);
        wireDownstairs(screen);
      }
      else if (next.screen === 'first-game') {
        screen.innerHTML = firstGameMarkup();
        wireFirstGame(screen, hooks.firstGameRoom);
      }
      else if (next.screen === 'intro') screen.innerHTML = openingMarkup();
      else if (next.screen === 'select') screen.innerHTML = cabinetMarkup(next);
      else if (next.screen === 'codex') {
        // The original painted look has no illustrated plates and keeps its text-only reference.
        if (LOOK_NEW) leaveCodex = openCodex(screen, next.metOmens, () => hooks.cue('page'), next.open);
        else screen.innerHTML = codexMarkup(next.metOmens, next.open);
      }
      else if (next.screen === 'settings') screen.innerHTML = settingsMarkup(next);
      else if (next.screen === 'cutscene') {
        const won = next.phase === 'victory';
        screen.innerHTML = cutsceneMarkup(won, next.degrees?.level ?? 0);
        stopFilm = playCutscene(screen, won, next.settings.effects, next.muted, hooks.advanceFinale);
      }
      else if (next.screen === 'rewards') {
        const over = next.phase === 'victory' || next.phase === 'defeat';
        const onward = keyButton('advance-finale', over ? 'To the closing record' : 'To the boards and devices', 'gilt');
        screen.innerHTML = rewardsMarkup(next.finale!, next.instrumentId, onward);
        revealAll = playRewards(screen, next.finale!, hooks.prizeCue);
      }
      else if (next.screen === 'beyond') screen.innerHTML = beyondMarkup();
      else if (next.screen === 'play') {
        screen.innerHTML = playMarkup(next);
        if (next.workshop === 'lab') wireLab(screen, hooks.toy, hooks.fiddle);
        const denEl = screen.querySelector<HTMLElement>('.den');
        if (denEl) wireOddities(denEl, hooks.toy, hooks.fiddle);
        millEls = geometry.mills.map((_, id) => root.querySelector(`#mill-${id}`) as SVGGElement);
        millClass = millEls.map(() => 'mill');
        // The Workshop starts out of view, upstairs: its loops wait until you go there.
        held.clear();
        hushed.clear();
        hushing = false;
        panSerial++;
        requestAnimationFrame(() => { if (!atDen) holdLoops('den'); });
      } else screen.innerHTML = endMarkup(next);
      cabinetKey = '';
      if (!fresh && next.screen === 'settings') {
        screen.querySelector('.page')?.classList.add('steady');
        // The music may be found only once the page is open: with nothing pressed on it, the title keeps the focus.
        if (from?.selector) screen.querySelector<HTMLElement>(from.selector)?.focus();
        screen.querySelector<HTMLElement>(pressedSelector(lastAct, next))?.focus();
      }
    }
    // Kept before the page goes out of reach and drops it. The table's own Pause key is not: from there the
    // arrows would reach nothing, and the table gives the focus to the hand. So it does after an action, the
    // one the menu hurried to its end among them.
    if (next.menu && !pauseKey) {
      const from = focusHeld();
      pauser = next.phase === 'playing' && (next.animating || from?.el.dataset.act === 'pause') ? null : from;
    }
    screen.inert = !!next.menu;
    updatePause(next);
    // A page opened from a key takes the focus on its title, unless it has taken it already. The study gives it
    // back to the key that led away.
    if (arriving && document.activeElement === document.body) {
      const to = next.screen === 'title'
        ? (ledAway ? [...screen.querySelectorAll(ledAway)].find((el) => el instanceof HTMLElement) : null) ?? screen.querySelector<HTMLElement>('.study-menu .plate')
        : screen.querySelector<HTMLElement>('.screen :is(h1, h2)[tabindex="-1"]');
      to?.focus({ preventScroll: true });
    }
    const endRound = root.querySelector('#end-round') as HTMLButtonElement | null;
    setHidden(endRound, !next.canEndRound);
    // Both go while an action plays. The table keeps the shape it has with them until the action is over.
    if (!next.animating) {
      const table = root.querySelector('.track > .table');
      table?.classList.toggle('can-end', next.canEndRound);
      table?.classList.toggle('tray-out', !!next.tray && next.phase === 'playing' && !next.record);
    }
    const hold = root.querySelector('[data-act="debug-hold"]');
    if (hold) hold.textContent = next.holdRound ? 'Holding the Measure' : 'Hold Measure';
    const notes = root.querySelector('[data-act="copy-playlog"] span');
    if (notes) notes.textContent = playlogLabel(next);
    root.querySelectorAll<HTMLElement>('[data-act="debug-strain"]').forEach((button) => {
      const raw = button.dataset.tier;
      button.classList.toggle('on', raw === 'auto' ? next.strainOverride == null : Number(raw) === next.strainOverride);
    });
    root.querySelectorAll<HTMLElement>('[data-act="mute"]').forEach((button) => {
      const label = button.querySelector('span') ?? button;
      const text = next.muted ? 'Sound off' : 'Sound on';
      if (label.textContent !== text) label.textContent = text;
      button.classList.toggle('off', next.muted);
    });
    root.querySelectorAll<HTMLElement>('[data-act="pace"]').forEach((button) => {
      const label = button.querySelector('span') ?? button;
      const text = TEMPO_NAMES[next.tempo];
      if (label.textContent !== text) label.textContent = text;
      button.classList.toggle('on', next.tempo !== 'measured');
      button.title = `Tempo: ${TEMPO_NAMES[next.tempo]}. ${TEMPO_NOTES[next.tempo]} Press to change.`;
    });
    root.querySelectorAll<HTMLElement>('[data-act="set-fullscreen"] span').forEach((label) => {
      const text = fullscreenLabel();
      if (label.textContent !== text) label.textContent = text;
    });
    const seedField = root.querySelector('#title-seed') as HTMLElement | null;
    setHidden(seedField, !next.debug);
    if (next.screen === 'select') updateCabinet(next);
    if (next.screen === 'play') {
      updatePlay(next);
      updateReveal(next);
      updateInstrument(next);
      // The tray was fitted before the hand and the device's card were drawn, and they can move the board.
      if (trayDrawn) refitTray();
    } else if (next.screen === 'defeat' || next.screen === 'victory') {
      updateSheets(next, screen.querySelector<HTMLElement>('.end-screen')!);
    }
    updateDebug(next);
  }

  /** The cabinet marks a new choice where it stands: its slots and card change, and the page stays where it was scrolled. */
  function updateCabinet(next: Model) {
    const slot = `.cabinet .slot[data-board="${next.choice.board}"]`;
    // The board behind the brass disc has no slot until it is taken out. The cabinet is drawn again with it in the disc's place.
    if (!screen.querySelector(slot) && cabinetIds().boards.includes(next.choice.board)) {
      const { scrollX, scrollY } = window;
      screen.innerHTML = cabinetMarkup(next);
      screen.querySelector('.cabinet')?.classList.add('steady');
      window.scrollTo(scrollX, scrollY);
      screen.querySelector<HTMLElement>(slot)?.focus({ preventScroll: true });
      cabinetKey = '';
    }
    const key = `${next.choice.board}:${next.choice.instrument}:${next.degrees?.level}`;
    if (key === cabinetKey) return;
    cabinetKey = key;
    const keyEl = screen.querySelector('.degree-key');
    if (keyEl && next.degrees) keyEl.innerHTML = degreeKey(next.degrees);
    geometry = boardOf(next.choice.board);
    screen.querySelectorAll<HTMLElement>('.cabinet .slot').forEach((slot) => {
      const chosen = slot.dataset.board ? slot.dataset.board === next.choice.board : slot.dataset.instrument === next.choice.instrument;
      slot.classList.toggle('chosen', chosen);
      slot.setAttribute('aria-pressed', String(chosen));
    });
    looking = '';
    previewSlot(null);
  }

  /** The bag is tipped out onto the baize at the start of a run, one colour to a heap. */
  function updateReveal(next: Model) {
    const host = root.querySelector('#reveal') as HTMLElement | null;
    if (!host) return;
    if (!next.reveal) {
      if (!host.hidden) host.hidden = true;
      revealKey = '';
      return;
    }
    host.hidden = false;
    const key = String(next.reveal.id);
    if (key !== revealKey) {
      revealKey = key;
      host.classList.remove('settled');
      host.innerHTML = revealMarkup(next.stones, next.boardId, next.instrumentId, next.startingRelic, next.challenge.measure);
    }
    host.classList.toggle('settled', next.reveal.settled);
    const begin = host.querySelector<HTMLButtonElement>('[data-act="begin-run"]');
    if (begin) begin.tabIndex = next.reveal.settled ? 0 : -1;
  }

  /** The device fitted to the side of the case, and a little card of what it is doing. */
  function updateInstrument(next: Model) {
    const host = root.querySelector('#fitting') as HTMLElement | null;
    if (!host) return;
    host.classList.toggle('awake', next.awake);
    const note = instrumentNote(next.challenge.measure);
    host.classList.toggle('inactive', !!note && note.startsWith('Inactive'));
    const statusText = instrumentStatus(next, ENGRAVED);
    const text = deviceLine(statusText, note, ENGRAVED);
    const chimes = next.instrumentId === 'carillon' ? next.instrument.chimes : -1;
    const key = `${next.instrumentId}:${text}:${chimes}`;
    if (key === instrumentKey) return;
    const first = !instrumentKey.startsWith(`${next.instrumentId}:`);
    instrumentKey = key;
    if (first) {
      const def = INSTRUMENT_DEFS[next.instrumentId];
      host.dataset.instrument = next.instrumentId;
      host.setAttribute('aria-label', `${def.name}, your device`);
      host.innerHTML = `<div class="fitting">${ENGRAVED ? egDevice(next.instrumentId) : instrumentArt(next.instrumentId, 7)}</div>
        <div class="fitting-card"><b>${def.name}</b><span class="fitting-status"${next.instrumentId === 'prism' ? ' aria-live="polite" aria-atomic="true"' : ''}></span></div>`;
    }
    const status = host.querySelector('.fitting-status') as HTMLElement;
    const bells = chimes >= 0
      ? `<span class="peal">${[0, 1, 2].map((index) => `<i class="${index < chimes ? 'rung' : ''}"></i>`).join('')}</span>`
      : '';
    status.innerHTML = `${bells}${text}`;
    if (!first) restart(status, 'tick');
  }

  /** The slip under the score, and the line that says a long action can be hurried. */
  function updateReckoning(next: Model) {
    const slip = root.querySelector('#reckon-slip') as HTMLButtonElement | null;
    if (slip) {
      const last = next.reckoning;
      const show = !!last && !next.animating;
      setHidden(slip, !show);
      if (show && last) {
        const mills = last.beats.filter(beat => beat.kind === 'mill');
        const echo = mills[0]?.formation === 'simple' ? 'the-first-stone' :
          mills[0]?.formation === 'exchange' ? 'weavers-shuttle' : null;
        const echoed = echo && mills.length > 1 && mills.slice(1).every(m =>
          m.millId === mills[0].millId && m.relics.includes(echo) && m.name === RELIC_DEFS[echo].name);
        const label = echoed ? `${mills[0].name} ×${mills.length}`
          : ENGRAVED && mills.length > 1 && mills.every(m => m.formation === 'double' && m.name === mills[0].name)
          ? mills[0].name : mills.length > 1 ? mills.length + ' mills'
          : mills[0] && BOARD_FORMATIONS.includes(mills[0].formation) ? FORMATION_DEFS[mills[0].formation].name
          : mills[0]?.name ?? 'last action';
        slip.classList.toggle('best-strike', !!next.personalBest);
        const scored = last.total !== '0';
        const heading = scored ? 'Last score' : last.motion.kind === 'discard' ? 'Discard' : 'Last action';
        const amount = ENGRAVED && !scored ? 'Details' : '+' + formatPoints(last.total);
        const text = `<i>${ENGRAVED ? heading : label}</i> <b>${amount}</b>`;
        if (slip.dataset.action !== String(last.action) || slip.innerHTML !== text) {
          slip.dataset.action = String(last.action);
          slip.innerHTML = text;
          if (!prefersStill()) slip.animate([
            { opacity: 0, translate: '0 -4px' }, { opacity: 1, translate: '0 2px', offset: .65 },
            { opacity: 1, translate: '0 0' },
          ], { duration: 270, easing: 'ease-out' });
        }
        const detail = scored ? `${label} · +${fullPoints(last.total)}` : heading + ' · No points';
        slip.title = (next.personalBest ? 'Best action this Attempt. ' : '') + detail + ' · View breakdown';
        slip.setAttribute('aria-label', (scored ? 'Last score, ' : '') + slip.title);
        slip.setAttribute('aria-expanded', String(next.sheetOpen));
      }
    }
    const hint = root.querySelector('#hurry-hint') as HTMLElement | null;
    setHidden(hint, !next.hurryHint);
    sayScore(next, slip);
  }

  let saidAction = -1;
  /** For a screen reader: what the chosen stone would score at the point the keys are on, and what an action did score. */
  function sayScore(next: Model, slip: HTMLElement | null) {
    const line = root.querySelector<HTMLElement>('#score-said');
    if (!line) return;
    const last = next.reckoning;
    const onPoint = root.classList.contains('using-keys') && !!document.activeElement?.matches('.face .seat, .face .piece');
    let words = line.textContent;
    if (!last) saidAction = -1;
    if (next.animating) words = '';
    else if (last && last.action !== saidAction) {
      saidAction = last.action;
      words = slip?.title.replace(' · View breakdown', '') ?? '';
    } else if (onPoint) words = next.forecast ? forecastWords(next.forecast) : '';
    if (line.textContent !== words) line.textContent = words;
  }

  // Fit the fixed window in plate II without forcing layout during the count.
  function setScoreFigure(score: HTMLElement, text: string) {
    if (score.textContent === text) return;
    score.textContent = text;
    score.style.setProperty('--digits', String(Math.max(4, text.length)));
  }

  function updatePlay(next: Model) {
    const turned = moveRings(next);
    const score = root.querySelector('#score') as HTMLElement;
    const liveScore = liveFigure(next);
    const targetExact = next.targetExact || String(next.target);
    const shown = formatPoints(liveScore);
    const pulse = next.scorePulse && score.textContent !== shown;
    setScoreFigure(score, shown);
    score.title = fullPoints(liveScore);
    if (pulse) restart(score, 'bump');
    const target = root.querySelector('#target') as HTMLElement;
    target.textContent = formatPoints(targetExact);
    target.style.setProperty('--digits', String(target.textContent.length));
    target.title = fullPoints(targetExact);
    const degree = root.querySelector<HTMLButtonElement>('.degree-live');
    if (degree && next.degrees) {
      const { level, lines } = next.degrees;
      const size = sealSize(next.round, level);
      degree.hidden = !level;
      const stamp = `${level}-${size}-${Math.min(size, lines)}`;
      if (degree.dataset.stamp !== stamp) {
        degree.dataset.stamp = stamp;
        degree.innerHTML = level ? sealLabel(next.round, level, lines) : '';
      }
      degree.title = size ? `${degreeName(level)} · Seal ${roman(next.round / 3)} · ${Math.min(size, lines)} of ${size} distinct lines. ${lines >= size ? 'Seal broken.' : 'Next target ' + nextTarget(next, lines)}` : degreeName(level) + ' · Review rules';
      degree.setAttribute('aria-label', degree.title);
    }
    // The table is still visible as the Workshop fades in. Leave its lighting
    // alone until we have a new Measure or return to the record.
    const inDen = !!next.shop && next.phase === 'shop' && !next.animating && !next.record;
    if (!inDen) updateMeasure(next);
    updateRoom(next);
    updateWear(next);
    updateOmens(next);
    updateReckoning(next);
    const actions = root.querySelector('#actions') as HTMLElement;
    const playing = next.phase === 'playing' || next.animating || !!next.record;
    actions.textContent = playing ? String(next.actions) : '—';
    actions.classList.toggle('low', playing && next.actions <= 3);
    updatePegs(next, playing);
    updatePurse(next);
    updateTier(next);
    updateBridge(next);
    const ratio = needleRatio(liveScore, targetExact);
    const needle = root.querySelector('.tally-dial .needle') as SVGGElement | null;
    if (needle && !spinning) needle.style.transform = `rotate(${tallyAngle(ratio).toFixed(1)}deg)`;
    root.querySelector('.tally')?.classList.toggle('met', ratio >= 1);
    updateRelics(next);
    updateLines(next);
    updateRelicLines(next);
    updateTray(next);
    updateInversion(next);
    updateSeats(next);
    updateMarks(next);
    updateAuspices(next);
    updateInk(next);
    updatePieces(next);
    updateGhost(next);
    updateTurning(next);
    turned?.();
    const frame = root.querySelector('.frame') as HTMLElement;
    frame.classList.toggle('shake', next.shake);
    const banner = root.querySelector('.banner') as HTMLElement;
    if (ENGRAVED && next.celebrating !== banner.classList.contains('celebrating')) {
      const sun = root.querySelector<HTMLElement>('.victory-sun')!;
      const heading = banner.querySelector<HTMLElement>('.victory-title')!;
      sun.hidden = heading.hidden = !next.celebrating;
      sun.innerHTML = next.celebrating ? radiance(true) : '';
      heading.innerHTML = next.celebrating ? victoryCrest + 'Measure ' + roman(next.round) + ' complete' : '';
    }
    banner.classList.toggle('celebrating', next.celebrating);
    setHidden(banner, !next.banner);
    const shout = banner.querySelector('.shout') as HTMLElement;
    if (shout.textContent !== (next.banner ?? '')) {
      shout.textContent = next.banner ?? '';
      if (next.banner) restart(banner, 'stamp');
    }
    const bannerNote = banner.querySelector('.banner-note') as HTMLElement;
    setHidden(bannerNote, !next.bannerNote);
    if (bannerNote.textContent !== (next.bannerNote ?? '')) bannerNote.textContent = next.bannerNote ?? '';
    const receipt = banner.querySelector('.score-receipt') as HTMLElement;
    setHidden(receipt, !next.receipt);
    if (next.receipt) {
      setHidden(receipt.querySelector('i')!, !next.receipt.marked);
      const details = receipt.querySelector('span')!;
      if (details.textContent !== next.receipt.details) details.textContent = next.receipt.details;
    }
    root.querySelector('.book-key')?.classList.toggle('taught', next.ledgerGlow);
    const quip = root.querySelector('.quip') as HTMLElement;
    setHidden(quip, !next.quip || !next.banner);
    if (quip.textContent !== (next.quip ?? '')) {
      quip.textContent = next.quip ?? '';
      quip.style.setProperty('--tilt', `${(((next.quip?.length ?? 0) % 7) - 3) * 0.9}deg`);
    }
    updateHand(next);
    if (trayLeft && root.classList.contains('using-keys')) root.querySelector<HTMLElement>('#hand .card')?.focus();
    trayLeft = false;
    (root.querySelector('#bag-count') as HTMLElement).textContent = String(next.bagCount);
    const discard = root.querySelector('#discard') as HTMLButtonElement;
    discard.disabled = !next.discardSlip;
    updateDiscard(next, discard);
    if (ENGRAVED) updateTableFoot(next, !discard.disabled);
    const bag = root.querySelector('#bag-btn') as HTMLButtonElement;
    bag.disabled = next.animating || next.phase !== 'playing';
    root.querySelector<HTMLButtonElement>('.table-pause')!.disabled = next.animating;
    const rays = root.querySelectorAll<SVGPathElement>('.face .ray');
    rays.forEach((ray, i) => ray.classList.toggle('kept', i < next.roundsKept));
    updateRecord(next);
    updateDen(next, inDen);
    updateSheets(next, root.querySelector<HTMLElement>('#world')!, !!next.reveal || next.challenge.intro);
    // Loops that begin while a long crescendo plays (a tier rising mid-action) are hushed with the rest;
    // once the action has played out, they all play on.
    if (hushing) {
      if (next.animating) hush();
      else unhush();
    }
    settleOffCamera();
  }

  /**
   * Loops that begin on the storey out of view (the shelves rattling as the strain rises, say) are held
   * as well, once per frame at most: nothing there is seen, so nothing there should cost a frame.
   */
  function settleOffCamera() {
    if (settling) return;
    settling = true;
    requestAnimationFrame(() => {
      settling = false;
      if (performance.now() < panUntil || !root.querySelector('.world')) return;
      holdLoops(atDen ? 'table' : 'den');
    });
  }

  /**
   * The record of the Measure just kept, over the board it was kept on. Folded, it is a slip at the foot
   * of the board, and the board can be looked at freely: its stones, its marks and the last reckoning.
   */
  function updateRecord(next: Model) {
    const host = root.querySelector('#measure-record') as HTMLElement | null;
    if (!host) return;
    // Hold the scored board in view until the player has read the Workshop recap.
    const record = next.lesson?.showingEffects ? null : next.record;
    const key = record ? `${record.measure.round}:${record.measure.endless}:${record.folded}:${record.onward}:${record.purse}:${next.boardId}` : '';
    // Keep focus on the same button as the guard lifts, including after a fold.
    const readiness = () => {
      const button = host.querySelector<HTMLButtonElement>('.kept-onward');
      if (!button) return;
      if (record?.waiting) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    };
    if (key === recordKey) {
      if (record) readiness();
      return;
    }
    const wasFolded = recordKey.split(':')[2] === 'true';
    const opened = !recordKey && !!record;
    recordKey = key;
    if (wasFolded !== !!record?.folded) turnPage();
    host.hidden = !record;
    host.classList.toggle('folded', !!record?.folded);
    host.classList.toggle('arriving', opened && !prefersStill());
    host.innerHTML = record ? keptMarkup(record, boardOf(next.boardId).name, next.degrees) : '';
    readiness();
    // On phones the open record shares a grid cell with the board. The folded slip sits below it.
    const stage = root.querySelector('.stage');
    stage?.classList.toggle('record-open', !!record && !record.folded);
    stage?.classList.toggle('record-folded', !!record?.folded);
    passCovered();
    if (!record) return;
    tip.hidden = true;
    // The key that keeps the place: on to the Workshop when it first appears, back to the fold or the slip after.
    const focus = record.folded ? '[data-act="record-unfold"]' : wasFolded ? '[data-act="record-fold"]' : '[data-act="record-onward"]';
    requestAnimationFrame(() => {
      const button = host.querySelector<HTMLElement>(focus);
      if (!button) return;
      button.focus({ preventScroll: true });
      showRecord();
    });
  }

  /** The Tab key and the controller pass over what lies under the open record or the open rules, all but an edge, where no one would see the focus. */
  function passCovered() {
    const under = (keys: string, sheet: Element | null) => {
      const over = sheet?.getBoundingClientRect();
      root.querySelectorAll<HTMLElement>(keys).forEach((key) => {
        key.inert = !!over && !sheet!.contains(key) && coveredShare(key.getBoundingClientRect(), over) > 0.8;
      });
    };
    under('#relics .medal, .face :is(.seat, .piece)', root.querySelector('#measure-record:not([hidden], .folded) .kept-sheet'));
    under('.stand button', root.querySelector('#notice-rules:not([hidden])'));
  }

  /** Where the table scrolls with the page, the record is brought into the window; one already in sight stays put. */
  function showRecord() {
    if (!model?.record || !window.matchMedia('(max-width: 1060.98px)').matches) return;
    root.querySelector('#measure-record')?.parentElement?.scrollIntoView({ block: 'nearest' });
  }

  /**
   * Picks out a ware on the stand: its card is ringed and the panel beneath tells it in full, with the
   * key that buys it. Nothing else on the stand is drawn again.
   */
  function pickWare(chosen: WarePick, source: 'click' | 'keyboard' | 'hover' = 'click') {
    if (!model?.shop) return;
    const host = root.querySelector('#den-wares') as HTMLElement | null;
    if (!host) return;
    const changed = pick?.kind !== chosen.kind || pick?.offer !== chosen.offer;
    pick = chosen;
    pinned = source !== 'hover';
    window.clearTimeout(restTimer);
    restTimer = 0;
    host.querySelectorAll<HTMLElement>('.ware').forEach((card) => {
      const on = card.dataset.kind === chosen.kind && Number(card.dataset.offer) === chosen.offer;
      card.classList.toggle('picked', on);
      if (ENGRAVED && on && !card.matches('.sold, .dealing')) {
        const voice = wareVoice(card);
        if (!prefersStill() && (changed || source === 'keyboard')) {
          // Keep the mount flat. Tilting it resamples the moving SVG a second time,
          // softening the engraving during the first beats of the inspection.
          handleWare(card, voice);
        }
        if (source !== 'hover') {
          // Keyboard selection also moves focus. Count it as a single touch.
          if (source === 'keyboard') nextBrush = performance.now() + 210;
          hooks.inspectWare(voice, card.dataset.motionId as MotionId, 'select');
        }
      }
      card.querySelector('.ware-pick')?.setAttribute('aria-pressed', String(on));
    });
    const detail = host.querySelector('#ware-detail');
    if (detail && changed) {
      detail.outerHTML = detailFor(model, chosen);
      fitPanels();
      passCovered();
    }
    if (changed) regard(host.querySelector('.ware.picked') as HTMLElement | null);
    if (source === 'hover') return;
    if (source === 'keyboard') (host.querySelector('.ware.picked .ware-pick') as HTMLElement | null)?.focus({ preventScroll: true });
    // On a narrow screen the panel is under the cards: it is brought up into view, clear of the counter.
    const panel = host.querySelector('#ware-detail') as HTMLElement | null;
    const till = host.querySelector('.till') as HTMLElement | null;
    if (panel && till) {
      const bottom = panel.getBoundingClientRect().bottom;
      const floor = till.getBoundingClientRect().top;
      if (bottom > floor && panel.getBoundingClientRect().top > 0) window.scrollBy({ top: Math.min(bottom - floor + 12, panel.getBoundingClientRect().top - 8), behavior: prefersStill() ? 'auto' : 'smooth' });
    }
  }

  /**
   * The parts of the stand that scroll where a room has little space for them: each fades at its foot
   * while there is more below, measured again whenever it or anything in it changes size.
   */
  let panelFit: ResizeObserver | null = null;
  const denPanels = () => [...root.querySelectorAll<HTMLElement>(DEN_PANELS)];
  const markMore = (panel: HTMLElement) =>
    panel.classList.toggle('more-below', panel.scrollHeight - panel.clientHeight - panel.scrollTop > 4 && /auto|scroll/.test(getComputedStyle(panel).overflowY));
  function fitPanels(): void {
    if (typeof ResizeObserver === 'undefined') return;
    if (!panelFit) {
      panelFit = new ResizeObserver(entries => {
        for (const { target } of entries) {
          if (target instanceof HTMLElement && target.matches('.detail-words')) fitWareText(target);
        }
        denPanels().forEach(markMore);
      });
      // The first selection may have been measured before the book fonts arrived.
      if (ENGRAVED) document.fonts?.addEventListener('loadingdone', () => {
        const words = root.querySelector<HTMLElement>('#ware-detail .detail-words');
        if (words) fitWareText(words);
      });
    }
    panelFit.disconnect();
    for (const panel of denPanels()) for (const el of [panel, ...panel.children]) panelFit.observe(el);
  }
  root.addEventListener('scroll', (event) => {
    const panel = event.target as HTMLElement;
    if (panel.matches?.(DEN_PANELS)) markMore(panel);
  }, { capture: true, passive: true });

  /** Buys the ware picked out, as its key would: a ware that cannot be bought says why. */
  function quickBuy() {
    (root.querySelector('#ware-detail .ware-buy[data-act="buy-ware"]') as HTMLElement | null)?.click();
  }

  /** The room downstairs or the schoolroom, drawn again: its page stays where it was scrolled, unless what `focus` goes to would be out of sight. */
  function redrawRoom(markup: string, focus: string) {
    const top = screen.querySelector('.below-page')?.scrollTop ?? 0;
    screen.innerHTML = markup;
    screen.querySelector('.below-page')!.scrollTop = top;
    const to = screen.querySelector<HTMLElement>(focus);
    to?.focus({ preventScroll: true });
    to?.scrollIntoView({ block: 'nearest' });
  }

  /** Folds the next Measure's rules and its board out over the stand, or away again. */
  function foldRules(open: boolean) {
    if (open === rulesOpen) return;
    rulesOpen = open;
    const notice = root.querySelector('#den-wares .omen-notice');
    notice?.classList.toggle('open', open);
    notice?.querySelector('.notice-more')?.setAttribute('aria-expanded', String(open));
    const panel = root.querySelector('#notice-rules') as HTMLElement | null;
    // A key in them gives the focus back to the one that opened them.
    if (!open && panel?.contains(document.activeElement)) notice?.querySelector<HTMLElement>('.notice-more')?.focus();
    if (panel) panel.hidden = !open;
    passCovered();
    hooks.cue('page');
  }

  /*
   * The stand's keys, for an experienced hand: 1 to 9 pick out a ware in order, the arrows step along
   * them, B buys the ware picked out, and Escape folds the next Measure's rules away. Nothing answers
   * while a tray, a sheet or the menu is over the stand.
   */
  window.addEventListener('keydown', (event) => {
    if (document.querySelector('dialog[open]')) return;
    if (event.defaultPrevented || event.isComposing || !atDen || !model?.shop || model.screen !== 'play' ||
        event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.target as HTMLElement | null)?.closest?.('input, textarea, select')) return;
    if (model.bagOpen || model.caseOpen || model.ledgerOpen || model.sheetOpen || model.picking || model.curating || model.challenge.inspect || model.menu || model.leaving || model.restocking) return;
    if (event.key === 'Escape') {
      if (!rulesOpen) return;
      foldRules(false);
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    // The open rules cover the stand. In particular B must not buy a hidden ware.
    if (rulesOpen || event.repeat) return;
    const cards = [...root.querySelectorAll<HTMLElement>('#den-wares .ware')];
    const choose = (card: HTMLElement | undefined) => {
      if (!card) return;
      event.preventDefault();
      pickWare({ kind: card.dataset.kind as WareKind, offer: Number(card.dataset.offer) }, 'keyboard');
    };
    if (/^[1-9]$/.test(event.key)) choose(cards[Number(event.key) - 1]);
    else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && (event.target as HTMLElement | null)?.closest?.('.ware-pick')) {
      const at = cards.findIndex((card) => card.contains(event.target as Node));
      choose(cards[(at + (event.key === 'ArrowRight' ? 1 : cards.length - 1)) % cards.length]);
    } else if (event.key === 'ArrowDown' && document.activeElement?.matches('.ware-pick')) {
      // The Buy key is for the ware picked out, which the Tab key may have left behind.
      const on = cards.find((card) => card.contains(document.activeElement));
      if (!on?.classList.contains('picked')) choose(on);
      // A sold ware has no key to go to, and the controller finds its own way on.
      const buy = root.querySelector<HTMLElement>('#ware-detail .ware-buy');
      if (!buy) return;
      event.preventDefault();
      buy.focus();
    } else if (event.key === 'ArrowUp' && document.activeElement?.matches('.ware-buy')) {
      event.preventDefault();
      root.querySelector<HTMLElement>('.ware.picked .ware-pick')?.focus();
    } else if (event.key === 'b' || event.key === 'B') {
      event.preventDefault();
      quickBuy();
    }
  }, true);

  /** One soft note per item. Save the sound of handling it for a deliberate restock. */
  function revealStand(stand: HTMLElement, after: number, restocked: boolean) {
    const cards = [...stand.querySelectorAll<HTMLElement>('.ware:not(.sold)')];
    const land = (card: HTMLElement, index: number, rank: Rarity, delay: number, voice?: WareVoice) => {
      // Check at contact, since the player can leave or replace this stand mid-deal.
      window.setTimeout(() => {
        if (!card.isConnected || !atDen || model?.leaving || model?.restocking) return;
        if (voice && restocked) hooks.wareArrival(rank, index, voice, card.dataset.motionId as MotionId);
        else hooks.wareArrival(rank, index);
      }, delay);
    };
    const still = prefersStill();
    if (ENGRAVED && !still) {
      dealWares(cards, after, (rank, index, voice, card) => {
        land(card, index, rank, rank === 'legendary' ? 950 : rank === 'rare' ? 290 : 150, voice);
        glanceAt(card, rank === 'legendary' ? 1550 : 385);
        if (rank === 'legendary') react(root, card.dataset.motionId as MotionId);
      });
      return;
    }
    const rank = (card: HTMLElement) => (card.dataset.rarity === 'legendary' ? 2 : card.dataset.rarity === 'rare' ? 1 : 0);
    const rarest = cards.reduce<HTMLElement | null>((best, card) => (rank(card) > (best ? rank(best) : 0) ? card : best), null);
    // Painted and reduced motion have no individual landing events. Roll the
    // notes into a short chord instead of starting the whole stand at once.
    cards.forEach((card, index) => land(card, index, (card.dataset.rarity ?? 'common') as Rarity, after + 180 + index * 120));
    if (!still) {
      stand.style.setProperty('--rb', `${after}ms`);
      stand.classList.add('revealing');
      window.setTimeout(() => stand.classList.remove('revealing'), after + 70 * cards.length + 600);
    }
    if (!rarest || still) return;
    const index = Number(rarest.style.getPropertyValue('--i')) || 0;
    window.setTimeout(() => {
      if (rarest.isConnected) restart(rarest, 'glint');
    }, after + 70 * index + 180);
  }

  function updateDen(next: Model, inDen: boolean) {
    const world = root.querySelector('.world') as HTMLElement | null;
    if (!world) return;
    const host = root.querySelector('#den-wares') as HTMLElement;
    // Restocking puts the stand out of reach while he fills it, and the focus falls from the key that was
    // pressed: it is kept as the stand goes, to come back to once the stand is drawn again.
    if (!inDen) heldFocus = null;
    else if (next.restocking && !host.inert) heldFocus = keySelector(host.contains(document.activeElement) ? document.activeElement : null);
    host.inert = next.leaving || next.restocking;
    if (inDen) {
      const key = shopKey(next);
      const visit = `${next.round}:${next.beyond}`;
      const restocks = next.shop?.visit?.restocks ?? 0;
      // A fresh stand, on a new visit or after a restock, picks out its first ware that can be bought;
      // otherwise the pick holds, through a purchase and while the bag, the relics or the studies are open.
      const stand = `${visit}:${restocks}`;
      if (stand !== pickStand || !pickHolds(next, pick)) {
        if (!pickStand.startsWith(`${visit}:`)) rulesOpen = false;
        pick = firstPick(next);
        pinned = false;
        pickedAt = null;
        pickStand = stand;
      }
      if (key !== denKey) {
        denKey = key;
        // The focus comes back to the same key once the stand is drawn again, or else to the key that
        // buys: a purchase or a restock never drops it at the top of the page.
        const had = host.contains(document.activeElement) ? document.activeElement : null;
        const again = keySelector(had) ?? (host.inert ? null : heldFocus);
        if (!host.inert) heldFocus = null;
        // A choice made in a panel that scrolls leaves the panel where it was.
        const scrolled = visit === denVisit && restocks === denRestocks ? denPanels().map((panel) => [`.${panel.classList[0]}`, panel.scrollTop] as const) : [];
        host.innerHTML = denWaresMarkup(next, pick, rulesOpen);
        for (const [panel, top] of scrolled) if (top) host.querySelector(panel)?.scrollTo({ top, behavior: 'instant' });
        fitPanels();
        passCovered();
        const restocked = visit === denVisit && restocks > denRestocks;
        if (ENGRAVED && (justSold || restocked) && !prefersStill()) {
          const room = host.closest('.den');
          if (room) restart(room, 'ink-stirred');
        }
        if (justSold) {
          const [kind, offer] = justSold.split(':');
          host.querySelector(`.ware.sold[data-kind="${kind}"][data-offer="${offer}"]`)?.classList.add('just-sold');
          justSold = null;
        }
        // A stand filled again from the back room is set out afresh. On a narrow screen its key is
        // far below the cards, so the cards are brought back into view.
        let shown = false;
        const wares = host.querySelector('.wares') as HTMLElement | null;
        if (wares && restocked) {
          if (wares.getBoundingClientRect().top < 0) {
            wares.scrollIntoView({ block: 'start', behavior: prefersStill() ? 'auto' : 'smooth' });
            shown = true;
          }
          if (!ENGRAVED && !prefersStill()) wares.classList.add('presenting');
        }
        if (wares && (restocked || visit !== denVisit)) {
          const delay = ENGRAVED ? (restocked ? 45 : DIM_MS + DARK_MS + 220) : (restocked ? 260 : DIM_MS + DARK_MS + 60);
          revealStand(host, delay * passageScale(next), restocked);
        }
        denVisit = visit;
        denRestocks = restocks;
        if (again) standKey(host, again)?.focus({ preventScroll: shown });
      }
      // While he fills it again, the cards leave the stand. Only his eyes and pointing arm follow them.
      const shelf = host.querySelector('.wares');
      if (ENGRAVED && next.restocking && shelf && !shelf.classList.contains('stowing') && !prefersStill()) {
        const costly = [...host.querySelectorAll<HTMLElement>('.ware:not(.sold)')].find(item => Number(item.dataset.price?.slice(1)) >= 8);
        if (costly) {
          glanceAt(costly, 315);
          react(root, 'regret');
        }
        root.querySelector('.eg-keeper .arm-point')?.animate([{}, { rotate: '19deg' }, { rotate: '-8deg' }, {}], { duration: 510, easing: 'ease-in-out' });
      }
      shelf?.classList.toggle('stowing', next.restocking);
      root.querySelector('.trader')?.classList.toggle('rummaging', next.restocking && !prefersStill());
    }
    if (inDen !== atDen) {
      atDen = inDen;
      document.body.classList.toggle('at-den', inDen);
      // Before the Ninth the Workshop grows quieter; beyond it, the tenth ink shows at the edges.
      const den = root.querySelector('.den') as HTMLElement | null;
      den?.classList.toggle('hush', inDen && next.round === 8 && !next.beyond);
      den?.classList.toggle('beyond', next.beyond);
      const coming = next.challenge.upcoming;
      if (den && inDen && coming?.kind === 'omen') den.dataset.omen = coming.tier ?? 'final';
      else if (den) delete den.dataset.omen;
      tip.hidden = true;
      lastWare = null;
      ambience(inDen);
      // Looking back at the record already has a page turn.
      if (inDen || next.phase === 'playing') hooks.cue(inDen ? 'enter-workshop' : 'leave-workshop');
      const serial = ++panSerial;
      const greeting = inDen ? next.greeting ?? '' : '';
      const still = prefersStill();
      const scale = passageScale(next);
      panUntil = performance.now() + (PAN_MS + 120) * scale;
      // The storey being gone to is drawn again now, while the room dims: it is laid out and painted
      // under the veil, and by the time the light comes back there is nothing left to do but show it.
      const table = root.querySelector('.track > .table') as HTMLElement | null;
      if (den) den.inert = !inDen;
      if (table) table.inert = inDen;
      (inDen ? den : table)?.classList.remove('offstage');
      const veil = root.querySelector('#veil') as HTMLElement | null;
      const current = (): boolean => serial === panSerial && world.isConnected;
      // The storeys change places while nothing can be seen.
      const swap = () => {
        if (!current()) return;
        world.dataset.at = inDen ? 'den' : 'table';
        // The storey left behind is not drawn at all: no layers, no tiles, no paint.
        (inDen ? table : den)?.classList.add('offstage');
        // On a narrow window the storey out of view has no boxes to go by.
        passCovered();
        releaseLoops(inDen ? 'den' : 'table');
        // Out of view, the relic tray was not fitted to the window.
        if (!inDen) refitTray();
      };
      // Once the light is back: he looks at you, and then he speaks. Talking redraws him, and the
      // passage should have nothing to wait on.
      const settle = () => {
        if (!current()) return;
        // The key that brought you up is gone with the record: the focus goes to the stand rather than
        // falling to the top of the page, so the keyboard carries on where the eye is.
        if (inDen) focusStand();
        if (!inDen && root.classList.contains('using-keys') && document.activeElement === document.body && !world.inert) {
          // An open record has the only keys that answer. On a small screen the table is one long page: go to it.
          const key = table?.querySelector<HTMLElement>('#measure-record:not([hidden]) [data-act="record-onward"]') ?? table?.querySelector<HTMLElement>('#hand .card');
          key?.focus({ preventScroll: true });
          const box = key?.getBoundingClientRect();
          if (box && (box.top < 0 || box.bottom > window.innerHeight)) key!.scrollIntoView({ block: 'nearest' });
        }
        if (inDen) lookAt(window.innerWidth / 2, window.innerHeight * 0.86);
        if (inDen && greeting) say(greeting, 3600);
      };
      // The loops on both storeys hold while the room is dark; those of the storey arrived at play on.
      requestAnimationFrame(() => { if (current()) holdLoops(); });
      if (still || !veil || typeof veil.animate !== 'function') {
        requestAnimationFrame(() => {
          swap();
          settle();
        });
      } else {
        // Overtaken mid-passage, the veil dims again from wherever it stands.
        const from = Number(getComputedStyle(veil).opacity) || 0;
        for (const anim of veil.getAnimations()) anim.cancel();
        veil.hidden = false;
        const dim = veil.animate([{ opacity: from }, { opacity: 1 }], { duration: DIM_MS * scale * (1 - from), easing: 'ease-in', fill: 'forwards' });
        dim.finished.then(() => {
          if (!current()) return;
          swap();
          const lift = veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LIFT_MS * scale, delay: DARK_MS * scale, easing: 'ease-out', fill: 'backwards' });
          dim.cancel();
          return lift.finished.then(() => {
            if (!current()) return;
            veil.hidden = true;
            settle();
          });
        }).catch(() => { /* a cancelled passage was overtaken by another */ });
      }
    }
  }

  /**
   * While the room is dark between storeys, the ambient loops on both hold still: each one that redraws
   * an SVG would otherwise repaint under the veil on every frame. When the storeys change places, the loops
   * of the storey in view play on; those of the storey out of view stay held, so they cost nothing.
   * This works on the animations themselves, so no style is recalculated anywhere.
   */
  function holdLoops(only?: 'den' | 'table') {
    for (const anim of document.getAnimations()) {
      if (!(anim instanceof CSSAnimation) || anim.playState !== 'running') continue;
      const effect = anim.effect as KeyframeEffect | null;
      if (!effect?.target || effect.getTiming().iterations !== Infinity) continue;
      const storey = storeyOf(effect.target);
      if (!storey || (only && storey !== only)) continue;
      anim.pause();
      held.add(anim);
    }
  }

  function releaseLoops(storey: 'den' | 'table') {
    for (const anim of held) {
      const target = (anim.effect as KeyframeEffect | null)?.target ?? null;
      if (!target?.isConnected) { held.delete(anim); continue; }
      if (storeyOf(target) !== storey) continue;
      held.delete(anim);
      if (anim.playState === 'paused') anim.play();
    }
  }

  function storeyOf(target: Element): 'den' | 'table' | null {
    if (target.closest('.den')) return 'den';
    if (target.closest('.track > .table')) return 'table';
    return null;
  }

  /**
   * Once a crescendo is long enough to shake the case, the table's own loops hold still until the action
   * has played out: the lamps, the rays, the loose letters, the rivets, the needles, the candle. A running
   * loop has its element restyled on every frame, even one that ticks in steps, and at high strain that
   * was a third of each frame's work just when the crescendo needed all of it. The crescendo's own
   * effects carry the motion meanwhile; the Crescendo's counter is left alone.
   */
  function hush() {
    hushing = true;
    for (const anim of document.getAnimations()) {
      if (!(anim instanceof CSSAnimation) || anim.playState !== 'running') continue;
      const effect = anim.effect as KeyframeEffect | null;
      const target = effect?.target;
      if (!target || effect.getTiming().iterations !== Infinity) continue;
      if (storeyOf(target) !== 'table' || target.closest('.bridge')) continue;
      anim.pause();
      hushed.add(anim);
    }
  }

  function unhush() {
    hushing = false;
    for (const anim of hushed) {
      const target = (anim.effect as KeyframeEffect | null)?.target ?? null;
      if (!target?.isConnected || anim.playState !== 'paused') continue;
      // If the table has gone out of view meanwhile, they wait with the rest of its loops.
      if (atDen || performance.now() < panUntil) held.add(anim);
      else anim.play();
    }
    hushed.clear();
  }

  function say(line: string, hold = 2600) {
    const speech = root.querySelector('#speech') as HTMLElement | null;
    if (!speech) return;
    const trader = root.querySelector('.trader') as HTMLElement | null;
    window.clearTimeout(speechTimer);
    speech.textContent = line;
    speech.hidden = false;
    restart(speech, 'speak');
    // He tilts his head while he talks, and his face goes with what he says.
    trader?.classList.add('speaking');
    const mood = oddities.includes(line) ? 'ancient' :
      line.startsWith('I had to rule') || line.startsWith('The ink went') ? 'delighted' :
      line.startsWith('I left a fold') ? 'concerned' : moodFor(line);
    wear(mood, hold);
    speechTimer = window.setTimeout(() => {
      speech.hidden = true;
      trader?.classList.remove('speaking');
    }, hold);
  }

  /** His face for a while (shopkeeper.ts names the moods; the new look draws them). */
  function wear(mood: Mood, hold: number) {
    const trader = root.querySelector('.trader') as HTMLElement | null;
    if (!trader) return;
    const token = ++moodToken;
    trader.dataset.mood = mood;
    window.setTimeout(() => {
      if (token === moodToken) delete trader.dataset.mood;
    }, hold);
  }

  /**
   * A ware picked out: he looks at it and points at it with the hand he was holding up, for a moment,
   * and if he is not already talking his face says what he thinks of it. Only the new look's drawing
   * has the arm; the old one only looks.
   */
  function regard(card: HTMLElement | null) {
    const trader = root.querySelector('.trader') as HTMLElement | null;
    const art = trader?.querySelector('.trader-art') as SVGSVGElement | null;
    if (!trader || !art || !card || !atDen) return;
    const rect = art.getBoundingClientRect();
    const box = card.getBoundingClientRect();
    if (!rect.width || !box.width) return;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height * 0.4;
    gazeUntil = performance.now() + 1500;
    lookAt(cx, cy);
    if (!trader.classList.contains('speaking')) {
      const rarity = card.dataset.rarity;
      wear(rarity === 'legendary' ? 'delighted' : rarity === 'rare' || rarity === 'uncommon' ? 'curious' : 'proud', 1700);
    }
    if (!art.querySelector('.arm-point')) return;
    const scale = rect.width / 320;
    const ex = rect.left + ELBOW.x * scale;
    const ey = rect.top + (ELBOW.y + 20) * scale;
    // At rest his finger points up and a little back (about -99 degrees); the arm leans from there
    // toward the ware, but only so far: the hand stays over his own side of the counter, never over
    // a ware or the words about it, and his eyes do the rest.
    const toward = (Math.atan2(cy - ey, cx - ex) * 180) / Math.PI;
    let aim = toward + 99;
    if (aim > 180) aim -= 360;
    trader.style.setProperty('--aim', `${Math.max(-12, Math.min(26, aim)).toFixed(1)}deg`);
    window.clearTimeout(pointTimer);
    pointTimer = window.setTimeout(() => trader.style.removeProperty('--aim'), 2200);
  }

  /** Send his eyes somewhere for a while: a shelf, the floor, the ceiling, or back to you. */
  function engraveCut(pos: number) {
    const seat = root.querySelector(`.install-face .pick-seat[data-pos="${pos}"]`) as HTMLElement | null;
    // The cut is committed. Keep the displayed point fixed until the tray closes.
    root.querySelectorAll<HTMLButtonElement>('.engrave-tray button').forEach((button) => {
      button.disabled = true;
    });
    if (!seat) return;
    seat.classList.add('cutting');
    if (prefersStill()) return;
    const sparks = Array.from({ length: 9 }, (_, i) => `<i style="--a:${(i * 40 + Math.random() * 20).toFixed(0)}deg;--l:${(14 + Math.random() * 16).toFixed(0)}px;--k:${(Math.random() * 90).toFixed(0)}ms"></i>`).join('');
    seat.insertAdjacentHTML('beforeend', `<span class="burr" aria-hidden="true">${sparks}<b class="curl"></b></span>`);
  }

  function glanceAt(subject: Element, hold: number) {
    // Orrery and Séance cards are zero-size anchors around visible mounts.
    const rect = (subject.querySelector('.ware-mount') ?? subject).getBoundingClientRect();
    if (!atDen || !rect.width || prefersStill()) return;
    gaze('you', hold);
    lookAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  function gaze(where: Gaze, hold = 2600) {
    const art = root.querySelector('.trader-art') as SVGSVGElement | null;
    const trader = root.querySelector('.trader') as HTMLElement | null;
    if (!art || !trader || !atDen) return;
    const rect = art.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const points: Record<Gaze, [number, number]> = {
      'shelf-left': [rect.left - rect.width * 1.4, rect.top + rect.height * 0.15],
      'shelf-right': [rect.right + rect.width * 1.4, rect.top + rect.height * 0.15],
      floor: [cx + rect.width * 0.1, rect.bottom + rect.height * 1.6],
      ceiling: [cx - rect.width * 0.1, rect.top - rect.height * 1.6],
      you: [cx, window.innerHeight * 0.9],
    };
    gazeUntil = performance.now() + hold;
    trader.dataset.gaze = where;
    lookAt(...points[where]);
    window.clearTimeout(gazeTimer);
    gazeTimer = window.setTimeout(() => {
      gazeUntil = 0;
      delete trader.dataset.gaze;
      if (atDen) lookAt(lookX || window.innerWidth / 2, lookY || window.innerHeight * 0.86);
    }, hold);
  }

  /**
   * While you are in the Workshop: now and then a quiet spell lets him wander off in
   * thought, and very occasionally something in the room does what it should not. Neither touches
   * the game; both draw on Math.random, never on the Attempt's seed.
   */
  function ambience(on: boolean) {
    window.clearTimeout(idleTimer);
    window.clearTimeout(eerieTimer);
    window.clearTimeout(eerieEnd);
    const den = root.querySelector('.den') as HTMLElement | null;
    if (den) delete den.dataset.eerie;
    if (!on) return;
    let routine = ENGRAVED ? Math.floor(Math.random() * 3) : 0;
    const idle = () => {
      const keeper = ENGRAVED && den?.querySelector('.eg-keeper');
      const watch = ENGRAVED && den?.querySelector('.eg-keeper .pocket-dial');
      if (keeper && watch && !den?.matches('[inert],.grabbing') && !document.hidden && !prefersStill() && performance.now() > gazeUntil && Math.random() < .72) {
        routine = (routine + 1) % 3;
        if (routine) {
          habit(keeper, routine === 2);
        } else {
          glanceAt(watch, 1680);
          watch.animate([{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '0deg' }]
            .map(frame => ({ ...frame, transformOrigin: '62px 266px' })), { duration: 1420, easing: 'ease-in-out' });
        }
      } else hooks.idle();
      idleTimer = window.setTimeout(idle, 15000 + Math.random() * 12000);
    };
    idleTimer = window.setTimeout(idle, 17000 + Math.random() * 9000);
    const eerie = () => {
      eerieTimer = window.setTimeout(eerie, 20000 + Math.random() * 25000);
      const speech = root.querySelector('#speech') as HTMLElement | null;
      const chance = den?.classList.contains('hush') ? 0.3 : 0.55;
      if (!den || prefersStill() || document.hidden || (speech && !speech.hidden) || Math.random() > chance) return;
      const kind = EERIE[Math.floor(Math.random() * EERIE.length)];
      den.dataset.eerie = kind;
      if (kind === 'floor') gaze('floor', 2600);
      eerieEnd = window.setTimeout(() => { delete den.dataset.eerie; }, 2800);
    };
    eerieTimer = window.setTimeout(eerie, 20000 + Math.random() * 20000);
  }

  /**
   * A paper slip by the purse after each purchase: what was bought, what it cost, and where it went,
   * read off the ware itself so it always agrees with the counter.
   */
  function receipt(den: HTMLElement, ware: HTMLElement | null, purse: HTMLElement, box: DOMRect, service?: ShopServiceOffer) {
    if (!ware) return;
    const name = ware.dataset.name ?? '';
    const price = ware.dataset.price ?? '';
    const where = ware.dataset.where ?? '';
    if (!name) return;
    den.querySelectorAll('.sale-slip').forEach((slip) => slip.remove());
    const slip = document.createElement('p');
    slip.className = 'sale-slip';
    slip.setAttribute('role', 'status');
    const pr = purse.getBoundingClientRect();
    slip.style.left = `${(pr.left - box.left + pr.width / 2).toFixed(0)}px`;
    slip.style.top = `${(pr.top - box.top).toFixed(0)}px`;
    slip.innerHTML = `<b>${name}</b> <span class="sale-price">${price === 'free' ? 'free' : `−${price}`}</span>${where ? `<i>${where}</i>` : ''}`;
    const split = butcherNote(service?.butcher?.map(entry => entry.amount));
    if (split) {
      slip.classList.add('butcher-slip');
      slip.style.left = '50%';
      slip.innerHTML += split;
    }
    den.appendChild(slip);
    // On a phone the purse is a small thing at the window's edge: the slip stands by it, whole.
    if (!split) {
      const half = slip.offsetWidth / 2 + 14;
      const middle = pr.left - box.left + pr.width / 2;
      if (middle < half) slip.style.left = `${Math.ceil(Math.min(half, box.width / 2))}px`;
    }
    window.setTimeout(() => slip.remove(), split ? 5200 : prefersStill() ? 2600 : 2900);
  }

  /** Bumped by every purchase's reach, so an arm overtaken by the next does not take that one away as it ends. */
  let snatchSerial = 0;
  function snatch(kind: WareKind, offer: number, service?: ShopServiceOffer) {
    const den = root.querySelector('.den') as HTMLElement | null;
    const svg = root.querySelector('#snatch') as SVGSVGElement | null;
    const art = root.querySelector('.trader-art') as SVGSVGElement | null;
    const purse = root.querySelector('#den-purse') as HTMLElement | null;
    if (!den || !svg || !art || !purse) return;
    const ware = den.querySelector(`.ware[data-kind="${kind}"][data-offer="${offer}"], .ware-tool[data-kind="${kind}"][data-offer="${offer}"]`) as HTMLElement | null;
    const box = den.getBoundingClientRect();
    justSold = ware?.classList.contains('ware') ? `${kind}:${offer}` : null;
    if (ware) {
      receipt(den, ware, purse, box, service);
      // It falls from its place on the stand.
      const source = ware.querySelector('.object') as HTMLElement | null;
      if (source) drop(source, box, kind);
      if (ENGRAVED && !prefersStill() && Number(ware.dataset.price?.slice(1)) >= 8) {
        glanceAt(purse, 850);
        react(root, 'sale');
        den.querySelector('.sale-slip')?.classList.add('fine-sale');
        purse.animate([{}, { filter: 'brightness(1.32)', scale: '1.04' }, {}],
          { duration: 510, delay: 340, easing: 'ease-in-out' });
      }
    }
    const traderEl = root.querySelector('.trader') as HTMLElement;
    traderEl.classList.remove('pleased');
    void traderEl.offsetWidth;
    traderEl.classList.add('pleased');
    window.setTimeout(() => traderEl.classList.remove('pleased'), 1300);
    if (prefersStill()) return;
    const mine = ++snatchSerial;
    const rect = art.getBoundingClientRect();
    const scale = rect.width / 320;
    const shoulder = { x: rect.left - box.left + 238 * scale, y: rect.top - box.top + 250 * scale };
    // The coins, or the purse itself when a narrow card has put the coins away.
    const coins = purse.querySelector('.coins');
    const pr = (coins && coins.getBoundingClientRect().width > 0 ? coins : purse).getBoundingClientRect();
    const at = { x: pr.left - box.left + pr.width / 2, y: pr.top - box.top + pr.height * 0.45 };
    // A room's picture may hang him far from the purse (the Séance's portrait, the Grimoire's margin):
    // there his arm comes out toward it no further than it reaches in the other rooms, and is never
    // stretched across the board or the book. The width is workshops.css's, where the rooms are staged.
    const staged = den.classList.contains('staged') && window.matchMedia('(min-width: 1061px)').matches;
    const reach = staged ? reachToward(shoulder, at, ARM_REACH * scale) : at;
    svg.setAttribute('viewBox', `0 0 ${box.width.toFixed(0)} ${box.height.toFixed(0)}`);
    const handScale = scale * 1.25;
    const start = performance.now();
    const duration = 1150;
    const angle = Math.atan2(reach.y - shoulder.y, reach.x - shoulder.x);
    const deg = (angle * 180) / Math.PI;
    // The arm is built once; each frame only bends it (three path data) and moves the hand (one
    // transform). Rebuilt every frame, it added and removed a dozen elements sixty times a second.
    // In the engraved edition the sleeve is cut like his coat: an outline on the paper, its folds in
    // close lines across it (a dash along a wide stroke lies across the stroke), the cuff left white.
    svg.innerHTML = ENGRAVED ? `
      <path class="arm" data-eg-keep fill="none" stroke="${PRINT}" stroke-width="${(32 * scale).toFixed(1)}" stroke-linecap="round"/>
      <path class="arm" data-eg-keep fill="none" stroke="${LEAF}" stroke-width="${(29 * scale).toFixed(1)}" stroke-linecap="round"/>
      <path class="arm" data-eg-keep fill="none" stroke="${PRINT}" stroke-width="${(24 * scale).toFixed(1)}" stroke-dasharray="${(0.9 * scale).toFixed(2)} ${(2.4 * scale).toFixed(2)}"/>
      <g class="grab">
        <path data-eg-keep d="M-14 -19 L6 -21 L8 21 L-12 19 Z" fill="${LEAF}" stroke="${PRINT}" stroke-width="2.2" stroke-linejoin="round"/>
        <path data-eg-keep d="M-9 -18.6 L-7.6 18.8 M-4 -19.2 L-2.6 19.4" fill="none" stroke="${PRINT}" stroke-width="0.9"/>
        <g transform="translate(4 0)" class="grab-hand">${grabHand(false)}</g>
      </g>` : `
      <path class="arm" fill="none" stroke="#17120d" stroke-width="${(34 * scale).toFixed(1)}" stroke-linecap="round"/>
      <path class="arm" fill="none" stroke="#3b2a1d" stroke-width="${(27 * scale).toFixed(1)}" stroke-linecap="round"/>
      <path class="arm" fill="none" stroke="#17120d" stroke-width="${(1.4 * scale).toFixed(1)}" stroke-dasharray="${(6 * scale).toFixed(1)} ${(9 * scale).toFixed(1)}" opacity="0.6"/>
      <g class="grab">
        <path d="M-14 -19 L6 -21 L8 21 L-12 19 Z" fill="#8e2c22" stroke="#17120d" stroke-width="2.4"/>
        <g transform="translate(4 0)" class="grab-hand">${grabHand(false)}</g>
      </g>`;
    const arms = [...svg.querySelectorAll<SVGPathElement>('.arm')];
    const grab = svg.querySelector('.grab') as SVGGElement;
    const hand = svg.querySelector('.grab-hand') as SVGGElement;
    let closed = false;
    const frame = (now: number) => {
      if (mine !== snatchSerial) return;
      // The first frame's time can fall before the press was handled; before it, the arm has not set out
      // (counted back, the hand would be flung behind his shoulder for a frame).
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      let k: number;
      if (t < 0.36) k = 1 - (1 - t / 0.36) ** 3;
      else if (t < 0.52) k = 1;
      else k = 1 - ((t - 0.52) / 0.48) ** 2;
      if (t >= 0.4 && !closed) {
        closed = true;
        hand.innerHTML = grabHand(true);
      }
      if (t >= 1 || (k <= 0.001 && t > 0.5)) {
        svg.innerHTML = '';
        den.classList.remove('grabbing');
        return;
      }
      const hx = shoulder.x + (reach.x - shoulder.x) * k;
      const hy = shoulder.y + (reach.y - shoulder.y) * k;
      const sag = 90 * k * scale;
      const mx = (shoulder.x + hx) / 2 + Math.sin(angle) * sag;
      const my = (shoulder.y + hy) / 2 - Math.cos(angle) * sag * -0.4 + sag * 0.6;
      const grip = closed ? 26 : 58;
      const wrist = { x: hx - Math.cos(angle) * grip * handScale, y: hy - Math.sin(angle) * grip * handScale };
      const arm = `M${shoulder.x.toFixed(1)} ${shoulder.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)}`;
      for (const path of arms) path.setAttribute('d', arm);
      grab.setAttribute('transform', `translate(${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${handScale.toFixed(3)})`);
      requestAnimationFrame(frame);
    };
    den.classList.add('grabbing');
    frame(start);
  }

  function drop(source: HTMLElement, box: DOMRect, kind: WareKind) {
    const layer = root.querySelector('#drops') as HTMLElement | null;
    if (!layer) return;
    const rect = source.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'dropping';
    ghost.innerHTML = source.innerHTML;
    ghost.style.left = `${rect.left - box.left}px`;
    ghost.style.top = `${rect.top - box.top}px`;
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    layer.appendChild(ghost);
    if (prefersStill()) { ghost.remove(); return; }
    if (ENGRAVED) {
      if (kind === 'engraving' || kind === 'service') {
        ghost.animate([{ opacity: 1 }, { scale: '.86', opacity: 0 }], { duration: 280 }).onfinish = () => ghost.remove();
        return;
      }
      const destination = kind === 'relic' || kind === 'bonus' ? 'case' : kind === 'mastery' ? 'ledger' : 'bag';
      // The sale repaints the toolbar. Measure the new button after that paint.
      requestAnimationFrame(() => {
        const key = root.querySelector<HTMLElement>(`.den:not(.offstage) .den-tools [data-act="${destination}"]`);
        if (!key || !key.offsetWidth || !ghost.isConnected || prefersStill()) { ghost.remove(); return; }
        const end = key.getBoundingClientRect();
        const x = end.left + end.width / 2 - (rect.left + rect.width / 2);
        const y = end.top + end.height / 2 - (rect.top + rect.height / 2);
        const flight = ghost.animate([
          { transform: 'none', easing: 'ease-out' },
          { transform: 'translateY(-14px) rotate(-5deg) scale(1.07)', offset: .23, easing: 'ease-in' },
          { transform: `translate(${x*.64}px,${y*.64-30}px) rotate(9deg) scale(.54)`, offset: .72 },
          { transform: `translate(${x}px,${y}px) scale(.12)`, opacity: 0 },
        ], { duration: 625, fill: 'both' });
        flight.oncancel = () => ghost.remove();
        flight.onfinish = () => {
          ghost.remove();
          if (key.isConnected && !prefersStill()) key.animate([
            { scale: '1' }, { scale: '1.065', filter: 'brightness(1.38)' }, { scale: '1' },
          ], { duration: 320, easing: 'ease-out' });
        };
      });
      return;
    }
    const fall = box.height - (rect.top - box.top) + 60;
    ghost.animate([
      { transform: 'translate(0, 0) rotate(0)', offset: 0 },
      { transform: 'translate(0, -30px) rotate(-10deg)', offset: 0.28 },
      { transform: `translate(${(Math.random() - 0.5) * 80}px, ${fall}px) rotate(${(Math.random() - 0.5) * 140}deg)`, offset: 1 },
    ], { duration: 1100, delay: 380, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'both' }).onfinish = () => ghost.remove();
  }

  /* ───────────── Crescendo: the combo on screen ───────────── */

  function crescendo(hit: CrescendoHit) {
    const still = prefersStill();
    const grade = gradeOf(hit.chain);
    const standing = model ? standingMills(model, geometry) : [];
    hit.mills.forEach((id) => vibrate(id, hit.chain, 1, false, hit.trace));
    if (hit.chain >= 8) standing.filter((id) => !hit.mills.includes(id)).forEach((id) => vibrate(id, hit.chain, 0.4, true));
    if (!ENGRAVED && hit.chain >= 2) callout(hit.chain, hit.milestone, grade, calloutLow(hit.mills));
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (bridge && hit.chain >= 2) {
      bridge.hidden = false;
      bridge.classList.remove('slack');
      bridge.dataset.grade = String(grade);
      (bridge.querySelector('#chain') as HTMLElement).textContent = String(hit.chain);
      restart(bridge, 'punch');
    }
    // From the fifth link the light runs along the groove that rang.
    if (hit.chain >= 5) markLines(hit.mills, 'current', 520);
    if (still) return;
    if (hit.chain >= 3 && !hushing) hush();
    ripples(hit.mills, grade, hit.milestone != null);
    // The board flashes and knocks only at a milestone: a long chain must never become constant flashing
    // or shaking. Between milestones the strings, the rings and the light in the grooves carry it.
    if (hit.milestone) {
      flash(grade, true);
      jolt(Math.min(1.1, 0.2 + grade * 0.18));
      notes(grade >= 4 ? 'flourish' : grade >= 3 ? 'run' : 'beamed', 4 + grade);
      // From Sympathetic strings on, the whole board answers as one apparatus.
      if (grade >= 3) markLines(standing, 'sympathy', 700);
    }
  }

  function slack(held: number, line: string) {
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (!bridge) return;
    bridge.hidden = false;
    bridge.classList.remove('punch', 'held', 'resolved');
    restart(bridge, 'slack');
    (bridge.querySelector('#held') as HTMLElement).textContent = line;
    window.clearTimeout(slackTimer);
    slackTimer = window.setTimeout(() => {
      bridge.classList.remove('slack');
      if ((model?.chain ?? 0) < 2) bridge.hidden = true;
    }, 1900);
  }

  /**
   * The mill's groove rings like a string pinned at its three stones. Every live string is stroked
   * on one canvas under the stones in one shared frame: as SVG paths, each string re-rasterised its
   * layer every frame and was the dearest thing left in a long crescendo.
   */
  function vibrate(millId: number, chain: number, strength: number, sympathetic: boolean, trace = false) {
    const canvas = root.querySelector('#strings') as HTMLCanvasElement | null;
    const mill = geometry.mills[millId];
    const surface = canvas && surfaceOf(canvas);
    if (!canvas || !surface || !mill) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    const size = Math.round(canvas.clientWidth * scale);
    if (size && surface.canvas.width !== size) {
      surface.canvas.width = size;
      surface.canvas.height = size;
    }
    const [a, middle, c] = mill.map((id) => geometry.points[id]);
    // An arc of The Firmament's rings: the string lies along it.
    const arc = geometry.id === 'firmament' && a.ring === c.ring
      ? { radius: Math.hypot(middle.x - 50, middle.y - 50), from: Math.atan2(a.y - 50, a.x - 50) } : undefined;
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const level = Math.min(chain, 12);
    const still = prefersStill();
    const tau = 0.4 + 0.025 * Math.min(chain, 16);
    const modes: [number, number, number][] = [[1, 1, 0]];
    if (chain >= 4) modes.push([2, 0.45, 1.3]);
    if (chain >= 8) modes.push([3, 0.3, 2.1]);
    strings.push({
      a,
      arc,
      dx,
      dy,
      nx: -dy / length,
      ny: dx / length,
      amp: still ? 0 : (length / 2) * (0.075 + 0.006 * level) * strength,
      tau,
      life: still ? 700 : Math.min(2400, tau * 4200),
      base: 2 * Math.PI * (7 + level * 0.5),
      modes,
      start: performance.now(),
      trace: trace && !still ? (model?.settings.tempo === 'brisk' ? 280 : 490) : 0,
      sympathetic,
    });
    if (!stringFrame) stringFrame = requestAnimationFrame(ringStrings);
  }

  function ringStrings(now: number) {
    stringFrame = 0;
    const el = root.querySelector('#strings') as HTMLCanvasElement | null;
    const surface = el && surfaceOf(el);
    if (!surface) {
      strings.length = 0;
      return;
    }
    const { canvas, ctx } = surface;
    const k = canvas.width / 100;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const steps = STRING_STEPS;
    for (let n = strings.length - 1; n >= 0; n--) {
      const w = strings[n];
      const elapsed = now - w.start;
      if (elapsed >= w.life) {
        strings.splice(n, 1);
        continue;
      }
      const time = Math.max(0, elapsed) / 1000;
      const envelope = w.amp * Math.exp(-time / w.tau);
      // Mode weights for this instant: cos(m·ω·t + φ), computed once per frame, not once per point.
      const weights = w.modes.map(([m, weight, phase]) => weight * Math.cos(m * w.base * time + phase) * envelope);
      const wire = new Path2D();
      const ghost = new Path2D();
      for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        const side = s < 0.5 ? 1 : -1;
        let offset = 0;
        for (let m = 0; m < weights.length; m++) offset += weights[m] * SINES[m][i];
        const { x: bx, y: by, nx, ny } = stringAt(w, s);
        const o = side * offset;
        const reach = SINES[0][i] * envelope;
        if (i) {
          wire.lineTo(bx + nx * o, by + ny * o);
          ghost.lineTo(bx + nx * reach, by + ny * reach);
        } else {
          wire.moveTo(bx + nx * o, by + ny * o);
          ghost.moveTo(bx + nx * reach, by + ny * reach);
        }
      }
      for (let i = steps; i >= 0; i--) {
        const s = i / steps;
        const reach = SINES[0][i] * envelope;
        const { x, y, nx, ny } = stringAt(w, s);
        ghost.lineTo(x - nx * reach, y - ny * reach);
      }
      ghost.closePath();
      const fade = Math.min(1, 3.2 * (1 - elapsed / w.life));
      const thin = w.sympathetic;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      // A bead of light runs down the engraved groove, beneath the vibrating string.
      if (elapsed < w.trace) {
        const u = Math.max(0, elapsed / w.trace);
        const start = Math.max(0, u * 1.35 - .35);
        const end = Math.min(1, u * 1.35);
        ctx.beginPath();
        const pieces = w.arc ? 12 : 1;
        for (let i = 0; i <= pieces; i++) {
          const { x, y } = stringAt(w, start + (end - start) * i / pieces);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = '#e8a03d';
        ctx.globalAlpha = .48;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.strokeStyle = '#fff1a1';
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // The wire's blur of travel is a wash; a print has none.
      if (envelope > 0.05 && !ENGRAVED) {
        ctx.globalAlpha = fade * (thin ? 0.12 : 0.24);
        ctx.fillStyle = CANVAS_INK.gilt;
        ctx.fill(ghost);
      }
      // The shadow falls a hair down and to the right of the wire.
      ctx.setTransform(k, 0, 0, k, 0.35 * k, 0.55 * k);
      ctx.globalAlpha = fade * (thin ? 0.3 : 0.45);
      ctx.strokeStyle = CANVAS_INK.lacquer;
      ctx.lineWidth = thin ? 0.9 : 1.5;
      ctx.stroke(wire);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.globalAlpha = fade;
      ctx.strokeStyle = CANVAS_INK.gilt;
      ctx.lineWidth = thin ? 0.45 : 0.78;
      ctx.stroke(wire);
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = CANVAS_INK.bone;
      ctx.lineWidth = 0.22;
      ctx.stroke(wire);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (strings.length) stringFrame = requestAnimationFrame(ringStrings);
  }

  /** "×5", stamped over the dial, louder as the chain grows. */
  /**
   * The callout stands high on the board, where a line along the top has its figures. When the line
   * that rang is up there, and none is down where the callout would go instead, it stands low.
   */
  function calloutLow(mills: number[]): boolean {
    const ys = mills.filter((id) => id < geometry.mills.length).map((id) => millCenter(id, geometry).y);
    return ys.some((y) => y > 12 && y < 40) && !ys.some((y) => y > 62 && y < 88);
  }

  function callout(chain: number, milestone: string | null, grade: Grade, low: boolean) {
    const layer = root.querySelector('.floats');
    if (!layer) return;
    layer.querySelectorAll('.hit').forEach((old) => old.remove());
    const el = document.createElement('div');
    el.className = `hit g${grade}${milestone ? ' milestone' : ''}${low ? ' low' : ''}`;
    el.innerHTML = `<span class="hit-word">crescendo</span><b>${chain}</b><span class="hit-unit">notes</span>${milestone ? `<em>${milestone}</em>` : ''}`;
    el.style.setProperty('--tilt', `${(chain % 2 ? -1 : 1) * (2 + grade * 1.2)}deg`);
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), calloutLife(grade, !!milestone));
  }

  /**
   * Rings of sound spreading out from the line to the edge of the brass frame. They are stroked on
   * one canvas: as elements, each ring was a layer up to twice the dial's size that had to be
   * rasterised, six to a hit, and that alone cost a long crescendo a quarter of its frames. The
   * canvas covers the frame, not the window, and is hidden while no ring is alive: spread over the
   * whole table, it had every frame of a long crescendo recomposite the whole screen.
   */
  function ripples(lines: number[], grade: Grade, milestone: boolean) {
    const canvas = root.querySelector('#ripples') as HTMLCanvasElement | null;
    const face = root.querySelector('.face') as HTMLElement | null;
    if (!canvas || !face || lines.length === 0) return;
    const centers = lines.filter((id) => id < geometry.mills.length).map((id) => millCenter(id, geometry));
    if (!centers.length) return;
    const surface = surfaceOf(canvas);
    if (!surface) return;
    const fr = face.getBoundingClientRect();
    const lr = canvas.getBoundingClientRect();
    // One pixel per point: the rings are faint and gone within a second, and every pixel of this
    // canvas is handed to the compositor on every frame they are alive.
    const scale = 1;
    const w = Math.round(lr.width * scale);
    const h = Math.round(lr.height * scale);
    if (surface.canvas.width !== w || surface.canvas.height !== h) {
      surface.canvas.width = w;
      surface.canvas.height = h;
      rippleBox = null;
    }
    rippleScale = scale;
    const cx = centers.reduce((sum, p) => sum + p.x, 0) / centers.length;
    const cy = centers.reduce((sum, p) => sum + p.y, 0) / centers.length;
    const x = fr.left - lr.left + (cx / 100) * fr.width;
    const y = fr.top - lr.top + (cy / 100) * fr.height;
    const count = Math.min(5, 1 + grade + (milestone ? 1 : 0));
    // The loudest rings reach the frame's far side from any line; the canvas ends at the frame.
    const size = fr.width * Math.min(1.5, 0.55 + grade * 0.28 + (milestone ? 0.4 : 0));
    const inks = grade >= 4 || milestone ? [CANVAS_INK.gilt, CANVAS_INK.oxblood, CANVAS_INK.lapis, CANVAS_INK.verdigris] : [CANVAS_INK.gilt];
    const now = performance.now();
    for (let i = 0; i < count; i++) {
      rings.push({
        x,
        y,
        radius: (size * (1 + i * 0.12)) / 2,
        ink: inks[i % inks.length],
        start: now + i * 85,
        path: ringPaths[(ripplesSeed++) % ringPaths.length],
      });
    }
    if (canvas.style.visibility !== 'visible') canvas.style.visibility = 'visible';
    if (!rippleFrame) rippleFrame = requestAnimationFrame(drawRipples);
  }

  function drawRipples(now: number) {
    rippleFrame = 0;
    const el = root.querySelector('#ripples') as HTMLCanvasElement | null;
    const surface = el && surfaceOf(el);
    if (!surface) {
      rings.length = 0;
      return;
    }
    const { canvas, ctx } = surface;
    const k = rippleScale;
    if (rippleBox) ctx.clearRect(rippleBox[0], rippleBox[1], rippleBox[2] - rippleBox[0], rippleBox[3] - rippleBox[1]);
    let box: [number, number, number, number] | null = null;
    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i];
      const t = (now - ring.start) / 950;
      if (t >= 1) {
        rings.splice(i, 1);
        continue;
      }
      if (t < 0) continue;
      const eased = 1 - (1 - t) ** 3;
      const r = ring.radius * (0.08 + 0.92 * eased);
      const unit = r / 47;
      ctx.setTransform(k * unit, 0, 0, k * unit, ring.x * k, ring.y * k);
      ctx.globalAlpha = 0.95 * (1 - eased);
      ctx.strokeStyle = ring.ink;
      ctx.lineWidth = 2.6 / unit;
      ctx.stroke(ring.path);
      const reach = (r * 1.06 + 3) * k;
      const x0 = ring.x * k - reach;
      const y0 = ring.y * k - reach;
      const x1 = ring.x * k + reach;
      const y1 = ring.y * k + reach;
      box = box ? [Math.min(box[0], x0), Math.min(box[1], y0), Math.max(box[2], x1), Math.max(box[3], y1)] : [x0, y0, x1, y1];
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    rippleBox = box ? [Math.max(0, Math.floor(box[0])), Math.max(0, Math.floor(box[1])), Math.min(canvas.width, Math.ceil(box[2])), Math.min(canvas.height, Math.ceil(box[3]))] : null;
    if (rings.length) rippleFrame = requestAnimationFrame(drawRipples);
    else {
      if (rippleBox) ctx.clearRect(0, 0, canvas.width, canvas.height);
      rippleBox = null;
      // An empty canvas still costs the compositor its whole area on every frame: put it away.
      el.style.visibility = 'hidden';
    }
  }

  /**
   * A thin wash of gilt over the board for a heartbeat. It lies over the frame only, and is taken
   * away the moment it has faded: over the whole table, and kept after, it had every frame of a long
   * crescendo recomposite the screen, and it flickered at the edges of sight.
   */
  function flash(grade: Grade, milestone: boolean) {
    const el = root.querySelector('#hitflash') as HTMLElement | null;
    const now = performance.now();
    // Never more than two flashes a second, whatever asks for them.
    if (!el || now - lastFlash < 500) return;
    lastFlash = now;
    el.style.setProperty('--peak', String(Math.min(0.32, 0.05 + grade * 0.04 + (milestone ? 0.1 : 0))));
    el.classList.toggle('ink', grade >= 4);
    el.onanimationend = () => el.classList.remove('on');
    restart(el, 'on');
  }

  function updateBridge(next: Model) {
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (!bridge || bridge.classList.contains('slack')) return;
    const live = next.chain >= 2 && next.screen === 'play';
    setHidden(bridge, !live);
    if (!live) return;
    bridge.classList.toggle('held', next.chainHeld);
    // A continued Attempt comes here with its chain already held, and no action to say so.
    if (next.chainHeld) bridge.querySelector('#held')!.textContent = ENGRAVED ? 'Score next to continue' : heldLine(next.chain);
    bridge.dataset.grade = String(gradeOf(next.chain));
    const count = bridge.querySelector('#chain') as HTMLElement;
    if (count.textContent !== String(next.chain)) count.textContent = String(next.chain);
  }

  function updateTier(next: Model) {
    const table = root.querySelector('.table') as HTMLElement | null;
    if (!table) return;
    const needle = root.querySelector('.composure-dial .needle') as SVGGElement | null;
    if (needle) needle.style.transform = `rotate(${composureAngle(next.level).toFixed(1)}deg)`;
    // The strain darkens the bursts on the board. Set there, on the one element that reads it: a custom
    // property is inherited, and set on the page it restyled every element each time it moved.
    const level = next.level.toFixed(2);
    if (level !== strainLevel) {
      strainLevel = level;
      (root.querySelector('.board-svg') as SVGSVGElement | null)?.style.setProperty('--strain', level);
    }
    // An exceptional action wakes the apparatus for a moment above the build's own tier; the gauge's
    // word stays the build's, since the surge is the action's and not the build's.
    const shown = String(Math.max(next.tier, next.surge));
    if (table.dataset.strain !== shown) table.dataset.strain = shown;
    // The physical loops (rattling rivets, the trembling score needle, loose letters) follow the surge
    // alone, so a strong build does not shake the board between actions.
    const surge = next.surge ? String(next.surge) : '';
    if ((table.dataset.surge ?? '') !== surge) {
      if (surge) table.dataset.surge = surge;
      else delete table.dataset.surge;
    }
    if (tierKey === next.tier) return;
    const rising = tierKey >= 0 && next.tier > tierKey;
    tierKey = next.tier;
    const den = root.querySelector('.den') as HTMLElement | null;
    if (den) den.dataset.strain = String(next.tier);
    (root.querySelector('#composure') as HTMLElement).textContent = TIER_NAMES[next.tier];
    root.querySelectorAll<SVGPathElement>('.sun-ray').forEach((ray, i) => {
      ray.classList.toggle('lit', i < [0, 3, 7, 11, 15][next.tier]);
    });
    if (rising) {
      jolt(0.6, true);
      popRivet();
    }
  }

  function updatePegs(next: Model, playing: boolean) {
    const host = root.querySelector('#pegs') as HTMLElement;
    // The debug panel can grant arbitrary action counts. Keep the numeric counter exact
    // without creating an unbounded number of decorative SVG pegs.
    const total = Math.min(64, Math.max(next.startActions, next.actions));
    if (String(total) !== pegKey) {
      pegKey = String(total);
      host.innerHTML = Array.from({ length: total }, (_, i) => `<i class="peg" style="--i:${i}">${peg(i)}</i>`).join('');
    }
    host.querySelectorAll<HTMLElement>('.peg').forEach((node, i) => {
      settlePeg(node, playing ? i >= next.actions : false, playing && next.actions <= 3 && i < next.actions);
    });
    const cogEl = root.querySelector('#cog') as HTMLElement | null;
    if (cogEl) cogEl.style.setProperty('--turn', `${Math.max(0, total - next.actions) * (360 / 14)}deg`);
  }

  function updatePurse(next: Model) {
    const money = root.querySelector('#money') as HTMLElement;
    const purse = `$${next.money}`;
    if (money.textContent !== purse) {
      money.textContent = purse;
      money.style.setProperty('--digits', String(Math.max(4, purse.length)));
      restart(money, 'bump');
    }
    // The new look's purse swells by steps; the old stack gains a coin a dollar, up to fourteen.
    const key = LOOK_NEW ? `purse${purseFill(next.money)}` : String(Math.min(14, next.money));
    if (key !== purseKey) {
      purseKey = key;
      (root.querySelector('#coins') as HTMLElement).innerHTML = LOOK_NEW ? purseArt(next.money) : coinStack(next.money, 3);
    }
  }

  function updateRelics(next: Model) {
    const host = root.querySelector('#relics') as HTMLElement;
    const starter = root.querySelector<HTMLElement>('#rack-starter')!;
    const opening = next.startingRelic;
    const active = ENGRAVED && !next.animating && next.forecast
      ? next.relics.filter(id => next.foretold.includes(id)).length : 0;
    const caption = active ? `${active} ${active === 1 ? 'relic' : 'relics'} in this move`
      : opening ? 'Starting relic · ' + RELIC_DEFS[opening].name : '';
    if (starter.textContent !== caption) starter.textContent = caption;
    starter.hidden = !caption;
    starter.classList.toggle('previewing', active > 0);
    const key = [next.startingRelic, ...next.relics, ...(next.treasures ?? []), ...(next.ovidFaces ?? [])].join(',');
    if (key !== relicKey) {
      relicKey = key;
      relicMarkKey = '';
      const tag = ENGRAVED ? 'button' : 'span';
      const attrs = ENGRAVED ? 'type="button" data-act="case" aria-haspopup="dialog"' : 'tabindex="0" role="img"';
      host.innerHTML = next.relics
        .map((id, i) => `<${tag} class="medal${id === opening ? ' starter-medal' : ''}" data-tip="relic" data-relic="${id}" ${attrs} aria-label="${medalLabel(id, id === opening)}" style="--i:${i}${illumination(id,next)}">${relicMedallion(id)}</${tag}>`)
        .join('');
      const count = root.querySelector('#relic-count') as HTMLElement | null;
      if (count) count.textContent = String(next.relics.length + (next.treasures?.length ?? 0) || '');
      fitRelics(host, next.relics.length);
      // On the first paint of the table the rack has no height yet: fit again once it has.
      const held = next.relics.length;
      requestAnimationFrame(() => fitRelics(host, held));
    }
    const asleep = !!relicsQuiet(next);
    host.classList.toggle('inactive', asleep);
    host.classList.toggle('owed', !!next.loan?.owed);
    const loanKey = root.querySelector<HTMLElement>('#loan-key');
    if (loanKey) {
      const owed = !next.animating && next.loan?.owed ? next.loan.owed : 0;
      const words = owed ? `Bring back ${owed === 1 ? 'a relic' : `${owed} relics`}` : '';
      if (loanKey.textContent !== words) loanKey.textContent = words;
      setHidden(loanKey, !owed);
    }
    host.querySelectorAll<HTMLElement>('.medal[data-relic]').forEach((chip) => {
      const id = chip.dataset.relic as RelicId;
      const lit = next.flash.includes(id);
      const major = lit && next.flashMajor.includes(id);
      // A relic that carried a line is felt in its hook as well as seen: the medallion swings.
      if (major && !chip.classList.contains('major')) restart(chip, 'major');
      else if (!major) chip.classList.remove('major');
      chip.classList.toggle('flash', lit);
      chip.classList.toggle('lent', !!next.loan && !next.loan.back.includes(id));
      chip.classList.toggle('foretold', !next.animating && next.foretold.includes(id));
    });
    // Progress on held relics: small stepped marks at the medallion's foot, never on the board.
    const marks = marksKey(next.relicMarks);
    if (marks !== relicMarkKey) {
      relicMarkKey = marks;
      host.querySelectorAll<HTMLElement>('.medal[data-relic]').forEach((chip) => {
        const id = chip.dataset.relic as RelicId;
        const mark = next.relicMarks[id];
        if (id === 'shopkeepers-ledger') {
          const filled = parseInt(mark?.figure ?? '0', 10);
          chip.querySelectorAll<SVGElement>('[data-silk]').forEach((ribbon, i) => {
            ribbon.style.opacity = i < filled ? '1' : '.48';
            ribbon.style.transform = i < filled ? 'translateY(2px)' : 'translateY(-3px)';
          });
        }
        chip.querySelector('.medal-mark')?.remove();
        if (mark) chip.insertAdjacentHTML('beforeend', markMarkup(mark));
        chip.setAttribute('aria-label', medalLabel(id, id === next.startingRelic, mark?.note));
      });
    }
  }

  /** Plate II has ten engraved cells. Other racks pack the medals into rows and scroll if needed. */
  function fitRelics(host: HTMLElement, count: number) {
    const more = host.parentElement?.querySelector<HTMLButtonElement>('#rack-more');
    if (!more || !host.isConnected) return;
    host.querySelectorAll('.medal.empty').forEach((socket) => socket.remove());
    if (ENGRAVED && window.matchMedia(SHEET).matches) {
      const extra = Math.max(0, count - 10);
      host.classList.remove('overflowing');
      more.hidden = !extra;
      more.textContent = `+${extra} more · Open case`;
      return;
    }
    more.textContent = 'the rest are in the case';
    let step = RACK.findIndex((density) => count <= density.upTo);
    const apply = () => {
      const density = RACK[step];
      host.dataset.density = density.name;
      host.querySelectorAll('.medal.empty').forEach((socket) => socket.remove());
      const sockets = Math.max(6, Math.ceil(count / density.cols) * density.cols);
      host.insertAdjacentHTML('beforeend', '<span class="medal empty" aria-hidden="true"></span>'.repeat(sockets - count));
    };
    apply();
    while (step < RACK.length - 1 && host.clientHeight > 0 && host.scrollHeight > host.clientHeight + 2) {
      step += 1;
      apply();
    }
    const over = host.clientHeight > 0 && host.scrollHeight > host.clientHeight + 2;
    host.classList.toggle('overflowing', over);
    more.hidden = !over;
  }

  let lastWindow = { width: innerWidth, height: innerHeight };
  /** A phone's address bar sliding away as the page scrolls changes the height a little: that is no new window. */
  const otherThan = (was: { width: number; height: number }) => innerWidth !== was.width || Math.abs(innerHeight - was.height) > 120;
  window.addEventListener('resize', () => {
    noticeWindow();
    // A tip stands at the coordinates of the window it was shown in, and a tray can reflow into new columns.
    if (!tip.hidden && (otherThan(tipWindow) || (tipBy !== 'touch' && innerHeight !== tipWindow.height) || root.querySelector('.inscription-tray'))) {
      if (tipBy === 'touch') endHold();
      else hideTip();
    }
    if (otherThan(lastWindow)) {
      lastWindow = { width: innerWidth, height: innerHeight };
      showRecord();
    }
    // The forecast stands clear of the window's edge, and is a card or a slip by the window's size.
    if (model?.forecast) updateGhost(model);
    const host = root.querySelector('#relics') as HTMLElement | null;
    if (host && model) fitRelics(host, model.relics.length);
    passCovered();
    refitTray();
  });
  // The first table of a visit can be drawn before its type has come.
  document.fonts?.addEventListener('loadingdone', refitTray);

  function refitTray() {
    trayDrawn = false;
    const tray = root.querySelector('#relic-tray') as HTMLElement | null;
    if (tray) fitTray(tray);
  }

  /**
   * The relic tray hangs below the board; on a short window it rises over the board's foot instead of
   * leaving the screen, but never over a point (trayFit). What still does not fit scrolls within the
   * tray, unless the table scrolls with the page (a narrow window), where the page brings the rest into view.
   * Over the frame's foot it takes the Crescendo plate's place, and the plate hangs elsewhere (.tray-lifted).
   */
  function fitTray(host: HTMLElement) {
    host.style.removeProperty('--tray-lift');
    host.classList.remove('cramped');
    host.parentElement!.classList.remove('tray-lifted');
    if (host.hidden || ENGRAVED) return;
    const box = host.getBoundingClientRect();
    let foot = -Infinity;
    root.querySelectorAll<HTMLElement>('.face > .seats > .seat').forEach((seat) => {
      foot = Math.max(foot, seat.getBoundingClientRect().bottom);
    });
    const { lift, room } = trayFit(box.top, box.bottom, window.innerHeight - 8, foot + 4);
    if (lift > 0) host.style.setProperty('--tray-lift', `${lift}px`);
    const world = root.querySelector('#world') as HTMLElement | null;
    if (room != null && world && getComputedStyle(world).overflowY === 'clip') {
      host.style.setProperty('--tray-room', `${room}px`);
      host.classList.add('cramped');
    } else if (room == null && getComputedStyle(host).overflowY === 'auto' && host.scrollHeight > host.clientHeight + 1) {
      // Beside the board it has a place of its own (src/compact.css), where it may scroll.
      host.style.setProperty('--tray-room', `${host.clientHeight}px`);
      host.classList.add('cramped');
    }
    const tray = host.getBoundingClientRect();
    const frame = root.querySelector('.frame')!.getBoundingClientRect();
    host.parentElement!.classList.toggle('tray-lifted', tray.top < frame.bottom + 7 && tray.left < frame.right);
  }

  function updateLines(next: Model) {
    const now = performance.now();
    for (let id = 0; id < millEls.length; id++) {
      const preview = next.preview.find((mill) => mill.id === id);
      const echo = preview ? null : next.echo.find((mill) => mill.id === id);
      const glow = next.glow.find((mill) => mill.id === id);
      let classes = 'mill';
      if (preview) classes += ` preview ${preview.color}`;
      else if (echo) classes += ` echo ${echo.color}`;
      if (glow) classes += ` glow ${glow.color}`;
      const mark = lineMarks.get(id);
      if (mark && mark.until > now) classes += ` ${mark.cls}`;
      if (classes !== millClass[id]) {
        millClass[id] = classes;
        millEls[id]?.setAttribute('class', classes);
      }
    }
  }

  let trayKey = '';
  /** The relic key that had the focus is gone, with nothing after it to press: the hand takes the focus. */
  let trayLeft = false;
  /** The tray was drawn again in this paint. */
  let trayDrawn = false;
  /** The Smaragdine Tablet is turning the stones' layer: no stone slides on its own. */
  let inverting = false;
  /** The relic keys beneath the board: drawn again only when what they offer changes. */
  function updateTray(next: Model) {
    const host = root.querySelector('#relic-tray') as HTMLElement | null;
    if (!host) return;
    // While an action plays the keys are only put out of sight (.table.tray-out keeps their room), and drawn afresh after it.
    if (next.animating) {
      if (!trayKey) return;
      trayKey = 'away';
      if (host.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      setHidden(host, true);
      return;
    }
    const tray = next.phase !== 'playing' || next.record ? null : next.tray;
    const key = tray ? JSON.stringify(tray) : '';
    if (key === trayKey) return;
    trayKey = key;
    const focused = host.contains(document.activeElement) ? (document.activeElement as HTMLButtonElement) : null;
    const scroll = host.scrollTop;
    const previousPrompt = host.querySelector('.tray-prompt')?.textContent;
    // A question's first answer comes up where the relic's own key was, and the other keys come back as it closes.
    if (!!tray?.prompt !== !!previousPrompt) turnPage();
    setHidden(host, !tray);
    const picking = !!tray?.choices.some(key => key.relic === 'three-pockets' || key.relic === 'needle');
    host.classList.toggle('stone-picker', picking);
    host.classList.toggle('asking', !picking && !!tray?.prompt && (tray.choices.length > 0 || tray.arranging));
    host.innerHTML = tray ? trayMarkup(tray) : '';
    if (tray) {
      const newPrompt = !!tray.prompt && tray.prompt !== previousPrompt;
      host.scrollTop = newPrompt ? 0 : scroll;
      if (focused) {
        const keys = [...host.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
        const same = keys.find((button) => button.dataset.relic === focused.dataset.relic && button.dataset.arg === focused.dataset.arg);
        const first = keys.find((button) => button.matches('.tray-choice, .book-page'));
        const choice = newPrompt ? first : null;
        const next = choice ?? same ?? first ?? keys.find((button) => button.dataset.relic === focused.dataset.relic);
        next?.focus({ preventScroll: newPrompt && !choice });
      }
    }
    trayLeft = !!focused && !next.animating && next.phase === 'playing' && !host.contains(document.activeElement);
    fitTray(host);
    trayDrawn = true;
    // Where the page scrolls, a question's answers can open under the window's foot.
    if (tray?.prompt && tray.prompt !== previousPrompt && window.matchMedia('(max-width: 1060.98px)').matches) host.scrollIntoView({ block: 'nearest' });
  }

  let relicLinesKey = '';
  /**
   * Lines the board's own grooves do not hold: a crooked mill is drawn as the two connections it
   * bends along, an empty-seat mill as a dashed line round its open point, and The Scraped Leaf's
   * notches stand beside each line in the colors it remembers.
   */
  function updateRelicLines(next: Model) {
    const layer = root.querySelector('#relic-lines') as SVGSVGElement | null;
    if (!layer) return;
    const key = JSON.stringify(next.relicLines);
    if (key === relicLinesKey) return;
    relicLinesKey = key;
    const at = (pos: number) => geometry.points[pos];
    const ink = (color: MillColor) => ENGRAVED
      ? `var(--pigment-${color === 'trinity' ? 'gold' : color})`
      : color === 'red' ? 'var(--oxblood)' : color === 'blue' ? 'var(--lapis)' : color === 'green' ? 'var(--verdigris)' : 'var(--gilt)';
    const lines = next.relicLines.lines.map((line) => {
      const [a, b, c] = line.points.map(at);
      if (!a || !b || !c) return '';
      const path = `M${a.x} ${a.y} L${b.x} ${b.y} L${c.x} ${c.y}`;
      const seat = line.kind === 'seat' ? `<circle cx="${b.x}" cy="${b.y}" r="2.6" class="seat-ring" stroke="${ink(line.color)}"/>` : '';
      return `<g class="relic-line line-${line.kind}${line.preview ? ' preview' : ''}"><path d="${path}" stroke="${ink(line.color)}"/>${seat}</g>`;
    }).join('');
    const notches = next.relicLines.notches.map((entry) => {
      const [a, b, c] = entry.points.map(at);
      if (!a || !b || !c) return '';
      if (entry.diamond) {
        const x = (b.x + c.x) / 2;
        const y = (b.y + c.y) / 2;
        return `<path class="last-line-color" transform="translate(${x} ${y})" d="M0 -1.2L1.2 0 0 1.2 -1.2 0Z" fill="${ink(entry.colors[0])}" stroke="var(--bone)" stroke-width=".23"/>`;
      }
      // Tally marks cut beside the open stretch between the first end and the middle point, clear of
      // the stones, one per color remembered.
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || 1;
      const ux = dx / length;
      const uy = dy / length;
      const nx = -uy;
      const ny = ux;
      return entry.colors.map((color, index) => {
        const along = (index - (entry.colors.length - 1) / 2) * 1.3;
        const x = (a.x + b.x) / 2 + nx * 1.7 + ux * along;
        const y = (a.y + b.y) / 2 + ny * 1.7 + uy * along;
        return `<line class="line-notch" x1="${(x - nx * 0.8).toFixed(2)}" y1="${(y - ny * 0.8).toFixed(2)}" x2="${(x + nx * 0.8).toFixed(2)}" y2="${(y + ny * 0.8).toFixed(2)}" stroke="${ink(color)}"/>`;
      }).join('');
    }).join('');
    const links = (next.relicLines.links ?? []).map((link, index) => {
      const path = (points: readonly number[]) => 'M' + points.map(pos => `${at(pos).x} ${at(pos).y}`).join(' L');
      const a = at(link.from[1]), b = at(link.to[1]);
      const color = ink(link.color);
      const thread = link.kind === 'thread';
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      // Bow the thread consistently, whichever mill sends the pulse.
      const bow = a.id < b.id ? .24 : -.24;
      const arc = `M${a.x} ${a.y} Q${x + (a.y-b.y)*bow} ${y + (b.x-a.x)*bow} ${b.x} ${b.y}`;
      const ends = [a, b].map(p => `<circle cx="${p.x}" cy="${p.y}" r="4.7"/>`).join('');
      const trace = thread ? `<path class="silk" d="${arc}"/>` : link.to.map(pos => {
        const p = at(pos);
        return `<path class="facet" d="M${p.x} ${p.y-5.2}l5.2 5.2-5.2 5.2-5.2-5.2Z"/>`;
      }).join('');
      return `<g class="relic-link ${link.kind}${link.active ? ' paying' : ''}" data-index="${index}" stroke="${color}">
        <path d="${path(link.from)}"/><path class="partner" d="${path(link.to)}"/>${thread ? ends : ''}${trace}</g>`;
    }).join('');
    layer.innerHTML = `${lines}<g class="notches">${notches}</g>${links}`;
    if (linkHost) inspectLinks(linkHost);
  }

  /**
   * The Firmament's rings stand as `next` has them: everything placed by point is moved to where its socket
   * now is. Returns the motion to play once the rest of the table has been drawn there, if any ring turned.
   */
  function moveRings(next: Model): (() => void) | null {
    const key = next.turns?.join() ?? '0,0,0';
    if (next.boardId !== 'firmament' || key === turnKey) return null;
    const from = turnKey.split(',').map(Number);
    turnKey = key;
    geometry = boardOf(next.boardId, next.turns);
    root.querySelectorAll<HTMLElement>('.face :is(.seat, .piece)').forEach((node) => {
      const point = geometry.points[Number(node.dataset.pos)];
      node.style.left = `${point.x}%`;
      node.style.top = `${point.y}%`;
    });
    root.querySelectorAll<SVGSVGElement>('.face .point-cue').forEach((cue, pos) => {
      cue.style.left = `${geometry.points[pos].x}%`;
      cue.style.top = `${geometry.points[pos].y}%`;
    });
    const focused = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('.face :is(.seat, .piece)');
    const cursor = root.querySelector<HTMLElement>('.point-cursor');
    if (focused && cursor) {
      cursor.style.left = focused.style.left;
      cursor.style.top = focused.style.top;
    }
    // Whatever else is drawn by point is drawn again.
    markKey = auspiceKey = layerStamp = relicLinesKey = reflectionKey = inkKey = '-';
    const note = root.querySelector('#turn-note');
    const ring = next.turns!.findIndex((turn, i) => turn !== from[i]);
    if (note && next.animating && ring >= 0) note.textContent = turnLine({ ring, direction: RING_DIRECTION[ring] }, true);
    const face = root.querySelector<HTMLElement>('.face');
    return face && (() => turnRings(face, ringAngles, from, next.turns!, prefersStill() || !next.animating));
  }

  /** Before a placement on The Firmament: which ring it would turn, and where that ring's stones would rest. */
  function updateTurning(next: Model) {
    const host = root.querySelector<HTMLElement>('#turn-ghosts');
    if (!host) return;
    const turn = next.animating ? null : next.turning;
    const key = turn ? `${turn.turns}:${turn.board.map((stone) => stone?.id ?? '')}` : '';
    if (key === turnGhostKey) return;
    turnGhostKey = key;
    setHidden(host, !turn);
    host.innerHTML = turn ? turnPreviewMarkup(turn) : '';
    const note = root.querySelector('#turn-note');
    if (note && turn) note.textContent = turnLine(turn);
  }

  /** The Scribe's ink still to come, pale on its points. */
  function updateInk(next: Model) {
    const host = root.querySelector<HTMLElement>('#ink');
    if (!host) return;
    const key = next.ink.map((mark) => `${mark.pos}${mark.color}${mark.in}`).join() + next.memo.map((mark) => `${mark.index}${mark.pos}${mark.color}${mark.in}${mark.ticked ?? ''}`).join() + `/${next.strokes.at(-1) ?? ''}` + JSON.stringify([next.figure?.done, next.afterimage]);
    if (key === inkKey) return;
    inkKey = key;
    host.innerHTML = inkMarkup(next.ink, geometry.points) + memoMarkup(next.memo, geometry.points, STROKE_NUMERALS) + strokeMarkup(next.phase === 'playing' ? next.strokes.at(-1) ?? null : null, geometry.points)
      + ashMarks(next.figure, next.afterimage, geometry);
  }

  let inversionKey = '';
  /** The Smaragdine Tablet's preview: each stone shown faintly where it would stand, and the points it may not. */
  function updateInversion(next: Model) {
    const host = root.querySelector('#invert-ghosts') as HTMLElement | null;
    if (!host) return;
    const preview = next.animating ? null : next.inversion;
    const key = preview ? JSON.stringify([preview.board.map((stone) => stone?.id ?? ''), preview.illegal]) : '';
    if (key === inversionKey) return;
    inversionKey = key;
    setHidden(host, !preview);
    if (!preview) {
      host.innerHTML = '';
      return;
    }
    const ghosts = preview.board.map((stone, pos) => {
      if (!stone) return '';
      const point = geometry.points[pos];
      return `<span class="invert-ghost" style="left:${point.x}%;top:${point.y}%">${stoneSvg(stone)}</span>`;
    }).join('');
    const refused = preview.illegal.map((pos) => {
      const point = geometry.points[pos];
      return `<span class="invert-refused" style="left:${point.x}%;top:${point.y}%"></span>`;
    }).join('');
    host.innerHTML = ghosts + refused;
  }

  function updateSeats(next: Model) {
    const marked = markedTargets(next.challenge.measure, next.board, next.legal);
    const cues = root.querySelectorAll<SVGSVGElement>('.point-cue');
    root.querySelectorAll<HTMLElement>('.seat').forEach((seat) => {
      const pos = Number(seat.dataset.pos);
      const { cue, status } = pointFeedback(next, pos);
      seat.classList.toggle('legal', cue === 'yes');
      seat.classList.toggle('marked-target', marked.includes(pos));
      seat.classList.toggle('scores', next.scoring.includes(pos));
      seat.classList.toggle('origin', next.selectedPos === pos);
      seat.classList.toggle('blocked', cue === 'no');
      const marker = cues[pos];
      if (marker.dataset.cue !== cue) marker.dataset.cue = cue;
      marker.classList.toggle('occupied', !!next.board[pos]);
      marker.classList.toggle('scores', next.scoring.includes(pos));
      const label = `Point ${pos + 1}` + (status ? `: ${status}` : '');
      if (seat.getAttribute('aria-label') !== label) seat.setAttribute('aria-label', label);
    });
    const note = root.querySelector<HTMLElement>('#entry-note');
    if (!note) return;
    if (!next.entryNote) {
      setHidden(note, true);
      return;
    }
    const point = geometry.points[next.entryNote.pos];
    if (note.textContent !== next.entryNote.text) note.textContent = next.entryNote.text;
    note.style.left = `${point.x}%`;
    note.style.top = `${point.y}%`;
    note.style.setProperty('--anchor', `-${point.x}%`);
    note.classList.toggle('below', point.y < 18);
    setHidden(note, false);
  }

  function updatePieces(next: Model) {
    const layer = root.querySelector('.pieces') as HTMLElement;
    const seen = new Set<string>();
    const still = prefersStill();
    const rules = suppressionFor(next.challenge.measure);
    let faceSize = 0;
    next.board.forEach((stone, pos) => {
      if (!stone) return;
      seen.add(stone.id);
      let node = pieces.get(stone.id);
      const point = geometry.points[pos];
      if (!node) {
        node = document.createElement('button');
        node.type = 'button';
        node.className = 'piece';
        node.dataset.act = 'piece';
        pieces.set(stone.id, node);
        layer.appendChild(node);
      }
      const was = node.dataset.pos == null ? -1 : Number(node.dataset.pos);
      if (was !== pos) {
        node.dataset.pos = String(pos);
        node.style.left = `${point.x}%`;
        node.style.top = `${point.y}%`;
        // A slide: jump to the new point, then glide there on the compositor. The Smaragdine Tablet turns
        // the whole layer instead.
        if (was >= 0 && !still && !inverting) {
          const from = geometry.points[was];
          if (!faceSize) faceSize = layer.clientWidth;
          const dx = ((from.x - point.x) / 100) * faceSize;
          const dy = ((from.y - point.y) / 100) * faceSize;
          const path = [{ translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px` }, { translate: '0px 0px' }];
          if (next.flight?.id === stone.id) {
            // The shadow follows the board while the stone rises and falls above it.
            const duration = next.flight.ms;
            const height = Math.min(faceSize * 0.065, Math.hypot(dx, dy) * 0.28);
            const ground = { transform: 'translate(-50%, -50%)', filter: 'none', zIndex: 5 };
            node.animate(path, duration);
            node.animate([
              { ...ground, easing: 'ease-out' },
              {
                transform: `translate(-50%, calc(-50% - ${height}px)) scale(1.12)`,
                filter: `drop-shadow(0 ${height / 1.12}px 3px ${INK.lacquer}70)`,
                zIndex: 5, easing: 'ease-in',
              },
              ground,
            ], duration);
          } else {
            node.animate(path, { duration: 210, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' });
          }
        }
      }
      node.classList.toggle('spectral', !!stone.spectral);
      node.classList.toggle('charged', !!next.moon[stone.id]);
      const { cue, status } = pointFeedback(next, pos);
      node.classList.toggle('swap-target', cue === 'yes');
      // A Trickster's swap a color rule refuses: the stone answers the pointer for its point, which it covers.
      node.classList.toggle('swap-refused', cue === 'no');
      if (node.ariaDescription !== (status || null)) node.ariaDescription = status || null;
      const closed = next.challenge.closed.includes(pos);
      if (next.phase === 'playing' && !next.animating && !stone.spectral && !closed) node.dataset.drag = `board:${pos}`;
      else delete node.dataset.drag;
      node.dataset.tip = 'position';
      const charges = next.moon[stone.id] ?? 0;
      const wild = closed ? '' : wildSource(next, stone, pos, rules);
      const hammer = hammerReady(next);
      const charged = charges ? `, ${charges} ${charges === 1 ? 'charge' : 'charges'}` : '';
      // The point is in the label alone, so a slide renames the stone without drawing it again.
      const label = `${stone.ink ? 'Ink, drawn for this action' : stone.chalk ? 'Chalk, wild until it scores' : stone.id === 'depth-shadow' ? `${DEPTHS.mirror.relic}’s copy, stays for the whole Measure` : stone.spectral ? `Ghost, ${stoneTitle(stone)}, ${stone.ghostActions ?? 1} ${stone.ghostActions === 1 ? 'action' : 'actions'} left` : stoneLabel(stone)}, ${colorName(stone.color)}${charged}${wild && !stone.chalk ? ', ' + WILD_LABEL[wild] : ''}, base ${stone.baseValue}, point ${pos + 1}`;
      if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label);
      const stamp = `${wild}:${next.tithes?.[stone.id] ?? 0}:${stoneLabel(stone)}:${stone.color}:${stone.baseValue}:${stone.rarity ?? ''}:${stone.ghostActions ?? ''}:${charges}:${stone.cracks ?? 0}:${hammer}`;
      if (node.dataset.stamp !== stamp) {
        // A Moonstone's charges show as small crescents at its foot.
        node.innerHTML = stoneSvg(stone) + mysteryMark(stone, hammer) + moonMark(charges) + titheMark(next.tithes?.[stone.id]);
        node.dataset.stamp = stamp;
      }
      node.classList.toggle('lift', next.liftId === stone.id);
      node.classList.toggle('hot', next.hotStone === stone.id);
      node.classList.toggle('pop', next.popId === stone.id);
      const measure = next.challenge.measure;
      const dormant = !!measure?.dormant.includes(pos);
      node.classList.toggle('wild', !!wild);
      node.classList.toggle('dormant', closed || (dormant && !hasEnhancement(stone, 'hematite')));
      node.classList.toggle('bound', !!measure?.bound.includes(pos));
      const protectedHere = !stone.chalk && !stone.reflection && !rules.engravings && !dormant && next.engravings[pos]?.includes('sanctuary');
      markSilence(node, stone, protectedHere ? null : measure);
    });
    for (const [id, node] of pieces) {
      if (!seen.has(id)) {
        node.remove();
        pieces.delete(id);
      }
    }
    updateReflections(next);
  }

  let reflectionKey = '';
  /** Each Looking Glass's reflection: a pale copy of the stone across the board, never a piece to press. */
  function updateReflections(next: Model) {
    const host = root.querySelector('#reflections') as HTMLElement | null;
    if (!host) return;
    const key = next.reflections.map(({ pos, stone }) => `${pos}:${stone.color}:${stone.baseValue}`).join(',');
    if (key !== reflectionKey) {
      reflectionKey = key;
      host.innerHTML = next.reflections.map(({ pos, stone }) => {
        const point = geometry.points[pos];
        return point ? `<i class="reflection" data-pos="${pos}" style="left:${point.x}%;top:${point.y}%">${stoneSvg(stone)}</i>` : '';
      }).join('');
    }
    // A reflection scores under its own id. Its face stays the same while
    // the highlight moves between scoring stones and returns on a replay.
    next.reflections.forEach(({ stone }, i) => {
      host.children[i]?.classList.toggle('hot', next.hotStone === stone.id);
    });
  }

  let lastPreview = '';
  function updateGhost(next: Model) {
    const ghost = root.querySelector('.preview-stone') as HTMLElement;
    const forecast = root.querySelector('.forecast') as HTMLElement;
    if (!next.ghost) setHidden(ghost, true);
    else {
      const point = geometry.points[next.ghost.pos];
      setHidden(ghost, false);
      ghost.style.left = `${point.x}%`;
      ghost.style.top = `${point.y}%`;
      ghost.classList.toggle('wild', !!wildSource(next, next.ghost.stone, next.ghost.pos));
      const stamp = `${next.ghost.stone.id}:${stoneLabel(next.ghost.stone)}:${next.ghost.stone.color}`;
      if (ghost.dataset.stamp !== stamp) {
        ghost.innerHTML = stoneSvg(next.ghost.stone);
        ghost.dataset.stamp = stamp;
      }
    }
    if (ENGRAVED) {
      const card = root.querySelector<HTMLElement>('.score-preview')!;
      const pins = root.querySelector<HTMLElement>('.score-pins')!;
      const f = next.forecast;
      if (f?.lines?.length && window.matchMedia(SHEET).matches) {
        const point = 'Point ' + roman(f.pos + 1) + ' · ' + (pointFeedback(next, f.pos).status || 'Preview');
        const html = previewLines(f.lines, f.points, f.notes ?? [], f.completes, point, f.peal);
        if (card.hidden || lastPreview !== html) {
          lastPreview = html;
          card.innerHTML = html;
          pins.innerHTML = linePins(f.lines, geometry, f.pos);
          card.hidden = false;
          card.classList.toggle('short', f.lines.length === 1);
          card.classList.remove('dense');
          if (card.scrollHeight > card.clientHeight) card.classList.remove('short');
          if (card.scrollHeight > card.clientHeight) card.classList.add('dense');
          // An exceptional list of consequences needs the original free-size slip.
          if (card.scrollHeight > card.clientHeight) card.hidden = true;
        }
        pins.hidden = card.hidden;
        if (tipFrame && tipPoint && !tip.hidden) {
          previewBottom = card.hidden ? 0 : card.getBoundingClientRect().bottom;
          placeTip(0, 0);
        }
      } else {
        card.hidden = pins.hidden = true;
        previewBottom = 0;
      }
    }
    if (!next.forecast) {
      setHidden(forecast, true);
      slipStamp = '';
      slipBox = null;
    } else {
      const point = geometry.points[next.forecast.pos];
      setHidden(forecast, false);
      // A named relic may take several lines. Keep the slip inside the face
      // and away from the stone under the pointer, even at a corner.
      forecast.style.left = `${next.forecast.linked ? (point.x < 40 ? 69 : 31) : point.x}%`;
      forecast.style.top = `${next.forecast.linked ? (point.y < 45 ? 65 : 35) : point.y}%`;
      // Near the board's side the slip reaches inward, so a long line stays on the face.
      forecast.style.setProperty('--at', `${point.x}%`);
      // The payoff first: a notable action names itself and is drawn larger; its multipliers follow on one
      // line, and an action that would complete the Measure says so. Ordinary ones stay a small tag.
      const f = next.forecast;
      const cls = `forecast lv${Math.min(6, Math.max(1, f.level))}${f.completes ? ' completes' : ''}${f.linked ? ' relic-forecast' : ''}`;
      if (forecast.className !== cls) forecast.className = cls;
      const head = f.headline ? `<em class="fc-head">${f.headline}</em>` : '';
      const mults = f.mults.length ? `<i class="fc-mults">${f.mults.join(' · ')}</i>` : '';
      const effects = f.effects?.length ? `<strong>${f.effects.join('<br>')}</strong>` : '';
      const done = f.completes ? '<i class="fc-done">completes the Measure</i>' : '';
      const html = `${head}<b title="+${fullPoints(f.points)}">+${formatPoints(f.points)}</b>${effects}${mults}${f.label ? `<span>${f.label.replace(/\n/g, '<br>')}</span>` : ''}${done}`;
      if (forecast.innerHTML !== html) forecast.innerHTML = html;
      const stamp = `${f.pos}|${cls}|${html}|${window.innerWidth}|${window.innerHeight}|${window.scrollY}`;
      if (stamp !== slipStamp) {
        slipStamp = stamp;
        keepSlip(forecast, point, !!f.linked);
      }
    }
  }

  let slipStamp = '';
  /**
   * The slip stands over its point. Where the window ends above it, it comes down into view, beside the
   * point instead. A tip already open makes room for it, wherever it stands.
   */
  function keepSlip(slip: HTMLElement, point: { x: number; y: number }, linked: boolean) {
    slip.style.margin = '';
    slipBox = null;
    const w = slip.offsetWidth, h = slip.offsetHeight;
    if (!w) return;
    const face = slip.offsetParent!.getBoundingClientRect();
    if (linked) {
      // A relic's slip has a place of its own on the face, away from the point.
      const left = face.left + slip.offsetLeft - w / 2, top = face.top + slip.offsetTop - h / 2;
      slipBox = { left, top, right: left + w, bottom: top + h, aside: 0, down: 0 };
    } else {
      slipBox = slipPlace({ x: face.left + (face.width * point.x) / 100, y: face.top + (face.height * point.y) / 100, at: point.x / 100, half: face.width * 0.055 }, { w, h }, window.innerWidth);
      slip.style.margin = `${slipBox.down}px 0 0 ${slipBox.aside}px`;
    }
    if (!tip.hidden && tipPoint && !tipFrame) placeTip(tipPoint.left + tipPoint.width / 2, tipPoint.bottom);
  }

  /**
   * The Discard key's tip and the pile key beside it. Neither names the stone that would be drawn.
   * The forecast is only in the key's tip (pointer, keyboard focus or a long press): nothing appears
   * on the table when a stone is picked up, so the table never shifts.
   */
  function updateDiscard(next: Model, key: HTMLButtonElement) {
    const shown = !key.disabled && !!next.discardSlip && !next.curating;
    if (shown) {
      key.dataset.tip = 'discard';
      key.setAttribute('aria-label', `Discard. If you discard it: ${next.discardSlip!.lines.map((line) => line.text).join('. ')}`);
    } else {
      if (key.dataset.tip === 'discard') hideTip();
      delete key.dataset.tip;
      key.removeAttribute('aria-label');
    }
    const pile = root.querySelector('#pile-key') as HTMLButtonElement | null;
    if (pile) {
      const count = next.discardCount;
      setHidden(pile, next.phase !== 'playing' || next.discards.length === 0);
      pile.disabled = next.animating;
      (pile.querySelector('#pile-count') as HTMLElement).textContent = String(count);
      pile.setAttribute('aria-label', `${count} ${count === 1 ? 'stone' : 'stones'} in the discard pile; ${next.discards.length} discarded this Measure. Open the bag.`);
    }
  }

  /** The free margin under plate II. Use the engine's existing previews,
   * including swaps, rather than scoring again when the pointer moves. */
  function updateTableFoot(next: Model, canDiscard: boolean) {
    const foot = root.querySelector<HTMLElement>('.table-foot')!;
    foot.hidden = next.phase !== 'playing' || next.animating || !!next.menu || !!next.reveal || next.challenge.intro;
    if (foot.hidden) return;
    const stone = next.selectedHand != null ? next.hand[next.selectedHand]
      : next.selectedPos != null ? next.board[next.selectedPos] : null;
    const remaining = toBig(next.targetExact) - toBig(next.scoreExact);
    const points = remaining > 0n
      ? formatPoints(String(remaining)) + (remaining === 1n ? ' point' : ' points') + ' to go'
      : 'Target reached';
    const count = next.legal.length;
    const moves = count ? count + (count === 1 ? ' legal point' : ' legal points') : 'No legal points';
    const scores = next.scoring.length;
    const name = stone ? colorName(stone.color) + ' ' + natureName(stone)
      : 'Measure ' + roman(next.round);
    const detail = stone ? moves + (scores ? ' · ' + scores + (scores === 1 ? ' scoring move' : ' scoring moves') : '') : points;
    const size = sealSize(next.round, next.degrees?.level);
    const lines = next.degrees?.lines ?? 0;
    const seal = size && !stone && next.challenge.measure?.kind === 'omen';
    foot.classList.toggle('seal-foot', !!seal);
    if (seal) {
      const change = lines >= size ? 'Seal broken' :
        'Next distinct line lowers target to ' + nextTarget(next, lines);
      const html = `<div><b>${name}</b><i>${points}</i></div><div><b>Seal ${roman(next.round / 3)}</b><i>${change}</i></div>`;
      if (foot.innerHTML !== html) foot.innerHTML = html;
      return;
    }
    const slots = Math.min(9, next.hand.length);
    const pick = slots ? '<span><kbd data-pad="A">' + (slots === 1 ? '1' : '1–' + slots) + '</kbd> Choose stone</span>' : '';
    const shortcuts = (stone ? '<span class="point-key"><kbd data-pad="A">Enter</kbd> Confirm</span>' : pick)
      + '<span class="inspect-key"><kbd data-pad="Y">I</kbd> Inspect</span>'
      + (canDiscard ? '<span><kbd data-pad="X">D</kbd> Discard</span>' : '')
      + '<span><kbd data-pad="B">Esc</kbd> ' + (stone ? 'Cancel' : 'Pause') + '</span>';
    const html = '<div><b>' + name + '</b><i>' + detail + '</i></div><div>' + shortcuts + '</div>';
    if (foot.innerHTML !== html) foot.innerHTML = html;
  }

  function updateHand(next: Model) {
    const host = root.querySelector('#hand') as HTMLElement;
    const rules = suppressionFor(next.challenge.measure);
    host.classList.toggle('prism-hand', next.instrumentId === 'prism');
    const hammer = hammerReady(next);
    const key = (next.compassStone ?? '') + '/' + next.hand.map((stone) => `${stone.id}:${stoneLabel(stone)}:${stone.color}:${stone.baseValue}:${next.moon[stone.id] ?? 0}:${next.tithes?.[stone.id] ?? 0}:${mysteryMark(stone, hammer)}`).join('|');
    if (key !== handKey) {
      handKey = key;
      // A stone new to the hand was just drawn: it slides up out of the drawer, and a rarer one catches the
      // light as it comes. A stone already in hand that only changed is redrawn in place.
      const before = new Set(handIds);
      const fresh = handIds.length > 0 && !prefersStill();
      handIds = next.hand.map((stone) => stone.id);
      let drawn = 0;
      const order = next.hand.map((stone) => (fresh && !before.has(stone.id) ? drawn++ : -1));
      const drawnClass = (stone: Stone, index: number) => (order[index] < 0 ? '' : ` drawn ${stone.rarity ?? rarityOf(intrinsicOf(stone))}`);
      host.innerHTML = next.hand.length
        ? next.hand.map((stone, index) => handCard(next, stone, index, drawnClass(stone, index), Math.max(0, order[index]))).join('')
        : '<p class="quiet">Your hand is empty.</p>';
    }
    host.querySelectorAll<HTMLElement>('.card').forEach((card, index) => {
      card.classList.toggle('selected', index === next.selectedHand);
      card.setAttribute('aria-pressed', String(index === next.selectedHand));
      const stone = next.hand[index];
      if (stone) {
        card.classList.toggle('draw-focus', next.hotStone === stone.id);
        // A grant can change without a draw. Update the existing button so focus stays put.
        const source = wildSource(next, stone, undefined, rules);
        if (source !== (card.dataset.wild ?? '')) {
          if (source === 'prism' && !prismIds.includes(stone.id)) {
            // A large hand may scroll. Reveal the new grant without moving the page or stealing focus.
            if (host.scrollHeight > host.clientHeight || host.scrollWidth > host.clientWidth) {
              const slot = card.getBoundingClientRect();
              const tray = host.getBoundingClientRect();
              host.scrollLeft += Math.min(0, slot.left - tray.left) + Math.max(0, slot.right - tray.right);
              host.scrollTop += Math.min(0, slot.top - tray.top) + Math.max(0, slot.bottom - tray.bottom);
            }
            if (!prefersStill()) card.animate([
              { boxShadow: 'inset 0 0 0 2px #24466f, inset 0 0 18px 6px #ffdf8a' },
              { boxShadow: 'inset 0 0 0 3px #24466f, inset 0 0 9px 3px #ffdf8a', offset: .4 },
              {},
            ], { duration: 1050, easing: 'ease-out' });
          }
          card.classList.toggle('wild', !!source);
          if (source) card.dataset.wild = source;
          else delete card.dataset.wild;
          card.setAttribute('aria-label', handLabel(stone, index, source, next.moon[stone.id], next.tithes?.[stone.id], next.compassStone === stone.id));
        }
        markSilence(card, stone, next.challenge.measure);
      }
      if (next.phase === 'playing' && !next.animating) card.dataset.drag = `hand:${index}`;
      else delete card.dataset.drag;
    });
    prismIds = next.instrumentId === 'prism' ? next.instrument.wilds : [];
  }

  function updateSheets(next: Model, world: HTMLElement, blocked = false) {
    updateOverlay(next);
    // A sheet covers both floors. Off-screen controls must also leave the tab order.
    const overlay = root.querySelector<HTMLElement>('#overlay')!;
    world.inert = !overlay.hidden || blocked;
    // A sheet closed gives the focus back to what opened it, now that the floors can take it again; a key
    // on the stand that is gone with a purchase gives it to the key that buys, or the ware picked out.
    if (reopen) {
      awaitTipMotion = true;
      const from = opener;
      reopen = false;
      opener = null;
      if (!world.inert) giveFocus(from);
    }
  }

  /** With nothing focused in the Workshop, the keyboard and the controller carry on at the stand. */
  function focusStand() {
    const stand = root.querySelector<HTMLElement>('.den:not([inert]) #den-wares');
    if (stand && (!document.activeElement || document.activeElement === document.body)) standKey(stand, null)?.focus({ preventScroll: true });
  }

  /** Give the focus back to what had it, unless something else has taken it since. */
  function giveFocus(from: FocusHeld | null) {
    if (!from || (document.activeElement && document.activeElement !== document.body)) return;
    const live = (el: Element | null): el is HTMLElement => el instanceof HTMLElement && el.isConnected && !el.matches(':disabled') && !el.closest('[inert]');
    const found = live(from.el) ? from.el : [...(from.selector ? root.querySelectorAll(from.selector) : [])].find(live);
    const stand = root.querySelector<HTMLElement>('#den-wares');
    (found ?? (from.stand && stand && live(stand) ? standKey(stand, null) : null))?.focus({ preventScroll: true });
  }

  function updateOverlay(next: Model) {
    const overlay = root.querySelector('#overlay') as HTMLElement;
    const key = [
      next.bagOpen ? 'bag' : '',
      next.ledgerOpen ? `ledger:${FORMATION_IDS.map((id) => `${next.mastery[id]}:${next.formationCounts[id]}:${next.progress.practice[id]}:${next.progress.breakthroughs[id]}`).join(',')}:${next.phase}:${next.challenge.measure?.omens.join('+') ?? ''}` : '',
      next.picking ? pickingKey(next.picking) : '',
      next.picking?.kind === 'engraving' ? layerKey(next.challenge.upcoming, []) : '',
      next.bagOpen ? `${next.phase}:${next.stones.map((stone) => `${stone.id}:${stoneLabel(stone)}:${stone.color}:${stone.baseValue}`).join(',')}:${next.bag.length}:${next.hand.length}:${next.onBoard}:${next.discard.length}:${next.ashes.length}` : '',
      next.picking?.kind === 'service' ? `${next.money}:${next.stones.map((stone) => `${stone.id}:${stoneLabel(stone)}:${stone.color}:${stone.baseValue}`).join(',')}` : '',
      next.eligible.map((stone) => `${stone.id}:${stoneTitle(stone)}`).join(','),
      next.engravings.map((marks) => marks.join('.')).join('|'),
      next.challenge.inspect ? `inspect:${layerKey(next.challenge.inspect, next.challenge.inspect === next.challenge.measure ? next.board : [])}:${ruleKey(next.challenge.rules)}:${platesArrived()}` : '',
      next.sheetOpen && next.reckoning ? `reckoning:${next.reckoning.action}` : '',
      next.caseOpen ? `case:${next.relics.join(',')}:${next.relicsSpent?.join(',') ?? ''}:${next.treasuresSpent?.join(',') ?? ''}:${relicsQuiet(next) ?? ''}:${next.loan ? `${next.loan.back.join()}/${next.loan.treasures?.join() ?? ''}/${next.loan.owed}` : ''}` : '',
      next.curating ? `curate:${next.curating.slot}:${next.curating.offer.map((stone) => stone.id).join(',')}` : '',
      next.bagOpen ? `discards:${next.discards.map((entry) => entry.id).join(',')}:${marksKey(next.relicMarks)}` : '',
    ].join('#');
    if (key === overlayKey) return;
    overlayKey = key;
    caseFit?.disconnect();
    caseFit = null;
    // Removing a hovered chip can skip pointerout and focusout. Retire its tip before
    // replacing the tray, so a newly focused control can immediately show its own.
    if (!overlay.hidden) {
      hideTip();
      if (press && overlay.contains(press.host)) cancelGesture(press.id);
    }
    const show = (kind: string, html: string) => {
      if (overlay.hidden) {
        hideTip();
        opener = overlay.contains(document.activeElement) ? null : focusHeld();
      }
      if (overlay.className !== `overlay ${kind}`) turnPage();
      overlay.hidden = false;
      overlay.className = `overlay ${kind}`;
      overlay.innerHTML = html;
    };
    // A sheet that is read rather than chosen from takes the focus on the sheet itself, not on its first
    // key or stone, so nothing is pressed or tipped by opening it; Tab goes on into it from there.
    const page = (kind: string, html: string) => {
      show(kind, html);
      const sheet = overlay.firstElementChild as HTMLElement | null;
      if (!sheet) return;
      sheet.tabIndex = -1;
      sheet.focus({ preventScroll: true });
    };
    if (next.sheetOpen && next.reckoning) return page('book-mode reckon-mode', reckoningMarkup(next.reckoning));
    if (next.caseOpen) {
      // Drawn again as a relic is brought back from it, the case stays where it was scrolled to.
      const scrolls = () => [overlay, ...overlay.querySelectorAll<HTMLElement>('.case-sheet, .case-list')];
      const at = overlay.classList.contains('case-mode') && !overlay.hidden ? scrolls().map((box) => box.scrollTop) : [];
      page('book-mode reckon-mode case-mode', caseMarkup(next));
      fitCaseList();
      scrolls().forEach((box, i) => { if (at[i]) box.scrollTop = at[i]; });
      return;
    }
    const inspected = next.challenge.inspect;
    if (inspected) {
      const live = inspected === next.challenge.measure;
      return page('sheet-mode', inspectMarkup(inspected, geometry, live ? next.board : [], live, next.challenge.rules));
    }
    if (next.curating) {
      show('tray-mode', curatorMarkup(next.curating, (stone) => stoneChip(stone, false)));
      overlay.querySelector<HTMLButtonElement>('.curate-pick')?.focus({ preventScroll: true });
      return;
    }
    if (next.bagOpen) return page('tray-mode', bagMarkup(next));
    if (next.ledgerOpen && !next.picking) {
      page('book-mode', ledgerMarkup(next));
      const goal = overlay.querySelector<HTMLElement>('.lesson-goal');
      if (goal) {
        goal.focus({ preventScroll: true });
        goal.scrollIntoView({ block: 'center' });
      }
      return;
    }
    if (next.picking?.kind === 'nature') {
      const { focused } = next.picking;
      const scroll = overlay.querySelector('.felt-grid')?.scrollTop ?? 0;
      show('tray-mode service-mode', naturePickMarkup(next));
      const grid = overlay.querySelector('.felt-grid');
      if (grid && focused) grid.scrollTop = scroll;
      const target = focused ? `[data-act="nature-stone"][data-id="${CSS.escape(focused)}"]` : '#nature-title';
      overlay.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
      return;
    }
    if (next.picking?.kind === 'stone') {
      show('tray-mode', stonePickMarkup(next));
      overlay.querySelector<HTMLButtonElement>('.pick')?.focus({ preventScroll: true });
      return;
    }
    if (next.picking?.kind === 'engraving') {
      show('tray-mode', engravingPickMarkup(next));
      // Replacing the tray removes the focused button after a selection.
      const selected = overlay.querySelector<HTMLButtonElement>('.pick-seat.chosen');
      const first = overlay.querySelector<HTMLButtonElement>('.pick-seat:enabled');
      (selected ?? first)?.focus({ preventScroll: true });
      return;
    }
    if (next.picking?.kind === 'service') {
      const previous = overlay.querySelector<HTMLElement>('[data-act="service-back"]')?.dataset.id;
      const active = document.activeElement instanceof HTMLElement ? document.activeElement.dataset : {};
      const scroll = overlay.querySelector('.felt-grid')?.scrollTop ?? 0;
      hideTip();
      show('tray-mode service-mode', servicePickMarkup(next));
      const grid = overlay.querySelector('.felt-grid');
      const returning = previous && !next.picking.stoneId;
      const target = returning ? `[data-act="service-stone"][data-id="${CSS.escape(previous)}"]`
        : active.act === 'crucible-heir' && active.id ? `[data-act="crucible-heir"][data-id="${CSS.escape(active.id)}"]`
        : active.act === 'crucible-type' ? '[data-act="crucible-type"][aria-pressed="true"]'
        : '[data-act="service-color"][aria-pressed="true"]';
      const focus = overlay.querySelector<HTMLElement>(target)
        ?? overlay.querySelector<HTMLElement>('[data-act="service-color"]')
        ?? overlay.querySelector<HTMLElement>('#service-title');
      if (grid && active.act === 'crucible-heir') grid.scrollTop = scroll;
      if (previous !== next.picking.stoneId) overlay.scrollTop = 0;
      if ((previous ?? null) !== next.picking.stoneId) turnPage();
      focus?.focus({ preventScroll: true });
      if (returning) focus?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (!overlay.hidden) reopen = true;
    overlay.hidden = true;
    overlay.className = 'overlay';
    overlay.innerHTML = '';
  }

  /** The Escape menu: drawn afresh when its page or a setting on it changes, and focus kept on the key pressed. */
  function updatePause(next: Model) {
    const key = next.menu ? `${next.menu}:${next.muted}:${next.tempo}:${next.settings.still}:${next.settings.quickAttempts}:${next.musicSupplied}:${next.workshop}` : '';
    if (key === pauseKey) return;
    const samePage = !!next.menu && pauseKey.startsWith(`${next.menu}:`);
    pauseKey = key;
    if (!next.menu) {
      pause.hidden = true;
      pause.innerHTML = '';
      if (next.screen === 'play') giveFocus(pauser);
      pauser = null;
      return;
    }
    tip.hidden = true;
    pause.hidden = false;
    pause.innerHTML = pauseMarkup(next);
    if (samePage) pause.querySelector('.page')?.classList.add('steady');
    else turnPage();
    const pressed = samePage ? pause.querySelector<HTMLElement>(pressedSelector(lastAct, next)) : null;
    (pressed ?? pause.querySelector<HTMLElement>('.key, input, .toggle'))?.focus();
  }

  function updateDebug(next: Model) {
    const label = root.querySelector('#debug-seed');
    if (label) {
      label.textContent = next.stones.length
        ? `Seed ${next.seed} · Measure ${next.round} · $${next.money} · strain ${next.tier} · balance ${BALANCE.label}`
        : 'No Attempt yet';
    }
    const dump = root.querySelector('#dbg-challenge') as HTMLElement | null;
    if (dump && next.debug && dump.textContent !== next.challengeDump) dump.textContent = next.challengeDump;
    const select = root.querySelector('#dbg-stone') as HTMLSelectElement | null;
    if (!select) return;
    const key = next.stones.map((stone) => `${stone.id}:${stoneTitle(stone)}:${stone.baseValue}`).join('|');
    if (key === stoneKey) return;
    stoneKey = key;
    const current = select.value;
    select.innerHTML = next.stones.map((stone) => `<option value="${stone.id}">${stone.id} ${stone.color} ${stoneTitle(stone)} ${stone.baseValue}</option>`).join('');
    if (current) select.value = current;
  }

  function glowIncome(positions: Set<number>, duration: number) {
    for (const piece of pieces.values()) {
      if (!positions.has(Number(piece.dataset.pos))) continue;
      const dim = { opacity: 0, transform: 'scale(.84)' };
      const ring = document.createElement('i');
      ring.className = 'income-glow';
      piece.append(ring);
      const pulse = ring.animate([dim, { opacity: 1, transform: 'scale(1)' }, dim], { duration, easing: 'ease-in-out' });
      pulse.onfinish = pulse.oncancel = () => ring.remove();
    }
  }

  function floatAt(x: number, y: number, text: string, tone: string, life = 1100) {
    const layer = root.querySelector('.floats');
    if (!layer) return;
    // A long action is never allowed to bury the board: the oldest figures give way first.
    const crowd = layer.querySelectorAll('.float');
    for (let i = 0; i < crowd.length - 23; i++) crowd[i].remove();
    const el = document.createElement('span');
    el.className = `float ${tone}`;
    el.textContent = text;
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    el.style.setProperty('--drift', `${((x * 7 + y * 3) % 9) - 4}px`);
    el.style.setProperty('--life', `${life}ms`);
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), life);
  }

  /** Figures that say what was kept rather than what was scored: they stay until they go of themselves. */
  const KEPT_FLOATS = '.growth, .action, .mastery, .mastery-up, .practice, .purse, .coin, .summary, .wild, .ash';

  function fade(only?: string) {
    const layer = root.querySelector('.floats');
    if (!layer) return;
    if (ENGRAVED) {
      layer.querySelectorAll('.float, .hit').forEach((el) => el.remove());
      return;
    }
    const still = prefersStill();
    for (const el of layer.querySelectorAll<HTMLElement>('.float')) {
      if (el.classList.contains('fading') || el.matches(KEPT_FLOATS) || (only && !el.matches(only))) continue;
      el.classList.add('fading');
      if (still) {
        el.remove();
        continue;
      }
      // Over whatever its own animation is doing: from the opacity it has now, to nothing.
      const out = el.animate([{ opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
      out.onfinish = () => el.remove();
    }
  }

  function notes(kind: NoteKind, count: number) {
    const grille = root.querySelector('#grille');
    if (!grille) return;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('i');
      el.className = 'note';
      el.innerHTML = musicNote(kind, Math.floor(Math.random() * 1000));
      el.style.setProperty('--x', `${Math.round((Math.random() - 0.5) * 140)}px`);
      el.style.setProperty('--r', `${Math.round((Math.random() - 0.5) * 50)}deg`);
      el.style.setProperty('--delay', `${i * 70}ms`);
      el.style.left = `${20 + Math.random() * 60}%`;
      grille.appendChild(el);
      window.setTimeout(() => el.remove(), 1800 + i * 70);
    }
  }

  /**
   * A knock. A hit moves only the board in its brass frame: a moving case is redrawn whole on every
   * frame, under everything stacked on it, and a long crescendo of whole-case knocks cost an
   * eighth of its frames where the browser draws without a graphics card. The case itself is
   * knocked only on the rare moments that stand alone, as when the phenomena rise.
   */
  function jolt(power: number, whole = false) {
    const body = root.querySelector(whole ? '.instrument' : '.track > .table .frame') as HTMLElement | null;
    if (!body || prefersStill()) return;
    const p = Math.max(0, Math.min(1.4, power));
    body.animate([
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: `translate(${-3 * p}px, ${2 * p}px) rotate(${-0.25 * p}deg)` },
      { transform: `translate(${4 * p}px, ${-1 * p}px) rotate(${0.3 * p}deg)` },
      { transform: `translate(${-2 * p}px, ${-1 * p}px) rotate(${-0.12 * p}deg)` },
      { transform: `translate(${1 * p}px, 0) rotate(0.05deg)` },
      { transform: 'translate(0,0) rotate(0deg)' },
    ], { duration: 260 + p * 260, easing: 'ease-out' });
  }

  function spin(turns: number) {
    const needle = root.querySelector('.tally-dial .needle') as SVGGElement | null;
    if (!needle || !model || prefersStill() || turns <= 0) return;
    const ratio = needleRatio(liveFigure(model), model.targetExact || model.target);
    const end = tallyAngle(ratio);
    const start = needle.style.transform || `rotate(${end}deg)`;
    spinning = true;
    const run = needle.animate([
      { transform: start },
      { transform: `rotate(${end + 360 * turns + 25}deg)`, offset: 0.72 },
      { transform: `rotate(${end - 12}deg)`, offset: 0.86 },
      { transform: `rotate(${end}deg)` },
    ], { duration: 700 + turns * 300, easing: 'cubic-bezier(.2,.7,.3,1)' });
    run.onfinish = () => {
      spinning = false;
      // The figure may have rolled on while the needle spun: it comes to rest where the figure now stands.
      const rest = model ? tallyAngle(needleRatio(liveFigure(model), model.targetExact || model.target)) : end;
      needle.style.transform = `rotate(${rest.toFixed(1)}deg)`;
    };
  }

  function popRivet() {
    const rivets = root.querySelectorAll<HTMLElement>('.frame .rivet');
    if (!rivets.length || prefersStill()) return;
    const pick = rivets[Math.floor(Math.random() * rivets.length)];
    restart(pick, 'popped');
  }

  /** The Phoenix: the pouch flares gilt as the discard pile goes back into it. */
  function flareBag() {
    const key = root.querySelector<HTMLElement>('#bag-btn');
    if (key) restart(key, 'flare');
  }

  /** A room chosen in Settings mid-Attempt: the Workshop is set out in it at once, its stand dressed again. */
  function updateRoom(next: Model) {
    const den = root.querySelector<HTMLElement>('.den');
    if (!den) return;
    if (den.dataset.theme !== next.workshop) {
      den.dataset.theme = next.workshop;
      den.classList.toggle('staged', next.workshop !== 'lab');
      const room = den.querySelector('#den-room');
      if (room) room.innerHTML = denRoom(next.workshop);
      const stage = den.querySelector('#stage-back');
      if (stage) stage.innerHTML = stageBack(next.workshop);
      wearStamp = '';
      denKey = '';
      if (next.workshop === 'lab') {
        if (ENGRAVED && !den.querySelector('.den-leaf')) stage?.insertAdjacentHTML('beforebegin', workshopLeaf());
        wireLab(den, hooks.toy, hooks.fiddle);
      }
    }
    if (stageDen !== den) {
      stageFit?.disconnect();
      stageDen = den;
      fitStage(den);
      stageFit = new ResizeObserver(() => fitStage(den));
      stageFit.observe(den);
    }
    // The orrery's planets ride on SVG's own animation, which the stylesheet's stillness cannot reach.
    const still = prefersStill();
    for (const svg of den.querySelectorAll<SVGSVGElement>('.theme-keep, .stage-back')) {
      if (svg.animationsPaused() !== still) {
        if (still) {
          svg.pauseAnimations();
          // A room stilled as it is set out has not been drawn once yet: this puts the planets on their wires.
          svg.setCurrentTime(svg.getCurrentTime());
        } else svg.unpauseAnimations();
      }
    }
  }

  /** The board, its frame and the Workshop grow a little older with each completed Measure. */
  function updateWear(next: Model) {
    const done = next.phase === 'playing' || next.phase === 'none' ? next.round - 1 : next.round;
    const key = `${next.seed}:${next.boardId}:${done}`;
    if (key === wearStamp) return;
    wearStamp = key;
    const wear = wearOf(done);
    const layer = root.querySelector('#wear-layer');
    if (layer) layer.innerHTML = boardWear(geometry, next.seed, done);
    const frame = root.querySelector('#frame-wear');
    if (frame) frame.innerHTML = frameWear(next.seed, done);
    const den = root.querySelector('#den-wear');
    if (den) den.innerHTML = denWear(next.seed, done);
    // Set on the face and the den's scene, which hold everything that reads them, not on the whole table.
    (root.querySelector('.face') as HTMLElement | null)?.style.setProperty('--wear', wear.worn.toFixed(3));
    (root.querySelector('.den-scene') as SVGElement | null)?.style.setProperty('--burn', (1 - wear.worn * 0.16).toFixed(3));
  }

  function updateMeasure(next: Model) {
    const disc = root.querySelector('#measure-disc') as HTMLElement | null;
    if (!disc) return;
    const live = next.challenge.measure;
    const omenTier = live?.kind === 'omen' ? live.tier ?? 'final' : null;
    const key = `${next.round}:${next.roundsKept}:${omenTier ?? ''}:${live?.kind === 'omen' ? live.omens.join('+') : ''}`;
    if (disc.dataset.key === key) return;
    const turned = !!disc.dataset.key && disc.dataset.round !== String(next.round);
    disc.dataset.key = key;
    disc.dataset.round = String(next.round);
    const numeral = roman(next.round);
    (disc.querySelector('#round') as HTMLElement).textContent = numeral;
    const beyond = next.round > 9;
    disc.classList.toggle('beyond', beyond);
    // A long numeral is set smaller, to stay within the inner ring.
    disc.style.setProperty('--len', String(numeralWidth(next.round)));
    const table = root.querySelector('.table') as HTMLElement | null;
    if (table) {
      const round = next.round;
      // Set the inks and torches before the table is uncovered, even in still mode.
      table.dataset.measure = String(round);
      if (omenTier) table.dataset.omen = omenTier;
      else delete table.dataset.omen;
      // Use the same key for the room art and the named table effects.
      const omens = live?.kind === 'omen' ? live.omens : [];
      const omenKey = omens.join(' ');
      if ((table.dataset.omens ?? '') !== omenKey) {
        const scene = table.querySelector('.omen-scene');
        const [first, ...others] = omens;
        if (first) {
          if (scene) scene.innerHTML = omenNight([first, ...others]);
          table.dataset.omens = omenKey;
        } else {
          scene?.replaceChildren();
          delete table.dataset.omens;
        }
      }
      table.classList.toggle('beyond', beyond);

      // Only the candle waits for the passage to finish. Its burn redraws on every frame.
      // Under an Omen the candle burns a little lower and the shadows deepen. Nothing jumps.
      const dim = omenTier === 'final' ? 0.16 : omenTier === 'greater' ? 0.1 : omenTier ? 0.06 : 0;
      const keep = () => {
        if (!table.isConnected || disc.dataset.key !== key) return;
        const step = Math.min(round, 9) - 1;
        // Set on the props, the only things that read them: custom properties are inherited, and set
        // on the table they would restyle every element on it.
        const props = table.querySelector('.table-props') as HTMLElement | null;
        const wax = Math.max(0.3, 1 - step * 0.07 - dim);
        props?.style.setProperty('--wax', wax.toFixed(2));
        // The new look: the candle's light across the case draws in as the candle burns down, and further under an Omen.
        (table.querySelector('.case-light') as SVGElement | null)?.style.setProperty('--light', Math.max(0.4, 1 - step * 0.035 - dim * 2).toFixed(2));
        props?.style.setProperty('--dusk', ((beyond ? 0.3 : step * 0.03) + dim * 0.6).toFixed(2));
      };
      if (turned) window.setTimeout(keep, (PAN_MS + 150) * passageScale(next));
      else keep();
    }
    disc.setAttribute('aria-label', beyond ? `Measure ${next.round}, beyond the Ninth` : `Measure ${next.round} of nine, ${next.roundsKept} complete`);
    disc.querySelectorAll<SVGGElement>('.m-mark').forEach((mark, i) => {
      mark.classList.toggle('kept', i < next.roundsKept || beyond);
      mark.classList.toggle('now', !beyond && i === next.round - 1 && i >= next.roundsKept);
    });
  }

  // Prefer the diagonals away from the stone's flag (upper left) and shadow (lower right).
  // At the frame turn inward, and on the Labyrinth's last ring keep the center clear.
  function markCorners(point: Point, auspice: boolean): number[] {
    const corners = auspice ? [135, -45, 45] : [-45, 135, 45];
    const fits = (angle: number) => {
      const x = point.x + (angle === 135 ? -5 : 5);
      const y = point.y + (angle < 0 ? -5 : 5);
      if (point.ring === 3) return Math.max(Math.abs(x - 50), Math.abs(y - 50)) > 7;
      // Leave space for the central sun on the three-ring boards.
      if (point.ring === 2 && geometry.id !== 'labyrinth' && Math.hypot(x - 50, y - 50) < 13) return false;
      return x >= 5 && x <= 95 && y >= 5 && y <= 95;
    };
    const preferred = corners.filter(fits);
    // The bottom right corner only has room above the stone, just to the right of its crown.
    if (!preferred.length) return [-65, 135, 45, -135];
    return [...preferred, ...corners.filter(angle => !fits(angle)), -135];
  }

  function markRadius(): number {
    return geometry.id === 'labyrinth' ? 5.45 : geometry.id === 'ascetic' ? 7.4 : 7;
  }

  function engravingLayout(point: Point, count: number, favored: boolean) {
    const goldAngle = markCorners(point, true)[0];
    const slots = count + Number(favored);
    const single = geometry.id === 'labyrinth' ? 3.9 : 4.6;
    const size = single / (1 + .06 * (count - 1));
    if (slots <= 4) {
      const angles = markCorners(point, false).filter(angle => !favored || angle !== goldAngle);
      return { angles, radius: markRadius(), width: size, pulse: 1.5 };
    }

    // Keep a full-size Auspice in its own gap. At the frame, leave half a mark at the edge.
    const gap = favored ? Math.max(55, 360 / slots) : 0;
    const step = favored ? (360 - 2 * gap) / (count - 1) : 360 / count;
    // On a square ring, face the inward diagonal. For multiples of four keep
    // the horizontal and vertical lines midway between neighboring symbols.
    const quadrant = 90 * Math.floor(point.slot / 2);
    const start = favored ? goldAngle + gap : quadrant + (count % 4 === 0 ? step / 2 : 45);
    const angles = Array.from({ length: count }, (_, i) => start + i * step);
    const edge = Math.min(point.x, point.y, 100 - point.x, 100 - point.y);
    const radius = Math.min(markRadius(), edge - size / 2);
    // Even at the peak of a scoring pulse, the square's diagonal must fit between centers.
    const chord = 2 * radius * Math.sin(step * Math.PI / 360);
    const limit = chord * .94 / Math.SQRT2;
    const width = Math.min(size, limit);
    // Use a little of the freed space to clear a stone's highlight on roomy rings.
    const clearance = geometry.id === 'labyrinth' ? 0 : (single - width) / 4;
    return { angles, radius: Math.min(radius + clearance, edge - width / 2), width, pulse: Math.min(1.5, limit / width) };
  }

  function markPosition(point: Point, angle: number, radius = markRadius()): string {
    const radians = angle * Math.PI / 180;
    return `left:${point.x + Math.cos(radians) * radius}%;top:${point.y + Math.sin(radians) * radius}%`;
  }

  function updateMarks(next: Model) {
    const host = root.querySelector('#marks') as HTMLElement | null;
    if (!host) return;
    const tunnels = next.wormholes.filter(([a, b]) => next.engravings[a]?.includes('wormhole') && next.engravings[b]?.includes('wormhole'));
    const channels = (next.aqueducts ?? []).filter(([a, b]) => next.engravings[a]?.includes('aqueduct') && next.engravings[b]?.includes('aqueduct'));
    const favored = new Set(next.auspices.map(a => a.pos));
    const key = `${next.engravings.map((marks) => marks.join('.')).join('|')}/${tunnels.join('|')}/${channels.join('|')}/${[...favored]}`;
    if (key !== markKey) {
      markKey = key;
      // Dots represent movement through Wormholes, dashes represent resonance through Aqueducts.
      const links = tunnels.length || channels.length
        ? `<svg class="wormhole-links" viewBox="0 0 100 100" aria-hidden="true">${tunnels.map(([a, b]) => pairPath(geometry.points[a], geometry.points[b])).join('')}${channels.map(([a, b]) => pairPath(geometry.points[a], geometry.points[b], true)).join('')}</svg>`
        : '';
      host.innerHTML = links + next.engravings.map((marks, pos) => {
        if (!marks.length) return '';
        const point = geometry.points[pos];
        if (!point) return '';
        const { angles, radius, width, pulse } = engravingLayout(point, marks.length, favored.has(pos));
        const icons = marks.map((id, index) =>
          `<i class="engrave" data-tip="position" data-pos="${pos}" style="${markPosition(point, angles[index], radius)};--i:${pos + index}">${engravingMark(id, pos * 13 + index, 'board')}</i>`
        ).join('');
        return `<div class="mark-cluster${marks.length >= 4 ? ' stacked' : ''}${pos === next.freshMark ? ' fresh' : ''}" data-pos="${pos}" style="--cut-width:${width}%;--cut-pulse:${pulse}">${icons}</div>`;
      }).join('');
    }
    host.classList.toggle('inactive', !!engravingNote(next.challenge.measure));
    host.querySelectorAll<HTMLElement>('.mark-cluster').forEach((cluster) => {
      cluster.classList.toggle('lit', next.lit.includes(Number(cluster.dataset.pos)));
    });
  }

  /**
   * The Auspices: a small gilt sign beside each point that favors the practitioner this Measure. It
   * brightens while an action under consideration would wake it, and fades once it has acted.
   */
  function updateAuspices(next: Model) {
    const host = root.querySelector('#auspices') as HTMLElement | null;
    if (!host) return;
    const playing = next.phase === 'playing';
    const shown = playing ? next.auspices : [];
    const key = `${next.round}:${geometry.id}:${shown.map((a) => `${a.pos}${a.kind}`).join(',')}`;
    if (key !== auspiceKey) {
      auspiceKey = key;
      host.innerHTML = shown.map((auspice) => {
        const point = geometry.points[auspice.pos];
        if (!point) return '';
        const name = AUSPICE_DEFS[auspice.kind].name;
        return `<i class="auspice kind-${auspice.kind}" data-tip="position" data-pos="${auspice.pos}" aria-label="${name}" style="${markPosition(point, markCorners(point, true)[0])}">${auspiceMark(auspice.kind, auspice.pos, 'board')}</i>`;
      }).join('');
    }
    host.querySelectorAll<HTMLElement>('.auspice').forEach((mark) => {
      const pos = Number(mark.dataset.pos);
      const auspice = shown.find((entry) => entry.pos === pos);
      mark.classList.toggle('spent', !!auspice?.spent);
      mark.classList.toggle('waking', next.waking.includes(pos) && !auspice?.spent);
    });
  }

  /** The Omens and Afflictions on the table: the disc's sockets, the plate, the board's marks and sign, the Omen's page. */
  function updateOmens(next: Model) {
    const challenge = next.challenge;
    const live = challenge.measure;
    const signs = root.querySelector('#disc-signs') as HTMLElement | null;
    if (signs) {
      const inspectCurrent = !!live && live.kind !== 'clear';
      const key = `${socketKey(challenge.sockets)}:${next.beyond}:${next.round}:${inspectCurrent}`;
      if (key !== socketStamp) {
        socketStamp = key;
        signs.innerHTML = discSigns(challenge.sockets, next.beyond, next.round, inspectCurrent);
      }
    }
    const plate = root.querySelector('#challenge-plate') as HTMLButtonElement | null;
    if (plate) {
      const key = plateKey(live);
      if (key !== plateStamp) {
        const turned = !!plateStamp && key.split(':').slice(0, 4).join(':') === plateStamp.split(':').slice(0, 4).join(':');
        plateStamp = key;
        setHidden(plate, !key);
        plate.innerHTML = live && key ? plateMarkup(live) : '';
        plate.dataset.round = String(live?.round ?? '');
        plate.className = `challenge-plate${live?.kind === 'omen' ? ` tier-${live.tier ?? 'final'}` : ' affliction'}`;
        plate.classList.toggle('paired', live?.kind === 'omen' && live.omens.length > 1);
        if (turned) restart(plate, 'shift');
      }
    }
    const layer = root.querySelector('#challenge-layer') as SVGSVGElement | null;
    if (layer) {
      const key = layerKey(live, next.board);
      // A groove between rings is renamed as the ring turns: it is drawn again once it has.
      if (key !== layerStamp && !(next.turnHeld && layerStamp)) {
        layerStamp = key;
        layer.innerHTML = boardLayer(live, geometry, next.board);
      }
    }
    const ghost = root.querySelector('#omen-ghost') as HTMLElement | null;
    if (ghost) {
      const key = live?.kind === 'omen' ? live.omens.join('+') : '';
      if (key !== ghostStamp) {
        ghostStamp = key;
        const legend = root.querySelector<HTMLElement>('#board-omen');
        if (live?.kind === 'omen') {
          ghost.innerHTML = omenSign(live.omens[0], 'omen-sign ghost-sign');
          if (legend) {
            legend.innerHTML = `<span>Under ${live.omens.length > 1 ? 'two Omens' : 'an Omen'}</span><b>${omenNames(live.omens)}</b>`;
          }
        } else {
          ghost.replaceChildren();
          legend?.replaceChildren();
        }
        setHidden(legend, !key);
      }
    }
    // Points closed under the Measure's marks, and stones the marks hold.
    const closed = new Set(challenge.closed);
    root.querySelectorAll<HTMLElement>('.seat').forEach((seat) => {
      seat.classList.toggle('closed', closed.has(Number(seat.dataset.pos)));
    });
    // The plates of the Omens about to be met are engraved ahead of their page.
    const ahead = challenge.upcoming?.kind === 'omen' ? challenge.upcoming.omens : live?.kind === 'omen' ? live.omens : null;
    if (LOOK_NEW && ahead) void fetchPlates(ahead);
    if (ahead) warmOmenSpread(ahead);
    const intro = root.querySelector('#omen-intro') as HTMLElement | null;
    if (intro) {
      const show = challenge.intro && !!live && live.kind === 'omen' && !next.reveal;
      // Whether the plates have arrived is part of the page: an Omen's page opened before them is set again with its plate.
      const key = show && live ? `${live.round}:${live.omens.join('+')}:${challenge.familiar}:${next.targetExact}:${ruleKey(challenge.rules)}:${platesArrived()}` : '';
      if (key !== introStamp) {
        const opening = show && !introStamp.startsWith(`${live.round}:`);
        introStamp = key;
        setHidden(intro, !show);
        intro.className = `omen-intro${show && live ? ` tier-${live.tier ?? 'final'}` : ''}${challenge.familiar ? ' familiar' : ''}`;
        intro.innerHTML = show && live ? omenIntroMarkup(live, formatPoints(next.targetExact || next.target), challenge.familiar, challenge.rules, next.degrees?.level) : '';
        if (show && ENGRAVED) fitOmenPage(intro);
        // The page is read from its title down. Its key is at the foot, and takes the focus without bringing it into view.
        if (opening) intro.scrollTop = 0;
        if (show) requestAnimationFrame(() => (intro.querySelector('[data-act="omen-begin"]') as HTMLElement | null)?.focus({ preventScroll: true }));
      }
    }
  }

  /**
   * In the engraved edition, an Omen's left page is set in smaller type when it is long, as a printer
   * fits copy to a page, until its key ends above the note at the foot of the leaf. Only on the sheet,
   * where the leaf is laid out in the plate's measure (src/engraved/omen-sheet.css); set again when the
   * window passes into or out of that measure.
   */
  let omenFitWatch = false;
  function fitOmenPage(intro: HTMLElement) {
    const sheet = window.matchMedia(SHEET);
    if (!omenFitWatch) {
      omenFitWatch = true;
      // The page of the Attempt being played: each one's table is drawn with its own.
      const again = () => {
        const page = root.querySelector<HTMLElement>('#omen-intro');
        if (page && !page.hidden) fitOmenPage(page);
      };
      sheet.addEventListener('change', again);
      // A page set before its type has come was fitted in another face.
      document.fonts.addEventListener('loadingdone', again);
    }
    const page = intro.querySelector('.eg-omen') as HTMLElement | null;
    const text = page?.querySelector('.omen-text') as HTMLElement | null;
    if (!page || !text) return;
    text.style.removeProperty('--fit');
    page.classList.remove('crowded');
    if (!sheet.matches) return;
    const box = page.getBoundingClientRect();
    const unit = box.height / 300;
    if (!unit) return;
    // The note at the foot of the leaf stands at 276 in the plate's units.
    const end = () => (text.getBoundingClientRect().bottom - page.getBoundingClientRect().top) / unit;
    for (let fit = 0.96; end() > 268 && fit > 0.6; fit -= 0.04) text.style.setProperty('--fit', fit.toFixed(2));
    // A page still too long at the smallest type gives up the note rather than printing its key over it.
    page.classList.toggle('crowded', end() > 268);
  }

  function showTip(host: HTMLElement, x: number, y: number, touch = false, inspect = false) {
    // Placing a stone creates a fresh pointer target right under the cursor.
    if (model?.animating && !host.closest('#overlay')) return;
    // The wide record dims the whole table. Its margins should not raise a tip
    // over the receipt until the player folds it to study the board.
    if (model?.record && !model.record.folded && ENGRAVED && window.matchMedia(SHEET).matches
        && host.closest('.instrument') && !host.closest('#measure-record')) return;
    if (model?.relicLines.links?.length) inspectLinks(host);
    tip.innerHTML = tipHtml(host, model);
    const stone = host.dataset.tip === 'stone' || host.dataset.tip === 'position';
    tip.classList.toggle('stone-tip', stone);
    const measure = host.dataset.tip === 'measure';
    tip.classList.toggle('measure-tip', measure);
    tip.classList.toggle('plain-point', host.matches('.face .seat') && tip.childElementCount === 2 && !touch && !inspect);
    tip.classList.toggle('many-cuts', stone && !!tip.querySelector('.cut-list > :nth-child(5)'));
    tip.classList.toggle('touch-tip', touch);
    // Fit point details beside the engraved board, leaving the grooves and
    // forecast clear. Measure the frame once, never on pointer movement.
    tipFrame = null;
    previewBottom = 0;
    tip.style.removeProperty('width');
    if (measure && ENGRAVED && window.matchMedia(SHEET).matches) {
      tipFrame = host.closest('.instrument')!.querySelector('.frame')!.getBoundingClientRect();
      tip.style.width = Math.min(270, tipFrame.left - 24) + 'px';
    } else if (ENGRAVED && !touch && host.matches('.face .seat, .face .piece') && window.matchMedia(SHEET).matches) {
      const frame = host.closest('.frame')!.getBoundingClientRect();
      if (frame.left >= 260) {
        tip.style.width = Math.min(326, frame.left - 28) + 'px';
        tipFrame = frame;
        const preview = root.querySelector('.score-preview:not([hidden])');
        if (preview) previewBottom = preview.getBoundingClientRect().bottom;
      }
    }
    tip.hidden = false;
    tipWindow = { width: innerWidth, height: innerHeight };
    tip.scrollTop = 0;
    tip.classList.remove('scrollable');
    if ((stone || measure) && tip.scrollHeight > tip.clientHeight) tip.classList.add('scrollable');
    // Measure once per new tip; following the pointer afterwards only moves it.
    tipW = tip.offsetWidth;
    tipH = tip.offsetHeight;
    const anchor = host.closest('#hand, .measure-disc') ?? (host.matches('.face .seat, .face .piece, .pick[data-tip="stone"], #relics .medal') ? host : null);
    tipPoint = anchor?.getBoundingClientRect() ?? null;
    placeTip(x, y);
  }

  function placeTip(x: number, y: number) {
    let left = x + 16;
    let top = y + 20;
    if (tipPoint && tip.classList.contains('measure-tip')) {
      // A fixed edge lets the eye stay on the figures while moving around the dial.
      left = (tipPoint.left + tipPoint.right - tipW) / 2;
      top = tipPoint.bottom + 10;
      // On the full sheet keep the playable points clear by using the left column.
      if (tipFrame) left = Math.min(left, tipFrame.left - tipW - 12);
      if (!tipFrame && tipPoint.right + tipW + 20 <= innerWidth) {
        left = tipPoint.right + 12;
        top = tipPoint.top;
      } else if (top + tipH + 8 > innerHeight && tipPoint.top >= tipH + 18) top = tipPoint.top - tipH - 10;
    } else if (tipPoint && tipFrame) {
      // Short inspections fit below a single line. A longer inscription or
      // two-line preview leaves the other margin free for the tip.
      const right = previewBottom > 0 && previewBottom + 8 + tipH > tipFrame.bottom;
      left = right ? tipFrame.right + 14 : tipFrame.left - tipW - 14;
      const center = (tipPoint.top + tipPoint.bottom - tipH) / 2;
      const start = previewBottom && !right ? previewBottom + 8 : tipFrame.top;
      top = Math.max(start, Math.min(center, tipFrame.bottom - tipH));
    } else if (tipPoint) {
      // Leave the whole hand visible. A long inscription list can sit beside
      // the tray on desktop and above it on a narrow screen.
      const a = tipPoint;
      if (a.bottom + tipH + 16 <= innerHeight) top = a.bottom + 8;
      else if (a.top >= tipH + 16) top = a.top - tipH - 8;
      else if (a.left >= tipW + 16 || a.right + tipW + 16 <= innerWidth) {
        left = a.left >= tipW + 16 ? a.left - tipW - 8 : a.right + 8;
        top = (a.top + a.bottom - tipH) / 2;
      } else top = a.top > innerHeight - a.bottom ? a.top - tipH - 8 : a.bottom + 8;
    }
    left = Math.max(8, Math.min(left, innerWidth - tipW - 8));
    top = Math.max(8, Math.min(top, innerHeight - tipH - 8));
    // The forecast is read with the tip, so the tip gives way: under the slip, or else over it, or else to its side.
    const s = tipPoint && !tipFrame ? slipBox : null;
    if (s && left < s.right + 8 && left + tipW > s.left - 8 && top < s.bottom + 8 && top + tipH > s.top - 8) {
      if (s.bottom + tipH + 16 <= innerHeight) top = s.bottom + 8;
      else if (s.top >= tipH + 16) top = s.top - tipH - 8;
      else if (s.right + tipW + 16 <= innerWidth) left = s.right + 8;
      else if (s.left >= tipW + 16) left = s.left - tipW - 8;
    }
    // The slip hangs askew (`rotate`). Set in `transform`, the distance would be turned with it: up to 20px off by the far corner.
    tip.style.translate = `${left}px ${top}px`;
  }

  /* ───────────── Delivery, cascades and the apparatus answering ───────────── */

  /**
   * Classes the board's lines carry for a moment: the connections through a point catching the light as
   * a stone settles there, a line brought within one stone of a mill, a link of the crescendo travelling
   * along its groove. Kept apart from the preview and the glow, so a paint never loses them early.
   */
  const lineMarks = new Map<number, { cls: string; until: number }>();
  let lineMarkTimer = 0;

  function markLines(ids: readonly number[], cls: string, ms: number) {
    if (!ids.length) return;
    const until = performance.now() + ms;
    for (const id of ids) if (id >= 0 && id < millEls.length) lineMarks.set(id, { cls, until });
    if (model) updateLines(model);
    // The soonest mark on the lines decides when to look again, not the one just laid.
    window.clearTimeout(lineMarkTimer);
    const wait = lineMarkWait(lineMarks.values(), performance.now());
    if (wait != null) lineMarkTimer = window.setTimeout(expireLineMarks, wait);
  }

  function expireLineMarks() {
    const now = performance.now();
    for (const [id, mark] of lineMarks) if (mark.until <= now) lineMarks.delete(id);
    if (model) updateLines(model);
    const wait = lineMarkWait(lineMarks.values(), now);
    if (wait != null) lineMarkTimer = window.setTimeout(expireLineMarks, wait);
  }

  function touchLines(ids: number[]) {
    markLines(ids, 'touched', 420);
  }

  function forming(ids: number[]) {
    markLines(ids, 'forming', 1300);
  }

  function learned(card: LearnedCard) {
    const den = root.querySelector('.den') as HTMLElement | null;
    if (!den) return;
    den.querySelector('.learned')?.remove();
    const el = document.createElement('div');
    el.className = `learned ${card.kind}`;
    el.setAttribute('role', 'status');
    const seal = card.kind === 'breakthrough' && card.tier ? `<span class="learned-seal">${breakthroughSeal(card.tier, true, card.tier * 11)}</span>` : '';
    el.innerHTML = `${seal}<p class="learned-name">${card.name}</p><p class="learned-head">${card.head}</p>`
      + `<p class="learned-change"><s>${card.from}</s><span class="arrow">→</span><b>${card.to}</b></p><p class="learned-note">${card.note}</p>`;
    den.appendChild(el);
    window.setTimeout(() => el.remove(), card.kind === 'breakthrough' ? 2900 : 2200);
  }

  function figure(kind: FormationId, lines: number[], from: number[] = []) {
    const life = kind === 'perfect-ring' ? 1500 : kind === 'reflection' || kind === 'spectrum' ? 1300 : 1000;
    markLines(from, `fig-${kind}-from`, life);
    markLines(lines, `fig-${kind}`, life);
  }

  /*
   * Motes: the points leave the board and are carried to the counter. Each is one small layer that lives
   * for half a second; never more than a dozen at once, so a long action cannot fill the screen with them.
   */
  let moteHost: HTMLElement | null = null;
  function moteLayer(): HTMLElement {
    if (!moteHost || !moteHost.isConnected) {
      moteHost = document.createElement('div');
      moteHost.className = 'motes';
      moteHost.setAttribute('aria-hidden', 'true');
      root.appendChild(moteHost);
    }
    return moteHost;
  }

  function facePoint(x: number, y: number): { x: number; y: number } | null {
    const face = (root.querySelector('.track > .table .face') ?? root.querySelector('.face')) as HTMLElement | null;
    if (!face) return null;
    const r = face.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left + (x / 100) * r.width, y: r.top + (y / 100) * r.height };
  }

  function fly(from: { x: number; y: number }, to: { x: number; y: number }, level: number, ms: number, kind: string) {
    const layer = moteLayer();
    while (layer.childElementCount > 11) layer.firstElementChild?.remove();
    const el = document.createElement('i');
    el.className = `mote ${kind} m${Math.min(6, Math.max(2, Math.round(level)))}`;
    el.style.left = `${from.x.toFixed(1)}px`;
    el.style.top = `${from.y.toFixed(1)}px`;
    layer.appendChild(el);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lift = -Math.min(90, Math.hypot(dx, dy) * 0.2);
    const anim = el.animate([
      { transform: 'translate(0px, 0px) scale(0.5)', opacity: 0 },
      { transform: `translate(${(dx * 0.42).toFixed(1)}px, ${(dy * 0.42 + lift).toFixed(1)}px) scale(1)`, opacity: 1, offset: 0.42 },
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(0.75)`, opacity: 0.85 },
    ], { duration: ms, easing: 'cubic-bezier(0.4, 0, 0.65, 1)' });
    const done = () => el.remove();
    anim.onfinish = done;
    anim.oncancel = done;
  }

  function deliver(x: number, y: number, level: number): number {
    if (prefersStill()) return 0;
    const from = facePoint(x, y);
    const score = root.querySelector('#score') as HTMLElement | null;
    if (!from || !score) return 0;
    const r = score.getBoundingClientRect();
    if (!r.width) return 0;
    const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const ms = Math.round(Math.min(480, 220 + Math.hypot(to.x - from.x, to.y - from.y) * 0.22));
    fly(from, to, level, ms, 'points');
    // A large gain arrives as a short stream rather than one bead.
    if (level >= 4) window.setTimeout(() => fly(from, to, level - 1, ms, 'points trail'), 50);
    if (level >= 5) window.setTimeout(() => fly(from, to, level - 2, ms, 'points trail'), 100);
    return ms;
  }

  function receive(level: number) {
    const odometer = root.querySelector('.pediment .odometer') as HTMLElement | null;
    if (!odometer) return;
    odometer.dataset.weight = String(Math.min(6, Math.max(2, Math.round(level))));
    restart(odometer, 'receive');
  }

  function tally(x: number, y: number, value: string, tone: string): Tally {
    const layer = root.querySelector('.floats') as HTMLElement | null;
    const el = document.createElement('span');
    el.className = `float cascade ${tone}`;
    el.textContent = value;
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    layer?.appendChild(el);
    const still = prefersStill();
    let frame = 0;
    // A cascade that is never released (an Attempt left mid-action) still goes in time.
    const failsafe = window.setTimeout(() => el.remove(), 9000);
    return {
      roll(from: bigint, to: bigint, ms: number) {
        cancelAnimationFrame(frame);
        if (still || ms <= 0 || from === to) {
          el.textContent = formatPoints(to.toString());
          restart(el, 'struck');
          return Promise.resolve();
        }
        const start = performance.now();
        const span = to - from;
        return new Promise<void>((resolve) => {
          const step = (now: number) => {
            const t = Math.min(1, (now - start) / ms);
            const eased = 1 - (1 - t) ** 3;
            if (t < 1 && el.isConnected) {
              el.textContent = formatPoints((from + (span * BigInt(Math.round(eased * 1000))) / 1000n).toString());
              frame = requestAnimationFrame(step);
            } else {
              el.textContent = formatPoints(to.toString());
              restart(el, 'struck');
              resolve();
            }
          };
          frame = requestAnimationFrame(step);
        });
      },
      stamp(text: string, index: number, size: number, life = 1400) {
        if (!layer) return;
        const mark = document.createElement('span');
        mark.className = `float mult stamped s${Math.min(4, Math.max(1, size))}`;
        mark.textContent = text;
        // Factors gather above the figure, alternating sides, so a long line of them stays legible.
        const side = index % 2 === 0 ? -1 : 1;
        mark.style.left = `${Math.max(8, Math.min(92, x + side * (6 + Math.min(3, size) * 1.5)))}%`;
        mark.style.top = `${Math.max(6, y - 8 - Math.floor(index / 2) * 5)}%`;
        mark.style.setProperty('--life', `${life}ms`);
        layer.appendChild(mark);
        window.setTimeout(() => mark.remove(), life);
      },
      release(next: string, life = 900) {
        cancelAnimationFrame(frame);
        window.clearTimeout(failsafe);
        el.className = `float cascade released ${next}`;
        el.style.setProperty('--life', `${life}ms`);
        window.setTimeout(() => el.remove(), life);
      },
    };
  }

  function tether(relic: RelicId, x: number, y: number) {
    if (prefersStill() || (ENGRAVED && root.querySelector('.score-live'))) return;
    const medal = root.querySelector(`.track > .table .medal[data-relic="${relic}"]`) as HTMLElement | null;
    const to = facePoint(x, y);
    if (!medal || !to) return;
    const r = medal.getBoundingClientRect();
    if (!r.width) return;
    fly({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, to, 4, 300, 'relic');
  }

  let pinHost: HTMLElement | null = null;
  /**
   * Just above the medallion, over the rack, and above any tag already pinned there so none covers
   * another; at the board's foot, stacked the same way, when the medallion is out of sight: scrolled
   * away in the rack, or below the window where a narrow table stacks the rack under the board.
   */
  function pin(relic: RelicId, text: string, life = 1800) {
    const medal = root.querySelector(`.track > .table .medal[data-relic="${relic}"]`) as HTMLElement | null;
    const m = medal?.getBoundingClientRect();
    const rack = medal?.closest('.medals')?.getBoundingClientRect();
    const seen = m && m.width && rack && m.top >= rack.top - 1 && m.bottom <= rack.bottom + 1 && m.bottom > 0 && m.top < window.innerHeight ? m : null;
    const face = seen ? null : root.querySelector('.floats')?.getBoundingClientRect();
    const foot = face?.width ? face : null;
    // With no board to stand at either, by the medallion after all, brought inside the window.
    const by = seen ?? (!foot && m?.width ? m : null);
    if (!by && !foot) return;
    if (!pinHost || !pinHost.isConnected) {
      pinHost = document.createElement('div');
      pinHost.className = 'pins';
      root.appendChild(pinHost);
    }
    const el = document.createElement('span');
    el.className = 'float growth';
    el.textContent = text;
    el.style.setProperty('--life', `${life}ms`);
    pinHost.appendChild(el);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    // Kept inside the window, so a medallion at its edge never clips its own tag.
    const inside = (value: number, half: number, size: number) => Math.min(Math.max(value, half + 2), size - half - 2);
    const x = inside(by ? by.left + by.width / 2 : foot!.left + foot!.width / 2, w / 2, window.innerWidth);
    let y = inside(by ? by.top - h / 2 - 2 : foot!.top + foot!.height * 0.99, h / 2, window.innerHeight);
    for (const other of pinHost.querySelectorAll<HTMLElement>('.float')) {
      if (other === el) continue;
      const ox = parseFloat(other.style.left);
      const oy = parseFloat(other.style.top);
      const gap = (h + other.offsetHeight) / 2;
      if (Math.abs(ox - x) < (w + other.offsetWidth) / 2 && Math.abs(oy - y) < gap) y = oy - gap - 4;
    }
    el.style.left = `${x.toFixed(1)}px`;
    el.style.top = `${Math.max(h / 2 + 2, y).toFixed(1)}px`;
    window.setTimeout(() => el.remove(), life);
  }

  function crossTarget(kind: 'narrow' | 'clear' | 'overwhelming') {
    const gauge = root.querySelector('.pediment .tally') as HTMLElement | null;
    if (gauge) {
      gauge.dataset.crossed = kind;
      restart(gauge, 'crossing');
    }
    if (prefersStill()) return;
    if (kind !== 'narrow') notes(kind === 'overwhelming' ? 'run' : 'beamed', kind === 'overwhelming' ? 6 : 3);
    if (kind === 'overwhelming') spin(1);
  }

  let culminateTimer = 0;
  function culminate(level: number) {
    const table = root.querySelector('.track > .table') as HTMLElement | null;
    if (!table) return;
    table.dataset.culminate = String(level >= 6 ? 6 : 5);
    restart(table, 'culminating');
    window.clearTimeout(culminateTimer);
    culminateTimer = window.setTimeout(() => {
      table.classList.remove('culminating');
      delete table.dataset.culminate;
    }, level >= 6 ? 2300 : 1500);
    if (prefersStill()) return;
    // Every standing line rings with it, and the rings reach the edge of the frame.
    const standing = model ? standingMills(model, geometry) : [];
    for (const id of standing.slice(0, 10)) vibrate(id, 10, 0.55, true);
    if (standing.length) ripples(standing.slice(0, 8), (level >= 6 ? 5 : 4) as Grade, level >= 6);
    if (level >= 6) jolt(0.5, true);
  }

  function hold(held: number, line: string) {
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (!bridge || held < 2) return;
    bridge.hidden = false;
    bridge.classList.remove('punch', 'slack', 'resolved');
    bridge.classList.add('held');
    // The engraved caption already includes the count.
    (bridge.querySelector('#held') as HTMLElement).textContent = ENGRAVED ? 'Score next to continue' : line;
  }

  function resolveChain(chain: number) {
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (!bridge || chain < 3) return;
    restart(bridge, 'resolved');
  }

  /**
   * The Smaragdine Tablet. The stones are drawn on their new points at once; the layer that holds them
   * starts turned half a circle, so it shows them where they stood, lifts, turns back, and settles.
   * The turn is exact: each point's opposite is the point half a circle round the center.
   */
  function invert(ms: number): { done: Promise<void>; finish(): void } {
    inverting = true;
    let turn: Animation | null = null;
    const ghosts: Animation[] = [];
    let cut = false;
    const done = new Promise<void>((settled) => {
      requestAnimationFrame(() => {
        inverting = false;
        const layer = root.querySelector('.pieces') as HTMLElement | null;
        if (!layer || cut || ms <= 0 || prefersStill()) {
          settled();
          return;
        }
        layer.style.transformOrigin = '50% 50%';
        turn = layer.animate([
          { rotate: '180deg', scale: '1', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' },
          { rotate: '170deg', scale: '1.07', filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.35))', offset: 0.18 },
          { rotate: '10deg', scale: '1.07', filter: 'drop-shadow(0 6px 6px rgba(0,0,0,0.35))', offset: 0.82 },
          { rotate: '0deg', scale: '1', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' },
        ], { duration: ms, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' });
        // A Phantom's ghost does not turn: it is already on its own point, so it keeps out of sight
        // while the layer turns and shows again as the stones settle.
        layer.querySelectorAll<HTMLElement>('.piece.spectral').forEach((ghost) => {
          ghosts.push(ghost.animate([{ opacity: 0 }, { opacity: 0, offset: 0.82 }, { opacity: getComputedStyle(ghost).opacity }], { duration: ms }));
        });
        turn.finished.then(() => settled(), () => settled());
      });
    });
    // Hurried, or the Attempt left: the stones are set down where they belong, mid-turn or before it begins.
    const finish = () => {
      cut = true;
      turn?.finish();
      for (const ghost of ghosts) ghost.finish();
    };
    return { done, finish };
  }

  /** One frame of the score rolling up: only the figures and the needle move. */
  function roll(shown: string) {
    if (!model) return;
    model = { ...model, shownScore: shown, scorePulse: false };
    const score = root.querySelector('#score') as HTMLElement | null;
    if (!score) return;
    const text = formatPoints(shown);
    setScoreFigure(score, text);
    const title = fullPoints(shown);
    if (score.title !== title) score.title = title;
    const ratio = needleRatio(shown, model.targetExact || model.target);
    const needle = root.querySelector('.tally-dial .needle') as SVGGElement | null;
    if (needle && !spinning) needle.style.transform = `rotate(${tallyAngle(ratio).toFixed(1)}deg)`;
    root.querySelector('.tally')?.classList.toggle('met', ratio >= 1);
  }

  return {
    revealAll: () => revealAll?.() ?? false,
    ledgerPage(entries, first, brisk) {
      const layer = root.querySelector('.face .floats');
      return layer ? openLedger(layer, entries, first, prefersStill(), brisk) : null;
    },
    millSeal(beat, level, motion, index = 1, count = 1) {
      const stage = beat.kind === 'mill' && window.matchMedia(SHEET).matches
        ? scoreStage(root.querySelector('.instrument')!, beat, index, count) : null;
      const positions = beat.kind === 'mill' && motion ? new Set(beat.touches.map(touch => touch.position)) : null;
      const points = positions ? geometry.points.filter(p => positions.has(p.id)) : [];
      return millSeal(root.querySelector('.face .floats')!, beat, prefersStill() ? 0 : motion, stage, level, points);
    },
    cancelDrag, paint, focusStand, passCovered, readOn, roll, glowIncome, floatAt, fade, notes, jolt, spin, popRivet, flareBag, snatch, say, gaze, engraveCut, crescendo, slack,
    hold, resolveChain, deliver, receive, tally, tether, pin, crossTarget, culminate, touchLines, forming, invert, figure, learned,
  };
}

function prefersStill(): boolean {
  return motionStill();
}

/**
 * The figure the score shows: the counter's own while an action plays out, and still while it takes in
 * the last points after control has returned (a paint then must not run ahead of it, or the figure would
 * jump up and roll again); the exact score once it rests.
 */
export function liveFigure(model: Pick<Model, 'animating' | 'counting' | 'shownScore' | 'scoreExact'>): string {
  return model.animating || model.counting ? model.shownScore : (model.scoreExact || model.shownScore);
}

function restart(el: Element, className: string) {
  el.classList.remove(className);
  // Working out the page's style without the class is enough to end its animation, so the next one
  // starts afresh. Asking for the element's animations works it out in every browser, even when the
  // class moves only what is inside the element; the page is not laid out for it: the frame lays it out
  // once for every restart.
  if (typeof el.getAnimations === 'function') void el.getAnimations();
  else void (el as HTMLElement).offsetWidth;
  el.classList.add(className);
}

/**
 * How long until the soonest of the lines' passing marks runs out, with a moment's grace; null when
 * none is left. A mark already out of time is looked at again at once.
 */
export function lineMarkWait(marks: Iterable<{ until: number }>, now: number): number | null {
  let soonest = Infinity;
  for (const mark of marks) soonest = Math.min(soonest, mark.until);
  return soonest < Infinity ? Math.max(0, soonest - now) + 20 : null;
}

/**
 * How far the relic tray rises (from its top and bottom as it hangs, the window's floor and the foot of
 * the board's lowest point): by as much as it would leave the window, but never over a point, where it
 * would take the clicks meant for the board. When that is not enough, `room` is the height it has left
 * beneath the points, to scroll in.
 */
export function trayFit(top: number, bottom: number, floor: number, foot: number): { lift: number; room: number | null } {
  const overflow = bottom - floor;
  if (overflow <= 0) return { lift: 0, room: null };
  const lift = Math.ceil(Math.max(0, Math.min(overflow, top - foot)));
  return { lift, room: overflow - lift > 2 ? Math.floor(floor - (top - lift)) : null };
}

/**
 * How long a crescendo callout stays: as long as its stamp (`hit-in` in style.css) runs, so it fades out
 * before it goes. A milestone's stamp is held longer, and so is every stamp of the loudest grade.
 */
export function calloutLife(grade: Grade, milestone: boolean): number {
  return milestone || grade >= 5 ? 1700 : 1150;
}

/**
 * What a medallion on the rack is called. The starting relic says so whatever progress it reads out:
 * on a short window the rack's label for it folds away, and this is then the rack's only word for it.
 */
export function medalLabel(id: RelicId, starting: boolean, note?: string, count = 1): string {
  return `${starting ? 'Starting relic, ' : ''}${stackName(RELIC_DEFS[id].name, count)}, ${RELIC_DEFS[id].rarity}${note ? `. ${note}` : ''}`;
}

/**
 * The key just pressed on a settings page, found again once the page is drawn afresh. The three tempos
 * share one act, and so do the rooms: of those, the one pressed is the one now chosen.
 */
export function pressedSelector(act: string, model: Pick<Model, 'tempo' | 'workshop'>): string {
  return act === 'set-tempo' ? `[data-tempo="${model.tempo}"]` : act === 'set-workshop' ? `[data-workshop="${model.workshop}"]` : `[data-act="${act}"]`;
}

/**
 * One peg of the pegboard. A peg is pulled once, when its action is spent, and stays out; a peg
 * that is not spent (a new Measure, the Workshop, an action given back) is back in its hole, so its
 * pull is dropped with it: the pull holds the pin out of sight for as long as it stays.
 */
export function settlePeg(node: Element, spent: boolean, last: boolean) {
  if (!spent) node.classList.remove('pull');
  else if (!node.classList.contains('spent')) restart(node, 'pull');
  node.classList.toggle('spent', spent);
  node.classList.toggle('last', last);
}

/**
 * A long press that has shown its tip has had its say: the click its release brings is not an
 * order, so reading the Discard key's forecast never discards and reading a point never plays to it.
 * The next press or key clears the mark, so a browser that ate that click itself leaves no dead tap
 * behind. Returns what marks a press as told.
 */
export function swallowToldPress(root: EventTarget): () => void {
  let told = false;
  root.addEventListener('pointerdown', (event) => {
    if ((event as PointerEvent).isPrimary) told = false;
  }, true);
  root.addEventListener('keydown', () => {
    told = false;
  }, true);
  root.addEventListener('click', (event) => {
    // A click a key makes (`.click()`) ends no press, so its detail is 0. It is the player's next choice.
    if (!told || (event as MouseEvent).detail === 0) return;
    told = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  // Nor does the hold raise the browser's own menu over the tip.
  root.addEventListener('contextmenu', (event) => {
    if (told) event.preventDefault();
  });
  return () => {
    told = true;
  };
}

/**
 * Where his hand gets to when he reaches from `from` for the purse at `to`: the purse, or, when it lies
 * further off than `most`, that far toward it and no further.
 */
export function reachToward(from: { x: number; y: number }, to: { x: number; y: number }, most: number): { x: number; y: number } {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  if (far <= most) return to;
  return { x: from.x + ((to.x - from.x) * most) / far, y: from.y + ((to.y - from.y) * most) / far };
}

function readNumber(selector: string): number {
  const value = Number((document.querySelector(selector) as HTMLInputElement | null)?.value ?? '');
  return Number.isFinite(value) ? value : 0;
}

/** Read only the visible challenge and the revealed sockets. No forecasting the hidden draw. */
function measureTip(round: number, model: Model): string {
  const { measure, sockets, pale, rules } = model.challenge;
  const socket = sockets.find(entry => entry.round === round);
  const title = `Measure ${roman(round)}`;
  const current = round === model.round;
  const kept = round <= model.roundsKept || (current && !!model.record);
  const record = current ? model.record?.measure : null;
  const start = openingTarget(round, model.degrees?.level);
  const target = current ? record?.target ?? model.targetExact
    : socket?.omens?.length ? figureOpening({ omens: socket.omens }, start) : start;
  const score = current ? formatPoints(record?.score ?? model.scoreExact) : '';
  const left = record?.actionsLeft ?? model.actions;
  const figures = current
    ? `${score} of ${formatPoints(target)} · ${left} action${left === 1 ? '' : 's'} left`
    : `Opening target ${formatPoints(target)}`;
  const info = `<p class="measure-figures">${figures}</p>`;
  if (socket) return socketTip(socket, pale, rules) + info;
  const status = kept ? 'complete' : current ? 'in play' : round === model.round + 1 ? 'next' : 'ahead';
  const note = current && measure ? `<p>${measureHeading(measure)}</p>` : '';
  return `<b>${title} · ${status}</b>${note}${info}`;
}

export function tipHtml(host: HTMLElement, model: Model | null): string {
  const measure = model?.challenge.measure ?? null;
  if (host.dataset.tip === 'measure' && model) return measureTip(Number(host.dataset.round), model);
  if (host.dataset.tip === 'omen' && model) {
    const round = Number(host.dataset.round);
    const socket = model.challenge.sockets.find((entry) => entry.round === round)
      ?? (model.challenge.later?.round === round ? { round, tier: model.challenge.later.tier, omens: model.challenge.later.omens, kept: false, now: false } : null);
    return socket ? socketTip(socket, model.challenge.pale, model.challenge.rules) : '';
  }
  if (host.dataset.tip === 'challenge' && measure) return plateTip(measure, model?.challenge.rules ?? null);
  if (host.dataset.tip === 'instrument' && model) {
    const def = INSTRUMENT_DEFS[model.instrumentId];
    const note = instrumentNote(measure);
    return `<b>${def.name}</b><div class="meta">your device · for the whole Attempt</div><p>${def.ability}</p><p class="meta">${instrumentStatus(model)}</p>${note ? `<p class="omen-note">${note}</p>` : ''}${flavor(INSTRUMENT_FLAVOR[model.instrumentId])}`;
  }
  if (host.dataset.tip === 'relic') {
    const id = host.dataset.relic as RelicId;
    const relic = RELIC_DEFS[id];
    // Only the relics on the rack sleep; the ones on the counter are just for sale.
    const held = !!host.closest('#relics');
    const note = held && model ? relicsQuiet(model) : null;
    const spent = held && model?.relicsSpent?.includes(id);
    const lent = held && !!model?.loan && !model.loan.back.includes(id);
    const state = held
      ? lent ? ' · <span class="quiet-state">out on loan</span>' : note ? ' · <span class="quiet-state">inactive this Measure</span>' : spent ? ' · trigger spent' : ' · in effect'
      : '';
    const progress = held && !note ? model?.relicMarks[id]?.note : null;
    return `<b>${stackName(relic.fullName ?? relic.name, held && model ? copies(model.relics, id) : Number(host.dataset.copies ?? 1))}</b><div class="meta"><span class="rarity ${relic.rarity}">${relic.rarity}</span> ${held && model?.startingRelic === id ? 'starting relic' : 'relic'}${state}</div><p>${held && model && !note ? relicRule(id, model) : relic.effect}</p>${progress ? `<p class="meta relic-progress">${progress}</p>` : ''}${note ? `<p class="omen-note">${note}</p>` : ''}${flavor(RELIC_FLAVOR[id])}`;
  }
  if (host.dataset.tip === 'treasure') {
    const { relic, power } = DEPTHS[host.dataset.depth as DepthId];
    return `<b>${relic}</b><div class="meta"><span class="rarity">exclusive</span> relic</div><p>${power}</p>`;
  }
  if (host.dataset.tip === 'position' && model) {
    return positionTip(model, Number(host.dataset.pos));
  }
  if (host.dataset.tip === 'formation' && model) return formationTip(model, host.dataset.formation as FormationId);
  if (host.dataset.tip === 'discard') {
    const slip = model?.discardSlip;
    return slip ? `<b>If you discard it</b>${slip.lines.map((line) => `<p class="slip-line slip-${line.tone}">${line.text}</p>`).join('')}` : '';
  }
  const type = host.dataset.type as StoneType;
  const extras = (host.dataset.extra ?? '').split(',').filter(Boolean) as StoneType[];
  const stone = { type, enhancements: extras, intrinsic: (host.dataset.intrinsic || 'stone') as IntrinsicId,
    chimera: !!host.dataset.chimera, cracks: Number(host.dataset.cracks ?? 0) };
  const color = host.dataset.color as Color;
  if (extras.length && host.closest('.record-stone')) {
    return `<b>Most valuable stone</b><div class="meta">${colorName(color)} · base ${Number(host.dataset.base)}</div><p>${stoneLabel(stone)}</p>`;
  }
  // Stones in the hand or the bag answer to the Measure in play as well.
  const live = host.closest('.den, .overlay.tray-mode .ware') ? null : measure;
  return stoneBlock(stone, color, Number(host.dataset.base), host.dataset.wild as WildSource, !!model && hammerReady(model), !!model && natureRelicReady(model, 'green-lion')) + stoneNotes(stone, live) + chargeNote(Number(host.dataset.charges ?? 0));
}

/**
 * A stone whose nature or inscriptions an Omen has silenced keeps every mark; they only go grey
 * and still, the way a lamp looks when it is not lit. Inspection says why.
 */
function markSilence(node: HTMLElement, stone: Pick<Stone, 'type' | 'enhancements' | 'intrinsic'>, measure: Model['challenge']['measure']) {
  const live = measure?.kind === 'omen' && !hasEnhancement(stone, 'hematite') ? measure : null;
  node.classList.toggle('nature-quiet', !!natureNote(live, intrinsicOf(stone)));
  node.classList.toggle('cuts-quiet', enhancementsOf(stone).length > 0 && !!inscriptionNote(live));
}

/** What an Omen is silencing in this stone, if anything. */
function stoneNotes(stone: Pick<Stone, 'type' | 'enhancements' | 'intrinsic'>, measure: Model['challenge']['measure']): string {
  if (!measure || measure.kind !== 'omen') return '';
  if (hasEnhancement(stone, 'hematite')) return '';
  const notes = [natureNote(measure, intrinsicOf(stone)), enhancementsOf(stone).length ? inscriptionNote(measure) : null].filter(Boolean);
  return notes.map((note) => `<p class="omen-note">${note}</p>`).join('');
}

function stoneAbility(innate: IntrinsicId, color: Color, lion = false): string {
  const ability = lion && innate === 'malachite'
    ? INTRINSIC_DEFS.malachite.ability.replace('permanently double', 'permanently triple')
    : INTRINSIC_DEFS[innate].ability;
  if (color !== 'prismatic') return ability;
  const wild = 'Counts as any color.';
  return innate === 'stone' ? wild : `${wild} ${ability}`;
}

const WILD_LABEL = {
  prism: 'Wild from the Prism',
  temporary: 'Temporarily wild',
  natural: 'Naturally wild',
  point: 'Wild on this point',
  tourmaline: 'Wild from Tourmaline',
};
type WildSource = keyof typeof WILD_LABEL | '';

// Read the same exemptions as scoring, including Sanctuary and Dormancy.
export function wildSource(model: Model, stone: Stone, pos?: number, rules = suppressionFor(model.challenge?.measure)): WildSource {
  const marks = pos == null || rules.engravings ? undefined : model.engravings?.[pos];
  const dormant = pos != null && !!model.challenge?.measure?.dormant.includes(pos);
  const granted = model.wilds ?? [];
  if (!wildAtPoint(stone, marks, granted, !rules.inscriptions, dormant)) return '';
  if (granted.includes(stone.id) && model.instrumentId === 'prism' && rules.instrument !== 'closed' && model.instrument.wilds.includes(stone.id)) return 'prism';
  if (stone.color === 'prismatic') return 'natural';
  if (granted.includes(stone.id)) return 'temporary';
  if (hasEnhancement(stone, 'prism') && (!rules.inscriptions || hasEnhancement(stone, 'hematite') || marks?.includes('sanctuary'))) return 'tourmaline';
  return 'point';
}

function stoneBlock(stone: Pick<Stone, 'type' | 'enhancements' | 'intrinsic' | 'chimera' | 'cracks'>, color: Color, base: number, wild: WildSource = '', hammer = false, lion = false): string {
  const innate = intrinsicOf(stone);
  const def = INTRINSIC_DEFS[innate];
  const cuts = enhancementsOf(stone);
  const grant = wild === 'prism'
    ? '<p class="wild-note"><b>Wild from the Prism</b> Counts as any color in a mill until played, discarded or the Measure ends.</p>'
    : wild && wild !== 'natural' ? `<p class="wild-note"><b>${WILD_LABEL[wild]}</b> Counts as any color in a mill.</p>` : '';
  const inscriptions = cuts.length
    ? `<p class="meta">${cuts.length} ${cuts.length === 1 ? 'inscription' : 'inscriptions'}</p><div class="cut-list">${[...new Set(cuts)].map(id => {
        const count = copies(cuts, id);
        return `<p><b>${stackName(STONE_DEFS[id].name, count)}.</b> ${cutRule(id, count)}</p>`;
      }).join('')}</div>`
    : '';
  const ability = grant && innate === 'stone' ? 'Scores its base value.' : stoneAbility(innate, color, lion);
  const mystery = stone.chimera ? `<p>This Chimera is ${/^[AEIOU]/.test(def.name) ? 'an' : 'a'} ${def.name} until the Measure ends.</p>`
    : hammer && innate === 'geode' ? `<p>${RELIC_DEFS['the-assayers-hammer'].name} opens it the next time it scores, for +${GEODE.hammered.growth} base value.</p>`
    : stone.cracks ? `<p>It has scored ${stone.cracks} of ${GEODE.cracks} times.</p>` : '';
  return `<b>${natureName(stone)}</b><div class="meta">${colorSwatch(color)} · <span class="rarity ${def.rarity}">${def.rarity}</span> · base ${base}</div>${grant}<p>${ability}</p>${mystery}${inscriptions}${flavor(NATURE_FLAVOR[innate])}`;
}

/** A line of lore, set apart below the rules in its own voice. It never states a rule. */
function flavor(text: string | undefined): string {
  return text ? `<p class="flavor">${text}</p>` : '';
}

// Print the word in three inks, keeping one continuous text label.
function colorSwatch(color: Color, capitalized = false, count?: number): string {
  const name = colorName(color);
  const label = capitalized ? name[0].toUpperCase() + name.slice(1) : name;
  const ink = color === 'prismatic'
    ? `<span class="red">${label.slice(0, 3)}</span><span class="blue">${label.slice(3, 6)}</span><span class="green">${label.slice(6)}</span>`
    : label;
  const tally = count != null && color === 'prismatic'
    ? `<span class="prism-count"><span class="red">${count}</span><span class="blue" aria-hidden="true" data-count="${count}"></span><span class="green" aria-hidden="true" data-count="${count}"></span></span>`
    : count;
  return `<i class="swatch ${color}">${tally == null ? '' : tally + ' '}${ink}</i>`;
}

function colorName(color: Color): string {
  return color === 'red' ? 'red' : color === 'blue' ? 'blue' : color === 'green' ? 'green' : 'prismatic';
}

/**
 * The line over an Auspice's rule in a point's tip. While The Second Sun answers, one that has acted
 * once is not yet used up: it may act again, as the scorer and The Tallow Candle read it.
 */
export function auspiceStanding(auspice: Auspice, secondSun: boolean): string {
  if (!auspice.spent) return 'Auspice, this Measure';
  return awake([auspice], secondSun).length ? 'Auspice, may act once more this Measure' : 'Auspice, used up this Measure';
}

type TargetModel = Pick<Model, 'phase' | 'animating' | 'board' | 'selectedHand' | 'selectedPos' | 'legal' | 'blocked'>
  & { challenge: Pick<ChallengeModel, 'closed'> };

/** Use the same answer for the foreground sign, tooltip and accessible button.
 * Occupied targets include swaps and relic choices. Leave distant points quiet during a move. */
export function pointFeedback(model: TargetModel, pos: number): { cue: 'yes' | 'no' | ''; status: string } {
  const idle = { cue: '', status: '' } as const;
  if (model.phase !== 'playing' || model.animating) return idle;
  const occupied = !!model.board[pos];
  if (model.legal.includes(pos)) {
    const status = occupied ? 'Legal target' : model.selectedHand != null ? 'Place here'
      : model.selectedPos != null ? 'Move here' : 'Legal target';
    return { cue: 'yes', status };
  }
  const block = model.blocked.find(entry => entry.pos === pos);
  if (block) return { cue: 'no', status: block.text };
  if (model.challenge.closed.includes(pos)) return { cue: occupied ? '' : 'no', status: 'Closed' };
  if (model.selectedHand == null && model.selectedPos == null && !model.legal.length) return idle;
  if (occupied) return { cue: '', status: pos === model.selectedPos ? 'Selected' : 'Occupied' };
  return { cue: model.selectedHand != null ? 'no' : '', status: 'Unavailable' };
}

export function positionTip(model: Model, pos: number): string {
  const stone = model.board[pos];
  const marks = model.engravings[pos] ?? [];
  const measure = model.challenge.measure;
  const closed = model.challenge.closed.includes(pos);
  const { status } = pointFeedback(model, pos);
  const protectedHere = marks.includes('sanctuary') && !suppressionFor(measure).engravings && !measure?.dormant.includes(pos);
  const silence = stone && !protectedHere ? stoneNotes(stone, measure) : '';
  const head = stone?.chalk
    ? '<b>Chalk</b><p>This wild stone vanishes after scoring.</p>'
    : stone?.id === 'depth-shadow'
    ? `<b>${DEPTHS.mirror.relic}’s copy</b><div class="meta">${colorName(stone.color)} · base ${stone.baseValue}</div><p>Stays for the whole Measure.</p>`
    : stone?.spectral
    ? `<b>Phantom’s ghost</b><div class="meta">${colorName(stone.color)} · base ${stone.baseValue}</div><div>${stoneTitle(stone)}</div>${silence}<p>Fades after ${(stone.ghostActions ?? 1) === 1 ? 'your next action' : `another ${stone.ghostActions} actions`}.</p>`
    : stone
    ? stoneBlock(stone, stone.color, stone.baseValue, closed ? '' : wildSource(model, stone, pos), !stone.borrowed && hammerReady(model), natureRelicReady(model, 'green-lion')) + silence
      + (stone.borrowed ? `<p>${stone.borrowed.mask ? RELIC_DEFS['the-doppelganger'].name : 'Doppelgänger'} · returns to ${colorName(stone.borrowed.original.color)} ${stoneLabel(stone.borrowed.original)}, base ${stone.borrowed.original.baseValue + (stone.baseValue - stone.borrowed.base)}, when it leaves.</p>` : '')
      + (model.swaps.includes(pos) ? '<p>Swap with the selected Trickster.</p>' : '')
    : `<div class="meta">${status || (closed ? 'sealed for now' : 'empty')}</div>`;
  const target = stone && status ? `<div class="meta">${status}</div>` : '';
  const reflection = !stone ? model.reflections.find((entry) => entry.pos === pos) : undefined;
  const glass = reflection
    ? `<p>${ENGRAVING_DEFS['looking-glass'].name} shows the ${colorName(reflection.stone.color)} stone at point ${roman(reflection.from + 1)}: base ${reflection.stone.baseValue}.</p>`
    : '';
  const due = model.ink.filter((mark) => mark.pos === pos).map((mark) => `<p><b>${INSTRUMENT_DEFS.scribe.name}.</b> ${colorName(mark.color)[0].toUpperCase()}${colorName(mark.color).slice(1)} ink returns here with ${inkWhen(mark.in)}, if the point is empty.</p>`).join('') + model.memo.filter((mark) => mark.pos === pos).map(memoWords).join('') + (model.phase === 'playing' && model.strokes.at(-1) === pos ? STROKE_WORDS : '');
  const ring = model.boardId === 'firmament' ? `<p class="meta">${RING_NAMES[Math.floor(pos / 8)]} ring · turned by ${['red', 'blue', 'green'][Math.floor(pos / 8)]} stones</p>` : '';
  const charges = stone && !stone.spectral ? model.moon[stone.id] ?? 0 : 0;
  const moon = chargeNote(charges);
  const quiet = engravingNote(measure);
  const prior = model.contrastColors?.[pos];
  const contrast = prior ? ` Last scoring color here: <b>${colorName(prior)}</b>.` : ' No scoring color yet.';
  const markBlock = marks.length
    ? `<p class="meta">Cut into this point</p>${[...new Set(marks)].map((id) => `<p><b>${stackName(ENGRAVING_DEFS[id].name, copies(marks, id))}.</b> ${markRule(id, copies(marks, id))}${id === 'chromatic-seal' ? contrast : ''}</p>`).join('')}${quiet ? `<p class="omen-note">${quiet}</p>` : ''}`
    : '';
  const geometry = boardOf(model.boardId, model.turns);
  const neighbors = geometry.connections.filter(([a, b]) => a === pos || b === pos).map(([a, b]) => (a === pos ? b : a));
  const notes = pointNotes(measure, pos, model.board, neighbors, model.engravings, model.wilds, geometry.mills);
  const challenge = notes.length ? `<p class="meta omen-meta">This Measure</p>${notes.map((note) => `<p><b>${note.name}.</b> ${note.text}</p>`).join('')}` : '';
  const auspice = model.phase === 'playing' ? model.auspices.find((entry) => entry.pos === pos) : undefined;
  const secondSun = atWork(model).includes('the-second-sun') && !model.relicsSpent?.includes('the-second-sun') && !suppressionFor(measure).relics;
  const favor = auspice
    ? `<p class="meta auspice-meta">${auspiceStanding(auspice, secondSun)}</p><p><b>${AUSPICE_DEFS[auspice.kind].name}.</b> ${AUSPICE_DEFS[auspice.kind].effect}</p>`
    : '';
  const swap = stone && model.understudies?.includes(stone.id) ? '<p>The Understudy · Can swap with a neighboring stone this Measure.</p>' : '';
  const related = (model.relicLines?.links ?? []).flatMap(link => {
    if (link.active) return [];
    const points = link.from.includes(pos) ? link.to : link.to.includes(pos) ? link.from : null;
    if (!points) return [];
    const name = link.kind === 'thread' ? 'Thread' : 'Opposite';
    return [`${name} · ${points.map(p => roman(p + 1)).join(' – ')}`];
  });
  for (const [a, b] of model.aqueducts ?? []) {
    if (pos !== a && pos !== b) continue;
    const rules = suppressionFor(measure);
    const blocked = rules.engravings || rules.resonance || [a, b].some(end =>
      model.challenge.closed.includes(end) || measure?.dormant.includes(end) || measure?.insulated.includes(end));
    related.push(`The Aqueduct · Point ${roman((pos === a ? b : a) + 1)}${blocked ? ' · inactive' : ''}`);
  }
  const pairs = related.length ? `<p class="meta">${[...new Set(related)].join('<br>')}</p>` : '';
  return `<b>Point ${roman(pos + 1)}</b>${head}${target}${ring}${due}${pairs}${swap}${moon}${glass}${markBlock}${favor}${challenge}`;
}

/**
 * The path of a paired engraving, bowed toward the board's center so it reads apart from the
 * grooves and never leaves the face.
 */
function pairPath(a: { x: number; y: number } | undefined, b: { x: number; y: number } | undefined, aqueduct = false): string {
  if (!a || !b) return '';
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const bow = 0.22;
  // Of the two sides, the one nearer the center.
  const toward = (50 - mx) * -dy + (50 - my) * dx >= 0 ? 1 : -1;
  const cx = mx - dy * bow * toward;
  const cy = my + dx * bow * toward;
  const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  if (aqueduct) return `<path class="aqueduct-link" d="${d}"/>`;
  return `<path class="wormhole-halo" d="${d}"/><path class="wormhole-link" d="${d}"/>`;
}

/** What the device on the case is counting, in a few words. */
export function instrumentStatus(model: Model, compact = false): string {
  const state = model.instrument ?? emptyInstrument();
  if (model.instrumentId === 'astrolabe') return `Discovery +${state.discovery}`;
  if (model.instrumentId === 'carillon') {
    const left = 3 - state.chimes;
    if (compact) return left === 1 ? 'Peal on next score' : `${left} scores to peal`;
    return left === 1 ? 'one scoring action to the peal' : `${left} scoring actions to the peal`;
  }
  if (model.instrumentId === 'balance') {
    // The scales weigh each stone in the color it stands in, Stained Glass included, as the scorer does.
    const board = tintBoard(activeBoard(model.board, model.challenge.closed), model.challenge.measure?.stained ?? []);
    const { counts, amount, perfect } = balanceBonus(board);
    const bonus = amount ? `, +${amount}${perfect ? ' then ×2' : ''}` : '';
    return `${counts.red} · ${counts.blue} · ${counts.green}${bonus}`;
  }
  if (model.instrumentId === 'automaton') {
    const left = 3 - state.placements;
    return left === 1 ? 'one placement to an action' : `${left} placements to an action`;
  }
  if (model.instrumentId === 'scribe') {
    const next = model.ink[0];
    if (!next) return compact ? 'Writing' : 'writing down your placements';
    // A discard draws no ink. The engraved plate has room for one short line.
    const [one, many] = compact ? ['stone', 'stones'] : ['placement or slide', 'placements or slides'];
    return `${next.in === 1 ? `Next ${one}` : `In ${next.in} ${many}`} · ${colorName(next.color)} ink`;
  }
  if (model.instrumentId === 'prism') {
    const rules = suppressionFor(model.challenge?.measure);
    const slots = model.hand.flatMap((stone, index) =>
      wildSource(model, stone, undefined, rules) === 'prism' ? [index + 1] : []);
    if (!slots.length) return 'No wilds granted';
    if (slots.length === 1) return `Slot ${slots[0]} is wild`;
    if (slots.length === model.hand.length) return 'All slots wild';
    return `Wild · ${slots.join(', ')}`;
  }
  const known = state.known.length ? state.known.map((id) => FORMATION_DEFS[id].name).join(', ') : 'nothing yet';
  // Only part of what it knows may carry into the next Measure.
  const carried = carriedKnowledge(state.knowledge);
  if (compact) {
    const carry = carried < state.knowledge ? ` · +${carried} next Measure` : '';
    const found = state.known.length > 1 ? `${state.known.length} formations` : known;
    return `+${state.knowledge}${carry} · ${found}`;
  }
  const keeps = carried < state.knowledge ? ` (+${carried} carries into the next Measure)` : '';
  return `+${state.knowledge}${keeps} · found ${known}`;
}

/** A stone's whole name: its innate type, then whatever has been cut into it. */
function stoneLabel(stone: Pick<Stone, 'type' | 'enhancements' | 'intrinsic' | 'chimera'>): string {
  const innate = natureName(stone);
  const cuts = enhancementsOf(stone);
  if (!cuts.length) return innate;
  return `${innate} · ${stoneTitle(stone)}`;
}

// One line in the tray. Inspection and the accessible name always give every cut.
function handCaption(stone: Stone): string {
  // The mark beside a Chimera says that the nature is borrowed. The full name would not fit the tag.
  const nature = INTRINSIC_DEFS[intrinsicOf(stone)].name;
  const cuts = enhancementsOf(stone);
  if (!cuts.length) return nature;
  const single = cuts.every(type => type === cuts[0]);
  const title = single ? stoneTitle(stone) : '';
  const summary = title && title.length <= 10 ? title : `${cuts.length} cuts`;
  const label = `<span class="cut-label">${summary}</span>`;
  return (intrinsicOf(stone) === 'stone' && single) || nature.length + summary.length > 16 ? label : `<span class="stone-kind">${nature}</span>${label}`;
}

function chipLabel(stone: Stone): string {
  const cuts = enhancementsOf(stone);
  return new Set(cuts).size > 2 ? `${natureName(stone)} · ${cuts.length} cuts` : stoneLabel(stone);
}

function handLabel(stone: Stone, index: number, wild: WildSource, charges = 0, tithe = 0, free = false): string {
  const details = [free && 'Free placement from The Compass', wild && WILD_LABEL[wild], charges && `${charges} ${charges === 1 ? 'charge' : 'charges'}`, tithe && `$${tithe} back on first score`];
  return [`${index + 1}. ${pickName(stone)}`, ...details].filter(Boolean).join(', ');
}

function stoneAttrs(stone: Stone, charges = 0): string {
  return `data-tip="stone" data-type="${stone.type}" data-extra="${(stone.enhancements ?? []).join(',')}" data-intrinsic="${intrinsicOf(stone)}" data-color="${stone.color}" data-base="${stone.baseValue}"${stone.chimera ? ' data-chimera="1"' : ''}${stone.cracks ? ` data-cracks="${stone.cracks}"` : ''}${charges ? ` data-charges="${charges}"` : ''}`;
}

/** A Moonstone's charges, as small crescents at its foot. */
function moonMark(charges: number): string {
  return charges ? `<i class="moon-charge" aria-hidden="true">${'<b></b>'.repeat(charges)}</i>` : '';
}

/** Whether The Assayer's Hammer opens the next Geode to score. An Omen can silence it, lend it out or let it answer once. */
function hammerReady(model: Partial<Pick<Model, 'relics' | 'loan' | 'relicsSpent' | 'phase' | 'challenge'>>): boolean {
  return natureRelicReady(model, 'the-assayers-hammer');
}

function natureRelicReady(model: Parameters<typeof hammerReady>[0], id: RelicId): boolean {
  const { relics, loan, relicsSpent, phase, challenge } = model;
  return !!relics && atWork({ relics, loan }).includes(id) && !relicsSpent?.includes(id)
    && !(phase === 'playing' && challenge && relicsQuiet({ phase, challenge }));
}

/** A Chimera's sign beside the nature it wears, or how far a sealed Geode has cracked. The Hammer needs no count. */
function mysteryMark(stone: Stone, hammer = false): string {
  if (stone.chimera) return '<i class="mystery-mark" aria-hidden="true">?</i>';
  return stone.cracks && !hammer ? `<i class="mystery-mark" aria-hidden="true">${stone.cracks}/${GEODE.cracks}</i>` : '';
}

/** What a Moonstone's charges will do, in its tip. */
function chargeNote(charges: number): string {
  return charges ? `<p>${charges} ${charges === 1 ? 'charge' : 'charges'}: its next direct mill scores ×${moonFactor(charges)}.</p>` : '';
}

/**
 * One stone in the hand, on its card. A Moonstone brought back to the hand keeps its charges until the
 * Measure ends, so they show at its foot and in its tip as they do on the board.
 */
function titheMark(amount?: number): string {
  if (!amount) return '';
  const note = `The Returned Tithe · $${amount} back on first score`;
  return `<span class="tithe-coin" title="${note}" aria-label="${note}">$${amount}</span>`;
}

export function handCard(next: Pick<Model, 'phase' | 'animating' | 'moon' | 'tithes' | 'compassStone'> & Partial<Pick<Model, 'relics' | 'loan' | 'relicsSpent' | 'challenge'>>, stone: Stone, index: number, drawn = '', delay = 0): string {
  const charges = next.moon[stone.id] ?? 0;
  const free = next.compassStone === stone.id;
  return `
            <button type="button" class="card${drawn}${charges ? ' charged' : ''}" ${next.phase === 'playing' && !next.animating ? `data-drag="hand:${index}"` : ''} data-act="hand" data-index="${index}" aria-label="${handLabel(stone, index, '', charges, next.tithes?.[stone.id], free)}" aria-keyshortcuts="${index + 1}" ${stoneAttrs(stone, charges)} style="--i:${index};--d:${delay}">
              <span class="slot-number" aria-hidden="true">${index + 1}</span>${stoneSvg(stone)}${mysteryMark(stone, hammerReady(next))}${moonMark(charges)}${titheMark(next.tithes?.[stone.id])}
              <span class="base-value" title="Base value ${stone.baseValue}" aria-label="base value ${stone.baseValue}">${formatPoints(stone.baseValue)}</span>
              <span class="wild-flag" aria-hidden="true">Wild</span>
              ${free ? '<span class="compass-flag" aria-hidden="true">Free</span>' : ''}
              <span class="name">${handCaption(stone)}</span>
            </button>`;
}

/**
 * A key that chooses a stone, named as the Curator's are: its whole name, its color and its base value.
 * The color is otherwise only in the drawing and the tip, which a screen reader does not have.
 */
function pickName(stone: Stone): string {
  return `${stoneLabel(stone)}, ${colorName(stone.color)}, base ${stone.baseValue}`;
}

/** A key that had the focus as something opened over it, and how to find it again should it be drawn afresh meanwhile. */
interface FocusHeld { el: HTMLElement; selector: string | null; stand: boolean }

/** A stone or a point that is gone has no stand-in: the table's keys choose the next one (src/tableKeys.ts). */
function focusHeld(): FocusHeld | null {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement) || el === document.body) return null;
  return { el, selector: el.matches('.card, .seat, .piece') ? null : keySelector(el), stand: !!el.closest('#den-wares') };
}

/** A selector that finds a key again once it is drawn afresh: by its id, or else by what it does. */
function keySelector(el: Element | null): string | null {
  if (!(el instanceof HTMLElement)) return null;
  if (el.id) return `#${el.id}`;
  const { act, kind, offer, relic, arg } = el.dataset;
  if (act && relic && arg != null) return `[data-act="${act}"][data-relic="${relic}"][data-arg="${CSS.escape(arg)}"]`;
  return act && kind ? `[data-act="${act}"][data-kind="${kind}"][data-offer="${offer}"]` : act ? `[data-act="${act}"]` : null;
}

/**
 * The key on the stand for the focus: the one asked for if it is there, or the next step of the same relic,
 * or else the key that buys, or else the ware picked out, or else the key that restocks or the one that goes on.
 */
export function standKey(host: HTMLElement, selector: string | null): HTMLElement | null {
  const relic = selector?.match(/\[data-relic="[^"]*"\]/)?.[0];
  return ((selector ? host.querySelector(selector) : null) ?? (relic ? host.querySelector(relic) : null)
    ?? host.querySelector('.ware-buy:not([aria-disabled]):not(:disabled):not([inert])') ?? host.querySelector('.ware.picked .ware-pick:not([inert])')
    ?? host.querySelector('.restock-key:not([aria-disabled]):not(:disabled)') ?? host.querySelector('.lever')) as HTMLElement | null;
}

function pickingKey(picking: NonNullable<Model['picking']>): string {
  if (picking.kind === 'nature') return `nature:${picking.relic}:${picking.nature}:${picking.count}:${picking.purchase?.offer ?? 'gift'}:${picking.selected.join(',')}`;
  if (picking.kind === 'service') return `service:${picking.offer}:${picking.stoneId}:${picking.color}:${picking.crucible?.inscription ?? ''}:${picking.crucible?.to ?? ''}`;
  if (picking.kind === 'engraving') return `engraving:${picking.offer}:${picking.pos}:${picking.pair ?? ''}`;
  return `stone:${picking.offer}`;
}

/* ───────────────────────── screens ───────────────────────── */

function sunburst(count = 15): string {
  const r = rand(44);
  let rays = '';
  for (let i = 0; i < count; i++) {
    const a = Math.PI + (Math.PI * (i + 0.5)) / count;
    const w = 0.055;
    const x1 = 200 + Math.cos(a - w) * 260;
    const y1 = 150 + Math.sin(a - w) * 260;
    const x2 = 200 + Math.cos(a + w) * 260;
    const y2 = 150 + Math.sin(a + w) * 260;
    const jx = (r() - 0.5) * 2;
    rays += `<path class="sun-ray" style="--k:${i}" d="M${200 + jx} 150 L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z"/>`;
  }
  return `<svg class="sunburst" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${rays}</svg>`;
}

function grilleArt(): string {
  const r = rand(70);
  let slots = '';
  for (let i = 0; i < 7; i++) slots += roughLine(8 + i * 12, 4, 8 + i * 12, 14, r, 0.2, 3);
  return `<svg class="grille-art" viewBox="0 0 88 18" aria-hidden="true"><path d="${slots}"/></svg>`;
}

/**
 * At the highest strain the frame gives: a crack runs out from the top-right rivet along the brass,
 * and only just reaches the corner of the face. It is drawn on the frame, in the frame's own
 * coordinates, so it never crosses a groove or a point.
 */
function crackArt(): string {
  const r = rand(808);
  const wobble = (points: number[][]) => points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${(x + (r() - 0.5) * 0.3).toFixed(2)} ${(y + (r() - 0.5) * 0.3).toFixed(2)}`).join('');
  const d = wobble([[98.2, 1.4], [96, 1.9], [93.6, 1.2], [91.2, 2.1], [88.8, 1.3], [86.6, 1.8]])
    + wobble([[98.2, 1.4], [98.7, 4], [99.2, 6.6], [98.4, 9], [99, 11.6], [98.5, 13.4]])
    + wobble([[98.2, 1.4], [97.2, 3.1], [96.4, 3.7], [95.6, 4.6]])
    + wobble([[93.6, 1.2], [92.8, 0.3]]);
  return `<svg class="crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="crack-edge" d="${d}" transform="translate(0.25 0.3)"/><path class="crack-line" d="${d}"/></svg>`;
}

function keyButton(act: string, label: string, extra = '', id = ''): string {
  return `<button type="button" class="key ${extra}" data-act="${act}"${id ? ` id="${id}"` : ''}><span>${label}</span></button>`;
}

/**
 * The study's three choices, each a plate fired in its own enamel with its stone's jewel at the near
 * end: New Attempt in the astrolabe's night with a sapphire, the Codex in oxblood with a ruby,
 * Settings in verdigris with a jade. The jewel's shape is its stone's, so color is never the only clue.
 */
const TITLE_PLATES: { act: string; name: string; color: Color; tone: PlateTone; primary?: boolean }[] = [
  { act: 'new-run', name: 'New Attempt', color: 'blue', tone: 'night', primary: true },
  { act: 'codex', name: 'Codex', color: 'red', tone: 'garnet' },
  { act: 'settings', name: 'Settings', color: 'green', tone: 'forest' },
];

function titlePlate(plate: (typeof TITLE_PLATES)[number], index: number): string {
  const [w, h] = plate.primary ? [360, 70] : [180, 58];
  return `<button type="button" class="plate${plate.primary ? ' primary' : ''}" data-act="${plate.act}" style="--k:${index}">
    ${plateArt(w, h, plate.tone, 300 + index, plate.primary)}
    ${plateJewel(plate.color, 310 + index)}
    <span class="plate-name">${plate.name}</span>
  </button>`;
}

/** The stars in the window and the ink on the quill, laid over the finished scene: last in the svg, so over the desk. */
function withQuill(scene: string, more = ''): string {
  const { matched, dipped, ink } = copyFinds();
  // The study's own svg ends where its nesting does: the painted room lays its lights in another after it.
  let depth = 0;
  let end = -1;
  for (const { 0: tag, index } of scene.matchAll(/<svg\b|<\/svg>/g)) {
    depth += tag === '</svg>' ? -1 : 1;
    if (!depth) { end = index; break; }
  }
  return end < 0 ? scene : scene.slice(0, end) + windowSky() + more + quillDrop(ink, matched && !dipped) + scene.slice(end);
}

/** How often the schoolroom has been entered while the game is open: he does not say the same thing twice running. */
let schoolVisits = 0;

/**
 * The title: a lacquer plaque hung on two chains on the study's wall, stepped at its crown like the
 * case's crest, rays fanned behind NINEFOLD in the devices' gold, and the plates below it.
 */
function titleMarkup(instrument: InstrumentId, canContinue: boolean): string {
  const plates = [...TITLE_PLATES];
  if (canContinue) plates.unshift({ ...plates[0], act: 'continue-attempt', name: 'Continue Attempt' });
  const day = morning() ? morningStudy() : { front: '', him: '' };
  const news = studyNews();
  const dated = (scene: string) => (day.front ? scene.replace('The Study, after dark.', 'The Study, in the morning.') : scene);
  return `<div class="screen study${day.front ? ' day' : ''}" data-portrait="${portraitState()}">
    <div class="study-stage">${dated(withQuill(studyScene(instrument, 7, studyLayout(), canContinue, celestialWall() + studyBells(studyDoor()) + day.him), day.front))}</div>
    <div class="study-title">
      <div class="title-board${studyLit() ? ' lit steady' : ''}">
        <div class="title-chain left" aria-hidden="true">${titleChain(71)}</div>
        <div class="title-chain right" aria-hidden="true">${titleChain(72)}</div>
        <div class="title-plaque" aria-hidden="true"><div class="plaque-frame"><div class="plaque-field"><div class="plaque-rule"><div class="plaque-inner">${plaqueRays()}</div></div></div></div></div>
        <h1 class="study-wordmark" aria-label="Ninefold">${wordmark('NINEFOLD', 9, 'wordmark', true)}</h1>
        <nav class="study-menu" aria-label="Main menu">
          ${plates.map(titlePlate).join('')}
        </nav>
      </div>
      <label class="seed-field" id="title-seed" hidden>Seed <input id="title-seed-input" inputmode="numeric" /></label>
    </div>
    ${studyHands(studyLayout())}
    <div class="study-foot">
      ${quillButton()}
      ${skyButton()}
      ${portraitButton()}
      ${tenthButton()}
      ${schoolKey()}
      <p class="study-news${ofStone(news) ? ' of-stone' : ''}" role="status">${news}</p>
    </div>
  </div>`;
}

const schoolKey = (): string => concessionButton() || schoolButton();
export const studyNews = (): string => (copyFinds().matched && !copyFinds().dipped ? 'The quill on the desk is dripping. Its ink is brown.'
  : concessionNews() || portraitNews() || firstGameNews() || schoolNews() || tenthNews() || skyNews());
/** Said of his green stone or of him beside it, so it is not to cover the stone. */
export const ofStone = (news: string): boolean => !!news && (news === concessionNews() || news === firstGameNews());

/** Hear the Shopkeeper out. Once he has given up the lamp, the study behind the page stops saying that he waits. */
export function sitWithHim(play: Parameters<typeof showConcession>[0], down: () => void): void {
  showConcession(play, down, () => {
    const study = document.querySelector<HTMLElement>('.screen.study');
    const news = study?.querySelector<HTMLElement>('.study-news');
    if (!study || !news) return;
    study.querySelector('.school-key')?.remove();
    news.insertAdjacentHTML('beforebegin', schoolKey());
    news.textContent = studyNews();
    news.classList.toggle('of-stone', ofStone(news.textContent));
    study.querySelector<HTMLElement>('.school-key')?.focus({ preventScroll: true });
  });
}

/**
 * Arrow keys step the focus round the title's plates, as Tab does. The listener lives on the
 * title's own menu and goes with it when the screen is redrawn.
 */
function wireTitle(screen: HTMLElement): void {
  const nav = screen.querySelector<HTMLElement>('.study-menu');
  if (!nav) return;
  const plates = [...nav.querySelectorAll<HTMLElement>('.plate')];
  nav.addEventListener('keydown', (event) => {
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const at = Math.max(0, plates.indexOf(document.activeElement as HTMLElement));
    plates[(at + step + plates.length) % plates.length].focus();
  });
}

/** The line of the opening the picture stands over: the last school's manuscripts arriving, with a board and a stair. */
const OPENING_PICTURED = OPENING.findIndex((line) => line.startsWith('The last school has closed'));

/** The opening pages, read once before the first Attempt and kept in the Codex after. */
function openingMarkup(): string {
  const arrival = LOOK_NEW ? codexArt('head-arrival', 'opening-picture') : '';
  const lines = OPENING.map((line, i) => `${i === OPENING_PICTURED ? arrival : ''}<p class="opening-line${line.length < 40 ? ' aside' : ''}${i === OPENING.length - 1 ? ' last' : ''}">${line}</p>`).join('');
  // The engraved edition opens the book at its frontispiece, the title page facing, and sets the lines as the title page's text.
  return `<div class="screen desk"><section class="page single opening" aria-labelledby="opening-title">${ENGRAVED ? `<div class="opening-leaf" aria-hidden="true">${egOpeningPlate()}</div>` : ''}
    <p class="hand-eyebrow">For the new practitioner</p>
    <h2 class="manuscript-title" id="opening-title" tabindex="-1">Ninefold</h2>
    <div class="opening-emblem">${emblem(6)}</div>
    ${ENGRAVED ? `<div class="opening-text">${lines}</div>` : lines}
    <div class="menu">${keyButton('first-lesson', 'The First Lesson', 'gilt')}${keyButton('begin-studies', 'Skip lesson')}</div>
  </section></div>`;
}

/** Codex sections: id, title. The pages themselves follow in codexMarkup. */
const CODEX_SECTIONS: [string, string][] = [
  ['opening', 'The Opening'],
  ['lineage', 'The Lineage'],
  ['practice', 'The Practice'],
  ['terms', 'The Language of the Table'],
  ['traditions', 'The Three Traditions'],
  ['stones', 'Stones and Their Natures'],
  ['inscriptions', 'Inscriptions, Engravings and Services'],
  ['relics', 'Relics'],
  ['boards', 'Boards and Devices'],
  ['formations', 'Formations'],
  ['omens', 'Omens and Afflictions'],
];

/** One illustrated entry: a drawing, a name, the rule, and (apart from the rule) a line of flavor. */
function collectionMedal(id: RelicId) {
  const art = relicMedallion(id);
  return id === 'shopkeepers-ledger' ? `${art}<small class="ledger-number">No. CC</small>` : art;
}

function codexEntry(art: string, name: string, rule: string, note = '', aside = ''): string {
  return `<div class="c-entry"><span class="c-art" aria-hidden="true">${art}</span><div class="c-text">
    <h4>${name}${aside ? ` <small>${aside}</small>` : ''}</h4>
    <p class="c-rule">${rule}</p>
    ${note ? `<p class="flavor">${note}</p>` : ''}
  </div></div>`;
}

/** Which tradition copied out each section: the one whose square of the board the section is about. */
const SECTION_MANNER: Partial<Record<string, Manner>> = {
  practice: 'philosophy', stones: 'alchemy', inscriptions: 'alchemy', relics: 'spirit', boards: 'philosophy', formations: 'philosophy', omens: 'spirit',
};
/** The picture printed under each section's title. */
const SECTION_HEAD: Partial<Record<string, CodexArtId>> = {
  opening: 'head-opening', lineage: 'head-lineage', practice: 'head-practice', stones: 'head-stones', inscriptions: 'head-inscriptions',
  relics: 'head-relics', boards: 'head-boards', formations: 'head-formations', omens: 'head-omens',
};
const TRADITION_EMBLEM: readonly CodexArtId[] = ['emblem-philosophy', 'emblem-alchemy', 'emblem-spirit'];
/** The schools beside which somebody wrote in the margin of the Lineage. */
const LINEAGE_NOTED: Record<string, string> = { 'Pythagoras': 'pythagoras', 'Dr. John Dee': 'dee', 'The Theosophical Society': 'theosophists' };

const marginWords = (text: string) => text.replace(/~~([^~]+)~~/g, '<s>$1</s>');

/** One note in the margin, in the hand that wrote it, with whatever another hand wrote under it. */
function marginAside(note: MarginNote): string {
  const reply = note.reply ? `<p class="m-reply hand-${note.reply.hand}">${marginWords(note.reply.text)}</p>` : '';
  if (note.hand === 'keeper') {
    const burnt = note.at === 'lineage-theosophists' ? scorch() : '';
    return `<aside class="margin keeper" aria-label="A card the Shopkeeper pinned in">${burnt}<p>${marginWords(note.text)}</p>${keeperLamp()}${reply}</aside>`;
  }
  return `<aside class="margin hand-${note.hand}" aria-label="A note in the margin"><p>${marginWords(note.text)}</p>${reply}</aside>`;
}

/** Whatever was written in the Codex's margin at one place. */
function margin(at: string): string {
  return LOOK_NEW ? CODEX_MARGINS.filter((note) => note.at === at).map(marginAside).join('') : '';
}

/**
 * The note written beside a passage, kept with the passage it answers. The note comes first, so on a
 * wide window it stands in the margin level with the passage; on a narrower one it falls in under it.
 */
function noted(at: string, passage: string): string {
  const note = margin(at);
  return note ? `<div class="noted">${note}${passage}</div>` : passage;
}

/**
 * What the find reads in a passage of the Codex, given its markup: its own words, lowercased, and never
 * a note written in beside it, struck-out words and all. Nothing in a margin is a rule.
 */
export function findable(html: string): string {
  return html
    .replace(/<aside class="margin[\s\S]*?<\/aside>/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, '\u00a0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .toLowerCase();
}

/** A slip of other paper pasted into the margin, with somebody's other idea on it. */
function slip(id: CodexArtId): string {
  const art = LOOK_NEW ? codexArt(id) : '';
  return art ? `<figure class="margin slip" aria-hidden="true">${art}</figure>` : '';
}

const SPELLED = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** A small count in words, as the Codex writes it. */
function spelled(n: number): string {
  return SPELLED[n] ?? String(n);
}

/** What overcoming an Omen pays, read from the rewards themselves. */
function omenRewards(): string {
  const { lesser, greater, greaterRelics, endless, endlessRelics, endlessStep } = CHALLENGE_CONFIG.rewards;
  const relics = (n: number) => (n === 1 ? ', and one more relic is offered on the counter' : n > 1 ? `, and ${spelled(n)} more relics are offered on the counter` : '');
  return `Overcoming a Lesser Omen earns $${lesser}. Overcoming a Greater Omen earns $${greater}${relics(greaterRelics)}. `
    + `Beyond the Ninth, every third Measure has a Final Omen, revealed three Measures ahead. Overcoming one earns $${endless}${relics(endlessRelics)}, `
    + `and $1 more for every ${spelled(endlessStep)} Measures past the Twelfth.`;
}

/** Which of the first nine Measures carry an Affliction, read from the schedule itself. */
function afflictionRhythm(): string {
  const list = (rounds: number[]) => rounds.length === 1
    ? roman(rounds[0])
    : `${rounds.slice(0, -1).map((round) => roman(round)).join(', ')} and ${roman(rounds[rounds.length - 1])}`;
  const steps = Object.entries(CHALLENGE_CONFIG.afflictions)
    .map(([round, step]) => ({ round: Number(round), step }))
    .filter((entry) => entry.round >= 1 && entry.round <= 9 && entry.step)
    .sort((a, b) => a.round - b.round);
  const always = steps.filter((entry) => entry.step!.chance == null || entry.step!.chance >= 1).map((entry) => entry.round);
  const sometimes = steps.filter((entry) => entry.step!.chance != null && entry.step!.chance < 1).map((entry) => entry.round);
  if (!always.length && !sometimes.length) return '';
  const fixed = always.length ? `Afflictions appear in Measure${always.length === 1 ? '' : 's'} ${list(always)}` : 'Afflictions can appear';
  const chance = sometimes.length ? `${always.length ? ', and sometimes on' : ', on'} ${list(sometimes)}` : '';
  return ` ${fixed}${chance}. Later Afflictions can affect more points and grooves.`;
}

/** The Codex's last page: the Afflictions and Seals in full, and the Omens met so far. */
function codexOmens(met: readonly string[]): string {
  const known = new Set(met);
  // A color Affliction says when it is first met; the older kinds can fall from the first Affliction on.
  const introduced = CHALLENGE_CONFIG.introduced as Partial<Record<AfflictionKind, number>>;
  const afflictions = AFFLICTION_KINDS.filter((kind) => kind !== 'seal').map((kind) => codexEntry(
    kindIcon(kind, 'crimson', { color: kind === 'locked' ? 'blue' : 'red' }), AFFLICTION_DEFS[kind].name,
    `${AFFLICTION_DEFS[kind].effect}${degreeNote(kind)}${introduced[kind] ? ` First met from Measure ${roman(introduced[kind]!)}.` : ''}`, AFFLICTION_FLAVOR[kind])).join('');
  const seals = SEAL_KINDS.map((kind) => codexEntry(sealIcon(kind), SEAL_DEFS[kind].name,
    `${SEAL_DEFS[kind].condition} Until you do, the point is closed. Then it is open for the rest of the Measure.${degreeNote(kind)}`)).join('');
  const tiers = (['lesser', 'greater', 'final'] as const).map((tier) => {
    const pool = OMEN_POOLS[tier];
    const seen = pool.filter((id) => known.has(id));
    const entries = pool.map((id) => known.has(id)
      ? codexEntry(omenSign(id, 'omen-sign codex-omen'), OMEN_DEFS[id].name, omenRule(id, null), OMEN_DEFS[id].observation)
      : codexEntry(unknownSign('omen-sign unknown codex-omen'), 'Not yet met', 'Encounter this Omen to see its rules here.')).join('');
    return `<h4 class="codex-sub">${OMEN_TIER_NAMES[tier]}s <small>${seen.length} of ${pool.length} met</small></h4><div class="c-entries">${entries}</div>`;
  }).join('');
  return `
      ${noted('omens', `<div class="resistance">${RESISTANCE.map((line) => `<p>${line}</p>`).join('')}</div>`)}
      <p>An Affliction changes specific points or grooves for one Measure. An Omen changes a rule for the whole Measure. For example, The Short Night gives you three fewer actions.</p>
      <p>Each Omen is drawn when revealed, taking your play so far into account. After Measure II, the Workshop reveals the Lesser Omen for III. After IV, it reveals the Greater Omen for VI, giving you two Workshop visits to prepare. After VI, it reveals the Final Omen for IX, giving you three visits. Until then the Measure Disc shows only that an Omen is coming.${afflictionRhythm()} In the Workshop, inspect the next Measure’s Afflictions before you buy.</p>
      <p>${omenRewards()}</p>
      <p>Whatever an Omen makes inactive works again, unchanged, when its Measure ends. Every mark an Affliction lays is lifted when its Measure ends. Neither ever removes a stone, a relic, an inscription or an engraving.</p>
      <p>Beneath each Omen's rule is a note left by an earlier practitioner: what it was like, and what they believe let it in. You never need the notes to play.</p>
      <h4 class="codex-sub">Afflictions</h4>
      <div class="c-entries">${afflictions}</div>
      <p>Four Afflictions read color. A stone's own color never changes: Stained Glass only lends the point's color to the stone on it, for every mill, formation, Seal and relic that reads color, and the stone is its own color again when it leaves. Color Lock, Discord and Alternation decide only which stones may enter a point, by placing or moving; a stone already on the point is never pushed off. A wild stone passes all of them: a prismatic stone, a stone inscribed with Tourmaline, a stone on The Prism Cut, or a stone made wild for the Measure. Alternation turns after every action, a discard included, and never on a canceled one.</p>
      <h4 class="codex-sub">Seals</h4>
      <p>A Seal closes a point until a condition is met during the Measure.</p>
      <div class="c-entries">${seals}</div>
      ${noted('omens-tiers', tiers)}`;
}

/**
 * What the Codex's search weighs, one at a time: each entry, each tradition, each paragraph (the
 * Resistance's lines among them, and a paragraph kept with its note), and each figure with its caption.
 * Margin notes and pasted slips are not part of the text.
 */
export const CODEX_UNITS = '.c-entry, .tradition, .codex-page > p, .noted > p, .resistance > p, .codex-page > figure:not(.margin), .codex-page > .example';

export function codexMarkup(met: readonly string[] = [], open?: Opened): string {
  const red = (id: string) => stoneSvg({ id, color: 'red', type: 'ordinary' });
  const contents = CODEX_SECTIONS.map(([id, title], i) => `<li><button type="button" class="codex-link" data-act="codex-go" data-page="${id}"><span>${roman(i + 1)}</span>${title}</button></li>`).join('');
  const page = (id: string, body: string) => {
    const i = CODEX_SECTIONS.findIndex(([key]) => key === id);
    const manner = LOOK_NEW ? SECTION_MANNER[id] : undefined;
    const head = LOOK_NEW && SECTION_HEAD[id] ? codexArt(SECTION_HEAD[id]!, 'cx-headpiece') : '';
    return `<article class="codex-page${manner ? ` by-${manner}` : ''}" id="codex-${id}"><h3>${manner ? traditionMark(manner) : ''}${roman(i + 1)}. ${CODEX_SECTIONS[i][1]}</h3>${head}${body}</article>`;
  };
  const colors: Color[] = ['red', 'blue', 'green'];
  const natures = INTRINSIC_IDS.filter((id) => open?.pool.natures?.includes(id) ?? true).map((id, i) => codexEntry(
    stoneSvg({ id: `codex-n-${id}`, color: colors[i % 3], type: 'ordinary', intrinsic: id }),
    INTRINSIC_DEFS[id].name, INTRINSIC_DEFS[id].ability, NATURE_FLAVOR[id], INTRINSIC_DEFS[id].rarity)).join('');
  const listed = (kind: 'relics' | 'inscriptions' | 'engravings', id: string) => !open || (open.pool[kind] as readonly string[]).includes(id);
  const inscriptions = STONE_TYPES.filter((type) => STONE_DEFS[type].special && listed('inscriptions', type)).map((type, i) => codexEntry(
    stoneSvg({ id: `codex-i-${type}`, color: colors[i % 3], type }),
    STONE_DEFS[type].name, STONE_DEFS[type].ability + (stacking() && !repeatCut(type) ? ' Once per stone.' : ''), INSCRIPTION_FLAVOR[type], '$' + inscriptionPrice(type))).join('');
  const engravings = ENGRAVING_IDS.filter((id) => listed('engravings', id)).map((id) => codexEntry(
    `<span class="codex-point">${engravingMark(id)}</span>`, ENGRAVING_DEFS[id].name, ENGRAVING_DEFS[id].effect + (stacking() && !repeatMark(id) ? ' Once per point.' : ''), ENGRAVING_FLAVOR[id], '$' + ENGRAVING_DEFS[id].price)).join('');
  const auspices = AUSPICE_KINDS.map((kind) => codexEntry(
    `<span class="codex-point">${auspiceMark(kind)}</span>`, AUSPICE_DEFS[kind].name, AUSPICE_DEFS[kind].effect, AUSPICE_FLAVOR[kind])).join('');
  const services = (Object.keys(SERVICE_DEFS) as ServiceId[]).map((id) => codexEntry(
    serviceSigil(id, {}, 'sigil codex-sigil'), SERVICE_DEFS[id].name, SERVICE_DEFS[id].effect, SERVICE_FLAVOR[id])).join('');
  const relics = RELIC_IDS.filter((id) => availableRelic(id) && spokenOf(id) && (HIDDEN_RELICS.includes(id) || listed('relics', id))).map((id) => codexEntry(collectionMedal(id), RELIC_DEFS[id].fullName ?? RELIC_DEFS[id].name, RELIC_DEFS[id].effect + (stacking() && uniqueRelics.has(id) ? ' Unique.' : ''), RELIC_FLAVOR[id], RELIC_DEFS[id].rarity)).join('');
  const boards = [...open?.boards ?? BOARD_IDS, ...foundBoards()].map((id) => {
    const board = boardOf(id);
    return codexEntry(`<span class="codex-board board-${id}">${miniFace(board, 4)}</span>`, board.name, board.blurb, BOARD_FLAVOR[id]);
  }).join('');
  const instruments = [...open?.devices ?? INSTRUMENT_IDS, ...foundDevices()].map((id, i) => codexEntry(
    ENGRAVED ? egDevice(id) : instrumentArt(id, i + 3), INSTRUMENT_DEFS[id].name, INSTRUMENT_DEFS[id].ability, INSTRUMENT_FLAVOR[id])).join('');
  const formations = FORMATION_ROWS.flat().map((id, i) => codexEntry(
    formationSketch(id, i), FORMATION_DEFS[id].name, FORMATION_DEFS[id].requirement)).join('');
  const lineage = LINEAGE.map((school, i) => `<div class="tradition">
      <span class="tradition-mark" aria-hidden="true">${roman(i + 1)}</span>
      <h4>${school.name}</h4>
      <p class="tradition-concern">${school.when[0].toUpperCase()}${school.when.slice(1)}.</p>
      <p>${school.text}</p>
      ${LINEAGE_NOTED[school.name] ? margin(`lineage-${LINEAGE_NOTED[school.name]}`) : ''}
    </div>`).join('');
  const traditions = TRADITIONS.map((t, i) => `<div class="tradition">
      <span class="tradition-mark" aria-hidden="true">${roman(i + 1)}</span>
      ${LOOK_NEW ? codexArt(TRADITION_EMBLEM[i], 'cx-tradition') : ''}
      <h4>${t.name}</h4>
      <p class="tradition-concern">Concerned with ${t.concern}.</p>
      <p>${t.text}</p>
      ${margin(`tradition-${i}`)}
    </div>`).join('');

  return `<div class="screen desk"><section class="page single codex" aria-labelledby="codex-title">
    <p class="hand-eyebrow">Copied out by practitioners</p>
    <h2 class="manuscript-title" id="codex-title">The Codex</h2>
    <nav class="codex-contents" aria-label="Contents"><ol>${contents}</ol></nav>
    <div class="codex-find" role="search">
      <label for="codex-find">Find in the Codex</label>
      <input type="search" id="codex-find" autocomplete="off" spellcheck="false" placeholder="a relic, an Omen, a word">
      <span class="codex-found" id="codex-found" aria-live="polite"></span>
    </div>
    ${page('opening', '<p>' + keyButton('first-lesson', 'Play The First Lesson', 'gilt') + ' ' + keyButton('keeper-book', 'Shopkeeper’s Ledger') + '</p>' + OPENING.map((line, i) => noted(`opening-${i}`, `<p>${line}</p>`)).join(''))}
    ${page('lineage', `
      <p>${LINEAGE_NOTE}</p>
      <div class="traditions lineage">${lineage}</div>`)}
    ${page('practice', `
      <p>Complete nine Measures to win an Attempt. In each Measure, form mills to reach the target score before you run out of actions.</p>
      <p>Spend an action to place a stone on an empty point, move a stone already on the board, or discard a stone from your hand and draw a replacement. Discarded stones go back into the bag when the Measure ends, and nothing can be discarded once the bag is empty. An action that cannot be made costs nothing.</p>
      ${slip('slip-mill')}${noted('practice-mill', `
      <p>Three stones of one color on one line form a mill, and the mill scores. The stones stay where they are. Breaking the mill and forming it again this Measure normally scores a Restoration. One action can form two mills at once. A shared stone scores once before any repeats.</p>`)}
      <figure class="shuttle">${formationSketch('restoration', 2)}<figcaption>Slide the middle stone off the line and back to form a Restoration.</figcaption></figure>
      <p>Drag a stone from your hand onto an empty point, or along a groove to its neighbor. You can also select the stone and then its destination. Select a Trickster and click a neighboring stone with a dashed rim to swap them. Five stones can turn two mills in alternation: four on the ends of two parallel lines, the fifth sliding between their middle points, so that one mill breaks as the other forms.</p>
      ${noted('practice-resonance', `
      <p>${SCORING_GUIDE.resonance} When you form a mill through The Bell engraving, even on a line that scored before, it sends its full mill score to other standing mills eligible for resonance. The strings sound when it does, and each further mill in the chain sounds a little higher.</p>`)}
      <p>Before the first stone you choose a board and a device; both stay with you for the whole Attempt. The open bag shows your starting relic, already on the rack. A stone it changes goes straight into your first hand.${BALANCE.openingRedraw ? ' When no two stones of the first hand could ever stand in one mill, that hand is dealt once more.' : ''} A starting relic is uncommon 65% of the time, rare 30% and legendary 5%.</p>
      <p>Visit the Workshop between Measures. Buy stones and relics, modify a stone, engrave a point or study a formation. The last stone you buy, inscribe or have worked on starts the next Measure in your hand, unless it is a stone of the mill chosen for ${RELIC_DEFS['the-living-board'].name}: that stone begins on its point.</p>
      <div class="example">${['h1', 'h2', 'h3'].map((id) => `<div class="mini">${red(id)}</div>`).join('')}<strong>= 30</strong><span>ten, ten, ten</span></div>`)}
    ${page('terms', `
      ${TERMS.map((group) => `<h4 class="codex-sub">${group.title}</h4><div class="c-entries codex-terms">${group.terms.map((t) => `<div class="c-entry c-term"><div class="c-text"><h4>${t.term}</h4><p class="c-rule">${t.means}</p></div></div>`).join('')}</div>`).join('')}`)}
    ${page('traditions', `
      <p>These three traditions inspired the illustrations and notes. They have no effect on play.</p>
      <div class="traditions">${traditions}</div>
      <p class="codex-note">${TRADITIONS_NOTE}</p>`)}
    ${page('stones', `
      ${noted('stones', `
      <p>A stone is red, blue, green or, now and then, prismatic. Prismatic counts as any color in your hand and in a mill. A stone’s base value starts at ${spelled(BASE_VALUE)}. Any nature can be found in any color, and the rarer ones are set in finer bezels.</p>`)}
      ${slip('slip-three-views')}${noted('stones-natures', `
      <div class="c-entries">${natures}</div>`)}`)}
    ${page('inscriptions', `
      <p>An inscription is cut into a stone and goes wherever the stone goes. A stone can have several. A stone with none is uninscribed.</p>
      ${stacking() ? '<p>Cut the same inscription into a stone or the same engraving into a point again unless marked otherwise. Two copies of The Echo give four extra scores on the first direct mill each action. Two Unstable cuts multiply by 49 and shatter the stone after the action. Only The Black Testament brings it back.</p>' : ''}
      <div class="c-entries">${inscriptions}</div>
      <h4 class="codex-sub">Engravings</h4>
      ${noted('engravings', `
      <p>An engraving is cut into a point of the board. It lasts for the rest of the Attempt and acts on whatever stone stands on that point.</p>`)}
      <div class="c-entries">${engravings}</div>
      <h4 class="codex-sub">Auspices</h4>
      <p>An Auspice is a gold mark beside a point. Most Measures begin with two or three. Each applies once, to the first mill through that point that meets its condition. Auspices never appear on points affected by Afflictions, and use engraved points only if necessary.</p>
      <div class="c-entries">${auspices}</div>
      <h4 class="codex-sub">The Shopkeeper’s propositions</h4>
      <p>From Degree I, the Shopkeeper sometimes offers to buy something from you. Read the slip beside the purse. Some offers pay in coins or improve a stone right away. Others give extra actions, hand slots or Auspices for the next Measure. Accept, decline or come back before leaving. Restocking leaves the offer unchanged.</p>
      <h4 class="codex-sub">Services of the Workshop</h4>
      ${noted('services', `
      <p>A service is one job on one stone, done at the counter while you wait. A cull is offered at every visit, and another service only now and then. Each can be bought once a visit, and no cull can leave you with fewer than ${spelled(MIN_BAG)} stones.</p>`)}
      <div class="c-entries">${services}</div>`)}
    ${page('relics', `
      ${noted('relics', `
      <p>A relic hangs on the rack beside the board and acts for the rest of the Attempt.</p>
      ${stacking() ? '<p>Relics may return on a later shelf. Each copy adds its bonus, multiplier or use. Two Twin Crowns multiply both lines by 16. A unique rule applies once, even if copied.</p>' : ''}`)}
      ${noted('relics-entries', `
      <div class="c-entries">${relics}</div>`)}
      <h4 class="codex-sub">Discarding</h4>
      <p>A discard normally costs one action. The top stone in your bag replaces the discarded stone in your hand. Nothing can be discarded once the bag is empty, or without an action left. ${spelled(DISCARD_RELICS.length).replace(/^./, (c) => c.toUpperCase())} relics act on a discard, and every discard resolves in the same order: the stone drawn (or chosen, with ${RELIC_DEFS['the-curator'].name}); the cost; the stone discarded, and what relics pay for it; the stone drawn, and what is done to it; actions gained; money earned. Even a free discard advances effects that count actions. With Three Pockets, choose a red, a blue and a green stone in order. Each counts as a discard, and the clock advances once. ${RELIC_DEFS['the-phoenix'].name} resolves last, before the check for success or failure.</p>
      <p>${RELIC_DEFS['the-undertaker'].name} counts only stones still in the discard pile. ${RELIC_DEFS['the-kaleidoscope'].name} and ${RELIC_DEFS['the-chromatic-funeral'].name} track the colors you discarded this Measure, even for stones returned by ${RELIC_DEFS['the-phoenix'].name}.</p>
      <p>Select a stone in your hand, then hover over, focus or long-press Discard to preview its effects. The preview does not reveal the replacement stone.</p>`)}
    ${page('boards', `
      ${noted('boards', `
      <p>Each board has its own points and lines.</p>`)}
      ${slip('slip-tenth-board')}
      <div class="c-entries">${boards}</div>
      <h4 class="codex-sub">The Deeper Measures</h4>
      <p>From Degree V, after overcoming III or VI, you can risk your Attempt on one extra board. Win its exclusive relic for this Attempt, or lose the Attempt if you fail or concede. A torn receipt stays in the Ledger even after a loss.</p>
      <div class="c-entries">${(secrets().has(pressKey) ? ALL_DEPTH_IDS : DEPTH_IDS).map(id => codexEntry(treasureArt(id), DEPTHS[id].name, DEPTHS[id].rule, DEPTHS[id].relic + ' · ' + DEPTHS[id].power)).join('')}</div>
      <h4 class="codex-sub">The eighteen Degrees</h4>
      <p>Complete the Ninth to open Degree I. A victory at your highest Degree opens the next for every board and device. The cabinet records each victory, even if you go Beyond.</p>
      <p><button type="button" class="key degree-codex" data-act="mastery"><span>Degrees &amp; mastery</span></button></p>
      <h4 class="codex-sub">Devices</h4>
      ${noted('devices', `
      <p>You choose a device with your board, and it stays for the whole Attempt.</p>`)}
      <div class="c-entries">${instruments}</div>`)}
    ${page('formations', `
      <p>Each formation starts at mastery I. A formation earns one practice each time it scores. Simple Mill gains a level every five completions. Perfect Ring gains a level every time it scores. Higher levels increase the bonus starting on your next action. There is no level limit. The Formation Ledger tracks all nine formations.</p>
      <p>${SCORING_GUIDE.priority}</p>
      <p>${SCORING_GUIDE.example}</p>
      <p>${SCORING_GUIDE.replay}</p>
      <p>Count each stone once. A Simple Mill, Restoration or Exchange scores its three stones. A Linked Mill includes the first touching mill in board order, for five stones. A Double Mill normally scores five, Reflection six, Bridge seven, Perfect Ring eight and Spectrum up to nine. Empty seats add no stones.</p>
      <p>Close a ring with an Eternal anywhere on it and the other seven stones each score again once. Gold on an older side pays $1 each time it scores. Crown, Moonstone and Eclipse need a newly formed line through them. Resonance alone gives no extra stone scores.</p>
      ${noted('formations-breakthrough', `
      <p>You can buy one study or Breakthrough per Workshop visit, even if you restock. A Standard Study ($4) raises mastery by one level. An Advanced Study ($8) raises it by three. A Breakthrough multiplies the score for that formation. Breakthroughs come in order, at mastery III, V and VII, and each replaces the last: ×2 ($8), ×3 ($12), ×4 ($16). On a mill it multiplies the whole mill, stones and bonus alike, once for each mill of a Double Mill. On Spectrum, Reflection or a Perfect Ring it multiplies the award. A study or a relic that raises mastery never takes away the practice you have earned.</p>`)}
      <p>Without a board award, check the line formations in order. Double Mill comes first, then Restoration, Exchange, Bridge, Linked Mill and Simple Mill. If you close two lines together and either is new this Measure, each line earns the Double Mill bonus. They share one practice. Two returning lines normally earn two Restorations and share one practice. A Bridge always joins the mills around it, so whatever reads a Linked Mill by its shape (${RELIC_DEFS['harmonic-crown'].name}, the Harmonic Seal) reads a Bridge as one, and an Exchange too when its new mill touches a standing mill.</p>
      <p>To make an Exchange, slide a stone out of a standing mill to form a mill on a line that has yet to score this Measure. A Bridge joins two mills that were apart; two mills already joined through others are one structure, and a mill between them is a Linked Mill.</p>
      <p>Each opposite pair can score Reflection once per Measure. A half turn around the center must carry one mill exactly onto the other. Neither may share a stone with another mill of its own color. A lone neighbor is fine. Both need the same ordinary color unless you have The Dichroscope. Wild stones take the color of their mill.</p>
      <p>Each Spectrum needs a standing red, blue and green mill. Once a line contributes to Spectrum, you need another line for that color. All lines become available again next Measure.</p>
      <p>Perfect Ring scores once per ring per Measure. If one action completes several patterns, only the highest scores. If they are the same formation, board order picks one. A pattern passed over is not used up. Break it and complete it again to score it. Completing a full ring never scores a Reflection on its own sides, even if the ring has already been paid.</p>
      <div class="c-entries">${formations}</div>`)}
    ${page('omens', codexOmens(met))}
    <div class="menu left">${keyButton('title', 'Close the Codex')}</div>
  </section></div>`;
}

/** Settings: two volumes, three switches. Everything here is cosmetic. */
/** Desktop only: the browser has a key of its own for it. */
function fullscreenKey(): string {
  return desktop() ? keyButton('set-fullscreen', fullscreenLabel()) : '';
}

/** Written again at every paint while the key is shown: the window also changes by its own keys, and a moment after it is asked. */
function fullscreenLabel(): string {
  return `Full screen: ${desktop()?.isFullscreen() ? 'on' : 'off'}`;
}

/** The painted edition is won: until it is, the engraved one has no other to offer. */
export const choosesEdition = ({ open }: Pick<Model, 'open'>): boolean => !(open && ENGRAVED && !open.painted);

function settingsMarkup(model: Model): string {
  return `<div class="screen desk"><section class="page single settings" aria-labelledby="settings-title">${ENGRAVED ? `<div class="settings-leaf" aria-hidden="true">${egSettingsPlate(model.musicSupplied, choosesEdition(model))}</div>` : ''}
    <p class="hand-eyebrow">The study</p>
    <h2 class="manuscript-title" id="settings-title" tabindex="-1">Settings</h2>
    ${LOOK_NEW ? codexArt('head-settings', 'settings-head') : ''}
    ${updateSettings()}
    ${settingsControls(model)}
    ${choosesEdition(model) ? editionSetting() : ''}
    <div class="menu left">${keyButton('title', 'Return to the study')}</div>
    <div class="menu left extras">${keyButton('credits', 'Credits')}${fullscreenKey()}${desktop() ? keyButton('quit-game', 'Quit') : ''}</div>
  </section></div>`;
}

/**
 * The other edition: the same game, its pictures painted or printed as engravings. Offered from the
 * study only, as changing it opens the game afresh. Settings, the rooms earned and the Omens met are
 * read from the same place by both.
 */
function editionSetting(): string {
  const other = otherEdition(EDITION, balanceId === DEFAULT_BALANCE ? undefined : balanceId);
  const note = ENGRAVED
    ? 'This is the engraved edition, every picture printed in ink. The painted edition is the same game in color. Settings, rooms and Omens met carry over.'
    : 'The same game, with every picture printed in ink as an engraving. Settings, rooms and Omens met carry over.';
  return `<div class="setting edition-setting">
      <span class="setting-label">Edition</span>
      <a class="toggle edition-link" href="${other.href}">Open ${other.name}</a>
      <p class="setting-note">${note}</p>
    </div>`;
}

/** The menu raised with Escape over the table: resume, settings, or leave for the study. */
export function pauseMarkup(model: Model): string {
  const page = (kind: string, title: string, body: string) => `<section class="page single pause-page ${kind}" role="dialog" aria-modal="true" aria-labelledby="pause-title">
    <h2 class="manuscript-title" id="pause-title">${title}</h2>
    ${body}
  </section>`;
  if (model.menu === 'settings') {
    return page('settings', 'Settings', `${ENGRAVED ? `<div class="settings-leaf" aria-hidden="true">${egPauseSettingsLeaf(model.musicSupplied)}</div>` : ''}${updateSettings()}${settingsControls(model)}
    <div class="menu left">${keyButton('menu-main', 'Back')}</div>${desktop() ? `<div class="menu left extras">${fullscreenKey()}</div>` : ''}`);
  }
  if (model.menu === 'leave') {
    return page('pause-leave', 'Return to the study?', `${ENGRAVED ? `<div class="leave-leaf" aria-hidden="true">${egLeaveLeaf()}</div>` : ''}<p class="pause-note">This Attempt ends here and cannot be resumed.</p>
    <div class="menu">${keyButton('menu-main', 'Back', 'gilt')}${keyButton('menu-leave-confirm', 'End the Attempt')}</div>`);
  }
  return page('pause-main', 'Paused', `${ENGRAVED ? `<div class="pause-leaf" aria-hidden="true">${egPauseLeaf()}</div>` : ''}<div class="menu">
      ${keyButton('menu-resume', 'Resume', 'gilt')}
      ${keyButton('menu-settings', 'Settings')}
      ${model.phase === 'playing' || model.phase === 'shop' ? keyButton('save-quit', 'Save and Quit') : ''}
      ${keyButton('menu-leave', 'Abandon Attempt')}
    </div>`);
}

function settingsControls(model: Model): string {
  const slider = (kind: 'music' | 'effects', label: string, note: string) => {
    const value = Math.round(model.settings[kind] * 100);
    return `<div class="setting">
      <label for="set-${kind}">${label}</label>
      <input id="set-${kind}" type="range" min="0" max="100" step="5" value="${value}" data-level="${kind}" aria-describedby="set-${kind}-note" />
      <output for="set-${kind}">${value}%</output>
      <p class="setting-note" id="set-${kind}-note">${note}</p>
    </div>`;
  };
  const toggle = (act: string, label: string, on: boolean, onText: string, offText: string, note: string) => `<div class="setting">
      <span class="setting-label" id="${act}-label">${label}</span>
      <button type="button" class="toggle${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}" aria-labelledby="${act}-label ${act}-state"><span id="${act}-state">${on ? onText : offText}</span></button>
      <p class="setting-note">${note}</p>
    </div>`;
  return `${model.musicSupplied ? slider('music', 'Music', 'Music in the study, at the table and in the Workshop.') : `<div class="setting">
      <span class="setting-label">Music</span>
      <p class="setting-note">No accompaniment was supplied with this copy. What you hear is the stones, the strings and the room.</p>
    </div>`}
    ${slider('effects', 'Sound effects', 'Stones, strings, the bag, the Workshop.')}
    ${toggle('set-mute', 'Sound', !model.muted, 'On', 'Off', 'Switch music and effects on or off together.')}
    <div class="setting">
      <span class="setting-label" id="tempo-label">Tempo</span>
      <div class="tempo-choice" role="radiogroup" aria-labelledby="tempo-label">${TEMPOS.map((tempo) => `<button type="button" class="toggle${model.tempo === tempo ? ' on' : ''}" role="radio" aria-checked="${model.tempo === tempo}" data-act="set-tempo" data-tempo="${tempo}"><span>${TEMPO_NAMES[tempo]}</span></button>`).join('')}</div>
      <p class="setting-note">Space, Enter or a tap on the table finishes scoring.</p>
    </div>
    ${toggle('set-quick', 'Quick attempts', model.settings.quickAttempts, 'On', 'Off', 'Skip repeat openings and shorten Workshop transitions.')}
    ${toggle('set-still', 'Reduced motion', model.settings.still, 'On', 'Off', 'Steadies the candle and stills the room. Your system’s reduced motion setting also applies.')}
    ${workshopSetting(model)}`;
}

/**
 * Which room the Workshop is set out in: the laboratory, and each room earned since, by what it survived.
 * Keep the closed rooms anonymous until they are earned.
 */
function workshopSetting(model: Model): string {
  const rooms = model.workshops.map(({ id, earned }) => {
    const info = THEME_INFO[id];
    const on = model.workshop === id;
    return earned
      ? `<button type="button" class="room-choice${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-act="set-workshop" data-workshop="${id}"><b>${info.name}</b><span>${info.place}</span></button>`
      : `<button type="button" class="room-choice closed" role="radio" aria-checked="false" aria-disabled="true" aria-label="Locked room" disabled><b>${UNKNOWN}</b></button>`;
  }).join('');
  return `<div class="setting workshop-setting">
      <span class="setting-label" id="workshop-label">Workshop</span>
      <div class="room-choices" role="radiogroup" aria-labelledby="workshop-label">${rooms}</div>
      <p class="setting-note">The Shopkeeper takes his wares with him. A room you earn stays open for every Attempt.</p>
    </div>`;
}

/** The engraved edition's plate II, drawn once: it does not change while the game is played. */
let tableLeafCache = '';
function tableLeaf(): string {
  tableLeafCache ||= egTablePlate();
  return tableLeafCache;
}

function playMarkup(model: Model): string {
  // Drawn at rest: `moveRings` carries The Firmament's sockets to where they stand.
  const geometry = boardOf(model.boardId);
  const seats = geometry.points.map((point) => `<button type="button" class="seat" data-act="seat" data-tip="position" data-pos="${point.id}" data-ring="${point.ring}" style="left:${point.x}%;top:${point.y}%" aria-label="Point ${point.id + 1}">${seatArt(point.id)}</button>`).join('');
  const cues = geometry.points.map(point => `<svg class="point-cue" data-cue="" data-ring="${point.ring}" style="left:${point.x}%;top:${point.y}%" viewBox="0 0 20 20">
    <circle cx="10" cy="10" r="9"/><path class="yes" d="M5 10l3.4 3.5L15 6.4"/><path class="no" d="M6 6l8 8M6 14l8-8"/>
  </svg>`).join('');
  const rivets = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((at, i) => `<i class="rivet ${at}" style="--d:${(i * 0.37) % 1.9}s">${rivet(i)}</i>`).join('');
  // The new look: the case is a fitted box, and each flank holds three compartments that line up across the board.
  const well = (name: string, inner: string) => (LOOK_NEW ? `<div class="well well-${name}">${inner}</div>` : inner);
  return `<div class="world" id="world" data-at="table"><div class="track">
  ${denMarkup(model.workshop)}
  <div class="table" data-strain="0">
    ${tableProps(12, LOOK_NEW)}
    <div class="instrument">
      ${ENGRAVED ? `<div class="table-leaf" aria-hidden="true">${tableLeaf()}</div>` : ''}
      ${LOOK_NEW ? `${caseLight()}${caseProps()}` : ''}
      <div class="omen-scene" aria-hidden="true"></div>
      <header class="pediment">
        <div class="gauge tally">
          ${tallyDial()}
          <div class="odometer"><b id="score">0</b><span><i>of</i> <span id="target">${targetForRound(1)}</span></span><button type="button" class="reckon-slip" id="reckon-slip" data-act="reckoning" aria-haspopup="dialog" hidden><i>&nbsp;</i> <b>&nbsp;</b></button></div>
          <span class="gauge-label">Score</span>
        </div>
        <div class="crest">
          ${LOOK_NEW ? plaqueArt() : sunburst()}
          ${wordmark()}
          <p class="maker" id="maker">${geometry.name}</p>
          <div class="grille" id="grille">${grilleArt()}</div>
        </div>
        <div class="gauge composure">
          ${composureDial()}
          <span class="gauge-label" title="Music and animation intensity. This does not affect scoring.">Intensity</span>
          <b id="composure" class="composure-word">Minimal</b>
        </div>
        <button type="button" class="degree-live" data-act="degrees" aria-haspopup="dialog" hidden></button>
      </header>
      <div class="works">
        <aside class="flank left">
          ${well('measure', `<div class="measure-disc" id="measure-disc" role="group" aria-label="Measure I of nine">${measureDial()}<span class="label">Measure</span><b id="round">I</b><div class="disc-signs" id="disc-signs"></div></div>
          <button type="button" class="challenge-plate" id="challenge-plate" data-act="inspect" data-tip="challenge" hidden></button>
          <div class="pegboard"><span class="label">Actions <b id="actions" class="actions">${actionsForRound(1)}</b></span><div class="pegs" id="pegs"></div></div>`)}
          ${well('means', `<div class="purse"><span class="label">Purse</span><div class="purse-row"><div class="coin-pile" id="coins"></div><b id="money" class="money">$6</b></div></div>
          <button type="button" class="bag-key" id="bag-btn" data-act="bag" aria-label="Inspect the bag">${LOOK_NEW ? stoneBag() : pouch()}<span><b id="bag-count">11</b> in the bag</span></button>`)}
          ${well('tool', `<div class="fitting-mount" id="fitting" data-tip="instrument" tabindex="0" role="group"></div>
          <div class="cog" id="cog">${cog()}</div>`)}
        </aside>
        <div class="stage">
          <div class="frame">
            <div class="board-omen" id="board-omen" aria-hidden="true" hidden></div>
            <div class="frame-wear" id="frame-wear" aria-hidden="true"></div>
            ${LOOK_NEW ? bezelRub() : ''}
            ${crackArt()}
            ${rivets}
            ${bridgeMarkup()}
            <canvas class="ripples" id="ripples" aria-hidden="true"></canvas>
            <div class="hitflash" id="hitflash" aria-hidden="true"></div>
            <div class="face board-${geometry.id}">
              <div class="omen-ghost" id="omen-ghost" aria-hidden="true"></div>
              <svg class="board-svg" viewBox="0 0 100 100" aria-hidden="true">${faceArt(geometry)}${geometry.id === 'classic' ? cornerInlay() : ''}<g class="wear-layer" id="wear-layer"></g>${millLines(geometry)}</svg>
              <canvas class="strings" id="strings" aria-hidden="true"></canvas>
              <div class="seats">${seats}</div>
              <p class="hush-text" id="score-said" role="status"></p>
              <p class="entry-note" id="entry-note" role="status" aria-live="polite" hidden></p>
              <div class="marks" id="marks"></div>
              <div class="auspices" id="auspices"></div>
              <svg class="relic-lines" id="relic-lines" viewBox="0 0 100 100" aria-hidden="true"></svg>
              <div class="reflections" id="reflections" aria-hidden="true"></div>
              <div class="ink" id="ink" aria-hidden="true"></div>
              <button type="button" class="loan-key" id="loan-key" data-act="case" aria-haspopup="dialog" hidden></button>
              <div class="pieces"></div>
              <div class="invert-ghosts" id="invert-ghosts" aria-hidden="true" hidden></div>
              <div class="turn-ghosts" id="turn-ghosts" aria-hidden="true" hidden></div>
              ${model.boardId === 'firmament' ? '<p class="hush-text" id="turn-note" role="status"></p>' : ''}
              <svg class="challenge-layer" id="challenge-layer" viewBox="0 0 100 100" aria-hidden="true"></svg>
              ${ENGRAVED ? '<div class="score-pins" aria-hidden="true"></div>' : ''}
              <div class="preview-stone" hidden></div>
              <div class="point-cues" data-engraved aria-hidden="true"><i class="point-cursor"></i>${cues}</div>
              <div class="forecast" hidden></div>
              <div class="floats"></div>
              ${ENGRAVED ? '<div class="victory-sun" aria-hidden="true" hidden></div>' : ''}
              <div class="banner" hidden>${ENGRAVED ? '<span class="victory-title" hidden></span>' : ''}<span class="shout"></span><span class="banner-note" hidden></span><span class="score-receipt" hidden><i>“That one goes in the book.”</i><span></span></span></div>
              <p class="quip" hidden></p>
            </div>
            <div class="measure-record" id="measure-record" hidden></div>
          </div>
          <p class="hurry-hint" id="hurry-hint" hidden>Space, Enter or a press on the table hurries this action</p>
          <div class="relic-tray" id="relic-tray" role="group" aria-label="Relic keys" hidden></div>
        </div>
        <aside class="flank right">
          ${well('hand', `<div class="drawer">
            <span class="label">Your hand</span>
            <div class="trough"><div class="hand" id="hand"></div></div>
            ${keyButton('discard', 'Discard', '', 'discard')}
            <button type="button" class="pile-key" id="pile-key" data-act="pile" hidden title="Open the bag at the discard pile"><span>Discard pile <b id="pile-count">0</b></span></button>
          </div>`)}
          ${well('relics', `<div class="relic-rack"><button type="button" class="rack-head" data-act="case" id="case-key" aria-haspopup="dialog" title="Open the case: every relic you own, and what each does"><span class="label">Relics</span><span class="rack-count" id="relic-count"></span></button><button type="button" id="rack-starter" data-act="case" hidden></button><div class="medals" id="relics"></div><button type="button" class="rack-more" data-act="case" id="rack-more" aria-haspopup="dialog" hidden>the rest are in the case</button></div>`)}
          ${well('keys', `<div class="flank-keys">
            <button type="button" class="key book-key" data-act="ledger">${notebookIcon()}<span>Ledger</span></button>
            ${keyButton('pause', 'Pause', 'table-pause')}
            <button type="button" class="key quiet-key" data-act="mute"><span>Sound on</span></button>
            <button type="button" class="key quiet-key" data-act="pace" title="How quickly each turn is played out"><span>Tempo</span></button>
            <button type="button" class="key gilt" id="end-round" data-act="end-round" hidden><span>End Measure</span></button>
          </div>`)}
        </aside>
      </div>
      ${ENGRAVED ? '<div class="score-card score-preview" hidden></div><div class="table-foot" hidden></div>' : ''}
    </div>
  </div>
  </div><div class="veil" id="veil" aria-hidden="true" hidden></div></div>
  <div class="reveal" id="reveal" data-act="reveal" hidden></div>
  <div class="omen-intro" id="omen-intro" hidden></div>
  <div class="overlay" id="overlay" data-act="backdrop" hidden></div>`;
}

/* ───────────────────────── the cabinet ───────────────────────── */

/**
 * The line under each drawer: the chosen board's points and lines, and the chosen device's rule, or,
 * while a slot is pointed at or focused, that one in its place, so two can be compared without
 * choosing either. Every alternative is stacked in the same cell, so the longest sizes the line and
 * nothing below it moves; only the one shown is read aloud.
 */
function cabinetNote(kind: 'board' | 'instrument', shown: string, previewing: boolean, open?: Opened): string {
  const { boards, devices } = cabinetIds();
  const ids: readonly string[] = kind === 'board' ? boards.filter(id => !isLocked(open?.boards, id)) : devices.filter(id => !isLocked(open?.devices, id));
  return ids.map((id) => {
    const active = id === shown;
    const name = kind === 'board' ? boardOf(id as BoardId).name : INSTRUMENT_DEFS[id as InstrumentId].name;
    const board = kind === 'board' ? boardOf(id as BoardId) : null;
    const body = board
      ? `${board.points.length} points · ${board.mills.length} lines${id === 'ascetic' || id === 'fractured' || id === 'firmament' ? ' · ' + board.blurb : ''}`
      : INSTRUMENT_DEFS[id as InstrumentId].ability;
    return `<p class="drawer-note${active && previewing ? ' looking' : ''}" aria-hidden="${!active}"><b>${name}</b> ${body}</p>`;
  }).join('');
}

/** Before a run: two drawers, the board plates and the devices, each in its own felt slot. */
function cabinetMarkup(model: Model): string {
  const { boards, devices } = cabinetIds();
  const plates = boards.map((id, i) => {
    if (isLocked(model.open?.boards, id)) return lockedSlot({ board: id }, i);
    const chosen = id === model.choice.board;
    return `<button type="button" class="slot plate-slot${chosen ? ' chosen' : ''}" data-act="choose-board" data-board="${id}" aria-pressed="${chosen}" style="--i:${i}">
      <span class="slot-art">${boardPlate(boardOf(id), i + 2)}</span>
      <b>${boardOf(id).name}</b>${model.degrees ? badge(bestMark(model.degrees.book, id)) : ''}
    </button>`;
  }).join('');
  // All nine stars lit, there is something behind the six boards.
  const disc = allLit() && !boards.includes('firmament');
  const back = disc ? `<button type="button" class="slot plate-slot disc-slot" data-act="sky-disc" style="--i:${boards.length}"><span class="slot-art">${discMark()}</span><b>A brass disc</b></button>` : '';
  const tools = devices.map((id, i) => {
    if (isLocked(model.open?.devices, id)) return lockedSlot({ device: id }, i);
    const chosen = id === model.choice.instrument;
    return `<button type="button" class="slot tool-slot${chosen ? ' chosen' : ''}" data-act="choose-instrument" data-instrument="${id}" aria-pressed="${chosen}" style="--i:${i}">
      <span class="slot-art">${ENGRAVED ? egDevice(id) : instrumentArt(id, i + 3)}</span>
      <b>${INSTRUMENT_DEFS[id].name}</b>${model.degrees ? badge(bestMark(model.degrees.book, undefined, id)) : ''}
    </button>`;
  }).join('');
  // The engraved edition lays the preparation on its plate V, the running head and the title set apart.
  const head = ENGRAVED
    ? '<span class="cabinet-run">Preparation:</span> <span class="cabinet-title">Pick a board and a device.</span>'
    : '<span>Preparation:</span> Pick a board and a device.';
  return `<div class="screen cabinet-screen"><section class="cabinet" aria-labelledby="cabinet-title">
    ${ENGRAVED ? `<div class="prep-leaf" aria-hidden="true">${egPreparationPlate()}</div>` : ''}
    <h1 class="cabinet-head" id="cabinet-title" tabindex="-1">${head}</h1>
    <div class="cabinet-bay">
      <div class="drawer-col" role="group" aria-label="Board">
        <div class="slots plates${boards.length > 6 || disc ? ' more' : ''}">${plates}${back}</div>
        <div class="drawer-notes" id="board-note" aria-live="polite">${cabinetNote('board', model.choice.board, false, model.open)}</div>
      </div>
      <div class="drawer-col" role="group" aria-label="Device">
        <div class="slots tools${devices.length > 6 ? ' more' : ''}">${tools}</div>
        <div class="drawer-notes" id="device-note" aria-live="polite">${cabinetNote('instrument', model.choice.instrument, false, model.open)}</div>
      </div>
    </div>
    <div class="menu">
      ${keyButton('title', 'Return to the study')}
      <button type="button" data-act="degrees" aria-haspopup="dialog" class="degree-key"></button>
      ${keyButton('begin-chosen', model.quickStart ? 'Begin Measure I' : 'Open the bag', 'gilt')}
    </div>
  </section></div>`;
}

/* ───────────────────────── the reveal ───────────────────────── */

/** The order the stones tumble out: one colour after another, oxblood first. */
export function revealOrder(stones: Stone[]): Stone[] {
  return revealGroups(stones).flatMap((group) => group.placed.map((placed) => placed.stone));
}

function revealGroups(stones: Stone[]) {
  const colors: Color[] = ['red', 'blue', 'green', 'prismatic'];
  const anchors = stones.some(s => s.color === 'prismatic') ? [15, 41, 67, 89] : [17, 50, 83];
  return colors.map((color, index) => {
    const group = stones.filter((stone) => stone.color === color).sort((a, b) => a.id.localeCompare(b.id));
    const columns = Math.min(3, Math.max(1, group.length));
    const rows = Math.ceil(group.length / columns) || 1;
    const placed = group.map((stone, slot) => {
      const row = Math.floor(slot / columns);
      const col = slot % columns;
      const inRow = Math.min(columns, group.length - row * columns);
      return {
        stone,
        x: anchors[index] + (col - (inRow - 1) / 2) * 8.25,
        y: 52 + (row - (rows - 1) / 2) * 20,
      };
    });
    return { color, count: group.length, anchor: anchors[index], placed };
  }).filter((group) => group.count > 0);
}

/** The pouch is upended over the baize and the run's stones spill out in heaps. */
function revealMarkup(stones: Stone[], boardId: BoardId, instrumentId: InstrumentId, keepsake?: RelicId, measure?: ChallengeModel['measure']): string {
  const groups = revealGroups(stones);
  const sequence = revealOrder(stones);
  const order = new Map(sequence.map((stone, index) => [stone.id, index]));
  const chips = groups.flatMap((group) => group.placed.map(({ stone, x, y }) => {
    const emerge = order.get(stone.id) ?? 0;
    const spin = ((emerge % 7) - 3) * 16;
    const rarity = stone.rarity ?? rarityOf(intrinsicOf(stone));
    return `<span class="spilled ${rarity}" data-act="inspect" ${stoneAttrs(stone)} style="left:${x}%;top:${y}%;--x:${x.toFixed(1)};--y:${y.toFixed(1)};--spin:${spin}deg;--delay:${(0.52 + emerge * 0.09).toFixed(2)}s">${stoneSvg(stone)}</span>`;
  })).join('');
  const counts = groups.map((group) => `<p class="heap-count" style="left:${group.anchor}%"><b>${group.count}</b><span>${colorName(group.color)}</span></p>`).join('');
  const rare = stones.filter((stone) => (stone.rarity ?? rarityOf(intrinsicOf(stone))) !== 'common');
  const notable = rare.length
    ? `Of note: ${rare.map((stone) => `${natureName(stone).toLowerCase()} (${colorName(stone.color)})`).join(', ')}.`
    : 'All your starting stones are common.';
  // The engraved edition lays the bag opened on a leaf of its own, over plate II.
  return `<div class="baize">
    ${ENGRAVED ? `<div class="reveal-leaf" aria-hidden="true">${egRevealLeaf(Boolean(keepsake))}</div>` : ''}
    <p class="hand-eyebrow">${boardOf(boardId).name} · ${INSTRUMENT_DEFS[instrumentId].name}</p>
    <h2 class="hand-title">The bag, opened${underline(31)}</h2>
    <div class="opening-deal"><div class="opening-bag">
    <div class="spill">
      <div class="upended">${LOOK_NEW ? stoneBag(9) : pouch(9)}</div>
      ${chips}
      ${counts}
    </div>
    <p class="hand-note">${stones.length} stones. ${notable}</p>
    </div>
    <div class="opening-info">
      ${keepsakeMarkup(keepsake)}
      ${measure?.afflictions.length ? `<p class="opening-puzzle"><b>Measure I · Afflictions</b>${measure.afflictions.map(kind => AFFLICTION_DEFS[kind].name).join(' · ')}</p>` : ''}
    </div></div>
    <div class="menu">${keyButton('begin-run', 'Begin Measure I', 'gilt')}</div>
  </div>`;
}

function keepsakeMarkup(id?: RelicId): string {
  if (!id) return '';
  const relic = RELIC_DEFS[id];
  return `<div class="keepsakes">
    <span class="keepsake-medal">${relicMedallion(id)}</span>
    <small>Starting relic · ${relic.rarity}</small>
    <b>${relic.name}</b>
    <span>${relic.effect}</span>
  </div>`;
}

function bridgeMarkup(): string {
  // Hairlines rather than SVG lines: when they ring, each moves as its own small layer and asks for no layout.
  const wires = [0, 1, 2, 3, 4, 5].map((i) => `<i class="bw" style="--k:${i}"></i>`).join('');
  return `<div class="bridge" id="bridge" data-grade="0" title="Lines connected in a row. The Crescendo is music only: it never changes a score." hidden>
    <div class="bridge-plate">
      <span class="bridge-wires" aria-hidden="true">${wires}</span>
      <span class="bridge-label">Crescendo</span><b class="bridge-count" id="chain">2</b><span class="bridge-unit">notes</span>
    </div>
    <span class="bridge-held" id="held"></span>
  </div>`;
}

/** Mills standing on the board right now: three stones of one colour on a line. */
function standingMills(model: Model, geometry: BoardGeometry): number[] {
  const measure = model.challenge.measure;
  const rules = suppressionFor(measure);
  // Read as scoring reads it: glass tints the stones on it, and a naturally prismatic one stays wild.
  const stain = measure?.stained ?? [];
  const wilds = stain.length ? [...model.wilds, ...stainedWilds(model.board, stain)] : model.wilds;
  return completeMillIds(tintBoard(activeBoard(model.board, model.challenge.closed), stain), rules.engravings ? undefined : model.engravings, geometry,
    wilds, !rules.relics && atWork(model).includes('trinity'),
    !rules.inscriptions, measure?.dormant);
}

interface Ring {
  x: number;
  y: number;
  radius: number;
  ink: string;
  start: number;
  path: Path2D;
}

interface Wire {
  trace: number;
  a: { x: number; y: number };
  dx: number;
  dy: number;
  nx: number;
  ny: number;
  amp: number;
  tau: number;
  life: number;
  base: number;
  modes: [number, number, number][];
  start: number;
  sympathetic: boolean;
  /** Set for an arc of a ring: a quarter of the circle, clockwise from its first point. */
  arc?: { radius: number; from: number };
}

/** A place along a string, from its first pin to its last, and the way it is plucked there. */
function stringAt(w: Wire, s: number): { x: number; y: number; nx: number; ny: number } {
  if (!w.arc) return { x: w.a.x + w.dx * s, y: w.a.y + w.dy * s, nx: w.nx, ny: w.ny };
  const angle = w.arc.from + s * Math.PI / 2;
  const nx = Math.cos(angle);
  const ny = Math.sin(angle);
  return { x: 50 + nx * w.arc.radius, y: 50 + ny * w.arc.radius, nx, ny };
}

/** Points along a string. Fewer than before: the eye reads 28 segments as a curve at this size. */
const STRING_STEPS = 28;
/** sin(m·π·u) at each point for the first three modes, where u runs 0→1 over each half of the string. */
const SINES: number[][] = [1, 2, 3].map((m) => Array.from({ length: STRING_STEPS + 1 }, (_, i) => {
  const s = i / STRING_STEPS;
  const u = s < 0.5 ? s * 2 : (s - 0.5) * 2;
  return Math.sin(m * Math.PI * u);
}));

function chainTitle(chain: number): string {
  const reached = MILESTONES.filter((milestone) => chain >= milestone.at);
  return reached.length ? reached[reached.length - 1].name : '';
}

/**
 * The record of an Attempt, kept on the closing page, laid out to be read at a glance on one screen:
 * the board and device, four headline figures, a ledger of the smaller counts, what was notable,
 * and the relics as small medallions.
 */
export function recordMarkup(model: Model, stats: RunStats): string {
  const measure = stats.round > 9 || stats.endless ? `${roman(stats.round)} <small>beyond the Ninth</small>` : roman(stats.round);
  const medals = [
    ...[...new Set(stats.relics)].map((id) => {
      const count = copies(stats.relics, id);
      return `<span class="medal" data-tip="relic" data-relic="${id}"${count > 1 ? ` data-copies="${count}"` : ''} tabindex="0" role="img" aria-label="${medalLabel(id, false, undefined, count)}">${relicMedallion(id)}</span>`;
    }),
    ...(stats.treasures ?? []).map((id) => `<span class="medal" data-tip="treasure" data-depth="${id}" tabindex="0" role="img" aria-label="${DEPTHS[id].relic}, exclusive">${treasureArt(id)}</span>`),
  ];
  const relics = medals.length ? `<div class="relic-row">${medals.join('')}</div>` : '<p class="fine">None</p>';
  const ledger: [string, string][] = [
    ['Mills', String(stats.mills)],
    ['Double mills', String(stats.doubles)],
    ['Purse', `$${stats.money}`],
    ['Stones owned', String(stats.stones)],
    ['Inscriptions cut', String(stats.inscriptions)],
    ['Engravings cut', String(stats.engravings)],
  ];
  if (stats.victory) ledger.push([`The Final Omen${(model.challenge.ended?.omens.length ?? 0) > 1 ? 's' : ''}`, stats.finalOmen ? 'Overcome' : '—']);
  const best = stats.bestStone;
  const cuts = best ? enhancementsOf(best).length : 0;
  // Keep the full stone available on inspection. A single stack can have dozens of cuts.
  const name = !best ? '' : cuts < 2 ? stoneLabel(best)
    : `${natureName(best)} · ${cuts} inscriptions`;
  const notes = [
    `<p class="record-note cert-resonance"><span>Longest crescendo</span> <b>${stats.chain} ${stats.chain === 1 ? 'note' : 'notes'}</b> <i>${chainTitle(stats.chain)}</i></p>`,
    best && best.baseValue > 10 ? `<div class="record-note record-stone" ${stoneAttrs(best)} tabindex="0" aria-label="Most valuable stone, ${pickName(best)}">${stoneSvg(best)}<p><span>Most valuable stone</span><b>${name}</b> <i>base ${best.baseValue}</i></p></div>` : '',
    omenRecord(model, stats),
  ].filter(Boolean).join('');
  // A figure of eight characters or more is wider than its half of a phone's page.
  const wide = (points: Parameters<typeof formatPoints>[0]) => (formatPoints(points).length > 7 ? ` style="--digits:${formatPoints(points).length}"` : '');
  return `<p class="record-pair">${boardOf(model.boardId).name} <span>with</span> ${INSTRUMENT_DEFS[model.instrumentId].name}</p>
      <div class="stats record-figures">
        <div><span>Measure reached</span><strong style="--len:${numeralWidth(stats.round)}">${measure}</strong></div>
        <div><span>Total score</span><strong${wide(stats.runScore)} title="${fullPoints(stats.runScore)}">${formatPoints(stats.runScore)}</strong></div>
        <div>${model.reckoning
          ? `<button type="button" class="best-action" data-act="reckoning" aria-haspopup="dialog" aria-label="Inspect best action, ${fullPoints(stats.highest)} points"><span>Best action · View</span><strong${wide(stats.highest)} title="${fullPoints(stats.highest)}">${formatPoints(stats.highest)}</strong></button>`
          : `<span>Best action</span><strong${wide(stats.highest)} title="${fullPoints(stats.highest)}">${formatPoints(stats.highest)}</strong>`}</div>
        <div><span>Omens overcome</span><strong>${stats.omens}</strong></div>
      </div>
      <dl class="record-ledger">${ledger.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <div class="record-notes">${notes}</div>
      <div class="record-relics"><p class="cert-eyebrow small">Relics owned</p>${relics}</div>`;
}

/** Why the Attempt ended, said plainly and kindly: which Measure, what stopped it, how near it came. */
export function endingLine(stats: Pick<RunStats, 'round' | 'lastTarget' | 'lastScore' | 'ending' | 'descentEnding'>): string {
  if (stats.descentEnding) return stats.descentEnding;
  const reason = stats.ending === 'stuck' ? 'You had actions left but could not place, move or discard a stone.' : 'You ran out of actions.';
  const short = toBig(stats.lastTarget) - toBig(stats.lastScore);
  const gap = short > 0n ? `, ${formatPoints(short.toString())} ${short === 1n ? 'point' : 'points'} short` : '';
  return `Measure ${roman(stats.round)}. ${reason} You scored ${formatPoints(stats.lastScore)} of ${formatPoints(stats.lastTarget)}${gap}.`;
}

/** What the last Measure of the Attempt carried, for its record: the Omen or the Affliction it was played under. */
function omenRecord(model: Model, stats: RunStats): string {
  const ended = model.challenge.ended;
  if (ended?.kind === 'omen') {
    const s = ended.omens.length > 1 ? 's' : '';
    return `<div class="record-note record-omen">${ended.omens.map((id) => omenSign(id)).join('')}<p><span>${stats.victory ? `The last Omen${s}` : 'Under'}</span> <b>${ended.omens.map((id) => OMEN_DEFS[id].name).join(' and ')}</b>${ended.tier ? `<i>${OMEN_TIER_NAMES[ended.tier]}${s}</i>` : ''}</p></div>`;
  }
  if (ended?.kind === 'affliction' && !stats.victory) {
    const kinds = [...new Set(ended.afflictions)].map((kind) => AFFLICTION_DEFS[kind].name).join(', ');
    const severity = ended.severity === 'minor' ? 'a minor' : ended.severity === 'moderate' ? 'a moderate' : ended.severity === 'final' ? 'a final' : ended.severity === 'endless' ? 'an endless' : 'a severe';
    return `<p class="record-note record-affliction"><span>Under ${severity} Affliction</span> <b>${kinds}</b></p>`;
  }
  return '';
}

function endMarkup(model: Model): string {
  const stats = model.stats;
  if (!stats) return '';
  const lines = stats.victory ? VICTORY.lines : DEFEAT.lines;
  const keys = stats.victory
    ? `${keyButton('beyond', 'Proceed Beyond the Ninth', 'gilt')}${keyButton('title', 'Conclude Attempt')}`
    : `${model.lesson ? keyButton('first-lesson', 'Play lesson again', 'gilt') : keyButton('new-run', 'New Attempt', 'gilt')}${keyButton('title', 'Return to the study')}`;
  // Two pictures at the record's head, one either side of its title: the board fallen quiet (a bell tied up, a candle just out), or the Ninth complete (nine fires lit, and the lamp up the stair turned high).
  const pictures: [CodexArtId, CodexArtId] = stats.victory ? ['closing-fires', 'closing-lamp'] : [bellFinds().open ? 'closing-bell-free' : 'closing-bell', 'closing-candle'];
  const first = stats.victory ? codexArt(pictures[0], 'cert-picture cert-left')
    : `<button type="button" class="cert-picture cert-left bell-tag-key" data-act="bell-tag" aria-label="The bell by the board. Read its tag.">${codexArt(pictures[0])}</button>`;
  const corners = LOOK_NEW ? `<div class="cert-pictures">${first}${codexArt(pictures[1], 'cert-picture cert-right')}</div>` : '';
  // The engraved edition lays the record on its plate VI.
  return `<div class="screen desk end-screen"><section class="certificate ${stats.victory ? 'won' : 'lost'}${corners ? ' pictured' : ''}" aria-labelledby="end-title">
    ${ENGRAVED ? `<div class="record-leaf" aria-hidden="true">${egRecordPlate(stats.victory)}</div>` : ''}
    <div class="cert-border">
      <header class="cert-head">
        ${corners}
        <p class="cert-eyebrow">A record of the Attempt${model.degrees ? ' · ' + degreeName(model.degrees.level) : ''}${model.degrees?.unlocked ? ' · ' + degreeName(model.degrees.unlocked) + ' unlocked' : stats.victory && model.degrees?.level === LAST_DEGREE ? ' · All eighteen completed' : ''}${model.degrees?.unsaved ? ' · Unsaved' : ''}</p>
        <h2 class="cert-title" id="end-title" tabindex="-1">${stats.victory ? VICTORY.title : DEFEAT.title}</h2>
        ${stats.victory ? '' : `<p class="cert-why">${endingLine(stats)}</p>`}
        <p class="cert-line">${model.parting ?? lines.join(' ')}
          ${stats.victory && model.recordable ? '<button type="button" class="review-ninth" data-act="record-open">Study the final board</button>' : ''}</p>
      </header>
      ${recordMarkup(model, stats)}
      <div class="menu record-keys">
        ${keys}
        ${keyButton('keeper-book', stats.victory ? 'Read the ledger' : 'Review &amp; retry')}
        ${playlogButton(model)}
      </div>
      ${recordKey(model.strokes)}
      <p class="fine record-seed">Seed ${stats.seed}${balanceSeal()}</p>
    </div>
  </section></div>
  <div class="overlay" id="overlay" data-act="backdrop" hidden></div>`;
}

/** Offered on a playtest's record: copies a table of every Measure for the playtest report. */
function playlogButton(model: Model): string {
  return model.playlogShown ? keyButton('copy-playlog', playlogLabel(model)) : '';
}

function playlogLabel(model: Model): string {
  return model.playlog === 'copied' ? 'Notes copied' : model.playlog === 'failed' ? 'Notes are in the console' : 'Copy playtest notes';
}

/** A playtest chosen with ?balance= names its preset on the record, so a report says which numbers it was played under. */
function balanceSeal(): string {
  return balanceId === DEFAULT_BALANCE ? '' : ` · ${BALANCE.label} balance`;
}

/** Said once, between the Ninth and the first Measure after it. */
function beyondMarkup(): string {
  // The engraved edition lays the page on its plate IX.
  return `<div class="screen desk"><section class="page single opening beyond-page" aria-labelledby="beyond-title">${ENGRAVED ? `<div class="beyond-leaf" aria-hidden="true">${egBeyondPlate()}</div>` : ''}
    <p class="hand-eyebrow">After the Ninth</p>
    <h2 class="manuscript-title" id="beyond-title" tabindex="-1">${BEYOND.title}</h2>
    <div class="opening-emblem beyond-emblem">${emblem(9)}</div>
    <p class="opening-line">${BEYOND.line}</p>
    <p class="opening-line aside">Targets rise by 50% for X to XII, then each rise is 5 points steeper than the last (55%, 60% and so on). Your Attempt ends if you miss a target.</p>
    <div class="menu">${keyButton('endless', 'Go to the Workshop', 'gilt')}</div>
  </section></div>`;
}

/* ───────────────────────── the notebook ───────────────────────── */

const TEMPO_NAMES: Record<Tempo, string> = { measured: 'Measured', brisk: 'Brisk', immediate: 'Immediate' };
const TEMPO_NOTES: Record<Tempo, string> = {
  measured: 'Every stone, line and echo is played out in turn.',
  brisk: 'The same sequence, with shorter pauses.',
  immediate: 'Each action settles at once: one figure for each line, then the total.',
};

/** A figure on the reckoning: abbreviated when long, with every digit a hover away. */
function figure(value: bigint | string | number, sign = '+'): string {
  const raw = String(value);
  const negative = raw.startsWith('-');
  const exact = negative ? raw.slice(1) : raw;
  const mark = negative ? '−' : sign;
  return `<span class="fig" title="${mark}${fullPoints(exact)}">${mark}${formatPoints(exact)}</span>`;
}

function stoneName(stone: Stone | null | undefined): string {
  if (!stone) return 'a stone';
  // A ghost or a reflection has no nature to name: it is named for what it is, as its tip names it.
  if (stone.chalk) return 'the wild Chalk stone';
  if (stone.ink) return `the ${colorName(stone.color)} ink stone`;
  if (stone.id === 'depth-shadow') return `${DEPTHS.mirror.relic}’s ${colorName(stone.color)} copy`;
  if (stone.spectral) return stone.reflection ? `the ${colorName(stone.color)} reflection` : `${colorName(stone.color)} Phantom’s ghost`;
  return `${colorName(stone.color)} ${stoneLabel(stone)}`;
}

function lineName(color: MillColor): string {
  return color === 'trinity' ? `a ${RELIC_DEFS.trinity.name} line` : `a ${colorName(color)} line`;
}

/**
 * The reckoning sheet: how the last scoring action reached its total, written out like a sum
 * worked on paper. Read from the same beats the table played, so the two always agree.
 */
/** How closely the rack hangs its medallions, from roomy to dense. Columns are for the side rack. */
const RACK = [
  { name: 'roomy', upTo: 12, cols: 3 },
  { name: 'close', upTo: 20, cols: 4 },
  { name: 'packed', upTo: 40, cols: 5 },
  { name: 'dense', upTo: 48, cols: 6 },
  { name: 'minute', upTo: Infinity, cols: 7 },
] as const;

/**
 * What silences the relics now, if anything. Only the Measure in play does: over the record of a Measure
 * already kept they are in effect again, as the Ledger counts them, though the board is held as it stood.
 */
export function relicsQuiet(model: Pick<Model, 'phase' | 'challenge'>): string | null {
  return model.phase === 'playing' ? relicNote(model.challenge.measure) : null;
}

/** A target as The Unfinished Figure has it, when that is the Omen. */
const drawn = (model: Pick<Model, 'figure'>, target: string): string => (model.figure ? figureTarget(target, model.figure.count) : target);
/** What one more distinct line leaves of a Seal's target. A line of The Unfinished Figure takes off more. */
const nextTarget = (model: Model, lines: number): string =>
  formatPoints(drawn(model, openingTarget(model.round, model.degrees?.level, lines + 1))) + (model.figure && model.figure.count < 4 ? ' or less' : '');

/** The relics that can do anything now: all of them, or what The Borrowed Shelf has given back. */
export const atWork = (model: Pick<Model, 'relics' | 'loan'>): readonly RelicId[] => (model.loan ? model.relics.filter((id) => model.loan!.back.includes(id)) : model.relics);

/** The case, opened: every relic held, in the order it came, each with its rarity and state. When the exclusive ones came is not kept, so they stand last. */
export function caseMarkup(model: Model): string {
  const quiet = relicsQuiet(model);
  const counts = { common: 0, uncommon: 0, rare: 0, legendary: 0 };
  for (const id of model.relics) counts[RELIC_DEFS[id].rarity] += 1;
  const tally = (Object.keys(counts) as (keyof typeof counts)[])
    .filter((rarity) => counts[rarity] > 0)
    .map((rarity) => `<span class="rarity ${rarity}">${counts[rarity]} ${rarity}</span>`);
  const won = model.treasures ?? [];
  if (won.length) tally.push(`<span class="rarity">${won.length} exclusive</span>`);
  const stateNotes = (lent: boolean, spent: boolean, back: string, name: string) =>
    (lent ? `<p class="omen-note">Out on loan.</p>${model.loan!.owed ? `<button type="button" class="case-return" ${back}>Bring ${name} back</button>` : ''}` : '')
    + (spent ? '<p class="omen-note">Trigger spent for this Measure.</p>' : '');
  const entries = [...new Set(model.relics)].map((id) => {
    const def = RELIC_DEFS[id];
    const progress = ENGRAVED && !quiet && model.phase === 'playing' ? model.relicMarks?.[id]?.note : null;
    const lent = !!model.loan && !model.loan.back.includes(id);
    return `<li class="case-entry${quiet || lent ? ' quiet' : ''}" data-specimen="${id}">
      <span class="case-medal" style="${illumination(id,model)}">${collectionMedal(id)}</span>
      <div>${id === model.startingRelic ? '<strong class="case-starter">Starting relic</strong>' : ''}
        <h3>${stackName(def.name, copies(model.relics, id))} <span class="rarity ${def.rarity}">${def.rarity}</span></h3>
        <p>${quiet ? def.effect : relicRule(id, model)}</p>
        ${progress ? `<p class="case-progress">${progress}</p>` : ''}
        ${stateNotes(lent, !quiet && !!model.relicsSpent?.includes(id), `data-act="return-relic" data-relic="${id}"`, def.name)}
        ${flavor(RELIC_FLAVOR[id])}
      </div>
    </li>`;
  }).join('');
  const exclusive = won.map(id => {
    const t = DEPTHS[id];
    const lent = !!model.loan && !model.loan.treasures?.includes(id);
    const notes = stateNotes(lent, !quiet && !!model.treasuresSpent?.includes(id), `data-act="return-treasure" data-treasure="${id}"`, t.relic);
    return `<li class="case-entry${quiet || lent ? ' quiet' : ''}"><span class="case-medal dp-case">${treasureArt(id)}</span><div><h3>${t.relic} <span class="rarity">Exclusive</span></h3><p>${t.power}</p>${notes}<p class="flavor">${t.name}</p></div></li>`;
  }).join('');
  const count = model.relics.length + won.length;
  // The engraved edition lays the case on a catalog leaf of its own, over plate II.
  return `<div class="reckon-sheet case-sheet page" data-act="sheet" role="dialog" aria-modal="true" aria-labelledby="case-title">${ENGRAVED ? `<div class="case-leaf" aria-hidden="true">${egCaseLeaf()}</div>` : ''}
    <p class="hand-eyebrow">The case · ${count === 1 ? 'one relic' : `${count} relics`}, in the order they came${won.length && model.relics.length ? ', exclusive ones last' : ''}</p>
    <h2 class="hand-title" id="case-title">Relics</h2>
    ${tally.length ? `<p class="case-tally">${tally.join(' · ')}</p>` : ''}
    ${quiet ? `<p class="omen-note">${quiet}</p>` : ''}
    ${model.loan ? `<p class="omen-note">${loanLine(model.loan, new Set(model.relics).size + won.length)}</p>` : ''}
    ${count ? `<ol class="case-list"${ENGRAVED ? ' aria-labelledby="case-title"' : ''}>${entries}${exclusive}</ol>` : '<p class="hand-note">The case is empty. Relics are found in the Workshop.</p>'}
    <button type="button" class="ribbon" data-act="close-case">close the case</button>
  </div>`;
}

function explainTouch(touch: ScoreTouch): string {
  const notes = touch.notes.join(' · ');
  const steps = stoneSteps(touch);
  if (!steps.length) return notes;
  const sums = steps.map(step => `×${step.factor} = ${figure(step.value, '')}`).join(' → ');
  return `${notes}<br><strong>${figure(steps[0].before, '')} ${sums}</strong>`;
}

export function reckoningMarkup(record: Reckoned): string {
  const stoneAt = (pos: number | null) => (pos != null ? record.board[pos] : null);
  const stoneById = (id: string) => record.board.find((stone) => stone?.id === id) ?? null;
  // A Looking Glass's reflection scores as a stone but never stands on the board: it is named from its touch.
  const glass = ENGRAVING_DEFS['looking-glass'].name;
  const touchName = (touch: Extract<Beat, { kind: 'mill' }>['touches'][number]) => (!stoneAt(touch.position) && touch.stoneId.startsWith('glass-')
    ? `the ${colorName(touch.color)} reflection in the ${glass}`
    : stoneName(stoneAt(touch.position)));
  // The Returning Note plays a stone the scorer read there; an empty point on the board kept can only be a reflection.
  const playedName = (pos: number) => (stoneAt(pos) ? stoneName(stoneAt(pos)) : `the reflection in the ${glass}`);
  const rows: string[] = [];
  const lines = record.beats.filter(beat => beat.kind === 'mill');
  let lineIndex = 0;
  const kept: string[] = [];
  const temporary: string[] = [];
  const purse: string[] = [];
  let investment: Extract<Beat, { kind: 'growth' }>['investmentPaid'];
  const fates: string[] = [];
  const measure: string[] = [];
  const actions: string[] = [];
  for (const beat of record.beats) {
    switch (beat.kind) {
      case 'mill': {
        const stones = gather(beat.touches, 14).map(touch => {
          const sum = `<td class="sum">${figure(touch.amount)}</td>`;
          if (touch.count === 1) return `<tr class="${touch.quiet ? 'quiet' : ''}"><td class="who">${touchName(touch)}</td><td class="how">${explainTouch(touch)}</td>${sum}</tr>`;
          const plays = beat.touches.filter(play => play.stoneId === touch.stoneId)
            .map(play => `<li><span>${explainTouch(play)}</span>${figure(play.amount)}</li>`).join('');
          return `<tr><td colspan="2"><details class="r-plays"><summary>Point ${roman(touch.position + 1)} · ${touchName(touch)} · ${touch.count} plays</summary><ol>${plays}</ol></details></td>${sum}</tr>`;
        }).join('');
        const flats = beat.flats.filter(flat => flat.amount !== 0).map(flat => {
          const source = flat.relic ? 'Relic' : flat.label === beat.name || flat.label === FORMATION_DEFS[beat.formation].name
            ? 'Formation' : '';
          const tag = ENGRAVED && source ? `<small>${source}</small>` : '';
          return `<tr class="flat"><td colspan="2">${tag} ${flat.label}</td><td class="sum">${figure(flat.exact ?? flat.amount)}</td></tr>`;
        }).join('');
        const steps = cascadeOf(beat);
        const explain = ENGRAVED && steps.length > 1 && !beat.multipliers.some(mult => mult.factor === 1);
        const arithmetic = !explain && steps.length > 2
          ? `<tr class="sub"><td colspan="3">${figure(steps[0].value, '')} ${steps.slice(1).map(step => step.mark + ' ' + figure(step.value, '=')).join(' ')}</td></tr>`
          : '';
        const factor = explain ? steps.slice(1).map((step, i) => {
          const source = step.relic ? 'Relic' : step.breakthrough ? 'Formation' : step.kind === 'penalty' ? 'Omen' : '';
          const tag = source ? `<small>${source}</small>` : '';
          const round = step.kind === 'percent' ? ', rounded down' : '';
          return `<tr class="mult"><td colspan="2">${tag} ${step.label === beat.name + ' Breakthrough' ? 'Breakthrough' : step.label}${round}
            <b>${figure(steps[i].value, '')} ${step.mark}</b></td><td class="sum">${figure(step.value, '=')}</td></tr>`;
        }).join('') : beat.multipliers.map((mult) => `<tr class="mult"><td colspan="2">${bareLabel(mult.label)}</td><td class="sum">×${mult.factor}</td></tr>`).join('')
          + (beat.boost ? `<tr class="mult"><td colspan="2">${beat.boost.label}, rounded down</td><td class="sum">+${beat.boost.percent}%</td></tr>` : '')
          + beat.penalties.map((penalty) => `<tr class="mult"><td colspan="2">${penalty.replace(/ ×½$/, '')}</td><td class="sum">×½</td></tr>`).join('');
        const sub = factor ? `<tr class="sub"><td colspan="2">before multipliers</td><td class="sum">${figure(beat.raw, '=')}</td></tr>` : '';
        const number = ENGRAVED && lines.length > 1 ? `Line ${roman(++lineIndex)}` : '';
        const heading = number && BOARD_FORMATIONS.includes(beat.formation)
          ? number : [number, millHeading(beat)].filter(Boolean).join(' · ');
        const mastery = ENGRAVED && beat.mastery ? ` · Mastery ${roman(beat.mastery)}` : '';
        const shape = beat.formation === 'exchange' ? ', a stone slid from a standing mill' : beat.formation === 'bridge' ? ', joining two mills' : '';
        const again = beat.formation === 'restoration' ? ', formed again' : '';
        rows.push(`<li class="r-mill"><h3>${heading} <span>${lineName(beat.color)}${again}${shape}${mastery}</span></h3>
          <table>${stones}${flats}${sub}${factor}${arithmetic}<tr class="total"><td colspan="2">${BOARD_FORMATIONS.includes(beat.formation) ? STONE_SCORE : 'the line'}</td><td class="sum">${figure(beat.points)}</td></tr></table></li>`);
        break;
      }
      case 'formation': {
        const shape = beat.id !== 'reflection' ? '' : beat.mills.length === 3
          ? ': three lines, no stone shared' // A pre-Reflection receipt kept in an older Attempt.
          : beat.relics.includes('the-dichroscope') ? ' · The Dichroscope · opposite mills of different colors'
          : ': opposite mills of one color';
        const level = beat.mastery == null ? '' : `Mastery ${roman(beat.mastery)} · `;
        const math = beat.breakthrough > 1
          ? `<small>${level}${fullPoints(String(beat.base))} ×${beat.breakthrough} breakthrough</small>`
          : beat.mastery == null ? '' : ` · Mastery ${roman(beat.mastery)}`;
        const relics = ENGRAVED && beat.relics.length ? `<small>${beat.relics.map(id => RELIC_DEFS[id].name).join(' · ')}</small>` : '';
        rows.push(`<li class="r-plain"><span>${beat.name} award${shape}${math}${relics}</span>${figure(beat.points)}</li>`);
        break;
      }
      case 'resonance':
        rows.push(`<li class="r-plain"><span>${beat.aqueduct ? 'The Aqueduct · ' : beat.relics.includes('the-invisible-thread') ? 'The Invisible Thread · ' : ''}Resonance to ${lineName(beat.color)}, ${beat.distance} ${beat.distance === 1 ? 'step' : 'steps'} on, ${beat.retention}% retention</span>${figure(beat.points)}</li>`);
        if (beat.road > 0n) rows.push(`<li class="r-plain r-sub"><span>${RELIC_DEFS['the-long-road'].name}, on that line only</span>${figure(beat.road)}</li>`);
        break;
      case 'aftershock':
        rows.push(`<li class="r-plain"><span>${RELIC_DEFS.aftershock.name}: the farthest line again</span>${figure(beat.points)}</li>`);
        break;
      case 'equilibrium':
        measure.push(`<li>Equilibrium reached. Later scores this Measure are multiplied by ${EQUILIBRIUM_FACTOR}.</li>`);
        break;
      case 'bonus': {
        if (beat.relics.includes('equilibrium')) {
          const base = beat.points / BigInt(EQUILIBRIUM_FACTOR - 1);
          rows.push(`<li class="r-plain"><span>${beat.label}<small>${fullPoints(String(base))} ×${EQUILIBRIUM_FACTOR} = ${fullPoints(String(base + beat.points))} for the whole action</small></span>${figure(beat.points)}</li>`);
          break;
        }
        let replay = '';
        if (beat.label === RELIC_DEFS['the-returning-note'].name && beat.position != null) {
          // Older saved breakdowns carry only the exact award, always five times the replay.
          const base = beat.returningBase ?? beat.points / BigInt(RETURNING_NOTE_FACTOR);
          replay = `: ${playedName(beat.position)} plays once more<small>${fullPoints(String(base))} ×${RETURNING_NOTE_FACTOR} · outside the mill multipliers</small>`;
        }
        rows.push(`<li class="r-plain"><span>${beat.label}${beat.count > 1 ? `, ${beat.count} lines` : ''}${replay}</span>${figure(beat.points)}</li>`);
        break;
      }
      case 'instrument':
        rows.push(`<li class="r-plain"><span>${beat.label}, ${beat.mills.length} ${beat.mills.length === 1 ? 'line' : 'lines'}</span>${figure(beat.points)}</li>`);
        break;
      case 'growth':
        if (beat.investmentPaid) investment = beat.investmentPaid;
        for (const grown of beat.stones) {
          let who = stoneName(stoneById(grown.stoneId));
          if (grown.slot != null) {
            if (record.motion.kind !== 'discard') who = `Hand slot ${grown.slot + 1}`;
            else if (grown.stoneId !== record.motion.stoneId) who = 'The drawn stone';
            else who = grown.sources.some(source => source.label === RELIC_DEFS['the-pelican'].name) ? 'The returned stone' : 'The discarded stone';
          }
          const invested = grown.sources.find(source => source.label === 'Malachite');
          const base = grown.after - (invested?.amount ?? 0);
          const intermediate = invested && base !== grown.before ? `${base} → ` : '';
          const changes = grown.sources.filter(source => source !== invested)
            .map(source => `${source.label} ${source.amount > 0 ? '+' : ''}${source.amount}`);
          if (invested) changes.push(invested.amount === base ? 'Malachite ×2' : 'Malachite ×3');
          const gains = stoneById(grown.stoneId)?.spectral ? temporary : kept;
          gains.push(`<li><span>${who}: base ${grown.before} → ${intermediate}<b>${grown.after}</b></span><i>${changes.join(' · ')}</i></li>`);
        }
        for (const gain of beat.relicGains ?? []) {
          kept.push(`<li><span>${RELIC_DEFS[gain.relic].name}: +${gain.total - gain.amount} → <b>+${gain.total}</b> per mill or replay</span><i>relic</i></li>`);
        }
        break;
      case 'circlet':
      case 'compass':
        fates.push(`<li>${RELIC_DEFS[beat.kind === 'compass' ? 'the-compass' : 'the-circlet'].name} · ${beat.message}.</li>`);
        break;
      case 'phoenix':
        kept.push(`<li><span>${beat.returned.length === 1 ? 'One stone returned' : `${beat.returned.length} stones returned`} from the discard pile to the bag: base +${beat.amount} each</span><i>${RELIC_DEFS['the-phoenix'].name}</i></li>`);
        break;
      case 'painted':
        kept.push(`<li><span>${painterResult(beat.dye)}</span><i>${RELIC_DEFS.painter.name}</i></li>`);
        break;
      case 'brushed':
        fates.push(`<li>${RELIC_DEFS['the-limners-brush'].name} made the drawn stone wild until it is played.</li>`);
        break;
      case 'free':
        actions.push(`<li>${RELIC_DEFS['the-wastebasket'].name}: the discard cost no action.</li>`);
        break;
      case 'mastery':
        for (const gain of beat.practice) {
          const name = FORMATION_DEFS[gain.id].name;
          kept.push(gain.to > gain.from
            ? `<li><span>${name} mastery ${roman(gain.from)} → <b>${roman(gain.to)}</b></span><i>practice</i></li>`
            : `<li><span>${name}: practice ${gain.practice}/${gain.need} toward ${roman(practiceToward(beat, gain))}</span><i>practice</i></li>`);
        }
        for (const grant of beat.granted) {
          kept.push(`<li><span>${FORMATION_DEFS[grant.id].name} mastery ${roman(grant.from)} → <b>${roman(grant.to)}</b></span><i>${RELIC_DEFS[grant.relic].name}</i></li>`);
        }
        break;
      case 'money':
        purse.push(`<li><span>${beat.gains.map((gain) => `${gain.source} +$${gain.amount}`).join(', ')}</span><b>+$${beat.total}</b></li>`);
        break;
      case 'fate':
        for (const place of beat.spent) fates.push(`<li>${stoneName(stoneAt(place.position))} burnt out until the Measure ends.</li>`);
        for (const place of beat.absorbed) fates.push(`<li>${INTRINSIC_DEFS.eclipse.name} took in ${stoneName(stoneAt(place.position))} until the Measure ends.</li>`);
        for (const place of beat.fadedGhosts ?? []) fates.push(`<li>Unstable shattered ${stoneName(stoneAt(place.position))}.</li>`);
        for (const place of beat.shattered) fates.push(`<li>${stoneName(stoneAt(place.position))} shattered and ${beat.relics.includes('black-testament') ? 'will return next Measure' : 'is gone for the rest of this Attempt'}.</li>`);
        for (const place of beat.spared) fates.push(`<li>Sanctuary: ${stoneName(stoneAt(place.position))} stays on the board.</li>`);
        for (const place of beat.returned) fates.push(`<li>${RELIC_DEFS['second-life'].name} returned ${stoneName(stoneAt(place.position))}.</li>`);
        break;
      case 'silent':
        measure.push(`<li>The Omen stopped ${beat.lines.length === 1 ? 'one mill' : `${beat.lines.length} mills`} from scoring. ${beat.lines.length === 1 ? 'It still stands' : 'They still stand'}.</li>`);
        break;
      case 'seals':
        measure.push(`<li>${beat.opened.map((seal) => SEAL_DEFS[seal.kind].name).join(', ')} opened.</li>`);
        break;
      case 'geodes':
        for (const gem of beat.opened) kept.push(`<li><span>A Geode opened · <b>${geodeReward(gem)}</b></span><i>+${gem.amount} base</i></li>`);
        break;
      case 'cracked':
        measure.push(`<li>${beat.positions.length === 1 ? 'A Fracture cracked' : `${beat.positions.length} Fractures cracked`}.</li>`);
        break;
      case 'vanished':
        measure.push(`<li>${OMEN_DEFS.vanishing.name} sealed ${beat.positions.length === 1 ? 'a point' : `${beat.positions.length} points`}.</li>`);
        break;
      case 'auspice':
        for (const boon of beat.boons) {
          const def = AUSPICE_DEFS[boon.kind];
          (boon.actions > 0 ? actions : measure).push(`<li>The ${def.name} at point ${roman(boon.pos + 1)}: ${def.short}.</li>`);
        }
        break;
      case 'action':
        actions.push(`<li>${beat.source === 'automaton' ? 'The Automaton returned the action.' : beat.source === 'kaleidoscope' ? `${RELIC_DEFS['the-kaleidoscope'].name} gave ${beat.count} actions: red, blue and green discarded.` : `${RELIC_DEFS[beat.relics[0]].name} gave ${beat.count} more ${beat.count === 1 ? 'action' : 'actions'}.`}</li>`);
        break;
    }
  }
  if (investment) {
    const { count, cost, before, after } = investment;
    const quantity = count > 1 ? ` · ${count} stones at $${cost / count} each` : '';
    purse.push(`<li><span>Malachite investment${quantity}</span><b>−$${cost}</b></li>`,
      `<li><span>Purse at purchase</span><b>$${before} → $${after}</b></li>`);
  }
  const scored = record.beats.reduce((sum, beat) => sum + pointsOf(beat), 0n);
  const long = formatPoints(record.total) !== record.total;
  const section = (title: string, items: string[], kind: string) => (items.length ? `<h4>${title}</h4><ul class="${kind}">${items.join('')}</ul>` : '');
  const MOTIONS: Record<Reckoned['motion']['kind'], string> = {
    move: 'a stone moved', place: 'a stone placed', discard: 'a discard', exchange: 'The Lodestone', procession: 'The Procession',
    altar: 'The Sacrificial Altar', invert: 'The Smaragdine Tablet', transmute: 'The Great Work', retort: 'The Retort',
    pull: 'a stone pulled', wheel: 'Llull’s Wheels',
  };
  const motion = record.motion.inscription ? STONE_DEFS[record.motion.inscription].name : record.motion.engraving ? ENGRAVING_DEFS[record.motion.engraving].name : MOTIONS[record.motion.kind] ?? 'an action';
  const sums = ENGRAVED && lines.length > 1 && lines.reduce((n, line) => n + line.points, 0n) === scored
    ? lines.map((line, i) => [`Line ${roman(i + 1)}`, line.points] as const)
    : contributions(record);
  return `<div class="reckon-sheet page" data-act="sheet" role="dialog" aria-modal="true" aria-labelledby="reckon-title">
    <p class="hand-eyebrow">The reckoning · Measure ${roman(record.round)} · ${motion}</p>
    <h2 class="hand-title" id="reckon-title">${figure(scored)}</h2>
    <p class="reckon-sums">${sums.map(([name,value]) => `<span title="${fullPoints(value.toString())}">${name} ${formatPoints(value.toString())}</span>`).join(' + ')}</p>
    <p class="reckon-from">${ENGRAVED ? 'Measure score ' : ''}${figure(record.before, '')} → ${figure(record.after, '')}${long ? `<span class="reckon-full">+${fullPoints(record.total)} in full</span>` : ''}</p>
    ${rows.length ? `<ol class="reckon-lines">${rows.join('')}</ol>` : '<p class="hand-note">Nothing scored.</p>'}
    ${section('Until the ghost fades', temporary, 'reckon-kept')}
    ${section('Lasts for the rest of the Attempt', kept, 'reckon-kept')}
    ${section(investment ? 'Purse' : 'Money earned', purse, 'reckon-purse')}
    ${section('Stones', fates, 'reckon-notes')}
    ${section('The Measure', measure, 'reckon-notes')}
    ${section('Actions', actions, 'reckon-notes')}
    <p class="reckon-foot">The Crescendo is music only, and is never counted here.</p>
    <button type="button" class="ribbon" data-act="close-reckoning">close the sheet</button>
  </div>`;
}

/**
 * The record of a kept Measure, laid over its board: its target and score, its largest action
 * and its formations, and what it paid. Folded, a slip at the foot of the board with the way on.
 */
const TIMES_WORDS: Record<number, string> = { 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times', 6: 'six times', 7: 'seven times', 8: 'eight times', 9: 'nine times' };

export function keptMarkup(record: RecordModel, boardName: string, degrees?: Pick<DegreeDisplay, 'level' | 'lines'>): string {
  const kept = record.measure;
  const n = roman(kept.round);
  const onward = record.onward === 'victory' ? 'Back to the closing record' : record.onward === 'return' ? 'Back to the Workshop ↑' : 'To the Workshop ↑';
  const onwardKey = keyButton('record-onward', onward, 'gilt kept-onward');
  if (record.folded) {
    return `<div class="kept-slip${kept.round > 9 ? ' beyond' : ''}">
      <button type="button" class="kept-unfold" data-act="record-unfold" aria-label="Open the record of Measure ${n} again">
        <span class="kept-slip-name">Measure ${n}, complete</span>
        <span class="kept-slip-figures">${figure(kept.score, '')} <i>of</i> ${figure(kept.target, '')}</span>
        <span class="kept-slip-open">open the record</span>
      </button>
      ${onwardKey}
    </div>`;
  }
  const target = toBig(kept.target);
  const total = toBig(kept.score);
  const over = total - target;
  const size = ENGRAVED && degrees ? sealSize(kept.round, degrees.level) : 0;
  const lines = Math.min(size, degrees?.lines ?? 0);
  const opened = size ? openingTarget(kept.round, degrees?.level) : '';
  const opening = kept.measure ? figureOpening(kept.measure, opened) : opened;
  const broken = size ? openingTarget(kept.round, degrees?.level, lines) : '';
  // Older records can lack the lines that set their target. Never infer a reduction. Up to four lines of The
  // Unfinished Figure lower it too, and the record does not say how many.
  const reached = kept.measure?.omens.includes('unfinished-figure') ? [0, 1, 2, 3, 4].map((count) => figureTarget(broken, count)) : [broken];
  const seal = size && lines && reached.includes(kept.target)
    ? `<p class="kept-seal">Seal ${roman(kept.round / 3)} · ${lines} distinct ${lines === 1 ? 'line' : 'lines'} · Target ${formatPoints(opening)} → ${formatPoints(kept.target)}</p>` : '';
  // How it was kept, in the measure of the target: scraped past, cleared, or overwhelmed.
  const crossing = crossingOf(total, target);
  const times = target > 0n ? total / target : 0n;
  const margin = over <= 0n ? 'Target met exactly'
    : crossing === 'overwhelming' && target > 0n && over % target === 0n ? `${TIMES_WORDS[Number(times)] ?? `${formatPoints(times.toString())} times`} the target`
    : `${figure(over, '')} ${over === 1n ? 'point' : 'points'} above target`;
  // The largest action leads the figures when it carried the Measure, or was the Attempt's largest yet.
  const carried = toBig(kept.best) > 0n && toBig(kept.best) * 2n >= toBig(kept.score);
  const bestNote = record.attemptBest ? '<i class="kept-best">Best this Attempt</i>' : '';
  const formations = FORMATION_IDS.filter((id) => kept.formations[id] > 0)
    .map((id) => `<li>${FORMATION_DEFS[id].name}${kept.formations[id] > 1 ? ` <i>×${kept.formations[id]}</i>` : ''}</li>`).join('');
  const chalice = kept.chalice ?? 0;
  const interest = kept.interest ?? 0;
  const earned = kept.reward + kept.omenMoney + chalice + interest;
  const parts = 1 + (kept.spare > 0 ? 1 : 0) + (kept.omenMoney > 0 ? 1 : 0) + (chalice > 0 ? 1 : 0) + (interest > 0 ? 1 : 0);
  const relics = kept.omenRelics === 1 ? 'one more relic' : `${kept.omenRelics} more relics`;
  return `<div class="kept-sheet page" role="dialog" aria-labelledby="kept-title">
    <div class="kept-body">
      <p class="hand-eyebrow">${boardName} · the record</p>
      <h2 class="hand-title" id="kept-title">Measure ${n}, complete${underline(kept.round + 3)}</h2>
      ${recordChallengeMarkup(kept.measure)}
      <div class="kept-result">
        <p class="kept-score"><b>${figure(kept.score, '')}</b><span><i>of</i> ${figure(kept.target, '')}</span>${LOOK_NEW ? readingSketch(crossing, over <= 0n, kept.round) : ''}</p>
        <p class="kept-margin ${crossing}">${margin}</p>
        ${seal}
        <dl class="kept-figures">
          <div><dt>Mills scored</dt><dd>${kept.mills}</dd></div>
          <div${carried || record.attemptBest ? ' class="lead"' : ''}><dt>Best action</dt><dd>${figure(kept.best, '')}${bestNote}</dd></div>
          <div><dt>Actions left</dt><dd>${kept.actionsLeft}</dd></div>
        </dl>
        <div class="kept-forms"><h4>Formations</h4>${formations ? `<ul class="kept-formations">${formations}</ul>` : '<p class="kept-none">None this Measure.</p>'}</div>
      </div>
      <div class="kept-payment">
        ${ENGRAVED ? `<h4 class="kept-purse-head">Money earned${parts > 1 ? `<b>$${earned}</b>` : ''}</h4>` : ''}
        <ul class="kept-purse">
          <li style="--i:0"><span>For completing the Measure</span><b>$${kept.reward - kept.spare}</b></li>
          ${kept.spare > 0 ? `<li style="--i:1"><span>For actions left</span><b>+$${kept.spare}</b></li>` : ''}
          ${chalice > 0 ? `<li style="--i:1"><span>From ${RELIC_DEFS['the-overflowing-chalice'].name}</span><b>+$${chalice}</b></li>` : ''}
          ${interest > 0 ? `<li style="--i:1"><span>From ${RELIC_DEFS['merchants-coin'].name}</span><b>+$${interest}</b></li>` : ''}
          ${kept.omenMoney > 0 ? `<li class="omen" style="--i:2"><span>From the Omen</span><b>+$${kept.omenMoney}</b></li>` : ''}
          ${kept.omenRelics > 0 ? `<li class="kept-reward omen" style="--i:3"><span>Omen reward · ${relics} for sale in the Workshop.</span></li>` : ''}
          ${ENGRAVED ? `<li class="now" style="--i:4"><span>Purse total</span><b>$${record.purse}</b></li>` : ''}
        </ul>
      </div>
    </div>
    ${ENGRAVED ? '' : `<div class="kept-totals">
      <span>Money earned<b>$${earned}</b></span>
      <span>Purse total<b>$${record.purse}</b></span>
    </div>`}
    <div class="kept-keys">${keyButton('record-fold', 'Study the board', 'kept-fold')}${onwardKey}</div>
  </div>`;
}

/** What a formation is worth to the practitioner now, as the Ledger and the Workshop print it. */
interface Standing {
  level: number;
  /** The level the Measure lets count: I under The False Geometry. */
  effective: number;
  /** No formation bonus or breakthrough at all: The Great Forgetting. */
  forgotten: boolean;
  /** Mastery and breakthroughs held but not in effect this Measure. */
  suppressed: boolean;
  tier: number;
  factor: number;
  practice: number;
  need: number;
  completions: number;
  rosetta: number;
}

function standingOf(model: Model, id: FormationId): Standing {
  const level = model.mastery[id];
  // Only the Measure in play bends mastery; in the Workshop the next one has not begun.
  const rules = model.phase === 'playing' ? suppressionFor(model.challenge.measure) : null;
  const forgotten = rules?.formations === 'forgotten';
  const silenced = !!rules?.formations;
  const tier = Math.max(0, Math.min(BREAKTHROUGHS.length, model.progress.breakthroughs[id] ?? 0));
  return {
    level,
    effective: silenced ? 1 : level,
    forgotten,
    suppressed: silenced && (level > 1 || tier > 0 || forgotten),
    tier,
    factor: breakthroughFactor(tier),
    practice: model.progress.practice[id] ?? 0,
    need: practiceNeeded(id),
    completions: model.formationCounts[id],
    // The Hollow silences the Corpus Hermeticum with every other relic.
    rosetta: rosettaDoubles(atWork(model), model.phase, model.challenge.measure, model.relicsSpent) ? copies(model.relics, 'the-rosetta-stone') : 0,
  };
}

/** A formation’s bonus at a level, including the unit for a Double Mill. */
function bonusText(id: FormationId, level: number, rosetta: boolean | number = false): string {
  const amount = exactFormationBonus(id, level, rosetta);
  const printed = amount < 0n ? `−${-amount}` : `+${amount}`;
  return id === 'double' ? `${printed} per line` : printed;
}

function levelRing(level: number, seed: number): string {
  return `<span class="level-ring" style="--tilt:${((seed % 5) - 2) * 3}deg">${roman(level)}</span>`;
}

/** The three seals of a formation's breakthroughs, the ones held pressed in wax. */
function sealRow(id: FormationId, tier: number, seed: number): string {
  return `<span class="seals" aria-label="${tier ? `${BREAKTHROUGHS[tier - 1].name}: ×${breakthroughFactor(tier)}` : 'no breakthrough yet'}">${BREAKTHROUGHS.map((def) => `<span class="seal-slot${def.tier <= tier ? ' held' : ''}">${breakthroughSeal(def.tier, def.tier <= tier, seed + def.tier)}</span>`).join('')}</span>`;
}

/** Practice toward the next level: a red dot for each completion it takes, inked as they are earned. */
function practicePips(practice: number, need: number): string {
  return `<span class="pips" aria-hidden="true">${Array.from({ length: need }, (_, i) => `<i${i < practice ? ' class="on"' : ''}></i>`).join('')}</span>`;
}

/**
 * The level in its red ring, with the practice toward the next one dotted beneath it. Pointing at it,
 * or focusing it, opens the formation's tip; the rest of the entry never does, so the Ledger can be read
 * without a tip in the way.
 */
function levelMark(id: FormationId, level: number, practice: number, need: number, seed: number): string {
  return `<span class="level-mark" data-tip="formation" data-formation="${id}" tabindex="0" aria-label="${FORMATION_DEFS[id].name}: mastery ${roman(level)}, practice ${practice} of ${need} toward ${roman(level + 1)}">${levelRing(level, seed)}${practicePips(practice, need)}</span>`;
}

/** Show how many pairs, sets or rings have scored in the current Measure. */
function collectedThisMeasure(id: FormationId, awards: Model['boardAwards']): string {
  if (!awards) return '';
  if (id === 'spectrum' || id === 'reflection') {
    const count = awards[id];
    const unit = id === 'reflection' ? 'pair' : 'set';
    return count ? `${count} ${unit}${count === 1 ? '' : 's'} this Measure` : '';
  }
  if (id !== 'perfect-ring') return '';
  const count = awards.rings.filter(Boolean).length;
  return count ? `${count} of ${awards.rings.length} rings this Measure` : '';
}

/** The Ledger describes the move or shape. Scoring exceptions are in the Codex. */
const LEDGER_RULES: Record<FormationId, string> = {
  simple: 'Form a mill that shares no stones with another mill.',
  linked: 'Form a mill that shares a stone with another mill.',
  restoration: 'Break a mill and reform it.',
  double: 'Form two mills at once.',
  exchange: 'Move a stone out of one mill to form another.',
  bridge: 'Connect two separate mills with a third.',
  reflection: 'Form opposite mills of the same color. Neither may share a stone with another mill of its own color.',
  spectrum: 'Have a red, a blue and a green mill at once.',
  'perfect-ring': 'Complete all four sides of a ring.',
};

/** The printed bonus precedes breakthroughs, which apply to the entire line or board formation. */
export function engravedLedgerDetails(id: FormationId, now: Standing, awards?: Model['boardAwards'], dichroscope = false, goal?: string): string {
  const worth = ledgerBonus(id, now);
  const unit = id === 'double' ? 'per line' : id === 'perfect-ring' ? 'per ring'
    : id === 'reflection' ? 'per pair' : id === 'spectrum' ? 'per set' : 'per mill';
  const amount = (value: bigint) => `+${value > 99999n ? formatPoints(String(value)) : fullPoints(String(value))}`;
  const current = exactFormationBonus(id, now.level, now.rosetta);
  const gain = exactFormationBonus(id, now.level + 1, now.rosetta) - current;
  const factor = now.factor > 1 ? `<b class="factor">×${now.factor}</b>` : '';
  const collected = collectedThisMeasure(id, awards);
  const scored = now.completions === 1 ? 'Scored once' : `Scored ${now.completions} times`;
  let note = now.completions ? `<p class="count">${scored}</p>` : '';
  if (collected) note = `<p class="count paid">${collected}</p>`;
  if (now.suppressed) {
    note = `<p class="omen-note">${now.forgotten ? 'Bonus suspended' : 'Level I this Measure'} · <s>${amount(current)}${now.factor > 1 ? ` ×${now.factor}` : ''}</s></p>`;
  }
  let rule = id === 'reflection' && dichroscope
    ? 'Form opposite mills. Their colors can differ. Neither may share a stone with another mill of its own color.'
    : LEDGER_RULES[id];
  if (id === 'double' && !now.forgotten) {
    rule += ` Two lines add <strong>${amount(worth * 2n)}</strong> before multipliers.`;
  }
  return `<p class="worth${id === 'double' ? ' double-worth' : ''}${worth >= 10000 ? ' long-worth' : ''}">
      <b class="bonus">${amount(worth)}</b><span class="unit">${unit}</span>${now.suppressed ? '' : factor}
    </p>
    <p class="practice-line">Practice&nbsp;<b>${now.practice}/${now.need}</b>${now.suppressed ? '' : `<span><b>${amount(gain)}</b> per level</span>`}</p>
    ${note}
    <p class="rule">${goal ?? rule}</p>`;
}

function paintedLedgerDetails(model: Model, id: FormationId, now: Standing, dichroscope: boolean, goal?: string): string {
  const rule = dichroscope
    ? 'Opposite mills may differ in color. Neither may share a stone with another mill of its own color. Each pair scores once per Measure.'
    : FORMATION_DEFS[id].requirement;
  const board = BOARD_FORMATIONS.includes(id);
  const worth = ledgerBonus(id, now);
  const printed = worth < 0n ? `−${-worth}` : `+${worth}`;
  const owned = bonusText(id, now.level, now.rosetta);
  const factor = now.suppressed ? 1 : now.factor;
  const note = model.phase === 'playing' ? masteryNote(model.challenge.measure, now.level, now.factor) : null;
  return `<p class="worth"><b class="bonus">${printed}${id === 'double' ? '<small> a line</small>' : board ? '<small> award</small>' : ''}</b>${factor > 1 ? `<b class="factor">×${factor}</b>` : ''}${now.suppressed && owned !== printed ? `<s class="owned">${owned}${now.factor > 1 ? ` ×${now.factor}` : ''}</s>` : ''}</p>
      <p class="count">${now.completions ? `scored <b>${now.completions}</b> ${now.completions === 1 ? 'time' : 'times'}` : '<em>not yet scored</em>'}</p>
      ${note ? `<p class="omen-note">${note}</p>` : ''}
      <p class="rule">${goal ?? rule}</p>`;
}

/**
 * One formation in the Ledger. Its mastery, the bonus that brings and its breakthrough stand largest;
 * then the practice toward the next level, how often it has been completed, what else the level gives,
 * its three seals and what the next one asks. An Omen that suppresses mastery is said plainly, with the
 * level owned beside the level in effect. Resting on the level ring says what comes next.
 */
function ledgerEntry(model: Model, id: FormationId, index: number, foremost: boolean): string {
  const def = FORMATION_DEFS[id];
  const now = standingOf(model, id);
  const dichroscope = id === 'reflection' && model.relics.includes('the-dichroscope') && !relicsQuiet(model);
  const goal = model.lesson?.goal !== id ? undefined : id === 'simple'
    ? '<strong>Your goal</strong> · Line up three blue stones on the top edge. The Compasses add 30 points.'
    : '<strong>Your goal</strong> · Close two lines at the top right. Score the corner once and the bonus twice.';
  return `<article ${goal ? 'tabindex="-1" ' : ''}class="entry${goal ? ' lesson-goal' : ''}${foremost ? ' foremost' : ''}${now.suppressed ? ' suppressed' : ''}" style="--tilt:${((index * 7) % 5 - 2) * 0.5}deg">
    <div class="sketch-box">${ENGRAVED ? egLedgerSketch(id, index) : formationSketch(id, index)}${sealRow(id, now.tier, index * 3)}${skyFinds().stars.includes(id) ? starMark(id) : ''}</div>
    <div class="entry-text">
      <h3><span class="entry-name">${def.name}</span>${levelMark(id, now.level, now.practice, now.need, index)}</h3>
      ${foremost ? '<p class="foremost-note">most developed</p>' : ''}
      ${ENGRAVED ? engravedLedgerDetails(id, now, model.boardAwards, dichroscope, goal)
        : paintedLedgerDetails(model, id, now, dichroscope, goal)}
      ${goal && !ENGRAVED ? keyButton('close-ledger', 'Back to the board') : ''}
    </div>
  </article>`;
}

/**
 * Resting on a level ring: what the next level brings, in one short line. Breakthroughs are left for
 * the Workshop to reveal; the Ledger shows only those already bought.
 */
function formationTip(model: Model, id: FormationId): string {
  const def = FORMATION_DEFS[id];
  const now = standingOf(model, id);
  const retention = `, standard retention ${standardRetention(now.level)}% → ${standardRetention(now.level + 1)}%`;
  const line = `<p>${roman(now.level + 1)}: ${bonusText(id, now.level, now.rosetta)} → <b class="inline">${bonusText(id, now.level + 1, now.rosetta)}</b>${retention}. ${now.need - now.practice} more practice.</p>`;
  const note = model.phase === 'playing' ? masteryNote(model.challenge.measure, now.level, now.factor) : null;
  return `<b>${def.name}</b><div class="meta">mastery ${roman(now.level)} · practice ${now.practice}/${now.need}</div>${line}${note ? `<p class="omen-note">${note}</p>` : ''}`;
}

/** The formation furthest developed, by levels above I and breakthroughs held; none before any is. */
function foremostOf(model: Model): FormationId | null {
  let best: FormationId | null = null;
  let top = 0;
  for (const id of FORMATION_IDS) {
    const weight = (model.mastery[id] - 1) + 3 * (model.progress.breakthroughs[id] ?? 0);
    if (weight > top) {
      top = weight;
      best = id;
    }
  }
  return best;
}

function ledgerBonus(id: FormationId, now: Standing): bigint {
  return now.forgotten ? 0n : exactFormationBonus(id, now.effective, now.rosetta);
}

/** Read down each page, then across. Multipliers are printed separately. */
function ledgerMarkup(model: Model): string {
  const foremost = foremostOf(model);
  const [left, middle, right] = FORMATION_ROWS.map((row, r) => row.map((id, i) => ledgerEntry(model, id, r * 3 + i, id === foremost)).join(''));
  // The engraved edition lays the Ledger on a folding plate of its own, over plate II.
  return `<div class="notebook gatefold" data-act="sheet" role="dialog" aria-modal="true" aria-label="Formation Ledger">${ENGRAVED ? `<div class="ledger-leaf" aria-hidden="true">${egLedgerLeaf()}</div>` : ''}
    <div class="page left">
      ${ENGRAVED ? '<div class="ledger-heading">' : ''}<p class="hand-eyebrow">Formation Ledger · Measure ${roman(model.round)}</p>
      <h2 class="hand-title">Formations${underline(11, true)}</h2>${ENGRAVED ? '<button type="button" class="ledger-close" data-act="close-ledger" aria-label="Close Formations">Close</button></div>' : ''}
      ${left}
    </div>
    <div class="spine" aria-hidden="true"></div>
    <div class="page middle">
      ${middle}
    </div>
    <div class="fold" aria-hidden="true"></div>
    <div class="page right">
      ${right}
      <button type="button" class="ribbon" data-act="close-ledger">close the book</button>
    </div>
  </div>`;
}

/* ───────────────────────── the den ───────────────────────── */

function tilt(seed: number, spread = 2.4): string {
  const r = rand(seed);
  return `--tilt:${((r() - 0.5) * spread * 2).toFixed(2)}deg;--nudge:${((r() - 0.5) * 8).toFixed(1)}px`;
}

/** The room's rare unaccountable moments. None of them startle; all of them pass. */
const EERIE = ['jar', 'idol', 'dim', 'swing', 'floor'] as const;

/** One ware in the case, and everything its bay and its label say about it. */
interface WareFacts {
  motionId: MotionId;
  motionVariant?: Color | StudyKind;
  kind: WareKind;
  offer: number;
  name: string;
  rarity: Rarity | null;
  art: string;
  /** What it does, in the rules' plain words. */
  rule: string;
  price: number;
  sold: boolean;
  /** Set apart for the next Workshop, so off this stand. */
  reserved?: true;
  /** Why it cannot be bought now: the purse is short, every stone already carries it, a study was taken. */
  why: string | null;
  /** What the key says: Buy, or the choice that comes before anything is paid. */
  verb: string;
  /** The shelf's few words, for the slip by the purse. */
  placard: string;
  /** A plate of its own over the bay, in place of its kind's: an Advanced Study, a Breakthrough. */
  plate?: { title: string; sub: string };
  /** A finer kind of ware, for its card's dress: `advanced`, `breakthrough`. */
  variant?: string;
  reveal?: Rarity;
  /** Worn where a rarity would be: "advanced", "first breakthrough". Not a rarity. */
  badge?: string;
  /** A study's change, large on its card: the bonus from and to, or the breakthrough's multiplier. */
  gain?: { head: string; figure: string };
  /** Copies of this relic already in the case. */
  held?: number;
  /** His catalogue number for it, unique on the stand. */
  lot?: number;
}

/** What The Inheritance adds to a new stone, as the engine reckons it. */
function inheritance(model: Pick<Model, 'relics' | 'stones'>): number {
  return inheritanceBonus(model.relics, model.stones);
}

function censusNote(model: Pick<Model, 'stones'>, count: number): string {
  return `${model.stones.length} owned · +${censusBonus(model.stones.length) * count} per stone.`;
}

// Scale only the original amounts. A scaled +10 may itself look like the next +20.
function stackedPoints(rule: string, count: number): string {
  return rule.replace(/\+(\d+)/g, (_, amount) => '+' + Number(amount) * count);
}

function cutRule(id: StoneType, n: number): string {
  const ability = STONE_DEFS[id].ability;
  if (n < 2) return ability;
  switch (id) {
    case 'amber': return `Permanently gains ${2*n} base value after each action on the board.`;
    case 'unstable': return ability.replace('×7', '×' + 7n ** BigInt(n));
    case 'crown': return ability.replace('×4', '×' + 4n ** BigInt(n));
    case 'obsidian': case 'onyx': return ability.replace('Triples', 'Scores ×' + 3n ** BigInt(n));
    case 'amethyst': return ability.replace('50 percentage', 50*n + ' percentage');
    case 'topaz': return ability.replace('$2', '$' + 2*n);
    case 'opal': return `Scores ×${2n ** BigInt(n)} per different inscription on its partners, up to ×${8n ** BigInt(n)}.`;
    case 'ruby': return `Gains +${10*n} base value whenever it scores.`;
    case 'mercury': case 'sapphire': return stackedPoints(ability, n);
    case 'golden': return `Earn $${n} whenever this stone scores, or $${2*n} when placed to form the mill.`;
    default: return `Each of ${n} copies applies. ${ability}`;
  }
}

function markRule(id: EngravingId, n: number): string {
  const effect = ENGRAVING_DEFS[id].effect;
  if (n < 2) return effect;
  switch (id) {
    case 'royal': return `The stone here scores ×${2n ** BigInt(n)} its own points, or ×${3n ** BigInt(n)} at a base value of 60 or more.`;
    case 'gilded': return effect.replace('$2', '$' + 2*n);
    case 'empowered': return stackedPoints(effect, n);
    case 'infusion': return effect.replaceAll('+7', '+' + 7*n);
    case 'discovery': return stackedPoints(effect, n).replace('$2', '$' + 2*n);
    case 'anchor': case 'keystone': case 'reservoir': return stackedPoints(effect, n);
    case 'amplifying-seal': return `Per copy · ${effect}`;
    case 'pyre': return `Direct red mills here score ×${3n ** BigInt(n)}. Offer one red stone for ×${9n ** BigInt(n)} instead.`;
    case 'orchard': return effect.replace('+15', '+' + 15*n);
    case 'reversal': return `Swap from here up to ${n} times for free between normal actions. Reversals share the count.`;
    case 'echo': return `The stone here scores ${2*n} additional times on its first direct mill each action. These scorings cannot trigger more.`;
    case 'momentum': case 'palimpsest': return effect.replace('×2', '×' + 2n ** BigInt(n));
    default: return `Each of ${n} copies applies. ${effect}`;
  }
}

function illumination(id: RelicId, model: Model) {
  return id !== 'ovids-metamorphoses' ? '' : WONDERS.filter(face => !model.ovidFaces?.includes(face))
    .map(face => ';--ovid-' + face + ': transparent').join('');
}

type GiftPreview = Partial<Pick<Model, 'seed' | 'relics' | 'degrees' | 'ovidFaces'>>;
function rodPrize(model: GiftPreview) {
  const nature = rodNature(model.seed ?? 0);
  const id = ROD_GIFTS[nature]!;
  const name = RELIC_DEFS[id].name;
  const prize = canOwn(model.relics ?? [], id) ? name : `$${relicPrice(id, model.degrees?.level)} (you own ${name})`;
  return { nature, prize };
}

function relicRule(id: RelicId, model: Pick<Model, 'stones' | 'relics'> & GiftPreview, buying = false): string {
  const held = copies(model.relics, id);
  const n = held + Number(buying);
  let effect = RELIC_DEFS[id].effect;
  const gift = buying && relicNatureGift(id);
  if (gift) {
    const count = Math.min(gift.count, model.stones.filter(stone => canGainNature(stone)).length);
    const choice = count ? naturePrompt(gift.nature, count) + '.' : 'No eligible plain Stone in your bag.';
    effect = effect.replace(/When you gain this relic, .+$/, choice);
    if (id === 'divining-rod') {
      const { nature, prize } = rodPrize(model);
      const first = count ? `${naturePrompt(nature,1)} (+20 base) and gain ${prize}.` : choice;
      effect = first + ' Each future Geode also gives a matching relic without its stone gift.';
    }
    if (id === 'ovids-metamorphoses') {
      const value = 25 * n * (model.ovidFaces?.length ?? 0);
      effect = `+${value} per mill now. Each new Chimera nature scored adds +25 points to later mills and replays. ${choice}`;
    }
  }
  if (buying && id === 'philosophers-cabinet') effect += ` Adds ${model.relics.length} ${model.relics.length === 1 ? 'copy' : 'copies'}.`;
  if (buying && id === 'second-creation') effect += ` Adds ${model.stones.length} ${model.stones.length === 1 ? 'stone' : 'stones'}.`;
  if (n > 1) {
    const prefix = buying ? `Copy ${n}. ` : '';
    if (uniqueRelics.has(id)) effect += ' This rule applies only once.';
    else if (id === 'ovids-metamorphoses') effect = effect.replace('+25 points', '+' + 25*n + ' points');
    else if (id === 'regents-seal') effect = effect.replaceAll('10', String(10*n));
    else if (id === 'weavers-shuttle') effect = effect.replace('+60', '+' + 60*n).replace('once.', n + ' times.');
    else if (id === 'honest-work') effect = effect.replace('$1', '$' + n);
    else if (id === 'the-journeyman') effect = effect.replace('1 action', n + ' actions');
    else if (id === 'the-riverbed') effect = effect.replace('5 base value', 5*n + ' base value');
    else if (id === 'the-grand-census') effect = stackedPoints(effect, n);
    else if (id === 'hourglass') effect = `Begin each Measure with ${2*n} extra actions.`;
    else if (id === 'the-turnstile' || id === 'the-abutments' || id === 'the-twin-cupels') effect = effect.replace('2 actions', 2*n + ' actions');
    else if (id === 'the-silver-diptych') effect = effect.replace('scores again', `scores ${n} additional times`);
    else if (['the-memory-glass', 'the-mended-vessel', 'the-pontifex', 'the-iris-glass', 'the-sounding-board', 'the-black-drop'].includes(id)) {
      effect = effect.replace(/\+(\d+)/, (_, points) => '+' + Number(points) * n);
    }
    else if (id === 'the-lapidary') effect = effect.replace('+15', '+' + 15*n);
    else if (id === 'the-ninth-bell') effect = ninthBellRule(n);
    else if (['the-tripod', 'twin-crown', 'ouroboros', 'opening-move', 'isolation', 'glass-house', 'the-keystone', 'the-changeling',
      'the-golden-chain', 'the-plumb-line', 'the-peacocks-tail', 'solomons-circle', 'the-tetraktys', 'the-drained-flask', 'the-lituus'].includes(id)) {
      effect = effect.replace(/×(\d+)/, (_, factor) => '×' + BigInt(factor) ** BigInt(n));
      if (id === 'the-keystone') effect = effect.replace('one level', n + ' levels');
    } else if (id !== 'philosophers-cabinet' && id !== 'second-creation') effect = `Per copy · ${effect}`;
    effect = prefix + effect;
  }
  return effect + (id === 'the-grand-census' ? ' ' + censusNote(model, n) : '');
}

function wareFacts(model: Model, kind: WareKind, offer: number): WareFacts | null {
  const facts = plainFacts(model, kind, offer);
  const shop = model.shop;
  if (!facts || !shop) return facts;
  const lists = { stock: shop.stock, relic: shop.relics, bonus: shop.bonus, stone: shop.stones, service: shop.services, engraving: shop.engravings, mastery: shop.mastery };
  return lists[kind]?.[offer]?.reserved ? { ...facts, reserved: true } : facts;
}

function plainFacts(model: Model, kind: WareKind, offer: number): WareFacts | null {
  const shop = model.shop;
  if (!shop) return null;
  const seed = model.round * 97;
  const short = (price: number) => (price > model.money ? `short $${price - model.money}` : null);
  if (kind === 'stock') {
    const item = shop.stock?.[offer];
    if (!item) return null;
    const innate = intrinsicOf(item.stone);
    const def = INTRINSIC_DEFS[innate];
    const color = item.stone.color;
    // What the stone is worth once bought, as buyStock reckons it: Whetstone's edge, then The Inheritance.
    const whet = copies(model.relics, 'whetstone') * WHETSTONE_GROWTH;
    const inherited = inheritance(model);
    const parts = [`${item.stone.baseValue}`, ...(whet ? [`${whet} from ${RELIC_DEFS.whetstone.name}`] : []), ...(inherited ? [`${inherited} from ${RELIC_DEFS['the-inheritance'].name}`] : [])];
    return {
      kind, offer, name: color === 'prismatic' && innate === 'stone' ? 'Prismatic Stone' : def.name, rarity: item.stone.rarity ?? def.rarity,
      motionId: `stock:${innate}`, motionVariant: color,
      art: `<span class="cushioned">${cushion(seed + offer)}${stoneSvg(item.stone, 'stone-art', true)}</span>`,
      rule: `${colorSwatch(color, true)}, base ${item.stone.baseValue + whet + inherited}${parts.length > 1 ? ` (${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]})` : ''}. ${stoneAbility(innate, color, natureRelicReady(model, 'green-lion'))}`,
      price: item.price, sold: item.sold, why: short(item.price), verb: 'Buy', placard: 'joins your bag',
    };
  }
  if (kind === 'stone') {
    const item = shop.stones[offer];
    if (!item) return null;
    const def = STONE_DEFS[item.type];
    const noneLeft = !repeatCut(item.type) && model.stones.every((stone) => hasEnhancement(stone, item.type));
    const price = inscriptionPrice(item.type);
    return {
      kind, offer, name: def.name, rarity: null,
      motionId: `stone:${item.type}`,
      art: punchDie(item.type, offer),
      rule: def.ability + (stacking() ? repeatCut(item.type) ? ' Repeatable.' : ' Once per stone.' : ''),
      price, sold: item.sold, why: noneLeft ? 'all cut' : short(price), verb: 'Choose a stone', placard: 'cut into a stone',
    };
  }
  if (kind === 'service') {
    const item = shop.services[offer];
    if (!item) return null;
    const def = SERVICE_DEFS[item.id];
    const price = (model.freeService || (item.id === 'cull' && model.relics.includes('devils-contract'))) ? 0 : def.price;
    const carve = item.id === 'carve';
    // A cull is on the counter every visit, but the bag never goes below its fewest stones.
    const fewest = item.id === 'cull' && model.stones.length <= MIN_BAG;
    return {
      kind, offer, name: def.name, rarity: null,
      motionId: `service:${item.id}`,
      art: serviceTicket(item.id, seed + offer),
      rule: carve ? `Choose a red, blue or green stone to add to your bag. It starts with base value ${BASE_VALUE + inheritance(model)} and no inscriptions.` : def.effect,
      price, sold: item.sold, why: fewest ? 'too few' : short(price), verb: carve ? 'Choose a color' : 'Choose a stone', placard: 'stone service',
    };
  }
  if (kind === 'relic' || kind === 'bonus') {
    const item = kind === 'bonus' ? shop.bonus?.[offer] : shop.relics[offer];
    if (!item) return null;
    const def = RELIC_DEFS[item.id];
    const price = relicPrice(item.id, model.degrees?.level);
    // The Divining Rod can bring a relic that was already on the stand.
    const open = canOwn(model.relics, item.id);
    return {
      kind, offer, name: def.name, rarity: def.rarity,
      motionId: `relic:${item.id}`,
      art: relicMedallion(item.id, offer + (kind === 'bonus' ? 5 : 0)),
      held: copies(model.relics, item.id),
      rule: relicRule(item.id, model, !item.sold && open),
      price, sold: item.sold, why: open ? short(price) : 'already owned', verb: 'Buy', placard: 'hangs on your rack',
    };
  }
  if (kind === 'engraving') {
    const item = shop.engravings[offer];
    if (!item) return null;
    const def = ENGRAVING_DEFS[item.id];
    return {
      kind, offer, name: def.name, rarity: null,
      motionId: `engraving:${item.id}`,
      art: stencilPlate(item.id, offer),
      rule: def.effect + (stacking() ? repeatMark(item.id) ? ' Repeatable.' : ' Once per point.' : '') + (item.id === 'lens' ? ` Eligible stones: ${lensStones(model.stones).length}.` : ''),
      price: def.price, sold: item.sold, why: engravable(model, item.id) ? short(def.price) : 'No eligible point', verb: 'Choose a point', placard: 'cut into a point',
    };
  }
  const item = shop.mastery[offer];
  if (!item) return null;
  const card = studyCard(model, item.id, item.type ?? 'study', item.sold ? item.at : undefined);
  const taken = (shop.visit?.studied || shop.mastery.some((entry) => entry.sold && !entry.reserved)) && !item.sold;
  const price = card.price ?? 0;
  return {
    kind, offer, name: FORMATION_DEFS[item.id].name, rarity: null,
    motionId: `mastery:${item.id}`, motionVariant: item.type ?? 'study',
    art: card.art,
    rule: card.rule,
    price, sold: item.sold, why: taken ? 'one a visit' : card.price == null ? 'not ready' : short(price), verb: 'Buy', placard: 'one study per visit',
    plate: card.plate,
    variant: card.variant,
    reveal: card.reveal,
    badge: card.badge,
    gain: card.gain,
  };
}

/**
 * A study-bay card, kept compact: the change in mastery and in bonus, what each completion is now worth
 * more, and any rise in resonance retention. A breakthrough's card names the multiplier it brings, what
 * it multiplies and the mastery it asks. A sold card is drawn from the level it was bought at (`at`), not
 * from the level the purchase has raised it to.
 */
function studyCard(model: Model, id: FormationId, kind: StudyKind, at?: { level: number; tier: number }): { art: string; rule: string; price: number | null; plate: { title: string; sub: string }; variant?: string; reveal?: Rarity; badge?: string; gain?: { head: string; figure: string } } {
  const def = FORMATION_DEFS[id];
  const level = at?.level ?? model.mastery[id];
  const rosetta = copies(model.relics, 'the-rosetta-stone');
  const board = BOARD_FORMATIONS.includes(id);
  const tier = Math.max(0, Math.min(BREAKTHROUGHS.length, at?.tier ?? model.progress.breakthroughs[id] ?? 0));
  const seed = hash(id) % 97;
  if (kind === 'breakthrough') {
    const next = nextBreakthrough(tier);
    const factor = breakthroughFactor(tier);
    const whole = next ? (next.factor === 2 ? 'twice' : next.factor === 3 ? 'three times' : 'four times') : '';
    const what = board
      ? `The ${def.name} award scores ${whole} its normal value. Mill scores stay the same.`
      : `Each ${def.name}${id === 'double' ? ' line' : ''} scores ${whole} its normal value, stones and line bonus together.`;
    return {
      reveal: next?.tier === 3 ? 'legendary' : 'rare',
      art: ENGRAVED && next ? breakthroughArt(id, next, seed) : `<span class="page-scrap sealed">${formationSketch(id, seed)}${next ? breakthroughSeal(next.tier, true, seed) : ''}</span>`,
      rule: next
        ? `<span class="study-card"><b class="study-head">${next.name}</b><span class="study-gain">×${factor} → ×${next.factor}</span><span class="study-line">${what}</span><span class="study-line quiet">Mastery ${roman(next.level)} required.</span></span>`
        : `<span class="study-card"><span class="study-line">All three breakthroughs bought.</span></span>`,
      price: next && level >= next.level ? next.price : null,
      plate: { title: ENGRAVED && next ? next.name : 'Breakthrough', sub: board ? 'multiplies the board award' : 'multiplies each mill' },
      variant: 'breakthrough',
      badge: ENGRAVED ? undefined : 'breakthrough',
      gain: next ? { head: next.name, figure: `×${factor} → ×${next.factor}` } : undefined,
    };
  }
  const levels = STUDY_LEVELS[kind];
  const to = level + levels;
  const { from, to: after, factor } = studyBonuses(id, level, to, tier, rosetta);
  const signedNum = (n: bigint) => n < 0n ? `−${-n}` : `+${n}`;
  const kept = standardRetention(to) - standardRetention(level);
  const per = board ? `${def.name} award` : id === 'double' ? 'Double Mill line' : def.name;
  const gain = { head: `Mastery ${roman(level)} → ${roman(to)}`, figure: `${signedNum(from)} → ${signedNum(after)}` };
  const sketch = ENGRAVED
    ? `<span class="study-caption"><b style="--length:${gain.figure.length}">${gain.figure}</b><i style="--length:${gain.head.length}">${gain.head}</i></span>${studySketch(id, seed)}`
    : formationSketch(id, seed);
  return {
    art: `<span class="page-scrap">${sketch}</span>`,
    rule: `<span class="study-card"><b class="study-head">Mastery ${roman(level)} → ${roman(to)}</b><span class="study-gain">${gain.figure}</span><span class="study-line">${signedNum(after - from)} points per ${per}${factor > 1 ? ` (×${factor} included)` : ''}</span>${kept > 0 ? `<span class="study-line">+${kept} percentage points of standard resonance retention</span>` : ''}${rosetta ? `<span class="study-line quiet">${RELIC_DEFS['the-rosetta-stone'].name} multiplies the bonus by ${2n ** BigInt(rosetta)}.</span>` : ''}</span>`,
    price: STUDY_PRICES[kind],
    plate: kind === 'advanced' ? { title: 'Advanced Study', sub: 'three levels at once' } : PLATES.mastery,
    variant: kind === 'advanced' ? 'advanced' : undefined,
    badge: !ENGRAVED && kind === 'advanced' ? 'advanced' : undefined,
    gain,
  };
}

/**
 * What kind of ware a card holds, and where it goes once bought. An extra relic, earned rather than part
 * of the stand's turn, is named as such.
 */
const PLATES: Record<WareKind, { title: string; sub: string }> = {
  stock: { title: 'Stone', sub: 'joins your bag' },
  relic: { title: 'Relic', sub: 'hangs on your rack' },
  stone: { title: 'Inscription', sub: 'cut into a stone' },
  service: { title: 'Service', sub: 'a job on a stone' },
  engraving: { title: 'Engraving', sub: 'cut into a point' },
  mastery: { title: 'Study', sub: 'raises a formation' },
  bonus: { title: 'Extra relic', sub: 'hangs on your rack' },
};

/** The ware picked out on the stand: one of its four bays, or an extra relic beside them. */
export interface WarePick {
  kind: WareKind;
  offer: number;
}

/** The stand's four bays in order, and apart from them any extra relics, an Omen's or The Appraiser's. */
function standWares(model: Model): { bays: WareFacts[]; bonus: WareFacts[] } {
  const shop = model.shop;
  if (!shop) return { bays: [], bonus: [] };
  const known = (facts: WareFacts | null): facts is WareFacts => !!facts;
  const bays = baysOf(shop).filter((bay) => bay.kind !== shop.laid?.kind || bay.offer !== shop.laid.offer).map((bay) => wareFacts(model, bay.kind, bay.offer)).filter(known);
  const bonus = (shop.bonus ?? []).map((_, offer) => wareFacts(model, 'bonus', offer)).filter(known);
  // The ware reserved at the last visit stands with the extra relics, apart from the ordinary four.
  const laid = shop.laid && wareFacts(model, shop.laid.kind, shop.laid.offer);
  if (laid) bonus.push({ ...laid, plate: { title: 'Reserved', sub: (laid.plate ?? PLATES[laid.kind]).sub } });
  // No two things on his stand ever share a number.
  const used = new Set<number>();
  for (const facts of [...bays, ...bonus]) {
    let lot = lotNumber(facts);
    while (used.has(lot)) lot = lot >= 999 ? 101 : lot + 1;
    used.add(lot);
    facts.lot = lot;
  }
  return { bays, bonus };
}

/** What the device's card says. The Engraved plate has two lines, so while the device is closed it says no more than that. */
export function deviceLine(status: string, note: string | null, engraved: boolean): string {
  if (!note) return status;
  const [closed] = note.split('.');
  return engraved ? closed : `${status} · ${closed}`;
}

/** Whether a pointer going from one point through another, and straight on, comes to the box. */
export function headsFor(from: { x: number; y: number }, by: { x: number; y: number }, box: { left: number; top: number; right: number; bottom: number }): boolean {
  let near = 0;
  let far = Infinity;
  for (const [start, step, low, high] of [[from.x, by.x - from.x, box.left, box.right], [from.y, by.y - from.y, box.top, box.bottom]]) {
    if (!step) {
      if (start < low || start > high) return false;
      continue;
    }
    const ends = [(low - start) / step, (high - start) / step];
    near = Math.max(near, Math.min(...ends));
    far = Math.min(far, Math.max(...ends));
  }
  return near <= far && far < Infinity;
}

interface Box { left: number; top: number; right: number; bottom: number }

/** How much of a box lies under another, from 0 to 1. */
export function coveredShare(box: Box, by: Box): number {
  const width = Math.min(box.right, by.right) - Math.max(box.left, by.left), height = Math.min(box.bottom, by.bottom) - Math.max(box.top, by.top);
  return width > 0 && height > 0 ? (width * height) / ((box.right - box.left) * (box.bottom - box.top)) : 0;
}

/** What is picked out when a stand is first seen: the first ware that can be bought, else the first unsold. */
export function firstPick(model: Model): WarePick | null {
  const { bays, bonus } = standWares(model);
  const all = [...bays, ...bonus];
  const best = all.find((facts) => !facts.sold && !facts.why) ?? all.find((facts) => !facts.sold) ?? all[0];
  return best ? { kind: best.kind, offer: best.offer } : null;
}

/** Whether a pick still names a ware on this stand. */
export function pickHolds(model: Model, pick: WarePick | null): boolean {
  if (!pick) return false;
  const { bays, bonus } = standWares(model);
  return [...bays, ...bonus].some((facts) => facts.kind === pick.kind && facts.offer === pick.offer);
}

const pickedOut = (pick: WarePick | null, facts: WareFacts) => !!pick && pick.kind === facts.kind && pick.offer === facts.offer;
const priceWords = (price: number) => (price === 0 ? 'free' : `$${price}`);

/**
 * The number he gives a ware in his catalogue: the same for the same thing every time it comes round,
 * as a dealer who keeps such books would have it.
 */
function lotNumber(facts: WareFacts): number {
  return 101 + (hash(`lot:${facts.kind === 'bonus' ? 'relic' : facts.kind}:${facts.name}`) % 899);
}

/**
 * One ware on the stand, mounted as he mounts everything he sells: the thing itself drawn large on velvet
 * in its rarity's ink, over a label with his catalogue number, its name, its kind (and rarity, on a tab of
 * rarity's ink), and its price in the house numerals. A study shows what it changes instead of a rarity: the bonus from
 * and to, or the breakthrough's multiplier. The whole card picks the ware out; its words and its key are
 * in the panel beneath. A sold card keeps its place, faded, until the stand is filled again.
 */
function wareCard(facts: WareFacts, index: number, picked: boolean, small = false): string {
  const plate = facts.plate ?? PLATES[facts.kind];
  const figure = priceWords(facts.price);
  const rarity = facts.rarity ? `<span class="rarity ${facts.rarity}">${facts.rarity}</span>` : facts.badge ? `<span class="ware-badge">${facts.badge}</span>` : '';
  const gain = facts.gain && !small ? `<span class="ware-gain"><b>${facts.gain.figure}</b><i>${facts.gain.head}</i></span>` : '';
  const price = facts.sold
    ? `<span class="ware-sold${facts.reserved ? ' reserved' : ''}">${facts.reserved ? 'Reserved' : 'Sold'}</span>`
    : `<span class="ware-price${facts.price === 0 ? ' free' : ''}">${facts.price === 0 ? 'Free' : `$${facts.price}`}</span>`;
  // The slip by the purse reads what was bought off the card itself, so a sold card carries none of it.
  const slip = facts.sold ? '' : ` data-name="${facts.name}" data-price="${figure}" data-where="${facts.placard}"`;
  const change = ENGRAVED && facts.gain ? `, ${facts.gain.figure}` : '';
  const label = `${plate.title}: ${facts.name}${change}${facts.rarity ? `, ${facts.rarity}` : ''}, ${facts.reserved ? 'reserved' : facts.sold ? 'sold' : figure}${facts.why && !facts.sold ? `, ${facts.why}` : ''}`;
  const classes = `ware ${facts.kind}-ware${facts.variant ? ` ${facts.variant}-ware` : ''}${small ? ' small' : ''}${picked ? ' picked' : ''}${facts.sold ? ' sold' : facts.why ? ' cannot' : ''}${facts.name.length > 12 ? ' long-name' : ''}`;
  // When comparing offers, the shortfall or copy count takes the catalogue number's place.
  const note = ENGRAVED && !facts.sold && !small
    ? facts.why?.startsWith('short') ? facts.why : facts.held ? `${facts.held} in case` : ''
    : '';
  const reveal = ENGRAVED ? facts.reveal ?? facts.rarity : facts.rarity;
  const motion = ENGRAVED ? ` data-motion-id="${facts.motionId}"${facts.motionVariant ? ` data-motion-variant="${facts.motionVariant}"` : ''}` : '';
  return `<article class="${classes}" role="listitem"${motion} data-kind="${facts.kind}" data-offer="${facts.offer}"${slip}${reveal ? ` data-rarity="${reveal}"` : ''} style="--i:${index}">
      <button type="button" class="ware-pick" data-act="pick-ware" data-kind="${facts.kind}" data-offer="${facts.offer}" aria-pressed="${picked}" aria-label="${label}">
        <span class="ware-mount"><span class="object" aria-hidden="true">${facts.art}</span>${ENGRAVED ? dealPrint(reveal) + shelfBookmark(facts.rarity) : ''}</span>
        <span class="ware-label">
          <span class="ware-lot${note ? ' annotated' : ''}" aria-hidden="true">${note || `No. ${facts.lot ?? lotNumber(facts)}`}</span>
          <span class="ware-name">${facts.name}</span>
          <span class="ware-kind"><span>${plate.title}</span>${rarity}<span class="ware-where">${plate.sub}</span></span>
          ${gain}
          ${price}
        </span>
      </button>
    </article>`;
}

/** Why a ware cannot be bought, said in full in the panel under the stand. */
function whyWords(model: Model, facts: WareFacts): string {
  const why = facts.why ?? '';
  if (why.startsWith('short')) return `You need <b>$${facts.price - model.money}</b> more.`;
  if (why === 'all cut') return 'Every stone you own already carries it.';
  if (why === 'already owned') return 'You already own this relic.';
  if (why === 'one a visit') return 'You already bought a study this visit.';
  if (why === 'not ready') return 'Raise this formation’s mastery to unlock the next Breakthrough.';
  if (why === 'too few') return `You need at least ${MIN_BAG} stones after a cull.`;
  return why;
}

/** Keep the largest type that fits the engraved plate, including bonuses and extra relic text. */
function fitWareText(words: HTMLElement): void {
  if (!ENGRAVED || !words.closest('.den[data-theme="lab"]') || !window.matchMedia(SHEET).matches) return;
  words.style.removeProperty('--ware-fit');
  const fits = () => words.scrollHeight <= words.clientHeight && words.scrollWidth <= words.clientWidth;
  if (!words.clientHeight || fits()) return;

  // Search whole percentages. Keep scrolling as a fallback for unusually large system fonts.
  let low = 50, high = 100;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    words.style.setProperty('--ware-fit', String(mid / 100));
    if (fits()) low = mid;
    else high = mid;
  }
  words.style.setProperty('--ware-fit', String(low / 100));
}

/**
 * The selected ware's name, kind and rule beside the purchase key and purse preview.
 * Inscriptions, engravings and services prompt for a choice before payment.
 */
function wareDetail(model: Model, facts: WareFacts | null, seed: number): string {
  if (!facts) return '<section class="ware-detail empty" id="ware-detail"><p class="detail-after">Nothing on the stand today.</p></section>';
  const plate = facts.plate ?? PLATES[facts.kind];
  const figure = priceWords(facts.price);
  const rarity = facts.rarity ? `<span class="rarity ${facts.rarity}">${rarityMark(facts.rarity, seed)}${facts.rarity}</span>` : '';
  // After the last Workshop before the Ninth, the next one is Beyond it, for those who go on.
  const last = model.round === 8 && !model.beyond;
  const after = facts.sold
    ? `<p class="detail-after">${facts.reserved ? last ? 'It will be kept for you if you go Beyond the Ninth.' : 'It will be in the next Workshop, at this price.' : facts.kind === 'bonus' || facts.plate?.title === 'Reserved' ? 'Sold.' : 'Sold. Restock to see new items.'}</p>`
    : facts.why
      ? `<p class="detail-after short">${whyWords(model, facts)}</p>`
      : `<p class="detail-after" aria-label="Your purse, $${model.money}, will have $${model.money - facts.price} after"><span>Purse</span> <em>$${model.money}</em> <i aria-hidden="true">→</i> <b>$${model.money - facts.price}</b></p>`;
  const key = facts.sold
    ? `<p class="detail-sold">${facts.reserved ? 'Reserved' : 'Sold'}</p>`
    : `<button type="button" class="key gilt ware-buy${facts.why ? ' cannot' : ''}${facts.verb.length > 6 ? ' long' : ''}" data-act="buy-ware" data-kind="${facts.kind}" data-offer="${facts.offer}"${facts.why ? ` aria-disabled="true" data-why="${facts.why}"` : ''} aria-label="${facts.verb}: ${facts.name}, ${figure}${facts.why ? `, ${facts.why}` : ''}"><span>${facts.verb}</span><b>${facts.price === 0 ? 'Free' : `$${facts.price}`}</b></button>`;
  const reserve = model.reservation && !model.reservation.used && !facts.sold
    ? `<button type="button" class="ware-reserve${last ? ' last' : ''}" data-act="reserve-ware" data-kind="${facts.kind}" data-offer="${facts.offer}" aria-label="Reserve ${facts.name} for the ${last ? 'first Workshop Beyond the Ninth' : 'next Workshop'}. Once an Attempt.">Reserve <span>${last ? 'for Beyond the Ninth' : 'once an Attempt'}</span></button>`
    : '';
  return `<section class="ware-detail ${facts.kind}-detail${facts.variant ? ` ${facts.variant}-detail` : ''}${facts.sold ? ' sold' : ''}" id="ware-detail" aria-label="${plate.title}: ${facts.name}" aria-live="polite">
      <span class="detail-art" aria-hidden="true">${facts.art}</span>
      <div class="detail-words">
        <p class="detail-kind"><span>${plate.title}</span>${rarity}<span class="detail-where">${plate.sub}</span></p>
        <h2 class="detail-name">${facts.name}</h2>
        <div class="detail-rule">${facts.rule}</div>
      </div>
      <div class="detail-buy">
        ${key}
        ${reserve}
        ${after}
        ${facts.sold || (ENGRAVED && facts.why) ? '' : ENGRAVED
          ? '<p class="detail-quick">Double-click or press <kbd data-pad="X">B</kbd> to buy</p>'
          : '<p class="detail-quick">Shift-click a ware, or press <kbd data-pad="X">B</kbd>, to buy it at once</p>'}
      </div>
    </section>`;
}

/**
 * What you carry, in one bar along the top of the room: the bag (with any stone set aside to open the next
 * Measure in hand), the relics, the studies, and the cull, which takes a stone out of the bag. The way
 * back to the record of the Measure just kept sits apart at its end, small.
 */
function toolsMarkup(model: Model, seed: number): string {
  const next = roman(model.round + 1);
  const held = model.reserved.length
    ? `<span class="tool-held" title="Set aside: ${model.reserved.length === 1 ? 'it opens' : 'they open'} Measure ${next} in your hand">${model.reserved.map((stone) => `<span class="tool-stone">${stoneSvg(stone)}</span>`).join('')}<i>in hand</i></span>`
    : '';
  const bag = `<button type="button" class="tool" data-act="bag" aria-label="Bag, ${model.stones.length} stones${model.reserved.length ? `, ${model.reserved.length} set aside to open Measure ${next} in your hand` : ''}"><span class="tool-name">Bag</span><b>${model.stones.length}</b>${held}</button>`;
  const relics = `<button type="button" class="tool" data-act="case" aria-label="Relics, ${model.relics.length + (model.treasures?.length ?? 0)}"><span class="tool-name">Relics</span><b>${model.relics.length + (model.treasures?.length ?? 0)}</b></button>`;
  const studies = '<button type="button" class="tool" data-act="ledger"><span class="tool-name">Studies</span></button>';
  const pause = '<button type="button" class="tool" data-act="pause"><span class="tool-name">Pause</span></button>';
  const back = model.recordable
    ? `<button type="button" class="den-back" data-act="record-open" aria-label="Return to the board, to the record of Measure ${roman(model.round)}"><i aria-hidden="true">←</i> Return to the board</button>`
    : '';
  const warning = model.challenge.upcoming?.kind === 'omen' ? model.challenge.upcoming : model.challenge.later;
  return `<nav class="den-bar" aria-label="What you carry">
      <div class="den-tools">${bag}${relics}${studies}${cullTool(model, seed)}${lampTool(model)}${pause}</div>
      ${warning ? `<button type="button" class="counsel" data-act="counsel">Prepare for ${roman(warning.round)}</button>` : ''}
      ${back}
    </nav>`;
}

/**
 * The cull, on hand every visit and once a visit, as a key in the bar: its fee on it, and when it cannot
 * be done, why. It opens the same tray as ever, the bag laid out to choose the stone from.
 */
function cullTool(model: Model, seed: number): string {
  const cull = cullOffer(model);
  if (!cull) return '';
  const { offer, price, why } = cull;
  const figure = priceWords(price);
  if (cull.sold) return '<button type="button" class="tool cull-tool done" disabled aria-label="Cull, done for this visit"><span class="tool-name">Cull</span><em>done</em></button>';
  return `<button type="button" class="tool cull-tool ware-tool${why ? ' cannot' : ''}"${ENGRAVED ? ' data-motion-id="service:cull"' : ''} data-act="buy-ware" data-kind="service" data-offer="${offer}" data-name="${SERVICE_DEFS.cull.name}" data-price="${figure}" data-where="one stone gone"${why ? ` aria-disabled="true" data-why="${why}"` : ''} aria-label="Cull: remove a stone from your bag, ${figure}${why ? `, ${why}` : ''}" title="${SERVICE_DEFS.cull.effect}">
      <span class="object" aria-hidden="true">${serviceTicket('cull', seed + 3)}</span><span class="tool-name">Cull</span><b>${price === 0 ? 'Free' : `$${price}`}</b></button>`;
}

/** His lamp, on hand until it has been held up once this Attempt. */
function lampTool(model: Model): string {
  return model.lamplit?.length ? '<button type="button" class="tool lamp-tool" data-act="lamplight" aria-label="Lamplight: once an Attempt, have one of his own relics out"><span class="tool-name">Lamplight</span></button>' : '';
}

/** The cull on this visit: which service it is, its fee, whether it is done, and why it cannot be, if it cannot. */
function cullOffer(model: Model): { offer: number; price: number; sold: boolean; why: string | null } | null {
  const shop = model.shop;
  const offer = shop ? shop.services.findIndex((entry) => entry.id === 'cull') : -1;
  if (!shop || offer < 0) return null;
  const price = (model.freeService || model.relics.includes('devils-contract')) ? 0 : SERVICE_DEFS.cull.price;
  const why = model.stones.length <= MIN_BAG ? 'too few' : price > model.money ? `short $${price - model.money}` : null;
  return { offer, price, sold: shop.services[offer].sold, why };
}

/** The restock key, with the fee for the next one on it. The Magus's is the crank at his side. */
export function restockMarkup(model: Model): string {
  const cost = restockCost(model.shop, model.relics, model.boardId, model.degrees?.level);
  const figure = priceWords(cost);
  const short = cost > model.money ? `short $${cost - model.money}` : null;
  const refused = short ? ` aria-disabled="true" data-why="${short}"` : '';
  const art = model.workshop === 'automaton' ? crankArt() : '';
  return `<button type="button" class="key restock-key${short ? ' cannot' : ''}" data-act="restock"${refused}${model.restocking ? ' disabled' : ''} aria-label="Restock the stand, ${figure}${short ? `, ${short}` : ''}">
      ${art}<span>Restock</span><b class="restock-fee${cost === 0 ? ' free' : ''}">${cost === 0 ? 'Free' : `$${cost}`}</b>
    </button>`;
}

/** The gilt key that starts the next Measure. The Magus's is the lever at his other side. */
export function leaveMarkup(model: Pick<Model, 'round' | 'workshop'>): string {
  const round = model.round + 1;
  const measure = `Measure ${roman(round)}`;
  const art = model.workshop === 'automaton' ? leverArt() : '';
  // Past the Ninth the numeral has the second line of the Magus's plate to itself.
  const words = round > 9 ? `Start Measure <span class="lever-measure">${roman(round)}</span>` : `Start <span class="lever-measure">${measure}</span>`;
  return `<button type="button" class="key gilt lever" data-act="leave" style="--len:${numeralWidth(round)}" aria-label="Start ${measure}">${art}<span>${words}</span></button>`;
}

/**
 * The counter along the foot of the room, the same on every visit: your purse under him (his arm comes
 * for it), and at the far end the restock key and the gilt key that starts the next Measure.
 */
function tillMarkup(model: Model): string {
  // The Magus counts your purse on a row of drums.
  const drums = String(Math.max(0, model.money)).padStart(3, '0').split('').map((digit) => `<b>${digit}</b>`).join('');
  return `<div class="till">
      <div class="den-purse${model.money >= 1000 ? ' wide' : ''}" id="den-purse" ${model.money >= 1_000_000 ? 'data-large-sum' : ''}>${coinStack(model.money, 11)}<p><b>$${model.money}</b><span>in your purse</span></p><span class="purse-drums" aria-hidden="true"><i>Purse</i>${drums}</span></div>
      ${model.fires ? nineLamp(model.fires) : ''}
      <div class="till-keys">
        ${restockMarkup(model)}
        ${leaveMarkup(model)}
      </div>
    </div>`;
}

/** The next Measure's strip: its number and target always, its Omen or Afflictions in brief, its rules on request. */
function nextMeasureMarkup(model: Model, open: boolean): string {
  const upcoming = model.challenge.upcoming;
  if (!upcoming) return '';
  const exact = figureOpening(upcoming, openingTarget(upcoming.round, model.degrees?.level));
  return noticeMarkup(upcoming, model.challenge.later, model.challenge.rules, {
    target: formatPoints(exact),
    targetFull: fullPoints(exact),
    degree: model.degrees?.level,
    geometry: boardOf(model.boardId),
    open,
  });
}

/**
 * The name and head of the extra relics set apart on the stand. Only what an Omen earned is credited to
 * it: The Appraiser's relic goes under its own name, and the two together under a plain one.
 */
export function bonusHeading(bonus: Shop['bonus'], reserved = false): { label: string; head: string } {
  const all = bonus ?? [];
  if (reserved) {
    return all.length
      ? { label: 'Set apart: extra relics, and the ware you reserved', head: 'Set apart <span>· extra, and reserved</span>' }
      : { label: 'The ware you reserved', head: 'Reserved <span>· from your last visit</span>' };
  }
  const appraised = all.filter((offer) => offer.appraiser).length;
  const appraiser = RELIC_DEFS.appraiser.name;
  const plural = all.length > 1 ? 's' : '';
  const found = all.some((offer) => offer.lamplit);
  if (found) return all.length === 1 ? { label: 'Found by Lamplight', head: 'By lamplight <span>· one of his own</span>' } : { label: 'Extra relics, and one found by Lamplight', head: 'Extra <span>· relics</span>' };
  if (!appraised) return { label: 'Earned by the Omen', head: `Earned <span>· extra relic${plural}</span>` };
  if (appraised === all.length) return { label: `Offered by ${appraiser}`, head: `${appraiser} <span>· extra relic${plural}</span>` };
  return { label: `Earned by the Omen, and offered by ${appraiser}`, head: 'Extra <span>· relics</span>' };
}

/**
 * The Workshop. Along the top, what you carry; under him, his counter, with the purse, the restock key and
 * the key to go on; and the stand: the next Measure across its head, the four wares of the stand large in
 * a row, and the ware picked out in full beneath them, with any extra relics, an Omen's or The Appraiser's,
 * set apart beside it.
 */
function denWaresMarkup(model: Model, pick: WarePick | null, rulesOpen: boolean): string {
  const shop = model.shop;
  if (!shop) return '';
  const seed = model.round * 97 + (shop.visit?.restocks ?? 0) * 31;
  const { bays, bonus } = standWares(model);
  const picked = [...bays, ...bonus].find((facts) => pickedOut(pick, facts)) ?? null;
  const cards = bays.map((facts, index) => wareCard(facts, index, pickedOut(pick, facts)));
  const { label, head } = bonusHeading(shop.bonus, !!shop.laid);
  const extra = bonus.length
    ? `<aside class="den-bonus" aria-label="${label}">
        <p class="bonus-head">${head}</p>
        <div class="bonus-wares" role="list">${bonus.map((facts, index) => wareCard(facts, bays.length + index, pickedOut(pick, facts), true)).join('')}</div>
      </aside>`
    : '';
  return `${toolsMarkup(model, seed)}
    <section class="stand" aria-label="The stand">
      ${standDress(model.workshop)}
      ${nextMeasureMarkup(model, rulesOpen)}
      <div class="wares cols-${Math.max(1, bays.length)}" role="list" aria-label="For sale">
        ${cards.join('') || '<p class="wares-empty">Nothing today.</p>'}
      </div>
      <div class="stand-foot${extra ? ' with-bonus' : ''}">
        ${wareDetail(model, picked, seed)}
        ${extra}
      </div>
      ${denRelicsMarkup(model)}
      ${LOOK_NEW && model.workshop === 'lab' ? odditiesCase(model.round) : ''}
    </section>
    ${tillMarkup(model)}
    ${roomExtras(model)}`;
}

/**
 * What a room sets out besides the stand, on a wide window: the orrery's sun, with the coming Measure
 * written on it, the arm that reaches from it to the planet picked out and the rail he stands behind; the
 * face of the Magus's cabinet, below the booth he stands in; the séance's planchette, which glides to the
 * ware picked out. Each is only a picture of what the stand already says.
 */
function roomExtras(model: Model): string {
  if (model.workshop === 'orrery') {
    const upcoming = model.challenge.upcoming;
    const face = upcoming ? `<div class="orrery-face"><small>Measure</small><b style="--len:${numeralWidth(upcoming.round)}">${roman(upcoming.round)}</b><span>${measureHeading(upcoming)}</span></div>` : '';
    return `<div class="room-extra" aria-hidden="true"><div class="orrery-floor"></div><i class="orrery-arm"></i>${face}</div>`;
  }
  if (model.workshop === 'automaton') return '<div class="room-extra" aria-hidden="true"><div class="magus-face"></div></div>';
  if (model.workshop === 'seance') return `<div class="room-extra" aria-hidden="true"><div class="planchette">${planchetteArt()}</div></div>`;
  return '';
}

/** The panel under the stand for one pick, drawn again on its own when another ware is picked out. */
export function detailFor(model: Model, pick: WarePick | null): string {
  const shop = model.shop;
  const facts = shop && pick ? wareFacts(model, pick.kind, pick.offer) : null;
  return wareDetail(model, facts, model.round * 97 + (shop?.visit?.restocks ?? 0) * 31);
}

/** The room behind him: his laboratory, or another room earned (themes.ts). */
function denRoom(theme: WorkshopTheme): string {
  return theme === 'lab' ? labScene() : workshopRoom(theme);
}

let labDrawn = '';
/**
 * His laboratory, with the engraved edition's window in it. The drawing is fixed, so it is built once, or
 * drawn ahead (src/art/drawer.ts); the room is only ever in the Workshop once.
 */
function labScene(): string {
  labDrawn ||= takeAhead('den:5') ?? denScene(5, ENGRAVED ? egWorkshopWindow() : '');
  return labDrawn;
}

/**
 * The den. In the laboratory, and on a narrow window, the stage is no box at all and everything in it is
 * laid out about the room; in the other rooms on a wide window it is the room's picture, scaled to fit
 * (fitStage), with him, his words and the stand set into it.
 */
/** The room's picture is drawn 1440 by 900 and scaled to fit the den, above the joist along its foot. */
const STAGE_W = 1440;
const STAGE_H = 900;
const STAGE_FLOOR = 22;
/**
 * How far his arm reaches for the purse, in the measure of his figure (320 across): a little past the
 * longest reach any room's picture asks of it (the Orrery's).
 */
const ARM_REACH = 240;

function fitStage(den: HTMLElement): void {
  const w = den.clientWidth;
  const h = den.clientHeight - STAGE_FLOOR;
  if (w <= 0 || h <= 0) return;
  const k = Math.min(w / STAGE_W, h / STAGE_H);
  den.style.setProperty('--zk', k.toFixed(4));
  den.style.setProperty('--zx', `${((w - STAGE_W * k) / 2).toFixed(1)}px`);
  den.style.setProperty('--zy', `${((h - STAGE_H * k) / 2).toFixed(1)}px`);
}

function workshopLeaf(): string {
  return `<div class="den-leaf" aria-hidden="true">${egWorkshopPlate()}</div>`;
}

function denMarkup(theme: WorkshopTheme): string {
  return `<section class="den${theme === 'lab' ? '' : ' staged'} offstage" inert data-strain="0" data-theme="${theme}" aria-label="The Workshop">
    <div class="den-room" id="den-room">${denRoom(theme)}</div>
    <div class="den-stage" id="den-stage">
      ${ENGRAVED && theme === 'lab' ? workshopLeaf() : ''}
      <div class="stage-host" id="stage-back">${stageBack(theme)}</div>
      <div class="trader" id="trader">${ENGRAVED ? egKeeper() : trader()}</div>
      <p class="speech" id="speech" hidden></p>
      <div class="den-wares" id="den-wares"></div>
    </div>
    <svg class="snatch" id="snatch" aria-hidden="true"></svg>
    <div class="drops" id="drops" aria-hidden="true"></div>
  </section>`;
}

function naturePrompt(nature: IntrinsicId, count: number): string {
  const name = INTRINSIC_DEFS[nature].name;
  const amount = count === 1 ? 'a plain Stone' : count === 2 ? 'two plain Stones' : `${count} plain Stones`;
  const result = nature === 'gold' || nature === 'malachite' ? name
    : count > 1 ? `${name}s` : `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;
  return `Choose ${amount} to become ${result}`;
}

export function naturePickMarkup(model: Pick<Model, 'picking' | 'eligible' | 'degrees'> & GiftPreview): string {
  const pick = model.picking;
  if (pick?.kind !== 'nature') return '';
  const relic = RELIC_DEFS[pick.relic];
  const rod = pick.relic === 'divining-rod' ? rodPrize(model) : null;
  const innate = rod?.nature ?? pick.nature;
  const nature = INTRINSIC_DEFS[innate];
  const price = pick.purchase ? ` · $${relicPrice(pick.relic, model.degrees?.level)}` : '';
  const cards = model.eligible.map(stone => {
    const chosen = pick.selected.includes(stone.id);
    const result = chosen ? { ...stone, intrinsic: innate, rarity: nature.rarity,
      baseValue: limitInventory(stone.baseValue + (rod ? GEODE.growth : 0)) } : stone;
    return `<button type="button" class="pick${chosen ? ' chosen' : ''}" data-act="nature-stone" data-id="${stone.id}"
      aria-pressed="${chosen}" aria-label="${pickName(result)}" ${stoneAttrs(result)}>
      ${stoneSvg(result)}<span>${colorName(stone.color)} ${chipLabel(result)} · ${result.baseValue}</span>
    </button>`;
  }).join('');
  return `<div class="tray service-tray inscription-tray nature-tray" data-act="sheet" role="dialog" aria-modal="true" aria-labelledby="nature-title">
    <header class="tray-head">
      <div class="tray-die">${relicMedallion(pick.relic)}</div>
      <div><p class="hand-eyebrow">${relic.name}${price}</p>
        <h2 class="hand-title" id="nature-title" tabindex="-1">${naturePrompt(innate, pick.count)}</h2>
        <p class="hand-note">${rod ? `+20 base value · Gain ${rod.prize} without its stone gift.` : 'Color, base value and inscriptions stay the same.'}</p>
      </div>
    </header>
    <div class="felt-grid">${cards}</div>
    <div class="tray-actions">
      ${pick.purchase ? keyButton('cancel-pick', 'Cancel') : ''}
      <span class="nature-count" role="status">${pick.selected.length} of ${pick.count} selected</span>
      <button type="button" class="key gilt" data-act="confirm-nature" ${pick.selected.length === pick.count ? '' : 'disabled'}>
        <span>${pick.purchase ? 'Buy relic' : 'Confirm'}${price}</span>
      </button>
    </div>
  </div>`;
}

export function stonePickMarkup(model: Model): string {
  const offer = model.picking?.kind === 'stone' ? model.shop?.stones[model.picking.offer] : null;
  const repeats = offer && repeatCut(offer.type) ? 1 + copies(model.relics, 'multiplication') : 1;
  const cards = model.eligible.map((stone) => `<button type="button" class="pick" data-act="choose-stone" data-id="${stone.id}" ${stoneAttrs(stone)} aria-label="${pickName(stone)}">
    ${stoneSvg(stone)}
    <span>${chipLabel(stone)} · ${stone.baseValue}${offer && (repeats > 1 || hasEnhancement(stone, offer.type)) ? ` → ${stackName(STONE_DEFS[offer.type].name, copies(enhancementsOf(stone), offer.type) + repeats)}` : ''}</span>
  </button>`).join('');
  return `<div class="tray service-tray inscription-tray" data-act="sheet">
    <header class="tray-head">
      ${offer ? `<div class="tray-die">${punchDie(offer.type)}</div>` : ''}
      <div><p class="hand-eyebrow">Inscription${offer ? ` · ${STONE_DEFS[offer.type].name}` : ''} · $${offer ? inscriptionPrice(offer.type) : PRICES.stone}</p>
      <h2 class="hand-title">Choose a stone to inscribe</h2>
      <p class="hand-note">Selecting a stone buys the inscription. ${offer && repeatCut(offer.type) ? `Adds ${repeats} to the chosen stone, even if already inscribed.` : 'A stone can carry different inscriptions.'}${model.relics.includes('the-lapidary') ? ` ${RELIC_DEFS['the-lapidary'].name} adds +${LAPIDARY_GROWTH * copies(model.relics, 'the-lapidary')} to its base value.` : ''}</p></div>
    </header>
    <div class="felt-grid">${cards}</div>
    <div class="tray-actions">${keyButton('cancel-pick', 'Cancel')}</div>
  </div>`;
}

function lensStones(stones: Stone[] = []) {
  return stones.filter(stone => stone.baseValue >= LENS.low);
}

export function engravingPickMarkup(model: Pick<Model, 'picking' | 'boardId' | 'engravings'> & {
  challenge: Pick<ChallengeModel, 'upcoming'>;
  shop: Pick<Shop, 'engravings'> | null;
  stones?: Stone[];
  relics?: RelicId[];
}): string {
  const picking = model.picking?.kind === 'engraving' ? model.picking : null;
  const offer = model.shop?.engravings[picking?.offer ?? -1];
  if (!picking || !offer) return '';
  const def = ENGRAVING_DEFS[offer.id];
  const geometry = boardOf(model.boardId);
  const upcoming = model.challenge.upcoming;
  // The next Measure starts empty, even when the previous board still holds stones.
  const layer = boardLayer(upcoming, geometry, []);
  const notes = geometry.points.map(({ id }) => pointNotes(upcoming, id, [], geometry.neighbors[id], undefined, undefined, geometry.mills));
  const quiet = engravingNote(upcoming);
  const details = picking.pos == null ? [] : notes[picking.pos];
  const needsCrossing = ['convergence', 'conductor', 'amplifying-seal'].includes(offer.id);
  const placementHint = (pos: number) => needsCrossing && geometry.millsAt[pos].length < 2
    ? `${def.name} needs two mill lines to meet. It will have no effect here.` : '';
  const caution = picking.pos == null ? '' : placementHint(picking.pos);
  const linesHere = picking.pos == null ? 0 : geometry.millsAt[picking.pos].length;
  const hint = (() => {
    switch (offer.id) {
      case 'aqueduct': {
        if (picking.pos == null || picking.pair == null) return 'Choose ends on separate mill lines. A junction can serve several lines.';
        const board = model.relics?.includes('the-crooked-rule') ? withCrooked(geometry) : geometry;
        const far = board.millsAt[picking.pair];
        const count = board.millsAt[picking.pos].reduce((n, a) =>
          n + far.filter(b => !millsSharePosition(a, b, board)).length, 0);
        if (!count) return 'All these lines already touch. Try a point farther away.';
        return count === 1 ? 'Connects one pair of separate mills.' : `Can connect ${count} pairs of separate mills.`;
      }
      case 'looking-glass': return model.boardId === 'nexus' ? 'The center has no other point to reflect. Choose a point off center.' : '';
      case 'forge': return 'Three base-10 stones become 1, 28 and 1. A Double can feed four partners into one stone.';
      case 'pyre': return 'Leave a red stone in your hand to offer when a red mill scores here. It returns next Measure.';
      case 'whirlpool': return 'Slide a blue stone away, then choose a stone to pull into the empty point.';
      case 'orchard': return 'Green mills grow the stones each time. This point pays $3 once per Measure.';
      case 'crossroads': return 'Leave this point open to bring a distant stone into a nearly complete mill.';
      case 'spring': return 'Return a partner to open the line again while your strongest stone stays in place.';
      case 'reversal': return 'Try exchanging the missing colors of two unfinished mills in a single free swap.';
      case 'bell': return 'Leave mills standing elsewhere before you finish a high-scoring line here.';
      case 'doppelganger': return 'Use the Doppelgänger button to pick a model before you move. Its original stays on the board.';
      case 'keystone': return picking.pos == null ? '' : 'With every neighbor occupied, this point adds +' + 20 * geometry.neighbors[picking.pos].length + '.';
      case 'anchor': return 'A Workshop reservation takes priority. The Living Board can leave this stone on the board instead.';
      case 'gilded': return 'Two scores here repay the price. An Eternal repeat counts.';
      case 'prismatic': return 'Cross two colors here to finish two mills at once.';
      default: return '';
    }
  })();
  const eligible = offer.id === 'lens' ? lensStones(model.stones) : [];
  const lensNote = offer.id !== 'lens' ? '' : eligible.length
    ? `<p class="hand-note" style="max-height:4.5em;overflow:auto" tabindex="0">Eligible stones: ${eligible.map(s =>
        `${colorName(s.color)} ${stoneLabel(s)} · ${s.baseValue} ×${s.baseValue >= LENS.high ? 3 : 2}`).join(' / ')}</p>`
    : '<p class="hand-note">No stones qualify yet.</p>';
  // The color marks are named in full before any point is chosen: they decide which stones may stand
  // on a cut at all. The Prism Cut on a colored point says what it would let through.
  const colors = colorMarksLine(upcoming, (pos) => roman(pos + 1));
  const prism = offer.id === 'prismatic' && picking.pos != null ? prismaticCutNote(upcoming, picking.pos) : '';
  const warning = upcoming && (layer || quiet)
    ? `<div class="cut-forecast" aria-live="polite"><b>Measure ${roman(upcoming.round)}</b> · ${[
        quiet,
        picking.pos == null && colors ? `Colors: ${colors}.` : '',
        prism,
        ...details.map((note) => `${note.name}. ${note.text}`),
        !details.length && layer ? (picking.pos == null ? 'Select a marked point to read its Affliction.' : 'No Affliction here.') : '',
      ].filter(Boolean).join(' ')}</div>`
    : '';
  // For paired engravings, the first may carry other engravings, the second none at all.
  const paired = pairedEngraving(offer.id);
  const pair = paired ? picking.pair ?? null : null;
  const seeking = paired && picking.pos != null;
  const seats = geometry.points.map((point) => {
    const marks = model.engravings[point.id] ?? [];
    const first = picking.pos === point.id;
    const second = pair === point.id;
    // Once the first end is chosen, only a point with no engraving may take the second; the first may be pressed again to let it go.
    const taken = seeking ? !first && marks.length > 0 : !canStartEngraving(model, offer.id, point.id);
    const selected = first || second;
    const icons = marks.map((id) => engravingMark(id)).join('');
    const hint = [placementHint(point.id), ...notes[point.id].map((note) => `${note.name}. ${note.text}`)].filter(Boolean).join(' ');
    return `<button type="button" class="pick-seat${taken ? ' taken' : ''}${selected ? ' chosen' : ''}" data-act="engrave-pos" data-pos="${point.id}" style="left:${point.x}%;top:${point.y}%" ${taken ? 'disabled' : ''} aria-pressed="${selected}" aria-label="Point ${point.id + 1}${hint ? `. ${hint}` : ''}" ${hint ? `title="${hint}"` : ''}>${seatArt(point.id)}<span class="pick-marks">${icons}</span>${selected ? `<span class="pick-new">${engravingMark(offer.id)}</span>` : ''}</button>`;
  }).join('');
  const link = paired && picking.pos != null && pair != null
    ? `<svg class="wormhole-links" viewBox="0 0 100 100" aria-hidden="true">${pairPath(geometry.points[picking.pos], geometry.points[pair], offer.id === 'aqueduct')}</svg>`
    : '';
  const ready = picking.pos != null && canStartEngraving(model, offer.id, picking.pos)
    && (!paired || (pair != null && pair !== picking.pos && model.engravings[pair]?.length === 0));
  const after = [...(model.engravings[picking.pos ?? -1] ?? []), offer.id];
  if (repeatMark(offer.id)) for (const id of model.relics ?? []) if (id === 'master-engraver') after.push(offer.id);
  const chosen = picking.pos == null
    ? (paired ? 'Choose the first point on the board.' : 'Choose a point on the board.')
    : paired && pair == null
    ? `Point ${roman(picking.pos + 1)}. Now choose the second point, one with no engraving.`
    : paired
    ? `Points ${roman(picking.pos + 1)} and ${roman((pair as number) + 1)}, joined.`
    : `Point ${roman(picking.pos + 1)}: ${[...new Set(after)].map(id => stackName(ENGRAVING_DEFS[id].name, copies(after, id))).join(' · ')}`;
  return `<div class="tray engrave-tray" data-act="sheet">
    <header class="tray-head">
      <div class="tray-die">${stencilPlate(offer.id)}</div>
      <div><p class="hand-eyebrow">Engraving · $${def.price}</p>
      <h2 class="hand-title">${def.name}</h2>
      <p class="hand-note">${def.effect}</p>${lensNote}</div>
    </header>
    <div class="install-face board-${geometry.id}">${miniFace(geometry)}${link}${seats}${layer ? `<svg class="challenge-layer" viewBox="0 0 100 100" aria-hidden="true">${layer}</svg>` : ''}</div>
    ${warning}
    ${caution ? `<div class="cut-forecast" role="status">${caution}</div>` : ''}
    <p class="hand-note center">${chosen}${linesHere && !paired ? ' · ' + linesHere + (linesHere === 1 ? ' line' : ' lines') : ''}${hint ? '<br>' + hint : ''}</p>
    <div class="tray-actions">
      <button type="button" class="key gilt" data-act="confirm-engraving" ${ready ? '' : 'disabled'}><span>${paired ? 'Engrave both points' : 'Engrave here'} · $${def.price}</span></button>
      ${keyButton('cancel-pick', 'Cancel')}
    </div>
  </div>`;
}

function butcherNote(shares: number[] = []): string {
  if (!shares.length) return '';
  const total = shares.reduce((sum, n) => sum + n, 0);
  const groups = new Map<number, number>();
  for (const amount of shares) groups.set(amount, (groups.get(amount) ?? 0) + 1);
  const split = [...groups].map(([amount, n]) => !amount ? `${n} unchanged`
    : n === 1 ? `1 stone +${amount}` : `${n} stones +${amount} each`);
  return `<span class="butcher-note"><strong>${RELIC_DEFS.butcher.name} · +${total} base point${total === 1 ? '' : 's'}</strong><br>${split.join(' · ')}</span>`;
}

/**
 * A stone laid out in the opened bag. It takes the keys' focus itself, so its tip shows to them as it does
 * under the pointer; inside a key of its own (the Curator's) the key takes the focus instead.
 */
function stoneChip(stone: Stone, focus = true, gain = 0, wild: WildSource = ''): string {
  const keys = focus ? ` tabindex="0" role="img" aria-label="${pickName(stone)}${wild ? ', ' + WILD_LABEL[wild] : ''}${gain ? `, The Butcher +${gain}` : ''}"` : '';
  return `<div class="pick" ${stoneAttrs(stone)}${keys}${wild ? ` data-wild="${wild}"` : ''}>
    ${stoneSvg(stone)}
    <span>${wild ? '<strong>Wild</strong> · ' : ''}${chipLabel(stone)} · ${stone.baseValue}${gain ? ` <strong>(+${gain})</strong>` : ''}</span>
  </div>`;
}

/** The whole collection, tipped out and sorted into piles by where each stone is now. */
export function bagMarkup(model: Model): string {
  const counts: Record<Color, number> = { red: 0, blue: 0, green: 0, prismatic: 0 };
  for (const stone of model.stones) counts[stone.color] += 1;
  const tally = (['red', 'blue', 'green', 'prismatic'] as Color[])
    .filter((color) => counts[color] > 0)
    .map((color) => colorSwatch(color, false, counts[color])).join(' ');
  const piles: [string, Stone[]][] = model.phase === 'playing'
    ? [
        ['In the bag', model.bag],
        ['In your hand', model.hand],
        ['On the board', model.board.filter((stone): stone is Stone => !!stone && !stone.spectral)],
        ['Discard pile', model.discard],
        // Only temporarily removed stones return at the end of the Measure.
        ['Out of play', model.ashes],
      ]
    : [['Your stones', model.stones]];
  const butcher = model.phase === 'shop' ? model.shop?.services.find(item => item.id === 'cull')?.butcher : undefined;
  const gains = new Map(butcher?.map(entry => [entry.stoneId, entry.amount]));
  const wilds = new Map<Stone, WildSource>();
  if (model.phase === 'playing') {
    for (const stone of model.hand) wilds.set(stone, wildSource(model, stone));
    model.board.forEach((stone, pos) => { if (stone) wilds.set(stone, wildSource(model, stone, pos)); });
  }
  const sections = piles.filter(([, stones]) => stones.length).map(([label, stones]) =>
    `<section class="pile"${label === 'Discard pile' ? ' id="set-aside"' : ''}><p class="pile-label">${label} <b>${stones.length}</b></p><div class="felt-grid">${stones.map((stone) => stoneChip(stone, true, gains.get(stone.id), wilds.get(stone))).join('')}</div></section>`).join('')
    + (model.phase === 'playing' ? historyMarkup(model.discards, model.discard, model.relicMarks) : '');
  return `<div class="tray collection" data-act="sheet" role="dialog" aria-modal="true" aria-label="The bag">
    <header class="tray-head">
      <div class="tray-die">${LOOK_NEW ? stoneBag(4) : pouch(4)}</div>
      <div><p class="hand-eyebrow">The bag, opened</p>
      <h2 class="hand-title">${model.stones.length} stones</h2>
      <p class="hand-note">${tally}</p>${butcher ? `<p class="hand-note">${butcherNote(butcher.map(entry => entry.amount))}</p>` : ''}</div>
    </header>
    <div class="piles">${sections || '<p class="hand-note">The bag is empty.</p>'}</div>
    <div class="tray-actions">${model.phase === 'shop' ? bagCullKey(model) : ''}${keyButton('close-bag', 'Return them to the bag')}</div>
  </div>`;
}

/** In the Workshop the opened bag offers the cull as well: the same tray as the key in the bar. */
function bagCullKey(model: Model): string {
  const cull = cullOffer(model);
  if (!cull || cull.sold) return '';
  const refused = cull.why ? ` aria-disabled="true" data-why="${cull.why}"` : '';
  return `<button type="button" class="key bag-cull${cull.why ? ' cannot' : ''}" data-act="buy-ware" data-kind="service" data-offer="${cull.offer}"${refused}><span>Cull a stone</span><b>${cull.price === 0 ? 'Free' : `$${cull.price}`}</b></button>`;
}

/** Only show the bag while choosing a source or an Alembic recipient. */
function serviceStones(stones: Stone[], act: 'service-stone' | 'crucible-heir', selected?: string | null): string {
  return `<div class="felt-grid">${stones.map((stone) => `<button type="button" class="pick${stone.id === selected ? ' chosen' : ''}"
    data-act="${act}" data-id="${stone.id}" ${stoneAttrs(stone)} aria-label="${pickName(stone)}" ${act === 'crucible-heir' ? `aria-pressed="${stone.id === selected}"` : ''}>
    ${stoneSvg(stone)}<span>${colorName(stone.color)} ${chipLabel(stone)} · ${stone.baseValue}</span>
  </button>`).join('')}</div>`;
}

function serviceStone(stone: Stone, caption: string): string {
  return `<div class="service-sample">${stoneSvg(stone)}<span>${caption}</span></div>`;
}

/** Dye previews the actual stone, including its nature and inscriptions. Carve starts here. */
function serviceColors(stone: Stone | null, selected: Color | null, base: number): string {
  const colors: OrdinaryColor[] = ['red', 'blue', 'green'];
  return `<div class="service-colors">${colors.filter(color => color !== stone?.color).map(color => {
    const result: Stone = stone ? { ...stone, color } : { id: `carve-${color}`, color, type: 'ordinary', intrinsic: 'stone', baseValue: base };
    return `<button type="button" class="service-color" data-act="service-color" data-color="${color}" aria-pressed="${color === selected}">
      ${stoneSvg(result)}<span>${colorName(color)}</span>
    </button>`;
  }).join('')}</div>`;
}

export function servicePickMarkup(model: Model): string {
  const picking = model.picking?.kind === 'service' ? model.picking : null;
  const offer = picking ? model.shop?.services[picking.offer] : null;
  if (!picking || !offer) return '';
  const { id } = offer;
  const def = SERVICE_DEFS[id];
  const price = model.freeService || (id === 'cull' && model.relics.includes('devils-contract')) ? 'free' : `$${def.price}`;
  const stone = model.stones.find(s => s.id === picking.stoneId) ?? null;
  const header = (title: string, note: string) => `<header class="tray-head">
    <div class="tray-die">${serviceTicket(id)}</div>
    <div><p class="hand-eyebrow">${def.name} · ${price}</p>
    <h2 class="hand-title" id="service-title" tabindex="-1">${title}</h2>
    <p class="hand-note">${note}</p></div>
  </header>`;
  const cancel = keyButton('cancel-pick', 'Cancel');
  const dialog = 'data-act="sheet" role="dialog" aria-modal="true" aria-labelledby="service-title"';
  const count = model.stones.length;
  if (id !== 'carve' && !stone) {
    const verb = { dye: 'dye', polish: 'polish', replicate: 'copy', cull: 'remove' }[id];
    const reserved = id === 'cull' || id === 'dye' ? model.lesson?.reservedStone : undefined;
    const note = id === 'cull' ? `You have ${count} stones. Your bag needs at least ${MIN_BAG}.`
      : id === 'replicate' ? 'The copy has the same color, base value, nature and inscriptions.'
      : def.effect;
    return `<div class="tray service-tray" ${dialog}>
      ${header(`Choose a stone to ${verb}`, reserved ? note + ' Your inscribed stone is set aside for the Double Mill.' : note)}
      ${serviceStones(model.stones.filter(s => s.id !== reserved), 'service-stone')}
      <div class="tray-actions">${cancel}</div>
    </div>`;
  }

  const color = picking.color && picking.color !== 'prismatic' && picking.color !== stone?.color ? picking.color : null;
  const arrow = '<span class="service-arrow" aria-hidden="true">→</span>';
  let heading = '', preview = '', action = '';
  if (id === 'carve') {
    const base = BASE_VALUE + inheritance(model);
    heading = header('Choose a color', `Add a plain stone with base value ${base} to your bag.`);
    preview = serviceColors(null, color, base);
    action = color ? `Carve ${color}` : 'Carve';
  } else if (stone) {
    const name = `${stoneLabel(stone)} · Base ${stone.baseValue}`;
    const original = serviceStone(stone, colorName(stone.color));
    if (id === 'dye') {
      heading = header('Choose a new color', name);
      preview = original + arrow + serviceColors(stone, color, stone.baseValue);
      action = color ? `Dye ${color}` : 'Dye';
    } else if (id === 'polish') {
      heading = header('Increase base value', `${stoneLabel(stone)} · ${colorName(stone.color)}`);
      preview = serviceStone(stone, `Base ${stone.baseValue}`) + arrow
        + serviceStone({ ...stone, baseValue: stone.baseValue + 10 }, `Base ${stone.baseValue + 10}`);
      action = 'Polish';
    } else if (id === 'replicate') {
      heading = header('Make an exact copy', name);
      preview = serviceStone(stone, `Original · ${colorName(stone.color)}`) + '<span class="service-arrow">+</span>' + serviceStone(stone, 'New copy');
      action = 'Make copy';
    } else {
      heading = header('Remove this stone?', name);
      const split = butcherNote(butcherShares(stone.baseValue, count - 1, model.relics));
      preview = original + `<p class="hand-note">Gone for the rest of this Attempt.<br>Your bag will have ${count - 1} stones.${split}</p>`;
      action = 'Remove stone';
    }
  }
  const ready = (id !== 'carve' && id !== 'dye') || !!color;
  const back = stone ? `<button type="button" class="key" data-act="service-back" data-offer="${picking.offer}" data-id="${stone.id}"><span>Change stone</span></button>` : '';
  return `<div class="tray service-tray service-review" ${dialog}>
    ${heading}
    <div class="service-preview ${id}">${preview}</div>
    ${id === 'cull' && stone ? serviceTransfer(model, stone) : ''}
    <div class="tray-actions">
      ${back}${cancel}
      <button type="button" class="key gilt" data-act="confirm-service" ${ready ? '' : 'disabled'}><span>${action} · ${price}</span></button>
    </div>
  </div>`;
}

function serviceTransfer(model: Model, stone: Stone): string {
  if (!model.relics.includes('the-copper-crucible') || model.picking?.kind !== 'service') return '';
  const kept = [...new Set(enhancementsOf(stone))];
  if (!kept.length) return '';
  const { inscription, to } = model.picking.crucible ?? {};
  const heirs = inscription ? model.stones.filter(s => s.id !== stone.id && !hasEnhancement(s, inscription)) : [];
  const heir = heirs.find(s => s.id === to);
  const note = inscription && heir
    ? `Its ${STONE_DEFS[inscription].name} passes to ${pickName(heir)}. Select again to undo.`
    : 'No inscription will be saved.';
  return `<section class="crucible-pick">
    <p class="pile-label">${RELIC_DEFS['the-copper-crucible'].name} · Optional</p>
    <p class="hand-note">Choose one inscription to save, then the stone to receive it.</p>
    <div class="tray-row">${kept.map(type => `<button type="button" class="key tray-key${inscription === type ? ' on' : ''}" data-act="crucible-type" data-type="${type}" aria-pressed="${inscription === type}"><span>${inscription === type ? '✓ ' : ''}${STONE_DEFS[type].name}</span></button>`).join('')}</div>
    ${!inscription ? '' : heirs.length ? serviceStones(heirs, 'crucible-heir', to) : '<p class="hand-note">No other stone can receive this inscription.</p>'}
    <p class="hand-note" role="status">${note}</p>
  </section>`;
}

/** The Workshop's relic choices: which mill The Living Board keeps, and The Wandering Sigil's move. */
function denRelicsMarkup(model: Model): string {
  const tray = model.denTray;
  const head = model.instrumentId === 'automaton' ? automatonDen() : '';
  if (!tray) return head && `<div class="den-relics">${head}</div>`;
  const key = (relic: RelicId, arg: string, label: string, on = false) =>
    `<button type="button" class="key tray-key${on ? ' on' : ''}" data-act="relic" data-relic="${relic}" data-arg="${arg}" aria-pressed="${on}"><span>${label}</span></button>`;
  const living = tray.living.length
    ? `<section class="den-relic"><h3>${RELIC_DEFS['the-living-board'].name}</h3><p class="den-relic-rule">The chosen mill's stones begin the next Measure on their points.</p>
        <div class="tray-row">${tray.living.map((entry) => key('the-living-board', entry.arg, entry.label, entry.on)).join('')}</div></section>`
    : '';
  let strip = '';
  if (tray.strip.length) {
    const geometry = boardOf(model.boardId);
    const at = tray.strip.filter((mark) => mark.order != null)
      .map(({ pos, color, order }) => `<i class="strip-point ${color}" style="left:${geometry.points[pos].x}%;top:${geometry.points[pos].y}%">${order}</i>`).join('');
    strip = `<section class="den-relic den-strip"><h3>${INSTRUMENT_DEFS.scribe.name}</h3><p class="den-relic-rule">Circle up to three placements from the last Measure. They return as ink with your second, fourth and sixth placement or slide.</p>
        <div class="strip-row"><div class="sigil-map board-${geometry.id}" aria-hidden="true">${miniFace(geometry, 4)}${at}</div>
        <div class="tray-row">${tray.strip.map(({ label, arg, order }) => `<button type="button" class="key tray-key${order ? ' on' : ''}" data-act="relic" data-relic="scribe" data-arg="${arg}" aria-pressed="${!!order}"><span>${order ? `<b>${order}</b> · ` : ''}${label}</span></button>`).join('')}</div></div></section>`;
  }
  const sigil = tray.sigil;
  let sigilPart = '';
  if (sigil && !sigil.open) {
    sigilPart = `<section class="den-relic"><h3>${RELIC_DEFS['the-wandering-sigil'].name}</h3>
        <div class="tray-row">${sigil.options.map((entry) => key('the-wandering-sigil', entry.arg, entry.label)).join('')}</div></section>`;
  } else if (sigil) {
    // A small map of the board: the engraved points in gilt, the chosen one ringed, and the points
    // that may be pressed now.
    const geometry = boardOf(model.boardId);
    const pressable = new Map(sigil.points.map((point) => [point.pos, point]));
    const dots = geometry.points.map((point, pos) => {
      const press = pressable.get(pos);
      const cls = `sigil-point${sigil.engraved.includes(pos) ? ' engraved' : ''}${sigil.from === pos ? ' from' : ''}${press ? ' open' : ''}`;
      const style = `left:${point.x}%;top:${point.y}%`;
      return press
        ? `<button type="button" class="${cls}" style="${style}" data-act="relic" data-relic="the-wandering-sigil" data-arg="${press.arg}" aria-label="${press.label}" title="${press.label}"></button>`
        : `<i class="${cls}" style="${style}" aria-hidden="true"></i>`;
    }).join('');
    sigilPart = `<section class="den-relic"><h3>${RELIC_DEFS['the-wandering-sigil'].name}</h3><p class="den-relic-rule">${sigil.prompt}</p>
        <div class="sigil-map board-${geometry.id}">${miniFace(geometry, 4)}${dots}</div>
        <div class="tray-row">${sigil.options.map((entry) => key('the-wandering-sigil', entry.arg, entry.label)).join('')}</div></section>`;
  }
  return `<div class="den-relics">${living}${strip}${sigilPart}${head}</div>`;
}

/** One relic key in the tray beneath the board. */
function trayKeyMarkup(key: TrayKey, cls = 'tray-key'): string {
  const title = key.title ? ` title="${key.title.replace(/"/g, '&quot;')}"` : '';
  return `<button type="button" class="key ${cls}${key.on ? ' on' : ''}" data-act="relic" data-relic="${key.relic}" data-arg="${key.arg}"${key.disabled ? ' disabled' : ''}${title} aria-pressed="${!!key.on}">
    <span>${key.label}</span>${key.note ? `<b class="tray-note">${key.note}</b>` : ''}</button>`;
}

function trayMarkup(tray: RelicTray): string {
  const pages = tray.pages.length
    ? `<div class="book-pages" aria-label="The next stones in the bag, top first">${tray.pages.map((stone, index) => {
      const place = tray.order.indexOf(index);
      const label = `${colorName(stone.color)}, ${stoneLabel(stone)}${place >= 0 ? `, drawn ${['first', 'second', 'third'][place]}` : ''}`;
      return tray.arranging
        ? `<button type="button" class="book-page${place >= 0 ? ' placed' : ''}" data-act="relic" data-relic="the-open-book" data-arg="page:${index}" ${place >= 0 ? 'disabled' : ''} aria-label="${label}">${stoneSvg(stone)}${place >= 0 ? `<b>${place + 1}</b>` : ''}</button>`
        : `<span class="book-page" aria-label="${label}">${stoneSvg(stone)}</span>`;
    }).join('')}</div>`
    : '';
  const row = (keys: TrayKey[], cls = '') => (keys.length ? `<div class="tray-row${cls}">${keys.map((key) => trayKeyMarkup(key)).join('')}</div>` : '');
  // While something is asked, the keys of the relic that asks keep by its words and the rest wait in a row of their own.
  const own = tray.prompt && (tray.choices.length > 0 || tray.arranging)
    ? tray.keys.filter((key) => key.on || key.arg === 'prev' || key.arg === 'next') : tray.keys;
  const waiting = row(tray.keys.filter((key) => !own.includes(key)), ' waiting');
  const beside = row(own) + (tray.arranging ? '' : pages);
  const prompt = tray.prompt ? `<p class="tray-prompt">${tray.prompt}</p>` : '';
  const choices = tray.choices.length ? `<div class="tray-row choices">${tray.choices.map((key) => trayKeyMarkup(key, 'tray-choice')).join('')}</div>` : '';
  return ENGRAVED
    ? `${prompt}${tray.arranging ? pages : ''}${choices}${beside ? `<div class="tray-controls">${beside}</div>` : ''}${waiting}`
    : `${pages}${waiting}${row(own)}${prompt}${choices}`;
}

function shopKey(model: Model): string {
  const shop = model.shop;
  if (!shop) return '';
  return [
    model.money,
    model.millUpgrade,
    model.roundScore,
    model.reservation?.used,
    model.lamplit?.join('+'),
    shop.stones.map((offer) => `${offer.type}:${offer.sold}`).join(','),
    (shop.stock ?? []).map((offer) => `${offer.stone.id}:${offer.stone.intrinsic}:${offer.stone.color}:${offer.sold}`).join(','),
    shop.services.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.relics.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.engravings.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.mastery.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    (shop.bays ?? []).map((bay) => `${bay.kind}${bay.offer}`).join(','),
    (shop.bonus ?? []).map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.visit ? `${shop.visit.restocks}:${shop.visit.studied}:${shop.visit.served.join('+')}` : '',
    model.freeService,
    FORMATION_IDS.map((id) => model.mastery[id]).join(','),
    model.relics.join(','),
    model.bag.map((stone) => stoneLabel(stone)).join(','),
    model.challenge.upcoming ? layerKey(model.challenge.upcoming, []) : '',
    model.challenge.later ? `${model.challenge.later.round}:${model.challenge.later.omens.join('+')}` : '',
    model.challenge.reward,
    model.challenge.extraRelics,
    ruleKey(model.challenge.rules),
    model.denTray ? JSON.stringify(model.denTray) : '',
  ].join('|');
}

/** The challenge controls: force any Omen or Affliction on the Measure in play, mark single points, and look at the state. */
function debugOmenMarkup(): string {
  const group = (tier: 'lesser' | 'greater' | 'final') => `<optgroup label="${OMEN_TIER_NAMES[tier]}">${OMEN_IDS.filter((id) => OMEN_DEFS[id].tier === tier).map((id) => `<option value="${id}">${OMEN_DEFS[id].name}</option>`).join('')}</optgroup>`;
  const pick = (id: string, tier: 'lesser' | 'greater' | 'final') => `<select id="${id}">${group(tier)}</select>`;
  const kinds = AFFLICTION_KINDS.map((kind) => `<label class="dbg-kind"><input type="checkbox" value="${kind}"/> ${AFFLICTION_DEFS[kind].name}</label>`).join('');
  const marks = [...AFFLICTION_KINDS.filter((kind) => kind !== 'severance' && kind !== 'seal' && kind !== 'discord' && kind !== 'ratchet').map((kind) => `<option value="${kind}">${AFFLICTION_DEFS[kind].name}</option>`),
    ...SEAL_KINDS.map((kind) => `<option value="seal:${kind}">${SEAL_DEFS[kind].name}</option>`)].join('');
  return `<p class="eyebrow">Omens and Afflictions</p>
    <label>Omen <select id="dbg-omen">${group('lesser')}${group('greater')}${group('final')}</select></label>
    <button type="button" class="btn" data-act="debug-omen">Force on this Measure</button>
    <label>Severity <select id="dbg-severity"><option value="minor">minor</option><option value="moderate" selected>moderate</option><option value="severe">severe</option><option value="final">final</option><option value="endless">endless</option></select></label>
    <div class="dbg-kinds">${kinds}</div>
    <button type="button" class="btn" data-act="debug-affliction">Force Affliction</button>
    <button type="button" class="btn" data-act="debug-clear">Clear this Measure</button>
    <label>Mark <select id="dbg-mark">${marks}</select></label>
    <label>Point <input id="dbg-mark-pos" inputmode="numeric" value="1" /></label>
    <label>Color (glass, lock) <select id="dbg-mark-color"><option value="red">red</option><option value="blue">blue</option><option value="green">green</option></select></label>
    <button type="button" class="btn" data-act="debug-mark">Toggle mark</button>
    <label>Connection <select id="dbg-link"><option value="severance">Severance</option><option value="discord">Discord</option><option value="ratchet">The Ratchet</option></select></label>
    <label>From <input id="dbg-sever-a" inputmode="numeric" value="1" /> to <input id="dbg-sever-b" inputmode="numeric" value="2" /></label>
    <button type="button" class="btn" data-act="debug-sever">Toggle connection</button>
    <button type="button" class="btn" data-act="debug-step">Advance the clock (Instability, Alternation)</button>
    <button type="button" class="btn" data-act="debug-open-seals">Open every Seal</button>
    <label>Lesser ${pick('dbg-lesser', 'lesser')}</label>
    <label>Greater ${pick('dbg-greater', 'greater')}</label>
    <label>Final ${pick('dbg-final', 'final')}</label>
    <button type="button" class="btn" data-act="debug-schedule">Set schedule</button>
    <div class="dbg-strain"><span>Challenges</span><button type="button" class="dbg-chip" data-act="debug-challenges" data-on="1">on</button><button type="button" class="dbg-chip" data-act="debug-challenges" data-on="0">off</button></div>
    <label>Two Omens from <input id="dbg-combined" inputmode="numeric" placeholder="off" /></label>
    <button type="button" class="btn" data-act="debug-combined">Set</button>
    <button type="button" class="btn" data-act="debug-simulate">Simulate schedules</button>
    <pre class="dbg-dump" id="dbg-challenge"></pre>`;
}

function debugMarkup(): string {
  const relics = RELIC_IDS.filter(availableRelic).map((id) => `<option value="${id}">${RELIC_DEFS[id].name}</option>`).join('');
  const types = STONE_TYPES.map((type) => `<option value="${type}">${STONE_DEFS[type].name}</option>`).join('');
  const strain = ['auto', '0', '1', '2', '3', '4'].map((tier) => `<button type="button" class="dbg-chip" data-act="debug-strain" data-tier="${tier}">${tier === 'auto' ? 'auto' : tier}</button>`).join('');
  return `<p class="eyebrow">Debug</p>
    <p id="debug-seed" class="fine">No Attempt yet</p>
    <div class="dbg-strain"><span>Strain</span>${strain}</div>
    <label>Seed <input id="dbg-seed" inputmode="numeric" /></label>
    <button type="button" class="btn" data-act="debug-seed">Start seeded Attempt</button>
    <label>Grant $ <input id="dbg-money" inputmode="numeric" value="10" /></label>
    <button type="button" class="btn" data-act="debug-money">Grant</button>
    <label>Relic <select id="dbg-relic">${relics}</select></label>
    <button type="button" class="btn" data-act="debug-relic">Grant relic</button>
    <label>Stone <select id="dbg-stone"></select></label>
    <label>Type <select id="dbg-type">${types}</select></label>
    <button type="button" class="btn" data-act="debug-upgrade">Upgrade</button>
    <label>Engraving <select id="dbg-engraving">${ENGRAVING_IDS.map((id) => `<option value="${id}">${ENGRAVING_DEFS[id].name}</option>`).join('')}</select></label>
    <label>Point <input id="dbg-engraving-pos" inputmode="numeric" value="1" /></label>
    <button type="button" class="btn" data-act="debug-engraving">Engrave point</button>
    <label>Target <input id="dbg-target" inputmode="numeric" /></label>
    <button type="button" class="btn" data-act="debug-target">Set target</button>
    <label>Actions <input id="dbg-actions" inputmode="numeric" /></label>
    <button type="button" class="btn" data-act="debug-actions">Set actions</button>
    <label>Formation <select id="dbg-formation">${FORMATION_IDS.map((id) => `<option value="${id}">${FORMATION_DEFS[id].name}</option>`).join('')}</select></label>
    <button type="button" class="btn" data-act="debug-layout">Lay out one action short</button>
    <button type="button" class="btn" data-act="debug-restart">Restart Measure</button>
    <button type="button" class="btn" data-act="debug-hold">Hold Measure</button>
    <button type="button" class="btn" data-act="debug-crescendo">Play a crescendo</button>
    ${debugOmenMarkup()}
    <p class="fine">Backtick toggles this panel. Strain changes only how the table looks and sounds, never the rules.</p>`;
}
