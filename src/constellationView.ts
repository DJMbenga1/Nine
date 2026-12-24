import { astrolabeArt, celestialWall, chartArt, discArt, windowArt, windowSky } from './art/skywork';
import { dyed } from './art/copywork';
import type { StudyToy } from './audio';
import { openPage } from './bellView';
import {
  CIRCLES, POINTED, SKY_STONES, SKY_WAY, STARS, allLit, drawChart, hangStars, layChart, newStars, seeStars, skyFinds, touchStone,
  type SkyLine, type Turned,
} from './constellation';
import { NINTH_STEP } from './fourthBell';
import { FORMATION_DEFS } from './game/defs';
import { motionStill } from './settings';
import './constellation.css';

/**
 * The pages of The Missing Constellation: the window close to, the Astrolabe's outermost ring, the brass
 * disc at the back of the cabinet, and the chart. What turns the sky in the study turns it here as well.
 */

type Play = (kind: StudyToy, step?: number) => void;

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const listed = (words: readonly string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

/** What the window has to say for itself. */
export function skyWords(): string {
  const { stars, solved, charted } = skyFinds();
  if (charted) return 'Nine stars, on three lines. The line to the south is empty.';
  if (solved) return 'Three lines are full, and the line to the south is empty. The circles have stopped.';
  if (allLit()) return 'All nine are lit. They stand on three circles, but not in line. The compass has settled on south, and will not leave it.';
  return stars.length ? `${NUMBERS[stars.length]} ${stars.length === 1 ? 'star is' : 'stars are'} brighter than the rest.` : 'The usual stars.';
}

/** For the study's own line, when there is something new to see from it. */
export function skyNews(): string {
  const n = newStars();
  if (n <= 0) return '';
  if (allLit()) return 'Nine bright stars in the window now, and the compass has turned to the south.';
  return n === 1 ? 'There is a star in the window that was not there before.' : `There are ${NUMBERS[n].toLowerCase()} stars in the window that were not there before.`;
}

export function turnedWords({ ring, filled, empty, solved }: Turned): string {
  const turned = `The ${CIRCLES[ring]} circle turns ${SKY_WAY[ring] > 0 ? 'clockwise' : 'counterclockwise'}.`;
  if (solved) return `${turned} Three stars to the west, three to the north, three to the east. To the south, nothing. A low bell rings under the floor.`;
  if (empty) return `${turned} Three lines are full. The empty one is to the ${empty}. The compass still points south.`;
  return filled.length ? `${turned} Three stars stand in line to the ${listed(filled)}.` : turned;
}

/** Everything in the study that shows the sky, drawn afresh. */
function refreshStudy(): void {
  const scene = document.querySelector('.study-scene');
  if (!scene) return;
  const over = scene.querySelector('.sky-over');
  if (over) over.outerHTML = windowSky();
  const wall = scene.querySelector('.sky-wall');
  if (wall) wall.outerHTML = celestialWall();
}

function turnRing(ring: number): void {
  for (const el of document.querySelectorAll<SVGGElement>(`.sky-over .sky-ring[data-ring="${ring}"], .sky-window .sky-ring[data-ring="${ring}"]`)) {
    // On from where it is, never back the long way round.
    const now = Number(/rotate\((-?\d+)deg\)/.exec(el.style.transform)?.[1] ?? 0);
    el.style.transform = `rotate(${now + SKY_WAY[ring] * 45}deg)`;
  }
}

const LINE_STEP: Record<SkyLine, number> = { west: 0, north: 1, east: 2, south: 3 };

/** Touch a stone, in the study or at the window. Returns what to say, or null when the sky does not answer. */
export function turnSky(color: string, play: Play): string | null {
  const turned = touchStone(color);
  if (!turned) return null;
  play('armillary');
  turnRing(turned.ring);
  const wait = motionStill() ? 0 : 480;
  turned.filled.forEach((line, i) => window.setTimeout(() => play('chime', LINE_STEP[line]), wait + i * 260));
  if (turned.empty) window.setTimeout(() => play('below', NINTH_STEP - 12), wait + 900);
  if (turned.solved) window.setTimeout(refreshStudy, wait + 80);
  return turnedWords(turned);
}

/* ───────────── the window ───────────── */

const compass = () => {
  const south = allLit();
  return `<svg class="sky-compass" data-engraved="true" viewBox="-30 -30 60 60" role="img" aria-label="A compass. Its needle points ${south ? 'south' : 'north'}."><circle r="26" fill="#e9dcb8" stroke="#33261a" stroke-width="2.4"/>
    ${(['N', 'E', 'S', 'W'] as const).map((side, i) => `<text x="${[0, 18.5, 0, -18.5][i]}" y="${[-15, 3.2, 21.5, 3.2][i]}" text-anchor="middle" font-size="9" font-family="'IM Fell English', serif" fill="#33261a">${side}</text>`).join('')}
    <g transform="rotate(${south ? 180 : 0})"><path d="M-3 0L0 -12L3 0Z" fill="#96281d" stroke="#33261a" stroke-width=".6"/><path d="M-3 0L0 12L3 0Z" fill="#33261a"/></g></svg>`;
};

export function showSky(play: Play): void {
  play('creak');
  seeStars();
  openPage('sky-page', 'The window', '<div class="sky-body"></div>', (dialog) => {
    const body = dialog.querySelector<HTMLElement>('.sky-body')!;
    const draw = (words = skyWords(), focus = '') => {
      const { solved, charted, opened, celestial } = skyFinds();
      body.innerHTML = `<div class="sky-face">${windowArt(`The night sky. ${skyWords()}`)}${compass()}</div>
        <p class="sky-said" role="status">${words}</p>
        ${allLit() && !solved ? `<p class="sky-aside">A few stones have been left on the sill.</p><div class="bell-keys">${SKY_STONES.map((color) => `<button type="button" data-stone="${color}" aria-label="Touch the ${color} stone"><svg data-engraved="true" viewBox="-7 -7 14 14" aria-hidden="true">${dyed(color, 0, 0, 5.4)}</svg><span>${color[0].toUpperCase()}${color.slice(1)}</span></button>`).join('')}</div>` : ''}
        ${solved ? `<div class="bell-keys"><button type="button" data-chart>${charted ? 'Look at the star chart' : 'Draw it on paper'}</button>
          ${opened ? `<button type="button" data-hang aria-pressed="${celestial}">${celestial ? 'Put the stars back outside' : 'Let the stars in'}</button>` : ''}</div>` : ''}`;
      if (focus) body.querySelector<HTMLElement>(focus)?.focus();
    };
    draw();
    body.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (!key) return;
      if (key.dataset.stone) {
        const words = turnSky(key.dataset.stone, play);
        if (!words) return;
        body.querySelector('.sky-said')!.textContent = words;
        if (skyFinds().solved) {
          for (const stone of body.querySelectorAll<HTMLButtonElement>('[data-stone]')) stone.disabled = true;
          window.setTimeout(() => draw(words, '[data-chart]'), motionStill() ? 0 : 900);
        }
      } else if (key.dataset.chart !== undefined) {
        drawChart();
        dialog.close();
        showChart(play);
      } else if (key.dataset.hang !== undefined) {
        const on = !skyFinds().celestial;
        hangStars(on);
        play(on ? 'hum' : 'breath');
        refreshStudy();
        draw(on ? 'The stars come in through the glass and settle on the wall. They seem to have been there before.' : 'They go back out the way they came.', '[data-hang]');
      }
    });
  });
}

/** The sky as it stands in the study, so the title page can put it over the window. */
export { celestialWall, windowSky };

/* ───────────── the Astrolabe's outermost ring ───────────── */

export function showAstrolabe(play: Play): void {
  play('tick');
  const { stars } = skyFinds();
  const row = (ring: number) => STARS.filter((star) => star.ring === ring).map((star) => `<li>${stars.includes(star.id) ? `<b>${FORMATION_DEFS[star.id].name}</b>` : 'Dark'}<i>${POINTED[star.rays]}</i></li>`).join('');
  openPage('sky-page', 'The outermost ring', `<p>Nine places for stars are engraved on it. ${stars.length === 9 ? 'All nine are lit.' : stars.length ? `${NUMBERS[stars.length]} ${stars.length === 1 ? 'is' : 'are'} lit.` : 'None of them are lit.'}</p>
    <div class="sky-face">${astrolabeArt(`Nine places on three circles. ${stars.length} are lit.`)}</div>
    <dl class="sky-list">${CIRCLES.map((name, ring) => `<div><dt>${name[0].toUpperCase()}${name.slice(1)} circle</dt><dd><ul>${row(ring)}</ul></dd></div>`).join('')}</dl>
    ${stars.length === 9 ? '' : '<p class="sky-aside">“They are quite real,” he says. “You can see them from your window. Not all of them at once, I grant you.”</p>'}`);
}

/* ───────────── the chart and the disc ───────────── */

export function showChart(play: Play): void {
  play('paper');
  const { opened } = skyFinds();
  openPage('sky-page', 'The star chart', `<div class="sky-face">${chartArt()}</div>
    <p>Three stars to a side. The fourth side is empty, and it is the side nearest you.</p>
    ${opened ? '' : '<p class="sky-aside">“I had a disc cut like that,” says the Shopkeeper. “The largest one, off the Orrery. I hung it at the back of the cabinet, behind the boards, so as not to look at it.”</p>'}`);
}

/** `then` runs once the panel is open and the page is put away. */
export function showDisc(play: Play, then: () => void): void {
  play('grind');
  const { charted } = skyFinds();
  openPage('sky-page', 'A brass disc', '<div class="sky-body"></div>', (dialog) => {
    const body = dialog.querySelector<HTMLElement>('.sky-body')!;
    // The chart was rolled up, and does not come out the right way round.
    let quarters = 1;
    let done = false;
    const draw = (words: string, focus = '') => {
      body.innerHTML = `<div class="sky-face${done ? ' sliding' : ''}">${discArt(charted ? quarters : null)}</div><p class="sky-said" role="status">${words}</p>
        ${done ? '<div class="bell-keys"><button type="button" data-done>Take out the board</button></div>'
          : charted ? '<div class="bell-keys"><button type="button" data-turn>Turn the chart</button><button type="button" data-press>Press it onto the pins</button></div>' : ''}`;
      if (focus) body.querySelector<HTMLElement>(focus)?.focus();
    };
    draw(charted ? 'You lay the chart over the disc. The circles are the same size.'
      : 'It is bolted to the back wall, behind the six boards. Three circles are cut into it, and four lines cross them. There are nine small pins. The bottom line has none, and the brass is worn there, as if by somebody’s sleeve.');
    body.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (key?.dataset.turn !== undefined) {
        quarters = (quarters + 1) % 4;
        play('paper');
        draw('You turn the chart a quarter.', '[data-turn]');
      } else if (key?.dataset.press !== undefined) {
        done = layChart(quarters);
        play(done ? 'stair' : 'refuse');
        draw(done ? 'Every star finds its pin. The panel behind the boards slides to the left. There is a seventh board in the wall.'
          : 'Three of the pins come up under bare paper, and the chart lifts off again.', done ? '[data-done]' : '[data-press]');
      } else if (key?.dataset.done !== undefined) dialog.close();
    });
    dialog.addEventListener('close', () => { if (done) then(); }, { once: true });
  });
}

/** The window as a small key, for narrow screens where the picture of it is past the edge. */
export const skyButton = (): string => (allLit() ? '<button type="button" class="quill-key sky-key" data-act="sky">Window</button>' : '');
