import {
  coinStack,
  cog,
  composureAngle,
  composureDial,
  denScene,
  engravingMark,
  faceArt,
  formationSketch,
  grabHand,
  millLines,
  miniFace,
  musicNote,
  notebookIcon,
  peg,
  pouch,
  punchDie,
  relicMedallion,
  rivet,
  roman,
  seatArt,
  stencilPlate,
  stoneSvg,
  tallyAngle,
  tallyDial,
  tallySvg,
  trader,
  traderHands,
  underline,
  wordmark,
} from './art';
import { rand, roughCircle, roughLine } from './art/rough';
import type { NoteKind } from './art/notes';
import { BOARD_IDS, boardOf, completeMillIds, millCenter } from './game/board';
import { ENGRAVING_DEFS, ENGRAVING_IDS, FORMATION_DEFS, FORMATION_IDS, PRICES, RELIC_DEFS, RELIC_IDS, SERVICE_DEFS, STONE_DEFS, STONE_TYPES, enhancementsOf, formationBonus, hasEnhancement, stoneTitle } from './game/defs';
import { INTRINSIC_DEFS, intrinsicOf, rarityOf } from './game/intrinsic';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS } from './game/instruments';
import { formatPoints, fullPoints } from './game/points';
import type { BoardId, Color, EngravingId, FormationId, FormationLevels, InstrumentId, InstrumentState, IntrinsicId, MillColor, Phase, RelicId, ServiceId, Shop, Stone, StoneType } from './game/types';
import { MAKER_PLATE, TIER_NAMES, type Tier } from './strain';
import { gradeOf, MILESTONES, type Grade } from './resonance';

export type Pace = 'tempo' | 'fast' | 'skip';

export interface RunStats {
  round: number;
  endless: boolean;
  runScore: number;
  highest: number;
  mills: number;
  doubles: number;
  relics: RelicId[];
  money: number;
  seed: number;
  victory: boolean;
  /** The longest Resonance chain of the run. */
  chain: number;
}

export interface Model {
  screen: 'title' | 'select' | 'howto' | 'play' | 'victory' | 'defeat';
  muted: boolean;
  pace: Pace;
  debug: boolean;
  seed: number;
  round: number;
  shownScore: number;
  scoreExact: string;
  target: number;
  targetExact: string;
  freeService: boolean;
  actions: number;
  startActions: number;
  money: number;
  relics: RelicId[];
  millUpgrade: number;
  engravings: EngravingId[][];
  lit: number[];
  board: (Stone | null)[];
  hand: Stone[];
  bagCount: number;
  discardCount: number;
  onBoard: number;
  bag: Stone[];
  selectedHand: number | null;
  selectedPos: number | null;
  legal: number[];
  scoring: number[];
  preview: { id: number; color: MillColor }[];
  glow: { id: number; color: MillColor }[];
  forecast: { pos: number; points: number; label: string } | null;
  ghost: { pos: number; stone: Stone } | null;
  hotStone: string | null;
  liftId: string | null;
  popId: string | null;
  flash: RelicId[];
  banner: string | null;
  quip: string | null;
  shake: boolean;
  animating: boolean;
  phase: Phase | 'none';
  bagOpen: boolean;
  ledgerOpen: boolean;
  mastery: FormationLevels;
  formationCounts: FormationLevels;
  holdRound: boolean;
  canEndRound: boolean;
  shop: Shop | null;
  picking: null | { kind: 'stone'; offer: number } | { kind: 'engraving'; offer: number; pos: number | null } | { kind: 'service'; stoneId: string | null; color: Color | null };
  eligible: Stone[];
  lastReward: number;
  roundScore: number;
  scorePulse: boolean;
  stats: RunStats | null;
  stones: Stone[];
  reveal: { id: number; settled: boolean } | null;
  boardId: BoardId;
  choice: { board: BoardId; instrument: InstrumentId };
  instrumentId: InstrumentId;
  instrument: InstrumentState;
  awake: boolean;
  tier: Tier;
  level: number;
  strainOverride: Tier | null;
  roundsKept: number;
  greeting: string | null;
  /** The live Resonance chain. */
  chain: number;
}

export interface Hooks {
  newRun(seed?: number): void;
  chooseBoard(id: BoardId): void;
  chooseInstrument(id: InstrumentId): void;
  beginRun(): void;
  howTo(): void;
  title(): void;
  toggleMute(): void;
  togglePace(): void;
  toggleDebug(): void;
  selectHand(index: number): void;
  seat(pos: number): void;
  piece(pos: number): void;
  hover(pos: number | null): void;
  discard(): void;
  toggleBag(): void;
  closeBag(): void;
  toggleLedger(): void;
  closeLedger(): void;
  buyMastery(offer: number): void;
  endRound(): void;
  buyStone(offer: number): void;
  buyStock(offer: number): void;
  chooseStone(id: string): void;
  buyRelic(offer: number): void;
  buyEngraving(offer: number): void;
  buyService(): void;
  chooseServiceStone(id: string): void;
  chooseServiceColor(color: Color): void;
  confirmService(): void;
  chooseEngraving(pos: number): void;
  confirmEngraving(): void;
  cancelPick(): void;
  leave(): void;
  dragStart(token: string): void;
  dragHover(pos: number | null): void;
  canDrop(pos: number): boolean;
  drop(pos: number): void;
  dragEnd(): void;
  endless(): void;
  debugSeed(seed: number): void;
  debugMoney(amount: number): void;
  debugRelic(id: RelicId): void;
  debugUpgrade(id: string, type: StoneType): void;
  debugEngraving(id: EngravingId, pos: number): void;
  debugTarget(target: number): void;
  debugActions(actions: number): void;
  debugRestart(): void;
  debugHold(): void;
  advanceReveal(): void;
  debugResonance(): void;
  debugStrain(tier: Tier | null): void;
}

export interface View {
  paint(model: Model): void;
  floatAt(x: number, y: number, text: string, tone: string): void;
  /** Musical notes escaping the grille. */
  notes(kind: NoteKind, count: number): void;
  /** The whole instrument jolts. 0 is a nudge, 1 is a slam. */
  jolt(power: number): void;
  /** The tally needle whips round this many times before settling. */
  spin(turns: number): void;
  /** One rivet leaves its hole and comes back. */
  popRivet(): void;
  /** The trader's arm shoots out, takes the coins, and the ware drops to the instrument. */
  snatch(kind: WareKind, offer: number): void;
  /** The trader says something. */
  say(line: string, hold?: number): void;
  /** A mill or formation connects: one more link in the Resonance chain. */
  resonate(hit: ResonanceHit): void;
  /** The chain breaks. */
  slack(held: number, line: string): void;
}

export interface ResonanceHit {
  mills: readonly number[];
  color: MillColor;
  chain: number;
  milestone: string | null;
}

export type WareKind = 'relic' | 'stone' | 'engraving' | 'mastery' | 'stock' | 'service';

export function createView(root: HTMLElement, hooks: Hooks): View {
  root.innerHTML = `<div id="screen"></div><aside id="debug" class="debug" hidden></aside><div id="tip" class="tip" hidden></div>`;
  const screen = root.querySelector('#screen') as HTMLElement;
  const debug = root.querySelector('#debug') as HTMLElement;
  const tip = root.querySelector('#tip') as HTMLElement;
  debug.innerHTML = debugMarkup();

  let mounted: Model['screen'] | null = null;
  let selectKey = '';
  let model: Model | null = null;
  let handKey = '';
  let relicKey = '';
  let markKey = '';
  let overlayKey = '';
  let stoneKey = '';
  let pegKey = '';
  let purseKey = '';
  let tierKey = -1;
  let spinning = false;
  let denKey = '';
  let atDen = false;
  let panUntil = 0;
  let slackTimer = 0;
  let lastFlash = 0;
  let ripplesSeed = 1;
  let speechTimer = 0;
  const pieces = new Map<string, HTMLButtonElement>();

  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.act === 'backdrop') {
      if (model?.bagOpen) hooks.closeBag();
      else if (model?.ledgerOpen) hooks.closeLedger();
      else if (model?.picking) hooks.cancelPick();
      return;
    }
    const actEl = target.closest('[data-act]') as HTMLElement | null;
    if (!actEl || !model) return;
    if ((actEl as HTMLButtonElement).disabled) return;
    const act = actEl.dataset.act;
    if (act === 'sheet') return;
    if (act === 'choose-board') hooks.chooseBoard((actEl.dataset.board ?? 'classic') as BoardId);
    else if (act === 'choose-instrument') hooks.chooseInstrument((actEl.dataset.instrument ?? 'astrolabe') as InstrumentId);
    else if (act === 'begin-chosen') hooks.beginRun();
    else if (act === 'begin-run') {
      hooks.advanceReveal();
      hooks.advanceReveal();
    }
    else if (act === 'new-run') {
      const raw = (root.querySelector('#title-seed-input') as HTMLInputElement | null)?.value ?? '';
      const parsed = Number(raw);
      hooks.newRun(model.debug && raw.trim() !== '' && Number.isFinite(parsed) ? parsed : undefined);
    } else if (act === 'howto') hooks.howTo();
    else if (act === 'title') hooks.title();
    else if (act === 'mute') hooks.toggleMute();
    else if (act === 'pace') hooks.togglePace();
    else if (act === 'hand') hooks.selectHand(Number(actEl.dataset.index));
    else if (act === 'seat') hooks.seat(Number(actEl.dataset.pos));
    else if (act === 'piece') hooks.piece(Number(actEl.dataset.pos));
    else if (act === 'discard') hooks.discard();
    else if (act === 'bag') hooks.toggleBag();
    else if (act === 'close-bag') hooks.closeBag();
    else if (act === 'ledger') hooks.toggleLedger();
    else if (act === 'close-ledger') hooks.closeLedger();
    else if (act === 'buy-mastery') hooks.buyMastery(Number(actEl.dataset.offer));
    else if (act === 'end-round') hooks.endRound();
    else if (act === 'buy-stone') hooks.buyStone(Number(actEl.dataset.offer));
    else if (act === 'buy-stock') hooks.buyStock(Number(actEl.dataset.offer));
    else if (act === 'buy-relic') hooks.buyRelic(Number(actEl.dataset.offer));
    else if (act === 'buy-engraving') hooks.buyEngraving(Number(actEl.dataset.offer));
    else if (act === 'buy-service') hooks.buyService();
    else if (act === 'service-stone') hooks.chooseServiceStone(actEl.dataset.id ?? '');
    else if (act === 'service-color') hooks.chooseServiceColor((actEl.dataset.color ?? 'red') as Color);
    else if (act === 'confirm-service') hooks.confirmService();
    else if (act === 'engrave-pos') hooks.chooseEngraving(Number(actEl.dataset.pos));
    else if (act === 'confirm-engraving') hooks.confirmEngraving();
    else if (act === 'leave') hooks.leave();
    else if (act === 'endless') hooks.endless();
    else if (act === 'cancel-pick') hooks.cancelPick();
    else if (act === 'choose-stone') hooks.chooseStone(actEl.dataset.id ?? '');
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
    else if (act === 'debug-restart') hooks.debugRestart();
    else if (act === 'debug-hold') hooks.debugHold();
    else if (act === 'debug-resonance') hooks.debugResonance();
    else if (act === 'debug-strain') {
      const raw = actEl.dataset.tier ?? '';
      hooks.debugStrain(raw === 'auto' ? null : (Number(raw) as Tier));
    }
  });

  const dragGhost = document.createElement('div');
  dragGhost.className = 'drag-ghost';
  dragGhost.hidden = true;
  document.body.appendChild(dragGhost);
  let pointerDrag: { token: string; x: number; y: number; active: boolean } | null = null;

  root.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const el = (event.target as HTMLElement).closest?.('[data-drag]') as HTMLElement | null;
    if (!el) return;
    pointerDrag = { token: el.dataset.drag ?? '', x: event.clientX, y: event.clientY, active: false };
  });

  window.addEventListener('pointermove', (event) => {
    if (!pointerDrag) return;
    const dx = event.clientX - pointerDrag.x;
    const dy = event.clientY - pointerDrag.y;
    if (!pointerDrag.active && dx * dx + dy * dy < 36) return;
    if (!pointerDrag.active) {
      pointerDrag.active = true;
      hooks.dragStart(pointerDrag.token);
      const source = root.querySelector(`[data-drag="${pointerDrag.token}"]`);
      dragGhost.innerHTML = source?.querySelector('svg.stone-art')?.outerHTML ?? '';
      dragGhost.hidden = false;
    }
    dragGhost.style.left = `${event.clientX}px`;
    dragGhost.style.top = `${event.clientY}px`;
    const tiltX = Math.max(-14, Math.min(14, dx * 0.04));
    dragGhost.style.setProperty('--sway', `${tiltX.toFixed(1)}deg`);
    const seat = nearestDropSeat(event.clientX, event.clientY);
    hooks.dragHover(seat ? Number(seat.dataset.pos) : null);
  });

  window.addEventListener('pointerup', (event) => {
    if (!pointerDrag) return;
    const active = pointerDrag.active;
    pointerDrag = null;
    dragGhost.hidden = true;
    if (!active) return;
    const seat = nearestDropSeat(event.clientX, event.clientY);
    if (seat) {
      const pos = Number(seat.dataset.pos);
      if (hooks.canDrop(pos)) hooks.drop(pos);
    }
    hooks.dragEnd();
  });

  root.addEventListener('pointerover', (event) => {
    if (performance.now() < panUntil) return;
    const host = (event.target as HTMLElement).closest?.('[data-tip]') as HTMLElement | null;
    if (host && !!host.closest('.den') === atDen) showTip(host, event.clientX, event.clientY);
    if (atDen) return;
    const seat = (event.target as HTMLElement).closest?.('.seat') as HTMLElement | null;
    if (seat && model && !model.animating) hooks.hover(Number(seat.dataset.pos));
  });

  root.addEventListener('pointerout', (event) => {
    const host = (event.target as HTMLElement).closest?.('[data-tip]') as HTMLElement | null;
    if (host) {
      const next = event.relatedTarget as Node | null;
      if (!next || !host.contains(next)) tip.hidden = true;
    }
    const seat = (event.target as HTMLElement).closest?.('.seat') as HTMLElement | null;
    if (seat) {
      const next = event.relatedTarget as HTMLElement | null;
      if (!next?.closest?.('.seat')) hooks.hover(null);
    }
  });

  root.addEventListener('pointermove', (event) => {
    if (!tip.hidden) placeTip(event.clientX, event.clientY);
  });

  window.addEventListener('pointermove', (event) => {
    if (atDen) lookAt(event.clientX, event.clientY);
  });

  /** A release counts when it is clearly closer to a legal point than to any other point. */
  function nearestDropSeat(clientX: number, clientY: number): HTMLElement | null {
    const seats = [...root.querySelectorAll<HTMLElement>('.face > .seats > .seat')];
    const centers = seats.map((seat) => {
      const rect = seat.getBoundingClientRect();
      return { seat, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });
    let best: { seat: HTMLElement; dist: number } | null = null;
    for (const entry of centers) {
      const pos = Number(entry.seat.dataset.pos);
      if (!hooks.canDrop(pos)) continue;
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
    model = next;
    document.body.classList.toggle('debug-on', next.debug && next.screen === 'play');
    document.body.dataset.strain = String(next.tier);
    document.body.style.setProperty('--strain', next.level.toFixed(3));
    debug.hidden = !next.debug;
    const nextSelect = next.screen === 'select' ? `${next.choice.board}:${next.choice.instrument}` : '';
    if (mounted !== next.screen || (next.screen === 'select' && selectKey !== nextSelect)) {
      mounted = next.screen;
      selectKey = nextSelect;
      handKey = '';
      relicKey = '-';
      overlayKey = '';
      markKey = '';
      pegKey = '';
      purseKey = '';
      denKey = '';
      atDen = false;
      tierKey = -1;
      pieces.clear();
      tip.hidden = true;
      if (next.screen === 'title') screen.innerHTML = titleMarkup();
      else if (next.screen === 'select') screen.innerHTML = cabinetMarkup(next);
      else if (next.screen === 'howto') screen.innerHTML = howMarkup();
      else if (next.screen === 'play') screen.innerHTML = playMarkup(next);
      else screen.innerHTML = endMarkup(next);
    }
    const endRound = root.querySelector('#end-round') as HTMLButtonElement | null;
    if (endRound) endRound.hidden = !next.canEndRound;
    const hold = root.querySelector('[data-act="debug-hold"]');
    if (hold) hold.textContent = next.holdRound ? 'Holding the round' : 'Hold round';
    root.querySelectorAll<HTMLElement>('[data-act="debug-strain"]').forEach((button) => {
      const raw = button.dataset.tier;
      button.classList.toggle('on', raw === 'auto' ? next.strainOverride == null : Number(raw) === next.strainOverride);
    });
    root.querySelectorAll<HTMLElement>('[data-act="mute"]').forEach((button) => {
      const label = button.querySelector('span') ?? button;
      label.textContent = next.muted ? 'Sound off' : 'Sound on';
      button.classList.toggle('off', next.muted);
    });
    root.querySelectorAll<HTMLElement>('[data-act="pace"]').forEach((button) => {
      const label = button.querySelector('span') ?? button;
      label.textContent = next.pace === 'skip' ? 'Skip' : next.pace === 'fast' ? 'Fast' : 'Tempo';
    });
    const seedField = root.querySelector('#title-seed') as HTMLElement | null;
    if (seedField) seedField.hidden = !next.debug;
    if (next.screen === 'play') updatePlay(next);
    updateDebug(next);
  }

  function updatePlay(next: Model) {
    const score = root.querySelector('#score') as HTMLElement;
    const shown = formatPoints(next.animating ? next.shownScore : next.scoreExact);
    const pulse = next.scorePulse && score.textContent !== shown;
    if (score.textContent !== shown) score.textContent = shown;
    score.title = fullPoints(next.scoreExact);
    if (pulse) restart(score, 'bump');
    const target = root.querySelector('#target') as HTMLElement;
    target.textContent = formatPoints(next.targetExact);
    target.title = fullPoints(next.targetExact);
    const instrumentName = root.querySelector('#instrument-name') as HTMLElement | null;
    if (instrumentName) {
      instrumentName.textContent = INSTRUMENT_DEFS[next.instrumentId].name.replace(/^The /, '');
      instrumentName.classList.toggle('awake', next.awake);
    }
    (root.querySelector('#round') as HTMLElement).textContent = roman(next.round);
    const actions = root.querySelector('#actions') as HTMLElement;
    const playing = next.phase === 'playing' || next.animating;
    actions.textContent = playing ? String(next.actions) : '—';
    actions.classList.toggle('low', playing && next.actions <= 3);
    updatePegs(next, playing);
    updatePurse(next);
    updateTier(next);
    updateBridge(next);
    const ratio = next.target <= 0 ? 1 : next.shownScore / next.target;
    const needle = root.querySelector('.tally-dial .needle') as SVGGElement | null;
    if (needle && !spinning) needle.style.transform = `rotate(${tallyAngle(ratio).toFixed(1)}deg)`;
    root.querySelector('.tally')?.classList.toggle('met', ratio >= 1);
    updateRelics(next);
    updateLines(next);
    updateSeats(next);
    updateMarks(next);
    updatePieces(next);
    updateGhost(next);
    const frame = root.querySelector('.frame') as HTMLElement;
    frame.classList.toggle('shake', next.shake);
    const banner = root.querySelector('.banner') as HTMLElement;
    banner.hidden = !next.banner;
    const shout = banner.querySelector('.shout') as HTMLElement;
    if (shout.textContent !== (next.banner ?? '')) {
      shout.textContent = next.banner ?? '';
      if (next.banner) restart(banner, 'stamp');
    }
    const quip = root.querySelector('.quip') as HTMLElement;
    quip.hidden = !next.quip || !next.banner;
    if (quip.textContent !== (next.quip ?? '')) {
      quip.textContent = next.quip ?? '';
      quip.style.setProperty('--tilt', `${(((next.quip?.length ?? 0) % 7) - 3) * 0.9}deg`);
    }
    updateHand(next);
    (root.querySelector('#bag-count') as HTMLElement).textContent = String(next.bagCount);
    const discard = root.querySelector('#discard') as HTMLButtonElement;
    discard.disabled = next.animating || next.phase !== 'playing' || next.selectedHand == null || next.bagCount === 0;
    const bag = root.querySelector('#bag-btn') as HTMLButtonElement;
    bag.disabled = next.animating || next.phase !== 'playing';
    const rays = root.querySelectorAll<SVGPathElement>('.face .ray');
    rays.forEach((ray, i) => ray.classList.toggle('kept', i < next.roundsKept));
    updateDen(next);
    updateOverlay(next);
  }

  function updateDen(next: Model) {
    const world = root.querySelector('.world') as HTMLElement | null;
    if (!world) return;
    const inDen = !!next.shop && next.phase === 'shop' && !next.animating;
    const host = root.querySelector('#den-wares') as HTMLElement;
    if (inDen) {
      const key = shopKey(next);
      if (key !== denKey) {
        denKey = key;
        host.innerHTML = denWaresMarkup(next);
      }
    }
    if (inDen !== atDen) {
      atDen = inDen;
      world.dataset.at = inDen ? 'den' : 'table';
      panUntil = performance.now() + 1550;
      tip.hidden = true;
      if (inDen) {
        const salt = next.round * 31 + next.seed;
        window.setTimeout(() => say(next.greeting ?? 'Ah. A customer.', 3600), 1250 + (salt % 3) * 10);
        lookAt(window.innerWidth / 2, window.innerHeight * 0.86);
      }
    }
  }

  function say(line: string, hold = 2600) {
    const speech = root.querySelector('#speech') as HTMLElement | null;
    if (!speech) return;
    window.clearTimeout(speechTimer);
    speech.textContent = line;
    speech.hidden = false;
    restart(speech, 'speak');
    speechTimer = window.setTimeout(() => { speech.hidden = true; }, hold);
  }

  function snatch(kind: WareKind, offer: number) {
    const den = root.querySelector('.den') as HTMLElement | null;
    const svg = root.querySelector('#snatch') as SVGSVGElement | null;
    const art = root.querySelector('.trader-art') as SVGSVGElement | null;
    const purse = root.querySelector('#den-purse') as HTMLElement | null;
    if (!den || !svg || !art || !purse) return;
    const ware = den.querySelector(`.ware[data-kind="${kind}"][data-offer="${offer}"] .object`) as HTMLElement | null;
    const box = den.getBoundingClientRect();
    if (ware) drop(ware, box);
    const traderEl = root.querySelector('.trader') as HTMLElement;
    traderEl.classList.remove('gleeful');
    void traderEl.offsetWidth;
    traderEl.classList.add('gleeful');
    window.setTimeout(() => traderEl.classList.remove('gleeful'), 1500);
    if (prefersStill()) return;
    const rect = art.getBoundingClientRect();
    const scale = rect.width / 320;
    const shoulder = { x: rect.left - box.left + 238 * scale, y: rect.top - box.top + 250 * scale };
    const pr = (purse.querySelector('.coins') ?? purse).getBoundingClientRect();
    const reach = { x: pr.left - box.left + pr.width / 2, y: pr.top - box.top + pr.height * 0.45 };
    svg.setAttribute('viewBox', `0 0 ${box.width.toFixed(0)} ${box.height.toFixed(0)}`);
    const handScale = scale * 1.25;
    const start = performance.now();
    const duration = 1150;
    let closed = false;
    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      let k: number;
      if (t < 0.36) k = 1 - (1 - t / 0.36) ** 3;
      else if (t < 0.52) k = 1;
      else k = 1 - ((t - 0.52) / 0.48) ** 2;
      if (t >= 0.4 && !closed) closed = true;
      const hx = shoulder.x + (reach.x - shoulder.x) * k;
      const hy = shoulder.y + (reach.y - shoulder.y) * k;
      const angle = Math.atan2(reach.y - shoulder.y, reach.x - shoulder.x);
      const sag = 90 * k * scale;
      const mx = (shoulder.x + hx) / 2 + Math.sin(angle) * sag;
      const my = (shoulder.y + hy) / 2 - Math.cos(angle) * sag * -0.4 + sag * 0.6;
      const grip = closed ? 26 : 58;
      const wrist = { x: hx - Math.cos(angle) * grip * handScale, y: hy - Math.sin(angle) * grip * handScale };
      const arm = `M${shoulder.x.toFixed(1)} ${shoulder.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)}`;
      const deg = (angle * 180) / Math.PI;
      svg.innerHTML = k <= 0.001 && t > 0.5 ? '' : `
        <path d="${arm}" fill="none" stroke="#17120d" stroke-width="${(34 * scale).toFixed(1)}" stroke-linecap="round"/>
        <path d="${arm}" fill="none" stroke="#3b2a1d" stroke-width="${(27 * scale).toFixed(1)}" stroke-linecap="round"/>
        <path d="${arm}" fill="none" stroke="#17120d" stroke-width="${(1.4 * scale).toFixed(1)}" stroke-dasharray="${(6 * scale).toFixed(1)} ${(9 * scale).toFixed(1)}" opacity="0.6"/>
        <g transform="translate(${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${handScale.toFixed(3)})">
          <path d="M-14 -19 L6 -21 L8 21 L-12 19 Z" fill="#8e2c22" stroke="#17120d" stroke-width="2.4"/>
          <g transform="translate(4 0)">${grabHand(closed)}</g>
        </g>`;
      if (t < 1) requestAnimationFrame(frame);
      else {
        svg.innerHTML = '';
        den.classList.remove('grabbing');
      }
    };
    den.classList.add('grabbing');
    requestAnimationFrame(frame);
  }

  function drop(source: HTMLElement, box: DOMRect) {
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
    const fall = box.height - (rect.top - box.top) + 60;
    ghost.animate([
      { transform: 'translate(0, 0) rotate(0)', offset: 0 },
      { transform: 'translate(0, -30px) rotate(-10deg)', offset: 0.28 },
      { transform: `translate(${(Math.random() - 0.5) * 80}px, ${fall}px) rotate(${(Math.random() - 0.5) * 140}deg)`, offset: 1 },
    ], { duration: 1100, delay: 380, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'both' }).onfinish = () => ghost.remove();
  }

  /* ───────────── Resonance: the combo on screen ───────────── */

  function resonate(hit: ResonanceHit) {
    const still = prefersStill();
    const grade = gradeOf(hit.chain);
    const standing = model ? standingMills(model) : [];
    hit.mills.forEach((id) => vibrate(id, hit.chain, 1, false));
    if (hit.chain >= 8) standing.filter((id) => !hit.mills.includes(id)).forEach((id) => vibrate(id, hit.chain, 0.4, true));
    if (hit.chain >= 2) callout(hit.chain, hit.milestone, grade);
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (bridge && hit.chain >= 2) {
      bridge.hidden = false;
      bridge.classList.remove('slack');
      bridge.dataset.grade = String(grade);
      (bridge.querySelector('#chain') as HTMLElement).textContent = `×${hit.chain}`;
      restart(bridge, 'punch');
    }
    if (still) return;
    ripples(hit.mills, grade, hit.milestone != null);
    if (hit.chain >= 3) flash(grade, hit.milestone != null);
    if (hit.chain >= 3) jolt(Math.min(1.25, 0.12 + grade * 0.2 + (hit.milestone ? 0.3 : 0)));
    if (hit.milestone) notes(grade >= 4 ? 'flourish' : grade >= 3 ? 'run' : 'beamed', 4 + grade);
  }

  function slack(held: number, line: string) {
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (!bridge) return;
    bridge.hidden = false;
    bridge.classList.remove('punch');
    restart(bridge, 'slack');
    (bridge.querySelector('#held') as HTMLElement).textContent = held >= 3 ? `held ×${held}. ${line}` : line;
    window.clearTimeout(slackTimer);
    slackTimer = window.setTimeout(() => {
      bridge.classList.remove('slack');
      if ((model?.chain ?? 0) < 2) bridge.hidden = true;
    }, 1900);
  }

  /** The mill's groove rings like a string pinned at its three stones. */
  function vibrate(millId: number, chain: number, strength: number, sympathetic: boolean) {
    const layer = root.querySelector('.strings') as SVGSVGElement | null;
    if (!layer) return;
    const geometry = boardOf(model?.boardId ?? 'classic');
    const mill = geometry.mills[millId];
    if (!mill) return;
    const a = geometry.points[mill[0]];
    const c = geometry.points[mill[2]];
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    const length = Math.hypot(dx, dy);
    const nx = -dy / length;
    const ny = dx / length;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', `string${sympathetic ? ' sympathetic' : ''}`);
    g.innerHTML = '<path class="ghost"/><path class="shadow"/><path class="wire"/><path class="glint"/>';
    layer.appendChild(g);
    const [ghost, shadow, wire, glint] = Array.from(g.children) as SVGPathElement[];
    const level = Math.min(chain, 12);
    const amp = (length / 2) * (0.075 + 0.006 * level) * strength;
    const tau = 0.4 + 0.025 * Math.min(chain, 16);
    const life = Math.min(2400, tau * 4200);
    const base = 2 * Math.PI * (7 + level * 0.5);
    const modes: [number, number, number][] = [[1, 1, 0]];
    if (chain >= 4) modes.push([2, 0.45, 1.3]);
    if (chain >= 8) modes.push([3, 0.3, 2.1]);
    const steps = 44;
    const point = (s: number, offset: number) => `${(a.x + dx * s + nx * offset).toFixed(2)} ${(a.y + dy * s + ny * offset).toFixed(2)}`;
    const shape = (time: number, envelope: number) => {
      let d = '';
      for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        const u = s < 0.5 ? s * 2 : (s - 0.5) * 2;
        const side = s < 0.5 ? 1 : -1;
        let offset = 0;
        for (const [m, weight, phase] of modes) offset += weight * Math.sin(m * Math.PI * u) * Math.cos(m * base * time + phase);
        d += `${i ? 'L' : 'M'}${point(s, side * offset * envelope)}`;
      }
      return d;
    };
    const lens = (envelope: number) => {
      let up = '';
      let down = '';
      for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        const u = s < 0.5 ? s * 2 : (s - 0.5) * 2;
        const reach = Math.sin(Math.PI * u) * envelope;
        up += `${i ? 'L' : 'M'}${point(s, reach)}`;
        down = `L${point(s, -reach)}${down}`;
      }
      return `${up}${down}Z`;
    };
    if (prefersStill()) {
      const flat = shape(0, 0);
      [shadow, wire, glint].forEach((path) => path.setAttribute('d', flat));
      window.setTimeout(() => g.remove(), 700);
      return;
    }
    const start = performance.now();
    const frame = (now: number) => {
      const time = (now - start) / 1000;
      const envelope = amp * Math.exp(-time / tau);
      const d = shape(time, envelope);
      shadow.setAttribute('d', d);
      wire.setAttribute('d', d);
      glint.setAttribute('d', d);
      ghost.setAttribute('d', lens(envelope));
      g.style.opacity = String(Math.min(1, 3.2 * (1 - (now - start) / life)));
      if (now - start < life) requestAnimationFrame(frame);
      else g.remove();
    };
    requestAnimationFrame(frame);
  }

  /** "×5", stamped over the dial, louder as the chain grows. */
  function callout(chain: number, milestone: string | null, grade: Grade) {
    const layer = root.querySelector('.floats');
    if (!layer) return;
    layer.querySelectorAll('.hit').forEach((old) => old.remove());
    const el = document.createElement('div');
    el.className = `hit g${grade}${milestone ? ' milestone' : ''}`;
    el.innerHTML = `<span class="hit-word">resonance</span><b>×${chain}</b>${milestone ? `<em>${milestone}</em>` : ''}`;
    el.style.setProperty('--tilt', `${(chain % 2 ? -1 : 1) * (2 + grade * 1.2)}deg`);
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), milestone ? 1700 : 1150);
  }

  /** Rings of sound spreading out from the line across the whole instrument. */
  function ripples(lines: readonly number[], grade: Grade, milestone: boolean) {
    const layer = root.querySelector('#ripples') as HTMLElement | null;
    const face = root.querySelector('.face') as HTMLElement | null;
    if (!layer || !face || lines.length === 0) return;
    const fr = face.getBoundingClientRect();
    const lr = layer.getBoundingClientRect();
    const geometry = boardOf(model?.boardId ?? 'classic');
    const centers = lines.map((id) => millCenter(id, geometry));
    const cx = centers.reduce((sum, p) => sum + p.x, 0) / centers.length;
    const cy = centers.reduce((sum, p) => sum + p.y, 0) / centers.length;
    const x = fr.left - lr.left + (cx / 100) * fr.width;
    const y = fr.top - lr.top + (cy / 100) * fr.height;
    const count = Math.min(6, 1 + grade + (milestone ? 1 : 0));
    const size = fr.width * (0.55 + grade * 0.28 + (milestone ? 0.4 : 0));
    const inks = grade >= 4 || milestone ? ['var(--gilt)', 'var(--oxblood)', 'var(--lapis)', 'var(--verdigris)'] : ['var(--gilt)'];
    for (let i = 0; i < count; i++) {
      const ring = document.createElement('i');
      ring.className = 'ripple';
      ring.innerHTML = `<svg viewBox="0 0 100 100"><path d="${roughCircle(50, 50, 47, rand(ripplesSeed++), 1.4, 28)}"/></svg>`;
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.style.width = `${size * (1 + i * 0.12)}px`;
      ring.style.height = `${size * (1 + i * 0.12)}px`;
      ring.style.color = inks[i % inks.length];
      ring.style.animationDelay = `${i * 85}ms`;
      layer.appendChild(ring);
      window.setTimeout(() => ring.remove(), 1100 + i * 85);
    }
  }

  function flash(grade: Grade, milestone: boolean) {
    const el = root.querySelector('#hitflash') as HTMLElement | null;
    const now = performance.now();
    if (!el || now - lastFlash < 300) return;
    lastFlash = now;
    el.style.setProperty('--peak', String(Math.min(0.32, 0.05 + grade * 0.04 + (milestone ? 0.1 : 0))));
    el.classList.toggle('ink', grade >= 4);
    restart(el, 'on');
  }

  function updateBridge(next: Model) {
    const bridge = root.querySelector('#bridge') as HTMLElement | null;
    if (!bridge || bridge.classList.contains('slack')) return;
    const live = next.chain >= 2 && next.screen === 'play';
    bridge.hidden = !live;
    if (!live) return;
    bridge.dataset.grade = String(gradeOf(next.chain));
    const count = bridge.querySelector('#chain') as HTMLElement;
    if (count.textContent !== `×${next.chain}`) count.textContent = `×${next.chain}`;
  }

  function updateTier(next: Model) {
    const table = root.querySelector('.table') as HTMLElement | null;
    if (!table) return;
    const needle = root.querySelector('.composure-dial .needle') as SVGGElement | null;
    if (needle) needle.style.transform = `rotate(${composureAngle(next.level).toFixed(1)}deg)`;
    if (tierKey === next.tier) return;
    const rising = tierKey >= 0 && next.tier > tierKey;
    tierKey = next.tier;
    table.dataset.strain = String(next.tier);
    const den = root.querySelector('.den') as HTMLElement | null;
    if (den) den.dataset.strain = String(next.tier);
    (root.querySelector('#composure') as HTMLElement).textContent = TIER_NAMES[next.tier];
    (root.querySelector('#maker') as HTMLElement).textContent = MAKER_PLATE[next.tier];
    root.querySelectorAll<SVGPathElement>('.sun-ray').forEach((ray, i) => {
      ray.classList.toggle('lit', i < [0, 3, 7, 11, 15][next.tier]);
    });
    if (rising) {
      jolt(0.6);
      popRivet();
    }
  }

  function updatePegs(next: Model, playing: boolean) {
    const host = root.querySelector('#pegs') as HTMLElement;
    const total = Math.max(next.startActions, next.actions);
    if (String(total) !== pegKey) {
      pegKey = String(total);
      host.innerHTML = Array.from({ length: total }, (_, i) => `<i class="peg" style="--i:${i}">${peg(i)}</i>`).join('');
    }
    host.querySelectorAll<HTMLElement>('.peg').forEach((node, i) => {
      const spent = playing ? i >= next.actions : false;
      if (spent && !node.classList.contains('spent')) restart(node, 'pull');
      node.classList.toggle('spent', spent);
      node.classList.toggle('last', playing && next.actions <= 3 && i < next.actions);
    });
    const cogEl = root.querySelector('#cog') as HTMLElement | null;
    if (cogEl) cogEl.style.setProperty('--turn', `${(total - next.actions) * (360 / 14)}deg`);
  }

  function updatePurse(next: Model) {
    const money = root.querySelector('#money') as HTMLElement;
    const purse = `$${next.money}`;
    if (money.textContent !== purse) {
      money.textContent = purse;
      restart(money, 'bump');
    }
    const key = String(Math.min(14, next.money));
    if (key !== purseKey) {
      purseKey = key;
      (root.querySelector('#coins') as HTMLElement).innerHTML = coinStack(next.money, 3);
    }
  }

  function updateRelics(next: Model) {
    const host = root.querySelector('#relics') as HTMLElement;
    const key = next.relics.join(',');
    if (key !== relicKey) {
      relicKey = key;
      const sockets = Math.max(6, next.relics.length + (next.relics.length % 2));
      host.innerHTML = Array.from({ length: sockets }, (_, i) => {
        const id = next.relics[i];
        return id
          ? `<span class="medal" data-tip="relic" data-relic="${id}" style="--i:${i}">${relicMedallion(id)}</span>`
          : '<span class="medal empty" aria-hidden="true"></span>';
      }).join('');
    }
    host.querySelectorAll<HTMLElement>('.medal[data-relic]').forEach((chip) => {
      chip.classList.toggle('flash', next.flash.includes(chip.dataset.relic as RelicId));
    });
  }

  function updateLines(next: Model) {
    const mills = boardOf(next.boardId).mills;
    for (let id = 0; id < mills.length; id++) {
      const line = root.querySelector(`#mill-${id}`) as SVGGElement | null;
      if (!line) continue;
      const preview = next.preview.find((mill) => mill.id === id);
      const glow = next.glow.find((mill) => mill.id === id);
      const classes = ['mill'];
      if (preview) classes.push('preview', preview.color);
      if (glow) classes.push('glow', glow.color);
      line.setAttribute('class', classes.join(' '));
    }
  }

  function updateSeats(next: Model) {
    root.querySelectorAll<HTMLElement>('.seat').forEach((seat) => {
      const pos = Number(seat.dataset.pos);
      seat.classList.toggle('legal', next.legal.includes(pos));
      seat.classList.toggle('scores', next.scoring.includes(pos));
      seat.classList.toggle('origin', next.selectedPos === pos);
    });
  }

  function updatePieces(next: Model) {
    const layer = root.querySelector('.pieces') as HTMLElement;
    const seen = new Set<string>();
    next.board.forEach((stone, pos) => {
      if (!stone) return;
      seen.add(stone.id);
      let node = pieces.get(stone.id);
      const point = boardOf(next.boardId).points[pos];
      if (!point) return;
      if (!node) {
        node = document.createElement('button');
        node.type = 'button';
        node.className = 'piece no-trans';
        node.dataset.act = 'piece';
        pieces.set(stone.id, node);
        layer.appendChild(node);
        const created = node;
        requestAnimationFrame(() => created.classList.remove('no-trans'));
      }
      node.dataset.pos = String(pos);
      if (next.phase === 'playing' && !next.animating) node.dataset.drag = `board:${pos}`;
      else delete node.dataset.drag;
      node.dataset.tip = 'position';
      const stamp = `${stone.intrinsic}:${stoneTitle(stone)}:${stone.color}:${stone.baseValue}:${(stone.enhancements ?? []).join(',')}`;
      if (node.dataset.stamp !== stamp) {
        node.innerHTML = stoneSvg(stone);
        node.dataset.stamp = stamp;
      }
      node.style.left = `${point.x}%`;
      node.style.top = `${point.y}%`;
      node.classList.toggle('lift', next.liftId === stone.id);
      node.classList.toggle('hot', next.hotStone === stone.id);
      node.classList.toggle('pop', next.popId === stone.id);
      node.setAttribute('aria-label', `${stoneTitle(stone)}, ${stone.color}`);
    });
    for (const [id, node] of pieces) {
      if (!seen.has(id)) {
        node.remove();
        pieces.delete(id);
      }
    }
  }

  function updateGhost(next: Model) {
    const ghost = root.querySelector('.preview-stone') as HTMLElement;
    const forecast = root.querySelector('.forecast') as HTMLElement;
    if (!next.ghost) ghost.hidden = true;
    else {
      const point = boardOf(next.boardId).points[next.ghost.pos];
      ghost.hidden = false;
      ghost.style.left = `${point.x}%`;
      ghost.style.top = `${point.y}%`;
      const stamp = `${next.ghost.stone.id}:${stoneTitle(next.ghost.stone)}`;
      if (ghost.dataset.stamp !== stamp) {
        ghost.innerHTML = stoneSvg(next.ghost.stone);
        ghost.dataset.stamp = stamp;
      }
    }
    if (!next.forecast) forecast.hidden = true;
    else {
      const point = boardOf(next.boardId).points[next.forecast.pos];
      forecast.hidden = false;
      forecast.style.left = `${point.x}%`;
      forecast.style.top = `${point.y}%`;
      forecast.innerHTML = `<b>+${next.forecast.points}</b>${next.forecast.label ? `<span>${next.forecast.label.replace(/\n/g, '<br>')}</span>` : ''}`;
    }
  }

  function updateHand(next: Model) {
    const host = root.querySelector('#hand') as HTMLElement;
    const key = next.hand.map((stone) => `${stone.id}:${stoneTitle(stone)}:${stone.baseValue}`).join('|');
    if (key !== handKey) {
      handKey = key;
      host.innerHTML = next.hand.length
        ? next.hand.map((stone, index) => `
            <button type="button" class="card" ${next.phase === 'playing' && !next.animating ? `data-drag="hand:${index}"` : ''} data-act="hand" data-index="${index}" data-tip="stone" data-type="${stone.type}" data-intrinsic="${stone.intrinsic}" data-extra="${(stone.enhancements ?? []).join(',')}" data-color="${stone.color}" data-base="${stone.baseValue}" style="--i:${index}">
              ${stoneSvg(stone)}
              <span class="name">${stoneTitle(stone)}</span>
            </button>`).join('')
        : '<p class="quiet">The drawer is empty</p>';
    }
    host.querySelectorAll<HTMLElement>('.card').forEach((card, index) => {
      card.classList.toggle('selected', index === next.selectedHand);
      if (next.phase === 'playing' && !next.animating) card.dataset.drag = `hand:${index}`;
      else delete card.dataset.drag;
    });
  }

  function updateOverlay(next: Model) {
    const overlay = root.querySelector('#overlay') as HTMLElement;
    const key = [
      next.bagOpen ? 'bag' : '',
      next.ledgerOpen ? `ledger:${FORMATION_IDS.map((id) => `${next.mastery[id]}:${next.formationCounts[id]}`).join(',')}` : '',
      next.picking ? `${next.picking.kind}:${'offer' in next.picking ? next.picking.offer : ''}:${'pos' in next.picking ? next.picking.pos : ''}:${'stoneId' in next.picking ? next.picking.stoneId : ''}:${'color' in next.picking ? next.picking.color : ''}` : '',
      next.reveal && !next.reveal.settled ? `reveal:${next.reveal.id}` : '',
      next.eligible.map((stone) => `${stone.id}:${stoneTitle(stone)}`).join(','),
      next.engravings.map((marks) => marks.join('.')).join('|'),
    ].join('#');
    if (key === overlayKey) return;
    overlayKey = key;
    tip.hidden = true;
    const show = (kind: string, html: string) => {
      overlay.hidden = false;
      overlay.className = `overlay ${kind}`;
      overlay.innerHTML = html;
    };
    if (next.reveal && !next.reveal.settled) return show('tray-mode', revealMarkup(next.stones));
    if (next.bagOpen) return show('tray-mode', bagMarkup(next));
    if (next.ledgerOpen && !next.shop && !next.picking) return show('book-mode', ledgerMarkup(next));
    if (next.picking?.kind === 'stone') return show('tray-mode', stonePickMarkup(next));
    if (next.picking?.kind === 'engraving') return show('tray-mode', engravingPickMarkup(next));
    if (next.picking?.kind === 'service') return show('tray-mode', servicePickMarkup(next));
    overlay.hidden = true;
    overlay.className = 'overlay';
    overlay.innerHTML = '';
  }

  function updateDebug(next: Model) {
    const label = root.querySelector('#debug-seed');
    if (label) {
      label.textContent = next.stones.length
        ? `Seed ${next.seed} · round ${next.round} · $${next.money} · strain ${next.tier}`
        : 'No run yet';
    }
    const select = root.querySelector('#dbg-stone') as HTMLSelectElement | null;
    if (!select) return;
    const key = next.stones.map((stone) => `${stone.id}:${stoneTitle(stone)}:${stone.baseValue}`).join('|');
    if (key === stoneKey) return;
    stoneKey = key;
    const current = select.value;
    select.innerHTML = next.stones.map((stone) => `<option value="${stone.id}">${stone.id} ${stone.color} ${stoneTitle(stone)} ${stone.baseValue}</option>`).join('');
    if (current) select.value = current;
  }

  function floatAt(x: number, y: number, text: string, tone: string) {
    const layer = root.querySelector('.floats');
    if (!layer) return;
    const el = document.createElement('span');
    el.className = `float ${tone}`;
    el.textContent = text;
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
    el.style.setProperty('--drift', `${((x * 7 + y * 3) % 9) - 4}px`);
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), 1100);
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

  function jolt(power: number) {
    const body = root.querySelector('.instrument') as HTMLElement | null;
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
    const ratio = model.target <= 0 ? 1 : model.shownScore / model.target;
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
      needle.style.transform = `rotate(${end}deg)`;
    };
  }

  function popRivet() {
    const rivets = root.querySelectorAll<HTMLElement>('.frame .rivet');
    if (!rivets.length || prefersStill()) return;
    const pick = rivets[Math.floor(Math.random() * rivets.length)];
    restart(pick, 'popped');
  }

  function updateMarks(next: Model) {
    const host = root.querySelector('#marks') as HTMLElement | null;
    if (!host) return;
    const key = next.engravings.map((marks) => marks.join('.')).join('|');
    if (key !== markKey) {
      markKey = key;
      host.innerHTML = next.engravings.map((marks, pos) => {
        if (!marks.length) return '';
        const point = boardOf(next.boardId).points[pos];
        if (!point) return '';
        const icons = marks.map((id, index) => {
          const angle = ((-90 + 45 + (index * 360) / Math.max(4, marks.length)) * Math.PI) / 180;
          const x = 50 + Math.cos(angle) * 40;
          const y = 50 + Math.sin(angle) * 40;
          return `<i class="engrave" data-tip="position" data-pos="${pos}" style="left:${x}%;top:${y}%;--i:${pos + index}">${engravingMark(id, pos * 13 + index)}</i>`;
        }).join('');
        return `<div class="mark-cluster" data-pos="${pos}" style="left:${point.x}%;top:${point.y}%">${icons}</div>`;
      }).join('');
    }
    host.querySelectorAll<HTMLElement>('.mark-cluster').forEach((cluster) => {
      cluster.classList.toggle('lit', next.lit.includes(Number(cluster.dataset.pos)));
    });
  }

  function showTip(host: HTMLElement, x: number, y: number) {
    tip.innerHTML = tipHtml(host, model);
    tip.hidden = false;
    placeTip(x, y);
  }

  function placeTip(x: number, y: number) {
    tip.style.left = '0px';
    tip.style.top = '0px';
    const rect = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - rect.width - 8))}px`;
    tip.style.top = `${Math.max(8, Math.min(y + 20, window.innerHeight - rect.height - 8))}px`;
  }

  return { paint, floatAt, notes, jolt, spin, popRivet, snatch, say, resonate, slack };
}

function prefersStill(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function restart(el: Element, className: string) {
  el.classList.remove(className);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(className);
}

function readNumber(selector: string): number {
  const value = Number((document.querySelector(selector) as HTMLInputElement | null)?.value ?? '');
  return Number.isFinite(value) ? value : 0;
}

function tipHtml(host: HTMLElement, model: Model | null): string {
  if (host.dataset.tip === 'relic') {
    const id = host.dataset.relic as RelicId;
    const relic = RELIC_DEFS[id];
    return `<b>${relic.name}</b><p class="meta">${relic.rarity}</p><p>${relic.effect}</p>`;
  }
  if (host.dataset.tip === 'instrument' && model) {
    const def = INSTRUMENT_DEFS[model.instrumentId];
    return `<b>${def.name}</b><p>${def.blurb}</p><p>${def.ability}</p>`;
  }
  if (host.dataset.tip === 'position' && model) {
    return positionTip(model, Number(host.dataset.pos));
  }
  if (host.dataset.tip === 'ware') {
    return `<b>${host.dataset.title ?? ''}</b>${host.dataset.meta ? `<div class="meta">${host.dataset.meta}</div>` : ''}<p>${host.dataset.body ?? ''}</p>`;
  }
  const type = host.dataset.type as StoneType;
  const extras = (host.dataset.extra ?? '').split(',').filter(Boolean) as StoneType[];
  const stone = { type, enhancements: extras, intrinsic: (host.dataset.intrinsic || 'stone') as IntrinsicId };
  const innate = INTRINSIC_DEFS[intrinsicOf(stone)];
  const color = host.dataset.color as Color;
  const abilities = enhancementsOf(stone);
  const cuts = abilities.length
    ? abilities.map((id) => `<p><b>${STONE_DEFS[id].name}.</b> ${STONE_DEFS[id].ability}</p>`).join('')
    : '<p>No inscriptions.</p>';
  return `<b>${innate.name}</b><div class="meta"><i class="swatch ${color}">${colorName(color)}</i> · ${rarityOf(innate.id)} · base ${host.dataset.base}</div><p>${innate.ability}</p><p class="meta">Inscriptions</p>${cuts}`;
}

function colorName(color: Color): string {
  return color === 'red' ? 'oxblood' : color === 'blue' ? 'lapis' : color === 'green' ? 'verdigris' : 'gilt';
}

function positionTip(model: Model, pos: number): string {
  const stone = model.board[pos];
  const marks = model.engravings[pos] ?? [];
  const innate = stone ? INTRINSIC_DEFS[intrinsicOf(stone)] : null;
  const stoneBlock = stone && innate
    ? `<b>${innate.name}</b><div class="meta"><i class="swatch ${stone.color}">${colorName(stone.color)}</i> · ${rarityOf(innate.id)} · base ${stone.baseValue}</div><p>${innate.ability}</p>${enhancementsOf(stone).length ? `<p class="meta">Inscriptions</p>${enhancementsOf(stone).map((id) => `<p><b>${STONE_DEFS[id].name}.</b> ${STONE_DEFS[id].ability}</p>`).join('')}` : '<p>No inscriptions.</p>'}`
    : `<b>Point ${roman(pos + 1)}</b><div class="meta">empty</div>`;
  const markBlock = marks.length
    ? `<p class="meta">Cut into this point</p>${marks.map((id) => `<p><b>${ENGRAVING_DEFS[id].name}.</b> ${ENGRAVING_DEFS[id].effect}</p>`).join('')}`
    : '';
  return `${stoneBlock}${markBlock}`;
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

function crackArt(): string {
  const r = rand(808);
  const main = [[100, 0], [93, 6], [95, 11], [87, 17], [89, 23], [81, 27]];
  let d = '';
  main.forEach(([x, y], i) => { d += `${i === 0 ? 'M' : 'L'}${x + (r() - 0.5)} ${y + (r() - 0.5)}`; });
  d += 'M95 11 L99 16 L98 21 M87 17 L82 15 L78 17';
  return `<svg class="crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="crack-edge" d="${d}" transform="translate(0.25 0.3)"/><path class="crack-line" d="${d}"/></svg>`;
}

function keyButton(act: string, label: string, extra = '', id = ''): string {
  return `<button type="button" class="key ${extra}" data-act="${act}"${id ? ` id="${id}"` : ''}><span>${label}</span></button>`;
}

function titleMarkup(): string {
  return `<div class="screen lid">
    <div class="lid-plate">
      <div class="crest big">${sunburst(17)}${wordmark()}</div>
      <p class="maker">Calculating Instrument · Model IX</p>
      <p class="lid-sub">A solitaire of mills</p>
      <div class="menu">
        ${keyButton('new-run', 'Wind it up', 'gilt')}
        ${keyButton('howto', 'Read the instructions')}
        <button type="button" class="key" data-act="mute"><span>Sound on</span></button>
      </div>
      <label class="seed-field" id="title-seed" hidden>Seed <input id="title-seed-input" inputmode="numeric" /></label>
      <p class="warn">Do not overwind.</p>
    </div>
  </div>`;
}

function howMarkup(): string {
  const red = (id: string) => stoneSvg({ id, color: 'red', type: 'ordinary' });
  return `<div class="screen desk"><section class="page single howto">
    <p class="hand-eyebrow">Instructions, as told to the owner</p>
    <h2 class="hand-title">Lines, then again${underline(3)}</h2>
    <p>Ninefold is played alone on a Nine Men's Morris board. Each round you draw four stones and receive a handful of actions. Place a stone on an empty point, slide one along the engraved lines, or discard a stone for a new draw. Each of those costs one action. An illegal action costs nothing.</p>
    <p>Three stones of one colour on a straight line form a mill and score. The stones stay down. Break that line and make it again to score it a second time. One action can finish two lines at once, and a shared stone scores in both.</p>
    <figure class="shuttle">${formationSketch('restoration', 2)}<figcaption>Lift the middle stone, set it back. The line scores again.</figcaption></figure>
    <p>Drag a stone from the drawer onto an empty point, or drag a stone along a line onto a neighbouring point. A click works the same way. Five stones can run two mills: park four on the ends of two parallel lines and slide the fifth between their midpoints. One mill breaks and the other forms.</p>
    <p>A new run begins in the cabinet. The board is the geometry. The instrument is one rule that stays for the run and does not take a relic slot. The bag then reveals its stones. Each one has a colour and an innate type of its own.</p>
    <p>Between rounds the camera climbs to the trader who lives upstairs. He sells inscriptions cut into stones, stones themselves, relics kept on the case, engravings cut into points of the dial, studies that raise a formation's worth, and one workshop service. Pay him and he takes the coins himself. A prism is wild for any single colour. Three prisms are not a mill. Trinity, if you find it, lets three different ordinary colours score when none of them is wild. The instrument will tell you how it feels about all this. Its opinion does not change the rules.</p>
    <div class="example">${['h1', 'h2', 'h3'].map((id) => `<div class="mini">${red(id)}</div>`).join('')}<strong>= 30</strong><span>ten, ten, ten</span></div>
    <div class="menu left">${keyButton('title', 'Close the book')}</div>
  </section></div>`;
}

function playMarkup(model: Model): string {
  const geometry = boardOf(model.boardId);
  const seats = geometry.points.map((point) => `<button type="button" class="seat" data-act="seat" data-tip="position" data-pos="${point.id}" style="left:${point.x}%;top:${point.y}%" aria-label="Point ${point.id + 1}">${seatArt(point.id)}</button>`).join('');
  const rivets = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((at, i) => `<i class="rivet ${at}" style="--d:${(i * 0.37) % 1.9}s">${rivet(i)}</i>`).join('');
  return `<div class="world" id="world" data-at="table"><div class="track">
  ${denMarkup()}
  <div class="table" data-strain="0">
    <div class="ripples" id="ripples" aria-hidden="true"></div>
    <div class="hitflash" id="hitflash" aria-hidden="true"></div>
    <div class="instrument">
      <header class="pediment">
        <div class="gauge tally">
          ${tallyDial()}
          <div class="odometer"><b id="score">0</b><span><i>of</i> <span id="target">60</span></span></div>
          <span class="gauge-label">Tally</span>
        </div>
        <div class="crest">
          ${sunburst()}
          ${wordmark()}
          <p class="maker" id="maker">${MAKER_PLATE[0]}</p>
          <div class="grille" id="grille">${grilleArt()}</div>
        </div>
        <div class="gauge composure">
          ${composureDial()}
          <span class="gauge-label">Composure</span>
          <b id="composure" class="composure-word">Calm</b>
        </div>
      </header>
      <div class="works">
        <aside class="flank left">
          <div class="cartouche"><span class="label">Round</span><b id="round">I</b></div>
          <div class="pegboard"><span class="label">Actions <b id="actions" class="actions">14</b></span><div class="pegs" id="pegs"></div></div>
          <div class="purse"><span class="label">Purse</span><div class="purse-row"><div class="coin-pile" id="coins"></div><b id="money" class="money">$6</b></div></div>
          <button type="button" class="bag-key" id="bag-btn" data-act="bag" aria-label="Inspect the bag">${pouch()}<span><b id="bag-count">11</b> in the bag</span></button>
          <button type="button" class="cartouche instrument-plate" data-tip="instrument"><span class="label">Instrument</span><b id="instrument-name">Astrolabe</b></button>
          <div class="cog" id="cog">${cog()}</div>
        </aside>
        <div class="stage">
          <div class="frame">
            ${rivets}
            ${bridgeMarkup()}
            <div class="face">
              <svg class="board-svg" viewBox="0 0 100 100" aria-hidden="true">${faceArt()}${millLines(1, geometry)}</svg>
              <svg class="strings" viewBox="0 0 100 100" aria-hidden="true"></svg>
              <div class="seats">${seats}</div>
              <div class="marks" id="marks"></div>
              <div class="pieces"></div>
              <div class="preview-stone" hidden></div>
              <div class="forecast" hidden></div>
              <div class="floats"></div>
              ${crackArt()}
              <div class="banner" hidden><span class="shout"></span></div>
              <p class="quip" hidden></p>
            </div>
          </div>
        </div>
        <aside class="flank right">
          <div class="drawer">
            <span class="label">The drawer</span>
            <div class="trough"><div class="hand" id="hand"></div></div>
            ${keyButton('discard', 'Discard', '', 'discard')}
          </div>
          <div class="relic-rack"><span class="label">Relics</span><div class="medals" id="relics"></div></div>
          <div class="flank-keys">
            <button type="button" class="key book-key" data-act="ledger">${notebookIcon()}<span>Ledger</span></button>
            <button type="button" class="key quiet-key" data-act="pace"><span>Tempo</span></button>
            <button type="button" class="key quiet-key" data-act="mute"><span>Sound on</span></button>
            <button type="button" class="key gilt" id="end-round" data-act="end-round" hidden><span>End round</span></button>
          </div>
        </aside>
      </div>
    </div>
  </div>
  </div></div>
  <div class="overlay" id="overlay" data-act="backdrop" hidden></div>`;
}

function bridgeMarkup(): string {
  const wires = [0, 1, 2, 3, 4, 5].map((i) => `<line class="bw" x1="0" x2="200" y1="${3 + i * 2.8}" y2="${3 + i * 2.8}" style="--k:${i}"/>`).join('');
  return `<div class="bridge" id="bridge" data-grade="0" hidden>
    <div class="bridge-plate">
      <svg class="bridge-wires" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">${wires}</svg>
      <span class="bridge-label">Resonance</span><b class="bridge-count" id="chain">×2</b>
    </div>
    <span class="bridge-held" id="held"></span>
  </div>`;
}

/** Mills standing on the board right now, including wild stones and Trinity. */
function standingMills(model: Model): number[] {
  return completeMillIds(model.board, model.engravings, boardOf(model.boardId), model.instrument.wilds, model.relics.includes('trinity'));
}

function chainTitle(chain: number): string {
  const reached = MILESTONES.filter((milestone) => chain >= milestone.at);
  return reached.length ? reached[reached.length - 1].name : 'Unplucked';
}

function endMarkup(model: Model): string {
  const stats = model.stats;
  if (!stats) return '';
  const relics = stats.relics.length
    ? `<div class="relic-row">${stats.relics.map((id) => `<span class="medal" data-tip="relic" data-relic="${id}">${relicMedallion(id)}</span>`).join('')}</div>`
    : '<p class="fine">No relics were kept.</p>';
  return `<div class="screen desk"><section class="certificate ${stats.victory ? 'won' : 'lost'}">
    <div class="cert-border">
      <p class="cert-eyebrow">${stats.victory ? 'Certificate of Calculation' : 'Notice of Rest'}</p>
      <h2 class="cert-title">${stats.victory ? 'The ninth round is kept' : 'The instrument falls quiet'}</h2>
      <p class="cert-line">${stats.victory ? 'This is to certify that the bearer wound the instrument through nine rounds without breaking it. Much.' : 'The actions ran out before the tally met its mark. The brass is cooling. It will hold no grudge.'}</p>
      <div class="stats">
        <div><span>Round reached</span><strong>${roman(stats.round)}${stats.endless ? ' · endless' : ''}</strong></div>
        <div><span>Total tally</span><strong>${stats.runScore}</strong></div>
        <div><span>Best action</span><strong>${stats.highest}</strong></div>
        <div><span>Mills</span><strong>${stats.mills}</strong></div>
        <div><span>Double mills</span><strong>${stats.doubles}</strong></div>
        <div><span>Purse</span><strong>$${stats.money}</strong></div>
      </div>
      <p class="cert-resonance">Longest resonance <b>×${stats.chain}</b><span>${chainTitle(stats.chain)}</span></p>
      <p class="cert-eyebrow small">Relics kept</p>
      ${relics}
      <div class="menu">
        ${stats.victory ? keyButton('endless', 'Keep winding', 'gilt') : ''}
        ${keyButton('new-run', 'A fresh instrument', stats.victory ? '' : 'gilt')}
      </div>
      <p class="fine seal">Seed ${stats.seed}</p>
    </div>
  </section></div>`;
}

/* ───────────────────────── the notebook ───────────────────────── */

function bonusText(id: FormationId, level: number, rosetta = false): string {
  const amount = formationBonus(id, level, rosetta);
  const printed = amount < 0 ? `−${Math.abs(amount)}` : `+${amount}`;
  return id === 'double' ? `${printed} per line` : printed;
}

function levelRing(level: number, seed: number): string {
  return `<span class="level-ring" style="--tilt:${((seed % 5) - 2) * 3}deg">${roman(level)}</span>`;
}

function ledgerEntry(model: Model, id: FormationId, index: number): string {
  const def = FORMATION_DEFS[id];
  const level = model.mastery[id];
  const count = model.formationCounts[id];
  const rosetta = model.relics.includes('the-rosetta-stone');
  return `<article class="entry" style="--tilt:${((index * 7) % 5 - 2) * 0.5}deg">
    <div class="sketch-box">${formationSketch(id, index)}</div>
    <div class="entry-text">
      <h3>${def.name} ${levelRing(level, index)}</h3>
      <p>${def.requirement}</p>
      <p class="sum">worth ${bonusText(id, level, rosetta)}</p>
      <p class="count">${count ? tallySvg(count, index) : '<em>not yet</em>'}${count > 40 ? `<span>${count}</span>` : ''}</p>
    </div>
  </article>`;
}

function ledgerMarkup(model: Model): string {
  const left = FORMATION_IDS.slice(0, 3).map((id, i) => ledgerEntry(model, id, i)).join('');
  const right = FORMATION_IDS.slice(3).map((id, i) => ledgerEntry(model, id, i + 3)).join('');
  return `<div class="notebook" data-act="sheet">
    <div class="page left">
      <p class="hand-eyebrow">Notebook · round ${roman(model.round)}</p>
      <h2 class="hand-title">Formations${underline(11, true)}</h2>
      ${left}
    </div>
    <div class="spine" aria-hidden="true"></div>
    <div class="page right">
      <p class="margin-note">studied = worth more.<br>counted = done.</p>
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

function priceButton(act: string, offer: number, price: number, sold: boolean, disabled: boolean, verb: string): string {
  if (sold) return '<span class="sold-stamp">Sold</span>';
  return `<button type="button" class="price" data-act="${act}" data-offer="${offer}" ${disabled ? 'disabled' : ''}><b>$${price}</b><span>${verb}</span></button>`;
}

function denWaresMarkup(model: Model): string {
  const shop = model.shop;
  if (!shop) return '';
  const seed = model.round * 97;
  const ware = (kind: WareKind, offer: number, sold: boolean, style: string, object: string, tip: string, name: string, price: string) =>
    `<article class="ware ${kind}-ware${sold ? ' sold' : ''}" data-kind="${kind}" data-offer="${offer}" style="${style}">
      <div class="object" ${tip}>${object}</div>
      <div class="tag"><i class="string" aria-hidden="true"></i><b>${name}</b>${price}</div>
    </article>`;
  const attr = (title: string, meta: string, body: string) =>
    `data-tip="ware" data-title="${title}" data-meta="${meta}" data-body="${body.replace(/"/g, '&quot;')}"`;
  const relics = shop.relics.map((offer, index) => {
    const def = RELIC_DEFS[offer.id];
    return ware('relic', index, offer.sold, tilt(seed + index), relicMedallion(offer.id, index),
      `data-tip="relic" data-relic="${offer.id}"`, def.name,
      priceButton('buy-relic', index, PRICES.relic, offer.sold, model.money < PRICES.relic, 'take it'));
  }).join('');
  const dies = shop.stones.map((offer, index) => {
    const def = STONE_DEFS[offer.type];
    const noneLeft = model.bag.every((stone) => hasEnhancement(stone, offer.type));
    return ware('stone', index, offer.sold, tilt(seed + 20 + index), punchDie(offer.type, index),
      attr(def.name, `Inscription for a stone · $${PRICES.stone}`, def.ability), def.name,
      priceButton('buy-stone', index, PRICES.stone, offer.sold, model.money < PRICES.stone || noneLeft, noneLeft ? 'all cut' : 'inscribe'));
  }).join('');
  const plates = shop.engravings.map((offer, index) => {
    const def = ENGRAVING_DEFS[offer.id];
    return ware('engraving', index, offer.sold, tilt(seed + 40 + index), stencilPlate(offer.id, index),
      attr(def.name, `Engraving for a point · $${def.price}`, def.effect), def.name,
      priceButton('buy-engraving', index, def.price, offer.sold, model.money < def.price, 'cut it'));
  }).join('');
  const studyTaken = shop.mastery.some((offer) => offer.sold);
  const studies = shop.mastery.map((offer, index) => {
    const def = FORMATION_DEFS[offer.id];
    const level = model.mastery[offer.id];
    const rosetta = model.relics.includes('the-rosetta-stone');
    const body = `${roman(level)} → ${roman(level + 1)}: ${bonusText(offer.id, level, rosetta)} becomes ${bonusText(offer.id, level + 1, rosetta)}.`;
    return ware('mastery', index, offer.sold, tilt(seed + 60 + index, 3), `<div class="page-scrap">${formationSketch(offer.id, index + 10)}</div>`,
      attr(def.name, `A study · $${PRICES.mastery} · one per visit`, body), def.name,
      priceButton('buy-mastery', index, PRICES.mastery, offer.sold, studyTaken || model.money < PRICES.mastery, studyTaken && !offer.sold ? 'one a visit' : 'study'));
  }).join('');
  const stock = shop.stock.map((offer, index) => {
    const innate = INTRINSIC_DEFS[intrinsicOf(offer.stone)];
    const title = `${innate.name} · ${offer.stone.color}`;
    return ware('stock', index, offer.sold, tilt(seed + 80 + index), stoneSvg(offer.stone),
      attr(title, `${rarityOf(innate.id)} · $${offer.price}`, `${innate.ability} Base ${offer.stone.baseValue}.`),
      title,
      priceButton('buy-stock', index, offer.price, offer.sold, model.money < offer.price, 'take it'));
  }).join('');
  const service = shop.service ? (() => {
    const def = SERVICE_DEFS[shop.service.id];
    const price = model.freeService ? 0 : def.price;
    return ware('service', 0, shop.service.sold, tilt(seed + 90, 1.4), `<div class="page-scrap service-plate"><b>${def.name}</b></div>`,
      attr(def.name, price === 0 ? 'Workshop · free' : `Workshop · $${def.price}`, def.effect), def.name,
      priceButton('buy-service', 0, price, shop.service.sold, model.money < price, price === 0 ? 'free' : 'order'));
  })() : '';
  const kept = model.millUpgrade > 0 ? `<p>An old mill cut still adds +${model.millUpgrade}.</p>` : '';
  return `<div class="wares-left">${relics}${dies}</div>
    <div class="wares-right">${plates}${studies}</div>
    <div class="wares-extra">${stock}${service}</div>
    <div class="receipt" style="${tilt(seed + 3, 2)}">
      <i class="nail" aria-hidden="true"></i>
      <p>Round ${roman(model.round)} — kept.</p>
      <p>Tallied ${formatPoints(model.roundScore)} against ${formatPoints(model.targetExact)}.</p>
      <p>The table pays <b>$${model.lastReward}</b>.</p>${kept}
    </div>
    <div class="den-purse" id="den-purse">${coinStack(model.money, 11)}<div><b>$${model.money}</b><span>yours, for now</span></div></div>`;
}

function denMarkup(): string {
  return `<section class="den" data-strain="0" aria-label="The trader's den">
    ${denScene()}
    <div class="trader" id="trader">${trader()}</div>
    <p class="speech" id="speech" hidden></p>
    <div class="counter">
      <div class="counter-top"></div>
      <div class="counter-front"><i class="counter-panel" aria-hidden="true"></i></div>
      <div class="trader-hands-wrap">${traderHands()}</div>
      <div class="den-wares" id="den-wares"></div>
      <div class="den-leave">${keyButton('leave', 'Back down to the instrument ↓', 'gilt lever')}</div>
    </div>
    <svg class="snatch" id="snatch" aria-hidden="true"></svg>
    <div class="drops" id="drops" aria-hidden="true"></div>
  </section>`;
}

function stonePickMarkup(model: Model): string {
  const offer = model.picking?.kind === 'stone' ? model.shop?.stones[model.picking.offer] : null;
  const cards = model.eligible.map((stone) => `<button type="button" class="pick" data-act="choose-stone" data-id="${stone.id}">
    ${stoneSvg(stone)}
    <span>${stoneTitle(stone)} · ${stone.baseValue}</span>
  </button>`).join('');
  return `<div class="tray" data-act="sheet">
    <header class="tray-head">
      ${offer ? `<div class="tray-die">${punchDie(offer.type)}</div>` : ''}
      <div><p class="hand-eyebrow">Inscription${offer ? ` · ${STONE_DEFS[offer.type].name}` : ''}</p>
      <h2 class="hand-title">Which stone takes the cut?</h2>
      <p class="hand-note">The mark is added. A stone can carry more than one.</p></div>
    </header>
    <div class="felt-grid">${cards}</div>
    <div class="tray-actions">${keyButton('cancel-pick', 'Put the die back')}</div>
  </div>`;
}

function engravingPickMarkup(model: Model): string {
  const picking = model.picking?.kind === 'engraving' ? model.picking : null;
  const offer = model.shop?.engravings[picking?.offer ?? -1];
  if (!picking || !offer) return '';
  const def = ENGRAVING_DEFS[offer.id];
  const geometry = boardOf(model.boardId);
  const seats = geometry.points.map((point) => {
    const marks = model.engravings[point.id] ?? [];
    const taken = marks.includes(offer.id);
    const selected = picking.pos === point.id;
    const icons = marks.map((id) => engravingMark(id)).join('');
    return `<button type="button" class="pick-seat${taken ? ' taken' : ''}${selected ? ' chosen' : ''}" data-act="engrave-pos" data-pos="${point.id}" style="left:${point.x}%;top:${point.y}%" ${taken ? 'disabled' : ''} aria-label="Point ${point.id + 1}">${seatArt(point.id)}<span class="pick-marks">${icons}</span>${selected ? `<span class="pick-new">${engravingMark(offer.id)}</span>` : ''}</button>`;
  }).join('');
  const chosen = picking.pos == null
    ? 'Choose a point on the dial.'
    : `Point ${roman(picking.pos + 1)}: ${(model.engravings[picking.pos] ?? []).map((id) => ENGRAVING_DEFS[id].name).concat(def.name).join(' · ')}`;
  return `<div class="tray engrave-tray" data-act="sheet">
    <header class="tray-head">
      <div class="tray-die">${stencilPlate(offer.id)}</div>
      <div><p class="hand-eyebrow">Engraving · $${def.price}</p>
      <h2 class="hand-title">${def.name}</h2>
      <p class="hand-note">${def.effect}</p></div>
    </header>
    <div class="install-face">${miniFace(3, geometry)}${seats}</div>
    <p class="hand-note center">${chosen}</p>
    <div class="tray-actions">
      <button type="button" class="key gilt" data-act="confirm-engraving" ${picking.pos == null ? 'disabled' : ''}><span>Cut it here</span></button>
      ${keyButton('cancel-pick', 'Not today')}
    </div>
  </div>`;
}

function cabinetMarkup(model: Model): string {
  const board = boardOf(model.choice.board);
  const instrument = INSTRUMENT_DEFS[model.choice.instrument];
  const plates = BOARD_IDS.map((id) => {
    const geometry = boardOf(id);
    return `<button type="button" class="plate${id === model.choice.board ? ' chosen' : ''}" data-act="choose-board" data-board="${id}">
      ${miniFace(id.length, geometry)}
      <b>${geometry.name}</b>
      <span>${geometry.points.length} points · ${geometry.mills.length} lines</span>
    </button>`;
  }).join('');
  const tools = INSTRUMENT_IDS.map((id) => {
    const def = INSTRUMENT_DEFS[id];
    return `<button type="button" class="plate tool${id === model.choice.instrument ? ' chosen' : ''}" data-act="choose-instrument" data-instrument="${id}">
      <b>${def.name}</b>
      <span>${def.blurb}</span>
    </button>`;
  }).join('');
  return `<div class="screen desk"><section class="cabinet">
    <header class="cabinet-head">
      <p class="hand-eyebrow">Before the first stone</p>
      <h2 class="hand-title">The cabinet</h2>
    </header>
    <div class="cabinet-grid">
      <div>
        <div class="preview-frame">${miniFace(7, board)}</div>
        <p class="chosen-name">${board.name}</p>
        <p class="hand-note">${board.blurb}</p>
        <div class="plates">${plates}</div>
      </div>
      <div>
        <p class="chosen-name">${instrument.name}</p>
        <p class="hand-note">${instrument.blurb}</p>
        <p>${instrument.ability}</p>
        <div class="plates">${tools}</div>
      </div>
    </div>
    <div class="menu">
      ${keyButton('begin-chosen', 'Begin the run', 'gilt')}
      ${keyButton('title', 'Back')}
    </div>
  </section></div>`;
}

function servicePickMarkup(model: Model): string {
  const picking = model.picking?.kind === 'service' ? model.picking : null;
  const offer = model.shop?.service;
  if (!picking || !offer) return '';
  const def = SERVICE_DEFS[offer.id];
  const chosen = model.stones.find((stone) => stone.id === picking.stoneId) ?? null;
  const colors: Color[] = ['red', 'blue', 'green'];
  const needsStone = offer.id !== 'carve';
  const needsColor = offer.id === 'carve' || offer.id === 'dye';
  const cards = needsStone
    ? model.stones.map((stone) => `<button type="button" class="pick${stone.id === picking.stoneId ? ' chosen' : ''}" data-act="service-stone" data-id="${stone.id}">
        ${stoneSvg(stone)}
        <span>${INTRINSIC_DEFS[intrinsicOf(stone)].name} · ${stone.color} · ${stone.baseValue}</span>
      </button>`).join('')
    : colors.map((color) => `<button type="button" class="pick${picking.color === color ? ' chosen' : ''}" data-act="service-color" data-color="${color}">
        <strong class="swatch ${color}">${colorName(color)}</strong>
        <span>Ordinary · 10</span>
      </button>`).join('');
  const dyes = needsColor && needsStone
    ? `<div class="felt-grid">${colors.map((color) => `<button type="button" class="pick${picking.color === color ? ' chosen' : ''}" data-act="service-color" data-color="${color}" ${chosen && chosen.color === color ? 'disabled' : ''}>
        <strong class="swatch ${color}">${colorName(color)}</strong>
      </button>`).join('')}</div>`
    : '';
  const ready = (!needsStone || !!chosen) && (!needsColor || (!!picking.color && picking.color !== chosen?.color));
  const cost = model.freeService ? 'Free' : `$${def.price}`;
  return `<div class="tray" data-act="sheet">
    <header class="tray-head">
      <div><p class="hand-eyebrow">${def.name} · ${cost}</p>
      <h2 class="hand-title">${def.name}</h2>
      <p class="hand-note">${def.effect}</p>
      <p class="hand-note">${servicePreview(offer.id, chosen, picking.color)}</p></div>
    </header>
    <div class="felt-grid">${cards}</div>
    ${dyes}
    <div class="tray-actions">
      <button type="button" class="key gilt" data-act="confirm-service" ${ready ? '' : 'disabled'}><span>Confirm · ${cost}</span></button>
      ${keyButton('cancel-pick', 'Not today')}
    </div>
  </div>`;
}

function servicePreview(id: ServiceId, stone: Stone | null, color: Color | null): string {
  if (id === 'carve') return color ? `A new ordinary ${color} stone joins the collection at 10.` : 'Choose oxblood, lapis, or verdigris.';
  if (!stone) return 'Choose a stone.';
  const name = INTRINSIC_DEFS[intrinsicOf(stone)].name;
  if (id === 'cull') return `${name} (${stone.color}, ${stone.baseValue}) is removed for the rest of the run.`;
  if (id === 'dye') return color ? `${name} becomes ${color}. Its innate type stays.` : 'Choose a different colour.';
  if (id === 'replicate') return `A second ${name} (${stone.color}, ${stone.baseValue}) joins the collection.`;
  return `${name} goes from ${stone.baseValue} to ${stone.baseValue + 10}.`;
}

export function revealOrder(stones: Stone[]): Stone[] {
  return revealGroups(stones).flatMap((group) => group.placed.map((placed) => placed.stone));
}

function revealGroups(stones: Stone[]) {
  const colors: Color[] = ['red', 'blue', 'green', 'prismatic'];
  const anchors = [16, 38, 62, 84];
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
        x: anchors[index] + (col - (inRow - 1) / 2) * 7.2,
        y: 46 + (row - (rows - 1) / 2) * 11,
      };
    });
    return { color, count: group.length, anchor: anchors[index], placed };
  }).filter((group) => group.count > 0);
}

function revealMarkup(stones: Stone[]): string {
  const chips = revealGroups(stones).flatMap((group) => group.placed.map(({ stone }) =>
    `<div class="pick" data-tip="stone" data-type="${stone.type}" data-intrinsic="${stone.intrinsic}" data-extra="${(stone.enhancements ?? []).join(',')}" data-color="${stone.color}" data-base="${stone.baseValue}">${stoneSvg(stone)}<span>${INTRINSIC_DEFS[intrinsicOf(stone)].name}</span></div>`)).join('');
  return `<div class="tray" data-act="sheet">
    <header class="tray-head">
      <div class="tray-die">${pouch(2)}</div>
      <div><p class="hand-eyebrow">The bag, opened</p>
      <h2 class="hand-title">Fifteen stones</h2>
      <p class="hand-note">Each one keeps its colour and its innate type for the run.</p></div>
    </header>
    <div class="felt-grid">${chips}</div>
    <div class="tray-actions">${keyButton('begin-run', 'Begin', 'gilt')}</div>
  </div>`;
}

function bagMarkup(model: Model): string {
  const cards = model.bag.length
    ? model.bag.map((stone) => `<div class="pick" data-tip="stone" data-type="${stone.type}" data-extra="${(stone.enhancements ?? []).join(',')}" data-color="${stone.color}" data-base="${stone.baseValue}">
        ${stoneSvg(stone)}
        <span>${stoneTitle(stone)} · ${stone.baseValue}</span>
      </div>`).join('')
    : '<p class="hand-note">The bag is empty.</p>';
  return `<div class="tray" data-act="sheet">
    <header class="tray-head">
      <div class="tray-die">${pouch(4)}</div>
      <div><p class="hand-eyebrow">The bag, tipped out</p>
      <h2 class="hand-title">${model.bagCount} waiting</h2>
      <p class="hand-note">${model.hand.length} in the drawer · ${model.onBoard} on the dial · ${model.discardCount} set aside</p></div>
    </header>
    <div class="felt-grid">${cards}</div>
    <div class="tray-actions">${keyButton('close-bag', 'Pour them back')}</div>
  </div>`;
}

function shopKey(model: Model): string {
  const shop = model.shop;
  if (!shop) return '';
  return [
    model.money,
    model.millUpgrade,
    model.roundScore,
    shop.stones.map((offer) => `${offer.type}:${offer.sold}`).join(','),
    shop.relics.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.engravings.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.mastery.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.stock.map((offer) => `${offer.stone.id}:${offer.sold}:${offer.price}`).join(','),
    shop.service ? `${shop.service.id}:${shop.service.sold}:${model.freeService}` : '',
    FORMATION_IDS.map((id) => model.mastery[id]).join(','),
    model.relics.join(','),
  ].join('|');
}

function debugMarkup(): string {
  const relics = RELIC_IDS.map((id) => `<option value="${id}">${RELIC_DEFS[id].name}</option>`).join('');
  const types = STONE_TYPES.map((type) => `<option value="${type}">${STONE_DEFS[type].name}</option>`).join('');
  const strain = ['auto', '0', '1', '2', '3', '4'].map((tier) => `<button type="button" class="dbg-chip" data-act="debug-strain" data-tier="${tier}">${tier === 'auto' ? 'auto' : tier}</button>`).join('');
  return `<p class="eyebrow">Debug</p>
    <p id="debug-seed" class="fine">No run yet</p>
    <div class="dbg-strain"><span>Strain</span>${strain}</div>
    <label>Seed <input id="dbg-seed" inputmode="numeric" /></label>
    <button type="button" class="btn" data-act="debug-seed">Start seeded run</button>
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
    <button type="button" class="btn" data-act="debug-restart">Restart round</button>
    <button type="button" class="btn" data-act="debug-hold">Hold round</button>
    <button type="button" class="btn" data-act="debug-resonance">Play a resonance chain</button>
    <p class="fine">Backtick toggles this panel. Strain overrides only the instrument's mood, never the rules.</p>`;
}
