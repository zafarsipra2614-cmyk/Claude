#!/usr/bin/env python3
"""Wide (16:9) plates for the Short's three thumbnails. Run this, `studio.py frames <this folder> 1.5 4.5 7.5`, then make.py."""
import json
from pathlib import Path
BL = {"top": "#010101", "bottom": "#040303"}
def shot(n, cam, actors, props=()): return {"name": n, "scene": "stage", "dur": 3, "in": "cut", "place": "blank", "opts": BL, "look": {"vign": .1}, "camera": [[0, *cam, 0]], "actors": actors, "props": list(props), "notes": "Thumbnail plate."}
def kit(x, **k): return {"who": "hero", "x": x, "s": 1.15, "pose": "stand", **k}
def fw(x, y, r, t, c, w): return {"kind": "firework", "x": x, "y": y, "r": r, "n": 20, "w": w, "t": t, "color": c, "layer": "back"}
def glow(x, y, r, c, a): return {"kind": "glow", "x": x, "y": y, "r": r, "color": c, "a": a, "layer": "back"}
G, R, W = "255,190,90", "255,110,80", "255,232,195"
S = [shot("chat", (577, 323, 3.7), [kit(640, face="guilty", tilt=0, look=[-1, .1])], [glow(620, 320, 150, "255,190,100", .35)]),
     shot("vil", (455, 279, 1.8), [{"who": "villain", "x": 522, "y": 631, "s": 1.67, "pose": "stand", "mood": "grin", "layer": "back"}, kit(640, gesture="phone", face="scared", tilt=.06)], [glow(522, 237, 190, "255,70,40", .5)]),
     shot("run", (475, 395, 1.35), [kit([[0, 270], [3, 990]], pose="run", kicks="red", face="joy")], [fw(530, 300, 105, .85, G, 5), fw(765, 330, 85, .85, R, 4.5), fw(655, 225, 50, .9, W, 3.5), fw(785, 505, 48, .9, W, 3.5)])]
json.dump({"clean": True, "black": True, "title": "THE REBUILD", "tagline": "", "cast": {"villain": {"name": "Vil"}}, "shots": S, "lines": [], "thoughts": [], "sfx": [], "music": [{"at": "chat", "mood": "silence"}]}, open(Path(__file__).parent / "episode.json", "w"), indent=1)
