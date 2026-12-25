import type { EngravingId, ServiceId, StoneType } from '../game/types';
import { INK } from './palette';
import { hash, jit, rand, roughCircle, roughLine, roughPoly, type Pt } from './rough';
import { ENGRAVING_SIGILS, SERVICE_SIGILS, STONE_SIGILS, drawSigil } from './sigils';

/**
 * Objects on the workbench, each kind its own shape and its own metal so it
 * is known at a glance, as a stone is by its color. Relics are round gilt
 * medallions (see sigils.ts). Inscriptions are punch dies seen end-on: a
 * lozenge of blackened steel with the mark raised in gilt. Engravings are
 * square brass stencils with the mark cut clean through. A workshop job is a
 * tag of pale wood on a string, the tool burnt into it. Studies are pages torn
 * from the blue-backed Ledger. Stones for sale sit on a worn cushion. Money is
 * a stack of coins that is never quite straight.
 */

export function punchDie(type: StoneType, seed = 0): string {
  const r = rand(hash(`die${type}`) + seed);
  // Seen end-on: a lozenge of blackened steel in a brass rim, the mark raised on it in gilt. No other
  // ware is dark or stands on its point, so an inscription is known before its name is read.
  const cx = 38;
  const cy = 46;
  const lozenge = (h: number): Pt[] => [{ x: cx, y: cy - h }, { x: cx + h, y: cy }, { x: cx, y: cy + h }, { x: cx - h, y: cy }];
  const rim = roughPoly(lozenge(32), r, 0.45);
  const face = roughPoly(lozenge(26.5), r, 0.35);
  const handle = roughPoly([{ x: 31, y: 1 }, { x: 45, y: 1 }, { x: 46.5, y: 19 }, { x: 29.5, y: 19 }], r, 0.4);
  let rings = '';
  for (const y of [6, 10.5]) rings += roughLine(30.4, y, 45.6, y, r, 0.25, 4);
  const collar = roughPoly([{ x: 26, y: 16 }, { x: 50, y: 16 }, { x: 51, y: 22 }, { x: 25, y: 22 }], r, 0.3);
  const mark = drawSigil(STONE_SIGILS[type], { seed: hash(type), weight: 2.3, amp: 0.24, ink: INK.gilt, cut: INK.umber, depth: 0.9 });
  return `<svg class="ware-art die" viewBox="0 0 76 80" aria-hidden="true">
    <path d="${rim}" transform="translate(2 4)" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${handle}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="${rings}" stroke="${INK.lacquer}" stroke-width="0.9" fill="none" opacity="0.7"/>
    <path d="M34 3 L34.6 17" stroke="${INK.vellum}" stroke-width="1.2" opacity="0.35" fill="none"/>
    <path d="${collar}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="${rim}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1.1"/>
    <path d="M11 44 L36 19" stroke="${INK.gilt}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.85"/>
    <path d="${face}" fill="${INK.lacquer}" stroke="${INK.umber}" stroke-width="0.8"/>
    <g transform="translate(${cx - 15.6} ${cy - 15.6}) scale(1.3)">${mark}</g>
  </svg>`;
}

export function stencilPlate(id: EngravingId, seed = 0): string {
  const r = rand(hash(`plate${id}`) + seed);
  const pts: Pt[] = [{ x: 12, y: 6 }, { x: 64, y: 6 }, { x: 70, y: 12 }, { x: 70, y: 64 }, { x: 64, y: 70 }, { x: 12, y: 70 }, { x: 6, y: 64 }, { x: 6, y: 12 }];
  const plate = roughPoly(pts, r, 0.6);
  const screws = [[13, 13], [63, 13], [63, 63], [13, 63]].map(([x, y]) => {
    const head = roughCircle(x, y, 2.4, r, 0.15, 8);
    const a = r() * Math.PI;
    return `<path d="${head}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.6"/><path d="M${(x - Math.cos(a) * 1.8).toFixed(2)} ${(y - Math.sin(a) * 1.8).toFixed(2)}L${(x + Math.cos(a) * 1.8).toFixed(2)} ${(y + Math.sin(a) * 1.8).toFixed(2)}" stroke="${INK.lacquer}" stroke-width="0.7"/>`;
  }).join('');
  let brush = '';
  for (let i = 0; i < 18; i++) {
    const y = 9 + r() * 58;
    brush += roughLine(9 + r() * 10, y, 58 + r() * 10, y + jit(r), r, 0.2, 3);
  }
  const cut = drawSigil(ENGRAVING_SIGILS[id], { seed: hash(id), weight: 2.6, amp: 0.22, ink: INK.lacquer, cut: INK.gilt, depth: -0.7 });
  return `<svg class="ware-art stencil" viewBox="0 0 76 76" aria-hidden="true">
    <path d="${plate}" transform="translate(2 4)" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${plate}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="${brush}" stroke="${INK.gilt}" stroke-width="0.5" fill="none" opacity="0.45"/>
    <path d="${roughPoly(pts.map((p) => ({ x: 38 + (p.x - 38) * 0.86, y: 38 + (p.y - 38) * 0.86 })), r, 0.4)}" fill="none" stroke="${INK.umber}" stroke-width="0.6"/>
    ${screws}
    <g transform="translate(19 19) scale(1.58)">${cut}</g>
  </svg>`;
}

export function coinStack(count: number, seed = 0): string {
  const r = rand(seed + 404);
  const n = Math.max(0, Math.min(14, count));
  let coins = '';
  for (let i = 0; i < n; i++) {
    const x = 24 + jit(r) * 2.2;
    const y = 70 - i * 3.6;
    const top = `M${x - 14} ${y} a14 5 0 1 0 28 0 a14 5 0 1 0 -28 0`;
    coins += `<path d="M${x - 14} ${y} v3.4 a14 5 0 0 0 28 0 v-3.4" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.8"/>`;
    coins += `<path d="${top}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/>`;
    if (i === n - 1) coins += `<path d="M${x - 7} ${y - 2} q5 -2.2 11 -1.6" stroke="${INK.gilt}" stroke-width="1.1" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="${y}" rx="7" ry="2.3" fill="none" stroke="${INK.umber}" stroke-width="0.9"/>`;
  }
  return `<svg class="coins" viewBox="0 0 48 80" aria-hidden="true"><ellipse cx="25" cy="74" rx="17" ry="5" fill="${INK.lacquer}" opacity="0.4"/>${coins}</svg>`;
}

/** A tool lying on the bench: the burin that cuts every engraving. */
export function burin(seed = 0): string {
  const r = rand(seed + 9);
  const handle = roughPoly([{ x: 6, y: 18 }, { x: 30, y: 10 }, { x: 36, y: 14 }, { x: 36, y: 24 }, { x: 30, y: 28 }, { x: 8, y: 26 }], r, 0.5);
  const shank = roughPoly([{ x: 36, y: 16.5 }, { x: 108, y: 18.4 }, { x: 116, y: 19.6 }, { x: 108, y: 21 }, { x: 36, y: 22 }], r, 0.3);
  return `<svg class="tool" viewBox="0 0 120 36" aria-hidden="true">
    <path d="${shank}" transform="translate(1.5 4)" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${handle}" transform="translate(1.5 4)" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${shank}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="M40 18 L104 19.2" stroke="${INK.bone}" stroke-width="0.8" opacity="0.8"/>
    <path d="${handle}" fill="${INK.umber}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="M12 19 Q22 14 31 13" stroke="${INK.vellum}" stroke-width="1" fill="none" opacity="0.4"/>
  </svg>`;
}

/** A drawstring pouch: the bag. */
export function pouch(seed = 0): string {
  const r = rand(seed + 31);
  const body = roughPoly([{ x: 14, y: 22 }, { x: 34, y: 22 }, { x: 44, y: 40 }, { x: 40, y: 56 }, { x: 24, y: 60 }, { x: 8, y: 56 }, { x: 4, y: 40 }], r, 1.2);
  const neck = roughPoly([{ x: 15, y: 14 }, { x: 33, y: 14 }, { x: 34, y: 22 }, { x: 14, y: 22 }], r, 0.6);
  return `<svg class="pouch" viewBox="0 0 48 64" aria-hidden="true">
    <path d="${body}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="M12 34 Q24 30 36 34 M10 44 Q24 40 39 45" stroke="${INK.lacquer}" stroke-width="0.8" fill="none" opacity="0.5"/>
    <path d="${neck}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="M13 22 Q24 26 35 22" stroke="${INK.vellum}" stroke-width="1.4" fill="none"/>
    <path class="cord" d="M35 22 Q42 20 44 26 M35 22 Q40 28 37 32" stroke="${INK.vellum}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <path d="M10 40 Q14 33 20 31" stroke="${INK.bone}" stroke-width="1.2" opacity="0.3" fill="none" stroke-linecap="round"/>
  </svg>`;
}

/** A small bound notebook: the formation ledger. */
export function notebookIcon(seed = 0): string {
  const r = rand(seed + 77);
  const cover = roughPoly([{ x: 8, y: 6 }, { x: 42, y: 4 }, { x: 44, y: 58 }, { x: 10, y: 60 }], r, 0.6);
  const pages = roughPoly([{ x: 10, y: 9 }, { x: 45, y: 7 }, { x: 47, y: 60 }, { x: 12, y: 62 }], r, 0.6);
  return `<svg class="notebook-icon" viewBox="0 0 52 66" aria-hidden="true">
    <path d="${pages}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="${cover}" fill="${INK.lapis}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="M14 5.5 L16 59.5" stroke="${INK.lacquer}" stroke-width="1" opacity="0.6"/>
    <path d="${roughPoly([{ x: 22, y: 20 }, { x: 36, y: 19.5 }, { x: 36.5, y: 30 }, { x: 22.5, y: 30.5 }], r, 0.3)}" fill="${INK.bone}" stroke="${INK.lacquer}" stroke-width="0.6"/>
    <path d="M25 24 H33 M25 27 H31" stroke="${INK.lacquer}" stroke-width="0.7"/>
    <path d="M38 4 L38 16 L40.5 13.5 L43 16 L43 4" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="0.5"/>
  </svg>`;
}

/** A worn velvet cushion for a stone that is for sale. The stone is drawn on top of it by the caller. */
export function cushion(seed = 0): string {
  const r = rand(seed + 1201);
  const body = roughPoly([{ x: 8, y: 30 }, { x: 18, y: 22 }, { x: 62, y: 22 }, { x: 72, y: 30 }, { x: 70, y: 44 }, { x: 60, y: 50 }, { x: 20, y: 50 }, { x: 10, y: 44 }], r, 1);
  const tufts = [[20, 28], [60, 28], [16, 44], [64, 44]].map(([x, y]) => `<path d="${roughCircle(x, y, 1.6, r, 0.15, 8)}" fill="${INK.gilt}" stroke="${INK.lacquer}" stroke-width="0.5"/>`).join('');
  let pile = '';
  for (let i = 0; i < 9; i++) {
    const y = 27 + i * 2.6;
    pile += roughLine(16 + r() * 5, y, 64 - r() * 5, y + (r() - 0.5), r, 0.4, 4);
  }
  return `<svg class="cushion-art" viewBox="0 0 80 56" aria-hidden="true">
    <path d="${body}" transform="translate(2 4)" fill="${INK.lacquer}" opacity="0.5"/>
    <path d="${body}" fill="${INK.oxblood}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="${pile}" stroke="${INK.lacquer}" stroke-width="0.5" fill="none" opacity="0.35"/>
    <path d="M14 30 Q40 24 66 30" stroke="${INK.bone}" stroke-width="1" fill="none" opacity="0.25"/>
    ${tufts}
  </svg>`;
}

/**
 * A workshop ticket: a tag of pale wood with the tool for the job burnt into it, hung by a string
 * through a brass eyelet. Pale and on a string, it is never mistaken for a part of the instrument.
 */
export function serviceTicket(id: ServiceId, seed = 0): string {
  const r = rand(hash(`ticket${id}`) + seed);
  const block = roughPoly([{ x: 4, y: 26 }, { x: 18, y: 12 }, { x: 72, y: 10 }, { x: 74, y: 66 }, { x: 18, y: 68 }, { x: 4, y: 54 }], r, 0.7);
  let grain = '';
  for (let i = 0; i < 12; i++) {
    const y = 16 + i * 4.4 + jit(r);
    grain += roughLine(10 + (i < 3 || i > 9 ? 8 : 0), y, 70, y - 2 + jit(r), r, 0.8, 5);
  }
  const eyelet = roughCircle(13, 40, 3.6, r, 0.15, 10);
  const string = `M13 40 C 4 34, 0 22, 6 8 M13 40 C 10 30, 12 18, 9 6`;
  const mark = drawSigil(SERVICE_SIGILS[id], { seed: hash(id), weight: 2.4, amp: 0.25, ink: INK.lacquer, cut: INK.oxblood, depth: 0.6 });
  return `<svg class="ware-art ticket" viewBox="0 0 76 76" aria-hidden="true">
    <path d="${block}" transform="translate(2 4)" fill="${INK.lacquer}" opacity="0.45"/>
    <path d="${block}" fill="${INK.vellum}" stroke="${INK.lacquer}" stroke-width="1"/>
    <path d="${grain}" stroke="${INK.umber}" stroke-width="0.6" fill="none" opacity="0.35"/>
    <path d="${eyelet}" fill="${INK.brass}" stroke="${INK.lacquer}" stroke-width="0.8"/>
    <path d="${roughCircle(13, 40, 1.5, r, 0.05, 6)}" fill="${INK.lacquer}"/>
    <path d="${string}" stroke="${INK.bone}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <g transform="translate(23 18) scale(1.75)">${mark}</g>
  </svg>`;
}
