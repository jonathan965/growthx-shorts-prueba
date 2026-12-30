"""Synthesize crisp dry SFX for ThrowImpactTest (3.50s + 150ms tail pad = 3.65s, 48kHz stereo)."""
import math
import os
import random
import struct
import wave

SR = 48000
DUR = 3.65  # includes +150ms silent tail padding per SKILL.md rule #8
N = int(SR * DUR)

buf_l = [0.0] * N
buf_r = [0.0] * N
rng = random.Random(42)


def add_sample(i: int, val: float, pan: float = 0.0):
    if 0 <= i < N:
        gl = math.cos((pan + 1.0) * math.pi * 0.25)
        gr = math.sin((pan + 1.0) * math.pi * 0.25)
        buf_l[i] += val * gl
        buf_r[i] += val * gr


def whoosh(t0: float, dur: float = 0.22, amp: float = 0.42):
    i0 = int(t0 * SR)
    m = int(dur * SR)
    lp = 0.0
    for k in range(m):
        u = k / m
        env = math.sin(u * math.pi) ** 1.4
        alpha = 0.04 + 0.22 * u
        lp = lp + alpha * (rng.uniform(-1.0, 1.0) - lp)
        add_sample(i0 + k, lp * env * amp, -0.35 + 0.7 * u)


def metal_clang(t0: float, amp: float = 0.92, pan: float = 0.35):
    i0 = int(t0 * SR)
    m = int(0.85 * SR)
    freqs = [(690, 0.42, 6.5), (1410, 0.34, 8.2), (2290, 0.24, 11.0), (3180, 0.14, 15.0)]
    for k in range(m):
        t = k / SR
        # Dry impact thud + transient click
        thud = math.sin(2 * math.pi * (155 * math.exp(-t * 22) + 55) * t) * math.exp(-t * 28) * 0.75
        click = rng.uniform(-1.0, 1.0) * math.exp(-t * 140) * 0.65
        ring = sum(a * math.sin(2 * math.pi * f * t) * math.exp(-t * d) for f, a, d in freqs)
        add_sample(i0 + k, (thud + click + ring) * amp, pan)


def floor_clatter(t0: float, amp: float = 0.48, pan: float = -0.1):
    i0 = int(t0 * SR)
    m = int(0.28 * SR)
    freqs = [(920, 0.45, 22.0), (1950, 0.32, 28.0)]
    for k in range(m):
        t = k / SR
        thud = math.sin(2 * math.pi * 130 * t) * math.exp(-t * 42) * 0.5
        click = rng.uniform(-1.0, 1.0) * math.exp(-t * 180) * 0.45
        ring = sum(a * math.sin(2 * math.pi * f * t) * math.exp(-t * d) for f, a, d in freqs)
        add_sample(i0 + k, (thud + click + ring) * amp, pan)


# Events locked to ThrowImpactTest.tsx timings
whoosh(0.18, dur=0.24, amp=0.45)       # throw release at f6 (0.20s)
metal_clang(0.467, amp=0.95, pan=0.38) # bar impact at f14 (0.47s)
floor_clatter(1.06, amp=0.52, pan=-0.12)
floor_clatter(1.48, amp=0.30, pan=-0.22)
floor_clatter(1.74, amp=0.16, pan=-0.26)

# Peak normalize to -1.5 dBFS cleanly
peak = max(max(abs(x) for x in buf_l), max(abs(x) for x in buf_r), 1e-6)
gain = 0.84 / peak

os.makedirs("audio/throw_test", exist_ok=True)
out_path = "audio/throw_test/sfx.wav"
with wave.open(out_path, "w") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    frames = bytearray()
    for l, r in zip(buf_l, buf_r):
        li = max(-32767, min(32767, int(l * gain * 32767)))
        ri = max(-32767, min(32767, int(r * gain * 32767)))
        frames += struct.pack("<hh", li, ri)
    w.writeframes(bytes(frames))

print(f"Wrote {out_path}: {DUR:.2f}s @ {SR}Hz stereo")
