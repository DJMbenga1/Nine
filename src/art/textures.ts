import { INK } from './palette';
import { rand, type Rand } from './rough';

/**
 * Surfaces are painted once, at load, onto small seamless tiles: the grain of
 * the dial, the brush marks in the lacquer, the bench, the felt, the squared
 * paper of the notebook. Each is seeded, so the table looks the same every
 * time you sit down at it.
 */

export type TextureName = 'bone' | 'lacquer' | 'wood' | 'walnut' | 'felt' | 'velvet' | 'label' | 'grid' | 'brass' | 'gilt' | 'umber' | 'tarnish' | 'ivory';

type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number, r: Rand) => void;

function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Draws fn at (x, y) and at every wrapped copy needed so the tile stays seamless. */
function wrap(w: number, h: number, x: number, y: number, reach: number, fn: (x: number, y: number) => void) {
  for (const ox of [-w, 0, w]) {
    for (const oy of [-h, 0, h]) {
      const px = x + ox;
      const py = y + oy;
      if (px < -reach || px > w + reach || py < -reach || py > h + reach) continue;
      fn(px, py);
    }
  }
}

function specks(ctx: CanvasRenderingContext2D, w: number, h: number, r: Rand, count: number, color: string, alpha: [number, number], size: [number, number]) {
  for (let i = 0; i < count; i++) {
    const x = r() * w;
    const y = r() * h;
    const s = size[0] + r() * (size[1] - size[0]);
    ctx.fillStyle = rgba(color, alpha[0] + r() * (alpha[1] - alpha[0]));
    wrap(w, h, x, y, s, (px, py) => ctx.fillRect(px, py, s, s * (0.6 + r() * 0.8)));
  }
}

function blots(ctx: CanvasRenderingContext2D, w: number, h: number, r: Rand, count: number, color: string, alpha: number, size: [number, number]) {
  for (let i = 0; i < count; i++) {
    const x = r() * w;
    const y = r() * h;
    const s = size[0] + r() * (size[1] - size[0]);
    ctx.fillStyle = rgba(color, alpha * (0.4 + r() * 0.6));
    wrap(w, h, x, y, s * 1.3, (px, py) => {
      ctx.beginPath();
      ctx.ellipse(px, py, s, s * (0.5 + r() * 0.5), r() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function fibers(ctx: CanvasRenderingContext2D, w: number, h: number, r: Rand, count: number, color: string, alpha: number, length: number) {
  ctx.lineWidth = 0.6;
  for (let i = 0; i < count; i++) {
    const x = r() * w;
    const y = r() * h;
    const a = r() * Math.PI * 2;
    const l = length * (0.3 + r());
    const bend = (r() - 0.5) * l * 0.6;
    ctx.strokeStyle = rgba(color, alpha * (0.4 + r() * 0.6));
    wrap(w, h, x, y, l, (px, py) => {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + Math.cos(a) * l * 0.5 - Math.sin(a) * bend, py + Math.sin(a) * l * 0.5 + Math.cos(a) * bend, px + Math.cos(a) * l, py + Math.sin(a) * l);
      ctx.stroke();
    });
  }
}

/** Horizontal strokes that wrap: the wobble is periodic across the tile. */
function streaks(ctx: CanvasRenderingContext2D, w: number, h: number, r: Rand, count: number, color: string, alpha: [number, number], width: [number, number], wave: number) {
  for (let i = 0; i < count; i++) {
    const y0 = r() * h;
    const k = 1 + Math.floor(r() * 3);
    const phase = r() * Math.PI * 2;
    const amp = wave * (0.3 + r());
    ctx.strokeStyle = rgba(color, alpha[0] + r() * (alpha[1] - alpha[0]));
    ctx.lineWidth = width[0] + r() * (width[1] - width[0]);
    for (const oy of [-h, 0, h]) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = y0 + oy + Math.sin((x / w) * Math.PI * 2 * k + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
}

const PAINTERS: Record<TextureName, { w: number; h: number; seed: number; paint: Paint }> = {
  bone: {
    w: 384, h: 384, seed: 9,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.bone;
      ctx.fillRect(0, 0, w, h);
      blots(ctx, w, h, r, 26, INK.vellum, 0.16, [30, 90]);
      blots(ctx, w, h, r, 40, INK.gilt, 0.07, [10, 40]);
      specks(ctx, w, h, r, 5200, INK.umber, [0.02, 0.07], [0.5, 1.3]);
      specks(ctx, w, h, r, 260, INK.lacquer, [0.08, 0.2], [0.6, 1.4]);
      fibers(ctx, w, h, r, 90, INK.umber, 0.12, 9);
    },
  },
  lacquer: {
    w: 384, h: 256, seed: 17,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.lacquer;
      ctx.fillRect(0, 0, w, h);
      streaks(ctx, w, h, r, 120, INK.umber, [0.05, 0.16], [0.4, 1.6], 2);
      streaks(ctx, w, h, r, 20, INK.brass, [0.02, 0.05], [0.3, 0.8], 1);
      specks(ctx, w, h, r, 900, INK.umber, [0.08, 0.2], [0.5, 1.1]);
      specks(ctx, w, h, r, 60, INK.gilt, [0.08, 0.22], [0.5, 1]);
    },
  },
  umber: {
    w: 384, h: 256, seed: 23,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.umber;
      ctx.fillRect(0, 0, w, h);
      streaks(ctx, w, h, r, 90, INK.lacquer, [0.08, 0.2], [0.5, 2], 2.5);
      streaks(ctx, w, h, r, 30, INK.vellum, [0.03, 0.06], [0.4, 1], 2);
      specks(ctx, w, h, r, 700, INK.lacquer, [0.08, 0.2], [0.5, 1.2]);
    },
  },
  wood: {
    w: 512, h: 320, seed: 31,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.umber;
      ctx.fillRect(0, 0, w, h);
      streaks(ctx, w, h, r, 34, INK.brass, [0.04, 0.09], [6, 18], 6);
      streaks(ctx, w, h, r, 160, INK.lacquer, [0.1, 0.32], [0.5, 2.2], 7);
      streaks(ctx, w, h, r, 40, INK.vellum, [0.04, 0.1], [0.4, 1], 7);
      for (let i = 0; i < 3; i++) {
        const x = r() * w;
        const y = r() * h;
        for (let ring = 0; ring < 7; ring++) {
          ctx.strokeStyle = rgba(INK.lacquer, 0.22 - ring * 0.02);
          ctx.lineWidth = 1 + r();
          wrap(w, h, x, y, 60, (px, py) => {
            ctx.beginPath();
            ctx.ellipse(px, py, 5 + ring * 6, 2 + ring * 2.2, (r() - 0.5) * 0.2, 0, Math.PI * 2);
            ctx.stroke();
          });
        }
      }
      specks(ctx, w, h, r, 1600, INK.lacquer, [0.05, 0.16], [0.5, 1.4]);
      fibers(ctx, w, h, r, 40, INK.bone, 0.08, 14);
    },
  },
  // The case in the new look (see src/look.ts): umber with brass laid thinly over it, a long warm figure and a fine dark grain.
  walnut: {
    w: 640, h: 360, seed: 37,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.umber;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = rgba(INK.brass, 0.2);
      ctx.fillRect(0, 0, w, h);
      streaks(ctx, w, h, r, 22, INK.brass, [0.05, 0.11], [10, 26], 5);
      streaks(ctx, w, h, r, 130, INK.lacquer, [0.08, 0.22], [0.5, 2], 6);
      streaks(ctx, w, h, r, 26, INK.gilt, [0.03, 0.06], [0.4, 1], 6);
      specks(ctx, w, h, r, 1300, INK.lacquer, [0.05, 0.14], [0.5, 1.3]);
    },
  },
  felt: {
    w: 256, h: 256, seed: 41,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.verdigris;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = rgba(INK.lacquer, 0.66);
      ctx.fillRect(0, 0, w, h);
      blots(ctx, w, h, r, 30, INK.lacquer, 0.12, [16, 50]);
      fibers(ctx, w, h, r, 2600, INK.bone, 0.07, 4);
      fibers(ctx, w, h, r, 2000, INK.lacquer, 0.22, 4);
      specks(ctx, w, h, r, 300, INK.verdigris, [0.2, 0.4], [0.6, 1.4]);
    },
  },
  // The lining of the Workshop's mounts: only the nap, laid clear over whatever color the lining is, so one
  // tile serves every rarity. Crushed patches, a fine dark pile and a little light caught on its tips.
  velvet: {
    w: 256, h: 256, seed: 43,
    paint(ctx, w, h, r) {
      ctx.clearRect(0, 0, w, h);
      blots(ctx, w, h, r, 22, INK.lacquer, 0.16, [18, 60]);
      blots(ctx, w, h, r, 10, INK.bone, 0.035, [20, 50]);
      fibers(ctx, w, h, r, 3200, INK.lacquer, 0.2, 3);
      fibers(ctx, w, h, r, 1400, INK.bone, 0.05, 3);
      specks(ctx, w, h, r, 500, INK.lacquer, [0.1, 0.25], [0.5, 1.2]);
    },
  },
  // The Workshop's labels: card toned from long keeping, darker than the bone of the table's papers, foxed
  // here and there, its fibres showing.
  label: {
    w: 384, h: 256, seed: 47,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.vellum;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = rgba(INK.bone, 0.42);
      ctx.fillRect(0, 0, w, h);
      blots(ctx, w, h, r, 30, INK.vellum, 0.22, [24, 80]);
      blots(ctx, w, h, r, 16, INK.brass, 0.07, [6, 22]);
      blots(ctx, w, h, r, 10, INK.umber, 0.05, [2, 7]);
      specks(ctx, w, h, r, 4200, INK.umber, [0.03, 0.08], [0.5, 1.3]);
      fibers(ctx, w, h, r, 120, INK.umber, 0.14, 10);
    },
  },
  grid: {
    w: 320, h: 320, seed: 53,
    paint(ctx, w, h, r) {
      PAINTERS.bone.paint(ctx, w, h, rand(57));
      const cell = 16;
      for (let i = 0; i < w / cell; i++) {
        const major = i % 5 === 0;
        ctx.strokeStyle = rgba(INK.lapis, major ? 0.26 : 0.13);
        ctx.lineWidth = major ? 0.9 : 0.6;
        const k = 1 + Math.floor(r() * 2);
        const phase = r() * Math.PI * 2;
        const amp = 0.4 + r() * 0.5;
        ctx.beginPath();
        for (let t = 0; t <= h; t += 8) {
          const x = i * cell + 0.5 + Math.sin((t / h) * Math.PI * 2 * k + phase) * amp;
          if (t === 0) ctx.moveTo(x, t);
          else ctx.lineTo(x, t);
        }
        ctx.stroke();
        ctx.beginPath();
        for (let t = 0; t <= w; t += 8) {
          const y = i * cell + 0.5 + Math.sin((t / w) * Math.PI * 2 * k + phase) * amp;
          if (t === 0) ctx.moveTo(t, y);
          else ctx.lineTo(t, y);
        }
        ctx.stroke();
      }
    },
  },
  brass: {
    w: 256, h: 128, seed: 61,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.brass;
      ctx.fillRect(0, 0, w, h);
      streaks(ctx, w, h, r, 140, INK.gilt, [0.05, 0.16], [0.3, 1], 0.6);
      streaks(ctx, w, h, r, 100, INK.umber, [0.05, 0.14], [0.3, 1], 0.6);
      blots(ctx, w, h, r, 8, INK.umber, 0.08, [20, 50]);
      specks(ctx, w, h, r, 300, INK.lacquer, [0.08, 0.2], [0.5, 1]);
    },
  },
  // Brass that has been on the table a long while: browned and clouded unevenly, its old polishing
  // lines still faintly there, and a pit of verdigris here and there. The bezel of the board, in the new look.
  tarnish: {
    w: 320, h: 200, seed: 71,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.brass;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = rgba(INK.umber, 0.3);
      ctx.fillRect(0, 0, w, h);
      blots(ctx, w, h, r, 26, INK.umber, 0.24, [12, 46]);
      blots(ctx, w, h, r, 14, INK.lacquer, 0.1, [8, 30]);
      blots(ctx, w, h, r, 10, INK.gilt, 0.07, [10, 34]);
      streaks(ctx, w, h, r, 70, INK.gilt, [0.03, 0.08], [0.3, 0.8], 0.5);
      streaks(ctx, w, h, r, 60, INK.lacquer, [0.04, 0.1], [0.3, 0.9], 0.5);
      specks(ctx, w, h, r, 90, INK.verdigris, [0.12, 0.3], [0.6, 1.6]);
      specks(ctx, w, h, r, 500, INK.lacquer, [0.06, 0.18], [0.5, 1.1]);
    },
  },
  // The board's face in the new look: ivory, finer than the bone of the papers, with a long grain and
  // only a soft clouding, so the grooves and the board's own history are what the eye finds on it.
  ivory: {
    w: 512, h: 512, seed: 79,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.bone;
      ctx.fillRect(0, 0, w, h);
      blots(ctx, w, h, r, 16, INK.vellum, 0.06, [60, 150]);
      streaks(ctx, w, h, r, 150, INK.vellum, [0.05, 0.13], [0.4, 1.3], 4);
      streaks(ctx, w, h, r, 40, INK.umber, [0.015, 0.04], [0.3, 0.8], 4);
      specks(ctx, w, h, r, 2600, INK.umber, [0.02, 0.06], [0.5, 1.2]);
      specks(ctx, w, h, r, 110, INK.lacquer, [0.05, 0.12], [0.5, 1.1]);
    },
  },
  gilt: {
    w: 256, h: 128, seed: 67,
    paint(ctx, w, h, r) {
      ctx.fillStyle = INK.gilt;
      ctx.fillRect(0, 0, w, h);
      streaks(ctx, w, h, r, 120, INK.bone, [0.08, 0.2], [0.3, 1], 0.6);
      streaks(ctx, w, h, r, 90, INK.brass, [0.1, 0.24], [0.3, 1.2], 0.6);
      specks(ctx, w, h, r, 200, INK.umber, [0.06, 0.16], [0.5, 1]);
    },
  },
};

const cache = new Map<TextureName, string>();

export function texture(name: TextureName): string {
  const hit = cache.get(name);
  if (hit) return hit;
  if (typeof document === 'undefined') return '';
  const spec = PAINTERS[name];
  const canvas = document.createElement('canvas');
  canvas.width = spec.w;
  canvas.height = spec.h;
  // Painted once and read straight back, so it is kept in memory. Safari gives nothing back from a graphics card it cannot use.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '';
  spec.paint(ctx, spec.w, spec.h, rand(spec.seed));
  const url = blobUrl(canvas.toDataURL('image/png'));
  cache.set(name, url);
  return url;
}

/**
 * A short blob: URL for the painted tile. The tiles are hundreds of kilobytes as data URLs, and a
 * custom property holding one makes every element that uses it re-read the whole string each time
 * its style is recalculated. A blob URL is a few dozen characters.
 */
function blobUrl(dataUrl: string): string {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof atob !== 'function') return dataUrl;
  const comma = dataUrl.indexOf(',');
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
}

/** Puts every tile on :root as --tex-name, ready for background-image. */
export function installTextures(root: HTMLElement = document.documentElement): void {
  for (const name of Object.keys(PAINTERS) as TextureName[]) {
    root.style.setProperty(`--tex-${name}`, `url("${texture(name)}")`);
  }
}
