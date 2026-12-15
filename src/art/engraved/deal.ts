import type { Rarity } from '../../game/types';

// Extra breathing room after a find, before the next piece lands.
export function dealGap(rank: Rarity): number {
  return rank === 'legendary' ? 455 : rank === 'rare' ? 335 : 185;
}

// Tapered cuts open from behind the object. The second impression carries
// flecks of enamel and little four-pointed stars out to the edges.
export function dealPrint(rank: Rarity): string {
  if (rank !== 'rare' && rank !== 'legendary') return '';
  const gold = rank === 'legendary';
  const pigments = gold ? ['#f9b008', '#bd3018', '#ffdf56', '#ed6720'] : ['#245fc2', '#28c9d9', '#5063c4', '#81eaff'];
  const count = gold ? 32 : 20;
  const cuts = Array.from({ length: count }, (_, i) => {
    const length = 42 + (i * 7 % 13);
    return `<g transform="rotate(${360 * i / count})">
      <path fill="${pigments[i % 4]}" d="M-4 -11L0 -${length}L3 -14Z"/>
      <path fill="#fff8cb" d="M0 -${length}L2 -17H0Z"/></g>`;
  }).join('');
  const sparks = Array.from({ length: count / 2 }, (_, i) => {
    const star = i % 3 === 0;
    return `<path transform="rotate(${720 * i / count + 8}) translate(0 -${39 + i * 5 % 9})"
      fill="${star ? '#fffada' : pigments[i % 4]}" stroke="${gold ? '#a43413' : '#174381'}" stroke-width=".65"
      d="${star ? 'M0 -8Q1 -1 6 0Q1 1 0 8Q-1 1 -6 0Q-1 -1 0 -8Z' : 'M0 -5L2 0L0 5L-2 0Z'}"/>`;
  }).join('');
  return `<svg data-engraved="" class="deal-print" aria-hidden="true" viewBox="-56 -56 112 112">
    <g class="deal-rays">${cuts}</g><g class="deal-sparks">${sparks}</g></svg>`;
}

export function dealWares(cards: HTMLElement[], delay: number, sound: (rank: Rarity, index: number) => void) {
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
    mount?.insertAdjacentHTML('afterbegin', dealPrint(rank));
    card.classList.add('dealing');
    const start = (event: AnimationEvent) => {
      if (event.target !== card || event.animationName !== 'eg-deal') return;
      card.removeEventListener('animationstart', start);
      if (card.isConnected && !card.closest('[inert],.offstage')) sound(rank, index);
    };
    card.addEventListener('animationstart', start);
    const finish = (event: AnimationEvent) => {
      if (event.animationName !== 'eg-land') return;
      card.removeEventListener('animationend', finish);
      card.removeEventListener('animationcancel', finish);
      card.removeEventListener('animationstart', start);
      card.classList.remove('dealing');
      card.style.removeProperty('--deal-delay');
      mount?.querySelector('.deal-print')?.remove();
    };
    card.addEventListener('animationend', finish);
    card.addEventListener('animationcancel', finish);
    delay += dealGap(rank);
  });
}
