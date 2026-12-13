"""The Shopkeeper's theme: a minimal bazaar, to be heard for a long time. Homayoun on D in 9/8 (2+2+2+3).
The same hypnotic pattern all the way round on a low frame drum with a buzzing string and a soft darbuka; a
plucked bass; a quiet drone; one low santur figure that gathers and thins a note at a time; and a few low,
spaced phrases on an oud. Nothing high. What is uncanny stays low: for a while the drone and the figure lean
onto A-flat, the tritone, and a voice slides down a semitone.

  0-3   the drums, the bass, the drone
  4-11  the santur's figure gathering, a note at a time
  12-19 the figure whole; the oud
  20-27 the tritone underneath
  28-35 back on D; the oud again
  36-43 the figure thinning, back to the drums alone

44 bars, one loop. Beats are eighth notes; a bar is nine. GAME=1 also writes the game's loop."""
import os

import numpy as np

import mk
from mk import SR, line, place, filt

GAME = os.environ.get('GAME') == '1'
H = mk.Human(97)
BAR = 9
BARS = 44
TOTAL = BARS * BAR
clock = mk.Clock([(0, 210), (TOTAL + 40, 210)], TOTAL + 40)
sec = clock.sec
loop_end = sec(TOTAL)
tail = 8.0
length = loop_end + tail
N = int(length * SR)
rng = np.random.default_rng(41)

santur = mk.Stem('santur', 15, pan=46, volume=100)
oud = mk.Stem('oud', 24, pan=78, volume=100)
bass = mk.Stem('bass', 32, pan=60, volume=100)
choir = mk.Stem('choir', 53, pan=64, volume=96)
slide = mk.Stem('slide', 52, pan=50, volume=96)
cello = mk.Stem('cello', 42, pan=54, volume=96)

# The figure, an octave below Nine Fires' santur: its highest note is G4.
FIGURE = line('D3 A3 D4 A3 Eb4 D4 C4 Bb3 A3')
TURN = line('D3 A3 D4 F#4 G4 F#4 Eb4 D4 A3')
LEAN = line('D3 Ab3 D4 Ab3 Eb4 D4 C4 Bb3 Ab3')


def figure_bar(bar, keep, notes=None, level=1.0):
    """The santur's figure, only the eighths in `keep`: the piece gathers and thins by adding and taking away."""
    pattern = notes or (FIGURE if bar % 2 == 0 else TURN)
    for k, (p, _) in enumerate(pattern):
        if k not in keep:
            continue
        accent = 1.0 if k in (0, 2, 4, 6) else 0.74
        santur.note(sec(bar * BAR + k) + H.t(0.005), 1.1, p, H.v(60 * accent * level, 3))


ALL = range(9)
for bar in range(4, 44):
    if bar < 6:
        keep = (0, 4)
    elif bar < 8:
        keep = (0, 4, 6)
    elif bar < 10:
        keep = (0, 2, 4, 6)
    elif bar < 12:
        keep = (0, 2, 4, 6, 7)
    elif bar < 36:
        keep = ALL
    elif bar < 38:
        keep = (0, 2, 4, 6, 7)
    elif bar < 40:
        keep = (0, 2, 4, 6)
    elif bar < 42:
        keep = (0, 4, 6)
    else:
        keep = (0, 4)
    leaning = 20 <= bar < 28 and bar % 4 >= 2
    figure_bar(bar, keep, LEAN if leaning else None, level=0.92 if 20 <= bar < 28 else 1.0)


def pluck(stem, bar, text, vel):
    """An oud's phrase: plucked, a grace note from the step above on some landings, the long notes let ring."""
    beat = bar * BAR
    for p, d in line(text):
        if p is not None:
            if d >= 2 and H.rng.random() < 0.4:
                stem.note(sec(beat) - 0.06, 0.07, p + 1, vel * 0.55)
            stem.note(sec(beat) + H.t(0.006), max(0.3, sec(beat + d) - sec(beat)), p, H.v(vel, 4))
        beat += d


# The oud: low, few, far apart. Phrases from the theme an octave down.
PHRASES = {13: 'r4 D3:2 Eb3:1 F#3:2', 15: 'G3:3 F#3:2 Eb3:2 D3:2', 17: 'r4 A3:2 Bb3:1 A3:2', 19: 'G3:2 F#3:1 Eb3:2 D3:4',
           29: 'r4 A3:2 G3:1 F#3:2', 31: 'Eb3:3 F#3:2 G3:2 A3:2', 33: 'r4 Bb3:2 A3:1 G3:2', 35: 'F#3:2 Eb3:2 D3:5'}
for bar, text in PHRASES.items():
    pluck(oud, bar, text, 74)

# The bass: the same pulse every bar; under the tritone it leans with the figure.
for bar in range(44):
    lean = 20 <= bar < 28 and bar % 4 >= 2
    low = 44 if lean else 45
    beat = bar * BAR
    for at, p, d, v in ((0, 50, 2.6, 84), (3, low, 0.9, 62), (4, 50, 1.8, 74), (8, low, 0.9, 60)):
        bass.note(sec(beat + at) + H.t(0.005), sec(beat + at + d) - sec(beat + at), p - 12, H.v(v, 3))

# The drone: D and A; under the tritone, D and A-flat.
for start, stop, notes in ((0, 20, (50, 57)), (20, 28, (50, 56)), (28, 44, (50, 57))):
    t0, t1 = sec(start * BAR), sec(stop * BAR) + 0.4
    for p in notes:
        choir.note(t0, t1 - t0, p, 54)
    cello.note(t0, t1 - t0, notes[0] - 12, 66)
    for stem in (choir, cello):
        # Each section's drone eases in and out; at the loop's end it hands over to the next pass's.
        stem.ramp(t0, t0 + 1.5, 11, 60, 100, steps=10)
        stem.ramp(t1 - 1.6, t1, 11, 100, 58, steps=8)

# A voice sliding down a semitone, low, once, under the tritone.
t0, t1 = sec(22 * BAR), sec(28 * BAR)
slide.bend(t0 - 0.01, 0)
slide.note(t0, t1 - t0, 62, 50)
for i in range(31):
    slide.bend(t0 + (t1 - t0) * (0.3 + 0.6 * i / 30), -100 * i / 30)
slide.ramp(t0, t0 + 3.0, 11, 0, 90, steps=12)
slide.ramp(t1 - 3.5, t1, 11, 90, 0, steps=12)
slide.bend(t1 + 0.1, 0)

# ======================= the drums: one pattern, all the way round =======================
frame = np.zeros((N, 2))
darb = np.zeros((N, 2))


def bendir(v):
    """A large frame drum with a gut string under the skin: a low round note and a soft buzz."""
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = 62 + 28 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.5)
    buzz = filt(rng.standard_normal(n), 'band', [180, 1400]) * np.exp(-t / 0.09)
    buzz *= 1 + 0.6 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))  # the string rattling against the skin
    return (body + buzz * 0.16) * v


def bendir_rim(v):
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    knock = np.sin(2 * np.pi * 210 * t) * np.exp(-t / 0.05) * 0.5
    slap = filt(rng.standard_normal(n), 'band', [400, 2200]) * np.exp(-t / 0.015)
    return (knock + slap * 0.5) * v


def d_tek(v, ka=False):
    """The darbuka's rim, short and dry; its ring wanders in pitch so it never adds up to a tone."""
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    f = rng.uniform(700, 1000)
    ring = np.sin(2 * np.pi * f * t) * np.exp(-t / (0.01 if ka else 0.02)) * 0.22
    crack = filt(rng.standard_normal(n), 'band', [1200, 5500]) * np.exp(-t / (0.005 if ka else 0.009))
    return (ring + crack) * v * (0.5 if ka else 1.0)


FRAME = [(0, 'dum', 1.0), (4, 'dum', 0.7), (6, 'rim', 0.5)]
DARB = [(2, 'T', 0.6), (3, 'k', 0.28), (6, 'T', 0.55), (7, 'k', 0.3), (8, 'T', 0.42)]
# Ghost strokes that come and go, so the pattern breathes without changing.
GHOSTS = [(1, 0.18), (5, 0.2), (7.5, 0.16), (8.5, 0.22)]


def density(bar):
    """How full the drums are: a little lighter at the threshold and as it closes, never stopping."""
    if bar < 2 or bar >= 42:
        return 0.75
    if bar < 4 or bar >= 40:
        return 0.85
    return 1.0


for bar in range(44):
    d = density(bar)
    for pos, kind, v in FRAME:
        t = max(0.0, sec(bar * BAR + pos) + H.t(0.004))
        sig = bendir(v * d * (1 + H.t(0.05))) if kind == 'dum' else bendir_rim(v * d * (1 + H.t(0.08)))
        place(frame, t, sig, 1.0, pan=-0.1)
    if bar >= 2:
        for pos, kind, v in DARB:
            place(darb, sec(bar * BAR + pos) + H.t(0.005), d_tek(v * d * (1 + H.t(0.08)), ka=kind == 'k'), 1.0, pan=0.2)
        for pos, v in GHOSTS:
            if rng.random() < (0.25 if bar < 12 else 0.5):
                place(darb, sec(bar * BAR + pos) + H.t(0.005), d_tek(v * d, ka=True), 1.0, pan=0.24)

# ======================= the mix =======================


def level(audio):
    active = np.abs(audio).max(axis=1) > 1e-4
    return 20 * np.log10(np.sqrt(np.mean(audio[active] ** 2)) + 1e-9) if active.any() else -120


# Each part set to its level (dB RMS while it sounds) and its share of the room.
TARGETS = [
    ('frame', frame, -27.0, 0.18),
    ('darbuka', darb, -31.0, 0.16),
    ('bass', mk.render(bass, 'bazaar'), -29.0, 0.08),
    ('santur', mk.render(santur, 'bazaar'), -30.0, 0.32),
    ('oud', mk.render(oud, 'bazaar'), -29.0, 0.3),
    ('choir', mk.render(choir, 'bazaar'), -36.0, 0.6),
    ('slide', mk.render(slide, 'bazaar'), -37.0, 0.6),
    ('cello', mk.render(cello, 'bazaar'), -36.0, 0.45),
]
parts = []
for label, audio, target, wet in TARGETS:
    gain = 10 ** ((target - level(audio)) / 20)
    parts.append((audio, gain, wet))
    print(f'  {label:9s} gain {gain:.3f}')
ir = mk.room(rt60=2.4, predelay=0.022, bright=0.7, seed=37)
print(mk.master(parts, length, ir, 'shopkeeper', lufs=-18, fade_out=4.0))
if GAME:
    mk.master_loop(parts, 0.0, loop_end, tail, ir, 'workshop')
print(f'loop {loop_end:.3f} s, file {length:.1f} s')
