// node tools/shots.mjs <out.jpg> <slug>:<sec>,<sec>... [<slug>:<sec>...]
// Bundles once, renders the requested stills and tiles them (4 per row, 360x640).
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [out, ...specs] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shots-"));
const files = [];
for (const spec of specs) {
  const [slug, secs] = spec.split(":");
  const comp = await selectComposition({ serveUrl, id: slug, chromiumOptions: { gl: "angle" } });
  for (const s of secs.split(",")) {
    const frame = Math.min(comp.durationInFrames - 1, Math.round(parseFloat(s) * comp.fps));
    const f = path.join(tmp, `${String(files.length).padStart(3, "0")}.png`);
    await renderStill({ serveUrl, composition: comp, frame, output: f, chromiumOptions: { gl: "angle" } });
    files.push(f);
    process.stdout.write(`${slug}@${s} `);
  }
}
execFileSync("python3", ["-c", `
import sys
from PIL import Image
import os
fs=sys.argv[2:]; cols=min(int(os.environ.get('COLS','4')),len(fs))
im0=Image.open(fs[0]); tw,th=((480,270) if os.environ.get('COLS','4')=='4' else (320,180)) if im0.width>im0.height else (360,640)
W=Image.new('RGB',(tw*cols,th*((len(fs)+cols-1)//cols)))
for i,f in enumerate(fs): W.paste(Image.open(f).resize((tw,th)),((i%cols)*tw,(i//cols)*th))
W.save(sys.argv[1],quality=88)
`, out, ...files]);
fs.rmSync(tmp, { recursive: true });
console.log("\n->", out);
