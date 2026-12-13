"""The defeat: the Gaslight Waltz as a lament. A worn music box gives the first phrase, wavering; a solo cello sings
the whole tune an octave down over the ghost of the waltz (a pizzicato on each downbeat, the harp, a hushed pad,
the celesta echoing each phrase's end); the box returns and runs down onto D minor with its ninth unresolved.
Beats are quarter notes; a bar is three."""
import os

import numpy as np

import mk
from mk import line

GAME = os.environ.get('GAME') == '1'
H = mk.Human(97)
BAR = 3
MELODY = ['A4:1 F5:2', 'E5:1 D5:1 C#5:1', 'D5:2 Bb4:1', 'A4:3', 'A4:1 A5:2', 'G5:1 F5:1 E5:1', 'F5:2 D5:1', 'E5:1 Bb4:1 C#5:1',
          'D5:3', 'C5:2 A4:1', 'Bb4:1 D5:1 G5:1', 'G5:2 D5:1', 'F5:2 E5:1', 'E5:1 G5:1 C#5:1', 'D5:3', 'E5:2 C#5:1']
CH = {
    'Dm': (38, [57, 62, 65]), 'Dm5': (33, [57, 62, 65]), 'Dm/C': (36, [57, 62, 65]), 'Gm': (43, [58, 62, 67]),
    'A7': (33, [57, 61, 67]), 'A75': (40, [57, 61, 67]), 'Bbmaj7': (34, [57, 62, 65]), 'A7b9': (33, [58, 61, 67]),
    'D7/F#': (42, [57, 60, 62]), 'Eo7': (40, [55, 58, 62]),
}
HARM = ['Dm', 'Dm5', 'Gm', 'A7', 'Dm', 'Dm/C', 'Bbmaj7', 'A7b9', 'Dm', 'D7/F#', 'Gm', 'Eo7', 'Bbmaj7', 'A75', 'Dm', 'A7']
BARS = 28
TOTAL = BARS * BAR
clock = mk.Clock([(0, 84), (6, 90), (21, 88), (24, 92), (66, 92), (72, 84), (75, 88), (78, 76), (81, 60), (84, 44)], TOTAL + 12)
sec = clock.sec

box = mk.Stem('musicbox', 10, pan=70, volume=100)
cello = mk.Stem('cello', 42, pan=58, volume=106)
pizz = mk.Stem('pizz', 45, pan=44, volume=100)
harp = mk.Stem('harp', 46, pan=36, volume=100)
pad = mk.Stem('pad', 49, pan=62, volume=96)
celesta = mk.Stem('celesta', 8, pan=88, volume=96)


def tired(start, stop, base=-20, depth=9, rate=0.45, sag=0.0):
    """A worn music box: a little flat, its pitch wavering with the spring, sagging further as it runs down."""
    t = start
    while t < stop:
        f = (t - start) / max(0.01, stop - start)
        box.bend(t, base + depth * np.sin(2 * np.pi * rate * t) - sag * f ** 2)
        t += 0.05


def box_phrase(bar0, bars, vel=74):
    for i, text in enumerate(bars):
        beat = (bar0 + i) * BAR
        for p, d in line(text):
            t = sec(beat) + H.t(0.012)
            box.note(t, sec(beat + d) - sec(beat) + 0.5, p + 12, H.v(vel, 4))
            beat += d
        root, tones = CH[HARM[i]]
        box.note(sec((bar0 + i) * BAR) + 0.015, 1.4, tones[1], H.v(vel - 24, 3))


# The box alone, the first phrase.
tired(0, sec(8 * BAR))
box_phrase(0, MELODY[:8], 72)
pad.note(sec(4 * BAR), sec(8 * BAR) - sec(4 * BAR) + 0.3, 50, 44)
pad.ramp(sec(4 * BAR), sec(6 * BAR), 11, 20, 90, steps=12)

# The cello sings the tune; the waltz is only a ghost under it.
for i, text in enumerate(MELODY):
    bar = 8 + i
    beat = bar * BAR
    prev = None
    for p, d in line(text):
        t0 = sec(beat) + H.t(0.01)
        t1 = sec(beat + d) + 0.06
        if prev is not None and abs(p - prev) >= 5:
            for k in range(8):
                cello.bend(t0 - 0.002 + k * 0.014, (-80 if p > prev else 80) * (1 - k / 7))
        cello.note(t0, t1 - t0, p - 12, H.v(84 + (p - 70) * 0.4, 3))
        cello.ramp(t0, t0 + min(0.5, (t1 - t0) * 0.45), 11, 78, 116, steps=6)
        cello.ramp(t0 + (t1 - t0) * 0.55, t1, 11, 116, 90, steps=5)
        if d >= 2:
            cello.cc(t0, 1, 0)
            cello.ramp(t0 + 0.25, t0 + 0.9, 1, 0, 48, steps=5)
        prev = p
        beat += d
    root, tones = CH[HARM[i]]
    t = sec(bar * BAR)
    pizz.note(t + H.t(0.006), 0.6, root, H.v(58, 3))
    for k, p in enumerate(tones):
        harp.note(sec(bar * BAR + 1) - 0.02 + k * 0.035, 1.5, p + 12, H.v(40 - k * 2, 2))
    t1 = sec((bar + 1) * BAR) + 0.1
    for p in tones:
        pad.note(t, t1 - t, p - 12, 40)
    if i % 2 == 1:
        last = line(text)[-1][0]
        celesta.note(sec(bar * BAR + 2.5), 1.8, last + 12, 40)
pad.ramp(sec(8 * BAR), sec(9 * BAR), 11, 60, 96, steps=6)
pad.ramp(sec(22 * BAR), sec(24 * BAR), 11, 96, 30, steps=10)

# The box again, running down.
tired(sec(24 * BAR), sec(28 * BAR) + 4, sag=45)
box_phrase(24, MELODY[:4], 66)
end = sec(BARS * BAR)
for k, p in enumerate([38, 45, 50, 53, 57, 64]):
    harp.note(end + k * 0.12, 6.0, p, 46 - k * 2)
box.note(end + 0.9, 3.5, 76, 40)
pizz.note(end, 1.0, 26, 50)

loop_end = end + 5.0
tail = 6.0
length = loop_end + tail
parts = [
    (mk.render(box, 'defeat'), 3.9, 0.4), (mk.render(cello, 'defeat'), 2.57, 0.42), (mk.render(pizz, 'defeat'), 1.93, 0.3),
    (mk.render(harp, 'defeat'), 4.7, 0.4), (mk.render(pad, 'defeat'), 4.3, 0.55), (mk.render(celesta, 'defeat'), 4.85, 0.5),
]
ir = mk.room(rt60=2.8, predelay=0.024, bright=0.8, seed=23)
if GAME:
    mk.master_loop(parts, 0.0, loop_end, tail, ir, 'defeat')
else:
    print(mk.master(parts, length, ir, '6-defeat', lufs=-18, fade_out=3.0))
print(f'{length:.1f} s')
