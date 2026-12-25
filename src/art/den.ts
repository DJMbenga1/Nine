import { LOOK_NEW } from '../look';
import { INK } from './palette';
import { shopkeeper } from './shopkeeper';
import { takeAhead } from './ahead';
import { hatch, jit, rand, roughCircle, roughLine, roughPoly, type Rand } from './rough';
import {
  LAB, alembic, bat, bookStack, candle, chain, crocodile, curio, drawers, gapsOn, herbs, lamp, lectern, retort, scrolls, shelfLoad, shelfRoom, solid, stroke, toy, type Curio,
} from './lab';

/**
 * The trader's den, up in the dark above the instrument: his laboratory.
 *
 * Behind him a bookcase to the ceiling, every shelf full and every gap in it taken by something in a jar;
 * a stuffed crocodile on cords over his head and his two oil lamps either side of him. To his left the
 * bench, with the still on its furnace, the retort, the mortar and the open book; to his right a cabinet
 * of a hundred labelled drawers with the globe and the sphere on top. The lamplight is posterised, the
 * way a woodcut would show it: the room is laid over with flat bands of dark that open about each flame.
 * The trader himself is small, top-heavy, and very interested in you.
 */

const W = 1600;
const H = 900;

/** Gilt bands of lamplight, each a rough disc. */
function lightPool(x: number, y: number, n: number, bands: readonly (readonly [number, number])[]): string {
  const r = rand(300 + n);
  return bands.map(([rad, a]) => `<path d="${roughCircle(x, y, rad, r, 10, 28)}" fill="${INK.gilt}" opacity="${a}"/>`).join('');
}

/** The faint bands, painted once into the scene. */
const STILL_BANDS: readonly (readonly [number, number])[] = [[250, 0.03], [150, 0.04]];
/** The bright core of each lamp's pool, which breathes on its own small layer. */
const BREATHING_BANDS: readonly (readonly [number, number])[] = [[70, 0.06]];
/** Half the side of a breathing layer, in scene units: the largest band plus its roughness. */
const POOL_REACH = 205;

/**
 * The dark, in three flat layers of lacquer over the whole room, each opened about every flame a little
 * wider than the last: what is far from a flame lies under all three, what is beside one under none.
 */
function veil(r: Rand): string {
  const lights = [...LAB.lamps, ...LAB.flames];
  const layers = [
    { reach: [520, 300], a: 0.3 },
    { reach: [340, 200], a: 0.2 },
    { reach: [200, 120], a: 0.14 },
  ];
  return layers.map((layer, i) => `<mask id="lab-veil-${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <rect width="${W}" height="${H}" fill="#fff"/>${lights.map(([x, y], k) => `<path d="${roughCircle(x, y, layer.reach[k < LAB.lamps.length ? 0 : 1], r, 14, 30)}" fill="#000"/>`).join('')}</mask>
    <rect width="${W}" height="${H}" fill="${INK.lacquer}" opacity="${layer.a}" mask="url(#lab-veil-${i})"/>`).join('');
}

function cobweb(x: number, y: number, sx: 1 | -1, r: Rand, size = 150): string {
  let d = '';
  const spokes = 6;
  for (let i = 0; i < spokes; i++) {
    const a = (i / (spokes - 1)) * (Math.PI / 2);
    d += roughLine(x, y, x + Math.cos(a) * size * sx, y + Math.sin(a) * size, r, 2, 6);
  }
  for (let k = 1; k <= 4; k++) {
    const rad = (k * size) / 4.4;
    let ring = '';
    for (let i = 0; i < spokes; i++) {
      const a = (i / (spokes - 1)) * (Math.PI / 2);
      ring += `${i === 0 ? 'M' : 'Q'}${i === 0 ? '' : `${x + Math.cos(a - 0.15) * rad * 0.86 * sx} ${y + Math.sin(a - 0.15) * rad * 0.86} `}${(x + Math.cos(a) * rad * sx).toFixed(1)} ${(y + Math.sin(a) * rad).toFixed(1)}`;
    }
    d += ring;
  }
  return `<path d="${d}" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.28"/>`;
}

/** Dust turning in each lamp's light: a few specks, each drifting its own slow way. */
function motes(r: Rand): string {
  let out = '';
  LAB.lamps.forEach(([tx, ty]) => {
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2;
      const d = 30 + r() * 150;
      const x = tx + Math.cos(a) * d;
      const y = ty + 40 + Math.sin(a) * d * 0.8;
      const dur = 9 + r() * 7;
      out += `<i class="mote" style="--x:${x.toFixed(0)};--y:${y.toFixed(0)};--m:${(2 + r() * 1.6).toFixed(1)}px;--d:${dur.toFixed(1)}s;--k:${(-r() * dur).toFixed(1)}s;--dx:${(jit(r) * 40).toFixed(0)}px;--dy:${(-20 - r() * 50).toFixed(0)}px"></i>`;
    }
  });
  return out;
}

/** A plank from x0 to x1 with its top at y, a line of gilt along its edge, and brackets if it hangs on a wall. */
function plank(x0: number, x1: number, y: number, r: Rand, brackets = false): string {
  const board = roughPoly([{ x: x0, y }, { x: x1, y }, { x: x1, y: y + 12 }, { x: x0, y: y + 12 }], r, 1.2);
  const bracket = (bx: number) => `<path d="${roughPoly([{ x: bx, y: y + 12 }, { x: bx + 14, y: y + 12 }, { x: bx, y: y + 40 }], r, 0.8)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  return `<path d="${board}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2.4"/><path d="${roughLine(x0 + 4, y + 2, x1 - 4, y + 2, r, 0.6)}" stroke="${INK.gilt}" stroke-width="1.4" opacity="0.4"/>${brackets ? bracket(x0 + 30) + bracket(x1 - 44) : ''}`;
}

/** What stands on each shelf of the bookcase besides books: [x, curio, scale]. */
const CASE_LOAD: readonly (readonly (readonly [number, Curio, number?])[])[] = [
  [[664, 'specimen', 1.2], [806, 'eyejar', 1.2], [872, 'flask', 1.15], [1010, 'hourglass', 1.1]],
  [[600, 'jar', 1.1], [722, 'idol', 1.3], [856, 'skull', 1.15], [1002, 'crystals', 1]],
  [[610, 'orb', 1.1], [760, 'powders', 1], [900, 'belljar', 1], [1012, 'clock', 1]],
  [[700, 'flask', 1.1], [800, 'astrolabe', 1.1], [900, 'jar', 1.1]],
  [[800, 'mandrake', 1], [1010, 'specimen', 1.1]],
  [[600, 'scrolls', 0.8], [1004, 'chest', 0.9]],
];

/** The bookcase behind him, full. */
function bookcase(r: Rand): string {
  const { x0, x1, top, shelves, base } = LAB.case;
  const inner0 = x0 + 18;
  const inner1 = x1 - 18;
  const panel = roughPoly([{ x: inner0, y: top + 20 }, { x: inner1, y: top + 20 }, { x: inner1, y: H }, { x: inner0, y: H }], r, 1);
  let back = `<path d="${panel}" fill="${INK.lacquer}"/><path d="${panel}" fill="${INK.umber}" opacity="0.55"/>`;
  for (let bx = inner0 + 60; bx < inner1; bx += 62) back += `<path d="${roughLine(bx, top + 22, bx, H, r, 0.8, 6)}" stroke="${INK.lacquer}" stroke-width="2" opacity="0.5"/>`;
  let load = '';
  shelves.forEach((y, i) => {
    load += shelfLoad(inner0, inner1, y, shelfRoom(y), rand(700 + i * 13), CASE_LOAD[i] ?? [], gapsOn(y, inner0, inner1));
  });
  const planks = shelves.map((y) => plank(inner0 - 2, inner1 + 2, y, r)).join('');
  const side = (sx: number) => `<path d="${roughPoly([{ x: sx, y: top + 8 }, { x: sx + 18, y: top + 8 }, { x: sx + 18, y: H }, { x: sx, y: H }], r, 0.8)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2.6"/><path d="${roughLine(sx + (sx < 800 ? 15 : 3), top + 12, sx + (sx < 800 ? 15 : 3), H, r, 0.5, 8)}" stroke="${INK.gilt}" stroke-width="1.3" opacity="0.35"/>`;
  const cornice = `<path d="${roughPoly([{ x: x0 - 12, y: top }, { x: x1 + 12, y: top }, { x: x1 + 6, y: top + 22 }, { x: x0 - 6, y: top + 22 }], r, 1)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2.6"/><path d="${roughLine(x0 - 6, top + 6, x1 + 6, top + 6, r, 0.6)}" stroke="${INK.gilt}" stroke-width="1.4" opacity="0.45"/>`;
  // Its base: two doors, shut, with brass escutcheons.
  const doors = [0, 1].map((k) => {
    const dx = inner0 + k * (inner1 - inner0) / 2;
    const dw = (inner1 - inner0) / 2;
    return solid(roughPoly([{ x: dx + 4, y: base + 14 }, { x: dx + dw - 4, y: base + 14 }, { x: dx + dw - 4, y: H }, { x: dx + 4, y: H }], r, 0.8), INK.umber, 2.2)
      + solid(roughCircle(dx + (k ? 14 : dw - 14), base + 50, 4, r, 0.3, 8), INK.brass, 1.2);
  }).join('');
  return `<g class="case">${back}${load}${planks}${doors}${side(x0)}${side(x1 - 18)}${cornice}</g>`;
}

/** The shelves on the walls either side: jars, glass and odd books. */
function wallShelves(r: Rand): string {
  const loads: readonly (readonly (readonly [number, Curio, number?])[])[] = [
    [[60, 'jar', 1], [110, 'jar', 0.9], [300, 'powders', 1], [400, 'skull', 1], [466, 'bottle', 1]],
    [[70, 'flask', 1], [240, 'mandrake', 1], [330, 'crystals', 1], [440, 'jar', 1]],
    [[1140, 'bottle', 1], [1210, 'eyejar', 1], [1360, 'jar', 1], [1410, 'jar', 1], [1520, 'specimen', 1]],
    [[1150, 'clock', 1], [1260, 'powders', 1], [1440, 'telescope', 1], [1530, 'flask', 1]],
  ];
  return LAB.walls.map(([x0, x1, y], i) => `<g class="shelves">${shelfLoad(x0 + 10, x1 - 10, y, shelfRoom(y), rand(760 + i * 7), loads[i], gapsOn(y, x0, x1))}${plank(x0, x1, y, r, true)}</g>`).join('');
}

/** The bench to his left: the still on its furnace, a retort, the mortar, the open book, and what is kept under it. */
function bench(r: Rand): string {
  const { x0, x1, top, under } = LAB.bench;
  const legs = [x0 + 18, x1 - 34].map((lx) => solid(roughPoly([{ x: lx, y: top + 10 }, { x: lx + 16, y: top + 10 }, { x: lx + 16, y: LAB.floor }, { x: lx, y: LAB.floor }], r, 0.6), INK.umber, 2.2)).join('');
  const below = plank(x0 + 14, x1 - 14, under, r) + bookStack(90, under, 4, rand(811), 1.1) + curio('chest', 270, under, 1.1, rand(812)) + curio('scrolls', 420, under, 1, rand(813));
  const slab = solid(roughPoly([{ x: x0, y: top }, { x: x1, y: top }, { x: x1, y: top + 14 }, { x: x0, y: top + 14 }], r, 1), INK.umber, 2.6)
    + `<path d="${roughLine(x0 + 4, top + 3, x1 - 4, top + 3, r, 0.6)}" stroke="${INK.gilt}" stroke-width="1.4" opacity="0.4"/>`;
  const things = alembic(150, top, 1, rand(820), 2) + toy('retort', retort(372, top, 1, rand(821), INK.oxblood)) + curio('mortar', 436, top, 1, rand(822)) + lectern(484, top, rand(823), 0.8);
  return `<g class="bench">${legs}${below}${slab}${things}</g>`;
}

/** The cabinet of drawers to his right, and what stands on it. */
function cabinet(r: Rand): string {
  const { x0, x1, top, stand } = LAB.drawers;
  const on = curio('globe', 1150, stand, 1.1, rand(830)) + bookStack(1238, stand, 3, rand(831), 1) + curio('armillary', 1330, stand, 1, rand(832))
    + candle(1416, stand, 1.1, rand(833), 3) + curio('belljar', 1498, stand, 1, rand(834)) + curio('eyejar', 1556, stand, 0.8, rand(835));
  return `<g class="cabinet">${drawers(x0, top, x1, LAB.floor, r)}${on}</g>`;
}

/** What hangs from the beam: herbs drying, a bat, the crocodile, the lamps' chains. */
function hangings(r: Rand): string {
  let out = '';
  for (const [x, len] of [[70, 60], [150, 90], [230, 50], [420, 80], [1170, 70], [1250, 96], [1340, 54]] as const) out += stroke(`M${x} 38v${len}`, INK.vellum, 1.2, ' opacity="0.6"') + herbs(x, 38 + len, 1, rand(840 + x));
  out += bat(1500, 150, 1.1, rand(851)) + stroke('M1500 38v102', INK.vellum, 1.2, ' opacity="0.6"');
  return out;
}

const scenes = new Map<number, string>();

/** The laboratory behind him. The drawing is fixed for a seed, so it is built once, or drawn ahead (src/art/drawer.ts). */
export function denScene(seed = 5): string {
  let scene = scenes.get(seed) ?? takeAhead(`den:${seed}`);
  if (!scene) scene = drawScene(seed);
  scenes.set(seed, scene);
  return scene;
}

function drawScene(seed: number): string {
  const r = rand(seed);
  let blocks = '';
  for (let row = 0; row < 14; row++) {
    const y = row * 64;
    const off = row % 2 ? 70 : 0;
    for (let x = -off; x < W; x += 140) {
      const w = 132 + jit(r) * 4;
      blocks += roughPoly([{ x, y }, { x: x + w, y }, { x: x + w, y: y + 58 }, { x, y: y + 58 }], r, 2);
    }
  }
  // The chains first, so the lamps stand side by side: the second gutters on its own now and then.
  const lamps = LAB.lamps.map(([x, y]) => chain(x, 34, y - 78)).join('') + LAB.lamps.map(([x, y], n) => lamp(x, y, rand(860 + n), n)).join('');
  return `<svg class="den-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="${INK.lacquer}"/>
    <path d="${blocks}" fill="${INK.umber}" fill-opacity="0.16" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${roughPoly([{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: 34 }, { x: 0, y: 40 }], r, 2)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="3"/>
    ${cobweb(0, 38, 1, r)}${cobweb(W, 34, -1, r)}
    ${hangings(r)}
    ${wallShelves(r)}
    ${bookcase(r)}
    ${bench(r)}
    ${cabinet(r)}
    <rect x="0" y="${LAB.floor}" width="${W}" height="${H - LAB.floor}" fill="${INK.umber}"/>
    <g class="den-wear" id="den-wear"></g>
    ${LAB.lamps.map(([x, y], n) => lightPool(x, y, n, STILL_BANDS)).join('')}
    ${LAB.flames.map(([x, y], n) => lightPool(x, y, n + 4, [[110, 0.04]])).join('')}
    ${veil(rand(seed + 40))}
    ${lamps}
    ${crocodile(650, 950, 150, 38, rand(seed + 50))}
    <g class="lab-fx"></g>
  </svg>
  <div class="den-lights" aria-hidden="true">${LAB.lamps.map(([x, y], n) => `<svg class="den-light" style="--n:${n};--x:${x};--y:${y}" viewBox="${x - POOL_REACH} ${y - POOL_REACH} ${POOL_REACH * 2} ${POOL_REACH * 2}">${lightPool(x, y, n + 2, BREATHING_BANDS)}</svg>`).join('')}${motes(r)}</div>`;
}

/**
 * The trader. Small, top-heavy, hat too tall, one eye bigger than the other
 * and a monocle on the small one so they match. The pupils are separate so
 * they can follow the cursor; the lids are separate so he can blink.
 */
export function trader(seed = 8): string {
  // The new look draws him again, with his moods, his hands and his things (shopkeeper.ts).
  if (LOOK_NEW) return shopkeeper(seed);
  const r = rand(seed);
  const skin = INK.vellum;
  const coat = roughPoly([{ x: 50, y: 360 }, { x: 62, y: 262 }, { x: 96, y: 224 }, { x: 160, y: 214 }, { x: 224, y: 224 }, { x: 262, y: 258 }, { x: 274, y: 360 }], r, 3);
  const collarL = roughPoly([{ x: 92, y: 226 }, { x: 150, y: 214 }, { x: 138, y: 268 }], r, 1.5);
  const collarR = roughPoly([{ x: 230, y: 226 }, { x: 172, y: 214 }, { x: 184, y: 268 }], r, 1.5);
  const coatHatch = hatch(60, 230, 210, 130, 60, 9, r, 1);
  const head = roughCircle(160, 152, 74, r, 5, 22);
  const earL = roughPoly([{ x: 92, y: 138 }, { x: 34, y: 104 }, { x: 44, y: 150 }, { x: 90, y: 172 }], r, 2);
  const earR = roughPoly([{ x: 228, y: 132 }, { x: 292, y: 96 }, { x: 280, y: 146 }, { x: 230, y: 168 }], r, 2);
  const brim = roughPoly([{ x: 78, y: 96 }, { x: 246, y: 84 }, { x: 250, y: 98 }, { x: 82, y: 112 }], r, 2);
  const hatT1 = roughPoly([{ x: 108, y: 98 }, { x: 214, y: 90 }, { x: 208, y: 44 }, { x: 112, y: 50 }], r, 2);
  const hatT2 = roughPoly([{ x: 122, y: 52 }, { x: 202, y: 46 }, { x: 198, y: 14 }, { x: 128, y: 18 }], r, 2);
  const hatT3 = roughPoly([{ x: 136, y: 20 }, { x: 192, y: 16 }, { x: 190, y: -8 }, { x: 142, y: -6 }], r, 2);
  const band = roughPoly([{ x: 110, y: 90 }, { x: 212, y: 82 }, { x: 211, y: 72 }, { x: 110, y: 79 }], r, 1);
  const nose = `M156 150 C150 172 146 198 160 212 C176 222 190 210 184 196 C180 186 170 184 168 168 Z`;
  return `<svg class="trader-art" viewBox="0 -20 320 380" aria-hidden="true">
    <g class="trader-body">
      <path d="${coat}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="${coatHatch}" stroke="${INK.lacquer}" stroke-width="1.2" opacity="0.45" fill="none" clip-path="none"/>
      <path d="${collarL}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2.4"/>
      <path d="${collarR}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2.4"/>
      <path d="${roughPoly([{ x: 142, y: 222 }, { x: 178, y: 222 }, { x: 168, y: 250 }, { x: 152, y: 250 }], r, 1)}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="2"/>
      ${[288, 318].map((y) => `<path d="${roughCircle(160, y, 5, r, 0.4, 8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.4"/>`).join('')}
      <path class="chain" d="M214 156 C226 200 214 232 196 252" fill="none" stroke="${INK.brass}" stroke-width="1.6" stroke-dasharray="3 2"/>
    </g>
    <g class="trader-head">
      <path d="${earL}" fill="${skin}" stroke="${INK.lacquer}" stroke-width="2.6"/>
      <path d="${earR}" fill="${skin}" stroke="${INK.lacquer}" stroke-width="2.6"/>
      <path d="M52 116 L84 150 M276 110 L238 146" stroke="${INK.umber}" stroke-width="2" opacity="0.6"/>
      <path d="${roughCircle(50, 150, 6, r, 0.4, 8)}" fill="none" stroke="${INK.gilt}" stroke-width="2.4"/>
      <path d="${head}" fill="${skin}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="${hatch(96, 100, 130, 30, -25, 4.5, r, 0.6)}" stroke="${INK.lacquer}" stroke-width="1.4" opacity="0.55" fill="none" class="brim-shade"/>
      <path d="${hatch(196, 160, 40, 60, 70, 5, r, 0.6)}" stroke="${INK.umber}" stroke-width="1.2" opacity="0.5" fill="none"/>
      <g class="eye left" data-cx="126" data-cy="140" data-reach="10">
        <path d="${roughCircle(126, 140, 27, r, 1.2, 16)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2.4"/>
        <g class="pupil"><path d="${roughCircle(126, 142, 10, r, 0.6, 12)}" fill="${INK.lacquer}"/><circle cx="122" cy="138" r="2.8" fill="${INK.gilt}"/></g>
        <path class="lid" d="M98 140 C104 108 150 108 154 138 C140 126 112 126 98 140 Z" fill="${skin}" stroke="${INK.lacquer}" stroke-width="2.4" style="transform-origin:126px 112px"/>
      </g>
      <g class="eye right" data-cx="196" data-cy="136" data-reach="7">
        <path d="${roughCircle(196, 136, 19, r, 1, 14)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2.4"/>
        <g class="pupil"><path d="${roughCircle(196, 138, 7.5, r, 0.4, 12)}" fill="${INK.lacquer}"/><circle cx="193" cy="134" r="2.2" fill="${INK.gilt}"/></g>
        <path class="lid" d="M176 134 C182 112 212 112 216 132 C206 124 186 124 176 134 Z" fill="${skin}" stroke="${INK.lacquer}" stroke-width="2.4" style="transform-origin:196px 116px"/>
        <path d="${roughCircle(196, 136, 24, r, 0.6, 18)}" fill="none" stroke="${INK.brass}" stroke-width="3.4"/>
      </g>
      <path class="brow left" d="M96 102 Q122 86 154 104" fill="none" stroke="${INK.lacquer}" stroke-width="6" stroke-linecap="round"/>
      <path class="brow right" d="M176 104 Q198 90 220 100" fill="none" stroke="${INK.lacquer}" stroke-width="5" stroke-linecap="round"/>
      <path d="${nose}" fill="${skin}" stroke="${INK.lacquer}" stroke-width="2.6"/>
      <path d="${hatch(168, 186, 20, 24, 50, 3.5, r, 0.4)}" stroke="${INK.umber}" stroke-width="1" fill="none" opacity="0.6"/>
      <path d="${roughCircle(150, 186, 3.2, r, 0.3, 8)}" fill="${INK.umber}"/>
      <g class="mouth">
        <path class="grin" d="M112 196 C128 214 172 222 208 194 C196 222 140 232 112 196 Z" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="2"/>
        <path d="M128 207 l4 7 l5 -5 M150 213 l3 7 l5 -6 M184 209 l3 6 l4 -7" fill="${INK.bone}" stroke="${INK.bone}" stroke-width="1.5"/>
        <path d="M166 212 l1 9 l7 -1 l-1 -9 Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1"/>
      </g>
      <g class="hat">
        <path d="${brim}" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="2"/>
        <path d="${hatT1}" fill="${INK.lacquer}" stroke="${INK.umber}" stroke-width="2"/>
        <path d="${band}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.4"/>
        <path d="${hatT2}" fill="${INK.lacquer}" stroke="${INK.umber}" stroke-width="2"/>
        <path d="${hatT3}" fill="${INK.lacquer}" stroke="${INK.umber}" stroke-width="2"/>
        <path d="M200 -4 C214 -22 234 -24 240 -14 C226 -16 214 -8 204 2" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1.6"/>
      </g>
    </g>
  </svg>`;
}

/** The snatching hand, open or closed, drawn pointing right from (0, 0). */
export function grabHand(closed: boolean, seed = 4): string {
  const r = rand(seed);
  if (closed) {
    const fist = roughCircle(26, 0, 20, r, 1.6, 14);
    return `<path d="${fist}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2.6"/>
      <path d="M30 -14 q10 4 12 14 M28 -2 q10 3 12 12 M24 9 q8 4 9 10" fill="none" stroke="${INK.lacquer}" stroke-width="2"/>
      <g class="loot"><path d="${roughCircle(36, -16, 8, r, 0.4, 10)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.6"/><path d="${roughCircle(46, -6, 7, r, 0.4, 10)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1.6"/></g>`;
  }
  const palm = roughPoly([{ x: 0, y: -16 }, { x: 34, y: -18 }, { x: 38, y: 16 }, { x: 2, y: 18 }], r, 1.5);
  const fingers = [-16, -6, 4, 14].map((dy, i) => {
    const len = [34, 44, 42, 34][i];
    return `<path d="M34 ${dy - 3} C${34 + len * 0.5} ${dy - 7 + i} ${34 + len} ${dy - 2} ${34 + len} ${dy + 2} C${34 + len - 2} ${dy + 6} ${34 + len * 0.5} ${dy + 4} 34 ${dy + 4} Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  }).join('');
  const thumb = `<path d="M18 -16 C24 -36 34 -44 42 -40 C40 -32 32 -24 30 -14 Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  return `${thumb}<path d="${palm}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2.6"/>${fingers}`;
}
