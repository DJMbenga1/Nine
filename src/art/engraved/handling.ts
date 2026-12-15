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
  if (art.dataset.relicArt === 'perpetuity') return 'lamp';
  if (art.dataset.relicArt === 'twin-crown') return 'crowns';
  // Prefer the specific finish over brass fittings shared by many drawings.
  const materials = new Set(Array.from(art.querySelectorAll<SVGElement>('pattern[data-material]'), p => p.dataset.material));
  if (materials.has('silver')) return 'silver';
  if (materials.has('wood')) return 'wood';
  if (['glass', 'ruby', 'sapphire', 'emerald'].some(m => materials.has(m))) return 'crystal';
  return materials.has('bone') && !materials.has('brass') ? 'bone' : 'brass';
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
        id: 'ware-touch', duration, delay: start + offset, easing: 'cubic-bezier(.3,0,.24,1)',
      });
    }
  };
  const body = '.obj, .relic-pin, .stone-shadow + g';
  const pivot = voice === 'lamp' ? '30px 7px' : '32px 32px';
  const poses = (angles: number[], origin = pivot) =>
    angles.map(angle => ({ rotate: angle + 'deg', transformOrigin: origin }));

  if (voice === 'lamp') {
    const swing = poses([0, 16, -12, 8, -4, 2, 0]);
    play(body, swing, 1110);
    play('.relic-shadow', swing, 1110);
    play('.moves', [0, -26, 18, -12, 9, -8, 12, -5, 0].map((angle, i) => ({
      rotate: angle + 'deg', scale: i === 0 || i === 8 ? '1' : i % 2 ? '.82 1.34' : '1.16 .8',
      filter: i % 2 ? 'brightness(1.4) saturate(1.6)' : 'none',
    })), 1110);
  } else {
    const turn = voice === 'silver' ? -57 : voice === 'crystal' ? 32 : 23;
    const lift = inspecting ? -5 : -2;
    const weights = [0, 1, -.38, .13, 0];
    const duration = inspecting ? 620 : 490;
    play(body, weights.map((weight, i) => ({
      transformOrigin: pivot,
      translate: `0 ${i === 1 ? lift : 0}px`,
      rotate: `y ${turn * weight}deg`,
      filter: i === 1 ? 'brightness(1.22)' : 'none',
    })), duration);
    play('.relic-shadow, .stone-shadow', weights.map((weight, i) => ({
      transformOrigin: pivot, scale: `${Math.cos(turn * weight * Math.PI / 180)} 1`,
      translate: i === 1 ? '1px 1px' : '0 0',
    })), duration);
    play('.moves', [0, -13, 9, -4, 0].map(angle => ({ rotate: angle + 'deg' })), 540, 55);
    if (art.dataset.relicArt === 'ouroboros') play('.odd', poses([0, 22, -18, 12, -6, 2, 0], '30px 21px'), 720, 70);
    if (voice === 'crowns') {
      play('.left-crown', poses([0, -12, 4, -2, 0], '31px 49px'), 500);
      play('.right-crown', poses([0, 15, -6, 2, 0], '33px 49px'), 520, 115);
    }
  }
}
