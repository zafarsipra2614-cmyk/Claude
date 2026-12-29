---
name: shadow-studio
description: Make a cinematic animated episode for the channel - Kit and his shadow, the villain - from an approved script (usually from rebuild-writers-room) or a topic. Writes the episode as a shot list from the visual library, gets the storyboard approved, audits every frame, then renders a 1080p video with the villain's voice, original score and sound design. Use for "make an episode about X", "new video", "animate this script", "storyboard this", "render the episode", or any change to an existing episode's shots, lines, music or look.
---

# Shadow Studio

Every episode is one file, `episode.json`: a list of shots built from the **visual library**, plus the villain's lines, Kit's captions and the music cues. `scripts/studio.py` turns it into a finished video. Kit never speaks; his thoughts are white captions. Only the villain speaks (red subtitles, the channel's pitched-down voice).

Run everything from the skill folder: `python3 scripts/studio.py <command> <episode folder>`.

## The workflow (do it in this order, and stop for approval where marked)

1. **Script.** Start from the approved `script.md` that `rebuild-writers-room` writes (research, script and SEO live there). If there is only a topic, run that skill first, or for a quick test write the beats, the villain's lines and Kit's captions yourself following `references/script-guide.md`: hook in the first 5 seconds, the villain voices the excuse, Kit's turn, one decisive win, a payoff image.
2. **Shot list.** `studio.py new <ep>` starts from the starter, then write the shots. Read `references/episode-format.md` for every field and `references/library.md` for what exists. Look at `references/catalog/*.jpg` to see the library. Mix the generic `stage` scene (anything you can compose) with signature scenes (hand-built set pieces) where they fit.
3. **Check.** `studio.py check <ep>` validates every name, the timing and the caption lengths. Fix everything it reports.
4. **Storyboard and self-review.** `studio.py stills <ep>` draws 3 frames per shot (contact sheets in `<ep>/.build/sheets/`). Look at every sheet yourself first, then run the audit in `references/director-checklist.md` and fix what fails. You are the director: fix what you find and carry on to the render without waiting. Show the user the storyboard only if they ask to see it before the render.
5. **Voice.** `studio.py voice <ep>` makes the villain lines and re-checks timing with their real lengths. Fix any overlap it reports by moving or shortening lines.
6. **Preview.** `studio.py preview <ep>` makes a half-size draft with full sound in about 1 minute per 2 minutes of film. Send it if the user wants to check pacing.
7. **Render.** `studio.py render <ep>` makes the final 1920x1080 30 fps video, loudness-normalised to -14 LUFS for YouTube: about 2.5 minutes of rendering per minute of film. Send the file.

For a change after approval, edit `episode.json`, then run `stills <ep> <shot names>` for just the changed shots, show them, and render again.

## Hard rules (the user's standing direction)

- Long videos are 5:00 or under. Shorts are under 60 seconds and use `"format": "vertical"` (see `references/episode-format.md`).
- Kit never kneels. At his lowest he sits on the floor or doubles over on his feet.
- The villain is Vil in every episode; the excuse he wears changes.
- Every film ends on the end card: the episode title, its motivating line as the tagline, and THE REBUILD small in amber underneath (drawn from `brand` in defaults.json).

- Kit and the villain look the same in every frame and every episode: the rig is shared, so never draw them by hand inside a scene.
- Keep frames uncluttered: start new episodes with `"clean": true` (see `references/episode-format.md`). Vil's legs are straight, never bent.
- No baseless movement: every camera move and every motion has a story reason. Hold still when nothing needs to move.
- Hands look natural: arms never stretch (the rig caps them), gestures read clearly, and hands don't cover the face unless the beat is grief or shock.
- Text must be legible: captions are at most 46 characters, one subtitle on screen at a time, and on-screen props are big enough to read at phone size.
- No section-title dividers. The episode flows as one film; places, light and music mark the chapters.
- Walks are real walks. The stage moves a walking, trudging or running actor at one steady speed through each `x` segment and drives the legs from that movement, so planted feet never slide, at any speed or scale. Give walks a natural speed (walk about 70 to 110 px/s at scale 1, run 200 to 330) and face the way they travel. `studio.py check` warns when a walk would shuffle, scurry or go backwards: fix every one of those warnings before the render.
- Let the film flow. Cut inside a scene, `dissolve` when time or place changes, and `fade` through black only two or three times, where the story goes dark. Constant black fades make a film feel jerky (MJZ, Ep. 3).
- Pace is cinematic: about 12 to 16 story shots for a 4-minute film (montage and fight count as one each), story shots of 8 to 15 s, a beat of picture before and after every line, and silences. When over time, cut a beat; never speed one up.
- Music follows the emotion: low and sparse while Kit is down, building at the decision, full at the win.

## Files

- `engine/`: the renderer (canvas 2D in headless Chromium). `lib.js` holds the rig, faces, poses and gestures. `env.js` holds props and light. `places.js` holds the sets. `stage.js` is the composer. `shots.js` and `fight.js` hold the signature scenes. `film.src.html` holds transitions, captions, the wave, grain and letterbox.
- `scripts/studio.py` (all commands), `vo.py` (voice), `score.py` (music and sound), `render.js`, `stills.js`, `inspect.js` (prints the library from the engine).
- `defaults.json`: the channel cast (Kit, the villain's colours), the voice settings, and the default prop text the signature scenes use.
- `examples/procrastination`: the 4:44 film rebuilt as an episode, built mostly from signature scenes.
- `examples/scroll`: a 47-second episode built only with `stage`. It is the model for new episodes.
- `studio.py library` prints the library. `studio.py catalog` redraws `references/catalog/` after the library changes.

Requirements: node with playwright and chromium, ffmpeg built with rubberband, python3 with numpy, scipy, soundfile, edge-tts and aiohttp. The first `voice` run needs network access to the TTS service.
