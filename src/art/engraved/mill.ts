import type { Point } from '../../game/board';
import { RELIC_DEFS } from '../../game/defs';
import { formatPoints, toBig } from '../../game/points';
import type { Level } from '../../intensity';
import type { FormationBeat, MillBeat } from '../../reckoning';
import { roman } from '../notebook';
import { relicMedallion } from '../sigils';
import { formationCrest } from './plates/ledger';
import { radiance } from './radiance';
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

// Board coordinates are percentages. Leave room for the lifted piece and
// its outline. Choose one resting place for the whole run of stone strikes.
export function stoneSealPosition(points: readonly Point[], width: number) {
  // Find the largest circle that fits between the edge and the lifted
  // stones. Short-circuit for the usual clear centre of the board.
  const room = (x: number, y: number) => {
    let radius = Math.min(width / 2, x, y, 100 - x, 100 - y);
    for (const point of points) radius = Math.min(radius, Math.hypot(point.x - x, point.y - y) - 8);
    return radius * 2;
  };
  let best = { x: 50, y: 50, diameter: room(50, 50) };
  if (best.diameter === width) return best;
  for (let y = 14; y <= 86; y += 2) {
    for (let x = 14; x <= 86; x += 2) {
      const diameter = room(x, y);
      if (diameter > best.diameter || (diameter === best.diameter &&
          Math.hypot(x - 50, y - 50) < Math.hypot(best.x - 50, best.y - 50))) {
        best = { x, y, diameter };
      }
    }
  }
  return best;
}

export function millSeal(layer: Element, beat: MillBeat | FormationBeat, motion: number, stage: ReturnType<typeof scoreStage> | null, level: Level, points: readonly Point[]) {
  const el = document.createElement('div');
  el.className = 'mill-seal';
  const title = beat.kind === 'mill' ? beat.shout : beat.name.toUpperCase();
  // A narrow table omits the margin card, but its mill has the same weight.
  // Formation bonuses keep their own crest and compact impression.
  const scale = beat.kind === 'mill' ? level : 2;
  el.dataset.level = String(scale);
  if (!motion) el.classList.add('still');
  else el.style.setProperty('--strike-time', String(motion));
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
  if (points.length && layer.clientWidth && el.offsetWidth) {
    const width = 100 * el.offsetWidth / layer.clientWidth;
    const { x, y, diameter } = stoneSealPosition(points, width);
    if (x !== 50 || y !== 50 || diameter !== width) {
      // Scaling the entrance would also magnify the offset from centre.
      el.style.animation = 'none';
      el.style.transform = `translate(${100 * (x - 50) / width}%, ${100 * (y - 50) / width}%) scale(${diameter / width})`;
    }
  }
  let frame = 0;
  let current = 0n;
  let angle = 0;
  let factors = 0;
  function prepare(step: string, next: bigint) {
    cancelAnimationFrame(frame);
    // Return to the centre for bonuses, the line total and the relic tethers.
    if (step !== 'stones' && el.style.transform) {
      const transform = el.style.transform;
      el.style.transform = '';
      if (motion) el.animate([{ transform }, { transform: 'none' }], { duration: 220 * motion, easing: 'ease-out' });
    }
    el.querySelector('.seal-relic')?.remove();
    return stage?.highlight(step, next);
  }
  function light(grand: boolean) {
    if (el.classList.contains('struck')) return;
    el.insertAdjacentHTML('afterbegin', radiance(grand));
    el.classList.add('struck');
  }
  return {
    // In full playback the bonus gets its own beat. Immediate has just
    // one frame of reference, so the large figure must be the whole line.
    bonus(next: bigint, compact = false) {
      const line = beat.kind === 'mill';
      const flat = line && beat.bonusIndex != null ? beat.flats[beat.bonusIndex] : null;
      const id = line ? beat.formation : beat.id;
      const amount = line ? toBig(beat.bonus) : next;
      const base = !line && beat.breakthrough > 1 && next === beat.base;
      prepare(line && !compact ? 'flat' + beat.bonusIndex : '', next);
      current = next;
      if (!el.dataset.formation) {
        el.dataset.formation = id;
        el.insertAdjacentHTML('beforeend', formationCrest(id));
        if (amount) light(true);
        fit(heading, flat ? flat.label.toUpperCase() : title, .076);
      }
      const mastery = beat.mastery ? ' · Mastery ' + roman(beat.mastery) : '';
      let label = amount === 0n ? 'No bonus' : (base ? 'Base' : 'Bonus') + mastery;
      const signed = (base || amount <= 0n ? '' : '+') + formatPoints(String(amount));
      if (line && compact) label = amount ? 'Bonus ' + signed : 'Line total';
      else if (line && next !== beat.points) label = 'Subtotal ' + formatPoints(String(next));
      else if (!line && !base && beat.breakthrough > 1) label = 'Breakthrough ×' + beat.breakthrough;
      fit(caption, label, .074);
      fit(value, compact ? formatPoints(String(next)) : signed, .235);
      value.style.color = '#ffda82';
      if (!motion || !amount) return;
      angle += 90;
      wheel.style.rotate = `${angle}deg`;
      value.animate([{ scale: '.66' }, { scale: '1.12', offset: .46 }, { scale: '1' }],
        { duration: 360 * motion, easing: 'ease-out' });
    },
    strike(next: bigint, label: string, weight: 'stone' | 'factor' | 'finish', step = '', windup = 0) {
      const relic = prepare(step, next);
      if (el.dataset.formation) {
        delete el.dataset.formation;
        fit(heading, title, .072);
      }
      if (relic) {
        // The formation remains over its total until a relic takes the socket.
        el.querySelector('.formation-crest')?.remove();
        const cameo = document.createElement('div');
        cameo.className = 'seal-relic ' + RELIC_DEFS[relic].rarity;
        cameo.setAttribute('aria-hidden', 'true');
        cameo.innerHTML = relicMedallion(relic);
        el.append(cameo);
        if (motion) {
          const medal = layer.closest('.instrument')?.querySelector(`.medal[data-relic="${relic}"]`);
          const from = medal?.getBoundingClientRect();
          const to = cameo.getBoundingClientRect();
          if (from?.width) {
            const dx = from.x + from.width / 2 - to.x - to.width / 2;
            const dy = from.y + from.height / 2 - to.y - to.height / 2;
            // The relic rises out of its socket and locks into the top of the die.
            cameo.animate([
              { transform: `translate(${dx}px,${dy}px) scale(.5) rotate(35deg)`, opacity: .35 },
              { transform: `translate(${dx * .48}px,${dy * .3 - to.height}px) rotate(-16deg)`, offset: .35 },
              { transform: 'scale(1.17) rotate(4deg)', offset: .72 },
              { transform: 'none' },
            ], { duration: 260 * motion, easing: 'cubic-bezier(.2,.55,.48,1)' });
          }
        }
      }
      const from = current;
      current = next;
      const total = formatPoints(next.toString());
      const small = weight === 'stone';
      const final = weight === 'finish';
      const grand = final && scale >= 5;
      if (final && scale >= 4) light(grand);
      const duration = motion * (windup || (grand ? (scale === 6 ? 395 : 320) : small ? 95 : Math.max(85, 185 * .8 ** factors++)));
      fit(caption, label, .064);
      // A roll between short labels like 1M and 2M can pass through
      // longer figures like 1.99M. Reserve the space before it starts.
      const largest = from > next ? from : next;
      const digits = largest.toString().length;
      const rolling = motion && from !== next && digits > 6
        ? digits > 15 ? 5 + String(digits - 1).length : 7
        : 0;
      const width = Math.max(rolling, total.length, formatPoints(from.toString()).length);
      value.style.fontSize = `${Math.min(final ? .237 : .208, .82 / width)}em`;
      value.style.color = final ? '#ffda82' : LEAF;
      if (!motion) {
        value.textContent = total;
        return;
      }
      const start = performance.now();
      const roll = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const progress = small ? 1 - (1 - t) ** 3 : grand ? t ** 3 : t * t;
        const delta = (next - from) * BigInt(Math.round(progress * 1000)) / 1000n;
        value.textContent = formatPoints((from + delta).toString());
        if (t < 1) frame = requestAnimationFrame(roll);
      };
      roll(start);
      angle += grand ? 110 : small ? 10 : 40;
      wheel.style.rotate = `${angle}deg`;
      if (windup) {
        // Hold the tension until the counter, contact and table all answer together.
        const pull = scale === 6 ? '.90' : '.93';
        el.animate([{ scale: '1' }, { scale: pull, offset: .65 }, { scale: pull, offset: .84 },
          { scale: '1.06' }], { duration, easing: 'linear', fill: 'forwards' });
        return;
      }
      if (grand) {
        // Pull back before the last digit lands. The spokes open after the wind-up.
        const impact = { duration: duration + 300 * motion, easing: 'linear' };
        const land = duration / impact.duration;
        el.animate([{ scale: '1' }, { scale: '.91', offset: land * .62 },
          { scale: '1.12', offset: land }, { scale: '.99', offset: .88 }, { scale: '1' }], impact);
        value.animate([{ scale: '1' }, { scale: '.84', offset: land * .7 },
          { scale: '1.16', offset: land }, { scale: '1' }], impact);
        return;
      }
      const kick = final ? 1.18 : small ? 1.06 : 1.14;
      value.animate([{ scale: '.83' }, { scale: String(kick), offset: small ? .55 : .65 }, { scale: '1' }], { duration: duration * 1.55 });
      burst.animate([{ scale: '.72' }, { scale: String(kick), offset: .36 }, { scale: '1' }], { duration: duration * 2 });
    },
    land() {
      cancelAnimationFrame(frame);
      value.textContent = formatPoints(current.toString());
      if (!motion) return;
      el.animate([{ scale: '1.06' }, { scale: '.99', offset: .42 }, { scale: '1' }],
        { duration: 290 * motion, easing: 'ease-out', fill: 'forwards' });
    },
    remove() {
      cancelAnimationFrame(frame);
      el.remove();
      stage?.remove();
    },
  };
}
