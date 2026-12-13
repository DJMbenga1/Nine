"""Simulate the game's loop: decode the MP3 (every layer of a piece in layers, summed), start the next pass at
loopEnd (from loopStart) over the first pass's tail, and print the level in 250 ms windows around the seam. Also
writes a 20 s excerpt across the seam."""
import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf

os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs('work', exist_ok=True)
name = sys.argv[1]
loop = json.load(open(f'game/{name}.json'))
# A piece in layers is heard whole: every layer at full, as when the Measure is tense.
x = None
for part in [f'{name}-{layer}' for layer in loop['layers']] if 'layers' in loop else [name]:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'game/{part}.mp3', f'work/seam-{part}.wav'], check=True)
    y, sr = sf.read(f'work/seam-{part}.wav', always_2d=True)
    x = y if x is None else x + y
end = int(loop['loopEnd'] * sr)
start = int(loop['loopStart'] * sr)
second = x[start:]
out = np.zeros((end + len(second), 2))
out[:len(x)] += x
out[end:end + len(second)] += second
w = int(0.25 * sr)
lv = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
print(f'{name}: loop {loop}, decoded {len(x) / sr:.2f} s')
print('  windows before seam:', [round(lv(out[end - k * w:end - (k - 1) * w]), 1) for k in range(8, 0, -1)])
print('  windows after seam: ', [round(lv(out[end + k * w:end + (k + 1) * w]), 1) for k in range(0, 8)])
print('  same windows at the very start of the file:', [round(lv(x[start + k * w:start + (k + 1) * w]), 1) for k in range(0, 8)])
print('  peak across the seam: %.2f' % np.abs(out[end - 4 * sr:end + 8 * sr]).max())
sf.write(f'work/seam-{name}-excerpt.wav', out[end - 10 * sr:end + 10 * sr].astype(np.float32), sr)
