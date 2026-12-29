// The mason's tools, wages and keepsakes. Each fits the same 64-unit drawer.
import { INK } from '../palette';
import { oval, around } from './accounts';
import type { RelicDraw } from './kit';

const { bone, vellum, brass, gilt, lapis, oxblood, verdigris, umber, lacquer } = INK;

// A trowel in lieu of a purse. Three square-holed coins slide down the blade.
const wages: RelicDraw = k => {
  const blade = 'M4 58L15 21Q16 17 20 20L43 41Q46 45 42 46Z';
  const grip = 'M36 22L49 6Q54 1 59 6Q64 11 57 16L42 28Z';
  const coin = (x: number, y: number) =>
    k.part(oval(x,y+1.5,7.3,6.6),brass) + k.inlay(oval(x,y,7.3,6.6),k.finish(gilt,'brass')) +
    k.fine(k.line(oval(x,y,5.3,4.7),.6)) +
    k.inlay(`M${x-2} ${y-2}h4v4h-4Z`,umber) + k.glint(`M${x-5} ${y-3}l3 -2`);
  return [
    k.part(blade,k.finish(bone,'silver')), k.inlay('M4 58L26 33L43 45Z',vellum),
    k.shade('M4 58L28 39L42 46Z',32), k.glint('M7 51L16 23L20 25'),
    k.part('M22 34L24 28L31 27L38 19L43 24L33 34L26 35L21 41L17 39Z',k.finish(brass,'brass')),
    k.part(grip,k.finish(oxblood,'wood')), k.shade('M44 25L60 9Q62 13 55 18L43 27Z',-60),
    k.glint('M40 21L51 8Q54 6 56 8'), k.inlay('M34 22L38 18L46 26L42 30Z',gilt),
    k.fine(k.line('M38 20L44 26M44 16L50 22M46 14L52 20',.8)),
    k.odd(k.moves(coin(50,40)+coin(43,51)+coin(28,48),39,44)), k.pin(53,11),
  ].join('');
};

// A fragment of the river with the current still running between the stones.
const river: RelicDraw = k => {
  const pebble = (x: number, y: number, w: number, h: number, ink: string) =>
    k.part(oval(x,y,w,h),ink) +
    k.shade(`M${x-w} ${y}q${w} ${h} ${2*w} 0a${w} ${h} 0 0 1 -${2*w} 0Z`,60) +
    k.glint(`M${x-w*.7} ${y-h*.4}q${w*.4} ${-h*.55} ${w*.9} ${-h*.35}`,1.3);
  return [
    k.part('M5 40Q1 28 13 19Q30 6 47 14Q61 23 56 38Q51 56 29 56Q10 56 5 40Z',lapis),
    pebble(39,16,13,10,k.finish(vellum,'bone')), pebble(17,25,12,9,verdigris),
    pebble(45,31,13,9,k.finish(brass,'brass')), pebble(23,43,17,13,k.finish(bone,'silver')),
    k.fine(k.line('M11 42Q22 46 32 36M13 46Q23 49 36 38M33 13Q40 17 50 14',.8)),
    k.moves(k.part('M4 22Q16 36 28 21C44 1 57 17 60 25C53 20 46 18 38 31Q22 54 4 22Z',k.finish(lapis,'sapphire'))+
      k.glint('M11 29Q22 36 32 23Q43 9 54 18M23 37Q31 36 39 24',1.3),32,26),
    k.part('M12 52Q31 58 38 44Q46 33 61 31Q53 37 49 46Q38 67 12 52Z',k.finish(verdigris,'emerald')),
    k.glint('M28 55Q38 54 44 44L52 36'),
    k.odd(k.inlay('M19 33Q24 27 32 26Q30 33 23 34L18 37L19 33L15 31Z',gilt)+k.line('M28 29h.3',1.6)),
    k.pin(40,12),
  ].join('');
};

// The boot has three brass nails in its sole and a road stitched into the leather.
const boot: RelicDraw = k => {
  const leather = 'M11 13L37 11L34 33Q40 41 52 41Q60 41 60 51L45 54L24 49L9 50Q6 44 11 36Q16 27 11 13Z';
  return [
    k.part('M8 45L59 48Q62 54 55 56L42 57L22 52L21 57H7Z',k.finish(umber,'wood')),
    k.part(leather,oxblood),k.shade('M11 17L19 16Q22 34 13 40L13 49H9Q6 44 11 36Q15 28 11 17Z',40),
    k.inlay('M7 7L38 5L40 17L9 20Z',k.finish(oxblood,'ruby')),
    k.line('M10 16L38 13M13 24L21 27L16 32L23 37L18 45',1.2,gilt),
    k.fine(k.line('M10 10L35 8M13 12L28 10M13 42Q25 39 29 47M41 44L39 50',.75)),
    k.inlay('M11 31L34 26L36 33L10 38Z',umber),
    k.moves(k.part('M23 28L34 25L36 35L25 38Z',k.finish(brass,'brass'))+
      k.inlay('M26 30L32 29L33 33L27 34Z',umber)+k.glint('M31 31L36 30'),30,32),
    k.glint('M37 39Q45 44 53 44L56 46M10 9L34 7'),
    k.odd([34,44,54].map((x,i)=>k.inlay(oval(x,52+(i===0?-1:1),1.8),gilt,.65)).join('')),
    k.pin(30,12),
  ].join('');
};

// Five voussoirs held together by a thread. A weight hangs from the last stone.
const arch: RelicDraw = k => {
  const blocks = ['M5 49L6 32L20 34L19 48Z','M6 31Q8 18 20 12L26 27L20 34Z',
    'M38 27L44 12Q56 18 58 31L44 34Z','M44 34L58 32L59 49L45 48Z'];
  return [
    ...blocks.map((p,i)=>k.part(p,k.finish(i===1||i===3?bone:vellum,'bone'))),
    k.shade('M46 15L54 25L58 48H50L47 30Z',-55),
    k.line('M8 38V46M12 27L18 19M45 18L51 26M48 38V45',1.15),
    k.part('M17 7L47 7L39 28L25 28Z',k.finish(lapis,'sapphire')),
    k.inlay('M24 12H40L36 23H28Z',brass),k.glint('M20 9H44'),
    k.moves(k.line('M32 19V39',1.5,oxblood)+k.part('M32 34L40 42L32 58L24 42Z',k.finish(gilt,'brass'))+
      k.inlay('M32 35V58L40 42Z',oxblood)+k.glint('M29 41L31 39'),32,18),
    k.odd(k.line('M5 45Q13 54 23 45M41 45Q51 54 59 45',2,oxblood)+
      k.line('M4 41L10 47M10 41L4 47M54 41L60 47M60 41L54 47',1.5,oxblood)),
    k.fine(k.line('M25 42H39M32 34L32 54',.7)), k.pin(32,16),
  ].join('');
};

// The struck stone and the two gold echoes of its outline.
const first: RelicDraw = k => {
  const gold = k.finish(gilt,'brass');
  return [
    k.part(oval(32,31,25),gold), k.inlay(oval(32,31,21),umber),
    around(32,31,16,i=>k.part(i%2?'M30 8L32 3L34 8Z':'M29 9L32 1L35 9Z',gold,.85)),
    k.fine(around(32,31,32,()=>k.line('M32 9v4',.8,gilt))),
    k.odd(k.moves([0,1].map(i=>k.line(i?'M13 24L17 43L24 49M51 24L47 43L40 49':'M9 27L13 46L23 53M55 27L51 46L41 53',2,bone)).join(''),32,31)),
    k.part('M32 5L49 24L44 41L32 58L20 41L15 24Z',k.finish(lapis,'glass')),
    k.inlay('M32 6V25L16 24Z',bone), k.inlay('M32 6L48 24L32 25Z',k.finish(verdigris,'emerald')),
    k.inlay('M16 24L48 24L32 57Z',lacquer), k.shade('M34 53L44 40L48 24Z',34),
    k.line('M19 26H45L32 51Z',1,gilt), k.glint('M20 22L30 10M18 27L21 39'),
    ...[25,32,39].map(x=>k.inlay(oval(x,30,2.35),gold,.6)),
    k.fine(k.line('M29 36H35L32 43Z',1,bone)), k.pin(32,18),
  ].join('');
};

export const stonework = {
  'honest-work': wages,
  'the-riverbed': river,
  'the-journeyman': boot,
  'the-masons-oath': arch,
  'the-first-stone': first,
};
