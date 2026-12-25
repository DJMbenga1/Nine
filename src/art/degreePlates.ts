import { rand, roughCircle, roughLine } from './rough';

// Each entry is a sequence of pen lifts, a finer second attempt, and a
// correction in red. All coordinates are absolute so a trace can drift.
const copies = [
  { // The empty vessel
    ink: 'M19 18C26 77 71 87 86 21M21 25Q49 74 82 27M55 4C54 37 43 70 48 96M29 78L67 73',
    fine: 'M18 12Q24 66 52 66C65 66 79 53 83 38M35 46Q67 71 88 16M51 20L44 89M30 80L58 74M39 85L55 82',
    red: 'M36 24L68 16M42 10L63 31M56 27L52 45',
    hatch: [33,51,3,1,7,10,8],
  },
  { // Three bodies, imperfectly superimposed
    ink: 'M61 12C27 -5 12 58 51 54C80 50 79 9 53 12M35 35C-5 38 14 100 48 74C65 60 48 34 29 36M69 30C36 35 37 88 72 80C103 73 87 24 64 31',
    fine: 'M26 38Q30 2 58 8M17 46C1 71 35 95 52 67M57 40C29 80 83 103 89 54M48 61L49 94M37 87L55 84',
    red: 'M15 68L54 4M51 8L81 77M89 74L10 65',
    hatch: [34,34,3,0,8,16,7],
  },
  { // The witness
    ink: 'M9 72L46 8M43 5Q65 40 91 74M96 69L5 75M18 50Q46 21 80 48Q49 66 22 49M42 37C27 63 67 61 56 38',
    fine: 'M10 78L42 19M64 34L95 76M13 77L77 71M17 47Q39 23 67 38M23 55Q50 70 75 49M53 42Q51 54 46 46Q47 39 51 40M42 68L44 93M53 71L54 86',
    red: 'M48 27L50 65M39 86L51 94L62 82',
    hatch: [39,42,2,0,3,10,9],
  },
  { // The debt
    ink: 'M54 6Q52 45 46 90M9 44Q36 30 88 24M21 36L25 59M76 23L72 49M10 55Q21 83 38 53M60 45Q71 67 88 43M33 77L62 71',
    fine: 'M18 38L86 26M57 4L46 76M11 62Q23 77 37 60M67 54Q84 59 90 40M40 84L56 80M18 29L22 49M70 15L79 32',
    red: 'M40 19C51 36 67 11 53 9Q42 9 42 22M52 31L47 62M39 89L55 85',
    hatch: [14,54,3,0,4,10,6],
  },
  { // The extinguished wick
    ink: 'M55 5C65 32 18 42 40 64Q46 71 50 72C86 46 54 40 65 20M49 85Q58 62 49 47M22 72L74 70M30 79L65 77',
    fine: 'M40 68Q17 50 47 26L56 10M56 66Q76 47 59 32M42 42Q33 62 52 69M19 74L52 72M46 75L45 95M30 24L39 32M17 46L26 48M73 11L67 22M78 43L88 38',
    red: 'M49 64Q41 55 56 35Q54 49 59 54L49 67M49 70L51 92',
    hatch: [37,49,2,1,6,13,6],
  },
  { // A door written inside a door
    ink: 'M20 85L23 43Q23 25 54 6Q86 31 79 51L77 84M32 79L34 44Q35 33 53 22Q70 36 68 49L65 79M7 85L94 80M52 56C74 40 37 35 45 54L50 55L45 83',
    fine: 'M16 75C22 61 7 39 49 8M60 14Q90 34 79 65M28 68Q26 29 51 17M55 29L62 44L61 74M20 90L77 86M38 94L70 91',
    red: 'M14 54L50 93L87 51M48 46L55 53M54 43L47 56M52 52L54 77',
    hatch: [21,42,0,4,10,-9,9],
  },
  { // A tally struck through
    ink: 'M16 24L28 73M29 17L36 68M44 23L44 76M56 14L52 74M67 24L61 70M80 21L70 78M89 30L76 73M9 62Q58 42 94 32',
    fine: 'M18 22L24 60M29 31L33 77M48 29L43 61M58 21L55 67M83 18L72 62M8 65L76 40M32 81Q59 67 71 84M35 78Q42 99 68 81',
    red: 'M13 38L88 66M21 43L73 59M51 68L50 92',
    hatch: [37,46,4,1,6,-9,7],
  },
  { // The hour pinched shut
    ink: 'M16 18L85 12M25 15Q36 41 74 82M78 12C68 31 51 44 20 85M13 86L86 81M36 28Q48 36 67 25M33 80L48 66L66 80',
    fine: 'M24 12L66 10M82 8L28 80M31 25L82 87M26 90L68 86M51 6L48 29M49 60L46 94M35 19Q15 52 32 70M67 18Q89 51 71 73',
    red: 'M28 48L74 50M42 43L58 56M54 41L45 55',
    hatch: [36,22,4,0,5,9,7],
  },
  { // The last hand kept going over the star
    ink: 'M48 5L75 86L6 35L96 32L25 91L45 4M15 76L84 72L21 16L47 96L78 12L15 76M42 10C-14 27 8 104 63 87C110 74 95 1 43 11',
    fine: 'M50 9L71 81L10 31M8 40L90 30L29 86M14 72L80 74L21 12M30 40L49 93L75 16M29 17Q77 -9 94 45M10 34Q-3 91 59 91M65 88Q80 80 89 65',
    red: 'M52 4L48 97M30 51Q48 33 69 49Q47 66 31 50M45 46Q40 59 54 54L53 44',
    hatch: [43,46,2,0,3,10,6],
  },
  { // The bare shelf
    ink: 'M8 28L92 24M9 33Q50 28 91 30M12 74L90 71M11 79Q48 74 89 77M16 28L18 86M85 26L83 84M27 72C22 52 41 49 39 71',
    fine: 'M10 25L88 21M14 30L15 90M88 29L87 88M24 73Q22 47 34 46Q46 50 41 72M52 70L55 45L74 44L77 70M20 84L79 81M59 58L70 56',
    red: 'M54 42L76 72M76 43L53 71M50 57L80 58',
    hatch: [54,45,4,0,3,20,6],
  },
  { // The tag rewritten
    ink: 'M22 34L50 11L79 32L76 87L24 90L22 34M50 24C41 25 43 36 51 34Q58 29 50 24M50 24Q61 5 88 6M35 52L65 49',
    fine: 'M26 37L49 16L74 35L72 82L28 85L26 37M52 22Q68 1 93 14M34 62L68 58M36 72L61 70M18 30L20 94L81 91',
    red: 'M34 54L67 47M35 47L66 56M50 60L49 80M40 71L59 69',
    hatch: [60,62,3,-1,5,16,6],
  },
  { // A clock with one place worn through
    ink: 'M51 8C6 7 1 81 47 90C101 94 98 9 51 8M50 48L50 22M50 48L27 65M51 45Q43 47 50 53Q57 49 51 45',
    fine: 'M50 13C15 11 9 75 48 84C91 88 91 16 50 13M50 12V19M83 48H89M49 80V88M12 49H18M73 21L77 16M75 74L80 79M25 23L20 18M45 49L25 69',
    red: 'M14 70L32 58M17 60L30 73M22 79L35 66M10 63L28 81',
    hatch: [60,58,4,-2,4,14,7],
  },
  { // Night climbing over the hill
    ink: 'M4 77Q27 48 48 69Q70 43 96 74M68 12C41 13 40 47 69 46C51 39 52 20 68 12M8 23L38 20M6 34L33 32',
    fine: 'M7 82Q30 54 49 73Q73 50 94 79M71 9C37 8 34 53 73 49M5 28L36 26M9 40L31 38M12 46L28 44M20 66L22 78M80 62L81 75',
    red: 'M20 88L20 60M12 68L20 58L29 67M79 21L87 15M82 30L93 29M77 38L87 45',
    hatch: [8,17,4,0,2,30,8],
  },
  { // A thin blessing
    ink: 'M15 48C19 83 80 85 86 47M13 48Q49 35 87 47Q51 60 13 48M50 79L49 92M31 93L69 91M50 6C43 18 41 25 50 28C58 25 57 17 50 6',
    fine: 'M19 51C25 76 75 78 81 50M20 47Q50 41 79 48M34 96L65 95M47 80L46 91M52 10Q47 19 49 25M30 14L27 23M72 12L74 22',
    red: 'M26 60Q50 72 75 59M40 33L60 31M43 38L56 37',
    hatch: [32,60,5,1,3,12,7],
  },
  { // Wax over wax
    ink: 'M50 14C25 5 10 26 16 44C1 65 20 88 40 81C58 98 86 83 82 62C99 43 82 15 63 18Q56 9 50 14M50 30C28 31 28 69 51 69C73 68 72 30 50 30',
    fine: 'M48 19C29 12 15 29 21 46C9 64 26 81 42 76C58 90 80 77 77 60C90 43 78 23 62 24M49 36C35 36 35 62 51 63C66 62 66 36 49 36M50 81L49 97M37 82L32 95',
    red: 'M36 42L64 58M37 59L63 40M50 32L50 67M33 50L68 49',
    hatch: [20,50,3,3,4,13,6],
  },
  { // The drawer that will not open
    ink: 'M10 22L90 18L89 83L11 86L10 22M20 36L80 33L79 69L21 72L20 36M50 48C42 49 43 57 48 57L46 67L56 66L53 56Q58 50 50 48',
    fine: 'M7 18L93 14L93 88L7 90M23 39L76 37L75 66L24 68M12 28L88 25M14 79L87 76M16 86L16 96M84 84L85 95',
    red: 'M16 40L85 66M17 67L83 36M34 27L66 26',
    hatch: [26,40,3,0,2,25,5],
  },
  { // One stair more
    ink: 'M6 90L6 76L24 75L24 61L42 60L42 45L60 44L60 30L78 29L78 14L95 13M6 90L95 88L95 13',
    fine: 'M10 86L10 79L28 78L28 64L46 63L46 48L64 47L64 33L82 32L82 18L91 17M9 69L74 11M33 87L33 75M51 86L51 60M69 85L69 45',
    red: 'M78 14L78 2L96 2M70 8L86 -1M12 62L62 16M54 14L64 14L63 25',
    hatch: [50,66,5,-3,4,16,8],
  },
  { // Two ninths, one laid over the other
    ink: 'M37 9C5 13 4 56 35 58C67 56 68 11 37 9M63 30C33 34 33 80 64 82C96 78 95 33 63 30M36 34L37 97M64 56L63 2',
    fine: 'M36 15C13 18 12 51 36 52C60 50 60 17 36 15M64 36C42 40 41 74 64 76C87 73 87 40 64 36M8 90L92 87M10 5L90 3M29 33Q36 26 44 33M56 57Q64 49 72 56',
    red: 'M50 20L50 82M44 45L57 57M57 44L43 58M37 30V38M33 34H41M64 52V60M60 56H68',
    hatch: [44,34,2,3,8,10,8],
  },
];

const prints = new Map<number, string>();

export function degreePlate(n: number) {
  const cached = prints.get(n);
  if (cached) return cached;
  const random = rand(2048 + n);
  const drift = (size: number) => (random() - .5) * size;
  const ink = 'var(--plate-ink, #211810)';
  const red = 'var(--plate-red, #972818)';
  const { ink: original, fine, red: correction, hatch } = copies[n - 1];
  const [x,y,dx,dy,slant,length,count] = hatch;
  const marks: string[] = [];
  function trace(lines: string, color: string, width: number, variation: number, opacity = 1) {
    for (const line of lines.split('M').slice(1)) {
      const d = line.replace(/-?\d+/g, value => (Number(value) + drift(variation)).toFixed(1));
      marks.push(`<path d="M${d}" stroke="${color}" stroke-width="${(width * (.8 + random() * .4)).toFixed(2)}" opacity="${opacity}"/>`);
    }
  }

  // Dry trial strokes underneath the bolder copy, fixed between renders.
  trace(original, ink, .9, 9, .42);
  trace(original, ink, 2.65, 1.6);
  trace(fine, ink, 1.15, 2.5);
  for (let i = 0; i < count; i++) {
    const a = x + dx*i, b = y + dy*i;
    marks.push(`<path d="${roughLine(a,b+drift(4),a+slant,b+length+drift(5),random,.65)}" stroke="${ink}" stroke-width="1.15"/>`);
  }
  trace(correction, red, 2.2, 2);
  trace(correction, red, .85, 5, .7);
  for (let i = 0; i < 9; i++) {
    const a = (i%2 ? 86 : 14) + drift(18);
    marks.push(`<path d="${roughCircle(a,50+drift(68),.4+random(),random,.3,6)}" fill="${ink}" opacity=".7"/>`);
  }
  const plate = `<svg class="degree-plate" aria-hidden="true" data-engraved preserveAspectRatio="xMidYMid slice" viewBox="-48 -3 196 106" fill="none">
    <g transform="rotate(${drift(10).toFixed(1)} 50 50)">${marks.join('')}</g>
  </svg>`;
  prints.set(n, plate);
  return plate;
}

// A stitched eyelid conceals every unread entry. Only the pen drift changes.
export function degreeWard(n: number) {
  const r = rand(930 + n);
  const stitches = Array.from({ length: 7 }, (_, i) => {
    const x = 20 + 10*i + r()*2;
    const y = 60 - (x-50)**2 / 60;
    const h = 6 + r()*6;
    return roughLine(x-3, y-h, x+2, y+h, r, .9) + roughLine(x+4, y-h+2, x-3, y+h-1, r, .7);
  }).join('');
  return `<svg class="degree-ward" data-engraved aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="currentColor" transform="rotate(${r()*8-4})">
    <path d="${roughCircle(50,49,34,r,1.8)}M12 42Q52 -3 89 44M29 22Q59 1 81 35M52 7L49 36M42 15L60 13M49 68L48 95M39 87L58 84"/>
    <path d="M4 37Q44 82 96 37M15 42Q51 72 89 41" stroke-width="2.7"/>
    <path d="${stitches}" stroke-width="1.6"/>
    <path d="M42 34L59 23M42 22L57 36M50 16L49 42" stroke="#872f20" stroke-width="2"/>
  </svg>`;
}
