# Scenes + inner-voice lines on the clock -> timeline.json
import json
words = json.load(open("audio/words.json")); items = json.load(open("script.json"))
SCENES = [("night", 0, 5.0), ("tomorrow", 5.0, 9.3), ("timelapse", 9.3, 16.4), ("dawn", 16.4, 21.4), ("card", 21.4, 26.8), ("rise", 26.8, 31.8)]
TITLE = [31.8, 36.2]
sc = {n: (a, b) for n, a, b in SCENES}; out = []
for it in items:
    w = words[it["id"]]; v0 = it["v0"]
    o = dict(it, v1=round(v0 + w[-1]["t1"], 3), words=[{"w": x["w"], "t0": round(v0 + x["t0"], 3), "t1": round(v0 + x["t1"], 3)} for x in w])
    a, b = sc[it["scene"]]; assert a <= v0 and o["v1"] < b, (it["id"], o["v1"], b)
    out.append(o); print(f'{it["id"]:3} {it["scene"]:9} {v0:5} -> {o["v1"]:6}  {it["say"]}')
for p, q in zip(out, out[1:]): assert p["v1"] + .15 < q["v0"], ("overlap", p["id"], q["id"])
json.dump({"total": TITLE[1], "title": TITLE, "scenes": [{"scene": n, "s0": a, "s1": b} for n, a, b in SCENES], "items": out}, open("timeline.json", "w"), indent=1)
