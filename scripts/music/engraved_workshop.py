"""Render the Engraved Workshop from the existing room and a paired-string part.
Run after workshop.py and the copy into public/music. Requires numpy, scipy and ffmpeg.
"""
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt, oaconvolve

root = Path(__file__).resolve().parents[2] / 'public/music'
rate = 44100
rng = np.random.default_rng(127)
room = np.frombuffer(subprocess.check_output([
    'ffmpeg', '-v', 'error', '-i', str(root / 'workshop.mp3'),
    '-ar', str(rate), '-ac', '2', '-f', 'f32le', '-'
]), dtype='<f4').reshape(-1, 2)
strings = np.zeros_like(room)


def pluck(at, note, weight, length):
    """A double course with a short pick transient and a slight pitch scoop."""
    start = round(at * rate)
    t = np.arange(round(rate * length)) / rate
    f = 440 * 2 ** ((note - 69) / 12)
    position = rng.uniform(.135, .235)
    for side in (0, 1):
        u = np.maximum(t - side * .007, 0)
        phase = 2 * np.pi * f * (1 + side * .0026) * (u + .00019 * (1 - np.exp(-28 * u)))
        tone = np.zeros_like(t)
        for n in range(1, 15):
            amp = np.sin(n * np.pi * position) / n ** 1.28
            tone += amp * np.sin(n * phase * (1 + n*n*.000024)) * np.exp(-u * (2.24 + .52*n))
        tone *= np.minimum(u / .003, 1) * np.minimum((length - t) / .062, 1)
        pick = sosfilt(butter(2, [650, 3900], 'bandpass', fs=rate, output='sos'), rng.standard_normal(len(t)))
        tone += .096 * pick * np.exp(-95*t)
        pan = [.83, .55] if side == 0 else [.44, .76]
        strings[start:start+len(t)] += (weight * tone[:, None] * pan).astype('f')


# The thumb plays D and A under the treble line. Grace notes lean into
# F sharp from below. Times are performed offsets in seconds.
call = [(0, 38, .72, 2), (.048, 57, .49, 1.3), (.62, 62, .64, 1.2),
        (1.43, 63, .34, .18), (1.56, 66, .77, 1.5), (2.23, 57, .38, 1),
        (2.89, 55, .46, .74), (3.26, 54, .53, 1.35)]
answer = [(0, 45, .61, 2), (.19, 67, .68, .52), (.61, 66, .48, 1.3),
          (1.44, 57, .38, .8), (1.68, 63, .51, .72), (2.31, 62, .67, 2),
          (2.35, 50, .42, 1.6), (3.61, 57, .29, 1)]
turn = [(0, 43, .64, 1.6), (.052, 62, .55, 1.25), (.75, 70, .5, .32),
        (1.02, 69, .68, 1.24), (1.66, 67, .48, .58), (2.13, 66, .61, 1.4),
        (2.92, 45, .5, 1.6), (3.16, 57, .36, .94)]
close = [(0, 50, .56, 1.4), (.44, 51, .33, .24), (.62, 54, .56, 1),
         (1.46, 45, .46, 1), (2.23, 38, .59, 2.5), (2.29, 57, .31, 2),
         (2.39, 62, .44, 2)]
# Leave the distant market its solos at 14, 41, 66, 94, 122, 149 and 170 s.
for start, phrase, pace, accent in [
    (1.18, call, 1, .82), (6.46, answer, 1.09, .81),
    (21.6, turn, 1.13, .74), (27.5, close, 1.2, .72),
    (38.1, call[:3], .91, .52), (48.9, answer, .94, .72),
    (55.7, call, 1.21, .68), (73.6, close, .91, .71),
    (83.8, turn, 1, .86), (88.04, answer, .92, .68),
    (102.35, call, .95, .84), (107.2, turn, .89, .72), (111.8, close, 1.04, .8),
    (130.8, answer, 1.17, .81), (142.3, turn[:5], 1.04, .62),
    (159.7, call, 1.14, .76), (173.6, close, 1.07, .65),
]:
    for dt, key, strength, hold in phrase:
        pluck(start + dt * pace, key, strength * accent, hold)

# A short stereo reflection around the strings. The seven-second loop
# overlap carries only the original room tone.
t = np.arange(rate * 2) / rate
for channel in range(2):
    impulse = rng.standard_normal(len(t)) * np.exp(-4.6*t)
    impulse[:round(rate * .024)] = 0
    impulse /= np.linalg.norm(impulse)
    strings[:, channel] += .32 * oaconvolve(strings[:, channel], impulse.astype('f'))[:len(room)]
mix = room * .74 + strings * .28
assert np.max(np.abs(mix)) < .96
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '2',
                '-i', '-', '-codec:a', 'libmp3lame', '-q:a', '3', str(root / 'workshop-engraved.mp3')],
               input=mix.tobytes(), check=True)
