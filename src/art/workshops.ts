import { candle, smallFlame, solid, stroke } from './lab';
import { INK } from './palette';
import { hatch, jit, rand, roughCircle, roughLine, roughPoly, type Rand } from './rough';
import type { WorkshopTheme } from '../themes';

/**
 * The Workshop's other rooms (themes.ts), each drawn in two layers. Behind everything, a backdrop as
 * wide as the room (`.theme-back`, sliced to cover it): the observatory's sky, the fair's tent, the
 * parlour's paper, the scriptorium's stone. Over it, what stands about the Shopkeeper (`.den-scene`, in
 * the laboratory's units and mapped the same way, so it stands where the bookcase stands behind him):
 * the great orrery over his hat, the cabinet he is the automaton in, the portrait frame and the
 * candelabra, the stained window. The scene is let spill past his side of the room, so what is large
 * runs on behind the stand.
 *
 * Every room is the same Workshop: the stand, the bar, the strip and the counter are drawn by the view in
 * every room, and only dressed differently by the stylesheet (workshops.css).
 */

const W = 1600;
const H = 900;
const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** A sky's worth of stars: most small and faint, a few large and four-pointed, some that twinkle. */
function stars(r: Rand, count: number, x0 = 0, y0 = 0, x1 = W, y1 = H): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = y0 + r() * (y1 - y0);
    if (r() < 0.05) {
      const s = 4 + r() * 4;
      out += `<path class="twinkle" style="--k:${(r() * 4).toFixed(2)}s" d="M${n1(x)} ${n1(y - s)}L${n1(x + s * 0.26)} ${n1(y - s * 0.26)}L${n1(x + s)} ${n1(y)}L${n1(x + s * 0.26)} ${n1(y + s * 0.26)}L${n1(x)} ${n1(y + s)}L${n1(x - s * 0.26)} ${n1(y + s * 0.26)}L${n1(x - s)} ${n1(y)}L${n1(x - s * 0.26)} ${n1(y - s * 0.26)}Z" fill="${INK.gilt}"/>`;
    } else {
      out += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(0.6 + r() * 1.3)}" fill="${r() < 0.7 ? INK.bone : INK.gilt}" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
    }
  }
  return out;
}

const back = (theme: string, body: string) => `<svg class="theme-back" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-room="${theme}">${body}</svg>`;
const keep = (body: string) => `<svg class="den-scene theme-keep" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${body}</svg>`;

/* ───────────── I. The Orrery ───────────── */

/** A constellation: a few stars joined by a hairline. */
function constellation(x: number, y: number, n: number, r: Rand): string {
  const pts = Array.from({ length: n }, (_, i) => ({ x: x + i * 26 + jit(r) * 10, y: y + jit(r) * 18 }));
  return `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${n1(p.x)} ${n1(p.y)}`).join('')}" stroke="${INK.vellum}" stroke-width="1" opacity="0.45" fill="none"/>${pts.map((p) => `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="2.6" fill="${INK.gilt}"/>`).join('')}`;
}

function orrery(): string {
  const r = rand(11);
  let grid = '';
  // The great circles of the sky, faint, and the dome's ribs at the edges.
  for (const [cx, cy, rx, ry, turn] of [[800, 980, 900, 620, 0], [200, 120, 520, 300, -18], [1460, 160, 460, 260, 22]] as const) {
    grid += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${cx} ${cy})" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.18" stroke-dasharray="3 9"/>`;
  }
  const ribs = [0, 1].map((k) => {
    const x = k ? W : 0;
    const s = k ? -1 : 1;
    return `<path d="M${x} 0 L${x + s * 64} 0 Q${x + s * 30} 450 ${x + s * 64} ${H} L${x} ${H} Z" fill="${INK.lacquer}"/><path d="M${x + s * 64} 0 Q${x + s * 30} 450 ${x + s * 64} ${H}" fill="none" stroke="${INK.brass}" stroke-width="3"/>`;
  }).join('');
  const sky = back('orrery', `<rect width="${W}" height="${H}" fill="${INK.lapis}"/>
    ${stars(r, 320)}
    ${grid}
    ${constellation(120, 200, 5, r)}${constellation(1300, 120, 4, r)}${constellation(1240, 250, 6, r)}${constellation(230, 700, 4, r)}
    <path d="${roughCircle(1380, 150, 200, r, 2, 40)}" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.22"/>
    ${ribs}
    <rect x="0" y="${H - 40}" width="${W}" height="40" fill="${INK.lacquer}"/>`);

  // The great orrery over his hat: a sun on a brass column, three tilted rings, a planet riding each.
  const C = { x: 800, y: 236 };
  const rings = [[214, 66, 46], [318, 98, 74], [430, 132, 112]] as const;
  const ringPath = (rx: number, ry: number) => `M${C.x - rx} ${C.y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
  const tilt = `rotate(-8 ${C.x} ${C.y})`;
  const PLANETS = [[INK.verdigris, 9], [INK.oxblood, 12], [INK.bone, 15]] as const;
  const ringArt = rings.map(([rx, ry, dur], i) => {
    const d = ringPath(rx, ry);
    const [tone, size] = PLANETS[i];
    const moon = i === 2 ? `<circle cx="${size + 9}" cy="-6" r="4" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.5"/>` : '';
    const band = i === 1 ? `<ellipse rx="${size + 8}" ry="4" fill="none" stroke="${INK.gilt}" stroke-width="2.2" transform="rotate(-16)"/>` : '';
    return `<g transform="${tilt}">
        <path d="${d}" fill="none" stroke="${INK.lacquer}" stroke-width="9"/>
        <path d="${d}" fill="none" stroke="${INK.brass}" stroke-width="4"/>
        <path d="${d}" fill="none" stroke="${INK.gilt}" stroke-width="1" stroke-dasharray="2 ${10 + i * 4}"/>
        <g class="planet"><circle r="${size}" fill="${tone}" stroke="${INK.lacquer}" stroke-width="2.5"/><path d="M${-size * 0.5} ${-size * 0.35}q${size * 0.3} ${-size * 0.3} ${size * 0.7} ${-size * 0.25}" stroke="${INK.bone}" stroke-width="2" fill="none" opacity="0.6"/>${band}${moon}
          <animateMotion dur="${dur}s" repeatCount="indefinite" begin="${(-dur * (0.15 + i * 0.3)).toFixed(1)}s" path="${d}"/></g>
      </g>`;
  }).join('');
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const b = a + Math.PI / 18;
    const c = a - Math.PI / 18;
    const out = i % 2 ? 66 : 78;
    return `<path d="M${n1(C.x + Math.cos(c) * 50)} ${n1(C.y + Math.sin(c) * 50)}L${n1(C.x + Math.cos(a) * out)} ${n1(C.y + Math.sin(a) * out)}L${n1(C.x + Math.cos(b) * 50)} ${n1(C.y + Math.sin(b) * 50)}Z" fill="${i % 2 ? INK.brass : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  }).join('');
  const column = `<path d="M${C.x - 8} ${C.y} L${C.x + 8} ${C.y} L${C.x + 13} ${H} L${C.x - 13} ${H} Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>`
    + `<path d="${roughPoly([{ x: C.x - 26, y: 470 }, { x: C.x + 26, y: 470 }, { x: C.x + 20, y: 486 }, { x: C.x - 20, y: 486 }], r, 0.6)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="2.4"/>`;
  const sun = `<g class="orrery-sun">${rays}</g><circle cx="${C.x}" cy="${C.y}" r="50" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="4"/>
    <circle cx="${C.x}" cy="${C.y}" r="41" fill="none" stroke="${INK.brass}" stroke-width="2"/>
    <path d="M${C.x - 14} ${C.y - 8}a3 3 0 1 0 .1 0M${C.x + 14} ${C.y - 8}a3 3 0 1 0 .1 0M${C.x - 16} ${C.y + 12}q16 12 32 0" fill="none" stroke="${INK.lacquer}" stroke-width="3" stroke-linecap="round"/>`;
  // Behind the far side of each ring the column; the near side of the rings and the sun in front.
  const near = keep(`${column}${ringArt}${sun}
    <g opacity="0.85">${[[586, 120], [1010, 96], [560, 420], [1040, 380]].map(([x, y]) => `<path d="M${x} ${y - 7}L${x + 2} ${y - 2}L${x + 7} ${y}L${x + 2} ${y + 2}L${x} ${y + 7}L${x - 2} ${y + 2}L${x - 7} ${y}L${x - 2} ${y - 2}Z" fill="${INK.gilt}" class="twinkle" style="--k:${(x % 7) / 2}s"/>`).join('')}</g>`);
  return sky + near;
}

/* ───────────── II. The Mechanical Magus ───────────── */

function automaton(): string {
  const r = rand(57);
  let stripes = '';
  for (let x = 0; x < W; x += 100) stripes += `<rect x="${x}" y="0" width="50" height="${H}" fill="${INK.oxblood}"/>`;
  const scallops = Array.from({ length: 28 }, (_, i) => `<path d="M${i * 60} 40 q30 46 60 0 Z" fill="${i % 2 ? INK.bone : INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>`).join('');
  const string = Array.from({ length: 41 }, (_, i) => `<circle class="bulb" style="--k:${i % 4}" cx="${20 + i * 40}" cy="${n1(112 + Math.cos(i * 0.52) * 10)}" r="7" fill="${i % 3 ? INK.bone : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2.5"/>`).join('');
  let boards = '';
  for (let y = H - 54; y < H; y += 14) boards += roughLine(0, y, W, y + jit(r) * 2, r, 1, 8);
  const tent = back('automaton', `<rect width="${W}" height="${H}" fill="${INK.umber}"/>
    ${stripes}
    <path d="${hatch(0, 0, W, H, 90, 7, r, 0.6)}" stroke="${INK.lacquer}" stroke-width="1" opacity="0.18"/>
    <rect x="0" y="0" width="${W}" height="40" fill="${INK.lacquer}"/>
    ${scallops}
    <path d="M0 106 Q400 136 800 106 T1600 106" fill="none" stroke="${INK.lacquer}" stroke-width="2"/>
    ${string}
    <rect x="0" y="${H - 60}" width="${W}" height="60" fill="${INK.lacquer}"/>
    <path d="${boards}" stroke="${INK.umber}" stroke-width="2" fill="none"/>`);

  // The cabinet he stands in: a marquee crest, a booth window with its curtains, a lever and a crank.
  const M = { x0: 628, x1: 972, top: 196 };
  const cx = (M.x0 + M.x1) / 2;
  const booth = { x0: M.x0 + 26, x1: M.x1 - 26, y0: 262, y1: 760 };
  const crest = `M${M.x0 + 10} ${M.top + 4}L${M.x0 + 10} ${M.top - 40}L${M.x0 + 70} ${M.top - 40}L${M.x0 + 70} ${M.top - 70}L${cx - 120} ${M.top - 70}Q${cx} ${M.top - 140} ${cx + 120} ${M.top - 70}L${M.x1 - 70} ${M.top - 70}L${M.x1 - 70} ${M.top - 40}L${M.x1 - 10} ${M.top - 40}L${M.x1 - 10} ${M.top + 4}Z`;
  const sunburst = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + (i / 12) * Math.PI;
    return `<path d="M${cx} ${M.top - 20}L${n1(cx + Math.cos(a - 0.08) * 300)} ${n1(M.top - 20 + Math.sin(a - 0.08) * 170)}L${n1(cx + Math.cos(a + 0.08) * 300)} ${n1(M.top - 20 + Math.sin(a + 0.08) * 170)}Z" fill="${i % 2 ? INK.brass : INK.gilt}"/>`;
  }).join('');
  const bulbs = (x0: number, x1: number, y: number, step: number) => {
    let out = '';
    for (let x = x0, i = 0; x <= x1 + 0.1; x += step, i++) out += `<circle class="bulb" style="--k:${i % 4}" cx="${n1(x)}" cy="${y}" r="5.5" fill="${i % 3 ? INK.bone : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`;
    return out;
  };
  const curtains = `M${booth.x0} ${booth.y0}L${booth.x0 + 84} ${booth.y0}Q${booth.x0 + 46} ${booth.y0 + 220} ${booth.x0 + 70} ${booth.y1}L${booth.x0} ${booth.y1}Z M${booth.x1} ${booth.y0}L${booth.x1 - 84} ${booth.y0}Q${booth.x1 - 46} ${booth.y0 + 220} ${booth.x1 - 70} ${booth.y1}L${booth.x1} ${booth.y1}Z`;
  let folds = '';
  for (const k of [0, 1]) for (let i = 1; i < 4; i++) {
    const x = k ? booth.x1 - i * 18 : booth.x0 + i * 18;
    folds += roughLine(x, booth.y0 + 6, x + (k ? 6 : -6), booth.y1 - 4, r, 1.2, 6);
  }
  const lever = { x: M.x1 + 44, y: 620 };
  const cabinet = keep(`<defs><clipPath id="magus-crest"><path d="${crest}"/></clipPath><clipPath id="magus-booth"><rect x="${booth.x0}" y="${booth.y0}" width="${booth.x1 - booth.x0}" height="${booth.y1 - booth.y0}"/></clipPath></defs>
    <rect x="${M.x0}" y="${M.top}" width="${M.x1 - M.x0}" height="${H - M.top}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="6"/>
    <rect x="${M.x0 + 12}" y="${M.top + 12}" width="${M.x1 - M.x0 - 24}" height="${H - M.top - 12}" fill="none" stroke="${INK.gilt}" stroke-width="1.5"/>
    <path d="${crest}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="6"/>
    <g clip-path="url(#magus-crest)">${sunburst}</g>
    <rect x="${cx - 150}" y="${M.top - 60}" width="300" height="46" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
    <text x="${cx}" y="${M.top - 29}" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="25" letter-spacing="1.5" fill="${INK.gilt}">The Mechanical Magus</text>
    ${bulbs(cx - 140, cx + 140, M.top - 68, 20)}
    <rect x="${booth.x0}" y="${booth.y0}" width="${booth.x1 - booth.x0}" height="${booth.y1 - booth.y0}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="5"/>
    <g clip-path="url(#magus-booth)">${stars(r, 60, booth.x0, booth.y0, booth.x1, booth.y1)}<path d="${curtains}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/><path d="${folds}" stroke="${INK.lacquer}" stroke-width="1.6" opacity="0.5" fill="none"/></g>
    <rect x="${booth.x0 - 6}" y="${booth.y0 - 10}" width="${booth.x1 - booth.x0 + 12}" height="14" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
    ${bulbs(booth.x0 + 8, booth.x1 - 8, booth.y0 - 3, (booth.x1 - booth.x0 - 16) / 14)}
    <rect x="${lever.x - 18}" y="${lever.y - 44}" width="36" height="88" rx="8" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
    <g class="magus-lever" style="transform-origin:${lever.x}px ${lever.y}px">
      <path d="M${lever.x} ${lever.y}L${lever.x + 60} ${lever.y - 160}" stroke="${INK.lacquer}" stroke-width="13" stroke-linecap="round"/>
      <path d="M${lever.x} ${lever.y}L${lever.x + 60} ${lever.y - 160}" stroke="${INK.brass}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="${lever.x + 62}" cy="${lever.y - 166}" r="20" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M${lever.x + 52} ${lever.y - 175}q6 -6 13 -4" stroke="${INK.bone}" stroke-width="3" fill="none"/>
    </g>
    <circle cx="${lever.x}" cy="${lever.y}" r="9" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
    <rect x="${M.x0 - 40}" y="${M.top + 150}" width="40" height="70" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
    <rect x="${M.x0 - 26}" y="${M.top + 162}" width="12" height="46" rx="3" fill="${INK.lacquer}"/>`);
  return tent + cabinet;
}

/* ───────────── III. The Séance ───────────── */

function seance(): string {
  const r = rand(83);
  // Damask: a small lily repeated on the paper, faint.
  let damask = '';
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 18; col++) {
      const x = col * 96 + (row % 2) * 48;
      const y = row * 96 + 30;
      damask += `M${x} ${y - 16}C${x + 10} ${y - 6} ${x + 10} ${y + 6} ${x} ${y + 16}C${x - 10} ${y + 6} ${x - 10} ${y - 6} ${x} ${y - 16}ZM${x - 18} ${y}q9 -10 18 0q9 10 18 0`;
    }
  }
  const drape = (x: number, s: 1 | -1) => {
    let folds = '';
    for (let i = 1; i < 6; i++) folds += roughLine(x + s * i * 22, 40, x + s * (i * 22 + 10), H - 60, r, 1.4, 8);
    return `<path d="M${x} 0L${x + s * 150} 0Q${x + s * 110} 360 ${x + s * 170} ${H - 60}L${x} ${H - 60}Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="4"/><path d="${folds}" stroke="${INK.lacquer}" stroke-width="2" opacity="0.45" fill="none"/>`
      + `<path d="M${x + s * 108} 420q${s * 30} 20 ${s * 70} 8" stroke="${INK.gilt}" stroke-width="5" fill="none"/><circle cx="${x + s * 182}" cy="434" r="9" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  };
  let swag = '';
  for (let i = 0; i < 6; i++) swag += `<path d="M${i * 270} 0Q${i * 270 + 135} 120 ${i * 270 + 270} 0Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>`;
  let wainscot = '';
  for (let x = 20; x < W; x += 200) wainscot += `<rect x="${x}" y="${H - 170}" width="170" height="104" fill="none" stroke="${INK.lacquer}" stroke-width="2.5" opacity="0.7"/>`;
  const wisps = Array.from({ length: 7 }, (_, i) => {
    const x = 200 + i * 190 + jit(r) * 60;
    const y = 220 + r() * 380;
    return `<ellipse class="wisp" style="--k:${(i * 1.3).toFixed(1)}s" cx="${n1(x)}" cy="${n1(y)}" rx="${n1(8 + r() * 6)}" ry="${n1(12 + r() * 8)}" fill="${INK.bone}" opacity="0.1"/>`;
  }).join('');
  const parlour = back('seance', `<rect width="${W}" height="${H}" fill="${INK.umber}"/>
    <path d="${damask}" fill="${INK.vellum}" stroke="none" opacity="0.07"/>
    <rect x="0" y="${H - 180}" width="${W}" height="180" fill="${INK.lacquer}" opacity="0.55"/>
    <rect x="0" y="${H - 184}" width="${W}" height="8" fill="${INK.brass}" opacity="0.7"/>
    ${wainscot}
    ${wisps}
    ${drape(0, 1)}${drape(W, -1)}
    ${swag}
    <rect x="0" y="${H - 60}" width="${W}" height="60" fill="${INK.lacquer}"/>`);

  // Behind him, his portrait's oval frame, empty, and a candelabrum either side of it.
  const O = { x: 800, y: 500, rx: 146, ry: 196 };
  let beads = '';
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    beads += `<circle cx="${n1(O.x + Math.cos(a) * (O.rx + 15))}" cy="${n1(O.y + Math.sin(a) * (O.ry + 15))}" r="4" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1.2"/>`;
  }
  const frame = `<ellipse cx="${O.x}" cy="${O.y}" rx="${O.rx + 26}" ry="${O.ry + 26}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="5"/>
    ${beads}
    <ellipse cx="${O.x}" cy="${O.y}" rx="${O.rx}" ry="${O.ry}" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="4"/>
    <clipPath id="portrait"><ellipse cx="${O.x}" cy="${O.y}" rx="${O.rx}" ry="${O.ry}"/></clipPath>
    <g clip-path="url(#portrait)">
      <rect x="${O.x - O.rx}" y="${O.y - O.ry}" width="${O.rx * 2}" height="${O.ry * 2}" fill="${INK.lapis}" opacity="0.35"/>
      <path d="${hatch(O.x - O.rx, O.y - O.ry, O.rx * 2, O.ry * 2, 30, 9, r, 0.4)}" stroke="${INK.lapis}" stroke-width="1.2" opacity="0.6"/>
      <g class="ghost" opacity="0.14"><path d="M${O.x - 34} ${O.y - 96}C${O.x - 34} ${O.y - 150} ${O.x + 34} ${O.y - 150} ${O.x + 34} ${O.y - 96}L${O.x + 34} ${O.y - 52}L${O.x + 22} ${O.y - 62}L${O.x + 11} ${O.y - 50}L${O.x} ${O.y - 62}L${O.x - 11} ${O.y - 50}L${O.x - 22} ${O.y - 62}L${O.x - 34} ${O.y - 52}Z" fill="${INK.bone}"/><ellipse cx="${O.x - 12}" cy="${O.y - 104}" rx="5" ry="8" fill="${INK.lacquer}"/><ellipse cx="${O.x + 12}" cy="${O.y - 104}" rx="5" ry="8" fill="${INK.lacquer}"/><ellipse cx="${O.x}" cy="${O.y - 82}" rx="6" ry="8" fill="${INK.lacquer}"/></g>
    </g>
    <path d="M${O.x - 40} ${O.y - O.ry - 26}Q${O.x} ${O.y - O.ry - 70} ${O.x + 40} ${O.y - O.ry - 26}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
    <circle cx="${O.x}" cy="${O.y - O.ry - 44}" r="9" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  const sconce = (x: number, y: number, n: number) => {
    const arms = stroke(`M${x} ${y + 40}V${y + 70}M${x - 46} ${y + 4}Q${x - 46} ${y + 40} ${x} ${y + 40}Q${x + 46} ${y + 40} ${x + 46} ${y + 4}`, INK.brass, 5);
    const plate = solid(roughPoly([{ x: x - 10, y: y + 66 }, { x: x + 10, y: y + 66 }, { x: x + 14, y: y + 110 }, { x: x - 14, y: y + 110 }], r, 0.5), INK.brass, 2);
    const lit = (cx: number, base: number, k: number) => `<g class="burn" style="transform-origin:${cx}px ${base}px">${candle(cx, base, 1.1, rand(900 + n * 3 + k), null)}</g>${smallFlame(cx, base - 52, 18, n * 3 + k)}`;
    return arms + plate + lit(x - 46, y + 4, 0) + lit(x, y - 6, 1) + lit(x + 46, y + 4, 2);
  };
  const glow = (x: number, y: number) => `<circle cx="${x}" cy="${y - 40}" r="120" fill="${INK.gilt}" opacity="0.05"/><circle cx="${x}" cy="${y - 40}" r="70" fill="${INK.gilt}" opacity="0.06"/>`;
  const room = keep(`${glow(676, 250)}${glow(924, 250)}${frame}${sconce(676, 250, 0)}${sconce(924, 250, 1)}`);
  return parlour + room;
}

/* ───────────── IV. The Grimoire ───────────── */

function grimoire(): string {
  const r = rand(97);
  let blocks = '';
  for (let row = 0; row < 15; row++) {
    const y = row * 62;
    const off = row % 2 ? 80 : 0;
    for (let x = -off; x < W; x += 160) blocks += roughPoly([{ x, y }, { x: x + 154, y }, { x: x + 154, y: y + 57 }, { x, y: y + 57 }], r, 1.6);
  }
  // Arches down the walls, each with a shelf of chained books in it.
  const arch = (x: number, w: number) => {
    const top = 150;
    const d = `M${x} ${H - 80}V${top + w / 2}Q${x} ${top} ${x + w / 2} ${top - 30}Q${x + w} ${top} ${x + w} ${top + w / 2}V${H - 80}Z`;
    let books = '';
    for (const shelf of [380, 560]) {
      let bx = x + 14;
      while (bx < x + w - 22) {
        const bw = 12 + r() * 10;
        const bh = 60 + r() * 40;
        books += solid(roughPoly([{ x: bx, y: shelf - bh }, { x: bx + bw, y: shelf - bh }, { x: bx + bw, y: shelf }, { x: bx, y: shelf }], r, 0.4), [INK.oxblood, INK.umber, INK.lapis, INK.verdigris][Math.floor(r() * 4)], 1.4);
        bx += bw + 1;
      }
      books += solid(roughPoly([{ x: x + 6, y: shelf }, { x: x + w - 6, y: shelf }, { x: x + w - 6, y: shelf + 10 }, { x: x + 6, y: shelf + 10 }], r, 0.5), INK.umber, 2);
      books += `<path d="M${x + 10} ${shelf - 30}Q${x + w / 2} ${shelf - 6} ${x + w - 10} ${shelf - 30}" fill="none" stroke="${INK.brass}" stroke-width="2" stroke-dasharray="4 2"/>`;
    }
    return `<path d="${d}" fill="${INK.lacquer}" stroke="${INK.umber}" stroke-width="6"/>${books}`;
  };
  const stone = back('grimoire', `<rect width="${W}" height="${H}" fill="${INK.lacquer}"/>
    <path d="${blocks}" fill="${INK.umber}" fill-opacity="0.22" stroke="${INK.lacquer}" stroke-width="3"/>
    ${arch(60, 220)}${arch(330, 220)}${arch(1050, 220)}${arch(1320, 220)}
    <rect x="0" y="${H - 80}" width="${W}" height="80" fill="${INK.umber}"/>
    <path d="${roughLine(0, H - 80, W, H - 80, r, 1)}" stroke="${INK.lacquer}" stroke-width="4"/>`);

  // Behind him a lancet window of stained glass, and a tall candle either side of it.
  const L = { x0: 660, x1: 940, top: 70, base: 620 };
  const mid = (L.x0 + L.x1) / 2;
  const lancet = `M${L.x0} ${L.base}V${L.top + 150}Q${L.x0} ${L.top + 30} ${mid} ${L.top}Q${L.x1} ${L.top + 30} ${L.x1} ${L.top + 150}V${L.base}Z`;
  const PANES = [INK.lapis, INK.lapis, INK.oxblood, INK.verdigris, INK.gilt, INK.lapis, INK.oxblood];
  let panes = '';
  for (let y = L.top; y < L.base; y += 46) {
    for (let x = L.x0; x < L.x1; x += 40) {
      panes += `<path d="${roughPoly([{ x, y }, { x: x + 40, y: y + jit(r) * 4 }, { x: x + 40, y: y + 46 }, { x, y: y + 46 + jit(r) * 4 }], r, 1.2)}" fill="${PANES[Math.floor(r() * PANES.length)]}" opacity="${(0.55 + r() * 0.35).toFixed(2)}"/>`;
    }
  }
  const rose = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return `<ellipse cx="${n1(mid + Math.cos(a) * 34)}" cy="${n1(L.top + 140 + Math.sin(a) * 34)}" rx="18" ry="10" transform="rotate(${n1((a * 180) / Math.PI)} ${n1(mid + Math.cos(a) * 34)} ${n1(L.top + 140 + Math.sin(a) * 34)})" fill="${i % 2 ? INK.oxblood : INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>`;
  }).join('');
  const tracery = `M${mid} ${L.top + 4}V${L.base}M${L.x0} ${L.top + 300}H${L.x1}M${L.x0} ${L.top + 420}H${L.x1}`;
  const light = `<path d="M${L.x0} ${L.base}L${L.x0 - 160} ${H}L${L.x1 + 160} ${H}L${L.x1} ${L.base}Z" fill="${INK.lapis}" opacity="0.16"/>`;
  const stand = (x: number, n: number) => stroke(`M${x} 860V${330}M${x - 30} 860H${x + 30}M${x - 20} 330H${x + 20}`, INK.lacquer, 8) + stroke(`M${x} 860V${330}M${x - 30} 860H${x + 30}M${x - 20} 330H${x + 20}`, INK.brass, 3)
    + `<g class="burn" style="transform-origin:${x}px 330px">${candle(x, 330, 1.6, rand(940 + n), null)}</g>${smallFlame(x, 330 - 70, 24, n + 3)}`;
  const window = keep(`<defs><clipPath id="lancet"><path d="${lancet}"/></clipPath></defs>
    ${light}
    <path d="${lancet}" fill="${INK.lacquer}"/>
    <g clip-path="url(#lancet)">${panes}<circle cx="${mid}" cy="${L.top + 140}" r="62" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="5"/>${rose}<circle cx="${mid}" cy="${L.top + 140}" r="14" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/></g>
    <path d="${tracery}" stroke="${INK.lacquer}" stroke-width="7" fill="none"/>
    <path d="${lancet}" fill="none" stroke="${INK.umber}" stroke-width="14"/>
    <path d="${lancet}" fill="none" stroke="${INK.lacquer}" stroke-width="3"/>
    ${stand(624, 0)}${stand(976, 1)}`);
  return stone + window;
}

/** The room behind him, for every room but the laboratory (den.ts draws that one). */
export function workshopRoom(theme: Exclude<WorkshopTheme, 'lab'>): string {
  switch (theme) {
    case 'orrery': return orrery();
    case 'automaton': return automaton();
    case 'seance': return seance();
    case 'grimoire': return grimoire();
  }
}

/* ───────────── the stand, dressed ───────────── */

/**
 * The talking board the séance's stand is laid on, in a band about its edge so it never lies under a ware:
 * the sun and yes at one corner, the moon and no at the other, the alphabet arched between them, and at
 * the foot the figures and good bye.
 */
function board(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch, i) => {
    const t = i / 25;
    const x = 30 + t * 940;
    const y = 104 - Math.sin(Math.PI * t) * 62;
    const slope = (-Math.cos(Math.PI * t) * 62 * Math.PI) / 940;
    return `<text x="${n1(x)}" y="${n1(y)}" transform="rotate(${n1((Math.atan(slope) * 180) / Math.PI)} ${n1(x)} ${n1(y)})" text-anchor="middle">${ch}</text>`;
  }).join('');
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const out = i % 2 ? 32 : 38;
    return `M${n1(40 + Math.cos(a) * 24)} ${n1(40 + Math.sin(a) * 24)}L${n1(40 + Math.cos(a) * out)} ${n1(40 + Math.sin(a) * out)}`;
  }).join('');
  const yes = `<svg class="board-yes" viewBox="0 0 170 80"><circle cx="40" cy="40" r="21" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2.5"/><path d="${rays}" stroke="${INK.gilt}" stroke-width="2.4"/><path d="M33 35a2.4 2.4 0 1 0 .1 0M47 35a2.4 2.4 0 1 0 .1 0M31 46q9 7 18 0" fill="none" stroke="${INK.lacquer}" stroke-width="2"/><text x="84" y="54">Yes</text></svg>`;
  const no = `<svg class="board-no" viewBox="0 0 170 80"><text x="86" y="54" text-anchor="end">No</text><path d="M140 12A28 28 0 1 0 140 68A36 36 0 0 1 140 12Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2.5"/></svg>`;
  const arc = `<svg class="board-arc" viewBox="0 0 1000 120" preserveAspectRatio="xMidYMid meet">${letters}</svg>`;
  const foot = `<svg class="board-foot" viewBox="0 0 1000 60" preserveAspectRatio="xMidYMid meet">${'1234567890'.split('').map((n, i) => `<text class="fig" x="${110 + i * 56}" y="44" text-anchor="middle">${n}</text>`).join('')}<text x="840" y="44" text-anchor="middle" class="bye">Good bye</text></svg>`;
  return yes + no + arc + foot;
}

/** What a room lays on the stand itself, under the wares: only the séance's board, so far. */
export function standDress(theme: WorkshopTheme): string {
  return theme === 'seance' ? `<div class="stand-dress" aria-hidden="true">${board()}</div>` : '';
}

/* ───────────── the stages ───────────── */

/*
 * On a wide window each room is a place of its own, laid out as the concept drew it: a picture 1440 by
 * 900 scaled to fit the room (view.ts sets the scale), with the stand, the purse and the keys set into it
 * where the picture has room for them. Here is the picture behind them all; the backdrop above runs on
 * beyond it wherever the window is wider or taller. Bands that meet the edge of the picture (a floor, a
 * wall) are drawn on past it, so the margins carry them on.
 */
const SW = 1440;
const SH = 900;
const FAR = 1600;
const stageSvg = (theme: string, body: string) => `<svg class="stage-back" viewBox="0 0 ${SW} ${SH}" aria-hidden="true" data-room="${theme}">${body}</svg>`;

/** Where the orrery's planets hang, and the sun they turn about (also read by the stylesheet). */
export const ORRERY = {
  sun: { x: 560, y: 470 },
  tilt: -8,
  rings: [[210, 96], [345, 158], [472, 218]] as const,
};

function orreryStage(): string {
  const r = rand(11);
  const C = ORRERY.sun;
  const ring = (rx: number, ry: number) => `M${C.x - rx} ${C.y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
  const rings = ORRERY.rings.map(([rx, ry], i) => {
    const d = ring(rx, ry);
    return `<path d="${d}" fill="none" stroke="${INK.lacquer}" stroke-width="9"/><path d="${d}" fill="none" stroke="${INK.brass}" stroke-width="4"/><path d="${d}" fill="none" stroke="${INK.gilt}" stroke-width="1" stroke-dasharray="2 ${10 + i * 4}"/>`;
  }).join('');
  // Two small moons ride the inner and the outer ring, slowly; the wares hang still among them.
  const moons = [[0, 7, INK.oxblood, 70], [2, 10, INK.verdigris, 150]] as const;
  const riders = moons.map(([i, size, tone, dur]) => {
    const [rx, ry] = ORRERY.rings[i];
    return `<g><circle r="${size}" fill="${tone}" stroke="${INK.lacquer}" stroke-width="2.5"/><path d="M${-size * 0.5} ${-size * 0.35}q${size * 0.3} ${-size * 0.3} ${size * 0.7} ${-size * 0.25}" stroke="${INK.bone}" stroke-width="2" fill="none" opacity="0.6"/>
      <animateMotion dur="${dur}s" repeatCount="indefinite" begin="${-dur * (0.3 + i * 0.2)}s" path="${ring(rx, ry)}"/></g>`;
  }).join('');
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const b = a + Math.PI / 18;
    const c = a - Math.PI / 18;
    const out = i % 2 ? 104 : 118;
    return `<path d="M${n1(C.x + Math.cos(c) * 84)} ${n1(C.y + Math.sin(c) * 84)}L${n1(C.x + Math.cos(a) * out)} ${n1(C.y + Math.sin(a) * out)}L${n1(C.x + Math.cos(b) * 84)} ${n1(C.y + Math.sin(b) * 84)}Z" fill="${i % 2 ? INK.brass : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  }).join('');
  const pedestal = roughPoly([{ x: C.x - 130, y: 842 }, { x: C.x - 20, y: 800 }, { x: C.x + 20, y: 800 }, { x: C.x + 130, y: 842 }, { x: C.x + 110, y: 852 }, { x: C.x, y: 822 }, { x: C.x - 110, y: 852 }], r, 1);
  return stageSvg('orrery', `
    <path d="${roughCircle(1290, 150, 210, r, 2, 40)}" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.22"/>
    ${constellation(40, 214, 3, r)}
    <path d="M${-FAR} -${FAR} L70 -${FAR} L70 0 Q40 450 70 ${SH} L70 ${SH + FAR} L${-FAR} ${SH + FAR} Z" fill="${INK.lacquer}"/>
    <path d="M70 0 Q40 450 70 ${SH}" fill="none" stroke="${INK.brass}" stroke-width="3"/>
    <path d="M${SW + FAR} -${FAR} L${SW - 26} -${FAR} L${SW - 26} 0 Q${SW - 12} 450 ${SW - 26} ${SH} L${SW - 26} ${SH + FAR} L${SW + FAR} ${SH + FAR} Z" fill="${INK.lacquer}"/>
    <path d="M${SW - 26} 0 Q${SW - 12} 450 ${SW - 26} ${SH}" fill="none" stroke="${INK.brass}" stroke-width="3"/>
    <path d="M${C.x - 9} ${C.y} L${C.x + 9} ${C.y} L${C.x + 13} 812 L${C.x - 13} 812 Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${pedestal}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="2.5"/>
    <path d="${roughCircle(C.x, 806, 20, r, 0.6, 16)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
    <g transform="rotate(${ORRERY.tilt} ${C.x} ${C.y})">${rings}${riders}</g>
    <g class="stage-rays">${rays}</g>
    <circle cx="${C.x}" cy="${C.y}" r="86" fill="${INK.lacquer}" stroke="${INK.gilt}" stroke-width="4"/>
    <circle cx="${C.x}" cy="${C.y}" r="77" fill="none" stroke="${INK.brass}" stroke-width="1.5"/>
    ${skyByNumbers()}
    <rect x="${-FAR}" y="828" width="${SW + FAR * 2}" height="${72 + FAR}" fill="${INK.umber}"/>
    <path d="M${-FAR} 828 L${SW + FAR} 828" stroke="${INK.lacquer}" stroke-width="4"/>
    <path d="M${-FAR} 834 L${SW + FAR} 834" stroke="${INK.gilt}" stroke-width="1.5" opacity="0.5"/>`);
}

/** The Magus's cabinet: its booth window, where he stands, and where its coin slots are let in. */
export const MAGUS = { x: 240, w: 700, top: 130, base: 846, booth: { x: 270, y: 150, w: 640, h: 262 } };

function automatonStage(): string {
  const r = rand(57);
  const M = MAGUS;
  const cx = M.x + M.w / 2;
  const right = M.x + M.w;
  const booth = M.booth;
  const crestPts = (inset: number) => `M${M.x + 30 + inset} ${M.top + 2} L${M.x + 30 + inset} ${96 + inset} L${M.x + 120 + inset} ${96 + inset} L${M.x + 120 + inset} ${60 + inset} L${cx - 150} ${60 + inset} Q${cx} ${-4 + inset * 2} ${cx + 150} ${60 + inset} L${right - 120 - inset} ${60 + inset} L${right - 120 - inset} ${96 + inset} L${right - 30 - inset} ${96 + inset} L${right - 30 - inset} ${M.top + 2} Z`;
  const sunburst = Array.from({ length: 15 }, (_, i) => {
    const a = Math.PI + (i / 14) * Math.PI;
    return `<path d="M${cx} ${M.top} L${n1(cx + Math.cos(a - 0.07) * 420)} ${n1(M.top + Math.sin(a - 0.07) * 260)} L${n1(cx + Math.cos(a + 0.07) * 420)} ${n1(M.top + Math.sin(a + 0.07) * 260)} Z" fill="${i % 2 ? INK.brass : INK.gilt}"/>`;
  }).join('');
  const bulbs = (x0: number, x1: number, y: number, step: number) => {
    let out = '';
    for (let x = x0, i = 0; x <= x1 + 0.1; x += step, i++) out += `<circle class="bulb" style="--k:${i % 4}" cx="${n1(x)}" cy="${y}" r="5.5" fill="${i % 3 ? INK.bone : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`;
    return out;
  };
  const curtains = `M${booth.x} ${booth.y} L${booth.x + 78} ${booth.y} Q${booth.x + 44} ${booth.y + 140} ${booth.x + 66} ${booth.y + booth.h} L${booth.x} ${booth.y + booth.h} Z M${booth.x + booth.w} ${booth.y} L${booth.x + booth.w - 78} ${booth.y} Q${booth.x + booth.w - 44} ${booth.y + 140} ${booth.x + booth.w - 66} ${booth.y + booth.h} L${booth.x + booth.w} ${booth.y + booth.h} Z`;
  let folds = '';
  for (const k of [0, 1]) for (let i = 1; i < 4; i++) {
    const x = k ? booth.x + booth.w - i * 17 : booth.x + i * 17;
    folds += roughLine(x, booth.y + 6, x + (k ? 5 : -5), booth.y + booth.h - 4, r, 1.2, 6);
  }
  // The crank's axle and the lever's housing: the crank and the lever themselves are the keys (view.ts).
  const crank = { x: right + 62, y: 560 };
  const lever = { x: M.x - 22, y: 650 };
  return stageSvg('automaton', `<defs><clipPath id="st-crest"><path d="${crestPts(6)}"/></clipPath><clipPath id="st-booth"><rect x="${booth.x}" y="${booth.y}" width="${booth.w}" height="${booth.h}"/></clipPath></defs>
    ${tightrope()}
    <path d="${crestPts(0)}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="6"/>
    <g clip-path="url(#st-crest)">${sunburst}</g>
    <rect x="${cx - 236}" y="66" width="472" height="56" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
    <text x="${cx}" y="105" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="31" letter-spacing="3.7" fill="${INK.gilt}">The Mechanical Magus</text>
    ${bulbs(cx - 224, cx + 224, 60, 28)}
    <rect x="${M.x}" y="${M.top}" width="${M.w}" height="${M.base - M.top}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="6"/>
    <rect x="${M.x + 12}" y="${M.top + 12}" width="${M.w - 24}" height="${M.base - M.top - 24}" fill="none" stroke="${INK.gilt}" stroke-width="1.5"/>
    <rect x="${booth.x}" y="${booth.y}" width="${booth.w}" height="${booth.h}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="5"/>
    <g clip-path="url(#st-booth)">
      ${stars(r, 50, booth.x, booth.y, booth.x + booth.w, booth.y + booth.h)}
      <path d="${curtains}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="${folds}" stroke="${INK.lacquer}" stroke-width="1.6" opacity="0.5" fill="none"/>
    </g>
    <rect x="${booth.x - 6}" y="${booth.y + booth.h}" width="${booth.w + 12}" height="14" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
    <rect x="${cx - 112}" y="${booth.y + booth.h + 12}" width="224" height="40" rx="4" fill="${INK.umber}" stroke="${INK.brass}" stroke-width="3"/>
    <rect x="${M.x - 22}" y="${M.base - 6}" width="${M.w + 44}" height="40" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="4"/>
    <path d="M${M.x - 22} ${M.base + 6} L${right + 22} ${M.base + 6}" stroke="${INK.gilt}" stroke-width="1.5"/>
    <path d="M${right} ${crank.y} L${crank.x} ${crank.y}" stroke="${INK.lacquer}" stroke-width="16"/>
    <path d="M${right} ${crank.y} L${crank.x} ${crank.y}" stroke="${INK.brass}" stroke-width="9"/>
    <rect x="${lever.x - 18}" y="${lever.y - 44}" width="36" height="88" rx="8" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
    <path d="M${lever.x + 18} ${lever.y} L${M.x} ${lever.y}" stroke="${INK.brass}" stroke-width="6"/>
    <rect x="1050" y="96" width="376" height="22" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
    <rect x="1070" y="104" width="336" height="6" fill="${INK.umber}"/>
    ${[1090, 1386].map((x) => `<circle cx="${x}" cy="107" r="5" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`).join('')}`);
}

/** The crank on the Magus's side: turned, it fills his slots again (the restock key carries it). */
export function crankArt(): string {
  const spokes = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return `M62 62 L${n1(62 + Math.cos(a) * 48)} ${n1(62 + Math.sin(a) * 48)}`;
  }).join(' ');
  return `<svg class="key-art crank-art" viewBox="0 0 124 124" aria-hidden="true"><g class="crank-wheel">
    <circle cx="62" cy="62" r="50" fill="none" stroke="${INK.lacquer}" stroke-width="12"/>
    <circle cx="62" cy="62" r="50" fill="none" stroke="${INK.brass}" stroke-width="6"/>
    <path d="${spokes}" stroke="${INK.brass}" stroke-width="4"/>
    <path d="M62 62 L106 18" stroke="${INK.lacquer}" stroke-width="12" stroke-linecap="round"/>
    <path d="M62 62 L106 18" stroke="${INK.brass}" stroke-width="6" stroke-linecap="round"/>
    <rect x="98" y="-18" width="17" height="42" rx="6" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>
    <circle cx="62" cy="62" r="12" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/></g></svg>`;
}

/** The lever at the Magus's other side: pulled, it sends you on to the next Measure (the key to go on carries it). */
export function leverArt(): string {
  return `<svg class="key-art lever-art" viewBox="0 0 120 230" aria-hidden="true"><g class="lever-arm">
    <path d="M100 210 L30 34" stroke="${INK.lacquer}" stroke-width="13" stroke-linecap="round"/>
    <path d="M100 210 L30 34" stroke="${INK.brass}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="28" cy="26" r="22" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="4"/>
    <path d="M17 16 q6 -6 14 -4" stroke="${INK.bone}" stroke-width="3" fill="none"/></g>
    <circle cx="100" cy="210" r="9" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/></svg>`;
}

/** The talking board's middle, and the ellipse its stations stand on. */
export const SEANCE = { board: { x: 50, y: 34, w: 980, h: 796 }, centre: { x: 540, y: 606 } };

function seanceStage(): string {
  const r = rand(83);
  const B = SEANCE.board;
  const C = SEANCE.centre;
  const at = (rx: number, ry: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: C.x + Math.cos(a) * rx, y: C.y + Math.sin(a) * ry };
  };
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch, i) => {
    const deg = 198 + (i * 144) / 25;
    const p = at(472, 408, deg);
    return `<text x="${n1(p.x)}" y="${n1(p.y)}" transform="rotate(${n1(deg + 90)} ${n1(p.x)} ${n1(p.y)})" text-anchor="middle" dominant-baseline="middle">${ch}</text>`;
  }).join('');
  const numbers = '1234567890'.split('').map((n, i) => `<text x="${340 + i * 50}" y="712" text-anchor="middle">${n}</text>`).join('');
  const sunRays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `M${n1(150 + Math.cos(a) * 40)} ${n1(140 + Math.sin(a) * 40)} L${n1(150 + Math.cos(a) * (i % 2 ? 52 : 60))} ${n1(140 + Math.sin(a) * (i % 2 ? 52 : 60))}`;
  }).join(' ');
  // The portrait he sits for, at the board's side: an oval, empty but for him (the stylesheet sets him in it).
  const P = { x: 1255, y: 125, rx: 86, ry: 107 };
  let beads = '';
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    beads += `<circle cx="${n1(P.x + Math.cos(a) * (P.rx + 1))}" cy="${n1(P.y + Math.sin(a) * (P.ry + 1))}" r="2.6" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1"/>`;
  }
  return stageSvg('seance', `<defs><clipPath id="st-board"><rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="44"/></clipPath><clipPath id="st-oval"><ellipse cx="${P.x}" cy="${P.y}" rx="${P.rx}" ry="${P.ry}"/></clipPath></defs>
    <rect x="${B.x + 8}" y="${B.y + 12}" width="${B.w}" height="${B.h}" rx="44" fill="${INK.lacquer}" opacity="0.5"/>
    <rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="44" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="6"/>
    <path d="${hatch(B.x, B.y, B.w, B.h, 12, 7, r, 0.5)}" stroke="${INK.bone}" stroke-width="1" opacity="0.35" clip-path="url(#st-board)"/>
    <rect x="${B.x + 18}" y="${B.y + 18}" width="${B.w - 36}" height="${B.h - 36}" rx="30" fill="none" stroke="${INK.umber}" stroke-width="3"/>
    <rect x="${B.x + 27}" y="${B.y + 27}" width="${B.w - 54}" height="${B.h - 54}" rx="24" fill="none" stroke="${INK.umber}" stroke-width="1.2"/>
    <circle cx="150" cy="140" r="36" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${sunRays}" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="M150 128 m-12 6 a4 4 0 1 0 0.1 0 M150 128 m12 6 a4 4 0 1 0 0.1 0 M138 150 q12 10 24 0" fill="none" stroke="${INK.lacquer}" stroke-width="2.5"/>
    <path d="M930 104 A40 40 0 1 0 930 176 A30 30 0 1 1 930 104 Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="3"/>
    <g font-family="IM Fell English SC, serif" fill="${INK.lacquer}">
      <text x="218" y="158" font-size="50">Yes</text>
      <text x="866" y="158" font-size="50" text-anchor="end">No</text>
    </g>
    <g font-family="IM Fell English SC, serif" font-size="27" fill="${INK.umber}" opacity="0.75">${letters}</g>
    <g font-family="Bodoni Moda, serif" font-weight="700" font-size="34" fill="${INK.umber}" opacity="0.85">${numbers}</g>
    <path d="M316 728 L814 728" stroke="${INK.umber}" stroke-width="2"/>
    <ellipse cx="${P.x + 6}" cy="${P.y + 9}" rx="${P.rx + 12}" ry="${P.ry + 12}" fill="${INK.lacquer}" opacity="0.5"/>
    <ellipse cx="${P.x}" cy="${P.y}" rx="${P.rx + 12}" ry="${P.ry + 12}" fill="${INK.lacquer}"/>
    <ellipse cx="${P.x}" cy="${P.y}" rx="${P.rx + 9}" ry="${P.ry + 9}" fill="${INK.brass}"/>
    <ellipse cx="${P.x}" cy="${P.y}" rx="${P.rx}" ry="${P.ry}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${hatch(P.x - P.rx, P.y - P.ry, P.rx * 2, P.ry * 2, 40, 9, r, 0.4)}" stroke="${INK.umber}" stroke-width="1" opacity="0.18" clip-path="url(#st-oval)"/>
    ${beads}
    <rect x="${P.x - 66}" y="${P.y + P.ry - 4}" width="132" height="24" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.5"/>
    <text x="${P.x}" y="${P.y + P.ry + 13}" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="13" letter-spacing="1" fill="${INK.lacquer}">The proprietor</text>
    ${tambourine({ x: P.x, y: P.y + P.ry + 20 })}`);
}

/** The planchette, its window over the ware picked out: drawn about its window's middle. */
export function planchetteArt(): string {
  return `<svg viewBox="-100 -84 200 250" aria-hidden="true">
    <path fill-rule="evenodd" d="M0 -82 C70 -40 98 30 92 80 C86 140 -86 140 -92 80 C-98 30 -70 -40 0 -82 Z M48 0 A48 48 0 1 0 -48 0 A48 48 0 1 0 48 0 Z" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="4"/>
    <circle cx="0" cy="0" r="48" fill="none" stroke="${INK.brass}" stroke-width="7"/>
    <circle cx="0" cy="0" r="52" fill="none" stroke="${INK.lacquer}" stroke-width="2"/>
    <circle cx="-60" cy="112" r="7" fill="${INK.lacquer}"/><circle cx="60" cy="112" r="7" fill="${INK.lacquer}"/><circle cx="0" cy="-60" r="6" fill="${INK.lacquer}"/>
  </svg>`;
}

function grimoireStage(): string {
  const r = rand(97);
  const L = { x: 64, y: 40, w: 652, h: 778 };
  const R = { x: 724, y: 40, w: 652, h: 778 };
  const edges = (x0: number, dir: number) => Array.from({ length: 6 }, (_, i) => `<path d="M${x0 + dir * (i * 3 + 3)} ${48 + i * 2} L${x0 + dir * (i * 3 + 3)} ${812 - i * 2}" stroke="${INK.umber}" stroke-width="1" opacity="0.5"/>`).join('');
  let vine = '';
  for (const sx of [-1, 1]) {
    const x = 891 + sx * 125;
    const y = 185 + 125;
    vine += `M${x} ${y} q${sx * 20} -4 ${sx * 26} -16 q${sx * 3} -12 ${sx * -8} -14 q${sx * -8} -1 ${sx * -8} 7 M${x} ${y} q${sx * 4} -20 ${sx * -4} -40 q${sx * -6} -12 ${sx * 4} -22 `;
  }
  return stageSvg('grimoire', `
    <rect x="34" y="20" width="1372" height="822" rx="16" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="5"/>
    <path d="${hatch(34, 20, 1372, 822, 62, 14, r, 0.8)}" stroke="${INK.lacquer}" stroke-width="1" opacity="0.18"/>
    <rect x="44" y="30" width="1352" height="802" rx="10" fill="none" stroke="${INK.gilt}" stroke-width="1.5" stroke-dasharray="2 5"/>
    <path d="M${L.x} ${L.y + 10} Q${L.x + L.w / 2} ${L.y - 8} ${L.x + L.w} ${L.y + 4} L${L.x + L.w} ${L.y + L.h + 6} Q${L.x + L.w / 2} ${L.y + L.h - 6} ${L.x} ${L.y + L.h} Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="M${R.x} ${R.y + 4} Q${R.x + R.w / 2} ${R.y - 8} ${R.x + R.w} ${R.y + 10} L${R.x + R.w} ${R.y + R.h} Q${R.x + R.w / 2} ${R.y + R.h - 6} ${R.x} ${R.y + L.h + 6} Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="3"/>
    ${edges(L.x, 1)}${edges(R.x + R.w, -1)}
    <path d="M720 44 L720 824" stroke="${INK.lacquer}" stroke-width="5"/>
    <path d="M708 50 L708 818 M732 50 L732 818" stroke="${INK.vellum}" stroke-width="10" opacity="0.6"/>
    <path d="M690 54 L690 816 M750 54 L750 816" stroke="${INK.vellum}" stroke-width="6" opacity="0.35"/>
    <text x="392" y="98" text-anchor="middle" font-family="IM Fell English SC, serif" font-size="29" fill="${INK.oxblood}">Of Curiosities, and what they cost</text>
    <path d="M118 118 L662 118 M118 124 L662 124" stroke="${INK.oxblood}" stroke-width="1.5"/>
    <rect x="784" y="78" width="214" height="214" fill="${INK.lapis}" stroke="${INK.gilt}" stroke-width="6"/>
    <rect x="772" y="66" width="238" height="238" fill="none" stroke="${INK.oxblood}" stroke-width="2"/>
    ${[[772, 66], [1010, 66], [772, 304], [1010, 304]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`).join('')}
    <path d="${vine}" fill="none" stroke="${INK.verdigris}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M690 840 L690 896 L672 884 L654 896 L654 840 Z" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="M748 840 L748 892 L730 880 L712 892 L712 840 Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>
    ${drollery()}`);
}

/* ───────────── the rooms' oddities ───────────── */

/*
 * Each room keeps one thing it does not explain, drawn into its picture where the stand leaves the
 * picture empty (a long card may stand in front of it, as cards do). In the orrery someone has been
 * joining up the sky by its numbers and left the pencil where they stopped; finished, the figure is his
 * hat. Over the Magus's shoulder a slack rope is strung across the tent, and a pair of buttoned boots
 * stands on it. In the séance a tambourine hangs in the air on a thread anyone can see, and the thread
 * runs up behind the card to the proprietor's own portrait. In the book's margin a hare is rolling a coin
 * off the bottom of the price list, toward the gutter.
 */

/** A hat, by numbers: the crown and the brim's far side joined in pencil; the rest of the brim and the feather still to do. */
function skyByNumbers(): string {
  const r = rand(29);
  const o = { x: 1062, y: 630 };
  // Each star, with the way its number stands off it (degrees, 0 to the right, 90 below).
  const dots: [number, number, number][] = [
    [76, 120, 180], [84, 14, -135], [140, 32, -90], [198, 18, -60], [204, 120, -150], [272, 128, 45],
    [206, 154, 90], [70, 154, 90], [6, 132, 180], [64, 100, 160], [14, -10, -135], [60, 62, 180],
  ];
  const P = dots.map(([x, y, a]) => ({ x: o.x + x, y: o.y + y, a: (a * Math.PI) / 180 }));
  const joined = 6;
  let line = '';
  for (let i = 1; i < joined; i++) line += roughLine(P[i - 1].x, P[i - 1].y, P[i].x, P[i].y, r, 0.8);
  const stars = P.map((p) => `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="3.1" fill="${INK.gilt}"/>`).join('');
  const numbers = P.map((p, i) => `<text x="${n1(p.x + Math.cos(p.a) * 13)}" y="${n1(p.y + Math.sin(p.a) * 13 + 4.5)}">${i + 1}</text>`).join('');
  // The pencil, left lying against the sky where it stopped: its point on the sixth star.
  const tip = P[joined - 1];
  const pencil = `<g transform="translate(${n1(tip.x + 2)} ${n1(tip.y - 3)}) rotate(-58)">
      <path d="M19 -4.6 L96 -4.6 L96 4.6 L19 4.6 Z" fill="${INK.oxblood}"/>
      <path d="M21 -1.2 L95 -1.2" stroke="${INK.lacquer}" stroke-width="1" opacity="0.45"/>
      <path d="M21 -3.2 L95 -3.2" stroke="${INK.bone}" stroke-width="1" opacity="0.35"/>
      <path d="M30 2.4 L52 2.4" stroke="${INK.gilt}" stroke-width="1.1" opacity="0.8"/>
      <path d="M2.5 -0.7 L19 -4.6 L19 4.6 L2.5 0.7 Z" fill="${INK.bone}"/>
      <path d="M19 -4.6 q-2 1.5 0 3 q-2 1.5 0 3 q-2 1.6 0 3.2" fill="none" stroke="${INK.vellum}" stroke-width="1"/>
      <path d="M0 0 L6.5 -1.6 L6.5 1.6 Z" fill="${INK.lacquer}"/>
      <path d="M96 -4.6 L106 -4.6 L106 4.6 L96 4.6 Z" fill="${INK.brass}"/>
      <path d="M99 -4.6 L99 4.6 M103 -4.6 L103 4.6" stroke="${INK.lacquer}" stroke-width="0.9" opacity="0.6"/>
      <path d="M106 -4.6 L111 -4.6 Q114 -4.6 114 0 Q114 4.6 111 4.6 L106 4.6 Z" fill="${INK.vellum}"/>
      <path d="M0 0 L19 -4.6 L106 -4.6 L111 -4.6 Q114 -4.6 114 0 Q114 4.6 111 4.6 L19 4.6 Z" fill="none" stroke="${INK.lacquer}" stroke-width="1.3" stroke-linejoin="round"/>
    </g>`;
  return `<g class="stage-odd">
    <path d="${line}" fill="none" stroke="${INK.bone}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>
    ${stars}
    <g font-family="Bodoni Moda, serif" font-size="13" text-anchor="middle" fill="${INK.bone}" opacity="0.9">${numbers}</g>
    ${pencil}</g>`;
}

/** A length of rope from one point to another, with its lay ticked across it. */
function rope(x0: number, y0: number, x1: number, y1: number): string {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  let lay = '';
  for (let s = 4; s < len - 2; s += 6.5) {
    const x = x0 + ux * s;
    const y = y0 + uy * s;
    lay += `M${n1(x - ux * 2 - uy * 2.2)} ${n1(y - uy * 2 + ux * 2.2)}L${n1(x + ux * 2 + uy * 2.2)} ${n1(y + uy * 2 - ux * 2.2)}`;
  }
  const d = `M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}`;
  return `<path d="${d}" stroke="${INK.lacquer}" stroke-width="6.5" stroke-linecap="round"/><path d="${d}" stroke="${INK.vellum}" stroke-width="3.6"/><path d="${lay}" stroke="${INK.umber}" stroke-width="1.1"/>`;
}

/** A performer's buttoned boot in white kid, side on and facing right, its heel at the origin and its sole on y 0. */
function boot(): string {
  const upper = 'M0 -5 C-1.5 -16 -2 -30 0 -43 L14 -43 C14 -34 15 -27 17.5 -21 C23 -15.5 30 -12.5 35 -10.5 C39.5 -9 41 -5 38.5 -2.2 L9 -2.2 L9 -5 Z';
  const buttons = [0, 1, 2, 3, 4].map((i) => `<circle cx="${n1(11.6 + i * 0.9)}" cy="${n1(-38.5 + i * 4.3)}" r="1.3" fill="${INK.lacquer}"/>`).join('');
  return `<path d="M0 0 L9 0 L9 -5.5 L0 -5.5 Z" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1.2"/>
    <path d="M9 -0.6 L35 -0.6 Q40 -0.6 40 -3.4 L38.5 -2.4 L9 -2.4 Z" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="${upper}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M2.2 -40 C0.8 -30 1 -17 2.6 -7.5" fill="none" stroke="${INK.vellum}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M19 -18 C24 -13.6 29.5 -11.4 34 -9.2 C36.5 -8 37.5 -5.6 36.5 -3.6" fill="none" stroke="${INK.vellum}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M24 -14.5 C26 -12 26.5 -8 26 -3.5" fill="none" stroke="${INK.umber}" stroke-width="0.9" opacity="0.7"/>
    <path d="M0.4 -43 Q7 -40.5 13.8 -43 Q7 -45.4 0.4 -43 Z" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="M0.5 -43 q-4 -1 -4 -6 q0.5 -2.5 3 -1.6" fill="none" stroke="${INK.lacquer}" stroke-width="1.6"/>
    ${buttons}`;
}

/** The slack rope across the tent's corner, its far end off past the picture, and the boots standing on it. */
function tightrope(): string {
  const left = { x: 930, y: 420 };
  const at = { x: 1186, y: 464 };
  const right = { x: 1800, y: 412 };
  const tilt = (a: { x: number; y: number }, b: { x: number; y: number }) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const back = tilt(left, at);
  const front = tilt(at, right);
  const on = (x: number, a: { x: number; y: number }, b: { x: number; y: number }) => a.y + ((x - a.x) * (b.y - a.y)) / (b.x - a.x);
  const heel1 = 1148;
  const heel2 = 1184;
  return `<g class="stage-odd">
    ${rope(left.x, left.y, at.x, at.y)}${rope(at.x, at.y, right.x, right.y)}
    <g transform="translate(${heel1} ${n1(on(heel1, left, at) - 2.4)}) rotate(${n1(back)})">${boot()}</g>
    <g transform="translate(${heel2} ${n1(on(heel2, at, right) - 2.4)}) rotate(${n1(front)})">${boot()}</g></g>`;
}

/** Monotone-chain hull of a cloud of points, for an outline of a thing seen at a slant. */
function hull(points: { x: number; y: number }[]): { x: number; y: number }[] {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: { x: number; y: number }[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: { x: number; y: number }[] = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const pathOf = (pts: { x: number; y: number }[]) => `M${pts.map((p) => `${n1(p.x)} ${n1(p.y)}`).join('L')}Z`;

/** The tambourine in the air, jingling, and the thread it hangs by, up to the bottom of his portrait. */
function tambourine(from: { x: number; y: number }): string {
  const c = { x: from.x, y: 656 };
  const rx = 44;
  const ry = 27;
  const turn = (-18 * Math.PI) / 180;
  const D = { x: 3.5, y: 11 };
  const at = (t: number, dx = 0, dy = 0) => {
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    return { x: c.x + x * Math.cos(turn) - y * Math.sin(turn) + dx, y: c.y + x * Math.sin(turn) + y * Math.cos(turn) + dy };
  };
  const rim = Array.from({ length: 72 }, (_, i) => at((i / 72) * Math.PI * 2));
  const shell = hull([...rim, ...rim.map((p) => ({ x: p.x + D.x, y: p.y + D.y }))]);
  const shadow = shell.map((p) => ({ x: p.x + 15, y: p.y + 17 }));
  // Where the shell shows below the head, five pairs of jingles in their slots.
  const jingles = [0.12, 0.3, 0.48, 0.66, 0.84].map((k) => {
    const t = (k + 0.04) * Math.PI;
    const p = at(t, D.x * 0.55, D.y * 0.55);
    const q = at(t + 0.01);
    const p0 = at(t);
    const ang = (Math.atan2(q.y - p0.y, q.x - p0.x) * 180) / Math.PI;
    return `<g transform="translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(ang)})"><rect x="-6.5" y="-3.4" width="13" height="6.8" rx="1.5" fill="${INK.lacquer}"/><ellipse cx="0" cy="0" rx="5.4" ry="3.6" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.9"/><ellipse cx="-1.2" cy="-1" rx="2" ry="1" fill="${INK.gilt}"/></g>`;
  }).join('');
  const top = rim.reduce((a, b) => (b.y < a.y ? b : a));
  const low = shell.reduce((a, b) => (b.y > a.y ? b : a));
  const ribbon = (dx: number, tone: string, sway: number) => `<path d="M${n1(low.x + dx - 3)} ${n1(low.y - 3)} c${sway} 14 ${-sway} 28 ${sway * 0.7} 46 l2 6 l3 -5 l3 3 c${-sway * 0.9} -16 ${sway} -32 ${-sway * 0.3} -48 Z" fill="${tone}" stroke="${INK.lacquer}" stroke-width="1.1"/>`;
  const shake = [-1, 1].map((s) => {
    const x = c.x + s * 60;
    return `<path d="M${x} ${c.y - 14} q${s * 6} 8 0 16 M${x + s * 8} ${c.y - 20} q${s * 8} 12 0 26" fill="none" stroke="${INK.bone}" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>`;
  }).join('');
  return `<g class="stage-odd">
    <path d="M${n1(from.x)} ${n1(from.y)} L${n1(top.x)} ${n1(top.y)}" stroke="${INK.bone}" stroke-width="1.2" opacity="0.85"/>
    <path d="${pathOf(shadow)}" fill="${INK.lacquer}" opacity="0.35"/>
    ${ribbon(-6, INK.oxblood, 5)}${ribbon(6, INK.lapis, -4)}
    <path d="${pathOf(shell)}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="${pathOf(rim.map((p) => ({ x: p.x + D.x * 0.55, y: p.y + D.y * 0.55 })))}" fill="none" stroke="${INK.gilt}" stroke-width="1.1" opacity="0.75"/>
    ${jingles}
    <path d="${pathOf(rim)}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2"/>
    <ellipse cx="${n1(c.x + 2)}" cy="${n1(c.y + 1)}" rx="20" ry="11" transform="rotate(-18 ${n1(c.x + 2)} ${n1(c.y + 1)})" fill="${INK.umber}" opacity="0.16"/>
    <path d="${pathOf(rim.map((p) => ({ x: c.x + (p.x - c.x) * 0.86, y: c.y + (p.y - c.y) * 0.86 })))}" fill="none" stroke="${INK.umber}" stroke-width="1" opacity="0.4"/>
    <circle cx="${n1(top.x)}" cy="${n1(top.y)}" r="1.8" fill="${INK.bone}"/>
    ${shake}</g>`;
}

/** A drollery at the foot of the price list: a hare on the margin's vine, rolling a coin off like a hoop. */
function drollery(): string {
  const r = rand(41);
  const y = 786;
  const x0 = 132;
  const x1 = 652;
  // The vine: a stem in gentle waves, leaves and gilt bezants along it, a curl at each end.
  let stem = `M${x0} ${y}`;
  let leaves = '';
  for (let x = x0, i = 0; x < x1; x += 40, i++) {
    const s = i % 2 ? 1 : -1;
    stem += ` C${x + 13} ${n1(y + s * 4)} ${x + 27} ${n1(y + s * 4)} ${x + 40} ${y}`;
    if (x + 40 < x1 && (x < 300 || x > 480)) {
      const lx = x + 20;
      const ly = y + s * 3;
      const tone = [INK.verdigris, INK.oxblood, INK.lapis][i % 3];
      leaves += `<path d="M${lx} ${n1(ly)} q${-6 + jit(r)} ${-s * 9} ${2} ${-s * 15} q${7} ${s * 6} ${-2} ${s * 15} Z" fill="${tone}" stroke="${INK.lacquer}" stroke-width="0.9"/>`;
      leaves += `<circle cx="${lx + 12}" cy="${n1(ly - s * 9)}" r="2.3" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.8"/>`;
    }
  }
  const curl = (x: number, s: number) => `M${x} ${y} c${s * -8} 0 ${s * -14} -6 ${s * -12} -12 c${s * 2} -5 ${s * 9} -5 ${s * 9} 1 c0 4 ${s * -5} 5 ${s * -6} 2`;
  // The hare, upright and running, the coin bowling on ahead of its stick.
  const h = { x: 360, y: y - 1 };
  const coin = { x: h.x + 74, y: y - 24 };
  const spin = 24;
  const sq = (k: number) => `M${-k} ${-k}H${k}V${k}H${-k}Z`;
  const coinArt = `<g transform="translate(${coin.x} ${coin.y}) rotate(${spin})">
      <circle r="23" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1.8"/>
      <circle r="19.5" fill="none" stroke="${INK.brass}" stroke-width="1.2"/>
      <path d="${sq(11)}${sq(7.3)}${sq(3.6)}M0 -11V-3.6M0 3.6V11M-11 0H-3.6M3.6 0H11" fill="none" stroke="${INK.brass}" stroke-width="1.3"/>
      <path d="M-14 -11 q6 -6 14 -7" fill="none" stroke="${INK.bone}" stroke-width="1.6" opacity="0.7"/></g>`;
  const hare = `<g transform="translate(${h.x} ${h.y})">
      <path d="M-2 -30 C-10 -24 -15 -16 -17 -9 C-23 -6 -33 -3 -40 -2 C-41 0 -34 0.5 -16 -0.5 C-9 -6 -3 -14 6 -22 Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M20 -86 C14 -98 5 -112 1 -123 C6 -124.5 13 -114 25 -90 Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.5"/>
      <path d="M16 -95 C11 -104 6 -113 3.5 -119" fill="none" stroke="${INK.oxblood}" stroke-width="2" opacity="0.55"/>
      <circle cx="-10" cy="-37" r="6.5" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.4"/>
      <path d="M4 -26 C-8 -26 -14 -36 -12 -48 C-10 -60 0 -69 12 -72 C14 -80 17 -88 26 -90 C32 -91 36 -86 39 -81 C41.5 -79 40.5 -75.5 37 -75 C33 -72 28 -71 24 -70 C26 -62 24 -46 18 -34 C14 -28 10 -26 4 -26 Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M22 -66 C22 -56 20 -45 15 -35 C12 -31 8 -29 4 -29" fill="none" stroke="${INK.bone}" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
      <path d="M-9 -44 C-8 -54 -2 -62 8 -66 M-6 -38 C-5 -46 -1 -52 4 -56" fill="none" stroke="${INK.umber}" stroke-width="1" opacity="0.6"/>
      <path d="M24 -88 C22 -102 17 -118 13 -128 C19.5 -128.5 25 -112 30 -90 Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.5"/>
      <path d="M24 -96 C22 -106 19 -116 16 -123" fill="none" stroke="${INK.oxblood}" stroke-width="2.2" opacity="0.55"/>
      <circle cx="29" cy="-82" r="2.3" fill="${INK.lacquer}"/><circle cx="29.7" cy="-82.7" r="0.7" fill="${INK.bone}"/>
      <path d="M37.5 -78 l2.5 -0.5 M36 -75.5 q-2 2 -5 1.5" fill="none" stroke="${INK.lacquer}" stroke-width="1.1"/>
      <path d="M39 -77 l9 -3 M39 -76 l9 1" fill="none" stroke="${INK.lacquer}" stroke-width="0.6" opacity="0.7"/>
      <path d="M33 -60 L${coin.x - h.x - 17} ${coin.y - h.y - 14}" stroke="${INK.umber}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M17 -64 C25 -62 33 -59 39 -55 C41.5 -51 38 -49 35.5 -50.5 C29 -53 22 -55 15 -57 Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M2 -38 C14 -39 20 -29 17 -19 C15 -13 13 -9 13 -5.5 C19 -4.5 30 -3.5 37 -1.5 C38.5 0.5 34 1 11 1 C7 -2 7 -8 8.5 -14 C2 -18 -4 -26 2 -38 Z" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M6 -33 C11 -30 13 -25 12.5 -20" fill="none" stroke="${INK.umber}" stroke-width="1" opacity="0.6"/></g>`;
  return `<g class="stage-odd">
    <path d="${stem}${curl(x0, -1)}${curl(x1, 1)}" fill="none" stroke="${INK.verdigris}" stroke-width="2.2" stroke-linecap="round"/>
    ${leaves}${hare}${coinArt}</g>`;
}

/** The picture a room is set out on, on a wide window (nothing for the laboratory, which is drawn about him). */
export function stageBack(theme: WorkshopTheme): string {
  switch (theme) {
    case 'orrery': return orreryStage();
    case 'automaton': return automatonStage();
    case 'seance': return seanceStage();
    case 'grimoire': return grimoireStage();
    default: return '';
  }
}
