import { INK as I } from '../palette';
import type { RelicKit, RelicDraw } from './kit';
import type { RelicId } from '../../game/types';

const repeat = (count: number, draw: (i: number) => string) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const oval = (x: number, y: number, r: number, h = r) =>
  `M${x-r} ${y}a${r} ${h} 0 1 0 ${2*r} 0a${r} ${h} 0 1 0 ${-2*r} 0Z`;
const pt = (x: number, y: number, radius: number, turn: number) => {
  const a = turn * Math.PI * 2;
  return [x + radius*Math.cos(a), y + radius*Math.sin(a)].map(n => n.toFixed(2)).join(' ');
};
const rivet = (k: RelicKit, x: number, y: number, r = 1) =>
  k.inlay(oval(x,y,r), I.gilt, .5) + k.tone(oval(x-.22,y-.25,r*.32), I.bone, 1);
function wheel(k: RelicKit, x: number, y: number, r: number, teeth: number) {
  const cog = repeat(teeth*4, i => (i ? 'L' : 'M') + pt(x,y,i%4 < 2 ? r : r*.8,i/(teeth*4))) + 'Z';
  return k.part(cog,I.brass,.9) + k.inlay(oval(x,y,r*.58),I.umber,.7)
    + repeat(5,i => k.line(`M${x} ${y}L${pt(x,y,r*.63,i/5)}`,1.3,I.gilt)) + rivet(k,x,y,r*.28);
}

// The study's eye, chased into the lock. Each new entry draws out a length of silk.
const ledger: RelicDraw = k => {
  const leather = 'M6 13Q6 10 10 9L45 4L51 46L14 52Q9 53 9 49Z';
  const spine = 'M6 13Q6 10 10 9L14 8.4L18 51.4L14 52Q9 53 9 49Z';
  const boards = k.part('M6 14L45 9L52 51L15 57Q10 58 9 53Z',I.umber)
    + k.part('M12 45L50 41L51 49L14 55Q10 55 12 45Z',I.vellum,.85)
    + k.fine(k.line('M14 52L49 46M15 53.5L39 49.6M28 52L50 48',.38,I.umber))
    + repeat(9,i => {
      const x = 14+i*3.8, y = 50-i*.58, h = 7.7+(4-Math.abs(i-4))*.84;
      return `<g data-silk="${i}">` + k.part(`M${x} ${y}l.5 ${h} 1.3 -1.5 1.35 1.2 -.6 -${h}Z`, I.oxblood,.52)
        + k.glint(`M${x+.7} ${y+2}l.3 ${h-4}`,.33) + '</g>';
    })
    + k.part(leather,I.verdigris) + k.shade(leather,-54,1.14,.62)
    + k.inlay(spine,I.umber,.93) + k.line('M8 11L11.4 50M12.5 10L16.5 50',.42,I.gilt)
    + repeat(4,i => k.inlay(`M${6+i} ${14+i*10.3}q2.8 -2 8 -1.4l.3 2.6q-5 0 -8 1.4Z`,I.brass,.62)
      + k.glint(`M${7+i} ${14.3+i*10.3}l4 -.96`,.51))
    + k.line('M16 10L43 6L48.5 44L20 48.8ZM18 11.5L41.7 8L46.5 42.6L21.5 46.7Z',.49,I.gilt)
    + k.inlay('M35 5.5L45 4L46.5 14L44 13L42 9L37 8Z M41 47.6L51 46L49.6 36L47.4 38L46.7 42L42 44Z',I.brass,.77)
    + rivet(k,43,6.6) + rivet(k,48,44)
    + k.inlay('M36 25L49 22L50 30L37 31Z',I.umber)
    + k.line('M43 25L48 24M44 29L49 28',.55,I.gilt);

  // A nine-stud bezel surrounds a sunburst. Only the brass ring turns in its seat.
  const lock = '<g transform="rotate(-8 32 27)">'
    + k.fine([1,-1].map(s => `<g transform="translate(32 27) scale(${s} ${s})">`
      + k.line('M-9 -15Q-9 -11 -4 -13T0 -16Q3 -11 5 -14M-8 -14Q-5 -16 -4 -13M-8 -12q2 -1 1 -2',.5,I.gilt)
      + k.tone('M0 -14L-1.3 -16.5L0 -18.5L1.3 -16.5Z',I.gilt,1) + '</g>').join(''))
    + '</g>'
    + k.inlay(oval(32,27,12.8),I.brass,1.08) + k.inlay(oval(32,27,11.8),I.lacquer,.5)
    + k.moves(repeat(9,i => {
      const angle = i*2*Math.PI/9 - Math.PI/2;
      return rivet(k,32+10.8*Math.cos(angle),27+10.8*Math.sin(angle),.97);
    }) + k.fine(repeat(36,i => k.line('M'+pt(32,27,10.1,i/36)+'L'+pt(32,27,11.35,i/36),.32,I.gilt))),32,27)
    + k.line(oval(32,27,9.4),.45,I.gilt)
    + '<g transform="rotate(-8 32 27)">'
    + repeat(32,i => k.tone('M'+pt(32,27,3,(i-.65)/32)+'L'+pt(32,27,i%2 ? 7.3 : 9,i/32)+'L'+pt(32,27,3,(i+.65)/32)+'Z',I.gilt,1))
    + k.odd(k.inlay('M23.5 27Q32 17.7 40.5 27Q32 36.3 23.5 27Z',I.bone,.8)
      + k.inlay(oval(32,27,3.88),I.brass,.55) + k.tone(oval(32,27,2.52),I.lacquer,1)
      + k.glint('M31.25 25.9h.29',1.35))
    + '</g>';

  const chain = 'M47 26C56 22 61 28 56 36';
  const key = k.line(chain,1.7) + k.line(chain,.75,I.gilt)
    + k.part(oval(55,38,3.55),I.brass,.85) + k.inlay(oval(55,38,2.1),I.umber,.56)
    + k.glint('M53 36Q54 35 55 35',.6)
    + k.part('M54.6 41L56.6 40.8L59 53L53 54.2L52.6 52L54.6 51.6L54.4 50.4L52.4 50.8L52 49L56 48.2Z',I.gilt,.85)
    + k.inlay('M54 42L57.5 41.4L57.8 42.8L54.3 43.5Z',I.brass,.52);
  return k.pin(10,11) + boards + key + rivet(k,47,26,1.42) + lock;
};

const notch: RelicDraw = k => {
  const rod = 'M7 45L38 9L45 5L54 12L53 18L21 55L12 56L6 51Z';
  return k.pin(47,11)
    + k.part(rod,k.finish(I.umber,'wood'))
    + k.tone('M7 45L38 9L45 5L49 10L12 53Z',I.brass,.62)
    + k.tone('M13 55L53 12L53 18L21 55Z',I.lacquer,.42)
    + k.glint('M10 43L39 9L44 7M14 52L51 11',.8)
    + k.fine(k.line('M10 48L17 39Q20 37 24 31L38 14M14 46L24 36Q28 31 32 28L45 11M19 51L27 42L30 40L48 19M28 30q-6 10-1 4t1-4',.52,I.lacquer,.8))
    + repeat(9,i => {
      const x = 17+2.88*i, y = 34-3.34*i;
      const cut = k.inlay(`M${x} ${y}l7 8 -9 -5Z`,i===8 ? I.gilt : I.lacquer,.52)
        + k.glint(`M${x-2} ${y+3}l8 4.6`,i===8 ? 1.7 : .64);
      return i===8 ? k.odd(cut + k.line('M37 8l-1-4M34 11l-6-2M34 8l-3-4',1,I.gilt)) : cut;
    })
    + k.inlay('M41 7L46 4L56 12L54 18Z',I.brass) + rivet(k,52,12)
    + k.part('M7 45L17 54L12 57L5 52Z',I.brass)
    + repeat(5,i => k.inlay(`M${10+i*1.1} ${42-i*1.1}l10 12 2 -1 -10 -13Z`,I.oxblood,.7))
    + k.line('M9 44L17 37M21 52L25 47',1,I.gilt)
    + k.moves(k.line('M19 47C32 34 33 62 43 46C50 31 33 30 35 42C36 48 50 49 54 38',3.4)
      + k.line('M19 47C32 34 33 62 43 46C50 31 33 30 35 42C36 48 50 49 54 38',2,I.oxblood)
      + k.glint('M21 45Q25 43 29 47M36 37Q39 33 42 36',.7)
      + k.inlay('M54 36L60 32L58 37L60 39L54 40Z',I.oxblood) + rivet(k,54,39,2),19,47);
};

const figure: RelicDraw = k => {
  const left = 'M5 12Q20 7 32 16V53Q18 44 5 49Z';
  const right = 'M32 16Q43 7 50 9L59 19V49Q44 44 32 53Z';
  return k.pin(10,14)
    + k.part('M3 15Q16 10 32 19Q47 10 61 15V54Q47 50 35 57H29Q17 50 3 54Z',I.lapis)
    + k.line('M5 52Q17 48 31 55Q45 48 59 52',1,I.gilt)
    + k.part('M26 43L24 60L28 57L31 61L32 43Z',I.oxblood,.9)
    + k.part(left,I.bone,1) + k.part(right,I.bone,1)
    + k.tone('M24 12Q29 24 27 50L32 53L38 49Q35 31 40 11L32 16Z',I.umber,.2)
    + k.shade('M29 14L32 16L35 14L34 51L32 53L29 51Z',-45,1.4,.48)
    + k.line('M8 17V45Q18 42 29 48V18Q17 12 8 15M36 18V47Q46 42 56 45V18',.7,I.oxblood)
    + k.inlay('M12 19H20L17 21V29L20 31H12L14 29V21Z',I.lapis,.55)
    + k.fine(k.line('M11 18Q16 15 21 18M11 32Q18 35 21 32M22 21l5 1M22 24l4 1M22 27l5 1M22 30l4 1',.76,I.brass)
      + repeat(4,i=>k.line(`M11 ${35+i*2.2}q4 -1 7 .1t${i===3 ? 4:9} 1.6`,.67,I.umber)))
    + k.line('M38 23H54V39H38ZM41 26H51V36H41ZM44 29H48V33H44ZM46 23V29M38 31H44M46 39V33M54 31H48',.75,I.lapis)
    + repeat(3,i=>k.inlay(oval(38+8*i,23,1.8),I.oxblood,.6) + k.glint(`M${37.4+8*i} 22.4h.6`,.65))
    + k.line('M40 42Q47 40 53 42',.8,I.brass)
    + k.moves(k.odd(k.inlay('M50 9Q51 14 48 20Q54 18 59 19Z',I.gilt)
      + k.line('M50 18L52 13M52 18L53 15M54 18L55 16',.48,I.umber)
      + k.glint('M50 10L58 18',.8)),54,14);
};

const well: RelicDraw = k => {
  const water = oval(32,45,23,7);
  const face = oval(32,21,15,16);
  return k.pin(31,8)
    + k.part('M5 44Q32 32 59 44L57 53Q32 67 7 53Z',I.umber)
    + k.shade('M6 46Q32 58 58 46L57 53Q32 67 7 53Z',65,1.4,.6)
    + k.part(oval(32,44,27,10), I.vellum)
    + k.inlay(water,I.lapis)
    + k.fine(k.line('M8 49L12 48L12 56M20 53L23 51L23 59M39 59L40 52L44 53M52 56L52 49L56 48M6 42L11 43M54 43L58 42',.8))
    + k.odd(repeat(3,i=>k.line(oval(32,45,5+i*6,1.6+i*1.6),.74,i===0 ? I.gilt:I.bone)))
    + k.moves(k.part(oval(34,21,16,17),I.brass)
      + k.fine(repeat(11,i=>k.line('M'+pt(34,21,16,(i-5)/24)+'l-3 .5',.6)))
      + k.part(face,I.oxblood,1) + k.tone(face,I.brass,.65) + k.shade(face,32,2,.36)
      + k.line(oval(32,21,13,14),1,I.gilt)
      + k.fine(repeat(36,i=>k.line('M'+pt(32,21,11,i/36)+'l.1 .1',1.05,I.gilt)))
      + k.inlay(oval(32,21,9),I.umber,.65)
      + k.inlay('M37 14C23 15 26 30 37 28Q29 22 37 14Z',I.gilt,.8)
      + k.tone('M37 16L38 20L41 21L38 22L37 26L36 22L33 21L36 20Z',I.bone,1)
      + k.glint('M19 17Q21 9 29 7M34 35Q40 34 43 29',1.1),32,20)
    + k.line('M10 16Q6 22 11 28M6 13Q0 22 6 30M54 16Q58 22 53 28M58 13Q64 22 58 30',1.25,I.gilt)
    + k.glint('M15 42l5 -1M42 48l5 -1M32 39v3',.8);
};

const watch: RelicDraw = k => {
  const dial = oval(27,35,19);
  const coil = repeat(129,i => (i ? 'L' : 'M') + pt(31,30,1+i*.143,i/36));
  return k.pin(20,11) + k.part(oval(21,10,6),I.brass) + k.inlay(oval(21,10,3.4),I.umber)
    + k.part('M16 13L26 10L28 16L18 20Z',I.brass)
    + k.fine(k.line('M18 13l1 4M20 12l1 5M22 12l1 4M24 11l1 5',.7))
    + k.part(oval(27,36,23),I.brass) + k.glint('M6 34Q7 22 17 18M9 48Q14 55 21 56')
    + k.inlay(dial,I.bone) + k.line(oval(27,35,15),.6,I.umber)
    + repeat(60,i=>k.line('M'+pt(27,35,i%5 ? 17.6:15.6,i/60)+'L'+pt(27,35,18.6,i/60),i%5 ? .51:1.6,i===15 ? I.oxblood:I.lacquer))
    + k.inlay(oval(27,35,14),I.umber) + k.shade(oval(27,35,14),-47,1.6,.6)
    + wheel(k,21,40,7,12) + wheel(k,32,41,5,9)
    + wheel(k,51,13,8,12) + wheel(k,54,50,6,9)
    + k.odd(k.moves(k.line(coil+'Q6 16 29 9C45 3 61 20 56 34',3.45)
      + k.line(coil+'Q6 16 29 9C45 3 61 20 56 34',1.92,I.gilt)
      + k.fine(k.glint('M18 16Q36 -1 52 17M22 24Q30 16 40 25M38 39Q44 35 43 28',.68))
      + k.inlay(oval(31,30,3.3),I.oxblood) + rivet(k,31,30,1.4)
      + k.inlay('M54 31L59 32L57 38L53 37Z',I.brass)
      + k.line('M55 35l2 -1',.68),31,30));
};

// A banded cabochon cradled in a brass coin weight.
const moneylender: RelicDraw = k => {
  const rim = oval(32,32,24,25);
  const gem = 'M15 25L24 14L40 14L49 25L45 41L32 51L19 41Z';
  return k.pin(32,9) + k.part(rim,I.brass) + k.shade(rim,-38,2,.5)
    + k.inlay(oval(32,32,21,22),I.umber) + k.line(oval(32,32,22,23),.63,I.gilt)
    + repeat(8,i => k.line('M'+pt(32,32,19,i/8)+'L'+pt(32,32,23,i/8),1.3,I.gilt))
    + k.part(gem,I.verdigris) + k.shade(gem,48,2,.4)
    + k.line('M18 22Q27 16 34 24T48 24M16 27Q24 19 33 29T48 28M17 33Q25 25 32 34T46 35M20 40Q26 31 31 39T43 42',1,I.gilt,.68)
    + k.glint('M18 24L25 16H36M20 26L26 19',1.15)
    + k.odd(k.moves(k.part(oval(42,43,12),I.brass) + k.inlay(oval(42,43,9),I.gilt)
      + k.line('M38 39L42 36L46 39V44L41 50M38 39V43L42 45L46 44',1.8,I.umber)
      + k.glint('M34 38Q37 33 43 33'),42,43));
};

const penumbra: RelicDraw = k => {
  const rays = repeat(16,i => k.part('M'+pt(32,32,17,(i-.45)/16)+'L'+pt(32,32,i%2 ? 26 : 30,i/16)
    +'L'+pt(32,32,17,(i+.45)/16)+'Z',i%2 ? I.brass : I.gilt,.9));
  return k.pin(32,7) + rays + k.part(oval(32,32,20),I.brass) + k.inlay(oval(32,32,17.5),I.gilt)
    + k.fine(repeat(32,i => k.line('M'+pt(32,32,13,i/32)+'L'+pt(32,32,18,i/32),.5,I.oxblood)))
    + k.odd(k.moves(k.part(oval(37,32,16.7),I.lacquer) + k.inlay(oval(37,32,14.6),I.lapis)
      + k.shade(oval(37,32,14.6),-43,1.24,.72)
      + k.line('M25 32Q37 22 49 32Q37 42 25 32Z',1,I.gilt)
      + k.inlay(oval(37,32,4.9),I.lacquer) + rivet(k,37,32,2)
      + k.glint('M23 25Q27 17 35 17'),32,32));
};

const wire: RelicDraw = k => {
  const post = (x: number) => k.part(`M${x-3} 13h6v37h-6Z`,I.brass)
    + k.inlay(oval(x,13,5,6),I.umber) + rivet(k,x,13,3)
    + repeat(4,i => k.line(`M${x-4} ${17+2*i}l8 2`,1.25,I.gilt))
    + k.glint(`M${x-1.8} 26v19`,.9);
  const strand = 'M5 31L14 28Q20 16 26 30T37 30T50 28L59 31';
  return k.pin(14,10) + post(14) + post(50)
    + k.part('M7 46H57L60 54L56 57H8L4 54Z',I.umber)
    + k.line('M6 52H58M10 48H54',.84,I.gilt) + rivet(k,14,52,2) + rivet(k,50,52,2)
    + k.line('M14 20H50M14 40H50',1,I.brass)
    + k.odd(k.moves(k.line(strand,3.2) + k.line(strand,1.45,I.gilt)
      + k.line('M29 14L27 8M33 14L36 7M33 42L34 45',1.25,I.brass)
      + k.part(oval(32,36,4),I.verdigris) + k.glint('M30 35L31 34'),32,29));
};

const blackTestament: RelicDraw = k => {
  const cover = 'M7 11L45 5L53 47L14 54Z';
  return k.pin(10,12) + k.part('M7 12L16 17L55 49L55 54L15 60L10 57Z',I.umber)
    + k.part('M14 51L53 44L54 52L15 58Z',I.vellum)
    + k.line('M17 55L50 50M19 56L35 54',.6,I.umber)
    + k.part(cover,I.lacquer) + k.shade(cover,34,1.8,.54)
    + k.line('M14 10L21 53M18 13L42 9L48 43L24 47Z',.9,I.gilt)
    + repeat(4,i => k.inlay(`M${8+i*1.68} ${15+10*i}l8 -1.3.5 3-8 1.3Z`,I.brass))
    + k.line('M30 15L24 24L33 36L39 21ZM30 15L34 21L29 25L35 29L33 36M24 24L39 21',1.1,I.bone)
    + k.part('M39 45L40 60L45 55L49 59L51 44Z',I.oxblood)
    + k.odd(k.moves(k.part(oval(45,43,10),I.oxblood) + k.line(oval(45,43,8),.74,I.gilt)
      + k.line('M40 45L44 39L48 47L50 41',1.45,I.gilt) + k.glint('M38 39L41 36'),45,43));
};

const funeralUrn: RelicDraw = k => {
  const bowl = 'M21 17H43Q38 23 47 29C56 36 43 46 37 49L39 53H25L27 49C21 46 8 36 17 29Q26 23 21 17Z';
  return k.pin(32,8)
    + k.line('M19 36C0 26 9 19 23 26M45 36C64 26 55 19 41 26',4,I.umber)
    + k.line('M19 36C0 26 9 19 23 26M45 36C64 26 55 19 41 26',1.5,I.brass)
    + k.part(bowl,I.lapis) + k.shade(bowl,-56,1.5,.66)
    + k.line('M22 22H42M19 27Q32 31 45 27M17 40Q32 44 47 40M25 48Q32 50 39 48',1.46,I.gilt)
    + repeat(5,i => k.inlay(`M${20+i*6} 31l2.6 4-2.6 4-2.6-4Z`,I.brass,.55))
    + k.glint('M18 31Q14 35 21 40M23 42L27 46',.94)
    + k.part('M23 52H41L45 57H19Z',I.brass) + k.glint('M23 54H38')
    + k.odd(k.moves(k.part('M16 17Q32 1 48 17V19H16Z',I.brass)
      + k.line('M18 16H46',1,I.umber) + k.glint('M23 13L30 10')
      + k.part(oval(32,8,4),I.oxblood) + k.glint('M30 7L31 6'),32,17));
};

export const DRAWINGS: Partial<Record<RelicId,RelicDraw>> = {
  'moneylenders-stone': moneylender, 'the-penumbra': penumbra, 'resonant-wire': wire,
  'black-testament': blackTestament, 'funeral-urn': funeralUrn,
  'shopkeepers-ledger': ledger,
  'ninth-notch': notch,
  'first-figure': figure,
  'wells-due': well,
  'unwound-watch': watch,
};
