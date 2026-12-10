import { CLASSIC, completeMillIds, isOrdinaryColor, isWildStone, millsSharePosition, winningColor, type BoardGeometry } from './board';
import { DIRECT_FORMATIONS, enhancementsOf, formationBonus, hasEnhancement, hasRelic, sharesInscription, stoneSignature } from './defs';
import { balanceAmount, emptyPulse } from './instruments';
import { INTRINSIC_DEFS, innateAbility, intrinsicOf, readingOrder } from './intrinsic';
import { pack, publish, toBig } from './points';
import type {
  ActionScore,
  BoardAchievement,
  DirectFormation,
  EngravingHit,
  EngravingId,
  FlatBonus,
  FormationId,
  LineHighlight,
  MillBreakdown,
  MillColor,
  MoneyGain,
  Multiplier,
  InstrumentId,
  InstrumentPulse,
  OrdinaryColor,
  RelicId,
  ResonanceAward,
  RubyGain,
  ScoreAftermath,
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
  /** Snapshot fields. Omitted queries behave as an empty round memory. */
  money?: number;
  hand?: readonly Stone[];
  collection?: readonly Stone[];
  tenure?: readonly number[];
  reservoir?: readonly number[];
  seal?: readonly (OrdinaryColor | null)[];
  cast?: readonly string[];
  seen?: readonly FormationId[];
  ninth?: boolean;
  echo?: readonly boolean[];
  amber?: readonly string[];
  jasper?: readonly string[];
  topaz?: readonly string[];
  mint?: readonly OrdinaryColor[];
  lastAction?: 'place' | 'move' | null;
  rings?: readonly number[];
  sanctuary?: readonly boolean[];
  secondLife?: boolean;
}

/**
 * One direct action scores in this order:
 * board after the action, new lines, formation, snapshot, stone contributions,
 * individual flats, individual multipliers, explicit retriggers, mill flats,
 * mill multipliers, resonance, independent bonuses, then deferred growth.
 * Retriggers do not enqueue further retriggers. Resonance visits each mill once.
 */
function geo(query: ScoreQuery): BoardGeometry {
  return query.geometry ?? CLASSIC;
}

export function emptyActionScore(): ActionScore {
  return {
    mills: [],
    openingMove: 0,
    points: 0,
    exact: '0',
    money: [],
    rubyGains: [],
    infusionGains: [],
    relics: [],
    double: false,
    achievements: [],
    highlight: [],
    resonance: [],
    aftershock: 0,
    instrument: emptyPulse(),
    removed: [],
    spared: [],
    returned: [],
    bonuses: [],
    returning: null,
    aftermath: emptyAftermath(0, 0),
  };
}

export function evaluateTransition(query: ScoreQuery): ActionScore {
  const geometry = geo(query);
  const wildIds = query.instrument?.wildIds ?? [];
  const trinity = hasRelic(query.relics, 'trinity');
  const formed = completeMillIds(query.board, query.engravings, geometry, wildIds, trinity);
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
  const removed: string[] = [];
  const sparks: Spark[] = [];
  const echoSpent = new Set<number>((query.echo ?? []).map((_, index) => (query.echo?.[index] ? index : -1)).filter((index) => index >= 0));
  const amberUsed = new Set(query.amber ?? []);
  const jasperUsed = new Set(query.jasper ?? []);
  const amberGains: RubyGain[] = [];
  const jasperGains: RubyGain[] = [];
  const rosetta = hasRelic(query.relics, 'the-rosetta-stone');
  const prodigies = prodigyIds(query);
  const collection = query.collection ?? query.board.filter((stone): stone is Stone => stone != null);

  const astrolabe = astrolabeBonuses(query, fresh, already);
  const harmony = query.instrument?.id === 'balance' ? balanceAmount(query.board) : 0;
  const knowledge = query.instrument?.id === 'reckoner' ? query.instrument.knowledge : 0;

  const millExacts: bigint[] = [];
  const mills: MillBreakdown[] = fresh.map((millId) => {
    const line = geometry.mills[millId];
    const stones = line.map((position) => query.board[position]) as Stone[];
    const wilds = lineWilds(query, line);
    const color = winningColor(stones, wilds, trinity);
    if (!color) throw new Error(`Mill ${millId} was marked complete without a winning color.`);
    const reformed = already.has(millId);
    const hits: EngravingHit[] = [];
    const formation = classifyMill(millId, fresh, formed, previous, already, geometry);
    const alone = !formed.some((other) => other !== millId && millsSharePosition(millId, other, geometry));
    const activated = activateMill(query, millId, line, stones, color, formation, double, reformed, alone, new Set(formed), prodigies, hits, echoSpent, sparks);
    const flats = flatBonuses(query, stones, line, color, occupied, formed, millId, collection);
    const discovered = astrolabe.bonus.get(millId) ?? 0;
    if (discovered > 0) flats.push({ label: 'Astrolabe', amount: discovered });
    if (harmony > 0) flats.push({ label: 'Balance', amount: harmony });
    if (knowledge > 0) flats.push({ label: 'Reckoner', amount: knowledge });
    const level = masteryLevel(query, formation);
    const bonus = formationBonus(formation, level, rosetta);
    if (bonus !== 0) flats.push({ label: formationName(formation, fresh.length), amount: bonus });
    if (rosetta && bonus !== formationBonus(formation, level)) relics.add('the-rosetta-stone');
    const multipliers = multiplierList(query, stones, line, occupied, double, reformed, alone, formation, wilds, collection.length);
    remember(relics, flats, multipliers);

    const parts = activated.parts;
    const stoneExact = parts.reduce((sum, part) => sum + toBig(part.exact ?? part.amount), 0n);
    const flatSum = flats.reduce((sum, flat) => sum + flat.amount, 0);
    const factor = multipliers.reduce((product, mult) => product * mult.factor, 1);
    const rawExact = stoneExact + BigInt(flatSum);
    const totalExact = rawExact * BigInt(factor);
    millExacts.push(totalExact);

    money.push(...activated.money);
    for (const [stoneId, amount] of activated.growth) rubyMap.set(stoneId, (rubyMap.get(stoneId) ?? 0) + amount);
    for (const [stoneId, amount] of activated.innate) innateMap.set(stoneId, (innateMap.get(stoneId) ?? 0) + amount);
    for (const [stoneId, amount] of activated.infusion) infusionMap.set(stoneId, (infusionMap.get(stoneId) ?? 0) + amount);
    for (const id of activated.removed) if (!removed.includes(id)) removed.push(id);
    for (const id of activated.relics) relics.add(id);
    noteGrowth(query, stones, formation, amberUsed, jasperUsed, amberGains, jasperGains);
    if (hasRelic(query.relics, 'merchants-coin') && !reformed) {
      relics.add('merchants-coin');
      money.push({ source: "Merchant's Coin", amount: 1, relic: 'merchants-coin' });
    }

    const rawPacked = pack(rawExact);
    const totalPacked = pack(totalExact);
    return {
      millId,
      color,
      parts,
      flats,
      multipliers,
      factor,
      hits,
      raw: rawPacked.n,
      total: totalPacked.n,
      exact: totalPacked.exact,
      reformed,
      formation,
    };
  });

  const minted = new Set(query.mint ?? []);
  for (const mill of mills) {
    if (!isOrdinaryColor(mill.color) || minted.has(mill.color)) continue;
    if (!hasRelic(query.relics, 'the-mint')) continue;
    minted.add(mill.color);
    relics.add('the-mint');
    money.push({ source: 'The Mint', amount: 2, relic: 'the-mint' });
  }

  const achievements = fresh.length > 0 ? boardAchievements(query, formed, geometry, rosetta, relics) : [];
  const resonance = resolveResonance(query, mills, formed, previous, geometry, double, relics, money);
  const roadExact = resonance.reduce((sum, award) => sum + BigInt(award.road), 0n);
  const aftershockExact = aftershockValue(query, resonance);
  const aftershock = publish(aftershockExact);
  if (resonance.length > 0) {
    if (hasRelic(query.relics, 'perpetuity')) relics.add('perpetuity');
    if (hasRelic(query.relics, 'amplifier')) relics.add('amplifier');
    if (hasRelic(query.relics, 'ouroboric-echo') && mills.some((mill) => mill.reformed)) relics.add('ouroboric-echo');
    if (aftershock > 0) relics.add('aftershock');
    if (roadExact > 0n) relics.add('the-long-road');
  }

  const bonuses: FlatBonus[] = [];
  const ninth = ninthBell(query, fresh, formed, geometry, bonuses, relics);
  const returning = returningNote(query, resonance, geometry, new Set(formed), bonuses, relics, money, rubyMap, innateMap, sparks);
  const pact = spectrumPact(query, achievements, relics);

  let openingMove = 0;
  if (mills.length > 0 && !query.firstMillScored && hasRelic(query.relics, 'opening-move')) {
    openingMove = 30;
    relics.add('opening-move');
  }

  const rubyGains: RubyGain[] = [
    ...[...rubyMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount })),
    ...[...innateMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount, label: 'Ruby' })),
  ];
  const infusionGains: RubyGain[] = [...infusionMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount }));
  const split = splitRemoval(query, removed);
  const highlight = highlightLines(query, formed, mills, achievements, resonance, geometry);
  const instrument = instrumentPulse(query, fresh, formed, geometry, astrolabe.discovery);

  let exact = millExacts.reduce((sum, total) => sum + total, 0n);
  exact += BigInt(openingMove);
  exact += BigInt(achievements.reduce((sum, award) => sum + award.points, 0));
  exact += resonance.reduce((sum, award) => sum + toBig(award.exact ?? award.points), 0n);
  exact += roadExact;
  exact += aftershockExact;
  exact += BigInt(instrument.bonus);
  exact += BigInt(bonuses.reduce((sum, bonus) => sum + bonus.amount, 0));
  const packed = pack(exact);
  const aftermath = buildAftermath(query, geometry, mills, achievements, echoSpent, sparks, amberGains, jasperGains, money, minted, pact, ninth, split);

  return {
    mills,
    openingMove,
    points: packed.n,
    exact: packed.exact,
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
    removed: split.ashes,
    spared: split.spared,
    returned: split.returned,
    bonuses,
    returning,
    aftermath,
  };
}

function remember(relics: Set<RelicId>, flats: readonly FlatBonus[], multipliers: readonly Multiplier[]): void {
  for (const flat of flats) if (flat.relic) relics.add(flat.relic);
  for (const mult of multipliers) relics.add(mult.relic);
}

function emptyAftermath(points: number, mills: number): ScoreAftermath {
  return {
    echo: [],
    crucible: [],
    amber: [],
    jasper: [],
    topaz: [],
    mint: [],
    pact: null,
    rings: [],
    seen: [],
    cast: Array.from({ length: mills }, () => ''),
    scoringAction: null,
    reservoir: Array.from({ length: points }, () => 0),
    seal: Array.from({ length: points }, () => null),
    sanctuary: Array.from({ length: points }, () => false),
    secondLife: false,
    ninth: false,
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

function boardAchievements(
  query: ScoreQuery,
  formed: readonly number[],
  geometry: BoardGeometry,
  rosetta: boolean,
  relics: Set<RelicId>,
): BoardAchievement[] {
  const awards: BoardAchievement[] = [];
  if (!query.spectrumAwarded && spectrumColors(query, formed, geometry)) {
    const level = masteryLevel(query, 'spectrum');
    const points = formationBonus('spectrum', level, rosetta);
    if (rosetta && points !== formationBonus('spectrum', level)) relics.add('the-rosetta-stone');
    awards.push({ id: 'spectrum', points });
  }
  const order = [...(query.rings ?? [])];
  const freshRings = formedRings(formed, geometry)
    .filter((ring) => !query.ringsAwarded?.[ring])
    .sort((a, b) => a - b);
  const level = masteryLevel(query, 'perfect-ring');
  const base = formationBonus('perfect-ring', level, rosetta);
  if (rosetta && freshRings.length > 0 && base !== formationBonus('perfect-ring', level)) relics.add('the-rosetta-stone');
  const crowned = hasRelic(query.relics, 'crown-of-rings');
  for (const ring of freshRings) {
    const place = order.length + 1;
    order.push(ring);
    const points = crowned ? base * place : base;
    if (crowned && place > 1) relics.add('crown-of-rings');
    awards.push({ id: 'perfect-ring', ring, points });
  }
  return awards;
}

function spectrumColors(query: ScoreQuery, formed: readonly number[], geometry: BoardGeometry): boolean {
  const colors = new Set<MillColor>();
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

function lineColor(query: ScoreQuery, millId: number, geometry: BoardGeometry): MillColor | null {
  const line = geometry.mills[millId];
  const stones = line.map((position) => query.board[position]);
  return winningColor(stones, lineWilds(query, line), hasRelic(query.relics, 'trinity'));
}

function highlightLines(
  query: ScoreQuery,
  formed: readonly number[],
  mills: readonly MillBreakdown[],
  achievements: readonly BoardAchievement[],
  resonance: readonly ResonanceAward[],
  geometry: BoardGeometry,
): LineHighlight[] {
  const lines = new Map<number, MillColor>();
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

interface Spark {
  stoneId: string;
  position: number;
}

interface MillActivation {
  parts: StonePart[];
  money: MoneyGain[];
  growth: Map<string, number>;
  innate: Map<string, number>;
  infusion: Map<string, number>;
  removed: string[];
  relics: RelicId[];
}

interface Activation {
  index: number;
  retrigger: boolean;
  source: 'direct' | 'eternal' | 'echo';
}

function activateMill(
  query: ScoreQuery,
  millId: number,
  line: readonly number[],
  stones: readonly Stone[],
  color: MillColor,
  formation: DirectFormation,
  double: boolean,
  reformed: boolean,
  alone: boolean,
  formed: ReadonlySet<number>,
  prodigies: ReadonlySet<string>,
  hits: EngravingHit[],
  echoSpent: Set<number>,
  sparks: Spark[],
): MillActivation {
  const geometry = geo(query);
  const order = readingOrder(line, geometry.points);
  const ordered = order.map((position) => ({
    position,
    stone: stones[line.indexOf(position)],
  }));
  const pending: Activation[] = ordered.map((_, index) => ({ index, retrigger: false, source: 'direct' }));
  const parts: StonePart[] = [];
  const money: MoneyGain[] = [];
  const growth = new Map<string, number>();
  const innate = new Map<string, number>();
  const infusion = new Map<string, number>();
  const removed: string[] = [];
  const triggered = new Set<RelicId>();
  const voids = ordered.filter((entry) => intrinsicOf(entry.stone) === 'void').length;
  const copies = hasRelic(query.relics, 'the-last-word') ? 2 : 1;
  const hall = hasRelic(query.relics, 'hall-of-mirrors');

  for (let cursor = 0; cursor < pending.length; cursor++) {
    const act = pending[cursor];
    const current = ordered[act.index];
    const previous = act.index > 0 ? ordered[act.index - 1].stone : null;
    const next = act.index + 1 < ordered.length ? ordered[act.index + 1].stone : null;
    const resolved = innateAbility(current.stone, previous, next, hall);
    const direct = contribute(query, current.stone, current.position, stones, {
      ability: resolved.ability,
      copied: resolved.copied,
      engravings: !act.retrigger,
      double,
      reformed,
      formed,
      voids,
      retrigger: act.retrigger,
      source: act.source,
      lethal: true,
      millId,
      color,
      formation,
      alone,
      prodigies,
    }, hits);
    parts.push(direct.part);
    money.push(...direct.money);
    for (const id of direct.relics) triggered.add(id);
    addGain(growth, current.stone.id, direct.growth);
    addGain(innate, current.stone.id, direct.innate);
    addGain(infusion, current.stone.id, direct.infusion);
    if (act.retrigger) sparks.push({ stoneId: current.stone.id, position: current.position });
    if (resolved.ability === 'ember') {
      const again = contribute(query, current.stone, current.position, stones, {
        ability: resolved.ability,
        copied: resolved.copied,
        engravings: false,
        double,
        reformed,
        formed,
        voids,
        retrigger: true,
        source: 'direct',
        lethal: true,
        millId,
        color,
        formation,
        alone,
        prodigies,
      }, hits);
      again.part.notes.unshift('Ember again');
      parts.push(again.part);
      money.push(...again.money);
      for (const id of again.relics) triggered.add(id);
      addGain(growth, current.stone.id, again.growth);
      addGain(innate, current.stone.id, again.innate);
      sparks.push({ stoneId: current.stone.id, position: current.position });
      if (!removed.includes(current.stone.id)) removed.push(current.stone.id);
    }
    if (!act.retrigger && resolved.ability === 'eternal') {
      const extra = ordered
        .map((_, index) => index)
        .filter((index) => index !== act.index)
        .map((index) => ({ index, retrigger: true, source: 'eternal' as const }));
      for (let copy = 0; copy < copies; copy++) pending.splice(cursor + 1, 0, ...extra);
    }
    if (!act.retrigger && marksAt(query, current.position).includes('echo') && !echoSpent.has(current.position)) {
      echoSpent.add(current.position);
      pending.splice(cursor + 1, 0, { index: act.index, retrigger: true, source: 'echo' });
    }
  }

  return { parts, money, growth, innate, infusion, removed, relics: [...triggered] };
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
  source: Activation['source'];
  lethal: boolean;
  millId: number;
  color: MillColor;
  formation: DirectFormation;
  alone: boolean;
  prodigies: ReadonlySet<string>;
}

function contribute(
  query: ScoreQuery,
  stone: Stone,
  position: number,
  stones: readonly Stone[],
  context: Contribution,
  hits: EngravingHit[],
): { part: StonePart; money: MoneyGain[]; growth: number; innate: number; infusion: number; relics: RelicId[] } {
  let exact = BigInt(stone.baseValue);
  const notes: string[] = [`Base ${stone.baseValue}`];
  const triggered: RelicId[] = [];
  const marks = marksAt(query, position);
  const movedHere = query.action === 'move' && query.movedStoneId === stone.id;
  const placedHere = query.action === 'place' && query.placedStoneId === stone.id;
  const stay = query.tenure?.[position] ?? 0;
  if (context.copied && context.ability) notes.push(`Mirrors ${INTRINSIC_DEFS[context.ability].name}`);
  if (context.source === 'echo') notes.push('Echo');
  else if (context.retrigger && context.source !== 'direct') notes.push('Retrigger');

  const add = (amount: number, note: string) => {
    if (amount === 0) return;
    exact += BigInt(amount);
    notes.push(note);
  };
  const scale = (factor: number, note: string) => {
    if (factor === 1) return;
    exact *= BigInt(factor);
    notes.push(note);
  };

  if (hasEnhancement(stone, 'mercury') && movedHere) add(30, 'Moved +30');
  if (hasEnhancement(stone, 'emerald')) {
    const vacant = (geo(query).neighbors[position] ?? []).filter((neighbor) => query.board[neighbor] == null).length;
    if (vacant > 0) add(5 * vacant, `Open sides +${5 * vacant}`);
  }
  if (hasEnhancement(stone, 'sapphire') && !context.reformed) add(15, 'New line +15');
  if (intrinsicOf(stone) === 'stone' && hasRelic(query.relics, 'the-unremarkable')) {
    add(30, 'Unremarkable +30');
    triggered.push('the-unremarkable');
  }
  if (enhancementsOf(stone).length === 0 && hasRelic(query.relics, 'the-unadorned')) {
    add(15, 'Unadorned +15');
    triggered.push('the-unadorned');
  }
  if (hasRelic(query.relics, 'sympathetic-cut')) {
    const shared = sharedCuts(stone, stones);
    if (shared > 0) {
      add(10 * shared, `Shared +${10 * shared}`);
      triggered.push('sympathetic-cut');
    }
  }
  if (hasEnhancement(stone, 'quartz')) add(8 * masteryLevel(query, context.formation), `Quartz +${8 * masteryLevel(query, context.formation)}`);
  if (hasEnhancement(stone, 'opal')) {
    const others = otherCuts(stone, stones);
    if (others > 0) add(10 * others, `Opal +${10 * others}`);
  }
  if (stay > 0 && hasRelic(query.relics, 'ancient-foundation')) {
    add(3 * stay, `Foundation +${3 * stay}`);
    triggered.push('ancient-foundation');
  }

  if (context.engravings) {
    if (marks.includes('empowered')) {
      add(20, 'Empowered +20');
      hits.push({ position, id: 'empowered' });
    }
    if (marks.includes('momentum') && movedHere) {
      add(30, 'Momentum +30');
      hits.push({ position, id: 'momentum' });
    }
    if (marks.includes('foundation') && placedHere) {
      add(40, 'Foundation +40');
      hits.push({ position, id: 'foundation' });
    }
    if (marks.includes('discovery') && !context.reformed) {
      add(30, 'Discovery +30');
      hits.push({ position, id: 'discovery' });
    }
    if (marks.includes('anchor') && stay > 0) {
      add(5 * stay, `Anchor +${5 * stay}`);
      hits.push({ position, id: 'anchor' });
    }
    if (marks.includes('convergence')) {
      const others = Math.max(0, standingMills(query, position, context.formed) - 1);
      if (others > 0) {
        add(20 * others, `Convergence +${20 * others}`);
        hits.push({ position, id: 'convergence' });
      }
    }
    if (marks.includes('reservoir')) {
      const prior = query.reservoir?.[position] ?? 0;
      if (prior > 0) {
        add(10 * prior, `Reservoir +${10 * prior}`);
        hits.push({ position, id: 'reservoir' });
      }
    }
    if (marks.includes('chromatic-seal') && isOrdinaryColor(context.color)) {
      const prior = query.seal?.[position] ?? null;
      if (prior && prior !== context.color) {
        add(50, 'Chromatic Seal +50');
        hits.push({ position, id: 'chromatic-seal' });
      }
    }
    if (marks.includes('keystone')) {
      const neighbors = (geo(query).neighbors[position] ?? []).filter((neighbor) => query.board[neighbor] != null).length;
      if (neighbors > 0) {
        add(20 * neighbors, `Keystone +${20 * neighbors}`);
        hits.push({ position, id: 'keystone' });
      }
    }
    if (marks.includes('palimpsest') && context.reformed) {
      add(40, 'Palimpsest +40');
      hits.push({ position, id: 'palimpsest' });
    }
    if (marks.includes('gilded')) hits.push({ position, id: 'gilded' });
    if (marks.includes('infusion')) hits.push({ position, id: 'infusion' });
    if (marks.includes('prismatic') && !hasEnhancement(stone, 'prism') && stone.color !== 'prismatic') {
      hits.push({ position, id: 'prismatic' });
    }
  }

  if (context.ability === 'crown' && standingMills(query, position, context.formed) >= 2) scale(2, 'Crown ×2');
  if (context.ability === 'void' && voidAlone(stone, context.voids)) scale(3, 'Void ×3');
  if (hasEnhancement(stone, 'crown') && context.double) scale(2, 'Sovereign ×2');
  if (hasEnhancement(stone, 'onyx') && context.alone) scale(2, 'Onyx ×2');
  if (hasEnhancement(stone, 'obsidian') && context.reformed) scale(2, 'Obsidian ×2');
  if (enhancementsOf(stone).length === 1 && hasRelic(query.relics, 'the-single-cut')) {
    scale(2, 'Single Cut ×2');
    triggered.push('the-single-cut');
  }
  if (context.prodigies.has(stone.id) && hasRelic(query.relics, 'the-prodigy')) {
    scale(2, 'Prodigy ×2');
    triggered.push('the-prodigy');
  }
  if (stone.color === 'prismatic' && hasRelic(query.relics, 'the-colorless-crown')) {
    scale(2, 'Colorless Crown ×2');
    triggered.push('the-colorless-crown');
  }
  if (context.engravings && marks.includes('royal')) {
    scale(2, 'Royal ×2');
    hits.push({ position, id: 'royal' });
  }
  if (context.engravings && marks.includes('lens') && stone.baseValue >= 50) {
    scale(2, 'Lens ×2');
    hits.push({ position, id: 'lens' });
  }

  const gained = pack(exact);
  const purse: MoneyGain[] = [];
  if (context.ability === 'gold') {
    purse.push({ source: 'Gold', amount: 1, stoneId: stone.id, position });
    if (intrinsicOf(stone) === 'gold' && hasRelic(query.relics, 'gilded-lineage')) {
      purse.push({ source: 'Lineage', amount: 1, stoneId: stone.id, position, relic: 'gilded-lineage' });
      triggered.push('gilded-lineage');
    }
  }
  if (hasEnhancement(stone, 'golden')) purse.push({ source: 'Gilded', amount: 1, stoneId: stone.id, position });
  let infusion = 0;
  if (context.engravings && marks.includes('gilded')) purse.push({ source: 'Gilded', amount: 1, stoneId: stone.id, position });
  if (context.engravings && marks.includes('infusion')) infusion = 2;

  return {
    part: {
      stoneId: stone.id,
      position,
      type: stone.type,
      color: stone.color,
      amount: gained.n,
      exact: gained.exact,
      notes,
    },
    money: purse,
    relics: triggered,
    growth: hasEnhancement(stone, 'ruby') ? 2 : 0,
    innate: context.ability === 'ruby' ? (hasRelic(query.relics, 'redoubled') ? 10 : 5) : 0,
    infusion,
  };
}

function sharedCuts(stone: Stone, stones: readonly Stone[]): number {
  return enhancementsOf(stone).filter((id) => stones.some((other) => other.id !== stone.id && hasEnhancement(other, id))).length;
}

function otherCuts(stone: Stone, stones: readonly Stone[]): number {
  const ids = new Set<string>();
  for (const other of stones) {
    if (other.id === stone.id) continue;
    for (const id of enhancementsOf(other)) ids.add(id);
  }
  return ids.size;
}

function standingMills(query: ScoreQuery, position: number, formed: ReadonlySet<number>): number {
  return (geo(query).millsAt[position] ?? []).filter((id) => formed.has(id)).length;
}

function voidAlone(stone: Stone, voids: number): boolean {
  return intrinsicOf(stone) === 'void' ? voids === 1 : voids === 0;
}

function prodigyIds(query: ScoreQuery): Set<string> {
  const stones = query.collection ?? query.board.filter((stone): stone is Stone => stone != null);
  let max = -1;
  for (const stone of stones) max = Math.max(max, stone.baseValue);
  const ids = new Set<string>();
  if (max < 0) return ids;
  for (const stone of stones) if (stone.baseValue === max) ids.add(stone.id);
  return ids;
}

function flatBonuses(
  query: ScoreQuery,
  stones: Stone[],
  line: readonly number[],
  color: MillColor,
  occupied: number,
  formed: readonly number[],
  millId: number,
  collection: readonly Stone[],
): FlatBonus[] {
  const flats: FlatBonus[] = [];
  const geometry = geo(query);
  if (query.millUpgrade > 0) flats.push({ label: 'Mill cut', amount: query.millUpgrade });
  if (hasRelic(query.relics, 'master-mason')) flats.push({ label: 'Master Mason', amount: 15, relic: 'master-mason' });
  if (hasRelic(query.relics, 'traveler') && query.action === 'move') flats.push({ label: 'Traveler', amount: 15, relic: 'traveler' });
  if (hasRelic(query.relics, 'alchemists-eye') && stones.some((stone) => hasEnhancement(stone, 'prism'))) {
    flats.push({ label: "Alchemist's Eye", amount: 20, relic: 'alchemists-eye' });
  }
  if (hasRelic(query.relics, 'architects-seal') && query.scoredLines.length > 0) {
    flats.push({ label: "Architect's Seal", amount: 10 * query.scoredLines.length, relic: 'architects-seal' });
  }
  if (hasRelic(query.relics, 'the-hermit')) {
    const vacant = query.board.length - occupied;
    if (vacant > 0) flats.push({ label: 'The Hermit', amount: vacant * 3, relic: 'the-hermit' });
  }
  if (hasRelic(query.relics, 'the-grand-design') && (query.seen?.length ?? 0) > 0) {
    flats.push({ label: 'The Grand Design', amount: 10 * (query.seen?.length ?? 0), relic: 'the-grand-design' });
  }
  if (hasRelic(query.relics, 'the-collectors-eye')) {
    const cuts = new Set<string>();
    for (const stone of stones) for (const id of enhancementsOf(stone)) cuts.add(id);
    if (cuts.size > 0) flats.push({ label: "Collector's Eye", amount: 10 * cuts.size, relic: 'the-collectors-eye' });
  }
  if (hasRelic(query.relics, 'the-junction')) {
    const links = formed.filter((id) => id !== millId && millsSharePosition(millId, id, geometry)).length;
    if (links > 0) flats.push({ label: 'The Junction', amount: 30 * links, relic: 'the-junction' });
  }
  if (hasRelic(query.relics, 'the-chisel')) {
    const marks = line.reduce((sum, pos) => sum + marksAt(query, pos).length, 0);
    if (marks > 0) flats.push({ label: 'The Chisel', amount: 15 * marks, relic: 'the-chisel' });
  }
  if (hasRelic(query.relics, 'the-collector')) {
    const kinds = new Set(collection.map((stone) => intrinsicOf(stone)));
    if (kinds.size > 0) flats.push({ label: 'The Collector', amount: 5 * kinds.size, relic: 'the-collector' });
  }
  if (hasRelic(query.relics, 'crownless-fortune') && (query.money ?? 0) > 0) {
    flats.push({ label: 'Crownless Fortune', amount: 2 * (query.money ?? 0), relic: 'crownless-fortune' });
  }
  if (hasRelic(query.relics, 'the-hoarder') && collection.length > 15) {
    flats.push({ label: 'The Hoarder', amount: 5 * (collection.length - 15), relic: 'the-hoarder' });
  }
  if (hasRelic(query.relics, 'monochrome') && isOrdinaryColor(color)) {
    const matched = collection.filter((stone) => stone.color === color).length;
    if (matched > 0) flats.push({ label: 'Monochrome', amount: 5 * matched, relic: 'monochrome' });
  }
  if (hasRelic(query.relics, 'the-unplayed') && isOrdinaryColor(color)) {
    const wildIds = query.instrument?.wildIds ?? [];
    const waiting = (query.hand ?? []).filter((stone) => (
      stone.color === color && !hasEnhancement(stone, 'prism') && !wildIds.includes(stone.id)
    )).length;
    if (waiting > 0) flats.push({ label: 'The Unplayed', amount: 10 * waiting, relic: 'the-unplayed' });
  }
  return flats;
}

function multiplierList(
  query: ScoreQuery,
  stones: Stone[],
  line: readonly number[],
  occupied: number,
  double: boolean,
  reformed: boolean,
  alone: boolean,
  formation: DirectFormation,
  wilds: readonly boolean[],
  collectionSize: number,
): Multiplier[] {
  const multipliers: Multiplier[] = [];
  if (reformed && hasRelic(query.relics, 'ouroboros')) multipliers.push({ label: 'Ouroboros', factor: 2, relic: 'ouroboros' });
  if (double && hasRelic(query.relics, 'twin-crown')) multipliers.push({ label: 'Twin Crown', factor: 3, relic: 'twin-crown' });
  if (sharesInscription(stones) && hasRelic(query.relics, 'brotherhood')) multipliers.push({ label: 'Brotherhood', factor: 2, relic: 'brotherhood' });
  const kinds = new Set(stones.map((stone) => stoneSignature(stone)));
  if (kinds.size === 3 && hasRelic(query.relics, 'communion')) multipliers.push({ label: 'Communion', factor: 2, relic: 'communion' });
  if (occupied <= 5 && hasRelic(query.relics, 'empty-throne')) multipliers.push({ label: 'Empty Throne', factor: 2, relic: 'empty-throne' });
  if (alone && hasRelic(query.relics, 'isolation')) multipliers.push({ label: 'Isolation', factor: 2, relic: 'isolation' });
  if (formation === 'simple' && hasRelic(query.relics, 'first-principles')) multipliers.push({ label: 'First Principles', factor: 2, relic: 'first-principles' });
  if (reformed && hasRelic(query.relics, 'the-second-draft')) {
    const previousCast = query.cast?.[lineCastIndex(query, line)] ?? '';
    const current = stones.map((stone) => stone.id).sort().join(',');
    if (previousCast && previousCast !== current) multipliers.push({ label: 'The Second Draft', factor: 3, relic: 'the-second-draft' });
  }
  if (hasRelic(query.relics, 'the-menagerie') && new Set(stones.map((stone) => intrinsicOf(stone))).size === 3) {
    multipliers.push({ label: 'The Menagerie', factor: 2, relic: 'the-menagerie' });
  }
  const wildCount = stones.filter((stone, index) => isWildStone(stone, wilds[index] === true, (query.instrument?.wildIds ?? []).includes(stone.id))).length;
  if (wildCount === 2 && hasRelic(query.relics, 'the-wild-court')) multipliers.push({ label: 'The Wild Court', factor: 2, relic: 'the-wild-court' });
  if (query.lastAction && query.lastAction !== query.action && hasRelic(query.relics, 'the-pendulum')) {
    multipliers.push({ label: 'The Pendulum', factor: 2, relic: 'the-pendulum' });
  }
  if (collectionSize <= 9 && hasRelic(query.relics, 'small-fortune')) multipliers.push({ label: 'Small Fortune', factor: 2, relic: 'small-fortune' });
  return multipliers;
}

function lineCastIndex(query: ScoreQuery, line: readonly number[]): number {
  const geometry = geo(query);
  return geometry.mills.findIndex((mill) => mill.length === line.length && mill.every((pos, index) => pos === line[index]));
}

function resolveResonance(
  query: ScoreQuery,
  mills: readonly MillBreakdown[],
  formed: readonly number[],
  previous: ReadonlySet<number>,
  geometry: BoardGeometry,
  double: boolean,
  relics: Set<RelicId>,
  money: MoneyGain[],
): ResonanceAward[] {
  const echo = hasRelic(query.relics, 'ouroboric-echo');
  const crown = double && hasRelic(query.relics, 'harmonic-crown');
  const recipients = new Map<number, ResonanceAward>();
  for (const source of mills) {
    const pulse = sourcePulse(source, echo, crown);
    if (pulse == null || pulse <= 0n) continue;
    if (crown) relics.add('harmonic-crown');
    const retention = globalRetention(query, source.formation);
    const reached = propagate(query, source.millId, pulse, retention, formed, previous, geometry);
    for (const award of reached) {
      const current = recipients.get(award.millId);
      const incoming = toBig(award.exact ?? award.points);
      const held = current ? toBig(current.exact ?? current.points) : -1n;
      if (!current || incoming > held || (incoming === held && award.sourceId < current.sourceId)) recipients.set(award.millId, award);
    }
  }
  const awards = [...recipients.values()].sort((a, b) => a.distance - b.distance || a.millId - b.millId);
  const paid = new Set(query.topaz ?? []);
  for (const award of awards) {
    for (const position of geometry.mills[award.millId]) {
      const stone = query.board[position];
      if (!stone || paid.has(stone.id) || !hasEnhancement(stone, 'topaz')) continue;
      paid.add(stone.id);
      money.push({ source: 'Topaz', amount: 1, stoneId: stone.id, position });
    }
  }
  return awards;
}

function sourcePulse(source: MillBreakdown, echo: boolean, crown: boolean): bigint | null {
  if (source.reformed && !echo) return null;
  let pulse = toBig(source.exact ?? source.total);
  if (source.reformed) pulse /= 2n;
  if (crown && pulse > 0n) pulse *= 2n;
  return pulse > 0n ? pulse : null;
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
  pulse: bigint,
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
    points: bigint;
    from: number;
    retention: number;
    position: number;
    conductor: boolean;
    seal: boolean;
    amethyst: boolean;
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
      if (incoming == null || incoming <= 0n) continue;
      const hop = transmit(query, incoming, from, node, retention, geometry);
      if (hop.points <= 0n) continue;
      if (!best || hop.points > best.points || (hop.points === best.points && from < best.from)) best = { ...hop, from };
    }
    if (best) arrival.set(node, best);
  }

  const awards: ResonanceAward[] = [];
  const road = hasRelic(query.relics, 'the-long-road');
  for (const [millId, hop] of arrival) {
    if (!previous.has(millId) || hop.points <= 0n) continue;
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
    const packed = pack(hop.points);
    const depth = distance.get(millId) ?? path.length - 1;
    awards.push({
      millId,
      sourceId,
      distance: depth,
      points: packed.n,
      exact: packed.exact,
      path,
      retention: hop.retention,
      position: hop.position,
      conductor: hop.conductor,
      seal: hop.seal,
      amethyst: hop.amethyst,
      road: road ? depth * 20 : 0,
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
  incoming: bigint,
  from: number,
  to: number,
  retention: number,
  geometry: BoardGeometry,
): { points: bigint; retention: number; position: number; conductor: boolean; seal: boolean; amethyst: boolean } {
  const position = geometry.mills[from].find((pos) => geometry.mills[to].includes(pos)) ?? 0;
  const marks = marksAt(query, position);
  const conductor = marks.includes('conductor');
  const seal = marks.includes('amplifying-seal');
  const stone = query.board[position];
  const amethyst = !!stone && hasEnhancement(stone, 'amethyst');
  let used = retention + (conductor ? 15 : 0) + (amethyst ? 20 : 0);
  const fromColor = lineColor(query, from, geometry);
  const toColor = lineColor(query, to, geometry);
  if (
    hasRelic(query.relics, 'chromatic-bridge')
    && isOrdinaryColor(fromColor)
    && isOrdinaryColor(toColor)
    && fromColor !== toColor
  ) used += 50;
  const retained = (incoming * BigInt(used)) / 100n;
  return {
    points: retained + (seal ? 30n : 0n),
    retention: used,
    position,
    conductor,
    seal,
    amethyst,
  };
}

function aftershockValue(query: ScoreQuery, resonance: readonly ResonanceAward[]): bigint {
  if (!hasRelic(query.relics, 'aftershock') || resonance.length === 0) return 0n;
  const farthest = resonance.reduce((best, award) => {
    if (award.distance > best.distance) return award;
    if (award.distance === best.distance && award.millId < best.millId) return award;
    return best;
  });
  return toBig(farthest.exact ?? farthest.points);
}

function ninthBell(
  query: ScoreQuery,
  fresh: readonly number[],
  formed: readonly number[],
  geometry: BoardGeometry,
  bonuses: FlatBonus[],
  relics: Set<RelicId>,
): boolean {
  if (query.ninth || !hasRelic(query.relics, 'the-ninth-bell')) return query.ninth ?? false;
  const prior = new Set(query.scoredLines);
  const discovered = fresh.filter((id) => !prior.has(id)).length;
  if (prior.size >= 9 || prior.size + discovered < 9) return false;
  relics.add('the-ninth-bell');
  for (const millId of formed) {
    const sum = geometry.mills[millId].reduce((total, pos) => total + (query.board[pos]?.baseValue ?? 0), 0);
    bonuses.push({ label: 'The Ninth Bell', amount: sum, relic: 'the-ninth-bell' });
  }
  return true;
}

function returningNote(
  query: ScoreQuery,
  resonance: readonly ResonanceAward[],
  geometry: BoardGeometry,
  formed: ReadonlySet<number>,
  bonuses: FlatBonus[],
  relics: Set<RelicId>,
  money: MoneyGain[],
  rubyMap: Map<string, number>,
  innateMap: Map<string, number>,
  sparks: Spark[],
): StonePart | null {
  if (!hasRelic(query.relics, 'the-returning-note') || resonance.length === 0) return null;
  const host = resonance[0];
  const seated = geometry.mills[host.millId]
    .map((position) => ({ position, stone: query.board[position] }))
    .filter((entry): entry is { position: number; stone: Stone } => entry.stone != null);
  seated.sort((a, b) => b.stone.baseValue - a.stone.baseValue || a.stone.id.localeCompare(b.stone.id));
  const chosen = seated[0];
  if (!chosen) return null;
  const line = geometry.mills[host.millId];
  const stones = line.map((position) => query.board[position]).filter((stone): stone is Stone => stone != null);
  const order = readingOrder(line, geometry.points);
  const index = order.indexOf(chosen.position);
  const previous = index > 0 ? query.board[order[index - 1]] : null;
  const next = index + 1 < order.length ? query.board[order[index + 1]] : null;
  const resolved = innateAbility(chosen.stone, previous, next, hasRelic(query.relics, 'hall-of-mirrors'));
  const color = host.color;
  const played = contribute(query, chosen.stone, chosen.position, stones, {
    ability: resolved.ability,
    copied: resolved.copied,
    engravings: false,
    double: false,
    reformed: false,
    formed,
    voids: stones.filter((stone) => intrinsicOf(stone) === 'void').length,
    retrigger: true,
    source: 'direct',
    lethal: false,
    millId: host.millId,
    color,
    formation: 'simple',
    alone: false,
    prodigies: prodigyIds(query),
  }, []);
  if (!played.part.notes.includes('Retrigger')) played.part.notes.push('Retrigger');
  bonuses.push({ label: 'The Returning Note', amount: played.part.amount, relic: 'the-returning-note' });
  relics.add('the-returning-note');
  for (const id of played.relics) relics.add(id);
  money.push(...played.money);
  addGain(rubyMap, chosen.stone.id, played.growth);
  addGain(innateMap, chosen.stone.id, played.innate);
  sparks.push({ stoneId: chosen.stone.id, position: chosen.position });
  if (resolved.ability === 'ember') {
    const again = contribute(query, chosen.stone, chosen.position, stones, {
      ability: resolved.ability,
      copied: resolved.copied,
      engravings: false,
      double: false,
      reformed: false,
      formed,
      voids: stones.filter((stone) => intrinsicOf(stone) === 'void').length,
      retrigger: true,
      source: 'direct',
      lethal: false,
      millId: host.millId,
      color,
      formation: 'simple',
      alone: false,
      prodigies: prodigyIds(query),
    }, []);
    again.part.notes.unshift('Ember again');
    bonuses[bonuses.length - 1].amount += again.part.amount;
    for (const id of again.relics) relics.add(id);
    money.push(...again.money);
    addGain(rubyMap, chosen.stone.id, again.growth);
    addGain(innateMap, chosen.stone.id, again.innate);
    sparks.push({ stoneId: chosen.stone.id, position: chosen.position });
    return { ...played.part, amount: played.part.amount + again.part.amount, exact: pack(toBig(played.part.exact ?? played.part.amount) + toBig(again.part.exact ?? again.part.amount)).exact, notes: [...played.part.notes, ...again.part.notes] };
  }
  return played.part;
}

function spectrumPact(query: ScoreQuery, achievements: readonly BoardAchievement[], relics: Set<RelicId>): DirectFormation | null {
  if (!hasRelic(query.relics, 'threefold-pact') || !achievements.some((award) => award.id === 'spectrum')) return null;
  let best: DirectFormation = DIRECT_FORMATIONS[0];
  for (const id of DIRECT_FORMATIONS) {
    if (masteryLevel(query, id) < masteryLevel(query, best)) best = id;
  }
  relics.add('threefold-pact');
  return best;
}

function noteGrowth(
  query: ScoreQuery,
  stones: readonly Stone[],
  formation: DirectFormation,
  amberUsed: Set<string>,
  jasperUsed: Set<string>,
  amberGains: RubyGain[],
  jasperGains: RubyGain[],
): void {
  for (const stone of stones) {
    if (hasEnhancement(stone, 'amber') && !amberUsed.has(stone.id)) {
      amberUsed.add(stone.id);
      const position = query.board.findIndex((entry) => entry?.id === stone.id);
      const stay = position >= 0 ? query.tenure?.[position] ?? 0 : 0;
      amberGains.push({ stoneId: stone.id, amount: stay * 2, label: 'Amber' });
    }
    if (hasEnhancement(stone, 'jasper')) {
      const key = `${stone.id}:${formation}`;
      if (!jasperUsed.has(key)) {
        jasperUsed.add(key);
        jasperGains.push({ stoneId: stone.id, amount: 5, label: 'Jasper', key });
      }
    }
  }
}

function splitRemoval(query: ScoreQuery, removed: readonly string[]): { ashes: string[]; spared: string[]; returned: string[]; sanctuary: boolean[]; secondLife: boolean } {
  const sanctuary = (query.sanctuary ?? query.board.map(() => false)).slice();
  let secondLife = query.secondLife ?? false;
  const ashes: string[] = [];
  const spared: string[] = [];
  const returned: string[] = [];
  for (const id of removed) {
    const position = query.board.findIndex((stone) => stone?.id === id);
    const stone = position >= 0 ? query.board[position] : null;
    if (position >= 0 && marksAt(query, position).includes('sanctuary') && !sanctuary[position]) {
      sanctuary[position] = true;
      spared.push(id);
      continue;
    }
    if (!secondLife && hasRelic(query.relics, 'second-life') && stone && intrinsicOf(stone) === 'ember') {
      secondLife = true;
      returned.push(id);
      continue;
    }
    ashes.push(id);
  }
  return { ashes, spared, returned, sanctuary, secondLife };
}

function buildAftermath(
  query: ScoreQuery,
  geometry: BoardGeometry,
  mills: readonly MillBreakdown[],
  achievements: readonly BoardAchievement[],
  echoSpent: Set<number>,
  sparks: readonly Spark[],
  amberGains: readonly RubyGain[],
  jasperGains: readonly RubyGain[],
  money: readonly MoneyGain[],
  minted: ReadonlySet<OrdinaryColor>,
  pact: DirectFormation | null,
  ninth: boolean,
  split: { sanctuary: boolean[]; secondLife: boolean },
): ScoreAftermath {
  const reservoir = (query.reservoir ?? query.board.map(() => 0)).slice();
  for (const mill of mills) {
    for (const position of geometry.mills[mill.millId]) reservoir[position] = (reservoir[position] ?? 0) + 1;
  }
  const seal = (query.seal ?? query.board.map(() => null)).slice();
  for (const mill of [...mills].sort((a, b) => a.millId - b.millId)) {
    if (!isOrdinaryColor(mill.color)) continue;
    for (const position of geometry.mills[mill.millId]) seal[position] = mill.color;
  }
  const cast = (query.cast ?? geometry.mills.map(() => '')).slice();
  for (const mill of mills) {
    const ids = geometry.mills[mill.millId].map((position) => query.board[position]?.id).filter((id): id is string => !!id);
    cast[mill.millId] = ids.sort().join(',');
  }
  const seen = [...(query.seen ?? [])];
  for (const mill of mills) if (!seen.includes(mill.formation)) seen.push(mill.formation);
  for (const award of achievements) if (!seen.includes(award.id)) seen.push(award.id);
  const rings = [...(query.rings ?? [])];
  for (const award of achievements) {
    if (award.id === 'perfect-ring' && award.ring != null && !rings.includes(award.ring)) rings.push(award.ring);
  }
  const echo = [...echoSpent].filter((position) => !query.echo?.[position]);
  const crucibleMap = new Map<string, number>();
  for (const spark of sparks) {
    if (!marksAt(query, spark.position).includes('crucible')) continue;
    crucibleMap.set(spark.stoneId, (crucibleMap.get(spark.stoneId) ?? 0) + 2);
  }
  return {
    echo,
    crucible: [...crucibleMap.entries()].map(([stoneId, amount]) => ({ stoneId, amount, label: 'Crucible' })),
    amber: [...amberGains],
    jasper: [...jasperGains],
    topaz: [...new Set([...(query.topaz ?? []), ...money.filter((gain) => gain.source === 'Topaz' && gain.stoneId).map((gain) => gain.stoneId as string)])],
    mint: [...minted],
    pact,
    rings,
    seen,
    cast,
    scoringAction: mills.length > 0 ? query.action : (query.lastAction ?? null),
    reservoir,
    seal,
    sanctuary: split.sanctuary,
    secondLife: split.secondLife,
    ninth,
  };
}
