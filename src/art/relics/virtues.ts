// The measuring tools and the two natural histories in the collector’s drawer.
import { WONDERS } from '../../game/intrinsic';
import { INK } from '../palette';
import { around, oval } from './accounts';
import type { RelicDraw } from './kit';

const { bone, vellum, brass, gilt, lapis, oxblood, verdigris, umber, lacquer } = INK;

const square: RelicDraw = k => {
  const stock = 'M6 7L21 4L30 52L15 56Z';
  const blade = 'M13 44L57 35L60 48L16 58Z';
  return [
    k.part(stock,k.finish(oxblood,'wood')), k.shade('M16 6L21 5L29 45L24 46Z',-35),
    k.glint('M9 10L15 42M10 9L18 7'), k.line('M14 11L20 41',.8,gilt),
    k.part('M6 6L21 3L22 9L7 12Z',k.finish(brass,'brass')),
    k.part(blade,k.finish(gilt,'brass')), k.glint('M27 43L56 37'),
    k.line('M30 53L58 46',.9,umber),
    ...Array.from({length:11},(_,i)=>k.line(`M${32+i*2.4} ${40.5-i*.5}l${i%2?.6:1.2} ${i%2?3:6}`,.85)),
    k.inlay('M11 34L25 31L39 52L16 58Z',k.finish(brass,'brass')),
    k.fine(k.line('M14 36L22 34L34 51L18 55Z',.7)),
    ...[[17,39],[20,51],[29,49]].map(([x,y])=>k.inlay(oval(x,y,1.6),bone)),
    k.odd(k.moves(k.inlay('M22 40L28 45L24 49L18 44Z',k.finish(oxblood,'ruby')),23,44)),
    k.pin(13,17),
  ].join('');
};

const tessera: RelicDraw = k => {
  const gold = k.finish(gilt,'brass');
  return [
    k.part(oval(29,35,26),k.finish(vellum,'bone')), k.inlay(oval(29,35,24),umber),
    around(29,35,16,i=>i===2 ? '' : k.inlay('M25 12L33 12L31.6 19L26.4 19Z',
      i%2?bone:i%4?verdigris:lapis,.85)),
    k.line(oval(29,35,14.8),1,gilt),
    around(29,35,8,i=>k.inlay('M29 21L34 27L29 34L24 27Z',i%2?oxblood:gold,.75)),
    k.inlay(oval(29,35,4.7),lapis), k.glint('M27 35L29 32'),
    k.fine(around(29,35,16,()=>k.line('M28 13L28.5 16',.6,gilt))),
    k.odd(k.moves(k.part('M41 12L52 4L61 13L60 17L48 25L41 16Z',brass) +
      k.inlay('M41 12L52 4L61 13L49 21Z',gold)+k.glint('M44 12L52 6L56 10')+
      k.inlay('M48 12L52 9L55 13L51 16Z',oxblood),51,13)),
    k.pin(12,43),
  ].join('');
};

const trestle: RelicDraw = k => {
  const beam = k.finish(oxblood,'wood');
  const pier = k.finish(vellum,'bone');
  return [
    ...[0,38].map(x=>`<g transform="translate(${x} 0)">`+
      k.part('M4 44H22V56H4Z',pier)+k.part('M7 36H20V44H7Z',pier)+
      k.shade('M15 37H20V44H22V56H16Z',45)+k.line('M11 45V56M5 50H10',.8)+'</g>'),
    k.part('M9 37L26 11H37L55 37H46L31 18L17 37Z',beam),
    k.part('M10 16H17L27 36H20ZM47 16H54L44 36H37Z',k.finish(brass,'wood')),
    k.part('M5 9H59V18H5Z',beam), k.inlay('M4 8H60V12H4Z',k.finish(gilt,'brass')),
    k.part('M7 31H57V37H7Z',k.finish(brass,'wood')), k.glint('M9 32H55'),
    k.fine(k.line('M8 14H55M10 34H52M15 11V8M49 8V11',.65)),
    ...[14,23,41,50].map(x=>k.inlay(oval(x,34,1.5),bone)),
    k.odd(k.moves(k.line('M32 19V46',1.6,umber)+k.line('M32 22V46',.65,bone)+
      k.part('M32 42L38 48L32 59L26 48Z',k.finish(gilt,'brass'))+
      k.inlay('M32 44V56L28 48Z',bone),32,19)), k.pin(32,13),
  ].join('');
};

const shuttle: RelicDraw = k => {
  const body = 'M2 53Q10 17 61 9Q54 48 2 53Z';
  const yarn = 'M23 26L33 18Q44 18 44 33L32 43Q20 43 23 26Z';
  return [
    k.odd(k.moves(k.line('M33 35C60 26 68 58 42 57C24 56 11 26 19 9',4,umber)+
      k.line('M33 35C60 26 68 58 42 57C24 56 11 26 19 9',2.4,oxblood),34,35)),
    k.part(body,k.finish(brass,'wood')), k.shade('M3 53Q47 40 61 10Q54 48 3 53Z',50),
    k.glint('M7 45Q18 21 54 12'), k.inlay('M11 47Q23 24 53 16Q44 38 11 47Z',umber),
    k.line('M10 47L53 17',3,gilt), k.part(yarn,k.finish(oxblood,'ruby')),
    ...[0,3,6,9].map(i=>k.line(`M${23+i} ${27-i*.8}q9 4 10 15`,1,gilt,.8)),
    k.fine(k.line('M8 49L15 46M43 36L50 30M51 14L42 17',.8)), k.pin(16,37),
  ].join('');
};

// A clock from the old harbor. The tiny tide still climbs the lighthouse steps.
const tideClock: RelicDraw = k => {
  const gold = k.finish(gilt,'brass');
  const red = k.finish(oxblood,'ruby');
  const tower = 'M24 27H40L46 55H18Z';
  const surf = 'M3 47C11 39 19 43 27 49C38 56 47 51 51 46Q56 42 61 45Q56 46 56 51C53 62 41 63 29 59C15 55 15 45 3 47Z';
  return [
    k.part('M7 54Q13 55 21 48L40 48Q53 47 56 33Q62 55 44 57L22 59Z',k.finish(verdigris,'emerald')),
    k.glint('M45 49Q54 46 56 39M11 55L19 52'),
    k.part(tower,k.finish(bone,'bone')),
    k.inlay('M21 41L41 33L43 41L19 51Z',red),
    k.shade('M35 32H41L46 55H37Z',48,1.7),
    k.part('M19 17H45V33H19Z',k.finish(brass,'brass')),
    k.part('M14 32H50L47 36H17Z',gold),k.glint('M16 33H47'),
    k.part('M32 7Q37 13 50 18H14Q26 13 32 7Z',red),
    k.fine(k.line('M23 17L31 10L41 17M32 10V16',.8,gilt)),
    k.part('M34 1A6 6 0 1 0 39 9Q29 10 34 1Z',gold,.95),
    k.part(oval(32,25,10.5),gold),k.inlay(oval(32,25,8.5),k.finish(lapis,'sapphire')),
    k.fine(around(32,25,12,i=>k.line(i%3?'M32 17.4v1':'M32 17.4v2',.85,bone))),
    k.line('M28 22L32 25L37 20',1.9,bone),k.inlay(oval(32,25,1.4),gilt,.6),
    k.odd(k.moves(k.part(surf,k.finish(lapis,'sapphire')) +
      k.inlay('M5 46Q14 38 28 49Q40 58 52 46Q46 60 28 54Q18 46 5 46Z',k.finish(verdigris,'emerald'),.8) +
      k.glint('M8 45Q14 40 27 50Q41 59 51 48M34 58Q48 62 54 51',1.35),32,51)),
    k.pin(45,34),
  ].join('');
};

const seal: RelicDraw = k => {
  const gold = k.finish(gilt,'brass');
  const wax = 'M4 44Q9 35 16 38Q21 31 31 36L49 34Q64 35 58 44Q65 51 53 53Q48 62 39 58Q34 63 26 59Q18 62 14 56Q1 57 4 44Z';
  return [
    k.part(wax,k.finish(oxblood,'ruby')), k.inlay(oval(31,46,21,10),oxblood),
    k.glint('M7 45Q10 40 13 41M15 53Q25 59 36 55'),
    k.odd(k.moves(k.line('M21 44L23 49H39L42 44L35 46L31 42L27 46ZM24 51H38',1.4,gilt),31,46)),
    k.part('M11 21Q7 4 29 3Q46 2 54 17L49 31L21 39Z',gold),
    k.inlay('M19 17Q18 8 30 8Q40 8 45 16L41 24Z',umber), k.glint('M15 11Q19 5 29 5'),
    k.part('M10 17L42 10L54 18L55 31L46 37L18 43L10 34Z',k.finish(brass,'brass')),
    k.shade('M18 39L46 32L55 24L55 31L46 37L18 43Z',35),
    k.inlay('M11 17L42 10L50 15L49 27L44 32L17 38L11 32Z',k.finish(oxblood,'ruby')),
    k.inlay('M16 22L24 25L28 16L35 22L43 15L41 27L21 32Z',gold),
    k.glint('M22 33L42 28M14 19L39 13'), k.fine(k.line('M25 28L39 25',.7)), k.pin(50,31),
  ].join('');
};

const rod: RelicDraw = k => {
  const twig = 'M4 11L8 9L31 23L45 14L56 3L60 6L48 20L35 30L32 43L26 41L27 29L18 22L11 25L10 22L15 19Z';
  return [
    k.part(twig,k.finish(brass,'wood')),k.glint('M9 13L29 26M36 23L47 16L56 6'),
    k.line('M27 31L34 33M27 34L33 36M27 37L32 39',1.5,oxblood),
    k.inlay('M19 16Q12 13 15 4Q25 7 19 16Z',verdigris),
    k.part('M4 52L9 42L19 37L27 47L32 45L39 37L51 35L61 49L52 58L31 61L11 58Z',k.finish(vellum,'bone')),
    k.inlay('M9 49L17 41L29 49L45 39L55 48L49 54L27 58L15 55Z',umber),
    k.shade('M5 52L27 58L60 49L52 58L31 61L11 58Z',45),
    k.odd(k.moves(k.part('M36 51L35 35L40 29L46 35L42 52Z',k.finish(verdigris,'emerald'))+
      k.inlay('M37 36L40 30L41 49Z',bone)+k.part('M46 52L46 42L53 37L55 45L51 51Z',k.finish(lapis,'sapphire'))+
      k.glint('M48 45L52 40'),42,51)),
    k.inlay('M17 54L13 47L17 41L25 51L23 54Z',k.finish(lapis,'glass')),
    k.fine(k.line('M6 50L12 51M30 58L32 60M49 54L51 57',.9)), k.pin(31,26),
  ].join('');
};

const pico: RelicDraw = k => {
  const green = k.finish(verdigris,'emerald');
  const tail = 'M28 28C4 19 -7 55 17 58C38 59 36 33 20 33C8 33 8 51 19 50C25 49 24 41 19 41Q16 41 17 45C12 40 23 34 26 43C29 56 6 55 8 41Q11 28 25 36Z';
  return [
    k.part('M25 48L46 42L53 36L52 42L62 41L61 45L30 53Z',k.finish(brass,'wood')),
    k.glint('M35 47L50 44'),k.odd(k.moves(k.part(tail,green)+k.glint('M5 40Q9 29 19 30M14 55Q27 58 30 46'),21,30)),
    k.part('M16 28Q21 8 41 16L44 6L53 15L62 28L53 33L42 31Q34 45 16 31Z',green),
    k.inlay('M18 27Q24 13 41 18L37 28Q27 33 18 27Z',k.finish(lapis,'sapphire')),
    ...[0,1,2,3].map(i=>k.inlay(`M${21+5*i} ${24-i}l3 -5l1 7l-3 2Z`,[bone,oxblood,gilt,verdigris][i],.7)),
    k.fine(k.line('M16 29L24 32L35 30M22 15L25 11L28 14M29 13L32 9L34 13',1,gilt)),
    k.part('M26 29Q35 29 30 40L37 46L30 48L23 40Z',green),
    k.part('M40 29L50 36L46 45L40 45L44 37L37 34Z',green), k.glint('M27 32L26 39L31 44M40 31L47 36'),
    k.inlay(oval(49,21,6),gilt),k.inlay(oval(51,21,3.1),lacquer),k.glint('M50 20h1',1.7),
    k.line('M48 28Q54 30 60 27',1.2),k.pin(33,18),
  ].join('');
};

const ovid: RelicDraw = k => {
  const page = k.finish(bone,'bone');
  const leaf = (right:boolean) => `<g${right?' transform="translate(64 0) scale(-1 1)"':''}>`+[
    k.part('M3 14L31 19L32 57L3 52Z',k.finish(oxblood,'wood')),
    k.inlay('M5 12L32 18V54L5 49Z',k.finish(gilt,'brass')),
    k.inlay('M6 10Q19 5 32 16V51Q21 43 6 46Z',page),
    k.shade('M27 13L32 16V50L27 47Z',45,2,.5),
    k.line('M10 14Q20 11 26 18M10 42Q20 40 26 44',1,oxblood),
    k.inlay('M15 22Q21 17 25 26Q27 31 21 36Q15 34 15 22Z',right?lapis:oxblood),
    k.glint(right?'M17 30Q20 20 23 26L21 32':'M18 25Q24 21 22 29Q19 36 18 25'),
    k.fine(k.line('M16 38Q19 37 25 40M17 17L24 19',.7)),
  ].join('')+'</g>';
  return [
    leaf(false),leaf(true),k.line('M32 16V55',1.5,umber),
    k.odd(k.moves(k.part('M31 16L36 13L39 56L35 53L32 61Z',oxblood)+k.line('M33 19L35 49',.8,gilt),33,15)),
    // The printed plate is shared. Each copy illuminates its margins independently.
    ...WONDERS.map((id,i)=>`<circle data-ovid-face="${id}" cx="${i<6?11:53}" cy="${17+4.5*(i%6)}" r="1.9" stroke="${umber}" stroke-width=".65" fill="var(--ovid-${id}, ${[oxblood,lapis,verdigris,brass][i%4]})"/>`),
    k.pin(33,14),
  ].join('');
};

export const virtues = {
  'carpenters-square': square, 'last-tessera': tessera, trestle, 'weavers-shuttle': shuttle,
  'tide-clock': tideClock, 'regents-seal': seal, 'divining-rod': rod,
  'picos-chameleon': pico, 'ovids-metamorphoses': ovid,
};
