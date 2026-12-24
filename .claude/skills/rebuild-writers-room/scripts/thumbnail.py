#!/usr/bin/env python3
"""thumbnail.py - make a YouTube thumbnail for The Rebuild from the film's own frames.

    python3 scripts/thumbnail.py <episode folder> --text "Just One More" --at overhead+3 --at mirror+6
    python3 scripts/thumbnail.py <ep> --text "Just One More" --at overhead+3 --focus .55 --pool 150

For every --at it renders that moment with shadow-studio (`studio.py frames`), cuts the letterbox and
the captions away, crops the 2.35:1 picture to 16:9 around --focus (0 = left edge, 1 = right edge),
grades it for phone size, and sets the text. Output, in <ep>/thumbnails/:

    thumb_<n>.jpg       1280x720, under 2 MB: the file to upload
    sheet.jpg           every option at full size and at phone-feed size (about 168 px wide)

Times are "shotname+seconds" like the episode file, or plain seconds. --corner is where the text sits:
ml, mr (left or right, centred top to bottom; ml by default), bl, br, tl or tr. The text is set like the
film's end card (Patrick Hand, as typed: use Title Case): the last word is big and amber, so end on the word
that matters, with the amber line under it. --font hand uses the caption font (Gaegu) and --font heavy a
blocky Inter Display Black. --max-width sets how much of the width the text may take (default .38), so keep
the subject in the other part with --focus. --pool 150 shades a busy film frame behind the text.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
STUDIO = HERE.parent.parent / "shadow-studio"
FONTS = {"heavy": HERE.parent / "fonts" / "InterDisplay-Black.otf",   # blocky, only if asked for
         "hand": STUDIO / "fonts" / "Gaegu.woff2",                  # the film caption font
         "title": STUDIO / "fonts" / "PatrickHand.woff2"}           # default: the film end-card font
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


def ink(text, font):
    """Left edge, top, right edge and bottom of the drawn letters, without the font's empty space."""
    return font.getbbox(text)


def fit_line(text, max_w, max_size, max_h):
    for size in range(max_size, 60, -2):
        font = ImageFont.truetype(str(FONT), size)
        x0, y0, x1, y1 = ink(text, font)
        if x1 - x0 <= max_w and y1 - y0 <= max_h:
            return font
    return ImageFont.truetype(str(FONT), 60)


def set_text(im, text, corner, max_width=.38, pool_a=0):
    """The film's end-card title, built for a thumbnail: the words before the last on one line, the last word
    big and amber, and the amber line with its dot underneath. No outline; a soft shadow lifts it off the picture."""
    words = text.split()
    lines = [" ".join(words[:-1]), words[-1]] if len(words) > 1 else words
    max_w, pad, gap = W * max_width, 54, 28
    rows = []
    for i, t in enumerate(lines):
        last = i == len(lines) - 1
        font = fit_line(t, max_w - 8, 300 if last else 156, 300 if last else 160)
        rows.append((t, font, AMBER if last else WHITE, max(3, font.size // 52), ink(t, font)))
    block_w = max(b[2] - b[0] for *_, b in rows)
    block_h = sum(b[3] - b[1] for *_, b in rows) + gap * (len(rows) - 1) + 50
    x0 = pad if corner[1] == "l" else W - pad - block_w
    y = pad if corner[0] == "t" else (H - block_h) // 2 if corner[0] == "m" else H - pad - block_h
    if pool_a:   # shade a busy film frame behind the text
        pool = Image.new("L", (W, H), 0)
        ImageDraw.Draw(pool).rounded_rectangle((x0 - 40, y - 30, x0 + block_w + 40, y + block_h + 30), 40, fill=pool_a)
        im.paste(INK, (0, 0, W, H), pool.filter(ImageFilter.GaussianBlur(40)))
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for t, font, col, weight, b in rows:   # the handwriting is thin: a same-colour stroke gives it weight at feed size
        d.text((x0 - b[0], y - b[1]), t, font=font, fill=col, stroke_width=weight, stroke_fill=col)
        y += b[3] - b[1] + gap
    y += 12
    d.line((x0 + 12, y, x0 + block_w, y), fill=AMBER, width=9)
    d.ellipse((x0 - 1, y - 14, x0 + 27, y + 14), fill=AMBER)
    alpha = layer.getchannel("A")
    for blur, drop in ((22, 6), (5, 5)):
        shade = Image.new("L", (W, H), 0)
        shade.paste(alpha, (0, drop))
        im.paste(INK, (0, 0, W, H), shade.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * 2 // 3))
    im.paste(layer, (0, 0), layer)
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
    ap.add_argument("--corner", default="ml", choices=["bl", "br", "tl", "tr", "ml", "mr"])
    ap.add_argument("--font", default="title", choices=sorted(FONTS))
    ap.add_argument("--max-width", type=float, default=.38)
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
        im = set_text(picture(f, focus[i] if i < len(focus) else focus[-1]), a.text, a.corner, a.max_width, a.pool)
        p = out / f"thumb_{i + 1}.jpg"
        save(im, p)
        made.append(p)
        print(f"{p}  ({a.at[i]} = {times[i]} s, {p.stat().st_size // 1024} KB)")
    sheet(made, out / "sheet.jpg")
    print(f"{out / 'sheet.jpg'}  (full size and phone size, side by side)")


if __name__ == "__main__":
    main()
