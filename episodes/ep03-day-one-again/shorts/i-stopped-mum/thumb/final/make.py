#!/usr/bin/env python3
"""make.py <plate.jpg> <out.jpg>: NEW YEAR AGAIN, 2160x3840."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
ROOT = Path(__file__).resolve().parents[6]; FONT = str(ROOT / ".claude/skills/shadow-studio/fonts/PatrickHand.woff2")
AMBER, WHITE, INK, W, H = (255, 181, 71), (250, 247, 252), (3, 3, 3), 2160, 3840
F = lambda s: ImageFont.truetype(FONT, s)
def plate(p):
    im = Image.open(p).convert("RGB").resize((W, H), Image.LANCZOS)
    for f, k in ((ImageEnhance.Contrast, 1.18), (ImageEnhance.Color, 1.15), (ImageEnhance.Brightness, 1.06)): im = f(im).enhance(k)
    return im, ImageDraw.Draw(im)
def words(d, text, y, width, col):
    """One line of the film's own lettering, as wide as `width` of the frame, with an even weight and a black edge."""
    s = 1400
    while d.textlength(text, font=F(s)) > W * width: s -= 10
    x, layers = (W - d.textlength(text, font=F(s))) / 2, {}
    for ch in text:   # this font's D has a tail below the line: trim it so the letters sit level
        for c, w in ((INK, s // 14), (col, s // 90)):
            m = Image.new("L", (W, H)); ImageDraw.Draw(m).text((x, y), ch, font=F(s), fill=255, stroke_width=w, anchor="ls")
            if ch == "D": ImageDraw.Draw(m).rectangle((0, y + w + s // 200, W, H), fill=0)
            layers.setdefault(c, []).append(m)
        x += d.textlength(ch, font=F(s))
    for c in (INK, col):
        for m in layers[c]: d.bitmap((0, 0), m, fill=c)
im, d = plate(sys.argv[1]); words(d, "NEW YEAR", 860, .88, WHITE); words(d, "AGAIN", 1480, .74, AMBER); im.save(sys.argv[2], quality=94)
