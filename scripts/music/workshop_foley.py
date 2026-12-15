"""Build the Workshop effects bank from Kenney's CC0 RPG sounds."""
import io
from pathlib import Path
import subprocess
import zipfile
import numpy as np
from scipy.signal import butter, sosfilt

rate = 24000
url = 'https://opengameart.org/sites/default/files/RPGsounds_Kenney.zip'
archive = zipfile.ZipFile(io.BytesIO(subprocess.check_output(['curl', '-fsSL', '--retry', '3', url])))
# One second per slot in workshopAudio.ts. Leave space for a release.
slots = ['handleCoins', 'bookFlip1', 'metalClick', 'bookPlace2', 'cloth3',
         'metalLatch', 'handleSmallLeather', 'metalPot2', 'creak2', 'footstep04', 'bookClose']
parts = []
for name in slots:
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', 'pipe:0',
                                   '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'],
                                  input=archive.read('OGG/' + name + '.ogg'))
    a = np.frombuffer(raw, '<f4')
    start = max(0, np.argmax(abs(a) > .03 * max(abs(a))) - 180)
    part = np.zeros(rate)
    clip = a[start:start + round(rate * .92)]
    part[:len(clip)] = clip / max(abs(clip))
    part[:100] *= np.linspace(0, 1, 100)
    part[-4000:] *= np.linspace(1, 0, 4000)
    parts.append(part)

# Overlapping vowel formants behind a wall. No words or recorded speech.
rng = np.random.default_rng(372)
crowd = np.zeros(5 * rate)
for _ in range(9):
    root = rng.uniform(95, 225)
    at = rng.integers(1000, rate * 3)
    for _ in range(rng.integers(3, 8)):
        t = np.arange(int(rate * rng.uniform(.12, .28))) / rate
        pitch = root * rng.uniform(.85, 1.15) * (1 + rng.uniform(-.4, .4)*t)
        phase = 2*np.pi * np.cumsum(pitch) / rate
        vowel = rng.uniform(290, 680)
        voice = sum(np.sin(k*phase)*np.exp(-((root*k-vowel)/220)**2)/k for k in range(1, 10))
        crowd[at:at+len(t)] += voice * np.maximum(0, np.sin(np.pi*t/t[-1]))**1.5
        at += len(t) + rng.integers(0, 1400)
crowd = sosfilt(butter(3, 660, fs=rate, output='sos'), crowd)
parts.append(crowd / max(abs(crowd)))
dest = Path(__file__).resolve().parents[2] / 'public/music/workshop-foley.mp3'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ar', str(rate), '-ac', '1', '-f', 'f32le',
                '-i', '-', '-q:a', '2', dest], input=(.83*np.concatenate(parts)).astype('<f4').tobytes(), check=True)
