"""Shared toolkit for the music: a tempo clock, MIDI stems rendered through FluidSynth, numpy-synthesized
stems, a convolution room, and a gentle master. Everything is placed in seconds."""
import os
import subprocess

import mido
import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, 'work')
os.makedirs(WORK, exist_ok=True)

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    """'C#4' -> 61, 'Bb3' -> 58, 'Fx5' (double sharp) -> 79."""
    letter, rest = name[0], name[1:]
    acc = 0
    while rest and rest[0] in '#bx':
        acc += {'#': 1, 'b': -1, 'x': 2}[rest[0]]
        rest = rest[1:]
    return 12 * (int(rest) + 1) + NOTE[letter] + acc


def line(text):
    """'r3 G#4:2 B4:1' -> [(None, 3), (68, 2), (71, 1)]. A bare token without ':' lasts 1."""
    out = []
    for tok in text.split():
        if tok[0] == 'r':
            out.append((None, float(tok[1:] or 1)))
            continue
        name, _, dur = tok.partition(':')
        out.append((midi(name), float(dur or 1)))
    return out


class Clock:
    """Beats to seconds through a tempo curve: (beat, bpm) points, the tempo moving linearly between."""

    def __init__(self, points, total_beats):
        step = 1 / 96
        b = np.arange(0, total_beats + 16, step)
        bpm = np.interp(b, [p[0] for p in points], [p[1] for p in points])
        self.b = b
        self.t = np.concatenate([[0.0], np.cumsum(60.0 / bpm * step)[:-1]])

    def sec(self, beat):
        return float(np.interp(beat, self.b, self.t))


class Stem:
    """One instrument on one MIDI channel, every event in seconds."""

    def __init__(self, name, program, pan=64, volume=100, channel=0, bank=0):
        self.name, self.program, self.pan, self.volume, self.channel, self.bank = name, program, pan, volume, channel, bank
        self.events = []
        self.end = 0.0

    def note(self, t, dur, pitch, vel):
        vel = int(max(1, min(127, round(vel))))
        t = max(0.0, t)
        self.events.append((t, 1, ('on', pitch, vel)))
        self.events.append((t + max(0.02, dur), 0, ('off', pitch)))
        self.end = max(self.end, t + dur)

    def cc(self, t, num, val):
        self.events.append((max(0.0, t), 2, ('cc', num, int(max(0, min(127, round(val)))))))

    def ramp(self, t0, t1, num, v0, v1, steps=24):
        for i in range(steps + 1):
            f = i / steps
            self.cc(t0 + (t1 - t0) * f, num, v0 + (v1 - v0) * f)

    def bend(self, t, cents, rng=200):
        val = int(max(-8192, min(8191, round(cents / rng * 8192))))
        self.events.append((max(0.0, t), 2, ('bend', val)))

    def write(self, path, tail=5.0):
        tpb, per_sec = 480, 960  # 120 bpm: 960 ticks a second
        mf = mido.MidiFile(ticks_per_beat=tpb)
        tr = mido.MidiTrack()
        mf.tracks.append(tr)
        ch = self.channel
        tr.append(mido.MetaMessage('set_tempo', tempo=500000, time=0))
        if self.bank:
            tr.append(mido.Message('control_change', channel=ch, control=0, value=self.bank, time=0))
        tr.append(mido.Message('program_change', channel=ch, program=self.program, time=0))
        for num, val in ((7, self.volume), (10, self.pan), (91, 0), (93, 0), (11, 127), (101, 0), (100, 0), (6, 2), (38, 0)):
            tr.append(mido.Message('control_change', channel=ch, control=num, value=val, time=0))
        last = 0
        for t, _, ev in sorted(self.events, key=lambda e: (e[0], e[1])):
            tick = int(round(t * per_sec))
            delta, last = tick - last, tick
            if ev[0] == 'on':
                tr.append(mido.Message('note_on', channel=ch, note=ev[1], velocity=ev[2], time=delta))
            elif ev[0] == 'off':
                tr.append(mido.Message('note_off', channel=ch, note=ev[1], velocity=0, time=delta))
            elif ev[0] == 'cc':
                tr.append(mido.Message('control_change', channel=ch, control=ev[1], value=ev[2], time=delta))
            else:
                tr.append(mido.Message('pitchwheel', channel=ch, pitch=ev[1], time=delta))
        end_tick = int(round((self.end + tail) * per_sec))
        tr.append(mido.Message('control_change', channel=ch, control=110, value=0, time=max(0, end_tick - last)))
        mf.save(path)


def render(stem, piece):
    """The stem through FluidSynth, dry, as a stereo float array."""
    mid = os.path.join(WORK, f'{piece}-{stem.name}.mid')
    wav = os.path.join(WORK, f'{piece}-{stem.name}.wav')
    stem.write(mid)
    subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.5', '-r', str(SR), '-O', 'float',
                    '-T', 'wav', '-F', wav, SF2, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    data, sr = sf.read(wav, dtype='float32', always_2d=True)
    assert sr == SR
    return data


# ---------- small DSP ----------

def sos(kind, freq, order=2):
    return butter(order, freq, kind, fs=SR, output='sos')


def filt(x, kind, freq, order=2):
    return sosfilt(sos(kind, freq, order), x, axis=0)


def env_exp(n, decay):
    return np.exp(-np.arange(n) / SR / decay)


def place(buf, start, sig, gain=1.0, pan=0.0):
    """Add a mono or stereo signal into a stereo buffer at `start` seconds; pan -1..1 for mono."""
    i = int(round(start * SR))
    if i >= len(buf):
        return
    if sig.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * l, sig * r], axis=1) * np.sqrt(2)
    n = min(len(sig), len(buf) - i)
    buf[i:i + n] += sig[:n] * gain


def room(rt60=2.2, predelay=0.018, bright=1.0, seed=3, early=True):
    """A stereo impulse response: early taps, then a diffuse tail whose highs die sooner than its lows."""
    n = int(SR * rt60 * 1.15)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for ch in range(2):
        noise = rng.standard_normal(n)
        lo = sosfilt(sos('low', 400), noise)
        mid = sosfilt(sos('band', [400, 2800]), noise)
        hi = sosfilt(sos('high', 2800), noise)
        tail = (lo * np.exp(-6.91 * t / (rt60 * 1.05)) + mid * np.exp(-6.91 * t / (rt60 * 0.8))
                + hi * bright * 0.7 * np.exp(-6.91 * t / (rt60 * 0.4)))
        onset = np.clip(t / 0.03, 0, 1)
        ir[:, ch] = tail * onset
    if early:
        for k, (d, g) in enumerate([(0.007, 0.5), (0.013, 0.38), (0.019, 0.3), (0.027, 0.24), (0.034, 0.2), (0.043, 0.15)]):
            ch = k % 2
            ir[int(d * SR), ch] += g * 6
    pad = np.zeros((int(predelay * SR), 2))
    ir = np.concatenate([pad, ir])
    return ir / np.sqrt(np.sum(ir ** 2) / 2) * 0.6


def reverb(x, ir):
    mono = x.mean(axis=1)
    out = np.stack([fftconvolve(mono, ir[:, 0]), fftconvolve(mono, ir[:, 1])], axis=1)
    return out[:len(x)]


def compress(x, threshold_db=-20, ratio=2.0, attack=0.02, release=0.25, block=256):
    n = len(x) // block
    mono = np.abs(x[:n * block]).max(axis=1).reshape(n, block)
    level = np.sqrt(np.mean(mono ** 2, axis=1)) + 1e-9
    db = 20 * np.log10(level)
    want = np.minimum(0, (threshold_db - db) * (1 - 1 / ratio))
    g = np.zeros(n)
    cur = 0.0
    a = np.exp(-block / SR / attack)
    r = np.exp(-block / SR / release)
    for i in range(n):
        coef = a if want[i] < cur else r
        cur = coef * cur + (1 - coef) * want[i]
        g[i] = cur
    gain = 10 ** (np.interp(np.arange(len(x)), np.arange(n) * block + block / 2, g) / 20)
    return x * gain[:, None]


def limit(x, ceiling=0.89, block=128, release=0.12):
    n = len(x) // block + 1
    padded = np.zeros((n * block, 2))
    padded[:len(x)] = x
    peak = np.abs(padded).max(axis=1).reshape(n, block).max(axis=1)
    peak = np.maximum(peak, np.concatenate([peak[1:], [0]]))  # a block of lookahead
    want = np.minimum(1.0, ceiling / (peak + 1e-9))
    g = np.ones(n)
    cur = 1.0
    r = np.exp(-block / SR / release)
    for i in range(n):
        cur = want[i] if want[i] < cur else r * cur + (1 - r) * want[i]
        g[i] = cur
    gain = np.interp(np.arange(len(x)), np.arange(n) * block, g)
    return x * gain[:, None]


def mixdown(parts, length, ir, fade_in=0.02, fade_out=3.0):
    """parts: list of (stereo array, gain, reverb send). Sums them, adds the room, glues and limits."""
    n = int(length * SR)
    dry = np.zeros((n, 2))
    send = np.zeros((n, 2))
    levels = []
    for audio, gain, wet in parts:
        active = np.abs(audio).max(axis=1) > 1e-4
        rms = np.sqrt(np.mean((audio[active] * gain) ** 2)) if active.any() else 0
        levels.append(round(20 * np.log10(rms + 1e-9), 1))
    print('part levels (dB RMS while sounding):', levels)
    for audio, gain, wet in parts:
        m = min(n, len(audio))
        dry[:m] += audio[:m] * gain
        send[:m] += audio[:m] * gain * wet
    mix = dry + reverb(send, ir)
    mix = filt(mix, 'high', 32)
    mix = compress(mix, threshold_db=-22, ratio=1.8)
    fi = int(fade_in * SR)
    fo = int(fade_out * SR)
    mix[:fi] *= np.linspace(0, 1, fi)[:, None]
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    mix /= np.abs(mix).max() + 1e-9
    mix *= 0.7
    return limit(mix, 0.89)


def normalize(raw, wav, lufs):
    """Two passes: measure, then normalize linearly to the measured figures, so every piece lands on the
    same loudness and none is judged louder-is-better."""
    import json
    probe = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', raw, '-af',
                            f'loudnorm=I={lufs}:TP=-1.5:LRA=20:print_format=json', '-f', 'null', '-'],
                           check=True, capture_output=True, text=True).stderr
    m = json.loads(probe[probe.rindex('{'):probe.rindex('}') + 1])
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af',
                    f"loudnorm=I={lufs}:TP=-1.5:LRA=20:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
                    f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}",
                    '-ar', str(SR), wav], check=True)


def master(parts, length, ir, out_name, lufs=-17.0, fade_in=0.02, fade_out=3.0):
    """A preview: the mix normalized, as WAV and MP3 beside the sketches."""
    mix = mixdown(parts, length, ir, fade_in, fade_out)
    raw = os.path.join(WORK, f'{out_name}-raw.wav')
    sf.write(raw, mix.astype(np.float32), SR, subtype='FLOAT')
    out_dir = os.path.join(HERE, 'out')
    os.makedirs(out_dir, exist_ok=True)
    wav = os.path.join(out_dir, f'{out_name}.wav')
    mp3 = os.path.join(out_dir, f'{out_name}.mp3')
    normalize(raw, wav, lufs)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k', mp3], check=True)
    return wav, mp3


def master_loop(parts, loop_start, loop_end, tail, ir, name, lufs=-18.0, quality=4):
    """A track for the game: the loop body and then its tail, which rings on under the next pass. No fade in;
    a short fade only at the very end of the tail. Writes game/<name>.mp3 and game/<name>.json (the loop)."""
    import json
    length = loop_end + tail
    mix = mixdown(parts, length, ir, fade_in=0.004, fade_out=min(1.5, tail * 0.4))
    raw = os.path.join(WORK, f'game-{name}-raw.wav')
    sf.write(raw, mix.astype(np.float32), SR, subtype='FLOAT')
    out_dir = os.path.join(HERE, 'game')
    os.makedirs(out_dir, exist_ok=True)
    wav = os.path.join(WORK, f'game-{name}.wav')
    normalize(raw, wav, lufs)
    mp3 = os.path.join(out_dir, f'{name}.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', str(quality), mp3], check=True)
    loop = {'loopStart': round(loop_start, 4), 'loopEnd': round(loop_end, 4), 'length': round(length, 4)}
    with open(os.path.join(out_dir, f'{name}.json'), 'w') as f:
        json.dump(loop, f)
    print(name, loop, f'{os.path.getsize(mp3) / 1e6:.2f} MB')
    return mp3, loop


class Human:
    """Small, seeded imperfections: a player's timing and touch."""

    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)

    def t(self, spread=0.008):
        return float(self.rng.normal(0, spread))

    def v(self, base, spread=6):
        return base + float(self.rng.normal(0, spread))

    def pick(self, seq):
        return seq[int(self.rng.integers(len(seq)))]


def lufs_of(wav):
    """Integrated loudness and true peak of a file, as ffmpeg's loudnorm measures them."""
    import json
    probe = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', wav, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                           check=True, capture_output=True, text=True).stderr
    m = json.loads(probe[probe.rindex('{'):probe.rindex('}') + 1])
    return float(m['input_i']), float(m['input_tp'])


def master_layers(layers, ranges, loop_end, tail, ir, name, preview, lufs=-18.0, quality=5):
    """A piece for the game as layers that play together and sum to the whole: layers is {layer: [(audio, gain,
    wet), ...]}. Each layer takes its own share of the room, and all of them the same overall gain, set so the
    whole, every layer at full, sits at `lufs`. There is no compressor here: it would act on each layer alone
    differently from the whole. Writes game/<name>-<layer>.mp3 and game/<name>.json, a preview of the whole, and
    a second preview whose layers follow a made-up Measure (calm, growing tense, easing) by `ranges`, the
    {layer: (gain when calm, gain when tense)} the game uses."""
    import json
    length = loop_end + tail
    n = int(length * SR)
    fo = int(min(1.5, tail * 0.4) * SR)
    stems = {}
    for layer, parts in layers.items():
        dry = np.zeros((n, 2))
        send = np.zeros((n, 2))
        for audio, gain, wet in parts:
            m = min(n, len(audio))
            dry[:m] += audio[:m] * gain
            send[:m] += audio[:m] * gain * wet
        mix = filt(dry + reverb(send, ir), 'high', 32)
        mix[-fo:] *= (np.cos(np.linspace(0, np.pi / 2, fo)) ** 2)[:, None]
        stems[layer] = mix
    whole = sum(stems.values())
    raw = os.path.join(WORK, f'layers-{name}-whole.wav')
    sf.write(raw, whole.astype(np.float32), SR, subtype='FLOAT')
    measured, peak = lufs_of(raw)
    gain_db = min(lufs - measured, -1.5 - peak)
    gain = 10 ** (gain_db / 20)
    out_dir = os.path.join(HERE, 'game')
    os.makedirs(out_dir, exist_ok=True)
    for layer, mix in stems.items():
        wav = os.path.join(WORK, f'layers-{name}-{layer}.wav')
        sf.write(wav, (mix * gain).astype(np.float32), SR, subtype='FLOAT')
        mp3 = os.path.join(out_dir, f'{name}-{layer}.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', str(quality), mp3], check=True)
        print(f'  {name}-{layer}.mp3 {os.path.getsize(mp3) / 1e6:.2f} MB')
    with open(os.path.join(out_dir, f'{name}.json'), 'w') as f:
        json.dump({'loopStart': 0.0, 'loopEnd': round(loop_end, 4), 'length': round(length, 4), 'layers': list(stems),
                   'ranges': ranges}, f)
    previews = os.path.join(HERE, 'out')
    os.makedirs(previews, exist_ok=True)
    t = np.arange(n) / SR
    # A made-up Measure for the second preview: calm for a quarter, growing tense to three fifths, then easing.
    tension = np.interp(t, [0, loop_end * 0.25, loop_end * 0.6, loop_end * 0.8, length], [0, 0, 1, 1, 0.3])
    for label, mix in (('', whole), ('-dynamic', sum(stems[k] * (ranges[k][0] + (ranges[k][1] - ranges[k][0]) * tension)[:, None]
                                                      for k in stems))):
        wav = os.path.join(previews, f'{preview}{label}.wav')
        out = mix * gain
        out[-int(3 * SR):] *= np.linspace(1, 0, int(3 * SR))[:, None] ** 1.5
        sf.write(wav, out.astype(np.float32), SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '192k',
                        wav[:-4] + '.mp3'], check=True)
    print(name, f'{measured:.1f} LUFS before, gain {gain_db:+.1f} dB')
