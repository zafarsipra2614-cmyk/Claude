# PROCRASTINATION: test scene

A 35-second test of a narrated, silhouette-style animated short (16:9, 1080p30), built to check
whether this pipeline can carry a Day One Films-style channel.

Pipeline (run in order from this folder):

1. `python3 tts.py` writes the narration (edge-tts, en-US-ChristopherNeural) plus word timings to `audio/`
2. `python3 timeline.py` places lines and scenes on the clock in `timeline.json`
3. `python3 build.py` inlines the timeline into `scene.html`
4. `python3 audio_mix.py` builds the original synthesized score, sound effects and narration mix, plus `subtitles.srt`
5. `node render.js 4` renders frames with 4 workers into `render/`
6. `./mux.sh` produces `procrastination_test.mp4` (loudness-normalised to -14 LUFS, soft captions)

`node stills.js <dir> <t1> <t2> ...` grabs preview frames without a full render.
