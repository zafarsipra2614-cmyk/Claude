#!/usr/bin/env python3
"""The Short's thumbnail (2160x3840) from this folder's plate, with the channel's thumbnail type and grade.

    python3 .claude/skills/shadow-studio/scripts/studio.py frames <this folder> 1.5
    python3 make.py .build/frames/<frame>.jpg out.jpg "YOU CAN STOP" 3
The words and the face stay inside the middle 3:2 band, because many placements crop a 9:16 thumbnail to it.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
ROOT = Path(__file__).resolve().parents[5]
FONT = ROOT / ".claude/skills/shadow-studio/fonts/PatrickHand.woff2"
AMBER, WHITE, INK = (255, 181, 71), (246, 242, 250), (12, 10, 18)
W, H = 2160, 3840
frame, out, text, accent = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
im = Image.open(frame).convert("RGB").resize((W, H), Image.LANCZOS)
for f, k in ((ImageEnhance.Contrast, 1.18), (ImageEnhance.Color, 1.15), (ImageEnhance.Brightness, 1.06)): im = f(im).enhance(k)
d = ImageDraw.Draw(im); size = 600
while d.textlength(text, font=ImageFont.truetype(str(FONT), size)) > W * .87: size -= 4
font = ImageFont.truetype(str(FONT), size); x, y, bold, ink = (W - d.textlength(text, font=font)) / 2, 1482, size // 40, size // 18
for n, w in enumerate(text.split(), 1):
    c = AMBER if n == accent else WHITE
    d.text((x, y), w, font=font, fill=c, stroke_width=ink + bold, stroke_fill=INK, anchor="ls")
    d.text((x, y), w, font=font, fill=c, stroke_width=bold, stroke_fill=c, anchor="ls"); x += d.textlength(w + " ", font=font)
im.save(out, quality=93)
