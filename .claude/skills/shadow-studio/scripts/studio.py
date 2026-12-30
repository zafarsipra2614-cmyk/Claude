#!/usr/bin/env python3
"""Shadow Studio: episode.json -> finished cinematic episode.

  studio.py new      <ep>            start an episode folder from the starter template
  studio.py check    <ep>            validate the episode against the library (fast, no rendering)
  studio.py voice    <ep>            villain voice lines -> .build/audio (current channel voice)
  studio.py build    <ep>            timeline + single-file player .build/film.html
  studio.py score    <ep>            music, sound design and voice mix -> .build/audio/mix.wav
  studio.py stills   <ep> [shots]    contact sheet: 3 frames per shot -> .build/sheets/*.jpg
  studio.py frames   <ep> t1 t2 ...  single frames at given seconds -> .build/frames/
  studio.py preview  <ep>            half-size 15 fps draft with sound -> <ep>/preview.mp4
  studio.py render   <ep>            final 1920x1080 30 fps with sound -> <ep>/<title>.mp4
  studio.py all      <ep>            check, voice, build, score, stills, render
  studio.py library                  print the library (scenes, places, poses, gestures, faces, moods, props)
  studio.py catalog                  draw the visual library sheets -> references/catalog/
"""
import json, math, os, re, subprocess, sys, shutil
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
ENGINE = SKILL / "engine"
ENGINE_FILES = ["lib.js", "env.js", "shots.js", "fight.js", "places.js", "stage.js", "home.js"]
FONT = next((f"fontfile={p}:" for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'] if os.path.exists(p)), '')
HERO_MAX = 46          # characters per caption line
# natural lengths of the signature scenes (their internal beats are timed to these)
NATURAL = {"cold": 9, "city": 12, "overhead": 12, "eyes": 6, "snooze": 6, "calendar": 7, "desk": 8, "mirror": 12, "class": 16,
           "street": 16, "floor": 15.2, "notebook": 16.8, "phoneoff": 10, "shoes": 6, "window": 8, "run": 4.5, "study": 4.5,
           "pushups": 4.5, "checklist": 4.5, "voidopen": 6, "lurebed": 10, "lurefeed": 10, "luredoubt": 10, "luremirror": 8,
           "rage": 12, "gather": 10, "blow": 3.2, "shatter": 4, "aftermath": 10, "finish": 11, "hill": 9, "title": 4}
TRANSITIONS = {"cut", "dissolve", "fade", "flash", "whip", "zoom", "glitch"}
MOODS = {"cold", "loop", "tension", "weight", "bottom", "turn", "build", "groove", "dread", "fight", "gather", "resolve",
         "triumph", "finale", "scene", "silence"}
SOUNDS = {"boom", "crash", "braam", "riser", "whoosh", "thud", "heart", "glitch", "shatter", "thunder", "impact", "sting",
          "click", "flick", "tape", "alarm", "bell", "crowd", "birds", "wind", "rain", "steps", "laugh", "ping", "tear", "tick", "ring", "pen", "page"}

def die(msg): print("ERROR:", msg); sys.exit(1)
def load(p): return json.load(open(p))
def library():
    return json.loads(subprocess.run(["node", str(SKILL / "scripts/inspect.js")], capture_output=True, text=True, check=True).stdout)

# ---------------- episode -> timeline ----------------
def merged_story(ep):
    d = load(SKILL / "defaults.json"); story = {}
    story.update(d["props"]); story.update(ep.get("props", {}))
    story["hero"] = {**d["hero"], **ep.get("cast", {}).get("hero", {})}
    story["villain"] = {**d["villain"], **ep.get("cast", {}).get("villain", {})}
    story["voice"] = {**d["voice"], **ep.get("voice", {})}
    story["title"] = ep.get("title", "Untitled"); story["tagline"] = ep.get("tagline", ""); story["brand"] = ep.get("brand", d.get("brand", "")); story["format"] = ep.get("format", "wide"); story["clean"] = bool(ep.get("clean")); story["black"] = bool(ep.get("black"))
    return story

def timeline(ep, lib=None, voice_durations=None):
    errs, warns = [], []
    shots, names, t = [], {}, 0.0
    if ep.get("format", "wide") not in ("wide", "vertical"): errs.append("format must be wide (1920x1080) or vertical (1080x1920, for Shorts)")
    for i, s in enumerate(ep.get("shots", [])):
        name = s.get("name") or f"s{i + 1}"
        if name in names: errs.append(f"shot name '{name}' is used twice")
        scene = s.get("scene", "stage"); dur = float(s.get("dur", 0))
        if dur <= 0: errs.append(f"shot '{name}' needs a dur (seconds)")
        if lib and scene not in lib["scenes"]: errs.append(f"shot '{name}': unknown scene '{scene}'")
        if s.get("in", "cut") not in TRANSITIONS: errs.append(f"shot '{name}': transition '{s.get('in')}' is not one of {sorted(TRANSITIONS)}")
        if scene in NATURAL and abs(dur - NATURAL[scene]) > NATURAL[scene] * .25 and not s.get("off"):
            warns.append(f"shot '{name}': signature scene '{scene}' is timed for {NATURAL[scene]}s; at {dur}s its beats will be cut or held")
        if scene == "stage" and lib: errs += check_stage(name, s, lib); warns += walk_notes(name, s)
        sh = {k: v for k, v in s.items() if k not in ("name", "dur", "notes")}
        sh.update({"name": name, "scene": scene, "t0": round(t, 3), "t1": round(t + dur, 3), "in": s.get("in", "cut"), "d": s.get("d", {"cut": 0, "dissolve": .8, "fade": .8, "flash": .5, "whip": .4, "zoom": .9, "glitch": .6}.get(s.get("in", "cut"), 0))})
        names[name] = sh; shots.append(sh); t += dur
    total = round(t, 3)
    def at(v, what):
        if isinstance(v, (int, float)): return float(v)
        m = re.fullmatch(r"\s*([\w-]+)\s*(?:([+-])\s*([\d.]+))?\s*", str(v))
        if not m or m.group(1) not in names: errs.append(f"{what}: can't place '{v}' (use \"shotname+seconds\")"); return 0.0
        x = names[m.group(1)]["t0"] + (float(m.group(3)) * (1 if m.group(2) == "+" else -1) if m.group(3) else 0); return round(x, 3)
    vo = []
    for i, l in enumerate(ep.get("lines", [])):
        if not l.get("text", "").strip(): continue
        vo.append({"id": f"l{i + 1:02d}", "t": at(l["at"], f"line {i + 1}"), "text": l["text"].strip(), "style": l.get("style", "")})
        if l.get("style", "") not in ("", "soft", "roar", "dying"): errs.append(f"line {i + 1}: style must be soft, roar or dying")
    vo.sort(key=lambda v: v["t"])
    kit = []
    for i, c in enumerate(ep.get("thoughts", [])):
        txt = c.get("text", "").strip()
        if len(txt) > HERO_MAX: errs.append(f"thought {i + 1} is {len(txt)} characters; keep captions under {HERO_MAX}: \"{txt}\"")
        kit.append({"t": at(c["at"], f"thought {i + 1}"), "d": float(c.get("d", max(2.0, len(txt) * .085))), "text": txt})
    kit.sort(key=lambda c: c["t"])
    for a, b in zip(kit, kit[1:]):
        if a["t"] + a["d"] + .3 > b["t"]: errs.append(f"captions overlap: \"{a['text']}\" and \"{b['text']}\"")
    if voice_durations:
        for v in vo: v["dur"] = voice_durations.get(v["id"], 0)
        for a, b in zip(vo, vo[1:]):
            if a["t"] + a["dur"] + .2 > b["t"]: errs.append(f"villain lines overlap: \"{a['text']}\" runs {a['dur']:.1f}s but the next line starts {b['t'] - a['t']:.1f}s later")
        for v in vo:
            if v["t"] + v["dur"] > total: errs.append(f"villain line \"{v['text']}\" runs past the end of the episode")
        for c in kit:
            for v in vo:
                if c["t"] < v["t"] + v["dur"] + .4 and v["t"] < c["t"] + c["d"]: errs.append(f"caption \"{c['text']}\" collides with villain line \"{v['text']}\" (one subtitle at a time)")
    music = []
    cues = sorted(ep.get("music", []), key=lambda m: at(m["at"], "music"))
    for i, m in enumerate(cues):
        if m.get("mood") not in MOODS: errs.append(f"music cue {i + 1}: mood '{m.get('mood')}' is not one of {sorted(MOODS)}")
        t0 = at(m["at"], "music"); t1 = at(cues[i + 1]["at"], "music") if i + 1 < len(cues) else total
        music.append({**{k: v for k, v in m.items() if k != "at"}, "t0": t0, "t1": t1})
    sfx = []
    for i, x in enumerate(ep.get("sfx", [])):
        if x.get("kind") not in SOUNDS: errs.append(f"sfx {i + 1}: kind '{x.get('kind')}' is not one of {sorted(SOUNDS)}")
        sfx.append({**{k: v for k, v in x.items() if k != "at"}, "t": at(x["at"], f"sfx {i + 1}")})
    for c in kit + vo:
        if c["t"] > total: errs.append(f"a line or caption at {c['t']}s is after the end ({total}s)")
    return {"total": total, "shots": shots, "chapters": [], "vo": vo, "kit": kit, "music": music, "sfx": sfx}, errs, warns

def check_stage(name, s, lib):
    e = []
    if s.get("place", "blank") not in lib["places"]: e.append(f"shot '{name}': unknown place '{s.get('place')}' (places: {', '.join(lib['places'])})")
    def names(v): return [k[1] for k in v] if isinstance(v, list) else ([v] if v is not None else [])
    for j, a in enumerate(s.get("actors", [])):
        if a.get("who", "hero") not in ("hero", "villain", "folk", "dark", "mum"): e.append(f"shot '{name}' actor {j + 1}: who must be hero, villain, folk, dark or mum")
        for p in names(a.get("pose")):
            if p not in lib["poses"]: e.append(f"shot '{name}' actor {j + 1}: unknown pose '{p}'")
        for p in names(a.get("gesture")):
            if p is not None and p not in lib["gestures"]: e.append(f"shot '{name}' actor {j + 1}: unknown gesture '{p}'")
        for p in names(a.get("outfit")):
            if p not in lib["outfits"]: e.append(f"shot '{name}' actor {j + 1}: unknown outfit '{p}' (outfits: {', '.join(lib['outfits'])})")
        for p in names(a.get("feel")):
            if p not in lib["feels"]: e.append(f"shot '{name}' actor {j + 1}: unknown feel '{p}' (feels: {', '.join(lib['feels'])})")
        for p in names(a.get("face")):
            if p not in lib["faces"]: e.append(f"shot '{name}' actor {j + 1}: unknown face '{p}'")
        for p in names(a.get("mood")):
            if p not in lib["moods"]: e.append(f"shot '{name}' actor {j + 1}: unknown villain mood '{p}'")
    for p in s.get("props", []):
        if p.get("kind") not in lib["props"]: e.append(f"shot '{name}': unknown prop '{p.get('kind')}'")
    for k in s.get("camera", []):
        shot = k.get("shot") if isinstance(k, dict) else (k[1] if isinstance(k, list) and len(k) > 1 and isinstance(k[1], str) else None)
        if shot and shot not in lib["frames"] + ["two"]: e.append(f"shot '{name}': camera framing '{shot}' is not one of {lib['frames'] + ['two']}")
    return e

GAIT = {"walk": (70, .8, 82, .6, .5), "trudge": (28.5, .51, 46, .68, .5), "run": (263, 1.45, 110, .36, .25)}   # v0, f0, maxL, duty, k (engine/lib.js)
STEPS_OK = {"walk": (1.1, 2.4), "trudge": (.7, 1.6), "run": (2.2, 3.6)}   # natural steps per second
def walk_notes(name, s):
    """Warn when a walk, trudge or run would look wrong: shuffling, scurrying, or travelling backwards."""
    w = []
    def kv(v, t):
        if not isinstance(v, list) or not v or not isinstance(v[0], list): return v
        for A, B in zip(v, v[1:]):
            if A[0] <= t <= B[0]: return A[1]
        return v[-1][1] if t > v[-1][0] else v[0][1]
    for j, a in enumerate(s.get("actors", [])):
        xs = a.get("x")
        if not (isinstance(xs, list) and xs and isinstance(xs[0], list)): continue
        for A, B in zip(xs, xs[1:]):
            mid = (A[0] + B[0]) / 2; pose = kv(a.get("pose"), mid) if isinstance(a.get("pose"), list) else a.get("pose")
            if pose not in GAIT or B[0] <= A[0]: continue
            sc = kv(a.get("s", 1), mid) or 1; v = (B[1] - A[1]) / (B[0] - A[0]); dr = -1 if (kv(a.get("dir", 1), mid) or 1) < 0 else 1
            who = a.get("who", "hero"); lv = abs(v) / sc; v0, f0, ml, du, k = GAIT[pose]
            steps = 2 * max(f0 * (lv / v0) ** k, lv * du / ml) if lv else 0; lo, hi = STEPS_OK[pose]
            tag = f"shot '{name}' {who} {pose} {A[0]}-{B[0]}s"
            if v * dr < 0 and abs(v) > 5: w.append(f"{tag}: moves against the way he faces (set dir to {-dr}), or he steps backwards")
            if steps and steps < lo: w.append(f"{tag}: only {steps:.1f} steps/s, a slow-motion shuffle (cover more ground or use a slower pose)")
            if steps > hi: w.append(f"{tag}: {steps:.1f} steps/s, a scurry (cover less ground, give it more time, or {'run' if pose != 'run' else 'cut the distance'})")
    return w

# ---------------- build the player ----------------
def player_html(cues, story):
    src = (ENGINE / "film.src.html").read_text()
    for f in ENGINE_FILES: src = src.replace(f'<script src="{f}"></script>', "<script>\n" + (ENGINE / f).read_text() + "\n</script>")
    src = src.replace("url(fonts/", "url(file://" + str(SKILL / "fonts") + "/")
    return src.replace("/*CUES*/null", json.dumps(cues)).replace("/*STORY*/null", json.dumps(story))

def paths(ep_dir):
    ep_dir = Path(ep_dir).resolve(); B = ep_dir / ".build"; (B / "audio").mkdir(parents=True, exist_ok=True)
    if not (ep_dir / "episode.json").exists(): die(f"no episode.json in {ep_dir}")
    return ep_dir, B

def cmd_check(ep_dir, quiet=False):
    ep_dir, B = paths(ep_dir); ep = load(ep_dir / "episode.json"); lib = library()
    vd = B / "audio/vo.json"; vd = load(vd) if vd.exists() else None
    cues, errs, warns = timeline(ep, lib, vd)
    if not quiet or errs or warns:
        print(f"{ep.get('title', '?')}: {len(cues['shots'])} shots, {cues['total']:.1f}s ({int(cues['total'] // 60)}:{int(cues['total'] % 60):02d}), "
              f"{len(cues['vo'])} villain lines, {len(cues['kit'])} captions, {len(cues['music'])} music cues")
    for w in warns: print("warning:", w)
    for e in errs: print("ERROR:", e)
    if errs: sys.exit(1)
    return ep, cues

def pauses(wav, floor=.02, least=.2):
    """Silent stretches inside a voice line, [[start, end], ...] in seconds, so Vil's mouth rests while he pauses."""
    if not wav.exists(): return []
    import numpy as np, soundfile as sf
    x, sr = sf.read(wav); w = sr // 50; loud = [np.sqrt(np.mean(x[i:i + w] ** 2)) >= floor for i in range(0, len(x), w)]; out, s = [], None
    for i, v in enumerate(loud + [True]):
        if not v and s is None: s = i
        elif v and s is not None:
            if (i - s) / 50 >= least: out.append([s / 50, i / 50])
            s = None
    return out

def cmd_build(ep_dir):
    ep, cues = cmd_check(ep_dir, quiet=True); ep_dir, B = paths(ep_dir)
    story = merged_story(ep); vd = B / "audio/vo.json"
    cues["voQuiet"] = {v["id"]: pauses(B / "audio" / f"{v['id']}.wav") for v in cues["vo"]}
    cues["voDur"] = load(vd) if vd.exists() else {v["id"]: 2.5 for v in cues["vo"]}
    json.dump(cues, open(B / "cues.json", "w"), indent=1); json.dump(story, open(B / "story.json", "w"), indent=1)
    (B / "film.html").write_text(player_html(cues, story)); print("built", B / "film.html")

def cmd_voice(ep_dir):
    ep, cues = cmd_check(ep_dir, quiet=True); ep_dir, B = paths(ep_dir)
    json.dump(cues, open(B / "cues.json", "w"), indent=1); json.dump(merged_story(ep), open(B / "story.json", "w"), indent=1)
    subprocess.run([sys.executable, str(SKILL / "scripts/vo.py"), str(ep_dir)], check=True)
    cmd_check(ep_dir)   # re-check now that the real line lengths are known

def cmd_score(ep_dir):
    ep_dir, B = paths(ep_dir)
    if not (B / "audio/vo.json").exists(): die("run voice first")
    cmd_build(ep_dir)
    subprocess.run([sys.executable, str(SKILL / "scripts/score.py"), str(ep_dir)], check=True)

def node(script, *args): subprocess.run(["node", str(SKILL / "scripts" / script), *map(str, args)], check=True)

def cmd_stills(ep_dir, only=None):
    cmd_build(ep_dir); ep_dir, B = paths(ep_dir); cues = load(B / "cues.json"); out = B / "sheets"
    shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    times, labels = [], []
    for i, s in enumerate(cues["shots"]):
        if only and s["name"] not in only: continue
        d = s["t1"] - s["t0"]
        for k, f in enumerate((.12, .5, .88)): times.append(round(s["t0"] + d * f, 2)); labels.append(f"{i + 1:02d} {s['name']} ({s['scene']}) {s['t0'] + d * f:.1f}s")
    node("stills.js", B / "film.html", out / "raw", *times)
    if load(B / "story.json")["format"] == "vertical": tile(sorted((out / "raw").glob("*.jpg")), labels, out / "sheet", 2, 6, (360, 640))
    else: tile(sorted((out / "raw").glob("*.jpg")), labels, out / "sheet", 6)
    shutil.rmtree(out / "raw"); print("contact sheets:", *sorted(out.glob("*.jpg")), sep="\n  ")

def tile(frames, labels, prefix, rows, cols=3, size=(640, 360)):
    """Lay frames out `cols` to a row (`size` each) with a label on each; `rows` rows per sheet."""
    w, h = size
    per = rows * cols
    for n in range(0, len(frames), per):
        chunk = frames[n:n + per]; inputs, filt = [], []
        for i, f in enumerate(chunk):
            inputs += ["-i", str(f)]; lab = labels[n + i].replace("\\", "").replace(":", "\\:").replace("'", "").replace(",", "\\,")
            filt.append(f"[{i}:v]scale={w}:{h},drawtext={FONT}text='{lab}':x=10:y=8:fontsize={22 if w > 400 else 15}:fontcolor=white:box=1:boxcolor=black@0.6[v{i}]")
        layout = "|".join(f"{(i % cols) * w}_{(i // cols) * h}" for i in range(len(chunk)))
        if len(chunk) == 1: filt.append("[v0]null[o]")
        else: filt.append("".join(f"[v{i}]" for i in range(len(chunk))) + f"xstack=inputs={len(chunk)}:layout={layout}:fill=black[o]")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(filt), "-map", "[o]", "-q:v", "3", f"{prefix}{n // per + 1:02d}.jpg"], check=True)

def cmd_frames(ep_dir, times):
    cmd_build(ep_dir); ep_dir, B = paths(ep_dir); node("stills.js", B / "film.html", B / "frames", *times); print("frames in", B / "frames")

def cmd_render(ep_dir, preview=False):
    ep_dir, B = paths(ep_dir)
    if not (B / "audio/mix.wav").exists(): cmd_voice(ep_dir); cmd_score(ep_dir)
    else: cmd_build(ep_dir)
    cues = load(B / "cues.json"); story = load(B / "story.json")
    fps, scale = (15, .5) if preview else (30, 1)
    rd = B / ("preview" if preview else "render"); shutil.rmtree(rd, ignore_errors=True); rd.mkdir()
    node("render.js", B / "film.html", cues["total"], rd, os.cpu_count() and min(4, os.cpu_count()) or 2, fps, scale)
    name = "preview" if preview else re.sub(r"[^\w-]+", "-", story["title"]).strip("-").lower() or "episode"
    out = ep_dir / f"{name}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(rd / "list.txt"), "-c", "copy", str(rd / "video.mp4")], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(rd / "video.mp4"), "-i", str(B / "audio/mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=14", "-ar", "48000", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-t", str(cues["total"]), str(out)], check=True)
    shutil.rmtree(rd); print("wrote", out)

def cmd_new(ep_dir):
    ep_dir = Path(ep_dir)
    if (ep_dir / "episode.json").exists(): die(f"{ep_dir}/episode.json already exists")
    ep_dir.mkdir(parents=True, exist_ok=True); shutil.copy(SKILL / "templates/starter.json", ep_dir / "episode.json")
    (ep_dir / ".gitignore").write_text(".build/\n*.mp4\n"); print("new episode:", ep_dir / "episode.json")

def cmd_library():
    lib = library()
    print("SIGNATURE SCENES:", ", ".join(s for s in lib["scenes"] if s not in ("stage", "arena", "ch2", "ch3", "ch4", "ch5")))
    print("\nPLACES:"); [print(f"  {k:10} floor {v['floor']:4}  {v['desc']}") for k, v in lib["places"].items()]
    for k in ("outfits", "feels", "poses", "gestures", "faces", "moods", "props", "frames"): print(f"\n{k.upper()}:", ", ".join(lib[k]))
    print("\nMUSIC MOODS:", ", ".join(sorted(MOODS))); print("SOUNDS:", ", ".join(sorted(SOUNDS)))

def catalog_episode(lib):
    shots, labels = [], []
    def add(label, **sh): shots.append({"scene": "stage", "dur": 1, "in": "cut", **sh}); labels.append(label)
    spots = {"bedroom": (905, [0, 900, 330, .8, 0]), "hill": (560, None), "bathroom": (470, None), "classroom": (470, None), "stadium": (2000, [0, 2150, 330, .8, 0])}
    for p in lib["places"]:
        x, cam = spots.get(p, (640, None)); actor = {"who": "hero", "x": x, "pose": "stand", "face": "neutral"}
        if p == "bathroom": actor.update({"y": 820, "s": 1.65, "back": True})
        add(f"place: {p}", place=p, actors=[actor], camera=[cam or [0, "wide"]])
    for k in lib["poses"]: add(f"pose: {k}", place="blank", opts={"floorColor": "#15131f"}, actors=[{"who": "hero", "pose": k, "face": "neutral"}], camera=[{"t": 0, "shot": "full", "on": "hero"}])
    for k in lib["outfits"]: add(f"outfit: {k}", place="blank", opts={"floorColor": "#15131f"}, actors=[{"who": "hero", "outfit": k, "feel": "neutral"}], camera=[{"t": 0, "shot": "full", "on": "hero"}])
    for k in lib["feels"]: add(f"feel: {k}", place="blank", opts={"floorColor": "#15131f"}, actors=[{"who": "hero", "feel": k}], camera=[{"t": 0, "shot": "full", "on": "hero"}])
    for k in lib["gestures"]: add(f"gesture: {k}", place="blank", opts={"floorColor": "#15131f"}, actors=[{"who": "hero", "pose": "stand", "gesture": k}], camera=[{"t": 0, "shot": "full", "on": "hero"}])
    for k in lib["faces"]: add(f"face: {k}", place="darkroom", actors=[{"who": "hero", "face": k}], camera=[{"t": 0, "shot": "close", "on": "hero"}])
    for k in lib["moods"]: add(f"villain mood: {k}", place="void", actors=[{"who": "villain", "dir": -1, "mood": k}], camera=[{"t": 0, "shot": "close", "on": "villain"}])
    for k in ("full", "medium", "close", "face"): add(f"camera: {k}", place="street", opts={"rain": 1}, actors=[{"who": "hero", "x": 640}], camera=[{"t": 0, "shot": k, "on": "hero"}])
    add("camera: two", place="darkroom", actors=[{"who": "hero", "x": 560, "face": "sad"}, {"who": "villain", "x": 780, "dir": -1, "s": 1.3}], camera=[{"t": 0, "shot": "two", "on": ["hero", "villain"]}])
    add("actors: folk + dark (laugh)", place="classroom", actors=[{"who": "folk", "n": i, "x": 300 + i * 120, "s": .85} for i in range(5)] + [{"who": "dark", "n": i, "laugh": True, "x": 960 + i * 110, "s": .85, "dir": -1} for i in range(3)], camera=[[0, "wide"]])
    add("props: phones", place="void", props=[{"kind": "phones", "layer": "back"}, {"kind": "phones"}], actors=[{"who": "hero", "face": "zoned", "gesture": "reach"}], camera=[[0, "wide"]])
    add("props: papers", place="void", props=[{"kind": "papers"}], actors=[{"who": "hero", "feel": "crying"}], camera=[[0, "wide"]])
    add("props: notes + sign", place="blank", props=[{"kind": "note", "x": 420, "y": 300, "text": "START\nMONDAY", "strike": 0}, {"kind": "note", "x": 700, "y": 330, "text": "NEXT\nWEEK", "color": "#f29bb0", "rot": .06}, {"kind": "sign", "x": 640, "y": 520, "text": "a sign: any words", "size": 56}], camera=[[0, "wide"]])
    for k in lib["scenes"]:
        if k in NATURAL: shots.append({"scene": k, "dur": NATURAL[k], "in": "cut", "sample": .55}); labels.append(f"signature: {k} ({NATURAL[k]}s)")
    return {"title": "catalog", "shots": shots}, labels

def cmd_catalog():
    lib = library(); out = SKILL / "references/catalog"; shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    tmp = Path(SKILL / ".catalog-tmp"); (tmp / ".build/audio").mkdir(parents=True, exist_ok=True)
    ep, labels = catalog_episode(lib); json.dump(ep, open(tmp / "episode.json", "w"))
    cmd_build(tmp); cues = load(tmp / ".build/cues.json")
    times = [round(s["t0"] + (s["t1"] - s["t0"]) * s.get("sample", .5), 2) for s in cues["shots"]]
    node("stills.js", tmp / ".build/film.html", tmp / "raw", *times)
    tile(sorted((tmp / "raw").glob("*.jpg")), labels, out / "catalog", 5)
    shutil.rmtree(tmp); print("catalog:", *sorted(out.glob("*.jpg")), sep="\n  ")

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(0)
    c = a[0]
    if c == "library": cmd_library()
    elif c == "catalog": cmd_catalog()
    elif len(a) < 2: die("which episode folder?")
    elif c == "new": cmd_new(a[1])
    elif c == "check": cmd_check(a[1])
    elif c == "voice": cmd_voice(a[1])
    elif c == "build": cmd_build(a[1])
    elif c == "score": cmd_score(a[1])
    elif c == "stills": cmd_stills(a[1], a[2:] or None)
    elif c == "frames": cmd_frames(a[1], a[2:])
    elif c == "preview": cmd_render(a[1], preview=True)
    elif c == "render": cmd_render(a[1])
    elif c == "all": cmd_voice(a[1]); cmd_score(a[1]); cmd_stills(a[1]); cmd_render(a[1])
    else: print(__doc__)
