import type { StudyToy } from './audio';
import { INK } from './art/palette';
import { motionStill } from './settings';
import type { Touch } from './shopkeeper';

/**
 * The laboratory behind the Shopkeeper answers the hand, as the study behind the main menu does. A book
 * pressed is drawn up and let back, rocks in its row, or sheds its dust; a jar slops, a flask bubbles,
 * the eye in its jar looks about; the bell jar is lifted and set down; a pot of powder puffs; the skull's
 * teeth chatter; the crocodile and the lamps swing on their cords and chains; the hourglass turns over
 * and stays turned; the clock's hands run round; the mandrake jumps in its pot and screams, a little;
 * the idol's eyes light; the orb clouds gold; the crystals ring; the globe and the spheres spin; a
 * drawer comes out and goes home; the still bubbles and steams; a page of the open book turns over; a
 * note flutters on its pin, the herbs sway, the bat opens its wings.
 *
 * All of it is decoration: nothing here touches the Attempt. Now and then he says something about what
 * you have taken up (hooks.fiddle). Reduced motion keeps every answer's sound, and the hourglass turned.
 */

type Play = (kind: StudyToy) => void;

/**
 * Whether something is still answering its last press: a motion set going by script, on it or on any part
 * of it, still running. The room's own CSS loops (the flames licking, the crocodile swaying) never end,
 * and do not count.
 */
export function moving(animations: readonly Animation[]): boolean {
  return animations.some((a) => a.playState === 'running' && !(a instanceof CSSAnimation) && !(a instanceof CSSTransition));
}

/** What each thing in the room is to him, for what he says when he sees you handle it. */
export const TOUCH_OF: Readonly<Record<string, Touch>> = {
  book: 'book', stack: 'book', lectern: 'paper', scrolls: 'paper', note: 'paper', chest: 'drawer', drawer: 'drawer',
  jar: 'glass', specimen: 'glass', flask: 'glass', bottle: 'glass', belljar: 'glass', powders: 'glass',
  eyejar: 'eye', skull: 'bone', mask: 'bone', crocodile: 'crocodile', lamp: 'flame', candle: 'flame',
  hourglass: 'time', clock: 'time', mandrake: 'root', idol: 'idol',
  globe: 'sky', armillary: 'sky', astrolabe: 'sky', telescope: 'sky', orb: 'sky', crystals: 'sky',
  alembic: 'still', retort: 'still', mortar: 'still', herbs: 'hanging', bat: 'hanging',
};

const NS = 'http://www.w3.org/2000/svg';
/** Set going hard and let run down. */
const RUN_DOWN = 'cubic-bezier(.2,.6,.3,1)';

/** Keyframes eased one step at a time, so a motion of several beats keeps their timing. */
function eased(frames: Keyframe[], easing = 'ease-in-out'): Keyframe[] {
  return frames.map((frame) => ({ easing, ...frame }));
}

const turned = (degrees: number[]) => eased(degrees.map((deg) => ({ transform: `rotate(${deg}deg)` })));
/** A knock that sets it rocking on its foot, dying away. */
const rocking = (deg: number) => turned([0, -deg, deg * 0.7, -deg * 0.4, deg * 0.2, 0]);
/** A push that sets something hanging swinging, dying away. */
const swinging = (deg: number) => turned([0, deg, -deg * 0.8, deg * 0.55, -deg * 0.3, deg * 0.12, 0]);
const hopping = (h: number) => eased([
  { transform: 'translate(0px, 0px)' },
  { transform: `translate(0px, ${-h}px)`, offset: 0.35 },
  { transform: 'translate(0px, 0px)', offset: 0.7 },
  { transform: `translate(0px, ${-h * 0.2}px)`, offset: 0.85 },
  { transform: 'translate(0px, 0px)' },
]);
/** A ring seen edge-on as it turns: a narrowing and a widening, slowing to a stop. */
function spinning(turns = 24): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let k = 0; k <= turns; k++) frames.push({ transform: `scaleX(${Math.cos((k * Math.PI) / 4).toFixed(3)})`, offset: 1 - Math.sqrt(1 - k / turns) });
  return frames;
}

/**
 * Wire the laboratory on a freshly drawn den. The listener lives on the scene and goes with it when the
 * screen is redrawn.
 */
export function wireLab(den: HTMLElement, play: Play, touched: (thing: Touch) => void): void {
  const svg = den.querySelector<SVGSVGElement>('.den-scene');
  const fx = svg?.querySelector<SVGGElement>('.lab-fx');
  if (!svg || !fx) return;
  const still = motionStill;
  const later = (fn: () => void, ms: number) => window.setTimeout(() => { if (svg.isConnected) fn(); }, ms);
  // Many things move a part of themselves (the clock its hands, the eye jar its eye), so the whole thing
  // is asked. A candle is asked only of itself: a breath on its flame is meant to follow quickly on the
  // last, and three quick ones gutter it.
  const busy = (el: SVGGElement) => moving(el.getAnimations({ subtree: el.dataset.toy !== 'candle' }));
  const move = (el: Element | null, frames: Keyframe[], duration: number, origin?: string) => {
    if (!el || still()) return;
    if (origin) (el as SVGElement).style.transformOrigin = origin;
    el.animate(frames, { duration });
  };

  /** Something small set loose in the room's top layer, that goes when its motion ends. */
  const shed = (tag: string, attrs: Record<string, string | number>, frames: Keyframe[], duration: number, delay = 0) => {
    const el = document.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
    el.setAttribute('opacity', '0');
    fx.appendChild(el);
    el.animate(frames, { duration, delay, easing: 'ease-out', fill: 'forwards' }).onfinish = () => el.remove();
  };

  /** Bubbles rising through what a glass holds, and breaking. */
  const bubbles = (el: SVGGraphicsElement, count: number) => {
    if (still()) return;
    const box = el.getBBox();
    for (let i = 0; i < count; i++) {
      const rise = box.height * (0.3 + Math.random() * 0.2);
      shed('circle', {
        cx: (box.x + box.width * (0.32 + Math.random() * 0.36)).toFixed(1),
        cy: (box.y + box.height * (0.62 + Math.random() * 0.25)).toFixed(1),
        r: (1.4 + Math.random() * 2).toFixed(1),
        fill: INK.bone, 'fill-opacity': 0.5, stroke: INK.lacquer, 'stroke-width': 0.8,
      }, [
        { opacity: 0, transform: 'translate(0px, 0px)' },
        { opacity: 0.9, offset: 0.2 },
        { opacity: 0.9, offset: 0.85 },
        { opacity: 0, transform: `translate(${((Math.random() - 0.5) * 4).toFixed(1)}px, ${(-rise).toFixed(1)}px)` },
      ], 600 + Math.random() * 400, i * 90 + Math.random() * 60);
    }
  };

  /** A little of something shaken loose from a top, rising and gone: dust, powder, steam. */
  const motes = (x0: number, x1: number, y: number, count: number, color: string, height = 30) => {
    if (still()) return;
    for (let i = 0; i < count; i++) {
      shed('circle', { cx: (x0 + Math.random() * (x1 - x0)).toFixed(1), cy: (y + Math.random() * 6).toFixed(1), r: (1.2 + Math.random() * 1.8).toFixed(1), fill: color }, [
        { opacity: 0, transform: 'translate(0px, 0px)' },
        { opacity: 0.8, offset: 0.15 },
        { opacity: 0, transform: `translate(${((Math.random() - 0.5) * 34).toFixed(1)}px, ${(-height * 0.5 - Math.random() * height).toFixed(1)}px)` },
      ], 1100 + Math.random() * 700, Math.random() * 120);
    }
  };

  /** A catch of light on the tip of something, turning as it flares. */
  const sparkle = (x: number, y: number, size = 9) => {
    if (still()) return;
    const s = size;
    const d = `M${x} ${y - s}L${x + s * 0.22} ${y - s * 0.22}L${x + s} ${y}L${x + s * 0.22} ${y + s * 0.22}L${x} ${y + s}L${x - s * 0.22} ${y + s * 0.22}L${x - s} ${y}L${x - s * 0.22} ${y - s * 0.22}Z`;
    shed('path', { d, fill: INK.bone, stroke: INK.gilt, 'stroke-width': 1, style: 'transform-box:fill-box;transform-origin:center' }, [
      { opacity: 0, transform: 'scale(0.1) rotate(0deg)' },
      { opacity: 1, transform: 'scale(1) rotate(45deg)', offset: 0.35 },
      { opacity: 0, transform: 'scale(0.2) rotate(90deg)' },
    ], 700);
  };

  /* ── the books ── */
  const pullBook = (el: SVGGElement) => {
    const box = el.getBBox();
    const trick = Math.floor(box.x / 7) % 3;
    play(trick === 1 ? 'shelve' : 'book');
    if (trick !== 1) later(() => play('shelve'), still() ? 260 : 600);
    if (trick === 1) {
      move(el, rocking(5), 720);
      return;
    }
    move(el, eased([
      { transform: 'translate(0px, 0px)' },
      { transform: 'translate(0px, -12px)', offset: 0.3 },
      { transform: 'translate(0px, -12px)', offset: 0.55 },
      { transform: 'translate(0px, 0px)', offset: 0.8 },
      { transform: 'translate(0px, -1.5px)', offset: 0.9 },
      { transform: 'translate(0px, 0px)' },
    ]), 760);
    if (trick === 2) later(() => motes(box.x, box.x + box.width, box.y - 10, 8, INK.vellum), 230);
  };

  /* ── the candle on the drawers: a breath bends its flame away, three quick ones nearly put it out ── */
  let breaths: number[] = [];
  const breathe = (el: SVGGElement, fromX: number) => {
    const flame = el.querySelector<SVGGElement>('.flame');
    if (!flame) {
      play('shelve');
      move(el, rocking(3), 520);
      return;
    }
    const now = performance.now();
    breaths = breaths.filter((t) => now - t < 1800);
    breaths.push(now);
    const gutter = breaths.length >= 3;
    if (gutter) breaths = [];
    play(gutter ? 'gutter' : 'breath');
    if (still()) return;
    const box = el.getBBox();
    const s = fromX < box.x + box.width / 2 ? 1 : -1;
    flame.getAnimations().filter((a) => !(a instanceof CSSAnimation)).forEach((a) => a.cancel());
    flame.animate(gutter
      ? eased([
        { transform: 'rotate(0deg) scale(1, 1)' },
        { transform: `rotate(${s * 40}deg) scale(0.5, 0.32)`, offset: 0.1 },
        { transform: 'rotate(0deg) scale(0.2, 0.12)', offset: 0.55 },
        { transform: 'rotate(0deg) scale(0.75, 1.16)', offset: 0.78 },
        { transform: 'rotate(0deg) scale(1, 1)' },
      ])
      : eased([
        { transform: 'rotate(0deg) scale(1, 1)' },
        { transform: `rotate(${s * 44}deg) scale(0.86, 0.76)`, offset: 0.16 },
        { transform: `rotate(${s * -18}deg) scale(1.04, 1.12)`, offset: 0.38 },
        { transform: `rotate(${s * 9}deg) scale(0.97, 0.96)`, offset: 0.58 },
        { transform: 'rotate(0deg) scale(1, 1)' },
      ]), { duration: gutter ? 2600 : 1400 });
  };

  /* ── what answers a press, by what it is ── */
  const answer = (kind: string, el: SVGGElement, fromX: number) => {
    switch (kind) {
      case 'book': return pullBook(el);
      case 'stack': play('shelve'); return move(el, rocking(2), 480);
      case 'jar': case 'bottle': play('slosh'); return move(el, rocking(5), 640);
      case 'specimen':
        play('slosh');
        move(el, rocking(4), 640);
        return later(() => bubbles(el, 3), 260);
      case 'flask': case 'retort':
        play('bubble');
        move(el, rocking(3), 520);
        return bubbles(el, 7);
      case 'powders': {
        play('puff');
        move(el, hopping(4), 380);
        const box = el.getBBox();
        return motes(box.x + 4, box.x + box.width - 4, box.y, 12, [INK.vellum, INK.oxblood, INK.gilt][Math.floor(Math.random() * 3)], 24);
      }
      case 'belljar':
        play('glass');
        return move(el, eased([
          { transform: 'translate(0px, 0px)' },
          { transform: 'translate(0px, -12px)', offset: 0.3 },
          { transform: 'translate(0px, -12px)', offset: 0.5 },
          { transform: 'translate(0px, 0px)', offset: 0.78 },
          { transform: 'translate(0px, -1.5px)', offset: 0.88 },
          { transform: 'translate(0px, 0px)' },
        ]), 800);
      case 'eyejar':
        play('squelch');
        return move(el.querySelector('.jar-eye'), eased([
          { transform: 'translate(0px, 0px)' },
          { transform: 'translate(-5px, -1px)', offset: 0.15 },
          { transform: 'translate(-5px, -1px)', offset: 0.35 },
          { transform: 'translate(4px, 1px)', offset: 0.5 },
          { transform: 'translate(4px, 1px)', offset: 0.68 },
          { transform: 'translate(0px, 3px)', offset: 0.8 },
          { transform: 'translate(0px, 3px)', offset: 0.94 },
          { transform: 'translate(0px, 0px)' },
        ]), 2000);
      case 'skull':
        play('chatter');
        move(el, rocking(2), 520);
        return move(el.querySelector('.skull-jaw'), eased([0, 3, 0, 3, 0, 3, 0, 2, 0].map((y) => ({ transform: `translate(0px, ${y}px)` }))), 540);
      case 'mask': case 'scrolls': case 'telescope':
        play(kind === 'scrolls' ? 'paper' : 'shelve');
        return move(el, rocking(kind === 'scrolls' ? 2 : 4), 600);
      case 'crocodile': play('creak'); return move(el, swinging(5), 2600);
      case 'lamp': {
        play('clink');
        move(el, swinging(6), 2600);
        const flame = el.querySelector('.flame');
        return move(flame, turned([0, -12, 10, -6, 3, -1, 0]), 2600);
      }
      case 'hourglass': {
        play('hourglass');
        const was = Number(el.dataset.turns ?? 0) * 180;
        el.dataset.turns = String(Number(el.dataset.turns ?? 0) + 1);
        el.style.transformOrigin = '50% 50%';
        el.style.transform = `rotate(${was + 180}deg)`;
        return move(el, eased([
          { transform: `rotate(${was}deg)`, easing: 'ease-in' },
          { transform: `translate(0px, -10px) rotate(${was + 90}deg)`, offset: 0.5, easing: 'ease-out' },
          { transform: `rotate(${was + 180}deg)` },
        ]), 520);
      }
      case 'clock':
        play('tick');
        return move(el.querySelector('.clock-hands'), [{ transform: 'rotate(0deg)', easing: RUN_DOWN }, { transform: 'rotate(720deg)' }], 1400);
      case 'mandrake':
        play('shriek');
        return move(el, eased([
          { transform: 'translate(0px, 0px) scale(1, 1)' },
          { transform: 'translate(0px, 2px) scale(1.08, 0.9)', offset: 0.12 },
          { transform: 'translate(0px, -16px) scale(0.92, 1.12)', offset: 0.35 },
          { transform: 'translate(0px, 0px) scale(1.06, 0.94)', offset: 0.6 },
          { transform: 'translate(-2px, -4px) scale(1, 1)', offset: 0.72 },
          { transform: 'translate(2px, 0px)', offset: 0.85 },
          { transform: 'translate(0px, 0px) scale(1, 1)' },
        ]), 760);
      case 'idol':
        play('hum');
        if (still()) return;
        el.querySelectorAll('.idol-eye').forEach((eye) => eye.animate([{ opacity: 0.3 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0.3 }], { duration: 1800 }));
        return;
      case 'orb':
        play('hum');
        return move(el.querySelector('.orb-glow'), [{ opacity: 0 }, { opacity: 0.55, offset: 0.25 }, { opacity: 0.3, offset: 0.5 }, { opacity: 0.55, offset: 0.7 }, { opacity: 0 }], 1800);
      case 'crystals': {
        play('chime');
        const box = el.getBBox();
        sparkle(box.x + box.width * 0.5, box.y + 4, 10);
        return later(() => sparkle(box.x + box.width * 0.25, box.y + box.height * 0.35, 6), 160);
      }
      case 'globe': play('armillary'); return move(el.querySelector('.globe-turn'), spinning(), 2600);
      case 'armillary': play('armillary'); return move(el.querySelector('.arm-rings'), spinning(), 2600);
      case 'astrolabe':
        play('armillary');
        return move(el.querySelector('.astro-rings'), [{ transform: 'rotate(0deg)', easing: RUN_DOWN }, { transform: 'rotate(540deg)' }], 1800);
      case 'chest': play('drawer'); return move(el, hopping(3), 360);
      case 'mortar': play('grind'); return move(el, turned([0, -3, 3, -3, 3, -2, 0]), 720);
      case 'candle': return breathe(el, fromX);
      case 'alembic': {
        play('bubble');
        move(el.querySelector('.flame'), eased([1, 1.4, 1.1, 1.3, 1].map((k) => ({ transform: `scale(${k})` }))), 900);
        const pot = el.querySelector<SVGGraphicsElement>('.still-pot');
        if (!pot) return;
        const box = pot.getBBox();
        const cx = box.x + box.width / 2;
        return motes(cx - 10, cx + 10, box.y - 44, 9, INK.bone, 40);
      }
      case 'lectern': {
        play('leaf');
        const leaf = el.querySelector<SVGPathElement>('.lectern-leaf');
        if (!leaf || still()) return;
        const box = leaf.getBBox();
        const page = leaf.cloneNode() as SVGPathElement;
        page.removeAttribute('class');
        page.style.transformOrigin = `${box.x.toFixed(1)}px ${(box.y + box.height / 2).toFixed(1)}px`;
        fx.appendChild(page);
        page.animate([
          { transform: 'scaleX(1)', opacity: 1 },
          { transform: 'scaleX(0.04)', opacity: 1, offset: 0.5 },
          { transform: 'scaleX(-1)', opacity: 1, offset: 0.9 },
          { transform: 'scaleX(-1)', opacity: 0 },
        ], { duration: 640, easing: 'ease-in-out' }).onfinish = () => page.remove();
        return;
      }
      case 'drawer':
        play('drawer');
        return move(el, eased([
          { transform: 'translate(0px, 0px) scale(1)' },
          { transform: 'translate(0px, 3px) scale(1.08)', offset: 0.28 },
          { transform: 'translate(0px, 3px) scale(1.08)', offset: 0.62 },
          { transform: 'translate(0px, 0px) scale(1)', offset: 0.84 },
          { transform: 'translate(0px, -0.6px) scale(1)', offset: 0.92 },
          { transform: 'translate(0px, 0px) scale(1)' },
        ]), 900, '50% 50%');
      case 'note': play('paper'); return move(el, swinging(10), 1500);
      case 'herbs': play('rustle'); return move(el, swinging(9), 1900);
      case 'bat':
        play('squeak');
        move(el, swinging(4), 1200);
        return move(el.querySelector('.bat-wings'), eased([1, 0.55, 1.08, 0.6, 1].map((k) => ({ transform: `scaleX(${k})` }))), 640);
      case 'morris': play('set'); return move(el, hopping(3), 300);
      default: play('shelve'); return move(el, rocking(3), 500);
    }
  };

  svg.addEventListener('click', (event) => {
    const el = (event.target as Element).closest<SVGGElement>('[data-toy]');
    if (!el || !svg.contains(el) || (!still() && busy(el))) return;
    const kind = el.dataset.toy ?? '';
    const m = svg.getScreenCTM();
    const fromX = m ? new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse()).x : 0;
    answer(kind, el, fromX);
    const thing = TOUCH_OF[kind];
    if (thing) touched(thing);
  });
}

/**
 * The glass case under his stand (oddities.ts). Each thing in it answers a press in its own small way,
 * and he has something to say about each, though never what it is: the glove waves, the egg's lid
 * rocks, the moon swings on its perch, the spoon sways and stays standing, the watch's hands run
 * round, the key turns over, the cloud rains harder, and the door opens a little further, and shuts.
 * One listener on the den answers for every case drawn into it. Reduced motion keeps the sound and
 * the words.
 */
export function wireOddities(den: HTMLElement, play: Play, touched: (thing: Touch) => void): void {
  if (den.dataset.oddities) return;
  den.dataset.oddities = 'wired';
  const SOUND: Record<string, StudyToy> = { glove: 'rustle', egg: 'clink', cage: 'chime', spoon: 'glass', watch: 'tick', key: 'clink', cloud: 'slosh', door: 'creak' };
  const FRAMES: Record<string, [Keyframe[], number]> = {
    glove: [turned([0, -5, 4, -3, 2, 0]), 1100],
    egg: [rocking(16), 900],
    cage: [swinging(12), 1500],
    spoon: [turned([0, 4, -3.2, 2.2, -1.2, 0.5, 0]), 1900],
    watch: [eased([{ transform: 'rotate(0deg)' }, { transform: 'rotate(780deg)' }], RUN_DOWN), 1500],
    key: [eased([1, -1, 1].map((k) => ({ transform: `scaleY(${k})` }))), 700],
    door: [eased([
      { transform: 'scaleX(1)' },
      { transform: 'scaleX(0.78)', offset: 0.3 },
      { transform: 'scaleX(0.78)', offset: 0.6 },
      { transform: 'scaleX(1)' },
    ]), 1500],
  };
  den.addEventListener('click', (event) => {
    const svg = (event.target as Element).closest<SVGSVGElement>('.oddity');
    if (!svg || !den.contains(svg)) return;
    const id = svg.dataset.oddity ?? '';
    const moves = svg.querySelector<SVGGElement>('.moves');
    // The whole thing is asked, as the cloud moves its rain and its puff rather than itself.
    if (moves && !motionStill() && moving(svg.getAnimations({ subtree: true }))) return;
    play(SOUND[id] ?? 'shelve');
    if (moves && !motionStill()) {
      if (id === 'cloud') {
        // Harder rain, and the cloud swells as it lets it go.
        svg.querySelector('.rain')?.animate([{ strokeDashoffset: '0' }, { strokeDashoffset: '-30' }], { duration: 700, iterations: 2 });
        svg.querySelector('.puff')?.animate(eased([1, 1.07, 1].map((k) => ({ transform: `scale(${k})` }))), 1400);
      } else {
        const [frames, duration] = FRAMES[id] ?? [rocking(3), 500];
        moves.animate(frames, { duration });
      }
    }
    touched(id as Touch);
  });
}
