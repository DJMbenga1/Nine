import { rand } from './rough';

// Printed in two passes. The central figures are cut out of the black ground,
// then the narrow red lines cross both the ground and the exposed paper.
const ink = '#201a16', leaf = '#f4e9cf', blood = '#a02313';
const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const path = (d: string, stroke = ink, width = 1, fill = 'none') =>
  `<path d="${d}" stroke="${stroke}" fill="${fill}" stroke-width="${width}"/>`;
const ring = (x: number, y: number, r: number, stroke = ink, width = 1, fill = 'none') =>
  `<circle cx="${x}" cy="${y}" r="${r}" stroke="${stroke}" fill="${fill}" stroke-width="${width}"/>`;
const turn = (angle: number, drawing: string) => `<g transform="rotate(${angle})">${drawing}</g>`;
const mirror = (drawing: string) => drawing + `<g transform="scale(-1 1)">${drawing}</g>`;

function eye() {
  return path('M-32 0Q0 -23 32 0Q0 21 -32 0Z',ink,1.5,leaf)
    + repeat(6,i => path(`M-31 ${-2-i}Q0 ${-26-i*2} 31 ${-2-i}`,leaf,.65))
    + ring(0,-1,10,ink,1,ink)
    + repeat(32,i => turn(i*11.25,path('M0 5L0 9',leaf,.55)))
    + ring(0,0,4,blood,2) + ring(2,-2,1,leaf,1,leaf);
}

function figure(n: number) {
  switch (n) {
    case 1: // A pierced lunula
      return path('M-29 -21Q0 18 29 -21Q25 12 0 19Q-25 12 -29 -21Z',leaf,1,leaf)
        + repeat(9,i => path(`M-28 -19Q0 ${24+i*2} 28 -19`,ink,.65))
        + path('M-15 -23H15M-5 -29H5M0 -34V35M-4 24L0 35L4 24',blood,2)
        + ring(0,-13,5,leaf,1.4);
    case 2: // Three bodies in conjunction
      return repeat(3,i => turn(120*i,ring(0,-12,19,leaf,1.15)
        + repeat(5,k => path(`M-17 -20Q0 ${-40+k*2} 17 -20`,leaf,.6))))
        + path('M0 -26L23 14H-23Z',blood,1.8) + ring(0,0,7,leaf,1.5,ink);
    case 3:
      return path('M0 -34L32 20H-32Z',leaf,1.6) + path('M0 33L31 -19H-31Z',blood,2) + eye();
    case 4: // The two suspended weights
      return mirror(path('M0 -35L4 -20L0 33M0 -14L29 -22L21 -15M19 -19L11 9H27L19 -19',leaf,1.2)
        + repeat(6,i => path(`M10 ${9+i}Q19 ${25+i*.5} 28 ${9+i}`,leaf,.7))
        + ring(19,3,3,blood,1.6,blood)) + path('M-9 23H9M-5 28H5M0 -25V35',blood,1.8);
    case 5: // Extinction
      return repeat(12,i => path(`M0 21C${-36+i*2} 8 ${-2+i} -8 -9 -30Q${34-i*2} 1 0 21`,leaf,.85))
        + path('M-21 19H21M-13 24H13M-4 29H4',leaf,1.3)
        + path('M0 -11L5 6L0 31L-5 6Z',blood,1,blood);
    case 6: // A sealed passage
      return repeat(8,i => {
        const x=24-i*2;
        return path(`M-${x} 22V-4Q-${x} ${-22+i*2} 0 ${-33+i*2}Q${x} ${-22+i*2} ${x} -4V22`,leaf,.85);
      }) + path('M-27 22H27M-22 26H22M-15 30H15',leaf,1)
        + ring(0,-3,6,blood,1.5,blood) + path('M0 0L4 22H-4Z',blood,1,blood);
    case 7: // Seven waning bodies
      return repeat(7,i => turn(i*360/7,ring(0,-23,7,leaf,.8,leaf)+ring(2,-25,6,ink,1,ink)
        + path('M0 -15L5 8L0 0L-5 8Z',leaf,.85)))
        + path('M-23 28L23 -28M-17 28L27 -25',blood,1.7);
    case 8: // The constriction
      return repeat(10,i => path(`M${-24+i*2} -23L${24-i*2} 23M${24-i*2} -23L${-24+i*2} 23`,leaf,.76))
        + path('M-24 -24H24M-24 24H24M-17 -28H17M-17 28H17',leaf,1.1)
        + path('M-11 20L0 9L11 20Z',blood,1,blood) + ring(0,0,3,blood,1,blood);
    default: // The ninth star
      return repeat(9,i => turn(40*i,path('M0 -35L12 24L0 12L-12 24Z',leaf,.95)))
        + ring(0,0,20,blood,2,ink) + '<g transform="scale(.6)">' + eye() + '</g>'
        + path('M0 12V34M-5 26H5',blood,2);
  }
}

const prints = new Map<number, string>();
export function degreePlate(n: number) {
  const cached = prints.get(n);
  if (cached) return cached;
  const random = rand(2048+n);
  const seal = n % 3 === 0;
  const outside = 'var(--plate-ink, #201a16)';
  const accent = 'var(--plate-red, #a02313)';
  const rays = repeat(144,i => {
    const length = 42 + random()*9 + (i%12===0 ? 6 : 0);
    return turn(i*2.5,path(`M-.45 37L0 ${length.toFixed(1)}L.45 37`,outside,.3,outside));
  });
  const wings = mirror(path('M39 0H104M47 -3H86M47 3H86M57 -9V9M62 -6V6',outside,.85)
    + path('M69 0L78 -4L90 0L78 4Z',outside,1,outside)
    + ring(57,0,4,blood,1.3,leaf) + ring(101,0,1.5,outside,1,outside));
  const perimeter = seal
    ? path('M0 -54L47 27H-47Z',accent,1.65)
      + repeat(3, i => turn(i*120,ring(0,-53,2.5,outside,1,accent)))
    : ring(0,0,44,outside,.7);
  const plate = `<svg class="degree-plate" aria-hidden="true" data-engraved preserveAspectRatio="xMidYMid slice" viewBox="-106 -57 212 114">
    ${rays}${perimeter}${wings}
    ${ring(0,0,39,ink,1.5,leaf)}${ring(0,0,36,ink,1,ink)}
    ${repeat(60,i => turn(i*6,path('M0 32V36',leaf,.6)))}
    ${figure(n)}
  </svg>`;
  prints.set(n,plate);
  return plate;
}
