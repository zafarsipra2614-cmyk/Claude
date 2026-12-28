# SEO pack: titles, thumbnail, description, tags, pinned comment

Packaging decides whether anyone sees the film; search matters most for this channel because "how to stop procrastinating" style searches are evergreen. Write everything into `seo.json` (format below) and run `python3 scripts/seo_check.py seo.json`.

## Titles

- Write ten. Run them through `python3 ../yt-package/title.py titles.txt` and keep the top three; show the specific issue on each.
- At least one of the three contains the brief's first search query in natural words. At least one is story-first (the shadow, the moment).
- Aim under 60 characters, and get the subject into the first 40 (mobile feed cut).
- No episode numbers, no clickbait the film does not pay off, no all-caps beyond one word, no banned words from `channel.md`.

## Thumbnail

You make it, from the film's own frames, once shadow-studio has built the episode.

1. **Text.** At most three words, different from the title, same promise. Usually the excuse Vil whispers ("Just One More"), ending on the word that matters, because the last word is set big and amber.
2. **The picture: one face, one object, one colour.**
   - **Kit's head is about 45 % of the frame's height**, cut at the waist, never full body. His feeling is strong and readable from the brows and mouth alone (`hollow`, `scared`, `shocked`, `determined`). Kit stands or sits upright: **never crouched, hunched or kneeling**.
   - **One object tells the story**, drawn as big as Kit's head or bigger, and nameable at a glance (a phone with a play button, a pile of pages). If you have to explain it, change it.
   - **A dark background in one deep colour, with light only behind the characters.** The user asked for dark thumbnails, like the film. Near-black at the edges, and a clear coloured glow behind Kit and Vil so his black shape still reads. Kit, the object and the lettering stay bright. Never plain black all over. Change the colour every episode so videos look different side by side (Ep. 1 deep blue, Ep. 2 deep red).
   - **Vil is behind Kit's shoulder with his evil smile** (`mood: evil`, `layer: back`, scale about 1.35), as if he is saying the words. Both his eyes and his whole grin must be clear of the props. The user asked for this look.
   - Keep the bottom right corner free of anything that matters: YouTube puts the video length there.
3. **Compose a plate.** Film frames are dark and framed for the film, not for a phone feed. Write `thumb/episode.json` in the episode folder: one `stage` shot per option, `place` `blank` with `top`, `bottom` and `floorColor` set to the colour, a `glow` in `layer: back` behind Kit, `look` `{"a": 0, "vign": 0.55}`, and a raw camera near `[0, 655, 400, 2.3, 0]` with Kit at x 680, scale 1. Copy `episodes/ep01-just-one-more/thumb/`. Check it with `studio.py check`.
4. **Make them.** `python3 scripts/thumbnail.py <ep>/thumb --text "Just One More" --at dark --at darker`. The lettering is the film's own end card: Patrick Hand in Title Case, the last word big and amber, the amber line with its dot underneath, a soft shadow and **no black outline, no all-caps**. The user found the outlined capitals out of step with the film. If you use a film frame, add `--pool 150` to shade it behind the text.
5. **Pick.** Open `thumbnails/sheet.jpg` and judge only the small size: can you read the words, see Vil's grin, name Kit's feeling and name the object in under a second? Text must never cover a face. Put it next to the last episode's thumbnail too; they should look like one channel but not the same video. Choose the winner yourself and say why in one line.
6. **Judge it later on real numbers.** YouTube says videos under a week old or under 100 views swing widely, and that half of all channels sit between 2 % and 10 % click-through. Don't call a thumbnail a failure before then, and change one thing at a time (thumbnail or title) so you know what helped.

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
