import { expect, it } from 'vitest';
import { contact } from '../src/workshopAudio';
import { motions, type MotionId } from '../src/art/engraved/motions';

it('picks recorded contacts for individual illustrations, including exceptions to the material', () => {
  expect(contact('relic:satchel', 'brass').sample).toBe('leather');
  expect(contact('relic:the-open-book', 'paper').sample).toBe('leaf');
  expect(contact('relic:the-ninth-bell', 'brass').sample).toBe('pot');
  expect(contact('stock:gold', 'brass').sample).toBe('coins');
  expect(contact('service:polish', 'paper').sample).toBe('cloth');
});

it('keeps each return sound within the motion of the object that produced it', () => {
  for (const id of Object.keys(motions) as MotionId[]) {
    const { returnAt, speed } = contact(id, 'brass');
    expect(returnAt).toBeGreaterThanOrEqual(0);
    expect(returnAt).toBeLessThanOrEqual(motions[id].ms / 1000);
    expect(speed).toBeGreaterThanOrEqual(.66);
    expect(speed).toBeLessThanOrEqual(1.38);
  }
});
