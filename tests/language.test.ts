import { describe, expect, it } from 'vitest';
import { AFFLICTION_DEFS, SEAL_DEFS } from '../src/game/challenge';
import { AUSPICE_DEFS, ENGRAVING_DEFS, FORMATION_DEFS, RELIC_DEFS, SERVICE_DEFS, STONE_DEFS, emptyFormationLevels } from '../src/game/defs';
import { INSTRUMENT_DEFS } from '../src/game/instruments';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import { OMEN_DEFS } from '../src/game/omens';
import type { Stone } from '../src/game/types';
import { AFFLICTION_FLAVOR, AUSPICE_FLAVOR, BEYOND, BOARD_FLAVOR, CODEX_MARGINS, DEFEAT, ENGRAVING_FLAVOR, INSCRIPTION_FLAVOR, INSTRUMENT_FLAVOR, LINEAGE, LINEAGE_NOTE, NATURE_FLAVOR, OPENING, PLATE_NOTES, RELIC_FLAVOR, RESISTANCE, SERVICE_FLAVOR, TRADITIONS, TRADITIONS_NOTE, VICTORY } from '../src/lore';
import { omenRule, ruleContext } from '../src/omens';
import { LINES } from '../src/shopkeeper';
import { ACHIEVEMENTS } from '../src/achievements';
import { DEGREES } from '../src/game/degrees';
import { featWords } from '../src/game/feats';
import { RECEIPTS } from '../src/game/receipts';
import { FINDS, LADDER } from '../src/game/unlocks';
import { THEME_INFO } from '../src/themes';
import { BOARDS } from '../src/game/boards';
import { advice } from '../src/keeperBook';
import { codexMarkup } from '../src/view';
import { catalog } from '../src/folios';
import { TERMS, UNSAID, SCORING_GUIDE } from '../src/terms';

// Include hidden entries without exposing them in an unopened Codex.
const allOmens = Object.values(OMEN_DEFS).map(def => def.id);

/** Every rule a player reads, by where it comes from. */
function rules(): [string, string][] {
  const out: [string, string][] = [];
  for (const def of Object.values(RELIC_DEFS)) out.push([`relic ${def.name}`, def.effect]);
  for (const def of Object.values(INTRINSIC_DEFS)) out.push([`nature ${def.name}`, def.ability]);
  for (const def of Object.values(STONE_DEFS)) out.push([`inscription ${def.name}`, def.ability]);
  for (const def of Object.values(ENGRAVING_DEFS)) out.push([`engraving ${def.name}`, def.effect]);
  for (const def of Object.values(AUSPICE_DEFS)) out.push([`Auspice ${def.name}`, `${def.effect} ${def.short}`]);
  for (const def of Object.values(SERVICE_DEFS)) out.push([`service ${def.name}`, def.effect]);
  for (const def of Object.values(AFFLICTION_DEFS)) out.push([`Affliction ${def.name}`, def.effect]);
  for (const def of Object.values(SEAL_DEFS)) out.push([`Seal ${def.name}`, def.condition]);
  for (const def of Object.values(FORMATION_DEFS)) out.push([`formation ${def.name}`, def.requirement]);
  for (const def of Object.values(INSTRUMENT_DEFS)) out.push([`device ${def.name}`, def.ability]);
  for (const board of Object.values(BOARDS)) out.push([`board ${board.name}`, board.blurb]);
  for (const id of allOmens) {
    out.push([`Omen ${OMEN_DEFS[id].name}`, omenRule(id, 'gold')]);
    out.push([`Omen ${id} base rule`, OMEN_DEFS[id].effect], [`Keeper advice ${id}`, advice[id]]);
  }
  // The Omens as written for an Attempt that owns a little of everything, under every device.
  const stone = (id: string, intrinsic: Stone['intrinsic'], type: Stone['type'] = 'ordinary'): Stone =>
    ({ id, color: 'red', intrinsic, type, enhancements: [], baseValue: 10 });
  const stones = [stone('a', 'gold', 'golden'), stone('b', 'eternal'), stone('c', 'ember', 'onyx'), stone('d', 'mirror'), stone('e', 'void')];
  for (const { id: instrument } of Object.values(INSTRUMENT_DEFS)) {
    const ctx = ruleContext(stones, ['the-returning-note', 'hourglass'], [['echo'], ['royal'], []], { ...emptyFormationLevels(1), simple: 3 }, instrument);
    for (const id of allOmens) out.push([`Omen ${OMEN_DEFS[id].name} with ${instrument}`, omenRule(id, 'ember', ctx)]);
  }
  for (const group of TERMS) for (const term of group.terms) out.push([`term ${term.term}`, term.means]);
  // What the player is asked to do, and what a medal says was done.
  for (const [name, rule] of DEGREES) out.push([`Degree ${name}`, rule]);
  for (const rung of LADDER) out.push([`deed ${rung.deed}`, rung.words]);
  for (const find of FINDS) out.push([`find ${find.id}`, featWords(find.feat, find.n)]);
  for (const room of Object.values(THEME_INFO)) out.push([`room ${room.name}`, `${room.place} ${room.earn}`]);
  for (const { id, words } of ACHIEVEMENTS) out.push([`achievement ${id}`, words]);
  return out;
}

/** Every line of flavor and every word the Shopkeeper says. */
function flavor(): [string, string][] {
  const out: [string, string][] = [];
  OPENING.forEach((line, i) => out.push([`opening ${i}`, line]));
  for (const t of TRADITIONS) out.push([`tradition ${t.name}`, `${t.concern} ${t.text}`]);
  for (const school of LINEAGE) out.push([`lineage ${school.name}`, `${school.when} ${school.text}`]);
  out.push(['lineage note', LINEAGE_NOTE]);
  out.push(['traditions note', TRADITIONS_NOTE]);
  RESISTANCE.forEach((line, i) => out.push([`resistance ${i}`, line]));
  const tables = { affliction: AFFLICTION_FLAVOR, inscription: INSCRIPTION_FLAVOR, engraving: ENGRAVING_FLAVOR, auspice: AUSPICE_FLAVOR, service: SERVICE_FLAVOR };
  for (const [kind, table] of Object.entries(tables)) for (const [id, line] of Object.entries(table)) out.push([`${kind} ${id}`, line ?? '']);
  for (const [id, line] of Object.entries(INSTRUMENT_FLAVOR)) out.push([`device ${id}`, line]);
  for (const [id, line] of Object.entries(BOARD_FLAVOR)) out.push([`board ${id}`, line]);
  for (const [id, line] of Object.entries(NATURE_FLAVOR)) out.push([`nature ${id}`, line]);
  for (const [id, line] of Object.entries(RELIC_FLAVOR)) out.push([`relic ${id}`, line]);
  for (const id of allOmens) out.push([`Omen ${id}`, OMEN_DEFS[id].observation]);
  for (const id of allOmens) out.push([`Omen ${id} plate`, `${OMEN_DEFS[id].motif} ${PLATE_NOTES[id] ?? ''}`]);
  for (const [name, page] of Object.entries({ VICTORY, DEFEAT, BEYOND })) out.push([name, Object.values(page).flat().join(' ')]);
  for (const [occasion, lines] of Object.entries(LINES)) lines.forEach((line, i) => out.push([`Shopkeeper ${occasion} ${i}`, line]));
  for (const note of CODEX_MARGINS) out.push([`margin ${note.at}`, `${note.text} ${note.reply?.text ?? ''}`]);
  return out;
}

describe('the language of the table', () => {
  it('gives every rule its plain words: nothing held, kept, set aside or activated', () => {
    const broken: string[] = [];
    for (const [where, text] of rules()) {
      for (const { word, say } of UNSAID) {
        const found = text.match(word);
        if (found) broken.push(`${where}: "${found[0]}" (say ${say}) in "${text}"`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('uses the same terms in the Codex instructions and the rules they explain', () => {
    const codex = codexMarkup();
    const practice = catalog([]).practice.entries.map(entry => entry.rule);
    for (const rule of Object.values(SCORING_GUIDE)) {
      expect(practice).toContain(rule);
      expect(codex).toContain(rule);
    }
    for (const rule of practice) {
      for (const { word, say } of UNSAID) expect(rule, say).not.toMatch(word);
    }
    for (const id of ['practice', 'stones', 'inscriptions', 'relics', 'boards', 'formations']) {
      const page = codex.split(`id="codex-${id}">`)[1].split('</article>')[0];
      const paragraphs = [...page.matchAll(/<p>(.*?)<\/p>/gs)].map(match => match[1].replace(/<[^>]+>/g, ''));
      expect(paragraphs.length, id).toBeGreaterThan(0);
      for (const paragraph of paragraphs) {
        for (const { word, say } of UNSAID) expect(paragraph, `${id} · ${say}`).not.toMatch(word);
      }
    }
  });

  it('keeps flavor and the Shopkeeper free of the vaguest words too', () => {
    const vague = UNSAID.slice(0, 3);
    const broken: string[] = [];
    for (const [where, text] of flavor()) {
      for (const { word } of vague) {
        const found = text.match(word);
        if (found) broken.push(`${where}: "${found[0]}" in "${text}"`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('spells in the American way', () => {
    const british = /\b(colour\w*|neighbour\w*|practis\w+|recognis\w+|favour\w*|harbour\w*|centre\w*|grey\w*|parlour\w*|honour\w*|armour\w*|cancell\w+|travell\w+|quarrell\w+|jewellery|vapour\w*|spelt)\b/i;
    const broken: string[] = [];
    for (const [where, text] of [...rules(), ...flavor(), ...ACHIEVEMENTS.map(({ id, name }) => [`achievement ${id}`, name]), ...RECEIPTS.map(({ title, line }) => [`receipt ${title}`, line])]) {
      const found = text.match(british);
      if (found) broken.push(`${where}: "${found[0]}"`);
    }
    expect(broken).toEqual([]);
  });

  it('counts one as one on a medal, and writes an before a vowel', () => {
    const medals = FINDS.map(({ feat, n }) => featWords(feat, n));
    expect(medals).toContain('an engraving on the board');
    expect(medals).toContain('owning an Eclipse');
    expect(medals.filter((words) => /(^| )1 |\ba [aeiou]/i.test(words))).toEqual([]);
  });

  it('names each thing once: no word in the glossary is defined twice', () => {
    const seen = new Set<string>();
    for (const group of TERMS) {
      for (const term of group.terms) {
        expect(seen.has(term.term.toLowerCase()), term.term).toBe(false);
        seen.add(term.term.toLowerCase());
      }
    }
  });

  it('never gives two different things the same name', () => {
    const owners = new Map<string, string>();
    const claim = (name: string, what: string) => {
      const prior = owners.get(name);
      expect(prior === undefined || prior === what, `${name} is both ${prior} and ${what}`).toBe(true);
      owners.set(name, what);
    };
    for (const def of Object.values(RELIC_DEFS)) claim(def.name.replace(/^The /, ''), 'a relic');
    for (const def of Object.values(STONE_DEFS)) claim(def.name, 'an inscription');
    for (const def of Object.values(ENGRAVING_DEFS)) claim(def.name, 'an engraving');
    for (const def of Object.values(AUSPICE_DEFS)) claim(def.name, 'an Auspice');
    for (const def of Object.values(AFFLICTION_DEFS)) if (def.name !== 'Seal') claim(def.name, 'an Affliction');
    for (const def of Object.values(SEAL_DEFS)) claim(def.name, 'a Seal');
    for (const def of Object.values(SERVICE_DEFS)) claim(def.name, 'a service');
  });

  it('names the practitioner in both the title and the lore of new legendaries', () => {
    // The original seventeen predate the convention in docs/lore.md, section 5.
    const originals = new Set([
      'perpetuity', 'the-last-word', 'the-returning-note', 'trinity', 'the-phoenix', 'last-rites',
      'cabinet', 'timekeeper', 'colorblind', 'devils-contract', 'the-invisible-thread', 'the-living-board',
      'the-empty-seat', 'the-alchemical-marriage', 'the-inverted-world', 'the-crooked-rule', 'the-great-transmutation',
    ]);
    const practitioners: Record<string, string> = {
      'shopkeepers-ledger': 'Shopkeeper',
      'brass-punch': 'Shopkeeper',
      'next-pupil': 'Shopkeeper',
      'the-ninth-lamp': 'Shopkeeper',
      'ariadnes-spool': 'Ariadne',
      'picos-chameleon': 'Pico',
      'the-first-stone': 'Imhotep',
      'the-red-king': 'Maier',
      'the-blue-hour': 'Agrippa',
      'the-merchant-king': 'Newton',
      'philosophers-cabinet': 'Della Porta',
      'second-creation': 'Huygens',
      'the-doppelganger': 'Kircher',
    };
    for (const { id, name, fullName, rarity } of Object.values(RELIC_DEFS)) {
      if (rarity !== 'legendary' || originals.has(id)) continue;
      const practitioner = practitioners[id]?.toLowerCase();
      expect(practitioner, `Document the practitioner behind ${name} in docs/lore.md`).toBeTruthy();
      expect(name.toLowerCase(), id).toContain(practitioner);
      expect((fullName ?? name).toLowerCase(), id).toContain(practitioner);
      expect(RELIC_FLAVOR[id].toLowerCase(), id).toContain(practitioner);
    }
  });

  it('names each relic and Omen as a thing of the world, never as a rule', () => {
    const terms = [
      ...Object.values(STONE_DEFS).map((def) => def.name).filter((name) => name !== 'Uninscribed'),
      ...Object.values(ENGRAVING_DEFS).map((def) => def.name),
      ...Object.values(FORMATION_DEFS).map((def) => def.name),
    ];
    const names = [...Object.values(RELIC_DEFS).map((def) => def.name), ...allOmens.map((id) => OMEN_DEFS[id].name)];
    expect(new Set(names.map((name) => name.replace(/^The /, ''))).size, 'two relics or Omens share a name').toBe(names.length);
    for (const name of names) {
      for (const term of terms) expect(new RegExp(`\\b${term}\\b`).test(name), `${name} reads as ${term}`).toBe(false);
    }
    // Short enough for a placard, a banner and a line of the reckoning.
    for (const def of Object.values(RELIC_DEFS)) expect(def.name.length, def.name).toBeLessThanOrEqual(22);
  });
});
