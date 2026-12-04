"""Original score + sound design for the shrey.online promo, cut to cues.json.

Everything here is synthesized from scratch with numpy/scipy (no samples):
96 BPM, D minor (Dm9 → B♭maj7 → Fmaj9 → Cadd9), half-time groove, with
whooshes, impacts, UI clicks and key presses placed on the film's cue sheet.

    python3 promo/scripts/score.py promo/out/cues.json promo/out/score.wav
"""
import json
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
rng = np.random.default_rng(7)

cues_path, out_path = sys.argv[1], sys.argv[2]
meta = json.load(open(cues_path))
DUR = meta["duration"] + 1.5
BPM = meta["bpm"]
BEAT = 60.0 / BPM
BAR = 4 * BEAT
STEP = BEAT / 4
N = int(DUR * SR)

# buses: (N, 2) stereo
music = np.zeros((N, 2))
drums = np.zeros((N, 2))
sfx = np.zeros((N, 2))
send = np.zeros((N, 2))  # reverb send
kick_env = np.zeros(N)  # for sidechain ducking


# ----------------------------------------------------------------- helpers --
def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def lp(x, fc, order=2):
    return sosfilt(butter(order, min(fc, SR * 0.45), "low", fs=SR, output="sos"), x, axis=0)


def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, "high", fs=SR, output="sos"), x, axis=0)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, min(hi, SR * 0.45)], "band", fs=SR, output="sos"), x, axis=0)


def pan(x, p):
    """Equal-power pan, p in [-1, 1] (scalar or per-sample array)."""
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=-1)


def place(bus, t, sig, gain=1.0):
    i = int(round(t * SR))
    if i >= N:
        return
    if sig.ndim == 1:
        sig = pan(sig, 0)
    if i < 0:
        sig, i = sig[-i:], 0
    j = min(N, i + len(sig))
    bus[i:j] += sig[: j - i] * gain


def tv_lowpass(x, fc_curve, blk=128):
    """Time-varying 12 dB/oct Butterworth lowpass: coefficients updated per
    block, filter state carried across blocks (smooth for slow sweeps)."""
    fc_curve = np.broadcast_to(np.clip(fc_curve, 20, SR * 0.45), (len(x),))
    out = np.empty_like(x)
    zi = None
    for s in range(0, len(x), blk):
        sos = butter(2, fc_curve[s], "low", fs=SR, output="sos")
        seg = x[s:s + blk]
        if zi is None:
            zi = np.zeros((sos.shape[0], 2) + seg.shape[1:])
        out[s:s + blk], zi = sosfilt(sos, seg, axis=0, zi=zi)
    return out


def saw(freq, t, phase=0.0, maxf=7000):
    """Band-limited sawtooth by additive synthesis."""
    out = np.zeros_like(t)
    k = 1
    while k * freq < maxf and k < 60:
        out += np.sin(2 * np.pi * k * freq * t + phase * k) / k
        k += 1
    return out * (2 / np.pi)


# ------------------------------------------------------------ instruments --
def pad_chord(notes, t0, dur, gain=0.11, bright=1800, attack=1.2, release=1.8, width=0.6):
    t = tvec(dur + release)
    env = np.minimum(1, t / attack) * np.where(t > dur, np.exp(-(t - dur) / (release / 4)), 1.0)
    L = np.zeros_like(t)
    R = np.zeros_like(t)
    for m in notes:
        f = mtof(m)
        for d, side in ((-7, -1), (0, 0), (7, 1)):  # detune in cents
            ff = f * 2 ** (d / 1200)
            v = saw(ff, t, rng.uniform(0, 6.28), maxf=bright * 3)
            v += 0.5 * np.sin(2 * np.pi * ff * 0.5 * t)  # sub octave warmth
            L += v * (1 - side * width) * 0.5
            R += v * (1 + side * width) * 0.5
    st = np.stack([L, R], -1) / (len(notes) * 3)
    lfo = 1 + 0.25 * np.sin(2 * np.pi * 0.11 * t + t0)
    st = tv_lowpass(st, bright * lfo * (0.55 + 0.45 * np.minimum(1, t / (attack * 1.5))))
    st *= env[:, None] * gain
    place(music, t0, st)
    place(send, t0, st, 0.55)


def felt(m, t0, gain=0.14, dur=3.5, p=0.0, bright=1.0):
    """Soft felt-piano-like note (inharmonic additive partials)."""
    t = tvec(dur)
    f = mtof(m)
    sig = np.zeros_like(t)
    for k, (a, dec) in enumerate([(1, 1.6), (0.45, 0.9), (0.22 * bright, 0.5), (0.1 * bright, 0.32), (0.05 * bright, 0.2)], start=1):
        fk = f * k * (1 + 0.0004 * k * k)
        sig += a * np.sin(2 * np.pi * fk * t) * np.exp(-t / dec)
    att = np.minimum(1, t / 0.006)
    sig *= att
    sig += 0.02 * lp(rng.standard_normal(len(t)), 2500) * np.exp(-t / 0.02)  # hammer
    st = pan(sig * gain, p)
    place(music, t0, st)
    place(send, t0, st, 0.7)


def bell(m, t0, gain=0.08, dur=3.0, p=0.0, ratio=3.5, index=2.2):
    """FM bell / glass pluck."""
    t = tvec(dur)
    f = mtof(m)
    idx = index * np.exp(-t / 0.35)
    sig = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * ratio * t))
    sig *= np.exp(-t / (dur / 3.5)) * np.minimum(1, t / 0.002)
    st = pan(sig * gain, p)
    place(music, t0, st)
    place(send, t0, st, 0.8)


def pluck(m, t0, gain=0.05, p=0.0, dec=0.22, bus=None):
    t = tvec(1.0)
    f = mtof(m)
    idx = 1.4 * np.exp(-t / 0.06)
    sig = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t / dec) * np.minimum(1, t / 0.002)
    st = pan(sig * gain, p)
    place(bus if bus is not None else music, t0, st)
    place(send, t0, st, 0.45)


def bass_note(m, t0, dur, gain=0.2, cutoff=420, decay=None):
    t = tvec(dur + 0.08)
    f = mtof(m)
    sig = np.sin(2 * np.pi * f * t) + 0.35 * saw(f, t, maxf=1400)
    sig = np.tanh(1.4 * sig)
    env = np.minimum(1, t / 0.008) * np.exp(-t / (decay or dur * 0.9)) * np.where(t > dur, np.exp(-(t - dur) / 0.02), 1)
    sig = lp(sig * env, cutoff)
    place(music, t0, sig * gain)


def kick(t0, gain=0.5):
    t = tvec(0.7)
    f = 52 + 120 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = np.sin(ph) * np.exp(-t * 9.5)
    sig += 0.25 * hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 180)
    sig = np.tanh(1.6 * sig)
    place(drums, t0, sig * gain)
    i = int(t0 * SR)
    e = np.exp(-t * 7)[: max(0, min(len(t), N - i))]
    kick_env[i:i + len(e)] = np.maximum(kick_env[i:i + len(e)], e)


def snare(t0, gain=0.2):
    t = tvec(0.6)
    n = rng.standard_normal(len(t))
    burst = np.zeros_like(t)
    for d in (0, 0.009, 0.018):  # clap-like micro bursts
        burst += np.where(t >= d, np.exp(-(t - d) * 60), 0)
    sig = bp(n, 900, 6500) * (burst * 0.6 + np.exp(-t * 14) * 0.5)
    sig += 0.35 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28)
    st = pan(sig * gain, 0.05)
    place(drums, t0, st)
    place(send, t0, st, 0.6)


def hat(t0, gain=0.05, open_=False, p=0.25):
    t = tvec(0.5 if open_ else 0.12)
    sig = hp(rng.standard_normal(len(t)), 7500, 4) * np.exp(-t * (9 if open_ else 55))
    st = pan(sig * gain, p)
    place(drums, t0, st)
    place(send, t0, st, 0.15)


def noise_sweep(t0, length, f0, f1, gain, peak=0.7, p0=-0.6, p1=0.6, q=0.6, bus=None):
    """Whoosh: band-passed noise with a moving centre and an asymmetric swell."""
    t = tvec(length)
    u = t / length
    env = np.where(u < peak, (u / peak) ** 2.2, np.exp(-(u - peak) / (1 - peak) * 4))
    fc = f0 * (f1 / f0) ** np.where(u < peak, u / peak, 1 - (u - peak) / (1 - peak) * 0.6)
    n = rng.standard_normal((len(t), 2))
    lo = tv_lowpass(n, fc * (1 + q))
    lo = lo - tv_lowpass(lo, fc * (1 - q * 0.8))
    sig = lo * env[:, None]
    pp = p0 + (p1 - p0) * u
    a = (pp + 1) * np.pi / 4
    sig = np.stack([sig[:, 0] * np.cos(a), sig[:, 1] * np.sin(a)], -1)
    sig /= np.max(np.abs(sig)) + 1e-9
    place(bus if bus is not None else sfx, t0, sig * gain)
    place(send, t0, sig * gain, 0.35)


def impact(t0, size=1.0):
    t = tvec(3.2)
    f = 38 + 30 * np.exp(-t * 9)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.55 * size + 0.2))
    body = lp(rng.standard_normal(len(t)), 900) * np.exp(-t / 0.18) * 0.8
    metal = sum(np.sin(2 * np.pi * fr * t) * np.exp(-t / d) for fr, d in ((311, 0.6), (587, 0.4), (1243, 0.25))) * 0.06
    sig = np.tanh(1.3 * (sub + body + metal))
    st = pan(sig * 0.42 * (0.6 + 0.4 * size), 0)
    place(sfx, t0, st)
    place(send, t0, st, 0.9)


def riser(t0, length):
    t = tvec(length)
    u = t / length
    f = mtof(50) * 2 ** (2.0 * u ** 1.6)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * (4 + 10 * u) * t))
    n = tv_lowpass(rng.standard_normal((len(t), 2)), 300 + 9000 * u ** 2)
    sig = (pan(tone, 0) * 0.35 + n * 0.5) * (u ** 2.4)[:, None]
    sig[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))[:, None]
    place(sfx, t0, sig * 0.22)
    place(send, t0, sig * 0.22, 0.5)


def click(t0, strong=False):
    t = tvec(0.05)
    sig = np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 240) + 0.5 * hp(rng.standard_normal(len(t)), 4000) * np.exp(-t * 500)
    if strong:
        sig += 0.8 * np.sin(2 * np.pi * 900 * t) * np.exp(-t * 90)
    place(sfx, t0, pan(sig * (0.11 if strong else 0.07), 0.15))


def keypress(t0, strong=False):
    t = tvec(0.12)
    sig = bp(rng.standard_normal(len(t)), 600, 3200) * np.exp(-t * 70) + 0.7 * np.sin(2 * np.pi * 170 * t) * np.exp(-t * 45)
    st = pan(sig * (0.16 if strong else 0.12), -0.1)
    place(sfx, t0, st)
    place(send, t0, st, 0.2)


def type_tick(t0, gain=0.06):
    t = tvec(0.06)
    sig = bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 120) + 0.4 * np.sin(2 * np.pi * 320 * t) * np.exp(-t * 80)
    place(sfx, t0, pan(sig * gain, rng.uniform(-0.2, 0.2)))


def soft_tick(t0, gain=0.025):
    t = tvec(0.03)
    sig = np.sin(2 * np.pi * 3800 * t) * np.exp(-t * 300)
    place(sfx, t0, pan(sig * gain, rng.uniform(-0.4, 0.4)))


def shimmer(t0, length, up=True):
    notes = [74, 81, 86, 88, 93] if up else [93, 88, 86, 81, 74]
    for i, m in enumerate(notes):
        bell(m, t0 + i * 0.06, gain=0.035, dur=2.4, p=-0.5 + i * 0.25, ratio=4.0, index=1.2)
    noise_sweep(t0 - 0.05, length, 800 if up else 6000, 9000 if up else 700, 0.12, peak=0.35, p0=0.5, p1=-0.5)


# --------------------------------------------------------- arrangement map --
CH = {  # chapter cards: drums out
    "ch01": (12.6, 14.45), "ch02": (21.25, 22.9), "ch03": (31.25, 32.9), "ch04": (37.5, 39.1),
}
FLIP = 43.75


def section(t):
    """Drum energy at time t: 0 none, 1 light, 2 full, 3 paper, 4 half."""
    if t < 7.5:
        return 0
    for a, b in CH.values():
        if a <= t < b:
            return 0
    if t < 12.6:
        return 1
    if 28.45 <= t < 31.25:
        return 4
    if FLIP <= t < 48.3:
        return 3
    if t >= 53.3:
        return 0
    return 2


PROG = [  # (bass root, pad voicing) per bar
    (38, [53, 57, 60, 64]),  # Dm9
    (34, [53, 57, 58, 62]),  # B♭maj7
    (41, [55, 57, 60, 64]),  # Fmaj9
    (36, [55, 60, 62, 64]),  # Cadd9
]

# Intro drone + headline words (0 → 7.5 s)
pad_chord([50, 57, 60, 64], 0.0, 7.3, gain=0.11, bright=900, attack=2.5, release=2.5)
t = tvec(8.0)
drone = np.sin(2 * np.pi * mtof(26) * t) * np.minimum(1, t / 2.0) * np.exp(-np.maximum(0, t - 7.0) / 0.5)
drone += 0.3 * np.sin(2 * np.pi * mtof(38) * t) * np.minimum(1, t / 3.0) * np.exp(-np.maximum(0, t - 7.0) / 0.5)
place(music, 0.0, drone * 0.07)
air = tv_lowpass(rng.standard_normal((len(t), 2)), 600 + 500 * np.sin(t * 0.7) ** 2) * np.minimum(1, t / 3)[:, None] * np.exp(-np.maximum(0, t - 7.0) / 0.6)[:, None]
place(music, 0.0, air * 0.05)

WORD_NOTES = [69, 72, 74, 72, 76, 74, 77, 81]  # A4 C5 D5 | C5 E5 | D5 F5 A5
EM_NOTES = [(74, 86), (77, 89), (81, 93)]
wi = ei = 0
for c in meta["cues"]:
    ty, tc = c["type"], c["t"]
    if ty == "word" and wi < len(WORD_NOTES):
        felt(WORD_NOTES[wi], tc, gain=0.11, p=-0.3 + 0.08 * wi)
        wi += 1
    elif ty == "word-em":
        a, b = EM_NOTES[ei % 3]
        felt(a, tc, gain=0.12, dur=4.5, p=-0.2 + 0.2 * (ei % 3), bright=1.4)
        bell(b, tc, gain=0.035, dur=3.5, p=0.3 - 0.3 * (ei % 3))
        ei += 1

# Groove (7.5 → 54.55 s), bar by bar
bar0 = 3  # bar index starting at 7.5 s
for b in range(bar0, int(54.55 / BAR) + 1):
    tb = b * BAR
    root, voicing = PROG[(b - bar0) % 4]
    sec_mid = section(tb + BAR / 2)
    bright = {0: 1200, 1: 1500, 2: 2200, 3: 3400, 4: 1100}[sec_mid]
    if tb < 54.55:
        pad_chord(voicing, tb, BAR, gain=0.17 if sec_mid != 3 else 0.15, bright=bright, attack=0.6, release=1.4)
    for s in range(16):
        ts = tb + s * STEP
        if ts >= 54.55:
            break
        sec = section(ts)
        # bass: 8ths in full, sustained in light
        if sec in (2, 4) and s % 2 == 0:
            m = root + (12 if s in (6, 14) else 0)
            bass_note(m, ts, STEP * 1.7, gain=0.10 if sec == 2 else 0.07)
        elif sec in (1, 3) and s == 0:
            bass_note(root, ts, BAR * 0.95, gain=0.075 if sec == 1 else 0.05, cutoff=300, decay=1.0)
        elif sec == 0 and s == 0 and ts > 7.5:
            bass_note(root, ts, BAR * 0.95, gain=0.05, cutoff=240, decay=1.0)
        # drums
        if sec == 2:
            if s in (0, 6, 10):
                kick(ts, 0.52 if s == 0 else 0.42)
            if s == 8:
                snare(ts, 0.19)
            if s % 2 == 0:
                hat(ts, 0.045 if s % 4 == 0 else 0.032)
            elif s in (3, 7, 11, 15):
                hat(ts, 0.018, p=-0.25)
            if s == 14:
                hat(ts, 0.03, open_=True)
        elif sec == 1:
            if s in (0, 10):
                kick(ts, 0.42)
            if s % 2 == 0:
                hat(ts, 0.03 if s % 4 == 0 else 0.02)
        elif sec == 3:  # paper: airy, brighter, kick softened
            if s == 0:
                kick(ts, 0.26)
            if s % 2 == 1:
                hat(ts, 0.026, p=0.35)
            if s == 8:
                snare(ts, 0.08)
        elif sec == 4:
            if s == 0:
                kick(ts, 0.36)
            if s % 4 == 2:
                hat(ts, 0.018)
        # arpeggio
        if sec in (2, 3) and ts >= 14.45:
            arp = sorted(voicing) + [voicing[1] + 12, voicing[2] + 12]
            order = [0, 2, 1, 3, 4, 2, 5, 3]
            m = arp[order[s % 8]] + 12
            pluck(m, ts, gain=0.036 if sec == 2 else 0.045, p=(-0.45 if s % 2 else 0.45), dec=0.18 if sec == 2 else 0.3)

# Finale: big chord on the end-card hit, then resolve and ring out
FIN = 54.55
pad_chord([50, 57, 60, 64, 69], FIN, 2.45, gain=0.11, bright=2600, attack=0.05, release=2.0)
pad_chord([46, 53, 57, 62, 65], FIN + 2.5, 2.45, gain=0.095, bright=2200, attack=0.8, release=2.0)
pad_chord([41, 48, 55, 57, 64], FIN + 5.0, 3.2, gain=0.072, bright=1800, attack=0.8, release=3.5)
bass_note(38, FIN, 2.4, gain=0.12, cutoff=260, decay=1.0)
bass_note(34, FIN + 2.5, 2.4, gain=0.08, cutoff=240, decay=1.0)
bass_note(29, FIN + 5.0, 3.5, gain=0.07, cutoff=220, decay=1.2)
for i, m in enumerate([74, 81, 86]):
    felt(m, FIN + i * 0.09, gain=0.1, dur=5.0, p=-0.3 + 0.3 * i, bright=1.3)
bell(86, FIN + 5.0, gain=0.03, dur=5.0)
felt(69, FIN + 5.0, gain=0.05, dur=6.0, p=0.2)

# ------------------------------------------------------------ sound design --
last_impact = -9.0
for c in meta["cues"]:
    ty, tc = c["type"], c["t"]
    if ty == "impact":
        if tc - last_impact < 0.6:
            continue
        impact(tc, c.get("size", 1.0))
        last_impact = tc
    elif ty == "whoosh":
        L = c.get("len", 0.8)
        noise_sweep(tc, L, 300, 5000, 0.2, peak=0.75)
    elif ty == "swish":
        noise_sweep(tc - 0.1, c.get("len", 0.9), 500, 3500, 0.07, peak=0.5, p0=0.7, p1=-0.7)
    elif ty == "whip":
        noise_sweep(tc, c.get("len", 0.5), 600, 9000, 0.22, peak=0.65, p0=0.9, p1=-0.9, q=0.8)
    elif ty == "riser":
        riser(tc, c.get("len", 2.0))
    elif ty == "settle":
        t = tvec(1.2)
        thump = np.sin(2 * np.pi * (40 + 20 * np.exp(-t * 12)) * t) * np.exp(-t * 4)
        place(sfx, tc, pan(thump * 0.16, 0))
    elif ty == "zoom":
        noise_sweep(tc, c.get("len", 1.0), 150, 1800, 0.12, peak=0.85, p0=0, p1=0, q=0.5)
    elif ty == "click":
        click(tc, c.get("strong", False))
    elif ty == "key":
        keypress(tc, c.get("strong", False))
    elif ty == "type":
        type_tick(tc)
    elif ty == "tick":
        if c.get("soft"):
            soft_tick(tc)
        else:
            type_tick(tc, 0.05)
    elif ty == "dot":
        bell(86, tc, gain=0.03, dur=2.5)
    elif ty == "pulse":
        t = tvec(c.get("len", 0.4))
        f = 700 * 2 ** (1.4 * t / t[-1])
        z = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / t[-1]) ** 2
        st = pan(z * 0.03, np.linspace(-0.4, 0.4, len(t)))
        place(sfx, tc, st)
        place(send, tc, st, 0.6)
    elif ty == "flip":
        shimmer(tc, c.get("len", 1.0), up=not c.get("rev"))
    elif ty == "chapter":
        felt(62, tc, gain=0.06, dur=3.0, p=-0.2)
        bell(81, tc + 0.02, gain=0.02, dur=2.5, p=0.3)
    elif ty == "pluck":
        pluck(81 if tc < 50 else 86, tc, gain=0.06, dec=0.5)
    elif ty == "boom":
        impact(tc, 1.4)
    elif ty == "tail":
        pass

# --------------------------------------------------------------- reverb ----
def make_ir(seconds=3.0, predelay=0.018):
    t = tvec(seconds)
    ir = rng.standard_normal((len(t), 2)) * np.exp(-t / (seconds / 6.5))[:, None]
    # darken the tail over time
    ir = np.stack([tv_lowpass(ir[:, i:i + 1], 9000 * np.exp(-t * 1.1) + 900)[:, 0] for i in range(2)], -1)
    for d, g in ((0.011, 0.5), (0.019, 0.35), (0.029, 0.28), (0.041, 0.2)):  # early reflections
        k = int(d * SR)
        ir[k, 0] += g
        ir[k + 37, 1] += g
    pre = np.zeros((int(predelay * SR), 2))
    ir = np.concatenate([pre, ir])
    return ir / np.sqrt(np.sum(ir ** 2) / 2)


ir = make_ir()
wet = np.stack([fftconvolve(send[:, i], ir[:, i])[:N] for i in range(2)], -1)
wet = hp(wet, 140)

# ------------------------------------------------------------------ mix ----
import os  # noqa: E402
if os.environ.get('STEMS'):
    np.savez_compressed(os.environ['STEMS'], music=music.astype(np.float32), drums=drums.astype(np.float32), sfx=sfx.astype(np.float32), wet=wet.astype(np.float32))

duck = 1 - 0.55 * lp(kick_env, 30)
music *= duck[:, None]
master = music * 1.0 + drums * 0.58 + sfx * 1.0 + wet * 0.3
master = hp(master, 28)

# gentle glue compression (RMS, 2:1 above threshold)
rms = np.sqrt(lp(np.mean(master ** 2, axis=1), 8) + 1e-12)
thr = 0.12
gain = np.where(rms > thr, (thr / rms) ** 0.5, 1.0)
master *= gain[:, None]

# make-up gain, soft saturation + lookahead peak limiter to -1 dBFS
master *= 2.1
master = np.tanh(master * 1.1) / 1.1
ceiling = 10 ** (-1.0 / 20)
peak = np.max(np.abs(master), axis=1)
look = int(0.004 * SR)
from scipy.ndimage import maximum_filter1d  # noqa: E402

pk = maximum_filter1d(peak, size=2 * look + 1)
g = np.minimum(1.0, ceiling / (pk + 1e-9))
# smooth release
rel = np.exp(-1 / (0.08 * SR))
gs = np.empty_like(g)
cur = 1.0
for i in range(len(g)):
    cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * rel
    gs[i] = cur
master *= gs[:, None]

# fade in/out edges
fi = int(0.02 * SR)
master[:fi] *= np.linspace(0, 1, fi)[:, None]
fo = int(1.6 * SR)
end = int(meta["duration"] * SR)
master[end - fo:end] *= np.linspace(1, 0, fo)[:, None] ** 1.5
master[end:] = 0
master = master[: int((meta["duration"]) * SR)]

pcm = np.clip(master, -1, 1)
import wave  # noqa: E402

with wave.open(out_path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    dither = (rng.random(pcm.shape) - rng.random(pcm.shape)) / 32768
    w.writeframes(np.round((pcm + dither) * 32767).astype("<i2").tobytes())
print(f"score → {out_path}  peak {np.max(np.abs(pcm)):.3f}  rms {np.sqrt(np.mean(pcm**2)):.3f}")
