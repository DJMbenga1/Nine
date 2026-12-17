import { LEAF, MARK, PRINT } from './kit';
import { handleWare, wareVoice, type WareVoice } from './handling';
import type { Rarity } from '../../game/types';

// Extra breathing room after a find, before the next piece lands.
export function dealGap(rank: Rarity): number {
  return rank === 'legendary' ? 2020 : rank === 'rare' ? 980 : rank === 'uncommon' ? 470 : 430;
}

// Two ruled lines travel from the foot of the page to its head. Keep the
// central illustration clear and leave the upper left for the bookmark.
export function dealPrint(rank: Rarity | null): string {
  if (!rank) return '';
  if (rank === 'common' || rank === 'uncommon') {
    const green = rank === 'uncommon';
    return `<svg data-engraved="" class="deal-print" aria-hidden="true" viewBox="0 0 100 140" preserveAspectRatio="none">
      <path class="deal-rule" pathLength="1" fill="none" stroke="${green ? '#17664f' : '#af5932'}" stroke-width="${green ? 2.2 : 1.25}" d="M50 139H1V1H50M50 139H99V1H50"/>
      ${green ? '<path class="deal-inlay" fill="#17664f" d="M1 126L10 139H1Z M99 126L90 139H99Z M43 139L50 135L57 139Z"/>' : ''}
    </svg>`;
  }
  const gold = rank === 'legendary';
  const ink = gold ? '#9c3317' : '#143d88';
  const foil = gold ? '#ffca38' : '#3cd0ee';
  const half = `<path class="deal-rule" pathLength="1" fill="none" stroke="${ink}" stroke-width="3.8" d="M50 138H2V2H50"/>
    <path class="deal-rule" pathLength="1" fill="none" stroke="${foil}" stroke-width="1.8" d="M50 138H2V2H50"/>
    <g class="deal-inlay" fill="${foil}" stroke="${ink}" stroke-width=".7">
      <path d="M4 113L8 127L13 132L28 136H4Z"/>
      <path d="M2 54L7 70L2 86Z"/>
      <path fill="#fffad4" d="M2 63L5 70L2 77Z"/>
      ${gold ? '<path d="M7 122Q13 123 12 129Q18 127 20 133Q10 134 7 122Z"/>' : ''}
    </g>`;
  return `<svg data-engraved="" class="deal-print" aria-hidden="true" viewBox="0 0 100 140" preserveAspectRatio="none">
    ${half}<g transform="translate(100 0) scale(-1 1)">${half}</g>
    <g class="deal-inlay" fill="${foil}" stroke="${ink}" stroke-width=".85">
      <path d="M35 139L50 130L65 139Z M38 1L50 8L62 1Z"/>
      <path fill="#fff9c4" d="M50 129L54 135L50 139L46 135Z M50 1L53 4L50 9L47 4Z"/>
    </g>
    ${gold ? `<g class="deal-sheen" fill="#fffbe0">
      <path opacity=".09" d="M6 0H22L-34 140H-50Z"/>
      <path opacity=".32" d="M12 0H22L-34 140H-44Z"/>
      <path opacity=".62" d="M19 0H22L-34 140H-37Z"/>
      <path opacity=".42" d="M27 0H31L-25 140H-29Z"/>
      <path opacity=".08" d="M31 0H39L-17 140H-25Z"/>
    </g>` : ''}
    </svg>`;
}

// Two leaves of a miniature altarpiece. Each carries half of the eye so
// the seam actually breaks when the hinges turn. No shared SVG ids.
export function gildedDoors(relic = false): string {
  const rays = Array.from({ length: 23 }, (_, i) =>
    `M50 70L${(50 - Math.sin(Math.PI * (i + .5) / 23) * (i % 2 ? 33 : 41)).toFixed(2)} ${(70 - Math.cos(Math.PI * (i + .5) / 23) * (i % 2 ? 33 : 41)).toFixed(2)}`
  ).join('');
  const corner = `<path fill="#76251c" stroke="#e0a24b" d="M4 38V4H36Q34 12 24 12Q24 22 13 22Q13 32 4 38Z"/>
    <path d="M7 28Q7 17 18 17Q14 9 28 7M7 7L13 13M44 7Q31 24 16 28" stroke="#ffda84" fill="none"/>
    <path d="M19 35L20 30L21 35L25 36L21 37L20 42L19 37L15 36Z M33 21L35 25L33 28L31 25Z" fill="#ffdf96"/>`;
  // The eye from the Study's cartouche, split at the fold of a paper cover.
  const panel = relic ? `<path fill="${MARK}" stroke="${PRINT}" stroke-width="2" d="M0 0H50V140H0Z"/>
    <path d="M49 138H2V2H49Z M45 132H8V8H45Z" stroke="${PRINT}" fill="none"/>
    <path d="M5 29V5H29Q11 9 5 29M5 111V135H29Q11 131 5 111" fill="${PRINT}"/>
    <path d="${rays}" fill="none" stroke="${PRINT}" stroke-width=".8"/>
    <path d="M50 47A23 23 0 0 0 50 93Z" fill="${MARK}" stroke="${PRINT}" stroke-width="1.5"/>
    <g class="lid"><path d="M50 59Q40 59 30 70Q41 81 50 81Z" fill="${LEAF}" stroke="${PRINT}" stroke-width="2"/>
      <path d="M50 60A10 10 0 0 0 50 80Z" fill="${PRINT}"/>
      <circle cx="45" cy="67" r="1.8" fill="${LEAF}"/></g>`
    : `<path fill="#202239" stroke="#391911" stroke-width="2" d="M0 0H50V140H0Z"/>
    <path d="M49 138H2V2H49Z M45 132H8V8H45Z" stroke="#d8a54c" fill="none"/>
    ${corner}<g transform="translate(0 140) scale(1 -1)">${corner}</g>
    <path d="${rays}" fill="none" stroke="#efbe66" stroke-width=".78"/>
    <path fill="#b94521" stroke="#321813" d="M50 39L42 46L32 46L29 56L20 61L24 70L20 79L29 84L32 94L42 94L50 101Z"/>
    <path fill="#f5bd56" stroke="#ffe4a3" d="M50 44L39 51L31 53L30 62L25 70L30 78L31 87L39 89L50 96Z"/>
    <path fill="#802618" stroke="#572210" d="M50 49A21 21 0 0 0 50 91Z"/>
    <g class="lid"><path d="M50 59Q40 59 30 70Q41 81 50 81Z" fill="#fff3c7" stroke="#261c1a" stroke-width="1.5"/>
      <path d="M50 60A10 10 0 0 0 50 80Z" fill="#efa834" stroke="#241a17"/>
      <path d="M50 63A5 7 0 0 0 50 77Z" fill="#191526"/>
      <path d="M46 64L48 67L46 69L44 67Z" fill="white"/></g>
    <path d="M49 0V140" stroke="#563214" stroke-width=".8"/>
    <path d="M0 40H8L11 43L8 46H0M0 94H8L11 97L8 100H0" fill="#d89b43" stroke="#502418"/>`;
  return `<span class="deal-doors" aria-hidden="true">
    <svg data-engraved="" viewBox="0 0 50 140" preserveAspectRatio="none">${panel}</svg>
    <svg data-engraved="" viewBox="0 0 50 140" preserveAspectRatio="none"><g transform="translate(50 0) scale(-1 1)">${panel}</g></svg>
  </span>`;
}

export function dealWares(cards: HTMLElement[], delay: number, sound: (rank: Rarity, index: number, voice: WareVoice, card: HTMLElement) => void) {
  // Desktop Orrery bays orbit the dial in DOM order. Read their horizontal
  // positions without changing focus order or moving bonus stock ahead of them.
  if (cards[0]?.closest('.den[data-theme="orrery"]') && matchMedia('(min-width: 1061px)').matches) {
    const bays = cards.filter(card => card.parentElement?.classList.contains('wares'));
    bays.sort((a, b) => parseFloat(getComputedStyle(a).left) - parseFloat(getComputedStyle(b).left));
    cards = [...bays, ...cards.filter(card => !bays.includes(card))];
  }
  cards.forEach((card, index) => {
    const rank = (card.dataset.rarity ?? 'common') as Rarity;
    card.style.setProperty('--deal-delay', delay + 'ms');
    const mount = card.querySelector('.ware-mount');
    const relic = card.dataset.motionId?.startsWith('relic:');
    if (!relic && (rank === 'rare' || rank === 'legendary')) {
      mount?.insertAdjacentHTML('afterbegin', '<span aria-hidden="true" class="deal-light"></span>');
    }
    if (rank === 'legendary') mount?.insertAdjacentHTML('beforeend', gildedDoors(relic));
    const voice = wareVoice(card);
    handleWare(card, voice, delay, rank);
    card.classList.add('dealing');
    const start = (event: AnimationEvent) => {
      if (event.target !== card || event.animationName !== 'eg-deal') return;
      card.removeEventListener('animationstart', start);
      if (card.isConnected && !card.closest('[inert],.offstage')) sound(rank, index, voice, card);
    };
    card.addEventListener('animationstart', start);
    const finish = (event: AnimationEvent) => {
      if (!(event.target instanceof Element) || !event.target.classList.contains('object')) return;
      card.removeEventListener('animationend', finish);
      card.removeEventListener('animationcancel', finish);
      card.removeEventListener('animationstart', start);
      mount?.querySelector('.deal-light')?.remove();
      mount?.querySelector('.deal-doors')?.remove();
      card.classList.remove('dealing');
      card.style.removeProperty('--deal-delay');
    };
    card.addEventListener('animationend', finish);
    card.addEventListener('animationcancel', finish);
    delay += dealGap(rank);
  });
}
