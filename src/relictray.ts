/**
 * The thirty relics that do something on request, or keep a count, as the table shows them: the marks
 * on their medallions and the tray of relic keys beneath the board.
 *
 * Nothing here decides a rule. Every key is offered from the engine's own reading (`retortTargets`,
 * `keyTargets`, `previewInvert`…), and every figure is the engine's preview, read without changing
 * anything or drawing on the Attempt's stream.
 */
import { canHostEngraving } from './game/board';
import { INTRINSIC_DEFS, WONDERS, intrinsicOf, natureName } from './game/intrinsic';
import { FLIGHT_LIMIT, LAMP_COUNT, RUNNING_CAP } from './game/relics';
import { AFFLICTION_DEFS } from './game/challenge';
import { OMEN_DEFS } from './game/omens';
import { copies, pairedEngraving, ENGRAVING_DEFS, RELIC_DEFS, STONE_DEFS, enhancementsOf } from './game/defs';
import {
  virtueTargets, virtueStones, picoUses, type VirtuePick, type VirtueKey,
  chalkTargets, pocketsReady, pocketOffer, discardPockets, sundialCountdown,
  burinLines, copySources, reverseStones, reversalSteps, springTargets, chalcedonyTargets,
  actionPrice,
  activeRelics,
  allStones,
  altarTargets,
  axleStone,
  exchangeTargets,
  keyTargets,
  livingStands,
  moveTargets,
  openPages,
  overflow,
  playGeometry,
  previewAltar,
  previewInvert,
  previewPull,
  previewTransmute,
  processionSteps,
  previewWheel,
  wheelTurns,
  type WheelTurn,
  pullTargets,
  relicReady,
  ringTurned,
  relicUsesLeft,
  retortTargets,
  suppressionOfState,
  targetReached,
} from './game/game';
import { formatPoints } from './game/points';
import { roman } from './art/notebook';
import { NAIL_GAIN } from './game/scoring';
import type { Color, EngravingId, GameState, KeyTarget, OrdinaryColor, RelicId, Stone } from './game/types';
import type { RelicMark } from './discardview';
import { paysPoints } from './reckoning';
import { RING_NAMES } from './ringview';

const ORDINARY: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

export type VirtueMode = VirtuePick & { kind: 'virtue'; page: number };
export const virtueKeys: readonly VirtueKey[] = ['last-tessera', 'trestle', 'picos-chameleon', 'camera-obscura', 'still-point'];

/** What the board is waiting for after a relic key was pressed. */
export type RelicMode =
  | VirtueMode
  | { kind: 'chalk' }
  | { kind: 'needle'; page: number }
  | { kind: 'pockets'; slots: number[]; picks: number[] }
  | { kind: 'copy' }
  | { kind: 'swap-source' }
  | { kind: 'reverse'; from: number }
  | { kind: 'retort' }
  | { kind: 'key' }
  | { kind: 'lodestone' }
  | { kind: 'procession'; lead: number | null }
  | { kind: 'altar' }
  | { kind: 'wheel'; turn: WheelTurn }
  | { kind: 'invert' }
  | { kind: 'book'; order: number[] };

/**
 * What a key in the tray answers to: a relic, an inscription whose offer stands, Magnetic's pull, a ring
 * of The Firmament for a wild stone to turn, or a placement on The Scribe's strip.
 */
export type TraySource = RelicId | 'magnetic' | 'cut' | 'ring' | 'scribe';

/** One key in the relic tray. */
export interface TrayKey {
  relic: TraySource;
  /** What the key asks the controller to do. */
  arg: string;
  label: string;
  /** A small figure beside the label: a price, a projected score. */
  note?: string;
  /** The key's mode is the one in force. */
  on?: boolean;
  disabled?: boolean;
  title?: string;
}

/** The tray beneath the board while a Measure is played. */
export interface RelicTray {
  keys: TrayKey[];
  /** What the board waits for, in a line: "Choose a stone to take back into your hand." */
  prompt: string | null;
  /** Choices for the mode or offer in force: the Black Key's marks, the Altar's lines, an offer's stones. */
  choices: TrayKey[];
  /** The Cipher Manuscript's pages, top of the bag first, and the order chosen so far. */
  pages: Stone[];
  order: number[];
  /** The pages may be put in a new order now. */
  arranging: boolean;
}

function ringName(state: GameState, index: number) {
  const count = playGeometry(state).rings.length;
  if (count === 3) return RING_NAMES[index];
  if (index === 0) return 'outer';
  if (index === count - 1) return 'inner';
  return index === 1 ? 'second' : 'third';
}

/** The new relics' marks: a count, a price, ready or spent. Folded into the rack's marks. */
export function thirtyMarks(state: GameState | null): Partial<Record<RelicId, RelicMark>> {
  const marks: Partial<Record<RelicId, RelicMark>> = {};
  if (!state || state.phase !== 'playing') return marks;
  const memory = state.memory;
  const relics = activeRelics(state);
  const has = (id: RelicId) => relics.includes(id);
  if (has('picos-chameleon')) {
    const n = picoUses(state);
    marks['picos-chameleon'] = { figure: String(n), note: n + (n === 1 ? ' free Chimera placement left.' : ' free Chimera placements left.') + ' Each needs a different Chimera.' };
  }
  if (has('carpenters-square')) {
    const rings = memory.squareFree ?? [];
    marks['carpenters-square'] = { figure: String(rings.length), note: rings.length
      ? 'Free placement · ' + rings.map(r => ringName(state,r)).join(', ') : 'Complete a side to earn a free placement.' };
  }
  if (has('brass-hinge')) {
    const left = Math.max(0, 2 - (memory.junctions?.length ?? 0));
    marks['brass-hinge'] = left && suppressionOfState(state).relicsOnce
      ? { figure: '1', note: 'The Omen lets it trigger on one action this Measure, for Linked Mills through a new shared point.' }
      : { figure: String(left), note: left ? `${left} of 2 actions left this Measure, for Linked Mills through a new shared point.` : 'Both actions gained this Measure.' };
  }
  if (has('millwrights-axle') && memory.junctions?.length) {
    const stone = axleStone(state);
    marks['millwrights-axle'] = stone
      ? { figure: '+' + 3 * stone.baseValue, note: 'Axle at point ' + roman(memory.axle!.pos + 1) + '. Connected mills and replays gain this bonus.' }
      : { figure: '–', note: 'The axle has left its point for this Measure.' };
  }
  if (has('weavers-shuttle')) {
    const rules = suppressionOfState(state);
    marks['weavers-shuttle'] = rules.fixed ? { state: 'spent', note: 'The Omen prevents movement this Measure.' }
      : rules.retriggers || rules.once ? { state: 'spent', note: `The Omen stops the replay. Each Exchange still gains +${60 * copies(relics, 'weavers-shuttle')}.` }
      : memory.lastExchange ? { state: 'ready', note: 'Another Exchange now replays the new mill.' } : { note: 'Score an Exchange to begin.' };
  }
  for (const id of ['last-tessera','trestle','camera-obscura','still-point','ariadnes-spool','promissory-note'] as const) if (has(id) && !relicReady(state, id)) {
    marks[id] = { state: 'spent', note: 'Used this Measure.' };
  }
  if (has('the-winged-sandals')) {
    const owned = allStones(state).length;
    if (owned > FLIGHT_LIMIT) {
      marks['the-winged-sandals'] = { figure: String(owned), note: `You own ${owned} stones. With ${FLIGHT_LIMIT} or fewer, they can fly.` };
    } else if (suppressionOfState(state).fixed) {
      marks['the-winged-sandals'] = { note: 'The Omen prevents movement this Measure.' };
    } else {
      const factor = 2n ** BigInt(copies(relics, 'the-winged-sandals'));
      marks['the-winged-sandals'] = { state: 'ready', note: `Flight ready. Each direct mill formed by flying scores ×${factor}.` };
    }
  }
  const once = (id: RelicId, ready: string, spent = 'Used this Measure.') => {
    if (!has(id)) return;
    const left = relicUsesLeft(state, id);
    marks[id] = left ? { state: 'ready', note: left > 1 ? `${left} uses left. ${ready}` : ready } : { state: 'spent', note: spent };
  };
  if (has('the-ninth-lamp')) {
    const lit = (state.lampMills ?? 0) % LAMP_COUNT;
    marks['the-ninth-lamp'] = lit === LAMP_COUNT - 1
      ? { state: 'ready', figure: `${lit}/9`, note: `The next direct mill is the ninth, and scores ×${LAMP_COUNT}.` }
      : { figure: `${lit}/9`, note: `${lit} of nine mills counted. The ninth scores ×${LAMP_COUNT}.` };
  }
  if (has('the-running-mill')) {
    const factor = BigInt(Math.min(RUNNING_CAP, 2 + (memory.running ?? 0))) ** BigInt(copies(relics, 'the-running-mill'));
    marks['the-running-mill'] = { figure: `×${factor}`, note: `Break one mill to form another on your next action, and the new one scores ×${factor}.` };
  }
  once('the-tallow-candle', 'Ready: your next placement on an Auspice that scores nothing gives its action back.');
  if (has('the-ashen-coin')) {
    marks['the-ashen-coin'] = memory.used?.includes('the-ashen-coin')
      ? { state: 'spent', note: 'Used this Measure.' }
      : { state: 'ready', note: `Ready: the next mill through an afflicted point or groove scores ×${2n ** BigInt(copies(relics, 'the-ashen-coin'))}.` };
  }
  once('the-reversal', 'Swap two movable stones for free.');
  once('the-doppelganger', memory.copyFrom == null ? 'Choose a model for your next placement.'
    : `Your next placement copies the stone at point ${roman(memory.copyFrom + 1)}.`);
  if (has('the-wake')) {
    const left = relicUsesLeft(state, 'the-wake');
    marks['the-wake'] = left ? { figure: String(left), note: `${left} free ${left === 1 ? 'pull' : 'pulls'} left this Measure.` }
      : { state: 'spent', note: 'No free pulls left this Measure.' };
  }
  once('chalk', 'Draw a wild stone on an empty point.');
  once('needle', 'Choose the next stone to draw.');
  once('three-pockets', 'Discard one of each ordinary color together.');
  if (has('equilibrium') && memory.equilibriumActive) {
    marks.equilibrium = { state: 'ready', figure: '×3', note: 'Equilibrium reached. Every score is tripled for the rest of this Measure.' };
  }
  if (has('sundial') && memory.sundial) {
    const left = sundialCountdown(state);
    marks.sundial = left == null ? { state: 'spent', note: 'The Omen prevents the mill from scoring again.' }
      : { figure: String(left), note: '+' + formatPoints(String(BigInt(memory.sundial.exact) * BigInt(copies(relics, 'sundial')))) + ' in ' + left + (left === 1 ? ' action.' : ' actions.') };
  }
  once('the-circlet', 'Ready for the second side of a ring.');
  once('the-compass', 'Ready for the third side of a ring.');
  const freeIndex = state.hand.findIndex(stone => stone.id === memory.compassStone);
  if (freeIndex >= 0) {
    marks['the-compass'] = { state: 'ready', note: `Stone ${freeIndex + 1} is free to place.` };
  }
  once('the-retort', 'Ready: take a stone back into your hand, for no action.');
  once('the-black-key', 'Ready: lift one Affliction, for no action.');
  once('the-lodestone', 'Ready: trade the selected stone in hand for a stone on the board, for one action.');
  once('revolving-door', 'Ready to turn one ring for 1 action.');
  once('the-procession', 'Ready: slide two stones together along their line, for one action.');
  once('the-sacrificial-altar', 'Ready · Give up a matching stone to replay a standing mill. No Restoration or practice.');
  once('the-inverted-world', 'Ready · Turn the board half a circle for no action. Standing mills score directly.');
  once('the-open-book', 'Ready: put the next three stones in the order you choose.', 'Rearranged this Measure. The next three stones are still shown.');
  if (has('the-self-cutting-burin')) {
    marks['the-self-cutting-burin'] = !relicReady(state, 'the-self-cutting-burin')
      ? { state: 'spent', note: 'Used this Measure.' }
      : memory.burin ? { state: 'ready', note: 'Offered now: copy an engraving within the mill you just formed.' } : { state: 'ready', note: 'Ready: form a mill through an engraved point.' };
  }
  if (has('the-unfinished-work')) {
    const waiting = memory.unfinished ?? [];
    marks['the-unfinished-work'] = !relicReady(state, 'the-unfinished-work')
      ? { state: 'spent', note: 'Paid this Measure.' }
      : waiting.length ? { figure: '…', note: 'A mill stands broken: form a different mill with your next action to gain 2 actions.' } : { state: 'ready', note: 'Ready: break a standing mill without scoring.' };
  }
  if (has('the-cartographer')) {
    const total = 2 * copies(relics, 'the-cartographer');
    const left = Math.max(0, total - (memory.charted ?? 0));
    marks['the-cartographer'] = left ? { figure: String(left), note: `${left} of ${total} actions left this Measure, for mills whose two end points have not yet scored.` } : { state: 'spent', note: total === 2 ? 'Both actions gained this Measure.' : 'All actions gained this Measure.' };
  }
  if (has('the-silver-purse')) {
    const price = actionPrice(state);
    marks['the-silver-purse'] = price != null ? { figure: `$${price}`, note: `The next action costs $${price}.` } : { state: 'spent', note: copies(relics, 'the-silver-purse') > 1 ? 'All actions bought this Measure.' : 'Two actions bought this Measure.' };
  }
  if (has('the-copper-nail')) {
    const gain = NAIL_GAIN * copies(relics, 'the-copper-nail');
    const count = memory.nailed?.length ?? 0;
    marks['the-copper-nail'] = { ...(count ? { figure: `+${count * gain}` } : {}), note: count ? `${count} ${count === 1 ? 'stone' : 'stones'} nailed this Measure: +${gain} base value each, for good.` : 'No stone nailed yet this Measure.' };
  }
  if (has('the-worn-sandal')) {
    const carried = Object.values(memory.sandal ?? {}).filter((amount) => amount > 0);
    const total = carried.reduce((sum, amount) => sum + amount, 0) * copies(relics, 'the-worn-sandal');
    marks['the-worn-sandal'] = { ...(total ? { figure: `+${total}` } : {}), note: total ? `${carried.length} ${carried.length === 1 ? 'stone carries' : 'stones carry'} +${total} toward their next mill or replay.` : 'No stone has slid quietly yet this Measure.' };
  }
  if (has('the-broken-circle')) {
    const paid = memory.dismantled?.length ?? 0;
    marks['the-broken-circle'] = { ...(paid ? { figure: String(paid) } : {}), note: paid ? `${paid} ${paid === 1 ? 'mill' : 'mills'} broken and paid this Measure.` : 'No mill broken by a slide yet this Measure.' };
  }
  if (has('the-overflowing-chalice')) {
    const pay = overflow(state) * copies(relics, 'the-overflowing-chalice');
    marks['the-overflowing-chalice'] = { ...(pay ? { figure: `$${pay}` } : {}), note: pay ? `$${pay} if the Measure ended now.` : 'Score 25% above the target to earn the first $1.' };
  }
  if (has('the-chromatic-testament')) {
    const run = memory.testament ?? [];
    marks['the-chromatic-testament'] = {
      pips: ORDINARY.map((color) => ({ color, done: run.includes(color) })),
      note: run.length ? `Run: ${run.join(', ')}. Continue by scoring in a new color. Direct mills on the third color score ×${3n ** BigInt(copies(relics, 'the-chromatic-testament'))}.` : 'No run yet: score in three different colors in a row.',
    };
  }
  if (has('the-philosophers-stone')) {
    marks['the-philosophers-stone'] = {
      note: 'A diamond on a broken line shows the last color it scored this Measure.',
    };
  }
  if (has('the-palimpsest')) {
    const record = state.lineColors ?? [];
    const twice = record.filter((colors) => (colors?.length ?? 0) === 2).length;
    const thrice = record.filter((colors) => (colors?.length ?? 0) >= 3).length;
    const count = BigInt(copies(relics, 'the-palimpsest'));
    const two = '×' + 2n ** count;
    const three = '×' + 4n ** count;
    marks['the-palimpsest'] = {
      ...(twice || thrice ? { figure: thrice ? three : two } : {}),
      note: twice || thrice ? `${twice} ${twice === 1 ? 'line scores' : 'lines score'} ${two}, ${thrice} ${three}. The notches beside each line show its colors.` : 'No line remembers two colors yet.',
    };
  }
  if (has('the-second-sun')) {
    const again = (state.auspices ?? []).filter((auspice) => auspice.spent && !auspice.again).length;
    // None waiting for a second act is not the same as none having acted: those that did may have acted twice.
    const twice = (state.auspices ?? []).filter((auspice) => auspice.spent && auspice.again).length;
    marks['the-second-sun'] = {
      ...(again ? { figure: String(again) } : {}),
      note: again ? `${again} used ${again === 1 ? 'Auspice' : 'Auspices'} may act once more, through a different line.`
        : twice ? `${twice === 1 ? 'The Auspice that acted has' : `The ${twice} Auspices that acted have`} acted twice this Measure.`
        : 'No Auspice has acted yet this Measure.',
    };
  }
  if (has('the-great-transmutation')) {
    const turned = memory.transmuted?.length ?? 0;
    marks['the-great-transmutation'] = { ...(turned ? { figure: String(turned) } : {}), note: turned ? `${turned} ${turned === 1 ? 'stone turned' : 'stones turned'} this Measure; each has its own color back when the Measure ends.` : 'Form an ordinary mill to turn a stone beside it.' };
  }
  if (has('the-unclosed-door') && targetReached(state)) {
    marks['the-unclosed-door'] = { state: 'ready', note: 'The target is reached and the Measure is complete. Play on, or end it when you choose.' };
  }
  return marks;
}

function keyLabel(target: KeyTarget): string {
  const name = AFFLICTION_DEFS[target.affliction]?.name ?? target.affliction;
  if (target.edge) return `${name} · ${roman(target.edge[0] + 1)}–${roman(target.edge[1] + 1)}`;
  return `${name} · ${roman((target.pos ?? 0) + 1)}`;
}

/** An index into a list as the controller reads it back. */
export function keyArg(target: KeyTarget): string {
  return target.edge ? `edge:${target.affliction}:${target.edge[0]}:${target.edge[1]}` : `point:${target.affliction}:${target.pos}`;
}

/** The target a Black Key choice names, read back from its argument. */
export function keyFromArg(arg: string): KeyTarget | null {
  const [shape, affliction, a, b] = arg.split(':');
  if (shape === 'point') return { affliction: affliction as KeyTarget['affliction'], pos: Number(a) };
  if (shape === 'edge') return { affliction: affliction as KeyTarget['affliction'], edge: [Number(a), Number(b)] };
  return null;
}

function choiceName(stone: Stone): string {
  return [stone.color, natureName(stone), ...enhancementsOf(stone).map(id => STONE_DEFS[id].name)].join(' · ');
}

function stoneWord(stone: Stone | null | undefined): string {
  return stone ? stone.color : 'stone';
}

// Ordinary and Deeper Measures use the same picker. Arguments are indices
// into the options on this page, never arbitrary stone ids from markup.
export function virtueMenu(state: GameState, mode: VirtueMode) {
  const { relic, page } = mode;
  const stones = virtueStones(state, relic);
  const selected = stones.find(s => s.id === mode.stoneId);
  const options: { label: string; note?: string; title?: string; next: VirtueMode }[] = [];
  const pico = relic === 'picos-chameleon';
  let prompt = RELIC_DEFS[relic].name + ' · ';
  if (!selected) {
    prompt += pico ? 'Choose a Chimera' : relic === 'still-point' ? 'Choose an Eternal' : relic === 'trestle' || relic === 'camera-obscura' ? 'Choose from your bag' : 'Choose from your hand';
    for (const stone of stones) {
      const next = { ...mode, stoneId: stone.id, page: 0 };
      if (!pico && !virtueTargets(state, next).length) continue;
      const zone = pico || relic === 'still-point' ? (state.hand.includes(stone) ? 'Hand · ' : 'Bag · ') : '';
      options.push({ label: choiceName(stone), note: zone + stone.baseValue, next });
    }
    if (!options.length) prompt = relic === 'last-tessera' ? 'Leave one gap in a ring to change the last stone’s color.'
      : relic === 'camera-obscura' ? 'No matching stone can be placed opposite a mill yet.'
      : relic === 'still-point' ? 'No standing mill has a movable stone yet.'
      : 'No stone in your bag can complete a Bridge yet.';
  } else if (pico && !mode.color) {
    prompt += 'Choose a color';
    for (const color of ORDINARY) {
      if (virtueTargets(state, { ...mode, color, nature: 'gold' }).length) {
        options.push({ label: color[0].toUpperCase() + color.slice(1), next: { ...mode, color, page: 0 } });
      }
    }
    if (!options.length) prompt = 'There is no legal placement for this Chimera.';
  } else if (pico && !mode.nature) {
    prompt += 'Choose a nature';
    for (const nature of WONDERS) options.push({ label: INTRINSIC_DEFS[nature].name, title: INTRINSIC_DEFS[nature].ability,
      next: { ...mode, nature, page: 0 } });
  } else {
    prompt = (mode.nature ? mode.color + ' ' + INTRINSIC_DEFS[mode.nature].name : choiceName(selected)) + ' · Choose a lit point';
  }
  const pages = Math.ceil(options.length / 4);
  if (pages > 1) prompt += ' · ' + (page + 1) + '/' + pages;
  return { prompt, options: options.slice(page * 4, page * 4 + 4), pages };
}

export function virtueChoice(state: GameState, relic: VirtueKey, arg: string, mode: RelicMode | null): VirtueMode | null {
  if (arg === 'mode') return mode?.kind === 'virtue' ? null : { kind: 'virtue', relic, page: 0 };
  if (mode?.kind !== 'virtue' || mode.relic !== relic) return null;
  const menu = virtueMenu(state, mode);
  if (arg === 'prev' || arg === 'next') return { ...mode, page: Math.max(0, Math.min(menu.pages - 1, mode.page + (arg === 'prev' ? -1 : 1))) };
  return menu.options[Number(arg)]?.next ?? null;
}

/**
 * The relic tray for the Measure in play, or null when no held relic offers anything. `selected` is the
 * stone chosen in hand, for the Lodestone and the Altar.
 */
export function relicTray(state: GameState | null, mode: RelicMode | null, selected: number | null): RelicTray | null {
  if (!state || state.phase !== 'playing') return null;
  const relics = activeRelics(state);
  const has = (id: RelicId) => relics.includes(id);
  const keys: TrayKey[] = [];
  const choices: TrayKey[] = [];
  let prompt: string | null = null;
  const name = (id: RelicId) => RELIC_DEFS[id].name.replace(/^The /, '');

  if (mode?.kind === 'virtue') {
    const { relic, page } = mode;
    const menu = virtueMenu(state, mode);
    if (page) keys.push({ relic, arg: 'prev', label: 'Previous' });
    if (page + 1 < menu.pages) keys.push({ relic, arg: 'next', label: 'Next' });
    keys.push({ relic, arg: 'mode', label: 'Cancel', on: true });
    menu.options.forEach(({ label, note, title }, i) => choices.push({ relic, label, note, title, arg: String(i) }));
    return { keys, choices, prompt: menu.prompt, pages: [], order: [], arranging: false };
  }
  for (const relic of virtueKeys) if (has(relic) && virtueStones(state, relic).length) {
    if (relic !== 'picos-chameleon' && !virtueStones(state, relic).some(stone => virtueTargets(state, { relic, stoneId: stone.id }).length)) continue;
    keys.push({ relic, arg: 'mode', label: name(relic), note: ['picos-chameleon','camera-obscura','still-point'].includes(relic) ? 'Free' : undefined,
      title: RELIC_DEFS[relic].effect });
  }
  // Only a wild stone has a choice of ring. Each ring always turns its own way.
  const held = selected == null ? undefined : state.hand[selected];
  const free = { ...state, turnRing: undefined };
  if (held && ringTurned(free, held, 0) !== ringTurned(free, held, 8)) {
    choices.push({ relic: 'ring', arg: 'own', label: 'The ring it is set on', on: state.turnRing == null },
      ...RING_NAMES.map((ring, i) => ({ relic: 'ring' as const, arg: String(i), label: `The ${ring} ring`, on: state.turnRing === i })));
    prompt = 'This wild stone can turn any ring. Choose one.';
  }

  const sources = copySources(state);
  const swaps = reversalSteps(state);
  const selectedCopy = state.memory.copyFrom;
  if (sources.length) keys.push({
    relic: 'cut', arg: 'copy', label: relicReady(state, 'the-doppelganger') ? name('the-doppelganger') : 'Doppelgänger', on: mode?.kind === 'copy',
    note: selectedCopy != null ? 'Point ' + roman(selectedCopy + 1) : 'Choose',
    title: relicReady(state, 'the-doppelganger') ? RELIC_DEFS['the-doppelganger'].effect : ENGRAVING_DEFS.doppelganger.effect,
  });
  const swapSources = [...new Set(swaps.map(step => step.from))];
  if (swapSources.length && relicReady(state, 'the-reversal')) {
    keys.push({ relic: 'cut', arg: 'swap-source', label: name('the-reversal'), note: 'Free',
      on: mode?.kind === 'swap-source' || mode?.kind === 'reverse', title: RELIC_DEFS['the-reversal'].effect });
  } else for (const from of swapSources) {
    keys.push({ relic: 'cut', arg: 'reverse:' + from, label: 'Reversal · ' + roman(from + 1), note: 'Free',
      on: mode?.kind === 'reverse' && mode.from === from, title: ENGRAVING_DEFS.reversal.effect });
  }
  for (const pos of chalcedonyTargets(state)) {
    choices.push({ relic: 'cut', arg: 'chalcedony:' + pos, label: 'Chalcedony · return ' + stoneWord(state.board[pos]) + ' at ' + roman(pos + 1),
      note: 'Free', title: STONE_DEFS.chalcedony.ability });
    prompt = 'Chalcedony · return a scoring stone to hand or play on.';
  }
  for (const pos of springTargets(state)) {
    choices.push({ relic: 'cut', arg: 'spring:' + pos, label: 'Return ' + stoneWord(state.board[pos]) + ' at ' + roman(pos + 1),
      note: 'Free', title: ENGRAVING_DEFS.spring.effect });
    prompt = 'The Spring · return one stone or play on. It cannot go straight back.';
  }

  const price = actionPrice(state);
  if (price != null) {
    keys.push({ relic: 'the-silver-purse', arg: 'buy', label: 'Buy an action', note: `$${price}`, disabled: state.money < price || state.actions <= 0, title: state.money < price ? `Your purse has $${state.money}.` : `The Silver Purse: one more action this Measure for $${price}.` });
  }
  if (relicReady(state, 'the-retort') && retortTargets(state).length) {
    keys.push({ relic: 'the-retort', arg: 'mode', label: name('the-retort'), on: mode?.kind === 'retort', title: 'Take a stone on the board back into your hand, for no action.' });
  }
  const marks = keyTargets(state);
  if (marks.length) keys.push({ relic: 'the-black-key', arg: 'mode', label: mode?.kind === 'key' ? 'Cancel' : name('the-black-key'), on: mode?.kind === 'key', title: 'Lift one Affliction from a point or a groove, for no action.' });
  if (relicReady(state, 'the-lodestone') && state.actions > 0) {
    const open = selected != null && exchangeTargets(state, selected).length > 0;
    keys.push({ relic: 'the-lodestone', arg: 'mode', label: name('the-lodestone'), on: mode?.kind === 'lodestone', disabled: !open, title: open ? 'Trade the selected stone for a stone on the board, for one action.' : 'Select a stone in your hand first.' });
  }
  if (wheelTurns(state).length) {
    keys.push({ relic: 'revolving-door', arg: 'mode', label: name('revolving-door'), on: mode?.kind === 'wheel', title: 'Preview a ring turning one point for 1 action.' });
  }
  if (relicReady(state, 'the-procession') && processionSteps(state).length) {
    keys.push({ relic: 'the-procession', arg: 'mode', label: name('the-procession'), on: mode?.kind === 'procession', title: 'Slide two stones side by side one point along their line, for one action.' });
  }
  if (relicReady(state, 'the-sacrificial-altar') && state.actions > 0) {
    const lines = selected != null ? altarTargets(state, selected) : [];
    // The Broken Serpent and The Unchanging: a mill that has scored this Measure is not offered.
    const wanted = suppressionOfState(state).once ? 'a standing mill that has not scored this Measure' : 'a standing mill';
    keys.push({ relic: 'the-sacrificial-altar', arg: 'mode', label: name('the-sacrificial-altar'), on: mode?.kind === 'altar', disabled: !lines.length, title: lines.length ? 'Give up the selected stone to replay a standing mill of its color.' : `Select a stone in hand that matches ${wanted}.` });
  }
  // A Phantom's ghost does not turn: a board that holds only ghosts has nothing to show turned.
  if (relicReady(state, 'the-inverted-world') && state.board.some((stone) => stone && !stone.spectral) && state.actions > 0) {
    keys.push({ relic: 'the-inverted-world', arg: 'mode', label: 'Invert', on: mode?.kind === 'invert', title: 'See the board turned half a circle, and what it would score.' });
  }
  if (chalkTargets(state).length) keys.push({ relic: 'chalk', arg: 'mode', label: 'Chalk', on: mode?.kind === 'chalk', title: RELIC_DEFS.chalk.effect });
  if (state.bag.length && relicReady(state, 'needle')) keys.push({ relic: 'needle', arg: 'mode', label: 'Compass Needle', on: mode?.kind === 'needle', title: RELIC_DEFS.needle.effect });
  if (relicReady(state, 'three-pockets')) keys.push({ relic: 'three-pockets', arg: 'mode', label: 'Three Pockets', on: mode?.kind === 'pockets', disabled: !pocketsReady(state),
    title: pocketsReady(state) ? RELIC_DEFS['three-pockets'].effect : 'Needs all three colors in hand and three stones in the bag.' });
  const pages = openPages(state);
  const arranging = mode?.kind === 'book';
  if (pages.length > 1 && relicReady(state, 'the-open-book')) {
    keys.push({ relic: 'the-open-book', arg: 'mode', label: arranging ? 'Cancel' : name('the-open-book'), on: arranging, title: 'Put the next stones of the bag in the order you choose. Once a Measure.' });
  }

  switch (mode?.kind) {
    case 'chalk': prompt = 'Chalk · Choose an empty point for a temporary wild stone.'; break;
    case 'needle': {
      const bag = [...state.bag].sort((a, b) => a.color.localeCompare(b.color) || b.baseValue - a.baseValue || a.id.localeCompare(b.id));
      const start = mode.page * 4;
      prompt = 'Compass Needle · Choose your next draw · ' + (mode.page + 1) + ' of ' + Math.ceil(bag.length / 4);
      if (start) keys.push({ relic: 'needle', arg: 'prev', label: 'Previous' });
      for (const stone of bag.slice(start, start + 4)) {
        choices.push({ relic: 'needle', arg: 'draw:' + stone.id, label: choiceName(stone), note: String(stone.baseValue) });
      }
      if (start + 4 < bag.length) keys.push({ relic: 'needle', arg: 'next', label: 'Next' });
      break;
    }
    case 'pockets': {
      const { slots, picks } = mode;
      const offer = slots.length === 3 ? pocketOffer(state, picks) : [];
      if (slots.length < 3) {
        prompt = 'Three Pockets · Choose one of each color · Prismatic fills one · ' + slots.length + ' of 3';
        state.hand.forEach((stone, i) => {
          const chosen = slots.includes(i);
          const nature = intrinsicOf(stone);
          const label = (chosen ? '✓ ' : '') + (i + 1) + ' · ' + stone.color;
          choices.push({ relic: 'three-pockets', arg: 'slot:' + i, on: chosen, title: choiceName(stone),
            label: nature === 'stone' ? label : label + ' ' + INTRINSIC_DEFS[nature].name, note: String(stone.baseValue) });
        });
      } else if (offer.length) {
        prompt = 'The Curator · Choose replacement ' + (picks.length + 1) + ' of 3';
        offer.forEach((stone, i) => choices.push({ relic: 'three-pockets', arg: 'pick:' + i, label: choiceName(stone), note: String(stone.baseValue) }));
      } else {
        const preview = discardPockets(state, slots, picks);
        // The snapshot includes whole-action refunds before a possible Last Rites restart.
        const change = (preview.snapshot?.actions ?? state.actions) - state.actions;
        prompt = 'Three Pockets · ' + slots.map(i => (i+1) + ' ' + state.hand[i].color).join(' · ');
        choices.push({ relic: 'three-pockets', arg: 'confirm', label: 'Discard all three',
          note: (change > 0 ? '+' : '') + change + (Math.abs(change) === 1 ? ' action' : ' actions') });
      }
      if (slots.length === 3) choices.push({ relic: 'three-pockets', arg: 'reset', label: 'Start over' });
      break;
    }
    case 'copy':
      prompt = relicReady(state, 'the-doppelganger') ? 'Choose a stone for your next placement to copy.' : 'Choose a stone to copy on the next arrival at the Doppelgänger.';
      for (const pos of sources) {
        const stone = state.board[pos]!;
        choices.push({ relic: 'cut', arg: 'face:' + pos, label: 'Copy ' + stoneWord(stone) + ' at ' + roman(pos + 1),
          note: 'Base ' + stone.baseValue, on: pos === selectedCopy });
      }
      if (selectedCopy != null) choices.push({ relic: 'cut', arg: 'clear', label: 'Clear copy' });
      break;
    case 'swap-source':
      prompt = RELIC_DEFS['the-reversal'].name + ' · choose the first stone to swap.';
      for (const from of swapSources) {
        choices.push({ relic: 'cut', arg: 'reverse:' + from, label: stoneWord(state.board[from]) + ' at ' + roman(from + 1) });
      }
      break;
    case 'reverse':
      prompt = (relicReady(state, 'the-reversal') ? RELIC_DEFS['the-reversal'].name : ENGRAVING_DEFS.reversal.name) + ' · choose a stone to swap with point ' + roman(mode.from + 1) + ' for free.';
      for (const { from, to } of swaps) {
        if (from !== mode.from) continue;
        const score = reverseStones(state, from, to).score;
        choices.push({ relic: 'cut', arg: 'swap:' + from + ':' + to, label: 'Swap with ' + stoneWord(state.board[to]) + ' at ' + roman(to + 1),
          note: score && paysPoints(score) ? '+' + formatPoints(score.exact) : undefined,
          title: score?.forge?.map(g => 'Forge · point ' + roman(g.position + 1) + ' ' + (g.amount > 0 ? '+' : '') + g.amount).join(', ') });
      }
      break;
    case 'retort': prompt = 'The Retort: choose a stone to take back into your hand.'; break;
    case 'lodestone': prompt = 'The Lodestone: choose the stone on the board to trade places with.'; break;
    case 'procession': prompt = mode.lead == null ? 'The Procession: choose the stone that leads.' : 'The Procession: choose where it goes; the stone behind it follows.'; break;
    case 'book': prompt = `The Cipher Manuscript: choose the stone to draw ${['first', 'second', 'third'][mode.order.length] ?? 'next'}.`; break;
    case 'key':
      prompt = 'The Black Key: choose the Affliction to lift.';
      for (const target of marks) choices.push({ relic: 'the-black-key', arg: keyArg(target), label: keyLabel(target) });
      break;
    case 'altar': {
      prompt = 'The Sacrificial Altar · Choose a standing mill to replay.';
      const geometry = playGeometry(state);
      for (const id of selected != null ? altarTargets(state, selected) : []) {
        const score = previewAltar(state, selected as number, id);
        const points = geometry.mills[id].map((pos) => roman(pos + 1)).join('·');
        choices.push({ relic: 'the-sacrificial-altar', arg: String(id), label: `Mill ${points}`, note: score ? `+${formatPoints(score.exact)}` : undefined });
      }
      break;
    }
    case 'wheel': {
      const turns = wheelTurns(state);
      const names = playGeometry(state).rings.length === 4 ? ['Outer', 'Second', 'Third', 'Inner']
        : playGeometry(state).rings.length === 3 ? ['Outer', 'Middle', 'Inner'] : ['Outer', 'Inner'];
      const preview = previewWheel(state, mode.turn);
      prompt = "Llull’s Wheels · " + names[mode.turn.ring] + ' ring, ' +
        (mode.turn.direction === 1 ? 'clockwise' : 'counterclockwise') + ' · 1 action';
      const rings = [...new Set(turns.map(turn => turn.ring))];
      if (rings.length > 1) choices.push({ relic: 'revolving-door', arg: 'next', label: 'Next ring' });
      if (turns.some(t => t.ring === mode.turn.ring && t.direction !== mode.turn.direction)) {
        choices.push({ relic: 'revolving-door', arg: 'reverse', label: 'Reverse' });
      }
      choices.push({ relic: 'revolving-door', arg: 'go', label: 'Turn ring', disabled: !preview, note: preview ? '+' + formatPoints(preview.score.exact) : undefined });
      choices.push({ relic: 'revolving-door', arg: 'cancel', label: 'Cancel' });
      break;
    }
    case 'invert': {
      const preview = previewInvert(state);
      const reasons: Record<string, string> = {
        fixed: `${OMEN_DEFS['fixed-form'].name} leaves every stone where it stands.`,
        bound: 'A bound stone cannot leave its point.',
        closed: 'A stone would land on a closed point.',
        color: 'A stone would break a color rule where it lands.',
        spent: 'Used this Measure.',
        empty: 'There is no stone to turn.',
      };
      prompt = preview.reason ? `The Smaragdine Tablet: ${reasons[preview.reason]}` : 'The Smaragdine Tablet: the board as it would stand, and what it would score.';
      choices.push({ relic: 'the-inverted-world', arg: 'go', label: 'Turn the world', note: preview.score ? `+${formatPoints(preview.score.exact)}` : undefined, disabled: !preview.score });
      choices.push({ relic: 'the-inverted-world', arg: 'cancel', label: 'Leave it' });
      break;
    }
  }

  if (mode?.kind === 'pockets' || mode?.kind === 'needle' || mode?.kind === 'chalk') {
    const controls = keys.filter(key => key.arg === 'prev' || key.arg === 'next');
    for (const key of keys) if (key.on) controls.push({ ...key, label: 'Cancel', title: 'Cancel selection' });
    return { keys: controls, prompt, choices, pages: [], order: [], arranging: false };
  }
  // Offers the last step made: they stand until the next step.
  const offered = choices.length;
  // Copying leaves the source intact. Identical cuts reaching the same destination
  // therefore present one choice even when two mills share that destination.
  const copiesOffered = new Set<string>();
  for (const burin of burinLines(state)) {
    for (const from of burin.from) {
      // Paired engravings cannot be copied.
      for (const engraving of (state.engravings[from] ?? []).filter((id) => !pairedEngraving(id))) {
        for (const to of burin.to) {
          if (!canHostEngraving(state.boardId, to, engraving)) continue;
          const outcome = to + ':' + engraving;
          if (copiesOffered.has(outcome)) continue;
          copiesOffered.add(outcome);
          choices.push({ relic: 'the-self-cutting-burin', arg: `${from}:${to}:${engraving}`, label: `Copy ${ENGRAVING_DEFS[engraving].name} to point ${roman(to + 1)}`, title: `The Self-Cutting Burin: copy ${ENGRAVING_DEFS[engraving].name} from point ${roman(from + 1)} onto point ${roman(to + 1)}, for the rest of the Attempt.` });
        }
      }
    }
  }
  if (has('the-great-transmutation')) {
    (state.memory.transmute ?? []).forEach((offer, index) => {
      for (const pos of offer.targets) {
        const score = previewTransmute(state, index, pos);
        if (!score) continue;
        choices.push({
          relic: 'the-great-transmutation', arg: `${index}:${pos}`,
          label: `Turn the ${stoneWord(state.board[pos])} stone at ${roman(pos + 1)} ${offer.color}`,
          note: paysPoints(score) ? `+${formatPoints(score.exact)}` : undefined,
          title: `The Great Work: the stone at point ${roman(pos + 1)} is ${offer.color} until the Measure ends.`,
        });
      }
    });
  }
  const formedOffers = choices.length > offered;
  const magnet = state.memory.magnet;
  const pulls = magnet ? pullTargets(state) : [];
  if (magnet) {
    const magnetic = magnet.wake ? RELIC_DEFS['the-wake'].name : magnet.whirlpool ? ENGRAVING_DEFS.whirlpool.name : STONE_DEFS.magnetic.name;
    if ((magnet.whirlpool || magnet.wake) && pulls.length) {
      if (!prompt) prompt = `${magnetic} · Pull a stone into point ${roman(magnet.to + 1)} for free.`;
      choices.push({ relic: 'cut', arg: 'skip-pull', label: 'Skip pull' });
    }
    for (const from of pulls) {
      const score = previewPull(state, from);
      choices.push({
        relic: 'magnetic', arg: String(from),
        label: magnet.whirlpool ? `Pull ${stoneWord(state.board[from])} · ${roman(from + 1)}` : `Pull the ${stoneWord(state.board[from])} stone at ${roman(from + 1)}`,
        // A pull scores as a slide: a mill it forms, or one it breaks that The Broken Circle pays for.
        note: paysPoints(score) ? `+${formatPoints(score.exact)}` : undefined,
        title: `${magnetic}: pull the stone at point ${roman(from + 1)} into point ${roman(magnet.to + 1)}, for no action.`,
      });
    }
  }
  if (!prompt && pulls.length) {
    prompt = formedOffers
      ? 'These offers last until your next action.'
      : `${STONE_DEFS.magnetic.name}: you may pull a neighboring stone into point ${roman((magnet as NonNullable<typeof magnet>).to + 1)}, for no action, until your next action.`;
  }
  if (!prompt && formedOffers) prompt = 'The mill you just formed offers these until your next action.';

  const slides = state.memory.freeSlides ?? 0;
  if (slides && (!prompt || (state.actions <= 0 && !magnet?.whirlpool && !magnet?.wake))) {
    prompt = 'The Undertow · ' + slides + (slides === 1 ? ' free slide' : ' free slides') + ' to an empty point.';
  }
  const freeIndex = state.hand.findIndex(stone => stone.id === state.memory.compassStone);
  if (freeIndex >= 0 && !prompt) prompt = `The Compass · Stone ${freeIndex + 1} is free to place.`;
  const geometry = state.memory.squareFree?.length ? playGeometry(state) : null;
  const freeRings = geometry ? [...new Set(state.memory.squareFree)].filter(r =>
    state.board.some((s,i) => !s && geometry.points[i].ring === r)) : [];
  if (freeRings.length && !prompt) {
    const names = freeRings.map(r => ringName(state,r));
    prompt = 'The Carpenter’s Square · Free placement on the ' + names.join(' or ') + ' ring.';
  }
  // At zero actions, without Undertow, the only legal slides are unused Wormholes.
  const tunnel = state.actions === 0 && !slides && state.wormholes?.some(([a, b]) =>
    moveTargets(state, a).includes(b) || moveTargets(state, b).includes(a));
  if (tunnel && !prompt) prompt = 'Wormhole · Slide to the other end for free.';
  if (!keys.length && !choices.length && !pages.length && !slides && freeIndex < 0 && !freeRings.length && !tunnel) return null;
  return { keys, prompt, choices, pages, order: arranging ? mode.order : [], arranging };
}

/** The Workshop's relic keys: The Living Board's choice and The Wandering Sigil's move. */
export interface DenTray {
  living: { label: string; arg: string; on: boolean }[];
  /** The Scribe's strip: the last Measure's placements, and which are circled, numbered in the order they return. */
  strip: { label: string; arg: string; order: number | null; pos: number; color: Color }[];
  /**
   * The Wandering Sigil. Closed, it is one key; open, a small map of the board whose `points` may be
   * pressed (engraved points first, then the unengraved ones the chosen engraving may move to).
   */
  sigil: {
    open: boolean;
    from: number | null;
    prompt: string;
    options: { label: string; arg: string }[];
    points: { pos: number; arg: string; label: string }[];
    engraved: number[];
  } | null;
}

/**
 * What the Workshop offers for the held relics that act there. `sigilFrom` is the engraving chosen
 * to move; `sigilOpen` whether The Wandering Sigil's map is open.
 */
export function denTray(state: GameState | null, sigilFrom: { pos: number; id: EngravingId } | null, sigilOpen = false): DenTray | null {
  if (!state || state.phase !== 'shop' || !state.shop) return null;
  const living: DenTray['living'] = [];
  if (state.relics.includes('the-living-board') && state.living?.options.length) {
    // Each mill by the color it stood in when the Measure was kept: a wild stone of it may be any color.
    state.living.options.forEach((option, index) => {
      const points = option.positions.map((pos) => roman(pos + 1)).join('·');
      const color = option.color === 'trinity' ? RELIC_DEFS.trinity.name : option.color;
      const label = color ? `The ${color} mill ${points}` : `The mill ${points}`;
      living.push({ label: livingStands(state, index) ? label : `${label} · Cannot stand next Measure`, arg: String(index), on: state.living?.chosen === index });
    });
    living.push({ label: 'None', arg: 'none', on: state.living.chosen == null });
  }
  const strip: DenTray['strip'] = state.instrumentId !== 'scribe' ? [] : (state.strip?.marks ?? []).map(({ pos, color }, i) => {
    const at = state.strip!.chosen.indexOf(i);
    return { label: `${color === 'prismatic' ? 'Prismatic' : color[0].toUpperCase() + color.slice(1)}, point ${roman(pos + 1)}`, arg: String(i), order: at < 0 ? null : at + 1, pos, color };
  });
  let sigil: DenTray['sigil'] = null;
  if (copies(state.relics, 'the-wandering-sigil') > (state.shop.visit?.sigilUses ?? Number(!!state.shop.visit?.sigil))) {
    const bare = state.engravings.flatMap((list, pos) => (list.length ? [] : [pos]));
    const movable = state.engravings.map(list => [...new Set(list)].filter(id =>
      bare.some(to => canHostEngraving(state.boardId, to, id))));
    const engraved = movable.flatMap((list, pos) => list.length ? [pos] : []);
    const chosen = sigilFrom && movable[sigilFrom.pos]?.includes(sigilFrom.id) ? sigilFrom : null;
    if (engraved.length && bare.length) {
      if (!sigilOpen && !chosen) {
        sigil = { open: false, from: null, prompt: '', options: [{ label: 'Move an engraving', arg: 'open' }], points: [], engraved };
      } else if (!chosen) {
        sigil = {
          open: true,
          from: null,
          prompt: 'Choose the engraving to move.',
          options: [
            ...engraved.flatMap((pos) => movable[pos].map((id) => ({ label: `${ENGRAVING_DEFS[id].name} · ${roman(pos + 1)}`, arg: `from:${pos}:${id}` }))),
            { label: 'Close', arg: 'back' },
          ],
          points: engraved.map((pos) => {
            const id = movable[pos][0];
            return { pos, arg: `from:${pos}:${id}`, label: `${ENGRAVING_DEFS[id].name}, point ${roman(pos + 1)}` };
          }),
          engraved,
        };
      } else {
        sigil = {
          open: true,
          from: chosen.pos,
          prompt: `Move ${ENGRAVING_DEFS[chosen.id].name} from point ${roman(chosen.pos + 1)} to an unengraved point.`,
          options: [{ label: 'Back', arg: 'back' }],
          points: bare.filter(pos => canHostEngraving(state.boardId, pos, chosen.id)).map((pos) => ({ pos, arg: `to:${pos}`, label: `Point ${roman(pos + 1)}` })),
          engraved,
        };
      }
    }
  }
  if (!living.length && !sigil && !strip.length) return null;
  return { living, sigil, strip };
}
