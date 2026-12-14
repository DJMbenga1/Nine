/**
 * The prelude: a short film of the Shopkeeper, drawn from the game's own art and played frame by
 * frame. window.render(t) puts every element where it belongs at time t, so a capture is exact.
 * Its beats are in beats.ts, which the engraved edition's film (film-engraved.ts) follows too, and
 * score.py copies. See README.md beside this file.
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
import {
  DRIFT, DURATION, ERUPT, EYES, REVEAL, RISE, SLIP as SLIP_AT,
  brow, burstMotes, cameraPath, clamp, driftMotes, emberMotes, fadeStep, flame, flare, flash, gaze, glintAt, GLINTS, grin, h1, hatStretch, hatTilt, headTilt,
  lampLight, lerp, letterAt, letterDust, lidOf, raysOut, raysTurn, riseY, rock, seg, shake, silStep, slipAt, sway, wareAt, written,
} from './beats';

const W = 1600;
const H = 900;
const BAR = 54;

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

type Ware = { svg: string; size: number };
// The game fetches the relics' drawings after it opens; the film lays them in before its wares are drawn.
layInRelicBook(relicDrawings);
/** The wares, in the order of beats.ts's WARES, which says where each hangs and when it flies. */
const WARES: Ware[] = [
  { svg: stoneSvg({ color: 'prismatic', type: 'ordinary', intrinsic: 'crown', rarity: 'legendary', id: 'film-prism' }), size: 136 },
  { svg: stoneSvg({ color: 'red', type: 'ordinary', intrinsic: 'ruby', id: 'film-red' }), size: 96 },
  { svg: stoneSvg({ color: 'blue', type: 'ordinary', intrinsic: 'mirror', id: 'film-blue' }), size: 96 },
  { svg: stoneSvg({ color: 'green', type: 'ordinary', intrinsic: 'ember', id: 'film-green' }), size: 90 },
  // The relics are drawn as objects, which fill less of their square than a medallion did, so they hang larger.
  { svg: relicMedallion('the-ninth-bell'), size: 128 },
  { svg: relicMedallion('hourglass'), size: 118 },
  { svg: relicMedallion('twin-crown'), size: 118 },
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
function camera(t: number): { s: number; fx: number; fy: number } {
  let { s, fx, fy } = cameraPath(t);
  // Keep the view inside the room.
  const hw = W / 2 / s;
  const hh = H / 2 / s;
  fx = clamp(fx, hw, W - hw);
  fy = clamp(fy, hh, H - hh);
  return { s, fx, fy };
}

function rigTransform(t: number): string {
  const dy = riseY(t);
  return `translate(${KX} ${KY + dy}) scale(${KS}) translate(0 20) rotate(${rock(t).toFixed(2)} 160 356)`;
}

type Spark = { x: number; y: number; r: number; o: number; c: string };

/** Where the bursts are thrown from, in the order of beats.ts's BURSTS: each lamp, both again a little higher, the counter. */
const BURST_FROM = [[560, 300], [1040, 300], [560, 290], [1040, 290], [800, COUNTER]] as const;
/** Where each lamp sheds its sparks from, above its flame. */
const EMBERS_FROM = TORCHES.map(([x, y]) => [x, y - 46] as const);

function sparks(t: number): Spark[] {
  const out: Spark[] = [];
  // The first spark, drifting up to the left torch.
  for (const { e, sway: wave, n } of driftMotes(t)) {
    out.push({ x: lerp(DRIFT.x, 560, e) + DRIFT.sway * wave, y: lerp(DRIFT.y, 300, e), r: 6.5 - n * 1.1, o: 1 - n * 0.18, c: n ? INK.brass : INK.gilt });
  }
  // Each torch sheds embers once it is lit.
  for (const m of emberMotes(t, EMBERS_FROM, 0.085)) out.push({ x: m.x, y: m.y, r: 1.4 + h1(m.seed + 4) * 1.8, o: m.o, c: h1(m.seed + 5) > 0.7 ? INK.bone : INK.gilt });
  // Bursts: each torch catching, the reveal, the wares.
  for (const m of burstMotes(t, BURST_FROM)) out.push({ x: m.x, y: m.y, r: 1.8 + h1(m.seed + 3) * 2.4, o: m.o, c: h1(m.seed + 4) > 0.6 ? INK.bone : INK.gilt });
  return out;
}

const $ = (id: string) => document.getElementById(id)!;

function render(t: number): void {
  // Camera.
  const cam = camera(t);
  const [sx, sy] = shake(t);
  $('cam').setAttribute('transform', `translate(${800 + sx} ${450 + sy}) scale(${cam.s}) translate(${-cam.fx} ${-cam.fy})`);

  // Torches: flames catch with an overshoot, then flicker in steps.
  document.querySelectorAll('#room .lamp').forEach((torch, i) => {
    const [x, y] = TORCHES[i];
    const [fx, fy] = flame(t, i);
    torch.querySelector('.flame')!.setAttribute('transform', `translate(${x} ${y + 6}) scale(${fx.toFixed(3)} ${fy.toFixed(3)}) translate(${-x} ${-(y + 6)})`);
    torch.querySelectorAll('.ember').forEach((e) => e.setAttribute('opacity', '0'));
  });

  // Light: three woodcut bands about each torch.
  const radii = [540, 340, 195];
  [1, 2, 3].forEach((k) => {
    let d = '';
    TORCHES.forEach(([x, y], i) => {
      const L = lampLight(t, i);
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
  $('room').querySelector('.cage')?.setAttribute('transform', `rotate(${(2.2 * sway(t)).toFixed(2)} 300 120)`);
  const idolLit = t > REVEAL && t < REVEAL + 1.2 ? 1 : t > ERUPT && t < ERUPT + 1 ? 1 : 0.25;
  document.querySelectorAll('#room .idol-eye').forEach((e) => e.setAttribute('opacity', String(idolLit)));
  document.querySelectorAll('#room .jar-eye').forEach((e) => {
    const [gx, gy] = gaze(t);
    e.setAttribute('transform', `translate(${(gx * 3).toFixed(2)} ${(gy * 2).toFixed(2)})`);
  });

  // Rays behind him, from the reveal on, turning in ticks.
  const rayOn = raysOut(t);
  const rayGlow = 0.07 + 0.08 * clamp(flare(t));
  $('raysWrap').setAttribute('opacity', (rayOn * rayGlow).toFixed(3));
  $('rays').setAttribute('transform', `translate(800 ${riseY(t) + 345}) rotate(${raysTurn(t).toFixed(1)}) scale(${(0.2 + 0.8 * rayOn).toFixed(3)})`);

  // The Shopkeeper.
  const rt = rigTransform(t);
  $('rig').setAttribute('transform', rt);
  $('rigTop').setAttribute('transform', rt);
  const sil = silStep(t);
  $('silUse').setAttribute('opacity', String(sil));
  const rimO = t < RISE[0] ? 0 : 0.95 * sil;
  $('rimUse').setAttribute('opacity', '0');
  $('rimTop').setAttribute('opacity', String(rimO));
  $('eyesDark').setAttribute('opacity', t >= EYES && sil > 0 ? String(Math.min(1, sil * 1.5)) : '0');

  const [gx, gy] = gaze(t);
  document.querySelectorAll('#rig .eye, #rigTop .eye').forEach((eye) => {
    const reach = Number((eye as SVGGElement).dataset.reach ?? (eye.classList.contains('left') ? 10 : 7));
    eye.querySelector('.pupil')!.setAttribute('transform', `translate(${(gx * reach).toFixed(2)} ${(gy * reach).toFixed(2)})`);
    const left = eye.classList.contains('left');
    const [ox, oy] = left ? [126, 112] : [196, 116];
    const ls = lidOf(t, left);
    eye.querySelector('.lid')!.setAttribute('transform', `translate(${ox} ${oy}) scale(1 ${ls}) translate(${-ox} ${-oy})`);
  });

  // Brows: up in delight at the reveal, arched at the grin.
  const bl = brow(t, true);
  const br = brow(t, false);
  $('rig').querySelector('.brow.left')!.setAttribute('transform', `translate(0 ${bl.dy.toFixed(2)}) rotate(${bl.deg.toFixed(2)} 125 96)`);
  $('rig').querySelector('.brow.right')!.setAttribute('transform', `translate(0 ${br.dy.toFixed(2)}) rotate(${br.deg.toFixed(2)} 198 97)`);

  // The grin widens.
  $('rig').querySelector('.mouth')!.setAttribute('transform', `translate(160 206) scale(${grin(t).toFixed(3)}) translate(-160 -206)`);

  // The hat: stretched by the leap, tilting in ticks, hopping at the eruption and the title.
  $('rig').querySelector('.hat')!.setAttribute('transform', `translate(160 98) scale(1 ${hatStretch(t).toFixed(3)}) rotate(${hatTilt(t)}) translate(-160 -98)`);

  // The head bobs in ticks, and tilts as he speaks.
  const tilt = headTilt(t);
  $('rig').querySelector('.trader-head')!.setAttribute('transform', `rotate(${tilt.toFixed(2)} 160 260)`);
  $('rigTop').querySelector('#eyesDark')!.setAttribute('transform', `rotate(${tilt.toFixed(2)} 160 260)`);

  // Glints: the monocle and the gold tooth, in his own coordinates.
  const glints: string[] = [];
  for (const g of GLINTS) {
    const on = glintAt(t, g);
    if (!on) continue;
    const [x, y] = g.on === 'tooth' ? [170, 214] : [180, 118];
    glints.push(`<g transform="translate(${x} ${y}) rotate(${on.deg.toFixed(1)})"><path d="${star(on.s)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1"/><path d="${star(on.s * 0.45)}" fill="${INK.gilt}" transform="rotate(45)"/></g>`);
  }
  $('glints').setAttribute('transform', `${rt} rotate(${tilt.toFixed(2)} 160 260)`);
  $('glints').innerHTML = glints.join('');

  // The wares burst from the counter and hang about him.
  WARES.forEach((_w, i) => {
    const g = $(`ware${i}`);
    const at = wareAt(t, i, COUNTER);
    if (!at) { g.setAttribute('opacity', '0'); return; }
    g.setAttribute('opacity', '1');
    g.setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${at.rot.toFixed(1)}) scale(${at.s.toFixed(3)})`);
  });

  // Sparks.
  $('sparks').innerHTML = sparks(t).map((p) => `<rect x="${(p.x - p.r).toFixed(1)}" y="${(p.y - p.r).toFixed(1)}" width="${(p.r * 2).toFixed(1)}" height="${(p.r * 2).toFixed(1)}" fill="${p.c}" opacity="${p.o.toFixed(2)}" transform="rotate(45 ${p.x.toFixed(1)} ${p.y.toFixed(1)})"/>`).join('');

  // The title, letter by letter.
  const dust: string[] = [];
  document.querySelectorAll<SVGGElement>('#title .letter').forEach((g, i) => {
    const l = letterAt(t, i, 14);
    const cx = Number(g.dataset.cx);
    const cy = Number(g.dataset.cy);
    if (!l) { g.setAttribute('opacity', '0'); return; }
    g.setAttribute('opacity', l.landed ? '1' : '0.5');
    g.setAttribute('transform', `translate(${cx} ${cy + l.dy}) scale(${l.scale.toFixed(3)}) translate(${-cx} ${-cy})`);
    // Dust kicked up where each letter lands.
    for (const m of letterDust(i, l.since)) {
      dust.push(`<rect data-cx="${cx}" data-base="${g.dataset.base}" data-x="${m.dx.toFixed(1)}" data-y="${m.dy.toFixed(1)}" data-o="${m.o.toFixed(2)}" data-r="${(2 + h1(m.seed + 2) * 2.5).toFixed(1)}"/>`);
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
  const sl = slipAt(t);
  $('slipWrap').setAttribute('opacity', t < SLIP_AT ? '0' : sl.su < 0.34 ? '0.5' : '1');
  $('slip').setAttribute('transform', `translate(${SLIP.x} ${SLIP.y}) rotate(${(SLIP.rot + sl.swing).toFixed(2)}) scale(${sl.scale.toFixed(3)})`);
  $('ink0r').setAttribute('width', String(lerp(0, SLIP.w, written(t, 0))));
  $('ink1r').setAttribute('width', String(lerp(0, SLIP.w, written(t, 1))));

  // Flashes and the fade.
  const flashA = [0.42, 0.14, 0.16][flash(t)] ?? 0;
  $('flash').setAttribute('opacity', String(flashA));
  const fadeIn = t < 0.03 ? 1 : 0;
  $('fade').setAttribute('opacity', String(Math.max(fadeIn, fadeStep(t))));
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
