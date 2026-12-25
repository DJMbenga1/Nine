import { victoryCrest } from './art/engraved/radiance';
import { medal, prizeSky, prizeWheel } from './art/prizes';
import { prizeInterval, type Finale } from './finale';
import type { InstrumentId } from './game/types';
import { motionStill } from './settings';

const TO_SLOT = 460;
const TO_PAGE = 750;
const PAGE_STAGGER = 45;

export function rewardsMarkup({ prizes, page, says, short }: Finale, device: InstrumentId, onward: string) {
  const repeat = prizes[0].kind === 'beyond';
  const slips = prizes.map(prize => `<li>
    <div class="prize-home" aria-hidden="true">${medal(prize, device)}</div>
    <p>${prize.label}</p><h2>${prize.title}</h2><span>${prize.detail}</span>
  </li>`).join('');
  return `<div class="screen desk finale"><section class="finale-rewards" aria-labelledby="finale-title">
    ${short ? '' : victoryCrest}
    <h1 id="finale-title" tabindex="-1">${repeat ? 'The Ninth is yours' : 'Yours to keep'}</h1>
    ${prizes.some(p => p.kind === 'room') ? '<p class="room-note">Choose your Workshop in Settings.</p>' : ''}
    <ul class="finale-prizes">${slips}</ul>
    ${page ? `<blockquote>${page}</blockquote>` : ''}
    ${says ? `<blockquote>${says}</blockquote>` : ''}
    ${onward}
  </section></div>`;
}

function stageMarkup(count: number) {
  return `<section class="prize-stage" style="--count:${count}" aria-label="Yours to keep" data-engraved>
    <div class="prize-night" aria-hidden="true">${prizeSky()}
      <i></i><i></i><i></i><i></i>
      <h1>Yours to keep</h1>
    </div>
    <div class="prize-centre" aria-hidden="true">${prizeWheel()}<div class="prize-pin"></div></div>
    <div class="prize-caption" role="status" aria-atomic="true"></div>
    <div class="prize-row" aria-hidden="true">
      ${'<div class="prize-slot"></div>'.repeat(count)}
    </div>
    <button type="button" class="prize-skip" data-act="reveal-all">Reveal all</button>
  </section>`;
}

// Each medal is drawn once. Move it between the wheel, the row and its actual place on
// the sheet. Read the destinations at the time of flight, including on narrow layouts.
function flight(from: DOMRect, to: DOMRect) {
  const x = to.left - from.left + (to.width - from.width) / 2;
  const y = to.top - from.top + (to.height - from.height) / 2;
  return `translate(${x}px,${y}px) scale(${to.width / from.width})`;
}

export type PrizeCue = (cue: 'open' | 'land' | 'collect', index: number, degree: boolean) => void;

/** The list stays inert until all the prizes are visible. Skipping and natural completion
 * both restore that same list, with no timers left to advance the record. */
export function playRewards(root: HTMLElement, { prizes }: Finale, cue: PrizeCue): () => boolean {
  const sheet = root.querySelector<HTMLElement>('.finale')!;
  const title = sheet.querySelector<HTMLElement>('#finale-title')!;
  if (motionStill() || prizes[0].kind === 'beyond' || !Element.prototype.animate) {
    title.focus({ preventScroll: true });
    return () => false;
  }

  const homes = [...sheet.querySelectorAll<HTMLElement>('.prize-home')];
  const medals = homes.map(home => home.querySelector<SVGSVGElement>('.prize-medal')!);
  sheet.inert = true;
  sheet.classList.add('awaiting-prizes');
  root.insertAdjacentHTML('beforeend', stageMarkup(prizes.length));
  const stage = root.querySelector<HTMLElement>('.prize-stage')!;
  const pin = stage.querySelector<HTMLElement>('.prize-pin')!;
  const caption = stage.querySelector<HTMLElement>('.prize-caption')!;
  const slots = [...stage.querySelectorAll<HTMLElement>('.prize-slot')];
  const skip = stage.querySelector<HTMLButtonElement>('.prize-skip')!;
  skip.focus({ preventScroll: true });

  let timer = 0;
  let finished = false;
  function finish() {
    if (finished) return false;
    finished = true;
    window.clearTimeout(timer);
    medals.forEach((token, i) => {
      token.getAnimations().forEach(animation => animation.cancel());
      if (token.parentElement !== homes[i]) homes[i].append(token);
    });
    stage.remove();
    sheet.classList.remove('awaiting-prizes');
    sheet.inert = false;
    title.focus({ preventScroll: true });
    return true;
  }

  function collect() {
    stage.classList.add('collecting');
    sheet.classList.remove('awaiting-prizes');
    cue('collect', 0, false);
    medals.forEach((token, i) => {
      const start = token.getBoundingClientRect();
      const end = homes[i].getBoundingClientRect();
      token.animate([{ transform: 'none' }, { transform: flight(start, end) }], {
        duration: TO_PAGE, delay: PAGE_STAGGER * i, easing: 'ease-in-out', fill: 'forwards',
      });
    });
    timer = window.setTimeout(finish, TO_PAGE + PAGE_STAGGER * (medals.length - 1));
  }

  function show(i: number) {
    const prize = prizes[i];
    const token = medals[i];
    const slot = slots[i];
    const degree = prize.kind === 'degree';
    stage.classList.toggle('turn-crank', prize.kind === 'room' && prize.room === 'automaton');
    stage.classList.toggle('grand', degree);
    stage.classList.add('showing');
    slot.classList.add('receiving');
    pin.append(token);
    caption.innerHTML = `<p>${prize.label}</p><h2>${prize.title}</h2><span>${prize.detail}</span>`;
    cue('open', i, degree);
    timer = window.setTimeout(() => {
      stage.classList.remove('showing');
      const origin = pin.getBoundingClientRect();
      slot.append(token);
      token.animate([{ transform: flight(slot.getBoundingClientRect(), origin) }, { transform: 'none' }],
        { duration: TO_SLOT, easing: 'cubic-bezier(.47,0,.28,1)' });
      timer = window.setTimeout(() => {
        slot.classList.replace('receiving', 'filled');
        cue('land', i, degree);
        if (i + 1 < prizes.length) show(i + 1);
        else timer = window.setTimeout(collect, 380);
      }, TO_SLOT);
    }, prizeInterval(prize) - TO_SLOT);
  }
  timer = window.setTimeout(() => show(0), 320);
  return finish;
}
