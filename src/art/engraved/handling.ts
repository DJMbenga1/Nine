import type { Rarity } from '../../game/types';

export type WareVoice = 'silver' | 'brass' | 'crystal' | 'wood' | 'bone' | 'stone' | 'paper' | 'lamp' | 'crowns';

export function wareVoice(card: HTMLElement): WareVoice {
  const stone = card.querySelector<SVGElement>('.stone-art')?.dataset.innate;
  if (stone) {
    if (stone === 'gold' || stone === 'crown') return 'brass';
    if (['mirror', 'moonstone', 'ruby', 'phantom'].includes(stone)) return 'crystal';
    return 'stone';
  }
  const art = card.querySelector<SVGElement>('[data-relic-art]');
  if (!art) return 'paper';
  if (['the-open-book', 'tollbook', 'emerald-ledger', 'undertome', 'the-palimpsest'].includes(art.dataset.relicArt ?? '')) return 'paper';
  if (art.dataset.relicArt === 'perpetuity') return 'lamp';
  if (art.dataset.relicArt === 'twin-crown') return 'crowns';
  // Prefer the specific finish over brass fittings shared by many drawings.
  const materials = new Set(Array.from(art.querySelectorAll<SVGElement>('pattern[data-material]'), p => p.dataset.material));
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
  const art = card.querySelector<SVGElement>('.object .relic-object, .object .stone-art');
  if (!art) return;
  const inspecting = !rank;
  const start = delay + (rank === 'legendary' ? 865 : rank === 'rare' ? 130 : 0);
  const play = (selector: string, frames: Keyframe[], duration: number, offset = 0) => {
    for (const element of art.querySelectorAll<SVGElement>(selector)) {
      for (const old of element.getAnimations()) if (old.id === 'ware-touch') old.cancel();
      element.animate(frames, {
        id: 'ware-touch', duration, delay: start + offset,
      });
    }
  };
  const body = '.obj, .relic-pin, .stone-shadow + g';
  const id = art.dataset.relicArt;
  const coin = id === 'merchants-coin' || id === 'the-ashen-coin';
  const pivot = voice === 'lamp' ? '30px 7px' : coin ? '32px 49px' : '32px 32px';
  const hand = .95 + Math.random() * .1;
  const ease = (i: number) => i === 0 ? 'cubic-bezier(.15,.6,.3,1)' : 'ease-in-out';
  const poses = (angles: number[], origin = pivot) =>
    angles.map((angle, i) => ({ rotate: angle + 'deg', transformOrigin: origin, easing: ease(i) }));

  if (voice === 'lamp') {
    const lamp = swing(21 * hand, 2, pivot);
    play(body, lamp, 1110);
    play('.relic-shadow', lamp, 1110);
    play('.moves', lamp.map(({ rotate }, i) => {
      const t = i / (lamp.length - 1);
      const flutter = Math.sin(t * Math.PI * 11) * (1 - t) ** 2;
      return {
        rotate: -parseFloat(rotate) * 1.24 + 6 * flutter + 'deg',
        scale: `${1 - .16 * flutter} ${1 + .34 * flutter}`,
        filter: `brightness(${1 + .42 * Math.abs(flutter)})`,
      };
    }), 1110, 32);
  } else {
    const turn = (coin ? -61 : voice === 'crystal' ? 32 : voice === 'paper' ? 11 : 23) * hand;
    const lift = inspecting ? -5 : -2;
    const weights = coin ? [0, 1, -.64, .36, -.18, .07, 0] : [0, 1, -.38, .13, 0];
    const duration = (inspecting ? 620 : 490) * (coin ? 1.23 : voice === 'stone' ? 1.12 : 1);
    play(body, weights.map((weight, i) => ({
      easing: ease(i), transformOrigin: pivot,
      translate: `0 ${i === 1 ? lift : 0}px`,
      rotate: `y ${turn * weight}deg`,
      ...(coin ? { transform: `rotate(${weight * 10}deg)` } : {}),
      filter: i === 1 ? 'brightness(1.22)' : 'none',
    })), duration);
    play('.relic-shadow, .stone-shadow', weights.map((weight, i) => ({
      easing: ease(i), transformOrigin: pivot, scale: `${Math.cos(turn * weight * Math.PI / 180)} 1`,
      translate: i === 1 ? '1px 1px' : '0 0',
    })), duration);
    if (id === 'the-pendulum') {
      play('.moves', swing(27 * hand, 1.5, '15.6px 6.6px'), 1260);
      play('.moves .odd', swing(-42 * hand, 2.5, '39.4px 47.9px'), 980, 68);
    } else if (id === 'timekeeper' || id === 'pocket-watch') {
      play('.moves, .watch-hands', poses([0, -8, 28, 24, -3, 0], id === 'timekeeper' ? '32px 37.5px' : '24.6px 40px'), 820);
    } else {
      play('.moves', [0, -13, 9, -4, 0].map((angle, i) => ({ rotate: angle + 'deg', easing: ease(i) })), 540, 55);
    }
    if (voice === 'paper') {
      play(id === 'the-open-book' ? '.book-leaf' : '.obj', [0, 1, -.18, 0].map((w, i) => ({
        transformOrigin: id === 'the-open-book' ? '32px 32px' : '14px 32px',
        transform: `skewY(${-w * 7}deg) scaleX(${1 - w * .18})`,
        filter: `brightness(${1 + w * .22})`, easing: ease(i),
      })), 640, 60);
    }
    if (voice === 'crystal') {
      play('.facet-light', [
        { translate: '-42px 0', opacity: 0 },
        { opacity: .66, offset: .42 },
        { translate: '44px 0', opacity: 0 },
      ], 540, 70);
      play('.stone-shadow + g > g[clip-path], .obj .odd', [
        { filter: 'none' }, { filter: 'brightness(1.75) saturate(1.3)', offset: .31 },
        { filter: 'brightness(.93)', offset: .62 }, { filter: 'none' },
      ], 480, 84);
    }
    if (art.dataset.relicArt === 'ouroboros') play('.odd', swing(28, 2, '30px 21px'), 720, 70);
    if (voice === 'crowns') {
      play('.left-crown', poses([0, -12, 4, -2, 0], '31px 49px'), 500);
      play('.right-crown', poses([0, 15, -6, 2, 0], '33px 49px'), 520, 115);
    }
  }
}
