/*
 * Workshop concepts: eight Workshops unlike the one in the game, each its own place, drawn with the
 * game's inks and art and real rule text, for choosing a direction before one is built. Dev only; not
 * part of the game's build.
 *
 *   /concepts/workshop.html?c=orrery     The Orrery: the wares orbit the coming Measure in an observatory
 *   /concepts/workshop.html?c=window     After Hours: outside his pawnshop window, in the rain
 *   /concepts/workshop.html?c=spread     The Reading: a fortune-teller's spread, seen from above
 *   /concepts/workshop.html?c=automaton  The Mechanical Magus: a coin-op cabinet at the fair
 *   /concepts/workshop.html?c=souk       The Lantern Souk: every ware in a pierced lamp, the price weighed out
 *   /concepts/workshop.html?c=seance     The Séance: a talking board, the planchette over the ware
 *   /concepts/workshop.html?c=grimoire   The Grimoire: a catalogue on one leaf, the chosen ware on the other
 *   /concepts/workshop.html?c=alembic    The Alembic: a still, each ware in its own flask, the keeper in a bell jar
 *
 * One type system for all of them: the Fell's small capitals name things, Garamond says what they do,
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
import * as relicDrawings from '../src/art/relics';
import { layInRelicBook } from '../src/art/relics/shelf';
import { ENGRAVING_DEFS, PRICES, RELIC_DEFS, SERVICE_DEFS, STONE_DEFS, relicPrice } from '../src/game/defs';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import type { IntrinsicId, Rarity, RelicId } from '../src/game/types';
import { kindIcon } from '../src/omenview';

installTextures();
// The game fetches the relics' drawings after it opens; these concepts lay them in before any ware is drawn.
layInRelicBook(relicDrawings);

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

/* ───────────── V. The Lantern Souk ───────────── */

function rug(x: number, y: number, w: number, h: number, field: string, band: string): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  let teeth = '';
  for (let t = x + 30; t < x + w - 40; t += 18) teeth += `M${t} ${y + 38} l9 11 l9 -11 M${t} ${y + h - 38} l9 -11 l9 11 `;
  let fringe = '';
  for (let t = x + 6; t < x + w - 4; t += 7) fringe += `M${t} ${y + h} l${(t % 3) - 1} 16 `;
  const dia = (sx: number, sy: number) => `M${pt(cx)} ${pt(cy - sy)} L${pt(cx + sx)} ${pt(cy)} L${pt(cx)} ${pt(cy + sy)} L${pt(cx - sx)} ${pt(cy)} Z`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${field}" stroke="${INK.lacquer}" stroke-width="3"/>
      <rect x="${x + 11}" y="${y + 11}" width="${w - 22}" height="${h - 22}" fill="none" stroke="${band}" stroke-width="15"/>
      <rect x="${x + 24}" y="${y + 24}" width="${w - 48}" height="${h - 48}" fill="none" stroke="${INK.vellum}" stroke-width="2"/>
      <path d="${teeth}" fill="none" stroke="${INK.gilt}" stroke-width="2"/>
      <path d="${dia(w * 0.32, h * 0.24)}" fill="${band}" stroke="${INK.gilt}" stroke-width="3"/>
      <path d="${dia(w * 0.2, h * 0.15)}" fill="${field}" stroke="${INK.vellum}" stroke-width="2"/>
      <path d="${dia(w * 0.07, h * 0.05)}" fill="${INK.gilt}"/>
      <path d="${fringe}" stroke="${INK.vellum}" stroke-width="2"/>`;
}

/** A pierced brass lantern hanging from the awning; (x, y) is the middle of its round window. */
function lantern(x: number, y: number, s: number, lit: boolean, r: Rand): string {
  const S = (n: number) => pt(n * s);
  const X = (n: number) => pt(x + n * s);
  const Y = (n: number) => pt(y + n * s);
  let holes = '';
  for (const [dx, dy] of [[-40, -30], [40, -30], [-42, 0], [42, 0], [-40, 30], [40, 30], [-24, 44], [24, 44], [0, 50], [-24, -46], [24, -46]]) holes += `<circle cx="${X(dx)}" cy="${Y(dy)}" r="${S(2.6)}" fill="${INK.lacquer}"/>`;
  let specks = '';
  for (let i = 0; i < (lit ? 34 : 18); i++) {
    const a = r() * Math.PI * 2;
    const d = (80 + r() * 110) * s;
    specks += `<path d="M${pt(x + Math.cos(a) * d)} ${pt(y + Math.sin(a) * d - 3)} l2 3 l-2 3 l-2 -3 Z" fill="${INK.gilt}" opacity="${(0.35 + r() * 0.4).toFixed(2)}"/>`;
  }
  return `${specks}
      <path d="M${x} 84 L${x} ${Y(-128)}" stroke="${INK.umber}" stroke-width="2.5"/>
      <circle cx="${x}" cy="${Y(-122)}" r="${S(7)}" fill="none" stroke="${INK.brass}" stroke-width="${S(3)}"/>
      <path d="M${X(-5)} ${Y(-114)} Q${X(-46)} ${Y(-90)} ${X(-48)} ${Y(-62)} L${X(48)} ${Y(-62)} Q${X(46)} ${Y(-90)} ${X(5)} ${Y(-114)} Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${X(-30)} ${Y(-70)} Q${x} ${Y(-112)} ${X(30)} ${Y(-70)}" fill="none" stroke="${INK.gilt}" stroke-width="${S(2)}"/>
      <rect x="${X(-54)}" y="${Y(-64)}" width="${S(108)}" height="${S(11)}" fill="${lit ? INK.gilt : INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${X(-50)} ${Y(-53)} L${X(50)} ${Y(-53)} L${X(44)} ${Y(56)} L${X(-44)} ${Y(56)} Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      ${holes}
      <circle cx="${x}" cy="${y}" r="${S(38)}" fill="${lit ? INK.gilt : INK.bone}" stroke="${INK.lacquer}" stroke-width="3"/>
      <circle cx="${x}" cy="${y}" r="${S(32)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="1.5"/>
      <path d="M${X(-44)} ${Y(56)} L${X(44)} ${Y(56)} L${X(14)} ${Y(82)} L${X(-14)} ${Y(82)} Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <circle cx="${x}" cy="${Y(89)}" r="${S(7)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2.5"/>`;
}

function souk(): string {
  const r = rand(71);
  const places = [
    { ware: PEARL, x: 360, y: 230 },
    { ware: GOLDEN, x: 478, y: 396 },
    { ware: PACT, x: 606, y: 258, focus: true },
    { ware: ROYAL, x: 738, y: 410 },
    { ware: CROOKED, x: 862, y: 230 },
    { ware: CULL, x: 980, y: 400 },
  ];
  let stripes = '';
  for (let x = 0; x < W; x += 60) stripes += `<rect x="${x}" y="0" width="30" height="84" fill="${INK.oxblood}"/>`;
  const scallops = Array.from({ length: 24 }, (_, i) => `<path d="M${i * 60} 82 q30 32 60 0 Z" fill="${i % 2 ? INK.vellum : INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>`).join('');
  let lattice = '';
  for (let y = 110; y < 760; y += 34) for (let x = 1066 + ((y / 34) % 2) * 17; x < W; x += 34) lattice += `<path d="M${x} ${y - 13} L${x + 13} ${y} L${x} ${y + 13} L${x - 13} ${y} Z"/>`;
  const beam = { x: 690, y: 592, tilt: -6 };
  const arm = 190;
  const t = (beam.tilt * Math.PI) / 180;
  const L = { x: beam.x - Math.cos(t) * arm, y: beam.y - Math.sin(t) * arm };
  const R = { x: beam.x + Math.cos(t) * arm, y: beam.y + Math.sin(t) * arm };
  const pan = (p: { x: number; y: number }, drop: number) => `<path d="M${pt(p.x)} ${pt(p.y)} L${pt(p.x - 56)} ${pt(p.y + drop)} M${pt(p.x)} ${pt(p.y)} L${pt(p.x + 56)} ${pt(p.y + drop)}" stroke="${INK.brass}" stroke-width="2" stroke-dasharray="5 3"/>
      <path d="M${pt(p.x - 64)} ${pt(p.y + drop)} Q${pt(p.x)} ${pt(p.y + drop + 44)} ${pt(p.x + 64)} ${pt(p.y + drop)} Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${pt(p.x - 64)} ${pt(p.y + drop)} L${pt(p.x + 64)} ${pt(p.y + drop)}" stroke="${INK.gilt}" stroke-width="3"/>`;
  const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="${INK.lacquer}"/>
      ${rug(8, 104, 262, 600, INK.oxblood, INK.lapis)}
      ${rug(282, 92, 268, 640, INK.lapis, INK.oxblood)}
      ${rug(562, 116, 240, 590, INK.umber, INK.verdigris)}
      ${rug(814, 96, 236, 630, INK.oxblood, INK.umber)}
      <rect x="0" y="84" width="1060" height="700" fill="${INK.lacquer}" opacity="0.5"/>
      <rect x="1060" y="84" width="${W - 1060}" height="700" fill="${INK.umber}"/>
      <g fill="${INK.lacquer}">${lattice}</g>
      <rect x="1060" y="84" width="${W - 1060}" height="700" fill="none" stroke="${INK.lacquer}" stroke-width="6"/>
      <rect x="0" y="0" width="${W}" height="84" fill="${INK.vellum}"/>
      ${stripes}
      ${scallops}
      <path d="M0 84 L${W} 84" stroke="${INK.lacquer}" stroke-width="4"/>
      ${places.map((p) => lantern(p.x, p.y, p.focus ? 1.16 : 0.86, !!p.focus, r)).join('')}
      <rect x="0" y="752" width="${W}" height="${H - 752}" fill="${INK.lacquer}"/>
      <path d="${roughPoly([{ x: -10, y: 760 }, { x: 1450, y: 752 }, { x: 1450, y: 800 }, { x: -10, y: 806 }], r, 1.2)}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="${hatch(0, 760, W, 44, 0, 9, r, 0.6)}" stroke="${INK.gilt}" stroke-width="1" opacity="0.35"/>
      <path d="${roughPoly([{ x: -10, y: 806 }, { x: 1450, y: 800 }, { x: 1450, y: 852 }, { x: -10, y: 858 }], r, 1.2)}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${beam.x - 7} ${beam.y} L${beam.x + 7} ${beam.y} L${beam.x + 11} 830 L${beam.x - 11} 830 Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <ellipse cx="${beam.x}" cy="834" rx="64" ry="13" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${pt(L.x)} ${pt(L.y)} L${pt(R.x)} ${pt(R.y)}" stroke="${INK.lacquer}" stroke-width="12" stroke-linecap="round"/>
      <path d="M${pt(L.x)} ${pt(L.y)} L${pt(R.x)} ${pt(R.y)}" stroke="${INK.brass}" stroke-width="6" stroke-linecap="round"/>
      <path d="M${beam.x} ${beam.y - 4} L${beam.x} ${beam.y - 46}" stroke="${INK.gilt}" stroke-width="4"/>
      <circle cx="${beam.x}" cy="${beam.y}" r="10" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="3"/>
      ${pan(L, 92)}
      ${pan(R, 92)}
    </svg>`;
  const front = `<svg class="scene front" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <path d="M58 760 L92 690 M272 760 L238 690 M70 760 L250 690 M260 760 L80 690" stroke="${INK.umber}" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="165" cy="688" rx="138" ry="22" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="4"/>
      <ellipse cx="165" cy="684" rx="118" ry="14" fill="none" stroke="${INK.gilt}" stroke-width="2"/>
      <path d="M96 682 L100 650 L120 650 L124 682 Z M206 684 L210 652 L230 652 L234 684 Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2.5"/>
      <path d="M98 664 L122 664 M208 666 L232 666" stroke="${INK.gilt}" stroke-width="3"/>
      <path d="M138 684 Q130 640 165 634 Q200 640 192 684 Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M192 660 Q214 650 222 632" fill="none" stroke="${INK.brass}" stroke-width="5"/>
      <path d="M156 634 L165 616 L174 634 Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>
    </svg>`;
  const lanterns = places.map(({ ware, x, y, focus }) => `<div class="lantern${focus ? ' focus' : ''}" style="left:${x}px;top:${y}px;--s:${focus ? 1.16 : 0.86}">
      <span class="lantern-art">${ware.art}</span>
      <span class="lantern-tag"><b>${ware.name}</b>${sum(ware.price)}</span>
    </div>`).join('');
  return `<div class="mk-stage souk">
      ${scene}
      ${lanterns}
      <aside class="caravan">
        <p class="eyebrow-s">The caravan leaves for</p>
        <p class="caravan-measure">Measure ${NEXT.measure}</p>
        <p class="eph-title">${NEXT.heading}</p>
        ${marks()}
        ${key('Inspect', 'small')}
      </aside>
      <div class="souk-keeper">${trader()}</div>
      ${front}
      <p class="speech-s souk-speech">Every lamp is lit for you. The oil is extra.</p>
      <div class="pan pan-purse" style="left:${pt(L.x)}px;top:${pt(L.y + 92)}px">${coinStack(PURSE, 11)}<p>${sum(PURSE)}<span>in your purse</span></p></div>
      <div class="pan pan-price" style="left:${pt(R.x)}px;top:${pt(R.y + 92)}px"><b class="weight">${sum(PACT.price)}</b><p>${sum(PACT.price)}<span>for the Pact</span></p></div>
      ${reading(PACT, 'silk')}
      <div class="souk-bar">
        <nav class="carry">${key('Bag <b>12</b>', 'small')}${key('Relics <b>3</b>', 'small')}${key('Studies', 'small')}</nav>
        <span class="street-gap"></span>
        ${key(`Light new lamps ${sum(2)}`)}
        ${key(`Join the caravan to Measure ${NEXT.measure}`, 'gilt')}
      </div>
    </div>`;
}

/* ───────────── VI. The Séance ───────────── */

function seance(): string {
  const r = rand(83);
  const B = { x: 50, y: 34, w: 980, h: 796 };
  const C = { x: 540, y: 606 };
  const at = (rx: number, ry: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: C.x + Math.cos(a) * rx, y: C.y + Math.sin(a) * ry };
  };
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch, i) => {
    const deg = 198 + (i * 144) / 25;
    const p = at(472, 408, deg);
    return `<text x="${pt(p.x)}" y="${pt(p.y)}" transform="rotate(${pt(deg + 90)} ${pt(p.x)} ${pt(p.y)})" text-anchor="middle" dominant-baseline="middle">${ch}</text>`;
  }).join('');
  const numbers = '1234567890'.split('').map((n, i) => `<text x="${250 + i * 64}" y="712" text-anchor="middle">${n}</text>`).join('');
  const sunRays = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return `M${pt(150 + Math.cos(a) * 40)} ${pt(140 + Math.sin(a) * 40)} L${pt(150 + Math.cos(a) * (i % 2 ? 52 : 60))} ${pt(140 + Math.sin(a) * (i % 2 ? 52 : 60))}`; }).join(' ');
  let grain = '';
  for (let y = 4; y < H; y += 11) grain += roughLine(0, y + jit(r) * 3, W, y + jit(r) * 3, r, 1.2, 6);
  const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="${INK.umber}"/>
      <path d="${grain}" stroke="${INK.lacquer}" stroke-width="1.4" opacity="0.4" fill="none"/>
      <rect x="${B.x + 8}" y="${B.y + 12}" width="${B.w}" height="${B.h}" rx="44" fill="${INK.lacquer}" opacity="0.5"/>
      <rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="44" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="6"/>
      <path d="${hatch(B.x, B.y, B.w, B.h, 12, 7, r, 0.5)}" stroke="${INK.bone}" stroke-width="1" opacity="0.35" clip-path="url(#board)"/>
      <clipPath id="board"><rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="44"/></clipPath>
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
      <g font-family="Bodoni Moda, serif" font-weight="700" font-size="40" fill="${INK.umber}">${numbers}</g>
      <path d="M220 734 L860 734" stroke="${INK.umber}" stroke-width="2"/>
      <path d="M300 786 q240 -26 480 0" fill="none" stroke="${INK.umber}" stroke-width="1.5" opacity="0.6"/>
    </svg>`;
  const angles = [200, 228, 256, 284, 312, 340];
  const order = [PEARL, GOLDEN, PACT, ROYAL, CROOKED, CULL];
  const stations = order.map((ware, i) => {
    const p = at(384, 292, angles[i]);
    return `<div class="station${ware === PACT ? ' focus' : ''}" style="left:${pt(p.x)}px;top:${pt(p.y)}px">
        <span class="station-art">${ware.art}</span>
        <span class="station-name">${ware.name}</span>
        ${sum(ware.price)}
      </div>`;
  }).join('');
  const pact = at(384, 292, 256);
  const planchette = `<svg viewBox="-100 -84 200 250" aria-hidden="true">
      <path fill-rule="evenodd" d="M0 -82 C70 -40 98 30 92 80 C86 140 -86 140 -92 80 C-98 30 -70 -40 0 -82 Z M48 0 A48 48 0 1 0 -48 0 A48 48 0 1 0 48 0 Z" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="4"/>
      <circle cx="0" cy="0" r="48" fill="none" stroke="${INK.brass}" stroke-width="7"/>
      <circle cx="0" cy="0" r="52" fill="none" stroke="${INK.lacquer}" stroke-width="2"/>
      <path d="M-70 92 Q0 70 70 92" fill="none" stroke="${INK.gilt}" stroke-width="1.5"/>
      <circle cx="-60" cy="112" r="7" fill="${INK.lacquer}"/><circle cx="60" cy="112" r="7" fill="${INK.lacquer}"/><circle cx="0" cy="-60" r="6" fill="${INK.lacquer}"/>
    </svg>`;
  return `<div class="mk-stage seance">
      ${scene}
      ${stations}
      <div class="planchette" style="left:${pt(pact.x)}px;top:${pt(pact.y)}px">${planchette}<b class="planchette-price">${sum(PACT.price)}</b></div>
      <div class="board-centre">
        <p class="eyebrow-s">It is coming</p>
        <p class="board-measure">Measure ${NEXT.measure}</p>
        <p class="board-head">${NEXT.heading}</p>
        ${marks('board-marks')}
        ${key('Inspect the board', 'small')}
      </div>
      <button type="button" class="key gilt goodbye"><span>Good bye, until Measure ${NEXT.measure}</span></button>
      <figure class="portrait"><div class="portrait-oval">${trader()}</div><figcaption>The proprietor</figcaption></figure>
      <p class="speech-s seance-speech">Ask, and the board will spell it. Slowly.</p>
      ${reading(PACT, 'mourning')}
      <div class="seance-bar">
        <div class="purse-s">${coinStack(PURSE, 11)}<p>${sum(PURSE, 'big')}<span>in your purse</span></p></div>
        <nav class="carry">${key('Bag <b>12</b>', 'small')}${key('Relics <b>3</b>', 'small')}${key('Studies', 'small')}</nav>
        <span class="street-gap"></span>
        ${key(`Ask again ${sum(2)}`)}
      </div>
    </div>`;
}

/* ───────────── VII. The Grimoire ───────────── */

const MANICULE = `<svg class="manicule" viewBox="0 0 64 30" aria-hidden="true">
    <path d="M2 6 L13 6 L13 24 L2 24 Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="M13 8 Q20 4 27 8 L57 8 Q62 8 62 11.5 Q62 15 57 15 L36 15 Q40 16 40 19 Q40 22 36 22 L31 22 Q34 24 31 27 L18 27 Q13 27 13 23 Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="2"/>
    <path d="M27 15 L36 15 M29 22 L36 22" stroke="${INK.lacquer}" stroke-width="1.5"/>
  </svg>`;

function grimoire(): string {
  const r = rand(97);
  const L = { x: 64, y: 40, w: 652, h: 778 };
  const R = { x: 724, y: 40, w: 652, h: 778 };
  const edges = (x0: number, dir: number) => Array.from({ length: 6 }, (_, i) => `<path d="M${x0 + dir * (i * 3 + 3)} ${48 + i * 2} L${x0 + dir * (i * 3 + 3)} ${812 - i * 2}" stroke="${INK.umber}" stroke-width="1" opacity="0.5"/>`).join('');
  const vine = (cx: number, cy: number, w: number, h: number) => {
    let d = '';
    for (let i = 0; i < 4; i++) {
      const sx = i % 2 ? 1 : -1;
      const sy = i < 2 ? -1 : 1;
      const x = cx + sx * (w / 2 + 6);
      const y = cy + sy * (h / 2 + 6);
      if (sy < 0) continue;
      d += `M${x} ${y} q${sx * 20} ${sy * -4} ${sx * 26} ${sy * 16} q${sx * 3} ${sy * 12} ${sx * -8} ${sy * 14} q${sx * -8} ${sy * 1} ${sx * -8} ${sy * -7} `;
      d += `M${x} ${y} q${sx * -4} ${sy * 20} ${sx * 16} ${sy * 26} q${sx * 12} ${sy * 3} ${sx * 14} ${sy * -8} `;
    }
    return d;
  };
  const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="${INK.lacquer}"/>
      <path d="${hatch(0, 0, W, H, 35, 26, r, 1)}" stroke="${INK.umber}" stroke-width="1" opacity="0.5"/>
      <rect x="34" y="20" width="1372" height="822" rx="16" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="5"/>
      <rect x="44" y="30" width="1352" height="802" rx="10" fill="none" stroke="${INK.gilt}" stroke-width="1.5" stroke-dasharray="2 5"/>
      <path d="M${L.x} ${L.y + 10} Q${L.x + L.w / 2} ${L.y - 8} ${L.x + L.w} ${L.y + 4} L${L.x + L.w} ${L.y + L.h + 6} Q${L.x + L.w / 2} ${L.y + L.h - 6} ${L.x} ${L.y + L.h} Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="3"/>
      <path d="M${R.x} ${R.y + 4} Q${R.x + R.w / 2} ${R.y - 8} ${R.x + R.w} ${R.y + 10} L${R.x + R.w} ${R.y + R.h} Q${R.x + R.w / 2} ${R.y + R.h - 6} ${R.x} ${R.y + L.h + 6} Z" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="3"/>
      ${edges(L.x, 1)}${edges(R.x + R.w, -1)}
      <path d="M720 44 L720 824" stroke="${INK.lacquer}" stroke-width="5"/>
      <path d="M708 50 L708 818 M732 50 L732 818" stroke="${INK.vellum}" stroke-width="10" opacity="0.6"/>
      <path d="M690 54 L690 816 M750 54 L750 816" stroke="${INK.vellum}" stroke-width="6" opacity="0.35"/>
      <path d="M118 118 L662 118 M118 124 L662 124" stroke="${INK.oxblood}" stroke-width="1.5"/>
      <rect x="784" y="78" width="214" height="214" fill="${INK.lapis}" stroke="${INK.gilt}" stroke-width="6"/>
      <rect x="772" y="66" width="238" height="238" fill="none" stroke="${INK.oxblood}" stroke-width="2"/>
      ${[[772, 66], [1010, 66], [772, 304], [1010, 304]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>`).join('')}
      <path d="${vine(891, 185, 238, 238)}" fill="none" stroke="${INK.verdigris}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M690 840 L690 896 L672 884 L654 896 L654 840 Z" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="2"/>
      <path d="M748 840 L748 892 L730 880 L712 892 L712 840 Z" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="2"/>
      <path d="M1376 806 L1418 772 L1418 850 L1380 870 Z" fill="${INK.oxblood}" opacity="0"/>
    </svg>`;
  const entries = WARES.map((ware) => `<li class="gr-entry${ware === PACT ? ' focus' : ''}">
      ${ware === PACT ? MANICULE : ''}
      <span class="gr-art">${ware.art}</span>
      <span class="gr-text"><b>${ware.name}</b><small>${ware.kind}${ware.rarity ? ` · ${ware.rarity}` : ''} · <i>${ware.where}</i></small></span>
      <span class="gr-leader" aria-hidden="true"></span>
      ${sum(ware.price)}
    </li>`).join('');
  return `<div class="mk-stage grimoire">
      ${scene}
      <nav class="tabs">${['Bag <b>12</b>', 'Relics <b>3</b>', 'Studies'].map((label, i) => `<button type="button" class="tab t${i}"><span>${label}</span></button>`).join('')}</nav>
      <section class="leaf">
        <h2 class="leaf-title">Of Curiosities, and what they cost</h2>
        <ol class="gr-entries">${entries}</ol>
      </section>
      <span class="folio-art">${PACT.art}</span>
      <div class="margin-keeper">${trader()}</div>
      <p class="banderole">Read it twice. It is only written once.</p>
      ${reading(PACT, 'folio', false)}
      <aside class="folio-measure">
        <p class="eyebrow-s">Of the Measure to come: ${NEXT.measure}</p>
        <p class="folio-head">${NEXT.heading}</p>
        ${marks('inline-marks')}
        ${key('Inspect', 'small')}
      </aside>
      <div class="grimoire-bar">
        <div class="purse-s">${coinStack(PURSE, 11)}<p>${sum(PURSE, 'big')}<span>in your purse</span></p></div>
        <span class="street-gap"></span>
        ${key(`Turn the page ${sum(2)}`)}
        ${key(`Close the book: Measure ${NEXT.measure}`, 'gilt')}
      </div>
    </div>`;
}

/* ───────────── VIII. The Alembic ───────────── */

function alembic(): string {
  const r = rand(103);
  const BENCH = 640;
  let blocks = '';
  for (let row = 0; row < 12; row++) {
    const y = row * 56;
    for (let x = -40 + (row % 2) * 60; x < W; x += 120) blocks += `<path d="${roughPoly([{ x: x + 3, y: y + 3 }, { x: x + 117, y: y + 3 }, { x: x + 117, y: y + 53 }, { x: x + 3, y: y + 53 }], r, 1.4)}"/>`;
  }
  let bricks = '';
  for (let row = 0; row < 10; row++) {
    const y = 330 + row * 31;
    for (let x = 30 + (row % 2) * 26; x < 180; x += 52) bricks += `<rect x="${x}" y="${y}" width="${Math.min(50, 186 - x)}" height="29"/>`;
  }
  type Flask = { ware: Ware; x: number; shape: 'round' | 'cone' | 'gourd'; size: number; focus?: boolean };
  const flasks: Flask[] = [
    { ware: PEARL, x: 260, shape: 'round', size: 50 },
    { ware: GOLDEN, x: 370, shape: 'cone', size: 52 },
    { ware: PACT, x: 510, shape: 'round', size: 76, focus: true },
    { ware: ROYAL, x: 650, shape: 'gourd', size: 48 },
    { ware: CROOKED, x: 760, shape: 'round', size: 50 },
    { ware: CULL, x: 870, shape: 'cone', size: 52 },
  ];
  const flaskOf = (f: Flask) => {
    const s = f.size;
    if (f.shape === 'cone') {
      const top = BENCH - s * 2.3;
      return { neck: top - 44, mid: BENCH - s * 0.85, d: `M${f.x - 11} ${top - 44} L${f.x - 11} ${top} L${f.x - s} ${BENCH - 4} Q${f.x - s} ${BENCH} ${f.x - s + 6} ${BENCH} L${f.x + s - 6} ${BENCH} Q${f.x + s} ${BENCH} ${f.x + s} ${BENCH - 4} L${f.x + 11} ${top} L${f.x + 11} ${top - 44} Z` };
    }
    if (f.shape === 'gourd') {
      const cy = BENCH - s;
      const cy2 = cy - s * 1.25;
      return { neck: cy2 - s * 0.55 - 40, mid: cy, d: `M${f.x - 10} ${pt(cy2 - s * 0.55 - 40)} L${f.x - 10} ${pt(cy2 - s * 0.5)} A${s * 0.6} ${s * 0.6} 0 0 0 ${f.x - 14} ${pt(cy - s * 0.9)} A${s} ${s} 0 1 0 ${f.x + 14} ${pt(cy - s * 0.9)} A${s * 0.6} ${s * 0.6} 0 0 0 ${f.x + 10} ${pt(cy2 - s * 0.5)} L${f.x + 10} ${pt(cy2 - s * 0.55 - 40)} Z` };
    }
    const cy = BENCH - s;
    const neckW = f.focus ? 16 : 11;
    const neckTop = cy - s - (f.focus ? 70 : 54);
    return { neck: neckTop, mid: cy, d: `M${f.x - neckW} ${neckTop} L${f.x - neckW} ${pt(cy - Math.sqrt(s * s - neckW * neckW))} A${s} ${s} 0 1 0 ${f.x + neckW} ${pt(cy - Math.sqrt(s * s - neckW * neckW))} L${f.x + neckW} ${neckTop} Z` };
  };
  const shapes = flasks.map((f) => ({ f, ...flaskOf(f) }));
  const MAIN = 318;
  const glass = shapes.map(({ f, d, neck }) => `<path d="M${f.x} ${MAIN} L${f.x} ${neck - 6}" stroke="${INK.lacquer}" stroke-width="9"/><path d="M${f.x} ${MAIN} L${f.x} ${neck - 6}" stroke="${INK.bone}" stroke-width="4"/>
      <path d="M${f.x - 3} ${neck + 8} q3 8 6 0 q-1 -6 -3 -10 q-2 4 -3 10 Z" fill="${INK.lapis}"/>
      <path d="${d}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="3.5"/>
      <path d="M${f.x - f.size * 0.55} ${BENCH - f.size * (f.shape === 'cone' ? 0.5 : 0.35)} Q${f.x} ${BENCH - f.size * (f.shape === 'cone' ? 0.62 : 0.5)} ${f.x + f.size * 0.55} ${BENCH - f.size * (f.shape === 'cone' ? 0.5 : 0.35)}" fill="none" stroke="${f.focus ? INK.gilt : INK.verdigris}" stroke-width="3" opacity="0.8"/>
      <rect x="${f.x - (f.focus ? 20 : 15)}" y="${neck - 14}" width="${f.focus ? 40 : 30}" height="16" rx="3" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="2.5"/>`).join('');
  const flames = `<path d="M66 628 Q60 590 82 566 Q80 590 96 600 Q94 560 118 540 Q118 580 134 590 Q140 572 150 566 Q158 600 148 628 Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2.5"/>
      <path d="M84 628 Q82 604 96 590 Q98 606 108 612 Q110 588 124 576 Q124 604 132 628 Z" fill="${INK.gilt}"/>`;
  const scene = `<svg class="scene" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="${INK.umber}"/>
      <g fill="none" stroke="${INK.lacquer}" stroke-width="2" opacity="0.45">${blocks}</g>
      <path d="M280 112 L1080 112" stroke="${INK.lacquer}" stroke-width="12"/>
      <path d="M280 108 L1080 108" stroke="${INK.brass}" stroke-width="4"/>
      ${[[620, 66, 30, 40, INK.verdigris], [664, 74, 24, 32, INK.oxblood], [920, 58, 34, 48, INK.lapis], [968, 72, 22, 34, INK.vellum], [1010, 64, 28, 42, INK.verdigris]].map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}" stroke="${INK.lacquer}" stroke-width="2.5"/><rect x="${(x as number) + 4}" y="${(y as number) - 8}" width="${(w as number) - 8}" height="9" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="2"/>`).join('')}
      <path d="M744 112 q-6 40 6 70 M760 112 q8 34 -4 66 M776 112 q-2 44 8 60" stroke="${INK.verdigris}" stroke-width="3" fill="none"/>
      <path d="M742 182 l-6 10 M752 178 l8 8 M784 172 l-8 9" stroke="${INK.verdigris}" stroke-width="3"/>
      <path d="M22 330 Q108 270 194 330 L194 ${BENCH} L22 ${BENCH} Z" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="4"/>
      <g fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="2">${bricks}</g>
      <path d="M60 ${BENCH} L60 560 Q108 512 156 560 L156 ${BENCH} Z" fill="${INK.lacquer}" stroke="${INK.lacquer}" stroke-width="3"/>
      ${flames}
      <path d="M108 300 m-46 0 a46 40 0 1 0 92 0 a46 40 0 1 0 -92 0" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M90 262 L88 214 Q108 190 128 214 L126 262 Z" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M118 222 Q200 230 232 ${MAIN}" fill="none" stroke="${INK.lacquer}" stroke-width="12"/>
      <path d="M118 222 Q200 230 232 ${MAIN}" fill="none" stroke="${INK.brass}" stroke-width="6"/>
      <path d="M226 ${MAIN} L${flasks[flasks.length - 1].x + 24} ${MAIN}" stroke="${INK.lacquer}" stroke-width="13" stroke-linecap="round"/>
      <path d="M226 ${MAIN} L${flasks[flasks.length - 1].x + 24} ${MAIN}" stroke="${INK.bone}" stroke-width="7" stroke-linecap="round"/>
      <path d="M232 ${MAIN} L${flasks[flasks.length - 1].x + 18} ${MAIN}" stroke="${INK.lapis}" stroke-width="2" stroke-dasharray="10 14"/>
      ${glass}
      <rect x="0" y="${BENCH}" width="${W}" height="24" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="4"/>
      <rect x="0" y="${BENCH + 24}" width="${W}" height="70" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="${hatch(0, BENCH + 24, W, 70, 0, 8, r, 0.8)}" stroke="${INK.lacquer}" stroke-width="1" opacity="0.4" clip-path="url(#apron)"/>
      <clipPath id="apron"><rect x="0" y="${BENCH + 24}" width="${W}" height="70"/></clipPath>
      <rect x="0" y="${BENCH + 94}" width="${W}" height="${H - BENCH - 94}" fill="${INK.lacquer}"/>
      <path d="M40 ${BENCH + 94} L40 ${H} M1060 ${BENCH + 94} L1060 ${H} M1400 ${BENCH + 94} L1400 ${H}" stroke="${INK.umber}" stroke-width="22"/>
      <rect x="926" y="${BENCH - 12}" width="186" height="14" rx="4" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="3"/>
    </svg>`;
  const front = `<svg class="scene front" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <path d="M940 ${BENCH - 12} L940 470 Q940 380 1019 380 Q1098 380 1098 470 L1098 ${BENCH - 12}" fill="none" stroke="${INK.lacquer}" stroke-width="4"/>
      <path d="M956 ${BENCH - 30} L956 474 Q958 404 1010 396" fill="none" stroke="${INK.bone}" stroke-width="4" opacity="0.6"/>
      <circle cx="1019" cy="372" r="9" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="3"/>
    </svg>`;
  const wares = shapes.map(({ f, mid }) => `<div class="flask${f.focus ? ' focus' : ''}" style="left:${f.x}px;top:${pt(mid)}px"><span class="flask-art">${f.ware.art}</span></div>
      <p class="flask-label${f.focus ? ' focus' : ''}" style="left:${f.x}px"><b>${f.ware.name}</b>${sum(f.ware.price)}</p>`).join('');
  return `<div class="mk-stage alembic">
      ${scene}
      ${wares}
      <div class="homunculus">${trader()}</div>
      ${front}
      <p class="speech-s alembic-speech">Gently. Everything in here was something else once.</p>
      <aside class="formula">
        <p class="eyebrow-s">To prepare Measure ${NEXT.measure}</p>
        <p class="eph-title">${NEXT.heading}</p>
        ${marks()}
        ${key('Inspect', 'small')}
      </aside>
      ${reading(PACT, 'recipe')}
      <div class="alembic-bar">
        <div class="purse-s">${coinStack(PURSE, 11)}<p>${sum(PURSE, 'big')}<span>in your purse</span></p></div>
        <nav class="carry">${key('Bag <b>12</b>', 'small')}${key('Relics <b>3</b>', 'small')}${key('Studies', 'small')}</nav>
        <span class="street-gap"></span>
        ${key(`Stoke the furnace ${sum(2)}`)}
        ${key(`Decant, and on to Measure ${NEXT.measure}`, 'gilt')}
      </div>
    </div>`;
}

const CONCEPTS: Record<string, () => string> = { orrery, window: shopWindow, spread, automaton, souk, seance, grimoire, alembic };
const chosen = new URLSearchParams(location.search).get('c') ?? 'orrery';
const host = document.querySelector('#concepts') as HTMLElement;
host.innerHTML = (CONCEPTS[chosen] ?? orrery)();
const fit = () => host.style.setProperty('--k', String(Math.min(innerWidth / W, innerHeight / H)));
fit();
addEventListener('resize', fit);
