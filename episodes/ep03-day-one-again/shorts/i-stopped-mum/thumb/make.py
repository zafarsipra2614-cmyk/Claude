#!/usr/bin/env python3
"""The Short's thumbnail (2160x3840) from this folder's plate, with the channel's thumbnail type and grade.

    python3 .claude/skills/shadow-studio/scripts/studio.py frames <this folder> 1.1
    python3 make.py .build/frames/<frame>.jpg out.jpg "I LIED" 2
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
while d.textlength(text, font=ImageFont.truetype(str(FONT), size)) > W * .62: size -= 4
font = ImageFont.truetype(str(FONT), size); x, y, bold, ink = (W - d.textlength(text, font=font)) / 2, 1690, size // 40, size // 18
gap = size // 22; x -= gap * (len(text) - 1) / 2; spots = []   # letters set one by one, with a little air so the bold strokes don't touch
for n, w in enumerate(text.split(), 1):
    for ch in w: spots.append((x, ch, AMBER if n == accent else WHITE)); x += d.textlength(ch, font=font) + gap
    x += d.textlength(" ", font=font)
for x, ch, c in spots: d.text((x, y), ch, font=font, fill=INK, stroke_width=ink + bold, stroke_fill=INK, anchor="ls")
for x, ch, c in spots: d.text((x, y), ch, font=font, fill=c, stroke_width=bold, stroke_fill=c, anchor="ls")
im.save(out, quality=93)
