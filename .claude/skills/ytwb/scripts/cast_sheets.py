#!/usr/bin/env python3
"""Render the locked cast's reference sheets: references/cast.png (everyone) and references/cast-<name>.png (every pose).

Usage: python3 scripts/cast_sheets.py      (from the skill folder or anywhere)
"""
import json, os, re, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); REF = os.path.join(HERE, "..", "references")
FONTS = os.path.join(HERE, "..", "assets", "fonts")
CAST = json.loads(subprocess.run(["node", os.path.join(HERE, "peep.js"), "--cast"], check=True, capture_output=True, text=True).stdout)
names = [(n, c["about"]) for n, c in CAST.items()]
INK, BLUE, PAPER = (31, 35, 40), (77, 150, 255), (251, 251, 248)

def font(name, size):
    import io
    from fontTools.ttLib import TTFont        # woff2 -> ttf in memory
    t = TTFont(os.path.join(FONTS, name)); t.flavor = None; b = io.BytesIO(); t.save(b); b.seek(0)
    return ImageFont.truetype(b, size)
TITLE, LABEL = font("permanent-marker-400.woff2", 64), font("indie-flower-400.woff2", 34)
SMALL = font("indie-flower-400.woff2", 30)

tmp = tempfile.mkdtemp()
RASTER = """const p=require('puppeteer-core'),{findChrome}=require('./chrome'),fs=require('fs');(async()=>{const[s,o]=process.argv.slice(1);
const svg=fs.readFileSync(s,'utf8'),w=+svg.match(/width="([\\d.]+)"/)[1],h=+svg.match(/height="([\\d.]+)"/)[1],k=1000/h;
const b=await p.launch({executablePath:findChrome(),args:['--no-sandbox']}),pg=await b.newPage();await pg.setViewport({width:Math.round(w*k),height:1000});
await pg.setContent('<html><body style="margin:0;background:transparent">'+svg.replace(/width="[^"]*" height="[^"]*"/,`width="${Math.round(w*k)}" height="1000"`)+'</body></html>');
await pg.screenshot({path:o,omitBackground:true});await b.close();})();"""
def peep(name, pose):
    out = os.path.join(tmp, f"{name}-{pose}.svg")
    subprocess.run(["node", os.path.join(HERE, "peep.js"), out, json.dumps({"cast": name, "pose": pose})], check=True, capture_output=True)
    png = out[:-4] + ".png"
    subprocess.run(["node", "-e", RASTER, out, png], check=True, cwd=HERE)
    return Image.open(png).convert("RGBA")

overview = []
for name, about in names:
    poses = list(CAST[name]["poses"])
    tiles = []
    for p in poses:
        im = peep(name, p); h = 380; im = im.resize((int(im.width * h / im.height), h))
        t = Image.new("RGBA", (max(im.width, 220) + 20, h + 60), PAPER + (255,)); t.alpha_composite(im, ((t.width - im.width) // 2, 0))
        ImageDraw.Draw(t).text((t.width // 2, h + 30), p, fill=INK, font=SMALL, anchor="mm"); tiles.append(t)
        if p == "happy": overview.append((name, about, im))
    W = min(1900, sum(t.width for t in tiles) + 40)
    rows, row, x = [], [], 20
    for t in tiles:
        if x + t.width > W - 20: rows.append(row); row, x = [], 20
        row.append(t); x += t.width
    rows.append(row)
    H = 170 + sum(max(t.height for t in r) for r in rows)
    sheet = Image.new("RGBA", (W, H), PAPER + (255,)); d = ImageDraw.Draw(sheet)
    d.text((30, 20), name.upper(), fill=INK, font=TITLE); d.text((30, 110), about, fill=BLUE, font=LABEL)
    y = 160
    for r in rows:
        x = 20
        for t in r: sheet.alpha_composite(t, (x, y)); x += t.width
        y += max(t.height for t in r)
    sheet.convert("RGB").save(os.path.join(REF, f"cast-{name}.png")); print("wrote", f"references/cast-{name}.png")

W = 1900; cw = W // len(overview)
sheet = Image.new("RGBA", (W, 760), PAPER + (255,)); d = ImageDraw.Draw(sheet)
d.text((30, 20), "THE CAST", fill=INK, font=TITLE)
for i, (name, about, im) in enumerate(overview):
    im = im.resize((int(im.width * 460 / im.height), 460)); x = i * cw + (cw - im.width) // 2
    sheet.alpha_composite(im, (x, 120))
    d.text((i * cw + cw // 2, 620), name.capitalize(), fill=INK, font=font("permanent-marker-400.woff2", 44), anchor="mm")
    words, line, lines = about.split(), "", []
    for w in words:
        if len(line + " " + w) > 34: lines.append(line); line = w
        else: line = (line + " " + w).strip()
    lines.append(line)
    for j, l in enumerate(lines[:3]): d.text((i * cw + cw // 2, 668 + j * 30), l, fill=BLUE, font=font("indie-flower-400.woff2", 26), anchor="mm")
sheet.convert("RGB").save(os.path.join(REF, "cast.png")); print("wrote references/cast.png")
