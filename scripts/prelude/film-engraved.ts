/**
 * The engraved prelude. A single view moves down the face of the counter to
 * the playing table. The room, hands and camera all use the same plate units.
 * Every pose is a function of film time so a still and a captured frame agree.
 */
import { rand, type Pt } from '../../src/art/rough';
import { lines, n2, poly, pt, rowsBetween, smooth, solid, toneLines, toneRows } from '../../src/art/ink';
import { book, sub } from '../../src/art/motifs';
import { FONT, LEAF, MARK, PIGMENT, PLATE_EDGE, PRINT, foxing, hatchShadow, ruled, seeded, txt } from '../../src/art/engraved/kit';
import { egBook, egCabinet, egCrocodile, egCrystals, egJar, egKeeper, egLamp, egShelf, egSkull } from '../../src/art/engraved/plates/workshop';
import { EG_K, EG_STUDY_STONES, egStudyScene } from '../../src/art/engraved/plates/study';
import { binding, coin, vine } from '../../src/art/engraved/plates/study-cuts';
import cue from './workshop.json';

const K3 = 1.17;
const S1 = 71;
const S2 = 136;
const gold = '#d0a451';
const $ = (id: string) => document.getElementById(id)!;
const move = (id: string, transform: string) => $(id).setAttribute('transform', transform);
const at = (x: number, y: number) => `translate(${n2(x)} ${n2(y)})`;
const place = (svg: string, px: number, py: number, x: number, y: number, k = K3) =>
  `<g transform="${at(x, y)} scale(${k}) ${at(-px, -py)}">${svg}</g>`;
const cut = (d: string, w = .5, color = PRINT) => lines(d, w, color);
const shape = (d: string, color = MARK, w = .7) => solid(d, color, ` stroke="${PRINT}" stroke-width="${w}" stroke-linejoin="round"`);
const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const mirror = (side: string) => side + `<g transform="translate(480 0) scale(-1 1)">${side}</g>`;

// Backlight from the high window falls across the shelves. Its tall panes
// leave a quiet space behind the two ears and the feather.
function windowLight() {
  const r = seeded('leaded-window');
  const sky = 'M114 205V108A126 99 0 0 1 366 108V205Z';
  const frame = 'M111 205V108A129 102 0 0 1 369 108V205';
  let town = '';
  for (let x = 105; x < 366;) {
    const w = Math.round(14 + r() * 15);
    const y = Math.round(156 + r() * 24);
    town += shape(`M${x} 202V${y}l${w / 2} -13l${w / 2} 13V202Z`, MARK)
      + cut(`M${x} ${y}h${w}m-5 -4v-10h3v12`, .65)
      + repeat(3, i => cut(`M${x + 4 + (w - 8) * i / 2} ${y + 4}v4`, 1.6));
    x += w;
  }
  return shape(frame + 'Z', PRINT) + shape(sky, LEAF)
    + `<clipPath id="arch"><path d="${sky}"/></clipPath><g clip-path="url(#arch)">`
    + toneLines([113, 8, 254, 195], 0, 1.65, (x, y) => .55 * smooth(55, 158, Math.hypot(x - 240, y - 92)), { r, max: .76 })
    + cut('M121 124q8 -2 19 -2t28 -1M303 118q11 0 23 -1t29 -1M320 113h24M126 128h17', .48, gold)
    + town
    + mirror(cut('M143 32V204M180 14V203M112 101H240M112 145H180M240 100L132 23M240 100L184 0', 2.2)
      + cut('M113 97H240M146 35V204M183 12V200M240 96L136 20', .48)
      + cut('M113 65L143 90L180 65L216 90M114 65L143 40L180 65L215 40', .47))
    + '</g>' + cut(frame, 2.5) + cut('M107 197V108A133 106 0 0 1 373 108V197', .85);
}

// Above the arch hangs the Workshop's specimen, still marked N.F.S.
// The beam and its braces carry the lamp chains down into the original view.
function rafters() {
  const r = seeded('workshop-rafters');
  const timber = shape('M10 -140H470V-102H10Z')
    + toneLines([10, -140, 460, 38], 0, 1.36, (_, y) => .35 + .6 * smooth(-124, -102, y), { r })
    + cut('M10 -102H470M10 -106H470M10 -126H470', 1.4)
    + mirror(shape('M10 -104H118L10 -17Z', PRINT)
      + shape('M10 -103H91L10 -40Z')
      + cut('M12 -30L101 -102M12 -24L109 -102', 1, MARK)
      + cut('M30 -114h.1M87 -114h.1M125 -114h.1', 3.3));
  const shadow = toneLines([10, -102, 460, 117], 50, 1.45, (x, y) =>
    .85 * smooth(144, 239, Math.abs(x - 240)) + .38 + .45 * smooth(-70, -100, y), { r, max: 1.1 });
  const links = repeat(15, i => cut(`M124.7 ${n2(-104.4 + i * 5.28)}h2.6v4h-2.6Z`, .69));
  return toneLines([10, -103, 460, 117], 90, 1.52, x =>
    .35 + .55 * smooth(94, 228, Math.abs(x - 240)), { r, max: .9 })
    + shadow + timber + mirror(links)
    + place(egCrocodile(sub(r), 4), 97, 4, 240, -103, 1.72)
    + mirror(cut('M12 13H129M12 9H129', 1.3)
      + cut('M12 11H129', .46, LEAF));
}

function room() {
  const r = seeded('workshop-back');
  let out = rafters() + toneLines([10, 14, 460, 189], 90, 1.52, x => .35 + .55 * smooth(94, 228, Math.abs(x - 240)), { r, max: .9 });
  for (const y of [S1, S2]) {
    out += egShelf(10, 460, y, sub(r));
    out += toneLines([10, y + 5, 460, 15], 42, 1.23, (_, yy) => 1 - smooth(y + 4, y + 20, yy), { r, max: .8 });
    out += mirror(solid(`M27 ${y + 4}h19q-13 4 -16 18h-3Z`, PRINT));
  }
  const books = (list: readonly (readonly [number, number, number, number?])[], x: number, y: number, bands: number) =>
    place(list.map(([bx, w, h, lean]) => egBook(bx, 0, w, h, sub(r), bands, lean ?? 0)).join(''), 0, 0, x, y);
  const lying = (x: number, y: number) => place(`<path d="${poly([pt(0, 0), pt(28, 0), pt(28, -15), pt(0, -15)], true)}" fill="${MARK}"/>` + book(0, 0, 24, 5, sub(r)) + book(2, -5, 20, 4.6, sub(r)) + book(-1, -9.6, 23, 4.4, sub(r)), 0, 0, x, y);
  const sJar = `<path d="M52 52q-5 0 -5 3.4q0 3 4.4 3.6q4.4 0.8 4 3.8q-0.4 3.4 -5.4 3" fill="none" stroke="${PRINT}" stroke-width="1.6"/>`;
  const oJar = (cx: number) => `<circle cx="${cx}" cy="125" r="3" fill="none" stroke="${PRINT}" stroke-width="0.6"/>`;

  // Books and specimens flank the window.
  out += books([[0, 6, 30], [6.5, 5, 26], [12, 7, 32], [19.5, 5.5, 24], [25.5, 6, 29]], 18, S1, 2);
  out += place(egJar(42, 70, 16, 24, sJar, sub(r)), 42, 70, 56, S1);
  out += place(egCrystals(), 62, 70, 82, S1);
  out += lying(108, S1);
  out += books([[0, 6, 30], [6.5, 5, 26], [12, 6.5, 31], [19, 5, 22, -5]], 352, S1, 2);
  out += place(egJar(130, 132, 12, 18, oJar(136), sub(r)), 130, 132, 390, S1);
  out += books([[0, 6, 28], [6.5, 5, 32], [12, 7, 27], [19.5, 5.5, 30], [25.5, 6, 25]], 418, S1, 2);
  // The second shelf.
  out += books([[0, 7, 30], [7.5, 5, 26], [13, 6, 32], [19.5, 7, 28]], 16, S2, 3);
  out += place(egSkull(sub(r)), 98, 132, 66, S2);
  out += place(egJar(130, 132, 12, 18, oJar(136), sub(r)), 130, 132, 86, S2);
  out += place(egJar(42, 70, 16, 24, sJar, sub(r)), 42, 70, 372, S2);
  out += lying(398, S2);
  out += books([[0, 6, 30], [6.5, 6, 26], [13, 5, 31]], 440, S2, 3);
  out += toneLines([12, 15, 456, 181], 50, 1.45, (x, y) =>
    .85 * smooth(144, 239, Math.abs(x - 240)) + .38 * smooth(48, 12, y), { r, max: 1.1 });
  out += windowLight();
  out += mirror(place(egLamp(pt(0, 0), sub(r), -70), 0, 0, 126, 89, 1.65));
  out += place(vine(), 351, 121, 45, S2, .91);
  out += place(egCabinet(sub(r)), 86, 70, 52, 195, 1.32) + place(egSkull(sub(r)), 98, 132, 417, 195, 1.85);
  out += mirror(place(egBook(0, 64, 6.5, 30, sub(r)) + binding(0, 6.5, 30, 0, 0), 0, 64, 19, 196, 1.6)
    + place(egBook(0, 64, 6, 27, sub(r), 2, 5) + binding(0, 6, 27, 5, 2), 0, 64, 30, 196, 1.6));
  return out;
}

// A small clock with a winding ring and a flask of red ink. Both have their
// origin at the foot and the same grip, 37 units above the counter.
function clock() {
  return cut('M-8 -8l-3 7M8 -8l3 7', 3)
    + '<circle cy="-36" r="4.2" fill="none" stroke="' + PRINT + '" stroke-width="2.2"/>'
    + shape('M-3 -35h6v5h-6Z', gold)
    + '<circle cy="-18" r="15.6" fill="' + gold + '" stroke="' + PRINT + '" stroke-width="1.2"/>'
    + '<circle cy="-18" r="13" fill="' + LEAF + '" stroke="' + PRINT + '" stroke-width=".8"/>'
    + repeat(60, i => `<g transform="rotate(${6 * i} 0 -18)">${cut(i % 5 ? 'M0 -30v1' : 'M0 -30v2.8', i % 5 ? .36 : 1)}</g>`)
    + cut('M-5 -23L0 -18L7 -25', 1.25)
    + '<g id="seconds">' + cut('M0 -27v12', .52, '#913426') + '</g><circle cy="-18" r="1.4" fill="' + PRINT + '"/>';
}

function bottle() {
  return shape('M-4 -29l-2 -11h12l-2 11Z', gold)
    + cut('M-3 -39l1 8M1 -40v8M3 -39l-1 8', .53)
    + shape('M-6 -33h12v4H4v4l10 8v12l-4 5h-20l-4 -5v-12l10 -8v-4h-2Z', LEAF, 1.05)
    + shape('M-12 -16q12 2 24 0v11l-3 3H-9l-3 -3Z', '#943b27', .5)
    + cut('M-9 -3l-1 -12l7 -9M8 -2l2 -13l-7 -9M-6 -29h12M-5 -26h10', .72)
    + cut('M-7 -11v5M-9 -18l4 -4', 1.22, LEAF)
    + shape('M0 -15l5 6l-5 6l-5 -6Z', gold)
    + solid('M0 -12l2 3l-2 3l-2 -3Z', PRINT);
}

function stand(x: number, price: number) {
  return `<g transform="${at(x, 189)}">`
    + shape('M-29 21L-24 -4H24L29 21Z', PRINT)
    + shape('M-29 0h58v4h-58Z') + cut('M-28 19H28M-25 6h50', .7, gold)
    + shape('M-15 4L-18 23H18L15 4Z', LEAF)
    + cut('M-14 6h28M-15 21h30', .45)
    + txt(0, 18.5, '$' + price, { italic: true, anchor: 'middle', size: 13 }) + '</g>';
}

function counter() {
  const r = seeded('display');
  let out = shape('M10 193H470V310H10Z');
  out += toneRows(rowsBetween(194, 307, 1.4, 2.3, r), 12, 468, (x, y) => y < 215 ? .32 : .65 + .2 * Math.sin(x / 37), { r, max: .84 });
  out += cut('M12 215H468M12 221H468M12 305H468', 1.65) + cut('M12 217H468M12 227H468M12 302H468');
  out += mirror(ruled(20, 233, 65, 63, { double: true, inset: 3 }) + cut('M28 288v-47h49', .9)
    + shape('M43 259l9 -8l9 8l-9 8Z', gold) + cut('M52 259a8 8 0 1 0 .1 0', 1.6));
  out += stand(126, 6) + stand(354, 4);
  // The name is part of the counter front, just above the baize.
  out += hatchShadow(95, 242, 290, 55, r, 2.5)
    + ruled(95, 242, 290, 55, { fill: MARK, width: 1.2, double: true, inset: 2.6 })
    + mirror(cut('M102 250h.1M102 289h.1', 2.5)
      + shape('M102 269l8 -8l8 8l-8 8Z', PRINT) + cut('M107 269h6M110 266v6', .8, LEAF));
  out += mirror(cut('M118 250h94q15 0 23 3M118 289h94q15 0 23 -3', .45)
    + solid('M221 249q9 -5 14 2q-9 -3 -14 -2M221 290q9 5 14 -2q-9 3 -14 2', PRINT))
    + shape('M236 250l4 -2.8l4 2.8l-4 2.8Z M236 289l4 -2.8l4 2.8l-4 2.8Z', gold);
  out += '<g id="title">' + txt(240, 284, 'NINEFOLD', { font: FONT.fellSc, size: 36, ls: 2.15, anchor: 'middle' }) + '</g>';
  return out;
}

/** Reuse the very pieces and desk cuts that appear when the film gives way to the study. */
function table() {
  const source = new DOMParser().parseFromString(egStudyScene(EG_STUDY_STONES), 'image/svg+xml');
  const object = (name: string) => {
    const g = source.querySelector(`[data-toy="${name}"]`)!;
    return place(g.outerHTML, 0, 0, 0, 0, 1 / EG_K);
  };
  const r = seeded('playing-table');
  return shape('M12 309H468V490H12Z')
    + toneRows(rowsBetween(310, 490, 1.6, 2.8, r), 12, 468, (x, y) => .28 + .45 * smooth(60, 224, Math.abs(x - 240)) + .36 * smooth(330, 309, y), { r, max: .74 })
    + cut('M12 343H468M12 411H468M12 469H468', .65)
    + place(object('board') + place(source.querySelector('.study-stones')!.outerHTML, 0, 0, 0, 0, 1 / EG_K), 240, 186, 240, 314, 1.78)
    + place(source.querySelector('.study-folio')!.outerHTML, 158 * EG_K, 268 * EG_K, 83, 484, .49)
    + place(object('quill'), 166, 197, 82, 370, 1.18)
    + place(object('candle'), 410, 236, 413, 409, 1.38)
    + place(object('moth'), 430, 157, 442, 326, 1.1)
    + place(object('purse'), 435, 270, 439, 463, 1.37)
    + coin(393, 451, 8) + coin(409, 470, 7);
}

function build() {
  const keeper = egKeeper().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  document.body.innerHTML = `<svg id="stage" viewBox="0 0 480 270" color="${PRINT}" stroke-linejoin="round">
    <rect width="480" height="270" fill="${LEAF}"/>
    <g id="print">
      ${foxing(rand(11), 480, 270)}
      <rect x="4.5" y="4.5" width="471" height="261" rx="3" fill="${MARK}" stroke="${PLATE_EDGE}" stroke-width=".55"/>
      <clipPath id="plate"><rect x="14" y="17" width="452" height="235"/></clipPath>
      <g clip-path="url(#plate)"><g id="camera">
        ${room()}
        <g id="keeper">
          ${solid('M174 199Q180 163 240 163Q300 163 306 199Z', PRINT)}
          ${place(keeper, 160, 152, 240, 123, .41)}</g>
        ${counter()}
        <g id="left"></g><g id="right"></g>
        <g id="clock">${clock()}</g><g id="bottle">${bottle()}</g>
        <g id="fingers"></g>
        ${table()}
      </g></g>
      ${ruled(14, 17, 452, 235, { width: .95 })}
      ${txt(466, 13, 'Pl. III.', { anchor: 'end', italic: true, size: 6 })}
      ${txt(16, 262, 'The Workshop, after dark.', { italic: true, size: 5.6 })}
    </g></svg>`;
}

const mix = (a: number, b: number, f: number) => a + f * (b - a);
const pulse = (t: number, center: number, half: number) => 1 - smooth(0, half, Math.abs(t - center));

/** Local x runs outwards from his waist. Each object hangs from its grip
 * through the lift and set-down. The fingers let go before the sleeve retreats. */
function offer(t: number, item: 'clock' | 'bottle', side: number, shoulder: Pt) {
  const { lift, land } = cue[item];
  const u = Math.max(0, Math.min(1, (t - lift) / (land - lift)));
  const carry = smooth(0, 1, u);
  const x = mix(29, 114, carry);
  const y = mix(210, 189, carry) - 32 * Math.sin(Math.PI * u) ** 2;
  const turn = item === 'clock' ? cue.wind.reduce((v, beat) => v + 9 * pulse(t, beat, .16), 0) : 0;
  const sway = 4 * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u);
  move(item, `${at(240 + side * x, y - 37)} rotate(${side * sway}) translate(0 37)`);

  const reach = smooth(lift - (item === 'clock' ? 1.55 : .79), lift - (item === 'clock' ? 1.09 : .18), t);
  const retreat = smooth(land + .16, land + .92, t);
  const grasp = reach - retreat;
  const open = 1 - smooth(.6, 1, reach) + smooth(land, land + .24, t);
  const hx = mix(54, x, grasp);
  const hy = mix(201, y - 37, grasp) - 18 * Math.sin(Math.PI * grasp);
  const wrist = pt(hx + 16, hy + 1);
  // The elbow stays outside the wrist, turning out as the forearm rises.
  const elbow = pt(85 + 48 * carry * grasp, 190 + (hy - 201) * .23);
  const arm = `M${shoulder.x} ${shoulder.y}Q${elbow.x - 2} ${shoulder.y - 4} ${elbow.x} ${elbow.y}`;
  const sleeve = `M${elbow.x} ${elbow.y}Q${elbow.x + 3} ${elbow.y + 5} ${wrist.x} ${wrist.y}`;
  const local = `translate(240 0) scale(${side} 1)`;
  const hand = `${local} ${at(hx, hy)} rotate(${turn})`;
  $(side < 0 ? 'left' : 'right').innerHTML =
    `<g transform="${local}">${cut(arm, 23)}${cut(sleeve, 20)}
      ${cut(`M${elbow.x} ${elbow.y}l-4 -2m4 5l-5 -2`, .68, gold)}
      ${cut(`M${elbow.x + 3} ${elbow.y + 5}l-5 1m6 1l-6 1`, .52, gold)}
    </g><g transform="${hand}">
      ${shape('M21 -8L22 9L13 10L11 -8Z', gold)}
      ${cut('M13 -7l2 16M17 -7l2 16', .83)}
      ${shape('M13 -7Q4 -13 -4 -9Q-12 -7 -11 1Q-9 6 -4 3L1 2Q3 9 14 8Z', PRINT)}
      ${cut('M11 -8Q-9 -16 -11 0', .52, gold)}
    </g>`;
  return `<g transform="${hand}">` + repeat(3, i => {
    const len = 6 - i * 1.2 + 4 * open;
    return `<g transform="translate(${i * 2} ${i * 3.8 - 4}) rotate(${open * (7 - 5 * i)})">`
      + shape(`M7 -2H-${len}q-4 1 -1 4Q-2 4 7 2`, PRINT, .48)
      + cut(`M-${len} -2q-3 1 0 4q4 1 9 .3`, .59, gold) + '</g>';
  }) + '</g>';
}

function render(elapsed: number) {
  // Keep the performance on its own clock, including the quiet motion of
  // his head and the lamps as they come into view before the first reach.
  const t = elapsed - cue.opening.duration;
  const approach = smooth(cue.opening.panStart, cue.opening.duration, elapsed);
  const pan = smooth(cue.pan[0], cue.pan[1], t);
  move('camera', at(0, 155 * (1 - approach) - 220 * pan));
  $('title').setAttribute('opacity', String(smooth(cue.title[0], cue.title[1], t)));
  $('print').setAttribute('opacity', String(smooth(0, cue.opening.fadeIn, elapsed) * (1 - smooth(cue.fade, cue.duration, t))));

  const left = smooth(cue.clock.lift - .3, cue.clock.land - .24, t) - smooth(cue.clock.land, 3.7, t);
  const right = smooth(cue.bottle.lift - .2, cue.bottle.land - .26, t) - smooth(cue.bottle.land + .12, 6.48, t);
  const lean = right - left;
  const look = -.50 - .54 * left + 1.03 * smooth(3.06, 3.52, t)
    + .49 * right - .53 * smooth(5.7, 6.2, t);
  const nod = pulse(t, cue.clock.land, .34) + pulse(t, cue.bottle.land, .4);
  const breath = 1.2 * Math.sin(2.7 * t);
  move('keeper', at(lean * 13, breath));
  document.querySelector('#keeper .trader-head')!.setAttribute('transform',
    `${at(lean * 8, 5 * nod + 2 * Math.sin(4 * t))} rotate(${lean * 8 + 1.6 * Math.sin(3.8 * t)} 160 237)`);
  const blink = [-1.63, 1.42, 3.29, 5.86].reduce((v, at) => v + pulse(t, at, .12), 0);
  for (const eye of document.querySelectorAll<SVGGElement>('#keeper .eye')) {
    // The eyelid slides over the eye behind a rigid monocle.
    eye.querySelector<SVGGElement>('.lid')!.style.transform = `scaleY(${blink})`;
    eye.querySelector('.pupil')!.setAttribute('transform', at(8 * look, 8.2 - 4 * Math.abs(lean)));
  }
  const winding = cue.wind.reduce((v, beat) => v + smooth(beat - .16, beat, t), 0);
  move('seconds', `rotate(${winding * 28 + Math.max(0, Math.floor((t - cue.clock.lift) * 2)) * 6} 0 -18)`);
  $('fingers').innerHTML = offer(t, 'clock', -1, pt(51 - lean * 13, 177 + breath))
    + offer(t, 'bottle', 1, pt(51 + lean * 13, 177 + breath));
  document.querySelectorAll('.eg-flame').forEach((el, i) => {
    el.setAttribute('transform', `skewX(${3 * Math.sin(t * 3.5 + i) + 2 * Math.sin(t * 5.8 + i)})`);
  });
}

declare global {
  interface Window { render: (t: number) => void; ready: Promise<void>; DURATION: number }
}

window.DURATION = cue.opening.duration + cue.duration;
window.render = render;
window.ready = (async () => {
  build();
  await document.fonts.ready;
  render(0);
})();
