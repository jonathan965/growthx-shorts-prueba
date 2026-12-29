#!/usr/bin/env python3
"""Synthesize original SFX + ducked curiosity underscore for Baker-Miller Pink Cell Short, mastered to -14 LUFS."""
import json
import math
import os
import random
import struct
import subprocess
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "audio", "pink_cell")
VOICE_WAV = os.path.join(OUT_DIR, "voice.wav")
WORDS_JSON = os.path.join(OUT_DIR, "words.json")
SFX_WAV = os.path.join(OUT_DIR, "sfx.wav")
MUSIC_WAV = os.path.join(OUT_DIR, "music.wav")
MIX_WAV = os.path.join(OUT_DIR, "mix.wav")
SR = 48000

def save_wav(path, buf):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        out = [max(-32767, min(32767, int(round(x * 32767.0)))) for x in buf]
        w.writeframes(struct.pack(f"<{len(out)}h", *out))

def add_sig(buf, t0, sig, gain=1.0):
    i0 = int(round(t0 * SR))
    n = len(buf)
    for k, v in enumerate(sig):
        idx = i0 + k
        if 0 <= idx < n:
            buf[idx] += v * gain

def synth_metal_slam(dur=0.35, f0=170.0, f1=48.0, seed=11):
    rng = random.Random(seed)
    n = int(SR * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        freq = f0 * ((f1 / f0) ** (u ** 0.5))
        phase += 2 * math.pi * freq / SR
        env = math.exp(-t * 13.0) * (1 - math.exp(-t * 480.0))
        clang = (0.4 * math.sin(2 * math.pi * 620 * t) + 0.3 * math.sin(2 * math.pi * 1180 * t)) * math.exp(-t * 22.0)
        noise = rng.uniform(-1, 1) * math.exp(-t * 90.0) * 0.45
        out.append((math.sin(phase) * 0.78 + clang + noise) * env)
    return out

def synth_whoosh(dur=0.55, bright=0.35):
    rng = random.Random(22)
    n = int(SR * dur)
    out = []
    lp = lp2 = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        env = math.sin(math.pi * u) ** 1.5
        cut = 0.04 + bright * math.sin(math.pi * u) * 0.25
        noise = rng.uniform(-1, 1)
        lp += cut * (noise - lp)
        lp2 += cut * 0.6 * (lp - lp2)
        out.append((lp - lp2 * 0.5) * env * 1.5)
    return out

def synth_sting(dur=1.0):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = (1 - math.exp(-t * 35.0)) * math.exp(-t * 2.6)
        out.append((0.55 * math.sin(2 * math.pi * 110 * t) + 0.30 * math.sin(2 * math.pi * 116.54 * t) + 0.18 * math.sin(2 * math.pi * 220 * t)) * env)
    return out

def synth_pop_chord(dur=1.5):
    freqs = [329.63, 415.30, 493.88, 659.25]  # E major bright pop for bubblegum pink reveal
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = (1 - math.exp(-t * 45.0)) * math.exp(-t * 2.1)
        out.append(sum(math.sin(2 * math.pi * f * t) / (k * 0.4 + 1.0) for k, f in enumerate(freqs)) / 2.8 * env)
    return out

def synth_tick(freq=1100.0, dur=0.045):
    n = int(SR * dur)
    return [math.sin(2 * math.pi * freq * (i / SR)) * math.exp(-(i / SR) * 90.0) * 0.45 for i in range(n)]

def synth_marimba(freq, dur=0.35):
    n = int(SR * dur)
    return [(math.sin(2 * math.pi * freq * (i / SR)) + 0.16 * math.sin(2 * math.pi * freq * 3.98 * (i / SR)) * math.exp(-(i / SR) * 24.0)) * (1 - math.exp(-(i / SR) * 220.0)) * math.exp(-(i / SR) * 8.5) for i in range(n)]

def main():
    meta = json.load(open(WORDS_JSON, "r", encoding="utf-8"))
    dur = float(meta["duration"])
    n_tot = int(round(dur * SR))
    words = meta["words"]

    def wt(sub, d):
        for w in words:
            if sub.lower() in w["word"].lower():
                return w["start"]
        return d

    t_slammed = wt("slammed", 9.75)
    t_wait = wt("wait", 17.63)
    t_mixed = wt("mixed", 21.43)
    t_bubble = wt("bubblegum", 24.34)
    t_pink = wt("pink", 28.73)
    t_zero = wt("zero", 31.90)
    t_twist = wt("twist", 34.31)
    t_thirty = wt("thirty", 38.99)
    t_roared = wt("roared", 40.69)

    sfx = [0.0] * n_tot
    # Frame 0 thumb-stopper metal mug/bar slam at 0.08s
    add_sig(sfx, 0.08, synth_metal_slam(0.35, 175.0, 46.0, seed=7), gain=0.72)
    add_sig(sfx, 4.10, synth_whoosh(0.55, 0.30), gain=0.30)
    add_sig(sfx, t_slammed, synth_metal_slam(0.42, 145.0, 38.0, seed=19), gain=0.65)
    add_sig(sfx, 12.10, synth_whoosh(0.50, 0.35), gain=0.28)
    # Central doubt sting
    add_sig(sfx, t_wait - 0.05, synth_sting(1.05), gain=0.42)
    # Paint roller swoosh + bright bubblegum pop
    add_sig(sfx, t_mixed, synth_whoosh(0.75, 0.50), gain=0.36)
    add_sig(sfx, t_bubble, synth_pop_chord(1.4), gain=0.42)
    add_sig(sfx, t_pink, synth_marimba(659.25, 0.55), gain=0.35)
    # Calm clock ticks leading to "zero"
    for k in range(5):
        add_sig(sfx, 29.4 + k * 0.5, synth_tick(1050 if k % 2 == 0 else 880), gain=0.22)
    add_sig(sfx, t_zero, synth_pop_chord(1.1), gain=0.32)
    # Twist sting + fast alarm ticks + angry roar slam
    add_sig(sfx, t_twist - 0.04, synth_sting(0.85), gain=0.36)
    for k in range(6):
        add_sig(sfx, t_thirty - 1.2 + k * 0.28, synth_tick(1320 if k % 2 == 0 else 1080), gain=0.28)
    add_sig(sfx, t_roared, synth_metal_slam(0.38, 160.0, 42.0, seed=41), gain=0.62)

    # Original curiosity underscore (bouncy marimba pulse)
    music = [0.0] * n_tot
    bpm = 114.0
    beat = 60.0 / bpm
    p_cell = [293.66, 349.23, 440.0, 329.63]    # Dm curious tension
    p_pink = [329.63, 415.30, 493.88, 392.00]   # Bright playful pink mood
    p_twist = [220.0, 261.63, 329.63, 293.66]   # Am return twist
    t = 0.0
    step = 0
    while t < dur - 0.2:
        if t < t_mixed:
            notes, g = p_cell, 0.13
        elif t < t_twist:
            notes, g = p_pink, 0.15
        else:
            notes, g = p_twist, 0.13
        f = notes[step % len(notes)]
        if step % 2 == 0:
            add_sig(music, t, synth_marimba(f * 0.5, 0.45), gain=g * 0.85)
        add_sig(music, t, synth_marimba(f, 0.30), gain=g * 0.62)
        if step % 4 == 3:
            add_sig(music, t + beat * 0.5, synth_marimba(f * 1.5, 0.22), gain=g * 0.38)
        t += beat * 0.5
        step += 1

    fade_n = int(SR * 0.22)
    for k in range(fade_n):
        m = k / fade_n
        music[-(k + 1)] *= m
        sfx[-(k + 1)] *= m

    save_wav(SFX_WAV, sfx)
    save_wav(MUSIC_WAV, music)

    cmd = [
        "ffmpeg", "-y",
        "-i", VOICE_WAV, "-i", SFX_WAV, "-i", MUSIC_WAV,
        "-filter_complex",
        (
            "[0:a]asplit=2[vo_sc][vo_main];"
            "[2:a]volume=0.55[mus_in];"
            "[mus_in][vo_sc]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=180[mus_duck];"
            "[1:a]volume=0.52[sfx_lvl];"
            "[vo_main]volume=1.06[vo_lvl];"
            "[vo_lvl][sfx_lvl][mus_duck]amix=inputs=3:duration=first:normalize=0,"
            "loudnorm=I=-14:TP=-1.5:LRA=4[out]"
        ),
        "-map", "[out]", "-t", f"{dur:.4f}", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", MIX_WAV,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    out_dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", MIX_WAV]
    ).decode().strip())
    print(f"Mastered {MIX_WAV} ({out_dur:.3f}s, 48kHz stereo, -14 LUFS)")

if __name__ == "__main__":
    main()
