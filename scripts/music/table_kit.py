"""Shared by the table pieces. Everything at the table is centred on D, and its harmony always holds the D
major pentatonic (D E F# A B) the Crescendo's strings pluck, so no scoring action can clash with it. Nothing
goes high: the strings own the air above A4."""
import os

import numpy as np

import mk

GAME = os.environ.get('GAME') == '1'

# Chords as (bass notes, upper voicing). The upper voices use only the pentatonic's five notes.
CHORDS = {
    'D': ([38, 45], [54, 57, 59, 64]),       # D6/9: D A | F# A B E
    'Bm': ([35, 42], [50, 54, 57, 59]),      # Bm7: B F# | D F# A B
    'G': ([31, 43], [50, 54, 57, 59]),       # Gmaj9 without its third: G | D F# A B
    'A': ([33, 45], [50, 52, 57, 59]),       # Asus4 add9: A | D E A B
    'Em': ([40, 47], [50, 54, 59, 62]),      # Em11 without its third: E B | D F# B D
}


def level(audio):
    active = np.abs(audio).max(axis=1) > 1e-4
    return 20 * np.log10(np.sqrt(np.mean(audio[active] ** 2)) + 1e-9) if active.any() else -120


def felt(audio, cutoff=2200):
    """A piano with felt between hammer and string: the same notes with the brightness taken off."""
    return mk.filt(audio, 'low', cutoff)


class Pad:
    """Held chords that crossfade: alternate chords go to two channels, so one can fade in while the other
    fades out (expression is per channel). The last chord fades out by the loop's end."""

    def __init__(self, name, program, pan=64, volume=96):
        self.stems = [mk.Stem(f'{name}-a', program, pan=pan, volume=volume),
                      mk.Stem(f'{name}-b', program, pan=pan, volume=volume)]
        self.count = 0

    def hold(self, t0, t1, notes, vel, rise=2.0, fall=2.0, peak=100):
        stem = self.stems[self.count % 2]
        self.count += 1
        for p in notes:
            stem.note(t0, t1 + fall * 0.5 - t0, p, vel)
        stem.ramp(t0, t0 + rise, 11, 0, peak, steps=12)
        stem.ramp(t1 - fall * 0.5, t1 + fall * 0.5, 11, peak, 0, steps=12)

    def render(self, piece):
        a, b = (mk.render(s, piece) for s in self.stems)
        n = max(len(a), len(b))
        out = np.zeros((n, 2), dtype=np.float32)
        out[:len(a)] += a
        out[:len(b)] += b
        return out


def finish(targets, length, loop_end, tail, ir, preview, game_name):
    parts = []
    for label, audio, target, wet in targets:
        gain = 10 ** ((target - level(audio)) / 20)
        parts.append((audio, gain, wet))
        print(f'  {label:10s} gain {gain:.3f}')
    print(mk.master(parts, length, ir, preview, lufs=-18, fade_out=4.0))
    if GAME:
        mk.master_loop(parts, 0.0, loop_end, tail, ir, game_name)
    print(f'loop {loop_end:.3f} s, file {length:.1f} s')


# ---------- synthesized instruments shared by the table and the Omen ----------
SR = mk.SR


def handpan(f, v, rng, dur=4.5, dark=0.0):
    """A steel handpan note: a fundamental, its octave and the compound fifth that a handpan is tuned to, each
    a pair a fraction of a hertz apart so it shimmers slowly, a soft attack and the thump of the hand."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, g, d in ((1.0, 1.0, 2.8), (2.0, 0.42 * (1 - 0.5 * dark), 1.7), (3.0, 0.16 * (1 - 0.7 * dark), 0.9),
                        (4.03, 0.04 * (1 - dark), 0.35)):
        for beat, share in ((0.0, 1.0), (0.55, 0.45)):
            out += np.sin(2 * np.pi * (f * ratio + beat) * t + rng.uniform(0, 6)) * np.exp(-t / d) * g * share
    out *= 1 - np.exp(-t / 0.005)
    thump = mk.filt(rng.standard_normal(n), 'low', 900) * np.exp(-t / 0.008) * 0.12
    return (out + thump) * v


def frame(v, rng, low=58.0, decay=0.32):
    """A frame drum played with the fingers' flesh: a low, round note, more felt than heard."""
    n = int(0.8 * SR)
    t = np.arange(n) / SR
    f = low + 22 * np.exp(-t / 0.035)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay)
    skin = mk.filt(rng.standard_normal(n), 'low', 380) * np.exp(-t / 0.02) * 0.3
    return (body + skin) * v


def tap(v, rng):
    """A fingertip near the rim: a small dry knock."""
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    knock = np.sin(2 * np.pi * rng.uniform(520, 640) * t) * np.exp(-t / 0.028) * 0.5
    tick = mk.filt(rng.standard_normal(n), 'band', [800, 2600]) * np.exp(-t / 0.007) * 0.35
    return (knock + tick) * v


def brush(v, rng):
    """The palm brushed across the skin: a soft swish, no edge."""
    n = int(0.22 * SR)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(t / 0.16, 0, 1)) ** 2
    return mk.filt(rng.standard_normal(n), 'band', [700, 2600]) * env * 0.4 * v


def gong(f, v, rng, dur=9.0):
    """A low gong swelling out of nothing: inharmonic partials, slow to bloom, slow to go."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, g, d in ((1.0, 1.0, 5.0), (1.48, 0.55, 3.8), (2.27, 0.4, 3.0), (2.98, 0.22, 2.2), (4.13, 0.1, 1.4)):
        out += np.sin(2 * np.pi * f * ratio * t + rng.uniform(0, 6)) * np.exp(-t / d) * g
    swell = np.clip(t / 1.8, 0, 1) ** 2
    return out * swell * v


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def finish_layers(targets, layers, ranges, length, loop_end, tail, ir, preview, game_name):
    """As finish, but the parts are grouped into layers the game can bring in and out: layers is
    {layer: [labels]}, ranges {layer: (gain when calm, gain when tense)}."""
    by_label = {}
    for label, audio, target, wet in targets:
        gain = 10 ** ((target - level(audio)) / 20)
        by_label[label] = (audio, gain, wet)
        print(f'  {label:10s} gain {gain:.3f}')
    groups = {layer: [by_label[label] for label in labels] for layer, labels in layers.items()}
    assert sorted(sum(layers.values(), [])) == sorted(by_label), 'every part belongs to exactly one layer'
    mk.master_layers(groups, ranges, loop_end, tail, ir, game_name, preview)
    print(f'loop {loop_end:.3f} s, file {length:.1f} s')
