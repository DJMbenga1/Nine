import type { BreakthroughDef } from '../../game/defs';
import type { FormationId } from '../../game/types';
import { n2 } from '../ink';
import { roughCircle, roughLine } from '../rough';
import { formationDiagram } from '../notebook';
import { FONT, LEAF, MARK, PIGMENT, PRINT, RUBRIC, looseLeaf, plate, seeded, txt } from './kit';

// A small astronomical proof, tipped into the book at an angle. Each successive
// impression has a longer corona and another little gilt star in the margin.
export function breakthroughArt(id: FormationId, next: BreakthroughDef, seed: number): string {
  const { tier, factor } = next;
  const r = seeded(id, seed);
  const wash = [PIGMENT.lapis, PIGMENT.verdigris, RUBRIC][tier - 1];
  const page = looseLeaf(14, 5, 92, 108, r, seeded('foxing', seed));
  const ring = (radius: number) => roughCircle(60, 43, radius, r, .42, 68);
  let rays = '';
  for (let i = 0; i < 112; i++) {
    const a = i * Math.PI / 56;
    const point = (d: number) => `${n2(60 + Math.cos(a) * d)} ${n2(43 + Math.sin(a) * d)}`;
    const length = 22 + 3 * r() + (i % 4 === 0 ? 6 + tier * 2 : 0);
    rays += `<path d="M${point(18)}L${point(length)}" stroke-width="${i % 4 ? .45 : 1}" stroke="${i % 8 === 0 ? PIGMENT.ochre : PRINT}"/>`;
  }
  // Burin strokes run along the horizon, broken by the disc and distant hills.
  let sky = '', hills = '';
  for (let i = 0; i < 28; i++) {
    const y = 13 + i * 2;
    const w = 4 + r() * 4 + Math.abs(42-y) * .44;
    sky += roughLine(20, y, 20+w, y, r, .3, 4) + roughLine(100-w, y, 100, y, r, .3, 4);
    const x = 20 + i * 2.9;
    hills += roughLine(x, 67 - 3*Math.sin(x*.18) - r()*2, x-2, 71, r, .25, 3);
  }
  const stars = Array.from({length: tier}, (_,i) =>
    `<path class="proof-star" transform="translate(${60 + (i-(tier-1)/2)*9} 103)" fill="${PIGMENT.gilt}" stroke="${PRINT}" stroke-width=".55" d="M0 -4L1 -1L3.5 0L1 1L0 4L-1 1L-3.5 0L-1 -1Z"/>`).join('');
  return plate(120, 120, `<g transform="rotate(-4 60 60)">
    ${page}
    <path d="${sky}" fill="none" stroke="${PRINT}" stroke-width=".48"/>
    <g class="proof-rays">${rays}</g>
    <path d="${ring(20)}" stroke="${PRINT}" stroke-width=".7" fill="${PIGMENT.gilt}"/>
    <path d="${ring(18.6)}" fill="${PRINT}"/>
    <path d="${ring(16.8)}" fill="${wash}" fill-opacity=".32" stroke="${MARK}" stroke-width=".42" stroke-dasharray=".65 1.65"/>
    ${txt(60, 50, '×'+factor, { font: FONT.fell, size: 23, anchor: 'middle', fill: LEAF })}
    <path d="M19 60Q30 65 42 60T62 65Q78 56 101 62V72H19Z" fill="${MARK}" stroke="${PRINT}" stroke-width=".65"/>
    <path d="${hills}" fill="none" stroke="${PRINT}" stroke-width=".65"/>
    <path d="M19 74H101M20 103H43M77 103H100" stroke="${wash}" stroke-width="1.2"/>
    <g transform="translate(37 74) scale(.38)"><g class="sun-diagram">${formationDiagram(id, seed)}</g></g>
    ${stars}
    </g>`, {className:'ware-art solar-warrant'});
}
