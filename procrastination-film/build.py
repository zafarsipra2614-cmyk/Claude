# Inlines cues.json (+ the measured villain-line durations) into film.html.
import json
c = json.load(open("cues.json")); c["voDur"] = json.load(open("audio/vo.json"))
open("film.html", "w").write(open("film.src.html").read().replace("/*CUES*/null", json.dumps(c)))
