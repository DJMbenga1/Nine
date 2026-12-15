"""Render the five optional mono answers to engraved_workshop.py. See public/music/CREDITS.txt."""
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
from scipy.signal import butter, sosfilt, oaconvolve

out = Path(__file__).resolve().parents[2] / 'public/music'
source = 'https://nbrosowsky.github.io/tonejs-instruments/samples'
rate = 24000
rng = np.random.default_rng(576)
# Instrument, sampled pitches, octave displacement, note length, attack, level.
rooms = {
    'lab': ('guitar-acoustic', {'A3': 57, 'C4': 60, 'G4': 67}, 0, 1.55, .003, .26),
    'orrery': ('harp', {'D4': 62, 'A4': 69}, 0, 2.2, .004, .21),
    'automaton': ('xylophone', {'G4': 67, 'C5': 72}, 12, .68, .002, .21),
    'seance': ('contrabass', {'D2': 38, 'A2': 45}, -24, 1.4, .14, .23),
    'grimoire': ('flute', {'C4': 60, 'A4': 69}, 0, 1.08, .08, .134),
}
# A second player enters on the space between phrases. The returning fourth
# and falling semitone come back in inversion and finally in a low cadence.
answers = [
    [(0, 62, .78), (.68, 69, .57), (1.24, 67, .48), (1.61, 66, .75)],
    [(0, 67, .63), (.46, 66, .48), (1.2, 63, .52), (1.73, 62, .82)],
    [(0, 57, .75), (.92, 62, .56), (1.18, 63, .4), (1.89, 57, .58)],
    [(0, 66, .64), (.54, 67, .57), (1.05, 69, .71), (2.21, 62, .7)],
]
bars = [(2.15, 0), (9, 1), (24.3, 2), (31, 0), (50.4, 3), (59.2, 1),
        (76.7, 2), (84.6, 3), (89.7, 1), (104.2, 0), (109, 2), (115, 1),
        (133.5, 3), (144.3, 2), (162.6, 0), (175.6, 1)]


def read(instrument, key):
    path = Path(cache) / f'{instrument}-{key}.mp3'
    subprocess.run(['curl', '-fsSL', '--retry', '3', f'{source}/{instrument}/{key}.mp3', '-o', path], check=True)
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'])
    a = np.frombuffer(raw, '<f4')
    return a / np.max(np.abs(a))


for room, (instrument, notes, shift, length, attack, level) in rooms.items():
    with TemporaryDirectory() as cache:
        bank = {pitch: read(instrument, name) for name, pitch in notes.items()}
    stem = np.zeros(rate * 187)
    for start, variation in bars:
        phrase = answers[variation]
        for i, (beat, note, weight) in enumerate(phrase):
            hold = length
            if room in ('seance', 'grimoire') and i < 3:
                hold = min(hold, phrase[i+1][0] - beat + .11)
            if room == 'seance' and i == 2:
                continue
            if room == 'orrery' and i == 3:
                note += 12
            if room == 'automaton' and i == 1:
                beat -= .084
            at = round(rate * (start + beat + rng.uniform(-.021, .021)))
            pitch = min(bank, key=lambda k: abs(note + shift - k))
            sample = bank[pitch]
            t = np.arange(round(rate * hold)) / rate
            index = t * rate * 2 ** ((note + shift - pitch) / 12)
            voice = np.interp(index, np.arange(len(sample)), sample, right=0)
            voice *= np.minimum(t / attack, 1) * np.minimum((hold - t) / min(.24, hold/3), 1)
            stem[at:at+len(t)] += voice * weight * level
            if room == 'lab' and i == 1:
                # A soft slide just ahead of the left hand changing position.
                u = np.arange(2800) / rate
                slide = sosfilt(butter(2, [1200, 3800], 'bandpass', fs=rate, output='sos'), rng.normal(size=len(u)))
                stem[at-len(u):at] += .009 * slide * np.sin(np.pi*u/u[-1])**2
    t = np.arange(rate*2) / rate
    room_ir = rng.normal(size=len(t)) * np.exp(-4*t)
    room_ir[:720] = 0
    room_ir /= np.linalg.norm(room_ir)
    stem += .28 * oaconvolve(stem, room_ir)[:len(stem)]
    # Quiet sympathetic strings tuned to the open fifth.
    if room in ('lab', 'orrery'):
        for freq in (146.83, 220, 293.66):
            stem += .24 * sosfilt(butter(1, [freq-1, freq+1], 'bandpass', fs=rate, output='sos'), stem)
    assert max(abs(stem)) < .6
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1',
                    '-i', '-', '-codec:a', 'libmp3lame', '-q:a', '3', out / f'workshop-{room}.mp3'],
                   input=stem.astype('<f4').tobytes(), check=True)
