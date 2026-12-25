import { describe, expect, it } from 'vitest';
import { cabinetIds } from '../src/found';
import { denTray, relicTray } from '../src/relictray';
import { boardOf } from '../src/game/board';
import { circlePlacement, createRun } from '../src/game/game';
import { inkMarkup, ridePath, shortWay, turnLine, turnPreviewMarkup } from '../src/ringview';
import { arrange, asOrdinary, stone } from './helpers';

describe('the cabinet', () => {
  it('shows six of each, and the hidden pair only when the address asks', () => {
    expect(cabinetIds('').boards).toHaveLength(6);
    expect(cabinetIds('?debug').devices).toHaveLength(6);
    expect(cabinetIds('?found').boards.at(-1)).toBe('firmament');
    expect(cabinetIds('?found').devices.at(-1)).toBe('scribe');
  });
});

describe('the rings as they are drawn', () => {
  it('turns the short way round', () => {
    expect([[0, 1], [1, 0], [7, 0], [0, 7], [3, 3]].map(([a, b]) => shortWay(a, b))).toEqual([1, -1, 1, -1, 0]);
  });

  it('carries a stone along its circle, from where it was to where it is', () => {
    const was = boardOf('firmament').points[0];
    const now = boardOf('firmament', [1, 0, 0]).points[0];
    const path = ridePath(now, 1);
    expect(now.x + path[0].x).toBeCloseTo(was.x);
    expect(now.y + path[0].y).toBeCloseTo(was.y);
    expect(Math.hypot(path.at(-1)!.x, path.at(-1)!.y)).toBeCloseTo(0);
    const radius = Math.hypot(now.x - 50, now.y - 50);
    for (const { x, y } of path) expect(Math.hypot(now.x + x - 50, now.y + y - 50)).toBeCloseTo(radius);
  });

  it('says which ring turns, and shows only the stones that ride it', () => {
    expect(turnLine({ ring: 1, direction: -1 })).toBe('The middle ring turns counterclockwise.');
    expect(turnLine({ ring: 0, direction: 1 }, true)).toBe('The outer ring turned clockwise.');
    const board = Array.from({ length: 24 }, (_, i) => (i === 1 || i === 9 ? stone({ id: `s${i}`, color: 'red' }) : null));
    expect(turnPreviewMarkup({ ring: 0, direction: 1, turns: [1, 0, 0], board }).match(/<i /g)).toHaveLength(1);
  });

  it('numbers ink by the placements left until it is drawn', () => {
    const html = inkMarkup([{ pos: 3, color: 'blue', in: 1 }, { pos: 5, color: 'red', in: 3 }], boardOf('classic').points);
    expect(html).toContain('ink-mark due" data-pos="3"');
    expect(html).toContain('<b>3</b>');
  });
});

describe('the choices offered', () => {
  const firmament = () => {
    const state = arrange(asOrdinary(createRun(7, { board: 'firmament', instrument: 'scribe', challenges: false })), { auspices: [], target: 1e9 });
    state.targetExact = '1000000000';
    return state;
  };

  it('lets only a wild stone choose its ring', () => {
    const state = firmament();
    state.hand = [stone({ id: 'plain', color: 'red' }), stone({ id: 'wild', color: 'prismatic' })];
    const rings = (at: number) => JSON.stringify(relicTray(state, null, at) ?? '').match(/"relic":"ring"/g)?.length ?? 0;
    expect(rings(0)).toBe(0);
    expect(rings(1)).toBe(4);
  });

  it('sets the strip out between Measures, and numbers what is circled', () => {
    const marks = [1, 2, 3, 4, 5].map((pos) => ({ pos, color: 'red' as const }));
    const state = { ...firmament(), phase: 'shop' as const, shop: {} as never, strip: { marks, chosen: [0, 1, 2] } };
    const strip = denTray(state, null)!.strip;
    expect(strip.length).toBe(5);
    expect(strip.slice(0, 4).map((mark) => mark.order)).toEqual([1, 2, 3, null]);
    const next = circlePlacement(circlePlacement(state, 0), 3);
    expect(denTray(next, null)!.strip.slice(0, 4).map((mark) => mark.order)).toEqual([null, 1, 2, 3]);
  });
});
