# story.json + template/arc.json -> .build/cues.json (the timeline the engine, voice and score all read).
# Refuses lines that are too long for their slot, so a story can never overrun a shot.
import json, sys, os
from pathlib import Path
SKILL = Path(__file__).resolve().parent.parent
def build(project, voice_durations=None):
    story = json.load(open(Path(project) / "story.json")); arc = json.load(open(SKILL / "template/arc.json"))
    errs = []
    lures = story.get("lures", ["bed", "feed", "doubt", "mirror"])
    if sorted(lures) != sorted(arc["lures"]): errs.append(f"lures must be an order of {sorted(arc['lures'])}, got {lures}")
    shots, lure_info, beats = [], [], dict(arc["beats"])
    for sh in arc["shots"]:
        if sh["id"].startswith("$lure"):
            n = int(sh["id"][5:]); kind = lures[n] if n < len(lures) else "bed"; L = arc["lures"][kind]
            shots.append({"id": L["shot"], "t0": sh["t0"], "t1": sh["t1"], "in": ["fade", "glitch", "cut", "fade"][n], "d": [.8, .5, 0, .9][n]})
            lure_info.append({"type": kind, "t0": sh["t0"]})
            for b, off in L["beats"].items(): beats[b] = round(sh["t0"] + off, 2)
        else: shots.append(dict(sh))
    VL, HT = story.get("villain_lines", {}), story.get("hero_thoughts", {})
    vo = []
    for s in arc["villain_slots"]:
        if s["slot"] in VL and VL[s["slot"]].strip(): vo.append({"id": s["slot"], "t": s["t"], "text": VL[s["slot"]], "style": s["style"], "max": s["max"]})
    for li in lure_info:
        L = arc["lures"][li["type"]]; key = "lure_" + li["type"]
        if VL.get(key, "").strip(): vo.append({"id": key, "t": round(li["t0"] + L["vo"], 2), "text": VL[key], "style": L["style"], "max": L["max"]})
    vo.sort(key=lambda v: v["t"])
    kit = []
    for s in arc["hero_slots"]:
        txt = HT.get(s["slot"], "").strip()
        if not txt: continue
        if len(txt) > arc["hero_max_chars"]: errs.append(f"hero thought '{s['slot']}' is {len(txt)} characters; keep it under {arc['hero_max_chars']}")
        kit.append({"t": s["t"], "d": s["d"], "text": txt})
    if voice_durations:
        for v in vo:
            d = voice_durations.get(v["id"])
            if d and d > v["max"]: errs.append(f"villain line '{v['id']}' runs {d:.1f}s but its slot allows {v['max']:.1f}s: shorten \"{v['text']}\"")
    cues = {"total": arc["total"], "shots": shots, "chapters": [], "vo": vo, "kit": kit, "beats": beats, "lures": lure_info}
    out = Path(project) / ".build"; out.mkdir(exist_ok=True)
    json.dump(cues, open(out / "cues.json", "w"), indent=1)
    return cues, errs
if __name__ == "__main__":
    vd = None; p = Path(sys.argv[1]) / ".build/audio/vo.json"
    if p.exists(): vd = json.load(open(p))
    cues, errs = build(sys.argv[1], vd)
    print(f"{len(cues['shots'])} shots, {len(cues['vo'])} villain lines, {len(cues['kit'])} hero thoughts, lures {[l['type'] for l in cues['lures']]}")
    for e in errs: print("ERROR:", e)
    sys.exit(1 if errs else 0)
