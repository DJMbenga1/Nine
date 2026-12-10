import { enhancementsOf, RELIC_IDS } from './game/defs';
import { intrinsicOf, rarityOf } from './game/intrinsic';
import type { Color, EngravingId, FormationId, InstrumentId, IntrinsicId, RelicId, Stone, StoneType } from './game/types';

export function gradientDefs(): string {
  return `
    <svg class="defs" width="0" height="0" aria-hidden="true">
      <defs>
        <radialGradient id="grad-red" cx="34%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#f0b0aa"/>
          <stop offset="38%" stop-color="#b4232a"/>
          <stop offset="100%" stop-color="#5c1418"/>
        </radialGradient>
        <radialGradient id="grad-blue" cx="34%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#c5d6f4"/>
          <stop offset="40%" stop-color="#2c5cab"/>
          <stop offset="100%" stop-color="#142848"/>
        </radialGradient>
        <radialGradient id="grad-green" cx="34%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#c6e6c4"/>
          <stop offset="42%" stop-color="#1f7a45"/>
          <stop offset="100%" stop-color="#123822"/>
        </radialGradient>
        <radialGradient id="grad-prismatic" cx="34%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#f7f1e4"/>
          <stop offset="42%" stop-color="#c4b4d4"/>
          <stop offset="100%" stop-color="#2c2438"/>
        </radialGradient>
      </defs>
    </svg>`;
}

export function stoneSvg(stone: Pick<Stone, 'color' | 'type'> & Partial<Pick<Stone, 'intrinsic' | 'enhancements' | 'rarity'>>): string {
  const innate = intrinsicOf(stone);
  const wild = stone.color === 'prismatic' || (stone.type === 'prism') || (stone.enhancements ?? []).includes('prism');
  const rarity = stone.rarity ?? rarityOf(innate);
  const marks = enhancementsOf({ type: stone.type, enhancements: stone.enhancements });
  return `<svg viewBox="0 0 64 64" class="stone-art rarity-${rarity}" aria-hidden="true">${body(stone.color)}${intrinsicGlyph(innate)}${pips(marks)}${wild ? '<circle cx="32" cy="32" r="28" fill="none" stroke="#f6edd8" stroke-width="1.1" stroke-dasharray="2.4 2.2" opacity="0.85"/>' : ''}</svg>`;
}

function body(color: Color): string {
  const fill = `url(#grad-${color})`;
  const stroke = color === 'prismatic' ? '#f6edd8' : '#f4e7cf';
  if (color === 'blue') {
    return `<rect x="8" y="10" width="48" height="48" rx="14" fill="rgba(0,0,0,.38)"/><rect x="8" y="8" width="48" height="48" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><ellipse cx="24" cy="20" rx="8" ry="4.5" fill="#fff" opacity="0.18"/>`;
  }
  if (color === 'green') {
    return `<polygon points="32,8 55,20 55,48 32,60 9,48 9,20" fill="rgba(0,0,0,.38)"/><polygon points="32,6 55,18 55,46 32,58 9,46 9,18" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="26" cy="22" rx="7" ry="4" fill="#fff" opacity="0.16"/>`;
  }
  if (color === 'prismatic') {
    return `<circle cx="32" cy="34" r="25" fill="rgba(0,0,0,.38)"/><circle cx="32" cy="32" r="25" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/><ellipse cx="25" cy="22" rx="8" ry="4.5" fill="#fff" opacity="0.28"/>`;
  }
  return `<circle cx="32" cy="34" r="25" fill="rgba(0,0,0,.38)"/><circle cx="32" cy="32" r="25" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><ellipse cx="25" cy="22" rx="8" ry="4.5" fill="#fff" opacity="0.18"/>`;
}

function intrinsicGlyph(id: IntrinsicId): string {
  const mark = INTRINSIC_GLYPHS[id];
  return `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><g stroke="#3a2212" stroke-width="2.6" opacity="0.45" transform="translate(0 0.7)">${mark}</g><g stroke="#f8f1e4" stroke-width="1.7">${mark}</g></g>`;
}

function pips(marks: StoneType[]): string {
  if (!marks.length) return '';
  const gap = marks.length > 5 ? 5 : 6.5;
  return marks.map((type, index) => {
    const x = 32 + (index - (marks.length - 1) / 2) * gap;
    return `<g transform="translate(${x - 32} 0)" data-mark="${type}">${PIP[type]}</g>`;
  }).join('');
}

const PIP: Record<StoneType, string> = {
  ordinary: '',
  golden: '<circle cx="32" cy="50" r="2.1" fill="#f3d48a"/>',
  ruby: '<path d="M32 47.6 L34 50 L32 52.4 L30 50 Z" fill="#e07a86"/>',
  mercury: '<path d="M30 50 H34" stroke="#d7ecf5" stroke-width="1.4"/>',
  crown: '<path d="M29.5 51.4 H34.5 L34 48.6 L32.6 49.8 L32 47.4 L31.4 49.8 L30 48.6 Z" fill="#f8f1e4"/>',
  emerald: '<circle cx="32" cy="50" r="2" fill="#7dcea0"/>',
  sapphire: '<rect x="30.2" y="48.2" width="3.6" height="3.6" fill="#8eb6ef"/>',
  prism: '<path d="M32 47.5 L34.2 51.6 H29.8 Z" fill="#f8f1e4"/>',
  amethyst: '<polygon points="32,47.4 34.2,49 33.4,51.6 30.6,51.6 29.8,49" fill="#c4b4e0"/>',
  onyx: '<rect x="30.1" y="48.1" width="3.8" height="3.8" rx="0.4" fill="#1c140f" stroke="#f8f1e4" stroke-width="0.6"/>',
  quartz: '<path d="M30 51.6 L32 47.4 L34 51.6 Z" fill="none" stroke="#f8f1e4" stroke-width="0.8"/>',
  opal: '<circle cx="32" cy="50" r="2" fill="none" stroke="#f8f1e4" stroke-width="0.8"/>',
  amber: '<circle cx="32" cy="50" r="2" fill="#e2a84a"/>',
  jasper: '<path d="M30 48.4 H34 V51.6 H30 Z" fill="#c4744a"/>',
  topaz: '<path d="M32 47.6 L34.1 50.2 L32 52.4 L29.9 50.2 Z" fill="#f0d36a"/>',
  obsidian: '<path d="M30 48 H34 L32 52.4 Z" fill="#2a211c" stroke="#f8f1e4" stroke-width="0.5"/>',
};

const INTRINSIC_GLYPHS: Record<IntrinsicId, string> = {
  stone: '<circle cx="32" cy="32" r="6.5"/>',
  gold: '<circle cx="32" cy="31" r="9"/><circle cx="32" cy="31" r="3.2"/>',
  ruby: '<path d="M32 18 L44 32 L32 46 L20 32 Z"/>',
  ember: '<path d="M24 40 C28 28 30 36 32 22 C34 34 38 28 42 40"/><path d="M26 42 H40"/>',
  mirror: '<rect x="22" y="20" width="20" height="24" rx="2"/><path d="M32 24 L37 32 L32 40 L27 32 Z"/>',
  crown: '<path d="M18 42 H46 L43 28 L37 34 L32 21 L27 34 L21 28 Z"/>',
  void: '<circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="3.2" fill="#1a120c" stroke="none"/>',
  eternal: '<circle cx="26" cy="32" r="7"/><circle cx="38" cy="32" r="7"/>',
};

export function formationDiagram(id: FormationId): string {
  return `<svg class="formation-art" viewBox="0 0 72 40" aria-hidden="true">${FORMATION_DIAGRAMS[id]}</svg>`;
}

const FORMATION_DIAGRAMS: Record<FormationId, string> = {
  simple: '<line x1="8" y1="20" x2="64" y2="20" stroke="#e4c98a" stroke-width="1.4"/><circle cx="8" cy="20" r="3.1" fill="#e4c98a"/><circle cx="36" cy="20" r="3.1" fill="#e4c98a"/><circle cx="64" cy="20" r="3.1" fill="#e4c98a"/>',
  double: '<line x1="8" y1="8" x2="64" y2="8" stroke="#e4c98a" stroke-width="1.4"/><line x1="36" y1="8" x2="36" y2="34" stroke="#e4c98a" stroke-width="1.4"/><circle cx="8" cy="8" r="3.1" fill="#e4c98a"/><circle cx="36" cy="8" r="3.1" fill="#fff6df"/><circle cx="64" cy="8" r="3.1" fill="#e4c98a"/><circle cx="36" cy="21" r="3.1" fill="#e4c98a"/><circle cx="36" cy="34" r="3.1" fill="#e4c98a"/>',
  linked: '<line x1="6" y1="12" x2="48" y2="12" stroke="#e4c98a" stroke-width="1.4"/><line x1="48" y1="12" x2="48" y2="34" stroke="#e4c98a" stroke-width="1.4"/><circle cx="6" cy="12" r="3.1" fill="#e4c98a"/><circle cx="27" cy="12" r="3.1" fill="#e4c98a"/><circle cx="48" cy="12" r="3.1" fill="#fff6df"/><circle cx="48" cy="23" r="3.1" fill="#e4c98a"/><circle cx="48" cy="34" r="3.1" fill="#e4c98a"/>',
  restoration: '<line x1="8" y1="26" x2="64" y2="26" stroke="#e4c98a" stroke-width="1.4"/><path d="M18 16 C28 6 48 6 56 16" fill="none" stroke="#e4c98a" stroke-width="1.4"/><path d="M51 13 L57 16 L52 21" fill="none" stroke="#e4c98a" stroke-width="1.4"/><circle cx="8" cy="26" r="3.1" fill="#e4c98a"/><circle cx="36" cy="26" r="3.1" fill="#e4c98a"/><circle cx="64" cy="26" r="3.1" fill="#e4c98a"/>',
  spectrum: '<line x1="8" y1="20" x2="64" y2="20" stroke="#e4c98a" stroke-width="1.4" opacity="0.45"/><circle cx="12" cy="20" r="4" fill="#d4655d"/><circle cx="36" cy="20" r="4" fill="#6aa2e0"/><circle cx="60" cy="20" r="4" fill="#6fbf8a"/>',
  'perfect-ring': '<rect x="14" y="6" width="44" height="28" fill="none" stroke="#e4c98a" stroke-width="1.4"/><circle cx="14" cy="6" r="2.6" fill="#e4c98a"/><circle cx="36" cy="6" r="2.6" fill="#e4c98a"/><circle cx="58" cy="6" r="2.6" fill="#e4c98a"/><circle cx="58" cy="20" r="2.6" fill="#e4c98a"/><circle cx="58" cy="34" r="2.6" fill="#e4c98a"/><circle cx="36" cy="34" r="2.6" fill="#e4c98a"/><circle cx="14" cy="34" r="2.6" fill="#e4c98a"/><circle cx="14" cy="20" r="2.6" fill="#e4c98a"/>',
};

export function engravingMark(id: EngravingId): string {
  return `<svg viewBox="0 0 16 16" class="engrave-art" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${ENGRAVING_GLYPHS[id]}</g></svg>`;
}

const ENGRAVING_GLYPHS: Record<EngravingId, string> = {
  empowered: '<path d="M8 1.5 L9.4 6.2 L14.2 6.2 L10.3 9.1 L11.7 13.8 L8 10.9 L4.3 13.8 L5.7 9.1 L1.8 6.2 L6.6 6.2 Z"/>',
  gilded: '<circle cx="8" cy="8" r="5.2"/><circle cx="8" cy="8" r="2"/>',
  royal: '<path d="M2.5 12.5 H13.5 L12.4 6.2 L9.6 8.6 L8 3.2 L6.4 8.6 L3.6 6.2 Z"/>',
  prismatic: '<path d="M8 2 L13.5 13 H2.5 Z"/><path d="M8 2 L8 13 M2.5 13 L8 8 L13.5 13" stroke="#9dbbff"/><path d="M8 2 L5 13" stroke="#e07a72"/><path d="M8 2 L11 13" stroke="#7dcea0"/>',
  infusion: '<path d="M8 1.8 C8 1.8 12.2 7 12.2 10 A4.2 4.2 0 1 1 3.8 10 C3.8 7 8 1.8 8 1.8 Z"/>',
  momentum: '<path d="M3 11 C6 4 11 4 13 6"/><path d="M10.2 4.2 L13.2 6.2 L10.6 8.4"/>',
  foundation: '<path d="M4 13.2 H12 M5 13.2 V6.5 H11 V13.2 M6.2 6.5 V3.2 H9.8 V6.5"/>',
  discovery: '<circle cx="8" cy="8" r="5"/><path d="M8 3 V5 M8 11 V13 M3 8 H5 M11 8 H13 M8 8 L10.4 5.6"/>',
  conductor: '<path d="M2 8 H6 M10 8 H14 M8 2 V6 M8 10 V14"/><circle cx="8" cy="8" r="2.2"/>',
  'amplifying-seal': '<circle cx="8" cy="8" r="5"/><path d="M8 4.5 V11.5 M4.5 8 H11.5"/>',
  echo: '<path d="M3 8 H7 M8 3.2 V12.8"/><path d="M10 5.2 C13.2 8 13.2 8 10 10.8"/>',
  sanctuary: '<path d="M8 1.8 L13.2 4.6 V8.6 C13.2 11.4 8 14.2 8 14.2 C8 14.2 2.8 11.4 2.8 8.6 V4.6 Z"/>',
  convergence: '<circle cx="8" cy="8" r="1.7"/><path d="M8 1.4 V4.2 M8 11.8 V14.6 M1.4 8 H4.2 M11.8 8 H14.6"/>',
  reservoir: '<path d="M2.6 3.4 H13.4 M3.8 3.4 V7.2 C3.8 10.4 12.2 10.4 12.2 7.2 V3.4 M5 12.6 H11"/>',
  anchor: '<circle cx="8" cy="3.6" r="1.5"/><path d="M8 5.1 V12.2 M4.2 8.2 H11.8 M5.2 12.6 C5.2 9.8 10.8 9.8 10.8 12.6"/>',
  lens: '<circle cx="7.2" cy="7.2" r="3.6"/><path d="M10 10 L13.6 13.6"/>',
  'chromatic-seal': '<circle cx="8" cy="8" r="5"/><path d="M4.8 8 H11.2" stroke="#e07a72"/><path d="M8 4.8 V11.2" stroke="#7eb6ef"/>',
  keystone: '<path d="M2.4 12.6 L8 2.6 L13.6 12.6 Z"/><path d="M6 12.6 V8.4 H10 V12.6"/>',
  palimpsest: '<path d="M3.4 2.6 H12.6 V13.4 H3.4 Z"/><path d="M5.2 5.4 H10.6 M5.2 8 H10.6 M5.2 10.6 H9"/>',
  crucible: '<path d="M3.6 2.8 H12.4 L10.2 7.4 H5.8 Z"/><path d="M6.2 7.4 C5.6 11.4 10.4 11.4 9.8 7.4"/><path d="M8 11.2 V14"/>',
};

/** A small mathematical seal. Each relic keeps one combination of ring, figure, and spokes. */
export function relicSvg(id: RelicId): string {
  const n = Math.max(0, RELIC_IDS.indexOf(id));
  const outer = [
    '<circle cx="32" cy="34" r="18"/>',
    '<rect x="15" y="16" width="34" height="34" rx="6"/>',
    '<polygon points="32,14 50,26 44,50 20,50 14,26"/>',
    '<polygon points="32,12 52,34 32,56 12,34"/>',
    '<path d="M16 46 C16 20 48 20 48 46"/>',
  ][n % 5];
  const inner = [
    '<circle cx="32" cy="34" r="5"/>',
    '<path d="M32 22 V46 M22 34 H42"/>',
    '<path d="M22 42 H42 L38 26 H26 Z"/>',
    '<path d="M23 24 H41 V44 H23 Z"/>',
    '<path d="M20 40 C26 22 38 22 44 40"/>',
    '<circle cx="32" cy="34" r="3"/><circle cx="32" cy="34" r="9"/>',
    '<path d="M22 44 L32 20 L42 44"/>',
    '<path d="M22 30 H42 M22 38 H42 M28 24 V46"/>',
  ][Math.floor(n / 5) % 8];
  const spokes = Math.floor(n / 40);
  const ring = spokes ? '<circle cx="32" cy="34" r="24"/>' : '';
  const ticks = Array.from({ length: (n % 3) + 1 }, (_, index) => {
    const angle = index * 2.1 + n * 0.37;
    const x1 = 32 + Math.cos(angle) * 18;
    const y1 = 34 + Math.sin(angle) * 18;
    const x2 = 32 + Math.cos(angle) * 23;
    const y2 = 34 + Math.sin(angle) * 23;
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }).join('');
  return `<svg class="relic-art" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#e4c98a" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${ring}${outer}${inner}${ticks}</g></svg>`;
}

export function instrumentSvg(id: InstrumentId): string {
  return `<svg class="artifact-art" viewBox="0 0 100 100" aria-hidden="true">${INSTRUMENTS[id]}</svg>`;
}

const INSTRUMENTS: Record<InstrumentId, string> = {
  astrolabe: `
    <g fill="none" stroke="#e4c98a" stroke-width="1.4">
      <circle cx="50" cy="54" r="34"/>
      <circle cx="50" cy="54" r="22"/>
      <g class="spin"><circle cx="50" cy="54" r="12"/><path d="M50 28 V54 L66 62"/></g>
      <path d="M50 16 V22 M84 54 H78 M50 92 V86 M16 54 H22"/>
      <circle cx="50" cy="54" r="2" fill="#e4c98a"/>
    </g>`,
  carillon: `
    <g fill="none" stroke="#e4c98a" stroke-width="1.4">
      <path d="M18 24 H82"/>
      <path class="chime" d="M30 24 V34"/><path class="chime delay" d="M50 24 V34"/><path class="chime delay-2" d="M70 24 V34"/>
      <path d="M24 36 H36 L33 62 H27 Z"/>
      <path d="M44 36 H56 L53 68 H47 Z"/>
      <path d="M64 36 H76 L73 58 H67 Z"/>
      <circle cx="30" cy="70" r="2" fill="#e4c98a"/>
      <circle cx="50" cy="76" r="2" fill="#e4c98a"/>
      <circle cx="70" cy="66" r="2" fill="#e4c98a"/>
    </g>`,
  balance: `
    <g fill="none" stroke="#e4c98a" stroke-width="1.4">
      <path d="M50 22 V78 M34 78 H66"/>
      <g class="sway"><path d="M16 40 H84"/><path d="M16 40 L24 58 H8 Z"/><path d="M50 40 L58 54 H42 Z"/><path d="M84 40 L76 58 H92 Z"/></g>
      <circle class="weight red" cx="16" cy="64" r="3" fill="#d4655d"/>
      <circle class="weight blue" cx="50" cy="60" r="3" fill="#6aa2e0"/>
      <circle class="weight green" cx="84" cy="64" r="3" fill="#6fbf8a"/>
    </g>`,
  automaton: `
    <g fill="none" stroke="#e4c98a" stroke-width="1.4">
      <rect x="30" y="28" width="40" height="48" rx="4"/>
      <circle class="gear" cx="50" cy="48" r="10"/>
      <circle class="gear small" cx="68" cy="36" r="6"/>
      <path d="M50 58 V68 M42 22 H58 L54 28 H46 Z"/>
      <circle cx="42" cy="66" r="2" fill="#e4c98a"/><circle cx="58" cy="66" r="2" fill="#e4c98a"/>
    </g>`,
  prism: `
    <g fill="none" stroke="#e4c98a" stroke-width="1.4">
      <path d="M50 16 L82 78 H18 Z"/>
      <path class="beam" d="M50 16 L50 78" stroke="#9dbbff"/>
      <path class="beam delay" d="M50 16 L28 78" stroke="#e07a72"/>
      <path class="beam delay-2" d="M50 16 L72 78" stroke="#7dcea0"/>
      <path d="M28 78 H72"/>
    </g>`,
  reckoner: `
    <g fill="none" stroke="#e4c98a" stroke-width="1.4">
      <rect x="18" y="22" width="64" height="56" rx="3"/>
      <path d="M26 36 H74 M26 50 H74 M26 64 H74"/>
      <g class="beads">
        <circle cx="34" cy="36" r="3" fill="#e4c98a"/>
        <circle cx="48" cy="50" r="3" fill="#e4c98a"/>
        <circle cx="62" cy="64" r="3" fill="#e4c98a"/>
      </g>
      <path d="M40 14 H60 V22 H40 Z"/>
    </g>`,
};

export function millMark(): string {
  return `<svg class="mark" viewBox="0 0 64 64" aria-hidden="true">
    <g fill="none" stroke="#e4c98a" stroke-width="2" stroke-linejoin="round">
      <rect x="6" y="6" width="52" height="52"/>
      <rect x="18" y="18" width="28" height="28"/>
      <rect x="28" y="28" width="8" height="8"/>
      <path d="M32 6 V28 M32 36 V58 M6 32 H28 M36 32 H58"/>
    </g>
  </svg>`;
}
