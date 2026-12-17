"""Build the Workshop effects bank from Kenney's CC0 RPG sounds."""
import io
from pathlib import Path
import subprocess
import zipfile
import numpy as np

rate = 24000
url = 'https://opengameart.org/sites/default/files/RPGsounds_Kenney.zip'
archive = zipfile.ZipFile(io.BytesIO(subprocess.check_output(['curl', '-fsSL', '--retry', '3', url])))
# One second per slot in src/samples.ts. Leave space for a release.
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

dest = Path(__file__).resolve().parents[2] / 'public/music/workshop-foley.mp3'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ar', str(rate), '-ac', '1', '-f', 'f32le',
                '-i', '-', '-q:a', '2', dest], input=(.83*np.concatenate(parts)).astype('<f4').tobytes(), check=True)
