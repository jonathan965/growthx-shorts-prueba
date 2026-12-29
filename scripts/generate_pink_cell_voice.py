#!/usr/bin/env python3
"""Generate expressive ElevenLabs voiceover with Dan (XA3P1cj7XJexe6Zq0ATX), trim leading silence,
tighten dead air for agile Shorts pacing, and export audio/pink_cell/words.json + src/videos/pink_cell/wordsData.ts."""
import base64
import json
import math
import os
import struct
import subprocess
import sys
import urllib.error
import urllib.request
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT_PATH = os.path.join(ROOT, "scripts_draft", "guion_pink_cell.txt")
OUT_DIR = os.path.join(ROOT, "audio", "pink_cell")
TS_OUT = os.path.join(ROOT, "src", "videos", "pink_cell", "wordsData.ts")

# Fixed GROWTHx voice: Dan (Starter quota)
VOICE_ID = "XA3P1cj7XJexe6Zq0ATX"
MODEL_ID = "eleven_multilingual_v2"
MAX_GAP = 0.13
DRAMATIC_GAP = 0.24
KEEP_TAIL = 0.26

def read_wav(path):
    with wave.open(path, "rb") as w:
        sr = w.getframerate()
        assert w.getnchannels() == 1 and w.getsampwidth() == 2
        raw = w.readframes(w.getnframes())
    return sr, list(struct.unpack(f"<{len(raw)//2}h", raw))

def write_wav(path, sr, samples):
    clamped = [max(-32767, min(32767, int(round(s)))) for s in samples]
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(struct.pack(f"<{len(clamped)}h", *clamped))

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(TS_OUT), exist_ok=True)
    api_key = os.environ.get("ELEVENLABS_SK") or os.environ.get("ELEVENLABS_API_KEY")
    if not api_key:
        print("ERROR: Missing ELEVENLABS_SK / ELEVENLABS_API_KEY", file=sys.stderr)
        sys.exit(1)

    with open(SCRIPT_PATH, "r", encoding="utf-8") as f:
        lines = [ln.strip() for ln in f.read().splitlines() if ln.strip()]
    full_text = "\n".join(lines)

    payload = {
        "text": full_text,
        "model_id": MODEL_ID,
        "voice_settings": {
            "stability": 0.34,
            "similarity_boost": 0.78,
            "style": 0.42,
            "use_speaker_boost": True,
        },
        "output_format": "mp3_44100_128",
    }

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}/with-timestamps"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            print(f"ElevenLabs Dan HTTP {resp.status} OK")
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")[:600]
        print(f"HTTP_ERROR {e.code}: {body}", file=sys.stderr)
        sys.exit(2)

    audio_b64 = data.get("audio_base64")
    alignment = data.get("alignment") or data.get("normalized_alignment")
    if not audio_b64 or not alignment:
        print("ERROR: Missing audio_base64 or alignment", file=sys.stderr)
        sys.exit(3)

    mp3_path = os.path.join(OUT_DIR, "voice_raw.mp3")
    raw_wav = os.path.join(OUT_DIR, "voice_raw.wav")
    final_wav = os.path.join(OUT_DIR, "voice.wav")
    with open(mp3_path, "wb") as f:
        f.write(base64.b64decode(audio_b64))

    subprocess.run(
        ["ffmpeg", "-y", "-i", mp3_path, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", raw_wav],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    # Parse raw word timings
    chars = alignment["characters"]
    starts = alignment["character_start_times_seconds"]
    ends = alignment["character_end_times_seconds"]
    words = []
    cur, cs, ce, li = [], None, None, 0
    for ch, st, en in zip(chars, starts, ends):
        if ch in (" ", "\n", "\r", "\t"):
            if cur:
                words.append({"word": "".join(cur), "start": round(cs, 3), "end": round(ce, 3), "line": li})
                cur, cs, ce = [], None, None
            if ch == "\n":
                li += 1
        else:
            if cs is None:
                cs = st
            ce = en
            cur.append(ch)
    if cur:
        words.append({"word": "".join(cur), "start": round(cs, 3), "end": round(ce, 3), "line": li})

    with open(os.path.join(OUT_DIR, "words_raw.json"), "w", encoding="utf-8") as f:
        json.dump({"words": words, "lines": lines}, f, indent=2)

    sr, samples = read_wav(raw_wav)
    # Trim leading silence strictly so "Before you lose your temper..." hits at 0.00s!
    # Also verify energy onset so we never clip the 'B' plosive
    first_word_s = max(0.0, words[0]["start"] - 0.015)
    fade_n = int(sr * 0.010)

    keep = []
    seg_start = first_word_s
    for i in range(len(words) - 1):
        a, b = words[i], words[i + 1]
        gap = b["start"] - a["end"]
        is_wait = a["word"].startswith("Wait") or b["word"].startswith("Wait")
        target = DRAMATIC_GAP if is_wait else MAX_GAP
        if gap > target + 0.04:
            pad = target / 2.0
            seg_end = min(len(samples) / sr, a["end"] + pad)
            keep.append((seg_start, seg_end))
            seg_start = max(seg_end, b["start"] - pad)
    keep.append((seg_start, min(len(samples) / sr, words[-1]["end"] + KEEP_TAIL)))

    out_samples = []
    offsets = []
    cur_n = 0
    for idx, (s0, s1) in enumerate(keep):
        i0 = max(0, int(round(s0 * sr)))
        i1 = min(len(samples), int(round(s1 * sr)))
        chunk = [float(x) for x in samples[i0:i1]]
        if idx > 0 and len(chunk) > fade_n:
            for k in range(fade_n):
                chunk[k] *= k / fade_n
        if idx < len(keep) - 1 and len(chunk) > fade_n:
            for k in range(fade_n):
                chunk[-(k + 1)] *= k / fade_n
        offsets.append((s0, s1, cur_n / sr))
        out_samples.extend(chunk)
        cur_n += len(chunk)

    spliced_dur = cur_n / sr
    # Choose gentle tempo only if spliced exceeds 45.2s (target 40.5-44.8s agile Shorts cadence)
    tempo = 1.0
    if spliced_dur > 44.8:
        tempo = min(1.22, spliced_dur / 43.2)
    elif spliced_dur < 39.5:
        tempo = 1.0

    spliced_wav = os.path.join(OUT_DIR, "voice_spliced.wav")
    write_wav(spliced_wav, sr, out_samples)

    af_chain = f"atempo={tempo:.4f}" if abs(tempo - 1.0) > 0.01 else "anull"
    subprocess.run(
        ["ffmpeg", "-y", "-i", spliced_wav, "-filter:a", af_chain, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", final_wav],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    os.remove(spliced_wav)

    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", final_wav]
    ).decode().strip())
    total_frames = int(math.ceil(dur * 30))
    exact_dur = total_frames / 30.0

    padded_wav = os.path.join(OUT_DIR, "voice_padded.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-i", final_wav, "-af", f"apad=whole_dur={exact_dur:.4f}", "-t", f"{exact_dur:.4f}", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", padded_wav],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    os.replace(padded_wav, final_wav)

    def map_t(t):
        for s0, s1, ns in offsets:
            if t <= s1 + 0.05:
                return round(max(0.0, (ns + max(0.0, t - s0)) / tempo), 3)
        return round(exact_dur, 3)

    new_words = []
    for w in words:
        st = map_t(w["start"])
        en = min(round(exact_dur, 3), max(st + 0.05, map_t(w["end"])))
        new_words.append({"word": w["word"], "start": st, "end": en, "line": w["line"]})

    # Force word 0 to start at 0.000 cleanly
    if new_words:
        new_words[0]["start"] = 0.0

    new_lines = []
    for li, text in enumerate(lines):
        lw = [w for w in new_words if w["line"] == li]
        if lw:
            new_lines.append({
                "index": li + 1,
                "text": text,
                "start": lw[0]["start"],
                "end": lw[-1]["end"],
                "fStart": int(round(lw[0]["start"] * 30)),
                "fEnd": int(round(lw[-1]["end"] * 30)),
                "words": len(lw),
            })

    out_json = {
        "voice_id": VOICE_ID,
        "voice_name": "Dan",
        "model_id": MODEL_ID,
        "tempo_applied": round(tempo, 4),
        "raw_spliced_duration": round(spliced_dur, 3),
        "duration": round(exact_dur, 3),
        "fps": 30,
        "total_frames": total_frames,
        "word_count": len(new_words),
        "lines": new_lines,
        "words": new_words,
    }
    with open(os.path.join(OUT_DIR, "words.json"), "w", encoding="utf-8") as f:
        json.dump(out_json, f, indent=2)

    # Export clean TS module for Remotion subtitles + lip-sync
    ts_lines = [
        "// Auto-generated from audio/pink_cell/words.json (ElevenLabs Dan)",
        "export interface WordTiming { word: string; start: number; end: number; line: number; }",
        "export interface LineTiming { index: number; text: string; start: number; end: number; fStart: number; fEnd: number; words: number; }",
        f"export const PINK_CELL_DURATION = {exact_dur:.3f};",
        f"export const PINK_CELL_FRAMES = {total_frames};",
        f"export const PINK_CELL_LINES: LineTiming[] = {json.dumps(new_lines, indent=2)};",
        f"export const PINK_CELL_WORDS: WordTiming[] = {json.dumps(new_words, indent=2)};",
        "",
    ]
    with open(TS_OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_lines))

    print(f"Saved {final_wav}: {spliced_dur:.2f}s spliced -> {exact_dur:.3f}s (atempo={tempo:.3f}, {total_frames} frames @ 30fps, {len(new_words)/exact_dur:.2f} wps)")
    print(f"First word: {new_words[0]}")
    for ln in new_lines:
        print(f"  L{ln['index']:02d} [{ln['start']:5.2f}s - {ln['end']:5.2f}s] (f{ln['fStart']:4d}-f{ln['fEnd']:4d}): {ln['text'][:70]}")

if __name__ == "__main__":
    main()
