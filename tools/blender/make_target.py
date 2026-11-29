"""Paint the 'cat watching a sunset' target (same scene as techLab.tsx) and save GRID×GRID linear RGB as .npy."""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

GRID = int(sys.argv[2]) if len(sys.argv) > 2 else 56
W = 560
img = Image.new("RGB", (W, W))
d = ImageDraw.Draw(img)
top, bot = np.array([0x2b, 0x10, 0x55]), np.array([0xff, 0x8a, 0x5c])
for y in range(W):
    c = top + (bot - top) * (y / W)
    d.line([(0, y), (W, y)], fill=tuple(int(v) for v in c))
# sun glow
glow = Image.new("RGB", (W, W), (0, 0, 0))
gd = ImageDraw.Draw(glow)
sx, sy = 0.68 * W, 0.42 * W
for r in range(int(W * 0.3), 0, -4):
    k = 1 - r / (W * 0.3)
    gd.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(int(255 * k), int(190 * k), int(110 * k)))
img = Image.blend(img, Image.fromarray(np.minimum(255, np.array(img, int) + np.array(glow, int)).astype("uint8")), 0.8)
d = ImageDraw.Draw(img)
d.ellipse([sx - W * 0.08, sy - W * 0.08, sx + W * 0.08, sy + W * 0.08], fill=(255, 244, 194))
def ridge(y0, amp, col, seed):
    pts = [(0, W)]
    for i in range(25):
        x = i / 24 * W
        pts.append((x, W * y0 - abs(math.sin(x / W * 5.3 + seed) + math.sin(x / W * 11 + seed * 2) * 0.4) * W * amp))
    pts.append((W, W))
    d.polygon(pts, fill=col)
ridge(0.62, 0.16, (124, 58, 237), 1)
ridge(0.72, 0.12, (76, 29, 149), 2.5)
d.rectangle([0, W * 0.8, W, W], fill=(59, 7, 100))
for k in range(5):
    x0 = sx - W * (0.08 - k * 0.012)
    d.rectangle([x0, W * (0.83 + k * 0.03), x0 + W * (0.16 - k * 0.024), W * (0.83 + k * 0.03) + W * 0.012], fill=(255, 220, 150))
# cat on a rock
cx, base, s = 0.3 * W, 0.8 * W, 0.22 * W
dark = (11, 7, 24)
d.chord([cx - s * 0.7, base - s * 0.22, cx + s * 0.7, base + s * 0.22], 180, 360, fill=dark)
by = base - s * 0.15
d.ellipse([cx - s * 0.32, by - s * 0.7, cx + s * 0.32, by + s * 0.1], fill=dark)
d.ellipse([cx - s * 0.22, by - s * 1.04, cx + s * 0.22, by - s * 0.6], fill=dark)
for k in (-1, 1):
    d.polygon([(cx + k * s * 0.2, by - s * 0.92), (cx + k * s * 0.12, by - s * 1.18), (cx + k * s * 0.03, by - s * 0.98)], fill=dark)
d.line([(cx + s * 0.28, by - s * 0.05), (cx + s * 0.62, by - s * 0.12), (cx + s * 0.55, by - s * 0.55)], fill=dark, width=int(s * 0.08), joint="curve")
small = np.asarray(img.resize((GRID, GRID), Image.LANCZOS), dtype=np.float32) / 255.0
lin = np.where(small <= 0.04045, small / 12.92, ((small + 0.055) / 1.055) ** 2.4)
np.save(sys.argv[1], lin.astype(np.float32))
img.resize((280, 280)).save(sys.argv[1].replace(".npy", "_preview.png"))
print("saved", lin.shape)
