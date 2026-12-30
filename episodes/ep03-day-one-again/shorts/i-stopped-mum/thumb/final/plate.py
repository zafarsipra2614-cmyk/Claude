#!/usr/bin/env python3
"""Plate for the Short's thumbnail, NEW YEAR AGAIN (2160x3840). Run this, `studio.py frames <this folder> 1.5`, then make.py <frame> <out.jpg>."""
import json
from pathlib import Path
def fw(x, y, r, t, c, w): return {"kind": "firework", "x": x, "y": y, "r": r, "n": 20, "w": w, "t": t, "color": c, "layer": "back"}
G, W = "255,190,90", "255,232,195"
S = [{"name": "sad", "scene": "stage", "dur": 3, "in": "cut", "place": "blank", "opts": {"top": "#010101", "bottom": "#040303"}, "look": {"vign": .1}, "camera": [[0, 640, 287, 3.0, 0]], "notes": "Sad Kit, everyone else's fireworks behind him.",
      "actors": [{"who": "hero", "x": 640, "s": 1.15, "pose": "stand", "face": "sad", "tilt": .14}],
      "props": [fw(740, 296, 70, .8, G, 4), fw(545, 300, 54, .85, G, 3.4), fw(738, 420, 40, .9, W, 2.8), fw(542, 425, 34, .9, W, 2.6)]}]
json.dump({"format": "vertical", "clean": True, "black": True, "title": "THE REBUILD", "tagline": "", "cast": {"villain": {"name": "Vil"}}, "shots": S, "lines": [], "thoughts": [], "sfx": [], "music": [{"at": "sad", "mood": "silence"}]}, open(Path(__file__).parent / "episode.json", "w"), indent=1)
