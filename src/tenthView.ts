import type { StudyToy } from './audio';
import { ENGRAVED } from './edition';
import { hookBell, looseFeather, paleMoth, portraitBack, smallBottle, still, stoppedStar } from './art/tenthwork';
import { studyBells } from './art/bellwork';
import { omenPlate } from './art/plates';
import { STUDY_STONES, studyScene, type StudyStone } from './art/study';
import { keepFocus, openPage } from './bellView';
import { OMEN_DEFS } from './game/omens';
import type { SecretOmen } from './game/ash';
import {
  BACK_OF, DIFFERENCES, PICTURE_LINE, THINGS, ashSight, distill, disturbMoth, invite, layPlates, perch, seeMark, setSight, takeThing, tenthFinds, tenthStage,
  type Difference, type FrontPlate, type Perch, type Thing,
} from './tenthInk';
import './tenth.css';

/**
 * The pages of The Tenth Ink: the drawings by the candle, the three plates laid together, the picture of the
 * study, the still, and what ash sight shows. `room` is the study itself, when it is on the screen.
 */

type Play = (kind: StudyToy, step?: number) => void;

/** What the study lends to these pages while it is on the screen (study-toys.ts). */
export const room: { settle?: () => void; reach?: (thing: Reach) => void } = {};

/* ───────────── the study, as the picture has it ───────────── */

const at = (svg: SVGSVGElement, selector: string) => {
  const el = svg.querySelector<SVGGraphicsElement>(selector);
  const mine = el?.getScreenCTM?.();
  const stage = svg.getScreenCTM?.();
  if (!el || !mine || !stage) return null;
  const box = el.getBBox();
  const m = stage.inverse().multiply(mine);
  const a = new DOMPoint(box.x, box.y).matrixTransform(m);
  const b = new DOMPoint(box.x + box.width, box.y + box.height).matrixTransform(m);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
};

/** Where the small things stand on each edition's stage. */
const SPOT = ENGRAVED ? { bottle: [622, 618], feather: [388, 236] } as const : { bottle: [548, 626], feather: [176, 148] } as const;

/** Put these differences into a drawing of the study. Whatever was put there before is taken out first. */
export function pose(svg: SVGSVGElement, ids: readonly Difference[]): void {
  svg.querySelectorAll('.tenth-ghost').forEach((el) => el.remove());
  const rings = svg.querySelector<SVGGElement>('.armillary-rings');
  if (rings) rings.style.scale = ids.includes('rings') ? '.07 1' : '';
  svg.parentElement?.classList.toggle('candle-out', ids.includes('candle'));
  if (ids.includes('portrait')) {
    const portrait = svg.querySelector<SVGGElement>('[data-toy="portrait"]');
    // The oval itself, less the ribbon or the cord it hangs by.
    const box = portrait?.getBBox?.();
    if (portrait && box) {
      const top = box.height * (ENGRAVED ? 0.22 : 0.18);
      portrait.insertAdjacentHTML('beforeend', portraitBack(box.x + (ENGRAVED ? box.width * 0.07 : 0), box.y + top, box.width * (ENGRAVED ? 0.86 : 1), box.height - top));
    }
  }
  if (ids.includes('bell')) {
    const hook = at(svg, '[data-toy="hook"]');
    if (hook) svg.querySelector('[data-toy="hook"]')?.insertAdjacentHTML('beforeend', hookBell(hook.x + hook.w / 2, hook.y + 28));
  }
  if (ids.includes('star')) {
    const sky = at(svg, '[data-toy="window"]');
    if (sky) svg.querySelector('[data-toy="window"]')?.insertAdjacentHTML('beforeend', stoppedStar(sky.x + sky.w * 0.34, sky.y + sky.h * 0.42));
  }
}

/** The stones as the picture has them: three blue ones down the right side, and the rest where they were. */
export function pictureStones(): StudyStone[] {
  const line = PICTURE_LINE as readonly number[];
  const others = STUDY_STONES.filter(([point, color]) => color !== 'blue' && !line.includes(point));
  return [...others, ...line.map((point) => [point, 'blue'] as const)];
}

/** Which of them show in the study itself: those already put right, or with ash sight the ones that never went away. */
export function shownInStudy(): Difference[] {
  if (tenthStage() === 'picture') return tenthFinds().right.filter((id) => !['glass', 'book', 'stones'].includes(id));
  return ashSight() ? ['portrait', 'bell', 'star', 'rings'] : [];
}

/** The moth, the bottle and the feather, wherever they have got to. */
export function dressStudy(svg: SVGSVGElement): void {
  svg.querySelectorAll('.tenth-moth, .tenth-bottle, .tenth-feather').forEach((el) => el.remove());
  const stage = tenthStage();
  const { right, things } = tenthFinds();
  const home = svg.querySelector<SVGGElement>('[data-toy="moth"]');
  if (home) home.style.visibility = stage === 'moth' ? 'hidden' : '';
  svg.parentElement?.classList.toggle('candle-pale', stage === 'moth');
  pose(svg, shownInStudy());
  if (stage === 'moth') {
    const where = perch();
    const box = at(svg, where === 'codex' ? '[data-act="codex"]' : `[data-toy="${where}"]`);
    if (box) {
      const [u, v] = { codex: [0.78, 0.16], window: [0.14, 0.9], portrait: [0.5, 1.12] }[where];
      svg.insertAdjacentHTML('beforeend', paleMoth(box.x + box.w * u, box.y + box.h * v));
    }
  }
  if ((stage === 'picture' && right.length === DIFFERENCES.length - 1) || stage === 'bottle' || stage === 'ink') svg.insertAdjacentHTML('beforeend', smallBottle(SPOT.bottle[0], SPOT.bottle[1], stage === 'ink'));
  if (stage === 'bottle' && !things.includes('feather')) svg.insertAdjacentHTML('beforeend', looseFeather(SPOT.feather[0], SPOT.feather[1]));
}

/* ───────────── what can be reached for ───────────── */

export type Reach = 'candle' | 'window' | 'armillary' | 'hourglass' | 'book' | 'portrait' | 'hook' | 'jar' | 'bottle' | 'feather';
const REACH: Record<Reach, string> = {
  candle: 'the candle', window: 'the window', armillary: 'the armillary', hourglass: 'the hourglass', book: 'the leaning book', portrait: 'the portrait',
  hook: 'the empty hook', jar: 'the jar of stones', bottle: 'the small bottle', feather: 'the feather',
};
function reachable(): Reach[] {
  const { right, things } = tenthFinds();
  const stage = tenthStage();
  return (Object.keys(REACH) as Reach[]).filter((id) => (id === 'feather' ? stage === 'bottle' && !things.includes('feather')
    : id !== 'bottle' || stage === 'bottle' || stage === 'ink' || right.length === DIFFERENCES.length - 1));
}

/** For the keyboard, and for a screen too narrow to show the whole room. */
export const reachMarkup = (): string => `<span class="tenth-reach"><label>In the study <select data-reach-for>${reachable().map((id) => `<option value="${id}">${REACH[id]}</option>`).join('')}</select></label> <button type="button" data-reach>Touch it</button></span>`;

const PERCH_WORDS: Record<Perch, string> = { codex: 'on the Codex', window: 'by the window', portrait: 'under the portrait' };

export function tenthNews(): string {
  const stage = tenthStage();
  const { marks } = tenthFinds();
  if (stage === 'moth' && !marks.length) return 'The candle has burned pale since you came back. The moth has left it.';
  if (stage === 'picture' && !tenthFinds().right.length) return 'The picture of the study is pinned beside the board.';
  return '';
}

/** The same things as keys, out of sight until the keyboard reaches them. */
export function tenthHands(): string {
  const stage = tenthStage();
  if (stage === 'moth') return `<span>A pale moth is ${PERCH_WORDS[perch()]}.</span><button type="button" data-act="tenth-moth">Hold the candle to it</button><button type="button" data-tenth-moth>Disturb the moth</button>`;
  return stage === 'picture' || stage === 'bottle' ? reachMarkup() : '';
}

/** One key on the picture itself. */
export function tenthButton(): string {
  const { right } = tenthFinds();
  const key = (act: string, words: string, more = '') => `<button type="button" class="tenth-key${more}" data-act="${act}">${words}</button>`;
  switch (tenthStage()) {
    case 'moth': return key('tenth-moth', `Moth: ${PERCH_WORDS[perch()]}`, ' narrow');
    case 'picture': return key('tenth-picture', `The picture, ${right.length} of 9`);
    case 'bottle': return key('tenth-picture', 'The bottle');
    case 'ink': return `<button type="button" class="tenth-key" data-act="tenth-sight" aria-pressed="${ashSight()}">Ash sight</button>`;
    default: return '';
  }
}

/* ───────────── the moth and the candle ───────────── */

const MARK: Record<Perch, { plate: FrontPlate; hint: string }> = {
  codex: { plate: 'great-forgetting', hint: 'It is behind the ladder.' },
  window: { plate: 'black-sun', hint: 'It lights whatever is across from it. Turn it until it finds the ladder.' },
  portrait: { plate: 'unwritten', hint: 'Lay this one last. It only looks blank.' },
};

export function moveMoth(play: Play): string {
  play('rustle');
  const where = disturbMoth();
  room.settle?.();
  return `The moth settles ${PERCH_WORDS[where]}, on a blank piece of paper.`;
}

/** Hold the candle to the paper the moth is on. */
export function showMark(play: Play): void {
  if (tenthStage() !== 'moth') return;
  const where = perch();
  const { plate, hint } = MARK[where];
  const seen = new Set<number>();
  let found = tenthFinds().marks.includes(where);
  play('breath');
  const dialog = openPage('tenth-page mark-page', 'By the candle', `<p>The paper under the moth is blank. The flame leans toward it. Move the candle over it, by hand or with the arrow keys.</p>
    <div class="mark-leaf" tabindex="0" role="group" aria-label="A blank piece of paper, with the candle behind it">${omenPlate(plate) ?? ''}<i class="mark-flame" aria-hidden="true"></i></div>
    <p class="mark-said" role="status"></p>`, (page) => {
    const leaf = page.querySelector<HTMLElement>('.mark-leaf')!;
    const said = page.querySelector<HTMLElement>('.mark-said')!;
    let x = 50;
    let y = 96;
    const say = () => {
      said.innerHTML = found ? `It is a plate from the Codex, <b>${OMEN_DEFS[plate].name}</b>, drawn in something that is nearly not there. In the corner it says: <em>${hint}</em> You take it down to the examination table.`
        : seen.size ? `There is a drawing here. You have seen ${['', 'one corner', 'two corners', 'three corners'][seen.size]} of it.` : '';
    };
    const show = () => {
      leaf.style.setProperty('--x', `${x}%`);
      leaf.style.setProperty('--y', `${y}%`);
      leaf.classList.toggle('found', found);
      for (const [i, [cx, cy]] of [[27, 28], [73, 28], [27, 68], [73, 68]].entries()) if (Math.hypot(x - cx, (y - cy) * 1.3) < 24 && !seen.has(i)) {
        seen.add(i);
        if (!found && seen.size === 4) {
          found = true;
          seeMark(where);
          play('chime');
          leaf.classList.add('found');
        }
        say();
      }
    };
    const move = (event: PointerEvent) => {
      const box = leaf.getBoundingClientRect();
      x = Math.max(0, Math.min(100, ((event.clientX - box.left) / box.width) * 100));
      y = Math.max(0, Math.min(100, ((event.clientY - box.top) / box.height) * 100));
      show();
    };
    leaf.addEventListener('pointerdown', (event) => { leaf.setPointerCapture(event.pointerId); move(event); });
    leaf.addEventListener('pointermove', move);
    leaf.addEventListener('keydown', (event) => {
      const step = ({ ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] } as Record<string, number[]>)[event.key];
      if (!step) return;
      event.preventDefault();
      x = Math.max(0, Math.min(100, x + step[0]));
      y = Math.max(0, Math.min(100, y + step[1]));
      show();
    });
    show();
    say();
  });
  dialog.querySelector<HTMLElement>('.mark-leaf')!.focus();
  dialog.addEventListener('close', () => {
    // It goes on to paper that has not been looked at yet.
    const { marks } = tenthFinds();
    if (marks.includes(where) && marks.length < 3) while (tenthFinds().marks.includes(disturbMoth())) { /* The next one. */ }
    const bar = !!document.activeElement?.closest('.study-hands');
    room.settle?.();
    if (bar) (document.querySelector<HTMLElement>('.study-hands [data-act="tenth-moth"]') ?? document.querySelector<HTMLElement>('.study-hands button'))?.focus({ preventScroll: true });
  }, { once: true });
}

/* ───────────── the three plates ───────────── */

/** What the light falls on at each eighth of a turn. */
const LIGHT = [
  'the open book, and the candle beside it', 'the shelves on the left', 'the gallery on the left', 'the ceiling', 'the lamp chain, and the dark at the end of the hall',
  'the gallery on the right', 'the shelves on the right', 'the tall case with the ladder against it',
];

export const platesReady = (): boolean => tenthStage() === 'plates';

export function showPlates(play: Play): void {
  play('paper');
  let turn = 0;
  openPage('tenth-page plates-page', 'Three plates, one over another', `<p>By the lamp under the table they are as thin as breath. The Great Forgetting is at the bottom, and The Black Sun is over it. The third is still in your hand.</p>
    <div class="plate-pile">${omenPlate('great-forgetting') ?? ''}<div class="plate-night"></div><i class="plate-sun" aria-hidden="true"></i><div class="plate-blank" hidden></div></div>
    <p class="plate-said" role="status"></p>
    <div class="bell-keys"><button type="button" data-turn="-1">Turn the sun left</button><button type="button" data-turn="1">Turn the sun right</button><button type="button" data-lay>Lay The Unwritten over them</button></div>`, (page) => {
    const pile = page.querySelector<HTMLElement>('.plate-pile')!;
    const said = page.querySelector<HTMLElement>('.plate-said')!;
    const show = (words = '') => {
      const a = ((65 + (turn - 7) * 45) * Math.PI) / 180;
      pile.style.setProperty('--lx', `${(100 + Math.cos(a) * 52) / 2}%`);
      pile.style.setProperty('--ly', `${((120 + Math.sin(a) * 52) / 262) * 100}%`);
      pile.style.setProperty('--sx', `${(100 - Math.cos(a) * 52) / 2}%`);
      pile.style.setProperty('--sy', `${((120 - Math.sin(a) * 52) / 262) * 100}%`);
      said.textContent = words || `Its light falls on ${LIGHT[turn]}.`;
    };
    show();
    page.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (key?.dataset.turn) {
        turn = (turn + Number(key.dataset.turn) + 8) % 8;
        pile.querySelector<HTMLElement>('.plate-blank')!.hidden = true;
        play('tick');
        show();
      } else if (key?.dataset.lay !== undefined) {
        play('paper');
        if (!layPlates(turn)) {
          pile.querySelector<HTMLElement>('.plate-blank')!.hidden = false;
          show('It stays blank. You lift it off again when you are ready.');
          return;
        }
        play('chime');
        page.close();
        showPicture(play, true);
      }
    });
  });
}

/* ───────────── the picture ───────────── */

const RIGHT_WORDS: Record<Difference, string> = {
  glass: 'the hourglass', book: 'the leaning book', stones: 'three blue stones', candle: 'the candle', portrait: 'the portrait', bell: 'the fourth hook', star: 'the window', rings: 'the armillary', bottle: 'behind the inkwell',
};
/** What it shows, in words, for anyone who cannot see it. */
const PICTURE_WORDS = 'The study, drawn in gray. The sand is at the top of the hourglass. Every book stands straight. Three blue stones are in a line down the right side of the old board. The candle is out. The portrait faces the wall. A fourth bell hangs with the others. A falling star has stopped in the window. The rings of the armillary are closed to a line.';

export function pictureWords(): string {
  const { right } = tenthFinds();
  const left = DIFFERENCES.length - 1 - right.length;
  if (right.length === DIFFERENCES.length) return 'There is nothing between the picture and the room now. The bottle is in your hand. It is empty, and there is a ten on the label.';
  if (!left) return 'Eight are right. There is a ninth now that was not in the picture before: something small, behind the inkwell.';
  return `It is the study, but not as you left it. ${left === 8 ? 'Eight things are different' : left === 1 ? 'One thing is still different' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][left]} things are still different`}. Go and make the room match.`;
}

export function showPicture(play: Play, fresh = false): void {
  const stage = tenthStage();
  if (stage !== 'picture' && stage !== 'bottle') return;
  if (!fresh) play('paper');
  const { right, things } = tenthFinds();
  const nine = right.length >= DIFFERENCES.length - 1;
  openPage('tenth-page picture-page', fresh ? 'A picture comes up through the paper' : 'The picture', `<div class="picture-face" tabindex="0" role="img" aria-label="${PICTURE_WORDS}${nine ? ' There is a small bottle behind the inkwell.' : ''}"><div class="picture-sheet">${studyScene('astrolabe', 7, pictureStones(), false, studyBells('open'))}</div></div>
    <div class="picture-back" hidden><p>What the candle leaves.</p><p>What he keeps in his saucer.</p><p>What the bird will not miss.</p><p><small>In that order. He has a still.</small></p></div>
    <p class="picture-said">${pictureWords()}</p>
    ${right.length && stage === 'picture' ? `<p class="picture-right">Right so far: ${right.map((id) => RIGHT_WORDS[id]).join(', ')}.</p>` : ''}
    ${stage === 'bottle' ? `<p>${things.length ? `You have ${listed(things)}.` : 'Something is written on the back of the picture.'}</p>` : ''}
    <div class="bell-keys">${stage === 'bottle' ? '<button type="button" data-turn-over>Turn the picture over</button>' : ''}${room.reach ? reachMarkup() : ''}</div>`, (page) => {
    page.addEventListener('click', (event) => {
      const key = (event.target as Element).closest<HTMLElement>('button');
      if (key?.dataset.turnOver !== undefined) {
        play('paper');
        const face = page.querySelector<HTMLElement>('.picture-face')!;
        const back = page.querySelector<HTMLElement>('.picture-back')!;
        back.hidden = !back.hidden;
        face.hidden = !back.hidden;
        key.textContent = back.hidden ? 'Turn the picture over' : 'Turn it back';
      } else if (key?.dataset.reach !== undefined) {
        const thing = page.querySelector<HTMLSelectElement>('[data-reach-for]')!.value as Reach;
        page.close();
        room.reach?.(thing);
      }
    });
  });
  const sheet = document.querySelector<HTMLElement>('.picture-page .picture-sheet')!;
  const svg = sheet.querySelector<SVGSVGElement>('.study-scene')!;
  sheet.classList.toggle('engraved', ENGRAVED);
  pose(svg, DIFFERENCES);
  const glass = svg.querySelector<SVGGElement>('.study-hourglass');
  if (glass) glass.style.transform = 'rotate(180deg)';
  const leaner = [...svg.querySelectorAll<SVGGElement>('.study-book')].find((book) => Number(book.dataset.lean) > 10);
  if (leaner) leaner.style.transform = `skewX(${standAngle(leaner)}deg)`;
  if (nine) svg.insertAdjacentHTML('beforeend', smallBottle(SPOT.bottle[0], SPOT.bottle[1]));
}

/** The skew that stands a leaning book up straight. */
export const standAngle = (el: SVGElement): number => (Math.atan2(Number(el.dataset.lean), Number(el.dataset.h)) * 180) / Math.PI;

/* ───────────── the still ───────────── */

const THING_WORDS: Record<Thing, string> = { ash: 'ash', water: 'water', feather: 'a feather' };
const listed = (things: readonly Thing[]) => things.map((id) => THING_WORDS[id]).join(things.length === 2 ? ' and ' : ', ');

export const stillReady = (): boolean => tenthStage() === 'bottle';

/** What he says about the empty bottle, downstairs. */
export const STILL_NEWS = 'He looks at the empty bottle for some time, and then goes upstairs and comes back with the still. He has put out a saucer of water.';

/** `done` runs once the ink is made and the page is closed, to clear the still away downstairs. */
export function showStill(play: Play, done?: () => void): void {
  if (!stillReady()) return;
  takeThing('water');
  play('slosh');
  let order: Thing[] = [];
  openPage('tenth-page still-page', 'The still', `<div class="still-face"><svg viewBox="-60 -100 180 116" aria-hidden="true">${still(0, 0)}</svg></div>
    <p class="still-said" role="status"></p><div class="bell-keys" data-things></div>`, (page) => {
    const said = page.querySelector<HTMLElement>('.still-said')!;
    const keys = page.querySelector<HTMLElement>('[data-things]')!;
    const draw = (words: string) => {
      const { things } = tenthFinds();
      said.innerHTML = words;
      keys.innerHTML = THINGS.filter((id) => things.includes(id)).sort().map((id) => `<button type="button" data-thing="${id}"${things.length < THINGS.length || order.includes(id) ? ' disabled' : ''}>Put in ${id === 'feather' ? 'the feather' : `the ${id}`}</button>`).join('');
    };
    const missing = 3 - tenthFinds().things.length;
    draw(missing ? `You have ${listed(tenthFinds().things)}. The pot wants ${missing === 1 ? 'one more thing' : 'two more things'}. The back of the picture says what.` : 'You have ash, water and a feather. He has lit the coals. “In whatever order you like,” he says. “I find it matters.”');
    keys.addEventListener('click', (event) => {
      const id = (event.target as Element).closest<HTMLElement>('[data-thing]')?.dataset.thing as Thing | undefined;
      if (!id) return;
      order.push(id);
      play(id === 'water' ? 'slosh' : id === 'ash' ? 'puff' : 'rustle');
      if (order.length < 3) {
        draw(`${order.length === 1 ? 'One thing' : 'Two things'} in the pot.`);
        keys.querySelector<HTMLElement>('button:not([disabled])')?.focus();
        return;
      }
      if (!distill(order)) {
        order = [];
        play('bubble');
        draw('It boils up, and it boils away. Clear water comes out of the beak, and there is ash, water and a feather on the counter again. He does not say how.');
        keys.querySelector<HTMLElement>('button')?.focus();
        return;
      }
      play('bubble');
      page.classList.add('done');
      page.querySelector('h2')!.textContent = 'The tenth ink';
      showSightOnRoot();
      said.innerHTML = '<span class="below-line">“Oh dear. I had rather hoped they’d run out of that.”</span><br>It is ash. It is the color of the paper until you know to look for it, and now you know. He puts the cork in for you. His hand is not quite steady.<br><b>Ash sight.</b> There has always been a tenth ink in the Codex, in this room and in the one above. The key for it is in the study. Look at the backs of the three plates.';
      keys.innerHTML = '';
      keepFocus(page);
      if (done) page.addEventListener('close', done, { once: true });
    });
  });
}

/* ───────────── ash sight ───────────── */

export function showSightOnRoot(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.toggleAttribute('data-ash', ashSight());
}

export function toggleSight(play: Play): string {
  setSight(!ashSight());
  play(ashSight() ? 'chime' : 'gutter');
  showSightOnRoot();
  room.settle?.();
  return ashSight() ? 'Ash sight. The room underneath is showing through.' : 'The ash fades back into the paper.';
}

export const sightWords = (): string => (ashSight() ? 'Put ash sight away' : 'Use ash sight');

/* ───────────── the three that are not counted ───────────── */

export const FRONT_NAMES = Object.keys(BACK_OF) as FrontPlate[];

export function omensMarkup(): string {
  const { backs, invited } = tenthFinds();
  return `<p>Somebody engraved these three and never bound them in. They do not come by themselves. Ask one, and it will be at the Ninth of every Attempt you begin, in place of the Final Omen, until you ask it not to.</p>
    <ul class="ash-omens">${backs.map((id: SecretOmen) => `<li>${omenPlate(id) ?? ''}<div><h3>${OMEN_DEFS[id].name}</h3><p>${OMEN_DEFS[id].effect}</p><p class="ash-hand">${OMEN_DEFS[id].observation}</p>
      <button type="button" data-ask="${id}" aria-pressed="${invited === id}">${invited === id ? 'Asked. Ask it not to come' : 'Ask it to the Ninth'}</button></div></li>`).join('')}</ul>
    ${backs.length < 3 ? '<p>There is room for more. The other plates have backs too.</p>' : ''}`;
}

export function showOmens(play: Play): void {
  if (!tenthFinds().backs.length) return;
  play('paper');
  openPage('tenth-page omens-page', 'The plates that were never bound', '<div class="omens-body"></div>', (page) => {
    const body = page.querySelector<HTMLElement>('.omens-body')!;
    body.innerHTML = omensMarkup();
    body.addEventListener('click', (event) => {
      const id = (event.target as Element).closest<HTMLElement>('[data-ask]')?.dataset.ask as SecretOmen | undefined;
      if (!id) return;
      invite(tenthFinds().invited === id ? null : id);
      play(tenthFinds().invited ? 'chime' : 'unlit');
      const top = page.scrollTop;
      body.innerHTML = omensMarkup();
      page.scrollTop = top;
      body.querySelector<HTMLElement>(`[data-ask="${id}"]`)?.focus({ preventScroll: true });
    });
  });
}

