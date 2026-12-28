// Things kept between the leaves of the Shopkeeper's book.
import type { RelicDraw } from './kit';
import { INK } from '../palette';

const { brass, bone, gilt, verdigris, oxblood, lapis, umber, vellum } = INK;
export const oval = (x:number, y:number, r:number, h=r) =>
  `M${x-r} ${y}a${r} ${h} 0 1 0 ${2*r} 0a${r} ${h} 0 1 0 ${-2*r} 0Z`;
export const around = (x:number,y:number,n:number,draw:(i:number)=>string) =>
  Array.from({length:n},(_,i)=>`<g transform="rotate(${360*i/n} ${x} ${y})">${draw(i)}</g>`).join('');

// The minute hand has been removed and pinned to the outside.
const minute: RelicDraw = k => {
  const gold = k.finish(brass,'brass');
  return [
    k.part(oval(30,9,6), gold),k.inlay(oval(30,9,3.6),bone),
    k.part('M25 14V9H35V14',gold), k.part(oval(30,36,23),gold),
    k.shade('M52 30Q59 54 31 59Q19 58 13 51Q49 64 52 30Z'),
    k.inlay(oval(30,35,19),bone), k.fine(k.line(oval(30,35,15),.5)),
    around(30,35,12,i=>k.line('M30 17v'+(i%3?3:5),i%3?1:2)),
    k.inlay('M32 35L22 25L28 36L34 40Z',lapis), k.inlay(oval(30,35,2.4),gold),
    k.odd(k.moves(k.part('M39 41L49 15L57 7L56 19L42 42L39 51L35 50Z',k.finish(oxblood,'ruby'))+
      k.glint('M40 40L54 14'),40,41)), k.pin(40,41),
  ].join('');
};

const flower: RelicDraw = k => [
  k.part('M9 14L45 5L56 49L46 48L42 54L38 51L18 59Z',vellum),
  k.shade('M9 14L14 13L23 57L18 59Z',-45),k.line('M17 17L42 11M24 51L37 48',.65),
  k.line('M28 22Q44 31 38 55',2.3,verdigris),
  k.part('M39 46Q27 46 23 37Q33 35 39 46ZM39 40Q37 31 50 26Q50 37 39 40Z',k.finish(verdigris,'emerald')),
  k.fine(k.line('M26 38L37 44M40 38L48 29',.6)),
  k.moves(around(27,24,5,()=>k.inlay('M27 24Q15 13 23 8Q28 5 29 10Q37 8 33 16Z',k.finish(lapis,'sapphire'))+
    k.glint('M27 20L25 12M28 18L30 13',.8)),27,24),
  k.odd(k.part('M13 40Q6 30 4 41Q5 48 16 48Z',lapis)+k.glint('M7 40L12 45')),
  k.inlay(oval(27,24,5),gilt),k.pin(27,24),
].join('');

const edge: RelicDraw = k => [
  k.part('M5 44L19 13L50 4L42 26L58 21L49 48L18 58Z',k.finish(lapis,'glass')),
  k.inlay('M6 44L19 13L50 4L42 26L29 29L20 46Z',k.finish(bone,'silver')),
  k.shade('M18 58L19 46L29 29L42 26L36 43Z',62),
  k.fine(k.line('M14 39L27 16M18 39L35 11M29 25L37 12',1,bone)),
  k.odd(k.moves(k.inlay('M13 28Q21 18 36 21Q24 32 13 28Z',bone)+
    k.inlay(oval(24,24,3.5),lapis)+k.glint('M23 23h1'),24,24)),
  k.part('M18 58L17 53L45 44L53 26L58 21L50 49Z',k.finish(brass,'brass')),
  k.line('M21 55L45 47L50 39',.8), k.pin(48,46),
].join('');

export const flame = (x:number,y:number) => `M${x} ${y}c-11 -6 1 -12 -1 -21c11 12 7 18 1 21Z`;
const wick: RelicDraw = k => [
  k.part('M26 41L39 41L38 54L50 56V60H14V56L26 53Z',k.finish(brass,'brass')),
  k.shade('M32 44H39L38 54L49 56L32 55Z'),k.fine(k.line('M25 50H39M17 57H48')),
  ...[14,50,32].map((x,i)=>{
    const y = 27;
    return k.part(`M${x-6} 41V${y}h12V41Z`,bone)+k.line(`M${x} ${y}v-6`,1.7)+
      k.moves(k.inlay(flame(x,y-3),k.finish(i===2?lapis:oxblood,i===2?'sapphire':'ruby'))+
        k.glint(`M${x} ${y-6}q-3 -2 0 -8`,1.7),x,y);
  }),
  k.odd(k.inlay('M26 27Q29 32 31 30V34Q34 40 35 34V31L38 27Z',vellum)),
  k.part('M4 38Q32 44 60 38L56 44L36 48H28L8 44Z',k.finish(gilt,'brass')),
  k.pin(32,44),
].join('');

// An abacus with a missing rail. One bead rolls off the foot of the frame.
const sum: RelicDraw = k => [
  k.part('M5 5H58V52H52V12H12V47H39V54H5Z',k.finish(umber,'wood')),
  k.shade('M5 5H12V54H5Z',45,2),k.glint('M8 7H55M7 9V48'),
  ...[18,29,40].map((y,r)=> k.line(`M12 ${y}h40`,2,brass)+
    [17,25,33,46].map((x,i)=>r===2 && i===2?'':k.inlay(oval(x,y,3.7,5),i===r?oxblood:gilt)+k.glint(`M${x-1} ${y-3}v2`)).join('')),
  k.fine(k.line('M15 50H36M55 12V48',.8,bone)),
  k.odd(k.moves(k.part(oval(44,54,5,6),k.finish(oxblood,'ruby'))+k.inlay(oval(44,54,1.6),umber),44,54)),
  k.pin(52,9),
].join('');

const ember: RelicDraw = k => [
  k.part('M8 39L22 25L39 33L45 23L58 34L51 51L26 57L12 51Z',k.finish(umber,'wood')),
  k.shade('M12 43L48 36L51 51L26 57L12 51Z',-51),
  k.line('M9 39L26 46L57 34M26 46L26 56M40 41L44 52',1.4,gilt),
  k.fine(k.line('M16 45L22 49M15 47L21 51M29 50L37 47',.8,vellum)),
  k.moves(k.part('M30 44C7 36 16 20 26 16Q24 27 30 24Q37 18 31 3C52 12 52 35 30 44Z',k.finish(lapis,'sapphire'))+
    k.inlay('M31 41Q20 32 35 26L39 17Q45 35 31 41Z',bone),30,41),
  k.odd(k.inlay('M31 38L33 33L37 31L35 36Z',oxblood)),k.pin(47,44),
].join('');

const punch: RelicDraw = k => {
  const gold=k.finish(gilt,'brass');
  return [
    k.part('M5 47L55 38L60 46V51L14 59L5 55Z',gold),
    k.shade('M14 54L60 46V51L14 59Z'), k.line('M5 47L14 54L60 46'),
    k.part('M14 45L13 21L23 18L26 44L19 49Z',k.finish(brass,'brass')),
    k.fine(k.line('M18 25L19 47M22 30L23 44',.8)),
    k.moves(k.part('M12 25Q10 18 15 16L47 5Q56 2 59 12L54 17L24 26Z',gold)+
      k.inlay('M33 11L49 5Q56 4 58 12L54 16L35 20Z',k.finish(oxblood,'ruby'))+
      k.part('M35 21L46 19L48 30L39 34Z',k.finish(bone,'silver'))+k.glint('M36 13L51 8'),18,21),
    k.odd(k.inlay('M25 43L47 33L56 41L34 49Z',bone)+[33,37,41,45,42,46].map((x,i)=>k.inlay(oval(x,i<4?42-i*1.7:43-(i-4)*2,1),umber)).join('')),
    k.pin(18,21),
  ].join('');
};

const pupil: RelicDraw = k => [
  k.part('M5 20L28 16L33 20L55 13L60 49L37 58L9 56Z',k.finish(oxblood,'ruby')),
  k.inlay('M5 15Q16 10 31 16Q39 10 54 9L57 45Q42 46 36 54Q23 49 9 51Z',bone),
  k.shade('M31 16L36 54Q38 46 42 46L37 13Z',34),
  k.line('M31 16L36 54M10 23L26 21M11 27L27 25M12 31L28 29M13 39H25',.9),
  k.fine(k.line('M12 44L25 43M41 37L52 33M42 41L53 37',.65)),
  k.moves(k.part('M22 43C25 32 25 11 52 3L51 12L44 17L49 16Q46 27 30 34Z',k.finish(verdigris,'emerald'))+
    k.line('M18 46Q30 24 48 9',1.5,brass)+k.glint('M31 23L33 17M36 18L39 12'),22,43),
  k.odd(k.inlay(oval(19,45,3,1.2),lapis)), k.pin(35,51),
].join('');

export const accounts = {
  'borrowed-minute':minute, 'pressed-flower':flower, 'silvered-edge':edge, 'third-wick':wick,
  'unfinished-sum':sum, 'cold-ember':ember, 'brass-punch':punch, 'next-pupil':pupil,
};
