/**
 * The prelude's beats, and the motion timed to them, shared by both editions of the film:
 * film.ts (the painted edition) and film-engraved.ts (the engraved edition). Each draws the same film
 * in its own art, on these beats, so one score fits both. score.py copies the beats from here: change
 * one and change the other.
 */

export const DURATION = 11.2;

// ───────── timing helpers ─────────
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const outCubic = (x: number) => 1 - (1 - x) ** 3;
export const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const inOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
export const outBack = (x: number, k = 1.70158) => 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2;
export const stepT = (t: number, hz: number) => Math.floor(t * hz) / hz;
export const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (seed: number, t: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return lerp(h1(seed * 57.3 + i), h1(seed * 57.3 + i + 1), u) * 2 - 1;
};
/** A stepped flicker in [-1, 1], changing hz times a second. */
export const flick = (seed: number, t: number, hz: number) => h1(seed * 1013 + Math.floor(t * hz)) * 2 - 1;
/** A damped wobble that starts at t0. */
export const wobble = (t: number, t0: number, freq = 22, damp = 6) => (t < t0 ? 0 : Math.exp(-(t - t0) * damp) * Math.sin((t - t0) * freq));

// ───────── the beats ─────────
/** The two lamps catch. */
export const IGNITE = [0.55, 1.05];
/** He comes up from behind the counter, in the dark. */
export const RISE = [1.75, 3.0];
/** His eyes open in the dark. */
export const EYES = 3.0;
/** The Shopkeeper is revealed. */
export const REVEAL = 4.12;
/** The light catches his monocle, then his gold tooth. */
export const GLINT = 5.62;
export const TOOTH = 5.98;
/** The wares burst from the counter. */
export const ERUPT = 6.78;
/** The letters of NINEFOLD, one by one. */
export const LETTER0 = 7.95;
export const LETTER_GAP = 0.075;
export const LAST_LETTER = LETTER0 + 7 * LETTER_GAP;
/** His slip is pinned up, then written out a line at a time. */
export const SLIP = 8.62;
export const WRITE: readonly (readonly [number, number])[] = [[8.8, 9.1], [9.15, 9.72]];
/** The light goes, in three steps. */
export const FADE = 10.75;

export const FLARES = [
  { t: REVEAL, a: 0.6, d: 0.7 },
  { t: ERUPT, a: 0.45, d: 0.6 },
  { t: LAST_LETTER, a: 0.35, d: 0.6 },
];
export const SHAKES = [
  { t: IGNITE[0], a: 5, d: 0.3 },
  { t: IGNITE[1], a: 5, d: 0.3 },
  { t: REVEAL, a: 16, d: 0.5 },
  { t: ERUPT, a: 9, d: 0.45 },
  ...Array.from({ length: 7 }, (_, i) => ({ t: LETTER0 + i * LETTER_GAP + 0.1, a: 2.5, d: 0.15 })),
  { t: LAST_LETTER + 0.1, a: 11, d: 0.45 },
];
export const flare = (t: number) => FLARES.reduce((s, f) => s + (t >= f.t ? f.a * (1 - seg(t, f.t, f.t + f.d)) ** 2 : 0), 0);

// ───────── the light ─────────
/** How far lamp `i` has caught, 0 to 1. */
export function torchLevel(t: number, i: number): number {
  return outCubic(seg(t, IGNITE[i], IGNITE[i] + 0.35));
}
/** How far the light reaches: the room comes up at the reveal. */
export function ambient(t: number): number {
  if (t < REVEAL) return 1;
  if (t < REVEAL + 0.07) return 1.22;
  return 1.5;
}

// ───────── the camera ─────────
/**
 * The camera on the painted film's 1600 × 900 stage: its zoom `s` and the point it looks at, before
 * each film clamps the view to its own room.
 */
export function cameraPath(t: number): { s: number; fx: number; fy: number } {
  let s = 1;
  let fx = 800;
  let fy = 450;
  if (t < 1.6) {
    s = lerp(1, 1.06, seg(t, 0, 1.6));
  } else if (t < REVEAL) {
    const u = inOutSine(seg(t, 1.6, 4.0));
    s = lerp(1.06, 1.4, u);
    fy = lerp(450, 515, u);
  } else if (t < 4.6) {
    const u = outCubic(seg(t, REVEAL, REVEAL + 0.25));
    s = lerp(1.4, 1.12, u);
    fy = lerp(515, 430, u);
  } else if (t < 6.5) {
    const u = inOutCubic(seg(t, 4.6, 6.45));
    s = lerp(1.12, 2.2, u);
    fy = lerp(430, 338, u);
  } else if (t < 6.86) {
    const u = inOutCubic(seg(t, 6.5, 6.84));
    s = lerp(2.2, 1.0, u);
    fy = lerp(338, 450, u);
  } else {
    s = lerp(1.0, 1.035, seg(t, 6.86, DURATION));
  }
  return { s, fx, fy };
}

/** The camera's shake on the beats, in the painted stage's pixels. */
export function shake(t: number): [number, number] {
  let x = 0;
  let y = 0;
  SHAKES.forEach((k, i) => {
    if (t < k.t || t > k.t + k.d) return;
    const a = k.a * (1 - seg(t, k.t, k.t + k.d)) ** 2;
    x += a * noise(i * 3 + 1, t * 38);
    y += a * noise(i * 3 + 2, t * 38);
  });
  return [x, y];
}

// ───────── the Shopkeeper ─────────
/**
 * How far below his place he is: `hidden` behind the counter, up in ticks to `peek` (only his eyes
 * over it), bobbing there, then up to 0 with a leap at the reveal.
 */
export function riseY(t: number, hidden = 600, peek = 212, bob = 2): number {
  if (t < RISE[0]) return hidden;
  if (t < RISE[1]) return lerp(hidden, peek, inOutSine(seg(stepT(t, 12), RISE[0], RISE[1])));
  if (t < REVEAL) return peek + bob * Math.sin(t * 7);
  return lerp(peek, 0, outBack(seg(t, REVEAL, REVEAL + 0.3), 2.2));
}

type Gaze = [number, number, number];
/** Where he looks, from when: x and y each in -1 to 1. */
export const GAZE: Gaze[] = [
  [0, 0, 0.1], [3.28, -1, 0.15], [3.6, 1, 0.15], [3.97, 0, 0.25], [REVEAL, 0, -0.2], [4.6, 0, 0.15],
  [7.05, -0.85, 0.45], [7.45, 0.85, 0.45], [7.85, 0, 0.95], [8.7, 0.1, 0.1],
];
export function gaze(t: number): [number, number] {
  let k = 0;
  while (k + 1 < GAZE.length && GAZE[k + 1][0] <= t) k++;
  const [t0, x, y] = GAZE[k];
  const prev = GAZE[Math.max(0, k - 1)];
  const u = outCubic(seg(t, t0, t0 + 0.12));
  return [lerp(prev[1], x, u), lerp(prev[2], y, u)];
}

/** How far his lids are down: 1 shut, 0.05 wide open. */
export function lid(t: number): number {
  if (t < 3.0) return 1;
  if (t < 3.1) return [1, 0.5, 0.05][Math.min(2, Math.floor((t - 3.0) * 30))];
  const blinks = [[3.8, 0.2], [7.0, 0.1], [10.3, 0.1]];
  for (const [b, d] of blinks) if (t >= b && t < b + d) return 1;
  if (t >= 5.28 && t < 6.5) return 0.36;
  return 0.05;
}
