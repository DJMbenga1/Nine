/**
 * The discard, as the table shows it: the forecast in the Discard key's tooltip, the Curator's tray,
 * the small marks of progress on the discard relics' medallions, and the strip of this Measure's
 * discards in the opened bag.
 *
 * Nothing here decides a rule. The slip is read from `previewDiscard`, which resolves the real
 * discard on a copy of the state, so what it says is what will happen. It never names the stone that
 * will be drawn: only The Curator shows the bag, and only its two stones, in its own tray.
 */
import { formatPoints, toBig } from './game/points';
import { ninthBellRule } from './game/relics';
import { merchantFactor, wireRetention } from './game/scoring';
import { stoneSvg } from './art';
import { copies, DISCARD_RELICS, DISCARD_VALUES, RELIC_DEFS, enhancementsOf, stoneTitle } from './game/defs';
import { activeRelics, peekReplacements, previewDiscard, relicReady } from './game/game';
import { INTRINSIC_DEFS, intrinsicOf } from './game/intrinsic';
import type { Color, DiscardRecord, GameState, OrdinaryColor, RelicId, Stone } from './game/types';

export function painterResult({ from, to }: NonNullable<DiscardRecord['dye']>): string {
  return from === to ? `The draw was already ${to}.` : `Drawn stone permanently dyed ${from} → ${to}.`;
}

const ORDINARY: readonly OrdinaryColor[] = ['red', 'blue', 'green'];

export type SlipTone = 'cost' | 'free' | 'action' | 'coin' | 'growth' | 'wild' | 'color' | 'pile' | 'ash';

export interface SlipLine {
  text: string;
  tone: SlipTone;
  relic?: RelicId;
}

/** What a discard of the selected stone would do, in the order it resolves. */
export interface DiscardSlip {
  slot: number;
  lines: SlipLine[];
}

/** The Curator's two stones, offered for the discard of the stone in `slot`. */
export interface CuratorOffer {
  slot: number;
  discarding: Stone;
  offer: Stone[];
}

/** A small stepped mark on a held relic's medallion: how far along it is this Measure. */
export interface RelicMark {
  /** Ordinary colors, each drawn in its own shape, filled once done. */
  pips?: { color: OrdinaryColor; done: boolean }[];
  /** A short figure: "+30", "+45%". */
  figure?: string;
  /** Coins paid out of a cap. */
  coins?: { paid: number; cap: number };
  /** Ready, or spent for this Measure (Last Rites: for the Attempt). */
  state?: 'ready' | 'spent';
  /** Why the mark reads as it does, for the medallion's tip. */
  note: string;
}

function names(colors: readonly string[]): string {
  if (colors.length <= 1) return colors.join('');
  return `${colors.slice(0, -1).join(', ')} and ${colors[colors.length - 1]}`;
}

function held(state: GameState, id: RelicId): boolean {
  return activeRelics(state).includes(id);
}

function history(state: GameState): DiscardRecord[] {
  return state.memory.discards ?? [];
}

function colorsOf(records: readonly DiscardRecord[]): OrdinaryColor[] {
  return ORDINARY.filter((color) => records.some((entry) => entry.color === color));
}

/**
 * The forecast for discarding the stone in `slot`, or null when it cannot be discarded. It is read
 * from the real resolution (top of the bag, or the Curator's first stone), so every line is exact,
 * but no line may depend on which stone would be drawn: each says only what is true of any stone.
 */
export function discardSlip(state: GameState | null, slot: number | null): DiscardSlip | null {
  if (!state || slot == null) return null;
  const result = previewDiscard(state, slot);
  const outcome = result?.discard;
  if (!result || !outcome) return null;
  const lines: SlipLine[] = [];
  const stone = state.hand[slot];
  const curated = peekReplacements(state).length === 2;

  if (outcome.cost === 0) lines.push({ text: `Costs no action: ${RELIC_DEFS['the-wastebasket'].name}`, tone: 'free', relic: 'the-wastebasket' });
  else lines.push({ text: 'Costs one action', tone: 'cost' });
  if (curated) lines.push({ text: `${RELIC_DEFS['the-curator'].name}: choose from the next two stones`, tone: 'pile', relic: 'the-curator' });

  if (result.score?.relics.includes('sundial')) {
    const source = result.score.relics.includes('equilibrium') ? 'Sundial ×3 (Equilibrium)' : 'Sundial';
    lines.push({ text: source + ' +' + result.score.exact, tone: 'growth', relic: 'sundial' });
  }

  // The discarded stone.
  for (const gain of outcome.money) lines.push({ text: `${gain.source}: +$${gain.amount}`, tone: 'coin', relic: gain.relic });
  if (held(state, 'the-pawnbroker') && !outcome.money.some(gain => gain.relic === 'the-pawnbroker') && (state.memory.pawned ?? 0) >= DISCARD_VALUES.pawnCap * copies(state.relics, 'the-pawnbroker')) {
    lines.push({ text: `${RELIC_DEFS['the-pawnbroker'].name} has paid $${DISCARD_VALUES.pawnCap * copies(state.relics, 'the-pawnbroker')} this Measure`, tone: 'ash', relic: 'the-pawnbroker' });
  }

  for (const gain of result.relicGrowth ?? []) {
    lines.push({ text: `${RELIC_DEFS[gain.relic].name} +${gain.amount} permanently per mill`, tone: 'growth', relic: gain.relic });
  }
  if (held(state, 'glass-house') && state.firstMillScored && !state.memory.shattered) {
    lines.push({ text: `Breaks ${RELIC_DEFS['glass-house'].name}`, tone: 'ash', relic: 'glass-house' });
  }
  if (held(state, 'painter') && !history(state).length) {
    const text = stone.color === 'prismatic'
      ? 'The Painter’s chance will be spent without dyeing the draw'
      : `The Painter permanently dyes the drawn stone ${stone.color} unless it is prismatic`;
    lines.push({ text, tone: stone.color === 'prismatic' ? 'ash' : 'color', relic: 'painter' });
  }
  const amber = result.score?.aftermath.amber.filter(gain => {
    if (!state.board.some(s => s?.spectral && s.id === gain.stoneId)) return true;
    if (result.state.board.some(s => s?.id === gain.stoneId)) {
      lines.push({ text: `Amber · Ghost gains ${gain.amount} base value until it fades`, tone: 'growth' });
    }
    return false;
  });
  if (amber?.length) {
    const stones = amber.length === 1 ? '1 stone gains' : `${amber.length} stones each gain`;
    const total = amber.reduce((sum, gain) => sum + gain.amount, 0);
    lines.push({ text: amber.every(gain => gain.amount === amber[0].amount)
      ? `Amber · ${stones} ${amber[0].amount} base value` : `Amber · ${amber.length} stones gain ${total} base value in total`, tone: 'growth' });
  }
  for (const gain of outcome.growth) if (gain.stoneId === outcome.stoneId) {
    lines.push({ text: `${gain.label}: the discarded stone +${gain.amount} base value`, tone: 'growth', relic: 'pressed-flower' });
  }
  if (outcome.pelican) {
    lines.push({ text: `The Pelican · Returns to your hand at ${outcome.pelican.after} base value`, tone: 'growth', relic: 'the-pelican' });
  }
  // The drawn stone, unnamed.
  for (const gain of outcome.growth) if (gain.stoneId !== outcome.stoneId) {
    lines.push({ text: `${gain.label}: the drawn stone +${gain.amount} base value`, tone: 'growth', relic: gain.label === RELIC_DEFS.foundling.name ? 'foundling' : 'the-inkwell' });
  }
  // Said whatever is drawn: a stone that is wild already would otherwise be told apart by a missing line.
  if (outcome.wild || held(state, 'the-limners-brush')) lines.push({ text: `${RELIC_DEFS['the-limners-brush'].name}: the drawn stone is wild until played`, tone: 'wild', relic: 'the-limners-brush' });

  for (const bonus of result.extraActions ?? []) {
    lines.push({ text: `${RELIC_DEFS[bonus.relic].name} +${bonus.count} action${bonus.count === 1 ? '' : 's'}`, tone: 'action', relic: bonus.relic });
  }
  // Colors and refunds.
  const before = colorsOf(history(state));
  if (outcome.refund > 0) {
    lines.push({ text: `${RELIC_DEFS['the-kaleidoscope'].name}: +${outcome.refund} actions`, tone: 'action', relic: 'the-kaleidoscope' });
  } else if (held(state, 'the-kaleidoscope') && !state.memory.kaleidoscope) {
    const missing = ORDINARY.filter((color) => !outcome.colors.includes(color));
    lines.push({ text: `${RELIC_DEFS['the-kaleidoscope'].name}: ${names(missing)} still to discard`, tone: 'color', relic: 'the-kaleidoscope' });
  }
  if (held(state, 'the-chromatic-funeral')) {
    const was = before.length * DISCARD_VALUES.funeral * copies(state.relics, 'the-chromatic-funeral');
    const now = outcome.colors.length * DISCARD_VALUES.funeral * copies(state.relics, 'the-chromatic-funeral');
    if (now > was) lines.push({ text: `${RELIC_DEFS['the-chromatic-funeral'].name}: +${was}% → +${now}% on later mills and replays`, tone: 'color', relic: 'the-chromatic-funeral' });
    else if (stone?.color === 'prismatic') lines.push({ text: `${RELIC_DEFS['the-chromatic-funeral'].name}: a prismatic stone mourns no color`, tone: 'ash', relic: 'the-chromatic-funeral' });
  }
  if (stone && held(state, 'the-censer')) {
    const count = copies(state.relics, 'the-censer');
    const bank = toBig(state.memory.censer) * BigInt(count);
    const next = toBig(result.state.memory.censer) * BigInt(count);
    lines.push({ text: `The Censer · +${bank} → +${next} on the next direct mill`, tone: 'pile', relic: 'the-censer' });
  }
  if (held(state, 'the-undertaker')) {
    const per = DISCARD_VALUES.undertaker * copies(state.relics, 'the-undertaker');
    // The pile as the discard leaves it, before the Measure ends and returns it to the bag; after the
    // Phoenix, if it rises, the pile it takes back no longer counts.
    const after = result.phoenix ? 0 : outcome.pile;
    lines.push({ text: `${RELIC_DEFS['the-undertaker'].name}: +${per * state.discard.length} → +${per * after} per mill or replay`, tone: 'pile', relic: 'the-undertaker' });
  }

  // The bag.
  if (result.phoenix) {
    const count = result.phoenix.returned.length;
    lines.push({ text: `${RELIC_DEFS['the-phoenix'].name}: the bag empties, ${count} ${count === 1 ? 'stone returns' : 'stones return'}, +${result.phoenix.amount} each`, tone: 'growth', relic: 'the-phoenix' });
  }
  // Only when the actions run out: whether the drawn stone could still be played is not foretold.
  if (result.snapshot?.actions === 0 && (result.outcome || result.replayed)) {
    lines.push({ text: 'Your last action: the Measure ends', tone: 'ash' });
  }
  return { slot, lines };
}

/** The Curator's offer for a discard of `slot`, or null when it has nothing to offer. */
export function curatorOffer(state: GameState | null, slot: number | null): CuratorOffer | null {
  if (!state || slot == null || !state.hand[slot]) return null;
  const offer = peekReplacements(state);
  if (offer.length !== 2) return null;
  return { slot, discarding: state.hand[slot], offer };
}

/** Progress marks for held relics. Silent relics carry none. */
export function relicMarks(state: GameState | null): Partial<Record<RelicId, RelicMark>> {
  const marks: Partial<Record<RelicId, RelicMark>> = {};
  if (!state || state.phase !== 'playing') return marks;
  const records = history(state);
  const colors = colorsOf(records);
  const memory = state.memory;
  for (const id of activeRelics(state)) {
    if (id === 'shopkeepers-ledger') {
      const n = state.ledger?.length ?? 0;
      const sum = (state.ledger ?? []).reduce((total, row) => total + toBig(row.exact), 0n);
      marks[id] = { figure: `${n}/9`, note: `${n} of 9 entries · ${formatPoints(String(sum))} points recorded.` };
    }
    if (id === 'honest-work') {
      const paid = Math.min(state.roundFormationCounts.simple, 3);
      marks[id] = { coins: { paid, cap: 3 }, note: `${paid} of 3 Simple Mills this Measure.` };
    }
    if (id === 'the-riverbed') {
      const n = memory.riverbed?.length ?? 0;
      marks[id] = { note: `${n} plain ${n === 1 ? 'Stone' : 'Stones'} polished this Measure.` };
    }
    if (id === 'the-journeyman') {
      const n = state.plainWork?.journey ?? 0;
      marks[id] = { figure: `${n}/3`, note: `${n} of 3 mills toward the next action.` };
    }
    if (id === 'the-masons-oath') {
      const n = Math.min(5, state.roundFormationCounts.simple + 1);
      marks[id] = { figure: `×${n}`, note: `Next Simple Mill ×${n}.` };
    }
    if (id === 'ninth-notch') {
      const n = memory.notched?.length ?? 0;
      marks[id] = { note: `${n} ${n === 1 ? 'stone' : 'stones'} counted this Measure.` };
    }
    if (id === 'first-figure') marks[id] = memory.firstFigure
      ? { state: 'spent', note: 'Extra practice earned this Measure.' } : { state: 'ready', note: 'Ready.' };
    if (id === 'wells-due') {
      const paid = memory.resonantLines?.length ?? 0;
      marks[id] = { coins: { paid, cap: 3 }, note: `${paid} of 3 mills counted this Measure.` };
    }
    if (id === 'unwound-watch') {
      const n = memory.quietActions ?? 0;
      marks[id] = n === 3 ? { state: 'spent', note: 'Used this Measure.' }
        : { figure: `${n}/3`, note: `${n} of 3 consecutive actions without scoring.` };
    }
    if (['ovids-metamorphoses', 'apprentice', 'the-memory-glass', 'historian', 'scavenger', 'ashes-to-ashes', 'miser', 'survivor', 'compound-interest', 'vault', 'pilgrim', 'bellows', 'timekeeper',
      'the-mended-vessel', 'the-pontifex', 'the-iris-glass', 'the-sounding-board', 'the-black-drop'].includes(id)) {
      const figure = `+${state.relicGrowth?.[id] ?? 0}`;
      const income = id === 'compound-interest' ? ` $${state.interestRemainder ?? 0} toward the next $10.` : '';
      marks[id] = { figure, note: `${figure} per mill or replay.${income}` };
    }
    if (id === 'colorblind' && memory.wildColor) marks[id] = { note: `All ${memory.wildColor} stones are wild this Measure.` };
    const spent = id === 'the-twin-cupels' ? state.roundFormationCounts.double > 0 : id === 'the-turnstile' ? state.roundFormationCounts.exchange > 0
      : id === 'the-abutments' ? !!memory.used?.includes(id)
      : id === 'backstage' ? !!memory.backstage : id === 'ferryman' ? (memory.crossingSpentUses ?? Number(!!memory.crossingSpent)) >= copies(state.relics, id)
      : id === 'last-rites' ? (state.ritesSpentUses ?? Number(!!state.ritesSpent)) >= copies(state.relics, id) : id === 'glass-house' ? !!memory.shattered : null;
    // Last Rites is spent for the rest of the Attempt; Glass House is broken, not used.
    const used = id === 'last-rites' ? 'Used this Attempt.' : id === 'glass-house' ? 'Broken this Measure.' : 'Used this Measure.';
    if (spent != null) marks[id] = { state: spent ? 'spent' : 'ready', note: spent ? used : 'Ready.' };
    if (id === 'the-ninth-bell') {
      marks[id] = memory.bell
        ? { state: 'spent', note: 'Rung this Measure.' }
        : { state: 'ready', note: `Ready · ${ninthBellRule(copies(state.relics, id))}` };
    }
    if (id === 'second-life') {
      const total = 2 * copies(state.relics, id);
      const left = Math.max(0, total - (memory.secondLife ?? 0));
      marks[id] = left
        ? { figure: String(left), note: `${left} of ${total} rekindlings left this Measure.` }
        : { state: 'spent', note: total === 2 ? 'Both rekindlings used this Measure.' : 'All rekindlings used this Measure.' };
    }
    if (id === 'the-pelican') {
      marks[id] = records.length ? { state: 'spent', note: 'Used this Measure.' } : { state: 'ready', note: 'Ready for the first discard.' };
    }
    if (id === 'resonant-wire') {
      const percent = wireRetention(state.completedMills.length, copies(state.relics, id));
      marks[id] = { figure: '+' + percent + '%', note: `+${percent} percentage points of retention with the mills standing now.` };
    }
    if (id === 'the-penumbra') {
      marks[id] = memory.penumbraUsed ? { state: 'spent', note: 'Used this Measure.' } : { state: 'ready', note: 'Ready to protect Eclipse’s partners.' };
    }
    if (id === 'funeral-urn') {
      const bank = (memory.funeralUrn ?? 0) * copies(state.relics, id);
      marks[id] = bank ? { figure: '+' + bank, note: `+${bank} to your next direct mill this Measure.` }
        : memory.funeralUrn === 0 ? { state: 'spent', note: 'Paid this Measure.' }
        : { state: 'ready', note: 'Waiting for a burnout or absorption.' };
    }
    if (id === 'the-censer') {
      const bank = toBig(memory.censer) * BigInt(copies(state.relics, id));
      marks[id] = { figure: '+' + bank, note: `+${bank} to your next direct mill this Measure.` };
    }
    if (id === 'the-merchant-king') {
      const figure = '×' + BigInt(merchantFactor(memory.lastSpent)) ** BigInt(copies(state.relics, id));
      marks[id] = { figure, note: '$' + (memory.lastSpent ?? 0) + ' spent on wares last Workshop. Green mills score ' + figure + '.' };
    }
    if (id === 'the-red-king' || id === 'the-blue-hour') {
      const used = id === 'the-red-king' ? !!memory.colorsScored?.red : !relicReady(state, id);
      marks[id] = used ? { state: 'spent', note: 'Used this Measure.' } : { state: 'ready', note: 'Ready.' };
    }
    if (id === 'the-undertow') {
      const count = memory.freeSlides ?? 0;
      marks[id] = { figure: String(count), note: count + ' free ' + (count === 1 ? 'slide' : 'slides') + ' left this Measure.' };
    }
    if (id === 'blue-moon') {
      const left = 3 - (memory.colorsScored?.blue ?? 0) % 3;
      const gain = copies(state.relics, id);
      marks[id] = { figure: String(left), note: `${left} more blue ${left === 1 ? 'mill' : 'mills'} until you gain ${gain === 1 ? 'an action' : gain + ' actions'}.` };
    }
  }
  if (held(state, 'painter')) {
    const first = records[0];
    marks.painter = !first ? { state: 'ready', note: 'Ready for the first discard.' }
      : { state: 'spent', note: first.dye ? painterResult(first.dye) : 'First discard spent this Measure.' };
  }
  if (held(state, 'the-wastebasket')) {
    marks['the-wastebasket'] = (memory.wastebasketUses ?? Number(!!memory.wastebasket)) >= copies(state.relics, 'the-wastebasket')
      ? { state: 'spent', note: 'Used this Measure: discards cost an action again.' }
      : { state: 'ready', note: 'Your next discard this Measure costs no action.' };
  }
  if (held(state, 'the-pawnbroker')) {
    const paid = memory.pawned ?? 0;
    marks['the-pawnbroker'] = { coins: { paid, cap: DISCARD_VALUES.pawnCap * copies(state.relics, 'the-pawnbroker') }, note: `$${paid} of $${DISCARD_VALUES.pawnCap * copies(state.relics, 'the-pawnbroker')} paid this Measure.` };
  }
  if (held(state, 'the-kaleidoscope')) {
    const missing = ORDINARY.filter((color) => !colors.includes(color));
    marks['the-kaleidoscope'] = {
      pips: ORDINARY.map((color) => ({ color, done: colors.includes(color) })),
      ...(memory.kaleidoscope ? { state: 'spent' as const } : {}),
      note: memory.kaleidoscope
        ? 'Paid this Measure.'
        : colors.length ? `Discarded: ${names(colors)}. Still to discard: ${names(missing)}.` : 'No stone discarded yet this Measure.',
    };
  }
  if (held(state, 'the-chromatic-funeral')) {
    const percent = colors.length * DISCARD_VALUES.funeral * copies(state.relics, 'the-chromatic-funeral');
    // The percentage alone: the colors behind it are in the medallion's note and the bag's history, and a
    // medallion has room for one mark.
    marks['the-chromatic-funeral'] = {
      ...(percent ? { figure: `+${percent}%` } : {}),
      note: percent ? `${names(colors).replace(/^./, (c) => c.toUpperCase())} discarded: +${percent}% to every mill and replay.` : 'No color discarded yet this Measure.',
    };
  }
  if (held(state, 'the-undertaker')) {
    const count = state.discard.length;
    const bonus = count * DISCARD_VALUES.undertaker * copies(state.relics, 'the-undertaker');
    marks['the-undertaker'] = {
      ...(bonus ? { figure: `+${bonus}` } : {}),
      note: count ? `${count} ${count === 1 ? 'stone' : 'stones'} in the discard pile: +${bonus} to each mill or replay.` : 'The discard pile is empty.',
    };
  }
  if (held(state, 'the-phoenix')) {
    marks['the-phoenix'] = (memory.phoenixUses ?? Number(!!memory.phoenix)) >= copies(state.relics, 'the-phoenix')
      ? { state: 'spent', note: 'Risen this Measure.' }
      : { state: 'ready', note: state.discard.length ? `Waiting: ${state.bag.length} in the bag, ${state.discard.length} in the discard pile.` : 'Waiting for a stone in the discard pile.' };
  }
  return marks;
}

/** A key for the marks, so the rack redraws only when one changes. */
export function marksKey(marks: Partial<Record<RelicId, RelicMark>>): string {
  return Object.entries(marks).map(([id, mark]) => `${id}:${JSON.stringify(mark)}`).join('|');
}

/** An ordinary color in its own small shape: round red, square blue, hexagonal green. */
export function colorShape(color: Color, size = 10, filled = true): string {
  const fill = filled ? `var(--${color === 'red' ? 'oxblood' : color === 'blue' ? 'lapis' : color === 'green' ? 'verdigris' : 'gilt'})` : 'none';
  const stroke = 'var(--lacquer)';
  const half = size / 2;
  let shape: string;
  if (color === 'red') shape = `<circle cx="${half}" cy="${half}" r="${half - 1}"/>`;
  else if (color === 'blue') shape = `<rect x="1.2" y="1.2" width="${size - 2.4}" height="${size - 2.4}" rx="1.4"/>`;
  else if (color === 'green') {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i;
      return `${(half + Math.cos(a) * (half - 1)).toFixed(2)},${(half + Math.sin(a) * (half - 1)).toFixed(2)}`;
    }).join(' ');
    shape = `<polygon points="${pts}"/>`;
  } else shape = `<polygon points="${half},1 ${size - 1},${size - 1} 1,${size - 1}"/>`;
  return `<svg class="color-shape ${color}${filled ? '' : ' hollow'}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1">${shape}</g></svg>`;
}

/** The mark hung at a medallion's foot. */
export function markMarkup(mark: RelicMark | undefined): string {
  if (!mark) return '';
  const parts: string[] = [];
  if (mark.pips) parts.push(mark.pips.map((pip) => colorShape(pip.color, 8, pip.done)).join(''));
  if (mark.coins) {
    parts.push(Array.from({ length: mark.coins.cap }, (_, i) => `<i class="mark-coin${i < mark.coins!.paid ? ' paid' : ''}"></i>`).join(''));
  }
  if (mark.figure) parts.push(`<b>${mark.figure}</b>`);
  if (mark.state && !mark.pips) parts.push(`<i class="mark-state ${mark.state}"></i>`);
  if (!parts.length) return '';
  return `<span class="medal-mark${mark.state === 'spent' ? ' spent' : ''}" aria-hidden="true">${parts.join('')}</span>`;
}

/** A stone as the Curator's keys name it aloud: its nature, then whatever is cut into it. */
function spoken(stone: Stone): string {
  const kind = intrinsicOf(stone);
  const nature = kind === 'stone' ? 'Stone' : `${INTRINSIC_DEFS[kind].name} stone`;
  return enhancementsOf(stone).length ? `${nature}, ${stoneTitle(stone)}` : nature;
}

/** The Curator's tray: two stones from the top of the bag, and the way back out. */
export function curatorMarkup(offer: CuratorOffer, chip: (stone: Stone) => string): string {
  const choices = offer.offer.map((stone, pick) => `
    <button type="button" class="curate-pick" data-act="curate" data-pick="${pick}" ${pick === 0 ? 'autofocus' : ''}
      aria-label="Draw ${spoken(stone)}, ${stone.color}, base ${stone.baseValue}${pick === 0 ? ', the top of the bag' : ', the second stone'}">
      ${chip(stone)}
      <span class="pick-note">${pick === 0 ? 'top of the bag' : 'second stone'}</span>
    </button>`).join('');
  return `<div class="tray curator" data-act="sheet" role="dialog" aria-modal="true" aria-labelledby="curator-title">
    <header class="tray-head">
      <div class="tray-die">${stoneSvg(offer.discarding)}</div>
      <div><p class="hand-eyebrow">${RELIC_DEFS['the-curator'].name}</p>
      <h2 class="hand-title" id="curator-title">Draw which stone?</h2>
      <p class="hand-note">The other goes to the bottom of the bag. Nothing is drawn until you choose.</p></div>
    </header>
    <div class="curate-row">${choices}</div>
    <div class="tray-actions"><button type="button" class="key" data-act="cancel-curate"><span>Cancel the discard</span></button></div>
  </div>`;
}

/** This Measure's discards, for the opened bag: each by its color's shape, in the pile or returned. */
export function historyMarkup(records: readonly DiscardRecord[], pile: readonly Stone[], marks: Partial<Record<RelicId, RelicMark>>): string {
  if (records.length === 0) return '';
  const inPile = new Set(pile.map((stone) => stone.id));
  const entries = records.map((entry) => {
    const piled = !entry.returnedToHand && inPile.has(entry.id);
    const note = entry.returnedToHand ? 'returned to your hand by The Pelican' : piled ? 'in the discard pile' : 'back in the bag';
    return `<li class="${piled ? 'in-pile' : 'returned'}" title="${note}">${colorShape(entry.color, 12)}</li>`;
  }).join('');
  const notes = (Object.entries(marks) as [RelicId, RelicMark][])
    .filter(([id]) => DISCARD_RELICS.includes(id))
    .map(([id, mark]) => `<li><b>${RELIC_DEFS[id].name}.</b> ${mark.note}</li>`).join('');
  return `<section class="pile discards" id="discard-history">
    <p class="pile-label">This Measure's discards <b>${records.length}</b></p>
    <ol class="discard-strip">${entries}</ol>
    ${notes ? `<ul class="discard-notes">${notes}</ul>` : ''}
  </section>`;
}
