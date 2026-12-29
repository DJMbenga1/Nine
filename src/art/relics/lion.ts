// Nine objects from the mill, the counting house and the old books.
import type { LionId } from '../../game/relics';
import { INK } from '../palette';
import { around, oval } from './accounts';
import type { RelicDraw } from './kit';

const { bone, vellum, brass, gilt, lapis, oxblood, verdigris, umber, lacquer } = INK;

const hinge: RelicDraw = k => {
  const metal = k.finish(gilt,'brass');
  const leaf = 'M29 13L18 12Q12 11 11 6L5 9V26L2 32L5 38V55L11 58Q12 53 18 52L29 51Z';
  const wing = 'M34 13L45 9Q51 6 52 3L58 6V25L61 32L58 39V57L52 60Q51 56 45 54L34 51Z';
  const holes = [[12,17],[18,32],[12,47],[51,14],[44,32],[51,49]];
  return [
    k.part(leaf,metal), k.part(wing,k.finish(brass,'brass')),
    k.shade('M35 13L41 11V53L35 51Z',-30),
    k.line('M7 12V26L4 32L7 38V52M55 8V25L58 32L55 39V55M9 32H25M38 32H54',.8,umber),
    k.glint('M8 11L10 10M14 13L25 15M38 14L47 11M8 22V26L5 32'),
    ...holes.map(([x,y])=>k.inlay(oval(x,y,3.4),brass)+k.inlay(oval(x,y+.4,1.9),lacquer)+k.glint('M'+(x-2)+' '+(y+2)+'q2 1.5 4 0',.7)),
    k.fine(k.line('M16 18Q22 17 26 26Q24 23 19 25ZM16 46Q22 47 26 38Q24 41 19 39ZM47 17Q41 18 38 26Q42 23 45 24ZM47 47Q41 46 38 38Q42 41 45 40Z',.85)),
    k.part('M28 8H35V56H28Z',metal), k.shade('M32 9H35V55H32Z',40,1.5),
    ...[11,20,28,36,44,52].map(y=>k.inlay('M27 '+y+'q4 1 9 0v2q-4 1-9 0Z',brass)),
    k.glint('M30 14V19M30 23V27M30 39V43M30 47V51'),
    k.part(oval(31.5,55.5,4,3),metal),
    k.odd(k.moves(k.part('M31 2L36 7L32 11L27 7Z',k.finish(verdigris,'emerald'))+k.glint('M30 6L31 5'),31,9)),
    k.pin(23,19),
  ].join('');
};

const axle: RelicDraw = k => {
  const wood = k.finish(oxblood,'wood');
  return [
    k.part(oval(32,35,25),umber),
    around(32,32,12,()=>k.inlay('M26 8L27 3L38 4L37 10Z',wood)+k.line('M28 5L36 6',.65,gilt)),
    k.part(oval(32,32,24),wood), k.inlay(oval(32,32,20),lacquer),
    around(32,32,8,()=>k.inlay('M28 12L36 12L34 30H30Z',k.finish(vellum,'wood'))+
      k.line('M31 13V23',.8,bone)+k.inlay(oval(32,10,1.25),gilt)),
    k.line(oval(32,32,23),.7,gilt), k.inlay(oval(32,32,10),wood),
    k.inlay(oval(32,32,7),brass), k.line(oval(32,32,5.5),.7,gilt),
    k.odd(k.moves(k.part('M28 35L29 28L36 27L46 36L45 44L38 45Z',k.finish(umber,'silver'))+
      k.inlay('M38 38L46 36L45 44L38 45Z',k.finish(lapis,'sapphire'))+
      k.glint('M30 29L38 38L44 37')+k.line('M38 38V44M31 32L36 37',.8),32,32)),
    k.fine(k.shade('M13 45Q33 61 52 43Q34 67 13 45Z',26)),k.pin(16,16),
  ].join('');
};

const spool: RelicDraw = k => {
  const ivory = k.finish(bone,'bone'), red = k.finish(oxblood,'ruby');
  const thread = 'M26 35C27 43 33 40 35 34V14H59V48H39V19H54V43H44V24H49V37';
  return [
    k.line(thread,3.4,umber),k.line(thread,2,oxblood),k.fine(k.line(thread,.5,gilt)),
    k.part('M4 43Q17 35 33 43V49C31 56 6 60 4 53Z',ivory),
    k.inlay('M5 43Q12 37 33 41C36 48 9 56 4 49Z',vellum),
    k.part('M9 17L26 13L30 42C29 47 13 51 10 46Z',red),
    ...Array.from({length:10},(_,i)=>k.line('M'+(9+i*.12)+' '+(19+i*2.8)+'q8 3 '+(18+i*.22)+' -4',i%2?1:.7,i%2?lacquer:gilt,.74)),
    k.line('M11 21L29 37M10 31L24 44M28 23L10 42',1.1,brass),
    k.shade('M21 16L27 16L30 42L25 46Z',-12,1.6),
    k.part('M3 12Q19 3 31 8V14C28 21 8 24 3 18Z',ivory),
    k.inlay('M3 13C7 7 29 3 31 9C34 15 7 22 3 13Z',ivory),
    k.inlay(oval(17,11,4,2),umber),k.glint('M6 13Q10 9 19 8'),
    k.odd(k.moves(k.inlay('M49 31L52 36L49 39L46 36Z',red)+k.glint('M48 36L49 34'),49,32)),
    k.fine(k.line('M7 52Q17 55 28 48',.7)), k.pin(9,15),
  ].join('');
};

const camera: RelicDraw = k => {
  const wood = k.finish(umber,'wood'), rim = k.finish(brass,'brass');
  return [
    k.part('M5 16L30 7L48 15V43L21 55L5 45Z',wood),
    k.inlay('M5 16L30 7L48 15L21 25Z',k.finish(oxblood,'wood')),
    k.inlay('M21 25L48 15V43L21 55Z',umber),k.shade('M6 19L20 27V54L6 45Z',35),
    k.line('M6 16L21 25L47 15M21 25V54M5 43L21 52L47 41',1.4,brass),
    k.inlay('M9 23L17 28V44L9 39Z',k.finish(lapis,'sapphire')),
    ...[0,1,2].map(i=>k.tone(oval(11+i*2,28+i*5,1.2,1.6),bone,.95)),
    k.inlay('M14 14L30 9L39 13L23 19Z',rim), k.glint('M16 14L29 10'),
    k.part(oval(35,34,9,12),rim),k.inlay(oval(36,34,7,10),lacquer),
    k.part('M34 25L50 20L54 38L37 43C28 44 26 28 34 25Z',rim),
    k.shade('M30 34L52 27L53 37L37 43Q33 43 30 34Z',42),
    k.line('M38 24C33 26 33 40 41 42M43 22C37 27 40 39 46 40',1.2),
    k.part(oval(51,29,9,11),k.finish(gilt,'brass')),
    k.odd(k.moves(k.inlay(oval(51,29,7,9),k.finish(lapis,'glass'))+
      k.inlay(oval(52,30,4.5,6.5),lapis)+k.tone(oval(50,26,2.5,3.5),bone,.94)+k.glint('M53 34L55 31'),51,29)),
    k.fine(k.line('M8 41L16 46M9 44L14 47M23 29L28 27',.6,gilt)), k.pin(27,14),
  ].join('');
};

const note: RelicDraw = k => {
  const paper = k.finish(bone,'bone');
  return [
    k.part('M5 13L43 3L56 45L18 57L7 21Z',vellum),
    k.part('M6 12L45 3L50 20L45 23L51 25L56 44L17 55L12 35L14 32L11 31Z',paper),
    k.line('M10 15L43 7L53 41L20 51Z',.75,oxblood),
    k.line('M12 33L48 23M15 34L48 25',.65,brass),
    k.inlay('M11 17L18 15L21 25L14 27Z',oxblood),
    k.line('M14 18L17 24M14 21L17 17',1,bone),
    k.line('M22 16L39 12M23 19L41 14M24 22L35 19M16 30L40 24',1,umber),
    k.fine(k.line('M24 24L32 22M19 37L31 33M19 39L26 37M23 47L34 44',.65)),
    k.line('M20 45Q25 35 25 41C25 47 28 34 30 40L34 39',1.2,lapis),
    k.inlay('M38 44L34 59L39 56L43 61L46 44L51 57L54 52L59 53L51 40Z',oxblood),
    k.part('M36 32L42 31Q47 27 51 32L56 35L55 42Q55 48 49 48L44 51L38 47Q32 46 35 40L33 36Z',k.finish(verdigris,'emerald')),
    k.odd(k.moves(k.inlay(oval(45,40,7.5),verdigris)+k.line('M41 42L46 35L49 39L44 45L41 42M43 42L47 38',1.15,gilt),45,40)),
    k.glint('M36 37Q37 33 41 33'),k.pin(26,10),
  ].join('');
};

// A profile from the Rosarium: the upper jaw crosses the solar disc.
const lionHead: RelicDraw = k => {
  const mane = k.finish(verdigris,'emerald');
  return [
    k.part('M6 30L3 22L11 23Q6 16 8 11L15 15L14 7L22 10L30 3L30 9L40 6L38 15L45 25L40 50L33 49L26 61L23 52L12 57L16 46L4 48L10 37L2 39Z',mane),
    k.shade('M7 24L23 28L35 44L26 57L23 49L15 52L20 39L8 45L14 34L6 36L12 31Z',32,2),
    k.line('M7 34L16 27M11 41Q24 33 18 26M18 49Q27 38 23 30M26 54Q33 42 27 36M15 18L22 15L26 10',1.3,gilt,.84),
    k.inlay('M30 25Q28 14 19 16Q14 23 26 30L29 35L34 43L43 47L45 51Q39 58 30 48L23 37L26 28Z',verdigris),
    k.line('M20 19Q20 23 25 24',1.6),
    k.odd(k.moves(around(48,38,12,()=>k.line('M48 28V24',1.6,brass))+
      k.part(oval(48,38,10.5),k.finish(gilt,'brass'))+k.inlay(oval(48,38,8.2),gilt,.6)+
      k.line('M42 36Q44 34 46 36M50 36Q52 34 54 36M48 36L47 40H49M45 42Q48 44 51 42',.95)+
      k.fine(k.line('M43 37H45M51 37H53',.7)),48,38)),
    k.part('M24 23Q27 11 39 12L42 17L41 20L53 23L51 29L46 31L37 29Q31 29 32 37L38 44L43 43L46 48L41 52L32 49Q22 44 22 32Z',mane),
    k.inlay('M34 25L40 24L44 27L50 26L49 30L45 31L36 29Z',vellum),
    k.inlay('M46 22L54 23L52 28L47 26Z',lacquer),k.line('M29 17L36 16L39 19',1.3),
    k.inlay('M30 19L38 20Q33 25 30 19Z',gilt,.8),k.tone(oval(34,20.5,1),lacquer,1),
    k.inlay('M41 30L45 31L42 36ZM37 44L40 40L41 44Z',bone),
    k.line('M25 30Q27 38 32 41M28 44L34 47L40 48',1,gilt),
    k.fine(k.line('M36 26L29 24M35 27H27M34 28L27 31M10 22L14 24',.65)),
    k.glint('M28 15L33 13M47 24L49 24',.8),k.pin(12,29),
  ].join('');
};

const farewell: RelicDraw = k => {
  const pale = k.finish(bone,'bone');
  const hand = 'M5 24L11 10Q21 16 27 15Q33 14 40 18L56 23Q62 26 58 29L41 25L55 32Q60 37 54 37L39 31L49 39Q52 44 47 43L33 34L39 40Q41 45 36 43L26 36Q21 30 18 31Q14 31 15 37L17 40Q18 44 14 44Q6 38 11 30Z';
  return [
    k.part('M3 8Q15 4 22 13L28 16L18 21L15 29Q4 33 5 43Q1 36 6 27L11 21L5 20Q14 14 3 8Z',k.finish(lapis,'glass')),
    k.part(hand,pale),
    k.shade('M13 24L22 22Q25 29 34 31L47 42L33 34L38 42L26 35Q17 25 14 36L16 42Q9 37 12 30Z',-55,1.7),
    k.line('M41 25L35 22M39 31L32 26M33 34L28 29M43 20L42 23M46 30L44 32M40 37L39 39M15 20Q22 21 28 19',.78,umber),
    k.glint('M19 17Q26 19 30 17M32 17L42 20M12 34V38'),
    k.line('M10 27Q2 33 7 42Q14 52 5 57M22 39Q19 44 26 48Q32 53 28 60M33 42Q37 45 33 50',1.35,lapis),
    k.fine(k.line('M11 27Q6 36 10 40M24 41Q33 49 32 55M53 27L56 27M52 34L54 35M45 40L47 41',.7)),
    k.odd(k.moves(k.part('M44 47Q54 50 51 56C48 63 38 57 44 47Z',k.finish(oxblood,'ruby'))+
      k.glint('M45 51Q43 54 46 56',1.4),46,49)),k.pin(13,18),
  ].join('');
};

const stater: RelicDraw = k => {
  const coin = 'M7 18L15 9L26 5L39 6L49 10L57 20L60 32L56 44L49 53L37 59L24 58L14 54L6 42L4 29Z';
  const metal = k.finish(gilt,'brass');
  return [
    k.part(coin,metal),k.shade('M5 35Q35 69 59 26L56 43L48 52L37 58L24 57L14 52Z',55,1.6),
    k.line(oval(32,31,24),1,umber),
    around(32,31,33,()=>k.tone(oval(32,9,1),umber,1)),k.glint('M11 17Q21 5 36 8'),
    // Lion and bull face each other on the Lydian coin.
    k.inlay('M13 36L11 30L14 29L13 22L18 23L20 16L23 21L27 21L28 27L33 30L30 35L24 33L23 36L29 39L27 42L21 40L16 44L16 38Z',brass,1.35),
    k.line('M16 26L21 23M15 32L20 28M18 37L21 33M23 25L26 26M25 30L31 32',1.15),
    k.glint('M21 24L23 22L26 22M23 31L28 33M21 38L25 40',.9),
    k.inlay('M49 40L44 37L40 42L34 40L33 36L38 30L37 27Q30 23 34 16Q35 23 42 23Q49 22 51 16Q53 22 47 27L52 28L48 32Z',brass,1.25),
    k.line('M39 27L45 28M40 30L43 31M35 36L39 37M41 37L45 32M38 40L40 39',1.1),
    k.glint('M35 23L39 25M36 34L39 30M42 25L46 25'),
    k.fine(k.line('M24 46H39M28 48H36M14 31L18 27M19 40L21 36',.7)),
    k.odd(k.moves(k.inlay('M30 13L32 10L34 14L32 18Z',oxblood),32,14)),k.pin(47,15),
  ].join('');
};

const still: RelicDraw = k => {
  const metal = k.finish(gilt,'brass');
  const first = 'M7 48C-8 29 44 1 56 14C69 31 20 62 7 48Z';
  const second = 'M7 14C21 1 70 34 56 49C43 63 -6 30 7 14Z';
  return [
    k.part('M28 3H36L34 10H30ZM28 60H36L34 53H30Z',metal),
    k.part(oval(32,31,17,25),metal),
    k.inlay(oval(32,31,14,22),umber),
    k.line('M32 10V53',1.8,brass),
    k.line(first,5,lacquer),k.line(second,5,lacquer),
    k.line(first,2.9,gilt),k.line(second,2.9,brass),
    k.odd(k.moves(k.part(oval(32,31,13),lacquer)+k.tone(oval(32,31,11.8),lapis,.46)+
      k.inlay(oval(33,32,10),lacquer,.6)+k.glint('M23 29Q24 23 30 22',2)+
      k.tone(oval(28,27,2.2),bone,.97)+k.fine(k.line('M38 37L40 34',1,lapis)),32,31)),
    k.line('M7 48C20 62 69 31 56 14',5,lacquer), k.line('M7 48C20 62 69 31 56 14',3,gilt),
    k.line('M7 14C-6 30 43 63 56 49',5,lacquer), k.line('M7 14C-6 30 43 63 56 49',3,brass),
    k.fine(k.glint('M11 49Q18 52 29 47M7 18Q5 23 10 28',.9)),
    k.inlay(oval(32,46,2),bone),k.pin(32,7),
  ].join('');
};

export const lion = {
  'brass-hinge': hinge, 'millwrights-axle': axle, 'ariadnes-spool': spool,
  'camera-obscura': camera, 'promissory-note': note, 'green-lion': lionHead,
  'eurydices-farewell': farewell, 'croesus-stater': stater, 'still-point': still,
} satisfies Record<LionId, RelicDraw>;
