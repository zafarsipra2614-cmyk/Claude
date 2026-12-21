# PROCRASTINATION (4:00 animated short)

Kit vs. Later, his shadow. Only the villain speaks (deep, pitched-down voice, red subtitles); Kit's thoughts are white subtitles.
1920x1080, 30 fps, 2.35:1 letterbox, original synthesized score.

| file | what it does |
|---|---|
| `cues.json` | master timeline: shots + transitions, chapters, villain lines, Kit's lines, music beats |
| `vo.py` | villain voice: edge-tts read, rubberband pitch-down, sub-octave + whisper layers -> `audio/v*.wav` |
| `lib.js` | helpers, camera, Kit + Later rig (IK arms/legs), faces, poses |
| `env.js` | bedroom set, city, rain, light beams, particles, props |
| `shots.js` | the 28 shots (camera, lighting, choreography) |
| `film.src.html` | engine: transitions, liquid wave, grain, letterbox, subtitles, chapter cards |
| `score.py` | score + sound design + voice mix -> `audio/mix.wav` |

Build: `python3 vo.py && python3 build.py && python3 score.py && node render.js 4 && ./mux.sh`
Preview frames: `node stills.js <dir> <t1> <t2> ...`
