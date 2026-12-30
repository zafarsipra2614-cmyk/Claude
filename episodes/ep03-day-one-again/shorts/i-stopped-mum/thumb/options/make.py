#!/usr/bin/env python3
"""make.py <chat.jpg> <vil.jpg> <run.jpg> <out folder>: the three thumbnail directions, 2160x3840."""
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
def bubble(d, box, col, tail):
    d.rounded_rectangle(box, 120, fill=col); x0, y0, x1, y1 = box
    d.polygon([(x0 + 60, y1 - 150), (x0 - 70, y1 + 20), (x0 + 220, y1 - 10)] if tail == "l" else [(x1 - 60, y1 - 150), (x1 + 70, y1 + 20), (x1 - 220, y1 - 10)], fill=col)
chat, vil, run, out = *sys.argv[1:4], Path(sys.argv[4])
im, d = plate(chat)
d.text((190, 440), "Mum", font=F(190), fill=(190, 184, 178), anchor="ls")
bubble(d, (170, 510, 1930, 1180), (52, 49, 47), "l")
d.text((270, 800), "Still running, like", font=F(228), fill=WHITE, anchor="ls", stroke_width=2, stroke_fill=WHITE); d.text((270, 1070), "you promised?", font=F(228), fill=WHITE, anchor="ls", stroke_width=2, stroke_fill=WHITE)
bubble(d, (1080, 1290, 1990, 1850), AMBER, "r"); d.text((1535, 1725), "Yes", font=F(470), fill=(30, 20, 8), anchor="ms", stroke_width=6, stroke_fill=(30, 20, 8))
im.save(out / "option-1-the-lie.jpg", quality=93)
im, d = plate(vil); a = np.asarray(im).astype(int); dark = (a.max(2) < 170) & (a[..., 2] > a[..., 0]) & ((np.arange(W)[None, :] < 1050) | (np.arange(H)[:, None] < 2200)); a[dark] = a[dark].min(1, keepdims=True)   # Vil's edge light is grey, not blue
im = Image.fromarray(a.astype("uint8")); d = ImageDraw.Draw(im); words(d, "DON'T", 590, .56, AMBER); words(d, "TELL HER", 3560, .86, WHITE); im.save(out / "option-2-vil.jpg", quality=93)
im, d = plate(run); words(d, "DAY ONE.", 720, .88, WHITE); words(d, "AGAIN.", 1290, .7, AMBER); im.save(out / "option-3-day-one.jpg", quality=93)
