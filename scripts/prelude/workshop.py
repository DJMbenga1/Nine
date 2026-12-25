"""Quiet, close workshop sounds for the engraved film. Times in seconds."""
import json
from pathlib import Path
import sys

import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, fftconvolve, sosfilt

cue = json.loads(Path(__file__).with_name('workshop.json').read_text())
rate = 48000
intro = cue['opening']['duration']
duration = intro + cue['duration']
length = round(duration * rate)
mix = np.zeros((length, 2))
rng = np.random.default_rng(901)


def noise(n, low, high):
    band = butter(2, [low, high], btype='bandpass', fs=rate, output='sos')
    samples = sosfilt(band, rng.normal(size=n))
    return samples / samples.std()


def place(at, sound, pan):
    # Action cues start when the camera reaches the counter.
    start = round((intro + at) * rate)
    sound = sound[:length - start]
    mix[start:start + len(sound)] += sound[:, None] * np.sqrt([1 - pan, 1 + pan])


def cloth(at, duration, pan, volume, band=(190, 1650)):
    """The folds of a sleeve. Small changes of pressure within a stroke."""
    t = np.arange(round(rate * duration)) / rate
    pressure = np.interp(t, np.linspace(0, duration, 15), rng.uniform(.3, 1, 15))
    place(at, volume * np.sin(np.pi * t / duration) ** 2 * pressure * noise(len(t), *band), pan)


def contact(at, pan, volume, modes, decay, attack=.002):
    """Short friction transient followed by the resonances of the material."""
    t = np.arange(round(rate * (decay * 6 + attack))) / rate
    body = np.zeros_like(t)
    for i, hz in enumerate(modes):
        phase = rng.uniform(0, 2 * np.pi)
        body += np.sin(2 * np.pi * hz * t + phase) * np.exp(-t * (1 + i * .53) / decay) / (1 + .76 * i)
    body += .42 * noise(len(t), 480, 3600) * np.exp(-t / .006)
    place(at, volume * body * (1 - np.exp(-t / attack)), pan)


# The air of the room and the low, uneven sound of the lamps.
for side in [-.72, .72]:
    place(-intro, .005 * noise(length, 87, 355) + .0014 * noise(length, 400, 1170), side)
    for t in rng.uniform(-intro, cue['duration'], round(3.7 * duration)):
        contact(t, side, rng.uniform(.002, .012), [rng.uniform(320, 1050), 1430], .009)

# The winding key. Three turns, with a few small brass teeth to each turn.
cloth(.08, .55, -.18, .029)
for turn in cue['wind']:
    cloth(turn - .16, .24, -.12, .016, (600, 2300))
    for tooth, offset in enumerate([-.113, -.079, -.052, -.028, 0]):
        contact(turn + offset, -.12, .045 + .008 * tooth, [1171, 2116, 3370], .022)
    contact(turn + .036, -.12, .04, [470, 996], .03)

clock, bottle = cue['clock'], cue['bottle']
for i, t in enumerate(np.arange(clock['lift'] + .5, cue['duration'], .5)):
    # As the view passes the counter, the escapement recedes into the room.
    distance = np.interp(t, cue['pan'], [1, .36])
    contact(t, -.34, .034 * distance, [765 + 203 * (i % 2), 1832], .016)
    contact(t + .014, -.34, .013 * distance, [1420, 2190], .012)

for obj, side in [(clock, -.48), (bottle, .48)]:
    lift, land = obj['lift'], obj['land']
    cloth(lift - .24, .39, side / 3, .02, (180, 700))
    cloth(lift, .85, side / 2, .025)
    cloth(land - .33, .43, side, .017)
    # The stand sounds first, then the object settles into it.
    contact(land, side, .098, [182, 315, 512, 836], .066, .004)
    contact(land + .022, side, .039, [348, 517, 928], .04)
    cloth(land + .18, .77, side, .026)

contact(clock['land'] + .006, -.48, .047, [957, 1535, 2391], .099)
cloth(bottle['lift'] - .77, .61, .19, .019)
contact(bottle['lift'] - .23, .15, .055, [394, 862], .055)
contact(bottle['land'] + .004, .48, .041, [1242, 2381, 3190], .146, .004)
cloth(6.44, .68, .18, .014, (120, 530))

# Short, diffuse reflections. No musical cue for the pan or the title.
for channel in range(2):
    t = np.arange(rate // 2) / rate
    ir = noise(len(t), 125, 3200) * np.exp(-t / .074) * (t > .012)
    ir /= np.linalg.norm(ir)
    mix[:, channel] += .24 * fftconvolve(mix[:, channel], ir)[:length]

t = np.arange(length) / rate - intro
fades = [-intro, cue['opening']['fadeIn'] - intro, cue['fade'] - .45, cue['duration']]
mix *= np.interp(t, fades, [0, 1, 1, 0])[:, None]
write(sys.argv[1], rate, np.int16(mix * (28000 / np.max(np.abs(mix)))))
