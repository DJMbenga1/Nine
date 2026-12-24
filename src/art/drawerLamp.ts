/** A wick for each page in the Shopkeeper’s locked drawer. */
export function drawerLamp(lit: boolean) {
  return `<svg viewBox="0 0 40 36" fill="none" stroke="currentColor" stroke-width="1.2">
    <path d="M4 22 Q19 26 36 22 Q32 31 25 31 L26 33 H14 L15 31 Q9 31 4 22Z M7 25 Q20 29 33 25 M12 30 H28 M20 24 v-4"/>
    <path d="M8 26l4 4m0-3 3 3m1-3 3 3m1-3 3 3m1-3 3 3m1-4 2 2" stroke-width=".7"/>
    ${lit ? '<path d="M20 21C9 16 21 10 19 3C27 10 29 19 20 21Z" fill="#b04a22"/><path d="M20 20Q17 18 22 12Q24 18 20 20" fill="#ffe19b" stroke="none"/><path d="M10 17L5 15 M12 12L7 8M15 8L13 3M27 10L31 5M29 14L35 11M30 18L37 17"/>' : ''}
  </svg>`;
}
