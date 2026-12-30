#!/usr/bin/env python3
"""Synthesize silver-coin SFX + ducked period-curiosity underscore for NewtonCoinsShort,
mastered to -14 LUFS with +150ms silent tail padding AFTER loudnorm."""
import json
import math
import os
import random
import struct
import subprocess
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "audio", "newton_coins")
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


def synth_silver_coin_slam(dur=0.38, seed=11):
    """Wood desk thump + high crisp metallic silver coin ring."""
    rng = random.Random(seed)
    n = int(SR * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        freq = 165.0 * ((52.0 / 165.0) ** (u ** 0.45))
        phase += 2 * math.pi * freq / SR
        wood = math.sin(phase) * math.exp(-t * 20.0) * (1 - math.exp(-t * 520.0)) * 0.72
        # Bright silver partials (inharmonic ring characteristic of thick silver crown)
        ring = (
            0.34 * math.sin(2 * math.pi * 2420 * t) * math.exp(-t * 14.0)
            + 0.28 * math.sin(2 * math.pi * 3870 * t) * math.exp(-t * 18.0)
            + 0.18 * math.sin(2 * math.pi * 5310 * t) * math.exp(-t * 24.0)
        ) * (1 - math.exp(-t * 900.0))
        click = rng.uniform(-1, 1) * math.exp(-t * 140.0) * 0.55
        out.append(wood + ring + click)
    return out


def synth_coin_clink(dur=0.22, fbase=2780.0, gain_scale=1.0, seed=3):
    rng = random.Random(seed)
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = (1 - math.exp(-t * 1200.0))
        sig = (
            0.46 * math.sin(2 * math.pi * fbase * t) * math.exp(-t * 19.0)
            + 0.30 * math.sin(2 * math.pi * fbase * 1.59 * t) * math.exp(-t * 25.0)
            + 0.14 * math.sin(2 * math.pi * fbase * 2.24 * t) * math.exp(-t * 32.0)
            + 0.22 * rng.uniform(-1, 1) * math.exp(-t * 180.0)
        ) * env * gain_scale
        out.append(sig)
    return out


def synth_file_scrape(dur=0.42, seed=42):
    """Band-limited metallic scraping stroke of a hand file across a silver rim."""
    rng = random.Random(seed)
    n = int(SR * dur)
    out = []
    lp = 0.0
    prev = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        env = math.sin(math.pi * u) ** 0.9
        raw = rng.uniform(-1, 1)
        # Crude highpass + soft lowpass for gritty metallic teeth texture
        hp = raw - prev
        prev = raw * 0.82
        lp += 0.36 * (hp - lp)
        ring = 0.10 * math.sin(2 * math.pi * (3400 + 380 * u) * t)
        out.append((lp * 0.85 + ring) * env)
    return out


def synth_whoosh(dur=0.48, bright=0.35):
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
        out.append((lp - lp2 * 0.5) * env * 1.45)
    return out


def synth_sting(dur=1.05):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = (1 - math.exp(-t * 42.0)) * math.exp(-t * 2.5)
        out.append((
            0.52 * math.sin(2 * math.pi * 110 * t)
            + 0.28 * math.sin(2 * math.pi * 116.54 * t)
            + 0.18 * math.sin(2 * math.pi * 220 * t)
        ) * env)
    return out


def synth_press_thump(dur=0.30):
    rng = random.Random(77)
    n = int(SR * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        f = 135.0 * ((42.0 / 135.0) ** (u ** 0.55))
        phase += 2 * math.pi * f / SR
        env = (1 - math.exp(-t * 400.0)) * math.exp(-t * 14.0)
        metal = 0.25 * math.sin(2 * math.pi * 880 * t) * math.exp(-t * 26.0)
        noise = rng.uniform(-1, 1) * math.exp(-t * 85.0) * 0.35
        out.append((math.sin(phase) * 0.72 + metal + noise) * env)
    return out


def synth_chime_chord(dur=1.55):
    freqs = [329.63, 415.30, 493.88, 659.25]  # E major warm payoff
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = (1 - math.exp(-t * 50.0)) * math.exp(-t * 1.9)
        s = sum(math.sin(2 * math.pi * f * t) / (k * 0.38 + 1.0) for k, f in enumerate(freqs))
        out.append(s / 2.7 * env)
    return out


def synth_alert_ping(dur=0.45):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = (1 - math.exp(-t * 900.0)) * math.exp(-t * 8.5)
        out.append((0.62 * math.sin(2 * math.pi * 1174.66 * t) + 0.32 * math.sin(2 * math.pi * 1760.0 * t)) * env)
    return out


def synth_pluck(freq, dur=0.34):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = (1 - math.exp(-t * 260.0)) * math.exp(-t * 8.8)
        sig = (
            math.sin(2 * math.pi * freq * t)
            + 0.28 * math.sin(2 * math.pi * freq * 2.0 * t) * math.exp(-t * 16.0)
            + 0.14 * math.sin(2 * math.pi * freq * 3.0 * t) * math.exp(-t * 28.0)
        )
        out.append(sig * 0.78 * env)
    return out


def main():
    meta = json.load(open(WORDS_JSON, "r", encoding="utf-8"))
    dur = float(meta["duration"])
    n_tot = int(round(dur * SR))
    words = meta["words"]

    def wt(sub, default):
        for w in words:
            if sub.lower() in w["word"].lower():
                return float(w["start"])
        return default

    t_silver = wt("silver", 7.17)
    t_filed = wt("filed", 11.83)
    t_melt = wt("melt", 14.89)
    t_cracked = wt("cracked", 18.84)
    t_wait = wt("wait", 19.73)
    t_machine = wt("machine-stamped", 24.68)
    t_recoin = wt("recoinage", 34.53)
    t_grooved = wt("grooved", 37.78)
    t_file2 = wt("file", 39.91)
    t_spotted = wt("spotted", 42.90)

    sfx = [0.0] * n_tot
    # 0.0-3.0s MAX IMPACT: crisp silver coin slam on desk (matches ThrowImpactProp impactTime = 0.43s)
    add_sig(sfx, 0.43, synth_silver_coin_slam(0.40, seed=11), gain=0.82)
    add_sig(sfx, 0.87, synth_coin_clink(0.24, 2860.0, 0.56, seed=13), gain=0.70)
    add_sig(sfx, 1.16, synth_coin_clink(0.18, 3040.0, 0.34, seed=17), gain=0.60)
    add_sig(sfx, 1.37, synth_coin_clink(0.12, 3190.0, 0.20, seed=19), gain=0.50)

    # First angle cut + act shifts
    add_sig(sfx, 2.00, synth_whoosh(0.42, 0.34), gain=0.28)
    add_sig(sfx, 5.15, synth_whoosh(0.46, 0.28), gain=0.26)
    add_sig(sfx, t_silver, synth_coin_clink(0.26, 2650.0, 0.48, seed=21), gain=0.44)

    # Dark workshop scraping strokes
    add_sig(sfx, t_filed - 0.15, synth_file_scrape(0.38, seed=31), gain=0.44)
    add_sig(sfx, t_filed + 0.32, synth_file_scrape(0.36, seed=32), gain=0.40)
    add_sig(sfx, t_filed + 0.80, synth_file_scrape(0.34, seed=33), gain=0.38)
    add_sig(sfx, t_melt, synth_whoosh(0.45, 0.40), gain=0.28)

    # Economy cracked + central doubt Wait...
    add_sig(sfx, t_cracked - 0.04, synth_sting(0.90), gain=0.40)
    add_sig(sfx, t_wait - 0.04, synth_sting(1.05), gain=0.44)

    # Mint press stamping milled ridges (1660s)
    add_sig(sfx, t_machine, synth_press_thump(0.32), gain=0.58)
    add_sig(sfx, t_machine + 0.56, synth_press_thump(0.30), gain=0.46)
    add_sig(sfx, t_machine + 0.82, synth_coin_clink(0.25, 2940.0, 0.44, seed=41), gain=0.42)

    # Great Recoinage 1696 + grooved milled coins payoff
    add_sig(sfx, t_recoin - 0.08, synth_chime_chord(1.45), gain=0.34)
    add_sig(sfx, t_grooved, synth_coin_clink(0.28, 3080.0, 0.52, seed=47), gain=0.46)
    add_sig(sfx, t_grooved + 0.16, synth_coin_clink(0.24, 3360.0, 0.40, seed=49), gain=0.42)

    # Final proof: file -> instant alert ping
    add_sig(sfx, t_file2 + 0.08, synth_file_scrape(0.38, seed=53), gain=0.44)
    add_sig(sfx, t_spotted, synth_alert_ping(0.46), gain=0.45)
    add_sig(sfx, 44.30, synth_chime_chord(1.30), gain=0.30)

    # Original ducked curiosity underscore (tense -> sneaky -> precision -> golden triumph)
    music = [0.0] * n_tot
    bpm = 116.0
    beat = 60.0 / bpm
    p_office = [293.66, 349.23, 440.00, 329.63]    # Dm curious tension
    p_dark   = [220.00, 261.63, 329.63, 246.94]    # Am sneaky workshop
    p_mint   = [261.63, 329.63, 392.00, 493.88]    # Cmaj7 crisp mechanical reveal
    p_gold   = [329.63, 415.30, 493.88, 659.25]    # Emaj warm golden payoff

    t = 0.0
    step = 0
    while t < dur - 0.18:
        if t < 7.7:
            notes, g = p_office, 0.12
        elif t < 19.7:
            notes, g = p_dark, 0.125
        elif t < 34.4:
            notes, g = p_mint, 0.13
        else:
            notes, g = p_gold, 0.135
        f = notes[step % len(notes)]
        if step % 2 == 0:
            add_sig(music, t, synth_pluck(f * 0.5, 0.42), gain=g * 0.85)
        add_sig(music, t, synth_pluck(f, 0.28), gain=g * 0.58)
        if step % 4 == 3:
            add_sig(music, t + beat * 0.5, synth_pluck(f * 1.5, 0.20), gain=g * 0.34)
        t += beat * 0.5
        step += 1

    fade_n = int(SR * 0.22)
    for k in range(fade_n):
        m = k / fade_n
        music[-(k + 1)] *= m
        sfx[-(k + 1)] *= m

    save_wav(SFX_WAV, sfx)
    save_wav(MUSIC_WAV, music)

    # IMPORTANT (Rule #8): apad=pad_dur=0.15 AFTER loudnorm so mix.wav >= video duration!
    cmd = [
        "ffmpeg", "-y",
        "-i", VOICE_WAV, "-i", SFX_WAV, "-i", MUSIC_WAV,
        "-filter_complex",
        (
            "[0:a]asplit=2[vo_sc][vo_main];"
            "[2:a]volume=0.52[mus_in];"
            "[mus_in][vo_sc]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=180[mus_duck];"
            "[1:a]volume=0.54[sfx_lvl];"
            "[vo_main]volume=1.06[vo_lvl];"
            "[vo_lvl][sfx_lvl][mus_duck]amix=inputs=3:duration=first:normalize=0,"
            "loudnorm=I=-14:TP=-1.5:LRA=4,"
            "apad=pad_dur=0.15[out]"
        ),
        "-map", "[out]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", MIX_WAV,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    out_dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", MIX_WAV]
    ).decode().strip())
    assert out_dur >= dur + 0.08, f"mix.wav too short: {out_dur:.3f}s < {dur + 0.08:.3f}s"
    print(f"Mastered {MIX_WAV} ({out_dur:.3f}s vs voice {dur:.3f}s, +{((out_dur - dur)*1000):.0f}ms tail pad, 48kHz stereo, -14 LUFS)")


if __name__ == "__main__":
    main()
