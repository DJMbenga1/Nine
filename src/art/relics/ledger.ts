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

// The Shopkeeper keeps nine silk places. The rack draws the used ends out of the binding.
const ledger: RelicDraw = k => {
  const leather = 'M9 12Q9 9 13 9L46 5L51 46L14 51Q10 51 10 47Z';
  const plume = 'M42 34Q40 13 59 4L58 14L54 17L58 16Q57 22 52 24L55 24Q52 30 42 34Z';
  const colors = [I.oxblood,I.gilt,I.lapis,I.verdigris,I.bone,I.oxblood,I.lapis,I.gilt,I.verdigris];
  return k.pin(12,12) + k.part('M9 13L47 9L52 51L15 56Q9 56 9 51Z',I.umber)
    + k.part('M12 45L50 41L51 49L14 54Q11 54 12 45Z',I.bone,.85)
    + k.fine(k.line('M14 51L49 46M16 52.6L39 49.6M28 50.7L50 48',.38,I.umber))
    + colors.map((color,i) => {
      const x = 15+i*3.8, y = 49-i*.5, h = 9+(i%3)*1.25;
      return `<g data-silk="${i}">` + k.part(`M${x} ${y}l.5 ${h} 1.5 -2 1.7 1.8 -.7 -${h}Z`, color,.62)
        + k.glint(`M${x+.8} ${y+2}l.3 ${h-5}`,.45) + '</g>';
    }).join('')
    + k.part(leather,I.verdigris) + k.shade(leather,48,2.2,.28)
    + k.tone('M9 12L16 9L18 50L11 50Z',I.lacquer,.45)
    + k.line('M15 10L17 50M18 12L43 9L47 43L20 47Z',.8,I.gilt)
    + k.fine(k.line('M20 14L41 11L45 41L22 45ZM13 12L15 49',.4,I.brass))
    + repeat(4,i=>k.inlay(`M9 ${15+i*10}l7 -1 .3 3 -7 1Z`,I.brass,.65))
    + k.inlay('M36 6L46 5L47 15L43 14L41 10L37 10ZM41 47L51 46L50 36L46 38L46 42L41 43Z',I.brass)
    + rivet(k,44,8) + rivet(k,48,44)
    + k.fine(repeat(36,i=>k.line('M'+pt(32,28,10,i/36)+'L'+pt(32,28,i%3 ? 11.5:13,i/36),.54,I.gilt)))
    + k.inlay('M31 25L48 23L49 30L32 31Z',I.umber)
    + k.inlay('M32 16L36 22L44 28L36 34L32 40L28 34L20 28L28 22Z',I.brass)
    + k.odd(k.inlay('M21 28Q32 15 43 28Q32 41 21 28Z',I.gilt) + k.inlay(oval(32,28,5),I.verdigris)
      + k.tone(oval(32,28,2.2,4),I.lacquer,1) + k.glint('M30 26l1 -1',1.7))
    + k.moves(k.part(plume,I.bone,1) + k.shade(plume,155,1.45,.5)
      + k.tone('M59 4Q48 21 42 34Q56 28 59 4Z',I.brass,.35)
      + k.line('M56 10Q46 23 39 41',1.8) + k.glint('M56 10Q45 25 40 39',.72),40,39);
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
