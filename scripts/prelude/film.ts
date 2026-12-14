/**
 * The prelude: a short film of the Shopkeeper, drawn from the game's own art and played frame by
 * frame. window.render(t) puts every element where it belongs at time t, so a capture is exact.
 * score.py keeps the same beats. See README.md beside this file.
 */
import { INK } from '../../src/art/palette';
import { denScene, trader } from '../../src/art/den';
import { LAB } from '../../src/art/lab';
import { stoneSvg } from '../../src/art/stones';
import { relicMedallion } from '../../src/art/sigils';
import * as relicDrawings from '../../src/art/relics';
import { layInRelicBook } from '../../src/art/relics/shelf';
import { wordmark } from '../../src/art/lettering';
import { texture } from '../../src/art/textures';
import { hatch, rand, roughCircle, roughLine, roughPoly } from '../../src/art/rough';

const W = 1600;
const H = 900;
const DURATION = 11.2;
const BAR = 54;

// ───────── timing helpers ─────────
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
const outCubic = (x: number) => 1 - (1 - x) ** 3;
const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const inOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const outBack = (x: number, k = 1.70158) => 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2;
const stepT = (t: number, hz: number) => Math.floor(t * hz) / hz;
const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (seed: number, t: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return lerp(h1(seed * 57.3 + i), h1(seed * 57.3 + i + 1), u) * 2 - 1;
};
/** A stepped flicker in [-1, 1], changing hz times a second. */
const flick = (seed: number, t: number, hz: number) => h1(seed * 1013 + Math.floor(t * hz)) * 2 - 1;
/** A damped wobble that starts at t0. */
const wobble = (t: number, t0: number, freq = 22, damp = 6) => (t < t0 ? 0 : Math.exp(-(t - t0) * damp) * Math.sin((t - t0) * freq));

// ───────── the beats ─────────
const IGNITE = [0.55, 1.05];
const REVEAL = 4.12;
const ERUPT = 6.78;
const LETTER0 = 7.95;
const LETTER_GAP = 0.075;
const LAST_LETTER = LETTER0 + 7 * LETTER_GAP;
const FLARES = [
  { t: REVEAL, a: 0.6, d: 0.7 },
  { t: ERUPT, a: 0.45, d: 0.6 },
  { t: LAST_LETTER, a: 0.35, d: 0.6 },
];
const SHAKES = [
  { t: IGNITE[0], a: 5, d: 0.3 },
  { t: IGNITE[1], a: 5, d: 0.3 },
  { t: REVEAL, a: 16, d: 0.5 },
  { t: ERUPT, a: 9, d: 0.45 },
  ...Array.from({ length: 7 }, (_, i) => ({ t: LETTER0 + i * LETTER_GAP + 0.1, a: 2.5, d: 0.15 })),
  { t: LAST_LETTER + 0.1, a: 11, d: 0.45 },
];
const flare = (t: number) => FLARES.reduce((s, f) => s + (t >= f.t ? f.a * (1 - seg(t, f.t, f.t + f.d)) ** 2 : 0), 0);

// ───────── the stage ─────────
/** Where the den's two lamp flames stand, in the scene's units. */
const TORCHES = LAB.lamps;
/** The Shopkeeper's art is 320 × 380 from y = −20; here it is scaled and centred above the counter. */
const KS = 1.35;
const KX = 800 - 160 * KS;
const KY = 127;
const COUNTER = 600;
/** His lacquer panel on the counter's front, which takes the title. */
const PLATE = { x: 800, y: 744, w: 840, h: 156 };

const inner = (svg: string) => svg.replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

function counter(): string {
  const r = rand(77);
  const top = roughPoly([{ x: -260, y: COUNTER - 8 }, { x: W + 260, y: COUNTER - 12 }, { x: W + 260, y: COUNTER + 18 }, { x: -260, y: COUNTER + 22 }], r, 1.5);
  const front = roughPoly([{ x: -260, y: COUNTER + 18 }, { x: W + 260, y: COUNTER + 14 }, { x: W + 260, y: H + 200 }, { x: -260, y: H + 200 }], r, 1.5);
  const panels = [-120, 1360].map((x) => `<path d="${roughPoly([{ x: x + 14, y: COUNTER + 52 }, { x: x + 306, y: COUNTER + 50 }, { x: x + 304, y: H + 60 }, { x: x + 16, y: H + 60 }], r, 1.2)}" fill="none" stroke="${INK.lacquer}" stroke-width="3" opacity="0.7"/><path d="${roughLine(x + 18, COUNTER + 56, x + 300, COUNTER + 54, r, 0.6)}" stroke="${INK.gilt}" stroke-width="1.4" opacity="0.3"/>`).join('');
  const rivets = [-40, 400, 800, 1200, 1640].map((x) => `<path d="${roughCircle(x, COUNTER + 36, 6, r, 0.4, 10)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.6"/>`).join('');
  const P = PLATE;
  const plate = roughPoly([{ x: P.x - P.w / 2, y: P.y - P.h / 2 }, { x: P.x + P.w / 2, y: P.y - P.h / 2 }, { x: P.x + P.w / 2, y: P.y + P.h / 2 }, { x: P.x - P.w / 2, y: P.y + P.h / 2 }], r, 1.2);
  const frame = roughPoly([{ x: P.x - P.w / 2 - 16, y: P.y - P.h / 2 - 16 }, { x: P.x + P.w / 2 + 16, y: P.y - P.h / 2 - 16 }, { x: P.x + P.w / 2 + 16, y: P.y + P.h / 2 + 16 }, { x: P.x - P.w / 2 - 16, y: P.y + P.h / 2 + 16 }], r, 1.2);
  const rule = roughPoly([{ x: P.x - P.w / 2 + 12, y: P.y - P.h / 2 + 12 }, { x: P.x + P.w / 2 - 12, y: P.y - P.h / 2 + 12 }, { x: P.x + P.w / 2 - 12, y: P.y + P.h / 2 - 12 }, { x: P.x - P.w / 2 + 12, y: P.y + P.h / 2 - 12 }], r, 0.8);
  return `
    <clipPath id="counterFront" clipPathUnits="userSpaceOnUse"><path d="${front}"/></clipPath>
    <path d="${front}" fill="url(#walnut)" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${front}" fill="${INK.lacquer}" opacity="0.38"/>
    <g clip-path="url(#counterFront)"><path d="${hatch(-260, COUNTER + 18, W + 520, 40, 28, 6, r, 0.6)}" stroke="${INK.lacquer}" stroke-width="1.2" opacity="0.6" fill="none"/></g>
    ${panels}${rivets}
    <path d="${frame}" fill="url(#walnut)" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${frame}" fill="${INK.umber}" opacity="0.35"/>
    <path d="${plate}" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${rule}" fill="none" stroke="${INK.gilt}" stroke-width="1.6" opacity="0.7"/>
    ${[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([kx, ky]) => `<path d="${roughCircle(P.x + kx * (P.w / 2 + 8), P.y + ky * (P.h / 2 + 8), 5, r, 0.3, 8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.4"/>`).join('')}
    <path d="${top}" fill="url(#walnut)" stroke="${INK.lacquer}" stroke-width="3"/>
    <path d="${roughLine(-260, COUNTER - 6, W + 260, COUNTER - 10, r, 0.8)}" stroke="${INK.gilt}" stroke-width="2.2" opacity="0.55"/>
    <path d="${roughLine(-260, COUNTER + 19, W + 260, COUNTER + 15, r, 0.8)}" stroke="${INK.brass}" stroke-width="3" opacity="0.9"/>`;
}

function rays(): string {
  let out = '';
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = (Math.PI / n) * 0.42;
    const L = 1300;
    const p = (ang: number) => `${(Math.cos(ang) * L).toFixed(1)} ${(Math.sin(ang) * L).toFixed(1)}`;
    out += `<path d="M0 0 L${p(a - w)} L${p(a + w)} Z" fill="${i % 2 ? INK.brass : INK.gilt}" opacity="${i % 2 ? 0.55 : 1}"/>`;
  }
  return out;
}

/** A four-point glint, the way an engraver marks light caught on metal. */
const star = (s: number) => {
  const k = s * 0.16;
  return `M0 ${-s} L${k} ${-k} L${s} 0 L${k} ${k} L0 ${s} L${-k} ${k} L${-s} 0 L${-k} ${-k} Z`;
};

type Ware = { svg: string; x: number; y: number; size: number; delay: number; dir: number };
// The game fetches the relics' drawings after it opens; the film lays them in before its wares are drawn.
layInRelicBook(relicDrawings);
const WARES: Ware[] = [
  { svg: stoneSvg({ color: 'prismatic', type: 'ordinary', intrinsic: 'crown', rarity: 'legendary', id: 'film-prism' }), x: 800, y: 548, size: 136, delay: 0.0, dir: 1 },
  { svg: stoneSvg({ color: 'red', type: 'ordinary', intrinsic: 'ruby', id: 'film-red' }), x: 600, y: 512, size: 96, delay: 0.05, dir: -1 },
  { svg: stoneSvg({ color: 'blue', type: 'ordinary', intrinsic: 'mirror', id: 'film-blue' }), x: 1000, y: 512, size: 96, delay: 0.05, dir: 1 },
  { svg: stoneSvg({ color: 'green', type: 'ordinary', intrinsic: 'ember', id: 'film-green' }), x: 395, y: 462, size: 90, delay: 0.1, dir: -1 },
  // The relics are drawn as objects, which fill less of their square than a medallion did, so they hang larger.
  { svg: relicMedallion('the-ninth-bell'), x: 1215, y: 440, size: 128, delay: 0.1, dir: 1 },
  { svg: relicMedallion('hourglass'), x: 220, y: 268, size: 118, delay: 0.16, dir: -1 },
  { svg: relicMedallion('twin-crown'), x: 1380, y: 280, size: 118, delay: 0.16, dir: 1 },
];

const SLIP = { x: 1290, y: 160, w: 480, h: 132, rot: -3.5 };
const SLIP_FONT = 40;
const LINES = ['Come closer.', 'I’ve something to show you.'];

function slip(): string {
  const r = rand(31);
  const { w, h } = SLIP;
  const pts: { x: number; y: number }[] = [{ x: -w / 2, y: -h / 2 }, { x: w / 2 - 8, y: -h / 2 + 3 }];
  for (let i = 0; i <= 6; i++) pts.push({ x: w / 2 + (i % 2 ? -9 : 2), y: -h / 2 + 8 + (i * (h - 10)) / 6 });
  for (let i = 0; i <= 9; i++) pts.push({ x: w / 2 - 14 - (i * (w - 14)) / 9, y: h / 2 + (i % 2 ? -7 : 3) });
  pts.push({ x: -w / 2 + 3, y: h / 2 - 6 });
  const paper = roughPoly(pts, r, 1.2);
  return `
    <path d="${paper}" fill="${INK.lacquer}" opacity="0.7" transform="translate(9 11)"/>
    <path d="${paper}" fill="url(#bone)" stroke="${INK.lacquer}" stroke-width="2.4"/>
    <path d="${hatch(w / 2 - 60, -h / 2, 60, h, 60, 5, r, 0.4)}" stroke="${INK.vellum}" stroke-width="1" opacity="0.6" fill="none"/>
    <g font-family="Caveat" font-size="${SLIP_FONT}" fill="${INK.lacquer}">
      <clipPath id="ink0"><rect id="ink0r" x="${-w / 2}" y="${-h / 2}" width="0" height="${h / 2 + 4}"/></clipPath>
      <clipPath id="ink1"><rect id="ink1r" x="${-w / 2}" y="2" width="0" height="${h / 2}"/></clipPath>
      <text x="${-w / 2 + 34}" y="-8" clip-path="url(#ink0)">${LINES[0]}</text>
      <text x="${-w / 2 + 34}" y="38" clip-path="url(#ink1)">${LINES[1]}</text>
    </g>
    <g transform="translate(${-w / 2 + 16} ${-h / 2 + 14})">
      <path d="${roughCircle(0, 0, 9, r, 0.5, 10)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="2"/>
      <path d="${roughCircle(-2, -2, 3, r, 0.3, 8)}" fill="${INK.gilt}"/>
    </g>`;
}

function measure(text: string, size: number): number {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.innerHTML = `<text font-family="Caveat" font-size="${size}">${text}</text>`;
  document.body.appendChild(svg);
  const n = (svg.firstChild as SVGTextElement).getComputedTextLength();
  svg.remove();
  return n;
}

function build(): void {
  SLIP.w = Math.ceil(Math.max(...LINES.map((l) => measure(l, SLIP_FONT))) + 34 + 40);
  SLIP.x = W - 60 - SLIP.w / 2;
  const den = denScene(5).split('<div class="den-lights"')[0];
  const keeper = inner(trader(8));
  const wm = wordmark('NINEFOLD', 9, 'film-wordmark');
  const wmView = /viewBox="([^"]+)"/.exec(wm)![1].split(' ').map(Number);
  const wmInner = inner(wm);
  const titleW = 700;
  const titleS = titleW / wmView[2];
  const titleH = wmView[3] * titleS;

  const masks = [1, 2, 3].map((k) => `<mask id="band${k}" maskUnits="userSpaceOnUse" x="-600" y="-600" width="${W + 1200}" height="${H + 1200}">
      <rect x="-600" y="-600" width="${W + 1200}" height="${H + 1200}" fill="#fff"/><path id="band${k}p" fill="#000"/></mask>`).join('');

  document.body.innerHTML = `<svg id="stage" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="walnut" patternUnits="userSpaceOnUse" width="512" height="512"><image href="${texture('walnut')}" width="512" height="512" preserveAspectRatio="none"/></pattern>
    <pattern id="bone" patternUnits="userSpaceOnUse" width="512" height="512"><image href="${texture('bone')}" width="512" height="512" preserveAspectRatio="none"/></pattern>
    <filter id="sil" x="-20%" y="-20%" width="140%" height="140%"><feFlood flood-color="${INK.lacquer}"/><feComposite in2="SourceAlpha" operator="in"/></filter>
    <filter id="rim" x="-20%" y="-20%" width="140%" height="140%">
      <feOffset in="SourceAlpha" dx="-4.5" dy="-2" result="a"/><feOffset in="SourceAlpha" dx="4.5" dy="-2" result="b"/>
      <feMerge result="m"><feMergeNode in="a"/><feMergeNode in="b"/></feMerge>
      <feComposite in="m" in2="SourceAlpha" operator="out" result="edge"/>
      <feFlood flood-color="${INK.gilt}"/><feComposite in2="edge" operator="in"/>
    </filter>
    <clipPath id="aboveCounter" clipPathUnits="userSpaceOnUse"><rect x="-600" y="-600" width="${W + 1200}" height="${COUNTER - 6 + 600}"/></clipPath>
    ${masks}
  </defs>
  <rect x="-600" y="-600" width="${W + 1200}" height="${H + 1200}" fill="${INK.lacquer}"/>
  <g id="cam">
    <g id="room">${inner(den)}</g>
    <g id="raysWrap" opacity="0"><g id="rays">${rays()}</g></g>
    <g id="rig">
      <use id="rimUse" href="#keeperArt" filter="url(#rim)" opacity="0"/>
      <g id="keeperArt">${keeper}</g>
      <use id="silUse" href="#keeperArt" filter="url(#sil)" opacity="1"/>
    </g>
    <g id="counter">${counter()}</g>
    <g id="wares">${WARES.map((w, i) => `<g class="ware" id="ware${i}" opacity="0">
      <g transform="translate(7 10)" opacity="0.6"><use href="#wareArt${i}" filter="url(#sil)"/></g>
      <g id="wareArt${i}">${w.svg.replace('<svg', `<svg x="${-w.size / 2}" y="${-w.size / 2}" width="${w.size}" height="${w.size}"`)}</g></g>`).join('')}</g>
    <g id="dark">
      ${[1, 2, 3].map((k) => `<rect id="band${k}r" x="-600" y="-600" width="${W + 1200}" height="${H + 1200}" fill="${INK.lacquer}" mask="url(#band${k})"/>`).join('')}
    </g>
    <g clip-path="url(#aboveCounter)"><g id="rigTop">
      <use id="rimTop" href="#keeperArt" filter="url(#rim)" opacity="0"/>
      <g id="eyesDark" opacity="0"></g>
    </g></g>
    <g id="glints"></g>
    <g id="sparks"></g>
    <g id="title" transform="translate(${800 - titleW / 2} ${PLATE.y - titleH / 2}) scale(${titleS}) translate(${-wmView[0]} ${-wmView[1]})">
    <g fill="none" stroke-linecap="square" stroke-linejoin="miter" stroke="${INK.gilt}">${wmInner.replace(/^\s*<g[^>]*>/, '').replace(/<\/g>\s*$/, '')}</g>
  </g>
    <g id="titleDust"></g>
  </g>
  <g id="slipWrap" opacity="0"><g id="slip">${slip()}</g></g>
  <rect id="flash" x="0" y="0" width="${W}" height="${H}" fill="${INK.gilt}" opacity="0"/>
  <rect x="-10" y="-10" width="${W + 20}" height="${BAR + 10}" fill="${INK.lacquer}"/>
  <rect x="-10" y="${H - BAR}" width="${W + 20}" height="${BAR + 10}" fill="${INK.lacquer}"/>
  <rect id="fade" x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${INK.lacquer}" opacity="1"/>
</svg>`;

  // Lids, pupils and flames are moved by attribute, so their inline transform-origins are cleared.
  document.querySelectorAll('#keeperArt .lid, #room .burn, #room .flame').forEach((el) => el.removeAttribute('style'));
  // The eyes in the dark: the same eyes with lids of soot, so they open out of nothing.
  const eyesDark = document.getElementById('eyesDark')!;
  document.querySelectorAll('#keeperArt .eye').forEach((eye) => {
    const copy = eye.cloneNode(true) as SVGGElement;
    copy.querySelector('.lid')?.setAttribute('fill', INK.lacquer);
    eyesDark.appendChild(copy);
  });
  // Letters are scaled about their own centres.
  document.querySelectorAll<SVGGElement>('#title .letter').forEach((g) => {
    const b = g.getBBox();
    g.dataset.cx = String(b.x + b.width / 2);
    g.dataset.cy = String(b.y + b.height * 0.8);
    g.dataset.base = String(b.y + b.height);
  });
}

// ───────── per-frame ─────────
function torchLevel(t: number, i: number): number {
  return outCubic(seg(t, IGNITE[i], IGNITE[i] + 0.35));
}
function ambient(t: number): number {
  if (t < REVEAL) return 1;
  if (t < REVEAL + 0.07) return 1.22;
  return 1.5;
}

function camera(t: number): { s: number; fx: number; fy: number } {
  let s = 1;
  let fx = 800;
  let fy = 450;
  if (t < 1.6) {
    s = lerp(1, 1.06, seg(t, 0, 1.6));
  } else if (t < REVEAL) {
    const u = inOutSine(seg(t, 1.6, 4.0));
    s = lerp(1.06, 1.4, u);
    fy = lerp(450, 515, u);
  } else if (t < 4.6) {
    const u = outCubic(seg(t, REVEAL, REVEAL + 0.25));
    s = lerp(1.4, 1.12, u);
    fy = lerp(515, 430, u);
  } else if (t < 6.5) {
    const u = inOutCubic(seg(t, 4.6, 6.45));
    s = lerp(1.12, 2.2, u);
    fy = lerp(430, 338, u);
  } else if (t < 6.86) {
    const u = inOutCubic(seg(t, 6.5, 6.84));
    s = lerp(2.2, 1.0, u);
    fy = lerp(338, 450, u);
  } else {
    s = lerp(1.0, 1.035, seg(t, 6.86, DURATION));
  }
  // Keep the view inside the room.
  const hw = W / 2 / s;
  const hh = H / 2 / s;
  fx = clamp(fx, hw, W - hw);
  fy = clamp(fy, hh, H - hh);
  return { s, fx, fy };
}

function shake(t: number): [number, number] {
  let x = 0;
  let y = 0;
  SHAKES.forEach((k, i) => {
    if (t < k.t || t > k.t + k.d) return;
    const a = k.a * (1 - seg(t, k.t, k.t + k.d)) ** 2;
    x += a * noise(i * 3 + 1, t * 38);
    y += a * noise(i * 3 + 2, t * 38);
  });
  return [x, y];
}

function riseY(t: number): number {
  if (t < 1.75) return 600;
  if (t < 3.0) return lerp(600, 212, inOutSine(seg(stepT(t, 12), 1.75, 3.0)));
  if (t < REVEAL) return 212 + 2 * Math.sin(t * 7);
  return lerp(212, 0, outBack(seg(t, REVEAL, REVEAL + 0.3), 2.2));
}

type Gaze = [number, number, number];
const GAZE: Gaze[] = [
  [0, 0, 0.1], [3.28, -1, 0.15], [3.6, 1, 0.15], [3.97, 0, 0.25], [REVEAL, 0, -0.2], [4.6, 0, 0.15],
  [7.05, -0.85, 0.45], [7.45, 0.85, 0.45], [7.85, 0, 0.95], [8.7, 0.1, 0.1],
];
function gaze(t: number): [number, number] {
  let k = 0;
  while (k + 1 < GAZE.length && GAZE[k + 1][0] <= t) k++;
  const [t0, x, y] = GAZE[k];
  const prev = GAZE[Math.max(0, k - 1)];
  const u = outCubic(seg(t, t0, t0 + 0.12));
  return [lerp(prev[1], x, u), lerp(prev[2], y, u)];
}

function lid(t: number): number {
  if (t < 3.0) return 1;
  if (t < 3.1) return [1, 0.5, 0.05][Math.min(2, Math.floor((t - 3.0) * 30))];
  const blinks = [[3.8, 0.2], [7.0, 0.1], [10.3, 0.1]];
  for (const [b, d] of blinks) if (t >= b && t < b + d) return 1;
  if (t >= 5.28 && t < 6.5) return 0.36;
  return 0.05;
}

function rigTransform(t: number): string {
  const dy = riseY(t);
  const rock = t > REVEAL ? 1.3 * Math.sin(((t - REVEAL) / 3.8) * Math.PI * 2) : 0;
  return `translate(${KX} ${KY + dy}) scale(${KS}) translate(0 20) rotate(${rock.toFixed(2)} 160 356)`;
}

type Spark = { x: number; y: number; r: number; o: number; c: string };

function sparks(t: number): Spark[] {
  const out: Spark[] = [];
  // The first spark, drifting up to the left torch.
  if (t < IGNITE[0]) {
    for (let k = 0; k < 5; k++) {
      const tt = t - k * 0.03;
      if (tt < 0.05) continue;
      const u = seg(tt, 0.05, IGNITE[0]);
      const e = inOutSine(u);
      out.push({ x: lerp(470, 560, e) + 22 * Math.sin(tt * 13), y: lerp(820, 300, e), r: 6.5 - k * 1.1, o: 1 - k * 0.18, c: k ? INK.brass : INK.gilt });
    }
  }
  // Each torch sheds embers once it is lit.
  TORCHES.forEach(([tx, ty], i) => {
    const t0 = IGNITE[i];
    if (t < t0) return;
    const first = Math.max(0, Math.floor((t - t0 - 2) / 0.085));
    const last = Math.floor((t - t0) / 0.085);
    for (let k = first; k <= last; k++) {
      const ts = t0 + k * 0.085;
      const a = t - ts;
      const seed = i * 7919 + k;
      const life = 0.9 + h1(seed) * 0.9;
      if (a < 0 || a > life) continue;
      const vx = (h1(seed + 1) * 2 - 1) * 26;
      const vy = -(70 + h1(seed + 2) * 90) * (1 + flare(ts));
      out.push({
        x: tx + (h1(seed + 3) * 2 - 1) * 14 + vx * a + 9 * Math.sin(a * 6 + seed),
        y: ty - 46 + vy * a,
        r: 1.4 + h1(seed + 4) * 1.8,
        o: Math.round((1 - a / life) * 3) / 3,
        c: h1(seed + 5) > 0.7 ? INK.bone : INK.gilt,
      });
    }
  });
  // Bursts: each torch catching, the reveal, the wares.
  const bursts: { t: number; x: number; y: number; n: number; v: number; up: number; seed: number }[] = [
    { t: IGNITE[0], x: 560, y: 300, n: 18, v: 260, up: 0.6, seed: 1 },
    { t: IGNITE[1], x: 1040, y: 300, n: 18, v: 260, up: 0.6, seed: 2 },
    { t: REVEAL, x: 560, y: 290, n: 16, v: 300, up: 0.7, seed: 3 },
    { t: REVEAL, x: 1040, y: 290, n: 16, v: 300, up: 0.7, seed: 4 },
    { t: ERUPT, x: 800, y: COUNTER, n: 40, v: 520, up: 0.95, seed: 5 },
  ];
  bursts.forEach((b) => {
    const a = t - b.t;
    if (a < 0 || a > 1.6) return;
    for (let k = 0; k < b.n; k++) {
      const seed = b.seed * 1000 + k;
      const life = 0.7 + h1(seed) * 0.8;
      if (a > life) continue;
      const ang = -Math.PI / 2 + (h1(seed + 1) * 2 - 1) * Math.PI * (1 - b.up * 0.6);
      const v = b.v * (0.35 + h1(seed + 2) * 0.75);
      out.push({
        x: b.x + Math.cos(ang) * v * a,
        y: b.y + Math.sin(ang) * v * a + 380 * a * a,
        r: 1.8 + h1(seed + 3) * 2.4,
        o: Math.round((1 - a / life) * 3) / 3,
        c: h1(seed + 4) > 0.6 ? INK.bone : INK.gilt,
      });
    }
  });
  return out;
}

const $ = (id: string) => document.getElementById(id)!;

function render(t: number): void {
  // Camera.
  const cam = camera(t);
  const [sx, sy] = shake(t);
  $('cam').setAttribute('transform', `translate(${800 + sx} ${450 + sy}) scale(${cam.s}) translate(${-cam.fx} ${-cam.fy})`);

  // Torches: flames catch with an overshoot, then flicker in steps.
  const fl = flare(t);
  document.querySelectorAll('#room .lamp').forEach((torch, i) => {
    const [x, y] = TORCHES[i];
    const lit = t < IGNITE[i] ? 0 : outBack(seg(t, IGNITE[i], IGNITE[i] + 0.3), 2.6);
    const fx = lit * (1 + 0.35 * fl) * (1 + 0.07 * flick(i + 1, t, 10));
    const fy = lit * (1 + 0.6 * fl) * (1 + 0.12 * flick(i + 5, t, 10));
    torch.querySelector('.flame')!.setAttribute('transform', `translate(${x} ${y + 6}) scale(${fx.toFixed(3)} ${fy.toFixed(3)}) translate(${-x} ${-(y + 6)})`);
    torch.querySelectorAll('.ember').forEach((e) => e.setAttribute('opacity', '0'));
  });

  // Light: three woodcut bands about each torch.
  const amb = ambient(t);
  const radii = [540, 340, 195];
  [1, 2, 3].forEach((k) => {
    let d = '';
    TORCHES.forEach(([x, y], i) => {
      const L = torchLevel(t, i) * amb * (1 + 0.03 * flick(i + 9, t, 7)) + (t >= IGNITE[i] ? 0.22 * fl : 0);
      const R = radii[k - 1] * L;
      if (R > 2) d += roughCircle(x, y - 10, R, rand(400 + k * 10 + i), Math.min(12, R * 0.05), 30);
    });
    $(`band${k}p`).setAttribute('d', d || 'M0 0');
  });
  const a1 = t < 0.6 ? 1 : lerp(1, 0.56, seg(t, 0.6, 1.8));
  $('band1r').setAttribute('opacity', String(t > REVEAL ? 0.5 : a1));
  $('band2r').setAttribute('opacity', '0.42');
  $('band3r').setAttribute('opacity', '0.32');

  // The room's small lives: the cage sways, the idol's eyes wake at the reveal.
  $('room').querySelector('.cage')?.setAttribute('transform', `rotate(${(2.2 * Math.sin(t * 1.7)).toFixed(2)} 300 120)`);
  const idolLit = t > REVEAL && t < REVEAL + 1.2 ? 1 : t > ERUPT && t < ERUPT + 1 ? 1 : 0.25;
  document.querySelectorAll('#room .idol-eye').forEach((e) => e.setAttribute('opacity', String(idolLit)));
  document.querySelectorAll('#room .jar-eye').forEach((e) => {
    const [gx, gy] = gaze(t);
    e.setAttribute('transform', `translate(${(gx * 3).toFixed(2)} ${(gy * 2).toFixed(2)})`);
  });

  // Rays behind him, from the reveal on, turning in ticks.
  const rayOn = t < REVEAL ? 0 : outCubic(seg(t, REVEAL, REVEAL + 0.25));
  const rayGlow = 0.07 + 0.08 * clamp(flare(t));
  $('raysWrap').setAttribute('opacity', (rayOn * rayGlow).toFixed(3));
  $('rays').setAttribute('transform', `translate(800 ${riseY(t) + 345}) rotate(${(stepT(t, 4) * 3).toFixed(1)}) scale(${(0.2 + 0.8 * rayOn).toFixed(3)})`);

  // The Shopkeeper.
  const rt = rigTransform(t);
  $('rig').setAttribute('transform', rt);
  $('rigTop').setAttribute('transform', rt);
  const sil = t < REVEAL + 0.02 ? 1 : t < REVEAL + 0.09 ? 0.66 : t < REVEAL + 0.16 ? 0.33 : 0;
  $('silUse').setAttribute('opacity', String(sil));
  const rimO = t < 1.75 ? 0 : 0.95 * sil;
  $('rimUse').setAttribute('opacity', '0');
  $('rimTop').setAttribute('opacity', String(rimO));
  $('eyesDark').setAttribute('opacity', t >= 3.0 && sil > 0 ? String(Math.min(1, sil * 1.5)) : '0');

  const [gx, gy] = gaze(t);
  document.querySelectorAll('#rig .eye, #rigTop .eye').forEach((eye) => {
    const reach = Number((eye as SVGGElement).dataset.reach ?? (eye.classList.contains('left') ? 10 : 7));
    eye.querySelector('.pupil')!.setAttribute('transform', `translate(${(gx * reach).toFixed(2)} ${(gy * reach).toFixed(2)})`);
    const left = eye.classList.contains('left');
    const [ox, oy] = left ? [126, 112] : [196, 116];
    const ls = lid(t - (left ? 0 : 0.03));
    eye.querySelector('.lid')!.setAttribute('transform', `translate(${ox} ${oy}) scale(1 ${ls}) translate(${-ox} ${-oy})`);
  });

  // Brows: up in delight at the reveal, arched at the grin.
  const browUp = t < REVEAL ? 0 : lerp(0, -10, outBack(seg(t, REVEAL, REVEAL + 0.2), 3)) * (1 - 0.45 * seg(t, REVEAL + 0.3, REVEAL + 0.7));
  const arch = t < 5.28 ? 0 : outBack(seg(t, 5.28, 5.45), 2.5) * (1 - seg(t, 6.6, 6.9) * 0.5);
  const browL = $('rig').querySelector('.brow.left')!;
  const browR = $('rig').querySelector('.brow.right')!;
  browL.setAttribute('transform', `translate(0 ${(browUp - 6 * arch).toFixed(2)}) rotate(${(-5 * arch).toFixed(2)} 125 96)`);
  browR.setAttribute('transform', `translate(0 ${(browUp - 4 * arch).toFixed(2)}) rotate(${(6 * arch).toFixed(2)} 198 97)`);

  // The grin widens.
  const grin = 1 + 0.16 * (t < 5.2 ? 0 : outBack(seg(t, 5.2, 5.42), 2.5));
  $('rig').querySelector('.mouth')!.setAttribute('transform', `translate(160 206) scale(${grin.toFixed(3)}) translate(-160 -206)`);

  // The hat: stretched by the leap, tilting in ticks, hopping at the eruption and the title.
  const hatStretch = 1 + 0.32 * wobble(t, REVEAL, 20, 5) + 0.18 * wobble(t, ERUPT, 24, 6) + 0.14 * wobble(t, LAST_LETTER + 0.05, 24, 6);
  const hatTilt = -2.5 * (Math.floor(t / 1.27) % 2);
  $('rig').querySelector('.hat')!.setAttribute('transform', `translate(160 98) scale(1 ${hatStretch.toFixed(3)}) rotate(${hatTilt}) translate(-160 -98)`);

  // The head bobs in ticks, and tilts as he speaks.
  const bob = 1.3 * Math.sin((stepT(t, 4 / 3.8) / 3.8) * Math.PI * 2);
  const speak = -3.5 * outCubic(seg(t, 8.65, 8.85));
  $('rig').querySelector('.trader-head')!.setAttribute('transform', `rotate(${(bob + speak).toFixed(2)} 160 260)`);
  $('rigTop').querySelector('#eyesDark')!.setAttribute('transform', `rotate(${(bob + speak).toFixed(2)} 160 260)`);

  // Glints: the monocle and the gold tooth, in his own coordinates.
  const glints: string[] = [];
  const glint = (t0: number, x: number, y: number, size: number) => {
    const u = seg(t, t0, t0 + 0.42);
    if (u <= 0 || u >= 1) return;
    const s = size * Math.sin(u * Math.PI);
    glints.push(`<g transform="translate(${x} ${y}) rotate(${(u * 90).toFixed(1)})"><path d="${star(s)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1"/><path d="${star(s * 0.45)}" fill="${INK.gilt}" transform="rotate(45)"/></g>`);
  };
  glint(5.62, 180, 118, 34);
  glint(5.98, 170, 214, 16);
  glint(ERUPT + 0.35, 180, 118, 22);
  glint(LAST_LETTER + 0.1, 180, 118, 26);
  $('glints').setAttribute('transform', `${rt} rotate(${(bob + speak).toFixed(2)} 160 260)`);
  $('glints').innerHTML = glints.join('');

  // The wares burst from the counter and hang about him.
  WARES.forEach((w, i) => {
    const t0 = ERUPT + w.delay;
    const g = $(`ware${i}`);
    if (t < t0) { g.setAttribute('opacity', '0'); return; }
    const u = seg(t, t0, t0 + 0.55);
    const e = outBack(u, 1.6);
    const x0 = 800 + (w.x - 800) * 0.18;
    const y0 = COUNTER + 10;
    const bobY = 7 * Math.sin((stepT(t, 8) + i * 0.37) * Math.PI * 2 / 2.3);
    const x = lerp(x0, w.x, e);
    const y = lerp(y0, w.y, e) - 140 * Math.sin(Math.PI * u) * (1 - u) + (u >= 1 ? bobY : 0);
    const s = lerp(0.25, 1, outCubic(seg(t, t0, t0 + 0.3)));
    const rot = (1 - outCubic(u)) * 300 * w.dir + 4 * Math.sin(stepT(t, 8) * 2 + i);
    g.setAttribute('opacity', '1');
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)})`);
  });

  // Sparks.
  $('sparks').innerHTML = sparks(t).map((p) => `<rect x="${(p.x - p.r).toFixed(1)}" y="${(p.y - p.r).toFixed(1)}" width="${(p.r * 2).toFixed(1)}" height="${(p.r * 2).toFixed(1)}" fill="${p.c}" opacity="${p.o.toFixed(2)}" transform="rotate(45 ${p.x.toFixed(1)} ${p.y.toFixed(1)})"/>`).join('');

  // The title, letter by letter.
  const dust: string[] = [];
  document.querySelectorAll<SVGGElement>('#title .letter').forEach((g, i) => {
    const t0 = LETTER0 + i * LETTER_GAP;
    const u = seg(t, t0, t0 + 0.12);
    const cx = Number(g.dataset.cx);
    const cy = Number(g.dataset.cy);
    if (t < t0) { g.setAttribute('opacity', '0'); return; }
    const s = lerp(2.4, 1, outCubic(u));
    const dy = lerp(-14, 0, outCubic(u));
    g.setAttribute('opacity', u < 0.34 ? '0.5' : '1');
    g.setAttribute('transform', `translate(${cx} ${cy + dy}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`);
    // Dust kicked up where each letter lands.
    const a = t - (t0 + 0.12);
    if (a > 0 && a < 0.6) {
      for (let k = 0; k < 6; k++) {
        const seed = 9000 + i * 31 + k;
        const dir = k % 2 ? 1 : -1;
        const v = 120 + h1(seed) * 160;
        dust.push(`<rect data-cx="${cx}" data-base="${g.dataset.base}" data-x="${(dir * v * a).toFixed(1)}" data-y="${(-60 * a + 140 * a * a - h1(seed + 1) * 30 * a).toFixed(1)}" data-o="${(Math.round((1 - a / 0.6) * 3) / 3).toFixed(2)}" data-r="${(2 + h1(seed + 2) * 2.5).toFixed(1)}"/>`);
      }
    }
  });
  // The dust lives in screen space: carry each mote from the title's units.
  const title = $('title') as unknown as SVGGElement;
  const m = title.getScreenCTM();
  const camM = ($('cam') as unknown as SVGGElement).getScreenCTM();
  const toStage = m && camM ? camM.inverse().multiply(m) : null;
  $('titleDust').innerHTML = dust.map((d) => {
    const at = (name: string) => Number(new RegExp(`data-${name}="([^"]+)"`).exec(d)![1]);
    const p = new DOMPoint(at('cx'), at('base'));
    const q = toStage ? p.matrixTransform(toStage) : p;
    const r = at('r');
    const x = q.x + at('x');
    const y = q.y + at('y') - 4;
    return `<rect x="${(x - r).toFixed(1)}" y="${(y - r).toFixed(1)}" width="${(2 * r).toFixed(1)}" height="${(2 * r).toFixed(1)}" fill="${INK.vellum}" opacity="${at('o')}" transform="rotate(45 ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }).join('');

  // His words, pinned up and written out.
  const su = seg(t, 8.62, 8.8);
  $('slipWrap').setAttribute('opacity', t < 8.62 ? '0' : su < 0.34 ? '0.5' : '1');
  $('slip').setAttribute('transform', `translate(${SLIP.x} ${SLIP.y}) rotate(${(SLIP.rot + (1 - outBack(su, 2)) * -8).toFixed(2)}) scale(${lerp(0.7, 1, outBack(su, 2.2)).toFixed(3)})`);
  $('ink0r').setAttribute('width', String(lerp(0, SLIP.w, seg(t, 8.8, 9.1) * 0.62)));
  $('ink1r').setAttribute('width', String(lerp(0, SLIP.w, seg(t, 9.15, 9.72))));

  // Flashes and the fade.
  const flashA = (t >= REVEAL && t < REVEAL + 0.034 ? 0.42 : t >= REVEAL && t < REVEAL + 0.1 ? 0.14 : 0) + (t >= LAST_LETTER + 0.1 && t < LAST_LETTER + 0.167 ? 0.16 : 0);
  $('flash').setAttribute('opacity', String(flashA));
  const fadeIn = t < 0.03 ? 1 : 0;
  const fadeOut = t < 10.75 ? 0 : t < 10.85 ? 0.33 : t < 10.95 ? 0.66 : 1;
  $('fade').setAttribute('opacity', String(Math.max(fadeIn, fadeOut)));
}

declare global {
  interface Window { render: (t: number) => void; ready: Promise<void>; DURATION: number }
}

window.DURATION = DURATION;
window.render = render;
window.ready = (async () => {
  await document.fonts.load('40px Caveat');
  build();
  const title = $('title');
  const view = /viewBox="([^"]+)"/.exec(wordmark('NINEFOLD', 9, 'x'))![1].split(' ').map(Number);
  title.dataset.h = String(view[3] * (700 / view[2]));
  await document.fonts.ready;
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  render(0);
})();
