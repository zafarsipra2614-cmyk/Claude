#!/usr/bin/env python3
"""Paint skin onto a rendered character: flood-fill the picked white regions (face, neck, arms, hands) with a skin tone.

Usage: skin.py <in.png> <out.png> <#tone> x,y [x,y ...] [poly:x,y;x,y;...]   (seed points and polygons in pixels)

Only light, unsaturated pixels are filled (never clothes or lines). Anti-aliased edges are blended
between the line colour and the tone, so lines stay crisp.
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, dst, tone = sys.argv[1:4]
args = sys.argv[4:]
polys = [[tuple(int(float(v)) for v in pt.split(",")) for pt in a[5:].split(";")] for a in args if a.startswith("poly:")]
seeds = [tuple(int(float(v)) for v in a.split(",")) for a in args if not a.startswith("poly:")]
im = np.asarray(Image.open(src).convert("RGBA")).astype(float)
rgb, alpha = im[..., :3], im[..., 3]
L = rgb.mean(2) / 255
sat = (rgb.max(2) - rgb.min(2)) / 255
light = (alpha > 128) & (L > .8) & (sat < .12)
lab, _ = ndimage.label(light)
H, W = L.shape
skin = np.zeros((H, W), bool)
for x, y in seeds:
    found = None
    for r in range(0, 24):                      # nearest light pixel to the seed
        y0, y1, x0, x1 = max(0, y - r), min(H, y + r + 1), max(0, x - r), min(W, x + r + 1)
        win = lab[y0:y1, x0:x1]
        if (win > 0).any():
            ys, xs = np.nonzero(win > 0); found = win[ys[0], xs[0]]; break
    if found:
        skin |= lab == found
    else:
        print(f"warning: no skin region near seed {x},{y}", file=sys.stderr)
if polys:                                       # hand-mapped skin areas that share a region with clothing
    from PIL import ImageDraw
    pm = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(pm)
    for poly in polys:
        dr.polygon(poly, fill=255)
    skin |= (np.asarray(pm) > 0) & light
edge = ndimage.binary_dilation(skin, iterations=2) & (alpha > 0) & (sat < .25)
t = np.clip((L - .12) / (.88 - .12), 0, 1)[..., None]        # 0 on the line, 1 on the white fill
ink = np.array([31, 35, 40], float)
tone_rgb = np.array([int(tone[i:i + 2], 16) for i in (1, 3, 5)], float)
out = rgb.copy()
out[edge] = (ink + (tone_rgb - ink) * t)[edge]
res = np.dstack([out, alpha]).clip(0, 255).astype(np.uint8)
Image.fromarray(res, "RGBA").save(dst)
print(f"{dst}: skin painted ({int(skin.sum())} px)")
