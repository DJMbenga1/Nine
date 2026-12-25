import { CIRCLES, POINTED, SKY_LINES, SKY_STONES, SKY_WAY, STARS, skyFinds, type Star } from '../constellation';
import { ENGRAVED } from '../edition';
import type { FormationId } from '../game/types';
import { dyed } from './copywork';
import { EG_WALL } from './engraved/plates/study';
import { n2 } from './ink';
import { rand } from './rough';

/**
 * The pictures of The Missing Constellation: the nine stars in the window, the same sky close to, the
 * chart, the brass disc, a star's own mark, and the study hung with stars. All of them share one sky: a
 * hundred units from its middle to its edge, with north up.
 */

/** Outer, middle and inner. */
export const RADII = [90, 61, 32] as const;
const LIGHT = '#f6e7b2';
const NIGHT = '#17243f';
const PAPER_INK = '#33261a';

export function starPath(rays: number, r: number, x = 0, y = 0): string {
  return `M${Array.from({ length: rays * 2 }, (_, i) => {
    const a = (i * Math.PI) / rays;
    const d = i % 2 ? r * 0.36 : r;
    return `${n2(x + Math.sin(a) * d)} ${n2(y - Math.cos(a) * d)}`;
  }).join('L')}Z`;
}

const spot = (place: number, r: number) => ({ x: Math.sin((place * Math.PI) / 4) * r, y: -Math.cos((place * Math.PI) / 4) * r });

interface SkyLook {
  lit: readonly FormationId[];
  turns: readonly number[];
  ink?: string;
  /** Three circles, with an arrow and a stone on each. */
  circles?: boolean;
  /** Four fixed lines. */
  lines?: boolean;
  /** Places with no star yet are drawn as small rings. */
  unlit?: boolean;
  size?: number;
  bold?: number;
}

/** One sky, drawn round 0 0. Each circle is its own group, so it can turn. */
export function skyArt({ lit, turns, ink = LIGHT, circles = false, lines = false, unlit = false, size = 9, bold = 1 }: SkyLook): string {
  let art = '';
  if (lines) art += `<path d="${Object.values(SKY_LINES).map((place) => { const a = spot(place, 14); const b = spot(place, 104); return `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`; }).join('')}" stroke="${ink}" stroke-width="${bold}" opacity=".55" fill="none"/>`;
  CIRCLES.forEach((_, ring) => {
    const r = RADII[ring];
    const stars = STARS.filter((star) => star.ring === ring);
    const face = stars.map((star) => {
      const { x, y } = spot([6, 0, 2][star.column], r);
      const on = lit.includes(star.id);
      return on ? `<path class="sky-star" d="${starPath(star.rays, size, x, y)}" fill="${ink}"/>`
        : unlit ? `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(size * 0.42)}" fill="none" stroke="${ink}" stroke-width="${n2(bold * 0.9)}" opacity=".7"/>` : '';
    }).join('');
    const rule = circles ? `<circle r="${r}" fill="none" stroke="${ink}" stroke-width="${n2(bold * 0.9)}" stroke-dasharray="5 3" opacity=".6"/>` : '';
    art += `<g class="sky-ring" data-ring="${ring}" style="transform:rotate(${turns[ring] * 45}deg)">${rule}${face}</g>`;
    if (circles) {
      // The arrow stays where it is, between two of the lines, with the stone that turns the circle.
      const way = SKY_WAY[ring];
      const at = (deg: number, d: number = r) => { const a = (deg * Math.PI) / 180; return `${n2(Math.sin(a) * d)} ${n2(-Math.cos(a) * d)}`; };
      const mid = 22.5;
      const reach = 620 / r;
      const tip = mid + way * reach;
      const back = tip - way * (300 / r);
      const stone = { x: Math.sin(((mid - way * reach * 1.25) * Math.PI) / 180) * r, y: -Math.cos(((mid - way * reach * 1.25) * Math.PI) / 180) * r };
      art += `<path d="M${at(mid - way * reach * 0.7)}A${r} ${r} 0 0 ${way > 0 ? 1 : 0} ${at(tip)}M${at(back, r + 4)}L${at(tip)}L${at(back, r - 4)}" fill="none" stroke="${ink}" stroke-width="${n2(bold * 1.8)}" stroke-linecap="round" stroke-linejoin="round"/>${dyed(SKY_STONES[ring], stone.x, stone.y, 4.6)}`;
    }
  });
  return art;
}

/** The three lines joined up, once they are full. */
const joined = (ink: string, width: number) => `<path class="sky-joined" d="${(['west', 'north', 'east'] as const).map((line) => { const a = spot(SKY_LINES[line], RADII[2]); const b = spot(SKY_LINES[line], RADII[0]); return `M${n2(a.x)} ${n2(a.y)}L${n2(b.x)} ${n2(b.y)}`; }).join('')}" stroke="${ink}" stroke-width="${width}" fill="none"/>`;

const plate = (name: string, label: string, body: string) => `<svg class="sky-plate ${name}" data-engraved="true" viewBox="-116 -116 232 232" role="img" aria-label="${label}">${body}</svg>`;

/** A few hundredths of the ordinary stars, always the same ones. */
function dust(n: number, seed: number, w: number, h: number, x = 0, y = 0): string {
  const r = rand(seed);
  return Array.from({ length: n }, () => `<circle cx="${n2(x + r() * w)}" cy="${n2(y + r() * h)}" r="${n2(0.4 + r() * 0.7)}"/>`).join('');
}

/** The window, close to. */
export function windowArt(label: string): string {
  const { stars, turns, solved } = skyFinds();
  const all = stars.length === STARS.length;
  return plate('sky-window', label, `<circle r="114" fill="${NIGHT}" stroke="#6b4d2a" stroke-width="3"/><g fill="#c8cfe0" opacity=".5">${dust(60, 9, 150, 150, -75, -75)}</g>
    ${solved ? joined(LIGHT, 1.4) : ''}${skyArt({ lit: stars, turns, circles: all && !solved, lines: all })}`);
}

/** The Astrolabe's outermost ring, unrolled into the sky it was copied from: every place, lit or not. */
export const astrolabeArt = (label: string) => plate('sky-astrolabe', label, `<circle r="113" fill="#c39a4c" stroke="#33261a" stroke-width="2"/><circle r="108" fill="none" stroke="#33261a" stroke-width=".8"/>
  ${skyArt({ lit: skyFinds().stars, turns: skyFinds().turns, ink: PAPER_INK, unlit: true })}`);

export function chartArt(quarters = 0, bare = false): string {
  const south = quarters ? ['', 'west', 'north', 'east'][quarters % 4] : 'south';
  const body = `${bare ? '' : '<path d="M-113 -112L112 -114L114 113L-111 111Z" fill="#e9dcb8" stroke="#8a7350" stroke-width="1"/>'}<g transform="rotate(${quarters * 90})">
    ${joined(PAPER_INK, 1.1)}${skyArt({ lit: STARS.map(({ id }) => id), turns: [0, 0, 0], ink: PAPER_INK, lines: true })}
    ${CIRCLES.map((_, ring) => `<circle r="${RADII[ring]}" fill="none" stroke="${PAPER_INK}" stroke-width=".7" opacity=".7"/>`).join('')}
    <path d="M-4 101L4 101L0 110Z" fill="#96281d"/></g>`;
  return plate('sky-chart-plate', `The star chart. Nine stars on three circles fill three of the four lines. The empty line points ${south}.`, body);
}

/** The disc: three circles, four lines and nine pins, and the south worn smooth. */
export function discArt(chart: number | null = null): string {
  const pins = STARS.map((star) => { const { x, y } = spot([6, 0, 2][star.column], RADII[star.ring]); return `<circle cx="${n2(x)}" cy="${n2(y)}" r="4" fill="#efd58d" stroke="#33261a" stroke-width="1"/>`; }).join('');
  return plate('sky-disc-plate', `A brass disc with three circles, four lines and nine small pins. The line at the bottom has no pins.${chart === null ? '' : ` The chart lies over it, its empty line to the ${['bottom', 'left', 'top', 'right'][chart % 4]}.`}`,
    `<circle r="113" fill="#b58a3e" stroke="#33261a" stroke-width="2.4"/><circle r="106" fill="none" stroke="#33261a" stroke-width=".8"/>
    <ellipse cy="78" rx="20" ry="32" fill="#e3c57c" opacity=".55"/>
    ${skyArt({ lit: [], turns: [0, 0, 0], ink: '#33261a', lines: true })}${CIRCLES.map((_, ring) => `<circle r="${RADII[ring]}" fill="none" stroke="#33261a" stroke-width="1.2"/>`).join('')}
    ${chart === null ? '' : `<circle r="103" fill="#e9dcb8" opacity=".78"/><g class="sky-laid">${chartArt(chart, true).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`}${pins}`);
}

/** The small disc in the cabinet's empty slot. */
export const discMark = () => `<svg class="sky-disc-mark" data-engraved="true" viewBox="-116 -116 232 232" aria-hidden="true"><circle r="106" fill="#b58a3e" stroke="#33261a" stroke-width="5"/>${RADII.map((r) => `<circle r="${r}" fill="none" stroke="#33261a" stroke-width="3.4"/>`).join('')}<path d="M0 -104V104M-104 0H104" stroke="#33261a" stroke-width="3.4"/><circle r="12" fill="#33261a"/></svg>`;

/** A star's own mark: its points, and which of the three circles it stands on. */
export function starMark(id: FormationId, label = true): string {
  const star = STARS.find((entry) => entry.id === id) as Star;
  const words = `A ${POINTED[star.rays]} star, on the ${CIRCLES[star.ring]} circle`;
  return `<svg class="star-mark" data-engraved="true" viewBox="-12 -12 24 24" ${label ? `role="img" aria-label="${words}"` : 'aria-hidden="true"'}>${label ? `<title>${words}</title>` : ''}${[10.4, 7.4, 4.4].map((r, ring) => `<circle r="${r}" fill="none" stroke="currentColor" stroke-width="${ring === star.ring ? 1.3 : 0.45}"/>`).join('')}<path d="${starPath(star.rays, 4.6, 0, -[10.4, 7.4, 4.4][star.ring] + 1)}" fill="currentColor"/></svg>`;
}

/* ───────────── in the study ───────────── */

/** The window's bars cross here, in each scene's own units: they are the four lines. */
const PANE = ENGRAVED ? { x: 410 * (10 / 3), y: 66 * (10 / 3), s: 0.98 } : { x: 1300, y: 196, s: 1.18 };

/** The nine stars over the window's glass. */
export function windowSky(): string {
  const { stars, turns, solved } = skyFinds();
  const all = stars.length === STARS.length;
  return `<g class="sky-over" pointer-events="none"><g transform="translate(${n2(PANE.x)} ${n2(PANE.y)}) scale(${PANE.s})">${solved ? joined(LIGHT, 1.6) : ''}${skyArt({ lit: stars, turns, circles: all && !solved, size: 8.5 })}</g></g>`;
}

/** The Celestial Study: the wall painted as the night, and the chart across it. */
export function celestialWall(): string {
  if (!skyFinds().celestial) return '<g class="sky-wall"></g>';
  const wall = ENGRAVED ? EG_WALL : { x: 0, y: 0, w: 1600, h: 430 };
  const blue = ENGRAVED ? '#223a63' : '#152447';
  const r = rand(27);
  const sparks = Array.from({ length: 46 }, () => starPath(4 + Math.floor(r() * 3), 2.6 + r() * 4.4, wall.x + r() * wall.w, wall.y + r() * wall.h)).join('');
  // The chart's circles and lines, as wide as the room.
  const chart = (x: number, y: number, s: number) => `<g transform="translate(${n2(x)} ${n2(y)}) scale(${s})" opacity=".7">${RADII.map((ring) => `<circle r="${ring}" fill="none" stroke="${LIGHT}" stroke-width="1"/>`).join('')}${skyArt({ lit: [], turns: [0, 0, 0], lines: true })}</g>`;
  return `<g class="sky-wall" pointer-events="none"><svg x="${n2(wall.x)}" y="${n2(wall.y)}" width="${n2(wall.w)}" height="${n2(wall.h)}" viewBox="${n2(wall.x)} ${n2(wall.y)} ${n2(wall.w)} ${n2(wall.h)}">
    <rect x="${n2(wall.x)}" y="${n2(wall.y)}" width="${n2(wall.w)}" height="${n2(wall.h)}" fill="${blue}" opacity="${ENGRAVED ? 0.9 : 0.86}"/>
    <g fill="${LIGHT}" opacity=".6">${dust(260, 5, wall.w, wall.h, wall.x, wall.y)}</g>${chart(wall.x + wall.w * 0.5, wall.y + wall.h * 0.55, wall.w / 330)}<path d="${sparks}" fill="${LIGHT}"/></svg></g>`;
}
