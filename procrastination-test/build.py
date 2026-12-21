# Inlines timeline.json into the scene so it opens from file:// with no fetches.
import json
open("scene.html", "w").write(open("scene.src.html").read().replace("/*TIMELINE*/null", json.dumps(json.load(open("timeline.json")))))
