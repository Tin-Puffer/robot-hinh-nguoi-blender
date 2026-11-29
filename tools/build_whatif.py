"""Build the audio side of a "Nếu... thì sao?" video.

Reads src/whatif/script.json and produces:
  public/whatif/voice/NN.mp3   AI voice per segment (Microsoft Edge TTS)
  public/whatif/sfx/*.wav      sound effects synthesized with numpy
  public/whatif/music.wav      procedural background music
  src/whatif/timeline.json     timings + word-level captions for Remotion

Usage: .venv/bin/python tools/build_whatif.py <episode-slug> [<slug> ...]
       .venv/bin/python tools/build_whatif.py --all
"""

import asyncio
import hashlib
import json
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
EPISODES = ROOT / "src/whatif/episodes"
PUB = ROOT / "public/whatif"
SR = 44100
GAP = 0.35  # seconds of breathing room after each line


# ---------------------------------------------------------------- voice ----
async def tts(text, voice, rate, out_path):
    for attempt in range(10):
        words = []
        audio = bytearray()
        try:
            comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
            async for ch in comm.stream():
                if ch["type"] == "audio":
                    audio.extend(ch["data"])
                elif ch["type"] == "WordBoundary":
                    words.append({
                        "text": ch["text"],
                        "start": ch["offset"] / 1e7,
                        "end": (ch["offset"] + ch["duration"]) / 1e7,
                    })
            if audio:
                out_path.write_bytes(audio)
                return words
        except Exception as e:  # network hiccups happen; retry
            print(f"  retry {attempt + 1}: {e}")
        await asyncio.sleep(2 + attempt * 2)
    raise RuntimeError(f"TTS failed for: {text}")


def duration_of(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=nw=1:nk=1", str(path),
    ])
    return float(out)


ZEROTTS_PY = "/Users/nguyentin113/Local/Agent/Maika/tam-ly-doi-song/.venv/bin/python"


def zerotts_prefetch(script, cache):
    """Synthesize every uncached segment with the local ZeroTTS (Mai Chi) in one model load."""
    import tempfile
    opts = {"voice": script["voice"], "tempo": script.get("tempo", 1.0), "pron": script.get("pron", {})}
    jobs = []
    for seg in script["segments"]:
        key = hashlib.md5(f"zt3|{json.dumps(opts, sort_keys=True)}|{seg['text']}".encode()).hexdigest()[:12]
        seg["_key"] = key
        mp3, wj = ROOT / "public/whatif/voice" / f"{key}.mp3", cache / f"{key}.json"
        if not (mp3.exists() and wj.exists()):
            jobs.append({"text": seg["text"], "out": str(mp3), "words": str(wj)})
    if jobs:
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(jobs, f, ensure_ascii=False)
        subprocess.run([ZEROTTS_PY, str(ROOT / "tools/zerotts_batch.py"), f.name, json.dumps(opts, ensure_ascii=False)], check=True)


# ------------------------------------------------------------ synthesis ----
def write_wav(path, data):
    data = np.clip(data, -1, 1)
    pcm = (data * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def t_axis(sec):
    return np.arange(int(sec * SR)) / SR


def lowpass(x, alpha):
    # simple one-pole filter; alpha may be an array for sweeps
    y = np.zeros_like(x)
    a = np.broadcast_to(alpha, x.shape)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def sfx_whoosh():
    t = t_axis(0.55)
    rng = np.random.default_rng(1)
    noise = rng.uniform(-1, 1, len(t))
    sweep = 0.02 + 0.35 * np.sin(np.pi * t / t[-1]) ** 2
    x = lowpass(noise, sweep)
    env = np.sin(np.pi * t / t[-1]) ** 1.5
    return x * env * 1.6


def sfx_boom():
    t = t_axis(1.6)
    freq = 70 * np.exp(-t * 2.2) + 32
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 2.4)
    rng = np.random.default_rng(2)
    crack = lowpass(rng.uniform(-1, 1, len(t)), 0.25) * np.exp(-t * 9)
    return np.tanh((sub * 1.2 + crack * 0.9) * 1.8) * 0.9


def sfx_riser():
    t = t_axis(1.8)
    freq = 120 * (2 ** (t * 2.2))
    tone = np.sin(2 * np.pi * np.cumsum(freq) / SR) * 0.25
    rng = np.random.default_rng(3)
    noise = lowpass(rng.uniform(-1, 1, len(t)), 0.05 + 0.4 * t / t[-1]) * 0.8
    env = (t / t[-1]) ** 2
    return (tone + noise) * env


def sfx_pop():
    t = t_axis(0.18)
    freq = 900 * np.exp(-t * 18) + 300
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 25) * 0.6


def music(total):
    """Dark, driving pulse at 100 BPM in A minor."""
    t = t_axis(total)
    beat = 60 / 100
    out = np.zeros_like(t)
    # Pad following Am - F - C - G, one chord per 4 bars
    chords = [(55.0, 130.81, 164.81), (43.65, 110.0, 130.81), (65.41, 130.81, 196.0), (49.0, 123.47, 146.83)]
    bar = beat * 4
    idx = (t // (bar * 4)).astype(int) % 4
    for k in range(4):
        mask = (idx == k).astype(float)
        # short crossfade between chords
        mask = np.convolve(mask, np.ones(4410) / 4410, mode="same")
        root, third, fifth = chords[k]
        for f, a in [(root, 0.22), (root * 2, 0.12), (third, 0.07), (fifth, 0.06)]:
            lfo = 0.6 + 0.4 * np.sin(2 * np.pi * t / 7 + f)
            out += mask * a * lfo * np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.2 * t))
    # Kick on every beat
    kick_len = int(0.35 * SR)
    kt = np.arange(kick_len) / SR
    kick = np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-kt * 30)) / SR) * np.exp(-kt * 9)
    rng = np.random.default_rng(4)
    hat_len = int(0.05 * SR)
    hat = rng.uniform(-1, 1, hat_len) * np.exp(-np.arange(hat_len) / SR * 90)
    hat = hat - lowpass(hat, 0.3)  # crude highpass
    n_beats = int(total / beat)
    for b in range(n_beats):
        i = int(b * beat * SR)
        seg = out[i:i + kick_len]
        seg += kick[:len(seg)] * 0.55
        j = int((b + 0.5) * beat * SR)
        seg = out[j:j + hat_len]
        seg += hat[:len(seg)] * 0.12
    # Fade in / out
    fade = np.minimum(1, np.minimum(t / 1.5, (total - t) / 2.5))
    return np.tanh(out * 1.3) * fade * 0.8


# ----------------------------------------------------------------- main ----
async def build(slug):
    script = json.loads((EPISODES / slug / "script.json").read_text())
    (PUB / "voice").mkdir(parents=True, exist_ok=True)
    (PUB / "sfx").mkdir(parents=True, exist_ok=True)

    segments = []
    cursor = 0.0
    cache = PUB / "voice"
    if script.get("tts") == "zerotts":
        zerotts_prefetch(script, cache)
    for i, seg in enumerate(script["segments"]):
        key = seg.pop("_key", None) or hashlib.md5(f"{script['voice']}|{script['rate']}|{seg['text']}".encode()).hexdigest()[:12]
        rel = f"whatif/voice/{key}.mp3"
        words_file = cache / f"{key}.json"
        if (ROOT / "public" / rel).exists() and words_file.exists():
            words = json.loads(words_file.read_text())
            print(f"[voice] {i:02d} {seg['scene']}: cached")
        else:
            print(f"[voice] {i:02d} {seg['scene']}: {seg['text'][:50]}...")
            words = await tts(seg["text"], script["voice"], script["rate"], ROOT / "public" / rel)
            words_file.write_text(json.dumps(words, ensure_ascii=False))
        dur = duration_of(ROOT / "public" / rel) + GAP
        segments.append({**seg, "audio": rel, "start": round(cursor, 3),
                         "duration": round(dur, 3), "words": words})
        cursor += dur

    print("[music] synthesizing")
    (PUB / "music").mkdir(parents=True, exist_ok=True)
    write_wav(PUB / f"music/{slug}.wav", music(cursor + 0.5))

    (EPISODES / slug / "timeline.json").write_text(json.dumps({
        "title": script["title"],
        "total": round(cursor, 3),
        "music": f"whatif/music/{slug}.wav",
        "theme": script.get("theme"),
        "world": script.get("world"),
        "captions": script.get("captions", True),
        "format": script.get("format", "portrait"),
        "segments": segments,
    }, ensure_ascii=False, indent=1))
    print(f"done {slug}: {len(segments)} segments, {cursor:.1f}s")


def write_index():
    """Generate episodes/index.ts so Remotion registers one composition per episode."""
    slugs = sorted(p.parent.name for p in EPISODES.glob("*/timeline.json"))
    lines = ["// Generated by tools/build_whatif.py - do not edit.", 'import type { Timeline } from "../helpers";']
    for i, s in enumerate(slugs):
        lines.append(f'import e{i} from "./{s}/timeline.json";')
    lines.append("")
    lines.append("export const EPISODES: { id: string; timeline: Timeline }[] = [")
    for i, s in enumerate(slugs):
        lines.append(f'  {{ id: "{s}", timeline: e{i} as Timeline }},')
    lines.append("];")
    (EPISODES / "index.ts").write_text("\n".join(lines) + "\n")


async def main():
    import sys
    args = sys.argv[1:]
    slugs = sorted(p.parent.name for p in EPISODES.glob("*/script.json")) if args == ["--all"] else args
    (PUB / "sfx").mkdir(parents=True, exist_ok=True)
    write_wav(PUB / "sfx/whoosh.wav", sfx_whoosh())
    write_wav(PUB / "sfx/boom.wav", sfx_boom())
    write_wav(PUB / "sfx/riser.wav", sfx_riser())
    write_wav(PUB / "sfx/pop.wav", sfx_pop())
    for slug in slugs:
        await build(slug)
    write_index()


asyncio.run(main())
