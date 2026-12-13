"""The Workshop: a room more than a piece. Candles crackling and now and then sputtering, quickening for a
moment when a draught finds them; a beam that creaks, a hanging brass lamp touching its chain; a breath of a drone. Now
and then, from somewhere off in the market, a few notes: an oud, a ney's sigh, a santur's roll, a hand drum.
Hijaz on D. The draughts are never heard: they only time the room's small sounds.

The ambience fades in over the first seconds of the file and out over the same seconds past the loop's end,
equal in power, so where one pass hands over to the next the room neither swells nor dips. 180 s, one loop.
GAME=1 also writes the game's loop."""
import os

import numpy as np

import mk
from mk import SR, line, place, filt

GAME = os.environ.get('GAME') == '1'
H = mk.Human(101)
rng = np.random.default_rng(103)
loop_end = 180.0
tail = 7.0
length = loop_end + tail
N = int(length * SR)
T = np.arange(N) / SR
XF = 4.0  # the crossfade at the seam


def seam_shape():
    """Equal-power: in over the file's first XF seconds, out over XF seconds past the loop's end."""
    g = np.ones(N)
    head = T < XF
    g[head] = np.sin(0.5 * np.pi * T[head] / XF)
    past = T >= loop_end
    g[past] = np.cos(0.5 * np.pi * np.clip((T[past] - loop_end) / XF, 0, 1))
    return g


SEAM = seam_shape()


def drift(rate, lo, hi, seed_shift=0.0):
    """A slow random curve between lo and hi: a new value every 1/rate seconds, eased between. It wraps at the
    loop's end, so the curve after the seam is the curve at the start."""
    count = int(np.ceil(loop_end * rate))
    points = rng.uniform(lo, hi, count)
    pos = ((T + seed_shift) % loop_end) * rate
    i = np.floor(pos).astype(int)
    f = pos - i
    f = 0.5 - 0.5 * np.cos(np.pi * f)
    return points[i % count] * (1 - f) + points[(i + 1) % count] * f


# ---------- the draughts: never heard, only the clock the room's small sounds keep ----------
gust = drift(1 / 7.0, 0.0, 1.0) ** 1.6  # 0 still .. 1 a draught

# ---------- candles ----------
candles = np.zeros((N, 2))
for pan, rate in ((-0.45, 1.2), (0.1, 0.9), (0.5, 1.4)):
    t = rng.uniform(0, 0.5)
    while t < length:
        g = gust[min(N - 1, int(t * SR))]
        t += rng.exponential(1 / (rate * (0.6 + 1.4 * g)))
        n = int(rng.uniform(0.0015, 0.006) * SR)
        burst = filt(rng.standard_normal(n), 'band', [rng.uniform(900, 1800), rng.uniform(3000, 5000)]) * mk.env_exp(n, n / SR / 3)
        place(candles, t, burst * rng.uniform(0.15, 1.0) ** 2, 1.0, pan=pan + rng.uniform(-0.1, 0.1))
    # Now and then a sputter: a little run of pops.
    t = rng.uniform(5, 20)
    while t < length - 2:
        for _ in range(int(rng.integers(5, 12))):
            n = int(rng.uniform(0.001, 0.004) * SR)
            burst = filt(rng.standard_normal(n), 'band', [1200, 4500]) * mk.env_exp(n, n / SR / 3)
            place(candles, t + rng.uniform(0, 0.35), burst * rng.uniform(0.2, 0.8), 1.0, pan=pan)
        t += rng.uniform(14, 30)
candles *= SEAM[:, None]

# ---------- the room ----------
room_fx = np.zeros((N, 2))


def creak(dur, f_lo, f_hi):
    """Wood under strain: a run of tiny slips, their rate gliding, through the beam's resonances."""
    n = int(dur * SR)
    imp = np.zeros(n)
    t = 0.0
    while t < dur:
        k = t / dur
        rate = f_lo + (f_hi - f_lo) * np.sin(np.pi * k) + rng.uniform(-4, 4)
        i = int(t * SR)
        if i < n:
            imp[i] = rng.uniform(0.4, 1.0)
        t += 1.0 / max(12.0, rate)
    out = filt(imp, 'band', [260, 420], 2) * 1.0 + filt(imp, 'band', [700, 1000], 2) * 0.5
    env = np.sin(np.pi * np.arange(n) / n) ** 0.6
    return out * env


def tink(f0):
    """The brass lamp touching its chain: small, low for brass, and quickly still."""
    n = int(1.4 * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, g, d in ((1.0, 1.0, 0.6), (2.71, 0.4, 0.3), (5.13, 0.12, 0.12)):
        out += np.sin(2 * np.pi * f0 * ratio * t + rng.uniform(0, 6)) * np.exp(-t / d) * g
    return out * (1 - np.exp(-t / 0.002))


peaks = [i / SR for i in range(int(2 * SR), int((loop_end - 6) * SR), int(0.25 * SR))
         if gust[i] > 0.7 and gust[i] >= gust[max(0, i - int(SR))] and gust[i] >= gust[min(N - 1, i + int(SR))]]
for t in peaks[::2]:
    place(room_fx, t + rng.uniform(-0.4, 0.6), creak(rng.uniform(0.6, 1.3), rng.uniform(22, 32), rng.uniform(40, 70)), 0.5, pan=rng.uniform(-0.6, 0.6))
for t in peaks[::3]:
    for k in range(int(rng.integers(1, 3))):
        place(room_fx, t + 0.5 + k * rng.uniform(0.25, 0.6), tink(rng.uniform(780, 980)), 0.18 * (0.6 ** k), pan=0.55)
print(f'draughts: {len(peaks)}; creaks {len(peaks[::2])}, lamp {len(peaks[::3])}')

# ---------- a breath of a drone ----------
drone = mk.Stem('drone', 53, pan=60, volume=96)
for p in (50, 57):
    drone.note(0.0, loop_end + XF, p, 46)
# It breathes, but at the loop's end it is where it was at the start, and hands over to the next pass's at once.
V0 = 60
breath = [(0.0, V0)]
t = 0.0
while t < loop_end - 12:
    t += rng.uniform(9, 16)
    breath.append((t, int(rng.uniform(44, 80))))
breath.append((loop_end, V0))
breath.append((loop_end + 1.5, 0))
for (t0, v0), (t1, v1) in zip(breath, breath[1:]):
    drone.ramp(t0, t1, 11, v0, v1, steps=12)

# ---------- from somewhere off in the market ----------
oud = mk.Stem('oud', 24, pan=82, volume=100)
ney = mk.Stem('ney', 77, pan=30, volume=100)
santur = mk.Stem('santur', 15, pan=70, volume=100)
far_drum = np.zeros((N, 2))


def phrase(stem, t, text, step, vel):
    for p, d in line(text):
        if p is not None:
            if stem is oud and d >= 2 and H.rng.random() < 0.4:
                stem.note(t - 0.06, 0.07, p + 1, vel * 0.55)
            stem.note(t + H.t(0.015), d * step * 1.1, p, H.v(vel, 4))
        t += d * step


def sigh(t, notes, vel):
    """The ney: long notes with a breath swell, sliding into each."""
    for p, d in notes:
        stem = ney
        stem.bend(t - 0.002, -120)
        for k in range(1, 10):
            stem.bend(t + k * 0.03, -120 + 120 * k / 9)
        stem.note(t, d + 0.1, p, H.v(vel, 3))
        stem.ramp(t, t + min(1.0, d * 0.45), 11, 30, 100, steps=8)
        stem.ramp(t + d * 0.55, t + d + 0.1, 11, 100, 20, steps=6)
        stem.cc(t, 1, 0)
        stem.ramp(t + 0.5, t + 1.4, 1, 0, 30, steps=5)
        t += d


def roll(t, notes, vel, spread=0.07):
    for k, p in enumerate(notes):
        santur.note(t + k * spread + H.t(0.004), 2.4, p, H.v(vel - 2 * k, 3))


def trem(t, p, dur, vel):
    steps = int(dur / 0.075)
    for i in range(steps):
        shape = np.sin(np.pi * (i + 0.5) / steps) ** 0.8
        santur.note(t + i * 0.075 + H.t(0.003), 0.18, p, H.v(vel * (0.35 + 0.65 * shape) * (1 if i % 2 == 0 else 0.8), 2))


def hand(t, strokes):
    for dt, v, low in strokes:
        n = int(0.6 * SR)
        tt = np.arange(n) / SR
        f = (62 if low else 180) + 24 * np.exp(-tt / 0.03)
        sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / (0.3 if low else 0.08))
        sig += filt(rng.standard_normal(n), 'band', [300, 1800]) * np.exp(-tt / 0.012) * (0.2 if low else 0.5)
        place(far_drum, t + dt + H.t(0.006), filt(sig, 'low', 1500) * v, 1.0, pan=-0.35)


phrase(oud, 14.0, 'D3 Eb3 F#3 G3:2 F#3:3', 0.36, 66)
sigh(41.0, [(69, 2.6), (67, 3.4)], 58)
trem(66.0, 62, 2.6, 40)
roll(68.4, [50, 57, 62], 40)
hand(94.0, [(0.0, 1.0, True), (0.55, 0.5, False), (1.1, 0.7, True), (1.9, 0.45, False), (2.2, 0.8, True)])
phrase(oud, 97.5, 'A2:2 D3:3', 0.42, 60)
phrase(oud, 122.0, 'G3 F#3 Eb3 D3:3', 0.4, 62)
sigh(149.0, [(62, 3.0), (63, 1.4), (62, 3.6)], 54)
roll(170.0, [50, 57, 62, 66], 36, spread=0.12)

# ---------- the mix ----------


def level(audio):
    active = np.abs(audio).max(axis=1) > 1e-4
    return 20 * np.log10(np.sqrt(np.mean(audio[active] ** 2)) + 1e-9) if active.any() else -120


def far(audio, cutoff=2600):
    """Off in the market: the edge taken off, so it sits behind the room."""
    return filt(audio, 'low', cutoff)


TARGETS = [
    ('candles', candles, -33.0, 0.1),
    ('room', room_fx, -37.0, 0.25),
    ('drone', mk.render(drone, 'shop'), -37.0, 0.5),
    ('oud', far(mk.render(oud, 'shop')), -37.0, 0.8),
    ('ney', far(mk.render(ney, 'shop'), 2200), -38.0, 0.85),
    ('santur', far(mk.render(santur, 'shop')), -38.0, 0.8),
    ('hand drum', far_drum, -38.0, 0.75),
]
parts = []
for label, audio, target, wet in TARGETS:
    gain = 10 ** ((target - level(audio)) / 20)
    parts.append((audio, gain, wet))
    print(f'  {label:10s} gain {gain:.3f}')
ir = mk.room(rt60=3.2, predelay=0.04, bright=0.6, seed=107)
print(mk.master(parts, length, ir, '9-workshop-ambience', lufs=-22, fade_in=0.02, fade_out=3.0))
if GAME:
    mk.master_loop(parts, 0.0, loop_end, tail, ir, 'workshop', lufs=-22)
print(f'loop {loop_end:.3f} s, file {length:.1f} s')
