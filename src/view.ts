import { engravingMark, formationDiagram, gradientDefs, instrumentSvg, millMark, relicSvg, stoneSvg } from './art';
import { BOARD_IDS, boardOf, uncoveredLinks } from './game/board';
import type { BoardGeometry } from './game/board';
import { ENGRAVING_DEFS, ENGRAVING_IDS, FORMATION_DEFS, FORMATION_IDS, PRICES, RELIC_DEFS, RELIC_IDS, SERVICE_DEFS, STONE_DEFS, STONE_TYPES, enhancementsOf, formationBonus, hasEnhancement, stoneTitle } from './game/defs';
import { INTRINSIC_DEFS, intrinsicOf, rarityOf } from './game/intrinsic';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS, emptyInstrument } from './game/instruments';
import { formatPoints, fullPoints } from './game/points';
import type { BoardId, Color, EngravingId, FormationId, FormationLevels, InstrumentId, InstrumentState, IntrinsicId, MillColor, Phase, RelicId, ServiceId, Shop, Stone, StoneType } from './game/types';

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
  discard: Stone[];
  ashes: Stone[];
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
}

export interface View {
  paint(model: Model): void;
  floatAt(x: number, y: number, text: string, tone: string): void;
}

export function createView(root: HTMLElement, hooks: Hooks): View {
  root.innerHTML = `${gradientDefs()}<div id="screen"></div><aside id="debug" class="debug" hidden></aside><div id="tip" class="tip" hidden></div>`;
  const screen = root.querySelector('#screen') as HTMLElement;
  const debug = root.querySelector('#debug') as HTMLElement;
  const tip = root.querySelector('#tip') as HTMLElement;
  debug.innerHTML = debugMarkup();

  let mounted: Model['screen'] | null = null;
  let phaseSeen: Model['phase'] | null = null;
  let selectKey = '';
  let model: Model | null = null;
  let handKey = '';
  let relicKey = '';
  let markKey = '';
  let overlayKey = '';
  let revealKey = '';
  let instrumentKey = '';
  let stoneKey = '';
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
    const act = actEl.dataset.act;
    if (act === 'sheet') return;
    if (act === 'choose-board') hooks.chooseBoard((actEl.dataset.board ?? 'classic') as BoardId);
    else if (act === 'choose-instrument') hooks.chooseInstrument((actEl.dataset.instrument ?? 'astrolabe') as InstrumentId);
    else if (act === 'begin-chosen') hooks.beginRun();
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
    else if (act === 'reveal' || act === 'begin-run') hooks.advanceReveal();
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
      dragGhost.innerHTML = source?.querySelector('svg')?.outerHTML ?? '';
      dragGhost.hidden = false;
    }
    dragGhost.style.left = `${event.clientX}px`;
    dragGhost.style.top = `${event.clientY}px`;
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
    if (seat) hooks.drop(Number(seat.dataset.pos));
    hooks.dragEnd();
  });

  /** A release counts when it is clearly closer to a legal point than to any other point. */
  function nearestDropSeat(clientX: number, clientY: number): HTMLElement | null {
    const seats = [...root.querySelectorAll<HTMLElement>('.seat')];
    const centers = seats.map((seat) => {
      const rect = seat.getBoundingClientRect();
      return {
        seat,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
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

  root.addEventListener('pointerover', (event) => {
    const host = (event.target as HTMLElement).closest?.('[data-tip]') as HTMLElement | null;
    if (host) showTip(host, event.clientX, event.clientY);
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

  function paint(next: Model) {
    model = next;
    if (phaseSeen !== next.phase) {
      phaseSeen = next.phase;
      tip.hidden = true;
    }
    document.body.classList.toggle('debug-on', next.debug && next.screen === 'play');
    debug.hidden = !next.debug;
    const cabinetKey = `${next.choice.board}:${next.choice.instrument}`;
    if (mounted !== next.screen || (next.screen === 'select' && cabinetKey !== selectKey)) {
      mounted = next.screen;
      selectKey = cabinetKey;
      handKey = '';
      relicKey = '';
      overlayKey = '';
      markKey = '';
      revealKey = '';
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
    root.querySelectorAll<HTMLElement>('[data-act="mute"]').forEach((button) => {
      button.textContent = next.muted ? 'Sound off' : 'Sound on';
    });
    root.querySelectorAll<HTMLElement>('[data-act="pace"]').forEach((button) => {
      button.textContent = next.pace === 'skip' ? 'Skip' : next.pace === 'fast' ? 'Fast' : 'Tempo';
    });
    const seedField = root.querySelector('#title-seed') as HTMLElement | null;
    if (seedField) seedField.hidden = !next.debug;
    if (next.screen === 'play') {
      updatePlay(next);
      updateReveal(next);
      updateInstrument(next);
    }
    updateDebug(next);
  }

  function updateReveal(next: Model) {
    const host = root.querySelector('#reveal') as HTMLElement | null;
    if (!host) return;
    if (!next.reveal) {
      host.hidden = true;
      revealKey = '';
      return;
    }
    host.hidden = false;
    const key = String(next.reveal.id);
    if (key !== revealKey) {
      revealKey = key;
      host.classList.remove('settled');
      host.innerHTML = revealMarkup(next.stones);
    }
    host.classList.toggle('settled', next.reveal.settled);
  }

  function updatePlay(next: Model) {
    const score = root.querySelector('#score') as HTMLElement;
    const scoreText = next.animating ? formatPoints(next.shownScore) : formatPoints(next.scoreExact || next.shownScore);
    const pulse = next.scorePulse && score.textContent !== scoreText;
    if (score.textContent !== scoreText) score.textContent = scoreText;
    score.title = fullPoints(next.animating ? next.shownScore : (next.scoreExact || next.shownScore));
    if (pulse) restart(score, 'bump');
    const target = root.querySelector('#target') as HTMLElement;
    target.textContent = formatPoints(next.targetExact || next.target);
    target.title = fullPoints(next.targetExact || next.target);
    (root.querySelector('#round') as HTMLElement).textContent = String(next.round);
    const actions = root.querySelector('#actions') as HTMLElement;
    const playing = next.phase === 'playing' || next.animating;
    actions.textContent = playing ? String(next.actions) : '—';
    actions.classList.toggle('low', playing && next.actions <= 3);
    const money = root.querySelector('#money') as HTMLElement;
    const purse = `$${next.money}`;
    if (money.textContent !== purse) {
      money.textContent = purse;
      restart(money, 'bump');
    }
    const goal = Number(next.targetExact || next.target);
    const ratio = goal <= 0 ? 1 : Math.max(0, Math.min(1, next.shownScore / goal));
    const meter = root.querySelector('#meter') as HTMLElement;
    (meter.querySelector('span') as HTMLElement).style.width = `${ratio * 100}%`;
    meter.classList.toggle('met', ratio >= 1);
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
    banner.textContent = next.banner ?? '';
    updateHand(next);
    (root.querySelector('#bag-count') as HTMLElement).textContent = String(next.bagCount);
    const discard = root.querySelector('#discard') as HTMLButtonElement;
    discard.disabled = next.animating || next.phase !== 'playing' || next.selectedHand == null || next.bagCount === 0;
    const bag = root.querySelector('#bag-btn') as HTMLButtonElement;
    bag.disabled = next.animating || next.phase !== 'playing';
    updateOverlay(next);
  }

  function updateInstrument(next: Model) {
    const host = root.querySelector('#instrument') as HTMLElement | null;
    if (!host) return;
    host.classList.toggle('awake', next.awake);
    for (const id of INSTRUMENT_IDS) host.classList.toggle(`artifact-${id}`, id === next.instrumentId);
    const text = instrumentStatus(next);
    const key = `${next.instrumentId}:${text}`;
    if (key === instrumentKey) return;
    instrumentKey = key;
    const def = INSTRUMENT_DEFS[next.instrumentId];
    const bells = next.instrumentId === 'carillon'
      ? `<span class="bells">${[0, 1, 2].map((index) => `<i class="${index < next.instrument.chimes ? 'lit' : ''}"></i>`).join('')}</span>`
      : '';
    host.innerHTML = `${instrumentSvg(next.instrumentId)}<b>${def.name}</b>${bells}<span>${text}</span>`;
  }

  function updateRelics(next: Model) {
    const host = root.querySelector('#relics') as HTMLElement;
    const key = next.relics.join(',');
    if (key !== relicKey) {
      relicKey = key;
      host.innerHTML = next.relics.length
        ? next.relics.map((id) => `<span class="relic" data-tip="relic" data-relic="${id}">${RELIC_DEFS[id].name}</span>`).join('')
        : '<span class="quiet">No relics</span>';
    }
    host.querySelectorAll<HTMLElement>('.relic').forEach((chip) => {
      chip.classList.toggle('flash', next.flash.includes(chip.dataset.relic as RelicId));
    });
  }

  function updateLines(next: Model) {
    const count = boardOf(next.boardId).mills.length;
    for (let id = 0; id < count; id++) {
      const line = root.querySelector(`#mill-${id}`) as SVGLineElement;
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
      const stamp = `${stoneLabel(stone)}:${stone.color}:${stone.baseValue}:${(stone.enhancements ?? []).join(',')}`;
      if (node.dataset.stamp !== stamp) {
        node.innerHTML = stoneSvg(stone);
        node.dataset.stamp = stamp;
      }
      node.style.left = `${point.x}%`;
      node.style.top = `${point.y}%`;
      node.classList.toggle('lift', next.liftId === stone.id);
      node.classList.toggle('hot', next.hotStone === stone.id);
      node.classList.toggle('pop', next.popId === stone.id);
      node.setAttribute('aria-label', `${stoneLabel(stone)}, ${stone.color}`);
      node.classList.toggle('wild', isWildStone(stone, next.instrument.wilds));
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
      const stamp = `${stoneLabel(next.ghost.stone)}:${next.ghost.stone.color}`;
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
      forecast.textContent = `+${formatPoints(next.forecast.points)}${next.forecast.label ? `\n${next.forecast.label}` : ''}`;
    }
  }

  function updateHand(next: Model) {
    const host = root.querySelector('#hand') as HTMLElement;
    const key = next.hand.map((stone) => `${stone.id}:${stoneLabel(stone)}:${stone.baseValue}:${next.instrument.wilds.includes(stone.id) ? 'wild' : ''}`).join('|');
    if (key !== handKey) {
      handKey = key;
      host.innerHTML = next.hand.length
        ? next.hand.map((stone, index) => `
            <button type="button" class="card${isWildStone(stone, next.instrument.wilds) ? ' temp-wild' : ''}" ${next.phase === 'playing' && !next.animating ? `data-drag="hand:${index}"` : ''} data-act="hand" data-index="${index}" ${stoneAttrs(stone)}>
              ${stoneSvg(stone)}
              <span class="name">${stoneLabel(stone)}</span>
            </button>`).join('')
        : '<p class="quiet">Hand empty</p>';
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
      next.shop && !next.animating ? shopKey(next) : '',
      next.eligible.map((stone) => `${stone.id}:${stoneTitle(stone)}`).join(','),
      next.engravings.map((marks) => marks.join('.')).join('|'),
    ].join('#');
    if (key === overlayKey) return;
    overlayKey = key;
    tip.hidden = true;
    if (next.bagOpen) {
      overlay.hidden = false;
      overlay.innerHTML = bagMarkup(next);
      return;
    }
    if (next.ledgerOpen && !next.shop && !next.picking) {
      overlay.hidden = false;
      overlay.innerHTML = ledgerMarkup(next);
      return;
    }
    if (next.picking?.kind === 'stone') {
      overlay.hidden = false;
      overlay.innerHTML = stonePickMarkup(next);
      return;
    }
    if (next.picking?.kind === 'service') {
      overlay.hidden = false;
      overlay.innerHTML = servicePickMarkup(next);
      return;
    }
    if (next.picking?.kind === 'engraving') {
      overlay.hidden = false;
      overlay.innerHTML = engravingPickMarkup(next);
      return;
    }
    if (next.shop && !next.animating) {
      overlay.hidden = false;
      overlay.innerHTML = shopMarkup(next);
      return;
    }
    overlay.hidden = true;
    overlay.innerHTML = '';
  }

  function updateDebug(next: Model) {
    const label = root.querySelector('#debug-seed');
    if (label) {
      label.textContent = next.stones.length
        ? `Seed ${next.seed} · round ${next.round} · $${next.money}`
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
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), 820);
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
        const icons = marks.map((id, index) => {
          const angle = ((-90 + (index * 360) / marks.length) * Math.PI) / 180;
          const x = 50 + Math.cos(angle) * 42;
          const y = 50 + Math.sin(angle) * 42;
          return `<i class="engrave" data-tip="position" data-pos="${pos}" style="left:${x}%;top:${y}%">${engravingMark(id)}</i>`;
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
    tip.style.left = `${Math.max(8, Math.min(x + 14, window.innerWidth - rect.width - 8))}px`;
    tip.style.top = `${Math.max(8, Math.min(y + 18, window.innerHeight - rect.height - 8))}px`;
  }

  return { paint, floatAt };
}

function restart(el: HTMLElement, className: string) {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function readNumber(selector: string): number {
  const value = Number((document.querySelector(selector) as HTMLInputElement | null)?.value ?? '');
  return Number.isFinite(value) ? value : 0;
}

function instrumentStatus(model: Model): string {
  const state = model.instrument ?? emptyInstrument();
  if (model.instrumentId === 'astrolabe') return `Discovery +${state.discovery}`;
  if (model.instrumentId === 'carillon') {
    const left = 3 - state.chimes;
    return left === 1 ? '1 scoring action to the peal' : `${left} scoring actions to the peal`;
  }
  if (model.instrumentId === 'balance') {
    const counts = { red: 0, blue: 0, green: 0 };
    for (const stone of model.board) if (stone && stone.color !== 'prismatic') counts[stone.color] += 1;
    const even = counts.red > 0 && counts.red === counts.blue && counts.blue === counts.green;
    return `R${counts.red}  B${counts.blue}  G${counts.green}${even ? `  +${counts.red * 10}` : ''}`;
  }
  if (model.instrumentId === 'automaton') {
    const left = 4 - state.placements;
    return left === 1 ? '1 placement to an action' : `${left} placements to an action`;
  }
  if (model.instrumentId === 'prism') {
    const count = state.wilds.length;
    if (count === 0) return 'No wild stone';
    return count === 1 ? '1 stone wild' : `${count} stones wild`;
  }
  const known = state.known.length
    ? state.known.map((id) => FORMATION_DEFS[id].name).join(', ')
    : 'none yet';
  return `+${state.knowledge} · found ${known}`;
}

function cabinetMarkup(model: Model): string {
  const board = boardOf(model.choice.board);
  const instrument = INSTRUMENT_DEFS[model.choice.instrument];
  const plates = BOARD_IDS.map((id) => {
    const geometry = boardOf(id);
    return `<button type="button" class="plate${id === model.choice.board ? ' chosen' : ''}" data-act="choose-board" data-board="${id}">
      <svg viewBox="0 0 100 100" class="mini">${boardLines(geometry)}</svg>
      <b>${geometry.name}</b>
      <span>${geometry.points.length} points · ${geometry.mills.length} lines</span>
    </button>`;
  }).join('');
  const tools = INSTRUMENT_IDS.map((id) => {
    const def = INSTRUMENT_DEFS[id];
    return `<button type="button" class="plate tool${id === model.choice.instrument ? ' chosen' : ''}" data-act="choose-instrument" data-instrument="${id}">
      ${instrumentSvg(id)}
      <b>${def.name}</b>
    </button>`;
  }).join('');
  return `<div class="screen cabinet-screen"><section class="cabinet">
    <header class="cabinet-head">
      <p class="eyebrow">Before the first stone</p>
      <h1>The cabinet</h1>
    </header>
    <div class="cabinet-grid">
      <div class="cabinet-board">
        <div class="preview-frame board-${board.id}"><svg viewBox="0 0 100 100">${boardLines(board)}</svg></div>
        <p class="chosen-name">${board.name}</p>
        <p class="chosen-blurb">${board.blurb}</p>
        <div class="plates">${plates}</div>
      </div>
      <div class="cabinet-tool">
        <div class="artifact artifact-${model.choice.instrument}">${instrumentSvg(model.choice.instrument)}</div>
        <p class="chosen-name">${instrument.name}</p>
        <p class="chosen-blurb">${instrument.blurb}</p>
        <p class="chosen-rule">${instrument.ability}</p>
        <div class="plates">${tools}</div>
      </div>
    </div>
    <footer class="cabinet-foot">
      <div>
        <strong>${board.name} × ${instrument.name}</strong>
        <span>${board.points.length} positions · ${board.mills.length} scoring lines</span>
        <p>${instrument.ability}</p>
        <span>15 randomized starting stones.</span>
      </div>
      <div class="cabinet-actions">
        <button type="button" class="btn primary" data-act="begin-chosen">Begin Run</button>
        <button type="button" class="btn" data-act="title">Back</button>
      </div>
    </footer>
  </section></div>`;
}

function tipHtml(host: HTMLElement, model: Model | null): string {
  if (host.dataset.tip === 'instrument' && model) {
    const def = INSTRUMENT_DEFS[model.instrumentId];
    return `<b>${def.name}</b><p>${def.blurb}</p><p>${def.ability}</p><p>${instrumentStatus(model)}</p>`;
  }
  if (host.dataset.tip === 'relic') {
    const id = host.dataset.relic as RelicId;
    const relic = RELIC_DEFS[id];
    return `<b>${relic.name}</b><p class="meta">${relic.rarity}</p><p>${relic.effect}</p>`;
  }
  if (host.dataset.tip === 'position' && model) {
    return positionTip(model, Number(host.dataset.pos));
  }
  const type = host.dataset.type as StoneType;
  const extras = (host.dataset.extra ?? '').split(',').filter(Boolean) as StoneType[];
  const stone = { type, enhancements: extras, intrinsic: (host.dataset.intrinsic || 'stone') as IntrinsicId };
  const innate = INTRINSIC_DEFS[stone.intrinsic];
  const color = host.dataset.color as Color;
  const abilities = enhancementsOf(stone);
  const cuts = abilities.length
    ? abilities.map((id) => `<p><b>${STONE_DEFS[id].name}.</b> ${STONE_DEFS[id].ability}</p>`).join('')
    : '<p>No inscriptions.</p>';
  return `<b>${innate.name}</b><div class="meta"><i class="swatch ${color}">${color}</i> · ${innate.rarity} · base ${host.dataset.base}</div><p>${innate.ability}</p><p class="meta">Inscriptions</p>${cuts}`;
}

function positionTip(model: Model, pos: number): string {
  const stone = model.board[pos];
  const marks = model.engravings[pos] ?? [];
  const innate = stone ? INTRINSIC_DEFS[intrinsicOf(stone)] : null;
  const stoneBlock = stone && innate
    ? `<b>${innate.name}</b><p class="meta">${stone.color} · ${rarityOf(intrinsicOf(stone))} · base ${stone.baseValue}</p><p>${innate.ability}</p>${enhancementsOf(stone).length ? `<p class="meta">Inscriptions</p><p>${stoneTitle(stone)}</p>${enhancementsOf(stone).map((id) => `<p>${STONE_DEFS[id].ability}</p>`).join('')}` : '<p class="meta">No inscriptions</p>'}`
    : '<b>Empty point</b>';
  const markBlock = marks.length
    ? `<p class="meta">Position engravings</p>${marks.map((id) => `<p><b>${ENGRAVING_DEFS[id].name}.</b> ${ENGRAVING_DEFS[id].effect}</p>`).join('')}`
    : '<p class="meta">No engravings</p>';
  return `${stoneBlock}${markBlock}`;
}

function titleMarkup(): string {
  return `<div class="screen"><section class="plaque">
    ${millMark()}
    <h1>NINEFOLD</h1>
    <p class="sub">A solitaire of mills</p>
    <div class="menu">
      <button type="button" class="btn primary" data-act="new-run">New run</button>
      <button type="button" class="btn" data-act="howto">How to play</button>
      <button type="button" class="btn" data-act="mute">Sound on</button>
    </div>
    <label class="seed-field" id="title-seed" hidden>Seed <input id="title-seed-input" inputmode="numeric" /></label>
  </section></div>`;
}

function howMarkup(): string {
  const red = stoneSvg({ color: 'red', type: 'ordinary' });
  return `<div class="screen"><section class="plaque howto">
    <p class="eyebrow">How to play</p>
    <h2>Lines, then again</h2>
    <p>Ninefold is played alone on a Nine Men's Morris board. Each round you draw four stones and receive a handful of actions. Place a stone on an empty point, slide one along the engraved lines, or discard a stone for a new draw. Each of those costs one action. An illegal action costs nothing.</p>
    <p>Three stones of one color on a straight line form a mill and score. The stones stay down. Break that line and make it again to score it a second time. One action can finish two lines at once, and a shared stone scores in both.</p>
    <p>Drag a stone from your hand onto an empty point, or drag a stone along a line onto a neighboring point. A click still works the same way. Five stones can run two mills: park four on the ends of two parallel lines, and slide the fifth between the two midpoints. One mill breaks and the other forms. Slide it back to score the first line again.</p>
    <p>A new run begins by choosing a board and an instrument. The board is the geometry. The instrument is one rule that stays for the run and does not take a relic slot. The bag then reveals fifteen stones. Each one has a color and an innate type of its own. The workshop can engrave a point, inscribe a stone, or sell a new stone. It can also raise the mastery of a formation: a simple mill, a double mill, a linked mill, a restoration, a spectrum of all three colors, or a perfect ring of one square. A mill that has not yet scored can send part of its score through other mills that share one of its stones. The same shop can carve, dye, copy, polish, or remove a stone. Dye changes a color and leaves the innate type alone. Each new run opens a different bag.</p>
    ${shuttleMarkup()}
    <p>A prism is wild for any single color. Three prisms are not a mill, and a prism cannot join two different colors in the same line. Trinity, if you find it, lets three different ordinary colors score when none of them is wild. Inscriptions stack, and the same stone can carry several. Reach the target before the actions run out. Between rounds, the workshop sells inscriptions, relics, stones, and engravings.</p>
    <div class="example">${[red, red, red].map((svg) => `<div class="mini">${svg}</div>`).join('')}<strong>= 30</strong></div>
    <p>Three ordinary stones score 10 + 10 + 10. Special stones and relics change that arithmetic, not the board.</p>
    <button type="button" class="btn" data-act="title">Back</button>
  </section></div>`;
}

function stoneLabel(stone: Pick<Stone, 'type' | 'enhancements' | 'intrinsic'>): string {
  const innate = INTRINSIC_DEFS[intrinsicOf(stone)].name;
  const cuts = enhancementsOf(stone);
  if (!cuts.length) return innate;
  return `${innate} · ${cuts.map((type) => STONE_DEFS[type].name).join(' · ')}`;
}

function isWildStone(stone: Stone, wilds: readonly string[]): boolean {
  return stone.color === 'prismatic' || hasEnhancement(stone, 'prism') || wilds.includes(stone.id);
}

function stoneAttrs(stone: Stone): string {
  return `data-tip="stone" data-type="${stone.type}" data-extra="${(stone.enhancements ?? []).join(',')}" data-intrinsic="${intrinsicOf(stone)}" data-color="${stone.color}" data-base="${stone.baseValue}"`;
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
  const groups = revealGroups(stones);
  const sequence = revealOrder(stones);
  const order = new Map(sequence.map((stone, index) => [stone.id, index]));
  const chips = groups.flatMap((group) => group.placed.map(({ stone, x, y }) => {
    const emerge = order.get(stone.id) ?? 0;
    const spin = ((emerge % 7) - 3) * 16;
    const rarity = stone.rarity ?? rarityOf(intrinsicOf(stone));
    return `<button type="button" class="reveal-stone ${rarity}" data-act="inspect" ${stoneAttrs(stone)} style="left:${x}%;top:${y}%;--spin:${spin}deg;--delay:${(0.48 + emerge * 0.09).toFixed(2)}s">${stoneSvg(stone)}</button>`;
  })).join('');
  const counts = groups.map((group) => `<p class="reveal-count" style="left:${group.anchor}%"><b class="swatch ${group.color}">${group.count}</b><span>${group.color}</span></p>`).join('');
  return `<div class="reveal-fit"><div class="reveal-stage">
    <svg class="pouch" viewBox="0 0 160 150" aria-hidden="true">
      <ellipse cx="80" cy="136" rx="48" ry="7" class="pouch-shadow"/>
      <path class="pouch-body" d="M46 62c-14 16-12 48 2 68 10 14 22 18 32 18s22-4 32-18c14-20 16-52 2-68-12 12-22 16-34 16s-22-4-34-16z"/>
      <ellipse cx="64" cy="100" rx="16" ry="24" fill="#e0b07a" opacity="0.28"/>
      <ellipse cx="80" cy="64" rx="36" ry="12" class="pouch-mouth"/>
      <g class="bag-flap">
        <path d="M42 60c10 28 26 40 38 40s28-12 38-40c-12 14-24 18-38 18s-26-4-38-18z"/>
        <circle cx="80" cy="92" r="4.5" class="pouch-stud"/>
      </g>
      <ellipse cx="80" cy="58" rx="40" ry="13" class="pouch-ring"/>
    </svg>
    ${chips}
    ${counts}
  </div></div>
  <button type="button" class="btn primary reveal-begin" data-act="begin-run">Begin</button>`;
}

function boardLines(geometry: BoardGeometry, named = false): string {
  const mills = geometry.mills.map((mill, id) => {
    const from = geometry.points[mill[0]];
    const to = geometry.points[mill[2]];
    return `<line ${named ? `id="mill-${id}"` : ''} class="mill" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" />`;
  }).join('');
  const links = uncoveredLinks(geometry).map(([a, b]) => {
    const from = geometry.points[a];
    const to = geometry.points[b];
    return `<line class="link" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" />`;
  }).join('');
  const dots = named ? '' : geometry.points.map((point) => `<circle class="point${point.ring < 0 ? ' center' : ''}" cx="${point.x}" cy="${point.y}" r="${point.ring < 0 ? 2.6 : 1.45}"/>`).join('');
  const severed = geometry.severed.map(([a, b]) => {
    const from = geometry.points[a];
    const to = geometry.points[b];
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;
    return `<line class="severed" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" /><path class="severed-mark" d="M${mx - 1.3} ${my - 1.3} l2.6 2.6 M${mx + 1.3} ${my - 1.3} l-2.6 2.6"/>`;
  }).join('');
  return `${links}${severed}${mills}${dots}`;
}

function playMarkup(model: Model): string {
  const geometry = boardOf(model.boardId);
  const seats = geometry.points.map((point) => `<button type="button" class="seat" data-act="seat" data-tip="position" data-pos="${point.id}" style="left:${point.x}%;top:${point.y}%" aria-label="Point ${point.id + 1}"></button>`).join('');
  return `<div class="table">
    <header class="topbar">
      <div class="brand">NINEFOLD</div>
      <div class="stat"><span>Round</span><strong id="round">1</strong></div>
      <div class="stat scorestat"><span>Score</span><strong class="scoreline"><b id="score">0</b> / <span id="target">60</span></strong><div class="meter" id="meter"><span></span></div></div>
      <div class="stat"><span>Actions</span><strong id="actions" class="actions">14</strong></div>
      <div class="stat"><span>Purse</span><strong id="money" class="money">$6</strong></div>
      <div class="relics" id="relics"></div>
      <button type="button" class="icon-btn" data-act="pace">Tempo</button>
      <button type="button" class="icon-btn" data-act="mute">Sound on</button>
    </header>
    <div class="stage">
      <aside class="instrument" id="instrument" data-tip="instrument"></aside>
      <div class="frame">
        <i class="rivet nw"></i><i class="rivet ne"></i><i class="rivet sw"></i><i class="rivet se"></i>
        <div class="face board-${geometry.id}">
          <svg class="board-svg" viewBox="0 0 100 100">${boardLines(geometry, true)}</svg>
          <div class="seats">${seats}</div>
          <div class="marks" id="marks"></div>
          <div class="pieces"></div>
          <div class="preview-stone" hidden></div>
          <div class="forecast" hidden></div>
          <div class="floats"></div>
          <div class="banner" hidden></div>
        </div>
      </div>
    </div>
    <footer class="tray">
      <div class="hand" id="hand"></div>
      <div class="tray-side">
        <div><span>Bag</span><strong id="bag-count">11</strong></div>
        <button type="button" class="btn" id="discard" data-act="discard">Discard</button>
        <button type="button" class="btn plain" id="bag-btn" data-act="bag">Inspect bag</button>
        <button type="button" class="btn plain" data-act="ledger">Formations</button>
        <button type="button" class="btn primary" id="end-round" data-act="end-round" hidden>End round</button>
      </div>
    </footer>
  </div>
  <div class="reveal" id="reveal" data-act="reveal" hidden></div>
  <div class="overlay" id="overlay" data-act="backdrop" hidden></div>`;
}

function endMarkup(model: Model): string {
  const stats = model.stats;
  if (!stats) return '';
  const relics = stats.relics.length
    ? `<div class="relic-list">${stats.relics.map((id) => `<span class="relic">${RELIC_DEFS[id].name}</span>`).join('')}</div>`
    : '<p class="quiet">No relics</p>';
  return `<div class="screen"><section class="plaque" style="text-align:left">
    <p class="eyebrow">${stats.victory ? 'The ninth round is kept' : 'The board falls quiet'}</p>
    <h2 style="font-weight:500;letter-spacing:0.08em;margin-top:6px">${stats.victory ? 'Victory' : 'Defeat'}</h2>
    <div class="stats">
      <div><span>Round reached</span><strong>${stats.round}${stats.endless ? ' · endless' : ''}</strong></div>
      <div><span>Total score</span><strong title="${fullPoints(stats.runScore)}">${formatPoints(stats.runScore)}</strong></div>
      <div><span>Best action</span><strong>${stats.highest}</strong></div>
      <div><span>Mills</span><strong>${stats.mills}</strong></div>
      <div><span>Double mills</span><strong>${stats.doubles}</strong></div>
      <div><span>Purse</span><strong>$${stats.money}</strong></div>
    </div>
    <p class="eyebrow">Relics acquired</p>
    ${relics}
    <div class="menu" style="margin-top:16px">
      ${stats.victory ? '<button type="button" class="btn primary" data-act="endless">Continue endless</button>' : ''}
      <button type="button" class="btn" data-act="new-run">New run</button>
    </div>
    <p class="fine" style="text-align:center">Seed ${stats.seed}</p>
  </section></div>`;
}

function bonusText(id: FormationId, level: number): string {
  const amount = formationBonus(id, level);
  const printed = amount < 0 ? `−${Math.abs(amount)}` : `+${amount}`;
  return id === 'double' ? `${printed} per line` : printed;
}

function masteryOffers(model: Model): string {
  const shop = model.shop;
  if (!shop) return '';
  const taken = shop.mastery.some((offer) => offer.sold);
  return shop.mastery.map((offer, index) => {
    const def = FORMATION_DEFS[offer.id];
    const level = model.mastery[offer.id];
    const disabled = offer.sold || taken || model.money < PRICES.mastery;
    return `<article class="offer${offer.sold ? ' sold' : ''}">
      <h3>${def.name}</h3>
      ${formationDiagram(offer.id)}
      <p>Level ${level}, currently ${bonusText(offer.id, level)}. Studying it once raises the bonus to ${bonusText(offer.id, level + 1)}.</p>
      <button type="button" class="btn" data-act="buy-mastery" data-offer="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Studied' : `Study · $${PRICES.mastery}`}</button>
    </article>`;
  }).join('');
}

function ledgerMarkup(model: Model): string {
  const cards = FORMATION_IDS.map((id) => {
    const def = FORMATION_DEFS[id];
    return `<article class="ledger-card">
      ${formationDiagram(id)}
      <div>
        <h3>${def.name}</h3>
        <p>${def.requirement}</p>
        <p class="meta">Level ${model.mastery[id]} · ${bonusText(id, model.mastery[id])} · completed ${model.formationCounts[id]}</p>
      </div>
    </article>`;
  }).join('');
  return `<div class="sheet ledger-sheet" data-act="sheet">
    <p class="eyebrow">Formation ledger</p>
    <h2>What the board can become</h2>
    <div class="ledger">${cards}</div>
    <div class="sheet-actions"><button type="button" class="btn" data-act="close-ledger">Close</button></div>
  </div>`;
}

function offerRow(title: string, cards: string): string {
  if (!cards) return '';
  return `<section class="shop-section"><h3>${title}</h3><div class="offers">${cards}</div></section>`;
}

function shopMarkup(model: Model): string {
  const shop = model.shop;
  if (!shop) return '';
  const stock = (shop.stock ?? []).map((offer, index) => {
    const innate = INTRINSIC_DEFS[intrinsicOf(offer.stone)];
    const disabled = offer.sold || model.money < offer.price;
    return `<article class="offer${offer.sold ? ' sold' : ''}" ${stoneAttrs(offer.stone)}>
      ${stoneSvg(offer.stone)}
      <h3>${innate.name}</h3>
      <p class="meta">${offer.stone.color} · ${innate.rarity} · ${offer.stone.baseValue}</p>
      <p>${innate.ability}</p>
      <button type="button" class="btn" data-act="buy-stock" data-offer="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Taken' : `Take · $${offer.price}`}</button>
    </article>`;
  }).join('');
  const stones = shop.stones.map((offer, index) => {
    const def = STONE_DEFS[offer.type];
    const noneLeft = model.bag.every((stone) => hasEnhancement(stone, offer.type));
    const disabled = offer.sold || model.money < 3 || noneLeft;
    return `<article class="offer${offer.sold ? ' sold' : ''}">
      <h3>${def.name}</h3>
      <p>${def.ability}</p>
      <button type="button" class="btn" data-act="buy-stone" data-offer="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Taken' : 'Inscribe · $3'}</button>
    </article>`;
  }).join('');
  const relics = shop.relics.map((offer, index) => {
    const def = RELIC_DEFS[offer.id];
    const disabled = offer.sold || model.money < 5;
    return `<article class="offer rarity-${def.rarity}${offer.sold ? ' sold' : ''}" data-tip="relic" data-relic="${offer.id}">
      ${relicSvg(offer.id)}
      <h3>${def.name}</h3>
      <p class="meta">${def.rarity}</p>
      <p>${def.effect}</p>
      <button type="button" class="btn" data-act="buy-relic" data-offer="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Taken' : 'Take · $5'}</button>
    </article>`;
  }).join('');
  const engravings = shop.engravings.map((offer, index) => {
    const def = ENGRAVING_DEFS[offer.id];
    const disabled = offer.sold || model.money < def.price;
    return `<article class="offer${offer.sold ? ' sold' : ''}">
      <h3>${engravingMark(offer.id)} ${def.name}</h3>
      <p>${def.effect}</p>
      <button type="button" class="btn" data-act="buy-engraving" data-offer="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Cut' : `Engrave · $${def.price}`}</button>
    </article>`;
  }).join('');
  const kept = model.millUpgrade > 0 ? `<p>An older mill cut still adds +${model.millUpgrade} to every mill.</p>` : '';
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">The workshop</p>
    <h2>Round ${model.round} cleared</h2>
    <p>Scored ${model.roundScore} against ${model.target}. The table pays $${model.lastReward}. Purse $${model.money}.</p>
    ${kept}
    ${offerRow('Relics', relics)}
    ${offerRow('Stones', stock)}
    ${offerRow('Inscriptions', `${stones}${serviceOffer(model)}`)}
    ${offerRow('Board engravings', engravings)}
    ${offerRow('Formation mastery', masteryOffers(model))}
    <div class="sheet-actions"><button type="button" class="btn primary" data-act="leave">Leave</button></div>
  </div>`;
}

function serviceOffer(model: Model): string {
  const offer = model.shop?.service;
  if (!offer) return '';
  const def = SERVICE_DEFS[offer.id];
  const price = model.freeService ? 0 : def.price;
  const disabled = offer.sold || model.money < price;
  const cost = price === 0 ? 'Free' : `$${price}`;
  return `<article class="offer${offer.sold ? ' sold' : ''}" data-service="${offer.id}">
    <h3>${def.name}</h3>
    <p>${def.effect}</p>
    <button type="button" class="btn" data-act="buy-service" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Taken' : `${def.name} · ${cost}`}</button>
  </article>`;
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
        <strong>${stone.color}${isWildStone(stone, model.instrument.wilds) ? ' · wild' : ''}</strong>
        <span>${stoneLabel(stone)} · ${stone.baseValue}</span>
      </button>`).join('')
    : colors.map((color) => `<button type="button" class="pick${picking.color === color ? ' chosen' : ''}" data-act="service-color" data-color="${color}">
        <strong class="swatch ${color}">${color}</strong>
        <span>Ordinary · 10</span>
      </button>`).join('');
  const dyes = needsColor && needsStone
    ? `<div class="picker-grid">${colors.map((color) => `<button type="button" class="pick${picking.color === color ? ' chosen' : ''}" data-act="service-color" data-color="${color}" ${chosen && chosen.color === color ? 'disabled' : ''}>
        <strong class="swatch ${color}">${color}</strong>
      </button>`).join('')}</div>`
    : '';
  const ready = (!needsStone || !!chosen) && (!needsColor || (!!picking.color && picking.color !== chosen?.color));
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">${def.name} · ${model.freeService ? 'Free' : `$${def.price}`}</p>
    <h2>${def.name}</h2>
    <p>${def.effect}</p>
    <p>${servicePreview(offer.id, chosen, picking.color)}</p>
    <div class="picker-grid">${cards}</div>
    ${dyes}
    <div class="sheet-actions">
      <button type="button" class="btn primary" data-act="confirm-service" ${ready ? '' : 'disabled'}>Confirm · ${model.freeService ? 'Free' : `$${def.price}`}</button>
      <button type="button" class="btn" data-act="cancel-pick">Cancel</button>
    </div>
  </div>`;
}

function servicePreview(id: ServiceId, stone: Stone | null, color: Color | null): string {
  if (id === 'carve') return color ? `A new ordinary ${color} stone joins the collection at 10.` : 'Choose red, blue, or green.';
  if (!stone) return 'Choose a stone.';
  if (id === 'cull') return `${stoneLabel(stone)} (${stone.color}, ${stone.baseValue}) is removed for the rest of the run.`;
  if (id === 'dye') return color ? `${stoneLabel(stone)} becomes ${color}. Its type stays ${INTRINSIC_DEFS[intrinsicOf(stone)].name}.` : 'Choose a different color.';
  if (id === 'replicate') return `A second ${stoneLabel(stone)} (${stone.color}, ${stone.baseValue}) joins the collection.`;
  return `${stoneLabel(stone)} goes from ${stone.baseValue} to ${stone.baseValue + 10}.`;
}

function stonePickMarkup(model: Model): string {
  const cards = model.eligible.map((stone) => `<button type="button" class="pick" data-act="choose-stone" data-id="${stone.id}">
    ${stoneSvg(stone)}
    <strong>${stone.color}</strong>
    <span>${stoneLabel(stone)} · ${stone.baseValue}</span>
  </button>`).join('');
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">Inscription</p>
    <h2>Choose a stone</h2>
    <p>The cut is added. A stone can carry more than one.</p>
    <div class="picker-grid">${cards}</div>
    <div class="sheet-actions"><button type="button" class="btn" data-act="cancel-pick">Cancel</button></div>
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
    return `<button type="button" class="pick-seat${taken ? ' taken' : ''}${selected ? ' chosen' : ''}" data-act="engrave-pos" data-pos="${point.id}" style="left:${point.x}%;top:${point.y}%" ${taken ? 'disabled' : ''}>${icons}</button>`;
  }).join('');
  const chosen = picking.pos == null ? 'Choose an open point.' : `Point ${picking.pos + 1}: ${(model.engravings[picking.pos] ?? []).map((id) => ENGRAVING_DEFS[id].name).concat(def.name).join(' · ')}`;
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">Engraving · $${def.price}</p>
    <h2>${def.name}</h2>
    <p>${def.effect}</p>
    <div class="install-face">
      <svg viewBox="0 0 100 100">${boardLines(geometry)}</svg>
      ${seats}
    </div>
    <p>${chosen}</p>
    <div class="sheet-actions">
      <button type="button" class="btn primary" data-act="confirm-engraving" ${picking.pos == null ? 'disabled' : ''}>Cut it here</button>
      <button type="button" class="btn" data-act="cancel-pick">Cancel</button>
    </div>
  </div>`;
}

function shuttleMarkup(): string {
  const dot = (x: number, y: number, filled: boolean) =>
    `<circle cx="${x}" cy="${y}" r="${filled ? 11 : 10}" class="${filled ? 'shuttle-stone' : 'shuttle-open'}"/>`;
  return `<figure class="shuttle">
    <svg viewBox="0 0 220 118" aria-hidden="true">
      <line x1="28" y1="28" x2="192" y2="28"/>
      <line x1="110" y1="28" x2="110" y2="90"/>
      <line x1="28" y1="90" x2="192" y2="90"/>
      ${dot(28, 28, true)}${dot(192, 28, true)}${dot(28, 90, true)}${dot(192, 90, true)}
      ${dot(110, 28, true)}${dot(110, 90, false)}
      <path d="M122 46 V72" class="shuttle-arrow"/>
      <path d="M116 66 L122 76 L128 66" class="shuttle-arrow"/>
    </svg>
    <figcaption>Slide the shared stone down, then back.</figcaption>
  </figure>`;
}

function bagMarkup(model: Model): string {
  const counts = { red: 0, blue: 0, green: 0, prismatic: 0 };
  const kinds = new Map<string, number>();
  for (const stone of model.stones) {
    if (stone.color === 'prismatic') counts.prismatic += 1;
    else counts[stone.color] += 1;
    const name = INTRINSIC_DEFS[intrinsicOf(stone)].name;
    kinds.set(name, (kinds.get(name) ?? 0) + 1);
  }
  const kindLine = [...kinds.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, count]) => `${count} ${name}`).join(' · ');
  const piles = model.phase === 'playing'
    ? [
        ['Waiting to draw', model.bag],
        ['In hand', model.hand],
        ['On the board', model.board.filter((stone): stone is Stone => !!stone)],
        ['Set aside', model.discard],
        ['Spent this round', model.ashes],
      ] as const
    : [['Collection', model.stones] as const];
  const sections = piles.map(([label, stones]) => stones.length
    ? `<section class="pile"><h3>${label} · ${stones.length}</h3><div class="picker-grid">${stones.map(stoneCard).join('')}</div></section>`
    : '').join('');
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">The collection</p>
    <h2>${model.stones.length} stones</h2>
    <p>${counts.red} red · ${counts.blue} blue · ${counts.green} green · ${counts.prismatic} prismatic</p>
    <p>${kindLine}</p>
    <p>${model.bagCount} waiting · ${model.hand.length} in hand · ${model.onBoard} on the board · ${model.discardCount} set aside</p>
    ${sections}
    <div class="sheet-actions"><button type="button" class="btn" data-act="close-bag">Close</button></div>
  </div>`;
}

function stoneCard(stone: Stone): string {
  return `<div class="pick" ${stoneAttrs(stone)}>
    ${stoneSvg(stone)}
    <strong>${stoneLabel(stone)}</strong>
    <span class="swatch ${stone.color}">${stone.color}${hasEnhancement(stone, 'prism') || stone.color === 'prismatic' ? ' · wild' : ''} · ${stone.baseValue}</span>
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
    (shop.stock ?? []).map((offer) => `${intrinsicOf(offer.stone)}:${offer.stone.color}:${offer.sold}`).join(','),
    shop.relics.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.engravings.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.mastery.map((offer) => `${offer.id}:${offer.sold}`).join(','),
    shop.service ? `${shop.service.id}:${shop.service.sold}` : '',
    FORMATION_IDS.map((id) => model.mastery[id]).join(','),
    model.relics.join(','),
  ].join('|');
}

function debugMarkup(): string {
  const relics = RELIC_IDS.map((id) => `<option value="${id}">${RELIC_DEFS[id].name}</option>`).join('');
  const types = STONE_TYPES.map((type) => `<option value="${type}">${STONE_DEFS[type].name}</option>`).join('');
  return `<p class="eyebrow">Debug</p>
    <p id="debug-seed" class="fine">No run yet</p>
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
    <p class="fine">Backtick toggles this panel. Grants that break the rules are ignored.</p>`;
}
