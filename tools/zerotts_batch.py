"""Synthesize segments with ZeroTTS (local, Mai Chi voice) for build_whatif.py.

Runs inside the Maika venv (which has `zerotts`). Reads a JSON job list on argv[1]:
  [{"text": "...", "out": "/abs/path.mp3", "words": "/abs/path.json"}, ...]
and an optional JSON settings object on argv[2]: {"voice": "...", "tempo": 1.0, "pron": {...}}.

ZeroTTS gives no word boundaries, so each segment is synthesized phrase by phrase
and word times are spread across each phrase's voiced span by syllable length.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from huggingface_hub import snapshot_download
from zerotts import ZeroTTS, normalize_vi_text

VOICE_ZIP = Path("/Users/nguyentin113/Local/Agent/Maika/tam-ly-doi-song/assets/voices/Mai-Chi-vjvEe7mth8ApUnZyfEEQ.zip")
PRON = {
    "AI": "ây ai", "Google": "Gu-gồ", "LAION": "Lai-ôn", "Stable Diffusion": "Xtây-bồ Đi-phiu-giần",
    "SynthID": "Xin-thai-ai-đi", "C2PA": "xi tu pi ây", "OpenAI": "Ô-pần ây ai", "ChatGPT": "Chát gi pi ti",
    "Midjourney": "Mít-giơ-ni", "DALL-E": "Đa-li", "prompt": "prôm", "pixel": "pích-xeo", "online": "on lai",
    "tivi": "ti vi",
}

job = json.loads(Path(sys.argv[1]).read_text())
opts = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
VOICE = opts.get("voice", "vjvEe7mth8ApUnZyfEEQ")
TEMPO = float(opts.get("tempo", 1.0))
PRON.update(opts.get("pron", {}))


def split(text):
    """Whole sentences (the model phrases commas/colons itself); only very long
    sentences are broken, at the comma nearest their middle."""
    out = []
    for p in [p.strip() for p in re.split(r"(?<=[.?!])\s+", text) if p.strip()]:
        if len(p) > 190 and "," in p:
            cuts = [m.end() for m in re.finditer(r",\s", p)]
            c = min(cuts, key=lambda k: abs(k - len(p) / 2))
            out += [p[:c].strip(), p[c:].strip()]
        else:
            out.append(p)
    return out


def pause_after(ph):
    """Silence inserted after a chunk, by its final punctuation."""
    end = ph.rstrip()[-1:]
    return {".": 0.34, "!": 0.36, "?": 0.38, ",": 0.16, ":": 0.22}.get(end, 0.12)


def spoken(t):
    for k in sorted(PRON, key=len, reverse=True):
        t = re.sub(rf"(?<![\w-]){re.escape(k)}(?![\w-])", PRON[k], t)
    return normalize_vi_text(t)


def voiced_span(a, sr):
    env = np.convolve(np.abs(a), np.ones(int(sr * 0.02)) / (sr * 0.02), mode="same")
    idx = np.where(env > env.max() * 0.06)[0]
    return (idx[0] / sr, idx[-1] / sr) if len(idx) else (0.0, len(a) / sr)


def inner_pauses(a, sr, min_ms=150):
    """Silences ≥ min_ms between the first and last voiced sample."""
    w = int(sr * 0.01)
    env = np.abs(a[: len(a) // w * w]).reshape(-1, w).mean(1)
    v = env > env.max() * 0.05
    idx = np.where(v)[0]
    if not len(idx):
        return 0
    v = v[idx[0]: idx[-1]]
    n = run = 0
    for x in v:
        if not x:
            run += 1
        else:
            n += run * 10 >= min_ms
            run = 0
    return n


def best_take(ph, tries=4):
    """ZeroTTS samples randomly; keep the take whose pauses best follow the punctuation
    (a pause where there is no punctuation counts double)."""
    want = len(re.findall(r"[,.:;?!](?=\s)", ph))
    best, score = None, 1e9
    for _ in range(tries):
        a = np.asarray(tts.synthesize(spoken(ph), voice=VOICE), dtype=np.float32).squeeze()
        got = inner_pauses(a, SR)
        sc = 2 * max(0, got - want) + max(0, want - got)
        if sc < score:
            best, score = a, sc
        if sc == 0:
            break
    return best


model_dir = snapshot_download("zeroweight-ai/ZeroTTS", local_dir=os.path.expanduser("~/.cache/zerotts/ZeroTTS"))
tts = ZeroTTS.from_pretrained(model_dir)
if VOICE not in tts.list_voices() and VOICE_ZIP.exists():
    tts.add_voices(str(VOICE_ZIP))
SR = tts.sample_rate
EDGE = 0.03  # silence kept at each side of a synthesized chunk

for item in job:
    chunks, words, cursor = [], [], 0.05
    for ph in split(item["text"]):
        a = best_take(ph)
        s, e = voiced_span(a, SR)
        # trim the model's own leading/trailing silence so pauses are ours to set
        a = a[max(0, int((s - EDGE) * SR)): min(len(a), int((e + EDGE) * SR))]
        s, e = voiced_span(a, SR)
        toks = ph.split()
        weights = [len(re.sub(r"[^\w]", "", w)) + 1.5 for w in toks]
        tot = sum(weights)
        acc = 0.0
        for w, wt in zip(toks, weights):
            ws = s + (e - s) * acc / tot
            acc += wt
            we = s + (e - s) * acc / tot
            words.append({"text": w, "start": round((cursor + ws) / TEMPO, 3), "end": round((cursor + we) / TEMPO, 3)})
        gap = pause_after(ph)
        chunks.append(a)
        chunks.append(np.zeros(int(gap * SR), dtype=np.float32))
        cursor += len(a) / SR + gap
    audio = np.concatenate(chunks[:-1])
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tts.save_audio(np.concatenate([np.zeros(int(0.05 * SR), dtype=np.float32), audio]), tf.name)
    af = ["-af", f"atempo={TEMPO}"] if abs(TEMPO - 1) > 1e-3 else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tf.name, *af, "-ar", "44100", "-ac", "1", "-b:a", "160k", item["out"]], check=True)
    os.unlink(tf.name)
    Path(item["words"]).write_text(json.dumps(words, ensure_ascii=False))
    print("  zerotts:", item["text"][:60], flush=True)
