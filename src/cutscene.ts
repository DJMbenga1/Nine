import { degreePlate } from './art/degreePlates';
import { roman } from './art/notebook';
import { degreeName } from './degreeView';
import { DEGREES } from './game/degrees';
import { motionStill } from './settings';
import { preludeVolume } from './prelude';

// Both editions share the engraved films. The winning film has a blank die so the
// completed Degree can be printed independently of the next Degree or best mark.
function mark(level: number) {
  const numeral = level ? roman(level) : '';
  const size = numeral.length >= 5 ? 52 : numeral.length === 4 ? 64 : numeral.length === 3 ? 77 : 96;
  const angle = (level - 1) * 40;
  return `<svg class="film-mark" data-engraved viewBox="0 0 1280 720" aria-hidden="true" text-anchor="middle">
    <defs>
      <linearGradient id="mark-gold" x2="0" y2="1">
        <stop stop-color="#ffffcf"/><stop offset=".5" stop-color="#ffe18e"/><stop offset="1" stop-color="#eb9642"/>
      </linearGradient>
      <radialGradient id="mark-fire"><stop stop-color="#ff992a" stop-opacity=".85"/><stop offset="1" stop-color="#ff6000" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="film-wheel" transform="translate(640 300)">
      <g class="film-imprint" fill="url(#mark-gold)">
        ${level ? `<text y="${size * .32}" font-size="${size}">${numeral}</text>`
          : '<path d="M0 -57Q4 -6 44 0Q4 6 0 57Q-4 6 -44 0Q-4 -6 0 -57" fill="#fff3cb"/><path d="M0 -23L8 -4L18 0L8 4L0 23L-8 4L-18 0L-8 -4Z" fill="#d16e25"/>'}
      </g>
      ${level ? `<g transform="rotate(${angle})">
        <path class="film-ray" d="M0 -96V-182" stroke="#f5bd65" stroke-width="3" stroke-dasharray="86"/>
        <g class="film-sigil">
          <circle cy="-213" r="88" fill="url(#mark-fire)"/>
          <path d="M0 -123L75 -228M0 -123L-75 -228M0 -281L3 -272L10 -269L3 -266L0 -257L-3 -266L-10 -269L-3 -272Z" fill="#ffdfa0" fill-rule="evenodd" stroke="#ffbd48" stroke-width="1.6"/>
          <circle cy="-213" r="39" fill="#692509" stroke="#ffa835" stroke-width="3"/>
          <circle cy="-213" r="34" fill="#48150f" stroke="#ffd899" stroke-width="2"/>
          <g transform="translate(0 -213) rotate(${-angle})">
            <svg x="-53" y="-28.6" width="106" height="57.2">${degreePlate(level)}</svg>
          </g>
        </g>
      </g>` : ''}
    </g>
    <g class="film-caption">
      <path d="M330 607H456M824 607H950M462 607l6 -6 6 6 -6 6ZM806 607l6 -6 6 6 -6 6Z" stroke="#c69856" fill="#fbb458"/>
      <text y="623" x="640" font-size="${numeral.length > 4 ? 48 : 54}" fill="#ffdd98">${degreeName(level)}</text>
      <text class="film-name" y="674" x="640" font-size="37" fill="#e8c8a4">${level ? DEGREES[level][0] : 'The Ninth is complete'}</text>
    </g>
  </svg>`;
}

export function cutsceneMarkup(won: boolean, level: number) {
  const title = won ? `The Ninth is complete · ${degreeName(level)}` : 'The Shopkeeper shakes his head and blows out the torch.';
  return `<section class="cutscene" aria-label="${title}">
    <div class="film-frame">
      <video playsinline disablepictureinpicture aria-hidden="true"></video>
      ${won ? mark(level) : ''}
    </div>
    <button type="button" class="film-skip" data-act="advance-finale">Skip</button>
  </section>`;
}

// Track the camera by media time. Buffering, a hidden tab or a slow decode must
// never light the wheel before the Shopkeeper lifts his hand.
function imprint(frame: HTMLElement) {
  const wheel = frame.querySelector<SVGGElement>('.film-wheel')!;
  const die = frame.querySelector<SVGGElement>('.film-imprint')!;
  const ray = frame.querySelector<SVGPathElement>('.film-ray');
  const sigil = frame.querySelector<SVGGElement>('.film-sigil');
  const caption = frame.querySelector<SVGGElement>('.film-caption')!;
  wheel.style.opacity = caption.style.opacity = '0';
  return (time: number) => {
    const ease = (start: number, end: number) => {
      const u = Math.min(1, Math.max(0, (time - start) / (end - start)));
      return u * u * (3 - 2 * u);
    };
    // The portrait crop follows him across the hall, then centres the wheel at the cut.
    const pan = time < 3.78 ? 10 : time < 7.48 ? 14 - 28 * ease(3.78, 7.48) : 0;
    frame.style.setProperty('--pan', `${pan}%`);
    if (time < 8.92) {
      wheel.style.opacity = caption.style.opacity = '0';
      return;
    }
    const fade = 1 - ease(12.26, 13);
    wheel.setAttribute('transform', `translate(640 300) scale(${1.176 - .176 * ease(7.48, 12.25)})`);
    wheel.style.opacity = String(fade);
    die.style.opacity = String(ease(8.92, 9.13));
    if (ray) ray.style.strokeDashoffset = String(86 * (1 - ease(9, 9.4)));
    if (sigil) sigil.style.opacity = String(ease(9.21, 9.57));
    caption.style.opacity = String(ease(9.64, 10.48) * fade);
  };
}

export function playCutscene(root: HTMLElement, won: boolean, effects: number, muted: boolean, done: () => void) {
  const film = root.querySelector('video')!;
  const skip = root.querySelector<HTMLButtonElement>('.film-skip')!;
  const draw = won ? imprint(root.querySelector<HTMLElement>('.film-frame')!) : undefined;
  let frame = 0;
  let timeout = 0;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    window.clearTimeout(timeout);
    film.onended = film.onerror = film.ontimeupdate = null;
    film.pause();
    film.removeAttribute('src');
    film.load();
  };
  const finish = () => {
    if (stopped) return;
    stop();
    done();
  };
  const still = () => {
    if (stopped) return;
    stop();
    film.poster = won ? 'films/wheel.webp' : 'films/lights-out.webp';
    draw?.(12.25);
    skip.textContent = 'Continue';
  };

  skip.focus({ preventScroll: true });
  if (motionStill()) still();
  else {
    const name = won ? 'mark' : 'lights-out';
    const format = film.canPlayType('video/mp4; codecs="avc1.640020, mp4a.40.2"') ? 'mp4' : 'webm';
    film.volume = preludeVolume(effects, muted);
    film.muted = film.volume === 0;
    film.onended = finish;
    film.onerror = still;
    // A stalled or missing film should never strand the player.
    const guard = () => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(still, 8000);
    };
    guard();
    film.ontimeupdate = guard;
    if (draw) {
      const tick = () => {
        draw(film.currentTime);
        frame = requestAnimationFrame(tick);
      };
      tick();
    }
    film.src = `films/${name}.${format}`;
    film.play().catch(error => {
      if (stopped) return;
      if (error.name !== 'NotAllowedError' || film.muted) return still();
      film.muted = true;
      film.play().catch(still);
    });
  }
  return stop;
}
