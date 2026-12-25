import { expect, it } from 'vitest';
import { contact, createInspection } from '../src/workshopAudio';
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

it('keeps all ordinary wares low, including brass and crystal shared with relics', () => {
  const inspect = createInspection();
  for (const id of Object.keys(motions) as MotionId[]) {
    if (id.startsWith('relic:')) continue;
    for (const voice of ['brass', 'crystal', 'paper'] as const) {
      const touch = inspect(voice, id, 'select', 0);
      expect(touch.rate).toBeLessThan(1);
      expect(touch.cutoff).toBeLessThan(1500);
      if (voice === 'brass') expect(touch.tuning * 740).toBeLessThan(400);
      if (voice === 'crystal') expect(touch.tuning * 1568).toBeLessThan(420);
    }
  }
  expect(inspect('brass', 'stone:golden', 'select', 1).hit?.sample).toBe('cover');
  expect(inspect('brass', 'engraving:gilded', 'select', 2).hit?.sample).toBe('click');
  expect(inspect('brass', 'relic:pocket-watch', 'select', 3).tuning * 740).toBeGreaterThan(550);
});

it('varies repeat touches per object and softens a sweep without losing a quick selection', () => {
  const inspect = createInspection();
  const brush = inspect('crystal', 'stock:ruby', 'hover', 0);
  const sweep = inspect('paper', 'service:dye', 'hover', .21);
  const select = inspect('paper', 'service:dye', 'select', .25);
  expect(sweep.gain).toBeLessThan(brush.gain);
  expect(select.gain).toBeGreaterThan(brush.gain);
  expect(select.decay).toBeGreaterThan(sweep.decay);
  let last = brush;
  for (let i = 1; i <= 40; i++) {
    const next = inspect('crystal', 'stock:ruby', 'hover', i);
    expect(next.gain).toBe(brush.gain);
    expect(next.rate).not.toBe(last.rate);
    expect(next.tuning).not.toBe(last.tuning);
    expect(next.hit).toEqual(brush.hit);
    last = next;
  }
});
