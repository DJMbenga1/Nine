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
import { pressKey } from './game/receipts';
import { ALL_DEPTH_IDS, DEPTH_IDS, DEPTHS, depthBoard } from './game/depths';
import { ENGRAVED } from './edition';
import { egDevice } from './art/engraved/devices';
import { omenSign, sealIcon, unknownSign } from './art/omens';
import { kindIcon } from './omenview';
import { OMEN_DEFS, OMEN_IDS, degreeNote, omenRule } from './omens';
import { OMEN_POOLS } from './game/omens';
import { AFFLICTION_KINDS, AFFLICTION_DEFS, SEAL_KINDS, SEAL_DEFS } from './game/challenge';
import { BOARD_IDS, boardOf } from './game/board';
import { automatonFinds } from './automaton';
import { foundBoards, foundDevices } from './found';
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
import { spokenOf } from './firstGame';
import { HIDDEN_RELICS } from './game/relics';
import * as lore from './lore';
import { UNKNOWN } from './unlockView';
import { LADDER, type Opened } from './game/unlocks';
import { SCORING_GUIDE, TERMS } from './terms';
import { readyCodexArt } from './art/codex/shelf';
import type { CodexArtId } from './art/codex';
import { bellFinds } from './fourthBell';
import { LETTERS, practitionerFinds } from './practitioner';
import { farRoom } from './art/farside';
import { darkPage, figurePicture, nineLamp, unsignedPage } from './art/secretArt';
import { endingsFor, omensOvercome, secrets } from './secrets';
import { ASH_NOTES } from './ashNotes';
import { ashSight, tenthFinds, tenthStage } from './tenthInk';
import { loadProfile } from './profile';

export interface Entry {
  name: string;
  entryId?: string;
  rule: string;
  art?: () => string;
  group?: string;
  price?: number;
  note?: string;
  margin?: string;
  secret?: boolean;
  /** Not yet unlocked. */
  locked?: boolean;
  mark?: string;
  /** Something to do with it, as a key under its words. */
  act?: { act: string; words: string };
}
/** Stable address for player notes and copyist marks. */
export function entryKey(chapter: string, entry: Entry): string {
  return `${chapter}/${entry.entryId ?? entry.name}`;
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
  ['The Measure', 'omens', 'afflictions', 'seals', 'auspices', 'depths'],
  ['Manuscripts', 'opening', 'lineage', 'traditions', 'leaves'],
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

/** The leaves tucked in at the back: each is a clue until it is answered. */
function looseLeaves(): Entry[] {
  const { marks, deeds } = loadProfile();
  const best = Math.max(0, ...Object.values(marks));
  const dark = deeds.includes('black-sun');
  const drawn = secrets().has('figure');
  const signed = secrets().has('signed');
  const done = omensOvercome();
  const ending = endingsFor(best, true).at(-1);
  const tenth = tenthStage();
  const { backs: { length: backs }, invited } = tenthFinds();
  const { answered: { length: letters }, open: chair } = practitionerFinds();
  return [
    {
      name: 'The lamp on the counter',
      art: () => nineLamp(best),
      rule: best >= 18 ? 'Nine wicks, all lit, and somebody has sat up with every one.'
        : best >= 9 ? `Nine wicks, all lit. ${best > 9 ? `${best - 9} of them ${best === 10 ? 'has' : 'have'} been tended through the night.` : 'They will want tending.'}`
        : `Nine wicks. ${best ? `${best} ${best === 1 ? 'is' : 'are'} lit, one for each Degree you have completed.` : 'None is lit.'} He says it does not like to be moved.`,
      ...(ending ? { act: { act: ending, words: 'Sit up with him again' } } : {}),
    },
    {
      name: 'The dark page',
      art: () => darkPage(dark),
      rule: dark ? 'The ink has cracked down the middle. There was a board under it all along, with pieces gone.'
        : 'Somebody has inked this page out, edge to edge. Nine small fires were drawn on it first. Tilt it and they still show.',
      note: dark ? '~~Nobody won.~~ The Fractured was what they had left.' : '“When the ninth fire went out there were nine stones on the board. Nobody had won.”',
    },
    {
      name: 'The empty figure',
      art: () => `<svg data-engraved="true" viewBox="-34 -42 68 84" aria-hidden="true">${figurePicture(drawn)}</svg>`,
      rule: drawn ? 'It has been filled in. The sitter seems pleased with the hat.'
        : 'A frame, ruled and numbered, with nothing in it. The caption is finished: “Three bare stones on three bare points. Drawn from life, somewhere Beyond the Ninth.”',
      note: drawn ? 'There is one like it on the wall of the study.' : 'He will not sit for it with anything cut into him, or into the floor.',
    },
    {
      name: 'The unsigned page',
      art: () => unsignedPage(done, OMEN_IDS.length, signed),
      rule: signed ? 'One line for every Omen, and a name at the foot. It is yours.'
        : `A line for every Omen, each written by whoever overcame it. ${done} of ${OMEN_IDS.length} are in your hand. There is room at the foot for a name.`,
      note: signed ? 'The ninth page of the locked drawer is loose.' : 'I should like to know who finishes this.',
    },
    ...(tenth === 'picture' || tenth === 'bottle' ? [{
      name: 'The picture of the study',
      rule: 'It came up through a blank plate, laid over two others. It is the study, but the room in it is not quite this one.',
      note: 'It is pinned up beside the old board.',
    }] : []),
    ...(tenth === 'ink' ? [{
      name: 'The tenth ink',
      rule: `It is ash. ${Object.keys(ASH_NOTES).length} entries in this book have something written under them in it, and there are three plates that were never bound in.`,
      note: 'There were nine of them, and he was the youngest. The other eight wrote these. They are mostly about him.',
      act: { act: 'tenth-sight', words: ashSight() ? 'Put ash sight away' : 'Use ash sight' },
    }] : []),
    ...(backs ? [{
      name: 'The plates that were never bound',
      rule: `${['One Omen has', 'Two Omens have', 'Three Omens have'][backs - 1]} been found on the back of another. ${invited ? `${OMEN_DEFS[invited].name} has been asked to the Ninth.` : 'They only come if they are asked.'}`,
      act: { act: 'tenth-omens', words: 'Look at them' },
    }] : []),
    ...(letters ? [{
      name: 'Letters from the other counter',
      ...(chair ? { art: () => farRoom('') } : {}),
      rule: chair ? 'Five letters in blue pencil, and a drawing of the room downstairs as it looks from the second chair.'
        : `${letters === 1 ? 'One letter' : `${['Two', 'Three', 'Four', 'Five'][letters - 2]} letters`} in blue pencil, each asking for something to be left for the writer to do. ${letters < LETTERS.length ? 'There will be more.' : 'There is one more envelope downstairs.'}`,
      note: chair ? 'One of nine who kept a lamp. The Shopkeeper was the youngest of them.' : 'The hand is the one that wrote in blue in these margins.',
      act: { act: 'letters', words: 'Read the letters' },
    }] : []),
  ];
}

// Build the index once per visit. Only ink the plates on the two visible leaves.
export function catalog(met: readonly string[], open?: Opened): Record<string, Chapter> {
  const known = new Set(met);
  /** A locked entry keeps its picture, to print in silhouette, and gives up its name. */
  const lock = (is: boolean | undefined, entry: Entry): Entry[] =>
    is === false ? [{ name: UNKNOWN, rule: '', secret: true, locked: true, group: entry.group, art: entry.art }] : [entry];
  const opens = (a: Entry, b: Entry) => Number(!!a.secret) - Number(!!b.secret);
  return {
    relics: {
      name: 'Relics',
      tiers,
      entries: RELIC_IDS.filter((id) => availableRelic(id) && spokenOf(id))
        .flatMap((id) => {
          const d = RELIC_DEFS[id];
          return lock(HIDDEN_RELICS.includes(id) || open?.pool.relics.includes(id), {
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
          });
        })
        .sort((a, b) => opens(a, b) || order(a, b)),
    },
    stones: {
      name: 'Stones',
      tiers,
      entries: INTRINSIC_IDS.flatMap((id, i) => {
        const d = INTRINSIC_DEFS[id];
        return lock(open?.pool.natures?.includes(id), {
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
        });
      }).sort((a, b) => opens(a, b) || order(a, b)),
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
      })).sort((a, b) => opens(a, b) || order(a, b)),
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
      })).sort((a, b) => opens(a, b) || order(a, b)),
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
    depths: {
      name: 'Deeper Measures',
      entries: (secrets().has(pressKey) ? ALL_DEPTH_IDS : DEPTH_IDS).map((id,i) => {
        const t = DEPTHS[id];
        const g = depthBoard(id);
        return {
          name:t.name,
          mark:(i<6?'After III':'After VI')+' · '+t.actions+' actions · '+t.target.toLocaleString('en-US')+' points',
          rule:t.rule+' Win '+t.relic+'. '+t.power,
          note:'From Degree V, you can risk your Attempt here. Win to reach the Workshop. Losing or conceding ends the Attempt.',
          art:()=>`<svg data-engraved="true" viewBox="0 0 100 100" fill="currentColor">${g.connections.map(([a,b])=>`<path stroke="currentColor" d="M${g.points[a].x} ${g.points[a].y}L${g.points[b].x} ${g.points[b].y}"/>`).join('')}${g.points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="2.7"/>`).join('')}</svg>`,
        };
      }),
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
      entries: [...BOARD_IDS, ...foundBoards()].flatMap((id) => {
        const d = boardOf(id);
        if (open && !open.boards.includes(id) && LADDER.some((rung) => rung.board === id && rung.unlisted)) return [];
        return lock(id === 'firmament' || open?.boards.includes(id), {
          name: d.name,
          rule: d.blurb,
          note: lore.BOARD_FLAVOR[id],
          art: () => miniFace(d, 4),
          margin: d.name.includes('Ascetic') ? 'boards' : undefined,
          act: id === 'firmament' ? { act: 'sky-chart', words: 'The star chart' } : undefined,
        });
      }),
    },
    devices: {
      name: 'Devices',
      entries: [...[...INSTRUMENT_IDS, ...foundDevices()].flatMap((id, i) => lock(id === 'scribe' || open?.devices.includes(id), {
        name: INSTRUMENT_DEFS[id].name,
        rule: INSTRUMENT_DEFS[id].ability,
        note: id === 'automaton' && automatonFinds().opened ? lore.AUTOMATON_OPEN : lore.INSTRUMENT_FLAVOR[id],
        margin: INSTRUMENT_DEFS[id].name.includes('Balance') ? 'devices' : undefined,
        act: id === 'astrolabe' ? { act: 'sky-astrolabe', words: 'Look at the outermost ring' }
          : id === 'automaton' ? { act: 'automaton', words: 'Look closer' }
          : id === 'scribe' ? { act: 'measures', words: 'Measures on paper' } : undefined,
        art: () => (ENGRAVED ? egDevice(id) : instrumentArt(id, i + 3)),
      })), {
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
          rule: AFFLICTION_DEFS[id].effect + degreeNote(id),
          note: lore.AFFLICTION_FLAVOR[id],
          art: () => kindIcon(id, 'crimson', { color: id === 'locked' ? 'blue' : 'red' }),
        }))
        .sort(order),
    },
    seals: {
      name: 'Seals',
      entries: SEAL_KINDS.map((id) => ({
        name: SEAL_DEFS[id].name,
        rule: SEAL_DEFS[id].condition + degreeNote(id),
        mark: 'Opens for this Measure',
        art: () => sealIcon(id),
      })).sort(order),
    },
    terms: {
      name: 'Glossary',
      style: 'terms',
      entries: TERMS.flatMap((g) => g.terms.map((t) => ({ name: t.term, entryId: t.entryId, rule: t.means, mark: g.title }))).sort(order),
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
          rule: 'Place a stone on an empty point, move a stone on the board, or discard one to draw another. Each normally costs one action.',
        },
        {
          name: 'A mill',
          art: () => formationSketch('restoration', 2),
          rule: 'Line up three stones of one color to score a mill. Sliding one out and back in the same Measure normally scores a Restoration.',
          margin: 'practice-mill',
        },
        {
          name: 'Formations',
          art: plate('head-formations'),
          rule: SCORING_GUIDE.priority,
        },
        {
          name: 'Mill multipliers',
          art: () => formationSketch('reflection', 1),
          rule: SCORING_GUIDE.example,
        },
        {
          name: 'Mill replays',
          art: plate('head-relics'),
          rule: SCORING_GUIDE.replay,
        },
        {
          name: 'Resonance',
          art: plate('head-formations'),
          rule: SCORING_GUIDE.resonance,
          margin: 'practice-resonance',
        },
        {
          name: 'The Workshop',
          art: plate('head-inscriptions'),
          rule: 'Between Measures, buy stones and relics. Inscriptions go on stones. Engravings stay on points. You can buy one study or Breakthrough per visit, even if you restock. From Degree I, the Shopkeeper may offer to pay you for a sacrifice.',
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
    leaves: {
      name: 'Loose leaves',
      style: 'reading',
      entries: looseLeaves(),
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
