import type { DepthId } from '../game/depths';
import { INK } from './palette';
import { hash } from './rough';
import { around, flame, oval } from './relics/accounts';
import { drawRelic, relicMarkup, type RelicDraw } from './relics/kit';

const { lacquer, brass, bone, gilt, verdigris, oxblood, lapis, umber, vellum } = INK;
const star = (x:number,y:number,n:number) => `M${x} ${y-n}l${n/4} ${.75*n}l${.75*n} ${n/4}l${-.75*n} ${n/4}l${-n/4} ${.75*n}l${-n/4} ${-.75*n}l${-.75*n} ${-n/4}l${.75*n} ${-n/4}Z`;

// These stay in the Attempt. Give each a detail that recalls the rule of its table.
const plates: Record<DepthId,RelicDraw> = {
  hourglass:k=>[
    k.part('M12 11H52V53H12Z',k.finish(brass,'brass')),
    k.inlay('M16 11H48V53H16Z',umber),
    k.inlay('M18 12H46Q46 25 34 31V33Q46 40 46 52H18Q18 39 30 33V31Q18 24 18 12Z',k.finish(bone,'glass')),
    k.shade('M41 13H46Q45 24 34 31ZM35 35Q45 41 46 52H41Z',65),
    k.odd(k.moves(k.inlay('M20 15L32 22L44 15Q43 23 32 28Q21 22 20 15Z',gilt)+
      k.line('M32 29V31M32 34V36M32 39V40',1.8,oxblood),32,32)),
    k.inlay('M20 51Q32 41 44 51Z',gilt), k.part('M8 6H56V12H8ZM8 53H56V59H8Z',brass),
    k.fine(k.glint('M10 8H54M10 55H54M14 15V49')), k.pin(32,9),
  ].join(''),
  garden:k=>[
    k.part('M15 55Q31 46 30 31Q9 47 5 23Q23 18 31 30Q39 14 56 18Q58 44 35 33Q33 52 15 55Z',k.finish(verdigris,'emerald')),
    k.line('M10 26Q37 39 50 22M22 52Q42 53 49 35',1.4,brass),
    k.shade('M8 28Q13 44 30 32ZM35 32Q48 43 55 25Z'),
    k.moves(around(30,21,8,i=>k.inlay('M30 24Q18 10 31 3Q41 10 30 24Z',i%2?oxblood:brass)+k.glint('M30 8L30 14',.85)),30,21),
    k.odd(k.inlay('M24 21Q30 11 39 21Q33 30 24 21Z',bone)+k.inlay(oval(31,21,3),lapis)),
    k.fine(k.line('M21 55L33 56L41 52',.65)),k.pin(45,42),
  ].join(''),
  mirror:k=>[
    k.part(oval(32,31,26),k.finish(brass,'brass')),k.inlay(oval(32,31,22),k.finish(lapis,'glass')),
    k.shade('M32 10A22 22 0 0 1 32 53Z',42),k.line('M32 10V53',1,bone),
    ...[0,1].map(i=>`<g transform="${i?'translate(64 0) scale(-1 1)':''}">`+
      k.moves(k.inlay('M23 49L15 35L12 24Q12 20 15 23L18 29L17 18Q17 14 20 16L22 27L23 14Q25 11 26 15L27 31Q33 24 31 31L26 40L29 50Z',i?gilt:bone)+k.line('M20 32L25 36L23 41'),22,44)+'</g>'),
    k.odd(k.inlay('M36 44L44 42L45 46L37 49Z',oxblood)),
    k.fine(around(32,31,24,()=>k.line('M32 6v2',.85))), k.pin(32,55),
  ].join(''),
  altars:k=>[
    k.part('M7 49L31 7L57 49Z',k.finish(gilt,'brass')),
    k.shade('M31 7L57 49H32Z'),
    k.odd(k.inlay('M17 27H47L32 52Z',umber)+k.inlay(star(32,34,8),gilt)),
    ...[[32,15],[16,44],[48,44]].map(([x,y],i)=>
      k.moves(k.part(oval(x,y,12),brass)+k.inlay(oval(x,y,9),k.finish([oxblood,lapis,verdigris][i],(['ruby','sapphire','emerald'] as const)[i]))+
      k.glint(`M${x-6} ${y}q0 -6 6 -6`,2),x,y)),
    k.fine(k.line('M22 55L32 58L42 55')), k.pin(32,34),
  ].join(''),
  stair:k=>[
    k.part('M5 41L13 37V28L25 23V15L46 5L58 12V31L44 39L40 48L22 57L5 50Z',k.finish(vellum,'bone')),
    k.shade('M22 48L31 43V35L43 28V21L58 12V31L44 39L40 48L22 57Z',55),
    k.line('M5 41L22 48V57M13 37L31 43V35L13 28M25 23L43 28V21L25 15M43 21L58 12'),
    k.fine(k.line('M12 42L16 40M20 29L25 26M35 16L49 9',.8,umber)),
    k.odd(k.moves(k.part('M45 43L55 39L60 44L55 56L45 52Z',brass)+k.line('M46 44L53 48L60 44M53 48L55 56'),52,47)),
    k.pin(34,16),
  ].join(''),
  lantern:k=>[
    k.part(oval(32,12,9),brass),k.inlay(oval(32,12,6),umber),
    k.part('M9 22L25 12H39L55 22L48 52H16Z',k.finish(brass,'brass')),
    k.inlay('M13 23H51L45 50H19Z',k.finish(gilt,'glass')),
    k.shade('M13 23H20L23 50H19ZM44 23H51L45 50H41Z'),
    k.moves(k.inlay(flame(32,47),oxblood)+k.inlay(star(32,40,6),bone),32,47),
    k.odd(k.line('M22 19L25 50M42 19L39 50',1.7)+k.line('M11 21L53 21',2)),
    k.part('M16 51H48L53 57H11Z',brass), k.fine(k.glint('M18 55H44M14 25L17 36')),k.pin(32,17),
  ].join(''),
  observatory:k=>[
    k.part('M28 32H36L35 50L48 55V59H16V55L29 50Z',k.finish(brass,'brass')),
    k.part(oval(32,28,23),brass),k.inlay(oval(32,28,20),k.finish(lapis,'sapphire')),
    k.shade('M19 43Q42 43 49 17Q57 49 19 43Z',32),
    k.line(oval(32,28,9,20),1,gilt),k.line('M11 28H52',.85,gilt),
    k.fine(around(32,28,12,()=>k.glint('M32 10v2'))),
    k.moves('<g transform="rotate(-28 32 28)">'+k.line(oval(32,28,31,8),2,brass)+
      k.odd(k.inlay(oval(57,23,4),oxblood)+k.glint('M56 21h1'))+'</g>',32,28),
    k.inlay(star(32,28,9),gilt),k.pin(32,53),
  ].join(''),
  furnace:k=>[
    k.part('M17 57L9 37L21 21L20 7H44L43 21L55 37L48 57Z',k.finish(oxblood,'ruby')),
    k.shade('M35 7H44L43 21L55 37L48 57H35Z'),
    k.part('M16 6H48V13H16ZM11 49H53V55H11Z',k.finish(brass,'brass')),
    k.inlay('M18 49V39A14 14 0 0 1 46 39V49Z',lacquer),
    k.moves(k.inlay(flame(32,47),gilt)+k.inlay(flame(25,49),oxblood),32,49),
    k.fine(k.line('M23 16H41M20 22H44M23 19H32M36 19H42M13 36H17M46 36H52',.65,bone)),
    k.odd(k.inlay('M32 48Q23 41 29 38L32 40L35 38Q41 41 32 48Z',bone)),k.pin(32,10),
  ].join(''),
  flood:k=>[
    k.part('M5 40Q18 36 26 19Q36 1 52 11L58 22Q50 16 44 23Q39 34 59 39Q50 56 28 56Q12 56 5 40Z',k.finish(lapis,'sapphire')),
    k.shade('M9 42Q34 57 54 40Q39 66 9 42Z',34),
    k.moves(k.inlay('M17 34Q29 2 48 8Q62 13 58 25L53 19Q56 29 50 29Q52 17 44 25Q42 10 17 34Z',bone),22,29),
    k.glint('M14 39Q26 40 37 22M21 43Q34 45 39 34M32 49L50 42'),
    k.odd(k.part('M7 27L21 24L19 30L11 32Z',brass)+k.part('M14 24L11 11L20 22Z',oxblood)),
    k.fine(k.line('M28 10L30 8M22 15L22 11M42 18L48 15')),k.pin(34,43),
  ].join(''),
  cathedral:k=>[
    k.part('M5 52L8 31L14 25L12 20L32 4L52 20L50 25L56 31L59 52L32 59Z',k.finish(vellum,'bone')),
    k.shade('M32 4L52 20L50 25L56 31L59 52L32 59Z',65),
    k.inlay('M19 50V28Q19 20 32 10Q45 20 45 28V50Z',k.finish(lapis,'glass')),
    k.moves(around(32,26,6,()=>k.inlay(oval(32,20,3,4),oxblood)+k.glint('M32 18v4')),32,26),
    k.fine(k.line('M14 31V48M50 31V48M27 35V41M37 35V41',.9)),
    k.odd(k.inlay(star(32,25,6),gilt)),
    k.part('M14 42H50V47H45V54H19V47H14Z',k.finish(brass,'brass')),k.pin(32,47),
  ].join(''),
  serpent:k=>[
    k.part('M38 10C65 9 66 50 38 56C9 63 -3 28 15 13L12 6L30 10L21 29L19 23C8 42 34 56 45 38Q58 20 34 12Z',k.finish(verdigris,'emerald')),
    k.shade('M7 32Q30 67 55 30C54 64 6 70 7 32Z'),
    k.fine(around(32,32,18,i=>i===0||i===17?'':k.line('M30 10L32 13L34 10',.9,gilt))),
    k.odd(k.moves(k.inlay('M29 10L37 7L34 10L40 11L32 13Z',oxblood),29,10)),
    k.glint('M14 31Q12 43 22 48M47 18L51 25'),k.pin(21,15),
  ].join(''),
  chess:k=>[
    k.part('M28 5H36V10H42V16H36V22H28V16H22V10H28Z',k.finish(brass,'brass')),
    k.part('M19 29Q3 13 26 18L32 23L38 18Q61 13 45 29L39 33Q37 43 48 49L53 58H11L16 49Q27 43 25 33Z',k.finish(bone,'bone')),
    k.shade('M32 23L38 18Q61 13 45 29L39 33Q37 43 48 49L53 58H32Z',59),
    k.moves(k.part('M18 28H46V34H18ZM14 48H50V52H14Z',brass),32,30),
    k.odd(k.inlay('M27 34L34 36L29 42L39 46L26 44L31 37Z',lacquer)),k.fine(k.line('M18 55H46M24 20L28 26')),k.pin(32,30),
  ].join(''),
  counter:k=>[
    k.part('M4 11H27L32 14L37 11H59V50L37 54L32 58L27 54L4 50Z',k.finish(oxblood,'ruby')),
    k.inlay('M7 7Q21 4 32 12Q43 4 57 7L56 45Q44 42 32 51Q20 42 8 45Z',bone),
    k.shade('M25 9L32 12L37 9L32 51Z',54),k.line('M32 12V51'),
    k.fine([15,20,25,30,35].map(y=>k.line(`M12 ${y}l13 2M40 ${y}l12 -2`,.75)).join('')),
    k.moves(k.part('M26 23H39V36H26Z',k.finish(brass,'brass'))+k.inlay(star(32,30,6),gilt),32,30),
    k.odd(k.inlay('M16 41L23 44L21 59L18 54L13 57Z',verdigris)), k.pin(32,30),
  ].join(''),
};
const cache = new Map<DepthId,string>();
export function treasureArt(id:DepthId) {
  let drawing=cache.get(id);
  if (!drawing) {
    drawing=drawRelic(plates[id],hash('depth:'+id),'legendary');
    cache.set(id,drawing);
  }
  return relicMarkup(drawing,'legendary',0,'depth-'+id);
}
