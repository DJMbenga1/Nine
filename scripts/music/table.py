"""The table's music: minimal and meditative, to be heard for a long time while thinking. A handpan in D
pentatonic, its centre note D3 struck on every bar and a few notes of the chord around it, gathering and
thinning one note at a time; light hand drums (a soft frame drum, fingertips at the rim, the palm's brush); a
low D under everything and strings and voices that change chord every four bars. Now and then the handpan asks
a three-note question. Its upper voices use only D E F# A B, the notes the Crescendo's strings pluck, and
nothing goes above B4.

  0-3   the centre note and the drone
  4-11  the figure gathering; the drums coming in
  12-27 all of it
  28-35 thinning
  36-39 the centre note alone again

40 bars of 4/4, one loop. Beats are eighth notes; a bar is eight. GAME=1 also writes the game's loop."""
import numpy as np

import mk
import table_kit as kit
from table_kit import CHORDS, hz
from mk import SR, place

H = mk.Human(71)
BAR = 8
BARS = 40
TOTAL = BAR * BARS
clock = mk.Clock([(0, 152), (TOTAL + 30, 152)], TOTAL + 30)
sec = clock.sec
loop_end = sec(TOTAL)
tail = 9.0
length = loop_end + tail
N = int(length * SR)
rng = np.random.default_rng(73)

ROUND = ['D', 'Bm', 'G', 'A', 'D', 'Em', 'G', 'A', 'Bm', 'A']
# Around the centre note: (on 2, on 3, on 5, on 7) for each chord.
AROUND = {'D': (57, 62, 66, 64), 'Bm': (54, 59, 62, 57), 'G': (59, 62, 66, 57), 'A': (57, 64, 59, 62),
          'Em': (59, 64, 62, 66)}
QUESTIONS = {7: [64, 66, 69], 15: [71, 69, 66], 23: [62, 64, 69], 31: [69, 66, 64]}

pan_part = np.zeros((N, 2))
drums = np.zeros((N, 2))


def strike(beat, midi, v, pan):
    place(pan_part, max(0.0, sec(beat) + H.t(0.006)), kit.handpan(hz(midi), v * (1 + H.t(0.06)), rng), 1.0, pan=pan)


for bar in range(BARS):
    name = ROUND[bar // 4]
    a2, a3, a5, a7 = AROUND[name]
    if bar < 4 or bar >= 36:
        slots = {0, 6}
    elif bar < 6:
        slots = {0, 2, 6}
    elif bar < 8:
        slots = {0, 2, 5, 6}
    elif bar < 12:
        slots = {0, 2, 3, 5, 6}
    elif bar < 28:
        slots = {0, 2, 3, 5, 6, 7}
    elif bar < 32:
        slots = {0, 2, 5, 6}
    else:
        slots = {0, 2, 6}
    beat = bar * BAR
    strike(beat, 50, 1.0, -0.05)
    if 2 in slots:
        strike(beat + 2, a2, 0.62, 0.25)
    if 3 in slots:
        strike(beat + 3, a3, 0.4, -0.3)
    if 5 in slots:
        strike(beat + 5, a5, 0.5, 0.35)
    if 6 in slots:
        strike(beat + 6, 50 if bar % 2 else a2, 0.55, -0.1)
    if 7 in slots:
        strike(beat + 7, a7, 0.34, 0.3)
    if bar in QUESTIONS:
        for k, p in enumerate(QUESTIONS[bar]):
            strike(beat + 3.5 + k * 1.5, p, 0.36, 0.2 - 0.2 * k)

    # The drums: light, and never more than a few strokes a bar.
    full = 6 <= bar < 34
    edge = 0.6 if bar < 4 or bar >= 36 else (0.8 if not full else 1.0)
    place(drums, max(0.0, sec(beat) + H.t(0.004)), kit.frame(0.9 * edge, rng), 1.0, pan=-0.08)
    if bar >= 4 and bar < 36:
        place(drums, sec(beat + 5) + H.t(0.004), kit.frame(0.42 * edge, rng), 1.0, pan=-0.08)
        place(drums, sec(beat + 2) + H.t(0.005), kit.tap(0.5 * edge, rng), 1.0, pan=0.3)
        place(drums, sec(beat + 6) + H.t(0.005), kit.tap(0.42 * edge, rng), 1.0, pan=0.3)
    if full:
        for pos in (3, 7):
            if rng.random() < 0.5:
                place(drums, sec(beat + pos) + H.t(0.005), kit.tap(0.2, rng), 1.0, pan=0.36)
        for pos in (1, 3, 5, 7):
            place(drums, sec(beat + pos) - 0.06 + H.t(0.006), kit.brush(0.3 if pos != 7 else 0.4, rng), 1.0, pan=0.15)

# The harmony: strings and voices, a chord every four bars, over a low D.
strings = kit.Pad('strings', 49, pan=66)
voices = kit.Pad('voices', 53, pan=50)
drone = mk.Stem('drone', 42, pan=54, volume=100)
for i, name in enumerate(ROUND):
    bass, upper = CHORDS[name]
    t0, t1 = sec(i * 4 * BAR), sec((i + 1) * 4 * BAR)
    strings.hold(t0, t1, upper, 44, rise=4.0, fall=4.0, peak=76)
    voices.hold(t0, t1, [bass[1] + 12, upper[1]], 46, rise=4.0, fall=4.0, peak=80)
drone.note(0.0, loop_end + 2.0, 38, 70)
drone.ramp(0.0, 4.0, 11, 0, 100, steps=16)
drone.ramp(loop_end - 2.0, loop_end + 2.0, 11, 100, 0, steps=16)

ir = mk.room(rt60=3.0, predelay=0.026, bright=0.7, seed=79)
# Two layers the game balances with the state of the Measure: everything but the drums always, and the drums
# only a touch of themselves while the Measure is easy, coming up as it grows tense.
kit.finish_layers([
    ('handpan', pan_part, -26.5, 0.42),
    ('drums', drums, -31.0, 0.2),
    ('strings', strings.render('table'), -36.0, 0.6),
    ('voices', voices.render('table'), -36.5, 0.6),
    ('drone', mk.render(drone, 'table'), -37.0, 0.4),
], {'bed': ['handpan', 'strings', 'voices', 'drone'], 'pulse': ['drums']},
   {'bed': (1.0, 1.0), 'pulse': (0.35, 1.0)},
   length, loop_end, tail, ir, 'table-meditation', 'table')
