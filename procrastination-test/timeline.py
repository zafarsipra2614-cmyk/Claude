# Places each narration line and scene on the clock -> timeline.json
import json
words = json.load(open("audio/words.json")); script = json.load(open("script.json"))
V0 = [1.6, 5.4, 9.9, 16.6, 21.2, 26.4]          # when each line starts speaking
SC = [(0, 5.2), (5.2, 9.3), (9.3, 16.2), (16.2, 20.6), (20.6, 26.0), (26.0, 31.0)]
TOTAL = 35.5                                     # title card runs 31.0 -> 35.5
lines = []
for i, (w, s) in enumerate(zip(words, script)):
    lines.append({"i": i, "scene": s["scene"], "say": s["say"], "v0": V0[i], "v1": V0[i] + w[-1]["t1"],
                  "s0": SC[i][0], "s1": SC[i][1],
                  "words": [{"w": x["w"], "t0": round(V0[i] + x["t0"], 3), "t1": round(V0[i] + x["t1"], 3)} for x in w]})
    assert lines[-1]["v1"] < SC[i][1], (i, lines[-1]["v1"])
json.dump({"total": TOTAL, "title": [31.0, TOTAL], "lines": lines}, open("timeline.json", "w"), indent=1)
for l in lines: print(l["scene"], l["s0"], l["s1"], "speech", l["v0"], round(l["v1"], 2))
