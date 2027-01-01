import { faceArt, millLines, numeralWidth, roman } from './art';
import { afflictionMark, alternationMark, discordMark, lockMark, omenSign, sealGlyph, sealIcon, sealShape, severanceMark, stainedMark, unknownSign } from './art/omens';
import { ratchetMark, sealMark as drawnSeal, weirMark } from './art/afflictions';
import { LOOK_NEW } from './look';
import { ENGRAVED } from './edition';
import { egOmenSpread } from './art/engraved/plates/omen';
import { readyPlate } from './art/plates/shelf';
import { hash, rand, roughCircle } from './art/rough';
import type { BoardGeometry } from './game/board';
import { POINT_MARKS, AFFLICTION_DEFS, SEAL_DEFS, instability } from './game/challenge';
import { figureOpening } from './game/ash';
import { brokenTarget, sealSize } from './game/degrees';
import { formatPoints } from './game/points';
import { markedBy } from './game/game';
import { alternationColor, hasColorMarks } from './game/color';
import type { AfflictionKind, IntrinsicId, MeasureChallenge, OmenId, OmenTier, OrdinaryColor, Phase, SealKind, Stone } from './game/types';
import { OMEN_DEFS, TIER_NAMES, alternationWords, colorRule, omenNames, omenRule, type RuleContext } from './omens';

export { alternationWords, colorRule };

/**
 * The Omens and Afflictions as they are drawn: marks laid over the board, the page that
 * introduces an Omen, the sheet that inspects a Measure, and the card pinned in the Workshop.
 * Everything here only reads the challenge; nothing changes it.
 */

/** One of the Omen sockets on the Measure disc. */
export interface OmenSocket {
  round: number;
  tier: OmenTier;
  /** Null until the Omen has been revealed. */
  omens: OmenId[] | null;
  kept: boolean;
  now: boolean;
}

/** The rules enter the Workshop or victory before the winning action finishes playing.
 * Keep drawing the current Measure until its record takes over. */
export function tableMeasure(phase: Phase, current: MeasureChallenge | null, recorded: MeasureChallenge | null, animating: boolean) {
  return animating || phase === 'playing' || phase === 'defeat' ? current : recorded;
}

export interface ChallengeModel {
  /** The Measure on the visible board, including the last action and its record. */
  measure: MeasureChallenge | null;
  /** Points that cannot be occupied right now. */
  closed: number[];
  /** The next Measure, while the Workshop is open. */
  upcoming: MeasureChallenge | null;
  /** The next revealed Omen after the upcoming Measure, so it stays in view (the Final Omen during VII and VIII). */
  later: { round: number; omens: OmenId[]; tier: OmenTier } | null;
  sockets: OmenSocket[];
  /** The Measure open on the inspection sheet. */
  inspect: MeasureChallenge | null;
  /** The Omen's page is showing before the Measure begins. */
  intro: boolean;
  /** Every Omen on the page has been met before, so it can be set aside with a click. */
  familiar: boolean;
  /** Paid for the Omen just overcome, and the relic offers it added. */
  reward: number;
  extraRelics: number;
  overcome: number;
  finalOvercome: boolean;
  /** The Measure the Attempt ended on, for the record. */
  ended: MeasureChallenge | null;
  /** What this Attempt has in play, so each Omen's rule speaks only of that. */
  rules: RuleContext | null;
  /** The nature The Pale Stone silences this Attempt, named on its socket once it is revealed. */
  pale: IntrinsicId | null;
}

export const NO_CHALLENGE: ChallengeModel = {
  measure: null,
  closed: [],
  upcoming: null,
  later: null,
  sockets: [],
  inspect: null,
  intro: false,
  familiar: false,
  reward: 0,
  extraRelics: 0,
  overcome: 0,
  finalOvercome: false,
  ended: null,
  rules: null,
  pale: null,
};

/* ───────────── marks on the board ───────────── */

function sealMark(kind: SealKind, x: number, y: number, open: boolean, seed: number, pilgrims = 0): string {
  if (LOOK_NEW || kind === 'pilgrim' || kind === 'sacrificial') return drawnSeal(kind, x, y, open, seed, sealShape(kind), pilgrims);
  if (open) {
    // An opened Seal leaves only its outline, small, at the edge of the point.
    return `<g class="aff seal ${kind} open"><g transform="translate(${(x + 3.9).toFixed(2)} ${(y + 3.9).toFixed(2)}) scale(0.42)">${sealGlyph(kind, 0, 0, true)}</g></g>`;
  }
  const wax = roughCircle(x, y, 3.5, rand(hash(`seal-wax${seed}`)), 0.25, 12);
  return `<g class="aff seal ${kind}"><path class="wax" d="${wax}"/><g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(0.6)">${sealGlyph(kind, 0, 0, false)}</g></g>`;
}

/**
 * Ring the artwork only on open destinations for this selection. Some moves
 * and relics can also target occupied points, which keep their stone cues.
 */
export function markedTargets(measure: MeasureChallenge | null, board: readonly (Stone | null)[], legal: readonly number[]): number[] {
  if (!measure || !legal.length) return [];
  return markedBy(measure).points.filter(pos => !board[pos] && legal.includes(pos));
}

/** Everything the Measure lays over the board, in the face's 100-unit space. */
export function boardLayer(measure: MeasureChallenge | null, geometry: BoardGeometry, board: readonly (Stone | null)[]): string {
  if (!measure || measure.kind === 'clear' && !measure.vanished.length) return '';
  const parts: string[] = [];
  // On a ring of The Firmament the groove is an arc: move both ends out so the mark falls on it.
  const ends = (a: number, b: number) => {
    const pair = [geometry.points[a], geometry.points[b]];
    if (geometry.id !== 'firmament' || pair[0]?.ring !== pair[1]?.ring) return pair;
    const out = 1 / Math.cos(Math.PI / 8);
    return pair.map(({ x, y }) => ({ x: 50 + (x - 50) * out, y: 50 + (y - 50) * out }));
  };
  measure.severed.forEach(([a, b]) => {
    const [pa, pb] = ends(a, b);
    if (pa && pb) parts.push(severanceMark(pa.x, pa.y, pb.x, pb.y, a * 97 + b));
  });
  (measure.discord ?? []).forEach(([a, b]) => {
    const [pa, pb] = ends(a, b);
    if (pa && pb) parts.push(discordMark(pa.x, pa.y, pb.x, pb.y, a * 97 + b));
  });
  const phase = measure.unstable.length ? instability(measure) : null;
  geometry.points.forEach((point, pos) => {
    const { x, y } = point;
    const occupied = !!board[pos];
    const marks: string[] = [];
    for (const kind of POINT_MARKS) {
      if (kind === 'offering' && measure.offered) continue;
      if (measure[kind]?.includes(pos)) marks.push(afflictionMark(kind, x, y, { closed: kind === 'ash' && measure.wet?.includes(pos) }, pos));
    }
    const weir = measure.weir?.find(w => w.pos === pos);
    if (weir) {
      const other = geometry.mills[weir.to]?.find(p => p !== pos);
      const dest = other == null ? null : geometry.points[other];
      if (dest) marks.push(weirMark(x, y, Math.atan2(dest.y - y, dest.x - x) * 180 / Math.PI));
    }
    if (measure.sealed.includes(pos)) marks.push(afflictionMark('sealed', x, y, {}, pos));
    if (measure.vanished.includes(pos)) marks.push(afflictionMark('vanished', x, y, {}, pos));
    const seal = measure.seals.find((entry) => entry.pos === pos);
    if (seal) marks.push(sealMark(seal.kind, x, y, seal.open, pos, measure.pilgrims?.length));
    if (measure.dormant.includes(pos)) marks.push(afflictionMark('dormant', x, y, {}, pos));
    if (measure.bound.includes(pos)) marks.push(afflictionMark('binding', x, y, {}, pos));
    if (measure.insulated.includes(pos)) marks.push(afflictionMark('insulated', x, y, {}, pos));
    if (measure.fracture.includes(pos)) {
      const cracked = measure.cracked.includes(pos);
      marks.push(afflictionMark('fracture', x, y, { cracked, closed: cracked && !occupied, occupied }, pos));
    }
    const glass = measure.stained?.find((point) => point.pos === pos);
    if (glass) marks.push(glass.fading ? afflictionMark('fading', x, y, { color: glass.color }, pos) : stainedMark(glass.color, x, y, pos));
    const lock = measure.locked?.find((point) => point.pos === pos);
    if (lock) marks.push(lockMark(lock.color, x, y, pos));
    if (measure.alternating?.includes(pos)) marks.push(alternationMark(x, y, measure.steps, pos));
    if (phase && measure.unstable.includes(pos)) {
      marks.push(afflictionMark('unstable', x, y, { closed: phase.closed }, pos));
      marks.push(`<text class="aff-count" x="${(x + 4.7).toFixed(2)}" y="${(y - 3.4).toFixed(2)}">${phase.left}</text>`);
    }
    if (marks.length) {
      parts.push(`<g class="point-marks" data-ring="${point.ring}" style="transform-origin:${x}% ${y}%">${marks.join('')}</g>`);
    }
  });
  // A wide fitting at the end of a short groove must leave its arrow visible.
  for (const [a, b] of measure.ratchet ?? []) {
    const [pa, pb] = ends(a, b);
    if (pa && pb) parts.push(ratchetMark(pa.x, pa.y, pb.x, pb.y));
  }
  return parts.join('');
}

/** A key that changes whenever the marks on the board would. */
export function layerKey(measure: MeasureChallenge | null, board: readonly (Stone | null)[]): string {
  if (!measure) return '';
  return [
    measure.round,
    measure.kind,
    measure.omens.join('.'),
    measure.sealed.join('.'),
    measure.severed.map(([a, b]) => `${a}-${b}`).join('.'),
    measure.seals.map((seal) => `${seal.pos}${seal.kind}${seal.open ? 'o' : ''}`).join('.'),
    measure.pilgrims?.length,
    measure.vanished.join('.'),
    measure.cracked.join('.'),
    measure.dormant.join('.'),
    measure.bound.join('.'),
    measure.insulated.join('.'),
    ...POINT_MARKS.map(kind => measure[kind]?.join('.')),
    measure.weir?.map(w => `${w.pos}>${w.to}`).join('.'),
    measure.ratchet?.join('.'), measure.wet?.join('.'), measure.offered,
    measure.fracture.join('.'),
    measure.unstable.join('.'),
    measure.unstable.length || measure.alternating?.length ? measure.steps : '',
    (measure.stained ?? []).map((point) => `${point.pos}${point.color}${point.fading ? 'f' : ''}`).join('.'),
    (measure.locked ?? []).map((point) => `${point.pos}${point.color}`).join('.'),
    (measure.discord ?? []).map(([a, b]) => `${a}-${b}`).join('.'),
    (measure.alternating ?? []).join('.'),
    // Only fracture marks change when a stone moves over them.
    measure.fracture.map(pos => board[pos] ? 1 : 0).join(''),
  ].join('|');
}

/* ───────────── small figures ───────────── */

/** An Affliction kind drawn alone, for a legend. */
export function kindIcon(kind: AfflictionKind, seal: SealKind = 'crimson', options: { color?: OrdinaryColor; steps?: number; pilgrims?: number } = {}): string {
  if (kind === 'severance') {
    return `<svg class="aff-icon" viewBox="41 41 18 18" aria-hidden="true"><path class="groove" d="M41.5 50 L58.5 50"/>${severanceMark(41.5, 50, 58.5, 50)}</svg>`;
  }
  if (kind === 'seal') {
    const box = seal === 'pilgrim' ? '44 44.75 12 12' : seal === 'sacrificial' ? '44 44 12 12' : '41 41 18 18';
    return `<svg class="aff-icon" viewBox="${box}" aria-hidden="true">${sealMark(seal, 50, 50, false, 1, options.pilgrims)}</svg>`;
  }
  // These marks use the socket as part of the drawing, e.g. the pupil of Vigil.
  if (kind === 'vigil' || kind === 'ash' || kind === 'capstone' || kind === 'undercroft' || kind === 'weir') {
    return `<svg class="aff-icon" viewBox="42 42 16 16" aria-hidden="true"><circle class="relief" cx="50" cy="50" r="2.45" fill="var(--lacquer)"/>${afflictionMark(kind, 50, 50)}</svg>`;
  }
  if (kind === 'offering') return `<svg class="aff-icon" viewBox="44 44 12 12" aria-hidden="true">${afflictionMark(kind, 50, 50)}</svg>`;
  if (kind === 'ratchet') return `<svg class="aff-icon" viewBox="45 45 10 10" aria-hidden="true"><path class="groove" d="M45 50H47.3M52.7 50H55"/>${afflictionMark(kind, 50, 50)}</svg>`;
  if (kind === 'discord') {
    return `<svg class="aff-icon" viewBox="41 41 18 18" aria-hidden="true"><path class="groove" d="M41.5 50 L58.5 50"/>${discordMark(41.5, 50, 58.5, 50)}</svg>`;
  }
  // The dial sits on the point's rim; the icon centres the point a little up and left to keep it in.
  if (kind === 'alternating') return `<svg class="aff-icon" viewBox="42.5 42.5 18 18" aria-hidden="true">${afflictionMark(kind, 50, 50, { steps: options.steps ?? 0 })}</svg>`;
  if (kind === 'locked') return `<svg class="aff-icon" viewBox="43.5 40 15 15" aria-hidden="true">${afflictionMark(kind, 50, 50, { color: options.color })}</svg>`;
  return `<svg class="aff-icon" viewBox="41 41 18 18" aria-hidden="true">${afflictionMark(kind, 50, 50, kind === 'fracture' ? { cracked: true } : { color: options.color })}</svg>`;
}

function signs(omens: readonly OmenId[], className = 'omen-sign'): string {
  return omens.map((id) => omenSign(id, className)).join('');
}

/** The Omens' engraved plates, or null if any of them is not engraved or not yet arrived: then the signs stand in. */
function plates(omens: readonly OmenId[], className = 'omen-plate'): string | null {
  const art = omens.map((id) => readyPlate(id, className));
  return art.every((one) => one !== null) ? art.join('') : null;
}

/** "Greater Omen", or with `plural` "Final Omens, beyond the Ninth": the tier takes the plural, never the Ninth. */
function tierLabel(measure: MeasureChallenge): string {
  if (measure.kind !== 'omen') return measure.kind === 'affliction' ? 'Affliction' : '';
  const tier = `${measure.tier ? TIER_NAMES[measure.tier] : 'Omen'}${measure.omens.length > 1 ? 's' : ''}`;
  return measure.round > 9 ? `${tier}, beyond the Ninth` : tier;
}

function severityWords(measure: MeasureChallenge): string {
  if (measure.severity === 'minor') return 'A minor Affliction';
  if (measure.severity === 'moderate') return 'A moderate Affliction';
  if (measure.severity === 'severe') return 'A severe Affliction';
  if (measure.severity === 'final') return 'A final Affliction';
  return 'An Affliction';
}

/** The next Measure in a few words: its Omen's names, its Affliction's severity, or that it is ordinary. */
export function measureHeading(measure: MeasureChallenge): string {
  if (measure.kind === 'omen') return omenNames(measure.omens);
  if (measure.kind === 'affliction') return severityWords(measure);
  return 'An ordinary Measure';
}

interface LegendEntry {
  kind: AfflictionKind;
  name: string;
  text: string;
  count: number;
  icon: string;
}

/** Every Affliction on a Measure, counted, with its mark and its rule. */
export function legend(measure: MeasureChallenge): LegendEntry[] {
  const out: LegendEntry[] = [];
  const add = (kind: AfflictionKind, count: number, name = AFFLICTION_DEFS[kind].name, text = AFFLICTION_DEFS[kind].effect, icon?: string) => {
    if (count > 0) out.push({ kind, name, text, count, icon: icon ?? kindIcon(kind) });
  };
  for (const kind of POINT_MARKS) {
    const status = kind === 'offering' && measure.offered ? 'Open for the rest of the Measure.' : undefined;
    add(kind, measure[kind]?.length ?? 0, undefined, status);
  }
  add('weir', measure.weir?.length ?? 0);
  add('ratchet', measure.ratchet?.length ?? 0);
  add('sealed', measure.sealed.length);
  add('severance', measure.severed.length, AFFLICTION_DEFS.severance.name, `${AFFLICTION_DEFS.severance.effect}`);
  add('dormant', measure.dormant.length);
  add('binding', measure.bound.length);
  add('insulated', measure.insulated.length);
  add('fracture', measure.fracture.length);
  const kinds = [...new Set(measure.seals.map((seal) => seal.kind))];
  for (const kind of kinds) {
    const seals = measure.seals.filter((seal) => seal.kind === kind);
    const opened = seals.filter((seal) => seal.open).length;
    const condition = SEAL_DEFS[kind].condition;
    const action = condition.charAt(0).toLowerCase() + condition.slice(1);
    let text = `Closed until you ${action} Then open for the rest of the Measure.`;
    if (opened === seals.length) text = 'Open for the rest of the Measure.';
    else if (opened > 0) text = `${opened} already open. Remaining points open when you ${action}`;
    if (kind === 'pilgrim' && !opened) text += ` ${measure.pilgrims?.length ?? 0}/3 so far.`;
    add('seal', seals.length, SEAL_DEFS[kind].name, text, kindIcon('seal', kind, { pilgrims: measure.pilgrims?.length }));
  }
  add('unstable', measure.unstable.length);
  // Glass and locks are listed by color, so each line says which color it asks for.
  for (const kind of ['stained', 'locked', 'fading'] as const) {
    const points = kind === 'locked' ? measure.locked ?? [] : (measure.stained ?? []).filter(p => !!p.fading === (kind === 'fading'));
    for (const color of ['red', 'blue', 'green'] as const) {
      const count = points.filter((point) => point.color === color).length;
      add(kind, count, `${AFFLICTION_DEFS[kind].name}, ${color}`, kind === 'fading' ? AFFLICTION_DEFS.fading.effect : colorRule(kind, color), kindIcon(kind, 'crimson', { color }));
    }
  }
  add('discord', measure.discord?.length ?? 0);
  if (measure.alternating?.length) {
    add('alternating', measure.alternating.length, AFFLICTION_DEFS.alternating.name, `${AFFLICTION_DEFS.alternating.effect} ${alternationWords(measure.steps)}`, kindIcon('alternating', 'crimson', { steps: measure.steps }));
  }
  return out;
}

function legendMarkup(measure: MeasureChallenge): string {
  const entries = legend(measure);
  if (!entries.length) return '';
  return `<ul class="aff-legend">${entries.map((entry) => `<li>${entry.icon}<div><b>${entry.name}${entry.count > 1 ? ` <i>×${entry.count}</i>` : ''}</b><span>${entry.text}</span></div></li>`).join('')}</ul>`;
}

function omenBlocks(measure: MeasureChallenge, ctx: RuleContext | null, observation = true): string {
  return measure.omens.map((id) => `<div class="omen-entry">
      <b class="omen-name">${OMEN_DEFS[id].name}</b>
      <p class="omen-rule">${omenRule(id, measure.pale, ctx)}</p>
      ${observation ? `<p class="omen-observation">${OMEN_DEFS[id].observation}</p>` : ''}
    </div>`).join('');
}

function boardCounts(measure: MeasureChallenge): string {
  const report = measure.report;
  if (!report || measure.kind === 'clear' || (report.positions === 0 && report.connections === 0)) return '';
  const lines = `${report.usableMills} of ${report.totalMills} lines open at the start`;
  const reachable = measure.seals.length && report.reachableMills > report.usableMills ? `; ${report.reachableMills} once every Seal opens` : '';
  // Under a color mark a line may be open to one color and not another; say how many each color can still use.
  const colors = report.colorMills && hasColorMarks(measure)
    ? `<p class="inspect-count">Open to each color: ${(['red', 'blue', 'green'] as const).map((color) => `${color} ${report.colorMills![color]}`).join(', ')}.</p>`
    : '';
  return `<p class="inspect-count">${lines}${reachable}.</p>${colors}`;
}

/* ───────────── the inspection sheet ───────────── */

/** A Measure's board drawn small, with every mark the Measure will lay on it. */
export function inspectFace(measure: MeasureChallenge, geometry: BoardGeometry, board: readonly (Stone | null)[] = []): string {
  const seats = geometry.points.map((point) => `<circle class="i-seat" cx="${point.x}" cy="${point.y}" r="2.1"/>`).join('');
  const stones = board.map((stone, pos) => (stone ? `<circle class="i-stone ${stone.color}" cx="${geometry.points[pos].x}" cy="${geometry.points[pos].y}" r="3"/>` : '')).join('');
  return `<div class="inspect-plate"><svg class="mini-face inspect-face" viewBox="0 0 100 100" aria-hidden="true">${faceArt(geometry, 3)}${millLines(geometry, 3, false)}${seats}${stones}<g class="challenge-marks">${boardLayer(measure, geometry, board)}</g></svg></div>`;
}

export function inspectMarkup(measure: MeasureChallenge, geometry: BoardGeometry, board: readonly (Stone | null)[], live: boolean, ctx: RuleContext | null = null): string {
  const omen = measure.kind === 'omen';
  const title = omen ? omenNames(measure.omens) : measure.kind === 'affliction' ? severityWords(measure) : 'An ordinary Measure';
  const when = live ? 'Current' : 'Preview ·';
  const engraved = omen && LOOK_NEW ? plates(measure.omens, 'omen-plate small') : null;
  const art = omen ? (engraved ? `<div class="inspect-plates">${engraved}</div>` : `<div class="inspect-signs">${signs(measure.omens)}</div>`) : '';
  const body = omen ? omenBlocks(measure, ctx) : measure.kind === 'affliction' ? '' : '<p class="omen-rule">No Omens or Afflictions apply this Measure.</p>';
  return `<section class="inspect-sheet${omen ? ` tier-${measure.tier ?? 'final'}` : ''}" role="dialog" aria-labelledby="inspect-title">
    <button type="button" class="close-x" data-act="close-inspect" aria-label="Close">×</button>
    <div class="inspect-board">${inspectFace(measure, geometry, board)}${boardCounts(measure)}</div>
    <div class="inspect-text">
      <p class="omen-eyebrow">${when} Measure ${roman(measure.round)}${tierLabel(measure) ? ` · ${tierLabel(measure)}` : ''}</p>
      <h3 class="omen-title" id="inspect-title">${title}</h3>
      ${art}
      ${body}
      ${legendMarkup(measure)}
      ${measure.kind === 'affliction' || omen ? '<p class="fine">These effects end after this Measure.</p>' : ''}
    </div>
  </section>`;
}

/* ───────────── the Omen's page ───────────── */

export function omenIntroMarkup(measure: MeasureChallenge, target: string, familiar: boolean, ctx: RuleContext | null = null, degree = 0): string {
  const size = sealSize(measure.round, degree);
  if (ENGRAVED) return engravedOmenPage(measure, target, familiar, ctx, degree);
  const together = measure.omens.length > 1;
  const tier = tierLabel(measure);
  // The Omen's plate faces its page, like a plate tipped into a book; an Omen not yet engraved shows its sign.
  const engraved = LOOK_NEW ? plates(measure.omens) : null;
  return `<section class="omen-page tier-${measure.tier ?? 'final'}${together ? ' together' : ''}${engraved ? ' with-plate' : ''}" role="dialog" aria-labelledby="omen-page-title">
    ${engraved ? `<div class="omen-leaf">${engraved}</div>` : ''}
    <div class="omen-text">
      <p class="omen-eyebrow">Measure ${roman(measure.round)} · ${tier}${together ? ', together' : ''}</p>
      <h2 class="omen-title" id="omen-page-title">${omenNames(measure.omens)}</h2>
      ${engraved ? '' : `<div class="omen-figure">${signs(measure.omens)}</div>`}
      ${omenBlocks(measure, ctx)}
      ${legend(measure).length ? `<div class="omen-board-note">${legendMarkup(measure)}</div>` : ''}
      <p class="omen-target">${size ? `Seal · ${size} distinct lines · ` : ''}Target <b>${target}</b></p>
      <button type="button" class="key gilt omen-begin" data-act="omen-begin"><span>Begin the Measure</span></button>
      ${familiar ? '<p class="fine">You have met this before. A click anywhere sets the page aside.</p>' : ''}
    </div>
  </section>`;
}

/**
 * Text set in rows broken by hand at about `chars` letters, as the prototype set its type, each row a
 * span the leaf sets on a line of its own (in a narrow window they run on as one paragraph).
 */
function handSet(text: string, chars: number): string {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(' ')) {
    if (`${row} ${word}`.trim().length > chars) { rows.push(row.trim()); row = word; } else row += ` ${word}`;
  }
  if (row.trim()) rows.push(row.trim());
  return rows.map((one) => `<span class="row">${one}</span>`).join(' ');
}

/** "A Final Omen", "An Omen": the tier as the page heads it. Omens together take no article. */
function withArticle(label: string): string {
  return /^[AEIOU]/.test(label) ? `An ${label}` : `A ${label}`;
}

const spreadsAhead = new Set<string>();

/**
 * In the engraved edition, the spread an Omen's page is laid on is cut ahead, when the page has a
 * moment, for Omens about to be met, as their plates are: their page then opens without drawing it.
 */
export function warmOmenSpread(ids: readonly OmenId[]): void {
  const key = ids.join('+');
  if (!ENGRAVED || !ids.length || spreadsAhead.has(key)) return;
  spreadsAhead.add(key);
  const idle = (globalThis as { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
  const work = () => { egOmenSpread(ids); };
  if (idle) idle(work, { timeout: 1500 });
  else setTimeout(work, 30);
}

/**
 * The engraved edition's Omen page, after the prototype's plate IV: a book open across the leaf, the
 * Omen set in type on the left page, its plate tipped in on the right. On a window
 * the leaf cannot fill, the plate and the type stand side by side as the painted page sets them.
 */
function engravedOmenPage(measure: MeasureChallenge, target: string, familiar: boolean, ctx: RuleContext | null, degree: number): string {
  const size = sealSize(measure.round, degree);
  const together = measure.omens.length > 1;
  const tier = tierLabel(measure);
  const engraved = plates(measure.omens);
  const spread = engraved ? egOmenSpread(measure.omens) : null;
  const affects = [...new Set(measure.omens.flatMap((id) => OMEN_DEFS[id].affects))];
  const rules = measure.omens.map((id) => `<div class="omen-entry">${together ? `<b class="omen-name">${OMEN_DEFS[id].name}</b>` : ''}<p class="omen-rule">${omenRule(id, measure.pale, ctx)}</p></div>`).join('');
  const goal = size ? formatPoints(figureOpening(measure, brokenTarget(measure.round, degree)))
    + (measure.omens.includes('unfinished-figure') ? ', and further for each line of the figure' : '') : '';
  const observations = measure.omens.map((id) => `<p class="omen-observation">${handSet(OMEN_DEFS[id].observation, 64)}</p>`).join('');
  return `<section class="omen-page eg-omen tier-${measure.tier ?? 'final'}${together ? ' together' : ''}${engraved ? ' with-plate' : ''}" role="dialog" aria-labelledby="omen-page-title">
    ${spread ? `<div class="omen-under" aria-hidden="true">${spread.under}</div>` : ''}
    ${engraved ? `<div class="omen-leaf">${engraved}</div>` : `<div class="omen-figure">${signs(measure.omens)}</div>`}
    <div class="omen-text">
      <p class="omen-eyebrow"><span>Measure ${roman(measure.round)}</span><i aria-hidden="true"> · </i><span>${together ? tier : withArticle(tier)}${together ? ', together' : ''}</span></p>
      <h2 class="omen-title" id="omen-page-title">${omenNames(measure.omens)}</h2>
      <p class="omen-sub">${engraved ? `${together ? 'their plates' : 'its plate'} opposite` : `${together ? 'their signs' : 'its sign'} opposite`}</p>
      ${observations}
      <div class="omen-does">
        <p class="omen-does-head">What it does</p>
        ${rules}
        ${legend(measure).length ? `<div class="omen-board-note">${legendMarkup(measure)}</div>` : ''}
        ${size ? `<p class="seal-rule"><b>Seal ${roman(measure.round / 3)} · Opening target ${target}</b>
          Each distinct line lowers the target. After ${size} lines it falls to ${goal}.</p>`
          : `<p class="omen-does-foot"><i class="omen-affects">Affects: ${affects.join(', ')}</i><span class="omen-target">Target <b>${target}</b></span></p>`}
      </div>
      <p class="omen-go">${spread ? spread.fist : ''}<button type="button" class="key gilt omen-begin" data-act="omen-begin"><span>Begin the Measure</span></button></p>
      ${familiar ? '<p class="fine">You have met this before. A click anywhere sets the page aside.</p>' : ''}
    </div>
  </section>`;
}

/* ───────────── the Measure disc and the plate beside it ───────────── */

/** Divide the rim into nine equal targets. The printed dots alone are too small to aim at.
 * Beyond the Ninth the top socket belongs to the next Omen, and the centre to the live Measure. */
export function discSigns(sockets: readonly OmenSocket[], beyond: boolean, current = 1, inspectCurrent = false): string {
  const focusCentre = beyond && sockets[0]?.round !== current;
  const port = (round: number, index: number | null, socket?: OmenSocket) => {
    const omen = socket?.omens?.[0];
    const inspect = (round === current && inspectCurrent) || !!(omen && !socket?.kept);
    const tag = inspect ? 'button' : 'span';
    const attrs = inspect ? 'type="button" data-act="inspect"' : 'role="img"';
    const centre = index === null;
    const tab = round === current && centre === focusCentre;
    const angle = centre ? '' : ` style="--angle:${index * 40}deg"`;
    const name = `Measure ${roman(round)}${socket ? ', ' + TIER_NAMES[socket.tier] : ''}`;
    let sign = '';
    if (socket) {
      const art = omen ? omenSign(omen, 'omen-sign') : unknownSign('omen-sign unknown');
      const cls = `disc-sign tier-${socket.tier}${omen ? ' revealed' : ''}${socket.kept ? ' kept' : ''}${socket.now ? ' now' : ''}`;
      sign = `<span class="${cls}" aria-hidden="true">${art}</span>`;
    }
    return `<${tag} class="${centre ? 'disc-centre' : 'disc-port'}" ${attrs} data-tip="measure" data-round="${round}" tabindex="${tab ? 0 : -1}" aria-label="${name}"${angle}>${sign}</${tag}>`;
  };
  const rim = Array.from({ length: 9 }, (_, i) => {
    const socket = beyond ? (i === 0 ? sockets[0] : undefined) : sockets.find(entry => entry.round === i + 1);
    return port(socket?.round ?? i + 1, i, socket);
  });
  return port(current, null) + rim.join('');
}

export function socketKey(sockets: readonly OmenSocket[]): string {
  return sockets.map((socket) => `${socket.round}:${socket.omens?.join('+') ?? '?'}:${socket.kept}:${socket.now}`).join(',');
}

/** The plate under the disc: what the Measure in play carries, at a glance. */
export function plateMarkup(measure: MeasureChallenge): string {
  const phase = measure.unstable.length ? instability(measure) : null;
  const turns: string[] = [];
  if (phase) turns.push(`${phase.closed ? 'opens' : 'seals'} in ${phase.left}`);
  if (measure.alternating?.length) turns.push(`now ${alternationColor(measure.steps)}`);
  // The longest it can say keeps its room (unseen), so the plate is as tall on every turn and the board under it stands still.
  const room = [phase && 'opens in 3', measure.alternating?.length && 'now green'].filter(Boolean).join(' · ');
  const turn = turns.length ? `<i class="plate-turn" data-room="${room}"><span>${turns.join(' · ')}</span></i>` : '';
  if (measure.kind === 'omen') {
    return `<span class="plate-sign">${omenSign(measure.omens[0], 'omen-sign')}</span><span class="plate-text"><b>${omenNames(measure.omens)}</b>${turn || `<i>${tierLabel(measure)}</i>`}</span>`;
  }
  const entries = legend(measure);
  const icons = entries.slice(0, 4).map((entry) => entry.icon).join('');
  return `<span class="plate-icons">${icons}</span><span class="plate-text"><b>${severityWords(measure)}</b>${turn || '<i>inspect the board</i>'}</span>`;
}

export function plateKey(measure: MeasureChallenge | null): string {
  if (!measure || measure.kind === 'clear') return '';
  const phase = measure.unstable.length ? instability(measure) : null;
  return `${measure.round}:${measure.kind}:${measure.omens.join('+')}:${measure.afflictions.join('+')}:${measure.seals.length}:${phase ? `${phase.closed}${phase.left}` : ''}:${measure.alternating?.length ? measure.steps % 3 : ''}:${measure.stained?.filter(p => p.fading).map(p => p.color).join()}:${measure.pilgrims?.length ?? 0}:${!!measure.offered}`;
}

/* ───────────── tooltips ───────────── */

/** A socket's tip. The Pale Stone's nature is the Attempt's own, so its socket names it in every Measure once revealed. */
export function socketTip(socket: OmenSocket, pale: IntrinsicId | null, ctx: RuleContext | null = null): string {
  const tier = TIER_NAMES[socket.tier];
  if (!socket.omens?.length) {
    const after = socket.round > 9 ? `after Measure ${roman(socket.round - 3)}` : socket.round === 3 ? 'after Measure II' : socket.round === 6 ? 'after Measure IV' : 'after Measure VI';
    return `<b>${socket.round === 9 ? 'The Final Omen' : tier}</b><div class="meta">Measure ${roman(socket.round)} · not yet revealed</div><p>Its sign will be revealed ${after}.</p>`;
  }
  const rules = socket.omens.map((id) => `<p><b>${OMEN_DEFS[id].name}.</b> ${omenRule(id, pale, ctx)}</p>`).join('');
  const state = socket.kept ? ' · overcome' : socket.now ? ' · now' : '';
  return `<div class="meta">Measure ${roman(socket.round)} · ${tier}${socket.omens.length > 1 ? 's' : ''}${state}</div>${rules}<p class="flavor">${OMEN_DEFS[socket.omens[0]].observation}</p>${socket.kept ? '' : '<p class="meta">Open for details.</p>'}`;
}

// Board Omens already describe their own marks in the rule.
function additionalMarks(measure: MeasureChallenge): string {
  if (!measure.afflictions.length || measure.omens.some((id) => OMEN_DEFS[id].board)) return '';
  return `<p>${measure.afflictions.map((kind) => AFFLICTION_DEFS[kind].name).join(' · ')}</p>`;
}

export function plateTip(measure: MeasureChallenge, ctx: RuleContext | null = null): string {
  if (measure.kind === 'omen') {
    return `<div class="meta">Measure ${roman(measure.round)} · ${tierLabel(measure)}</div>${measure.omens.map((id) => `<p><b>${OMEN_DEFS[id].name}.</b> ${omenRule(id, measure.pale, ctx)}</p>`).join('')}${additionalMarks(measure)}<p class="meta">Click to inspect.</p>`;
  }
  const entries = legend(measure);
  const phase = measure.unstable.length ? instability(measure) : null;
  const turn = phase ? `<p class="meta">Unstable points are ${phase.closed ? 'sealed' : 'open'}: they ${phase.closed ? 'open' : 'seal'} after ${phase.left === 1 ? 'the next action' : `${phase.left} more actions`}.</p>` : '';
  return `<b>${severityWords(measure)}</b><div class="meta">Measure ${roman(measure.round)}</div>${entries.map((entry) => `<p><b>${entry.name}${entry.count > 1 ? ` ×${entry.count}` : ''}.</b> ${entry.text}</p>`).join('')}${turn}<p class="meta">Click to inspect the board.</p>`;
}

/* ───────────── the Workshop ───────────── */

/** What the Workshop's strip needs beyond the Measure itself: its target, the board to draw small, and whether its rules are open. */
export interface NoticeOptions {
  degree?: number;
  target?: string;
  /** The target written out in full, for its title. */
  targetFull?: string;
  geometry?: BoardGeometry;
  open?: boolean;
}

// A quick buying cue at ordinary difficulty. Full, build-specific rules
// remain in Rules & board and the Shopkeeper's counsel.
const forecast: Partial<Record<OmenId, string>> = {
  'short-measure': '3 fewer actions',
  'empty-hand': '1 fewer hand slot',
  'missing-points': 'Some points start sealed',
  severance: 'Some slide paths are cut',
  fading: 'Half points on repeated lines',
  stillness: 'Half points for moved mills',
  waning: 'Half resonance retention',
  'pale-stone': 'One nature goes silent',
  'dimmed-instrument': 'Device inactive',
  'broken-serpent': 'Each line scores once',
  'great-silence': 'No resonance',
  erasure: 'Inscriptions suppressed',
  'closed-eye': 'One trigger action per relic',
  'fixed-form': 'No moves · 1 extra hand slot',
  'false-geometry': 'Mastery I · no breakthroughs',
  unison: 'No Spectrum or Reflection',
  'broken-circle': 'No Perfect Ring bonus',
  division: 'Only the best mill scores',
  extinguished: 'Each stone scores once per mill',
};

/**
 * The next Measure, across the head of the Workshop: always its number and its target, and in a word the
 * Omen or the Afflictions recorded for it, with their signs. Its rules in full, a small drawing of the
 * board with every mark on it and the key to inspect it fold out beneath. An Omen recorded beyond it is
 * named among the rules, or on the strip itself when the next Measure is an ordinary one.
 */
export function noticeMarkup(upcoming: MeasureChallenge | null, later: ChallengeModel['later'], ctx: RuleContext | null = null, options: NoticeOptions = {}): string {
  if (!upcoming) return '';
  const round = roman(upcoming.round);
  // Past the Ninth the numeral stands alone under the word, so a long one has the whole of its field.
  const beyond = upcoming.round > 9;
  const ordinary = upcoming.kind === 'clear';
  const open = !!options.open && !ordinary;
  let summary: string;
  let rules = '';
  if (upcoming.kind === 'omen') {
    const size = ENGRAVED ? sealSize(upcoming.round, options.degree) : 0;
    const seal = size ? ` · Seal ${roman(upcoming.round / 3)} · ${size} lines → ${formatPoints(figureOpening(upcoming, brokenTarget(upcoming.round, options.degree)))}` : '';
    const cue = !size && upcoming.omens.length === 1 && upcoming.round <= 6 ? forecast[upcoming.omens[0]] : undefined;
    summary = `<span class="notice-sign">${signs(upcoming.omens)}</span><span class="notice-head"><b>${omenNames(upcoming.omens)}</b><i>${cue ?? tierLabel(upcoming)}${seal}</i></span>`;
    rules = upcoming.omens.map((id) => `<p class="notice-rule"><b>${OMEN_DEFS[id].name}.</b> ${omenRule(id, upcoming.pale, ctx)}</p>`).join('') + additionalMarks(upcoming);
  } else if (upcoming.kind === 'affliction') {
    const entries = legend(upcoming);
    const names = entries.map((entry) => `${entry.name}${entry.count > 1 ? ` ×${entry.count}` : ''}`).join(' · ');
    summary = `<span class="notice-icons">${entries.slice(0, 4).map((entry) => entry.icon).join('')}</span><span class="notice-head"><b>${severityWords(upcoming)}</b><i>${names}</i></span>`;
    rules = `<ul class="notice-kinds">${entries.map((entry) => `<li>${entry.icon}<span><b>${entry.name}${entry.count > 1 ? ` ×${entry.count}` : ''}.</b> ${entry.text}</span></li>`).join('')}</ul>`;
  } else {
    summary = '<span class="notice-head"><b>An ordinary Measure</b><i>No Omens or Afflictions</i></span>';
  }
  const after = later?.omens.length && later.round !== upcoming.round
    ? `<button type="button" class="notice-later" data-act="inspect" data-round="${later.round}" data-tip="omen">${omenSign(later.omens[0], 'omen-sign')}<span>Measure ${roman(later.round)}: <b>${omenNames(later.omens)}</b></span></button>`
    : '';
  const target = options.target
    ? `<p class="notice-target" style="--digits:${options.target.length}"><span>Target</span><b${options.targetFull ? ` title="${options.targetFull}"` : ''}>${options.target}</b></p>`
    : '';
  const more = ordinary ? ''
    : `<button type="button" class="notice-more" data-act="den-rules" aria-expanded="${open}" aria-controls="notice-rules"><span>Rules<span class="more-board"> &amp; board</span></span><i aria-hidden="true"></i></button>`;
  const board = options.geometry ? inspectFace(upcoming, options.geometry) : '';
  const folded = ordinary ? '' : `<div class="notice-rules" id="notice-rules"${open ? '' : ' hidden'}>
      <div class="notice-text">
        <p class="notice-eyebrow">Next · Measure ${round}${upcoming.kind === 'omen' ? ` · ${tierLabel(upcoming)}` : ''}</p>
        ${rules}
      </div>
      <div class="notice-board">${board}<button type="button" class="key notice-key" data-act="inspect" data-round="${upcoming.round}"><span>Inspect the board</span></button></div>
    </div>`;
  return `<section class="omen-notice${upcoming.kind === 'omen' ? ` tier-${upcoming.tier ?? 'final'}` : ` ${upcoming.kind}`}${beyond ? ' beyond' : ''}${open ? ' open' : ''}" aria-label="The next Measure">
    <div class="notice-line">
      <p class="notice-measure" style="--len:${numeralWidth(upcoming.round)}">${beyond ? `<span>Next Measure</span><b>${round}</b>` : `<span>Next</span><b>Measure ${round}</b>`}</p>
      ${target}
      <div class="notice-summary">${summary}</div>
      ${after}
      ${more}
    </div>
    ${folded}
  </section>`;
}

/**
 * One line for the record of a kept Measure: the Omen it overcame, or the Afflictions it was kept under.
 * Nothing for an ordinary Measure.
 */
export function recordChallengeMarkup(measure: MeasureChallenge | null): string {
  if (!measure || measure.kind === 'clear') return '';
  if (measure.kind === 'omen') {
    return `<p class="kept-challenge omen">${signs(measure.omens)}<span>Overcame <b>${omenNames(measure.omens)}</b> <i>${tierLabel(measure)}</i></span></p>`;
  }
  const entries = legend(measure);
  const kinds = entries.map((entry) => `${entry.name}${entry.count > 1 ? ` ×${entry.count}` : ''}`).join(' · ');
  return `<p class="kept-challenge affliction"><span>Played under ${severityWords(measure).replace(/^A/, 'a')}${kinds ? `: ${kinds}` : ''}</span></p>`;
}
