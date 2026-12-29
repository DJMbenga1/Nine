/*
 * The art bible: one long printed sheet that shows every piece of the look,
 * drawn by the same functions the game uses. If it looks wrong here, it looks
 * wrong in the game.
 */
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/bodoni-moda/700.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/600.css';
import '@fontsource/grenze-gotisch/600.css';
import './style.css';
import './bible.css';
import { stageBack, workshopRoom } from './art/workshops';
import { THEME_INFO, WORKSHOP_THEMES, type WorkshopTheme } from './themes';
import {
  INK,
  INK_NOTES,
  coinStack,
  cog,
  composureDial,
  formationSketch,
  installTextures,
  miniFace,
  musicNote,
  boardPlate,
  cushion,
  denScene,
  instrumentArt,
  peg,
  pouch,
  punchDie,
  relicMedallion,
  roman,
  seatArt,
  serviceTicket,
  stencilPlate,
  stoneSvg,
  tallyDial,
  tallySvg,
  trader,
  wordmark,
  type InkName,
} from './art';
import { ENGRAVING_SIGILS, STONE_SIGILS, sigilSvg } from './art/sigils';
import { BOARD_IDS, CLASSIC, boardOf } from './game/board';
import { HIDDEN_RELICS } from './game/relics';
import { ENGRAVING_DEFS, ENGRAVING_IDS, FORMATION_DEFS, FORMATION_IDS, RELIC_DEFS, RELIC_IDS, SERVICE_DEFS, STONE_DEFS, STONE_TYPES } from './game/defs';
import { INSTRUMENT_DEFS, INSTRUMENT_IDS } from './game/instruments';
import { INTRINSIC_DEFS, INTRINSIC_IDS } from './game/intrinsic';
import type { ServiceId } from './game/types';
import { TIER_AT, TIER_NAMES, TIER_NOTES, type Tier } from './strain';
import { LINES, type Occasion } from './shopkeeper';
import { OMEN_DEFS, OMEN_IDS, OMEN_MEASURES, TIER_NAMES as OMEN_TIERS } from './omens';
import { afflictionMark, omenSign, sealIcon, severanceMark, unknownSign } from './art/omens';
import { omenPlate } from './art/plates';
import { AFFLICTION_DEFS, SEAL_DEFS, SEAL_KINDS } from './game/challenge';
import { measureDial } from './art/props';
import { faceArt, millLines } from './art/face';
import { boardWear, denWear, frameWear } from './art/wear';
import { CODEX_ART, CODEX_ART_IDS, codexArt, type CodexArtId } from './art/codex';
import * as relicDrawings from './art/relics';
import { layInRelicBook } from './art/relics/shelf';
import { studyScene } from './art/study';
import { keeperLamp, scorch, traditionMark } from './art/codex/marks';
import type { Manner } from './art/codex/frame';
import { ODDITIES, oddityArt, type OddityId } from './art/oddities';
import { CODEX_MARGINS, type MarginNote } from './lore';
import { LOOK_NEW } from './look';

installTextures();
// The game fetches the relics' drawings after it opens; this sheet lays them in before its first line.
layInRelicBook(relicDrawings);

const TIERS: Tier[] = [0, 1, 2, 3, 4];

const PRINCIPLES: [string, string][] = [
  ['Whimsy without cynicism. Mystery without pretension. Humor without sarcasm.', 'An illustrated occult storybook laid on an antique workbench. The practice is old and sincere; the world is suggested, never explained. See STYLE.md for the words.'],
  ['Engraved, not wobbled.', 'Pictures are cut as an engraver cuts them (src/art/ink.ts): an outline several times the weight of its shading, hatching that follows the form, tone in a handful of fixed depths, bare paper where the light falls. Every choice made at random is seeded by the picture\'s name, so it is drawn the same way every time. No global wobble, no noise, no filter. Points, grooves and hit areas stay exact.'],
  ['As eccentric as the writing.', 'Every picture has a reason to be there, and most have one peculiar thing in them that nobody mentions: a star bent out past the astrolabe\'s rim, a snail riding the metronome\'s weight, a moth asleep on a candle just put out. It is small, particular and never explained, and it never touches a rule.'],
  ['Nine inks, and a tenth saved for last.', 'Lacquer, umber, bone, vellum, brass, gilt, oxblood, lapis, verdigris. One ink may be laid thinly over another. Ash, the tenth, appears only for what cannot be accounted for: Omens, eerie moments, Beyond the Ninth. No CSS gradients; surfaces are painted texture tiles.'],
  ['Every mark has its own sign, and every thing its own drawing.', 'Inscriptions, natures, engravings, services and Omens each get an original geometric sigil, cut like an engraving: a dark cut with a bright lip. Relics and devices are drawn as the objects they are, and each Omen has an engraved plate as well as its sign. No icon fonts, no emoji, no borrowed symbols.'],
  ['Type with a job.', 'Small capitals title and label, Garamond states the rules, old italic carries flavor, Bodoni counts, and a hand writes notes. A face never does another face\'s job, and a rule is never set in the hand.'],
  ['Things are objects.', 'Stones are enamel set in brass bezels with weight and a glint. Coins stack; the bag is cloth with a cord. Shadows are printed hard offsets, never blurred. Corners are square, chamfered or stepped; only round things are round.'],
  ['The board takes the middle of the table.', 'Gauges, the purse, the Measure disc and the drawer are fittings on its case. A candle, a book and a quill sit around it; the candle burns down as the Measures pass.'],
  ['It moves like an object, not like an app.', 'Needles overshoot and settle, pegs are pulled, the candle licks, the bag cord swings. Motion is small when idle and earned when it is large. Reduced motion, in Settings or the system, turns all of it off.'],
  ['Sound and motion follow your progress.', 'As you improve your stones and collect relics, the music adds instruments and the board animations become more pronounced. These effects do not change scoring.'],
];

const TYPE: [string, string, string, string][] = [
  ['IM Fell English SC', 'display', 'Ninefold · The Ninth Is Complete', 'Titles, menus, manuscript headings and the labels on the table.'],
  ['EB Garamond', 'text', 'Three stones of one color in a line form a mill and score.', 'Rules and every mechanical description. The most legible face on the page.'],
  ['IM Fell English italic', 'flavor', 'Its origins are unknown.', 'Flavor and historical notes, one sentence below a rule. Never carries a rule.'],
  ['Bodoni Moda', 'figure', '0 1 2 3 4 5 6 7 8 9 · $56 · +120', 'Every number the board counts: score, purse, floats.'],
  ['Caveat', 'hand', 'Lift the middle stone, set it back.', 'Anything a person wrote: the Formation Ledger, receipts, margin remarks, the Shopkeeper\'s speech.'],
  ['Grenze Gotisch', 'ornate', 'Crown of Rings · The Crooked Rule', 'The Shopkeeper\'s lettering, in the Workshop only: the names of what he sells, on his labels and in the panel under them, and the name of what lies ahead. Never a numeral: a Measure\'s number stays in the display face.'],
];

function section(id: string, numeral: string, title: string, lede: string, body: string): string {
  return `<section class="leaf" id="${id}">
    <header class="leaf-head"><span class="numeral">${numeral}</span><h2>${title}</h2><p class="lede">${lede}</p></header>
    ${body}
  </section>`;
}

function principles(): string {
  return `<ol class="principles">${PRINCIPLES.map(([rule, note], i) => `<li><span class="numeral">${roman(i + 1)}</span><div><b>${rule}</b><p>${note}</p></div></li>`).join('')}</ol>`;
}

function inks(): string {
  return `<div class="inks">${(Object.keys(INK) as InkName[]).map((name) => `<figure class="ink">
    <i class="chip" style="background-color:${INK[name]}"></i>
    <figcaption><b>${name}</b><code>${INK[name]}</code><span>${INK_NOTES[name]}</span></figcaption>
  </figure>`).join('')}</div>`;
}

function typeSpecimens(): string {
  return `<div class="specimens">${TYPE.map(([face, token, sample, use]) => `<div class="specimen">
    <p class="sample" style="font-family:var(--${token})${token === 'flavor' ? ';font-style:italic' : ''}">${sample}</p>
    <p class="meta"><b>${face}</b> · <code>--${token}</code> · ${use}</p>
  </div>`).join('')}</div>`;
}

function stones(): string {
  const plain = (['red', 'blue', 'green'] as const).map((color, i) => stoneSvg({ id: `plain-${color}`, color, type: 'ordinary', baseValue: 10 + i * 6 })).join('');
  const rich = [
    stoneSvg({ id: 'rich-1', color: 'red', type: 'golden', enhancements: ['ruby'], baseValue: 14 }),
    stoneSvg({ id: 'rich-2', color: 'blue', type: 'mercury', enhancements: ['lapis', 'emerald'], baseValue: 22 }),
    stoneSvg({ id: 'rich-3', color: 'green', type: 'hematite', enhancements: ['prism', 'golden', 'ruby'], baseValue: 30 }),
  ].join('');
  const inks = ['red', 'blue', 'green'] as const;
  const innate = INTRINSIC_IDS.map((id, i) => `<figure class="innate-card">${stoneSvg({ id: `innate-${id}`, color: inks[i % 3], type: 'ordinary', intrinsic: id }, 'stone-art', true)}<figcaption><b>${INTRINSIC_DEFS[id].name}</b><i class="rarity ${INTRINSIC_DEFS[id].rarity}">${INTRINSIC_DEFS[id].rarity}</i></figcaption></figure>`).join('');
  const prisms = [
    stoneSvg({ id: 'prism-1', color: 'prismatic', type: 'ordinary', intrinsic: 'stone' }),
    stoneSvg({ id: 'prism-2', color: 'prismatic', type: 'ordinary', intrinsic: 'mirror' }),
    stoneSvg({ id: 'prism-3', color: 'prismatic', type: 'golden', enhancements: ['ruby'], intrinsic: 'stone' }),
  ].join('');
  const sigils = STONE_TYPES.map((type) => `<figure class="sigil-card">${sigilSvg(STONE_SIGILS[type])}<figcaption>${STONE_DEFS[type].name}</figcaption></figure>`).join('');
  // The memo names the figure the stones above it show: in the new look the Trickster wears a
  // half-mask and Mirror holds a hand-glass where the earlier look inlays their signs.
  const trickster = LOOK_NEW ? 'a half-mask' : 'two serpents';
  const mirror = LOOK_NEW ? 'a hand-glass' : 'a shape and its reflection';
  return `<div class="pair">
      <div class="felt"><div class="stones">${plain}</div><p class="memo">Oxblood is round, lapis is chamfered, verdigris is a hexagon. Color is never the only clue.</p></div>
      <div class="felt"><div class="stones">${rich}</div><p class="memo">Inscriptions stack as sigils on the enamel. Growth cuts notches into the brass rim.</p></div>
    </div>
    <h3>Natures, inlaid in ivory</h3>
    <div class="felt innate-felt">${innate}</div>
    <p class="memo dark">A stone's nature is inlaid in ivory at the centre: an ingot for Gold, a pearl laid down in layers for the Pearl, a stepped flame for Ember, ${trickster} for the Trickster, ${mirror} for Mirror, a coronet for Crown, a dark recess for Void, two rings that cannot be parted for Eternal, a ghost with a second outline for the Phantom, a crescent for Moonstone, a banded diamond for Malachite, a sealed nodule with one crack for the Geode, a beast of three heads for the Chimera and a dark disk in its corona for the Eclipse. A plain Stone leaves the centre to its inscriptions; on any other, inscriptions are struck into the bezel as hallmarks. The bezel tells the rarity: plain brass, a ring of beads, a milled edge, then gilt with a sunburst behind it.</p>
    <div class="pair prism-pair">
      <div class="felt"><div class="stones">${prisms}</div></div>
      <p class="memo dark">A prismatic stone counts as every colour. Its body is a rounded triangle, a shape no single colour uses, so it reads without colour; the enamel is split three ways, oxblood, lapis and verdigris, with gilt in the seams.</p>
    </div>
    <h3>Inscriptions</h3>
    <div class="sigils">${sigils}</div>`;
}

function engravings(): string {
  const plates = ENGRAVING_IDS.map((id) => `<figure class="sigil-card">${sigilSvg(ENGRAVING_SIGILS[id], { weight: 2.1 })}<figcaption>${ENGRAVING_DEFS[id].name}</figcaption></figure>`).join('');
  const order = ['common', 'uncommon', 'rare', 'legendary'];
  const byRarity = RELIC_IDS.filter((id) => !HIDDEN_RELICS.includes(id)).sort((a, b) => order.indexOf(RELIC_DEFS[a].rarity) - order.indexOf(RELIC_DEFS[b].rarity));
  const medals = byRarity.map((id, i) => `<figure class="medal-card">${relicMedallion(id, i)}<figcaption>${RELIC_DEFS[id].name}<i class="rarity ${RELIC_DEFS[id].rarity}">${RELIC_DEFS[id].rarity}</i></figcaption></figure>`).join('');
  return `<h3>Engravings, cut into points of the board</h3>
    <div class="sigils">${plates}</div>
    <h3>Relics, the objects themselves, pinned in the rack's drawer</h3>
    <p class="memo dark">Every relic is drawn as the object it is, as a collector would pin it: built like the devices, with a silhouette of its own, a body in one of the inks, hatching on the side away from the candle, a glint where the light lands, and one peculiarity drawn as plainly as the rest. Its color is its material; red, blue and green appear as enamel only where a relic is about color. Each must still read at 23 pixels, the smallest the rack hangs them, so the silhouette carries it and the fine engraving drops away when the rack packs close. The head of the pin tells the rarity: a plain brass bead, a brass ring round verdigris, a faceted lapis lozenge, a gilt star round an oxblood boss. On the rack each lies in a hollow cut to its shape in the velvet, and one part moves when the relic takes effect. A discard relic also hangs a small stepped mark at its foot: the three colors in their own shapes, coins out of three, a figure such as +30, or a lozenge that is lit until the relic is spent for the Measure. Its tip says why the mark reads as it does.</p>
    <div class="medals-grid">${medals}</div>`;
}

function instrument(): string {
  return `<div class="pair">
    <div class="install-face">${miniFace(CLASSIC, 5)}${CLASSIC.points.map((point) => `<i class="seat" style="left:${point.x}%;top:${point.y}%">${seatArt(point.id)}</i>`).join('')}</div>
    <div class="fittings">
      <div class="plate">${tallyDial()}<span>Tally: the needle must pass the oxblood flag.</span></div>
      <div class="plate">${composureDial()}<span>Current intensity of music and animation.</span></div>
      <div class="plate pegs-row">${[0, 1, 2, 3, 4].map((i) => `<i class="peg${i > 2 ? ' spent' : ''}">${peg(i)}</i>`).join('')}<span>Actions are brass pegs, pulled one by one.</span></div>
      <div class="plate"><i class="cog-wrap">${cog()}</i><i class="coin-wrap">${coinStack(7)}</i><i class="coin-wrap">${pouch()}</i><span>The cog clicks per action. The purse is a real stack.</span></div>
      <div class="plate notes-row">${(['crotchet', 'quaver', 'beamed', 'run', 'flourish'] as const).map((kind, i) => musicNote(kind, i)).join('')}<span>Notes escape the grille, fancier as it strains.</span></div>
    </div>
  </div>
  <h3>Six faces, as brass plates in the cabinet</h3>
  <div class="boards-grid">${BOARD_IDS.map((id) => {
    const geometry = boardOf(id);
    return `<figure class="board-card">${boardPlate(geometry)}<figcaption><b>${geometry.name}</b><span>${geometry.blurb}</span></figcaption></figure>`;
  }).join('')}</div>
  <p class="memo dark">Grooves wobble like the board's own. A path you may slide along but never score is scratched, not cut: a thin dashed line. A severed groove stays cut but broken, with an oxblood crack across the gap.</p>
  <h3>Six fittings, screwed to the case beside the bag</h3>
  <div class="fittings-grid">${INSTRUMENT_IDS.map((id, i) => `<figure class="fitting-card">${instrumentArt(id, i)}<figcaption><b>${INSTRUMENT_DEFS[id].name}</b><span>${INSTRUMENT_DEFS[id].blurb}</span></figcaption></figure>`).join('')}</div>
  <p class="memo dark">Each fitting has one small idle motion, ticked rather than smooth: the rete turns, the bells sway, the beam rocks, the key winds, the rays flicker. When its ability fires it makes a bigger one, and the Reckoner's beads, still until then, slide across to count.</p>`;
}

function den(): string {
  const shown: [Occasion, string][] = [
    ['first', 'Meeting a new practitioner'],
    ['greet', 'Greeting'],
    ['early', 'Early Measures'],
    ['third', 'After the third Measure'],
    ['sixth', 'After the sixth'],
    ['ninth', 'Before the ninth'],
    ['big', 'After a remarkable score'],
    ['legendary', 'A legendary stone'],
    ['examine', 'While you look'],
    ['bought', 'On a purchase, now and then'],
    ['short', 'When the purse falls short'],
    ['leave', 'On leaving'],
    ['beyond', 'Beyond the Ninth'],
    ['peculiar', 'In a quiet moment'],
  ];
  const lines = shown.map(([occasion, label]) => `<li><b>${label}.</b> ${LINES[occasion].slice(0, 3).map((line) => `“${line}”`).join(' ')}</li>`).join('');
  return `<div class="pair den-pair">
    <div class="den-plate"><div class="den-trader">${trader()}</div></div>
    <div class="den-notes">
      <p>When a Measure is completed, the table darkens to lacquer and the light comes up again in the Workshop upstairs: his laboratory. Behind him a bookcase to the ceiling, every shelf full and every gap in it taken by something in a jar; a stuffed crocodile on cords over his head and his two oil lamps either side of him. To his left the bench, with the still on its furnace, a retort, the mortar and the open book; to his right a cabinet of labelled drawers with a globe and an armillary sphere on top. The dark lies over it all in three flat layers that open about every flame. The Shopkeeper is small, his hat is too tall, and his eyes follow the cursor.</p>
      <p>His stand is set out to his right. Along its head, the next Measure: its number, its target, and in brief what is recorded for it, with a key that folds out its rules and its board. Under that the four wares, each mounted the way he mounts everything he sells: the thing itself pinned out on velvet in its rarity's ink (black for what has none), in a walnut frame, over a label of toned card with his catalogue number, its name in his own gothic lettering, its kind and rarity on a tab of the same ink, and its price in the house numerals. The ware picked out is ringed in gilt, and laid out in full beneath on a larger card of the same stock: what it does in the rules' own words, and beside it the one key that buys it, with the purse as it will be once it is paid. An inscription, an engraving or a service goes on to its choice first.</p>
      <p>What you carry runs along the top of the room in one bar: the bag, the relics, the studies and the cull. The counter runs along its foot: the purse, the restock and the key to go on.</p>
      <p>Pay him and his arm reaches out for the coins in the purse, he nods, pleased, and the ware is stamped Sold where it stood until the stand is filled again.</p>
      <p>He is warm, curious and delighted by the practice. He speaks only about what has really happened: his greeting looks at the Measure just finished, a remarkable score or a new legendary stone before anything else. He does not remark on every purchase, he drifts into a peculiar thought at most twice a visit, and no line repeats until the others in its pool have been heard. None of it touches the Attempt's seed.</p>
      <p>The laboratory answers the hand, as the study does: every book, jar, glass and instrument in it, the lamps, the crocodile, the drawers, the herbs and his notes each do something small with a sound of their own when pressed, and the first thing of his you take up in a visit he always remarks on. None of it touches the Attempt.</p>
      <p>Now and then the room does something it should not: an eye in a jar looks round, the idol's eyes kindle, a lamp gutters, the crocodile stirs on its cords, or he looks at the floor for a moment. Nothing startles and nothing makes a sound.</p>
      <ul class="lines">${lines}</ul>
    </div>
  </div>
  <h3>Wares: one shape and one metal for each kind</h3>
  <div class="bench-row wares-row">
    <figure class="ticket-card stock-card"><div class="cushioned">${cushion(5)}${stoneSvg({ id: 'kind-stone', color: 'red', type: 'ordinary' })}</div><figcaption><b>Stone</b><span>enamel on a cushion</span></figcaption></figure>
    <figure class="ticket-card">${relicMedallion('master-mason', 2)}<figcaption><b>Relic</b><span>the object, on a collector's pin</span></figcaption></figure>
    <figure class="ticket-card">${punchDie('jasper', 1)}<figcaption><b>Inscription</b><span>a dark steel die, on its point</span></figcaption></figure>
    <figure class="ticket-card">${serviceTicket('dye', 4)}<figcaption><b>Service</b><span>a pale tag on a string</span></figcaption></figure>
    <figure class="ticket-card">${stencilPlate('royal', 3)}<figcaption><b>Engraving</b><span>a square brass stencil</span></figcaption></figure>
    <figure class="ticket-card study-card"><span class="page-scrap">${formationSketch('linked', 6)}</span><figcaption><b>Study</b><span>a page from the Ledger</span></figcaption></figure>
  </div>
  <h3>A case of things he will not explain</h3>
  <p class="memo dark">Under the counter, eight oddities on velvet, each with a tag in his hand. Each moves a little when pressed, and he has three remarks about it, none of which help. Ash only for the key and the weather.</p>
  ${oddities()}
  <h3>The other rooms, each earned</h3>
  <p class="memo dark">The laboratory is the first of five rooms. The other four are earned once, in any Attempt, and chosen in Settings; he says so on the visit after. Each sets the Workshop out in its own way, as its own picture: the wares as planets on the rings of an orrery, round a sun that reads the next Measure; behind the numbered glass of the Mechanical Magus's cabinet, with a lever to pull for the Measure, a crank to turn for fresh stock and the purse on drums; as stations on a talking board, the planchette sliding to the one picked out while he watches from his portrait; or listed in his catalogue, the one picked out illuminated on the facing leaf. Each has one thing it does not explain, as the laboratory has its case: the Orrery's lower stars joined up by their numbers into a hat, the pencil left on the sky; a pair of white boots standing on a slack rope across the Magus's tent; a tambourine jingling on a thread anyone can see, up to the plate under his portrait; a hare in the Grimoire's margin rolling a gilt coin off toward the gutter. In every room the same things are there to be found: the next Measure and its target, the purse, a key to restock and a key to leave, each rarity in its own ink, and his hand kept for what he says. On a narrow window each falls back to the laboratory's stand, dressed in the room's colors.</p>
  <div class="omen-signs wear-figs room-figs">${ROOM_IDS.map((id) => `<figure class="omen-card wear-card">${roomBody(id)}<figcaption><b>${THEME_INFO[id].name}</b><span>${THEME_INFO[id].earn}</span></figcaption></figure>`).join('')}</div>
  <h3>Services: tickets of pale wood, the tool burnt in</h3>
  <div class="bench-row">
    <figure class="ticket-card stock-card"><div class="cushioned">${cushion(2)}${stoneSvg({ id: 'stock-1', color: 'blue', type: 'ordinary', intrinsic: 'crown' })}</div><figcaption><b>Stock</b><span>A stone for sale sits on a worn velvet cushion.</span></figcaption></figure>
    ${(Object.keys(SERVICE_DEFS) as ServiceId[]).map((id, i) => `<figure class="ticket-card">${serviceTicket(id, i)}<figcaption><b>${SERVICE_DEFS[id].name}</b><span>${SERVICE_DEFS[id].effect}</span></figcaption></figure>`).join('')}
  </div>`;
}

function notebook(): string {
  return `<div class="grid-paper">
    ${FORMATION_IDS.map((id, i) => `<figure class="study">${formationSketch(id, i + 3)}<figcaption>${FORMATION_DEFS[id].name}</figcaption></figure>`).join('')}
    <figure class="study tally-study">${tallySvg(13, 4)}<figcaption>counted thirteen times</figcaption></figure>
  </div>
  <p class="memo dark">Nine formations, in three rows: the line (Simple, Restoration, Linked), the action (Double, Exchange, Bridge) and the board (Reflection, Spectrum, Perfect Ring). The Ledger opens out to a page for each row. Reflection shows a pair of green mills a half turn apart. Any one ordinary color works. Neither mill may share a stone with another mill of its own color.</p>
  <p class="memo dark">The ledger is a squared notebook in pencil and two inks. Stones are scribbled, not filled. Levels are circled Roman numerals; counts are tally marks. The shop's studies are torn from the same notebook.</p>`;
}

function omens(): string {
  const tiers = (['lesser', 'greater', 'final'] as const).map((tier) => {
    const signs = OMEN_IDS.filter((id) => OMEN_DEFS[id].tier === tier)
      .map((id) => {
        // The plate where it is engraved; the sign stands in for one that is not.
        const plate = omenPlate(id, 'bible-plate');
        return `<figure class="omen-card${plate ? ' engraved' : ''}">${plate ?? `<div class="omen-plate">${omenSign(id)}</div>`}<figcaption><b>${OMEN_DEFS[id].name}</b><span>${OMEN_DEFS[id].motif}</span></figcaption></figure>`;
      }).join('');
    return `<h4 class="omen-tier">${OMEN_TIERS[tier]}s</h4><div class="omen-signs">${signs}</div>`;
  }).join('');
  const kinds = ['sealed', 'dormant', 'binding', 'insulated', 'fracture', 'unstable', 'vigil', 'offering', 'ash', 'capstone', 'undercroft', 'weir', 'ratchet', 'fading'] as const;
  const card = (body: string, name: string, note = '') => `<figure class="omen-card aff-card"><svg class="aff-plate" viewBox="40 40 20 20" aria-hidden="true">${body}</svg><figcaption><b>${name}</b>${note ? `<span>${note}</span>` : ''}</figcaption></figure>`;
  const marks = kinds.map((kind) => card(afflictionMark(kind, 50, 50, kind === 'fracture' ? { cracked: true } : {}), AFFLICTION_DEFS[kind].name)).join('')
    + card(`<path class="groove" d="M41 50 L59 50"/>${severanceMark(41, 50, 59, 50)}`, AFFLICTION_DEFS.severance.name);
  // The color marks are glass and lacquer, not ash: each carries its color in a shape as well as a hue.
  const colors = (['red', 'blue', 'green'] as const);
  const colorMarks = colors.map((color) => card(afflictionMark('stained', 50, 50, { color }), AFFLICTION_DEFS.stained.name, color)).join('')
    + colors.map((color) => card(afflictionMark('locked', 50, 50, { color }), AFFLICTION_DEFS.locked.name, color)).join('')
    + card(`<path class="groove" d="M41 50 L59 50"/>${afflictionMark('discord', 50, 50)}`, AFFLICTION_DEFS.discord.name)
    + [0, 1, 2].map((steps) => card(afflictionMark('alternating', 50, 50, { steps }), AFFLICTION_DEFS.alternating.name, `now ${colors[steps]}`)).join('');
  const seals = SEAL_KINDS.map((kind) => `<figure class="omen-card aff-card"><div class="seal-plate">${sealIcon(kind)}</div><figcaption><b>${SEAL_DEFS[kind].name}</b><span>${SEAL_DEFS[kind].condition}</span></figcaption></figure>`).join('');
  return `<div class="omen-preface">
      <div class="omen-dial">${measureDial()}</div>
      <p>An Omen falls on Measures ${OMEN_MEASURES.map((m) => roman(m)).join(', ')}, and on every third Measure Beyond the Ninth; the one on the Ninth is the Final Omen. Until an Omen is revealed its socket on the Measure disc shows an unknown mark ${`<span class="inline-sign">${unknownSign()}</span>`}; after, its own sign, a small figure in ash over lacquer. When it is revealed its page opens with its plate: an engraving tipped into the book, printed in ink with one color laid on by hand, with one thing in it that ought not to be there and a note in somebody's margin. Every plate is a scene, never an emblem in a box, and a player who knows the rule can find the rule in the picture. The rule itself is always written plainly beside it, and the observation of an earlier practitioner sits apart, in italic. The mystery is why, never what.</p>
    </div>
    ${tiers}
    <h4 class="omen-tier">Afflictions</h4>
    <p class="memo dark">Marks laid over a point for one Measure. They are drawn in ash on top of the board and never cut into it: when the Measure ends they are gone and the board's own engravings show as before. A Severance is two ash bars across the groove, never the old crack of the Fractured board.</p>
    <div class="omen-signs">${marks}</div>
    <h4 class="omen-tier">Color marks</h4>
    <p class="memo dark">Stained Glass, Color Lock, Discord and Alternation are not ash. The glass is a leaded collar in oxblood, lapis or verdigris; the lock is a small padlock whose keyhole repeats the color's shape (circle, chamfered square, hexagon) so the color is never carried by hue alone; Discord is a lozenge of two crescents set on the groove; Alternation is a three-part dial whose pointer clicks round after every action and whose notch marks the color that comes next.</p>
    <div class="omen-signs">${colorMarks}</div>
    <h4 class="omen-tier">Seals</h4>
    <div class="omen-signs">${seals}</div>`;
}

function strain(): string {
  const rows = TIERS.map((tier) => `<tr>
    <th><span class="numeral">${roman(tier + 1)}</span>${TIER_NAMES[tier]}</th>
    <td class="power">${tier === 0 ? `under ${TIER_AT[0]}` : `${TIER_AT[tier - 1]}+`}</td>
    <td>${TIER_NOTES[tier]}</td>
    <td><a class="key" href="./?strain=${tier}"><span>Open at ${roman(tier + 1)}</span></a></td>
  </tr>`).join('');
  return `<p class="memo dark">Strength counts relics, engravings, inscriptions, studies, stone growth and Measures completed. Four thresholds divide this total into five levels of music and animation. Add <code>?strain=0</code> to <code>?strain=4</code> to the address to force a tier, or use the debug panel.</p>
    <table class="tiers"><thead><tr><th>Intensity</th><th>Power</th><th>What changes</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
}

function wear(): string {
  const face = (done: number, label: string, note: string) => `<figure class="omen-card wear-card">
      <div class="wear-frame" style="--wear:${Math.min(done, 8) / 8}"><div class="frame-wear">${frameWear(21, done)}</div>
        <svg class="mini-face wear-face" viewBox="0 0 100 100" aria-hidden="true">${faceArt(CLASSIC, 3)}<g class="wear-layer">${boardWear(CLASSIC, 21, done)}</g>${millLines(CLASSIC, 3, false)}${CLASSIC.points.map((point) => `<circle class="w-seat" cx="${point.x}" cy="${point.y}" r="2.6"/>`).join('')}</svg>
      </div>
      <figcaption><b>${label}</b><span>${note}</span></figcaption>
    </figure>`;
  // The bookcase behind him, which is what a wide window shows of the room, with the wear of so many Measures.
  const room = denScene().split('<div class="den-lights"')[0];
  const wall = (done: number, label: string) => `<figure class="omen-card wear-card wide">
      ${room.replace('class="den-scene"', 'class="wear-wall"').replace('viewBox="0 0 1600 900"', 'viewBox="530 96 540 330"').replace('<g class="den-wear" id="den-wear"></g>', `<g class="den-wear">${denWear(21, done)}</g>`)}
      <figcaption><b>${label}</b></figcaption>
    </figure>`;
  return `<p class="memo dark">Every completed Measure leaves a mark, seeded by the Attempt so that each Attempt wears its own way. Through the first nine the board is handled: worn arcs beside its points, the gilt rubbed from its grooves, a tally scratched into the brass, verdigris from the third. The Workshop fills up: after each visit two gaps in the shelves are filled, something more is set out along a shelf, a pile of books goes on the floor or a bundle is hung to dry, a note is tied to a shelf, dust settles and webs are spun, and the lamps burn lower. Beyond the Ninth nothing more wears; marks in ash appear instead, which nobody made. None of it is ever a rule, and none of it covers a point.</p>
    <div class="omen-signs wear-figs">${face(0, 'Measure I', 'As it came from the maker.')}${face(8, 'The Ninth', 'Eight Measures of handling.')}${face(17, 'Measure XVIII', 'Ash, and the tally scratched in it.')}</div>
    <div class="omen-signs wear-figs">${wall(0, 'The bookcase on the first visit')}${wall(8, 'The same before the Ninth')}${wall(16, 'And far beyond it')}</div>`;
}

/** The rooms besides the laboratory, each as a wide window shows it: its backdrop, and the room's own picture over it. */
const MANNERS: [Manner, string, string][] = [
  ['philosophy', 'Natural philosophy', 'Drawn as a geometer draws: ruled construction, compass arcs with their centers pricked, points lettered in italic, plan and elevation, a dimension where a measure matters. Printed ink, the construction in lapis.'],
  ['alchemy', 'Alchemy and matter', 'Drawn as emblems: a vessel, a furnace, a serpent, a small figure at work, washed by hand in oxblood and verdigris.'],
  ['spirit', 'Mysticism and the imperceptible', 'Drawing what cannot be seen as if it could: spheres, rays of sound, a cloud with something in it, a little gold laid where the light is.'],
];
const RECORD: [CodexArtId, CodexArtId, string, string][] = [
  ['closing-bell', 'closing-candle', 'A board fallen quiet', 'The bell by the board, its clapper bound up in red string and tagged; a candle just put out, the ember dying once at its wick, a moth asleep on it and the three stones of the last mill stacked beside it.'],
  ['closing-fires', 'closing-lamp', 'The Ninth complete', 'Nine little lamps lit on the board and the old fire in the middle standing straight, gold laid round it; up the stair the Shopkeeper\'s lamp turned high and a cup of tea left on the landing. Only the flames move, a few frames at a time.'],
];
const ODDITY_NOTES: Record<OddityId, string> = {
  glove: 'a six-fingered glove pinned out: Pair wanted', egg: 'an egg left by ladder: Vacated', cage: 'a birdcage whose bird was sold and whose moon stayed on',
  spoon: 'a teaspoon standing on its tip under a bell jar', watch: 'a watch with a thirteenth hour', key: 'a key with a keyhole in its own bow',
  cloud: 'a jar of local weather', door: 'a door that opens onto nothing in particular',
};

function marginSample(note: MarginNote): string {
  const words = (text: string) => text.replace(/~~([^~]+)~~/g, '<s>$1</s>');
  const reply = note.reply ? `<p class="m-reply hand-${note.reply.hand}">${words(note.reply.text)}</p>` : '';
  if (note.hand === 'keeper') return `<aside class="margin keeper">${note.at === 'lineage-theosophists' ? scorch() : ''}<p>${words(note.text)}</p>${keeperLamp()}${reply}</aside>`;
  return `<aside class="margin hand-${note.hand}"><p>${words(note.text)}</p>${reply}</aside>`;
}

function books(): string {
  const drawn = (id: CodexArtId) => CODEX_ART[id] !== null;
  const traditions = MANNERS.map(([manner, name, note]) => {
    const ids = CODEX_ART_IDS.filter((id) => drawn(id) && CODEX_ART[id]?.manner === manner && !id.startsWith('closing-') && id !== 'head-settings' && id !== 'head-arrival');
    const small = ids.filter((id) => !id.startsWith('head-')).map((id) => `<figure class="book-small">${codexArt(id)}<figcaption>${CODEX_ART[id]?.label}</figcaption></figure>`).join('');
    const heads = ids.filter((id) => id.startsWith('head-')).map((id) => `<figure class="book-head">${codexArt(id)}<figcaption>${CODEX_ART[id]?.label}</figcaption></figure>`).join('');
    return `<h3 class="book-tradition">${traditionMark(manner, 'book-mark')}${name}</h3><p class="memo dark">${note}</p>
      <div class="book-row">${small}</div>${heads}`;
  }).join('');
  const samples = ['practice-resonance', 'stones', 'formations-breakthrough', 'lineage-theosophists']
    .map((at) => CODEX_MARGINS.find((note) => note.at === at)).filter((note): note is MarginNote => !!note).map(marginSample).join('');
  const record = RECORD.map(([a, b, title, note]) => `<figure class="book-record"><div class="book-pair">${codexArt(a)}${codexArt(b)}</div><figcaption><b>${title}</b><span>${note}</span></figcaption></figure>`).join('');
  return `${traditions}
    <h3>The hands in the margins</h3>
    <p class="memo dark">Three unsigned hands, one for each tradition, each in its own ink and slant: the philosopher's careful umber, the alchemist's oxblood italic, the mystic's small lapis. They strike out a theory and correct it, and answer one another underneath. The Shopkeeper pins in a card of his own now and then, his lamp in its corner; one page is scorched. On a wide window they stand in a margin ruled off in faint red; on a narrow one, under their passages. Nothing in a margin is a rule.</p>
    <div class="look-new"><div class="codex book-margins">${samples}</div></div>
    <h3>The record of an Attempt, pictured</h3>
    <div class="book-records">${record}</div>
    <h3>The study, and its other pages</h3>
    <figure class="book-study"><div class="book-study-stage">${studyScene('astrolabe', 7)}</div><figcaption>Behind the main menu, the practitioner's room at night by the candle alone: the shelf lived in (the robin in spectacles it does not need, the red stone under a bell jar like a prize), the window with its neighbor watching back through a telescope, and on the desk the mended board, the notebook with its theory struck through and a pressed violet, the device chosen last, and the bag of stones spilling. Every shadow is printed away from the flame.</figcaption></figure>
    <figure class="book-head">${codexArt('head-settings')}<figcaption>Over Settings, the room's apparatus, one for each thing the page sets, the candle under its jar burning perfectly still.</figcaption></figure>
    <figure class="book-head">${codexArt('head-arrival')}<figcaption>In the opening, where the story reaches the new practitioner: the crate, the label, the stair, the tea.</figcaption></figure>`;
}

function oddities(): string {
  return `<div class="odd-row">${ODDITIES.map((id) => `<figure class="odd-card"><div class="odd-velvet">${oddityArt(id, 3)}</div><figcaption>${ODDITY_NOTES[id]}</figcaption></figure>`).join('')}</div>`;
}

const ROOM_IDS = WORKSHOP_THEMES.filter((id): id is Exclude<WorkshopTheme, 'lab'> => id !== 'lab');
function roomBody(id: Exclude<WorkshopTheme, 'lab'>): string {
  const back = workshopRoom(id).match(/<svg class="theme-back"[\s\S]*?<\/svg>/)?.[0] ?? '';
  return `<div class="wear-stage">${back}${stageBack(id)}</div>`;
}

const root = document.querySelector('#bible') as HTMLElement;
root.innerHTML = `
  <header class="cover">
    <div class="cover-crest">${wordmark('NINEFOLD', 7)}</div>
    <p class="cover-sub">Art bible · an illustrated occult storybook, an antique workshop</p>
    <p class="cover-hand">How it should look, how it should move, and how it should misbehave.</p>
    <nav class="contents">${[
      ['principles', 'Principles'], ['inks', 'The nine inks'], ['type', 'Type'], ['stones', 'Stones'],
      ['marks', 'Engravings & relics'], ['instrument', 'The instrument'], ['den', 'The Shopkeeper'],
      ['notebook', 'The Formation Ledger'], ['strain', 'Strain'], ['omens', 'Omens'], ['wear', 'Wear'], ['books', 'The practitioner\'s books'],
    ].map(([id, label], i) => `<a href="#${id}"><span>${roman(i + 1)}</span>${label}</a>`).join('')}</nav>
  </header>
  ${section('principles', 'I', 'Principles', 'What makes it look made by a person.', principles())}
  ${section('inks', 'II', 'The nine inks', 'The whole palette. Every pixel is one of these, or one thinly over another.', inks())}
  ${section('type', 'III', 'Type', 'Five faces, five jobs.', typeSpecimens())}
  ${section('stones', 'IV', 'Stones', 'Enamel in brass. Each one tilts a little, as if set by hand.', stones())}
  ${section('marks', 'V', 'Engravings & relics', 'Signs cut rather than printed, and the relics as the things they are.', engravings())}
  ${section('instrument', 'VI', 'The instrument', 'The board in the middle; everything else is a fitting on its case.', instrument())}
  ${section('den', 'VII', 'The Shopkeeper', 'Upstairs, between Measures.', den())}
  ${section('notebook', 'VIII', 'The Formation Ledger', 'An illustrated mathematical notebook.', notebook())}
  ${section('strain', 'IX', 'Strain', 'The stronger the arrangement, the less composed the board.', strain())}
  ${section('omens', 'X', 'Omens', 'Their plates and signs, where they fall, and the marks of the Afflictions.', omens())}
  ${section('wear', 'XI', 'Wear', 'Things grow a little older with every Measure.', wear())}
  ${section('books', 'XII', 'The practitioner\'s books', 'The Codex in three manners, written in by three hands, and the record of an Attempt.', books())}
  <footer class="colophon">Every figure on this sheet is drawn live by <code>src/art</code>. Change the art, and this sheet changes with it.</footer>
`;
