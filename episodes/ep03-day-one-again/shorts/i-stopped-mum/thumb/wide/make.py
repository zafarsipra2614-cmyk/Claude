#!/usr/bin/env python3
"""make.py <chat.jpg> <vil.jpg> <run.jpg> <out folder>: the three thumbnails laid out for 16:9, 1280x720 (drawn at twice that)."""
import sys
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFont
ROOT = Path(__file__).resolve().parents[6]; FONT = str(ROOT / ".claude/skills/shadow-studio/fonts/PatrickHand.woff2")
AMBER, WHITE, INK, DARK, W, H = (255, 181, 71), (250, 247, 252), (3, 3, 3), (30, 20, 8), 2560, 1440
F = lambda s: ImageFont.truetype(FONT, s)
def plate(p, neutral=0):
    im = Image.open(p).convert("RGB").crop((235, 132, 1685, 948)).resize((W, H), Image.LANCZOS)   # inside the letterbox
    for f, k in ((ImageEnhance.Contrast, 1.18), (ImageEnhance.Color, 1.15), (ImageEnhance.Brightness, 1.06)): im = f(im).enhance(k)
    if neutral:   # Vil's edge light is grey, not blue (left of Kit only)
        a = np.asarray(im).astype(int); m = (a.max(2) < 170) & (a[..., 2] > a[..., 0]) & ((np.arange(W)[None, :] < neutral) | (np.arange(H)[:, None] < 640)); a[m] = a[m].min(1, keepdims=True); im = Image.fromarray(a.astype("uint8"))
    return im, ImageDraw.Draw(im)
def words(d, text, x, y, s, col):
    layers = {INK: [], col: []}
    for ch in text:
        for c, w in ((INK, s // 14), (col, s // 90)):
            m = Image.new("L", (W, H)); ImageDraw.Draw(m).text((x, y), ch, font=F(s), fill=255, stroke_width=w, anchor="ls")
            if ch == "D": ImageDraw.Draw(m).rectangle((0, y + w + s // 200, W, H), fill=0)
            layers[c].append(m)
        x += d.textlength(ch, font=F(s))
    for c in (INK, col):
        for m in layers[c]: d.bitmap((0, 0), m, fill=c)
def bubble(d, box, col, tail):
    d.rounded_rectangle(box, 90, fill=col); x0, y0, x1, y1 = box
    d.polygon([(x0 + 50, y1 - 120), (x0 - 55, y1 + 15), (x0 + 180, y1 - 8)] if tail == "l" else [(x1 - 50, y1 - 120), (x1 + 55, y1 + 15), (x1 - 180, y1 - 8)], fill=col)
def save(im, name): im.resize((1280, 720), Image.LANCZOS).save(out / name, quality=95)
chat, vil, run, out = *sys.argv[1:4], Path(sys.argv[4])
im, d = plate(chat); T = dict(font=F(182), fill=WHITE, anchor="ls", stroke_width=2, stroke_fill=WHITE)
d.text((130, 215), "Mum", font=F(140), fill=(190, 184, 178), anchor="ls")
bubble(d, (110, 265, 1290, 775), (52, 49, 47), "l"); d.text((180, 480), "Still running,", **T); d.text((180, 690), "like you promised?", **{**T, "font": F(158)})
bubble(d, (610, 870, 1290, 1300), AMBER, "r"); d.text((950, 1212), "Yes", font=F(380), fill=DARK, anchor="ms", stroke_width=5, stroke_fill=DARK)
save(im, "option-1-the-lie-wide.jpg")
im, d = plate(vil, 1850); words(d, "DON'T", 100, 660, 440, AMBER); words(d, "TELL HER", 100, 1090, 330, WHITE); save(im, "option-2-vil-wide.jpg")
im, d = plate(run); words(d, "DAY ONE.", 100, 690, 390, WHITE); words(d, "AGAIN.", 100, 1110, 430, AMBER); save(im, "option-3-day-one-wide.jpg")
