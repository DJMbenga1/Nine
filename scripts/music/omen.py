"""The Omen's music: the table's darker twin, for a Measure played under an Omen. B minor, whose pentatonic is
the same five notes the Crescendo's strings pluck, so nothing clashes; but lower, slower and shadowed. A
handpan darkened and low, its centre note B2; a heartbeat on a deep frame drum, two beats and a silence; a gong
swelling out of nothing every eight bars; low voices and a cello; once in each pass the bass leans a semitone up
to C and back, the way an Omen leans on the board. Nothing above F#4.

  0-3   the heartbeat and the drone
  4-11  the handpan gathering
  12-27 all of it; at 20-23 the bass leans onto C
  28-31 thinning, back to the heartbeat

32 bars of 4/4, one loop. Beats are eighth notes; a bar is eight. GAME=1 also writes the game's loop."""
import numpy as np

import mk
import table_kit as kit
from table_kit import hz
from mk import SR, place, line

H = mk.Human(83)
BAR = 8
BARS = 32
TOTAL = BAR * BARS
clock = mk.Clock([(0, 132), (TOTAL + 30, 132)], TOTAL + 30)
sec = clock.sec
loop_end = sec(TOTAL)
tail = 10.0
length = loop_end + tail
N = int(length * SR)
rng = np.random.default_rng(89)

# Each four bars: the bass, the voices above it (B minor pentatonic only), and the handpan's notes around B2.
BLOCKS = [
    ('Bm', [35, 42], [50, 54, 59], (54, 57, 62)),
    ('G', [31, 43], [50, 54, 59], (54, 59, 62)),
    ('Em', [28, 40], [50, 52, 59], (52, 59, 57)),
    ('F#sus', [30, 42], [52, 57, 59], (54, 59, 64)),
    ('Bm', [35, 42], [50, 54, 59], (54, 57, 62)),
    ('C', [36, 43], [50, 54, 59], (54, 59, 62)),
    ('Em', [28, 40], [50, 52, 59], (52, 59, 57)),
    ('F#sus', [30, 42], [52, 57, 59], (54, 59, 64)),
]

hp = np.zeros((N, 2))
heart = np.zeros((N, 2))
gongs = np.zeros((N, 2))


def strike(beat, midi, v, pan):
    sig = kit.handpan(hz(midi), v * (1 + H.t(0.06)), rng, dur=5.5, dark=0.6)
    place(hp, max(0.0, sec(beat) + H.t(0.008)), sig, 1.0, pan=pan)


for bar in range(BARS):
    name, bass, voices_, around = BLOCKS[bar // 4]
    a, b, c = around
    beat = bar * BAR
    if 4 <= bar < 30:
        strike(beat, 47, 0.95, -0.05)
    if 6 <= bar < 28:
        strike(beat + 3, a, 0.5, 0.3)
    if 8 <= bar < 28:
        strike(beat + 5, b, 0.42, -0.3)
    if 12 <= bar < 26 and bar % 2 == 1:
        strike(beat + 6.5, c, 0.34, 0.25)
    # The heartbeat: two beats and a silence, every bar, softer at the edges.
    edge = 0.65 if bar < 2 or bar >= 30 else (0.85 if bar < 4 or bar >= 28 else 1.0)
    place(heart, max(0.0, sec(beat) + H.t(0.004)), kit.frame(1.0 * edge, rng, low=46.0, decay=0.42), 1.0, pan=-0.05)
    place(heart, sec(beat + 0.8) + H.t(0.004), kit.frame(0.55 * edge, rng, low=48.0, decay=0.35), 1.0, pan=-0.05)
    if 8 <= bar < 28:
        place(heart, sec(beat + 4) + H.t(0.005), kit.tap(0.22, rng), 1.0, pan=0.32)
        if bar % 2 == 1:
            place(heart, sec(beat + 6) + H.t(0.005), kit.brush(0.3, rng), 1.0, pan=0.2)

for bar, midi in ((0, 35), (8, 35), (16, 35), (24, 40)):
    place(gongs, sec(bar * BAR) + 0.02, kit.gong(hz(midi), 1.0, rng), 1.0, pan=0.1)

voices = kit.Pad('voices', 53, pan=48)
low = kit.Pad('low', 52, pan=60)
drone = mk.Stem('drone', 43, pan=54, volume=100)
cello = mk.Stem('cello', 42, pan=78, volume=104)
for i, (name, bass, upper, _) in enumerate(BLOCKS):
    t0, t1 = sec(i * 4 * BAR), sec((i + 1) * 4 * BAR)
    voices.hold(t0, t1, upper, 44, rise=4.5, fall=4.0, peak=78)
    low.hold(t0, t1, [bass[1]], 50, rise=4.5, fall=4.0, peak=84)
# The low B under everything, handing over at the loop's end.
drone.note(0.0, loop_end + 2.0, 35, 70)
drone.ramp(0.0, 4.0, 11, 0, 100, steps=16)
drone.ramp(loop_end - 2.0, loop_end + 2.0, 11, 100, 0, steps=16)

# The cello: low, few notes, sighing down by step; over the C it leans on the semitone.
for bar, text in ((13, 'F#3:6 E3:2 D3:8'), (17, 'B2:4 D3:4 A2:8'), (21, 'C3:6 B2:10'), (25, 'D3:4 E3:4 F#3:8')):
    beat = bar * BAR
    for p, d in line(text):
        t0, t1 = sec(beat) + H.t(0.02), sec(beat + d) + 0.1
        cello.note(t0, t1 - t0, p, H.v(62, 3))
        cello.ramp(t0, t0 + min(1.6, (t1 - t0) * 0.45), 11, 36, 96, steps=8)
        cello.ramp(t0 + (t1 - t0) * 0.6, t1, 11, 96, 46, steps=6)
        cello.cc(t0, 1, 0)
        cello.ramp(t0 + 0.7, t0 + 2.0, 1, 0, 26, steps=6)
        beat += d

ir = mk.room(rt60=3.6, predelay=0.035, bright=0.55, seed=97)
# Two layers, as at the table: everything but the heartbeat always, and the heartbeat faint while the Measure
# is easy, coming up as it grows tense.
kit.finish_layers([
    ('handpan', kit.felt(hp, 2400), -27.5, 0.5),
    ('heart', heart, -29.0, 0.2),
    ('gong', gongs, -33.0, 0.6),
    ('voices', voices.render('omen'), -35.0, 0.6),
    ('low', low.render('omen'), -35.0, 0.55),
    ('drone', mk.render(drone, 'omen'), -35.5, 0.4),
    ('cello', mk.render(cello, 'omen'), -30.0, 0.5),
], {'bed': ['handpan', 'cello', 'gong', 'voices', 'low', 'drone'], 'pulse': ['heart']},
   {'bed': (1.0, 1.0), 'pulse': (0.4, 1.0)},
   length, loop_end, tail, ir, 'omen-dark', 'omen')
