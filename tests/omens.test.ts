import { deviceLine, endingLine, pointFeedback, tipHtml, type Model } from '../src/view';
import { describe, expect, it } from 'vitest';
import { afflictionMark, omenSign, sealIcon, severanceMark, unknownSign } from '../src/art/omens';
import { BOARD_IDS, boardOf } from '../src/game/board';
import { closedNow, createRun, editMeasure, moveRefusals, moveTargets, placeBlock, placementTargets } from '../src/game/game';
import { AFFLICTION_KINDS, SEAL_KINDS, clearMeasure, prepareMeasure } from '../src/game/challenge';
import { ENGRAVING_DEFS, emptyFormationLevels } from '../src/game/defs';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS } from '../src/game/instruments';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import { RELIC_DEFS } from '../src/game/relics';
import type { MeasureChallenge, OmenId, Stone } from '../src/game/types';
import {
  OMEN_DEFS,
  OMEN_IDS,
  OMEN_MEASURES,
  challengeSummary,
  engravingNote,
  inscriptionNote,
  instrumentNote,
  masteryNote,
  natureNote,
  omenRule,
  pointNotes,
  relicNote,
  ruleContext,
  ruleKey,
} from '../src/omens';
import { boardLayer, discSigns, inspectMarkup, layerKey, legend, markedTargets, noticeMarkup, omenIntroMarkup, plateMarkup, socketTip, tableMeasure } from '../src/omenview';
import { BEYOND, DEFEAT, OPENING, TRADITIONS, VICTORY } from '../src/lore';

const CLEAN = /NaN|undefined|Infinity|null/;

function omenMeasure(id: OmenId, round = 3): MeasureChallenge {
  return prepareMeasure({ seed: 7, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null }, round, { omens: [id] });
}

describe('the Omen signs', () => {
  it('fall on the third, sixth and ninth Measures', () => {
    expect(OMEN_MEASURES).toEqual([3, 6, 9]);
  });

  it('give every one of the 29 Omens its own sign, drawn as finite geometry', () => {
    expect(OMEN_IDS).toHaveLength(29);
    const drawn = new Set<string>();
    for (const id of OMEN_IDS) {
      const svg = omenSign(id);
      expect(svg).toMatch(/^<svg class="omen-sign"/);
      expect(svg).not.toMatch(CLEAN);
      expect(omenSign(id)).toBe(svg);
      drawn.add(svg);
    }
    expect(drawn.size).toBe(29);
    expect(unknownSign()).not.toMatch(CLEAN);
  });

  it('keep every rule plain and every observation apart', () => {
    for (const id of OMEN_IDS) {
      const def = OMEN_DEFS[id];
      expect(def.effect.length).toBeGreaterThan(20);
      expect(def.observation.length).toBeGreaterThan(10);
      expect(def.motif.length).toBeGreaterThan(5);
    }
  });

  it('draw a distinct mark for each Affliction and each Seal', () => {
    const marks = new Set<string>();
    for (const kind of AFFLICTION_KINDS) {
      if (kind === 'severance' || kind === 'seal') continue;
      const mark = afflictionMark(kind, 50, 50);
      expect(mark).not.toMatch(CLEAN);
      marks.add(mark);
    }
    // Every kind but Severance and the Seal draws through the one mark; Discord is a connection mark drawn level.
    expect(marks.size).toBe(AFFLICTION_KINDS.length - 2);
    expect(severanceMark(10, 10, 30, 10)).toMatch(/aff severance/);
    // A color mark reads its color; Alternation reads the turn.
    const colored = (kind: 'stained' | 'locked') => new Set((['red', 'blue', 'green'] as const).map((color) => afflictionMark(kind, 50, 50, { color })));
    expect(colored('stained').size).toBe(3);
    expect(colored('locked').size).toBe(3);
    expect(new Set([0, 1, 2].map((steps) => afflictionMark('alternating', 50, 50, { steps }))).size).toBe(3);
    const seals = new Set(SEAL_KINDS.map((kind) => sealIcon(kind)));
    expect(seals.size).toBe(10);
    // A Fracture reads differently before scoring, after it, and once sealed.
    const states = new Set([afflictionMark('fracture', 50, 50), afflictionMark('fracture', 50, 50, { cracked: true }), afflictionMark('fracture', 50, 50, { closed: true })]);
    expect(states.size).toBe(3);
  });
});

describe('what an Omen silences is written beside it', () => {
  it('uses the brief\'s own wording for inactive things', () => {
    expect(relicNote(omenMeasure('hollow', 9))).toBe('Inactive during The Hollow.');
    expect(natureNote(omenMeasure('black-sun', 9), 'ruby')).toBe('Ability inactive during The Black Sun.');
    expect(masteryNote(omenMeasure('false-geometry', 6), 3)).toMatch(/^Effective mastery: level I during The False Geometry\. Your mastery: level III\. Practice is still earned\./);
    expect(masteryNote(omenMeasure('false-geometry', 6), 1, 2)).toMatch(/^Effective mastery: level I, no breakthrough, during The False Geometry\. Your mastery: level I, breakthrough ×2\./);
    expect(masteryNote(omenMeasure('great-forgetting', 9), 4, 3)).toMatch(/No formation bonus or breakthrough during The Great Forgetting\. Your mastery: level IV, breakthrough ×3\. Practice is still earned\./);
    expect(masteryNote(omenMeasure('great-forgetting', 9), 2)).toMatch(/No formation bonus during The Great Forgetting/);
    expect(instrumentNote(omenMeasure('closed-eye', 6))).toBeNull();
    expect(instrumentNote(omenMeasure('dimmed-instrument', 3))).toMatch(/^Inactive during/);
    expect(instrumentNote({ ...clearMeasure(4), bargain: 'research' })).toBe('Inactive this Measure. You traded it in A Little Research. Nothing it has learned is lost.');
    expect(instrumentNote({ ...omenMeasure('dimmed-instrument', 3), bargain: 'research' })).toMatch(/^Inactive during/);
    expect(instrumentNote({ ...clearMeasure(4), bargain: 'quiet' })).toBeNull();
    // The Engraved plate has room for two lines, and cut the device's own state short after a long name.
    const closed = instrumentNote(omenMeasure('dimmed-instrument', 3));
    expect(deviceLine('No wilds', closed, true)).toBe(`Inactive during ${OMEN_DEFS['dimmed-instrument'].name}`);
    expect(deviceLine('No wilds', closed, false)).toBe(`No wilds · Inactive during ${OMEN_DEFS['dimmed-instrument'].name}`);
    for (const engraved of [true, false]) expect(deviceLine('No wilds', null, engraved)).toBe('No wilds');
    expect(inscriptionNote(omenMeasure('erasure', 6))).toMatch(/Inscriptions inactive during The Unread Marks/);
    expect(engravingNote(omenMeasure('unwritten', 9))).toMatch(/^Inactive during The Unwritten/);
  });

  it('says nothing when nothing is silenced', () => {
    const clear = clearMeasure(4);
    expect(relicNote(clear)).toBeNull();
    expect(natureNote(clear, 'ruby')).toBeNull();
    expect(masteryNote(clear, 3)).toBeNull();
    expect(masteryNote(omenMeasure('false-geometry', 6), 1)).toBeNull();
    expect(natureNote(omenMeasure('black-sun', 9), 'stone')).toBeNull();
  });

  it('names The Pale Stone\'s chosen nature', () => {
    const pale = prepareMeasure({ seed: 7, boardId: 'classic', enabled: true, schedule: [], pale: 'ember', combinedFrom: null }, 3, { omens: ['pale-stone'] });
    expect(natureNote(pale, 'ember')).toBe('Ability inactive during The Pale Stone.');
    expect(natureNote(pale, 'ruby')).toBeNull();
    expect(challengeSummary(pale).lines[0].text).toMatch(/Ember/);
  });
});

describe('the Measure\'s marks on the table', () => {
  const geometry = boardOf('classic');
  const empty = Array(24).fill(null);

  it('lays every kind of mark over the board without changing it', () => {
    for (const kind of AFFLICTION_KINDS) {
      const measure = prepareMeasure({ seed: 11, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null }, 4, { severity: 'severe', kinds: [kind] });
      const layer = boardLayer(measure, geometry, empty);
      expect(layer).not.toMatch(CLEAN);
      expect(layer.length).toBeGreaterThan(0);
      expect(legend(measure).some((entry) => entry.kind === kind)).toBe(true);
    }
    expect(boardLayer(clearMeasure(4), geometry, empty)).toBe('');
  });

  it('rings a marked destination only when the selected stone can enter', () => {
    const run = createRun(7, { challenges: true, keepsakes: false });
    const state = editMeasure(run, () => ({
      ...clearMeasure(1), kind: 'affliction', severity: 'minor',
      stained: [{ pos: 0, color: 'red' }], locked: [{ pos: 1, color: 'blue' }],
      sealed: [2], insulated: [3], dormant: [4], discord: [[5, 6]],
    }));
    const stone: Stone = { id: 'red', type: 'ordinary', color: 'red', intrinsic: 'stone', rarity: 'common', baseValue: 10 };
    state.hand = [stone, { ...stone, color: 'blue', id: 'blue' }];
    state.board[4] = { ...stone, id: 'held' };
    const rings = (legal: number[]) => markedTargets(state.challenge.measure, state.board, legal);
    expect(rings(placementTargets(state, 0))).toEqual([0, 3]);
    expect(rings(placementTargets(state, 1))).toEqual([0, 1, 3]);
    expect(rings([4])).toEqual([]); // A swap with an occupied point.
    expect(rings([])).toEqual([]);
  });

  it.each(BOARD_IDS)('answers every empty point on %s, even under stacked marks', boardId => {
    const run = createRun(7, { board: boardId, keepsakes: false });
    const stone: Stone = { id: 'red', type: 'ordinary', color: 'red', baseValue: 10 };
    run.board[6] = stone;
    run.hand = [{ ...stone, id: 'in-hand' }, { ...stone, id: 'wild', color: 'prismatic' }];
    for (const steps of [0, 1, 3, 6]) {
      const state = editMeasure(run, () => ({
        ...clearMeasure(1, boardId), kind: 'affliction', steps,
        stained: [{ pos: 0, color: 'blue' }, { pos: 5, color: 'red' }],
        locked: [{ pos: 1, color: 'blue' }], alternating: [2], unstable: [3], discord: [[5, 6]],
        sealed: [4], vanished: [7], fracture: [8, 9], cracked: [9], severed: [[10, 11]],
        dormant: [10], insulated: [11], bound: [12], seals: [{ pos: 13, kind: 'royal', open: steps > 0 }],
      }));
      for (const selectedHand of [0, 1]) {
        const blocked = placementTargets(state).flatMap(pos => {
          const reason = placeBlock(state, selectedHand, pos);
          return reason ? [{ pos, text: reason.text }] : [];
        });
        const model = {
          phase: state.phase, animating: false, board: state.board, selectedHand, selectedPos: null,
          challenge: { closed: [...closedNow(state)] }, legal: placementTargets(state, selectedHand), blocked,
        };
        const feedback = state.board.map((_, pos) => pointFeedback(model, pos));
        const refused = new Set([4, 7, 9]);
        if (steps === 0) refused.add(13); // Seal
        if (steps === 3) refused.add(3);  // Instability
        if (selectedHand === 0) {
          refused.add(1); // Color Lock
          refused.add(5); // Discord across Stained Glass
          if (steps === 1) refused.add(2); // Alternation
        }
        expect(feedback.map(f => f.cue)).toEqual(state.board.map((stone, pos) =>
          stone ? '' : refused.has(pos) ? 'no' : 'yes'));
        for (const block of blocked) expect(feedback[block.pos].status).toBe(block.text);
      }
    }
  });

  it('distinguishes slides, swaps and refusals, and clears cues when play stops', () => {
    const run = createRun(7, { keepsakes: false });
    const stone: Stone = { id: 'red', type: 'ordinary', color: 'red', baseValue: 10 };
    run.board[1] = { ...stone, intrinsic: 'trickster' };
    run.board[0] = { ...stone, id: 'left' };
    run.board[2] = { ...stone, id: 'right', color: 'blue' };
    const state = editMeasure(run, () => ({
      ...clearMeasure(1), kind: 'affliction', locked: [{ pos: 2, color: 'blue' }], stained: [{ pos: 9, color: 'red' }],
    }));
    const model = {
      phase: state.phase, animating: false, board: state.board, selectedHand: null, selectedPos: 1,
      challenge: { closed: [] }, legal: moveTargets(state, 1), blocked: moveRefusals(state, 1),
    };
    expect(pointFeedback(model, 0)).toEqual({ cue: 'yes', status: 'Legal target' });
    expect(pointFeedback(model, 2)).toMatchObject({ cue: 'no', status: expect.stringContaining('Color Lock') });
    expect(pointFeedback(model, 9)).toEqual({ cue: 'yes', status: 'Move here' });
    expect(pointFeedback(model, 10).cue).toBe('');
    expect(pointFeedback({ ...model, animating: true }, 9).cue).toBe('');
    expect(pointFeedback({ ...model, phase: 'shop' }, 9).cue).toBe('');
    expect(pointFeedback({ ...model, legal: [], blocked: [], selectedPos: null }, 2).cue).toBe('');
  });

  it('shows the Instability countdown and the current Alternation color together', () => {
    const measure = prepareMeasure({ seed: 11, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null }, 4, { severity: 'moderate', kinds: ['unstable', 'alternating'] });
    expect(boardLayer(measure, geometry, empty)).toMatch(/aff-count[^>]*>3</);
    expect(boardLayer({ ...measure, steps: 4 }, geometry, empty)).toMatch(/aff unstable closed/);
    expect(plateMarkup(measure)).toContain('seals in 3 · now red');
    expect(plateMarkup({ ...measure, steps: 4 })).toContain('opens in 2 · now blue');
  });

  it('explains a marked point in its tooltip', () => {
    const measure = prepareMeasure({ seed: 11, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null }, 4, { severity: 'severe', kinds: ['binding'] });
    const pos = measure.bound[0];
    expect(pointNotes(measure, pos, empty).map((note) => note.name)).toContain('Binding');
  });

  it('names the line a Weir points to by its points, as the board numbers them', () => {
    const to = geometry.mills.findIndex(line => line.join() === '5,13,21');
    const measure = { ...clearMeasure(2), weir: [{ pos: 21, to }] };
    expect(pointNotes(measure, 21, empty, [], undefined, undefined, geometry.mills)).toEqual([
      { name: 'The Weir', text: 'Resonance crosses here only toward the line indicated by the arrow. Toward VI, XIV, XXII.' },
    ]);
  });

  it('describes open and closed copies of the same Seal accurately', () => {
    const measure = {
      ...clearMeasure(2),
      seals: [{ pos: 0, kind: 'crimson' as const, open: true }, { pos: 1, kind: 'crimson' as const, open: false }],
    };
    expect(legend(measure)[0].text).toContain('1 already open. Remaining points open when you');
    expect(legend({ ...measure, seals: [measure.seals[0]] })[0].text).toBe('Open for the rest of the Measure.');
  });

  it('reports Discord blockers using the same wildness as the entry rule', () => {
    const measure = { ...clearMeasure(2), discord: [[0, 1]] as [number, number][] };
    const prism: Stone = { id: 'prism', type: 'prism', color: 'red', baseValue: 10 };
    const ordinary: Stone = { ...prism, type: 'ordinary' };
    const notes = (stone: Stone, engravings?: readonly (readonly ['prismatic'] | readonly [])[], wilds?: string[]) =>
      pointNotes(measure, 0, [null, stone], [1], engravings, wilds)[0].text;
    expect(notes(ordinary)).toContain('Across it now: red');
    expect(notes(prism)).not.toContain('Across it now');
    expect(notes(ordinary, [[], ['prismatic']])).not.toContain('Across it now');
    expect(notes(ordinary, undefined, [ordinary.id])).not.toContain('Across it now');
    expect(pointNotes({ ...measure, dormant: [1] }, 0, [null, prism], [1])[0].text).toContain('Across it now: red');
  });

  it('introduces an Omen with its Measure, tier, name, sign, rule, observation, target and a way to begin', () => {
    const measure = omenMeasure('fixed-form', 6);
    const page = omenIntroMarkup(measure, '1,234', false);
    expect(page).toMatch(/Measure VI · Greater Omen/);
    expect(page).toMatch(/The Fixed Stars/);
    expect(page).toMatch(/class="omen-sign"/);
    expect(page).toContain(OMEN_DEFS['fixed-form'].effect);
    expect(page).toContain(OMEN_DEFS['fixed-form'].observation);
    expect(page).toMatch(/Target <b>1,234<\/b>/);
    expect(page).toMatch(/data-act="omen-begin"/);
    expect(omenIntroMarkup(measure, '1', true)).toMatch(/met this before/);
  });

  it('shows unknown signs until an Omen is revealed', () => {
    const disc = discSigns([
      { round: 3, tier: 'lesser', omens: ['fading'], kept: true, now: false },
      { round: 6, tier: 'greater', omens: null, kept: false, now: false },
      { round: 9, tier: 'final', omens: null, kept: false, now: false },
    ], false);
    expect(disc.match(/omen-sign unknown/g)).toHaveLength(2);
    expect(disc).toMatch(/disc-sign tier-lesser revealed kept/);
  });

  it('gives every Measure a tip and limits inspection to the live challenge and revealed Omens ahead', () => {
    const past = { round: 3, tier: 'lesser' as const, omens: ['fading' as const], kept: true, now: false };
    const disc = discSigns([
      past,
      { round: 6, tier: 'greater', omens: ['fixed-form'], kept: false, now: false },
      { round: 9, tier: 'final', omens: null, kept: false, now: false },
    ], false, 5, true);
    const ports = disc.match(/<\w+ class="disc-port"[^>]+>/g)!;
    expect(ports).toHaveLength(9);
    ports.forEach((port, i) => {
      expect(port).toContain(`data-tip="measure" data-round="${i + 1}"`);
      expect(port.includes('data-act="inspect"')).toBe(i === 4 || i === 5);
    });
    expect(socketTip(past, null)).not.toMatch(/inspect|open for details/i);
  });

  it('keeps one tab stop as the live Measure reaches and leaves an Omen beyond IX', () => {
    const next = { round: 12, tier: 'lesser' as const, omens: null, kept: false, now: false };
    for (const round of [10, 11, 12]) {
      const disc = discSigns([next], true, round);
      expect(disc.match(/tabindex="0"/g)).toHaveLength(1);
      expect(disc).toContain(`data-round="${round}" tabindex="0"`);
      expect(disc).toMatch(/class="disc-port"[^>]*data-round="12"/);
    }
  });

  it('reads the live and recorded totals and only adjusts a future target once its Omen is revealed', () => {
    const tip = (round: number, omens: OmenId[] | null = null, recorded = false) => tipHtml(
      { dataset: { tip: 'measure', round: String(round) } } as unknown as HTMLElement,
      {
        round: 1, actions: 1, scoreExact: '45', targetExact: '125',
        record: recorded ? { measure: { score: '139', target: '125', actionsLeft: 0 } } : null,
        challenge: { sockets: [{ round: 3, tier: 'lesser', omens, kept: false, now: false }] },
      } as unknown as Model,
    );
    expect(tip(1)).toContain('45 of 125 · 1 action left');
    expect(tip(1, null, true)).toContain('139 of 125 · 0 actions left');
    expect(tip(2)).toContain('Opening target 300');
    expect(tip(3)).toContain('Opening target 650');
    expect(tip(3)).not.toContain('The Unfinished Figure');
    expect(tip(3, ['unfinished-figure'])).toContain('Opening target 975');
  });

  it('shows the unknown sign and tip if a revealed slot has no scheduled Omen', () => {
    const empty = { round: 9, tier: 'final' as const, omens: [], kept: false, now: true };
    const hidden = { ...empty, omens: null };
    expect(discSigns([empty], false)).toBe(discSigns([hidden], false));
    expect(socketTip(empty, null)).toBe(socketTip(hidden, null));
  });

  it('announces the Greater Omen after IV and shows it beside Measure V', () => {
    const tip = socketTip({ round: 6, tier: 'greater', omens: null, kept: false, now: false }, null);
    expect(tip).toContain('after Measure IV.');
    const next = prepareMeasure({ seed: 11, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null }, 5);
    const notice = noticeMarkup(next, { round: 6, omens: ['fixed-form'], tier: 'greater' });
    expect(notice).toContain('data-act="inspect" data-round="6"');
    expect(notice).toContain('Measure VI: <b>The Fixed Stars</b>');
  });

  it('pins the next Measure and the Final Omen in the Workshop', () => {
    const next = prepareMeasure({ seed: 11, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null }, 7, { severity: 'minor', kinds: ['dormant'] });
    const notice = noticeMarkup(next, { round: 9, omens: ['eclipse'], tier: 'final' });
    expect(noticeMarkup(next, { round: 9, omens: [], tier: 'final' })).not.toContain('notice-later');
    const [summary, rules] = notice.split('<div class="notice-rules"');
    expect(summary).toContain('data-act="inspect" data-round="9"');
    expect(rules).not.toContain('data-round="9"');
    expect(notice).toMatch(/Next · Measure VII/);
    expect(notice).toMatch(/Dormancy/);
    expect(notice).toMatch(/Measure IX: <b>The Long Shadow<\/b>/);
    expect(notice).toMatch(/data-act="inspect" data-round="7"/);
    const sheet = inspectMarkup(next, geometry, [], false);
    expect(sheet).toMatch(/inspect-face/);
    expect(sheet).toMatch(/lines open at the start/);
  });
});

describe('the closing words', () => {
  const all = [...OPENING, ...TRADITIONS.map((t) => t.text), VICTORY.title, ...VICTORY.lines, DEFEAT.title, ...DEFEAT.lines, BEYOND.title, BEYOND.line].join('\n');

  it('name the outcome and next destination', () => {
    expect(VICTORY.title).toBe('The Ninth Is Complete');
    expect(DEFEAT.title).toBe('Attempt Over');
    expect(BEYOND.line).toBe('Your next stop is the Workshop. Prepare for Measure X.');
  });

  it('never break the fourth wall or fall back on game words', () => {
    expect(all).not.toMatch(/\b(game|player|click|loot|boss|level up|round|run|endless|certificate)\b/i);
  });
});

describe('each Omen\'s rule, as written for one Attempt', () => {
  const stone = (id: string, intrinsic: Stone['intrinsic'], type: Stone['type'] = 'ordinary', enhancements: Stone['type'][] = []): Stone =>
    ({ id, color: 'red', intrinsic, type, enhancements, baseValue: 10 });
  const plain = [stone('a', 'stone'), stone('b', 'stone')];
  const instrumentNames = INSTRUMENT_IDS.map((id) => INSTRUMENT_DEFS[id].name.replace(/^The /, ''));
  const natureNames = Object.values(INTRINSIC_DEFS).map((def) => def.name).filter((name) => name !== 'Stone');
  const relicNames = Object.values(RELIC_DEFS).map((def) => def.name);
  const engravingNames = Object.values(ENGRAVING_DEFS).map((def) => def.name);

  it('names no instrument but the one at the board, and nothing the Attempt does not own', () => {
    for (const instrument of INSTRUMENT_IDS) {
      const ctx = ruleContext(plain, [], [[], []], emptyFormationLevels(1), instrument);
      const own = INSTRUMENT_DEFS[instrument].name.replace(/^The /, '');
      for (const id of OMEN_IDS) {
        const text = omenRule(id, 'gold', ctx);
        expect(text).not.toMatch(CLEAN);
        for (const name of instrumentNames) if (name !== own) expect(text, `${id} under ${instrument}`).not.toMatch(new RegExp(`\\b${name}\\b`));
        for (const name of relicNames) expect(text, id).not.toContain(name);
        for (const name of engravingNames) expect(text, id).not.toMatch(new RegExp(`\\b${name} engraving`));
        // The Pale Stone names the nature it silences, whether or not any are owned.
        if (id !== 'pale-stone') for (const name of natureNames) expect(text, id).not.toMatch(new RegExp(`\\b${name}\\b`));
      }
    }
  });

  it('names what the Attempt does own', () => {
    const stones = [stone('a', 'gold', 'golden'), stone('b', 'eternal'), stone('c', 'ember', 'onyx'), stone('d', 'mirror')];
    const mastery = { ...emptyFormationLevels(1), simple: 3 };
    const ctx = ruleContext(stones, ['the-returning-note', 'hourglass'], [['echo'], ['royal'], []], mastery, 'reckoner');
    expect(omenRule('hollow', null, ctx)).toContain('The Returning Note and Flamel\'s Hourglass');
    expect(omenRule('erasure', null, ctx)).toContain('Gilded and Onyx, on two of your stones');
    expect(omenRule('unwritten', null, ctx)).toContain('Royal and The Echo, on two points');
    expect(omenRule('extinguished', null, ctx)).toContain('your Eternal stones, your Ember stones, the Echo engraving and The Returning Note');
    expect(omenRule('false-geometry', null, ctx)).toContain('Simple Mill (level III)');
    expect(omenRule('dimmed-instrument', null, ctx)).toBe('The Reckoner is inactive this Measure: it adds nothing and learns nothing. Nothing it has learned is lost.');
    expect(omenRule('pale-stone', 'gold', ctx)).toContain('One of your stones is Gold.');
    expect(omenRule('pale-stone', 'gold', ctx)).toContain('A Mirror cannot copy the lost ability.');
    expect(omenRule('eclipse', null, ctx)).toContain('including the Onyx inscription and the Royal engraving.');
  });

  it('says plainly when the Omen has nothing of yours to touch', () => {
    const ctx = ruleContext(plain, [], [[], []], emptyFormationLevels(1), 'astrolabe');
    expect(omenRule('hollow', null, ctx)).toBe('Every relic is inactive. You have none at present.');
    expect(omenRule('unwritten', null, ctx)).toBe('Every engraving on the board is inactive. None has been cut yet.');
    expect(omenRule('erasure', null, ctx)).toBe('Every inscription is inactive. None of your stones has one at present.');
    expect(omenRule('pale-stone', 'ruby', ctx)).toContain('None of your stones is Pearl at present.');
  });

  it('keeps the plain rule for every Attempt where none is given', () => {
    for (const id of OMEN_IDS) expect(omenRule(id, null)).toBe(OMEN_DEFS[id].effect);
  });

  it('writes the tailored rule into the Omen page, the inspection sheet and the Workshop notice', () => {
    const ctx = ruleContext(plain, ['hourglass'], [[], []], emptyFormationLevels(1), 'carillon');
    const measure = omenMeasure('hollow', 9);
    const geometry = boardOf('classic');
    for (const html of [omenIntroMarkup(measure, '120', false, ctx), inspectMarkup(measure, geometry, [], false, ctx), noticeMarkup(measure, null, ctx)]) {
      expect(html).toContain('Every relic is inactive: Flamel\'s Hourglass.');
    }
  });

  it('changes its key when what is owned changes', () => {
    const before = ruleContext(plain, [], [[], []], emptyFormationLevels(1), 'astrolabe');
    const after = ruleContext(plain, ['hourglass'], [[], []], emptyFormationLevels(1), 'astrolabe');
    expect(ruleKey(before)).not.toBe(ruleKey(after));
  });
});

it('keeps the Omen through the last move on a loss', () => {
  const omen = omenMeasure('black-sun', 9);
  expect(tableMeasure('playing', omen, null, false)).toBe(omen);
  expect(tableMeasure('defeat', omen, null, true)).toBe(omen);
  expect(tableMeasure('defeat', omen, null, false)).toBe(omen);
});

it.each(['shop', 'victory'] as const)('keeps the Omen through winning playback before %s and switches to the recorded board', phase => {
  const omen = phase === 'shop' ? omenMeasure('broken-serpent', 6) : omenMeasure('black-sun', 9);
  const recorded = { ...omen };
  expect(tableMeasure(phase, omen, null, true)).toBe(omen);
  expect(tableMeasure(phase, omen, recorded, false)).toBe(recorded);
  expect(tableMeasure(phase, omen, null, false)).toBeNull();
});

it('redraws occupied fractures and keeps a closed Instability mark over its stone', () => {
  const measure: MeasureChallenge = { ...clearMeasure(3), kind: 'omen', fracture: [1], unstable: [2], steps: 3 };
  const stone: Stone = { id: 'a', type: 'ordinary', color: 'red', baseValue: 10 };
  const key = layerKey(measure, [null, null, null]);
  expect(layerKey(measure, [stone, null, null])).toBe(key);
  expect(layerKey(measure, [null, stone, null])).not.toBe(key);
  expect(layerKey(measure, [null, null, stone])).toBe(key);
  expect(boardLayer(measure, boardOf('classic'), [null, null, stone])).toContain('aff unstable closed');
});

it('redraws when an Affliction moves or changes kind within a Measure', () => {
  const measure: MeasureChallenge = { ...clearMeasure(4), kind: 'affliction', bound: [2], afflictions: ['binding'] };
  const key = layerKey(measure, []);
  expect(layerKey({ ...measure, bound: [3] }, [])).not.toBe(key);
  expect(layerKey({ ...measure, bound: [], dormant: [2], afflictions: ['dormant'] }, [])).not.toBe(key);
});

describe('Attempt results', () => {
  it('reports an action limit with the score, target and exact shortfall', () => {
    expect(endingLine({ round: 5, ending: 'actions', lastScore: '379', lastTarget: '400' }))
      .toBe('Measure V. You ran out of actions. You scored 379 of 400, 21 points short.');
  });

  it('distinguishes a blocked board and subtracts large scores before formatting', () => {
    const message = endingLine({ round: 12, ending: 'stuck', lastScore: '9007199254740992', lastTarget: '9007199254740993' });
    expect(message).toContain('could not place, move or discard');
    expect(message).toContain('1 point short');
  });
});
