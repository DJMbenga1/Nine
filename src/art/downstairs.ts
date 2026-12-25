import { ENGRAVED } from '../edition';
import { trader } from './den';
import { egKeeper } from './engraved/plates/workshop';
import { M, castBell, cutout, numeral, quadPts, rectPath, seed, shadeIn } from './bellwork';
import { curve, lines, n2, poly, pt, toneLines } from './ink';
import { INK } from './palette';
import type { Rand } from './rough';
import type { Counter } from '../practitioner';

/**
 * Downstairs: the Workshop's other half, under the study's floor. The boards are overhead with the
 * study's light coming between them, and now and then somebody's feet. The plant's roots have come
 * through. The ninth bell hangs on the cord that goes up to the empty hook. There is a cabinet of small
 * drawers, a table with a good lens, his counter, and another counter with a chair drawn up to it.
 */

const W = 1600;
const H = 900;
/** The cabinet's drawers: nine across and nine down. */
const CAB = { x: 1010, y: 214, w: 324, h: 420 };

function wall(r: Rand): string {
  const floor = 650;
  let courses = '';
  for (let y = 150; y < floor; y += 62) {
    courses += `M0 ${y}H${W}`;
    for (let x = ((y / 62) % 2) * 70 - 40; x < W; x += 140) courses += `M${n2(x + r() * 16)} ${y}v62`;
  }
  const base = ENGRAVED ? M.paper : '#1d1611';
  const dusk = (x: number, y: number) => 0.32 + 0.55 * Math.min(1, Math.hypot((x - 760) / 820, (y - 430) / 520)) - (y < 130 ? 0 : 0.12);
  return `<rect width="${W}" height="${H}" fill="${base}"/>
    ${lines(courses, 1.4, M.line, ` opacity="${ENGRAVED ? 0.4 : 0.8}"`)}
    <g color="${M.line}" opacity="${ENGRAVED ? 0.62 : 0.6}">${toneLines([0, 100, W, floor - 100], 90, 7, dusk, { r, max: 2.2, step: 14 })}</g>
    <rect y="${floor}" width="${W}" height="${H - floor}" fill="${ENGRAVED ? M.board : '#241a12'}"/>
    ${lines(`M0 ${floor}H${W}`, 3, M.line)}${lines('M0 690H1600M0 742H1600M0 812H1600M260 650L150 900M560 650L510 900M820 650L830 900M1100 650L1180 900M1390 650L1540 900', 1.3, M.line, ' opacity="0.6"')}`;
}

/** The study's floor from beneath. */
function overhead(r: Rand): string {
  const light = ENGRAVED ? M.leaf : INK.gilt;
  let boards = '';
  let grain = '';
  for (let i = 0; i < 3; i++) {
    const y = i * 34;
    boards += cutout(rectPath(-4, y - 4, W + 8, 30), M.board, 1.4);
    for (let x = 20; x < W; x += 74) grain += `M${n2(x + r() * 40)} ${n2(y + 5 + r() * 14)}q${n2(20 + r() * 30)} ${n2(r() * 4 - 2)} ${n2(50 + r() * 60)} 0`;
  }
  const gaps = [28, 62].map((y) => `<rect y="${y}" width="${W}" height="3.4" fill="${light}"/>`).join('');
  const joists = Array.from({ length: 7 }, (_, i) => {
    const x = 70 + i * 238;
    return cutout(rectPath(x, 66, 52, 62), M.wood, 2) + shadeIn(quadPts(x + 30, 66, 22, 62), 90, 4, r, 1);
  }).join('');
  const shafts = [250, 520, 905, 1190].map((x, i) => `<path d="M${x} 66h34L${x + 120 - i * 34} 640H${x - 60 - i * 20}Z" fill="${ENGRAVED ? M.leaf : INK.gilt}" opacity="${ENGRAVED ? 0.42 : 0.06}"/>`).join('');
  const foot = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="38" ry="5" fill="${M.line}"/>`;
  return `${shafts}${boards}${lines(grain, 0.9, M.line, ' opacity="0.5"')}${gaps}
    <g class="treads">${[0, 1, 2, 3, 4, 5].map((i) => `<g class="tread" style="--n:${i}">${foot(330 + i * 150, i % 2 ? 30 : 64)}</g>`).join('')}</g>${joists}
    ${lines(`M0 128H${W}`, 2.4, M.line, ' opacity="0.7"')}`;
}

/** The study's plant has gone on growing. */
function roots(x: number, r: Rand, reach: number): string {
  let thick = '';
  let thin = '';
  for (let i = 0; i < 8; i++) {
    const a = x + (i - 3.5) * 12;
    const end = pt(a + (i - 3.5) * 12 + (r() - 0.5) * 30, 100 + reach * (0.45 + r() * 0.55));
    const mid = pt(a + (r() - 0.5) * 38, 100 + (end.y - 100) * 0.5);
    thick += curve([pt(a, 66), mid, end]);
    for (let k = 0; k < 4; k++) {
      const t = 0.35 + k * 0.17;
      const q = pt(a + (end.x - a) * t, 94 + (end.y - 94) * t);
      thin += `M${n2(q.x)} ${n2(q.y)}q${n2((r() - 0.5) * 24)} ${n2(8 + r() * 12)} ${n2((r() - 0.5) * 44)} ${n2(24 + r() * 20)}`;
    }
  }
  return lines(thick, 4.6, M.line) + lines(thick, 2.4, ENGRAVED ? M.brass : INK.vellum) + lines(thin, 1.3, ENGRAVED ? M.line : INK.vellum, ' opacity="0.8"');
}

function stair(r: Rand): string {
  let out = `<path d="M0 128H250V250L0 170Z" fill="${M.lamp}" opacity="${ENGRAVED ? 0.8 : 0.22}"/>`;
  for (let i = 0; i < 8; i++) {
    const x = i * 38 - 40;
    const y = 214 + i * 56;
    out += cutout(rectPath(x, y, 130, 13), M.wood, 1.8) + (i < 7 ? cutout(rectPath(x + 104, y + 13, 7, 43), M.board, 1) : '');
  }
  const rail = [pt(60, 130), pt(92, 130), pt(372, 652), pt(340, 652)];
  return out + cutout(poly(rail, true), M.wood, 2.2) + shadeIn(rail, 60, 7, r, 1);
}

function cabinet(r: Rand): string {
  const { x, y, w, h } = CAB;
  const cell = { w: (w - 28) / 9, h: (h - 40) / 9 };
  let drawers = '';
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const dx = x + 14 + col * cell.w;
      const dy = y + 22 + row * cell.h;
      const out = row === 5 && col === 3;
      const drop = out ? 7 : 0;
      if (out) drawers += cutout(rectPath(dx + 2, dy + 2, cell.w - 4, cell.h - 4), M.dark, 1);
      drawers += cutout(rectPath(dx + 2 - (out ? 2 : 0), dy + 2 + drop, cell.w - 4 + (out ? 4 : 0), cell.h - 4), out ? M.lamp : M.board, 1.2)
        + `<circle cx="${n2(dx + cell.w / 2)}" cy="${n2(dy + cell.h / 2 + drop + 3)}" r="2.8" fill="${M.brass}" stroke="${M.line}"/>`
        + lines(rectPath(dx + cell.w / 2 - 7, dy + 8 + drop, 14, 7), 0.8, M.line);
    }
  }
  return `<g class="below-cabinet" data-act="lost-things"><title>The Cabinet of Lost Things</title>
    ${cutout(rectPath(x, y, w, h), M.wood, 3)}${shadeIn(quadPts(x + w, y + 10, 34, h - 10), 45, 6, r, 1.2)}
    ${cutout(`M${x - 12} ${y}H${x + w + 12}L${x + w} ${y - 20}H${x}Z`, M.wood, 2.4)}${cutout(rectPath(x - 8, y + h, w + 16, 16), M.wood, 2.4)}${drawers}</g>`;
}

function keeper(r: Rand): string {
  const art = (ENGRAVED ? egKeeper() : trader()).replace('<svg ', '<svg x="500" y="264" width="312" height="370" ');
  // Over his coat, in his own drawing's units.
  const apron = `<g transform="translate(500 283.5) scale(0.975)">
    ${lines('M124 250Q118 238 126 229M204 250Q210 238 202 229', 7, M.line)}${lines('M124 250Q118 238 126 229M204 250Q210 238 202 229', 4, M.cloth)}
    ${cutout('M116 246Q164 256 212 246L232 372H94Z', M.cloth, 2.4)}${shadeIn([pt(196, 250), pt(212, 246), pt(232, 372), pt(200, 372)], 80, 5, r, 1)}
    ${cutout('M132 300H196V340Q164 350 132 340Z', M.cloth, 1.6)}${lines('M150 300V280M150 280l-5 -9M150 280l5 -9M172 302V276', 3, M.line)}</g>`;
  return `<g class="below-keeper">${art}${apron}</g>`;
}

function counter(x: number, y: number, w: number, h: number, r: Rand): string {
  let panels = '';
  const n = Math.round(w / 110);
  for (let i = 0; i < n; i++) panels += rectPath(x + 14 + (i * (w - 20)) / n, y + 34, (w - 20) / n - 12, h - 48);
  return cutout(rectPath(x, y + 18, w, h - 18), M.wood, 2.6) + shadeIn(quadPts(x, y + 18, w, 16), 0, 4, r, 1.2) + lines(panels, 1.6, M.line)
    + cutout(rectPath(x - 14, y, w + 28, 20), M.board, 2.6);
}

/** The other counter, and the chair drawn up to it: a little farther out than it was. */
function other(visits: number, r: Rand, post: Counter): string {
  // Once it has been taken it stands well out, and stays there.
  const out = post === 'open' ? 96 : Math.min(9, Math.max(0, visits - 1)) * 9;
  const x = 402 + out;
  const chair = `<g class="below-chair" data-out="${out}">
    ${lines(`M${x + 10} 760L${x - 2} 858M${x + 74} 760L${x + 88} 858M${x + 22} 760L${x + 18} 838M${x + 66} 760L${x + 72} 838`, 8, M.line)}
    ${cutout(rectPath(x + 4, 598, 11, 152), M.wood, 2.2)}${cutout(rectPath(x + 73, 598, 11, 152), M.wood, 2.2)}
    ${[616, 654, 692].map((y) => cutout(`M${x + 14} ${y}Q${x + 44} ${y - 9} ${x + 74} ${y}v17Q${x + 44} ${y + 9} ${x + 14} ${y + 17}Z`, M.board, 1.8)).join('')}
    ${cutout(`M${x - 4} 748H${x + 92}L${x + 98} 768H${x - 10}Z`, M.red, 2.4)}</g>`;
  const things = post === 'letter' || post === 'back' || post === 'chair'
    ? `<g class="below-post">${cutout('M216 632H270V662H216Z', M.lamp, 2)}${lines('M216 632L243 651L270 632', 1.8, M.line)}</g>`
    : post === 'open' ? cutout('M212 654H276L284 662H204Z', M.board, 1.8) + lines('M222 657H266M218 660H271', 1, M.line)
      + [[222, M.red], [244, M.brass], [264, M.red]].map(([x, fill]) => `<ellipse cx="${x}" cy="652" rx="6" ry="4" fill="${fill}" stroke="${M.line}" stroke-width="1.4"/>`).join('') : '';
  return `<g class="below-other" data-act="other-counter"><title>The other counter</title>
    ${counter(60, 662, 330, 170, r)}
    ${cutout('M150 662V640H214V662Z', M.leaf, 1.6)}${lines('M158 648H206M158 654H194', 1.2, M.line)}
    ${cutout('M280 662q-14 0 -14 -14h36q0 14 -14 14Z', M.brass, 1.6)}${things}${chair}</g>`;
}

function examination(r: Rand): string {
  const top = [pt(790, 716), pt(1392, 716), pt(1470, 838), pt(724, 838)];
  const sheet = (x: number, y: number, w: number, h: number, turn: number, body = '') =>
    `<g transform="rotate(${turn} ${x + w / 2} ${y + h / 2})">${cutout(rectPath(x, y, w, h), M.leaf, 1.6)}${body}</g>`;
  return `<g class="below-table" data-act="examination"><title>The examination table</title>
    ${lines('M770 846V900M1424 846V900', 18, M.line)}
    ${cutout('M724 838H1470V858H724Z', M.wood, 2.6)}${cutout(poly(top, true), ENGRAVED ? M.green : INK.verdigris, 2.8)}
    ${shadeIn([pt(1240, 716), pt(1392, 716), pt(1470, 838), pt(1290, 838)], 35, 8, r, 1)}
    ${sheet(890, 742, 112, 66, -7, lines('M906 758h66M906 770h78M906 782h52', 1.4, M.line))}
    ${sheet(1024, 734, 84, 80, 5, lines('M1036 746h60v56h-60ZM1048 757h36v34h-36ZM1057 766h18v16h-18Z', 1.5, M.line))}
    ${cutout('M1196 826V726q0 -16 -16 -16h-26', 'none', 7)}${cutout('M1196 826V726q0 -16 -16 -16h-26', 'none', 3)}
    ${cutout('M1160 826h72v10h-72Z', M.brass, 1.8)}
    <ellipse cx="1124" cy="714" rx="42" ry="17" fill="${ENGRAVED ? M.leaf : '#77baf1'}" fill-opacity="${ENGRAVED ? 0.7 : 0.25}" stroke="${M.line}" stroke-width="8"/>
    <ellipse cx="1124" cy="714" rx="42" ry="17" fill="none" stroke="${M.brass}" stroke-width="4"/></g>`;
}

/** `more` holds what a later mystery puts behind him and on his counter. */
export function downstairsScene(visits: number, at: Counter = 'bare', more: { behind?: string; counter?: string } = {}): string {
  const r = seed('downstairs');
  const candle = `<g>${ENGRAVED ? '' : `<circle cx="452" cy="540" r="190" fill="${INK.gilt}" opacity="0.05"/><circle cx="452" cy="540" r="110" fill="${INK.gilt}" opacity="0.07"/>`}
    ${cutout('M443 604V556h18v48Z', M.leaf, 1.8)}<path class="below-flame" d="M452 554q-13 -12 0 -36q13 24 0 36Z" fill="${M.lamp}" stroke="${M.line}" stroke-width="1.6"/></g>`;
  return `<svg class="below-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-engraved="">
    ${wall(r)}${overhead(r)}${roots(1430, r, 330)}${roots(420, r, 190)}${stair(r)}${cabinet(r)}
    ${lines('M905 66V296', 2.6, ENGRAVED ? M.line : INK.vellum)}
    <g class="below-bell" data-act="ninth-bell"><title>Ring the bell</title><g class="swing" style="transform-origin:905px 290px">${castBell(905, 300, 104, r)}${numeral(905, 366, 'IX', 26)}</g><rect x="845" y="280" width="120" height="140" fill="transparent"/></g>
    ${more.behind ?? ''}${keeper(r)}${candle}${counter(430, 600, 520, 112, r)}${more.counter ?? ''}${other(visits, r, at)}${examination(r)}
  </svg>`;
}
