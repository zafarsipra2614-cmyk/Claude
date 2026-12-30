# episode.json

```json
{
  "title": "one more scroll",                 // the end title card (lower case suits the channel look)
  "tagline": "Look up. Your life is out here.",  // the motivating line under the title on the end card
  "brand": "THE REBUILD",                        // optional: the small line at the bottom of the end card (default from defaults.json)
  "cast": { "villain": { "name": "Scroll" } }, // optional: overrides defaults.json (hero/villain colours, names)
  "props": { "test": { "grade": "D" } },       // optional: text the signature scenes draw (see defaults.json)
  "shots": [ ... ],
  "lines": [ ... ], "thoughts": [ ... ], "music": [ ... ], "sfx": [ ... ]
}
```

Times inside the episode are written as **"shotname+seconds"** (e.g. `"pit+1.0"`), so editing one shot's length never breaks the lines after it. A plain number is an absolute time.

## Clean episodes (the user's preferred look)
`"clean": true` at the top level strips every place to its essentials: a plain background and one light, with no skylines, windows, counters, rocks, dust or birds. It sets `bare: 1` on the kitchen, street, void, rooftop, hill and bedroom, `skyline: false` on the road and `motes: false` in the darkroom; a shot can override any of them in `opts`. Keep the props just as few: leave out anything the beat doesn't use, make page piles thick and neat (`thick` 9 to 16, `neat: true`; clean mode draws them white with no side shading), keep `look: {vign}` at .4 or less where pages fill the frame so no dark edge falls on them, and show Vil's whole body, head to feet (the user's rule: no `bust`, except in a tight close-up). Model: `episodes/ep02-the-5-minute-start`.

**Black, not blue (the user's rule for the dark scenes):** add `"black": true` at the top level. The kitchen, darkroom, hallway and street then get black walls and neutral light, and the `mobile` phone turns black with a warm glow. In the hallway, `window: false` leaves the window out. Give `blank` inserts near-black `top`, `bottom` and `floorColor` too, and use neutral or amber glows, never blue. Model: `episodes/ep02-the-5-minute-start/shorts/the-timer-rang`.

## Vertical episodes (Shorts)
`"format": "vertical"` renders 1080x1920 with no letterbox (the default is `"wide"`). The same places and actors are seen through a window 720 wide and 1280 tall in world units at zoom 1, so restage shots instead of cropping them: stand Vil behind and above Kit, and use raw camera keys at zoom 1.1 to 2.6. **Keep it uncluttered (the user's rule):** a plain background, one light, Kit and Vil's face, nothing else. Leave out clocks, posters, windows, skylines and dust (`bedroom` with `bare: 1`, `darkroom` with `motes: false`, `road` with `skyline: false`), and give Vil `bust: true` so only his head and shoulders come out of the dark. Captions show one sentence at a time in the top quarter (screen y 230 to 450 of 1920): keep that space empty. The end card stacks. Keep a Short under 60 s, start on a `cut` so the first frame is a picture, and put its folder in `<episode>/shorts/<name>/`. Model: `episodes/ep01-just-one-more/shorts/not-later-now`.

## Shots

Every shot has `name` (unique), `scene`, `dur` (seconds), `in` (the transition into it: `cut`, `dissolve`, `fade`, `flash`, `whip`, `zoom`, `glitch`. `fade` goes through black: use it at most two or three times in a film, where the story itself goes dark. Cut inside a scene, and `dissolve` when time or place changes) and optional `d` (the transition length), `card` (a "DAY 7" style card, top left), `titlecard: {}` (the end title), `off` (shifts a signature scene's internal clock) and `notes` (your intent; it is ignored by the renderer but read in reviews).

### Signature scenes
`"scene": "lurefeed"` and the rest of `NATURAL` in studio.py. They are hand-built set pieces with their own camera, acting and sound, and each is timed for its natural length (the checker warns if you stray). See library.md for what each one shows.

### The stage (`"scene": "stage"`)
| field | what it is |
|---|---|
| `place` | one of the places (library.md); each has a floor line actors stand on |
| `opts` | the place's options (e.g. `{"dawn": [[0, .3], [2, 1]], "rain": 1}`); numbers can be keyed |
| `actors` | a list of actors, drawn in order (later ones are in front) |
| `camera` | camera keys (below) |
| `follow`, `followOffset` | the camera's x tracks actor number `follow` (0-based), for walks and runs |
| `props` | prop list (library.md) |
| `shake` | `[[t, amount, decay]]`: impacts (each also plays a thud) |
| `flash` | `[t, ...]`: white flashes |
| `look` | `{"tint": "#hex", "a": .1, "vign": .8}` overrides the place's colour grade |
| `floor` | override the floor line |

**Keyed values.** Any actor value can be constant or keyed as `[[t, value], ...]` (t = seconds into the shot). Numbers ease between keys. Names (pose, face, gesture, mood) cross-fade over 0.4 s from their key time. `null` as a gesture means "back to the pose's own hands".

**Outfits: dress Kit for the scene.** Only the clothes change; his head, face and build never do, so he stays recognisable. `hoodie` (default, his signature look), `hoodup` (hood up: hiding, rain, low days), `tee` (t-shirt and jeans: home, a fresh start), `jacket` (open olive jacket over a tee: going out, a new chapter), `pajamas` (striped, with slippers: bedroom, late nights), `shirt` (shirt and tie: school, interview, office), `sport` (running tee, shorts and race bib: training, the race), `coat` (long coat and red scarf: cold streets). Set the episode default with `"cast": {"hero": {"outfit": "pajamas"}}`, or per actor with `"outfit"`. Keep one outfit per scene and change it only on a cut or a time jump, so the audience reads it as a new day or a new chapter. Signature scenes always draw the default outfit.

**Feels: act emotions with the whole body.** Prefer `feel` over a bare `face` for Kit. One name sets the face, the posture, the arms, the head angle and an idle motion of its own (breathing, a sigh, trembling, sobbing, a bounce), so a held emotion never freezes. Key it like a face: `"feel": [[0, "sad"], [2.4, "determined"]]`. A change is acted, not morphed: the eyes blink through it and the body overshoots a touch and settles. A `pose` or `face` on the same actor wins over the feel (use a pose for walking, then a feel once he stops). Feels: neutral, tired, zoned, guilty, shocked, sad, hollow, wonder, determined, fierce, strain, joy, calm, scared, angry, crying, smirk, doubt, relief, hopeful, proud. The full-body sheet is in references/catalog.

**Actor fields:** `who` (hero | villain | folk | dark), `x`, `y` (defaults to the floor), `s` (scale; 1 ≈ 230 px tall), `dir` (1 faces right, -1 faces left), `outfit` (hero: what Kit wears, see below; keyable, but a change is a cut, so switch between shots), `feel` (hero/folk: an emotion acted with the whole body, see below), `pose`, `gesture`, `face` (hero/folk), `mood` (villain), `alpha`, `layer: "back"` (drawn behind the place's foreground, e.g. a shadow on the street wall), `back: true` (seen from behind), `glow` (chest light 0-1), `look: [gx, gy]` (eye direction), `tilt`, `lean`, `phase` (offsets the walk cycle so a crowd doesn't march in step), `ease: "eased"` (a walker's `x` normally moves at a steady speed; this restores easing between keys), `n` (folk colour 0-4), `laugh` (for dark figures), `silent` (no footsteps), `eyeglow: false`, `talk: false` (villain: don't move his mouth on his lines), `watch: false` (villain: don't follow Kit with his eyes), `soft` (villain: knee bend, default 0; the user wants his legs straight, so leave it), `bust: true` (villain: only his head and shoulders come out of the dark), `stairs: {x, w, h, n}` (climbs steps as `x` moves, each foot planted on its own step; draw them with the `stairs` prop at the same x, w, h, n).

**Camera keys.** Either a raw key `[t, cx, cy, zoom, rot]` (world is 1280x720, centre 640,360; the letterboxed frame shows about 544 units of height at zoom 1) or a framing:
`{"t": 0, "shot": "wide" | "full" | "medium" | "close" | "face", "on": "hero" | "villain" | index, "dx": 0, "dy": 0, "z": zoom override, "rot": 0}`
or `{"t": 0, "shot": "two", "on": ["hero", "villain"]}`. Short form: `[0, "close", "hero"]`. The camera eases between keys; one key = a locked-off shot.

## Lines (the villain)
`{"at": "walk+2.6", "text": "Don't look up.", "style": "" | "soft" | "roar" | "dying"}`. After `voice`, the checker knows each line's real length and reports overlaps.

## Thoughts (Kit's captions)
`{"at": "face+2.8", "d": 1.6, "text": "Where did the day go?"}`. At most 46 characters. Never overlapping a villain line.

## Music
`{"at": "shotname", "mood": "...", "level": 1}`. Each cue runs until the next one. Moods: cold, loop, tension, weight, bottom, turn, build, groove, dread, fight, gather, resolve, triumph, finale, scene (let a signature scene's own score play), silence. Mood options: loop `melody`/`strings` (seconds before they enter), groove `drop` (false = no hit on entry), fight `hit`, triumph `lift`.

## Sfx
`{"at": "fight+4.3", "kind": "impact", "v": 1, "d": 3}`. Kinds: boom, crash, braam, riser (ends on its time), whoosh, thud, heart, glitch, shatter, thunder, impact, sting, click, flick, tape, alarm, bell, crowd, birds, wind, rain, steps, laugh, ping, tear, tick (a kitchen timer or clock running), ring (the timer going off), pen (writing), page (a sheet turning or landing).
Stage shots already get place ambience, footsteps on the walk cycle, whooshes on whip cuts and glitches on glitch cuts automatically.
