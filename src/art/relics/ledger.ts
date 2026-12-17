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

// A portrait tooled into old leather. The hat doesn't quite fit on the cover.
// His monocle serves as the clasp. Each new entry draws another silk out of the binding.
const ledger: RelicDraw = k => {
  const leather = 'M7 13Q7 9 11 9L45 5L51 46L12 52Q8 52 8 48Z';
  const spine = 'M7 13Q7 9 11 9L15 8.5L18 51L12 52Q8 52 8 48Z';
  const ribbon = [I.oxblood,I.gilt,I.lapis,I.verdigris,I.bone,I.oxblood,I.lapis,I.gilt,I.verdigris];
  const ear = 'M25 30L15 26Q16 36 24 36M40 28L52 21Q52 33 42 34';
  const face = 'M22 25Q19 31 24 37Q34 46 43 34Q46 28 41 21Z';
  const hat = 'M20 23L19 17Q18 14 22 14L21 10L25 9L25 5L37 3L38 10L41 11L43 20Z';
  const brim = 'M15 23Q12 26 17 27L46 22Q50 21 48 18Q47 17 42 19L20 22Z';
  const plume = 'M38 18C40 12 48 4 59 3L55 8L51 9L55 10Q52 13 47 13L49 14Z';
  const medallion = 'M19 13L42 10L47 42L21 46Z';
  return k.pin(10,12) + k.part('M7 14L46 8L52 51L13 57Q8 57 8 52Z',I.umber)
    + k.part('M12 45L50 41L51 49L14 55Q10 55 12 45Z',I.bone,.85)
    + k.fine(k.line('M14 52L49 46M15 53.5L39 49.6M28 52L50 48',.38,I.umber))
    + ribbon.map((color,i) => {
      const x = 14+i*3.8, y = 50-i*.58, h = 8+(i%3)*1.25;
      return `<g data-silk="${i}">` + k.part(`M${x} ${y}l.5 ${h} 1.5 -2 1.7 1.8 -.7 -${h}Z`, color,.62)
        + k.glint(`M${x+.8} ${y+2}l.3 ${h-5}`,.45) + '</g>';
    }).join('')
    + k.part(leather,I.verdigris) + k.shade(leather,-54,1.25,.72)
    + k.inlay(spine,I.umber,.9) + k.fine(k.line('M10 11L13 50M13 10L16 50',.44,I.gilt))
    + repeat(4,i=>k.inlay(`M${7+i*.3} ${14+i*11}l8 -1 .3 2.8 -8 1Z`,I.gilt,.64))
    + k.line('M17 12L43 8L49 44L20 49Z',.68,I.gilt)
    + k.inlay(medallion,I.vellum,.72)
    + k.fine(repeat(42,i=>k.line('M'+pt(33,29,11,i/42)+'L'+pt(33,29,13,i/42),.35,I.umber)))
    + k.inlay('M41 47L51 46L50 36L47 38L46 42L41 43Z',I.brass)
    + rivet(k,48,44)
    + k.part(ear,I.vellum,.98) + k.fine(k.line('M18 29l5 4M19 32l3 2M49 25l-6 5M49 28l-5 4',.58))
    + k.inlay(face,I.bone,1.05) + k.shade('M34 39Q47 35 42 24L38 24Z',57,.95,.65)
    + k.tone('M24 34Q31 38 41 32Q34 43 24 34',I.lacquer,1)
    + k.inlay('M27 35l2 .6v2l-2-1Z',I.gilt,.35)
    + k.inlay(oval(26.7,30.5,3.75),I.bone,.6) + k.tone(oval(27,31,2.45),I.lacquer,1)
    + k.glint('M26.3 30.2h.3',1.12)
    + k.inlay('M32 29Q30 34 32 36Q35 38 36 35L33 29Z',I.vellum,.64)
    + k.inlay('M37 26L49 24L50 30L38 31Z',I.umber,.88)
    + k.odd(k.inlay(oval(38,28.5,5.25),I.gilt,1.08)
      + k.inlay(oval(38,28.5,3.9),I.bone,.54) + k.tone(oval(37.5,29,2.25),I.lacquer,1)
      + k.glint('M36.7 28.2h.35',1.14) + k.glint('M38.3 25.5l2 1.3',.76))
    + k.part(hat,I.lacquer,1.06) + k.line('M22 17L22 15L25 15L24 11L27 11L27 6L34 5M39 13l.4 2',.58,I.bone)
    + k.inlay('M30 8l6 -1 1 5 -6 1Z',I.lapis,.6)
    + k.fine(k.line('M31 8l1-.2m1-.2l1-.2m2 .6l.2 1m.2 1l.2 1m-1 1l-1 .2m-1 .2l-1 .2m-1-1l-.2-1m-.2-1l-.2-1',.38,I.bone))
    + k.inlay('M20 20L42 16L43 19L20 23Z',I.gilt,.7)
    + k.part(brim,I.lacquer,.9) + k.line('M16 24L46 19.5',.52,I.bone)
    + k.line('M23 19l15-3',.6,I.gilt)
    + [28,33].map((x,i) => k.inlay(oval(x,17-i,2.28),I.lacquer,.58)
      + k.line(oval(x,17-i,1.93),.53,I.gilt) + k.glint(`M${x-1} ${18-i}l2 -2`,.38)).join('')
    + k.moves(k.part(plume,I.oxblood,.92)
      + k.fine(k.line('M43 14l2-5m0 4l3-6m1 4l4-5M44 15l4-1M47 12l5-1',.53))
      + k.line('M38 18Q48 9 57 5',.53,I.gilt),38,18)
    + k.line('M42 31Q55 33 55 42Q55 52 42 50',1.6)
    + k.line('M42 31Q55 33 55 42Q55 52 42 50',.7,I.gilt)
    + k.part(oval(55,42,2.55),I.gilt,.88) + k.inlay(oval(55,42,1.12),I.umber,.52)
    + k.part('M56 44l2 -1 4 9 -4 2 -1 -2 2 -1 -.7 -1.4 -2 .8 -.6 -1.6 1.8 -.8Z',I.gilt,.76)
    + k.fine(k.line('M24 43q3-2 7-1t10-2M29 43l10-1',.58));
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

export const DRAWINGS: Partial<Record<RelicId,RelicDraw>> = {
  'shopkeepers-ledger': ledger,
  'ninth-notch': notch,
  'first-figure': figure,
  'wells-due': well,
  'unwound-watch': watch,
};
