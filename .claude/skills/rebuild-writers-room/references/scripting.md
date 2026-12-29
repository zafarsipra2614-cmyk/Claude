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

If the total passes 5:00, cut struggle beats first (two strong ones beat four average ones), then shorten the fight. Never cut the low point, the turn or the payoff. **Never make a beat faster to save time: cut a beat instead.**

## Pacing: a cinematic story, not a montage (the user's rule)

The film is a short documentary-style story the viewer can follow without effort, and it has to hit them. That needs room to breathe.

- **Few shots, long holds.** About 12 to 16 story shots for a 4-minute film (the proof montage and the fight each count as one). A story shot holds 8 to 15 seconds, and a close-up of a small act holds at least 4. Only the proof montage cuts faster (4 to 6 s a shot, never under 3).
- **One idea per shot.** Each shot shows one thing happening. If a viewer couldn't say in five words what just happened, the shot is doing too much or is too short.
- **Let the picture land before words.** Every shot opens with 1.5 to 2.5 s of picture before any line or caption, and a line leaves at least 1.5 s of picture after it before the cut.
- **Silence is a tool.** At least three moments with no words at all: the low point (5 s or more), the decision, and the last breath before the end card. Music can drop out entirely for one of them.
- **Vil speaks slowly and rarely.** One line per shot at most, with a pause on both sides. He is calm and certain, never hurried.
- **Soft transitions.** Fades and slow dissolves between chapters; hard cuts only inside a scene or in the montage. Whips and glitches are for Vil's attacks only, at most twice per film.
- **Slow camera.** Push-ins and pans take the whole shot (8 s or more), never a quick zoom. A still camera is the default.
- **Walks are real walks.** A walk crosses a natural distance for its time (about 70 to 110 px/s at scale 1, about 1.5 to 2 steps a second). Don't push Kit across the frame to save time: give the walk the time or cut it. `studio.py check` warns when a walk would shuffle, scurry or go backwards; fix every walk warning.
- **The story reads with the sound off.** Light, place and Kit's body carry the story; words only deepen it.

## Heart: a person before a habit (the user's rule)

The user asked for more heartfelt storytelling. Settle these before writing any beat.

1. **Open on what Kit wants, or who he wants it for.** The habit only matters because it stands in the way of that.
2. **One object carries the film.** Something Kit can hold, seen at least four times. It means something different each time, so the viewer reads the story from it.
3. **Failure repeats in the same frame, shorter each time.** Repetition shows the time slipping away without a caption saying so.
4. **Vil is at his kindest when Kit is at his lowest.** Comfort is why Kit stays. An insult is easy to refuse.
5. **Show the hurt; never name it.** If a caption says what Kit feels, replace it with something he does or can't do ("She'd hear it in my voice.", not "I was ashamed.").
6. **The turn makes the plan smaller.** Kit doesn't become stronger. He asks less of himself and starts now. Vil comes along at first.
7. **Let him fail once more after the turn.** What changed is how he comes back.
8. **Picture first, then Vil (the user's rule).** Show the moment, then let Vil speak over it. He never tells the viewer something they haven't just seen, and never narrates backstory. This includes the hook: open on 4 to 6 s of wordless picture that tells the story by itself, then his first line. Put the second he comes in beside each hook line.
9. **Fewer words.** Aim for 12 or fewer lines from Vil. If the picture says it, cut the line.

## The buildup every episode shares (the user's rule)

Every video tells the same kind of story, in this order:

1. **Vil tries to stop Kit.**
2. **Kit follows his lead.** Show him doing what Vil says, and what it costs.
3. **Kit looks around at the world and realizes.** He sees something true out there with his own eyes. Nobody explains it to him.
4. **He takes action.** One small step.
5. **He puts in effort,** and the viewer sees how hard it is.
6. **That effort makes him so strong that Vil is defeated.** The win comes from the work, not from a trick or a lucky blow.

**Never repeat the final confrontation.** Each episode gets its own place, its own way for Vil to push back and its own way for him to lose, grown from that episode's excuse. Before staging it, read the endings of the earlier episodes and choose something none of them did. Used so far:
- Ep. 1: a fight in Vil's red world.
- Ep. 2: at Kit's own table. Vil pushes with his whole weight, can't move him, and shrinks until the morning light takes him.

A strong way to show the strength: stage one moment twice. Early on, Vil stops Kit with one hand. Near the end he tries the same thing, and Kit doesn't move.

## How to make it motivating

Motivation is an emotional curve, not a speech. Build it in this order.

1. **Recognition in 10 seconds.** Open on a moment the viewer has lived, with a time, an object or a number in it ("1:50 am. Just one more video."). Specific beats general every time.
2. **The cost has to hurt.** At least one struggle beat costs Kit something he loves (a person, a dream, a chance), not just time. Time lost is a fact; a dream lost is a feeling.
3. **Let the low point breathe.** Rock bottom gets 3 to 5 seconds of near silence with no words over it, one light source, the camera still. Viewers need room to feel it themselves. This is where they decide whether to keep watching.
4. **The turn is a choice, and it is Kit's.** No mentor, no lucky break, no speech. He looks at the world around him, sees something small and true (someone laying one brick, a runner, a photo), and he decides. His caption is two or three words.
5. **The action is small and shown up close.** A finger on the switch, laces pulled tight, a pen touching paper. Slow the cut down here: the smallest act gets the biggest framing.
6. **Show the work, and show it being hard.** Between the turn and the win, give 4 to 6 short beats of Kit actually doing the work (running, jump rope, curls, the heavy bag, studying with the phone face down), each 6 to 9 s with a DAY card. At least two of them show him struggling: he stops, doubts, wipes his brow or catches his breath, then starts again. At least one shows the old pull (the phone lights up, Vil whispers) and Kit ignoring it. The viewer must feel the bricks stacking and believe the change was earned.
7. **The shadow fights back right before the win, short and crisp, and differently in every episode.** One lure, one refusal, one defeat: about 30 to 40 seconds in total, with no long brawl and no melodrama. It doesn't need a punch or a red world (see the buildup above). Kit wins because of the effort we have watched. An easy win motivates no one, and an overlong one bores.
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
- **The shadow's face acts.** Key Vil's mood on every story beat, never one mood for a whole shot: he sneers while he lies, grins when Kit gives in, tenses when Kit looks at his dreams, flinches into anger when Kit resists, looks hurt when refused, and is scared at the end. Keep his head in frame whenever he is in the shot.
- **Vil's body.** Show him whole, head to feet, on straight legs. Only a close-up on Kit's face or a shot over Vil's shoulder may crop him.
- **The shadow.** It grows while Kit waits and shrinks as he acts. Soft voice throughout; at most one raised line per film, and usually none. At the end it whispers the excuse it wore.
- **Sound.** Name the music mood per movement, and mark the one silence.

## Steps

1. **Hooks.** Design the wordless opening picture first. Then write five cold-open lines that land on what it has just shown, put them in `hooks.txt`, and run `python3 ../yt-script/hookscore.py hooks.txt`. **The highest score wins. This is the user's rule.** Only if two lines tie does fit with the picture break the tie. Do not overrule the scorer on taste. If the winner runs long, make sure the cold open gives it time (a line of up to about 4 s fits the 9 s `cold` scene).
2. **Energy curve and beats.** Fit the runtime budget. One line per beat: where Kit is, what he is doing, what it costs him. If a place or prop isn't in the library, mark it `[NEW: ...]` and either use the nearest honest alternative or tell the user it needs building.
3. **Words.** The shadow's lines (2 to 8 words, second person), Kit's captions (first person, at most 46 characters, about one a minute), and the closing caption.
4. **Direction.** Fill the direction column for every beat using the section above.
5. **Motivation check.** Answer each with yes or no. Any "no" is rewritten before moving on.
   - Does the film open on a want or a person, and does one object carry it?
   - Is the hurt shown, with no caption naming the feeling?
   - Has the picture shown it before each of Vil's lines, and does the story make sense with his voice off?
   - Would the viewer recognise their own night in the first 10 seconds?
   - Does at least one struggle beat cost Kit something he loves?
   - Is there a silent low point of 3 seconds or more?
   - Is the turn Kit's own choice, with no rescuer?
   - Is the action small enough to do tonight, and shown close?
   - Does the proof visibly escalate, with the music building?
   - Does the story follow the shared buildup, with Kit following Vil first and realizing by looking at the world?
   - Does Vil fight back just before the win, in under 40 seconds, in a way no earlier episode used?
   - Does Kit visibly work for the change, struggling at least twice, before the win?
   - Does Vil's expression change on every beat, with his head in frame?
   - Pacing: 16 story shots or fewer, story shots of 8 s or more, three wordless moments, and no walk warnings from `studio.py check`?
   - Is the last caption under eight words, present tense, and not a lecture?
   - Is the total 5:00 or under?
6. **Shorts.** Mark 2 or 3 moments that work with no context: one exchange between Kit and the shadow with a turn in it, 20 to 50 seconds, ending on a line that lands alone. Give each its start and end beat and its own first line. shadow-studio renders Shorts as their own vertical episode (`"format": "vertical"`).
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
