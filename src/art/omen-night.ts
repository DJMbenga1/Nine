/** Marginalia for the table. Both sides are impressions of the same copperplate. */
function arm(path: string, width: number): string {
  // Nested cuts leave a thin rim along the back and a row of suckers down the middle.
  const bands = ['#090e13', '#ac8a64', '#22373b', '#43605b', '#151f28', '#080e16'];
  const cuts = bands.map((ink, i) => {
    const size = width * [1, .95, .9, .68, .53, .26][i];
    return `<path d="${path}" stroke="${ink}" stroke-width="${size}" stroke-linecap="round" fill="none"/>`;
  });
  return `<g>${cuts.join('')}<path d="${path}" fill="none" stroke="#c09b70" stroke-width="${width * .19}" stroke-linecap="round" stroke-dasharray=".1 ${width * .34}"/>
    <path d="${path}" fill="none" stroke="#291f23" stroke-width="${width * .11}" stroke-linecap="round" stroke-dasharray=".1 ${width * .34}"/></g>`;
}

function watcher(): string {
  const rays = Array.from({ length: 72 }, (_, i) =>
    `<path transform="rotate(${i * 5})" d="M0 24L0 ${i % 3 ? 34 : 46}" stroke="#b38b58" stroke-width=".65"/>`).join('');
  return `<g transform="translate(80 140)">
    <g transform="scale(1.38 1)">${rays}</g>
    <path d="M-54 0Q0-51 54 0Q0 51-54 0Z" fill="#100e14" stroke="#c29860" stroke-width="2"/>
    <path d="M-41 0Q0-35 41 0Q0 35-41 0Z" fill="#cfab72"/>
    <circle r="17" fill="#8b3726" stroke="#321820" stroke-width="2"/>
    <circle r="12" fill="#ea823e"/><path d="M0-16Q-11 0 0 16Q11 0 0-16" fill="#140f17"/>
    <circle cx="-5" cy="-6" r="3" fill="#fff2bd"/>
  </g>`;
}

function torch(): string {
  return `<g transform="translate(80 408)">
    <ellipse rx="139" ry="193" cy="-40" fill="url(#omen-firelight)"/>
    <path d="M-9 3L-6 137L0 153L6 137L9 3" fill="#31191a" stroke="#c07b41" stroke-width="2"/>
    <path d="M0 30V133M-10 48H10M-9 53H9M-7 119H7" stroke="#ae6736" stroke-width="3"/>
    <g class="omen-fire">
      <path d="M0 9C-47-9-33-45-30-64Q-25-42-15-45C-26-82 13-102 0-136C39-99 1-72 25-48L31-77C50-30 26 4 0 9" fill="#e9581b"/>
      <path d="M0 7Q-42-11-17-54L-12-32Q-5-80 12-95Q3-58 21-34Q32-5 0 7" fill="#ffad28"/>
      <path d="M0 5Q-19-5-8-32L-5-21L6-59Q5-41 14-26Q20-9 0 5" fill="#fff4b0"/>
    </g>
    <path d="M-33-8H33L18 24L0 35L-18 24Z" fill="#27171a" stroke="#f3af54" stroke-width="2"/>
    <path d="M-29-2H29M-23 7H23M-17 16H17M-9 25H9" stroke="#ad6534" stroke-width="3"/>
    <path d="M-31-7L-13 23M31-7L13 23M0-8V33" stroke="#ffca6e" stroke-width="2"/>
    <path d="M-38-107l4-9M32-136l2-7M-12-149l3-9M29-94l3-6M-21-86l-2-5" stroke="#ffc766" stroke-width="3"/>
  </g>`;
}

function lowerBorder(): string {
  const curl = arm('M-12 100C54 63 123 116 165 60C196 17 126 5 131 43C135 67 163 51 152 39', 14);
  return `<svg class="omen-foot" viewBox="0 0 800 105">
    <path d="M12 53H315M485 53H788M180 59H310M490 59H620" stroke="#b08a5d"/>
    <g class="omen-deep">${curl}<g transform="translate(800 0) scale(-1 1)">${curl}</g></g>
    <path d="M325 53L400 13L475 53L400 93Z" fill="none" stroke="#ab8550"/>
    <circle cx="400" cy="53" r="24" fill="#161923" stroke="#d2a76c"/>
    <path d="M400 30A23 23 0 1 0 400 76Q374 53 400 30" fill="#e2b87a"/>
    <g class="omen-abyss" transform="translate(320 -87)">${watcher()}</g>
  </svg>`;
}

export function omenNight(): string {
  const stars = Array.from({ length: 60 }, (_, i) =>
    `<circle cx="${(i * 71) % 160}" cy="${(i * i * 31) % 1000}" r="${i % 4 ? .8 : 1.6}" fill="#f6cd88"/>`).join('');
  const border = `<path d="M11 0V1000M16 0V1000M144 0V1000M149 0V1000" stroke="#937650" opacity=".55"/>
    <path d="M80 10L97 38L80 66L63 38ZM80 66V238M80 580V1000" fill="none" stroke="#937650" stroke-width="1.5"/>
    ${stars}
    <g style="display:var(--arms, none)">
      ${arm('M-32 1015C164 915 130 795 61 826C14 848 57 905 84 873', 28)}
      ${arm('M-26 992C148 881 -43 785 72 681C143 615 181 734 119 753C72 766 62 709 101 708', 21)}
    </g>
    <g style="display:var(--eyes, none)">
      ${arm('M161 1072C-38 987 200 856 75 780C-53 704 124 604 44 550C9 526 -10 574 23 581', 17)}
      ${arm('M-24 -22C98 18 -8 173 57 212C108 242 148 193 119 175', 13)}
      ${watcher()}
    </g>
    ${torch()}`;
  return `<div class="omen-night" aria-hidden="true" data-engraved>
    <svg class="omen-margin" viewBox="0 0 160 1000" preserveAspectRatio="none">
      <defs>
        <radialGradient id="omen-firelight">
          <stop stop-color="#ffdb74"/><stop offset=".26" stop-color="#ffa21f" stop-opacity=".74"/>
          <stop offset=".65" stop-color="#ce4816" stop-opacity=".31"/><stop offset="1" stop-color="#c43313" stop-opacity="0"/>
        </radialGradient>
        <g id="omen-engraving">${border}</g>
      </defs>
      <use href="#omen-engraving"/>
    </svg>
    <svg class="omen-margin" viewBox="0 0 160 1000" preserveAspectRatio="none"><use href="#omen-engraving"/></svg>
    ${lowerBorder()}
  </div>`;
}
