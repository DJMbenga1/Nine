import { claspOpen, type DepthId, type DepthState } from '../game/depths';

// Engraved into the wood below the grooves. Keep ornaments out of the playing paths.
const pair = (d:string) => `<path d="${d}"/><path transform="translate(100 0) scale(-1 1)" d="${d}"/>`;
const four = (d:string) => pair(d)+`<g transform="translate(0 100) scale(1 -1)">${pair(d)}</g>`;
const star = 'M6 2L7 5L10 6L7 7L6 10L5 7L2 6L5 5Z';
const leaf = 'M3 17Q4 4 17 3Q5 15 6 6Q17 8 3 17ZM5 5Q10 1 13 2M5 5Q1 10 2 13';

function account(d?:DepthState) {
  const open=d && claspOpen(d);
  const clasp=['M50 43H46L43 46V54L46 57H50Z','M50 43H54L57 46V54L54 57H50Z']
    .map((path,i)=>`<path d="${path}" class="dp-clasp" style="--part:${open?(i?1.65:-1.65):0}px"/>`).join('');
  const page='M3 15Q25 9 49 16V85Q25 78 3 85Z';
  const transform='translate(100 0) scale(-1 1)';
  const rules=Array.from({length:12},(_,i)=>`<path d="M5 ${19+i*5.5}h40"/>`).join('');
  return `<g stroke-width=".55">${pair(page+'M3 16L1 18V88Q24 82 49 88V85M45 16V83M5 13Q23 7 47 14')}</g>
    <g class="paid-page" transform="${d?.rightPage?transform:''}">
      <path d="${page}" fill="currentColor" fill-opacity=".14" stroke-width=".85"/>
      <path d="M18 12V4L22 7L26 4V12Z" fill="currentColor"/>
    </g>
    <g opacity=".42">${rules}<g transform="${transform}">${rules}</g></g>
    <path d="M50 16V85M48 18H52M48 22H52M48 78H52M48 82H52" stroke-width=".45"/>
    <g stroke-width=".55">${clasp}</g>
    ${open?`<path d="M50 39V61M48 41L50 38L52 41M48 59L50 62L52 59" stroke="#ffcf52" stroke-width="1.25" class="dp-gold"/>`:''}
    ${d?.signed?`<path class="dp-signature" pathLength="1" stroke-dasharray="1" stroke-width=".62" d="M32 93Q39 87 43 89Q46 92 40 96Q42 88 48 88Q52 88 45 95L50 92Q48 97 54 91Q52 96 57 93Q61 90 57 91Q56 94 66 90M36 97Q53 94 68 95"/>`:''}
    ${four(star)}`;
}

export function boardPlate(id:DepthId, d?:DepthState) {
  const n=d?.turn??0;
  switch (id) {
    case 'counter': return account(d);
    case 'hourglass': return four('M17 5H44M18 7H40M7 19C6 36 31 43 42 50M9 20C8 34 32 42 45 50M5 25Q4 36 18 42')+
      `<path transform="rotate(${n%8<4?0:180} 50 50)" d="M44 69L50 77L56 69M47 68L50 72L53 68M50 59V67" stroke-width=".7"/>`;
    case 'mirror':return four('M1 18V1H18M3 14V3H14M6 5L5 6M10 5L5 10')+
      '<path d="M49 4V96M51 4V96M47 12L50 5L53 12L50 19ZM47 88L50 95L53 88L50 81Z" stroke-width=".42"/>';
    case 'garden':return four(leaf+'M16 19Q22 10 26 16Q30 21 25 22Q21 23 24 18Q12 18 21 24M5 24Q3 13 15 12');
    case 'altars':return four(star)+pair('M14 43Q24 44 26 35M28 34L26 30L24 34M15 45Q26 46 28 36M31 46L39 55M35 55H39V51')+
      '<path d="M45 50L50 45L55 50L50 55ZM48 50H52M50 48V52"/>';
    case 'stair':return '<path d="M3 65H14V72H22V80H30V87H38V95H3ZM5 69H11V75H19V83H27V90H35M97 47H84V36H71V24H58V12H45V4H97ZM95 44H87V33H74V21H61V9H48"/>';
    case 'lantern':return four(star+'M11 11L19 19M9 12L14 21M12 9L21 14M16 8L23 11M8 16L11 23');
    case 'furnace':return pair('M3 29Q8 24 4 18Q11 19 11 25Q22 19 15 7Q27 11 25 23Q31 19 32 12M7 28Q14 31 19 19M21 23L22 19')+
      pair('M6 66Q10 81 30 83M11 70Q16 78 30 80M9 84V94H35M15 89H31M21 90V94');
    case 'cathedral':return pair('M6 23V6H22M8 22Q10 9 23 8M4 83Q7 65 23 65Q31 73 32 95M8 82Q12 69 23 69Q29 76 29 94M2 96V87Q9 74 16 76Q23 82 23 96ZM8 95V87Q12 80 16 80Q20 83 20 95')+
      '<path d="M44 3L50 1L56 3M46 5H54M48 3H52"/>';
    case 'chess':return four('M1 17V1H17M3 15V3H15M4 12L12 4M4 8L8 4');
    case 'serpent':return four('M3 21Q3 4 18 3L27 5L18 9L15 7Q8 7 3 21ZM20 5h1M10 8L12 4');
    case 'observatory':return four(star)+pair('M16 2H28L25 4M84 98H72L75 96')+
      '<circle cx="50" cy="50" r="6"/><path d="M50 41L51 49L59 50L51 51L50 59L49 51L41 50L49 49Z"/>';
    case 'flood':return four('M2 13Q3 6 10 6Q8 2 2 5Q10 -2 15 6Q18 10 25 8M5 12Q6 9 10 9M3 15Q8 11 11 14');
  }
}

// Small marks should read the same on platforms with different emoji fonts.
const marks:Partial<Record<DepthId,string>>={
  hourglass:'M4 3H16M4 17H16M5 3Q5 8 10 10Q5 12 5 17M15 3Q15 8 10 10Q15 12 15 17M7 6H13M7 16L10 14L13 16',
  garden:'M10 7C3 0 0 10 7 10C0 16 10 20 10 13C16 20 20 10 13 10C20 4 10 0 10 7ZM9 10H11',
  counter:'M5 10A5 5 0 1 1 15 10A5 5 0 1 1 5 10M10 2V18M2 10H18',
  altars:'M10 3L4 15H16ZM10 8V12M8 11H12',
  mirror:'M10 2V18M7 4Q0 10 7 16M13 4Q20 10 13 16',
  lantern:'M10 2V18M2 10H18M5 5L15 15M5 15L15 5',
  furnace:'M10 18Q2 14 6 6L9 10Q13 7 11 2Q23 12 10 18ZM10 17L12 12',
  cathedral:'M10 1L12 8L18 10L12 12L10 19L8 12L2 10L8 8Z',
};
export function seatMark(id:DepthId) {
  return marks[id] ? `<svg data-engraved="true" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[id]}"/></svg>` : '';
}
