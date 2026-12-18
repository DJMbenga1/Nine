import { formatPoints } from '../../game/points';
import type { scoreStage } from './score';
import { LEAF, PRINT, PIGMENT } from './kit';

// One impression per mill. The outer cuts spread as the factors land.
// All lettering stays upright while the brass wheel turns behind it.
const rays = Array.from({ length: 72 }, (_, i) => {
  const tip = i % 6 === 0 ? 5 : i % 2 ? 31 : 18;
  return `<path transform="rotate(${i * 5} 160 160)" d="M158 59L160 ${tip}L162 59Z" fill="${i % 6 ? `var(--seal-ray, ${PRINT})` : `var(--seal-gold, ${PIGMENT.vermilion})`}"/>`;
}).join('');

const rim = Array.from({ length: 36 }, (_, i) =>
  `<path transform="rotate(${i * 10} 160 160)" d="M153 62Q160 44 167 62L160 70Z" fill="${i % 3 ? PRINT : PIGMENT.gilt}" stroke="${PRINT}" stroke-width="1.5"/>`,
).join('');

const engraving = `<svg viewBox="0 0 320 320" data-engraved="" aria-hidden="true">
  <g class="strike-rays">${rays}</g>
  <g class="strike-rim">
    <circle cx="160" cy="160" r="105" fill="${LEAF}" stroke="${PRINT}" stroke-width="3"/>
    ${rim}
    <circle cx="160" cy="160" r="95" fill="var(--seal-face, ${PRINT})" stroke="var(--seal-gold, ${PIGMENT.gilt})" stroke-width="3"/>
    <circle cx="160" cy="160" r="89" fill="none" stroke="${LEAF}" stroke-width="2" stroke-dasharray="1 4"/>
  </g>
  <path d="M18 96L65 92V128L18 133L31 113ZM302 96L255 92V128L302 133L289 113Z" fill="${PRINT}" stroke="${LEAF}"/>
  <path d="M48 83H272V121H48Z" fill="var(--seal-band, ${PIGMENT.vermilion})" stroke="var(--seal-gold, ${PRINT})" stroke-width="3"/>
  <path d="M51 87H269M51 117H269" stroke="${LEAF}" stroke-width="1.3"/>
  <path d="M47 204H273L285 220L273 236H47L35 220Z" fill="${LEAF}" stroke="${PRINT}" stroke-width="2.5"/>
  <path d="M46 220l4-5 4 5-4 5ZM266 220l4-5 4 5-4 5Z" fill="${PRINT}"/>
</svg>`;

export function millSeal(layer: Element, title: string, still: boolean, stage?: ReturnType<typeof scoreStage> | null) {
  const el = document.createElement('div');
  el.className = 'mill-seal';
  el.innerHTML = `${engraving}<span></span><b></b><em></em>`;
  const heading = el.querySelector('span')!;
  const value = el.querySelector('b')!;
  const caption = el.querySelector('em')!;
  const wheel = el.querySelector<SVGGElement>('.strike-rim')!;
  const burst = el.querySelector<SVGGElement>('.strike-rays')!;
  layer.append(el);
  const fit = (node: HTMLElement, text: string, size: number) => {
    node.textContent = text;
    node.style.fontSize = `${size}em`;
    if (node.scrollWidth > node.clientWidth) node.style.fontSize = `${size * node.clientWidth / node.scrollWidth}em`;
  };
  fit(heading, title, .072);
  let frame = 0;
  let current = 0n;
  let angle = 0;
  let factors = 0;
  return {
    strike(next: bigint, label: string, weight: 'stone' | 'factor' | 'finish', step = '') {
      stage?.highlight(step, next);
      cancelAnimationFrame(frame);
      const from = current;
      current = next;
      const total = formatPoints(next.toString());
      const small = weight === 'stone';
      const final = weight === 'finish';
      const duration = small ? 100 : Math.max(80, 185 * .8 ** factors++);
      fit(caption, label, .064);
      value.style.fontSize = `${Math.min(final ? .237 : .208, .82 / Math.max(total.length, formatPoints(from.toString()).length))}em`;
      value.style.color = final ? '#ffda82' : LEAF;
      if (still) {
        value.textContent = total;
        return;
      }
      const start = performance.now();
      const roll = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const progress = small ? 1 - (1 - t) ** 3 : t * t;
        const delta = (next - from) * BigInt(Math.round(progress * 1000)) / 1000n;
        value.textContent = formatPoints((from + delta).toString());
        if (t < 1) frame = requestAnimationFrame(roll);
      };
      roll(start);
      angle += small ? 10 : 40;
      wheel.style.rotate = `${angle}deg`;
      const kick = final ? 1.22 : small ? 1.06 : 1.14;
      value.animate([{ scale: '.83' }, { scale: String(kick), offset: small ? .55 : .65 }, { scale: '1' }], { duration: duration * 1.55 });
      burst.animate([{ scale: '.72' }, { scale: String(kick), offset: .36 }, { scale: '1' }], { duration: duration * 2 });
    },
    remove() {
      cancelAnimationFrame(frame);
      el.remove();
      stage?.remove();
    },
  };
}
