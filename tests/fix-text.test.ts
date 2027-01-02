import { describe, expect, it, vi } from 'vitest';
import { settingNotes } from '../src/copyistView';
import { discardSlip, relicMarks } from '../src/discardview';
import { figureLines, figureOpening, figureTarget, targetNow } from '../src/game/ash';
import { BOARD_IDS, boardOf, withCrooked } from '../src/game/board';
import { AFFLICTION_KINDS, clearMeasure } from '../src/game/challenge';
import { ENGRAVING_IDS, FORMATION_IDS, RELIC_IDS, RELIC_DEFS, SPECIAL_TYPES, emptyFormationLevels, targetExactForRound } from '../src/game/defs';
import { brokenTarget, openingTarget } from '../src/game/degrees';
import { createRun, grantEngraving, moveStone, placeStone, setTarget } from '../src/game/game';
import { INSTRUMENT_IDS } from '../src/game/instruments';
import { INTRINSIC_IDS } from '../src/game/intrinsic';
import { OMEN_DEFS, OMEN_IDS } from '../src/game/omens';
import { DISCARD_VALUES, HIDDEN_RELICS, censusBonus } from '../src/game/relics';
import { wireRetention } from '../src/game/scoring';
import type { EngravingId, GameState, MeasureChallenge, OmenId, RelicId, Stone } from '../src/game/types';
import { noticeMarkup, omenIntroMarkup, plateMarkup, plateTip, recordChallengeMarkup, socketTip } from '../src/omenview';
import { omenRule, ruleContext } from '../src/omens';
import { cascadeOf, reckon } from '../src/reckoning';
import { denTray, relicTray } from '../src/relictray';
import { caseMarkup, codexMarkup, detailFor, instrumentStatus, keptMarkup, reckoningMarkup, type Model } from '../src/view';
import { asOrdinary, stone } from './helpers';

vi.mock('../src/edition', () => ({ ENGRAVED: true, EDITION: 'engraved', otherEdition: () => ({ href: '', name: '' }) }));

const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function game(...relics: RelicId[]): GameState {
  const state = setTarget(asOrdinary(createRun(23, { challenges: false, keepsakes: false })), 999999);
  return { ...state, relics, relicsAcquired: relics, auspices: [] };
}

const plain = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const owning = (relics: RelicId[], stones: Stone[] = [], engravings: EngravingId[][] = []) =>
  ruleContext(stones, relics, engravings, emptyFormationLevels(1), 'astrolabe');
const ninth = (...omens: OmenId[]): MeasureChallenge => ({ ...clearMeasure(9), kind: 'omen', tier: 'final', omens });

describe('the forecast on the table', () => {
  const main = read('src/main.ts');
  const label = main.slice(main.indexOf('function forecastLabel'), main.indexOf('score.principles'));

  it('names the formation before the free placement of The Compass, so the formation is the heading', () => {
    expect(label.indexOf("names.push('The Compass · Free placement')")).toBeGreaterThan(label.indexOf('of score.achievements'));
  });

  it('says a bonus is paid on each line whenever two lines earn it, not only in a Double Mill', () => {
    expect(label).toContain('score.mills.filter(other => other.formation === mill.formation).length > 1');
    expect(label).not.toContain("=== 'double'");
  });

  it('names what The Afterimage pays back after its half, so that the lines add up to the total', () => {
    const near = { ...game(), challenge: { ...game().challenge, measure: ninth('afterimage') } };
    for (const pos of [0, 1]) near.board[pos] = stone({ id: 'b' + pos });
    near.hand[0] = stone({ id: 'last' });
    const [mill] = placeStone(near, 0, 2).score!.mills;
    const paid = placeStone({ ...near, memory: { ...near.memory, afterimage: { [mill.millId]: '120' } } }, 0, 2).score!;
    const collected = paid.bonuses.find((bonus) => bonus.label === OMEN_DEFS.afterimage.name)!;
    expect(paid.points).toBe(mill.total + collected.amount);
    expect(collected.amount).toBe(120);
    const measure = main.slice(main.indexOf('for (const penalty of penalties) names.push(penalty);'));
    expect(measure.slice(0, measure.indexOf('score.suppressed'))).toMatch(/bonus\.label === OMEN_DEFS\.afterimage\.name\);\s+if \(collected\) names\.push\(/);
  });
});

describe('the scoring terms on the table', () => {
  it('gives the same Bell rule in the case and on the rack, including stacked copies', () => {
    for (const count of [1, 2]) {
      const relics = Array(count).fill('the-ninth-bell');
      const rack = relicMarks(game(...relics))['the-ninth-bell']!;
      const rule = RELIC_DEFS['the-ninth-bell'].effect.replace('×4', '×' + 4 ** count);
      expect(rule).toContain('each direct mill on your last action');
      expect(rule).toContain('Board awards are unchanged');
      expect(rack.note).toContain(rule);
      expect(plain(caseMarkup({ phase: 'shop', relics, stones: [] } as unknown as Model))).toContain(rule);
    }
  });

  it('matches the worked Reflection example to the actual score', () => {
    const state = game('the-ninth-bell');
    for (const pos of [0, 1, 2, 4, 5]) state.board[pos] = stone({ id: 'b' + pos });
    state.completedMills = state.scoredLines = [0];
    state.hand[0] = stone({ id: 'last' });
    const score = placeStone({ ...state, actions: 1, firstMillScored: true }, 0, 6).score!;
    const [mill] = score.mills;
    expect(score.achievements[0].id).toBe('reflection');
    expect(codexMarkup()).toContain(`${mill.raw} × ${mill.factor} + ${score.achievements[0].points} = ${score.exact}`);
  });
});

describe('the Codex on formations passed over', () => {
  it('says a full ring never scores a Reflection on its own sides, as the scorer has it', () => {
    const rule = 'Completing a full ring never scores a Reflection on its own sides, even if the ring has already been paid.';
    expect(codexMarkup()).toContain(rule);
    const state = game();
    for (const pos of [0, 1, 2, 3, 4, 5, 6]) state.board[pos] = stone({ id: 'b' + pos });
    state.completedMills = [0, 1, 2];
    state.scoredLines = [0, 1, 2];
    state.hand[0] = stone({ id: 'last' });
    const ring = placeStone({ ...state, actions: 9 }, 0, 7);
    expect(ring.score!.achievements.map((award) => award.id)).toEqual(['perfect-ring']);
    const back = moveStone(moveStone(ring.state, 1, 9).state, 9, 1);
    expect(back.score!.mills.length).toBeGreaterThan(0);
    expect(back.score!.achievements).toEqual([]);
  });
});

describe('targets under The Unfinished Figure', () => {
  const measure = ninth('unfinished-figure', 'hollow');
  const state = (degree: number) => ({ challenge: { ...game().challenge, measure }, boardId: 'classic' as const, seed: 41, round: 9, degree });

  it.each([0, 18])('gives the Workshop the target the Measure opens at, at Degree %i', (degree) => {
    expect(figureOpening(measure, openingTarget(9, degree))).toBe(targetNow(state(degree), []));
    expect(figureOpening(ninth('hollow'), openingTarget(9, degree))).toBe(openingTarget(9, degree));
    const view = read('src/view.ts');
    const strip = view.slice(view.indexOf('function nextMeasureMarkup'));
    expect(strip.slice(0, strip.indexOf('\n}\n'))).toContain('figureOpening(upcoming, openingTarget(');
  });

  it('gives the page and the strip what six lines off the figure leave of the Seal', () => {
    const figure = figureLines('classic', 41 + 9);
    const others = [...Array(20).keys()].filter((line) => !figure.includes(line)).slice(0, 6);
    const left = targetNow(state(18), others);
    expect(figureOpening(measure, brokenTarget(9, 18))).toBe(left);
    expect(left).toBe('22500');
    expect(plain(omenIntroMarkup(measure, '45000', false, null, 18))).toContain('After 6 lines it falls to 22500, and further for each line of the figure.');
    expect(plain(noticeMarkup(measure, null, null, { degree: 18 }))).toContain('6 lines → 22500');
    expect(plain(omenIntroMarkup(ninth('hollow'), '30000', false, null, 18))).toContain('After 6 lines it falls to 15000.');
  });

  it('promises the next line no more than it takes off', () => {
    // One line of the figure takes the Seal's step and the figure's.
    expect(Number(targetNow(state(18), [figureLines('classic', 41 + 9)[0]]))).toBe(34375);
    const view = read('src/view.ts');
    expect(view).toContain("model.figure && model.figure.count < 4 ? ' or less' : ''");
    expect(view.match(/nextTarget\(next, lines\)/g)).toHaveLength(2);
  });
});

describe('the record of a Measure under The Unfinished Figure', () => {
  const record = (target: string, lines: number, ...omens: OmenId[]) => plain(keptMarkup({
    measure: {
      round: 9, endless: false, board: [], hand: [], score: '99999', target, actionsLeft: 0, mills: 6, doubles: 0, formations: emptyFormationLevels(0),
      best: '1', reward: 6, spare: 0, omenMoney: 0, omenRelics: 0, measure: ninth(...omens),
    },
  } as unknown as Parameters<typeof keptMarkup>[0], 'The Classic', { level: 18, lines }));

  it('gives the target the Measure opened at, whichever lines lowered it', () => {
    for (const count of [0, 1, 2, 3, 4]) {
      const target = figureTarget(brokenTarget(9, 18), count);
      expect(record(target, 6, 'unfinished-figure', 'hollow')).toContain(`6 distinct lines · Target 45000 → ${target}`);
    }
    expect(record('15000', 6, 'hollow')).toContain('6 distinct lines · Target 30000 → 15000');
    expect(record('12345', 6, 'unfinished-figure', 'hollow')).not.toContain('distinct lines');
  });
});

describe('an Omen names what it silences', () => {
  it('names the relics that score a stone or a mill again, and lets the others work', () => {
    const relics: RelicId[] = ['the-collectors-eye', 'the-conjunction', 'crossroads', 'three-principles', 'the-opposition', 'the-silver-diptych', 'sundial', 'hourglass'];
    const ctx = owning(relics);
    for (const id of ['extinguished', 'dissonance'] as const) {
      const rule = omenRule(id, null, ctx);
      for (const relic of relics) expect(rule.includes(RELIC_DEFS[relic].name), `${id}: ${relic}`).toBe(relic !== 'hourglass');
    }
    expect(omenRule('dissonance', null, ctx)).toMatch(/Your natures and other relics still work\.$/);
    expect(omenRule('dissonance', null, owning(['sundial']))).toBe('Resonance, the Astrolabe, every second scoring of a stone and Sundial are inactive together. Your natures still work.');
    expect(omenRule('dissonance', null, owning(['hourglass']))).toMatch(/Your natures and relics still work\.$/);
  });

  it('agrees with the names, one or many', () => {
    const rule = (relics: RelicId[], stones: Stone[] = []) => omenRule('extinguished', null, owning(relics, stones));
    expect(rule(['three-principles'])).toBe('No stone scores more than once in a mill this Measure. The Three Principles make no mill score again this Measure.');
    expect(rule(['sundial'])).toContain('Sundial makes no mill score again');
    expect(rule(['crossroads'])).toContain('The Twin Roads make no stone score again');
    expect(rule(['the-conjunction', 'the-opposition'], [stone({ id: 'e', intrinsic: 'ember' })]))
      .toBe('No stone scores more than once in a mill: your Ember stones and The Conjunction make no stone score again this Measure. The Opposition makes no mill score again. An Ember still burns out after it scores.');
    // These still score a mill again.
    expect(rule(['the-sacrificial-altar'])).toBe('No stone scores more than once in a mill this Measure.');
  });

  it('names The Prism Cut and Dee’s Black Mirror under The Long Shadow', () => {
    expect(omenRule('eclipse', null, owning(['looking-glass'], [], [['prismatic']]))).toContain("including the Prism Cut engraving and Dee's Black Mirror.");
    expect(omenRule('eclipse', null, owning([], [], [['prismatic', 'royal'], ['looking-glass']]))).toMatch(/the (Royal and Prism Cut|Prism Cut and Royal) engravings\./);
  });

  it('says that The Returning Note keeps its ×5 under The Long Shadow', () => {
    expect(omenRule('eclipse', null)).toContain('relics alike. The Returning Note still counts ×5. Flat bonuses');
    expect(omenRule('eclipse', null, owning(['the-returning-note']))).toBe('Every multiplier on a single stone counts as ×1. The Returning Note still counts ×5. Flat bonuses and multipliers on the whole mill are not affected.');
    expect(omenRule('eclipse', null, owning(['the-returning-note', 'looking-glass']))).toContain("including Dee's Black Mirror. The Returning Note still counts ×5.");
    expect(omenRule('eclipse', null, owning([]))).not.toContain('Returning Note');
  });

  it('names no line by a number the board never shows', () => {
    expect(omenRule('division', null)).toContain('on a tie, the preview shows which.');
    expect(omenRule('division', null)).not.toMatch(/lower line/);
  });

  it('names copies of a relic once under The Hollow, and counts every copy', () => {
    const rule = (...relics: RelicId[]) => omenRule('hollow', null, owning(relics));
    expect(rule('hourglass', 'hourglass', 'ouroboros')).toContain("inactive: Flamel's Hourglass ×2 and Ouroboros.");
    expect(rule('hourglass', 'hourglass')).toContain("Flamel's Hourglass ×2. No points, multiplier, retention, money, action or protection comes from them.");
    expect(rule('hourglass', 'hourglass', 'ouroboros', 'sundial', 'painter', 'furnace')).toContain('all six of your relics');
  });

  it('calls two Omens Final Omens everywhere', () => {
    const pair = ninth('unfinished-figure', 'hollow');
    const socket = { round: 9, tier: 'final' as const, omens: pair.omens, kept: false, now: true };
    for (const html of [noticeMarkup(pair, null), plateMarkup(pair), plateTip(pair), recordChallengeMarkup(pair), omenIntroMarkup(pair, '1', false), socketTip(socket, null)]) {
      expect(plain(html)).toContain('Final Omens');
    }
    expect(plain(noticeMarkup(ninth('hollow'), null))).not.toContain('Final Omens');
  });
});

describe('the words for finishing a Measure', () => {
  it('never asks the player to keep a Measure, in the Codex or anywhere else', () => {
    expect(plain(codexMarkup())).toContain('Complete the Ninth to open Degree I.');
    for (const file of ['src/view.ts', 'src/degreeView.ts', 'src/game/degrees.ts', 'src/game/feats.ts', 'src/game/unlocks.ts', 'src/themes.ts', 'src/folios.ts']) {
      const said = read(file).split('\n').filter((line) => !/^\s*(\/\/|\/?\*)/.test(line)).join('\n');
      expect(said, file).not.toMatch(/\b(keep|keeping|kept) (the Ninth|a Measure|Measure\b)/i);
      expect(said, file).not.toMatch(/(The Ninth|Degree|eighteen|Attempt, and) kept\b/);
    }
  });
});

describe('labels name the right source, place and count', () => {
  it('tags a halving by The Empty Seat or The Crooked Rule as a relic, and one by an Omen as an Omen', () => {
    const state = game('the-empty-seat');
    state.board[0] = stone({ id: 'a' });
    state.hand[0] = stone({ id: 'c' });
    const result = placeStone(state, 0, 2);
    const beats = reckon(result);
    const mill = beats.find((beat) => beat.kind === 'mill')!;
    if (mill.kind !== 'mill') throw new Error('No line scored.');
    expect(cascadeOf(mill).at(-1)).toMatchObject({ kind: 'penalty', label: 'The Empty Seat', relic: 'the-empty-seat' });
    for (const [penalty, relic] of [['The Crooked Rule ×½', 'the-crooked-rule'], [`${OMEN_DEFS.fading.name} ×½`, null]] as const) {
      expect(cascadeOf({ ...mill, penalties: [penalty] }).at(-1)).toMatchObject({ kind: 'penalty', relic });
    }
    const sheet = plain(reckoningMarkup({
      beats, board: result.snapshot!.board, before: '0', after: result.state.scoreExact, total: result.score!.exact,
      round: 1, action: 1, motion: result.motion!, mastery: result.state.mastery,
    }));
    expect(sheet).toContain('Relic The Empty Seat');
    expect(sheet).not.toContain('Omen The Empty Seat');
  });

  it('counts placements and slides, not actions, to the Scribe’s next ink', () => {
    const state = game();
    const instrument = { ...state.instrument, ink: [{ pos: 0, color: 'red' as const }, { pos: 3, color: 'red' as const }], strokes: 1 };
    const model = { instrumentId: 'scribe', instrument, ink: [{ pos: 0, color: 'red', in: 1 }] } as unknown as Model;
    expect(instrumentStatus(model)).toBe('Next placement or slide · red ink');
    expect(instrumentStatus(model, true)).toBe('Next stone · red ink');
    const later = { ...model, ink: [{ pos: 0, color: 'red', in: 2 }] } as unknown as Model;
    expect(instrumentStatus(later)).toBe('In 2 placements or slides · red ink');
    expect(instrumentStatus(later, true)).toBe('In 2 stones · red ink');
    const words = [...settingNotes({ strip: [0, 3] } as never, { ...state, instrument }).values()].map((note) => note.words);
    expect(words).toEqual(['Red ink, with your next placement or slide', 'Red ink, in 3 placements or slides']);
  });

  it('gives a stone on the board its base value and its point, without drawing it again when it slides', () => {
    const view = read('src/view.ts');
    const label = view.match(/const label = `[^\n]*, base \$\{stone\.baseValue\}, point \$\{pos \+ 1\}`;/);
    expect(label).toBeTruthy();
    expect(view.match(/const stamp = `\$\{wild\}[^\n]*/)![0]).not.toContain('pos');
  });

  it('ends no line of the discard slip with a full stop, since they are read out joined by one', () => {
    for (const color of ['red', 'prismatic'] as const) {
      const state = game('painter', 'the-pelican');
      state.hand[0] = stone({ id: 'c', color });
      const lines = discardSlip(state, 0)!.lines.map((line) => line.text);
      expect(lines.some((line) => line.startsWith('The Painter'))).toBe(true);
      for (const line of lines) expect(line).not.toMatch(/\.$/);
    }
  });

  it('numbers a point in Roman numerals wherever it is shown', () => {
    const state = grantEngraving(game('the-reversal', 'the-doppelganger', 'the-wandering-sigil'), 5, 'echo');
    state.board[4] = stone({ id: 'a' });
    state.board[8] = stone({ id: 'b', color: 'blue' });
    const texts: string[] = [];
    for (const mode of [{ kind: 'swap-source' }, { kind: 'reverse', from: 4 }, { kind: 'copy' }] as const) {
      const tray = relicTray(state, mode as never, null)!;
      texts.push(tray.prompt ?? '', ...tray.choices.flatMap((choice) => [choice.label, choice.title ?? '']));
    }
    expect(texts).toEqual(expect.arrayContaining([expect.stringContaining('at V'), expect.stringContaining('at IX'), expect.stringContaining('point V ')]));
    const shop = setTarget(state, 0);
    const sigil = denTray(shop, { pos: 5, id: 'echo' }, true)!.sigil!;
    texts.push(sigil.prompt, ...sigil.points.map((point) => point.label));
    expect(sigil.prompt).toBe('Move The Echo from point VI to an unengraved point.');
    for (const text of texts) expect(text).not.toMatch(/\b(at|points?) \d/i);
    // The Shopkeeper's book names a crooked line by its corner.
    expect(withCrooked(boardOf('classic')).millNames.filter((name) => name.startsWith('Crooked')).join()).toMatch(/^(Crooked line at point [IVX]+,?)+$/);
    // Every visible label, in the source: an Arabic point is left to the spoken labels alone.
    for (const file of ['src/relictray.ts', 'src/malachite.ts', 'src/pyre.ts', 'src/main.ts', 'src/game/scoring.ts']) {
      expect(read(file), file).not.toMatch(/point (\$\{|' \+ \()\w+(\.\w+)? ?\+ ?1/i);
    }
  });

  it('counts one more scoring for each copy of The Silver Diptych, as the scorer plays it', () => {
    const text = (n: number) => plain(caseMarkup({ phase: 'shop', relics: Array(n).fill('the-silver-diptych'), stones: [] } as unknown as Model));
    expect(text(1)).toContain('the older of the two mills scores again.');
    for (const n of [2, 3]) {
      expect(text(n)).toContain(`the older of the two mills scores ${n} additional times.`);
      const state = game(...Array<RelicId>(n).fill('the-silver-diptych'));
      for (const pos of [0, 1, 2, 4, 5]) state.board[pos] = stone({ id: 'b' + pos });
      state.completedMills = [0];
      state.scoredLines = [0];
      state.hand[0] = stone({ id: 'c' });
      const score = placeStone(state, 0, 6).score!;
      expect(score.achievements.map((award) => award.id)).toEqual(['reflection']);
      expect(score.diptych).toHaveLength(n);
    }
  });

  it('sends nobody to restock for an extra, which a restock never replaces', () => {
    const state = setTarget(game(), 0);
    const shop = { ...state.shop!, bonus: [{ id: 'empty-sleeve' as const, sold: true }], relics: [{ id: 'chalk' as const, sold: true }] };
    const model = { shop, money: 5, round: 1, relics: [], stones: [], picking: null, eligible: [] } as unknown as Model;
    expect(detailFor(model, { kind: 'bonus', offer: 0 })).toContain('>Sold.</p>');
    expect(detailFor(model, { kind: 'relic', offer: 0 })).toContain('>Sold. Restock to see new items.</p>');
  });
});

describe('the published numbers', () => {
  const counts = {
    boards: BOARD_IDS.length, devices: INSTRUMENT_IDS.length, Measures: 9, relics: RELIC_IDS.length - HIDDEN_RELICS.length,
    natures: INTRINSIC_IDS.filter((id) => id !== 'stone').length, inscriptions: SPECIAL_TYPES.length, engravings: ENGRAVING_IDS.length,
    formations: FORMATION_IDS.length, Omens: OMEN_IDS.length, Afflictions: AFFLICTION_KINDS.length,
  };

  it('match the game on the press page and in the marketing copy', () => {
    const press = read('press.html');
    for (const [what, n] of Object.entries(counts)) expect(press).toContain(`<li><span>${n}</span>${what}</li>`);
    const offered = RELIC_IDS.filter((id) => !HIDDEN_RELICS.includes(id));
    const rarities = (['common', 'uncommon', 'rare', 'legendary'] as const)
      .map((rarity) => `${offered.filter((id) => RELIC_DEFS[id].rarity === rarity).length} ${rarity}`).join(', ');
    expect(read('docs/marketing.md')).toContain(`${counts.relics} relics (${rarities})`);
    for (const page of [press, read('docs/marketing.md')]) {
      for (const what of ['relics', 'natures', 'inscriptions', 'engravings', 'formations', 'Omens'] as const) {
        const said = [...page.matchAll(new RegExp(`\\b(\\d+) ${what}\\b`, 'g'))].map((match) => Number(match[1]));
        expect(said.length, what).toBeGreaterThan(0);
        for (const n of said) expect(n, what).toBe(counts[what]);
      }
    }
    expect(read('README.md')).toContain(`offers ${counts.relics} relics, ${counts.engravings} engravings and ${counts.inscriptions} inscriptions`);
  });

  it('match the rules in the README', () => {
    const readme = read('README.md');
    expect(readme).toContain(`gives each stone +${censusBonus(2)} points for every other stone you own before multipliers. With 15 stones, each gets +${censusBonus(15)}.`);
    expect(readme).toContain(`adds ${wireRetention(2, 1)} percentage points of retention per standing mill after the first, up to ${wireRetention(24, 1)} per copy`);
    expect(readme).toContain(`the Undertaker (+${DISCARD_VALUES.undertaker} to every mill and replay`);
    expect(readme).toContain(`The Censer banks the base value of each discarded stone, plus ${DISCARD_VALUES.censer} points a stone,`);
    expect(readme).toContain('stores twice the base value of the first real stone lost to burnout or absorption each Measure, at least 120 points');
    const rise = (round: number) => Math.round(Number(targetExactForRound(round)) / Number(targetExactForRound(round - 1)) * 100 - 100);
    expect([10, 12, 13, 14].map(rise)).toEqual([50, 50, 55, 60]);
    expect(readme).toContain('the targets of X to XII are each half again the last, and from XIII the rise grows by 5 points a Measure (55%, 60% and so on)');
    expect(readme).not.toContain('Each subsequent target increases by 50%');
  });
});
