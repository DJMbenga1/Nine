/** The same die is used on the study's binding and the title page. */
export function printerEye(ink: string, paper: string, iris: string) {
  const rays = Array.from({ length: 56 }, (_, i) => {
    const y = i % 2 ? 15 : i % 4 ? 17 : 19;
    return `<path transform="rotate(${(i * 360) / 56})" d="M-.46 -10.6 L0 -${y} .46 -10.6Z"/>`;
  }).join('');
  return `<g fill="${ink}">${rays}
    <circle r="10.3" fill="${paper}" stroke="${ink}" stroke-width=".58"/>
    <circle r="9.1" fill="none" stroke="${ink}" stroke-width=".36" stroke-dasharray=".4 .85"/>
    <path d="M-12 0Q0 -12 12 0Q0 12 -12 0" stroke="${paper}" stroke-width="1.55"/>
    <path d="M-10 .3Q0 -8.2 10 .3Q0 10 -10 .3" fill="${paper}"/>
    <circle r="4.3" cy=".2" fill="${iris}" stroke="${ink}" stroke-width=".8"/>
    <circle r="2.7" cy=".2"/><circle cx="1.4" cy="-1.2" r="1.05" fill="${paper}"/>
    <path d="M-7 5Q0 10 7 5Q0 11 -7 5"/>
  </g>`;
}

export function paintedBinding(): string {
  const ink = '#211710',
    gold = '#f4d58a',
    hide = '#72271d',
    dark = '#391913';
  const row = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const diamond = 'M0 -1.75L1 0L0 1.75L-1 0Z';
  const corner = `<path fill="${gold}" d="M0 0H14L10 3H6L3 6V10L0 14Z" stroke="${ink}" stroke-width=".5"/>
    <circle cx="2.2" cy="2.2" r=".82" fill="${ink}"/>
    <path fill="none" d="M4 14Q4 5 14 4M6 16Q7 8 16 6M6 13L13 6" stroke="${gold}" stroke-width=".42"/>
    <path d="${diamond}" transform="translate(8 8) rotate(45)" fill="${gold}"/>`;
  const clasp = `<path d="M105 3H91L88 0L91 -3H105Z" fill="${gold}" stroke="${ink}" stroke-width=".7"/>
    <path d="M95 2H104V-2M99-2V2M101-2V2" stroke="${dark}" fill="none" stroke-width=".48"/>
    <circle cx="92.5" r="1.15" fill="${ink}"/>`;
  return `<g class="bound-volume" stroke-linejoin="round" font-family="IM Fell English SC,serif">
    <title>Open the Codex</title>
    <path d="M-3 6H97L104 78H-4Z" fill="${ink}" opacity=".45"/>
    <path d="M1 9H99L103 75Q103 77 101 77H2Q-2 77-2 71V12Z" fill="${dark}" stroke="${ink}" stroke-width=".9"/>
    <path d="M6 62H101V75H6Z" fill="#ecdbb1" stroke="${ink}" stroke-width=".75"/>
    <path d="${row(7, (i) => 'M6 ' + (68 + i * 0.93) + 'q40 ' + ((i % 3) - 1) + ' 95 .1')}" stroke="#6e4928" stroke-width=".28" fill="none"/>
    <path class="book-ribbon" d="M70 70H77L79 84L74.2 81L71 85Z" fill="#b64029" stroke="${ink}" stroke-width=".62"/>
    <path d="M5 0H97L103 68H6Z" fill="${hide}" stroke="${ink}" stroke-width="1"/>
    <path d="${row(61, (i) => 'M' + (6 + i * 1.49) + ' .65l' + (0.9 + i * 0.08) + ' 66.8')}" stroke="${ink}" opacity=".28" stroke-width=".4" fill="none"/>
    <path d="M6 0Q0-1 0 3L-2 72Q-2 66 7 68L9 75H6L5 70V1Z" fill="${dark}" stroke="${ink}" stroke-width=".85"/>
    ${row(5, (i) => `<path d="M-.7 ${6 + i * 13.9}q4-1 8 0m-8 1.6q4-1 8 0" stroke="${gold}" stroke-width=".65" fill="none"/>`)}
    <path d="M8 2L9 66M11 2H95L100.4 66H11ZM12.6 4H93.6L98.6 64H12.6Z" fill="none" stroke="${gold}" stroke-width=".53"/>
    <path d="M14 5.4H92L97 62.6H14Z" fill="none" stroke="${gold}" stroke-width=".5" stroke-dasharray=".45 1.35"/>
    <g transform="translate(10 .6)">${corner}</g><g transform="translate(96.6 .6) scale(-1 1)">${corner}</g>
    <g transform="translate(10 67.4) scale(1 -1)">${corner}</g><g transform="translate(102 67.4) scale(-1 -1)">${corner}</g>
    <g transform="translate(-4 21)">${clasp}</g><g transform="translate(-1.6 49)">${clasp}</g>
    <g fill="${gold}">
      <text x="54" y="19" font-size="10.8" letter-spacing=".4" text-anchor="middle">The Codex</text>
      <path stroke="${gold}" fill="none" stroke-width=".55" d="M25 22H51M57 22H83M35 59H51M57 59H73"/>
      <path transform="translate(54 22)" d="${diamond}"/><path transform="translate(54 59)" d="${diamond}"/>
      ${row(
        2,
        (i) => `<g transform="translate(54 40) scale(${i ? 1 : -1} 1)">
        <path stroke="${gold}" stroke-width=".55" fill="none" d="M16 0H35M27-6V6M23-4L31 4M23 4L31-4"/>
        <circle cx="27" r="2.1"/><path transform="translate(21 -10) scale(.75)" d="${diamond}"/>
        <path transform="translate(21 10) scale(.75)" d="${diamond}"/>
      </g>`
      )}
    </g>
    <g transform="translate(54 40) scale(1.16 .9)">${printerEye(gold, hide, ink)}</g>
  </g>`;
}
