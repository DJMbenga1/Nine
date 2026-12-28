import { arcPts, dots, EVEN, fill, inPoly, lines, pen, poly, pt, solid, stipple, unique } from './ink';
import { LEAF, MARK, PIGMENT, PRINT } from './engraved/kit';
import { rand } from './rough';
import { omenGlyph } from './omens';
import type { OmenId } from '../game/types';

const CUT = 'var(--omen-cut, #a78e68)';
const DIM_CUT = 'var(--omen-dim-cut, #76654f)';

type Torchlight = 'amber' | 'moon' | 'ember' | 'verdigris' | 'ash';

/** Each Omen takes its own seal, with a lamp wash borrowed from its illustrated plate. */
const TORCHLIGHT: Record<OmenId, Torchlight> = {
  'short-measure': 'amber',
  'missing-points': 'ash',
  'empty-hand': 'moon',
  severance: 'ember',
  fading: 'ash',
  stillness: 'moon',
  waning: 'moon',
  'pale-stone': 'moon',
  'dimmed-instrument': 'verdigris',
  'broken-serpent': 'verdigris',
  'great-silence': 'ash',
  erasure: 'ash',
  'closed-eye': 'moon',
  'fixed-form': 'moon',
  'false-geometry': 'verdigris',
  unison: 'ash',
  'broken-circle': 'ember',
  division: 'amber',
  extinguished: 'ember',
  'black-sun': 'amber',
  hollow: 'ash',
  unwritten: 'moon',
  'great-forgetting': 'ash',
  vanishing: 'verdigris',
  'ninth-seal': 'ember',
  unchanging: 'moon',
  eclipse: 'ember',
  dissonance: 'moon',
  'alchemists-folly': 'verdigris',
  afterimage: 'ash',
  'borrowed-shelf': 'ash',
  'unfinished-figure': 'ash',
};

/** An astronomical diagram whose rings no longer share an axis. */
function brokenSphere(x: number, y: number): string {
  const outer = arcPts(0, 0, 48, 48, -155, 144);
  const ticks = outer.map((point, i) => {
    const length = i % 5 === 0 ? 1.17 : 1.07;
    return poly([point, pt(point.x * length, point.y * length)]);
  }).join('');
  return `<g transform="translate(${x} ${y})">
    ${lines(poly(outer) + ticks, .9, CUT)}
    ${lines(poly(arcPts(0, 0, 43, 43, -150, 138)), .7, DIM_CUT)}
    ${lines(poly(arcPts(7, 4, 30, 20, 20, 338)) + poly(arcPts(-6, -3, 17, 39, -118, 203)), 1, CUT)}
    ${lines('M-58 20L49-22M-19-52L13 44M-28 26L29 12L6-29Z', .84, DIM_CUT)}
    ${solid('M2-9L7-1L1 6L-4-2Z', MARK)}
    ${lines('M-57-25h8m-4-4v8M45 30h7m-3-4v8M-11 58h17M-8 62H2', .9, CUT)}
  </g>`;
}

/** The orbit marks stop short of a disc left solid in the ink. */
function eclipse(x: number, y: number): string {
  const corona = Array.from({ length: 53 }, (_, i) => {
    const angle = i * Math.PI * 2 / 53;
    const inner = 26 + i % 5 * .55;
    const outer = 31 + (i * 7 % 11);
    return poly([pt(inner * Math.cos(angle), inner * Math.sin(angle)),
      pt(outer * Math.cos(angle + .025), outer * Math.sin(angle + .025))]);
  }).join('');
  return `<g transform="translate(${x} ${y})">
    ${lines('M-61 0H-39M41 0H61M0-48V-39M0 40V48M-52 0L0-46L52 0L0 46Z', .78, DIM_CUT)}
    ${lines(corona, 1.05, CUT)}
    <circle r="25" fill="${PRINT}" stroke="${CUT}" stroke-width="1.4"/>
    ${lines(poly(arcPts(0, 0, 22, 22, 132, 271)), 1.5, MARK)}
  </g>`;
}

function torch(): string {
  const bowl = [pt(-30, -1), pt(31, -1), pt(19, 22), pt(8, 30), pt(-9, 30), pt(-20, 21)];
  const hatch = fill(inPoly(bowl), [-31, -2, 63, 34], 55, 3, { r: rand(419), wobble: .42 });
  return `<g transform="translate(80 408)">
    ${dots(stipple(0, -62, 101, 143, 260, rand(85)), 1.35, `var(--omen-cut, ${PIGMENT.ochre})`, ' opacity=".72"')}
    ${lines('M-47-31Q-61-79-25-116M44-25Q61-77 27-121M-50-16Q-67-49-58-74M49-19Q65-54 55-83', 1, DIM_CUT)}
    ${lines('M0-129V-155M-4-139L0-149L4-139L0-132ZM-29-122L-39-142M29-122L39-142M-48-103L-65-119M48-103L65-119M-56-82L-69-88M56-82L69-88', 1.4, CUT)}
    <path d="M0 38L25 78L0 117L-25 78Z" fill="${PRINT}" stroke="${CUT}" stroke-width="1.6"/>
    ${lines('M0 46L20 78L0 109L-20 78ZM-21 78H21M-14 70L-9 65M-17 75L-9 67M10 88L16 82M10 92L14 88', 1.2, DIM_CUT)}
    <path d="M-8 24L-5 126L0 145L6 126L9 24Z" fill="${PRINT}" stroke="${CUT}" stroke-width="1.8"/>
    ${solid(pen([pt(-2, 35), pt(1, 68), pt(-1, 125)], 1.5, { profile: EVEN }), CUT)}
    ${lines('M-8 51L7 44M-8 57L7 50M-8 63L7 56M-6 114L6 107M-6 120L6 113', 1.5, CUT)}
    <path d="M-13 72Q0 76 13 72V83Q0 87-13 83Z" fill="${PRINT}" stroke="${CUT}" stroke-width="1.8"/>
    ${lines('M-13 75Q0 79 13 75M-12 80Q0 84 12 80', 1, CUT)}
    <g class="omen-fire" style="--pencil:url(#§pencil)">
      <path d="M0 5C-31 2-42-21-28-48Q-30-23-18-27C-29-61 7-77 2-112C25-94 8-69 21-52Q30-49 31-66C50-27 31 6 0 5Z" fill="var(--omen-flame-wash, ${PIGMENT.ochre})" stroke="${PRINT}" stroke-width="3"/>
      <path d="M-9 2C-37-21-11-51-9-61Q-7-40-2-42C-9-61 18-77 12-92C31-63 6-54 20-29C33-7 12 4-9 2Z" fill="${LEAF}" stroke="${PRINT}" stroke-width="1.8"/>
      ${lines('M-23-5Q-38-24-27-37M23-9Q36-24 35-43M20-13Q26-23 22-32M-7-6Q-17-20-5-39M4-8Q14-18 9-30M-16-73Q-10-83-6-90M-27-91L-23-100M35-88L38-98M-17-121L-13-131', 1.45, PIGMENT.vermilion)}
    </g>
    ${solid(poly(bowl, true), PRINT, ` stroke="${CUT}" stroke-width="2"`)}
    ${lines(hatch, 1, DIM_CUT)}
    ${lines('M-30 2Q0 8 31 2M-26 9Q0 15 27 9M-20 20Q0 25 20 20M-10 29Q0 35 9 29', 1.65, CUT)}
    ${lines('M-22 7L-10 26M-6 10L-3 29M15 10L9 29', 1.35, CUT)}
  </g>`;
}

/** The Codex sign impressed in a ruled medallion. The Black Sun has its own cut corona. */
function impression(id: OmenId, x: number, y: number): string {
  if (id === 'black-sun') return eclipse(x, y);
  return `<g transform="translate(${x} ${y})">
    ${lines('M-61 0H-44M44 0H61M0-51V-42M0 42V51M-57 0L0-46L57 0L0 46Z', 1, DIM_CUT)}
    <circle r="37" fill="${PRINT}" stroke="${DIM_CUT}" stroke-width="1.5"/>
    ${lines(poly(arcPts(0, 0, 33, 33, -90, 270)), .9, CUT)}
    <g class="omen-impression" transform="translate(-32 -32) scale(1.333)">${omenGlyph(id)}</g>
  </g>`;
}

/** The seal on the wager belongs to the Omen just kept. */
export function omenSeal(id: OmenId): string {
  return `<svg class="omen-seal" data-engraved aria-hidden="true" viewBox="-64 -54 128 108">
    ${impression(id, 0, 0)}
  </svg>`;
}

function lowerBorder(omens: readonly OmenId[]): string {
  const seals = omens.map((id, index) =>
    impression(id, omens.length === 1 ? 400 : 350 + index * 100, 56)).join('');
  const innerRule = omens.length === 1 ? 330 : 280;
  return `<svg class="omen-foot" viewBox="0 0 800 105">
    ${lines(`M12 56H${innerRule}M${800 - innerRule} 56H788M194 61H${innerRule - 6}M${806 - innerRule} 61H606`, 1.05, DIM_CUT)}
    ${seals}
  </svg>`;
}

function margin(id: OmenId, mirrored = false): string {
  return `<div class="omen-margin" data-light="${TORCHLIGHT[id]}" data-omen-lamp="${id}">
    <svg viewBox="0 0 160 1000" preserveAspectRatio="none">
      <use href="#§omen-border"/>
      ${torch()}
      <g transform="${mirrored ? 'translate(160 0) scale(-1 1)' : 'translate(0 0)'}">
        ${impression(id, 80, 146)}
      </g>
    </svg>
  </div>`;
}

export function omenNight(omens: readonly [OmenId, ...OmenId[]]): string {
  const [first, second = first] = omens;
  const border = `
    ${lines('M16 0V1000M21 0V1000M139 0V1000M144 0V1000M80 10L95 34L80 58L65 34ZM80 58V94M80 198V238M80 577V1000', 1.15, DIM_CUT)}
    ${dots(stipple(80, 500, 91, 558, 350, rand(176)), 1.15, DIM_CUT)}
    <g style="display:var(--omen-diagrams, none)">
      ${brokenSphere(80, 733)}
      ${lines('M51 839L80 795L109 839ZM56 851H104M62 860H98M68 869H92M76 878H84', 1, CUT)}
    </g>
    <g style="display:var(--omen-seal-lines, none)">
      ${lines('M31 895Q80 836 128 893M41 913Q81 868 120 907M50 927L94 938L111 924M48 964L80 930L112 964Z', 1.15, CUT)}
    </g>
    `;
  return unique(`<div class="omen-night" aria-hidden="true" data-engraved>
    <svg width="0" height="0" class="omen-definitions"><defs>
      <pattern id="§pencil" width="3" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(29)"><path stroke="white" stroke-width="1.45" d="M1 0V8"/></pattern>
      <g id="§omen-border">${border}</g></defs></svg>
    ${margin(first)}
    ${margin(second, true)}
    ${lowerBorder(omens)}
  </div>`);
}
