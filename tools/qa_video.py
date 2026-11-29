"""QA a rendered episode: contact sheet (4 fps → every 2nd frame) + automated checks.
Usage: python3 tools/qa_video.py <slug> <out.jpg>
Flags frames that are near-black (camera inside geometry) or blown out."""
import json, subprocess, sys, tempfile, glob
import numpy as np
from PIL import Image
slug, out = sys.argv[1], sys.argv[2]
ch = json.load(open(f"src/whatif/episodes/{slug}/script.json")).get("channel", "khac")
mp4 = f"out/{ch}/{slug}.mp4"
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4]))
tl = json.load(open(f"src/whatif/episodes/{slug}/timeline.json"))
end3d = sum(s["duration"] for s in tl["segments"] if s["scene"] != "outro")
d = tempfile.mkdtemp()
subprocess.run(["ffmpeg", "-v", "error", "-i", mp4, "-t", str(end3d), "-vf", "fps=2,scale=120:213", f"{d}/%04d.png"], check=True)
fs = sorted(glob.glob(d + "/*.png"))
L = [np.asarray(Image.open(f).convert("L"), float) for f in fs]
blown = [(i / 2, round((a >= 250).mean() * 100, 1)) for i, a in enumerate(L) if (a >= 250).mean() > 0.03]
dark = [i / 2 for i, a in enumerate(L) if a.mean() < 18]
print(f"{slug}: {dur:.1f}s | blown>3%: {blown[:8]} | dark: {dark[:8]}")
cols = 24
W = Image.new("RGB", (60 * cols, 107 * ((len(fs) + cols - 1) // cols)))
for i, f in enumerate(fs):
    W.paste(Image.open(f).resize((60, 107)), ((i % cols) * 60, (i // cols) * 107))
W.save(out, quality=82)
