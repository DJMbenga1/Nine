/**
 * The prelude's beats, and the motion timed to them, shared by both editions of the film:
 * film.ts (the painted edition) and film-engraved.ts (the engraved edition). Each draws the same film
 * in its own art, on these beats, so one score fits both. Motion is given in the painted stage's terms
 * (its 1600 × 900 pixels, or the Shopkeeper's own 320-wide measure, which both films draw him in), and
 * each film only scales it to its own units. score.py copies the beats from here: change one and
 * change the other.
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
/** The camera comes to rest after its whip out from his face. */
export const SETTLED = 6.86;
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
  } else if (t < SETTLED) {
    const u = inOutCubic(seg(t, 6.5, 6.84));
    s = lerp(2.2, 1.0, u);
    fy = lerp(338, 450, u);
  } else {
    s = lerp(1.0, 1.035, seg(t, SETTLED, DURATION));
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

/** Which eye's lid at t: the right one follows the left a frame behind. */
export const lidOf = (t: number, left: boolean) => lid(t - (left ? 0 : 0.03));

/** His sway once he is up, in degrees about his feet. */
export const rock = (t: number) => (t > REVEAL ? 1.3 * Math.sin(((t - REVEAL) / 3.8) * Math.PI * 2) : 0);

/**
 * His brows, in his figure's units (both films draw him 320 across): up in delight at the reveal, then
 * arched at the grin, the left more than the right. How far each is lifted, and turned in degrees.
 */
export function brow(t: number, left: boolean): { dy: number; deg: number } {
  const up = t < REVEAL ? 0 : lerp(0, -10, outBack(seg(t, REVEAL, REVEAL + 0.2), 3)) * (1 - 0.45 * seg(t, REVEAL + 0.3, REVEAL + 0.7));
  const arch = t < 5.28 ? 0 : outBack(seg(t, 5.28, 5.45), 2.5) * (1 - seg(t, 6.6, 6.9) * 0.5);
  return left ? { dy: up - 6 * arch, deg: -5 * arch } : { dy: up - 4 * arch, deg: 6 * arch };
}

/** How wide his grin is, 1 at rest: it widens just before the monocle catches the light. */
export const grin = (t: number) => 1 + 0.16 * (t < 5.2 ? 0 : outBack(seg(t, 5.2, 5.42), 2.5));

/** His hat: stretched by the leap and hopping at the wares and the title (its height, 1 at rest), and tipping in ticks (degrees). */
export const hatStretch = (t: number) => 1 + 0.32 * wobble(t, REVEAL, 20, 5) + 0.18 * wobble(t, ERUPT, 24, 6) + 0.14 * wobble(t, LAST_LETTER + 0.05, 24, 6);
export const hatTilt = (t: number) => -2.5 * (Math.floor(t / 1.27) % 2);

/** His head's tilt in degrees about his neck: a bob in ticks, and a nod as he speaks. */
export function headTilt(t: number): number {
  const bob = 1.3 * Math.sin((stepT(t, 4 / 3.8) / 3.8) * Math.PI * 2);
  const speak = -3.5 * outCubic(seg(t, 8.65, 8.85));
  return bob + speak;
}

/** The light caught on his monocle and his odd tooth: when, on which, and how large in his figure's units. */
export const GLINTS: readonly { t: number; on: 'monocle' | 'tooth'; size: number }[] = [
  { t: GLINT, on: 'monocle', size: 34 },
  { t: TOOTH, on: 'tooth', size: 16 },
  { t: ERUPT + 0.35, on: 'monocle', size: 22 },
  { t: LAST_LETTER + 0.1, on: 'monocle', size: 26 },
];
/** A glint at t: its size and its turn in degrees, or null while it is not showing. */
export function glintAt(t: number, g: { t: number; size: number }): { s: number; deg: number } | null {
  const u = seg(t, g.t, g.t + 0.42);
  if (u <= 0 || u >= 1) return null;
  return { s: g.size * Math.sin(u * Math.PI), deg: u * 90 };
}

/**
 * The light floods the stage for a frame or two: at the reveal, then half as much, and as the last
 * letter lands. Which of the three it is at t, or -1; each film says how strong each one is.
 */
export function flash(t: number): number {
  if (t >= REVEAL && t < REVEAL + 0.034) return 0;
  if (t >= REVEAL + 0.034 && t < REVEAL + 0.1) return 1;
  if (t >= LAST_LETTER + 0.1 && t < LAST_LETTER + 0.167) return 2;
  return -1;
}

/** How far the light has gone at the end, in three steps. */
export const fadeStep = (t: number) => (t < FADE ? 0 : t < FADE + 0.1 ? 0.33 : t < FADE + 0.2 ? 0.66 : 1);

/** How much of him is still the dark's silhouette at the reveal, in steps: all of him, two thirds, a third, none. */
export const silStep = (t: number) => (t < REVEAL + 0.02 ? 1 : t < REVEAL + 0.09 ? 0.66 : t < REVEAL + 0.16 ? 0.33 : 0);

/** Lamp i's flame across and up, 1 at rest: it catches with an overshoot, swells on the flares and flickers in steps. */
export function flame(t: number, i: number): [number, number] {
  const fl = flare(t);
  const lit = t < IGNITE[i] ? 0 : outBack(seg(t, IGNITE[i], IGNITE[i] + 0.3), 2.6);
  return [lit * (1 + 0.35 * fl) * (1 + 0.07 * flick(i + 1, t, 10)), lit * (1 + 0.6 * fl) * (1 + 0.12 * flick(i + 5, t, 10))];
}

/** How far lamp i's light reaches, 1 once it has caught: it flickers, opens out at the reveal and swells on the flares. */
export function lampLight(t: number, i: number): number {
  return torchLevel(t, i) * ambient(t) * (1 + 0.03 * flick(i + 9, t, 7)) + (t >= IGNITE[i] ? 0.22 * flare(t) : 0);
}

/** The rays behind him from the reveal: how far out they are, 0 to 1, and their turn in degrees, in ticks. */
export const raysOut = (t: number) => (t < REVEAL ? 0 : outCubic(seg(t, REVEAL, REVEAL + 0.25)));
export const raysTurn = (t: number) => stepT(t, 4) * 3;

/** The room's small lives swing on this, -1 to 1. */
export const sway = (t: number) => Math.sin(t * 1.7);

// ───────── the wares ─────────
/** The wares, in order: where each hangs on the painted stage, how long after the eruption it leaves the counter, and which way it spins. */
export const WARES: readonly { x: number; y: number; delay: number; dir: number }[] = [
  { x: 800, y: 548, delay: 0.0, dir: 1 },
  { x: 600, y: 512, delay: 0.05, dir: -1 },
  { x: 1000, y: 512, delay: 0.05, dir: 1 },
  { x: 395, y: 462, delay: 0.1, dir: -1 },
  { x: 1215, y: 440, delay: 0.1, dir: 1 },
  { x: 220, y: 268, delay: 0.16, dir: -1 },
  { x: 1380, y: 280, delay: 0.16, dir: 1 },
];

/**
 * Ware i at t on the painted stage, or null before it leaves: thrown up from the counter (whose top is
 * at `counter`) spinning, then bobbing in ticks where it hangs. Its size grows from a quarter to whole.
 */
export function wareAt(t: number, i: number, counter: number): { x: number; y: number; rot: number; s: number; e: number } | null {
  const w = WARES[i];
  const t0 = ERUPT + w.delay;
  if (t < t0) return null;
  const u = seg(t, t0, t0 + 0.55);
  const e = outBack(u, 1.6);
  const x0 = 800 + (w.x - 800) * 0.18;
  const y0 = counter + 10;
  const bobY = 7 * Math.sin((stepT(t, 8) + i * 0.37) * Math.PI * 2 / 2.3);
  const x = lerp(x0, w.x, e);
  const y = lerp(y0, w.y, e) - 140 * Math.sin(Math.PI * u) * (1 - u) + (u >= 1 ? bobY : 0);
  const s = lerp(0.25, 1, outCubic(seg(t, t0, t0 + 0.3)));
  const rot = (1 - outCubic(u)) * 300 * w.dir + 4 * Math.sin(stepT(t, 8) * 2 + i);
  return { x, y, rot, s, e };
}

// ───────── sparks ─────────
/** A spark: where it is, how much of it is left (in thirds), and its seed, from which each film draws its look. */
export type Mote = { x: number; y: number; o: number; seed: number };

/**
 * The first spark, drifting up to the first lamp before it catches: five motes, each a little behind
 * the last. Each is how far along it is (0 to 1), its sway (-1 to 1) and which mote it is (0 leads).
 */
export function driftMotes(t: number): { e: number; sway: number; n: number }[] {
  const out: { e: number; sway: number; n: number }[] = [];
  if (t >= IGNITE[0]) return out;
  for (let n = 0; n < 5; n++) {
    const tt = t - n * 0.03;
    if (tt < 0.05) continue;
    out.push({ e: inOutSine(seg(tt, 0.05, IGNITE[0])), sway: Math.sin(tt * 13), n });
  }
  return out;
}
/** Where the first spark starts on the painted stage, and how far it sways either side. */
export const DRIFT = { x: 470, y: 820, sway: 22 } as const;

/**
 * The sparks each lamp sheds once it is lit, one every `every` seconds, from where each lamp throws
 * them (in a film's own units); `k` is that film's units to the painted stage's pixel.
 */
export function emberMotes(t: number, lamps: readonly (readonly [number, number])[], every: number, k = 1): Mote[] {
  const out: Mote[] = [];
  lamps.forEach(([tx, ty], i) => {
    const t0 = IGNITE[i];
    if (t < t0) return;
    const first = Math.max(0, Math.floor((t - t0 - 2) / every));
    const last = Math.floor((t - t0) / every);
    for (let n = first; n <= last; n++) {
      const ts = t0 + n * every;
      const a = t - ts;
      const seed = i * 7919 + n;
      const life = 0.9 + h1(seed) * 0.9;
      if (a < 0 || a > life) continue;
      const vx = (h1(seed + 1) * 2 - 1) * 26 * k;
      const vy = -(70 * k + h1(seed + 2) * 90 * k) * (1 + flare(ts));
      out.push({
        x: tx + (h1(seed + 3) * 2 - 1) * 14 * k + vx * a + 9 * k * Math.sin(a * 6 + seed),
        y: ty + vy * a,
        o: Math.round((1 - a / life) * 3) / 3,
        seed,
      });
    }
  });
  return out;
}

/** The bursts of sparks on the beats: each lamp catching, both again at the reveal, and the wares. */
export const BURSTS: readonly { t: number; n: number; v: number; up: number; seed: number }[] = [
  { t: IGNITE[0], n: 18, v: 260, up: 0.6, seed: 1 },
  { t: IGNITE[1], n: 18, v: 260, up: 0.6, seed: 2 },
  { t: REVEAL, n: 16, v: 300, up: 0.7, seed: 3 },
  { t: REVEAL, n: 16, v: 300, up: 0.7, seed: 4 },
  { t: ERUPT, n: 40, v: 520, up: 0.95, seed: 5 },
];
/** The sparks of every burst at t, each thrown from its point in `from` (in a film's own units, in the order of BURSTS). */
export function burstMotes(t: number, from: readonly (readonly [number, number])[], k = 1): Mote[] {
  const out: Mote[] = [];
  BURSTS.forEach((b, j) => {
    const a = t - b.t;
    if (a < 0 || a > 1.6) return;
    const [bx, by] = from[j];
    for (let n = 0; n < b.n; n++) {
      const seed = b.seed * 1000 + n;
      const life = 0.7 + h1(seed) * 0.8;
      if (a > life) continue;
      const ang = -Math.PI / 2 + (h1(seed + 1) * 2 - 1) * Math.PI * (1 - b.up * 0.6);
      const v = b.v * k * (0.35 + h1(seed + 2) * 0.75);
      out.push({
        x: bx + Math.cos(ang) * v * a,
        y: by + Math.sin(ang) * v * a + 380 * k * a * a,
        o: Math.round((1 - a / life) * 3) / 3,
        seed,
      });
    }
  });
  return out;
}

// ───────── the title and the slip ─────────
/**
 * Letter i of the title at t, or null before it falls: its size (from 2.4 times down to its own), how
 * far it still has to drop (from `drop` above its place to 0), whether it has landed, and how long since.
 */
export function letterAt(t: number, i: number, drop: number): { u: number; scale: number; dy: number; landed: boolean; since: number } | null {
  const t0 = LETTER0 + i * LETTER_GAP;
  if (t < t0) return null;
  const u = seg(t, t0, t0 + 0.12);
  return { u, scale: lerp(2.4, 1, outCubic(u)), dy: lerp(-drop, 0, outCubic(u)), landed: u >= 0.34, since: t - (t0 + 0.12) };
}

/** The dust thrown up as letter i lands, `a` seconds after: six motes, offsets in a film's own units (k to the painted pixel). */
export function letterDust(i: number, a: number, k = 1): { dx: number; dy: number; o: number; seed: number }[] {
  if (a <= 0 || a >= 0.6) return [];
  const out: { dx: number; dy: number; o: number; seed: number }[] = [];
  for (let n = 0; n < 6; n++) {
    const seed = 9000 + i * 31 + n;
    const dir = n % 2 ? 1 : -1;
    const v = 120 * k + h1(seed) * 160 * k;
    out.push({ dx: dir * v * a, dy: -60 * k * a + 140 * k * a * a - h1(seed + 1) * 30 * k * a, o: Math.round((1 - a / 0.6) * 3) / 3, seed });
  }
  return out;
}

/** The slip as it is pinned up: how far it has come (0 to 1), its swing off its rest in degrees, and its size. */
export function slipAt(t: number): { su: number; swing: number; scale: number } {
  const su = seg(t, SLIP, WRITE[0][0]);
  return { su, swing: (1 - outBack(su, 2)) * -8, scale: lerp(0.7, 1, outBack(su, 2.2)) };
}
/** How much of each line of his words is written at t, 0 to 1 of the slip's width. */
export const written = (t: number, line: 0 | 1) => (line === 0 ? seg(t, WRITE[0][0], WRITE[0][1]) * 0.62 : seg(t, WRITE[1][0], WRITE[1][1]));
