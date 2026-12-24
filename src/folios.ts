import {
  auspiceMark,
  engravingMark,
  formationSketch,
  instrumentArt,
  miniFace,
  relicMedallion,
  serviceSigil,
  stoneSvg,
} from './art';
import { ENGRAVED } from './edition';
import { egDevice } from './art/engraved/devices';
import { omenSign, sealIcon, unknownSign } from './art/omens';
import { kindIcon } from './omenview';
import { OMEN_DEFS, omenRule } from './omens';
import { OMEN_POOLS } from './game/omens';
import { AFFLICTION_KINDS, AFFLICTION_DEFS, SEAL_KINDS, SEAL_DEFS } from './game/challenge';
import { BOARD_IDS, boardOf } from './game/board';
import { INSTRUMENT_IDS, INSTRUMENT_DEFS } from './game/instruments';
import { INTRINSIC_IDS, INTRINSIC_DEFS, SHOP_RARITY_WEIGHTS } from './game/intrinsic';
import {
  availableRelic,
  repeatCut,
  repeatMark,
  stacking,
  uniqueRelics,
  RELIC_IDS,
  RELIC_DEFS,
  FORMATION_ROWS,
  FORMATION_DEFS,
  ENGRAVING_IDS,
  ENGRAVING_DEFS,
  SPECIAL_TYPES,
  STONE_DEFS,
  SERVICE_IDS,
  SERVICE_DEFS,
  AUSPICE_KINDS,
  AUSPICE_DEFS,
  inscriptionPrice,
  relicPrice,
} from './game/defs';
import * as lore from './lore';
import { hintFor } from './unlockView';
import type { Opened, Rung } from './game/unlocks';
import { TERMS } from './terms';
import { readyCodexArt } from './art/codex/shelf';
import type { CodexArtId } from './art/codex';
import { bellFinds } from './fourthBell';

export interface Entry {
  name: string;
  rule: string;
  art?: () => string;
  group?: string;
  price?: number;
  note?: string;
  margin?: string;
  secret?: boolean;
  /** How to open a locked entry. */
  hint?: string;
  mark?: string;
  /** Something to do with it, as a key under its words. */
  act?: { act: string; words: string };
}
export interface Chapter {
  name: string;
  entries: Entry[];
  style?: 'reading' | 'terms';
  tiers?: readonly string[];
}
export const index = [
  ['The Table', 'practice', 'formations', 'boards', 'devices', 'terms'],
  ['The Workshop', 'relics', 'stones', 'inscriptions', 'engravings', 'services'],
  ['The Measure', 'omens', 'afflictions', 'seals', 'auspices'],
  ['Manuscripts', 'opening', 'lineage', 'traditions'],
];
const colors = ['red', 'blue', 'green'] as const;
const tiers = SHOP_RARITY_WEIGHTS.map((w) => w.rarity);
const signs = ['lesser', 'greater', 'final'] as const;
const plate = (id: CodexArtId) => () => readyCodexArt(id);
const order = (a: Entry, b: Entry) => a.name.replace(/^The /, '').localeCompare(b.name.replace(/^The /, ''), 'en');
const schools: Record<string, string> = {
  Pythagoras: 'pythagoras',
  'Dr. John Dee': 'dee',
  'The Theosophical Society': 'theosophists',
};
const emblems = ['emblem-philosophy', 'emblem-alchemy', 'emblem-spirit'] as const;

// Build the index once per visit. Only ink the plates on the two visible leaves.
export function catalog(met: readonly string[], open?: Opened): Record<string, Chapter> {
  const known = new Set(met);
  /** A locked entry keeps its picture, to print in silhouette, and gives up its name for a hint. */
  function lock(is: boolean | undefined, entry: Entry, find: (rung: Rung) => boolean | undefined): Entry[] {
    if (is !== false) return [entry];
    const hint = hintFor(find);
    return hint ? [{ name: '', rule: '', secret: true, hint, group: entry.group, art: entry.art }] : [];
  }
  const opens = (a: Entry, b: Entry) => Number(!!a.secret) - Number(!!b.secret);
  return {
    relics: {
      name: 'Relics',
      tiers,
      entries: RELIC_IDS.filter(availableRelic)
        .flatMap((id) => {
          const d = RELIC_DEFS[id];
          return lock(open?.pool.relics.includes(id), {
            name: d.fullName ?? d.name,
            rule: d.effect,
            group: d.rarity,
            price: relicPrice(id),
            mark: [id === 'shopkeepers-ledger' && 'No. CC', stacking() && uniqueRelics.has(id) && 'Unique']
              .filter(Boolean)
              .join(' · '),
            art: () => relicMedallion(id),
            note: lore.RELIC_FLAVOR[id],
            margin: d.name.includes('Hall of Mirrors')
              ? 'relics-entries'
              : id === 'shopkeepers-ledger'
                ? 'relics'
                : undefined,
          }, (rung) => rung.drawers?.some((drawer) => drawer.relics.includes(id)));
        })
        .sort((a, b) => opens(a, b) || order(a, b)),
    },
    stones: {
      name: 'Stones',
      tiers,
      entries: INTRINSIC_IDS.map((id, i) => {
        const d = INTRINSIC_DEFS[id];
        return {
          name: d.name,
          rule: d.ability,
          note: lore.NATURE_FLAVOR[id],
          group: d.rarity,
          price: SHOP_RARITY_WEIGHTS.find((w) => w.rarity === d.rarity)?.price,
          margin: d.name === 'Pearl' ? 'stones-natures' : i === 0 ? 'stones' : undefined,
          art: () =>
            id === 'stone'
              ? `<span class="f-trio">${colors.map((color) => stoneSvg({ id: 'folio-' + color, color, type: 'ordinary', intrinsic: id })).join('')}</span>`
              : stoneSvg({ id: `folio-n-${id}`, color: colors[i % 3], type: 'ordinary', intrinsic: id }),
        };
      }).sort(order),
    },
    inscriptions: {
      name: 'Inscriptions',
      entries: SPECIAL_TYPES.flatMap((type, i) => lock(open?.pool.inscriptions.includes(type), {
        name: STONE_DEFS[type].name,
        rule: STONE_DEFS[type].ability,
        note: lore.INSCRIPTION_FLAVOR[type],
        price: inscriptionPrice(type),
        mark: stacking() && !repeatCut(type) ? 'Once per stone' : '',
        art: () => stoneSvg({ id: `folio-i-${type}`, color: colors[i % 3], type }),
      }, (rung) => rung.inscriptions?.includes(type))).sort((a, b) => opens(a, b) || order(a, b)),
    },
    engravings: {
      name: 'Engravings',
      entries: ENGRAVING_IDS.flatMap((id, i) => lock(open?.pool.engravings.includes(id), {
        ...ENGRAVING_DEFS[id],
        rule: ENGRAVING_DEFS[id].effect,
        note: lore.ENGRAVING_FLAVOR[id],
        art: () => engravingMark(id),
        mark: stacking() && !repeatMark(id) ? 'Once per point' : '',
        margin: i === 0 ? 'engravings' : undefined,
      }, (rung) => rung.engravings?.includes(id))).sort((a, b) => opens(a, b) || order(a, b)),
    },
    services: {
      name: 'Services',
      entries: SERVICE_IDS.map((id, i) => ({
        ...SERVICE_DEFS[id],
        rule: SERVICE_DEFS[id].effect,
        note: lore.SERVICE_FLAVOR[id],
        art: () => serviceSigil(id, {}, 'sigil'),
        margin: i === 0 ? 'services' : undefined,
      })).sort(order),
    },
    auspices: {
      name: 'Auspices',
      entries: AUSPICE_KINDS.map((id) => ({
        name: AUSPICE_DEFS[id].name,
        rule: AUSPICE_DEFS[id].effect,
        note: lore.AUSPICE_FLAVOR[id],
        art: () => auspiceMark(id),
      })).sort(order),
    },
    boards: {
      name: 'Boards',
      entries: BOARD_IDS.flatMap((id) => {
        const d = boardOf(id);
        return lock(open?.boards.includes(id), {
          name: d.name,
          rule: d.blurb,
          note: lore.BOARD_FLAVOR[id],
          art: () => miniFace(d, 4),
          margin: d.name.includes('Ascetic') ? 'boards' : undefined,
        }, (rung) => rung.board === id);
      }),
    },
    devices: {
      name: 'Devices',
      entries: [...INSTRUMENT_IDS.flatMap((id, i) => lock(open?.devices.includes(id), {
        name: INSTRUMENT_DEFS[id].name,
        rule: INSTRUMENT_DEFS[id].ability,
        note: lore.INSTRUMENT_FLAVOR[id],
        margin: INSTRUMENT_DEFS[id].name.includes('Balance') ? 'devices' : undefined,
        art: () => (ENGRAVED ? egDevice(id) : instrumentArt(id, i + 3)),
      }, (rung) => rung.device === id)), {
        name: 'The Bell by the Board',
        rule: bellFinds().open ? 'Not a device. The string has been taken off its clapper.' : 'Not a device. Its clapper is bound with string, and a paper tag hangs from the end.',
        art: () => readyCodexArt(bellFinds().open ? 'closing-bell-free' : 'closing-bell'),
        act: { act: 'bell-tag', words: 'Read the tag' },
      }],
    },
    formations: {
      name: 'Formations',
      entries: FORMATION_ROWS.flat().map((id, i) => ({
        name: FORMATION_DEFS[id].name,
        rule: FORMATION_DEFS[id].requirement,
        art: () => formationSketch(id, i),
        margin: id === 'bridge' ? 'formations-breakthrough' : undefined,
      })),
    },
    omens: {
      name: 'Omens',
      tiers: signs,
      entries: signs.flatMap((group) =>
        OMEN_POOLS[group].map(
          (id, i): Entry =>
            known.has(id)
              ? {
                  name: OMEN_DEFS[id].name,
                  rule: omenRule(id, null),
                  note: OMEN_DEFS[id].observation,
                  group,
                  art: () => omenSign(id, 'omen-sign'),
                  margin: i === 0 ? 'omens' : i === 1 ? 'omens-tiers' : undefined,
                }
              : { name: '', rule: '', secret: true, group, art: () => unknownSign('omen-sign unknown') }
        )
      ),
    },
    afflictions: {
      name: 'Afflictions',
      entries: AFFLICTION_KINDS.filter((id) => id !== 'seal')
        .map((id) => ({
          name: AFFLICTION_DEFS[id].name,
          rule: AFFLICTION_DEFS[id].effect,
          note: lore.AFFLICTION_FLAVOR[id],
          art: () => kindIcon(id, 'crimson', { color: id === 'locked' ? 'blue' : 'red' }),
        }))
        .sort(order),
    },
    seals: {
      name: 'Seals',
      entries: SEAL_KINDS.map((id) => ({
        name: SEAL_DEFS[id].name,
        rule: SEAL_DEFS[id].condition,
        mark: 'Opens for this Measure',
        art: () => sealIcon(id),
      })).sort(order),
    },
    terms: {
      name: 'Glossary',
      style: 'terms',
      entries: TERMS.flatMap((g) => g.terms.map((t) => ({ name: t.term, rule: t.means, mark: g.title }))).sort(order),
    },
    practice: {
      name: 'Practice',
      style: 'reading',
      entries: [
        {
          name: 'The Attempt',
          art: plate('head-boards'),
          rule: 'Reach the target in each of nine Measures before you run out of actions. Your board and device stay with you through all nine.',
        },
        {
          name: 'An action',
          art: plate('head-practice'),
          rule: 'Place a stone on an empty point, slide one to a neighboring point, or discard one to draw another. Each costs one action.',
        },
        {
          name: 'A mill',
          art: () => formationSketch('restoration', 2),
          rule: 'Line up three stones of one color to score a mill. Slide one out and back to score it again.',
          margin: 'practice-mill',
        },
        {
          name: 'Resonance',
          art: plate('head-formations'),
          rule: 'The first mill on a line each Measure sends resonance through standing mills that share its stones. The Bell sends the full score to every other standing mill, even on a repeat.',
          margin: 'practice-resonance',
        },
        {
          name: 'The Workshop',
          art: plate('head-inscriptions'),
          rule: 'Between Measures, buy stones and relics or study a formation. Inscriptions go on stones. Engravings stay on points.',
        },
      ],
    },
    opening: {
      name: 'The Opening',
      style: 'reading',
      entries: [
        { name: 'The first board', rule: lore.OPENING[1], art: plate('head-opening') },
        { name: 'The notebooks', rule: lore.OPENING[4], art: plate('head-omens') },
        { name: 'The question', rule: lore.OPENING[6], margin: 'opening-6', art: plate('head-practice') },
        { name: 'The last school', rule: lore.OPENING[7], margin: 'opening-7', art: plate('head-arrival') },
      ],
    },
    lineage: {
      name: 'Lineage',
      style: 'reading',
      entries: lore.LINEAGE.map((s) => ({
        name: s.name,
        rule: s.text,
        mark: s.when,
        art: plate('head-lineage'),
        margin: schools[s.name] ? 'lineage-' + schools[s.name] : undefined,
      })),
    },
    traditions: {
      name: 'Traditions',
      style: 'reading',
      entries: lore.TRADITIONS.map((s, i) => ({
        name: s.name,
        rule: s.text,
        art: plate(emblems[i]),
        margin: 'tradition-' + i,
      })),
    },
  };
}
