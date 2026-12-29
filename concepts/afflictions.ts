/*
 * The Affliction marks, at the size the board shows them, enlarged, and as the legend draws them.
 * Dev only; not part of the game's build.
 *
 *   /concepts/afflictions.html          every mark, with and without a stone, at board size and large
 *   /concepts/afflictions.html?u=8      board size at 8 px to the unit (the game at 1440 × 900 is about 6.6)
 */
import '../src/style.css';
import { afflictionMark, sealShape, severanceMark, discordMark } from '../src/art/omens';
import { sealMark } from '../src/art/afflictions';
import { seatArt } from '../src/art/face';
import { stoneSvg } from '../src/art/stones';
import { kindIcon } from '../src/omenview';
import { AFFLICTION_DEFS, AFFLICTION_KINDS, MARK_DEGREE, SEAL_KINDS } from '../src/game/challenge';
import type { Color, OrdinaryColor, SealKind, StoneType } from '../src/game/types';

const params = new URLSearchParams(location.search);
const unit = Number(params.get('u') ?? 6.6);
document.body.style.cssText = 'margin:0;background:#2a211a;color:#e8dbbd;font-family:serif';
const main = document.getElementById('sheet')!;
main.style.cssText = 'display:grid;grid-template-columns:150px repeat(5, auto);gap:12px 18px;padding:16px;align-items:center';

type Mark = { name: string; draw: () => string; link?: boolean; grooves?: number[] };
const stone = (color: Color = 'red') => ({ id: `s-${color}`, color, type: 'ordinary' as StoneType, intrinsic: 'stone' as const, enhancements: [] as StoneType[], baseValue: 10 });

const marks: Mark[] = [
  { name: 'Sealed Point', draw: () => afflictionMark('sealed', 50, 50, {}, 3) },
  { name: 'Vanished', draw: () => afflictionMark('vanished', 50, 50, {}, 4) },
  { name: 'Dormancy', draw: () => afflictionMark('dormant', 50, 50, {}, 5) },
  { name: 'Binding', draw: () => afflictionMark('binding', 50, 50, {}, 6) },
  { name: 'Insulation', draw: () => afflictionMark('insulated', 50, 50, {}, 7) },
  { name: 'Fracture (latent)', draw: () => afflictionMark('fracture', 50, 50, {}, 8) },
  { name: 'Fracture (cracked)', draw: () => afflictionMark('fracture', 50, 50, { cracked: true, occupied: true }, 8) },
  { name: 'Fracture (closed)', draw: () => afflictionMark('fracture', 50, 50, { cracked: true, closed: true }, 8) },
  { name: 'Instability (open)', draw: () => afflictionMark('unstable', 50, 50, {}, 9) + '<text class="aff-count" x="54.7" y="46.6">3</text>' },
  { name: 'Instability (shut)', draw: () => afflictionMark('unstable', 50, 50, { closed: true }, 9) + '<text class="aff-count" x="54.7" y="46.6">2</text>' },
  { name: 'Instability (waiting)', draw: () => afflictionMark('unstable', 50, 50, { pending: true }, 9) },
  ...(['red', 'blue', 'green'] as OrdinaryColor[]).map((color) => ({ name: `Stained Glass ${color}`, draw: () => afflictionMark('stained', 50, 50, { color }, 10) })),
  ...(['red', 'blue', 'green'] as OrdinaryColor[]).map((color) => ({ name: `Color Lock ${color}`, draw: () => afflictionMark('locked', 50, 50, { color }, 11) })),
  ...[0, 1, 2].map((steps) => ({ name: `Alternation ${steps}`, draw: () => afflictionMark('alternating', 50, 50, { steps }, 12) })),
  { name: 'Severance', link: true, draw: () => severanceMark(40, 50, 60, 50, 13) },
  { name: 'Discord', link: true, draw: () => discordMark(40, 50, 60, 50, 14) },
  ...AFFLICTION_KINDS.filter(k => MARK_DEGREE[k]).map(kind => ({
    name: AFFLICTION_DEFS[kind].name, link: kind === 'ratchet', draw: () => afflictionMark(kind, 50, 50),
  })),
  { name: 'Wet Ash (closed)', draw: () => afflictionMark('ash', 50, 50, { closed: true }) },
  ...(['blue', 'green'] as const).map(color => ({ name: `Fading Glass ${color}`, draw: () => afflictionMark('fading', 50, 50, { color }) })),
  ...[1, 2].map(count => ({ name: `Pilgrim’s Seal (${count}/3)`, draw: () => sealMark('pilgrim', 50, 50, false, 15, sealShape('pilgrim'), count) })),
  ...SEAL_KINDS.map((kind: SealKind) => ({ name: `${kind} Seal`, draw: () => sealMark(kind, 50, 50, false, 15, sealShape(kind)) })),
  ...SEAL_KINDS.map((kind: SealKind) => ({ name: `${kind} (opened)`, draw: () => sealMark(kind, 50, 50, true, 16, sealShape(kind)) })),
];

function cell(mark: Mark, size: number, withStone: boolean, span = 20): string {
  const box = 50 - span / 2;
  const groove = mark.link
    ? `<path d="M${box} 50 L${box + span} 50" style="fill:none;stroke:#17120d;stroke-width:0.9"/>`
    : `<path d="M50 ${box} L50 ${box + span} M${box} 50 L${box + span} 50" style="fill:none;stroke:#17120d;stroke-width:0.9"/>`;
  const seat = (x: number) => `<svg x="${x - 3.2}" y="46.8" width="6.4" height="6.4" viewBox="0 0 20 20" overflow="visible">${seatArt(3).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg>`;
  const seats = mark.link ? seat(40) + seat(60) : seat(50);
  const piece = withStone ? (mark.link ? [40, 60] : [50]).map((x, i) => `<svg x="${x - 5.4}" y="44.6" width="10.8" height="10.8" viewBox="0 0 64 64">${stoneSvg(stone(i ? 'blue' : 'red')).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg>`).join('') : '';
  return `<svg width="${size}" height="${size}" viewBox="${box} ${box} ${span} ${span}" style="background:#e3d3ae;display:block">${groove}<g>${seats}</g>${piece}<g class="challenge-layer">${mark.draw()}</g></svg>`;
}

const legend: string[] = AFFLICTION_KINDS.map((kind) => `<span style="display:inline-block;width:30px;height:30px;background:#e8dbbd;margin:2px">${kindIcon(kind, 'royal', { color: 'blue' })}</span>`);

main.innerHTML = `<div>legend 30px</div><div style="grid-column:span 5">${legend.join('')}</div>`
  + marks.map((mark) => `<div style="font-size:14px">${mark.name}</div>`
    + `<div>${cell(mark, unit * 20, false)}</div><div>${cell(mark, unit * 20, true)}</div>`
    + `<div>${cell(mark, 260, false)}</div><div>${cell(mark, 260, true)}</div><div>${cell(mark, 5.2 * 20, true)}</div>`).join('');
