/*
 * Workshop concepts: four Workshops unlike the one in the game, each its own place, drawn with the
 * game's inks and art and real rule text, for choosing a direction before one is built. Dev only; not
 * part of the game's build.
 *
 *   /concepts/workshop.html?c=orrery     The Orrery: the wares orbit the coming Measure in an observatory
 *   /concepts/workshop.html?c=window     After Hours: outside his pawnshop window, in the rain
 *   /concepts/workshop.html?c=spread     The Reading: a fortune-teller's spread, seen from above
 *   /concepts/workshop.html?c=automaton  The Mechanical Magus: a coin-op cabinet at the fair
 *
 * One type system for all four: the Fell's small capitals name things, Garamond says what they do,
 * Bodoni counts money, and his hand is kept for what he says.
 */
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/bodoni-moda/700.css';
import '@fontsource/caveat/600.css';
import '../src/style.css';
import './workshop.css';
import { INK, coinStack, cushion, grabHand, installTextures, pouch, punchDie, relicMedallion, serviceTicket, stencilPlate, stoneSvg, trader } from '../src/art';
import { hatch, jit, rand, roughCircle, roughLine, roughPoly, type Rand } from '../src/art/rough';
import { rarityMark } from '../src/art/sigils';
import { ENGRAVING_DEFS, PRICES, RELIC_DEFS, SERVICE_DEFS, STONE_DEFS, relicPrice } from '../src/game/defs';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import type { IntrinsicId, Rarity, RelicId } from '../src/game/types';
import { kindIcon } from '../src/omenview';

installTextures();

interface Ware {
  kind: string;
  where: string;
  name: string;
  rarity: Rarity | null;
  rule: string;
  price: number;
  verb: string;
  art: string;
  extra?: boolean;
}

const W = 1440;
const H = 900;
const PURSE = 13;

const pearlId = (Object.keys(INTRINSIC_DEFS) as IntrinsicId[]).find((id) => INTRINSIC_DEFS[id].name === 'Pearl') ?? 'stone';
const pearl = INTRINSIC_DEFS[pearlId];

function relicWare(id: RelicId, extra = false): Ware {
  const def = RELIC_DEFS[id];
  return {
    kind: extra ? 'Extra relic' : 'Relic', where: 'hangs on your rack', name: def.name, rarity: def.rarity,
    rule: def.effect, price: relicPrice(id), verb: 'Buy', art: relicMedallion(id, extra ? 5 : 1), extra,
  };
}

/** A visit after Measure II. The two relics carry the longest rules in the game, the worst case for any reading. */
const PEARL: Ware = {
  kind: 'Stone', where: 'joins your bag', name: pearl.name, rarity: pearl.rarity,
  rule: `<i class="swatch red">Red</i>, base 10. ${pearl.ability}`, price: 5, verb: 'Buy',
  art: `<span class="cushioned">${cushion(3)}${stoneSvg({ color: 'red', type: 'ordinary', intrinsic: pearlId, rarity: pearl.rarity, baseValue: 10 })}</span>`,
};
const PACT = relicWare('threefold-pact');
const GOLDEN: Ware = {
  kind: 'Inscription', where: 'cut into a stone', name: STONE_DEFS.golden.name, rarity: null,
  rule: STONE_DEFS.golden.ability, price: PRICES.stone, verb: 'Choose a stone', art: punchDie('golden', 2),
};
const ROYAL: Ware = {
  kind: 'Engraving', where: 'cut into a point', name: ENGRAVING_DEFS.royal.name, rarity: null,
  rule: ENGRAVING_DEFS.royal.effect, price: ENGRAVING_DEFS.royal.price, verb: 'Choose a point', art: stencilPlate('royal', 3),
};
const CROOKED = relicWare('the-crooked-rule', true);
const CULL: Ware = {
  kind: 'Service', where: 'every visit', name: SERVICE_DEFS.cull.name, rarity: null,
  rule: SERVICE_DEFS.cull.effect, price: SERVICE_DEFS.cull.price, verb: 'Choose a stone', art: serviceTicket('cull', 7),
};
const WARES = [PEARL, PACT, GOLDEN, ROYAL, CROOKED, CULL];

const NEXT = {
  measure: 'III',
  heading: 'A minor Affliction',
  marks: [
    { icon: kindIcon('seal', 'jade'), name: 'Jade Seal' },
    { icon: kindIcon('seal', 'ancient'), name: 'Ancient Seal' },
    { icon: kindIcon('unstable'), name: 'Instability ×2' },
  ],
};

const sum = (n: number, cls = '') => `<b class="sum ${cls}">$${n}</b>`;
const key = (label: string, cls = '') => `<button type="button" class="key ${cls}"><span>${label}</span></button>`;
const rarityTag = (ware: Ware) => ware.rarity
  ? `<span class="rtag r-${ware.rarity}">${rarityMark(ware.rarity)}${ware.rarity}</span>`
  : `<span class="rtag">${ware.where}</span>`;
const short = (price: number) => (price > PURSE ? `<em class="short">short $${price - PURSE}</em>` : '');
const marks = (cls = '') => `<ul class="omen-marks ${cls}">${NEXT.marks.map((mark) => `<li>${mark.icon}<span>${mark.name}</span></li>`).join('')}</ul>`;
const pt = (n: number) => n.toFixed(1);

/** The full reading of one ware, the same words in every Workshop: its kind, its name, what it does, its price. */
function reading(ware: Ware, cls: string, withArt = true): string {
  return `<article class="reading ${cls}">
      <p class="reading-kind"><span>${ware.kind}</span>${rarityTag(ware)}</p>
      <h2>${ware.name}</h2>
      ${withArt ? `<span class="reading-art">${ware.art}</span>` : ''}
      <p class="reading-rule">${ware.rule}</p>
      <footer>${sum(ware.price, 'big')}${short(ware.price)}${key(ware.verb, 'gilt')}</footer>
    </article>`;
}

/* ───────────── I. The Orrery ───────────── */

function starfield(r: Rand, count: number, top = 0, bottom = H): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = r() * W;
    const y = top + r() * (bottom - top);
    const big = r() < 0.06;
    out += big
      ? `<path d="M${pt(x)} ${pt(y - 6)} L${pt(x + 1.6)} ${pt(y - 1.6)} L${pt(x + 6)} ${pt(y)} L${pt(x + 1.6)} ${pt(y + 1.6)} L${pt(x)} ${pt(y + 6)} L${pt(x - 1.6)} ${pt(y + 1.6)} L${pt(x - 6)} ${pt(y)} L${pt(x - 1.6)} ${pt(y - 1.6)} Z" fill="${INK.gilt}"/>`
      : `<circle cx="${pt(x)}" cy="${pt(y)}" r="${pt(0.6 + r() * 1.3)}" fill="${r() < 0.7 ? INK.bone : INK.gilt}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  }
  return out;
}

function orrery(): string {
  const r = rand(11);
  const C = { x: 560, y: 470 };
  const tilt = (-8 * Math.PI) / 180;
  const rings = [[210, 96], [345, 158], [472, 218]] as const;
  const at = (ring: number, deg: number) => {
    const [rx, ry] = rings[ring];
    const t = (deg * Math.PI) / 180;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    return { x: C.x + x * Math.cos(tilt) - y * Math.sin(tilt), y: C.y + x * Math.sin(tilt) + y * Math.cos(tilt) };
  };
  const places: { ware: Ware; ring: number; deg: number; focus?: boolean }[] = [
    { ware: PEARL, ring: 0, deg: 180 },
    { ware: GOLDEN, ring: 0, deg: 0 },
    { ware: ROYAL, ring: 1, deg: 118 },
    { ware: PACT, ring: 1, deg: 298, focus: true },
    { ware: CROOKED, ring: 2, deg: 207 },
    { ware: CULL, ring: 2, deg: 35 },
  ];
  const ringPaths = rings.map(([rx, ry], i) => `<ellipse cx="${C.x}" cy="${C.y}" rx="${rx}" ry="${ry}" transform="rotate(-8 ${C.x} ${C.y})" fill="none" stroke="${INK.lacquer}" stroke-width="9"/>
      <ellipse cx="${C.x}" cy="${C.y}" rx="${rx}" ry="${ry}" transform="rotate(-8 ${C.x} ${C.y})" fill="none" stroke="${INK.brass}" stroke-width="4"/>
      <ellipse cx="${C.x}" cy="${C.y}" rx="${rx}" ry="${ry}" transform="rotate(-8 ${C.x} ${C.y})" fill="none" stroke="${INK.gilt}" stroke-width="1" stroke-dasharray="2 ${10 + i * 4}"/>`).join('');
  const focus = places.find((place) => place.focus)!;
  const arm = at(focus.ring, focus.deg);
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const b = a + Math.PI / 18;
    const c = a - Math.PI / 18;
    return `<path d="M${pt(C.x + Math.cos(c) * 84)} ${pt(C.y + Math.sin(c) * 84)} L${pt(C.x + Math.cos(a) * (i % 2 ? 104 : 118))} ${pt(C.y + Math.sin(a) * (i % 2 ? 104 : 118))} L${pt(C.x + Math.cos(b) * 84)} ${pt(C.y + Math.sin(b) * 84)} Z" fill="${i % 2 ? INK.brass : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`;
  }).join('');
  // A constellation, top left, under what you carry.
  const constellation = (x: number, y: number, n: number, seed: number) => {
    const q = rand(seed);
    const pts = Array.from({ length: n }, (_, i) => ({ x: x + i * 22 + jit(q) * 8, y: y + jit(q) * 14 }));
    return `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${pt(p.x)} ${pt(p.y)}`).join(' ')}" stroke="${INK.vellum}" stroke-width="1" opacity="0.5" fill="none"/>${pts.map((p) => `<circle cx="${pt(p.x)}" cy="${pt(p.y)}" r="2.6" fill="${INK.gilt}"/>`).join('')}`;
  };
  const sky = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="${INK.lapis}"/>
      ${starfield(r, 260)}
      <path d="${roughCircle(1290, 150, 210, r, 2, 40)}" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.25"/>
      <path d="${roughCircle(1290, 150, 290, r, 2, 40)}" fill="none" stroke="${INK.vellum}" stroke-width="1" opacity="0.18" stroke-dasharray="3 9"/>
      ${constellation(52, 214, 5, 3)}
      <path d="M0 0 L70 0 Q40 450 70 900 L0 900 Z" fill="${INK.lacquer}"/>
      <path d="M70 0 Q40 450 70 900" fill="none" stroke="${INK.brass}" stroke-width="3"/>
      <path d="M${W} 0 L${W - 26} 0 Q${W - 12} 450 ${W - 26} 900 L${W} 900 Z" fill="${INK.lacquer}"/>
      <path d="M${C.x - 9} ${C.y} L${C.x + 9} ${C.y} L${C.x + 13} 812 L${C.x - 13} 812 Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="${roughPoly([{ x: C.x - 130, y: 842 }, { x: C.x - 20, y: 800 }, { x: C.x + 20, y: 800 }, { x: C.x + 130, y: 842 }, { x: C.x + 110, y: 852 }, { x: C.x, y: 822 }, { x: C.x - 110, y: 852 }], r, 1)}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="2.5"/>
      <path d="${roughCircle(C.x, 806, 20, r, 0.6, 16)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
      ${ringPaths}
      <path d="M${C.x} ${C.y} L${pt(arm.x)} ${pt(arm.y)}" stroke="${INK.lacquer}" stroke-width="11" stroke-linecap="round"/>
      <path d="M${C.x} ${C.y} L${pt(arm.x)} ${pt(arm.y)}" stroke="${INK.gilt}" stroke-width="5" stroke-linecap="round"/>
      ${rays}
      <circle cx="${C.x}" cy="${C.y}" r="86" fill="${INK.lacquer}" stroke="${INK.gilt}" stroke-width="4"/>
      <circle cx="${C.x}" cy="${C.y}" r="77" fill="none" stroke="${INK.brass}" stroke-width="1.5"/>
      <rect x="0" y="828" width="${W}" height="72" fill="${INK.umber}"/>
      <path d="M0 828 L${W} 828" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M0 834 L${W} 834" stroke="${INK.gilt}" stroke-width="1.5" opacity="0.5"/>
    </svg>`;
  const planets = places.map(({ ware, ring, deg, focus: on }) => {
    const p = at(ring, deg);
    return `<div class="planet${on ? ' focus' : ''}${p.y < C.y - 40 ? ' above' : ''}" style="left:${pt(p.x)}px;top:${pt(p.y)}px">
        <span class="planet-body">${ware.art}</span>
        <span class="planet-tag"><b>${ware.name}</b>${sum(ware.price)}</span>
      </div>`;
  }).join('');
  return `<div class="mk-stage orrery">
      ${sky}
      <div class="sun" style="left:${C.x}px;top:${C.y}px"><small>Measure</small><b>${NEXT.measure}</b><span>${NEXT.heading}</span></div>
      ${planets}
      <nav class="carry">${key('Bag <b>12</b>', 'small')}${key('Relics <b>3</b>', 'small')}${key('Studies', 'small')}</nav>
      <aside class="ephemeris">
        <p class="eyebrow-s">Ephemeris for Measure ${NEXT.measure}</p>
        <p class="eph-title">${NEXT.heading}</p>
        ${marks()}
        ${key('Inspect the board', 'small')}
      </aside>
      <div class="orrery-keeper">${trader()}</div>
      <p class="speech-s orrery-speech">Mind the rings. They are older than the stars they carry.</p>
      ${reading(PACT, 'chart')}
      <div class="rail-bar">
        <div class="purse-s">${coinStack(PURSE, 11)}<p>${sum(PURSE, 'big')}<span>in your purse</span></p></div>
        ${key(`Turn the heavens ${sum(2)}`)}
        ${key(`Set out for Measure ${NEXT.measure}`, 'gilt lever-s')}
      </div>
    </div>`;
}

/* ───────────── II. After Hours ───────────── */

function rain(r: Rand): string {
  let d = '';
  for (let i = 0; i < 420; i++) {
    const x = r() * (W + 200) - 100;
    const y = r() * H;
    const len = 14 + r() * 22;
    d += `M${pt(x)} ${pt(y)} l${pt(-len * 0.28)} ${pt(len)} `;
  }
  return `<path d="${d}" stroke="${INK.vellum}" stroke-width="1.2" opacity="0.3"/>`;
}

function shopWindow(): string {
  const r = rand(23);
  const SHOP = 1124; // where his building ends and the street opens
  const G = { x: 232, y: 214, w: 636, h: 482 }; // the glass of the window
  const col = G.w / 3;
  let cobbles = '';
  for (let row = 0; row < 4; row++) {
    const y = 806 + row * 26;
    for (let x = -20 + (row % 2) * 34; x < W + 40; x += 68) {
      cobbles += `<path d="${roughPoly([{ x, y }, { x: x + 60, y: y + 2 }, { x: x + 58, y: y + 22 }, { x: x + 2, y: y + 20 }], r, 2.4)}"/>`;
    }
  }
  const valance = Array.from({ length: 9 }, (_, i) => {
    const x0 = G.x + G.w - (i * G.w) / 9;
    return `Q${pt(x0 - G.w / 18)} ${G.y + 80} ${pt(x0 - G.w / 9)} ${G.y + 38}`;
  }).join(' ');
  const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs>
        <clipPath id="glass"><rect x="${G.x}" y="${G.y}" width="${G.w}" height="${G.h}"/></clipPath>
        <clipPath id="front"><rect x="0" y="34" width="${SHOP}" height="762"/></clipPath>
      </defs>
      <rect width="${W}" height="${H}" fill="${INK.lapis}"/>
      ${starfield(r, 110, 0, 430)}
      <path d="M1150 796 L1150 452 L1214 452 L1214 404 L1300 404 L1300 470 L1352 470 L1352 430 L1440 430 L1440 796 Z" fill="${INK.lacquer}" opacity="0.5"/>
      <rect x="1262" y="486" width="22" height="30" fill="${INK.gilt}" opacity="0.55"/>
      <rect x="0" y="34" width="${SHOP}" height="762" fill="${INK.lacquer}"/>
      <g clip-path="url(#front)"><path d="${hatch(0, 34, SHOP, 762, 0, 24, r, 0.9)}" stroke="${INK.umber}" stroke-width="1.5" opacity="0.6"/></g>
      <rect x="24" y="58" width="${SHOP - 48}" height="104" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="5"/>
      <rect x="36" y="70" width="${SHOP - 72}" height="80" fill="none" stroke="${INK.gilt}" stroke-width="2"/>
      <rect x="214" y="196" width="672" height="540" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="6"/>
      <rect x="${G.x}" y="${G.y}" width="${G.w}" height="${G.h}" fill="${INK.bone}"/>
      <g clip-path="url(#glass)">
        <path d="${hatch(G.x, G.y, G.w, G.h, 70, 16, r, 0.3)}" stroke="${INK.vellum}" stroke-width="1" opacity="0.4"/>
        <path d="M262 ${G.y + G.h} L392 ${G.y} L424 ${G.y} L294 ${G.y + G.h} Z M560 ${G.y + G.h} L668 ${G.y} L684 ${G.y} L576 ${G.y + G.h} Z" fill="${INK.vellum}" opacity="0.28"/>
      </g>
      <path d="M${G.x} ${G.y} L${G.x + G.w} ${G.y} L${G.x + G.w} ${G.y + 38} ${valance} Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${G.x} ${G.y} L${G.x + 54} ${G.y} Q${G.x + 30} ${G.y + 240} ${G.x + 40} ${G.y + G.h} L${G.x} ${G.y + G.h} Z M${G.x + G.w} ${G.y} L${G.x + G.w - 54} ${G.y} Q${G.x + G.w - 30} ${G.y + 240} ${G.x + G.w - 40} ${G.y + G.h} L${G.x + G.w} ${G.y + G.h} Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>
      <rect x="${G.x}" y="452" width="${G.w}" height="14" fill="${INK.verdigris}" stroke="${INK.lacquer}" stroke-width="2"/>
      <rect x="${G.x}" y="676" width="${G.w}" height="20" fill="${INK.verdigris}" stroke="${INK.lacquer}" stroke-width="2"/>
      <path d="M${G.x + col} ${G.y} L${G.x + col} ${G.y + G.h} M${G.x + col * 2} ${G.y} L${G.x + col * 2} ${G.y + G.h}" stroke="${INK.umber}" stroke-width="10"/>
      <path d="M${G.x + col} ${G.y} L${G.x + col} ${G.y + G.h} M${G.x + col * 2} ${G.y} L${G.x + col * 2} ${G.y + G.h}" stroke="${INK.lacquer}" stroke-width="2.5"/>
      <rect x="198" y="736" width="704" height="26" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="4"/>
      <rect x="916" y="196" width="180" height="610" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="6"/>
      <rect x="934" y="220" width="144" height="250" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="4"/>
      <rect x="934" y="494" width="144" height="286" fill="none" stroke="${INK.lacquer}" stroke-width="3"/>
      <rect x="948" y="508" width="116" height="258" fill="none" stroke="${INK.lacquer}" stroke-width="1.5" opacity="0.6"/>
      <circle cx="1076" cy="560" r="8" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
      <rect x="900" y="796" width="212" height="12" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${SHOP} 150 L1214 150" stroke="${INK.brass}" stroke-width="7"/>
      <path d="M${SHOP} 186 L1180 150" stroke="${INK.brass}" stroke-width="3"/>
      <path d="M1190 150 L1190 168 M1166 168 L1214 168 M1166 168 L1166 186 M1214 168 L1214 186 M1190 168 L1190 214" stroke="${INK.brass}" stroke-width="3"/>
      ${[[1166, 204], [1214, 204], [1190, 244]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="4"/><path d="M${x - 11} ${y - 7} q6 -7 13 -5" stroke="${INK.bone}" stroke-width="3" fill="none"/>`).join('')}
      <path d="M1424 800 L1424 268" stroke="${INK.lacquer}" stroke-width="9"/>
      <path d="M1424 800 L1424 268" stroke="${INK.umber}" stroke-width="3"/>
      <path d="M1400 262 L1448 262 L1440 222 L1408 222 Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M1396 222 L1452 222 L1424 198 Z" fill="${INK.lacquer}"/>
      <ellipse cx="1300" cy="846" rx="170" ry="34" fill="${INK.vellum}" opacity="0.14"/>
      <rect x="0" y="796" width="${W}" height="${H - 796}" fill="${INK.lacquer}"/>
      <g fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="3">${cobbles}</g>
      <path d="M0 797 L${W} 797" stroke="${INK.vellum}" stroke-width="3" opacity="0.55"/>
      <path d="M214 810 L886 810 L976 900 L124 900 Z" fill="${INK.vellum}" opacity="0.16"/>
      <path d="M1178 724 L1158 838 M1392 724 L1412 838" stroke="${INK.umber}" stroke-width="10" stroke-linecap="round"/>
      ${rain(r)}
    </svg>`;
  const places = [
    { ware: PEARL, x: G.x, y: 262, h: 190 },
    { ware: PACT, x: G.x + col, y: 262, h: 190, focus: true },
    { ware: GOLDEN, x: G.x + col * 2, y: 262, h: 190 },
    { ware: ROYAL, x: G.x, y: 466, h: 210 },
    { ware: CROOKED, x: G.x + col, y: 466, h: 210 },
    { ware: CULL, x: G.x + col * 2, y: 466, h: 210 },
  ];
  const wares = places.map(({ ware, x, y, h, focus }) => `<div class="pane${focus ? ' focus' : ''}${ware.extra ? ' extra' : ''}" style="left:${pt(x)}px;top:${y}px;width:${pt(col)}px;height:${h}px">
      <span class="pane-art">${ware.art}</span>
      <span class="pane-card"><b>${ware.name}</b>${sum(ware.price)}</span>
    </div>`).join('');
  return `<div class="mk-stage window">
      ${scene}
      <p class="fascia">Curios <i>·</i> Relics <i>·</i> Inscriptions</p>
      ${wares}
      <div class="door-glass"><div class="door-keeper">${trader()}</div></div>
      <p class="door-sign">Open<small>till the Ninth</small></p>
      <p class="speech-s window-speech">Come in out of the wet. Or don't, and point.</p>
      ${reading(PACT, 'board')}
      <aside class="playbill">
        <p class="bill-top">Tonight</p>
        <p class="bill-measure">Measure ${NEXT.measure}</p>
        <p class="bill-head">${NEXT.heading}</p>
        ${marks('bill-marks')}
        ${key('Inspect', 'small')}
      </aside>
      <div class="street-bar">
        <div class="purse-s">${coinStack(PURSE, 11)}<p>${sum(PURSE, 'big')}<span>in your purse</span></p></div>
        <nav class="carry">${key('Bag <b>12</b>', 'small')}${key('Relics <b>3</b>', 'small')}${key('Studies', 'small')}</nav>
        <span class="street-gap"></span>
        ${key(`Knock for more ${sum(2)}`)}
        <button type="button" class="key gilt fingerpost"><span>Walk on to Measure ${NEXT.measure}</span></button>
      </div>
    </div>`;
}

/* ───────────── III. The Reading ───────────── */

function spread(): string {
  const r = rand(41);
  const C = { x: 610, y: 470 };
  const zodiac = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 2 ? 532 : 520;
    return `<path d="M${pt(C.x + Math.cos(a) * r0)} ${pt(C.y + Math.sin(a) * r0)} L${pt(C.x + Math.cos(a) * 548)} ${pt(C.y + Math.sin(a) * 548)}" stroke="${INK.gilt}" stroke-width="2"/>`;
  }).join('');
  const fringe = Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2;
    return `<circle cx="${pt(C.x + Math.cos(a) * 590)}" cy="${pt(C.y + Math.sin(a) * 590)}" r="5" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.5"/>`;
  }).join('');
  const hand = (x: number, y: number, deg: number, flip = 1) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(2.3 ${2.3 * flip})">
      <path d="M-120 -24 L4 -24 L4 24 L-120 24 Z" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="2"/>
      <path d="M-6 -24 L6 -24 L6 24 L-6 24 Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2"/>
      ${grabHand(false, 9)}
      <circle cx="56" cy="-11" r="4" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="1.5"/>
      <circle cx="54" cy="9" r="4" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1.5"/>
    </g>`;
  // The rest of the deck, face down by his left hand: what a fresh deal is drawn from.
  const deck = [0, 1, 2, 3].map((i) => `<g transform="translate(${96 + i * 3} ${352 - i * 4}) rotate(${-12 + i * 3})">
      <rect x="-38" y="-58" width="76" height="116" rx="6" fill="${INK.lacquer}" stroke="${INK.gilt}" stroke-width="2"/>
      <rect x="-30" y="-50" width="60" height="100" rx="3" fill="none" stroke="${INK.brass}" stroke-width="1.2"/>
      <path d="M0 -38 L22 0 L0 38 L-22 0 Z" fill="none" stroke="${INK.gilt}" stroke-width="1.5"/>
      <circle cx="0" cy="0" r="6" fill="${INK.gilt}"/>
    </g>`).join('');
  const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="${INK.lacquer}"/>
      <circle cx="${C.x}" cy="${C.y}" r="604" fill="${INK.lacquer}"/>
      <circle cx="${C.x}" cy="${C.y}" r="596" fill="${INK.oxblood}"/>
      ${fringe}
      <circle cx="${C.x}" cy="${C.y}" r="548" fill="none" stroke="${INK.gilt}" stroke-width="2"/>
      <circle cx="${C.x}" cy="${C.y}" r="520" fill="none" stroke="${INK.gilt}" stroke-width="1" stroke-dasharray="4 6"/>
      ${zodiac}
      <path d="${roughCircle(C.x, C.y, 300, r, 2, 40)}" fill="none" stroke="${INK.gilt}" stroke-width="1" opacity="0.4"/>
      <path d="${roughPoly([{ x: C.x - 64, y: 78 }, { x: C.x + 64, y: 78 }, { x: C.x + 48, y: 100 }, { x: C.x - 48, y: 100 }], r, 0.8)}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <circle cx="${C.x}" cy="36" r="56" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M${C.x - 34} 18 q14 -26 42 -24 q-30 8 -36 34 Z" fill="${INK.bone}" opacity="0.85"/>
      <circle cx="${C.x + 22}" cy="54" r="6" fill="${INK.bone}" opacity="0.6"/>
      ${hand(C.x - 236, 26, 66)}
      ${hand(C.x + 236, 26, 114, -1)}
      ${deck}
    </svg>`;
  const placed = [
    { ware: PEARL, x: C.x - 362, y: C.y + 66, rot: -14, n: 'I' },
    { ware: GOLDEN, x: C.x - 220, y: C.y - 172, rot: -7, n: 'II' },
    { ware: PACT, x: C.x, y: C.y - 250, rot: 0, n: 'III', focus: true },
    { ware: ROYAL, x: C.x + 220, y: C.y - 172, rot: 7, n: 'IV' },
    { ware: CROOKED, x: C.x + 362, y: C.y + 66, rot: 14, n: 'V' },
    { ware: CULL, x: C.x, y: C.y + 264, rot: 0, n: 'XIII' },
  ];
  const cards = placed.map(({ ware, x, y, rot, n, focus }) => `<div class="tarot${focus ? ' focus' : ''}${ware.extra ? ' extra' : ''}" style="left:${x}px;top:${y}px;--rot:${rot}deg">
      <span class="tarot-n">${n}</span>
      <span class="tarot-window">${ware.art}</span>
      <span class="tarot-name">${ware.name}</span>
      <span class="tarot-coin">${sum(ware.price)}</span>
    </div>`).join('');
  return `<div class="mk-stage spread">
      ${scene}
      <div class="tarot measure" style="left:${C.x}px;top:${C.y + 16}px;--rot:0deg">
        <span class="tarot-n">${NEXT.measure}</span>
        <span class="tarot-window">${NEXT.marks.map((mark) => mark.icon).join('')}</span>
        <span class="tarot-name">The Measure<small>${NEXT.heading}</small></span>
      </div>
      ${cards}
      <p class="speech-s spread-speech">The cards fall as they will. The prices do not.</p>
      ${reading(PACT, 'scroll', false)}
      <div class="spread-measure"><p class="eyebrow-s">In the middle</p><p class="eph-title">Measure ${NEXT.measure}: ${NEXT.heading.toLowerCase()}</p>${marks()}${key('Inspect the board', 'small')}</div>
      <div class="belongings">
        <div class="purse-s">${coinStack(PURSE, 11)}<p>${sum(PURSE, 'big')}<span>in your purse</span></p></div>
        <button type="button" class="belonging"><span class="pouch-s">${pouch(4)}</span><span>Bag <b>12</b></span></button>
        <button type="button" class="belonging"><span class="rack-s">${relicMedallion('the-accompanist', 2)}${relicMedallion('hourglass', 3)}${relicMedallion('appraiser', 4)}</span><span>Relics <b>3</b></span></button>
        ${key('Studies', 'small')}
      </div>
      <div class="spread-keys">${key(`Shuffle, deal again ${sum(2)}`)}${key(`End the reading: Measure ${NEXT.measure}`, 'gilt')}</div>
    </div>`;
}

/* ───────────── IV. The Mechanical Magus ───────────── */

function automaton(): string {
  const r = rand(57);
  const M = { x: 240, w: 700, top: 130, base: 846 };
  const cx = M.x + M.w / 2;
  const right = M.x + M.w;
  const booth = { x: M.x + 30, y: 150, w: M.w - 60, h: 262 };
  let stripes = '';
  for (let x = 0; x < W; x += 90) stripes += `<rect x="${x}" y="0" width="45" height="${H}" fill="${INK.oxblood}"/>`;
  const scallops = Array.from({ length: 25 }, (_, i) => `<path d="M${i * 60} 34 q30 44 60 0 Z" fill="${i % 2 ? INK.bone : INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>`).join('');
  const bulbs = (x0: number, x1: number, y: number, step: number) => {
    let out = '';
    for (let x = x0, i = 0; x <= x1; x += step, i++) out += `<circle cx="${pt(x)}" cy="${y}" r="5.5" fill="${i % 3 ? INK.bone : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`;
    return out;
  };
  const crestPts = (inset: number) => `M${M.x + 30 + inset} ${M.top + 2} L${M.x + 30 + inset} ${96 + inset} L${M.x + 120 + inset} ${96 + inset} L${M.x + 120 + inset} ${60 + inset} L${cx - 150} ${60 + inset} Q${cx} ${-4 + inset * 2} ${cx + 150} ${60 + inset} L${right - 120 - inset} ${60 + inset} L${right - 120 - inset} ${96 + inset} L${right - 30 - inset} ${96 + inset} L${right - 30 - inset} ${M.top + 2} Z`;
  const sunburst = Array.from({ length: 15 }, (_, i) => {
    const a = Math.PI + (i / 14) * Math.PI;
    return `<path d="M${cx} ${M.top} L${pt(cx + Math.cos(a - 0.07) * 420)} ${pt(M.top + Math.sin(a - 0.07) * 260)} L${pt(cx + Math.cos(a + 0.07) * 420)} ${pt(M.top + Math.sin(a + 0.07) * 260)} Z" fill="${i % 2 ? INK.brass : INK.gilt}"/>`;
  }).join('');
  const crank = { x: right + 62, y: 560 };
  const lever = { x: M.x - 22, y: 650 };
  const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs><clipPath id="crest"><path d="${crestPts(6)}"/></clipPath><clipPath id="booth"><rect x="${booth.x}" y="${booth.y}" width="${booth.w}" height="${booth.h}"/></clipPath></defs>
      <rect width="${W}" height="${H}" fill="${INK.umber}"/>
      ${stripes}
      <rect x="0" y="0" width="${W}" height="34" fill="${INK.lacquer}"/>
      ${scallops}
      <path d="M0 98 Q360 128 720 98 T1440 98" fill="none" stroke="${INK.lacquer}" stroke-width="2"/>
      ${Array.from({ length: 36 }, (_, i) => `<circle cx="${20 + i * 40}" cy="${pt(104 + Math.cos(i * 0.52) * 9)}" r="7" fill="${i % 3 ? INK.bone : INK.gilt}" stroke="${INK.lacquer}" stroke-width="2.5"/>`).join('')}
      <rect x="0" y="852" width="${W}" height="48" fill="${INK.lacquer}"/>
      <path d="${roughLine(0, 872, W, 874, r, 1)}" stroke="${INK.umber}" stroke-width="2"/>
      <path d="${crestPts(0)}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="6"/>
      <g clip-path="url(#crest)">${sunburst}</g>
      <rect x="${cx - 236}" y="66" width="472" height="56" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
      ${bulbs(cx - 224, cx + 224, 60, 28)}
      <rect x="${M.x}" y="${M.top}" width="${M.w}" height="${M.base - M.top}" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="6"/>
      <rect x="${M.x + 12}" y="${M.top + 12}" width="${M.w - 24}" height="${M.base - M.top - 24}" fill="none" stroke="${INK.gilt}" stroke-width="1.5"/>
      <rect x="${booth.x}" y="${booth.y}" width="${booth.w}" height="${booth.h}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="5"/>
      <g clip-path="url(#booth)">
        ${starfield(r, 50, booth.y, booth.y + booth.h)}
        <path d="M${booth.x} ${booth.y} L${booth.x + 78} ${booth.y} Q${booth.x + 44} ${booth.y + 140} ${booth.x + 66} ${booth.y + booth.h} L${booth.x} ${booth.y + booth.h} Z M${booth.x + booth.w} ${booth.y} L${booth.x + booth.w - 78} ${booth.y} Q${booth.x + booth.w - 44} ${booth.y + 140} ${booth.x + booth.w - 66} ${booth.y + booth.h} L${booth.x + booth.w} ${booth.y + booth.h} Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>
      </g>
      <rect x="${booth.x - 6}" y="${booth.y + booth.h}" width="${booth.w + 12}" height="14" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <rect x="${M.x - 22}" y="${M.base - 6}" width="${M.w + 44}" height="40" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M${M.x - 22} ${M.base + 6} L${right + 22} ${M.base + 6}" stroke="${INK.gilt}" stroke-width="1.5"/>
      <path d="M${right} ${crank.y} L${crank.x} ${crank.y}" stroke="${INK.lacquer}" stroke-width="16"/>
      <path d="M${right} ${crank.y} L${crank.x} ${crank.y}" stroke="${INK.brass}" stroke-width="9"/>
      <circle cx="${crank.x}" cy="${crank.y}" r="50" fill="none" stroke="${INK.lacquer}" stroke-width="12"/>
      <circle cx="${crank.x}" cy="${crank.y}" r="50" fill="none" stroke="${INK.brass}" stroke-width="6"/>
      ${Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return `<path d="M${crank.x} ${crank.y} L${pt(crank.x + Math.cos(a) * 48)} ${pt(crank.y + Math.sin(a) * 48)}" stroke="${INK.brass}" stroke-width="4"/>`; }).join('')}
      <circle cx="${crank.x}" cy="${crank.y}" r="12" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${crank.x} ${crank.y} L${crank.x + 44} ${crank.y - 44}" stroke="${INK.lacquer}" stroke-width="12" stroke-linecap="round"/>
      <path d="M${crank.x} ${crank.y} L${crank.x + 44} ${crank.y - 44}" stroke="${INK.brass}" stroke-width="6" stroke-linecap="round"/>
      <rect x="${crank.x + 36}" y="${crank.y - 80}" width="17" height="42" rx="6" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>
      <rect x="${lever.x - 18}" y="${lever.y - 44}" width="36" height="88" rx="8" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
      <path d="M${lever.x} ${lever.y} L${lever.x - 70} ${lever.y - 176}" stroke="${INK.lacquer}" stroke-width="13" stroke-linecap="round"/>
      <path d="M${lever.x} ${lever.y} L${lever.x - 70} ${lever.y - 176}" stroke="${INK.brass}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="${lever.x}" cy="${lever.y}" r="9" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
      <circle cx="${lever.x - 72}" cy="${lever.y - 184}" r="22" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M${lever.x - 83} ${lever.y - 194} q6 -6 14 -4" stroke="${INK.bone}" stroke-width="3" fill="none"/>
      <rect x="1050" y="96" width="376" height="22" fill="${INK.lacquer}" stroke="${INK.brass}" stroke-width="4"/>
      <rect x="1070" y="104" width="336" height="6" fill="${INK.umber}"/>
    </svg>`;
  const slots = WARES.map((ware, i) => {
    const c = i % 3;
    const row = Math.floor(i / 3);
    return `<div class="coin-slot${ware === PACT ? ' focus' : ''}${ware.extra ? ' extra' : ''}" style="left:${M.x + 26 + c * 220}px;top:${470 + row * 186}px">
        <span class="slot-n">${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</span>
        <span class="slot-glass">${ware.art}</span>
        <span class="slot-name">${ware.name}</span>
        <span class="slot-dial">${sum(ware.price)}</span>
        <span class="slot-push" aria-hidden="true"></span>
      </div>`;
  }).join('');
  return `<div class="mk-stage automaton">
      ${scene}
      <p class="marquee">The Mechanical Magus</p>
      <div class="magus" style="left:${booth.x}px;top:${booth.y}px;width:${booth.w}px;height:${booth.h}px">${trader()}</div>
      <p class="speech-s auto-speech">A coin for the slot, and he will tell you what it does.</p>
      <div class="counter-drums"><span>Purse</span>${String(PURSE).padStart(3, '0').split('').map((d) => `<b>${d}</b>`).join('')}</div>
      ${slots}
      <p class="crank-plate">Turn for fresh stock<b>$2</b></p>
      <p class="lever-plate">Pull for<b>Measure ${NEXT.measure}</b></p>
      <aside class="enamel">
        <p class="eyebrow-s">Next</p>
        <p class="enamel-measure">Measure ${NEXT.measure}</p>
        <p class="eph-title">${NEXT.heading}</p>
        ${marks()}
        ${key('Inspect', 'small')}
      </aside>
      <div class="printout">${reading(PACT, 'printed', false)}</div>
      <nav class="carry auto-carry">${key('Bag <b>12</b>', 'small')}${key('Relics <b>3</b>', 'small')}${key('Studies', 'small')}</nav>
    </div>`;
}

const CONCEPTS: Record<string, () => string> = { orrery, window: shopWindow, spread, automaton };
const chosen = new URLSearchParams(location.search).get('c') ?? 'orrery';
const host = document.querySelector('#concepts') as HTMLElement;
host.innerHTML = (CONCEPTS[chosen] ?? orrery)();
const fit = () => host.style.setProperty('--k', String(Math.min(innerWidth / W, innerHeight / H)));
fit();
addEventListener('resize', fit);
