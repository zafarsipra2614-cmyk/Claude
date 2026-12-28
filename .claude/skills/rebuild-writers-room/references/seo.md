# SEO pack: titles, thumbnail, description, tags, pinned comment

Packaging decides whether anyone sees the film; search matters most for this channel because "how to stop procrastinating" style searches are evergreen. Write everything into `seo.json` (format below) and run `python3 scripts/seo_check.py seo.json`.

## Titles

- Write ten. Run them through `python3 ../yt-package/title.py titles.txt` and keep the top three; show the specific issue on each.
- At least one of the three contains the brief's first search query in natural words. At least one is story-first (the shadow, the moment).
- Aim under 60 characters, and get the subject into the first 40 (mobile feed cut).
- No episode numbers, no clickbait the film does not pay off, no all-caps beyond one word, no banned words from `channel.md`.

## Thumbnail

You make it, from the film's own frames, once shadow-studio has built the episode.

1. **Text.** At most three words, different from the title, same promise. Often the excuse Vil whispers ("JUST ONE MORE") or the turn ("NOT LATER").
2. **The picture: every episode uses Ep. 1's design.** The user chose it over brighter and closer versions, so keep it. `episodes/ep01-just-one-more/thumbnails/thumbnail.jpg` is the reference; put the new one next to it before you deliver.
   - A near-black panel on the left for the text, with the beam's slanted edge between it and Kit.
   - Kit alone on the right in the beam, standing, seen from the shins up, on a dark night scene. **Never crouched, hunched or kneeling.** No Vil unless the user asks for him.
   - One soft cold-blue glow, coming from the one object in his hand that tells the story (Ep. 1 the phone, Ep. 2 page 1 with the pile behind it). Everything else stays dark.
3. **Compose a plate.** Write `thumb/episode.json` in the episode folder: one `stage` shot per option, copied from `episodes/ep01-just-one-more/thumb/` (shot `beam`): `darkroom` with `beamX` 930, Kit at x 880 and scale 1.1, camera `[0, 700, 372, 1.5, 0]`, and a `glow` of `150,205,255` on the object. If the glow washes the object out, put it in `layer: mid`, behind Kit. Check it with `studio.py check`.
4. **Make them.** `python3 scripts/thumbnail.py <ep>/thumb --text "JUST ONE MORE" --at beam --focus 1 --corner ml --accent 3`. The text is in capitals in the film's own end-card font (Patrick Hand), centred top to bottom on the left, white with the last word in amber. Keep it; `--font heavy` exists only if the user asks for a blocky look.
5. **Pick.** Open `thumbnails/sheet.jpg`. Judge at the small size: can you read the words and see Kit's face and the object in under a second? Text must never cover a face. Choose the winner yourself and say why in one line.

Write the choice into `seo.json` under `thumbnail` (text, the moment, and one line on why).

## Description

1. **First two lines** (they show above "...more" and in search): what the film gives the viewer, in the words of the search queries. No "In this video".
2. A blank line, then `Ep. N · <theme>` and one line on the story.
3. **Chapters** after the render: first one at 00:00, at least three, each at least 10 seconds. Name them by the story ("The 1:50 am scroll"), not the movement ("Struggle"). Take start times from the shots in `episode.json`.
4. **Tonight's brick:** the one small action, as a single sentence.
5. The sign-off: `One day, one brick.`
6. Hashtags last: `#TheRebuild` first, then the theme, then at most one topic tag. YouTube shows the first three above the title and ignores all of them past 60, so three is the number.

Credits for anything not ours (there should be none; all visuals and music come from shadow-studio). If the brief used a sourced fact, link the source.

## Tags

Tags are a weak signal. Use them for the search queries, common misspellings and plain variants, and stop: 8 to 15 tags, 500 characters in total is YouTube's limit. Always include "the rebuild". No unrelated trending tags and no other channels' names.

## Pinned comment

Posted by the channel right after upload and pinned. It is the start of the comment section, so it asks something people can answer in one line from their own life, and it repeats tonight's brick. Under 300 characters. No "like and subscribe". Example shape: "What's your 'later'? Mine was ... Tonight's brick: ... Drop yours below and come back tomorrow to say if you laid it."

## Shorts

For each Short: a title under 60 characters (it does not need the search query; it needs the moment), a two-line description ending in "Full film: [link to the long video]" (fill the link in once the long video is live; the checker flags any [link ...] left in), and `#TheRebuild #Shorts` plus the theme tag.

## seo.json

```json
{
  "episode": "Ep. 1",
  "theme": "Discipline",
  "queries": ["how to stop procrastinating", "...", "..."],
  "titles": ["chosen title", "runner-up", "third"],
  "thumbnail": {"text": "THREE WORDS MAX", "brief": "..."},
  "description": "full text, \\n for new lines",
  "chapters": [["00:00", "..."], ["00:45", "..."]],
  "tags": ["...", "..."],
  "hashtags": ["#TheRebuild", "#Discipline", "#Procrastination"],
  "pinned_comment": "...",
  "shorts": [{"title": "...", "description": "...", "hashtags": ["#TheRebuild", "#Shorts", "#Discipline"]}]
}
```

`chapters` may be empty until the render exists; the checker warns rather than fails then.
