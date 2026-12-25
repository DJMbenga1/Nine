import type { WareVoice } from './art/engraved/handling';
import { motions, type MotionId } from './art/engraved/motions';
import type { WorkshopSample } from './samples';

const finishes: Record<WareVoice, WorkshopSample> = {
  silver: 'coins', brass: 'click', crystal: 'pot', wood: 'block', bone: 'cover',
  stone: 'step', paper: 'leaf', lamp: 'latch', crowns: 'click',
};
const objects: Partial<Record<MotionId, WorkshopSample>> = {
  'relic:satchel': 'leather', 'relic:bellows': 'leather', 'relic:three-pockets': 'cloth',
  'relic:the-worn-sandal': 'step', 'relic:the-silver-purse': 'coins', 'relic:the-ashen-coin': 'coins',
  'relic:the-winged-sandals': 'leather',
  'relic:the-dividend': 'coins', 'relic:ferryman': 'coins', 'relic:the-black-key': 'latch',
  'relic:vault': 'latch', 'relic:the-unclosed-door': 'creak', 'relic:the-ninth-bell': 'pot',
  'relic:the-inkwell': 'pot', 'relic:the-pendulum': 'click', 'relic:pocket-watch': 'click',
  'relic:the-open-book': 'leaf', 'relic:undertome': 'cover', 'relic:the-rosetta-stone': 'cover',
  'relic:the-empty-seat': 'creak', 'relic:empty-sleeve': 'cloth',
  'service:polish': 'cloth', 'service:carve': 'block', 'service:cull': 'latch',
  'stock:gold': 'coins', 'stock:phantom': 'cloth',
};

// The timing and pitch of a second contact follow the item's own recoil.
export function contact(id: MotionId, voice: WareVoice) {
  const { ms, beats } = motions[id];
  const first = beats[1];
  const impact = beats.slice(2).findIndex(p => p.y >= 0 || p.roll * first.roll < 0);
  const speed = 1.14 - (ms - 480) / 1800 + first.roll / 170 + first.y / 95;
  return {
    sample: objects[id] ?? finishes[voice],
    speed: Math.max(.66, Math.min(1.38, speed)),
    returnAt: impact < 0 ? 0 : (impact + 1) * ms / (beats.length - 1) / 1000,
  };
}

// A die has more weight than a thin stencil, even though both are brass.
// Keep the material's intervals while moving ordinary wares down the scale.
function register(id: MotionId | undefined, voice: WareVoice, relic: boolean) {
  if (relic) return voice === 'crystal' || voice === 'silver' ? .82 : .94;
  switch (voice) {
    case 'brass':
      if (id?.startsWith('stone:')) return .31;
      if (id?.startsWith('engraving:')) return .41;
      return .36;
    case 'crystal': case 'silver': return .21;
    case 'lamp': case 'crowns': return .27;
    case 'bone': return .54;
    case 'paper': return id?.startsWith('mastery:') ? .48 : .36;
    default: return .91;
  }
}

// Each item keeps its own weight, with a slightly different touch each time.
// A quick sweep of the stand plays more quietly than an isolated inspection.
export function createInspection() {
  const previous = new Map<MotionId, number>();
  const variations = [.943, .981, 1.019, 1.057];
  let last = -Infinity;
  return (voice: WareVoice, id: MotionId | undefined, action: 'hover' | 'select', now: number) => {
    const relic = !!id?.startsWith('relic:');
    const hit = id && contact(id, voice);
    // The die meets the bench on its flat face. Stencils keep the finer click.
    if (hit && id.startsWith('stone:')) hit.sample = 'cover';
    const speed = hit?.speed ?? 1;
    const recent = id && previous.get(id);
    const count = variations.length - (recent === undefined ? 0 : 1);
    let index = Math.floor(Math.random() * count);
    if (recent !== undefined && index >= recent) index++;
    if (id) previous.set(id, index);
    const variation = variations[index];
    const weight = 1 + (speed - 1) * .55;
    const select = action === 'select';
    const spacing = Math.min(1, (now - last) / .42);
    last = now;
    return {
      hit, select,
      gain: (select ? .45 : .19) * (.68 + .32 * spacing),
      rate: (relic ? speed : .74 * weight) * variation,
      tuning: register(id, voice, relic) * weight * Math.sqrt(variation),
      cutoff: (relic ? 3000 : 1380) * (select ? 1 : .86) * variation,
      decay: (select ? .73 : .5) / variation,
    };
  };
}
