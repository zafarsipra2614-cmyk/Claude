#!/usr/bin/env python3
"""thumbnail.py - make a YouTube thumbnail for The Rebuild from the film's own frames.

    python3 scripts/thumbnail.py <episode folder> --text "JUST ONE MORE" --at overhead+3 --at mirror+6
    python3 scripts/thumbnail.py <ep> --text "JUST ONE MORE" --at overhead+3 --focus .55 --corner bl --accent 3

For every --at it renders that moment with shadow-studio (`studio.py frames`), cuts the letterbox and
the captions away, crops the 2.35:1 picture to 16:9 around --focus (0 = left edge, 1 = right edge),
grades it for phone size, and sets the text. Output, in <ep>/thumbnails/:

    thumb_<n>.jpg       1280x720, under 2 MB: the file to upload
    sheet.jpg           every option at full size and at phone-feed size (about 168 px wide)

Times are "shotname+seconds" like the episode file, or plain seconds. --corner is where the text sits:
bl, br, tl, tr, or ml, mr (left or right, centred top to bottom); bottom-left by default. --accent N paints the Nth word (1-based) in the channel's
amber. The text is the film's own end-card font (Patrick Hand), thickened so it holds at feed size,
white with a dark outline, to match the video style, broken over up to three lines to be as big as it can. --font hand uses the caption font (Gaegu) and
--font heavy a blocky Inter Display Black. --max-width sets how much of the
width the text may take (default .46), so keep the subject in the other part with --focus. --pool 150 shades a busy frame behind the text.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
STUDIO = HERE.parent.parent / "shadow-studio"
FONTS = {"heavy": HERE.parent / "fonts" / "InterDisplay-Black.otf",   # default: reads at phone size
         "hand": STUDIO / "fonts" / "Gaegu.woff2",                  # the film caption font
         "title": STUDIO / "fonts" / "PatrickHand.woff2"}           # the film end-card font
FONT = FONTS["title"]
W, H = 1280, 720
OW, OH = 1920, 1080
BAR = round((OH - OW / 2.35) / 2)          # must match engine/film.src.html
AMBER, WHITE, INK = (255, 181, 71), (246, 242, 250), (12, 10, 18)
MAX_BYTES = 2 * 1024 * 1024


def shot_times(ep):
    t, out = 0.0, {}
    for s in json.load(open(ep / "episode.json"))["shots"]:
        out[s["name"]] = (t, t + s["dur"])
        t += s["dur"]
    return out


def resolve(at, shots):
    m = re.fullmatch(r"([A-Za-z0-9_-]+)([+-][\d.]+)?", at)
    if m and m.group(1) in shots:
        t0, t1 = shots[m.group(1)]
        t = t0 + (float(m.group(2)) if m.group(2) else (t1 - t0) / 2)
        if not t0 <= t < t1:
            sys.exit(f"{at} falls outside shot {m.group(1)} ({t1 - t0:.1f} s long)")
        return round(t, 2)
    try:
        return float(at)
    except ValueError:
        sys.exit(f"unknown time {at!r}: use shotname+seconds or plain seconds")


def render_frames(ep, times):
    frames = ep / ".build" / "frames"
    for old in frames.glob("*.jpg") if frames.exists() else []:
        old.unlink()
    subprocess.run([sys.executable, str(STUDIO / "scripts" / "studio.py"), "frames", str(ep.resolve()),
                    *[str(t) for t in times]], check=True, cwd=STUDIO)
    got = sorted(frames.glob("f*.jpg"))
    if len(got) != len(times):
        sys.exit(f"expected {len(times)} frames, got {len(got)}")
    return got


def picture(frame, focus):
    im = Image.open(frame).convert("RGB").crop((0, BAR, OW, OH - BAR))   # no letterbox, no captions
    ph = im.height
    pw = round(ph * 16 / 9)
    x = round((im.width - pw) * min(max(focus, 0), 1))
    im = im.crop((x, 0, x + pw, ph)).resize((W, H), Image.LANCZOS)
    # phone-size grade: a little more contrast and colour, lifted darks so the figure separates
    im = ImageEnhance.Contrast(im).enhance(1.18)
    im = ImageEnhance.Color(im).enhance(1.15)
    im = ImageEnhance.Brightness(im).enhance(1.06)
    return im


def fit_lines(text, max_w, draw, max_h=H * 0.86):
    """The biggest setting that fits: every way of breaking the words over one to three lines is tried."""
    words = text.split()
    breaks = [[]]
    for i in range(1, len(words)):
        breaks += [b + [i] for b in breaks]
    layouts = [[words[a:b] for a, b in zip([0] + c, c + [len(words)])] for c in sorted(breaks, key=len)]
    for size in range(230, 60, -5):
        font = ImageFont.truetype(str(FONT), size)
        for lines in layouts:
            if max(draw.textlength(" ".join(l), font=font) for l in lines) <= max_w and size * 0.92 * len(lines) <= max_h:
                return font, lines
    return ImageFont.truetype(str(FONT), 60), [words]


def set_text(im, text, corner, accent, max_width=.46, pool_a=150):
    d = ImageDraw.Draw(im)
    font, lines = fit_lines(text.upper(), W * max_width, d)
    size = font.size
    heavy = FONT == FONTS["heavy"]
    lh = round(size * (1.0 if heavy else 0.92))
    bold = 0 if heavy else max(2, size // 38)
    stroke = max(5, size // (22 if heavy else 18))
    block_h = lh * len(lines)
    pad = 48
    # centre on the ink, not the line boxes: the font leaves empty space above its capitals
    top, bottom = font.getbbox("H")[1], lh * (len(lines) - 1) + font.getbbox("H")[3]
    y0 = pad if corner[0] == "t" else (H - top - bottom) // 2 if corner[0] == "m" else H - pad - block_h - round(size * 0.12)
    # soft dark pool behind the text so it holds on any frame
    pool = Image.new("L", (W, H), 0)
    pd = ImageDraw.Draw(pool)
    bw = max(d.textlength(" ".join(l), font=font) for l in lines)
    bx = pad if corner[1] == "l" else W - pad - bw
    pd.rounded_rectangle((bx - 40, y0 - 30, bx + bw + 40, y0 + block_h + 40), 40, fill=pool_a)
    pool = pool.filter(ImageFilter.GaussianBlur(40))
    im.paste(Image.new("RGB", (W, H), INK), (0, 0), pool)
    d = ImageDraw.Draw(im)
    n = 0
    for i, line in enumerate(lines):
        lw = d.textlength(" ".join(line), font=font)
        x = pad if corner[1] == "l" else W - pad - lw
        y = y0 + i * lh
        for w in line:
            n += 1
            col = AMBER if n == accent else WHITE
            if heavy:
                d.text((x, y), w, font=font, fill=col, stroke_width=stroke, stroke_fill=INK)
            else:   # the film's handwriting is thin: thicken it with a same-colour stroke inside the outline
                d.text((x, y), w, font=font, fill=col, stroke_width=stroke + bold, stroke_fill=INK)
                d.text((x, y), w, font=font, fill=col, stroke_width=bold, stroke_fill=col)
            x += d.textlength(w + " ", font=font)
    return im


def save(im, path):
    for q in (92, 88, 84, 80, 75):
        im.save(path, "JPEG", quality=q, optimize=False)
        if path.stat().st_size <= MAX_BYTES:
            return
    sys.exit(f"{path} is still over 2 MB")


def sheet(thumbs, out):
    small = (168, 94)          # roughly a phone home-feed thumbnail
    rows = []
    for t in thumbs:
        im = Image.open(t)
        row = Image.new("RGB", (W + 40 + small[0] * 2, H), (30, 30, 34))
        row.paste(im, (0, 0))
        row.paste(im.resize(small, Image.LANCZOS), (W + 20, 20))
        row.paste(im.resize((small[0] * 2, small[1] * 2), Image.LANCZOS), (W + 20, 40 + small[1]))
        rows.append(row)
    s = Image.new("RGB", (rows[0].width, sum(r.height + 10 for r in rows)), (18, 18, 20))
    y = 0
    for r in rows:
        s.paste(r, (0, y))
        y += r.height + 10
    s.save(out, "JPEG", quality=85)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("ep")
    ap.add_argument("--text", required=True, help="three words at most")
    ap.add_argument("--at", action="append", required=True, help="shotname+seconds or seconds; repeat for options")
    ap.add_argument("--focus", type=float, action="append", help="horizontal crop centre 0-1, one per --at or one for all")
    ap.add_argument("--corner", default="bl", choices=["bl", "br", "tl", "tr", "ml", "mr"])
    ap.add_argument("--accent", type=int, default=0, help="1-based word to paint amber")
    ap.add_argument("--font", default="title", choices=sorted(FONTS))
    ap.add_argument("--max-width", type=float, default=.46)
    ap.add_argument("--pool", type=int, default=0, help="0-255: dark shade behind the text, only for a busy film frame")
    a = ap.parse_args()
    global FONT
    FONT = FONTS[a.font]
    if len(a.text.split()) > 3:
        sys.exit("thumbnail text is more than three words; at feed size a fourth word is a smear")
    ep = Path(a.ep)
    times = [resolve(x, shot_times(ep)) for x in a.at]
    focus = a.focus or [0.5]
    frames = render_frames(ep, times)
    out = ep / "thumbnails"
    out.mkdir(exist_ok=True)
    made = []
    for i, f in enumerate(frames):
        im = set_text(picture(f, focus[i] if i < len(focus) else focus[-1]), a.text, a.corner, a.accent, a.max_width, a.pool)
        p = out / f"thumb_{i + 1}.jpg"
        save(im, p)
        made.append(p)
        print(f"{p}  ({a.at[i]} = {times[i]} s, {p.stat().st_size // 1024} KB)")
    sheet(made, out / "sheet.jpg")
    print(f"{out / 'sheet.jpg'}  (full size and phone size, side by side)")


if __name__ == "__main__":
    main()
