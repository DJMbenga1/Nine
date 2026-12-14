import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHORDS, createSounds, type StudyToy } from '../src/audio';
import { LADDER_TOP, ladderStep } from '../src/crescendo';
import { drawnRarity, purchaseWork, slides } from '../src/cues';
import { boardOf, completeMillIds } from '../src/game/board';
import { createRun, exchangeStone, moveStone, placeStone, pullStone, pullTargets } from '../src/game/game';
import type { Color, GameState, RelicId, Shop, Stone } from '../src/game/types';
import { resetStudy, wireStudy } from '../src/study-toys';
import { asOrdinary, stone } from './helpers';

/* ── a stand-in for the Web Audio graph: every node connects, and the sources record when they play ── */

class Param {
  events: { kind: 'set' | 'ramp'; value: number; at: number }[] = [];
  constructor(public value = 1) {}
  setValueAtTime(value: number, at: number) { this.events.push({ kind: 'set', value, at }); return this; }
  linearRampToValueAtTime(value: number, at: number) { this.events.push({ kind: 'ramp', value, at }); return this; }
  exponentialRampToValueAtTime() { return this; }
  setTargetAtTime() { return this; }
  cancelScheduledValues() { return this; }
}

/** A node whose every unknown property is a parameter, so the graph can be wired as written. */
function node(own: Record<string, unknown> = {}): Record<string, unknown> {
  const params = new Map<string, Param>();
  const base: Record<string, unknown> = { connect() {}, disconnect() {}, ...own };
  return new Proxy(base, {
    get(target, key) {
      if (typeof key !== 'string' || key in target) return target[key as string];
      if (!params.has(key)) params.set(key, new Param());
      return params.get(key);
    },
  });
}

interface Played {
  /** A buffer's source, a string; an oscillator has none. */
  buffered: boolean;
  source: { buffer: { duration: number }; playbackRate: Param; detune: Param };
  start: number;
  stop: number;
}

class FakeAudioContext {
  sampleRate = 48000;
  currentTime = 0;
  state = 'running';
  destination = node();
  played: Played[] = [];
  resume() { return Promise.resolve(); }
  createBuffer(channels: number, length: number, rate: number) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, sampleRate: rate, numberOfChannels: channels, duration: length / rate, getChannelData: (i: number) => data[i] };
  }
  private source(buffered: boolean) {
    const ended: (() => void)[] = [];
    const record: Played = { buffered, source: null as unknown as Played['source'], start: 0, stop: Infinity };
    const made = node({
      start: (at = 0) => { record.start = at; },
      // The voice is given back at once: nothing here waits on a clock.
      stop: (at = 0) => { record.stop = at; ended.splice(0).forEach((fn) => fn()); },
      addEventListener: (_: string, fn: () => void) => { ended.push(fn); },
    });
    record.source = made as unknown as Played['source'];
    this.played.push(record);
    return made;
  }
  createBufferSource() { return this.source(true); }
  createOscillator() { return this.source(false); }
  createGain() { return node(); }
  createBiquadFilter() { return node(); }
  createConvolver() { return node(); }
  createStereoPanner() { return node(); }
  createDynamicsCompressor() { return node(); }
}

/** How far into its buffer a source has played when it is stopped, at its rate as tuned and bent. */
function reached({ source, start, stop }: Played): number {
  const [set, ramp] = source.detune.events;
  const cents = (time: number): number => {
    if (!set) return 0;
    if (!ramp || time <= set.at) return set.value;
    if (time >= ramp.at) return ramp.value;
    return set.value + ((ramp.value - set.value) * (time - set.at)) / (ramp.at - set.at);
  };
  const dt = 0.0005;
  let position = 0;
  for (let time = start; time < stop; time += dt) position += source.playbackRate.value * 2 ** (cents(time + dt / 2) / 1200) * dt;
  return position;
}

describe('a string bent down rings out to its own end (K161)', () => {
  // The sounds keep the first context they are given, so every test here plays into the one.
  const ctx = new FakeAudioContext();
  beforeEach(() => {
    ctx.played = [];
    vi.stubGlobal('window', { AudioContext: function () { return ctx; } });
  });
  afterEach(() => vi.unstubAllGlobals());

  const strings = () => ctx.played.filter((entry) => entry.buffered);

  it('is not stopped before its buffer is played through, however far the slack bends it', () => {
    const sounds = createSounds(() => false);
    for (const chain of [2, 5, 18, 30]) {
      ctx.played = [];
      sounds.slack(chain);
      const bent = strings().filter((entry) => entry.source.detune.events.some((event) => event.kind === 'ramp'));
      expect(bent.length, `chain ${chain}`).toBe(chain >= 5 ? 2 : 1);
      for (const entry of bent) expect(reached(entry), `chain ${chain}`).toBeGreaterThanOrEqual(entry.source.buffer.duration);
    }
  });

  it('keeps every other string, tuned, bent up or plain, to its end as well', () => {
    const sounds = createSounds(() => false);
    sounds.figure('exchange');
    sounds.pluck(7);
    sounds.resolve(12, 6);
    expect(strings().length).toBeGreaterThan(8);
    for (const entry of strings()) expect(reached(entry)).toBeGreaterThanOrEqual(entry.source.buffer.duration);
  });
});

describe('the strings keep to the pentatonic the music is written in (K165)', () => {
  /** D E F# A B, as pitch classes. */
  const PENTATONIC = new Set([2, 4, 6, 9, 11]);

  it('climbs the ladder on its five notes', () => {
    for (let link = 1; link <= LADDER_TOP + 1; link++) expect(PENTATONIC.has((50 + ladderStep(link)) % 12), `link ${link}`).toBe(true);
  });

  it('strums its chords on the same five notes over their bass, the A without its C# and the G without a G above its root', () => {
    expect(CHORDS).toHaveLength(5);
    for (const chord of CHORDS) {
      for (const note of chord.notes.filter((entry) => entry !== chord.bass)) expect(PENTATONIC.has(note % 12), `${note} over ${chord.bass}`).toBe(true);
    }
    // D, A, Bm, D, G: the roots stay where they were.
    expect(CHORDS.map((chord) => chord.bass % 12)).toEqual([2, 9, 11, 2, 7]);
  });
});

/* ── a stand-in for the study's scene: elements that keep their classes, listeners and animations ── */

interface FakeAnimation { playState: string; cancel(): void; onfinish: (() => void) | null }

class El {
  classes = new Set<string>();
  classList = {
    add: (...names: string[]) => names.forEach((name) => this.classes.add(name)),
    remove: (...names: string[]) => names.forEach((name) => this.classes.delete(name)),
    contains: (name: string) => this.classes.has(name),
    toggle: (name: string, on?: boolean) => {
      const want = on ?? !this.classes.has(name);
      if (want) this.classes.add(name);
      else this.classes.delete(name);
      return want;
    },
  };
  style: Record<string, string> = { transform: '' };
  dataset: Record<string, string> = {};
  children: El[] = [];
  parent: El | null = null;
  isConnected = true;
  animations: FakeAnimation[] = [];
  listeners = new Map<string, ((event: unknown) => void)[]>();
  found: Record<string, El | null> = {};
  foundAll: Record<string, El[]> = {};
  constructor(data: Record<string, string> = {}) { this.dataset = { ...data }; }
  addEventListener(type: string, fn: (event: unknown) => void) { this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]); }
  dispatch(type: string, event: Record<string, unknown> = {}) {
    for (const fn of this.listeners.get(type) ?? []) fn({ type, button: 0, clientX: 0, clientY: 0, preventDefault() {}, ...event });
  }
  querySelector(selector: string) { return this.found[selector] ?? null; }
  querySelectorAll(selector: string) { return this.foundAll[selector] ?? []; }
  closest(selector: string): El | null {
    if (selector !== '[data-toy]') return null;
    for (let at: El | null = this; at; at = at.parent) if (at.dataset.toy) return at;
    return null;
  }
  appendChild(child: El) {
    if (child.parent) child.parent.children = child.parent.children.filter((entry) => entry !== child);
    child.parent = this;
    this.children.push(child);
  }
  setPointerCapture() {}
  getScreenCTM() { return null; }
  animate() {
    const animation: FakeAnimation = { playState: 'running', cancel() { this.playState = 'idle'; }, onfinish: null };
    this.animations.push(animation);
    return animation;
  }
  getAnimations() { return this.animations.filter((animation) => animation.playState !== 'idle'); }
}

/** A title screen holding the study: the scene, the sign of eight letters, the old board's stones and the hourglass. */
function study(layout: Record<number, Color> = {}) {
  const screen = new El();
  const svg = new El();
  const titleBoard = new El();
  const sign = new El();
  const stones = new El();
  const hourglass = new El({ toy: 'hourglass' });
  svg.appendChild(hourglass);
  screen.found = { '.study-scene': svg, '.title-board': titleBoard, '.study-wordmark': sign };
  svg.found = { '.study-stones': stones, '.study-hourglass': hourglass };
  sign.foundAll = { '.letter': Array.from({ length: 8 }, () => new El()) };
  const byPoint: Record<number, El> = {};
  for (const [at, color] of Object.entries(layout)) {
    const el = new El({ toy: 'stone', at, color });
    stones.appendChild(el);
    byPoint[Number(at)] = el;
  }
  const heard: { kind: StudyToy; step?: number }[] = [];
  wireStudy(screen as unknown as HTMLElement, (kind, step) => heard.push(step === undefined ? { kind } : { kind, step }));
  return { svg, sign, hourglass, stones: byPoint, heard, titleBoard };
}

describe('the study\'s small things', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('window', globalThis);
    resetStudy();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    resetStudy();
  });

  it('sets back the stone in the hand when a second finger takes up another, so none is left lifted (K162)', () => {
    const room = study({ 0: 'red', 9: 'blue' });
    const [a, b] = [room.stones[0], room.stones[9]];
    room.svg.dispatch('pointerdown', { pointerId: 2, target: a });
    expect(a.classes.has('in-hand')).toBe(true);
    room.svg.dispatch('pointerdown', { pointerId: 3, target: b });
    room.svg.dispatch('pointerup', { pointerId: 3, target: b });
    room.svg.dispatch('pointerup', { pointerId: 2, target: a });
    // The first is back on its point, heard so; the second is held from its tap, as one finger leaves it.
    expect([...a.classes]).toEqual([]);
    expect(a.style.transform).toBe('');
    expect([...b.classes]).toEqual(['held']);
    expect(room.heard.map((entry) => entry.kind)).toEqual(['lift', 'return', 'lift']);
    // One finger still takes up and carries as before.
    room.svg.dispatch('pointerdown', { pointerId: 4, target: b });
    room.svg.dispatch('pointerup', { pointerId: 4, target: b });
    expect(b.classes.size).toBe(0);
  });

  it('lets a press on the hourglass go while it is still turning, so it never snaps half round (K163)', () => {
    const room = study();
    room.svg.dispatch('click', { target: room.hourglass });
    expect(room.hourglass.style.transform).toBe('rotate(180deg)');
    room.svg.dispatch('click', { target: room.hourglass });
    expect(room.hourglass.style.transform).toBe('rotate(180deg)');
    expect(room.hourglass.animations).toHaveLength(1);
    expect(room.heard).toEqual([{ kind: 'hourglass' }]);
    // Once it has settled, it turns again.
    room.hourglass.animations[0].playState = 'finished';
    room.svg.dispatch('click', { target: room.hourglass });
    expect(room.hourglass.style.transform).toBe('rotate(360deg)');
    expect(room.heard).toHaveLength(2);
  });

  it('turns the hourglass at every press when motion is held still', () => {
    vi.stubGlobal('document', { documentElement: { dataset: { motion: 'still' } } });
    const room = study();
    room.svg.dispatch('click', { target: room.hourglass });
    room.svg.dispatch('click', { target: room.hourglass });
    expect(room.hourglass.style.transform).toBe('rotate(360deg)');
    expect(room.heard).toEqual([{ kind: 'hourglass' }, { kind: 'hourglass' }]);
  });

  it('sounds one rising run of letters when the sign is put out and lit again at once (K164)', () => {
    const room = study();
    room.sign.dispatch('click');
    vi.advanceTimersByTime(100);
    room.sign.dispatch('click');
    vi.advanceTimersByTime(100);
    room.sign.dispatch('click');
    const last = room.heard.length;
    vi.advanceTimersByTime(1000);
    expect(room.titleBoard.classes.has('lit')).toBe(true);
    expect(room.heard.slice(0, last)).toEqual([{ kind: 'letter', step: 0 }, { kind: 'letter', step: 1 }, { kind: 'unlit' }]);
    expect(room.heard.slice(last)).toEqual([0, 1, 2, 3, 4, 5, 6, 7].map((step) => ({ kind: 'letter', step })));
  });
});

/* ── the table's and the Workshop's answers ── */

/** A plain Attempt on the classic board: no keepsake, no Omens, ordinary stones, a target out of reach. */
function run(...relics: RelicId[]): GameState {
  const state = asOrdinary(createRun(101, { keepsakes: false, challenges: false }));
  return { ...state, instrumentId: null as unknown as GameState['instrumentId'], relics, relicsAcquired: relics, auspices: [], target: 99999, targetExact: '99999', actions: 20 };
}

/** Lay these stones on an empty board. */
function lay(state: GameState, stones: Record<number, Stone>): GameState {
  const board = state.board.map(() => null as Stone | null);
  for (const [pos, entry] of Object.entries(stones)) board[Number(pos)] = entry;
  return { ...state, board, completedMills: completeMillIds(board, state.engravings, boardOf(state.boardId)) };
}

describe('the sound that opens an action', () => {
  it('hears a Magnetic stone\'s pull as a glide, not a discard (K109)', () => {
    const state = lay(run(), { 9: stone({ id: 'm', type: 'magnetic' }), 17: stone({ id: 'b', color: 'blue' }) });
    const slid = moveStone(state, 9, 10);
    expect(pullTargets(slid.state)).toEqual([17]);
    const pulled = pullStone(slid.state, 17);
    expect(pulled.ok).toBe(true);
    expect(slides(pulled.motion!.kind)).toBe(true);
    expect(slides(slid.motion!.kind)).toBe(true);
    expect(slides('procession')).toBe(true);
    for (const kind of ['place', 'exchange', 'discard', 'retort', 'invert', 'altar', 'transmute'] as const) expect(slides(kind), kind).toBe(false);
  });

  it('chimes for no draw when The Lodestone sends a board stone to the hand (K105)', () => {
    const state = lay(run('the-lodestone'), { 5: stone({ id: 'p5', color: 'blue', rarity: 'legendary' }) });
    const result = exchangeStone(state, 0, 5);
    expect(result.ok).toBe(true);
    expect(result.state.hand.some((entry) => entry.id === 'p5')).toBe(true);
    expect(result.state.bag).toHaveLength(state.bag.length);
    expect(drawnRarity(state, result)).toBeNull();
  });

  it('still chimes for a stone really drawn from the bag', () => {
    const base = run();
    const state = { ...base, bag: base.bag.map((entry) => ({ ...entry, rarity: 'rare' as const })) };
    const result = placeStone(state, 0, 0);
    expect(result.ok).toBe(true);
    expect(drawnRarity(state, result)).toBe('rare');
  });
});

describe('the work heard after a purchase (K114)', () => {
  const shop = {
    stones: [{ type: 'magnetic', sold: true }],
    stock: [],
    relics: [],
    engravings: [{ id: 'gilded', sold: true }],
    mastery: [{ id: 'cross', sold: true, type: 'mastery' }, { id: 'cross', sold: true, type: 'breakthrough' }],
    services: [{ id: 'cull', sold: false }, { id: 'carve', sold: true }, { id: 'dye', sold: true }, { id: 'replicate', sold: true }, { id: 'polish', sold: true }],
  } as unknown as Shop;

  it('cuts an inscription into its stone with the punch and burin', () => {
    expect(purchaseWork('stone', shop, 0)).toBe('inscribe');
  });

  it('leaves an engraving to the burin heard as it is cut, so it is not cut twice', () => {
    expect(purchaseWork('engraving', shop, 0)).toBeNull();
  });

  it('keeps every other answer as it was', () => {
    expect(purchaseWork('mastery', shop, 0)).toBe('study');
    expect(purchaseWork('mastery', shop, 1)).toBeNull();
    expect([1, 2, 3, 4].map((offer) => purchaseWork('service', shop, offer))).toEqual(['carve', 'dye', 'replicate', 'polish']);
    expect(purchaseWork('service', shop, 0)).toBeNull();
    for (const kind of ['stock', 'relic', 'bonus'] as const) expect(purchaseWork(kind, shop, 0), kind).toBeNull();
  });
});
