# The visual library

Picture sheets of everything below: `references/catalog/catalog*.jpg` (redraw with `studio.py catalog`).

## Places (for the stage)

| place | floor y | what it is and its options |
|---|---|---|
| `bedroom` | 600 | Kit's bedroom: bed (x 60-620), nightstand + alarm (650-770), round window (1040), desk + lamp (1360-1880), DREAMS shelf. Options: dawn 0-1, curtains 0-1, lamp, dust 0-1, wilt 0-1, rain 0-1, inBed (Kit under the blanket), phoneGlow, clock "1:50", alarm "6:30". |
| `void` | 600 | The red void where the villain lives: dark storm sky, floating rocks, cracked glowing ground, embers. Options: heat 0-1.4 (fury), peace 0-1 (turns it calm gold after the win). |
| `street` | 590 | A night street: long wall, lamps every 460px, wet pavement, distant skyline. Any x works; the set repeats. Options: rain 0-1 (default 1), lamps 0-1. |
| `classroom` | 600 | Classroom: green board (240-1040) with writing from props.test.board, two bright windows (1110, 1260), Kit's desk at x 540-780 with a chair at 440-530. Options: board (override text). |
| `bathroom` | 820 | Bathroom mirror wall: tiles, a lit mirror (410-870 x, 110-490 y) and sink. Kit is usually drawn from behind in the foreground (x ~470, y 820, scale 1.65, back: true). Options: flicker (the bulb stutters), reflection "hero" | "villain" | blend 0-1 via reflect. |
| `rooftop` | 600 | Night city from a rooftop: moon, drifting clouds, two skyline layers with lit windows, a roof ledge to stand on. Options: rain 0-1, moon (default true). |
| `darkroom` | 562 | Rock bottom: pure black with one cold beam of light from above onto a pool on the floor at x 640. Good for lonely, quiet moments. Options: beamX (default 640), warm (0-1: the beam turns gold). |
| `road` | 580 | Dawn road for running and training: pink-gold sky, rising sun, two parallax skylines, lane marks. Any x works; the set follows the camera. Options: speedlines (default true), cold: 1 (a grey-blue winter road; pair with the `snow` prop). |
| `hill` | 472 | The hilltop at sunrise: a big sun low on the horizon, city far below, birds. The summit is at x 560 (floor 472); keep actors within 470-650. Options: sun 0-1 (how far it has risen), warm: 1 (a softer orange sun). |
| `stadium` | 590 | A race finish: daytime sky, packed cheering stands, banner (props.finish.banner), orange track, a finish arch (props.finish.arch) at x = archX (default 2260). Options: archX, cheer 0-2 (crowd energy). |
| `kitchen` | 600 | Kit's kitchen table at night or dawn: window, wall clock, fridge with the friends' photo, one lamp, a chair. Seat Kit at x 590, scale 1.15, with pose `sit` or `write`. Options: dawn 0-1, lamp 0-1, rain 0-1, hour (wall clock, keyed: it can spin), photo "gap" / "full" / "none", warm 0-1 (clean look: cold light turns amber), table (false removes it). |
| `hallway` | 600 | Kit's home by the front door: window (centre 300, 330), small table (470-650, top y 478), mat (740-900), front door (940-1100). Options: day 0-1, grey 0-1 (rainy day), season winter / spring / summer / autumn / none, rain 0-1, lamp 0-1, door 0-1 (how far open), dawn 0-1 (light outside the door), table (false removes it). |
| `blank` | 600 | An empty graded backdrop for title cards, inserts or symbolic moments. Options: top, bottom (hex colours), floorColor, motes (0-1), embers (0-1). |

## Actors

- `hero`: Kit (colours from defaults.json or the episode's cast).
- `villain`: the plain-black shadow with red eyes. Use `s` 2-2.6 for the giant.
- `folk`: classmates and crowd, 5 colourways (`n` 0-4).
- `dark`: dark silhouettes; `laugh: true` adds red grins and bobbing.

**Poses:** `stand`, `slump`, `scroll`, `walk`, `trudge`, `run`, `sitFloor`, `sitDesk`, `crouchTie`, `ready`, `punch`, `victory`, `pushup`, `crouch`, `fight`, `cower`, `jump`, and the work (all upright): `jumprope` (hops with a skipping rope), `curl` (alternating dumbbell curls), `shadowbox` (jab-cross combinations; pair with the `bag` prop), `stretch` (arms wide and high), `jacks` (jumping jacks). At a table: `sit` (upright, hands down) and `write` (sitting, pen moving). Travelling poses (walk, trudge, run) take their steps from the actor's real `x` movement: steady speed through a segment, planted feet that never slide, cadence and step length that grow naturally with speed, and a real step back if he moves against the way he faces. Natural speeds at scale 1: trudge 25 to 45 px/s, walk 70 to 110, run 200 to 330.

**Gestures** (override the hands of any pose): `holdUp` (holds something up by its laces or string), `point`, `beckon`, `offer`, `reach`, `wave`, `fist`, `cross`, `think`, `head`, `shrug`, `victory`, `phone`, `armsUp` (both fists up and out in a wide V, clear of the head: the win), `wipe` (wipes his brow), `breathe` (hands on hips, catching his breath). `holdTest` (holds a marked test up by its corner; the red F stamps on 2.5 s into the shot). `pullOpen` (grabs the bedroom curtain and pulls it open; key the bedroom `curtains` option so its edge follows his hand, as Ep. 1's dawn shot does). `head` is head in hands. `holdPage` (holds up a page headed "page 1") and `holdLast` ("page 30"), `receive` (open palm held out, for something falling into it or resting on it), `hello` (a relaxed greeting wave).

**Mum:** an actor with `who: "mum"`. Bun, glasses, long plum cardigan, teal scarf and shoes. Never a hoodie.

**Party hat:** `hat: true` (or `{color, stripe, s, y, rot}`) on Kit, Mum or folk puts a paper hat on the head, and it moves with the head.

**Shoes:** `kicks` on Kit: `red`, `socks`, `plain`, `muddy`.

**Outfits** (`outfit` on the hero, or the cast default): `hoodie`, `hoodup`, `tee`, `jacket`, `pajamas`, `shirt`, `sport`, `coat`. See `references/kit-wardrobe.png`.

**Feels (use these first for Kit):** `neutral`, `tired`, `zoned`, `guilty`, `shocked`, `sad`, `hollow`, `wonder`, `determined`, `fierce`, `strain`, `joy`, `calm`, `scared`, `angry`, `crying`, `smirk`, `doubt`, `relief`, `hopeful`, `proud`. Each is the emotion acted with the whole body: face, posture, arms, head angle and its own idle motion. See `references/kit-feels.png`.

**Kit's faces** (the same names, face only, for close-ups or when a pose is set): see `references/kit-faces.png`. Faces blink on their own, and a change of face blinks through it.

**Villain moods:** `smug`, `grin`, `calm`, `watch`, `angry`, `roar`, `scared`, `tense` (it's going wrong for him), `sneer` (enjoying a lie), `hurt` (stung by a refusal). Key them like faces and change them on story beats: Vil reacts to everything Kit does. His mouth moves on his own lines automatically (`talk: false` to stop it), and his eyes follow Kit (`watch: false`, or `look`, to override).

## Camera framings

`wide`, `full` (head to toe), `medium` (waist up), `close` (head and shoulders), `face`, `two` (frames two actors). Or raw `[t, cx, cy, zoom, rot]`.

## Props

| prop | fields |
|---|---|
| `note` | sticky note: x, y, text (\n for lines), color, rot, s, t (pops in), strike (time it's struck out) |
| `sign` | text in the world: x, y, text, size, color, font, glow, t (fades in) |
| `phones` | orbiting phones: x, y, r, n, crack (time they shatter); use two entries, one with layer back |
| `papers` | storm of failed tests: x, y, n, text, burn (time they catch fire) |
| `glow`, `beam` | light: x, y, r, color "r,g,b", a (keyed) / x, w, spread, floor |
| `embers`, `motes`, `rain` | particles |
| `hand` | big close-up hand + sleeve: x, y, s, ang, from [x, y], t (slides in), bareArm: true (no sleeve, for the sport kit) |
| `clock` | red alarm-clock digits: x, y, text, s |
| `paper` | a test paper with a grade (put it at Kit's hand with gesture `phone` so he holds it): x, y, s, rot, text, grade, gradeAt (time the grade stamps on), t |
| `bag` | heavy punching bag hanging from above: x, top; it swings with `shadowbox` combinations (hits: false to keep it still) |
| `tape` | finish-line tape across the arch: x, y, w, t (time the runner breaks it) |
| `tower` | a leaning pile of pages: x, y (its foot), w, h (keyed, so it can grow or fall), lit 0-1, warm 0-1, seed, neat |
| `stairs` | page piles as a staircase, for an actor with `stairs`: x (left edge), y, w and h (one step), n, top (landing width), lit (steps glowing gold, keyed), show (steps built so far, keyed) |
| `sheet` | one loose page fluttering down: from [x, y], to [x, y], t0, t1, s |
| `timer` | the red kitchen timer: x, y, s, left (seconds, keyed) or run [t0, start seconds, speed], ring [t0, t1], held: true (no shadow; use layer `mid` so Kit's `receive` hand sits in front) |
| `page` | a page filling the frame, written on by hand: x, y, s, rot, title, lines [{text, t, d, strike}], hand: true (Kit's writing hand) |
| `photo` | the friends' photo close up, x, y, s, rot, full (true: Kit is in it; false: a gap where he should be), t (fades in) |
| `litwindow` | a lit window or doorway seen from outside, with real actors in it: x, y, w, h, light, `actors: [...]` (same fields as shot actors, clipped by the frame). Always use the real Kit and Vil here |
| `window` | a window seen from inside: x, y, w, h, open (curtains 0-1, keyed), dawn 0-1 (keyed) |
| `sunbeam` | light sweeping across a room: from [x, y], to (x), reach 0-1 (keyed), floor, a |
| `bricks` | a low wall with one brick being laid: x, y, cols, rows, from [x, y] (the hand), t0, t1 |
| `shards` | Vil breaking apart into dark shards and red light: x, y, t, n, r (set his alpha to 0 at the same moment) |
| `firework` | a firework open in the sky: x, y, r, n, w, color "r,g,b", a, t (when it bursts; left out: already open). Usually `layer: back` |
| `partyhat` | a paper party hat: x, y (middle of the brim), s, rot, color, stripe |
| `mobile` | a phone filling the frame: x, y, s, app `chat` (msgs [{text, me, t, photo}], typing [[t0, t1]], draft {text, t, send}, thumb: true), `run` (title, big, small, t2) or `call` (end) |
| `shoebox` | Mum's shoe box: x, y, s, lid 0-1 (keyed), shoes 0-1 (keyed) |
| `lidnote` | the note inside the lid, close up: x, y, s, rot, lit (keyed), flashes [{t}] |
| `pair` | a pair of shoes on the floor: x, y, s, dust, alpha (keyed) |
| `lacing` | close-up of Kit's hands tying both shoes: ties [[t0, t1], [t0, t1]] |
| `rocket` | a firework on the ground that fizzles, then flies: x, y, tries [t], go (lift-off), top |
| `gate` | a white garden gate and fence: x, y, len, col |
| `snow` | falling snow: n, a (keyed) |
| `shoes` | running shoes hanging by their laces (put it at Kit's hand with gesture `holdUp`): x, y, s, dust 0-1 |

Props draw in front of actors unless `layer` is `back` (behind everything) or `mid` (behind actors, in front of the place).

## Signature scenes

Hand-built set pieces with their own camera, acting and sound. Prop text comes from `props` (defaults.json).

- `cold`: 9s. Pure black; the villain's red eyes open out of the dark, a lightning flash reveals its body. The cold open.
- `city`: 12s. Rainy night skyline; slow push into one lit window (Kit's).
- `overhead`: 12s. Top-down on Kit in bed, phone light on his face, slow disoriented turn. Clock shows times.night.
- `eyes`: 6s. Extreme close-up on Kit's eyes reflecting the phone; a slow blink.
- `snooze`: 6s. Close on the alarm clock (times.alarm1, alarm2) ringing; Kit's hand slams it twice.
- `calendar`: 7s. Calendar pages flipping faster and faster; sticky notes (notes[0..2]) pile up, the first is struck out.
- `desk`: 8s. The abandoned desk: dust, a wilting plant, a cobweb growing. Clock times.desk.
- `mirror`: 12s. Bathroom mirror from behind Kit; his reflection turns into the villain's face, Kit startles back.
- `class`: 16s. Classroom: test insert (test.title/grade/note), classmates walk out, the villain's shadow rises behind Kit at his desk. Use off: -3.
- `street`: 16s. Kit trudges left down a rainy night street; his shadow on the wall grows into the villain.
- `floor`: 15s. Rock bottom: Kit sits on the floor in one beam of light; the villain leans in, hands on his shoulders.
- `notebook`: 17s. Kit finds the DREAMS notebook (dreams.drawing, dreams.list): insert of the pages, then his face lit warm. Use off: -1.8.
- `phoneoff`: 10s. Kit holds the power button; the phone goes dark. The turn.
- `shoes`: 6s. Close on hands tying laces before dawn (times.laces).
- `window`: 8s. Kit throws the curtains open at dawn; light floods in, push to his determined face.
- `run`: 4.5s. Montage: running along the dawn road, the villain falling behind. Pair with card DAY n.
- `study`: 4.5s. Montage: studying at the lamp-lit desk. Card.
- `pushups`: 4.5s. Montage: push-ups. Card.
- `checklist`: 4.5s. Montage: the checklist (checklist.title/items) and 30-day calendar filling with crosses. Card.
- `aftermath`: 10s. The void turns calm gold; Kit stands in the quiet.
- `finish`: 11s. The race finish (finish.arch, finish.banner): Kit breaks the tape in slow motion at 7s, confetti, victory.
- `hill`: 9s. Hilltop at sunrise, arms raised; the camera pulls back to the horizon.
- `title`: 4s. Dark ember background for the title card (add titlecard: {}).
- `voidopen`: 6s. The void opens: tiny Kit in the red world, close reaction, the villain towers behind him.
- `lurebed`: 10s. Lure 1: a warm vision of the bed; the villain beckons; the vision tears open.
- `lurefeed`: 10s. Lure 2: phones orbit Kit; his reaching hand becomes a fist; every screen cracks.
- `luredoubt`: 10s. Lure 3: failed tests (test.grade) storm around him, dark figures laugh; he doubles over on his feet, head in his hands, straightens, the papers burn.
- `luremirror`: 8s. Lure 4: the villain at Kit's size, face to face, offering its hand; close-ups on both.
- `rage`: 12s. The villain's fury: crash out to the giant, swipe and roll, tendrils, the slam, Kit leaps across rocks.
- `gather`: 10s. Kit gathers himself: heartbeat, light building in his chest, the villain bearing down.
- `blow`: 2s. The one blow (impact at 1.05s).
- `shatter`: 4s. The villain shatters into light (at 1.2s).

## Music moods and sounds

See episode-format.md.
