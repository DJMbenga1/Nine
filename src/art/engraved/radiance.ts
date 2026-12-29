/**
 * Nine sectors echo the rose at the heart of the board. Each part turns
 * around the same pin, leaving the lettering and the relic upright.
 */
const gold = 'var(--sun-gold)';
const ink = 'var(--sun-ink)';
const red = 'var(--sun-red)';
const leaf = 'var(--sun-leaf)';

function repeat(count: number, cut: (i: number) => string) {
  return Array.from({ length: count }, (_, i) =>
    `<g transform="rotate(${360 * i / count})">${cut(i)}</g>`).join('');
}

const star = (r: number, size: number, fill: string) =>
  `<path transform="translate(0 -${r}) scale(${size})" d="M0 -1 Q.1 -.16 .76 0 Q.1 .16 0 1 Q-.1 .16 -.76 0 Q-.1 -.16 0 -1Z" fill="${fill}" stroke="${ink}" stroke-width=".1"/>`;

// A pierced brass chapter ring with a cut gem at every ninth part.
const dial = `<circle r="125" fill="${leaf}" stroke="${ink}" stroke-width="2"/>
  <circle r="120" fill="none" stroke="${gold}" stroke-width="7"/>
  <circle r="115" fill="none" stroke="${ink}" stroke-width="1.5"/>
  <circle r="120" fill="none" stroke="${ink}" stroke-width="5" stroke-dasharray="1 3.19"/>
  ${repeat(9, () => `<path d="M-12 -120L0 -137L12 -120L0 -107Z" fill="${gold}" stroke="${ink}" stroke-width="1.8"/>
    <path d="M-6 -121L0 -130L6 -121L0 -112Z" fill="${red}" stroke="${ink}"/>
    <path d="M-5 -121L0 -129V-121Z" fill="${leaf}"/>`)}`;

const sun = repeat(36, i => {
  const tip = i % 4 === 0 ? 181 : i % 2 ? 144 : 163;
  return `<path d="M-8 -116L0 -${tip}L8 -116Z" fill="${i % 2 ? ink : gold}" stroke="${ink}" stroke-width="1.4"/>
    <path d="M0 -${tip - 5}L6 -116H0Z" fill="${i % 2 ? leaf : red}"/>`;
});

const sparks = repeat(18, i => `${star(i % 2 ? 178 : 148, i % 2 ? 10 : 6, i % 2 ? gold : red)}
  <circle cx="11" cy="-167" r="2.2" fill="${ink}"/>`);

// Nine pierced finials between the long rays. They travel with the existing
// wheel so the final impression takes no extra time, even at Brisk.
const finials = repeat(9, () => `<g class="sun-finial" transform="rotate(20)">
  <path d="M-18 -139Q-29 -161 0 -190Q29 -161 18 -139L0 -125Z" fill="${gold}" stroke="${ink}" stroke-width="2"/>
  <path d="M-14 -143Q-19 -160 0 -182Q19 -160 14 -143L0 -132Z" fill="${red}" stroke="${ink}" stroke-width="1.5"/>
  ${star(157, 16, leaf)}
  <circle cy="-157" r="3" fill="${gold}" stroke="${ink}"/>
</g>`);

/** A small spread of ink and gold, then the separate wheels settle. */
export function radiance(grand: boolean | 'exceptional') {
  return `<svg class="sun-work" viewBox="-160 -160 320 320" data-engraved="" aria-hidden="true">
    ${grand ? `<g class="sun-points">${sun}${grand === 'exceptional' ? finials : ''}</g>` : ''}
    <g class="sun-dial">${dial}</g>
    <g class="sun-sparks">${sparks}</g>
  </svg>`;
}

// A separate die above the winning figure. The nine leaves on each
// branch open out from the jewel, without moving the printed award.
const branch = `<path d="M0 49 Q49 55 94 17" fill="none" stroke="${ink}" stroke-width="2"/>
  ${repeatLeaves()}`;
function repeatLeaves() {
  return Array.from({ length: 9 }, (_, i) => {
    const x = 15 + i * 9;
    const y = 50 - .004 * x * x;
    return `<g transform="translate(${x} ${y}) rotate(${-i * 4})">
      <path d="M0 0Q-4 -10 7 -18Q10 -8 0 0ZM0 0Q12 -2 16 7Q7 9 0 0Z" fill="${gold}" stroke="${ink}"/>
      <path d="M5 -13L0 0L11 5" stroke="${ink}" fill="none" stroke-width=".7"/></g>`;
  }).join('');
}

export const victoryCrest = `<svg class="victory-crest" viewBox="-116 -3 232 65" data-engraved="" aria-hidden="true">
  <g class="victory-leaves">${branch}</g><g transform="scale(-1 1)"><g class="victory-leaves">${branch}</g></g>
  <g transform="translate(0 32)">
    ${repeat(9, () => '<path d="M-5 -14L0 -30L5 -14" fill="' + gold + '" stroke="' + ink + '"/>')}
    <circle r="18" fill="${ink}" stroke="${leaf}"/><circle r="14" fill="${red}" stroke="${gold}" stroke-width="2"/>
    ${star(0, 12, leaf)}
  </g>
  ${[-1, 1].map(side => `<g transform="translate(${side * 49} 19)">${star(0, 8, gold)}</g>`).join('')}
</svg>`;
