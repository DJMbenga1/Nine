import './coldFloor.css';
import { relicMedallion } from './art';
import { acrossTheBoard, coldFloorScene, hatch, lastNight } from './art/coldfloor';
import { openPage } from './bellView';
import { turnPage } from './doubleTap';
import { concessionDue, firstGame, hasLamp, layLast, takeLamp } from './firstGame';
import { RELIC_DEFS, relicPrice } from './game/defs';
import { HIS_RELICS } from './game/relics';
import type { RelicId } from './game/types';
import type { StudyToy } from './audio';

/**
 * The final secret. He concedes, says who he was, and gives up his lamp. With the lamp come his three
 * relics, Lamplight in the Workshop, and the way down to the Cold Floor, where the last stone of the ninth
 * night was never laid.
 */

type Sound = (toy: StudyToy) => void;

const CONCESSION: readonly { art: () => string; label: string; words: readonly string[] }[] = [
  { art: () => acrossTheBoard(false), label: 'The Shopkeeper across the old board, with nothing left to move', words: [
    'He looks at the board for as long as it takes to be sure. Then he lays his last piece on its side.',
    '“That is five,” he says. “I concede. I have never had to say that, so I hope I have said it properly.”',
    '“You have asked me a great many things, and I have sold you something every time. I should like to tell you one for nothing.”'] },
  { art: lastNight, label: 'Two hands reaching for one place on a stone floor, while eight fires are out and one is burning', words: [
    '“I was not one of the priests. I was nine years old, and I trimmed the lamps. They called me Ninth because I was.”',
    '“You have heard that two of them reached for the last stone, and neither would let the other place it. That is so. The part that is not written down is that I could see where it went. Nobody had asked me, and I did not say.”',
    '“I was looking at the stone, you see, and not at the lamp. That is how the fires went out.”'] },
  { art: () => acrossTheBoard(false), label: 'The Shopkeeper across the old board', words: [
    '“So I took the stones that were left, and I opened a shop. I have put them into a great many hands since then. I ask where each one ought to go, and I listen to what I am told.”',
    '“I said that I was selling them. I think that I was only waiting for somebody I could show the floor to.”'] },
  { art: () => acrossTheBoard(true), label: 'A clay lamp, burning, set down in the middle of the board', words: [
    'He reaches behind him and puts the lamp down between you, on the middle of the board, where no piece can go.',
    '“This is the one I carried out. I have lit another at my desk, so nobody will miss it. It has been my work to watch it, and I would like it to be yours.”',
    '“You will need it. There is a floor under the Downstairs Workshop. I have not been down since, and I have never cared to go by myself.”'] },
];

/** `heard` is told as the page is closed, if the lamp changed hands on it. */
export function showConcession(play: Sound, down: () => void, heard: () => void): void {
  if (!concessionDue() && !hasLamp()) return;
  const due = concessionDue();
  play('return');
  let at = 0;
  const page = openPage('school-page school-ending concession', 'He concedes', '<div class="ending-leaf"></div>', (dialog) => {
    const leaf = dialog.querySelector<HTMLElement>('.ending-leaf')!;
    const draw = () => {
      const page = CONCESSION[at];
      const gifts = !page;
      leaf.innerHTML = page
        ? `<div class="ending-art" role="img" aria-label="${page.label}">${page.art()}</div>${page.words.map((text) => `<p>${text}</p>`).join('')}<p class="bell-keys"><button type="button" data-on>${at === CONCESSION.length - 1 ? 'Take the lamp' : 'Go on'}</button></p>`
        : `<h3>The lamp is yours</h3><p>He turns out his pockets as well. “These were in with it. They are from the old game. I never put them on the shelf.”</p>${relicList()}
          <p>His relics can now be found in the Workshop, from your next Attempt.</p>
          <p><b>Lamplight.</b> Once an Attempt, hold the lamp up in the Workshop and choose one of the three. He will stand it beside the other wares, at its price.</p>
          <p><b>The Cold Floor.</b> There is a hatch in the floor of the Downstairs Workshop. You can see the light round it now.</p>
          <p class="bell-keys">${firstGame().laid ? '<button type="button" data-close>Close</button>' : '<button type="button" data-down>Go down with him</button><button type="button" data-close>Not yet</button>'}</p>`;
      leaf.querySelector<HTMLElement>(gifts ? '.bell-keys button' : '[data-on]')!.focus({ preventScroll: true });
      dialog.scrollTop = 0;
    };
    leaf.addEventListener('click', (event) => {
      const key = event.target as Element;
      if (key.closest('[data-down]')) { dialog.close(); return down(); }
      if (!key.closest('[data-on]')) return;
      turnPage();
      at += 1;
      if (at === CONCESSION.length) takeLamp();
      play(at === CONCESSION.length ? 'chime' : 'leaf');
      draw();
    });
    draw();
  });
  // Nothing in a page can be focused before it is shown.
  page.querySelector<HTMLElement>('[data-on]')?.focus({ preventScroll: true });
  page.addEventListener('close', () => { if (due && hasLamp()) heard(); }, { once: true });
}

const relicList = () => `<ul class="his-relics">${HIS_RELICS.map((id) => `<li><span aria-hidden="true">${relicMedallion(id)}</span><div><b>${RELIC_DEFS[id].name}</b> <i>${RELIC_DEFS[id].rarity}</i><p>${RELIC_DEFS[id].effect}</p></div></li>`).join('')}</ul>`;

/** What the study says while he is waiting, and the key to go to him. It stands where the way to The Last School does, until he has been heard. */
export const concessionButton = (): string => (concessionDue() ? '<button type="button" class="tenth-key school-key" data-act="concession">Sit with him</button>' : '');
export const concessionNews = (): string => (concessionDue() ? 'The Shopkeeper is still at the old board. He would like a word.' : '');

/* ───────────── downstairs ───────────── */

export const downstairsHatch = (): string => (hasLamp() ? hatch(firstGame().laid) : '');
export const downstairsLamp = (): string => (!hasLamp() ? '' : firstGame().laid ? '' : '<p class="below-news">Your lamp is on his counter. By its light you can see the edges of a hatch in the floor.</p>');
export const floorKey = (): string => (hasLamp() ? '<button type="button" data-act="cold-floor">The Cold Floor</button>' : '');

/* ───────────── the floor ───────────── */

const AFTER = [
  'I keep thinking that I ought to go round and trim them. They seem to be managing.',
  'It rings, if you put your hand on it. It did not do that when I was small.',
  'I used to sleep just there, by the ninth. It was the warm one.',
  'You may use the board. I think it would like that.',
];
let visits = 0;

export function coldFloorMarkup(): string {
  const { laid } = firstGame();
  const words = laid ? AFTER[visits++ % AFTER.length] : 'It is smaller than I remember. The stones are just as they were. Nobody came back for them.';
  return `<div class="screen below cold-floor" data-laid="${laid}">
    <div class="below-stage">${coldFloorScene(laid, laid)}</div>
    <section class="below-page" aria-labelledby="below-title">
      <h2 id="below-title" tabindex="-1">The Cold Floor</h2>
      <p class="below-line" role="status">${words}</p>
      <div class="cold-words">${laid ? '<p class="below-news">All nine fires are burning, and the sun on the wall is gold. The floor is not cold any more, but nobody has thought of another name for it.</p>'
    : '<p class="below-news">Three squares are cut into the floor, with nine bowls round them for nine fires. The bowls are cold. Eight stones are on the board, and a blue one lies on the block beside your lamp. Between two blue stones there is a place for it.</p>'}</div>
      <nav aria-label="The Cold Floor">
        ${laid ? '<button type="button" data-act="first-game">Play the old game here</button><button type="button" data-act="concession">What he told you</button>' : '<button type="button" data-act="last-stone">Pick up the last stone</button>'}
        <button type="button" data-act="downstairs">Go back up</button>
      </nav>
    </section>
  </div>`;
}

/** The last stone. Laid by you alone, it does not hold. Held out to him, it does. */
export function liftLastStone(screen: HTMLElement, play: Sound, still: () => boolean): void {
  if (!hasLamp() || firstGame().laid) return;
  const stage = screen.querySelector<HTMLElement>('.below-stage')!;
  const nav = screen.querySelector<HTMLElement>('.below-page nav')!;
  const line = screen.querySelector<HTMLElement>('.below-line')!;
  const words = screen.querySelector<HTMLElement>('.cold-words')!;
  turnPage();
  play('lift');
  stage.innerHTML = coldFloorScene(false, false).replace('class="cold-stone"', 'class="cold-stone lifted"');
  line.textContent = 'He does not say anything. He is looking at the place.';
  words.innerHTML = '<p class="below-news">It is a plain blue stone, and very cold. There are two of you, and one place to put it.</p>';
  nav.innerHTML = '<button type="button" data-lay>Lay it in the empty place</button><button type="button" data-give>Hold it out to him</button><button type="button" data-act="downstairs">Go back up</button>';
  nav.querySelector<HTMLElement>('[data-lay]')!.focus({ preventScroll: true });
  nav.querySelector('[data-lay]')!.addEventListener('click', () => {
    turnPage();
    play('set');
    stage.innerHTML = coldFloorScene(true, false);
    line.textContent = 'Yes. That is where it goes.';
    words.innerHTML = '<p class="below-news">Three blue stones stand in a row, and nothing happens. He nods, and goes on looking at it. It is how it would have ended if either of them had won.</p>';
    nav.innerHTML = '<button type="button" data-back>Take it up again</button><button type="button" data-act="downstairs">Go back up</button>';
    const back = nav.querySelector<HTMLElement>('[data-back]')!;
    back.focus({ preventScroll: true });
    back.addEventListener('click', () => liftLastStone(screen, play, still));
  });
  nav.querySelector('[data-give]')!.addEventListener('click', () => {
    layLast();
    play('set');
    stage.innerHTML = coldFloorScene(true, false);
    line.textContent = 'For me?';
    words.innerHTML = '<p class="below-news">It takes him a moment to understand what you are doing. Then he takes the stone, and gets down on his knees, and puts it where he always knew that it went.</p>';
    nav.innerHTML = '';
    screen.querySelector<HTMLElement>('#below-title')?.focus({ preventScroll: true });
    const lit = () => {
      if (!stage.isConnected) return;
      turnPage();
      play('mill');
      stage.innerHTML = coldFloorScene(true, true);
      stage.parentElement!.dataset.laid = 'true';
      line.textContent = 'There. I am sorry it took so long.';
      words.innerHTML = '<p class="below-news">The whole floor rings. One after another round the wall the nine fires come up, and the sun above them turns from black to gold.</p><p>He stays where he is, with his hands held out to the nearest of them, until they are warm.</p>';
      nav.innerHTML = '<button type="button" data-act="first-game">Play the old game here</button><button type="button" data-act="downstairs">Go back up</button>';
      nav.querySelector<HTMLElement>('button')!.focus({ preventScroll: true });
    };
    if (still()) lit(); else setTimeout(lit, 1700);
  });
}

/* ───────────── Lamplight ───────────── */

/** Choose which of his relics the lamp finds. */
export function showLamplight(play: Sound, found: readonly RelicId[], degree: number | undefined, take: (id: RelicId) => void): void {
  if (!found.length) return;
  play('paper');
  openPage('school-page lamplight-page', 'Lamplight', `<p>Once an Attempt, hold the lamp up to his shelves and choose one of his own relics. It will stand beside the other wares until you leave, at its price.</p>
    <ul class="his-relics">${found.map((id) => `<li><span aria-hidden="true">${relicMedallion(id)}</span><div><b>${RELIC_DEFS[id].name}</b> <i>${RELIC_DEFS[id].rarity}, $${relicPrice(id, degree)}</i><p>${RELIC_DEFS[id].effect}</p><button type="button" data-found="${id}">Bring out ${RELIC_DEFS[id].name}</button></div></li>`).join('')}</ul>`, (dialog) => {
    dialog.addEventListener('click', (event) => {
      const id = (event.target as Element).closest<HTMLElement>('[data-found]')?.dataset.found as RelicId | undefined;
      if (!id) return;
      dialog.close();
      take(id);
    });
  });
}
