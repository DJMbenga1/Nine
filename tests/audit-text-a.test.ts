import { describe, expect, it } from 'vitest';
import { emptyBoard } from '../src/game/board';
import { clearMeasure, prepareMeasure } from '../src/game/challenge';
import { DISCARD_RELICS, RELIC_DEFS, emptyFormationLevels, standardRetention } from '../src/game/defs';
import { buyRelic, createRun, endRound, restockShop, setTarget } from '../src/game/game';
import { suppressionOf } from '../src/game/omens';
import { evaluateTransition } from '../src/game/scoring';
import type { GameState, MeasureChallenge, OmenId, RelicId, Stone } from '../src/game/types';
import { openInventory, rollBays, rollBonus } from '../src/game/workshop';
import { masteryNote, omenRule, pointNotes, ruleContext } from '../src/omens';
import { omenIntroMarkup } from '../src/omenview';
import { createPlaylog, observe, playlogText, wareLabel } from '../src/playlog';
import { TERMS } from '../src/terms';
import { bonusHeading, codexMarkup } from '../src/view';
import { stone } from './helpers';

const { readFileSync } = await import('node:fs' as string);

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen'];

function omenMeasure(omens: OmenId[], round: number): MeasureChallenge {
  return prepareMeasure({ seed: 7, boardId: 'classic', enabled: true, schedule: [], pale: 'gold', combinedFrom: null }, round, { omens });
}

/** A visit to the Workshop after the first Measure, with these relics. */
function visit(seed: number, relics: RelicId[] = []): GameState {
  const reached = setTarget({ ...createRun(seed, { keepsakes: false }), relics, relicsAcquired: relics }, 0);
  const opened = reached.phase === 'playing' ? endRound(reached) : reached;
  expect(opened.phase).toBe('shop');
  return opened;
}

/** The visit opened again, as an Omen that earned `earned` relics would leave it. */
function reopened(state: GameState, earned: number): GameState {
  const rolled = openInventory({ ...state, challenge: { ...state.challenge, extraRelics: earned } });
  return { ...state, rng: rolled.rng, shop: rolled.shop };
}

describe('K130: the Codex counts the discard relics', () => {
  it('says as many relics act on a discard as DISCARD_RELICS holds, and as the README says', () => {
    const codex = codexMarkup();
    const count = WORDS[DISCARD_RELICS.length];
    expect(codex).toContain(`${count} relics act on a discard`);
    expect(codex).not.toContain('Nine relics act on a discard');
    const readme: string = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    expect(readme).toContain(`${count} relics reward discarding`);
  });
});

describe('K131: the Codex promises a service beside the cull only now and then', () => {
  it('no longer says every visit offers one other service', () => {
    const codex = codexMarkup();
    expect(codex).not.toContain('beside one other service');
    expect(codex).toContain('A cull is offered at every visit, and another service only now and then.');
  });

  it('matches the case: the cull every visit, another service at some visits and not at others', () => {
    const others = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const shop = openInventory(createRun(seed)).shop;
      expect(shop.services[0].id).toBe('cull');
      others.add(shop.services.length - 1);
    }
    expect(others).toEqual(new Set([0, 1]));
  });
});

describe('K132: The Appraiser\'s relic is not credited to an Omen', () => {
  it('marks the Appraiser\'s relic, and the stand names it, not the Omen', () => {
    const state = visit(11, ['appraiser']);
    expect(state.challenge.extraRelics).toBe(0);
    expect(state.shop?.bonus).toHaveLength(1);
    expect(state.shop?.bonus?.[0].appraiser).toBe(true);
    const { label, head } = bonusHeading(state.shop?.bonus);
    expect(label).not.toContain('Omen');
    expect(head).not.toContain('Earned');
    expect(label).toContain(RELIC_DEFS.appraiser.name);
    expect(wareLabel(state, 'bonus', 0)).toContain(`(${RELIC_DEFS.appraiser.name}'s)`);
  });

  it('still credits the Omen with what it earned, alone or beside the Appraiser\'s', () => {
    const omen = reopened(visit(12), 1);
    expect(omen.shop?.bonus).toEqual([{ id: omen.shop!.bonus![0].id, sold: false }]);
    expect(bonusHeading(omen.shop?.bonus)).toEqual({ label: 'Earned by the Omen', head: 'Earned <span>· extra relic</span>' });
    expect(wareLabel(omen, 'bonus', 0)).toContain('(the Omen\'s)');

    const both = reopened(visit(12, ['appraiser']), 1);
    expect(both.shop?.bonus?.map((offer) => !!offer.appraiser)).toEqual([false, true]);
    const { label, head } = bonusHeading(both.shop?.bonus);
    expect(label).toContain('Earned by the Omen');
    expect(label).toContain(RELIC_DEFS.appraiser.name);
    expect(head).not.toMatch(/^Earned/);
  });

  it('draws the same relics in the same order as before the mark, and the restock and the purchase keep working', () => {
    const opening = visit(13, ['appraiser']);
    const state = { ...opening, challenge: { ...opening.challenge, extraRelics: 1 } };
    const bays = rollBays(state, state.rng, null);
    const plain = rollBonus(state, bays.rng, 2, bays.shop);
    const opened = openInventory(state);
    expect(opened.shop.bonus?.map((offer) => offer.id)).toEqual(plain.bonus.map((offer) => offer.id));
    expect(opened.rng).toEqual(plain.rng);

    let game: GameState = { ...state, rng: opened.rng, shop: opened.shop, money: 99 };
    game = restockShop(game).state;
    expect(game.shop?.bonus).toEqual(opened.shop.bonus);
    const id = game.shop!.bonus![1].id;
    const bought = buyRelic(game, 1, true);
    expect(bought.ok).toBe(true);
    expect(bought.state.relics).toContain(id);
    expect(bought.state.shop?.bonus?.[1]).toEqual({ id, sold: true, appraiser: true });
  });
});

describe('K134: mastery levels past X in Roman numerals', () => {
  it('writes the Ledger\'s Omen note and False Geometry\'s rule in Roman numerals at any level', () => {
    expect(masteryNote(omenMeasure(['false-geometry'], 6), 12, 2)).toContain('Your mastery: level XII, breakthrough ×2.');
    expect(masteryNote(omenMeasure(['false-geometry'], 6), 10)).toContain('level X.');
    const ctx = ruleContext([], [], [], { ...emptyFormationLevels(1), simple: 14 }, 'astrolabe');
    expect(omenRule('false-geometry', null, ctx)).toContain('Simple Mill (level XIV)');
  });

  it('numbers playtest rows and the result beyond the Ninth in Roman numerals', () => {
    const log = createPlaylog();
    observe(log, createRun(7, { challenges: false }));
    observe(log, setTarget(createRun(7, { challenges: false }), 0));
    expect(log.measures).toHaveLength(1);
    log.measures.push({ ...log.measures[0], round: 10 }, { ...log.measures[0], round: 12, kept: false });
    const text = playlogText(log, { board: 'Classic', instrument: 'the Astrolabe' });
    expect(text).toContain('| X | ');
    expect(text).toContain('| XII (lost) | ');
    expect(text).toContain('ended in Measure XII');
    expect(text).not.toMatch(/\| 1[02]\b/);
  });
});

describe('K136: The Long Shadow names what it sets at ×1', () => {
  const crown = stone({ id: 'c', intrinsic: 'crown' });
  const unstable = stone({ id: 'u', type: 'unstable' });

  it('leaves out the Crown nature, whose ×2 is on the whole mill, and names the Unstable inscription', () => {
    const crowned = omenRule('eclipse', null, ruleContext([crown], [], [], emptyFormationLevels(1), 'astrolabe'));
    expect(crowned).not.toContain('Crown');
    const shaken = omenRule('eclipse', null, ruleContext([crown, unstable], [], [], emptyFormationLevels(1), 'astrolabe'));
    expect(shaken).toContain('including the Unstable inscription.');
    expect(shaken).not.toContain('Crown stones');
    // The Crown inscription (Sovereign) multiplies a single stone, and is still named.
    const sovereign = omenRule('eclipse', null, ruleContext([stone({ id: 's', type: 'crown' })], [], [], emptyFormationLevels(1), 'astrolabe'));
    expect(sovereign).toContain('the Sovereign inscription');
  });

  it('as the scorer has it: a Crown mill is not touched, an Unstable stone is', () => {
    const scored = (stones: Record<number, Stone>, omens: OmenId[]) => {
      const board = emptyBoard();
      for (const [pos, entry] of Object.entries(stones)) board[Number(pos)] = entry;
      return evaluateTransition({
        board, previousCompleted: [], scoredLines: [], relics: [], millUpgrade: 0, firstMillScored: false,
        action: 'place', movedStoneId: null, challenge: { suppression: suppressionOf(omens, null) },
      }).mills[0];
    };
    // The Crown on 0 stands in two mills at once (0-1-2 and 6-7-0), so each scores its ×2.
    const crowned = { 0: crown, 1: stone({ id: 'a' }), 2: stone({ id: 'b' }), 6: stone({ id: 'd' }), 7: stone({ id: 'e' }) };
    expect(JSON.stringify(scored(crowned, ['eclipse']))).toContain('Crown ×2');
    expect(scored(crowned, ['eclipse']).total).toBe(scored(crowned, []).total);
    const shaken = { 0: unstable, 1: stone({ id: 'a' }), 2: stone({ id: 'b' }) };
    expect(scored(shaken, ['eclipse']).total).toBeLessThan(scored(shaken, []).total);
  });
});

describe('K141: The False Geometry\'s tailored rule keeps the breakthrough', () => {
  it('says no breakthrough multiplies a formation, with studied formations and without', () => {
    const studied = omenRule('false-geometry', null, ruleContext([], [], [], { ...emptyFormationLevels(1), simple: 7 }, 'astrolabe'));
    expect(studied).toContain('Simple Mill (level VII) among them, and no breakthrough multiplies any of them.');
    expect(studied).toContain('Your mastery and breakthroughs are not lost, and each formation you score still earns practice.');
    const none = omenRule('false-geometry', null, ruleContext([], [], [], emptyFormationLevels(1), 'astrolabe'));
    expect(none).toContain('no breakthrough multiplies it');
    expect(none).toContain('still earns practice');
  });
});

describe('K142: paired Omens beyond the Ninth', () => {
  it('puts the plural on the tier, never on the Ninth', () => {
    const pair = { ...omenMeasure(['eclipse', 'broken-serpent'], 12), tier: 'final' as const };
    expect(omenIntroMarkup(pair, '1', false)).toContain('Measure XII · Final Omens, beyond the Ninth, together</p>');
    expect(omenIntroMarkup(pair, '1', false)).not.toContain('Ninths');
    const single = { ...omenMeasure(['eclipse'], 12), tier: 'final' as const };
    expect(omenIntroMarkup(single, '1', false)).toContain('Measure XII · Final Omen, beyond the Ninth</p>');
    const ninth = { ...omenMeasure(['eclipse', 'broken-serpent'], 9), tier: 'final' as const };
    expect(omenIntroMarkup(ninth, '1', false)).toContain('Measure IX · Final Omens, together</p>');
  });
});

describe('K144: a wild stone on Stained Glass stays wild, however it was made wild', () => {
  const glass = (erased = false): MeasureChallenge => ({
    ...clearMeasure(4), kind: 'affliction', stained: [{ pos: 2, color: 'blue' }],
    ...(erased ? { kind: 'omen' as const, omens: ['erasure' as const], tier: 'lesser' as const } : {}),
  });
  const glassNote = (on: Stone, wildIds: string[] = [], erased = false) => {
    const board: (Stone | null)[] = Array(24).fill(null);
    board[2] = on;
    return pointNotes(glass(erased), 2, board, [], undefined, wildIds).find((note) => note.name === 'Stained Glass')?.text ?? '';
  };

  it('says a Prism-inscribed or brushed stone stays wild, and a plain one counts as the glass', () => {
    const prism = glassNote(stone({ id: 'p', color: 'red', type: 'prism' }));
    expect(prism).toContain('The red stone here is tinted blue and stays wild.');
    expect(prism).not.toContain('counts as blue');
    const brushed = glassNote(stone({ id: 'w', color: 'red' }), ['w']);
    expect(brushed).toContain('The red stone here is tinted blue and stays wild.');
    expect(glassNote(stone({ id: 'n', color: 'prismatic' }))).toContain('The prismatic stone here is tinted blue and stays wild.');
    expect(glassNote(stone({ id: 'r', color: 'red' }))).toContain('The red stone here counts as blue while it stands here.');
    expect(glassNote(stone({ id: 'b', color: 'blue' }), ['b'])).toContain('The stone here is blue already.');
  });

  it('reads the Prism inscription as the scorer does: silenced under The Erasure', () => {
    expect(glassNote(stone({ id: 'p', color: 'red', type: 'prism' }), [], true)).toContain('The red stone here counts as blue while it stands here.');
  });
});

describe('K145: the glossary gives retention its ceiling', () => {
  it('says standard retention stops at 100%, as standardRetention does', () => {
    const means = TERMS.flatMap((group) => group.terms).find((term) => term.term === 'Retention')!.means;
    expect(means).toContain('up to 100%');
    expect(standardRetention(11)).toBe(100);
    expect(standardRetention(14)).toBe(100);
  });
});
