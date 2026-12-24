/** The lamp with nine wicks: lit up to the ninth Degree, and each flame ringed as the second nine are kept. */
export function nineLamp(degree: number, className = 'nine-lamp'): string {
  const wicks = Array.from({ length: 9 }, (_, i) => {
    const x = 12 + i * 12;
    const y = 27 + Math.abs(i - 4) * -0.7;
    const lit = i < degree;
    return `<g class="wick${lit ? ' lit' : ''}" style="--w:${i}" transform="translate(${x} ${y})"><path d="M0 0V-4" stroke="currentColor" stroke-width="1.1"/>
      ${lit ? `<g class="wick-flame"><path d="M0 -3C-5 -6 -1 -10 0 -15C2 -10 5 -7 0 -3Z" fill="#b04a22" stroke="currentColor" stroke-width=".7"/><path d="M0 -4Q-2 -6 0 -9Q2 -6 0 -4" fill="#ffe19b"/></g>` : ''}
      ${i < degree - 9 ? '<circle cy="-8.5" r="7.6" fill="none" stroke="#c9933e" stroke-width="1.1" stroke-dasharray="2.4 1.2"/>' : ''}</g>`;
  }).join('');
  return `<svg data-engraved="true" class="${className}" viewBox="0 0 120 50" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    ${wicks}
    <path d="M4 24Q60 33 116 24Q110 40 78 41L83 47H37L42 41Q10 40 4 24Z" fill="#a8653c" stroke="currentColor" stroke-width="1.5"/>
    <path d="M13 31Q60 38 107 31M27 36.500H93M44 44H77" stroke="currentColor" stroke-width=".7"/>
    <path d="M18 32l5 4m3-2 4 4m4-3 4 4M99 32l-3 4m-6-2-2 4" stroke="currentColor" stroke-width=".6"/>
  </svg>`;
}

/** A picture frame about its own middle, 58 by 74: ruled and empty, or with the figure of three stones sitting for it. */
export function figurePicture(drawn: boolean, ink = '#241911', paper = '#eadfbd'): string {
  return `<g class="figure-picture" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-29 -37H29V37H-29Z" fill="#8a5a2b" stroke="${ink}" stroke-width="2"/>
    <path d="M-29 -37l7 7M29 -37l-7 7M29 37l-7 -7M-29 37l7 -7" stroke="${ink}" stroke-width="1"/>
    <path d="M-22 -30H22V30H-22Z" fill="${paper}" stroke="${ink}" stroke-width="1.3"/>
    ${drawn ? `<g fill="none" stroke="${ink}" stroke-width="1.2">
      <circle cy="-10" r="5.500" fill="#a9321d"/><circle cy="2" r="6.500" fill="#a9321d"/><circle cy="16" r="8" fill="#a9321d"/>
      <path d="M-9 -14.500H9M-5 -15V-23H5V-15" fill="${ink}"/>
      <path d="M-6 1L-15 -5M6 1L14 7M14 7l3 -2M14 7l1 3.500M-15 -5l-3 0M-15 -5l-1 -3"/>
      <path d="M-2 -10.500h.1M2 -10.500h.1" stroke="${paper}" stroke-width="1.6"/><path d="M-2 -7.500Q0 -6 2 -7.500" stroke="${paper}" stroke-width=".9"/>
      <path d="M-17 25H17"/></g>` : `<path d="M-17 25H17" stroke="${ink}" stroke-width=".9"/>`}
  </g>`;
}

/** The dark page: nine small fires under the ink, and once it cracks, the broken board beneath. */
export function darkPage(cracked: boolean): string {
  const fires = Array.from({ length: 9 }, (_, i) => {
    const a = (200 + i * 17.5) * Math.PI / 180;
    return `<path transform="translate(${(80 + 52 * Math.cos(a)).toFixed(1)} ${(86 + 52 * Math.sin(a)).toFixed(1)})" d="M0 4C-4 1 -1 -2 0 -6C1 -2 4 1 0 4Z" opacity="${i === 8 ? 0.35 : 0.8}"/>`;
  }).join('');
  const hatch = Array.from({ length: 34 }, (_, i) => `M${14 + (i % 3)} ${12 + i * 3.2}Q80 ${8 + i * 3.3} ${146 - (i % 4)} ${11 + i * 3.2}`).join('');
  return `<svg data-engraved="true" viewBox="0 0 160 124" aria-hidden="true" fill="none" stroke-linecap="round">
    <path d="M10 6L149 9L151 117L8 119Z" fill="#1d1610"/><path d="${hatch}" stroke="#46382a" stroke-width=".8"/>
    <g fill="none" stroke="#8a7350" stroke-width="1">${fires}</g>
    ${cracked ? `<path d="M46 44L70 37L96 41L117 36L112 66L119 98L88 95L70 101L42 97L49 72Z" fill="#eadfbd" stroke="#1d1610"/>
      <g stroke="#241911" stroke-width="1.5"><path d="M54 50H78M88 50H108V72M108 82V92H54V50M66 60H96V82H66ZM81 50V60M81 82V92M54 71H66M96 71H103"/></g>
      <path d="M117 36L149 16M42 97L12 113M96 41L90 9M119 98L146 112" stroke="#8a7350"/>`
    : '<circle cx="80" cy="82" r="13" fill="#0f0b08" stroke="#8a7350" stroke-width=".7" stroke-dasharray="1 3"/>'}
  </svg>`;
}

/** The unsigned page: a line for each Omen, ruled where it is still to come. */
export function unsignedPage(done: number, total: number, signed: boolean): string {
  const rows = Array.from({ length: total }, (_, i) => {
    const x = i % 2 ? 84 : 14;
    const y = 14 + Math.floor(i / 2) * 6.4;
    const w = 44 + (i * 17) % 16;
    return i < done ? `<path d="M${x} ${y}q3 -4 6 0t6 0t5 -1t7 1t6 -2t5 2t${w - 38} -1" stroke="#604630" stroke-width="1.1"/>` : `<path d="M${x} ${y + 1}H${x + 58}" stroke="#604630" stroke-width=".35"/>`;
  }).join('');
  return `<svg data-engraved="true" viewBox="0 0 160 128" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M5 4L154 6L156 122L4 124Z" fill="#eadfbd" stroke="#241911"/>${rows}
    ${signed ? '<path d="M96 116C101 101 108 106 104 114S112 106 115 113S122 106 124 113S132 108 146 110M92 119Q120 115 149 117" stroke="#8e2c22" stroke-width="1.6"/>' : '<path d="M94 117H148" stroke="#241911" stroke-width=".6"/>'}</svg>`;
}
