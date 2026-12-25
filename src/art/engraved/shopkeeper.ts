import type { MotionId } from './motions';

// Brief expressions take precedence over a line of dialogue, then the speaking
// face is visible again. Never change the mood or speech timer itself.
const reactions: Partial<Record<MotionId, [string, number, number]>> = {
  'relic:perpetuity': ['grin', -5, -6],
  'relic:the-last-word': ['smirk', 6, -2],
  'relic:the-returning-note': ['o', -7, 1],
  'relic:trinity': ['grin', 3, -5],
  'relic:the-phoenix': ['o', -3, -9],
  'relic:last-rites': ['flat', 4, 5],
  'relic:cabinet': ['smirk', -4, -4],
  'relic:timekeeper': ['flat', -6, 3],
  'relic:colorblind': ['o', 5, -3],
  'relic:devils-contract': ['smirk', 7, 4],
  'relic:the-invisible-thread': ['o', 7, 2],
  'relic:the-living-board': ['grin', 5, -7],
  'relic:the-empty-seat': ['flat', -4, 6],
  'relic:the-alchemical-marriage': ['grin', -6, 2],
  'relic:the-inverted-world': ['o', -8, -4],
  'relic:the-crooked-rule': ['smirk', -8, 2],
  'relic:the-great-transmutation': ['grin', 4, -9],
  'stock:phantom': ['o', -5, -7],
  'stock:eternal': ['smirk', 3, -6],
  'stock:eclipse': ['flat', 5, -4],
};

function act(root: ParentNode, part: string, frames: Keyframe[], duration: number, delay = 0) {
  const node = root.querySelector(part);
  if (!node) return;
  for (const old of node.getAnimations()) if (old.id === 'keeper-gesture') old.cancel();
  node.animate(frames, { id: 'keeper-gesture', duration, delay, easing: 'ease-in-out' });
}

export function react(root: ParentNode, subject: MotionId | 'regret' | 'sale') {
  const keeper = root.querySelector('.eg-keeper');
  if (!keeper) return;
  const [face, angle, lift] = subject === 'regret' ? ['flat', -4, 7] as const
    : subject === 'sale' ? ['grin', 3, 5] as const : reactions[subject] ?? ['o', 4, -5];
  const wait = subject === 'regret' ? 0 : subject === 'sale' ? 140 : 435;
  const duration = subject === 'regret' ? 600 : 970;
  const surprise = face === 'o';
  act(keeper, '.mien', [{}, { rotate: angle + 'deg', translate: '0 ' + lift + 'px', offset: .39 },
    { rotate: angle * .72 + 'deg', translate: '0 ' + lift * .5 + 'px', offset: .71 }, {}], duration, wait);
  for (const side of ['left', 'right']) {
    const y = face === 'flat' ? 3 : surprise || side === 'left' ? -7 : -3;
    act(keeper, '.brow.' + side, [{}, { translate: '0 ' + y + 'px', offset: .32 }, {}], duration, wait + (side === 'left' ? 0 : 65));
  }
  for (const mouth of ['flat', 'grin', 'smirk', 'o']) {
    const display = face === mouth ? 'inline' : 'none';
    act(keeper, '.m-' + mouth, [{ display }, { display }], duration * .7, wait + 50);
  }
}

export function habit(keeper: Element, polish: boolean) {
  const duration = polish ? 1650 : 1210;
  // The pointing finger starts at (322,134) in the keeper's viewBox.
  const reach = polish ? '-106px 19px' : '-77px -44px';
  act(keeper, '.arm-point', [{}, { translate: reach, rotate: '0deg', offset: .32 },
    { translate: polish ? '-114px 14px' : '-73px -50px', rotate: '0deg', offset: .46 },
    { translate: reach, rotate: '0deg', offset: .63 }, {}], duration);
  if (polish) {
    act(keeper, '.monocle', [{}, { translate: '-3px 2px', rotate: '-6deg' },
      { translate: '2px -2px', rotate: '4deg' }, {}], 640, 480);
    act(keeper, '.lens-glint', [{ opacity: 0 }, { opacity: .9 }, { opacity: 0 }], 490, 830);
  } else {
    act(keeper, '.hat', [{}, { translate: '0 -6px', rotate: '-5deg' }, { rotate: '2deg' }, {}], 640, 310);
  }
}
