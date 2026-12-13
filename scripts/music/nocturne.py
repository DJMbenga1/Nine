"""The study's music, a nocturne: neoclassical chamber music for piano and cello, C-sharp minor, 12/8.
A: the piano alone states the theme and climbs to a Neapolitan climax. B: the cello takes a new melody
through E major, a borrowed A minor and a diminished turn. C: the theme returns in octaves over the cello's
countermelody and settles. Beats are eighth notes; a bar is twelve."""
import os

import numpy as np

import mk

GAME = os.environ.get('GAME') == '1'
from mk import line

H = mk.Human(11)
BAR = 12

# Left-hand voicings, one per half bar: bass, then the four notes the arpeggio climbs through.
V = {
    'C#m9': [37, 44, 52, 56, 63], 'Amaj7': [33, 40, 49, 56, 59], 'F#m9': [42, 49, 52, 57, 61],
    'G#sus': [44, 51, 54, 61, 63], 'G#7b9': [44, 51, 54, 57, 60], 'Emaj7': [40, 47, 56, 63, 66],
    'D#o7': [39, 45, 54, 57, 61], 'Dmaj7': [38, 45, 54, 61, 64], 'Dlyd': [38, 45, 54, 56, 61],
    'G#7b13': [32, 44, 51, 54, 60], 'G#7b9lo': [32, 44, 51, 57, 60], 'Emaj9': [40, 47, 54, 56, 63],
    'C#m7': [37, 44, 52, 59, 64], 'Am6': [33, 40, 48, 54, 60], 'E/G#': [44, 47, 52, 56, 59],
    'Gdim7': [43, 46, 52, 55, 61], 'F#m11': [42, 49, 52, 57, 59], 'B13': [35, 45, 51, 56, 63],
    'B7b9': [35, 45, 51, 54, 60], 'Amaj7#11': [33, 40, 49, 56, 63],
}
HARMONY = [
    ('C#m9', 'C#m9'), ('Amaj7', 'Amaj7'), ('F#m9', 'F#m9'), ('G#sus', 'G#7b9'),
    ('Emaj7', 'Emaj7'), ('D#o7', 'D#o7'), ('Dmaj7', 'Dlyd'), ('G#7b13', 'G#7b9lo'),
    ('Emaj9', 'Emaj9'), ('C#m7', 'C#m7'), ('Amaj7', 'Am6'), ('E/G#', 'Gdim7'),
    ('F#m11', 'F#m11'), ('B13', 'B7b9'),
    ('C#m9', 'C#m9'), ('Amaj7#11', 'Amaj7#11'), ('F#m9', 'G#7b9'), ('C#m9', 'C#m9'),
]
THEME = [
    'r3 G#4:2 B4:1 D#5:4 C#5:2',
    'E5:4 D#5:1 C#5:1 B4:3 G#4:3',
    'A4:2 C#5:1 G#5:5 F#5:1 E5:1 C#5:2',
    'C#5:3 B#4:3 A4:3 G#4:3',
    'r2 B4:1 E5:2 G#5:1 F#5:3 D#5:3',
    'C#5:4 A4:2 F#5:4 E5:2',
    'F#5:2 A5:1 C#6:5 B5:1 A5:1 F#5:2',
    'G#5:2 F#5:1 E5:2 D#5:1 B#4:6',
]
CELLO_B = [
    'B3:3 E4:3 D#4:2 C#4:1 B3:3',
    'E4:4 D#4:1 C#4:1 G#3:6',
    'A3:2 C#4:1 E4:3 C4:4 B3:2',
    'B3:4 E4:2 C#4:3 A#3:3',
    'A3:5 G#3:1 F#3:3 B3:3',
    'D#4:3 E4:1 F#4:2 E4:2 D#4:1 C4:3',
]
THEME_C = [
    'r3 G#5:2 B5:1 D#6:4 C#6:2',
    'E6:4 D#6:1 C#6:1 B5:3 G#5:3',
    'A5:2 C#6:1 F#6:3 E6:2 D#6:1 B#5:3',
    'C#6:12',
]
CELLO_C = [
    'C#4:6 B3:3 G#3:3',
    'A3:4 B3:2 C#4:6',
    'A3:3 C#4:3 B#3:6',
    'E3:12',
]

TOTAL = 19 * BAR
clock = mk.Clock([
    (0, 138), (12, 150), (84, 152), (90, 140), (96, 128), (97, 146), (108, 152), (156, 150), (162, 136),
    (168, 124), (169, 144), (180, 150), (198, 146), (204, 128), (216, 112 if GAME else 96), (228, 80),
], TOTAL)
sec = clock.sec

piano = mk.Stem('piano', 0, pan=60, volume=110)
cello = mk.Stem('cello', 42, pan=78, volume=104)
strings = mk.Stem('strings', 49, pan=50, volume=96)


def arpeggio(bar, voicing_names, energy=1.0):
    for half, name in enumerate(voicing_names):
        v = V[name]
        start = bar * BAR + half * 6
        # The pedal is lifted with the new bass and caught again just after it.
        piano.cc(sec(start) - 0.04, 64, 0)
        piano.cc(sec(start) + 0.06, 64, 127)
        for k, idx in enumerate([0, 1, 2, 3, 4, 3]):
            beat = start + k
            arch = [0, 3, 6, 9, 8, 4][k]
            vel = (58 if k == 0 else 38 + arch) * energy
            piano.note(sec(beat) + H.t(0.009), sec(beat + 3.2) - sec(beat), v[idx], H.v(vel, 4))


def melody(stem, bar, text, base_vel, octave_double=False, legato=False):
    beat = bar * BAR
    notes = line(text)
    for i, (pitch, dur) in enumerate(notes):
        if pitch is not None:
            t0 = sec(beat) + H.t(0.007)
            t1 = sec(beat + dur) + (0.04 if legato else -0.02)
            contour = (pitch - 66) * 0.6
            vel = H.v(base_vel + contour, 4)
            stem.note(t0, t1 - t0, pitch, vel)
            if octave_double:
                stem.note(t0 + 0.012, t1 - t0, pitch - 12, vel - 12)
            if stem is cello:
                # A bowed swell into each longer note, and a little vibrato as it opens.
                stem.ramp(t0, t0 + min(0.6, (t1 - t0) * 0.5), 11, 84, 112, steps=8)
                stem.ramp(t0 + (t1 - t0) * 0.6, t1, 11, 112, 92, steps=6)
                stem.ramp(t0, t0 + 0.8, 1, 0, 34, steps=6)
        beat += dur


def pad(bar, names, vel=46):
    for half, name in enumerate(names):
        v = V[name]
        start = bar * BAR + half * 6
        for p in v[2:5]:
            strings.note(sec(start) + 0.02, sec(start + 6) - sec(start) + 0.15, p + 12, vel)


for b in range(18):
    names = HARMONY[b]
    energy = 1.0 if b < 8 else (0.92 if b < 14 else 1.1)
    arpeggio(b, names, energy)

for b, text in enumerate(THEME):
    melody(piano, b, text, 74)
for i, text in enumerate(CELLO_B):
    melody(cello, 8 + i, text, 84, legato=True)
    pad(8 + i, HARMONY[8 + i], 40)
# The piano answers the cello in the B section with a few high bells on the off-beats.
for i in range(6):
    v = V[HARMONY[8 + i][0]]
    for beat, idx in ((3, 3), (9, 4)):
        t = sec((8 + i) * BAR + beat)
        piano.note(t + H.t(0.01), 1.4, v[idx] + 24, H.v(46, 4))
for i, text in enumerate(THEME_C):
    melody(piano, 14 + i, text, 80, octave_double=True)
    melody(cello, 14 + i, CELLO_C[i], 80, legato=True)
    pad(14 + i, HARMONY[14 + i], 50)

end = 18 * BAR
if GAME:
    # The loop: bar 18 rings on, pedal down, under the next pass's first bar.
    piano.cc(sec(end) + 4.6, 64, 0)
    length = sec(end) + 7
else:
    # The close: a rolled chord, low to high, left to ring.
    end = 18 * BAR
    piano.cc(sec(end) - 0.04, 64, 0)
    piano.cc(sec(end) + 0.05, 64, 127)
    for k, p in enumerate([25, 37, 44, 52, 56, 63, 68, 75, 80]):
        piano.note(sec(end) + k * 0.07, 7.0, p, 60 - k * 2 + (10 if k == 0 else 0))
    cello.note(sec(end) + 0.1, 6.5, 37, 76)
    cello.ramp(sec(end) + 0.1, sec(end) + 6.5, 11, 100, 40, steps=12)
    piano.cc(sec(end) + 9.0, 64, 0)

    length = sec(end) + 10

parts = [
    (mk.render(piano, 'nocturne'), 1.0, 0.32),
    (mk.render(cello, 'nocturne'), 0.86, 0.42),
    (mk.render(strings, 'nocturne'), 0.6, 0.6),
]
ir = mk.room(rt60=2.6, predelay=0.024, bright=0.8, seed=5)
if GAME:
    mk.master_loop(parts, 0.0, sec(end), length - sec(end), ir, 'study')
else:
    print(mk.master(parts, length, ir, '1-nocturne', lufs=-18, fade_out=2.5))
print(f'{length:.1f} s')
