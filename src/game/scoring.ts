import { CLASSIC, completeMillIds, millsSharePosition, winningColor, type BoardGeometry } from './board';
import { formationBonus, hasEnhancement, hasRelic, stoneSignature } from './defs';
import { balanceAmount, emptyPulse } from './instruments';
import { INTRINSIC_DEFS, innateAbility, intrinsicOf, readingOrder } from './intrinsic';
import type {
  ActionScore,
  BoardAchievement,
  Color,
  DirectFormation,
  EngravingHit,
  EngravingId,
  FlatBonus,
  FormationId,
  LineHighlight,
  MillBreakdown,
  MoneyGain,
  Multiplier,
  InstrumentId,
  InstrumentPulse,
  RelicId,
  ResonanceAward,
  RubyGain,
  Stone,
  StonePart,
  IntrinsicId,
} from './types';

export interface ScoreQuery {
  board: readonly (Stone | null)[];
  previousCompleted: readonly number[];
  scoredLines: readonly number[];
  relics: readonly RelicId[];
  millUpgrade: number;
  firstMillScored: boolean;
  action: 'place' | 'move';
  movedStoneId: string | null;
  placedStoneId?: string | null;
  engravings?: readonly (readonly EngravingId[])[];
  mastery?: Partial<Record<FormationId, number>>;
  spectrumAwarded?: boolean;
  ringsAwarded?: readonly boolean[];
  /** Omitted queries use the Classic board, so older fixtures stay on that geometry. */
  geometry?: BoardGeometry;
  /** Omitted queries score as if no instrument were carried. */
  instrument?: {
    id: InstrumentId;
    discovery: number;
    chimes: number;
    knowledge: number;
    wildIds: readonly string[];
  };
}

/**
 * Score every mill that became complete on this action.
 * Both mills of a double use the stone values already on the board.
 * Callers apply ruby upgrades and money after the totals are final.
 * Opening Move is a flat +30 on the action, added after mill multipliers.
 */
function geo(query: ScoreQuery): BoardGeometry {
  return query.geometry ?? CLASSIC;
}

export function evaluateTransition(query: ScoreQuery): ActionScore {
  const geometry = geo(query);
  const wildIds = query.instrument?.wildIds ?? [];
  const formed = completeMillIds(query.board, query.engravings, geometry, wildIds);
  const previous = new Set(query.previousCompleted);
  const fresh = formed.filter((id) => !previous.has(id));
  const double = fresh.length >= 2;
  const already = new Set(query.scoredLines);
  const occupied = query.board.reduce((count, stone) => count + (stone ? 1 : 0), 0);
  const relics = new Set<RelicId>();
  const money: MoneyGain[] = [];
  const rubyMap = new Map<string, number>();
  const innateMap = new Map<string, number>();
  const infusionMap = new Map<string, number>();
  const removed = new Set<string>();

  const astrolabe = astrolabeBonuses(query, fresh, already);
  const harmony = query.instrument?.id === 'balance' ? balanceAmount(query.board) : 0;
  const knowledge = query.instrument?.id === 'reckoner' ? query.instrument.knowledge : 0;

  const mills: MillBreakdown[] = fresh.map((millId) => {
    const line = geometry.mills[millId];
    const stones = line.map((position) => query.board[position]) as Stone[];
    const wilds = lineWilds(query, line);
    const color = winningColor(stones, wilds);
    if (!color) throw new Error(`Mill ${millId} was marked complete without a winning color.`);
    const reformed = already.has(millId);
    const hits: EngravingHit[] = [];
    const activated = activateMill(query, millId, line, stones, double, reformed, new Set(formed), hits);
    const formation = classifyMill(millId, fresh, formed, previous, already, geometry);
    const flats = flatBonuses(query, stones, occupied);
    const discovered = astrolabe.bonus.get(millId) ?? 0;
    if (discovered > 0) flats.push({ label: 'Astrolabe', amount: discovered });
    if (harmony > 0) flats.push({ label: 'Balance', amount: harmony });
    if (knowledge > 0) flats.push({ label: 'Reckoner', amount: knowledge });
    const bonus = formationBonus(formation, masteryLevel(query, formation));
    if (bonus !== 0) flats.push({ label: formationName(formation, fresh.length), amount: bonus });
    const alone = !formed.some((other) => other !== millId && millsSharePosition(millId, other, geometry));
    const multipliers = multiplierList(query, stones, occupied, double, reformed, alone);
    for (const flat of flats) {
      if (flat.relic) relics.add(flat.relic);
    }
    for (const mult of multipliers) relics.add(mult.relic);

    const parts = activated.parts;
    const stoneSum = parts.reduce((sum, part) => sum + part.amount, 0);
    const flatSum = flats.reduce((sum, flat) => sum + flat.amount, 0);
    const factor = multipliers.reduce((product, mult) => product * mult.factor, 1);
    const raw = stoneSum + flatSum;
    const total = Math.floor(raw * factor);

    money.push(...activated.money);
    for (const [stoneId, amount] of activated.growth) {
      rubyMap.set(stoneId, (rubyMap.get(stoneId) ?? 0) + amount);
    }
    for (const [stoneId, amount] of activated.innate) {
      innateMap.set(stoneId, (innateMap.get(stoneId) ?? 0) + amount);
    }
    for (const [stoneId, amount] of activated.infusion) {
      infusionMap.set(stoneId, (infusionMap.get(stoneId) ?? 0) + amount);
    }
    for (const id of activated.removed) removed.add(id);
    if (hasRelic(query.relics, 'merchants-coin') && !reformed) {
      relics.add('merchants-coin');
      money.push({ source: "Merchant's Coin", amount: 1, relic: 'merchants-coin' });
    }

    return {
      millId,
      color,
      parts,
      flats,
      multipliers,
      factor,
      hits,
      raw,
      total,
      reformed,
      formation,
    };
  });

  const achievements = fresh.length > 0 ? boardAchievements(query, formed, geometry) : [];
  const resonance = resolveResonance(query, mills, formed, previous, geometry);
  const aftershock = aftershockPoints(query, resonance);
  if (resonance.length > 0) {
    if (hasRelic(query.relics, 'perpetuity')) relics.add('perpetuity');
    if (hasRelic(query.relics, 'amplifier')) relics.add('amplifier');
    if (hasRelic(query.relics, 'ouroboric-echo') && mills.some((mill) => mill.reformed)) relics.add('ouroboric-echo');
    if (aftershock > 0) relics.add('aftershock');
  }
  const highlight = highlightLines(query, formed, mills, achievements, resonance, geometry);
  const instrument = instrumentPulse(query, fresh, formed, geometry, astrolabe.discovery);

  let openingMove = 0;
  if (mills.length > 0 && !query.firstMillScored && hasRelic(query.relics, 'opening-move')) {
    openingMove = 30;
    relics.add('opening-move');
  }

  const rubyGains: RubyGain[] = [
    ...[...rubyMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount })),
    ...[...innateMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount, label: 'Ruby' })),
  ];
  const infusionGains: RubyGain[] = [...infusionMap.entries()].map(([stoneId, amount]) => ({
    stoneId,
    amount,
  }));

  return {
    mills,
    openingMove,
    points:
      mills.reduce((sum, mill) => sum + mill.total, 0)
      + openingMove
      + achievements.reduce((sum, award) => sum + award.points, 0)
      + resonance.reduce((sum, award) => sum + award.points, 0)
      + aftershock
      + instrument.bonus,
    money,
    rubyGains,
    infusionGains,
    relics: [...relics],
    double,
    achievements,
    highlight,
    resonance,
    aftershock,
    instrument,
    removed: [...removed],
  };
}

function lineWilds(query: ScoreQuery, line: readonly number[]): boolean[] {
  const wildIds = query.instrument?.wildIds ?? [];
  return line.map((position) => {
    const stone = query.board[position];
    return marksAt(query, position).includes('prismatic') || (!!stone && wildIds.includes(stone.id));
  });
}

function astrolabeBonuses(
  query: ScoreQuery,
  fresh: readonly number[],
  already: ReadonlySet<number>,
): { bonus: Map<number, number>; discovery: number } {
  const bonus = new Map<number, number>();
  let discovery = query.instrument?.discovery ?? 0;
  if (query.instrument?.id !== 'astrolabe') return { bonus, discovery };
  for (const millId of fresh) {
    if (already.has(millId)) {
      discovery = 0;
      bonus.set(millId, 0);
    } else {
      bonus.set(millId, discovery);
      discovery += 10;
    }
  }
  return { bonus, discovery };
}

function instrumentPulse(
  query: ScoreQuery,
  fresh: readonly number[],
  formed: readonly number[],
  geometry: BoardGeometry,
  discovery: number,
): InstrumentPulse {
  const pulse = emptyPulse(query.instrument?.discovery ?? 0, query.instrument?.chimes ?? 0);
  if (!query.instrument) return pulse;
  if (query.instrument.id === 'astrolabe') pulse.discovery = discovery;
  if (query.instrument.id === 'carillon' && fresh.length > 0) {
    pulse.chimes = query.instrument.chimes + 1;
    if (pulse.chimes >= 3) {
      pulse.chimes = 0;
      pulse.label = 'Carillon';
      for (const millId of formed) {
        const line = geometry.mills[millId];
        const sum = line.reduce((total, pos) => total + (query.board[pos]?.baseValue ?? 0), 0);
        pulse.bonus += Math.floor(sum / 2);
        pulse.mills.push(millId);
      }
    }
  }
  if (query.instrument.id === 'prism' && fresh.length > 0) {
    pulse.note = 'A random stone in hand may turn wild.';
  }
  return pulse;
}

function masteryLevel(query: ScoreQuery, id: FormationId): number {
  return query.mastery?.[id] ?? 1;
}

export function simultaneousName(count: number): string {
  const names = ['', '', 'Double Mill', 'Triple Mill', 'Quadruple Mill', 'Quintuple Mill', 'Sextuple Mill', 'Septuple Mill', 'Octuple Mill'];
  return names[count] ?? `${count}-Mill`;
}

export function simultaneousShout(count: number): string {
  return simultaneousName(count).toUpperCase();
}

function formationName(id: DirectFormation, count = 2): string {
  if (id === 'simple') return 'Simple Mill';
  if (id === 'double') return simultaneousName(count);
  if (id === 'linked') return 'Linked Mill';
  return 'Restoration';
}

function classifyMill(
  millId: number,
  fresh: readonly number[],
  formed: readonly number[],
  previous: ReadonlySet<number>,
  scored: ReadonlySet<number>,
  geometry: BoardGeometry,
): DirectFormation {
  if (fresh.length >= 2) return 'double';
  if (scored.has(millId)) return 'restoration';
  const linked = formed.some(
    (other) => other !== millId && previous.has(other) && millsSharePosition(millId, other, geometry),
  );
  return linked ? 'linked' : 'simple';
}

function boardAchievements(query: ScoreQuery, formed: readonly number[], geometry: BoardGeometry): BoardAchievement[] {
  const awards: BoardAchievement[] = [];
  if (!query.spectrumAwarded && spectrumColors(query, formed, geometry)) {
    awards.push({ id: 'spectrum', points: formationBonus('spectrum', masteryLevel(query, 'spectrum')) });
  }
  formedRings(formed, geometry).forEach((ring) => {
    if (query.ringsAwarded?.[ring]) return;
    awards.push({
      id: 'perfect-ring',
      ring,
      points: formationBonus('perfect-ring', masteryLevel(query, 'perfect-ring')),
    });
  });
  return awards;
}

function spectrumColors(query: ScoreQuery, formed: readonly number[], geometry: BoardGeometry): boolean {
  const colors = new Set<Color>();
  for (const millId of formed) {
    const color = lineColor(query, millId, geometry);
    if (color) colors.add(color);
  }
  return colors.has('red') && colors.has('blue') && colors.has('green');
}

function formedRings(formed: readonly number[], geometry: BoardGeometry): number[] {
  const standing = new Set(formed);
  const rings: number[] = [];
  geometry.rings.forEach((sides, ring) => {
    if (sides.every((id) => standing.has(id))) rings.push(ring);
  });
  return rings;
}

function lineColor(query: ScoreQuery, millId: number, geometry: BoardGeometry): Color | null {
  const line = geometry.mills[millId];
  const stones = line.map((position) => query.board[position]);
  return winningColor(stones, lineWilds(query, line));
}

function highlightLines(
  query: ScoreQuery,
  formed: readonly number[],
  mills: readonly MillBreakdown[],
  achievements: readonly BoardAchievement[],
  resonance: readonly ResonanceAward[],
  geometry: BoardGeometry,
): LineHighlight[] {
  const lines = new Map<number, Color>();
  for (const mill of mills) lines.set(mill.millId, mill.color);
  const spectrum = achievements.some((award) => award.id === 'spectrum');
  const rings = new Set(
    achievements.filter((award) => award.id === 'perfect-ring' && award.ring != null).map((award) => award.ring as number),
  );
  const extra: number[] = [];
  if (spectrum) extra.push(...formed);
  for (const ring of rings) extra.push(...geometry.rings[ring]);
  for (const award of resonance) extra.push(award.millId);
  for (const millId of extra) {
    if (lines.has(millId)) continue;
    const color = lineColor(query, millId, geometry);
    if (color) lines.set(millId, color);
  }
  return [...lines.entries()].map(([millId, color]) => ({ millId, color }));
}

function marksAt(query: ScoreQuery, position: number): readonly EngravingId[] {
  return query.engravings?.[position] ?? [];
}

interface MillActivation {
  parts: StonePart[];
  money: MoneyGain[];
  /** Acquired Growth, +2 per scoring activation. */
  growth: Map<string, number>;
  /** Innate Ruby, +5 per scoring activation. */
  innate: Map<string, number>;
  infusion: Map<string, number>;
  removed: string[];
}

function activateMill(
  query: ScoreQuery,
  millId: number,
  line: readonly number[],
  stones: readonly Stone[],
  double: boolean,
  reformed: boolean,
  formed: ReadonlySet<number>,
  hits: EngravingHit[],
): MillActivation {
  const geometry = geo(query);
  const order = readingOrder(line, geometry.points);
  const ordered = order.map((position) => ({
    position,
    stone: stones[line.indexOf(position)],
  }));
  const pending = ordered.map((_, index) => ({ index, retrigger: false }));
  const parts: StonePart[] = [];
  const money: MoneyGain[] = [];
  const growth = new Map<string, number>();
  const innate = new Map<string, number>();
  const infusion = new Map<string, number>();
  const removed: string[] = [];
  const voids = ordered.filter((entry) => intrinsicOf(entry.stone) === 'void').length;

  for (let cursor = 0; cursor < pending.length; cursor++) {
    const act = pending[cursor];
    const current = ordered[act.index];
    const previous = act.index > 0 ? ordered[act.index - 1].stone : null;
    const resolved = innateAbility(current.stone, previous);
    const direct = contribute(query, current.stone, current.position, {
      ability: resolved.ability,
      copied: resolved.copied,
      engravings: !act.retrigger,
      double,
      reformed,
      formed,
      voids,
      retrigger: act.retrigger,
      millId,
    }, hits);
    parts.push(direct.part);
    money.push(...direct.money);
    addGain(growth, current.stone.id, direct.growth);
    addGain(innate, current.stone.id, direct.innate);
    addGain(infusion, current.stone.id, direct.infusion);
    if (resolved.ability === 'ember') {
      const again = contribute(query, current.stone, current.position, {
        ability: resolved.ability,
        copied: resolved.copied,
        engravings: false,
        double,
        reformed,
        formed,
        voids,
        retrigger: act.retrigger,
        millId,
      }, hits);
      again.part.notes.unshift('Ember again');
      parts.push(again.part);
      money.push(...again.money);
      addGain(growth, current.stone.id, again.growth);
      addGain(innate, current.stone.id, again.innate);
      if (!removed.includes(current.stone.id)) removed.push(current.stone.id);
    }
    if (resolved.ability === 'eternal' && !act.retrigger) {
      const extra = ordered
        .map((_, index) => index)
        .filter((index) => index !== act.index)
        .map((index) => ({ index, retrigger: true }));
      pending.splice(cursor + 1, 0, ...extra);
    }
  }

  return { parts, money, growth, innate, infusion, removed };
}

function addGain(map: Map<string, number>, id: string, amount: number): void {
  if (amount > 0) map.set(id, (map.get(id) ?? 0) + amount);
}

interface Contribution {
  ability: IntrinsicId | null;
  copied: boolean;
  engravings: boolean;
  double: boolean;
  reformed: boolean;
  formed: ReadonlySet<number>;
  voids: number;
  retrigger: boolean;
  millId: number;
}

function contribute(
  query: ScoreQuery,
  stone: Stone,
  position: number,
  context: Contribution,
  hits: EngravingHit[],
): { part: StonePart; money: MoneyGain[]; growth: number; innate: number; infusion: number } {
  let amount = stone.baseValue;
  const notes: string[] = [`Base ${stone.baseValue}`];
  const marks = marksAt(query, position);
  const movedHere = query.action === 'move' && query.movedStoneId === stone.id;
  const placedHere = query.action === 'place' && query.placedStoneId === stone.id;
  if (context.copied && context.ability) notes.push(`Mirrors ${INTRINSIC_DEFS[context.ability].name}`);
  if (context.retrigger) notes.push('Retrigger');

  if (hasEnhancement(stone, 'mercury') && movedHere) {
    amount += 30;
    notes.push('Moved +30');
  }
  if (hasEnhancement(stone, 'emerald')) {
    const vacant = (geo(query).neighbors[position] ?? []).filter((neighbor) => query.board[neighbor] == null).length;
    if (vacant > 0) {
      amount += 5 * vacant;
      notes.push(`Open sides +${5 * vacant}`);
    }
  }
  if (hasEnhancement(stone, 'sapphire') && !reformedLine(context)) {
    amount += 15;
    notes.push('New line +15');
  }

  if (context.engravings) {
    if (marks.includes('empowered')) {
      amount += 20;
      notes.push('Empowered +20');
      hits.push({ position, id: 'empowered' });
    }
    if (marks.includes('momentum') && movedHere) {
      amount += 30;
      notes.push('Momentum +30');
      hits.push({ position, id: 'momentum' });
    }
    if (marks.includes('foundation') && placedHere) {
      amount += 40;
      notes.push('Foundation +40');
      hits.push({ position, id: 'foundation' });
    }
    if (marks.includes('discovery') && !reformedLine(context)) {
      amount += 30;
      notes.push('Discovery +30');
      hits.push({ position, id: 'discovery' });
    }
    if (marks.includes('gilded')) hits.push({ position, id: 'gilded' });
    if (marks.includes('infusion')) hits.push({ position, id: 'infusion' });
    if (marks.includes('prismatic') && !hasEnhancement(stone, 'prism') && stone.color !== 'prismatic') {
      hits.push({ position, id: 'prismatic' });
    }
  }

  if (context.ability === 'crown' && standingMills(query, position, context.formed) >= 2) {
    amount *= 2;
    notes.push('Crown ×2');
  }
  if (context.ability === 'void' && voidAlone(stone, context.voids)) {
    amount *= 3;
    notes.push('Void ×3');
  }
  if (hasEnhancement(stone, 'crown') && context.double) {
    amount *= 2;
    notes.push('Sovereign ×2');
  }
  if (context.engravings && marks.includes('royal')) {
    amount *= 2;
    notes.push('Royal ×2');
    hits.push({ position, id: 'royal' });
  }

  const money: MoneyGain[] = [];
  if (context.ability === 'gold') {
    money.push({ source: 'Gold', amount: 1, stoneId: stone.id, position });
  }
  if (hasEnhancement(stone, 'golden')) {
    money.push({ source: 'Gilded', amount: 1, stoneId: stone.id, position });
  }
  let infusion = 0;
  if (context.engravings && marks.includes('gilded')) {
    money.push({ source: 'Gilded', amount: 1, stoneId: stone.id, position });
  }
  if (context.engravings && marks.includes('infusion')) infusion = 2;

  return {
    part: {
      stoneId: stone.id,
      position,
      type: stone.type,
      color: stone.color,
      amount,
      notes,
    },
    money,
    growth: hasEnhancement(stone, 'ruby') ? 2 : 0,
    innate: context.ability === 'ruby' ? 5 : 0,
    infusion,
  };
}

function reformedLine(context: Contribution): boolean {
  return context.reformed;
}

function standingMills(query: ScoreQuery, position: number, formed: ReadonlySet<number>): number {
  return (geo(query).millsAt[position] ?? []).filter((id) => formed.has(id)).length;
}

function voidAlone(stone: Stone, voids: number): boolean {
  return intrinsicOf(stone) === 'void' ? voids === 1 : voids === 0;
}

function flatBonuses(query: ScoreQuery, stones: Stone[], occupied: number): FlatBonus[] {
  const flats: FlatBonus[] = [];
  if (query.millUpgrade > 0) {
    flats.push({ label: 'Mill cut', amount: query.millUpgrade });
  }
  if (hasRelic(query.relics, 'master-mason')) {
    flats.push({ label: 'Master Mason', amount: 15, relic: 'master-mason' });
  }
  if (hasRelic(query.relics, 'traveler') && query.action === 'move') {
    flats.push({ label: 'Traveler', amount: 15, relic: 'traveler' });
  }
  if (hasRelic(query.relics, 'alchemists-eye') && stones.some((stone) => hasEnhancement(stone, 'prism'))) {
    flats.push({ label: "Alchemist's Eye", amount: 20, relic: 'alchemists-eye' });
  }
  if (hasRelic(query.relics, 'architects-seal') && query.scoredLines.length > 0) {
    flats.push({
      label: "Architect's Seal",
      amount: 10 * query.scoredLines.length,
      relic: 'architects-seal',
    });
  }
  if (hasRelic(query.relics, 'the-hermit')) {
    const vacant = query.board.length - occupied;
    if (vacant > 0) flats.push({ label: 'The Hermit', amount: vacant * 3, relic: 'the-hermit' });
  }
  return flats;
}

function multiplierList(
  query: ScoreQuery,
  stones: Stone[],
  occupied: number,
  double: boolean,
  reformed: boolean,
  alone: boolean,
): Multiplier[] {
  const multipliers: Multiplier[] = [];
  if (reformed && hasRelic(query.relics, 'ouroboros')) {
    multipliers.push({ label: 'Ouroboros', factor: 2, relic: 'ouroboros' });
  }
  if (double && hasRelic(query.relics, 'twin-crown')) {
    multipliers.push({ label: 'Twin Crown', factor: 3, relic: 'twin-crown' });
  }
  const kinds = new Set(stones.map((stone) => stoneSignature(stone)));
  if (kinds.size === 1 && hasRelic(query.relics, 'brotherhood')) {
    multipliers.push({ label: 'Brotherhood', factor: 2, relic: 'brotherhood' });
  }
  if (kinds.size === 3 && hasRelic(query.relics, 'communion')) {
    multipliers.push({ label: 'Communion', factor: 2, relic: 'communion' });
  }
  if (occupied <= 5 && hasRelic(query.relics, 'empty-throne')) {
    multipliers.push({ label: 'Empty Throne', factor: 2, relic: 'empty-throne' });
  }
  if (alone && hasRelic(query.relics, 'isolation')) {
    multipliers.push({ label: 'Isolation', factor: 2, relic: 'isolation' });
  }
  return multipliers;
}

function resolveResonance(
  query: ScoreQuery,
  mills: readonly MillBreakdown[],
  formed: readonly number[],
  previous: ReadonlySet<number>,
  geometry: BoardGeometry,
): ResonanceAward[] {
  const echo = hasRelic(query.relics, 'ouroboric-echo');
  const recipients = new Map<number, ResonanceAward>();
  for (const source of mills) {
    const pulse = sourcePulse(source, echo);
    if (pulse == null || pulse <= 0) continue;
    const retention = globalRetention(query, source.formation);
    const reached = propagate(query, source.millId, pulse, retention, formed, previous, geometry);
    for (const award of reached) {
      const current = recipients.get(award.millId);
      if (
        !current
        || award.points > current.points
        || (award.points === current.points && award.sourceId < current.sourceId)
      ) {
        recipients.set(award.millId, award);
      }
    }
  }
  return [...recipients.values()].sort((a, b) => a.distance - b.distance || a.millId - b.millId);
}

function sourcePulse(source: MillBreakdown, echo: boolean): number | null {
  if (source.reformed && !echo) return null;
  if (source.reformed) return Math.floor(source.total / 2);
  return source.total;
}

function globalRetention(query: ScoreQuery, formation: DirectFormation): number {
  const level = masteryLevel(query, formation);
  let retention = Math.min(100, 50 + Math.max(0, level - 1) * 5);
  if (hasRelic(query.relics, 'perpetuity')) retention = Math.max(retention, 100);
  if (hasRelic(query.relics, 'amplifier')) retention += 20;
  return retention;
}

function propagate(
  query: ScoreQuery,
  sourceId: number,
  pulse: number,
  retention: number,
  formed: readonly number[],
  previous: ReadonlySet<number>,
  geometry: BoardGeometry,
): ResonanceAward[] {
  const neighbors = millNeighbors(formed, geometry);
  const distance = new Map<number, number>([[sourceId, 0]]);
  const queue = [sourceId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const next = (neighbors.get(current) ?? []).filter((id) => !distance.has(id));
    for (const id of next) {
      distance.set(id, (distance.get(current) ?? 0) + 1);
      queue.push(id);
    }
  }

  interface Arrival {
    points: number;
    from: number;
    retention: number;
    position: number;
    conductor: boolean;
    seal: boolean;
  }
  const arrival = new Map<number, Arrival>();
  const nodes = [...distance.keys()]
    .filter((id) => id !== sourceId)
    .sort((a, b) => (distance.get(a) ?? 0) - (distance.get(b) ?? 0) || a - b);
  for (const node of nodes) {
    const depth = distance.get(node) ?? 0;
    let best: Arrival | null = null;
    const previousNodes = (neighbors.get(node) ?? []).filter((id) => distance.get(id) === depth - 1);
    for (const from of previousNodes) {
      const incoming = from === sourceId ? pulse : arrival.get(from)?.points;
      if (incoming == null || incoming <= 0) continue;
      const hop = transmit(query, incoming, from, node, retention, geometry);
      if (hop.points <= 0) continue;
      if (!best || hop.points > best.points || (hop.points === best.points && from < best.from)) {
        best = { ...hop, from };
      }
    }
    if (best) arrival.set(node, best);
  }

  const awards: ResonanceAward[] = [];
  for (const [millId, hop] of arrival) {
    if (!previous.has(millId) || hop.points <= 0) continue;
    const path = [millId];
    let cursor = millId;
    while (cursor !== sourceId) {
      const step = arrival.get(cursor);
      if (!step) break;
      cursor = step.from;
      path.push(cursor);
    }
    path.reverse();
    const color = lineColor(query, millId, geometry) ?? 'red';
    awards.push({
      millId,
      sourceId,
      distance: distance.get(millId) ?? path.length - 1,
      points: hop.points,
      path,
      retention: hop.retention,
      position: hop.position,
      conductor: hop.conductor,
      seal: hop.seal,
      color,
    });
  }
  return awards;
}

function millNeighbors(formed: readonly number[], geometry: BoardGeometry): Map<number, number[]> {
  const neighbors = new Map<number, number[]>();
  for (const id of formed) neighbors.set(id, []);
  for (let i = 0; i < formed.length; i++) {
    for (let j = i + 1; j < formed.length; j++) {
      const a = formed[i];
      const b = formed[j];
      if (!millsSharePosition(a, b, geometry)) continue;
      neighbors.get(a)?.push(b);
      neighbors.get(b)?.push(a);
    }
  }
  for (const list of neighbors.values()) list.sort((a, b) => a - b);
  return neighbors;
}

function transmit(
  query: ScoreQuery,
  incoming: number,
  from: number,
  to: number,
  retention: number,
  geometry: BoardGeometry,
): { points: number; retention: number; position: number; conductor: boolean; seal: boolean } {
  const position = geometry.mills[from].find((pos) => geometry.mills[to].includes(pos)) ?? 0;
  const marks = marksAt(query, position);
  const conductor = marks.includes('conductor');
  const seal = marks.includes('amplifying-seal');
  const used = retention + (conductor ? 15 : 0);
  const retained = Math.floor((incoming * used) / 100);
  return {
    points: retained + (seal ? 30 : 0),
    retention: used,
    position,
    conductor,
    seal,
  };
}

function aftershockPoints(query: ScoreQuery, resonance: readonly ResonanceAward[]): number {
  if (!hasRelic(query.relics, 'aftershock') || resonance.length === 0) return 0;
  const farthest = resonance.reduce((best, award) => {
    if (award.distance > best.distance) return award;
    if (award.distance === best.distance && award.millId < best.millId) return award;
    return best;
  });
  return farthest.points;
}
