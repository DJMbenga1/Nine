import { afterAll, describe, expect, it, vi } from 'vitest';
import { tallyAngle } from '../src/art/gauges';
import { nextId, polygon } from '../src/art/rough';
import { onBezel, stoneSvg } from '../src/art/stones';
import { INTRINSIC_DEFS, INTRINSIC_IDS } from '../src/game/intrinsic';
import { needleRatio, ratioExact } from '../src/game/points';
import type { Color, Rarity, StoneType } from '../src/game/types';

// The sources as written: Vitest hands a stylesheet import over empty, and the project carries no Node types.
const { readFileSync } = await import('node:fs' as string);
const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

type Pt = { x: number; y: number };
const num = /-?\d+(?:\.\d+)?/g;
const points = (d: string): Pt[] => {
  const n = (d.match(num) ?? []).map(Number);
  const out: Pt[] = [];
  for (let i = 0; i + 1 < n.length; i += 2) out.push({ x: n[i], y: n[i + 1] });
  return out;
};
const middle = (pts: Pt[]): Pt => ({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length });

/**
 * How far a point lies outside the prismatic stone's outline at a scale (negative inside), worked
 * out apart from the drawing: a Reuleaux triangle is the overlap of three disks, each centred on a
 * corner with the side for its radius, so a point is inside when no corner is further than that.
 */
function outside(p: Pt, scale: number): number {
  const R = 24.5 * scale;
  const side = R * Math.sqrt(3);
  return Math.max(...polygon(32, 33.5, R, 3, -90).map((c) => Math.hypot(p.x - c.x, p.y - c.y))) - side;
}

const CUTS: StoneType[] = ['golden', 'ruby', 'sapphire', 'emerald'];

/** The bezel's marks as one look draws them, read back out of the stone's markup. */
function bezelMarks(draw: typeof stoneSvg, rarity: Rarity) {
  const svg = draw({ id: `prism-${rarity}`, color: 'prismatic', type: 'golden', intrinsic: 'mirror', rarity, enhancements: CUTS.slice(1), baseValue: 38 });
  const beadGroup = svg.match(/stroke-width="0\.45">((?:<path d="[^"]+"\/>)+)<\/g>/)?.[1] ?? '';
  const beads = [...beadGroup.matchAll(/d="([^"]+)"/g)].map((m) => middle(points(m[1])));
  const strokes = (re: RegExp) => [...(svg.match(re)?.[1] ?? '').matchAll(/M([^ML]+)L([^ML]+)/g)].map((m) => [points(m[1])[0], points(m[2])[0]]);
  const mill = strokes(/<path d="([^"]+)" stroke="[^"]+" stroke-width="0\.7" fill="none" opacity="0\.75"\/>/);
  const notches = strokes(/<path d="([^"]*)" fill="none" stroke="[^"]+" stroke-width="1\.1" stroke-linecap="round" opacity="0\.8"\/>/);
  const hallmarks = [...svg.matchAll(/<g class="hallmark"><path d="([^"]+)"/g)].map((m) => middle(points(m[1])));
  const rays = (svg.match(/class="legend-rays" d="([^"]+)"/)?.[1] ?? '').split('M').filter(Boolean).map((ray) => {
    const pts = points(ray);
    return { base: [pts[0], pts[4]], tip: pts[2] };
  });
  return { beads, mill, notches, hallmarks, rays };
}

function checkPrismaticBezel(draw: typeof stoneSvg) {
  const uncommon = bezelMarks(draw, 'uncommon');
  expect(uncommon.beads).toHaveLength(12);
  for (const bead of uncommon.beads) {
    expect(outside(bead, 1), `bead at ${bead.x},${bead.y}`).toBeLessThan(0);
    expect(outside(bead, 0.78), `bead at ${bead.x},${bead.y}`).toBeGreaterThan(0);
  }
  // Growth: base value 38 cuts all fourteen notches, every one into the brass.
  expect(uncommon.notches).toHaveLength(14);
  for (const ends of uncommon.notches) for (const end of ends) {
    expect(outside(end, 1), `notch end at ${end.x},${end.y}`).toBeLessThan(0);
    expect(outside(end, 0.78), `notch end at ${end.x},${end.y}`).toBeGreaterThan(0);
  }
  // Hallmarks are struck into the brass: their middles lie on it, never off the stone.
  expect(uncommon.hallmarks).toHaveLength(4);
  for (const mark of uncommon.hallmarks) {
    expect(outside(mark, 1), `hallmark at ${mark.x},${mark.y}`).toBeLessThan(0);
    expect(outside(mark, 0.78), `hallmark at ${mark.x},${mark.y}`).toBeGreaterThan(0);
  }
  const rare = bezelMarks(draw, 'rare');
  expect(rare.mill).toHaveLength(34);
  for (const ends of rare.mill) for (const end of ends) {
    expect(outside(end, 1), `milling at ${end.x},${end.y}`).toBeLessThan(0);
    expect(outside(end, 0.78), `milling at ${end.x},${end.y}`).toBeGreaterThan(0);
  }
  // The sunburst stands out from behind the rim, as far past it as a round stone's does.
  const legendary = bezelMarks(draw, 'legendary');
  expect(legendary.rays).toHaveLength(16);
  for (const ray of legendary.rays) {
    for (const base of ray.base) expect(Math.abs(outside(base, 1)), `ray base at ${base.x},${base.y}`).toBeLessThan(1);
    expect(outside(ray.tip, 1), `ray tip at ${ray.tip.x},${ray.tip.y}`).toBeGreaterThan(2.5);
  }
}

describe('K166: a prismatic stone keeps its bezel marks on its own rounded-triangle rim', () => {
  it('every other body keeps the distances it is given', () => {
    for (const color of ['red', 'blue', 'green'] as Color[]) {
      for (let deg = 0; deg < 360; deg += 7) for (const at of [19.8, 21.4, 22.2, 23, 25.5, 31.5]) {
        expect(onBezel(color, (deg * Math.PI) / 180, at)).toBe(at);
      }
    }
  });

  it('the prismatic body carries the round brass onto its own, bearing by bearing', () => {
    for (let deg = 0; deg < 360; deg += 5) {
      const a = (deg * Math.PI) / 180;
      const at = (r: number): Pt => ({ x: 32 + Math.cos(a) * onBezel('prismatic', a, r), y: 32 + Math.sin(a) * onBezel('prismatic', a, r) });
      expect(Math.abs(outside(at(19.5), 0.78)), `inner edge at ${deg}`).toBeLessThan(1e-9);
      expect(Math.abs(outside(at(25), 1)), `outer edge at ${deg}`).toBeLessThan(1e-9);
      expect(onBezel('prismatic', a, 31.5) - onBezel('prismatic', a, 25)).toBeCloseTo(6.5, 9);
    }
  });

  it('beads, milling, notches, hallmarks and the sunburst sit on the brass in the new look', () => {
    checkPrismaticBezel(stoneSvg);
  });

  describe('and in the earlier look', () => {
    afterAll(() => {
      vi.unstubAllGlobals();
      vi.resetModules();
    });

    it('beads, milling, notches, hallmarks and the sunburst sit on the brass there too', async () => {
      vi.stubGlobal('location', { search: '?look=old' });
      vi.resetModules();
      const look = await import('../src/look');
      expect(look.LOOK_NEW).toBe(false);
      const old = await import('../src/art/stones');
      checkPrismaticBezel(old.stoneSvg);
    });
  });
});

describe('K167: the tally needle runs on past the flag into the overload zone', () => {
  const flag = tallyAngle(1);

  it('reads score over target without stopping at the target', () => {
    expect(needleRatio('500', '1000')).toBe(ratioExact('500', '1000'));
    expect(needleRatio('1000', '1000')).toBe(1);
    expect(needleRatio('2000', '1000')).toBe(2);
    expect(needleRatio('3000', '1000')).toBe(2.5);
    expect(needleRatio(0, 1000)).toBe(0);
    expect(needleRatio(5, 0)).toBe(1);
    expect(needleRatio(`9${'0'.repeat(400)}`, '7')).toBe(2.5);
    expect(ratioExact('3000', '1000')).toBe(1);
  });

  it('an overshooting score swings the needle past the flag, and the zone ends at two and a half', () => {
    expect(tallyAngle(needleRatio('1500', '1000'))).toBeGreaterThan(flag);
    expect(tallyAngle(needleRatio('2000', '1000'))).toBeGreaterThan(tallyAngle(needleRatio('1500', '1000')));
    expect(tallyAngle(needleRatio('2500', '1000'))).toBe(90);
    expect(tallyAngle(needleRatio('9000', '1000'))).toBe(90);
  });

  it('every needle the view sets is driven by the unclamped reading', () => {
    const view = read('src/view.ts');
    const needles = view.match(/tallyAngle\(ratio\)/g) ?? [];
    expect(needles.length).toBeGreaterThan(0);
    expect(view.match(/const ratio = needleRatio\(/g)?.length).toBe(needles.length);
    expect(view).not.toMatch(/ratioExact\(/);
  });
});

describe('K168: generated SVG ids never take an id the page writes itself', () => {
  /** Every id written literally into the page's markup. */
  const pageIds = (): Set<string> => {
    const files = ['index.html', 'bible.html', 'press.html', 'src/view.ts', 'src/omenview.ts', 'src/bible.ts'];
    const ids = new Set<string>();
    for (const file of files) for (const m of read(file).matchAll(/\bid="([A-Za-z][\w-]*)"/g)) ids.add(m[1]);
    return ids;
  };
  /** The count a generated id carries, whichever way it is spelled. */
  const countIn = (id: string, prefix: string) => parseInt(id.slice(id.lastIndexOf(prefix) + prefix.length).replace(/^-/, ''), 36);

  it("the stone drawn at the count that once spelled 'score' clips to an id of its own", () => {
    let count = countIn(nextId('probe'), 'probe');
    expect(count).toBeLessThan(32089);
    while (count < 32089) count = countIn(nextId('probe'), 'probe');
    const svg = stoneSvg({ id: 'ware', color: 'red', type: 'golden', intrinsic: 'stone' });
    const clips = [...svg.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
    expect(clips).toHaveLength(2);
    expect(clips).not.toContain('score');
    for (const clip of clips) expect(pageIds().has(clip)).toBe(false);
    expect(svg).not.toContain('url(#score)');
  });

  it('no prefix in use spells the odometer, the screen or any other static id', async () => {
    const page = pageIds();
    expect(page.has('score')).toBe(true);
    // A fresh count from one, past the 32090th id, which a bare 'sc' turned into 'score'.
    vi.resetModules();
    const fresh = await import('../src/art/rough');
    const clashes: string[] = [];
    for (let i = 0; i < 40000; i++) {
      const id = fresh.nextId('sc');
      if (page.has(id)) clashes.push(id);
    }
    expect(clashes).toEqual([]);
    for (const prefix of ['sc', 'ss', 'mg', 'sky', 'plate', 'ih', 'pale', 'moth', 'rdg']) {
      expect(fresh.nextId(prefix)).toMatch(new RegExp(`^nf-${prefix}-[0-9a-z]+$`));
    }
    vi.resetModules();
  });
});

describe('K169: the art bible names the figure of every nature', () => {
  const memo = read('src/bible.ts').match(/<h3>Natures, inlaid in ivory<\/h3>[\s\S]*?<p class="memo dark">([^<]+)<\/p>/)?.[1] ?? '';

  it('lists each nature by name, and the Pearl as a pearl', () => {
    expect(memo).toContain('inlaid in ivory');
    for (const id of INTRINSIC_IDS.filter((id) => id !== 'stone')) expect(memo, id).toContain(INTRINSIC_DEFS[id].name);
    expect(memo).not.toContain('cut gem');
    expect(memo).toMatch(/pearl laid down in layers for the Pearl/);
    expect(memo).toMatch(/dark recess for Void/);
    expect(memo).toMatch(/dark disk in its corona for the Eclipse/);
  });

  it('names the figure the stones above it show, in either look', () => {
    // The new look, the default, gives the Trickster a half-mask and Mirror a hand-glass in place of
    // their signs; the memo follows the look the page is drawn in.
    const bible = read('src/bible.ts');
    expect(memo).toContain('${trickster} for the Trickster');
    expect(memo).toContain('${mirror} for Mirror');
    expect(bible).toContain("const trickster = LOOK_NEW ? 'a half-mask' : 'two serpents';");
    expect(bible).toContain("const mirror = LOOK_NEW ? 'a hand-glass' : 'a shape and its reflection';");
    const stones = read('src/art/stones.ts');
    expect(stones).toMatch(/\* {3}Trickster {2}[^\n]*half-mask/);
    expect(stones).toMatch(/\* {3}Mirror {5}a hand-glass/);
  });

  it('the notes beside the drawings agree with the bible', () => {
    const stones = read('src/art/stones.ts');
    const sigils = read('src/art/sigils.ts');
    expect(stones).not.toMatch(/a cut gem/);
    expect(sigils).not.toMatch(/an eclipse for void/);
  });
});
