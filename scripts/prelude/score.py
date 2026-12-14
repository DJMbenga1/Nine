"""The prelude's sound, cut to the beats in beats.ts (change one, change the other).
Both films, film.ts and film-engraved.ts, are cut to those beats, so this one score fits either.

Peaceful turned dramatic, in the game's idiom: plucked nylon-like strings on D major
pentatonic (the Crescendo's ladder from D3), a small bell, stone and wood, torches.
Writes a 44.1 kHz stereo WAV to the path given; make.sh then sets its loudness.
"""
import sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
DUR = 11.2
N = int(SR * DUR)
rng = np.random.default_rng(9)
L = np.zeros(N)
R = np.zeros(N)

# Beats (seconds), mirrored from beats.ts.
IGNITE = [0.55, 1.05]
RISE = (1.75, 3.0)
EYES = 3.0
DARTS = [3.28, 3.6, 3.97]
REVEAL = 4.12
GLINT, TOOTH = 5.62, 5.98
WHIP = 6.5
ERUPT = 6.78
LETTER0, GAP = 7.95, 0.075
LAST = LETTER0 + 7 * GAP
SLIP = 8.62
WRITE = (8.8, 9.72)
FADE = 10.75

D3 = 146.83
PENTA = [0, 2, 4, 7, 9]


def hz(semis_from_d3):
    return D3 * 2 ** (semis_from_d3 / 12)


def ladder(step):
    step = min(max(0, step - 1), 15)
    return 12 * (step // 5) + PENTA[step % 5]


def tt(n):
    return np.arange(n) / SR


def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    sig = sig[: N - i]
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    L[i : i + len(sig)] += sig * gain * l
    R[i : i + len(sig)] += sig * gain * r


def env(n, attack=0.005, decay=None, release=0.05):
    """Attack, then exponential decay (time constant `decay`) or sustain, with a release at the end."""
    t = tt(n)
    e = np.minimum(1, t / max(attack, 1e-4))
    if decay:
        e *= np.exp(-t / decay)
    rel = int(release * SR)
    if rel and rel < n:
        e[-rel:] *= np.linspace(1, 0, rel)
    return e


def filt(sig, kind, f, order=2):
    sos = butter(order, f, btype=kind, fs=SR, output='sos')
    return sosfilt(sos, sig)


def pluck(freq, dur=2.6, bright=0.6, seed=0):
    """Karplus-Strong, nylon-ish: a soft excitation and a gentle loop filter."""
    n = int(dur * SR)
    P = max(2, int(round(SR / freq)))
    r = np.random.default_rng(seed)
    y = np.zeros(n + P + 1)
    burst = r.uniform(-1, 1, P)
    burst = filt(np.concatenate([burst, np.zeros(64)]), 'low', 1200 + 5000 * bright)[:P]
    y[: P] = burst
    # Loop loss chosen so the note decays over about `dur`.
    g = 0.5 * (10 ** (-3 / (dur * freq))) ** 0.5 * 2
    for start in range(P + 1, n + P + 1, P):
        end = min(start + P, n + P + 1)
        y[start:end] = 0.5 * g * (y[start - P : end - P] + y[start - P - 1 : end - P - 1])
    out = y[:n]
    out = filt(out, 'high', 60)
    return out / (np.max(np.abs(out)) + 1e-9) * env(n, 0.001, None, 0.2)


def bell(freq, dur=3.0):
    """A small bell: inharmonic partials, the high ones dying first."""
    n = int(dur * SR)
    t = tt(n)
    parts = [(1.0, 1.0, 1.0), (2.76, 0.5, 0.55), (5.4, 0.28, 0.3), (8.93, 0.15, 0.18), (0.5, 0.25, 1.2)]
    s = sum(a * np.sin(2 * np.pi * freq * m * t) * np.exp(-t / (dur * d / 3)) for m, a, d in parts)
    return s * env(n, 0.002, None, 0.1) / 2


def thump(f0=80, f1=38, dur=0.9, click=0.3):
    n = int(dur * SR)
    t = tt(n)
    f = f1 + (f0 - f1) * np.exp(-t / 0.08)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / (dur / 3.5))
    noise = filt(rng.uniform(-1, 1, n), 'low', 1800) * np.exp(-t / 0.02) * click
    return (body + noise) * env(n, 0.002, None, 0.05)


def whoosh(dur, f0, f1, shape='swell'):
    """Filtered noise swept from f0 to f1, built from short static slices."""
    n = int(dur * SR)
    src = rng.uniform(-1, 1, n + 4096)
    out = np.zeros(n)
    hop = 1024
    win = np.hanning(2 * hop)
    for k, s in enumerate(range(0, n, hop)):
        u = s / n
        f = f0 * (f1 / f0) ** u
        lo, hi = max(40, f / 1.6), min(SR / 2 - 100, f * 1.6)
        chunk = sosfilt(butter(2, [lo, hi], btype='band', fs=SR, output='sos'), src[s : s + 2 * hop + 2048])[2048:]
        seglen = min(2 * hop, n - s)
        out[s : s + seglen] += (chunk[:seglen] * win[:seglen])
    t = np.linspace(0, 1, n)
    if shape == 'swell':
        e = t ** 2.4
    elif shape == 'pass':
        e = np.sin(np.pi * t) ** 1.5
    else:
        e = np.exp(-t * 5)
    return out * e / (np.max(np.abs(out * e)) + 1e-9)


def tick(freq=1900, dur=0.05):
    n = int(dur * SR)
    t = tt(n)
    return (np.sin(2 * np.pi * freq * t) * 0.6 + filt(rng.uniform(-1, 1, n), 'high', 2500) * 0.4) * np.exp(-t / 0.008)


def knock(freq=150, dur=0.25):
    n = int(dur * SR)
    t = tt(n)
    body = np.sin(2 * np.pi * freq * t * (1 - 0.25 * t / dur)) * np.exp(-t / 0.05)
    wood = filt(rng.uniform(-1, 1, n), 'band', [400, 1600], 2) * np.exp(-t / 0.012) * 0.6
    return body + wood


def tone(freqs, dur, harmonics=8, roll=1.6, trem=0.0, trem_hz=6.0, vib=0.0):
    """A bowed-ish sustained tone: a soft sawtooth by additive harmonics."""
    n = int(dur * SR)
    t = tt(n)
    out = np.zeros(n)
    for f in freqs:
        ph0 = rng.uniform(0, 2 * np.pi)
        fm = f * (1 + vib * np.sin(2 * np.pi * 5.2 * t + ph0))
        ph = 2 * np.pi * np.cumsum(fm) / SR
        for k in range(1, harmonics + 1):
            out += np.sin(k * ph + ph0 * k) / k ** roll
    if trem:
        out *= 1 - trem * (0.5 + 0.5 * np.sin(2 * np.pi * trem_hz * t))
    return out / (len(freqs) * 1.6)


def crackle(start, end, rate=14, gain=0.05, seed=3):
    r = np.random.default_rng(seed)
    t = start
    while t < end:
        t += r.exponential(1 / rate)
        n = int(0.012 * SR)
        pop = filt(r.uniform(-1, 1, n), 'band', [1500, 6000], 2) * np.exp(-tt(n) / 0.002)
        add(pop, t, gain * r.uniform(0.3, 1), r.uniform(-0.8, 0.8))


# ───────── the cue sheet ─────────

# 0. The spark: a thin rising shimmer, a few crackles.
add(whoosh(0.55, 2500, 7000, 'swell'), 0.02, 0.05, -0.4)
crackle(0.1, 0.55, rate=10, gain=0.04, seed=1)

# 1. The torches catch.
for i, at in enumerate(IGNITE):
    pan = -0.55 if i == 0 else 0.55
    add(thump(70, 40, 0.8, 0.2), at, 0.38, pan * 0.5)
    add(whoosh(0.7, 300, 1400, 'decay'), at, 0.35, pan)
    crackle(at, FADE + 0.3, rate=7, gain=0.022, seed=10 + i)
    add(filt(rng.uniform(-1, 1, int(10.5 * SR)), 'band', [500, 2200], 2) * 0.012, at, 1.0, pan)

# 2. The drone: D and A low, a minor third leaning in as he rises.
drone_end = REVEAL
dn = tone([hz(-24), hz(-17)], drone_end - 0.6 + 0.3, harmonics=10, roll=1.8, trem=0.15, trem_hz=0.7)
dn *= np.linspace(0, 1, len(dn)) ** 1.3
add(filt(dn, 'low', 900), 0.6, 0.55)
minor = tone([hz(-9), hz(-21)], RISE[1] + 1.1 - RISE[0], harmonics=8, roll=1.7, trem=0.35, trem_hz=7, vib=0.004)
minor *= np.linspace(0, 1, len(minor)) ** 1.6
add(filt(minor, 'low', 1400), RISE[0], 0.28, 0.2)
# The creep of the rise: a slow slide upward on a high string, tremolo.
n = int((RISE[1] - RISE[0] + 1.1) * SR)
t = tt(n)
f = hz(7) * 2 ** (t / (len(t) / SR) * 5 / 12)
slide = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k ** 1.5 for k in range(1, 6))
slide *= (1 - 0.6 * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t))) * np.linspace(0, 1, n) ** 2
add(filt(slide, 'low', 2500) * 0.11, RISE[0], 1.0, -0.2)

# 3. His eyes open: a small bell, far off. Then three ticks as his pupils dart.
add(bell(hz(24 + 7), 3.0), EYES, 0.22, 0.0)
for k, at in enumerate(DARTS):
    add(tick(1700 + 200 * k), at, 0.25, [-0.6, 0.6, 0.0][k])

# 4. The breath before: everything drains into a reversed swell.
add(whoosh(0.9, 400, 5000, 'swell'), REVEAL - 0.9, 0.45, 0)
add(filt(rng.uniform(-1, 1, int(0.5 * SR)), 'high', 3000) * np.linspace(0, 1, int(0.5 * SR)) ** 3, REVEAL - 0.5, 0.12)

# 5. THE REVEAL: a boom, a crash, and the whole string chord at once.
add(thump(95, 32, 2.2, 0.6), REVEAL, 1.0)
crash = filt(rng.uniform(-1, 1, int(1.6 * SR)), 'low', 6000) * np.exp(-tt(int(1.6 * SR)) / 0.25)
add(crash, REVEAL, 0.22, -0.3)
add(crash[::-1][::-1] * 0.9, REVEAL + 0.01, 0.2, 0.3)
for k, s in enumerate([-24, -17, -12, -5, 0, 4, 7, 12]):
    add(pluck(hz(s), 3.4, 0.75, seed=100 + k), REVEAL + k * 0.012, 0.32, (k / 7) * 1.2 - 0.6)
add(bell(hz(24), 3.5), REVEAL, 0.14)

# 6. The push in: a warm chord swelling, a low pulse quickening under it.
pad_len = ERUPT - REVEAL + 0.15
pad = tone([hz(-12), hz(-8), hz(-5), hz(0), hz(4)], pad_len, harmonics=9, roll=1.7, trem=0.2, trem_hz=6.5, vib=0.003)
pad *= np.minimum(1, np.linspace(0, 1, len(pad)) * 2.2) * np.linspace(0.5, 1.2, len(pad))
add(filt(pad, 'low', 2200), REVEAL + 0.05, 0.36)
for at in [4.62, 5.12, 5.62, 6.0, 6.25, 6.42, 6.56, 6.67]:
    add(thump(70, 45, 0.5, 0.15), at, 0.38)

# 7. Glints on the monocle and the gold tooth.
for at, f, g in [(GLINT, 2637, 0.13), (TOOTH, 3520, 0.08)]:
    n = int(1.2 * SR)
    t = tt(n)
    add((np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t / 0.25), at, g, 0.35)

# 8. The whip out, and the wares burst up the ladder.
add(whoosh(0.4, 4000, 300, 'pass'), WHIP, 0.4, 0)
add(thump(85, 38, 1.4, 0.4), ERUPT, 0.75)
for step in range(1, 16):
    add(pluck(hz(ladder(step)), 2.4, 0.65, seed=200 + step), ERUPT + 0.02 + (step - 1) * 0.042, 0.2, np.sin(step * 1.7) * 0.7)
glitter = sum(np.sin(2 * np.pi * hz(36 + PENTA[k % 5] + 12 * (k // 5)) * tt(int(2 * SR))) * np.exp(-tt(int(2 * SR)) / 0.6) for k in range(0, 6))
add(glitter * 0.02, ERUPT + 0.25, 1.0, 0.2)
held = tone([hz(-12), hz(-5), hz(2), hz(7)], LETTER0 - ERUPT + 0.3, harmonics=7, roll=1.8, trem=0.15, trem_hz=5.5)
held *= np.exp(-tt(len(held)) / 1.4)
add(filt(held, 'low', 1800), ERUPT + 0.05, 0.22)

# 9. NINEFOLD: a knock per letter, the last one with everything.
for i in range(8):
    at = LETTER0 + i * GAP + 0.1
    add(knock(120 + 12 * i), at, 0.5, (i / 7) * 0.8 - 0.4)
add(thump(100, 30, 2.6, 0.7), LAST + 0.1, 1.0)
add(crash, LAST + 0.1, 0.18)
for k, s in enumerate([-24, -12, -5, 0, 2, 4, 7, 9, 12, 16]):
    add(pluck(hz(s), 4.5, 0.7, seed=300 + k), LAST + 0.1 + k * 0.016, 0.3, (k / 9) * 1.4 - 0.7)
add(bell(hz(19), 4.0), LAST + 0.12, 0.16, 0.1)
fin = tone([hz(-24), hz(-12), hz(-5), hz(4), hz(9)], DUR - LAST - 0.1, harmonics=8, roll=1.8, trem=0.12, trem_hz=5)
fin *= np.minimum(1, tt(len(fin)) / 0.4) * np.exp(-tt(len(fin)) / 2.6)
add(filt(fin, 'low', 1600), LAST + 0.1, 0.3)

# 10. The slip pinned, and his hand writing.
add(filt(rng.uniform(-1, 1, int(0.18 * SR)), 'high', 2500) * np.hanning(int(0.18 * SR)), SLIP, 0.08, 0.5)
add(tick(2600, 0.04), SLIP + 0.16, 0.2, 0.6)
r = np.random.default_rng(42)
at = WRITE[0]
while at < WRITE[1]:
    n = int(r.uniform(0.03, 0.09) * SR)
    s = filt(r.uniform(-1, 1, n), 'band', [2500, 7500], 2) * np.hanning(n)
    add(s, at, 0.05 * r.uniform(0.5, 1), 0.55)
    at += r.uniform(0.05, 0.12)
    if 9.1 < at < 9.15:
        at = 9.15

# 11. A last small bell as the light goes.
add(bell(hz(31), 2.0), FADE - 0.05, 0.08, 0)

# ───────── room and master ─────────
mix = np.stack([L, R])
ir_n = int(2.4 * SR)
irt = tt(ir_n)
ir = np.stack([rng.standard_normal(ir_n), rng.standard_normal(ir_n)]) * np.exp(-irt / 0.55)
ir = np.stack([filt(ch, 'low', 5000) for ch in ir])
ir /= np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True))
wet = np.stack([fftconvolve(mix[c], ir[c])[:N] for c in range(2)])
out = mix * 0.82 + wet * 0.38
# No bus drive: the hits keep their room. End in silence so the loop is clean.
tail = int(0.25 * SR)
out[:, -tail:] *= np.linspace(1, 0, tail)
out /= np.max(np.abs(out)) / 0.89

pcm = (out.T * 32767).astype('<i2')
import wave
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'score.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('wrote', len(pcm) / SR, 's')
