#!/usr/bin/env python3
"""Assemble assets/final/ en planches (atlas) et génère game/assets.js (base64 + coordonnées).
Usage : python3 tools/build_atlas.py   (depuis la racine du dépôt)
Le jeu fonctionne sans assets.js : il retombe alors sur ses visuels d'origine."""
import base64, glob, io, json, math, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FINAL = os.path.join(ROOT, "assets/final")
GROUPS = {  # nom d'atlas : (dossier relatif, largeur de cellule)
    "icons": ("icon", 64), "portraits": ("portrait", 128), "b256": ("building", 256), "b128": ("building", 128), "terrain": ("map", 128)}
files = sorted(glob.glob(FINAL + "/**/*.png", recursive=True))
items = []
for f in files:
    im = Image.open(f).convert("RGBA"); rel = os.path.relpath(f, FINAL).split(os.sep)
    items.append((os.path.splitext(rel[-1])[0], rel[0], im))
atl, spr, asz = {}, {}, {}
os.makedirs(os.path.join(ROOT, "assets/atlas"), exist_ok=True)
for name, (cat, cell) in GROUPS.items():
    sel = [(i, im) for i, c, im in items if c == cat and im.size[0] == cell]
    if not sel: continue
    cols = min(len(sel), max(1, 1024 // cell)); rows = math.ceil(len(sel) / cols)
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    for k, (i, im) in enumerate(sel):
        x, y = (k % cols) * cell, (k // cols) * cell
        sheet.paste(im, (x, y)); spr[i] = [name, x, y, cell]
    p = os.path.join(ROOT, f"assets/atlas/{name}.png"); sheet.save(p, optimize=True); asz[name] = list(sheet.size)
    atl[name] = "data:image/png;base64," + base64.b64encode(open(p, "rb").read()).decode()
    print(name, len(sel), sheet.size, os.path.getsize(p) // 1024, "Ko")
js = "const ATLAS=" + json.dumps(atl, separators=(",", ":")) + ";\nconst ATLAS_SZ=" + json.dumps(asz, separators=(",", ":")) + ";\nconst SPR=" + json.dumps(spr, separators=(",", ":")) + ";\n"
open(os.path.join(ROOT, "game/assets.js"), "w").write(js)
print("assets.js", len(js) // 1024, "Ko,", len(spr), "sprites")
