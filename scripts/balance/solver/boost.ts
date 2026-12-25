import type { RelicId, EngravingId, StoneType } from '../../../src/game/types';
import { priorities, type Role } from './specialists';
import type { SpecialistPriorities } from './shop';

// Alternative shopping weights for the hard seeds. Invest in persistent
// growth early and concentrate later upgrades on a repeatedly scored stone.
const marks: Partial<Record<EngravingId, number>> = {
  palimpsest: 212,
  momentum: 175,
  royal: 144,
  lens: 117,
  infusion: 126,
  echo: 89,
  empowered: 71,
  reservoir: 96,
  anchor: 91,
  gilded: 79,
  keystone: 74,
  discovery: 56,
  prismatic: 49,
  sanctuary: 33,
};
const stones: Partial<Record<StoneType, number>> = {
  onyx: 215,
  obsidian: 190,
  quartz: 110,
  golden: 67,
  amber: 78,
  ruby: 100,
  jasper: 81,
  emerald: 77,
  mercury: 28,
  sapphire: 29,
  chalcedony: 87,
  prism: 60,
  opal: 53,
  unstable: 0,
  crown: 0,
};
const relics: Partial<Record<RelicId, number>> = {
  'empty-throne': 248,
  'devils-contract': 139,
  'small-fortune': 121,
  'the-accompanist': 136,
  'the-pendulum': 91,
  'the-ninth-bell': 129,
  'the-single-cut': 107,
  'royal-blood': 25,
  'the-pawnbroker': 64,
  'the-kaleidoscope': 48,
  'the-undertaker': 66,
  'the-chromatic-funeral': 49,
  'the-unplayed': 63,
  'the-hermit': 88,
  'the-ashen-coin': 144,
  'the-prodigy': 123,
  'the-retort': 76,
  'opening-move': 94,
  'the-wild-court': 99,
  'alchemists-eye': 63,
  'the-merchant-king': 89,
  'the-second-draft': 14,
  'the-menagerie': 74,
  'the-dividend': 74,
  'last-rites': 86,
  'the-rosetta-stone': 84,
  'the-tallow-candle': 37,
  'the-changeling': 27,
  'crownless-fortune': 83,
  ouroboros: 165,
  isolation: 189,
  offering: 72,
  spindle: 66,
  counterweight: 91,
  sundial: 83,
  hourglass: 108,
  backstage: 73,
  scavenger: 62,
  'the-pelican': 38,
  'the-blue-hour': 0,
  communion: 62,
};
// In the longest searches, try purchases that stay valuable when an Omen
// removes inscriptions, resets base values or forbids a repeated line.
const resilient: Partial<Record<RelicId, number>> = {
  counterweight: 258,
  'empty-throne': 350,
  isolation: 198,
  'opening-move': 198,
  'glass-house': 235,
  'small-fortune': 173,
  'devils-contract': 215,
  'the-menagerie': 144,
  'the-prodigy': 190,
  'the-ashen-coin': 159,
  'master-mason': 146,
  'the-ninth-bell': 197,
  'the-wild-court': 174,
  'the-hermit': 145,
  'the-retort': 102,
  'the-returning-note': 104,
  'the-single-cut': 166,
  'the-pendulum': 96,
  gambler: 151,
  architect: 123,
};
export function boost(role: Role, emphasis: number, protect = false): SpecialistPriorities {
  const normal = priorities(role);
  return (s, m, base) => {
    const offers = s.shop!;
    const late = s.round === 8;
    const early = s.round <= 4;
    const value = normal(s, m, base);
    switch (m[0]) {
      case 'cut': {
        const t = offers.stones[m[1]].type;
        if (protect && s.round === 5 && t === 'unstable') return 155;
        if (protect && s.round >= 6 && !s.engravings.some((m) => m.includes('sanctuary'))) return value * 0.4;
        if (t === 'unstable') return late ? 302 : 0;
        if (t === 'golden' && !early) return 4;
        if (t === 'amber' && !early) return 25;
        return (stones[t] ?? value) * emphasis;
      }
      case 'engrave': {
        const id = offers.engravings[m[1]].id;
        if (protect && id === 'sanctuary' && !s.engravings.some((m) => m.includes('sanctuary'))) return 322;
        if (protect && id === 'royal') return 244;
        if (id === 'gilded' && !early) return 0;
        return (marks[id] ?? value) * (2.1 - emphasis);
      }
      case 'stock':
        return value * 0.46;
      case 'study':
        return value * 0.44;
      case 'service': {
        const id = offers.services[m[1]].id;
        if (id === 'cull') return Math.max(value, early ? 39 : 25);
        if (id === 'polish') return early ? 26 : 50;
        if (id === 'dye') return value * 0.74;
        return value * 0.65;
      }
      case 'bonus':
      case 'relic': {
        const id = (m[0] === 'bonus' ? offers.bonus! : offers.relics)[m[1]].id;
        if (['devils-contract', 'small-fortune'].includes(id) && !value) return 0;
        if (id === 'the-changeling' && role === 'exchange') return value;
        if (protect && resilient[id] != null) return resilient[id]!;
        return (relics[id] ?? value) * (role === 'relics' ? 1.55 : 0.91);
      }
      default:
        return value;
    }
  };
}
