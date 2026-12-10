import { AFFLICTION_DEFS, SEAL_DEFS, instability, isSevered } from './game/challenge';
import { INTRINSIC_DEFS } from './game/intrinsic';
import { OMEN_DEFS, OMEN_IDS, TIER_NAMES, omenEffect } from './game/omens';
import type { AfflictionKind, IntrinsicId, MeasureChallenge, OmenId, Stone, Suppression } from './game/types';

/**
 * How the Omens and Afflictions are put into words on the table, in the Workshop and in the
 * margins. The rules themselves live in `game/omens.ts` and `game/challenge.ts`; this file only
 * reads them. Rules are always written plainly; observations are flavor, set apart.
 */

export { OMEN_DEFS, OMEN_IDS, TIER_NAMES };

/** The Measures of the first nine on which an Omen falls. */
export const OMEN_MEASURES: readonly number[] = [3, 6, 9];

const NATURE_NAMES = Object.fromEntries(Object.entries(INTRINSIC_DEFS).map(([id, def]) => [id, def.name])) as Record<IntrinsicId, string>;

/** "The Hollow", or "The Hollow and The Fixed Form". */
export function omenNames(ids: readonly OmenId[]): string {
  return ids.map((id) => OMEN_DEFS[id].name).join(' and ');
}

/** The rule of one Omen as it applies in this Attempt (The Pale Stone names its nature). */
export function omenRule(id: OmenId, pale: IntrinsicId | null): string {
  return omenEffect(id, pale, NATURE_NAMES);
}

/** The Omen in a Measure that sets a given rule, for naming it beside what it silences. */
function culprit(measure: MeasureChallenge | null | undefined, test: (rules: Partial<Suppression>) => boolean): OmenId | null {
  if (!measure) return null;
  return measure.omens.find((id) => test(OMEN_DEFS[id].rules)) ?? null;
}

function during(id: OmenId | null): string {
  return id ? OMEN_DEFS[id].name : '';
}

/** A relic, still owned, doing nothing this Measure. */
export function relicNote(measure: MeasureChallenge | null | undefined): string | null {
  const id = culprit(measure, (rules) => !!rules.relics);
  return id ? `Inactive during ${during(id)}.` : null;
}

/** The instrument, still on the case, doing nothing or less. */
export function instrumentNote(measure: MeasureChallenge | null | undefined): string | null {
  const closed = culprit(measure, (rules) => rules.instrument === 'closed');
  if (closed) return `Inactive during ${during(closed)}. What it has learned is kept.`;
  const dimmed = culprit(measure, (rules) => rules.instrument === 'dimmed');
  return dimmed ? `Halved during ${during(dimmed)}.` : null;
}

/** A stone's nature, silenced this Measure. */
export function natureNote(measure: MeasureChallenge | null | undefined, nature: IntrinsicId): string | null {
  if (nature === 'stone') return null;
  const black = culprit(measure, (rules) => !!rules.innate);
  if (black) return `Intrinsic ability suppressed by ${during(black)}.`;
  if (measure?.pale && measure.pale === nature) return 'Intrinsic ability suppressed by The Pale Stone.';
  return null;
}

/** Inscriptions, still cut into the stone, doing nothing this Measure. */
export function inscriptionNote(measure: MeasureChallenge | null | undefined): string | null {
  const id = culprit(measure, (rules) => !!rules.inscriptions);
  return id ? `Inscriptions inactive during ${during(id)}. They remain cut into the stone.` : null;
}

/** Engravings, still cut into the board, doing nothing this Measure. */
export function engravingNote(measure: MeasureChallenge | null | undefined): string | null {
  const id = culprit(measure, (rules) => !!rules.engravings);
  return id ? `Inactive during ${during(id)}. The cuts remain.` : null;
}

/** Formation mastery as scoring reads it this Measure. */
export function masteryNote(measure: MeasureChallenge | null | undefined, level: number): string | null {
  const forgotten = culprit(measure, (rules) => rules.formations === 'forgotten');
  if (forgotten) return `No formation bonus during ${during(forgotten)}. Studied: level ${level}.`;
  const false1 = culprit(measure, (rules) => rules.formations === 'level-one');
  if (false1 && level > 1) return `Effective mastery: Level 1 during ${during(false1)}. Studied: level ${level}.`;
  return null;
}

/** What one Affliction kind does, with its name. */
export function afflictionRule(kind: AfflictionKind): { name: string; effect: string } {
  return AFFLICTION_DEFS[kind];
}

export interface PointNote {
  name: string;
  text: string;
}

/**
 * Everything the Measure's challenge says about one point, for its tooltip. `board` is the board as
 * it stands, so a waiting Instability or a cracked Fracture reads correctly.
 */
export function pointNotes(measure: MeasureChallenge | null | undefined, pos: number, board: readonly (Stone | null)[], neighbors: readonly number[] = []): PointNote[] {
  if (!measure) return [];
  const notes: PointNote[] = [];
  const add = (kind: AfflictionKind, extra = '') => notes.push({ name: AFFLICTION_DEFS[kind].name, text: `${AFFLICTION_DEFS[kind].effect}${extra ? ` ${extra}` : ''}` });
  if (measure.sealed.includes(pos)) {
    const omen = measure.omens.find((id) => OMEN_DEFS[id].board);
    add('sealed', omen ? `Laid by ${OMEN_DEFS[omen].name}.` : '');
  }
  if (measure.vanished.includes(pos)) notes.push({ name: 'Vanished', text: 'The Vanishing sealed this point for the rest of the Measure. Its engravings wait for it.' });
  const seal = measure.seals.find((entry) => entry.pos === pos);
  if (seal) {
    const def = SEAL_DEFS[seal.kind];
    notes.push({ name: def.name, text: seal.open ? `Opened. (${def.condition})` : `Closed. Opens by itself when you ${def.condition.charAt(0).toLowerCase()}${def.condition.slice(1)}` });
  }
  if (measure.dormant.includes(pos)) add('dormant');
  if (measure.bound.includes(pos)) add('binding');
  if (measure.insulated.includes(pos)) add('insulated');
  if (measure.fracture.includes(pos)) {
    const cracked = measure.cracked.includes(pos);
    add('fracture', cracked ? (board[pos] ? 'A stone has scored here: the point seals when it leaves.' : 'It has sealed.') : 'Nothing has scored here yet.');
  }
  if (measure.unstable.includes(pos)) {
    const phase = instability(measure);
    const turn = phase.left === 1 ? 'after the next action' : `after ${phase.left} more actions`;
    const now = phase.closed
      ? board[pos] ? `It would be sealed now, but waits for its stone to leave. It opens ${turn}.` : `Sealed now. It opens ${turn}.`
      : `Open now. It seals ${turn}.`;
    add('unstable', now);
  }
  const cut = neighbors.filter((to) => isSevered(measure, pos, to));
  if (cut.length) notes.push({ name: 'Severance', text: `${AFFLICTION_DEFS.severance.effect} (${cut.length === 1 ? 'one connection here' : `${cut.length} connections here`})` });
  return notes;
}

export interface ChallengeLine {
  name: string;
  text: string;
  count?: number;
}

/** What a Measure carries, as a title and plain lines: for the Workshop notice, the plate and the end record. */
export function challengeSummary(measure: MeasureChallenge): { title: string; tier: string; lines: ChallengeLine[] } {
  if (measure.kind === 'omen') {
    const tier = measure.tier ? TIER_NAMES[measure.tier] : 'Omen';
    const lines: ChallengeLine[] = measure.omens.map((id) => ({ name: OMEN_DEFS[id].name, text: omenRule(id, measure.pale) }));
    return { title: omenNames(measure.omens), tier: measure.omens.length > 1 ? `${tier}s, together` : tier, lines };
  }
  if (measure.kind === 'affliction') {
    const lines: ChallengeLine[] = [];
    const counted = (kind: AfflictionKind, count: number) => {
      if (count > 0) lines.push({ name: AFFLICTION_DEFS[kind].name, text: AFFLICTION_DEFS[kind].effect, count });
    };
    counted('sealed', measure.sealed.length);
    counted('severance', measure.severed.length);
    counted('dormant', measure.dormant.length);
    counted('binding', measure.bound.length);
    counted('insulated', measure.insulated.length);
    counted('fracture', measure.fracture.length);
    if (measure.seals.length) {
      lines.push({
        name: measure.seals.length === 1 ? 'Seal' : 'Seals',
        text: measure.seals.map((seal) => `${SEAL_DEFS[seal.kind].name}: ${SEAL_DEFS[seal.kind].condition}`).join(' '),
        count: measure.seals.length,
      });
    }
    counted('unstable', measure.unstable.length);
    const severity = measure.severity === 'minor' ? 'A minor Affliction' : measure.severity === 'moderate' ? 'A moderate Affliction' : 'A severe Affliction';
    return { title: severity, tier: 'Affliction', lines };
  }
  return { title: 'An ordinary Measure', tier: '', lines: [{ name: '', text: 'Nothing unusual has been recorded for it.' }] };
}

/** A compact name for the Measure's challenge, for the plate on the table. */
export function challengeLabel(measure: MeasureChallenge): string {
  if (measure.kind === 'omen') return omenNames(measure.omens);
  if (measure.kind === 'affliction') {
    return [...new Set(measure.afflictions)].map((kind) => AFFLICTION_DEFS[kind].name).join(' · ');
  }
  return '';
}
