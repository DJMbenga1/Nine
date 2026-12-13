import { INK } from './palette';
import { hatch, jit, rand, roughCircle, roughLine, roughPoly, type Rand } from './rough';
import { LOOK_NEW } from '../look';

/**
 * The trader's den, up in the dark above the instrument.
 *
 * Torchlight is posterised, the way a woodcut would show it: three or four
 * flat bands of gilt laid thinly over the wall, flickering as a whole rather
 * than as a smooth glow. The shelves are full of things nobody should own.
 * The trader himself is small, top-heavy, and very interested in you.
 */

const W = 1600;
const H = 900;

function trinket(kind: number, x: number, base: number, s: number, r: Rand, lit: 1 | -1): string {
  const rim = (d: string) => `<path d="${d}" fill="none" stroke="${INK.gilt}" stroke-width="1.6" opacity="0.55" transform="translate(${lit * 1.5} 0)"/>`;
  const shape = (d: string, fill: string = INK.umber) => `<path d="${d}" fill="${fill}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  const p = (pts: [number, number][]) => roughPoly(pts.map(([dx, dy]) => ({ x: x + dx * s, y: base - dy * s })), r, 1.2);
  switch (kind % 12) {
    case 0: { // bottle
      const d = p([[-14, 0], [14, 0], [16, 34], [6, 44], [6, 64], [-6, 64], [-6, 44], [-16, 34]]);
      return shape(d, INK.verdigris) + rim(p([[16, 34], [6, 44], [6, 62]])) + `<path d="${p([[-6, 64], [6, 64], [5, 70], [-5, 70]])}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1.5"/>`;
    }
    case 1: { // a jar with something looking out of it
      const d = p([[-22, 0], [22, 0], [24, 44], [18, 52], [-18, 52], [-24, 44]]);
      const eye = roughCircle(x + 2 * s, base - 24 * s, 9 * s, r, 0.6, 12);
      return shape(d, INK.verdigris) + `<path d="${eye}" fill="${INK.bone}" opacity="0.8"/><path d="${roughCircle(x + 4 * s, base - 24 * s, 4 * s, r, 0.3, 10)}" fill="${INK.lacquer}" class="jar-eye"/>` + `<path d="${p([[-20, 52], [20, 52], [20, 58], [-20, 58]])}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.5"/>` + rim(p([[24, 44], [22, 4]]));
    }
    case 2: { // stacked books, none of them straight
      let out = '';
      let y = 0;
      for (let i = 0; i < 3 + Math.floor(r() * 2); i++) {
        const w = 40 + r() * 22;
        const h = 9 + r() * 6;
        const off = jit(r) * 6;
        const tone = [INK.oxblood, INK.lapis, INK.umber, INK.verdigris][Math.floor(r() * 4)];
        out += `<path d="${p([[-w / 2 + off, y], [w / 2 + off, y], [w / 2 + off, y + h], [-w / 2 + off, y + h]])}" fill="${tone}" stroke="${INK.lacquer}" stroke-width="1.5"/>`;
        y += h;
      }
      return out;
    }
    case 3: { // skull, grinning back at the trader
      const head = roughCircle(x, base - 30 * s, 20 * s, r, 1, 14);
      const jaw = p([[-12, 0], [12, 0], [13, 14], [-13, 14]]);
      return shape(jaw, INK.vellum) + shape(head, INK.vellum)
        + `<path d="${roughCircle(x - 7 * s, base - 30 * s, 5.5 * s, r, 0.4, 8)}" fill="${INK.lacquer}"/><path d="${roughCircle(x + 7 * s, base - 30 * s, 5.5 * s, r, 0.4, 8)}" fill="${INK.lacquer}"/>`
        + `<path d="M${x - 8 * s} ${base - 6 * s} V${base - 1 * s} M${x - 3 * s} ${base - 6 * s} V${base - 1 * s} M${x + 2 * s} ${base - 6 * s} V${base - 1 * s} M${x + 7 * s} ${base - 6 * s} V${base - 1 * s}" stroke="${INK.lacquer}" stroke-width="1.4"/>`;
    }
    case 4: { // crystal orb on a stand
      const orb = roughCircle(x, base - 30 * s, 18 * s, r, 0.6, 16);
      return shape(p([[-14, 0], [14, 0], [8, 12], [-8, 12]]), INK.brass) + shape(orb, INK.lapis) + `<path d="M${x - 9 * s} ${base - 38 * s} q4 -6 10 -6" stroke="${INK.bone}" stroke-width="2" fill="none" opacity="0.6"/>`;
    }
    case 5: { // stopped clock
      const face = roughCircle(x, base - 28 * s, 20 * s, r, 0.6, 16);
      return shape(p([[-20, 0], [20, 0], [18, 10], [-18, 10]]), INK.umber) + shape(face, INK.brass)
        + `<path d="${roughCircle(x, base - 28 * s, 15 * s, r, 0.4, 14)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.2"/>`
        + `<path d="M${x} ${base - 28 * s} L${x - 2 * s} ${base - 39 * s} M${x} ${base - 28 * s} L${x + 8 * s} ${base - 24 * s}" stroke="${INK.lacquer}" stroke-width="1.6"/>`;
    }
    case 6: { // a mask that has seen things
      const m = p([[-18, 6], [18, 6], [20, 34], [12, 50], [-12, 50], [-20, 34]]);
      return shape(m, INK.bone) + `<path d="${p([[-12, 32], [-4, 30], [-5, 36], [-12, 36]])}" fill="${INK.lacquer}"/><path d="${p([[4, 30], [12, 32], [12, 36], [5, 36]])}" fill="${INK.lacquer}"/><path d="M${x - 8 * s} ${base - 16 * s} q8 6 16 0" stroke="${INK.lacquer}" stroke-width="2" fill="none"/>` + rim(p([[20, 34], [12, 50]]));
    }
    case 7: { // candle stub, unlit, dripping
      return shape(p([[-8, 0], [8, 0], [8, 30], [3, 33], [-8, 30]]), INK.bone) + `<path d="M${x - 8 * s} ${base - 24 * s} q-2 10 1 14" stroke="${INK.bone}" stroke-width="3" fill="none"/>` + `<path d="M${x} ${base - 33 * s} v-6" stroke="${INK.lacquer}" stroke-width="1.5"/>` + shape(p([[-14, 0], [14, 0], [12, 4], [-12, 4]]), INK.brass);
    }
    case 8: { // hourglass, stuck
      return shape(p([[-14, 0], [14, 0], [14, 4], [-14, 4]]), INK.umber) + shape(p([[-14, 48], [14, 48], [14, 52], [-14, 52]]), INK.umber)
        + `<path d="${p([[-10, 4], [10, 4], [2, 26], [10, 48], [-10, 48], [-2, 26]])}" fill="${INK.bone}" opacity="0.35" stroke="${INK.lacquer}" stroke-width="1.5"/>`
        + `<path d="${p([[-8, 4], [8, 4], [0, 14]])}" fill="${INK.vellum}"/>`;
    }
    case 9: { // a little idol
      return shape(p([[-12, 0], [12, 0], [10, 20], [14, 30], [8, 44], [-8, 44], [-14, 30], [-10, 20]]), INK.verdigris)
        + `<path d="${roughCircle(x - 4 * s, base - 34 * s, 2.4 * s, r, 0.2, 6)}" fill="${INK.gilt}" class="idol-eye"/><path d="${roughCircle(x + 4 * s, base - 34 * s, 2.4 * s, r, 0.2, 6)}" fill="${INK.gilt}" class="idol-eye"/>`;
    }
    case 10: { // brass astrolabe ring
      const ring = roughCircle(x, base - 30 * s, 22 * s, r, 0.6, 18);
      const inner = roughCircle(x, base - 30 * s, 14 * s, r, 0.5, 14);
      return `<path d="${ring}" fill="none" stroke="${INK.brass}" stroke-width="${5 * s}"/><path d="${inner}" fill="none" stroke="${INK.brass}" stroke-width="${2.5 * s}" transform="rotate(30 ${x} ${base - 30 * s})"/>` + shape(p([[-10, 0], [10, 0], [4, 8], [-4, 8]]), INK.umber);
    }
    default: { // a tiny Nine Men's Morris board, abandoned
      const b = p([[-22, 0], [22, 0], [22, 40], [-22, 40]]);
      return shape(b, INK.vellum) + `<path d="${roughPoly([{ x: x - 16 * s, y: base - 34 * s }, { x: x + 16 * s, y: base - 34 * s }, { x: x + 16 * s, y: base - 6 * s }, { x: x - 16 * s, y: base - 6 * s }], r, 0.6)}${roughPoly([{ x: x - 8 * s, y: base - 27 * s }, { x: x + 8 * s, y: base - 27 * s }, { x: x + 8 * s, y: base - 13 * s }, { x: x - 8 * s, y: base - 13 * s }], r, 0.5)}" fill="none" stroke="${INK.lacquer}" stroke-width="1.2"/>`;
    }
  }
}

/**
 * The new look: the shelves' things are dealt from a shuffled hand of every kind, so each kind turns up
 * as often as the next and never twice side by side.
 */
function dealer(r: Rand): () => number {
  let hand: number[] = [];
  let last = -1;
  return () => {
    if (!hand.length) {
      hand = Array.from({ length: 12 }, (_, i) => i);
      for (let i = hand.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [hand[i], hand[j]] = [hand[j], hand[i]];
      }
      if (hand[hand.length - 1] === last) hand.unshift(hand.pop() as number);
    }
    last = hand.pop() as number;
    return last;
  };
}

function shelf(x0: number, x1: number, y: number, r: Rand, lit: 1 | -1, deal?: () => number): string {
  const plank = roughPoly([{ x: x0, y }, { x: x1, y }, { x: x1, y: y + 14 }, { x: x0, y: y + 14 }], r, 1.4);
  let items = '';
  let x = x0 + 26;
  while (x < x1 - 30) {
    const kind = deal ? deal() : Math.floor(r() * 12);
    const s = 0.9 + r() * 0.5;
    items += trinket(kind, x, y + 1, s, r, lit);
    x += 40 + r() * 50;
  }
  const bracket = (bx: number) => `<path d="${roughPoly([{ x: bx, y: y + 14 }, { x: bx + 14, y: y + 14 }, { x: bx, y: y + 44 }], r, 0.8)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  return `${items}<path d="${plank}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2.4"/><path d="${roughLine(x0 + 4, y + 2, x1 - 4, y + 2, r, 0.8)}" stroke="${INK.gilt}" stroke-width="1.5" opacity="0.45"/>${bracket(x0 + 30)}${bracket(x1 - 44)}`;
}

function torch(x: number, y: number, r: Rand, n: number): string {
  const stick = roughPoly([{ x: x - 9, y: y }, { x: x + 9, y: y }, { x: x + 5, y: y + 110 }, { x: x - 5, y: y + 110 }], r, 0.8);
  const sconce = roughPoly([{ x: x - 22, y: y + 70 }, { x: x + 22, y: y + 70 }, { x: x + 14, y: y + 84 }, { x: x - 14, y: y + 84 }], r, 0.6);
  const flame = (h: number, w: number) => `M${x} ${y - h} C${x + w * 0.9} ${y - h * 0.55} ${x + w} ${y - 4} ${x} ${y + 6} C${x - w} ${y - 4} ${x - w * 0.8} ${y - h * 0.6} ${x} ${y - h} Z`;
  return `<g class="torch" style="--n:${n}">
    <path d="${stick}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${sconce}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${roughPoly([{ x: x - 15, y: y - 2 }, { x: x + 15, y: y - 2 }, { x: x + 11, y: y + 12 }, { x: x - 11, y: y + 12 }], r, 0.8)}" fill="${INK.lacquer}"/>
    <g class="burn" style="transform-origin:${x}px ${y + 6}px"><g class="flame" style="transform-origin:${x}px ${y + 6}px">
      <path class="f1" d="${flame(92, 30)}" fill="${INK.oxblood}"/>
      <path class="f2" d="${flame(70, 22)}" fill="${INK.brass}"/>
      <path class="f3" d="${flame(44, 12)}" fill="${INK.gilt}"/>
      <path class="f4" d="${flame(20, 5)}" fill="${INK.bone}"/>
    </g></g>
    ${[0, 1, 2, 3].map((i) => `<circle class="ember" cx="${x + jit(r) * 10}" cy="${y - 40}" r="${1.4 + r() * 1.4}" fill="${INK.gilt}" style="--e:${i}"/>`).join('')}
  </g>`;
}

/** Gilt bands of torchlight, each a rough disc. */
function lightPool(x: number, y: number, n: number, bands: readonly (readonly [number, number])[]): string {
  const r = rand(300 + n);
  return bands.map(([rad, a]) => `<path d="${roughCircle(x, y, rad, r, 10, 28)}" fill="${INK.gilt}" opacity="${a}"/>`).join('');
}

/** The wide, faint bands: painted once into the scene, as breathing would shift them by a hundredth. */
const STILL_BANDS: readonly (readonly [number, number])[] = LOOK_NEW ? [] : [[430, 0.035], [300, 0.045]];
/** The bright core of each pool, which breathes on its own small layer. In the new look only a small warm core. */
const BREATHING_BANDS: readonly (readonly [number, number])[] = LOOK_NEW ? [[70, 0.06]] : [[190, 0.06], [110, 0.08]];

/**
 * The new look: the torchlight scratched into the dark wall the way a white-line engraving shows it.
 * Three layers of gilt strokes, each kept only within a rough ring about each torch, the rings drawn
 * in: the strokes gather toward the flame and thin out into the dark, with no flat band of color.
 */
function denShade(r: Rand): string {
  const layers = [
    { angle: -38, gap: 9, reach: 330, a: 0.065 },
    { angle: 52, gap: 9, reach: 230, a: 0.11 },
    { angle: 6, gap: 7, reach: 140, a: 0.13 },
  ];
  return layers.map((layer, i) => `<mask id="den-shade-${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      ${TORCHES.map(([x, y]) => `<path d="${roughCircle(x, y - 10, layer.reach, r, 22, 34)}" fill="#fff"/>`).join('')}</mask>
    <path d="${hatch(0, 0, W, H, layer.angle, layer.gap, r, 0.6)}" mask="url(#den-shade-${i})" fill="none" stroke="${INK.gilt}" stroke-width="1.5" opacity="${layer.a}"/>`).join('');
}

/** Half the side of a breathing layer, in scene units: the largest band plus its roughness. */
const POOL_REACH = 205;
/** His two torches, either side of him close enough to light his face. */
const TORCHES = [[610, 330], [990, 330]] as const;

function cobweb(x: number, y: number, sx: 1 | -1, r: Rand): string {
  let d = '';
  const spokes = 6;
  for (let i = 0; i < spokes; i++) {
    const a = (i / (spokes - 1)) * (Math.PI / 2);
    d += roughLine(x, y, x + Math.cos(a) * 150 * sx, y + Math.sin(a) * 150, r, 2, 6);
  }
  for (let k = 1; k <= 4; k++) {
    const rad = k * 34;
    let ring = '';
    for (let i = 0; i < spokes; i++) {
      const a = (i / (spokes - 1)) * (Math.PI / 2);
      ring += `${i === 0 ? 'M' : 'Q'}${i === 0 ? '' : `${x + Math.cos(a - 0.15) * rad * 0.86 * sx} ${y + Math.sin(a - 0.15) * rad * 0.86} `}${(x + Math.cos(a) * rad * sx).toFixed(1)} ${(y + Math.sin(a) * rad).toFixed(1)}`;
    }
    d += ring;
  }
  return `<path d="${d}" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.28"/>`;
}

/** Dust turning in each torch's light: a few specks, each drifting its own slow way. */
function motes(r: Rand): string {
  let out = '';
  TORCHES.forEach(([tx, ty]) => {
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

export function denScene(seed = 5): string {
  const r = rand(seed);
  const deal = LOOK_NEW ? dealer(rand(seed + 20)) : undefined;
  let blocks = '';
  for (let row = 0; row < 9; row++) {
    const y = row * 64;
    const off = row % 2 ? 70 : 0;
    for (let x = -off; x < W; x += 140) {
      const w = 132 + jit(r) * 4;
      blocks += roughPoly([{ x, y }, { x: x + w, y }, { x: x + w, y: y + 58 }, { x, y: y + 58 }], r, 2);
    }
  }
  // The cage sways on its own layer. It is drawn last: anything painted after a moving part that
  // overlaps it has to be lifted onto a layer of its own, and the light pools and shelves are large.
  const chain = `<path d="${roughLine(300, 0, 300, 120, r, 1)}" stroke="${INK.umber}" stroke-width="3"/>`;
  const cage = `<g class="cage"><path d="${roughPoly([{ x: 270, y: 120 }, { x: 330, y: 120 }, { x: 336, y: 196 }, { x: 264, y: 196 }], r, 1)}" fill="none" stroke="${INK.brass}" stroke-width="3"/>
    ${[282, 294, 306, 318].map((bx) => `<path d="${roughLine(bx, 122, bx + (bx - 300) * 0.2, 196, r, 0.6)}" stroke="${INK.brass}" stroke-width="1.6"/>`).join('')}
    <path d="M270 120 Q300 92 330 120" fill="none" stroke="${INK.brass}" stroke-width="3"/>
    <path d="${roughCircle(300, 178, 10, r, 1, 10)}" fill="${INK.umber}"/><path d="M296 186 l-3 8 M304 186 l3 8" stroke="${INK.umber}" stroke-width="1.5"/></g>`;
  const hangers = `${chain}
    <path d="${roughLine(1290, 0, 1290, 80, r, 1)}" stroke="${INK.umber}" stroke-width="3"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="${roughLine(1290, 80, 1270 + i * 10, 150 + r() * 30, r, 3)}" stroke="${INK.verdigris}" stroke-width="3" stroke-linecap="round"/>`).join('')}
  `;
  return `<svg class="den-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="${INK.lacquer}"/>
    <path d="${blocks}" fill="${INK.umber}" fill-opacity="0.18" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${roughPoly([{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: 34 }, { x: 0, y: 40 }], r, 2)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="3"/>
    ${cobweb(0, 38, 1, r)}${cobweb(W, 34, -1, r)}
    ${hangers}
    <g class="shelves left">${shelf(40, 440, 230, r, 1, deal)}${shelf(60, 470, 400, r, 1, deal)}</g>
    <g class="shelves right">${shelf(1150, 1560, 220, r, -1, deal)}${shelf(1130, 1550, 390, r, -1, deal)}</g>
    <g class="den-wear" id="den-wear"></g>
    ${TORCHES.map(([x, y], n) => lightPool(x, y, n, STILL_BANDS)).join('')}
    ${LOOK_NEW ? denShade(rand(seed + 40)) : ''}
    ${TORCHES.map(([x, y], n) => torch(x, y, r, n)).join('')}
    ${cage}
  </svg>
  <div class="den-lights" aria-hidden="true">${TORCHES.map(([x, y], n) => `<svg class="den-light" style="--n:${n};--x:${x};--y:${y}" viewBox="${x - POOL_REACH} ${y - POOL_REACH} ${POOL_REACH * 2} ${POOL_REACH * 2}">${lightPool(x, y, n + 2, BREATHING_BANDS)}</svg>`).join('')}${motes(r)}</div>`;
}

/**
 * The trader. Small, top-heavy, hat too tall, one eye bigger than the other
 * and a monocle on the small one so they match. The pupils are separate so
 * they can follow the cursor; the lids are separate so he can blink.
 */
export function trader(seed = 8): string {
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
