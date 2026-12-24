import { choreography, type MotionId } from './motions';
import type { Color, StudyKind, Rarity } from '../../game/types';

export type WareVoice = 'silver' | 'brass' | 'crystal' | 'wood' | 'bone' | 'stone' | 'paper' | 'lamp' | 'crowns';

export function wareVoice(card: HTMLElement): WareVoice {
  if (card.dataset.motionVariant === 'breakthrough') return 'brass';
  const stone = card.querySelector<SVGElement>('.stone-art')?.dataset.innate;
  if (stone) {
    if (stone === 'gold' || stone === 'crown') return 'brass';
    if (['mirror', 'moonstone', 'malachite', 'ruby', 'phantom', 'geode'].includes(stone)) return 'crystal';
    return 'stone';
  }
  const art = card.querySelector<SVGElement>('[data-relic-art]');
  if (!art) return card.matches('.stone-ware,.engraving-ware') ? 'brass' : 'paper';
  if (['shopkeepers-ledger', 'first-figure', 'the-open-book', 'tollbook', 'emerald-ledger', 'undertome', 'the-palimpsest'].includes(art.dataset.relicArt ?? '')) return 'paper';
  if (art.dataset.relicArt === 'perpetuity') return 'lamp';
  if (art.dataset.relicArt === 'twin-crown') return 'crowns';
  // Prefer the specific finish over brass fittings shared by many drawings.
  const materials = new Set(Array.from(art.querySelectorAll<HTMLElement | SVGElement>('pattern[data-material]'), p => p.dataset.material));
  if (materials.has('silver')) return 'silver';
  if (materials.has('wood')) return 'wood';
  if (['glass', 'ruby', 'sapphire', 'emerald'].some(m => materials.has(m))) return 'crystal';
  return materials.has('bone') && !materials.has('brass') ? 'bone' : 'brass';
}

// A hanging piece keeps its period as it loses energy. Sample on a linear
// clock so the last arc takes as long as the first, even as it gets smaller.
function swing(amplitude: number, cycles: number, transformOrigin: string) {
  return Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    const arc = Math.sin(2 * Math.PI * cycles * t) * Math.exp(-2.8 * t) * (1 - t ** 5);
    return { rotate: amplitude * arc + 'deg', transformOrigin };
  });
}

// Move the drawing independently of its printed shadow and the shelf label.
// A second inspection replaces only this object's previous motion.
export function handleWare(card: HTMLElement, voice: WareVoice, delay = 0, rank?: Rarity) {
  const art = card.querySelector<HTMLElement>('.object');
  const key = card.dataset.motionId as MotionId | undefined;
  if (!art || !key) return;
  const motion = choreography(key, card.dataset.motionVariant as Color | StudyKind | undefined);
  const inspecting = !rank;
  const relic = key.startsWith('relic:');
  const start = delay + (rank === 'legendary' ? 865 : rank === 'rare' ? 130 : 0);
  const play = (selector: string, frames: Keyframe[], duration: number, offset = 0) => {
    for (const element of art.querySelectorAll<HTMLElement | SVGElement>(selector)) {
      for (const old of element.getAnimations()) if (old.id === 'ware-touch') old.cancel();
      element.animate(frames, {
        id: 'ware-touch', duration, delay: start + offset,
      });
    }
  };
  const body = '.obj, .relic-pin, .stone-shadow + g, .ware-art, .page-scrap, [data-relic-stand]';
  const id = key.slice(key.indexOf(':') + 1);
  const coin = ['merchants-coin', 'the-ashen-coin', 'the-dividend', 'ferryman'].includes(id);
  const pivot = coin ? '50% 76%' : key.startsWith('service:') ? '17% 53%'
    : key.startsWith('mastery:') && card.dataset.motionVariant !== 'breakthrough' ? '10% 50%' : '50% 50%';
  const hand = .95 + Math.random() * .1;
  const ease = (i: number) => i === 0 ? 'cubic-bezier(.15,.6,.3,1)' : 'ease-in-out';
  const poses = (angles: number[], origin = pivot) =>
    angles.map((angle, i) => ({ rotate: angle + 'deg', transformOrigin: origin, easing: ease(i) }));

  if (voice === 'lamp') {
    const lamp = swing(21 * hand, 2, '30px 7px');
    play(body, lamp, 1110);
    play('.relic-shadow', lamp, 1110);
    play('.moves', lamp.map(({ rotate }, i) => {
      const t = i / (lamp.length - 1);
      const flutter = Math.sin(t * Math.PI * 11) * (1 - t) ** 2;
      return {
        rotate: -parseFloat(rotate) * 1.24 + 6 * flutter + 'deg',
        scale: `${1 - .16 * flutter} ${1 + .34 * flutter}`,
        opacity: 1 - .18 * Math.abs(flutter),
      };
    }), 1110, 32);
  } else {
    const duration = motion.ms * (inspecting ? 1.08 : 1);
    const amount = hand * (inspecting ? 1 : .86);
    const frames = motion.beats.map(({ x, y, roll, width, height, light }, i) => ({
      transformOrigin: pivot,
      translate: `${x * amount * 100 / 64}% ${y * amount * 100 / 64}%`,
      rotate: `${roll * amount}deg`,
      scale: `${width} ${height}`,
      // Let the printed lines lift a little as the piece turns. Even a
      // polished surface cannot shine brighter than the paper.
      ...(relic ? { opacity: 1 - Math.abs(light - 1) * .18 }
        : { filter: light === 1 ? 'none' : `brightness(${light})` }),
      easing: ease(i),
    }));
    play(body, frames, duration);
    // The cast shadow follows lateral travel but stays on the paper on a lift.
    play('.relic-shadow, .stone-shadow', frames.map((frame, i) => {
      const { x, y } = motion.beats[i];
      return { ...frame, translate: `${x * amount * 100 / 64}% ${Math.max(0, -y * .24)}%`, filter: 'none' };
    }), duration);
    if (key.startsWith('mastery:')) {
      play('.proof-rays', [{ opacity: .15 }, { opacity: 1 }], duration * .62);
      // Fade the ink as the leaf turns. Animating a clip on the moving SVG stalls the deal.
      play('.sketch, .sun-diagram', [{ opacity: .15 }, { opacity: 1 }], duration * .66);
      play('.seal', [{ scale: '1.25', opacity: 0 }, { scale: '.9', opacity: 1 }, { scale: '1' }], 260, duration * .57);
    }
    if (key.startsWith('stone:') || key.startsWith('engraving:')) {
      play('.ware-art > g:last-child', [{ filter: 'none' }, { filter: 'brightness(1.55)' }, { filter: 'none' }], duration * .55, duration * .23);
    }
    if (id === 'the-pendulum') {
      play('.moves', swing(27 * hand, 1.5, '15.6px 6.6px'), 1260);
      play('.moves .odd', swing(-42 * hand, 2.5, '39.4px 47.9px'), 980, 68);
    } else if (id === 'timekeeper' || id === 'pocket-watch') {
      play('.moves, .watch-hands', poses([0, -8, 28, 24, -3, 0], id === 'timekeeper' ? '32px 37.5px' : '24.6px 40px'), 820);
    } else {
      // Loose fittings lag the case, then catch up as its direction reverses.
      play('.moves', motion.beats.map(({ roll, x, y }, i) => ({
        rotate: `${Math.max(-21, Math.min(21, -1.4 * roll - x + 2 * y))}deg`, easing: ease(i),
      })), duration * .93, 55);
    }
    if (id === 'the-open-book') {
      play('.book-leaf', [0, 1, -.18, 0].map((w, i) => ({
        transformOrigin: '32px 32px',
        transform: `skewY(${-w * 7}deg) scaleX(${1 - w * .18})`,
        opacity: 1 - Math.abs(w) * .14, easing: ease(i),
      })), 640, 60);
    }
    if (voice === 'crystal' && !relic) {
      play('.facet-light', [
        { translate: '-42px 0', opacity: 0 },
        { opacity: .66, offset: .42 },
        { translate: '44px 0', opacity: 0 },
      ], 540, 70);
      play('.stone-shadow + g > g[clip-path]', [
        { filter: 'none' }, { filter: 'brightness(1.75) saturate(1.3)', offset: .31 },
        { filter: 'brightness(.93)', offset: .62 }, { filter: 'none' },
      ], 480, 84);
    }
    if (id === 'ouroboros') play('.odd', swing(28, 2, '30px 21px'), 720, 70);
    if (voice === 'crowns') {
      play('.left-crown', poses([0, -12, 4, -2, 0], '31px 49px'), 500);
      play('.right-crown', poses([0, 15, -6, 2, 0], '33px 49px'), 520, 115);
    }
  }
}
