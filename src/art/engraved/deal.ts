import type { Rarity } from '../../game/types';

// Extra breathing room after a find, before the next piece lands.
export function dealGap(rank: Rarity): number {
  return rank === 'legendary' ? 1690 : rank === 'rare' ? 980 : rank === 'uncommon' ? 470 : 430;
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
      <path opacity=".18" d="M0 0H22L-34 140H-56Z"/>
      <path opacity=".32" d="M12 0H22L-34 140H-44Z"/>
      <path opacity=".62" d="M19 0H22L-34 140H-37Z"/>
      <path opacity=".42" d="M27 0H31L-25 140H-29Z"/>
      <path opacity=".14" d="M31 0H47L-9 140H-25Z"/>
    </g>` : ''}
    </svg>`;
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
    };
    card.addEventListener('animationend', finish);
    card.addEventListener('animationcancel', finish);
    delay += dealGap(rank);
  });
}
