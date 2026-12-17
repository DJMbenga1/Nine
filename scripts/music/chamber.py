"""Build the playable strings, contacts and four-bar answer to the study. See public/music/CREDITS.txt."""
from pathlib import Path
import subprocess
import zipfile

import numpy as np
from scipy.signal import butter, oaconvolve, sosfilt

root = Path(__file__).resolve().parent
cache = root / 'work' / 'chamber'
cache.mkdir(exist_ok=True, parents=True)
out = root.parents[1] / 'public/music'
sr = 32000


def fetch(url, name):
    path = cache / name
    if not path.exists():
        path.write_bytes(subprocess.check_output(['curl', '-fsSL', '--retry', '3', url]))
    return path


def read(data, channels=1):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', '-', '-ar', str(sr), '-ac', str(channels),
                                   '-f', 'f32le', '-'], input=data)
    return np.frombuffer(raw, '<f4').reshape(-1, channels).squeeze().astype(float)


def write(name, data):
    assert np.max(abs(data)) < .98 and np.isfinite(data).all()
    channels = 1 if data.ndim == 1 else 2
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', str(channels),
                    '-i', '-', '-codec:a', 'libmp3lame', '-q:a', '1', out / (name + '.mp3')],
                   input=data.astype('<f4').tobytes(), check=True)


def band(x, low, high):
    return sosfilt(butter(2, [low, high], fs=sr, btype='bandpass', output='sos'), x, axis=0)


def rms(x):
    return np.sqrt(np.mean(x*x))


def trim(x):
    # Keep a few milliseconds of the finger or wood that comes before the transient.
    return x[max(0, np.argmax(abs(x) > .035 * max(abs(x))) - 112):]


def slot(x, length, seconds, release, level, window):
    part = np.zeros(sr * length)
    n = min(len(x), round(sr * seconds))
    t = np.arange(n) / sr
    part[:n] = x[:n] * np.minimum(1, t/.002) * np.sin(np.minimum(1, (n/sr-t)/release) * np.pi/2)**2
    return part * min(.84 / max(abs(part)), level / rms(part[:round(window*sr)]))


# MIDI roots and measured fundamentals in the body of each recording. Bring the
# relatively flat upper harp strings into tune with both the guitar and the score.
instruments = {
    'guitar-acoustic': [(38, 73.3), (45, 110.3), (50, 146.6), (54, 184.8), (57, 220.1),
                        (62, 293.2), (66, 370.5), (69, 440.1), (74, 587.2)],
    'harp': [(48, 130.6), (52, 164.3), (55, 194.9), (59, 245.4), (62, 291.5), (65, 349),
             (69, 437.5), (72, 519.9), (76, 654.5), (79, 780.8), (83, 983), (86, 1169.9), (89, 1392)],
    'piano': [(49, 138.4), (56, 207.4), (64, 329.2), (68, 415.4), (71, 494.1),
              (73, 554.8), (75, 622.8), (76, 658.2), (80, 832.9)],
}
names = 'C Cs D Ds E F Fs G Gs A As B'.split()
takes = []
piano = {}
for instrument, keys in instruments.items():
    for key, hz in keys:
        note = names[key % 12] + str(key // 12 - 1)
        url = f'https://nbrosowsky.github.io/tonejs-instruments/samples/{instrument}/{note}.mp3'
        x = trim(read(fetch(url, f'{instrument}_{note}.mp3').read_bytes()))
        pos = np.arange(len(x))
        x = np.interp(pos * (440 * 2**((key-69)/12) / hz), pos, x, right=0)
        x = band(x, 48, 6100 if instrument == 'guitar-acoustic' else 4900)
        if instrument == 'piano':
            piano[key] = x / rms(x[:sr//3])
        # Equalise the first quarter second, with a softer treble register.
        level = .168 * 2 ** (-max(0, key-62)/42)
        takes.append(slot(x, 3, 2.94, .64, level, .25))
write('chamber', np.concatenate(takes))

files = 'https://opengameart.org/sites/default/files/'
wood = zipfile.ZipFile(fetch(files + '100-CC0-wood-metal-SFX.zip', 'wood.zip'))
house = zipfile.ZipFile(fetch(files + '100-CC0-SFX_0.zip', 'house.zip'))
rpg = zipfile.ZipFile(fetch(files + 'RPGsounds_Kenney.zip', 'kenney.zip'))


def contact(archive, name, cutoff=6800):
    return trim(band(read(archive.read(name + '.ogg')), 78, cutoff))


# Five weights of dry timber with a shorter, harder contact at the surface.
contacts = []
for body, edge in [('wood_hit_04', 'wood_hit_01'), ('wood_hit_08', 'wood_hit_06'),
                   ('wood_hammer_02', 'wood_hit_03'), ('wood_hit_04', 'wood_hit_05'),
                   ('wood_hit_08', 'wood_hit_02')]:
    a = slot(contact(wood, body, 3800), 1, .25, .12, .135, .09)
    b = slot(contact(wood, edge), 1, .085, .05, .09, .045)
    contacts.append(slot(a + .68*np.roll(b, 55), 1, .29, .04, .15, .08))

for archive, names, duration, cutoff in [
    (house, ['paper_01', 'paper_02', 'paper_03'], .56, 5200),
    (house, ['switch_01', 'switch_02'], .16, 5800),
    (rpg, ['OGG/cloth2', 'OGG/cloth4', 'OGG/cloth1'], .57, 4300),
    (rpg, ['OGG/bookPlace1', 'OGG/bookPlace3'], .28, 4900),
    (house, ['glass_02', 'glass_04'], .44, 5400),
    (wood, ['keys_03', 'metal_hit_01'], .46, 6000),
    (house, ['plop_01', 'plop_02', 'splash_02'], .65, 4700),
    (rpg, ['OGG/handleCoins2'], .33, 7200),
    (house, ['bell_01'], .94, 5300),
]:
    for name in names:
        contacts.append(slot(contact(archive, name, cutoff), 1, duration, .09, .125, .16))
write('contacts', np.concatenate(contacts))

# Four bars in 12/8. Let the C#m9 at the end of the recorded nocturne hang in
# the air. Long overlapping windows of the last chord retain the piano's beating
# and the cello's bow. Keep channels together so it also works on one speaker.
study = read((out / 'study.mp3').read_bytes(), 2)
rng = np.random.default_rng(810)
bed = np.zeros((24*sr, 2))
for i in range(24):
    start = round(rng.uniform(84.25, 87.6)*sr)
    grain = study[start:start+sr*2]
    win = np.sin(np.linspace(0, np.pi, len(grain)))**2
    at = round(i*.925*sr)
    bed[at:at+len(grain)] += grain * win[:, None] / rms(grain)
bed = band(bed, 92, 1100)
# Echo G# B D# C# (the first bar) at half speed, then leave space for
# the cello's E and the open fifth to lead back to the original downbeat.
answer = np.zeros_like(bed)
for beat, note, weight in [(1.6, 49, .64), (6, 68, .61), (10.1, 71, .42), (12, 75, .55),
                            (19.8, 73, .53), (24.2, 56, .53), (27, 64, .48), (32.9, 71, .39),
                            (36, 68, .54), (40.2, 56, .38), (43, 75, .29)]:
    at = round(beat*sr*5/12)
    part = piano[note][:min(6*sr, len(answer)-at)]
    t = np.arange(len(part))/sr
    voice = part * weight * np.exp(-.4*t) * np.minimum(1, t/.017) * np.minimum(1, (t[-1]-t)/.42)
    pan = (note-63)/62
    answer[at:at+len(t)] += voice[:, None] * np.sqrt([1-pan, 1+pan])
answer = band(answer, 72, 2400)
for c in range(2):
    t = np.arange(sr*5)/sr
    ir = band(rng.normal(size=len(t)), 105, 3100) * np.exp(-1.6*t) * np.minimum(1, t/.05)
    answer[:, c] += .65 * oaconvolve(answer[:, c], ir/np.linalg.norm(ir))[:len(answer)]
t = np.arange(len(bed))/sr
swell = np.interp(t, [0, 1.8, 6, 11, 16, 19.8, 23, 24], [0, .84, 1, .77, .93, 1, 0, 0])
coda = .023 * bed / rms(bed) * swell[:, None] + .018 * answer / rms(answer)
write('study-coda', coda)
