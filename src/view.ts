import { gradientDefs, millMark, stoneSvg } from './art';
import { MILLS, POSITIONS } from './game/board';
import { RELIC_DEFS, RELIC_IDS, STONE_DEFS, STONE_TYPES } from './game/defs';
import type { Color, Phase, RelicId, Shop, Stone, StoneType } from './game/types';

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
  screen: 'title' | 'howto' | 'play' | 'victory' | 'defeat';
  muted: boolean;
  debug: boolean;
  seed: number;
  round: number;
  shownScore: number;
  target: number;
  actions: number;
  money: number;
  relics: RelicId[];
  millUpgrade: number;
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
  preview: { id: number; color: Color }[];
  glow: { id: number; color: Color }[];
  forecast: { pos: number; points: number; move: boolean } | null;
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
  shop: Shop | null;
  picking: null | { kind: 'stone'; offer: number };
  lastReward: number;
  roundScore: number;
  scorePulse: boolean;
  stats: RunStats | null;
  stones: Stone[];
  ordinary: Stone[];
}

export interface Hooks {
  newRun(seed?: number): void;
  howTo(): void;
  title(): void;
  toggleMute(): void;
  toggleDebug(): void;
  selectHand(index: number): void;
  seat(pos: number): void;
  piece(pos: number): void;
  hover(pos: number | null): void;
  discard(): void;
  toggleBag(): void;
  closeBag(): void;
  buyStone(offer: number): void;
  chooseStone(id: string): void;
  buyRelic(offer: number): void;
  cancelPick(): void;
  buyMill(): void;
  leave(): void;
  endless(): void;
  debugSeed(seed: number): void;
  debugMoney(amount: number): void;
  debugRelic(id: RelicId): void;
  debugUpgrade(id: string, type: StoneType): void;
  debugTarget(target: number): void;
  debugActions(actions: number): void;
  debugRestart(): void;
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
  let model: Model | null = null;
  let handKey = '';
  let relicKey = '';
  let overlayKey = '';
  let stoneKey = '';
  const pieces = new Map<string, HTMLButtonElement>();

  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.act === 'backdrop') {
      if (model?.bagOpen) hooks.closeBag();
      else if (model?.picking) hooks.cancelPick();
      return;
    }
    const actEl = target.closest('[data-act]') as HTMLElement | null;
    if (!actEl || !model) return;
    const act = actEl.dataset.act;
    if (act === 'sheet') return;
    if (act === 'new-run') {
      const raw = (root.querySelector('#title-seed-input') as HTMLInputElement | null)?.value ?? '';
      const parsed = Number(raw);
      hooks.newRun(model.debug && raw.trim() !== '' && Number.isFinite(parsed) ? parsed : undefined);
    } else if (act === 'howto') hooks.howTo();
    else if (act === 'title') hooks.title();
    else if (act === 'mute') hooks.toggleMute();
    else if (act === 'hand') hooks.selectHand(Number(actEl.dataset.index));
    else if (act === 'seat') hooks.seat(Number(actEl.dataset.pos));
    else if (act === 'piece') hooks.piece(Number(actEl.dataset.pos));
    else if (act === 'discard') hooks.discard();
    else if (act === 'bag') hooks.toggleBag();
    else if (act === 'close-bag') hooks.closeBag();
    else if (act === 'buy-stone') hooks.buyStone(Number(actEl.dataset.offer));
    else if (act === 'buy-relic') hooks.buyRelic(Number(actEl.dataset.offer));
    else if (act === 'buy-mill') hooks.buyMill();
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
    } else if (act === 'debug-target') hooks.debugTarget(readNumber('#dbg-target'));
    else if (act === 'debug-actions') hooks.debugActions(readNumber('#dbg-actions'));
    else if (act === 'debug-restart') hooks.debugRestart();
  });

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
    document.body.classList.toggle('debug-on', next.debug && next.screen === 'play');
    debug.hidden = !next.debug;
    if (mounted !== next.screen) {
      mounted = next.screen;
      handKey = '';
      relicKey = '';
      overlayKey = '';
      pieces.clear();
      tip.hidden = true;
      if (next.screen === 'title') screen.innerHTML = titleMarkup();
      else if (next.screen === 'howto') screen.innerHTML = howMarkup();
      else if (next.screen === 'play') screen.innerHTML = playMarkup();
      else screen.innerHTML = endMarkup(next);
    }
    root.querySelectorAll<HTMLElement>('[data-act="mute"]').forEach((button) => {
      button.textContent = next.muted ? 'Sound off' : 'Sound on';
    });
    const seedField = root.querySelector('#title-seed') as HTMLElement | null;
    if (seedField) seedField.hidden = !next.debug;
    if (next.screen === 'play') updatePlay(next);
    updateDebug(next);
  }

  function updatePlay(next: Model) {
    const score = root.querySelector('#score') as HTMLElement;
    const pulse = next.scorePulse && score.textContent !== String(next.shownScore);
    if (score.textContent !== String(next.shownScore)) score.textContent = String(next.shownScore);
    if (pulse) restart(score, 'bump');
    (root.querySelector('#target') as HTMLElement).textContent = String(next.target);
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
    const ratio = next.target <= 0 ? 1 : Math.max(0, Math.min(1, next.shownScore / next.target));
    const meter = root.querySelector('#meter') as HTMLElement;
    (meter.querySelector('span') as HTMLElement).style.width = `${ratio * 100}%`;
    meter.classList.toggle('met', ratio >= 1);
    updateRelics(next);
    updateLines(next);
    updateSeats(next);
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
    for (let id = 0; id < MILLS.length; id++) {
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
      const point = POSITIONS[pos];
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
      node.dataset.tip = 'stone';
      node.dataset.type = stone.type;
      node.dataset.color = stone.color;
      node.dataset.base = String(stone.baseValue);
      const stamp = `${stone.type}:${stone.color}:${stone.baseValue}`;
      if (node.dataset.stamp !== stamp) {
        node.innerHTML = stoneSvg(stone);
        node.dataset.stamp = stamp;
      }
      node.style.left = `${point.x}%`;
      node.style.top = `${point.y}%`;
      node.classList.toggle('lift', next.liftId === stone.id);
      node.classList.toggle('hot', next.hotStone === stone.id);
      node.classList.toggle('pop', next.popId === stone.id);
      const label = `${STONE_DEFS[stone.type].name}, ${stone.color}`;
      node.setAttribute('aria-label', label);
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
      const point = POSITIONS[next.ghost.pos];
      ghost.hidden = false;
      ghost.style.left = `${point.x}%`;
      ghost.style.top = `${point.y}%`;
      const stamp = `${next.ghost.stone.type}:${next.ghost.stone.color}`;
      if (ghost.dataset.stamp !== stamp) {
        ghost.innerHTML = stoneSvg(next.ghost.stone);
        ghost.dataset.stamp = stamp;
      }
    }
    if (!next.forecast) forecast.hidden = true;
    else {
      const point = POSITIONS[next.forecast.pos];
      forecast.hidden = false;
      forecast.style.left = `${point.x}%`;
      forecast.style.top = `${point.y}%`;
      forecast.textContent = next.forecast.move
        ? `+${next.forecast.points}\nmove +10`
        : `+${next.forecast.points}`;
    }
  }

  function updateHand(next: Model) {
    const host = root.querySelector('#hand') as HTMLElement;
    const key = next.hand.map((stone) => `${stone.id}:${stone.type}:${stone.baseValue}`).join('|');
    if (key !== handKey) {
      handKey = key;
      host.innerHTML = next.hand.length
        ? next.hand.map((stone, index) => `
            <button type="button" class="card" data-act="hand" data-index="${index}" data-tip="stone" data-type="${stone.type}" data-color="${stone.color}" data-base="${stone.baseValue}">
              ${stoneSvg(stone)}
              <span class="name">${STONE_DEFS[stone.type].name}</span>
            </button>`).join('')
        : '<p class="quiet">Hand empty</p>';
    }
    host.querySelectorAll<HTMLElement>('.card').forEach((card, index) => {
      card.classList.toggle('selected', index === next.selectedHand);
    });
  }

  function updateOverlay(next: Model) {
    const overlay = root.querySelector('#overlay') as HTMLElement;
    const key = [
      next.bagOpen ? 'bag' : '',
      next.picking ? `${next.picking.kind}:${next.picking.offer}` : '',
      next.shop && !next.animating ? shopKey(next) : '',
      next.ordinary.map((stone) => stone.id).join(','),
    ].join('#');
    if (key === overlayKey) return;
    overlayKey = key;
    if (next.bagOpen) {
      overlay.hidden = false;
      overlay.innerHTML = bagMarkup(next);
      return;
    }
    if (next.picking?.kind === 'stone') {
      overlay.hidden = false;
      overlay.innerHTML = stonePickMarkup(next);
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
    const key = next.stones.map((stone) => `${stone.id}:${stone.type}:${stone.baseValue}`).join('|');
    if (key === stoneKey) return;
    stoneKey = key;
    const current = select.value;
    select.innerHTML = next.stones.map((stone) => `<option value="${stone.id}">${stone.id} ${stone.color} ${stone.type} ${stone.baseValue}</option>`).join('');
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

  function showTip(host: HTMLElement, x: number, y: number) {
    tip.innerHTML = tipHtml(host);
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

function tipHtml(host: HTMLElement): string {
  if (host.dataset.tip === 'relic') {
    const id = host.dataset.relic as RelicId;
    const relic = RELIC_DEFS[id];
    return `<b>${relic.name}</b><p>${relic.effect}</p>`;
  }
  const type = host.dataset.type as StoneType;
  const color = host.dataset.color as Color;
  const def = STONE_DEFS[type];
  return `<b>${def.name}</b><div class="meta"><i class="swatch ${color}">${color}</i> · base ${host.dataset.base}</div><p>${def.ability}</p>`;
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
    <p>A move that finishes a mill scores 10 extra points before any multipliers. Five stones can run two mills: park four on the ends of two parallel lines, and slide the fifth between the two midpoints. One mill breaks and the other forms. Slide it back to score the first line again.</p>
    ${shuttleMarkup()}
    <p>A prism is wild for any single color. Three prisms are not a mill, and a prism cannot join two different colors in the same line. Reach the target before the actions run out. Between rounds, the workshop sells inscriptions, relics, and a deeper cut in every mill.</p>
    <div class="example">${[red, red, red].map((svg) => `<div class="mini">${svg}</div>`).join('')}<strong>= 30</strong></div>
    <p>Three ordinary stones score 10 + 10 + 10. Special stones and relics change that arithmetic, not the board.</p>
    <button type="button" class="btn" data-act="title">Back</button>
  </section></div>`;
}

function playMarkup(): string {
  const lines = MILLS.map((mill, id) => {
    const from = POSITIONS[mill[0]];
    const to = POSITIONS[mill[2]];
    return `<line id="mill-${id}" class="mill" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" />`;
  }).join('');
  const seats = POSITIONS.map((point) => `<button type="button" class="seat" data-act="seat" data-pos="${point.id}" style="left:${point.x}%;top:${point.y}%" aria-label="Point ${point.id + 1}"></button>`).join('');
  return `<div class="table">
    <header class="topbar">
      <div class="brand">NINEFOLD</div>
      <div class="stat"><span>Round</span><strong id="round">1</strong></div>
      <div class="stat scorestat"><span>Score</span><strong class="scoreline"><b id="score">0</b> / <span id="target">60</span></strong><div class="meter" id="meter"><span></span></div></div>
      <div class="stat"><span>Actions</span><strong id="actions" class="actions">14</strong></div>
      <div class="stat"><span>Purse</span><strong id="money" class="money">$6</strong></div>
      <div class="relics" id="relics"></div>
      <button type="button" class="icon-btn" data-act="mute">Sound on</button>
    </header>
    <div class="stage">
      <div class="frame">
        <i class="rivet nw"></i><i class="rivet ne"></i><i class="rivet sw"></i><i class="rivet se"></i>
        <div class="face">
          <svg class="board-svg" viewBox="0 0 100 100">${lines}</svg>
          <div class="seats">${seats}</div>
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
      </div>
    </footer>
  </div>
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
      <div><span>Total score</span><strong>${stats.runScore}</strong></div>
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

function shopMarkup(model: Model): string {
  const shop = model.shop;
  if (!shop) return '';
  const noOrdinary = model.ordinary.length === 0;
  const stones = shop.stones.map((offer, index) => {
    const def = STONE_DEFS[offer.type];
    const disabled = offer.sold || model.money < 3 || noOrdinary;
    return `<article class="offer${offer.sold ? ' sold' : ''}">
      <h3>${def.name}</h3>
      <p>${def.ability}</p>
      <button type="button" class="btn" data-act="buy-stone" data-offer="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Taken' : 'Inscribe · $3'}</button>
    </article>`;
  }).join('');
  const relics = shop.relics.map((offer, index) => {
    const def = RELIC_DEFS[offer.id];
    const disabled = offer.sold || model.money < 5;
    return `<article class="offer${offer.sold ? ' sold' : ''}" data-tip="relic" data-relic="${offer.id}">
      <h3>${def.name}</h3>
      <p>${def.effect}</p>
      <button type="button" class="btn" data-act="buy-relic" data-offer="${index}" ${disabled ? 'disabled' : ''}>${offer.sold ? 'Taken' : 'Take · $5'}</button>
    </article>`;
  }).join('');
  const millDisabled = shop.millSold || model.money < 4;
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">The workshop</p>
    <h2>Round ${model.round} cleared</h2>
    <p>Scored ${model.roundScore} against ${model.target}. The table pays $${model.lastReward}. Purse $${model.money}.</p>
    <div class="offers">
      ${stones}
      ${relics}
      <article class="offer${shop.millSold ? ' sold' : ''}">
        <h3>Mill cut</h3>
        <p>Every mill scores +10 for the rest of the run. The current cut is +${model.millUpgrade}.</p>
        <button type="button" class="btn" data-act="buy-mill" ${millDisabled ? 'disabled' : ''}>${shop.millSold ? 'Cut' : 'Deepen · $4'}</button>
      </article>
    </div>
    <div class="sheet-actions"><button type="button" class="btn primary" data-act="leave">Leave</button></div>
  </div>`;
}

function stonePickMarkup(model: Model): string {
  const cards = model.ordinary.map((stone) => `<button type="button" class="pick" data-act="choose-stone" data-id="${stone.id}">
    ${stoneSvg(stone)}
    <strong>${stone.color}</strong>
    <span>base ${stone.baseValue}</span>
  </button>`).join('');
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">Inscription</p>
    <h2>Choose an ordinary stone</h2>
    <div class="picker-grid">${cards}</div>
    <div class="sheet-actions"><button type="button" class="btn" data-act="cancel-pick">Cancel</button></div>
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
  const cards = model.bag.length
    ? model.bag.map((stone) => `<div class="pick" data-tip="stone" data-type="${stone.type}" data-color="${stone.color}" data-base="${stone.baseValue}">
        ${stoneSvg(stone)}
        <strong>${STONE_DEFS[stone.type].name}</strong>
        <span class="swatch ${stone.color}">${stone.color} · ${stone.baseValue}</span>
      </div>`).join('')
    : '<p class="quiet">The bag is empty</p>';
  return `<div class="sheet" data-act="sheet">
    <p class="eyebrow">The bag</p>
    <h2>${model.bagCount} waiting</h2>
    <p>${model.hand.length} in hand · ${model.onBoard} on the board · ${model.discardCount} set aside</p>
    <div class="picker-grid">${cards}</div>
    <div class="sheet-actions"><button type="button" class="btn" data-act="close-bag">Close</button></div>
  </div>`;
}

function shopKey(model: Model): string {
  const shop = model.shop;
  if (!shop) return '';
  return [
    model.money,
    model.millUpgrade,
    model.roundScore,
    shop.millSold,
    shop.stones.map((offer) => `${offer.type}:${offer.sold}`).join(','),
    shop.relics.map((offer) => `${offer.id}:${offer.sold}`).join(','),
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
    <label>Target <input id="dbg-target" inputmode="numeric" /></label>
    <button type="button" class="btn" data-act="debug-target">Set target</button>
    <label>Actions <input id="dbg-actions" inputmode="numeric" /></label>
    <button type="button" class="btn" data-act="debug-actions">Set actions</button>
    <button type="button" class="btn" data-act="debug-restart">Restart round</button>
    <p class="fine">Backtick toggles this panel. Grants that break the rules are ignored.</p>`;
}
