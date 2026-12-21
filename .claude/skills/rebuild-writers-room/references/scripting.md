# Script and direction: from the brief to a film that moves people

You are the writer and the director. The script is written in shadow-studio's terms so it drops straight into its shot list, and the direction column tells shadow-studio how every beat should look and feel. Read `../../shadow-studio/references/script-guide.md` for the shadow's voice and Kit's caption rules, and `../../shadow-studio/references/library.md` for what can be shown.

## The runtime budget (5:00 or under, always)

| channel movement | shadow-studio beats | budget |
|---|---|---|
| Hook | cold open | 0:05 to 0:10 |
| Struggle | the loop, the weight, rock bottom | 1:30 to 2:00 |
| Realisation | the turn | 0:20 to 0:35 |
| One small action | proof (DAY cards), the fight if any, payoff | 1:20 to 2:00 |
| End | end card: title, motivating line, THE REBUILD | 0:05 |

If the total passes 5:00, cut struggle beats first (two strong ones beat four average ones), then shorten the fight. Never cut the low point, the turn or the payoff.

## How to make it motivating

Motivation is an emotional curve, not a speech. Build it in this order.

1. **Recognition in 10 seconds.** Open on a moment the viewer has lived, with a time, an object or a number in it ("1:50 am. Just one more video."). Specific beats general every time.
2. **The cost has to hurt.** At least one struggle beat costs Kit something he loves (a person, a dream, a chance), not just time. Time lost is a fact; a dream lost is a feeling.
3. **Let the low point breathe.** Rock bottom gets 3 to 5 seconds of near silence with no words over it, one light source, the camera still. Viewers need room to feel it themselves. This is where they decide whether to keep watching.
4. **The turn is a choice, and it is Kit's.** No mentor, no lucky break, no speech. Something small reminds him who he wanted to be (the old notebook, a photo, a sunrise), and he decides. His caption is two or three words.
5. **The action is small and shown up close.** A finger on the switch, laces pulled tight, a pen touching paper. Slow the cut down here: the smallest act gets the biggest framing.
6. **Proof escalates.** DAY cards with growing numbers; each montage shot a little shorter than the one before; the music builds under them. The viewer must feel the bricks stacking.
7. **The shadow fights back right before the win, short and crisp.** One lure, one refusal, one blow: about 30 to 40 seconds in total, with no long brawl and no melodrama. Kit refuses and the win costs him effort. An easy win motivates no one, and an overlong one bores.
8. **Pay off on the person, not the trophy.** End the win on Kit's face and breath at the finish or the hilltop, light fully warm.
9. **The last caption is something the viewer can say to themselves.** Present tense, under eight words ("Later never comes." / "So I started now."). Then two seconds of silence and the end card, whose motivating line turns Kit's lesson into one command for the viewer ("Switch it off. Start now."). Never repeat the last caption word for word.

**Energy curve.** Sketch it before writing lines: the lowest point at 35 to 55 % of the runtime (earlier when there is a fight to fit in), the decision just after, the hardest fight around 75 %, and the highest point in the last 10 %. Music follows it (shadow-studio moods: cold, loop, weight, bottom or silence, turn, build, fight, triumph).

**What kills motivation:** a narrator explaining the lesson, the shadow being too easy to beat, more than one small action, a win with no struggle shown, a final line that lectures ("You need to stop procrastinating"), shouting, guilt.

## Direction: how each beat should look

You direct through shadow-studio's library. **Build every beat as a free `stage` shot** (place, actors, poses, props, camera keys) designed for this film. Do not reuse the built-in signature scenes: the user made those, and each episode should look freshly directed. For every beat, choose:

- **Framing.** Wide for loneliness and the weight; close or face for the decision and the small action; two-shot when the shadow talks to Kit; full for the payoff so the body language reads.
- **Light.** Struggle in night and phone glow, the low point in one beam in darkness, the turn at first light, the payoff in full warm dawn or sunset. Light is the chapter marker.
- **Camera.** Still when Kit is stuck. A slow push-in at the realisation. Movement only once Kit moves (follow on walks and runs). Every move needs a story reason (shadow-studio's hard rule).
- **Kit's pose.** Standing, walking, running or sitting upright. Never kneeling, crouching or hunched over (no `pushup`, `crouch`, `crouchTie`, `cower`, `sitFloor`, and avoid `sitDesk`, which leans forward). At his lowest he stands still in the light.
- **Kit's feel.** Name the feel for each beat (tired, guilty, hollow, crying, determined, fierce, relief, proud). It should change at the turn, never before.
- **The shadow.** It grows while Kit waits and shrinks as he acts. Soft voice throughout; at most one raised line per film, and usually none. It breaks apart whispering the excuse it wore.
- **Sound.** Name the music mood per movement, and mark the one silence.

## Steps

1. **Hooks.** Write five cold-open lines that work over the opening picture, put them in `hooks.txt`, and run `python3 ../yt-script/hookscore.py hooks.txt`. **The highest score wins. This is the user's rule.** Only if two lines tie does fit with the picture break the tie. Do not overrule the scorer on taste. If the winner runs long, make sure the cold open gives it time (a line of up to about 4 s fits the 9 s `cold` scene).
2. **Energy curve and beats.** Fit the runtime budget. One line per beat: where Kit is, what he is doing, what it costs him. If a place or prop isn't in the library, mark it `[NEW: ...]` and either use the nearest honest alternative or tell the user it needs building.
3. **Words.** The shadow's lines (2 to 8 words, second person), Kit's captions (first person, at most 46 characters, about one a minute), and the closing caption.
4. **Direction.** Fill the direction column for every beat using the section above.
5. **Motivation check.** Answer each with yes or no. Any "no" is rewritten before moving on.
   - Would the viewer recognise their own night in the first 10 seconds?
   - Does at least one struggle beat cost Kit something he loves?
   - Is there a silent low point of 3 seconds or more?
   - Is the turn Kit's own choice, with no rescuer?
   - Is the action small enough to do tonight, and shown close?
   - Does the proof visibly escalate, with the music building?
   - Does Vil fight back just before the win, in under 40 seconds?
   - Is the last caption under eight words, present tense, and not a lecture?
   - Is the total 5:00 or under?
6. **Shorts.** Mark 2 or 3 moments that work with no context: one exchange between Kit and the shadow with a turn in it, 20 to 50 seconds, ending on a line that lands alone. Give each its start and end beat and its own first line. shadow-studio renders 16:9, so note that Shorts need a 9:16 reframe.
7. **Originality pass.** Reread against `channel.md`. Any line that sounds like a famous speech or another channel's catchphrase gets rewritten.

## script.md

```markdown
# Ep. N: <title draft>   (theme, m:ss)
Shadow: <name>   Small action: <...>

## Hook
"<line>" (score): the highest score
Also tried: "<line>" (score), ...

## Energy curve
Low point at m:ss (xx %), decision at m:ss, peak at m:ss (xx %).

## Script
| # | movement | beat (picture) | direction (framing, light, camera, feel, music) | shadow says | Kit's caption | secs |
|---|---|---|---|---|---|---|
| 1 | Hook | ... | ... | "..." | | 9 |
...
| n | End | End card: <title> / <motivating line> / THE REBUILD | finale | | | 5 |
Total: m:ss

## Motivation check
All yes (or what was rewritten).

## Shorts
| short | beats | first line | length |
|---|---|---|---|

## Needs building
- [NEW: ...] or "nothing"
```

Then hand it to `shadow-studio` and carry on.
