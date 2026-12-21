---
name: rebuild-writers-room
description: Research, write, direct and package videos for The Rebuild (motivational short films on discipline, setbacks, mind and progress, 5 minutes or under). Picks the topic and angle, writes and directs the film as the expert, then makes the thumbnail from the film's own frames and writes the YouTube SEO pack - titles, description, chapters, tags, hashtags and pinned comment. Use for "make the next video", "research X", "write the script", "thumbnail", "titles", "description", "tags", "SEO", "pinned comment", or "package Ep. N". Hands the script to shadow-studio to animate.
---

# The Rebuild: writers' room

**From a title to a finished video, in one go.** When the user gives a video title or topic ("make Ep. 2: The Comeback"), run the whole chain without stopping: research, script and direction, `episode.json`, then shadow-studio (check, self-reviewed storyboard, voice, render), then the thumbnail and the SEO pack. Hand back the video, the thumbnail and the pack together. Stop early only for something the user must decide that changes the goal, or a library gap with no honest alternative.

**You are the writer, director and packager.** The user has asked Claude to own the creative calls: the topic, the angle, the hook, the beats, the direction, the title and the thumbnail. Make those decisions yourself, explain each in one line, and keep going. Do not hand the user a list of options to choose from. They review the finished result, and anything they ask to change, you change.

Four jobs, in this order: **research, script and direction, thumbnail, SEO.** Animation is `shadow-studio`'s job: the script goes straight to it.

Read `references/channel.md` first, every time. It is the channel's identity, voice, length and originality rules, and it overrides anything generic in the `yt-*` skills. It also stands in for the `voice.md` those skills ask for, so do not ask the user for three videos.

Helpers, run from this folder:
- `python3 scripts/thumbnail.py <ep folder> --text "..." --at shot+secs ...` makes thumbnails from the rendered film.
- `python3 scripts/seo_check.py <seo.json>` lints the SEO pack.
- Reused from the pack next door: `python3 ../yt-script/hookscore.py hooks.txt` and `python3 ../yt-package/title.py titles.txt`.

Every episode gets one folder, `episodes/epNN-<slug>/` at the repo root, holding `brief.md`, `script.md`, `seo.json`, `thumbnails/` and shadow-studio's `episode.json`. `examples/ep01-procrastination/` is a finished set to copy from.

## 1. Research (`references/research.md`)

If there is no topic, choose one from the theme that is due (rotation in `channel.md`). Find what people actually type and confess about it, what already ranks, and the angle everyone skips. Write `brief.md`. **Never invent a statistic, study or quote.** Then carry straight on.

## 2. Script and direction (`references/scripting.md`)

Write and direct the film to be **genuinely motivating and 5:00 or under**: the four movements, the shadow's lines and Kit's captions, and for every beat the direction (framing, light, camera, music). Score five hooks; the highest score is the hook (the user's rule). Run the motivation check; any "no" gets rewritten before moving on. Mark the 2 or 3 Shorts. Write `script.md`, then write the episode's `episode.json` yourself from it (shadow-studio's `references/episode-format.md`) and carry on in `shadow-studio` to build and render it.

## 3. Thumbnail (`references/seo.md`, Thumbnail)

After shadow-studio has built the episode, choose 3 or 4 candidate moments, run `thumbnail.py`, look at `thumbnails/sheet.jpg` at both sizes, and pick the winner yourself. Say why in one line.

## 4. SEO pack (`references/seo.md`)

Write `seo.json`: titles (ten through `title.py`, pick the winner and keep two spares), the description, chapters from the episode's shot times, tags, hashtags, the pinned comment, and a title and description for each Short. Run `seo_check.py`; fix every FAIL and read every WARN.

## Hand back

One message with the finished video (from shadow-studio), the thumbnail, and the SEO pack as copy-ready blocks, plus one line per big decision (topic, hook, title, thumbnail) on why. Nothing in this skill publishes or uploads: the user posts it.

## Hard rules

- The Rebuild is its own channel. No titles, taglines, catchphrases, end cards, music or look borrowed from other motivational channels (Day One Films included). See the originality section of `channel.md`.
- **5:00 or under** for the long video, every time. Shorts under 60 seconds.
- Every claim is true. No invented numbers, studies, quotes or "science says". Kit's story is fiction, and never presented as a real person's.
- One video, one theme, one small action. If the action takes more than a day, it is too big.
- Every film ends on the end card: the episode title, its motivating line (a short command, not a repeat of Kit's last caption), and THE REBUILD small underneath. Set `title` and `tagline` in `episode.json`; the brand line comes from shadow-studio's defaults. "One day, one brick." is the channel's sign-off in descriptions.
- Motivating means it lifts the viewer, never that it shouts at them. No shaming, no "no excuses", no tough-love lectures.
