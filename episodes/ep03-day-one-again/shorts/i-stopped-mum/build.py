#!/usr/bin/env python3
"""Writes episode.json for the Ep. 3 Short, "I stopped, Mum." Edit the shots here, then run it."""
import json
from pathlib import Path
S = []
DARK = {"top": "#010101", "bottom": "#050404", "floorColor": "#050404"}
def shot(name, dur, place, camera, actors=(), props=(), opts=None, inn="cut", notes="", **k):
    S.append({"name": name, "scene": "stage", "dur": dur, "in": inn, "place": place, "opts": opts or {}, "actors": list(actors), "props": list(props), "camera": camera, "look": {"vign": .35}, "notes": notes, **k})
def phoneshot(name, dur, notes, z=1.72, cy=384, push=1.04, **p):
    shot(name, dur, "blank", [[0, 640, cy, z, 0], [dur, 640, cy, z * push, 0]], props=[{"kind": "mobile", "x": 640, "y": 356, "s": .98, **p}], opts=DARK, notes=notes)
def kit(x, **k): return {"who": "hero", "x": x, "s": 1.15, "pose": "stand", "kicks": "socks", **k}
def vil(x, s, **k): return {"who": "villain", "x": x, "s": s, "pose": "stand", "layer": "back", **k}
HALL = {"day": 0, "lamp": .55, "table": False, "window": False}
ASK = {"from": "mum", "text": "Almost New Year!\nStill running,\nlike you promised?", "t": -9}
YES = {"from": "kit", "text": "Yes", "t": -5}
TRUE = "I stopped, Mum.\nLast January.\nI'm sorry."

phoneshot("ask", 2.9, "New Year's Eve. Mum asks. No voice.", msgs=[{**ASK, "t": -.2}])
shot("dusty", 3.0, "hallway", [[0, 742, 468, 1.6, 0], [3, 750, 470, 1.62, 0]], [kit(690, face="guilty", tilt=.3)], [{"kind": "pair", "x": 820, "y": 612, "s": 1.05, "dust": 1, "layer": "mid"}], HALL, notes="His running shoes, grey with dust.")
phoneshot("lastrun", 3.9, "The app says it first.", z=1.55, cy=290, app="run", title="Last run", big="January 11", small="354 days ago", t2=.4)
phoneshot("yes", 2.5, "He types Yes and sends it.", msgs=[ASK, {**YES, "t": 1.6}], draft={"text": "Yes", "t": .4, "d": .4, "send": 1.5}, thumb=True)
shot("lie", 3.7, "hallway", [[0, 650, 330, 1.35, 0], [3.7, 650, 326, 1.42, 0]], [vil(540, 1.5, mood=[[0, "watch"], [1.4, "sneer"]], alpha=[[0, 0], [.7, 1]]), kit(715, gesture="phone", face=[[0, "guilty"], [1.8, "sad"]])], [], HALL, notes="His face after the lie. Vil is behind him.")
phoneshot("hearts", 2.0, "Three hearts come back at once.", msgs=[ASK, {**YES, "hearts": .3}])
shot("happy", 6.7, "hallway", [[0, 640, 322, 1.2, 0], [6.7, 670, 330, 1.5, 0]], [vil(520, 1.7, mood=[[0, "calm"], [1, "smug"], [4, "watch"]]), kit(715, gesture=[[0, "phone"], [1, None]], face=[[0, "guilty"], [3.4, "sad"]], tilt=[[0, .1], [3.2, .1], [4, .26]])], [], HALL, notes="Vil is pleased. Kit isn't.")
phoneshot("truth", 5.0, "He types the truth. We read all of it.", msgs=[ASK, YES], draft={"text": TRUE, "t": .4, "d": 3.4}, thumb=True)
shot("ashamed", 5.0, "hallway", [[0, 650, 330, 1.4, 0], [5, 665, 326, 1.52, 0]], [vil(530, 1.5, mood=[[0, "tense"], [1, "hurt"]], gesture=[[0, None], [.5, "offer"]]), kit(715, gesture="phone", face=[[0, "scared"], [4, "determined"]])], [], HALL, notes="His thumb hangs over send.")
phoneshot("send", 2.2, "He sends it anyway. Silence.", msgs=[{"from": "kit", "text": TRUE, "t": .8}], draft={"text": TRUE, "t": -9, "d": 1, "send": .7}, thumb=True)
phoneshot("metoo", 8.9, "The dots come, and go, and come back.", push=1.07, msgs=[{"from": "kit", "text": TRUE, "t": -9}, {"from": "mum", "text": "Me too.", "t": 3.7}, {"from": "mum", "text": "I stopped in February.", "t": 5.5, "size": 30}, {"from": "mum", "text": "Day one?", "t": 7.3}], typing=[[.5, 1.6], [2.4, 3.7], [4.6, 5.5], [6.5, 7.3]])
shot("laugh", 3.4, "hallway", [[0, 670, 350, 1.45, 0], [3.4, 675, 346, 1.55, 0]], [vil(540, .5, mood="scared"), kit(715, feel=[[0, "relief"], [.8, "joy"]], gesture=[[0, "phone"], [1.6, None]])], [], {**HALL, "lamp": 1}, notes="He laughs. Vil is down to his waist.")
G, R, W = "255,190,90", "255,120,100", "255,236,205"
FW = [(-120, 230, 80, .2, G), (150, 130, 105, .8, W), (-60, 40, 120, 1.5, G), (250, 170, 75, 2.1, R), (-190, 90, 95, 2.7, W), (90, 180, 110, 3.3, G), (-60, 230, 75, 3.9, R)]
V = 240
shot("midnight", 4.9, "street", [[0, 0, 330, 1.05, 0], [4.9, 0, 318, 1.0, 0]], [kit([[-.3, 400], [4.9, 400 + V * 5.2]], s=1.1, pose="run", kicks="red", face=[[0, "determined"], [1.6, "joy"]])], [{"kind": "firework", "x": 472 + V * t + dx + 60, "y": y, "r": r, "n": 16, "w": 4, "t": t, "color": c, "layer": "back"} for dx, y, r, t, c in FW], {"rain": 0, "lamps": 1, "bare": 1, "lampX": 1050}, follow=0, followOffset=0, notes="Midnight. Shoes on, out of the door, the sky lit above him.")
S.append({"name": "title", "scene": "stage", "dur": 3.4, "in": "fade", "d": .4, "place": "blank", "opts": {"top": "#000000", "bottom": "#030303"}, "actors": [], "props": [], "camera": [[0, 640, 360, 1, 0]], "titlecard": {}, "notes": "End card."})

# Every line is Vil's take from the film (voice/, copied in film order).
L = [("dusty+0.5", "You broke one promise.", ""), ("lastrun+0.5", "Then you lost 354 days.", ""), ("lie+1.1", "But you never told her why.", "soft"), ("happy+0.5", "See? She's happy.", "soft"), ("ashamed+0.7", "Don't. She'll be ashamed of you.", "soft")]
K = [("happy+4.2", 1.9, "She's proud of someone I'm not."), ("midnight+1.4", 3.0, "Day one. Again.")]
M = [("ask", "cold"), ("hearts", "weight"), ("ashamed+4.2", "silence"), ("metoo+3.7", "turn"), ("laugh", "resolve"), ("midnight", "triumph"), ("title", "finale")]
X = [("ask+0.1", "ping"), ("yes+0.45", "click"), ("yes+0.6", "click"), ("yes+0.75", "click"), ("yes+1.5", "whoosh", .3), ("hearts+0.3", "ping"), *[(f"truth+{.5 + i * .27:.2f}", "click", .6) for i in range(13)], ("send+0.7", "whoosh", .4), ("metoo+3.7", "ping"), ("metoo+5.5", "ping"), ("metoo+7.3", "ping"), ("send+1.3", "heart", .45), ("metoo+0.4", "heart", .45), ("metoo+1.9", "heart", .5), ("midnight", "crowd", .4, 4.8), *[(f"midnight+{t}", "boom", v) for t, v in ((.2, .5), (1.5, .6), (2.7, .45), (3.9, .5))]]
ep = {"title": "Day One, Again", "tagline": "Miss a day. Come back the next.", "format": "vertical", "clean": True, "black": True, "cast": {"villain": {"name": "Vil"}}, "shots": S,
      "lines": [{"at": a, "text": t, **({"style": s} if s else {})} for a, t, s in L], "thoughts": [{"at": a, "d": d, "text": t} for a, d, t in K], "music": [{"at": a, "mood": m} for a, m in M], "sfx": [dict(zip(("at", "kind", "v", "d"), x)) for x in X]}
json.dump(ep, open(Path(__file__).parent / "episode.json", "w"), indent=1)
