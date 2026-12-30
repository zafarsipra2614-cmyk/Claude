#!/usr/bin/env python3
"""Plates for three thumbnail directions. Run this, then `studio.py frames <this folder> 1.5 4.5 7.5`, then make.py."""
import json
from pathlib import Path
BL = {"top": "#010101", "bottom": "#040303"}
def shot(n, cam, actors, props=()): return {"name": n, "scene": "stage", "dur": 3, "in": "cut", "place": "blank", "opts": BL, "look": {"vign": .15}, "camera": [[0, *cam, 0]], "actors": actors, "props": list(props), "notes": "Thumbnail plate."}
def kit(x, **k): return {"who": "hero", "x": x, "s": 1.15, "pose": "stand", **k}
def fw(x, y, r, t, c, w): return {"kind": "firework", "x": x, "y": y, "r": r, "n": 20, "w": w, "t": t, "color": c, "layer": "back"}
G, R, W = "255,190,90", "255,110,80", "255,232,195"
S = [shot("chat", (640, 252, 4.9), [kit(640, face="guilty", tilt=0, look=[.15, -1])], [{"kind": "glow", "x": 640, "y": 300, "r": 150, "color": "255,190,100", "a": .35, "layer": "back"}]),
     shot("vil", (640, 224, 2.35), [{"who": "villain", "x": 618, "y": 742, "s": 2.45, "pose": "stand", "mood": "grin", "layer": "back"}, kit(716, gesture="phone", face="scared", tilt=.06)], [{"kind": "glow", "x": 618, "y": 165, "r": 260, "color": "255,70,40", "a": .5, "layer": "back"}]),
     shot("run", (640, 300, 2.2), [kit([[0, 225], [3, 945]], pose="run", kicks="red", face="joy")], [fw(520, 215, 125, 6.8, G, 5), fw(735, 285, 95, 6.9, R, 4.5), fw(755, 130, 85, 6.95, W, 4), fw(510, 400, 60, 6.95, W, 3.5)])]
S[2]["props"] = [{**p, "t": .75 + i * .06} for i, p in enumerate(S[2]["props"])]
json.dump({"format": "vertical", "clean": True, "black": True, "title": "THE REBUILD", "tagline": "", "cast": {"villain": {"name": "Vil"}}, "shots": S, "lines": [], "thoughts": [], "sfx": [], "music": [{"at": "chat", "mood": "silence"}]}, open(Path(__file__).parent / "episode.json", "w"), indent=1)
