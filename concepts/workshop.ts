/*
 * Workshop concepts: three directions for a new Workshop, drawn with the game's own art and real
 * rule text, for comparison before one is built. Dev only; not part of the game's build.
 *
 *   /concepts/workshop.html?c=case     The tidy case: the four bays kept, every card one anatomy
 *   /concepts/workshop.html?c=vitrine  The vitrine: objects in a glass case, one specimen card
 *   /concepts/workshop.html?c=bill     The showman's bill: every ware a line on a printed bill
 *
 * One type system for all three: Limelight names and keys, EB Garamond states rules, Bodoni counts
 * every sum of money, and his hand (Caveat) is kept for what he says.
 */
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/bodoni-moda/700.css';
import '@fontsource/caveat/600.css';
import '@fontsource/limelight/400.css';
import '../src/style.css';
import './workshop.css';
import { coinStack, cushion, denScene, installTextures, punchDie, relicMedallion, serviceTicket, stencilPlate, stoneSvg, trader } from '../src/art';
import { rarityMark } from '../src/art/sigils';
import { ENGRAVING_DEFS, PRICES, RELIC_DEFS, SERVICE_DEFS, STONE_DEFS, relicPrice } from '../src/game/defs';
import { INTRINSIC_DEFS } from '../src/game/intrinsic';
import type { IntrinsicId, Rarity, RelicId } from '../src/game/types';

installTextures();

interface Ware {
  kind: string;
  where: string;
  name: string;
  rarity: Rarity | null;
  rule: string;
  price: number;
  verb: string;
  art: string;
  omen?: boolean;
}

const PURSE = 13;
const SPEECH = 'They had a dozen of those in Baghdad. That one is the last.';

const pearlId = (Object.keys(INTRINSIC_DEFS) as IntrinsicId[]).find((id) => INTRINSIC_DEFS[id].name === 'Pearl') ?? 'stone';
const pearl = INTRINSIC_DEFS[pearlId];

function relicWare(id: RelicId, omen = false): Ware {
  const def = RELIC_DEFS[id];
  return {
    kind: 'Relic', where: omen ? "the Omen's due" : 'hangs on your rack', name: def.name, rarity: def.rarity,
    rule: def.effect, price: relicPrice(id), verb: 'Buy', art: relicMedallion(id, omen ? 5 : 1), omen,
  };
}

/** A visit after Measure II. The two relics carry the longest rules in the game, the worst case for any label. */
const WARES: Ware[] = [
  {
    kind: 'Stone', where: 'joins your bag', name: pearl.name, rarity: pearl.rarity,
    rule: `<i class="swatch red">Red</i>, base 10. ${pearl.ability}`, price: 5, verb: 'Buy',
    art: `<span class="cushioned">${cushion(3)}${stoneSvg({ color: 'red', type: 'ordinary', intrinsic: pearlId, rarity: pearl.rarity, baseValue: 10 })}</span>`,
  },
  relicWare('threefold-pact'),
  {
    kind: 'Inscription', where: 'cut into a stone', name: STONE_DEFS.golden.name, rarity: null,
    rule: STONE_DEFS.golden.ability, price: PRICES.stone, verb: 'Choose a stone', art: punchDie('golden', 2),
  },
  {
    kind: 'Engraving', where: 'cut into a point', name: ENGRAVING_DEFS.royal.name, rarity: null,
    rule: ENGRAVING_DEFS.royal.effect, price: ENGRAVING_DEFS.royal.price, verb: 'Choose a point', art: stencilPlate('royal', 3),
  },
  relicWare('the-crooked-rule', true),
];

const CULL = { name: SERVICE_DEFS.cull.name, rule: SERVICE_DEFS.cull.effect, price: SERVICE_DEFS.cull.price, art: serviceTicket('cull', 7) };
const NEXT = { measure: 'III', heading: 'A minor Affliction', items: ['Jade Seal', 'Ancient Seal', 'Instability ×2'] };

const sum = (n: number, cls = '') => `<b class="sum ${cls}">$${n}</b>`;
const short = (price: number) => (price > PURSE ? `<em class="short">short $${price - PURSE}</em>` : '');
const rarityTag = (rarity: Rarity | null) => rarity ? `<span class="rtag r-${rarity}">${rarityMark(rarity)}<span>${rarity}</span></span>` : '';
const key = (label: string, cls = '') => `<button type="button" class="mk-key ${cls}"><span>${label}</span></button>`;

/** The room: the wall, his shelves and torches, and him, with what he is saying. */
function room(): string {
  return `${denScene()}
    <div class="mk-trader">${trader()}</div>
    <p class="mk-speech">${SPEECH}</p>`;
}

/** What the next Measure carries, as a notice pinned to the wall: in-world, and off the counter. */
function notice(): string {
  return `<aside class="mk-notice" aria-label="Recorded for Measure ${NEXT.measure}">
      <p class="mk-notice-head">Measure ${NEXT.measure}</p>
      <p class="mk-notice-title">${NEXT.heading}</p>
      <ul>${NEXT.items.map((item) => `<li>${item}</li>`).join('')}</ul>
      ${key('Inspect the board', 'small')}
    </aside>`;
}

function carry(): string {
  return `<nav class="mk-carry" aria-label="What you carry">${key('Bag <b>12</b>', 'small')}${key('Relics <b>3</b>', 'small')}${key('Studies', 'small')}</nav>`;
}

function purse(): string {
  return `<div class="mk-purse"><span class="mk-coins">${coinStack(PURSE, 11)}</span><div>${sum(PURSE, 'big')}<small>in your purse</small></div></div>`;
}

function onward(): string {
  return `${key(`Restock ${sum(2)}`, 'restock')}${key(`Start Measure ${NEXT.measure}`, 'lever')}`;
}

/* ───────────── I. The tidy case ───────────── */

function caseConcept(): string {
  const cards = WARES.map((ware) => `<article class="cc-card${ware.omen ? ' omen' : ''}" role="listitem">
      <header class="cc-plate"><b>${ware.kind}</b><small>${ware.where}</small></header>
      <div class="cc-head"><span class="cc-art">${ware.art}</span><div><h3>${ware.name}</h3>${rarityTag(ware.rarity)}</div></div>
      <p class="cc-rule">${ware.rule}</p>
      <footer>${short(ware.price)}${key(`${ware.verb.split(' ')[0]} ${sum(ware.price)}`, 'buy')}</footer>
    </article>`).join('');
  return `<div class="mk c-case">
    <div class="mk-room">${room()}</div>${notice()}
    <section class="cc-counter">
      <div class="cc-case" role="list" aria-label="The case">${cards}</div>
      <div class="cc-bar">
        ${carry()}
        <div class="cc-cull"><span class="cc-cull-art">${CULL.art}</span><div><b>${CULL.name}</b><small>Remove a stone from your bag. You own 12. Once a visit.</small></div>${key(`Choose ${sum(CULL.price)}`, 'buy')}</div>
        <span class="cc-spacer"></span>
        ${purse()}
        ${onward()}
      </div>
    </section>
  </div>`;
}

/* ───────────── II. The vitrine ───────────── */

function specimen(ware: Ware): string {
  return `<p class="cv-sp-kind">${ware.kind} · ${ware.where}</p>
      <h3>${ware.name}</h3>
      ${rarityTag(ware.rarity)}
      <p class="cv-sp-rule">${ware.rule}</p>
      <footer>${sum(ware.price, 'big')}${short(ware.price)}${key(ware.verb, 'buy')}</footer>`;
}

function vitrineConcept(): string {
  const slots = WARES.map((ware, i) => `<button type="button" class="cv-slot${ware.omen ? ' omen' : ''}${i === 1 ? ' selected' : ''}" data-i="${i}" aria-pressed="${i === 1}">
      <span class="cv-kind">${ware.omen ? "Omen's due" : ware.kind}</span>
      <span class="cv-art">${ware.art}</span>
      <b class="cv-name">${ware.name}</b>
      ${sum(ware.price)}
    </button>`).join('');
  return `<div class="mk c-vitrine">
    <div class="mk-room">${room()}</div>${notice()}
    <section class="cv-counter">
      <div class="cv-glass" role="group" aria-label="The case">${slots}</div>
      <aside class="cv-specimen" id="specimen" aria-live="polite">${specimen(WARES[1])}</aside>
      <div class="cv-under">
        ${carry()}
        <button type="button" class="mk-key small cull-key"><span>${CULL.name} ${sum(CULL.price)}</span></button>
      </div>
      <div class="cv-way">${purse()}${onward()}</div>
    </section>
  </div>`;
}

/* ───────────── III. The showman's bill ───────────── */

function billConcept(): string {
  const row = (ware: Ware) => `<li class="cb-row${ware.omen ? ' omen' : ''}">
      <span class="cb-art">${ware.art}</span>
      <div class="cb-what"><small>${ware.kind}</small><h3>${ware.name}</h3>${rarityTag(ware.rarity)}</div>
      <p class="cb-rule">${ware.rule}</p>
      <div class="cb-buy">${sum(ware.price)}${short(ware.price)}${key(ware.verb.split(' ')[0], 'buy')}</div>
    </li>`;
  const plain = WARES.filter((ware) => !ware.omen).map(row).join('');
  const omen = WARES.filter((ware) => ware.omen).map(row).join('');
  return `<div class="mk c-bill">
    <div class="mk-room">${room()}</div>${notice()}
    <section class="cb-bill" aria-label="The bill">
      <header class="cb-head"><span class="cb-rule-line"></span><h2>The Workshop</h2><span class="cb-rule-line"></span></header>
      <ol class="cb-list">${plain}</ol>
      ${omen ? `<p class="cb-divider"><span>For the Omen overcome</span></p><ol class="cb-list">${omen}</ol>` : ''}
      <p class="cb-divider"><span>Every visit, once</span></p>
      <ol class="cb-list"><li class="cb-row cull">
        <span class="cb-art">${CULL.art}</span>
        <div class="cb-what"><small>Service</small><h3>${CULL.name}</h3></div>
        <p class="cb-rule">${CULL.rule} You own 12 stones.</p>
        <div class="cb-buy">${sum(CULL.price)}${key('Choose', 'buy')}</div>
      </li></ol>
      <p class="cb-next"><b>Next · Measure ${NEXT.measure}</b><span>${NEXT.heading}: ${NEXT.items.map((item) => `<i>${item}</i>`).join(' · ')}</span>${key('Inspect the board', 'small')}</p>
    </section>
    <footer class="cb-foot">${carry()}<span class="cc-spacer"></span>${purse()}${onward()}</footer>
  </div>`;
}

const CONCEPTS: Record<string, () => string> = { case: caseConcept, vitrine: vitrineConcept, bill: billConcept };
const params = new URLSearchParams(location.search);
const chosen = params.get('c') ?? 'case';
const host = document.getElementById('concepts')!;
host.innerHTML = (CONCEPTS[chosen] ?? caseConcept)()
  + (params.has('bare') ? '' : `<nav class="mk-switch">${Object.keys(CONCEPTS).map((id, i) => `<a href="?c=${id}"${id === chosen ? ' aria-current="page"' : ''}>${['I', 'II', 'III'][i]}</a>`).join('')}</nav>`);

// The vitrine: pressing a compartment lays its specimen card out beside the case.
host.querySelectorAll<HTMLButtonElement>('.cv-slot').forEach((slot) => {
  const show = () => {
    host.querySelectorAll('.cv-slot').forEach((other) => { other.classList.toggle('selected', other === slot); other.setAttribute('aria-pressed', String(other === slot)); });
    document.getElementById('specimen')!.innerHTML = specimen(WARES[Number(slot.dataset.i)]);
  };
  slot.addEventListener('click', show);
  slot.addEventListener('focus', show);
});
