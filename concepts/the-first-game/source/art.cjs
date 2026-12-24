const fs=require('fs'), M=require('./game.js')
const ink='#251912', paper='#f4e7c7', sand='#e2c699', red='#923627', gilt='#d6a454';
let seed=908891;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const n=x=>+x.toFixed(2),repeat=(num,fn)=>Array.from({length:num},(_,i)=>fn(i)).join('')
const line=(d,w=1,c=ink,attrs='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${attrs}/>`
const shape=(d,c=ink,attrs='')=>`<path d="${d}" fill="${c}" ${attrs}/>`
const circ=(r,c,w=0,s=ink,x=0,y=0)=>`<circle r="${r}" cx="${x}" cy="${y}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`
const group=(t,art,attr='')=>`<g transform="${t}" ${attr}>${art}</g>`
const svg=(box,art,attr='')=>`<svg aria-hidden="true" viewBox="${box}" ${attr}>${art}</svg>`
const diamond='M0 -4L3 0L0 4L-3 0Z';
const star='M0 -7Q.7 -.8 5 0Q.7 .8 0 7Q-.7 .8 -5 0Q-.7 -.8 0 -7';
function foliage(){
 let leaf=shape('M0 0Q1 -11 13 -15Q12 -5 0 0')+line('M0 0Q6 -8 10 -11',1,paper);
 let spray=line('M0 0Q30 7 70 0',1.5)+repeat(8,i=>group(`translate(${i*8+1} ${n(Math.sin(i*.4)*3)}) scale(${n(1.12-i*.05)})`,leaf+group('scale(1 -1)',leaf)))+group('translate(60 1) rotate(43) scale(.75)',leaf);
 return svg('-6 -21 106 42',spray+group('translate(89 0) scale(1.3)',shape(diamond,red)));
}
function eye(){
 let rays=repeat(64,i=>group(`rotate(${i*360/64})`,shape(`M-1 -30L0 -${i%4===0?52:i%2?36:43}L1 -30Z`)))
 return rays+circ(27,'none',1.4)+circ(23,'none',1)+circ(20,'none',1)+shape('M-32 0Q0 -34 32 0Q0 34 -32 0',ink,`stroke="${sand}" stroke-width="4"`)+shape('M-25 .6Q0 -23 25 .6Q0 26 -25 .6',sand)+circ(10.5,ink)+circ(3,sand,0,ink,3.5,-4);
}
function coin(i){
 const [glaze,lite,dark]=i?['#315376','#7192a4','#172739']:['#ad3d2e','#e78154','#612317'];
 return `<g id="man${i}">`+circ(29,ink,1,ink,2.8,5)+circ(29,dark,2.3,ink,0,2)+circ(28,glaze,1.9)+circ(24,'none',1.3,ink)+circ(21,'none',1,lite)
 +shape('M-27 4A27 27 0 0 1 19 -19Q-17 -30 -27 4',lite)
 +shape('M26 -8A27 27 0 0 1 -10 25Q21 26 26 -8',dark)
 +line('M-22 -11Q-18 -20 -9 -22',1.5,paper)
 +line('M-13 -11Q-8 -18 3 -17',1.5,lite)
 +repeat(13,j=>group(`rotate(${j*7+87})`,line('M0 -14v-5.5',1.3,dark)))
 +group('scale(.97)',i?shape('M0 -13L2.7 -3.5L11.3 0L2.7 3.5L0 13L-2.7 3.5L-11.3 0L-2.7 -3.5Z',paper):shape('M0 -11L9 0L0 11L-9 0Z',paper))
 +'</g>';
}
function board(){
 let panel=`<defs>${coin(0)}${coin(1)}
 <pattern id="cut" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M-1 4L4 -1M1 6L6 1" stroke="${ink}" stroke-width="1.35"/></pattern>
 <pattern id="darkCut" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M-1 0L4 5M3 0L5 2" stroke="${paper}" stroke-width=".68"/></pattern>
 <clipPath id="box"><rect x="26" y="26" width="588" height="588"/></clipPath>
 </defs>`;
 const square=(m,fill,stroke,w)=>`<rect x="${m}" y="${m}" width="${640-2*m}" height="${640-2*m}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
 panel+=square(3,'#ad7846',ink,4)+square(6,'#ebcb90',ink,1.5)+square(9,'url(#cut)',ink,2)+square(17,'#b17844',ink,2.2)+square(21,'#f6dfa6',ink,1.1)+square(25,'#e6c898',ink,2.6);
 // Fine lines in the wood, rubbed away under the playing field.
 panel+=`<g clip-path="url(#box)">`+repeat(295,i=>{
   let x=n(rng()*720-150),y=n(24+i*2+rng()),w=n(rng()*280+40),q=n(rng()*5-2.5);
   return line(`M${x} ${y}q${n(w*.29)} ${q} ${n(w*.53)} 0t${n(w*.45)} 0`,n(.3+rng()*.9),rng()<.5?'#945f33':'#fff0cd',`opacity="${n(.09+rng()*.22)}"`)
 })+repeat(550,()=>circ(n(.15+rng()*.9),'#ac784e',0,ink,n(25+rng()*590),n(25+rng()*590))).replace(/^/,'<g opacity=".27">')+'</g></g>';
 const corner=shape('M0 0H58L45 12H23L11 24V45L0 58Z',ink)
 +shape('M2 2H53L44 10H21L9 22V44L2 53Z',gilt)
 +line('M3 38V19L19 3H38',1.3)
 +circ(4.4,ink,0,ink,7.6,7.6)+circ(1.5,paper,0,ink,7,7)
 +line('M27 12l-15 15M24 20L14 30M20 24L30 14',1.3)
 +group('translate(34 34)',circ(10,'none',1.3)+repeat(8,i=>group('rotate('+45*i+')',shape('M0 -18L2 -7L0 -3L-2 -7Z',ink)))+circ(3,red,1));
 panel+=repeat(4,i=>group(`rotate(${90*i} 320 320) translate(2 2)`,corner));
 let lattice=[89,166,243].map(x=>`M${x} ${x}H${640-x}V${640-x}H${x}Z`).join('')+'M320 89V243M320 397V551M89 320H243M397 320H551';
 panel+=group('translate(1.2 2.5)',line(lattice,6,'#f6deb0'))+line(lattice,5.4,ink)+line(lattice,1.2,'#a37a50');
 panel+=group('translate(320 320) scale(.94)',eye(),'opacity=".56"');
 panel+=repeat(4,i=>group(`rotate(${90*i} 320 320)`,line('M51 56H589',1)+line('M56 58H584',.65)));
 panel+=repeat(2,i=>group(`rotate(${90*i} 320 320)`,shape('M305 45h-46l37 -1 9 1m30 0h46l-37 -1z')+
 group('translate(320 45)',shape(diamond,red))+group('translate(81 45)',shape(diamond))+group('translate(559 45)',shape(diamond))));
 // Coordinates, on the margin away from the grooves.
 const label=(x,y,t)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${ink}" font-size="17" font-family="Fell,serif">${t}</text>`;
 panel+=repeat(7,i=>label(89+77*i,598,'ABCDEFG'[i])+label(42,89+77*i,7-i));
 panel+=repeat(2,i=>group(`rotate(${90*i} 320 320)`,line('M116 43H232M408 43H524',1.2)+group('translate(246 43) scale(.76)',shape(star))+group('translate(394 43) scale(.76)',shape(star))));
 return svg('0 0 640 640',panel+'<g id="routes"></g><g id="dots"></g><g id="floating"></g>','id="board" role="group" aria-label="Nine Men’s Morris board"').replace(' aria-hidden="true"','');
}
function portrait(){
 const blue='#273d52',night='#203345';
 const arch='M17 334V167a143 143 0 1 1 286 0V334Z';
 let bg=`<defs><clipPath id="arch"><path d="${arch}"/></clipPath></defs>`+line(arch,21,ink)+line(arch,16,sand)+line(arch,10,ink)+line(arch,8,'url(#cut)')+line(arch,6.5,paper)+line(arch,4,ink)
  +`<g clip-path="url(#arch)">`+shape(arch,night)
  +repeat(72,i=>line('M0 '+(i*4+20)+'h320',.95,'#c1bf9e','opacity=".35"'))
  +circ(21,'#f5dc9c',1,ink,238,96)+circ(19.4,night,0,ink,231,89)
  +repeat(70,i=>group(`translate(${n(rng()*320)} ${n(22+rng()*167)}) scale(${n(.16+rng()*.49)})`,shape(star,paper)))
  +repeat(12,i=>{
    const h=n(16+rng()*39),y=n(196+rng()*58);
    return group(`translate(${i*30-10} ${y})`,shape(`M0 0L14 -${h}L30 0V114H0Z`,ink)+
     line(`M1 0L14 -${h-3}L28 0H3V110`,.9,'#887f6c')+repeat(10,j=>`<path d="M${10+j%2*9} ${6+12*Math.floor(j/2)}v6" stroke="${rng()<.25?gilt:blue}" stroke-width="4"/>`))
  })+line('M12 145H308M61 20V324M257 20V324',6,ink)+line('M14 143H308M59 22V324M255 20V324',1,'#b59d6d');
 const keeper=fs.readFileSync('keeper.svg','utf8').replace('viewBox="0 -20 320 380"','viewBox="-50 -100 420 412" width="320" height="319" x="0" y="18"');
 let col=shape('M6 157H30L25 168V331H8V167Z',sand,`stroke="${ink}" stroke-width="3"`)+line('M7 162H28M9 170H25M10 175H24M12 178V326M16 176V326M20 177V326M23 179V326',1.6)
 +shape('M4 162H31V168H4Z')+circ(6,gilt,2,ink,17,151);
 const base=bg+keeper+'</g>'+col+group('translate(320 0) scale(-1 1)',col)
 +group('translate(160 22)',shape('M-14 -12H14L9 14H-9Z',gilt,`stroke="${ink}" stroke-width="2.4"`)+shape(star));
 return svg('0 0 320 334',base,'class="arch"');
}
function banner(){
 const tail=shape('M3 7H49V43H3L16 25Z',ink)+shape('M7 9H46V40H7L20 25Z','currentColor')+shape('M29 4L51 43L27 32Z',ink);
 return svg('0 0 340 61',tail+group('translate(340 0) scale(-1 1)',tail)+shape('M28 4Q170 20 312 4V47Q170 65 28 47Z','currentColor',`stroke="${ink}" stroke-width="3"`)+line('M32 9Q170 25 308 9V43Q170 60 32 43Z',1.25,paper)+group('translate(47 28)',shape(diamond,paper))+group('translate(293 28)',shape(diamond,paper)));
}
const fleuron=svg('0 0 280 20',line('M0 10H112M168 10H280',1)+line('M40 13H112M168 13H240',.6)+group('translate(140 10)',shape(star,red)+group('translate(-16 0)',shape(diamond))+group('translate(16 0)',shape(diamond))));
module.exports={board:board(),portrait:portrait(),banner:banner(),twig:foliage(),rule:fleuron,quill:fs.readFileSync('quill.svg','utf8'),hand:fs.readFileSync('hand.svg','utf8')}
