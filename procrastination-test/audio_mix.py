# Score + sound design + narration -> audio/mix.wav, and captions -> subtitles.srt
# Everything here is synthesized from scratch (no samples), so the music is original and royalty-free.
import json, math, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
tl = json.load(open("timeline.json")); L = {l["scene"]: l for l in tl["lines"]}
T = tl["total"]; N = int(T * SR) + SR * 3
rng = np.random.default_rng(3)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
at = lambda s: int(s * SR)

def lp(x, hz): return sosfilt(butter(2, hz, "low", fs=SR, output="sos"), x)
def hp(x, hz): return sosfilt(butter(2, hz, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def put(buf, sig, t0, g=1.0):
    s = at(t0); e = min(len(buf), s + len(sig))
    if e > s: buf[s:e] += sig[:e - s] * g
def reverb(x, secs=2.8, wet=.35, bright=5000):
    n = int(secs * SR); tt = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-tt * 6.9 / secs); ir = lp(ir, bright); ir[:int(.012 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
    return x * (1 - wet) + fftconvolve(x, ir)[:len(x)] * wet

# ---------- instruments ----------
def piano(m, dur=4.0, vel=.6):
    n = int(dur * SR); t = np.arange(n) / SR; fr = f(m); out = np.zeros(n)
    for h in range(1, 9):
        fh = fr * h * math.sqrt(1 + .00035 * h * h)
        if fh > 9000: break
        out += np.sin(2 * np.pi * fh * t + rng.random() * 6) * (1 / h ** 1.25) * np.exp(-t * (.55 + .45 * h) * (fr / 260) ** .3)
    out *= np.minimum(1, t / .004) * vel
    return out
def strings(ms, dur, att=1.5, rel=1.5, g=.12):
    n = int(dur * SR); t = np.arange(n) / SR; out = np.zeros(n)
    env = np.minimum(1, t / att) * np.clip((dur - t) / rel, 0, 1)
    for m in ms:
        for det in (-.07, 0, .06):
            fr = f(m + det); vib = 1 + .003 * np.sin(2 * np.pi * 5.2 * t + rng.random() * 6)
            ph = 2 * np.pi * np.cumsum(fr * vib) / SR
            for h in range(1, 7): out += np.sin(h * ph) / h ** 1.6
    return lp(out * env, 2600) * g / len(ms)
def drone(m, dur, g=.08):
    n = int(dur * SR); t = np.arange(n) / SR
    env = np.minimum(1, t / 2.5) * np.clip((dur - t) / 2, 0, 1)
    x = sum(np.sin(2 * np.pi * f(m) * h * t * (1 + .0007 * h)) / h ** 2 for h in range(1, 5)) * (1 + .15 * np.sin(2 * np.pi * .18 * t))
    return x * env * g

music = np.zeros(N); sfx = np.zeros(N)

# 0 - 9.3  night: low A drone, sparse lonely piano
put(music, drone(33, 10.0, .07), 0)
for t0, m, v in [(0.6, 57, .38), (2.2, 64, .3), (3.5, 60, .32), (5.3, 57, .36), (6.6, 69, .22), (7.3, 64, .28)]:
    put(music, piano(m, 4.5, v), t0)
put(music, strings([45, 52], 5.0, 2.0, 2.0, .05), 5.0)

# 9.3 - 16.2  time-lapse: driving piano eighths over Am F C G, speeding with the days
tl0, tl1 = L["timelapse"]["s0"], L["timelapse"]["s1"]
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
t0, k = tl0, 0
while t0 < tl1 - .05:
    u = (t0 - tl0) / (tl1 - tl0); step = .34 - .17 * math.sin(math.pi * u) ** 1.2      # rushes in the middle, eases out
    ch = chords[int((t0 - tl0) / 1.7) % 4]; m = ch[k % 3] + (12 if k % 6 >= 3 else 0)
    put(music, piano(m, 1.6, .2 + .14 * math.sin(math.pi * u)), t0); t0 += step; k += 1
for i, ch in enumerate(chords * 2):
    s = tl0 + i * 1.7
    if s < tl1: put(music, strings([c - 12 for c in ch], 2.3, .5, .8, .07), s); put(music, piano(ch[0] - 24, 2.5, .3), s)
# clock ticks that accelerate, and calendar page flips once per day
D0, D1 = .985, 36.2
def eio(k): k = min(1, max(0, k)); return 4 * k ** 3 if k < .5 else 1 - (-2 * k + 2) ** 3 / 2
def days(t): return D0 + (D1 - D0) * eio((t - tl0) / (tl1 - tl0))
def tick():
    n = int(.03 * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 2500) * np.exp(-t / .004) * .5 + np.sin(2 * np.pi * 3100 * t) * np.exp(-t / .01) * .15
def flick(g=1):
    n = int(.12 * SR); t = np.arange(n) / SR
    return bp(rng.standard_normal(n), 1200, 7000) * np.exp(-t / .03) * np.minimum(1, t / .006) * .35 * g
t0 = tl0
while t0 < tl1:
    put(sfx, tick(), t0, .55); t0 += max(.07, .5 - .43 * math.sin(math.pi * min(1, (t0 - tl0) / (tl1 - tl0))))
prev = math.floor(days(tl0))
for i in range(at(tl0), at(tl1), 48):
    t = i / SR; d = math.floor(days(t))
    if d != prev:
        speed = abs(days(t + .01) - days(t - .01)) / .02
        put(sfx, flick(1 / (1 + speed / 3)), t); prev = d
# a fluttering paper whir at peak speed
n = at(tl1) - at(tl0); tt = np.arange(n) / SR; u = tt / (tl1 - tl0)
put(sfx, bp(rng.standard_normal(n), 1500, 6000) * (np.sin(np.pi * u) ** 3) * (1 + .5 * np.sin(2 * np.pi * 14 * tt)) * .05, tl0)

# whoosh into the time-lapse
def whoosh(dur=1.1, up=True):
    n = int(dur * SR); t = np.arange(n) / SR; x = rng.standard_normal(n); out = np.zeros(n)
    for j in range(0, n, 2400):
        k = j / n; c = 300 + (k if up else 1 - k) * 3500
        seg = bp(x[j:j + 2400 + 600], c * .6, min(c * 1.6, 20000))[:min(2400, n - j)]; out[j:j + len(seg)] = seg
    return out * np.sin(np.pi * t / dur) ** 2 * .35
put(sfx, whoosh(1.0), tl0 - .7)

# 16.2 - 20.6  dawn: everything settles; warm F major -> C swell with a high shimmer as the sun rises
d0, d1 = L["dawn"]["s0"], L["dawn"]["s1"]
put(music, strings([53, 57, 60, 65], 3.0, 1.2, 1.4, .1), d0 - .1)
put(music, strings([48, 55, 60, 64], 3.2, 1.0, 1.6, .12), d0 + 2.2)
for t0, m in [(d0 + .2, 72), (d0 + 1.2, 76), (d0 + 2.4, 79), (d0 + 3.2, 76)]: put(music, piano(m, 3.5, .2), t0)
n = int(4 * SR); tt = np.arange(n) / SR
put(sfx, sum(np.sin(2 * np.pi * f(m) * tt) for m in (88, 91, 95)) * np.sin(np.pi * tt / 4) ** 2 * .012, d0 + .6)

# 20.6 - 26.0  card: almost nothing - a low cello and two piano notes, room for the words
c0 = L["card"]["s0"]
put(music, strings([45, 52], 5.4, 1.5, 1.6, .07), c0)
put(music, piano(45, 5, .35), c0 + .5); put(music, piano(64, 4, .22), L["card"]["words"][4]["t0"])

# 26.0 - 31.0  rise: phone thunk, then the lift on "and started"
r = L["rise"]; w = r["words"]
def thunk():
    n = int(.4 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 85 * t) * np.exp(-t / .07) * .5 + lp(rng.standard_normal(n), 900) * np.exp(-t / .02) * .4
put(sfx, thunk(), w[5]["t1"] + .05)
cloth = lp(rng.standard_normal(int(.7 * SR)), 2500) * np.sin(np.pi * np.arange(int(.7 * SR)) / int(.7 * SR)) * .08
put(sfx, cloth, w[6]["t0"] + .1)
put(music, strings([45, 52, 57], 2.6, 1.0, 1.2, .06), r["s0"])
lift = w[6]["t0"]
put(music, strings([48, 55, 60, 64, 67], 4.5, 1.6, 2.0, .16), lift)
put(music, strings([36, 43], 4.5, 1.8, 2.0, .12), lift)
for i, m in enumerate([60, 64, 67, 72, 76]): put(music, piano(m, 3.5, .22), lift + .25 + i * .22)

# 31.0 - title: deep boom, final chord rings out
ti = tl["title"][0]
n = int(4 * SR); tt = np.arange(n) / SR
boom = np.sin(2 * np.pi * np.cumsum(55 * np.exp(-tt / 1.2) + 30) / SR) * np.exp(-tt / 1.1) * .9 + lp(rng.standard_normal(n), 300) * np.exp(-tt / .25) * .5
put(sfx, boom, ti + .15)
for m in (36, 48, 55, 60, 64, 74): put(music, piano(m, 4.5, .3 if m > 40 else .4), ti + .15)
put(music, strings([48, 55, 64, 72], 4.2, .4, 2.4, .1), ti + .15)

# room tone throughout (quiet hum + air)
music += lp(rng.standard_normal(N), 400) * .004

# ---------- narration ----------
voice = np.zeros(N)
for l in tl["lines"]:
    a, sr = sf.read(f"audio/line{l['i']:02d}.wav"); assert sr == SR
    put(voice, a, l["v0"])
voice = hp(voice, 70); voice = voice / np.max(np.abs(voice)) * .85
voice = reverb(voice, 1.6, .12, 6000)

# ---------- mix: music + sfx share a bus, ducked under the voice ----------
bed = reverb(music, 3.2, .38, 5500) + reverb(sfx, 1.4, .18, 8000)
env = np.convolve(np.abs(voice) > .02, np.ones(int(.35 * SR)) / int(.35 * SR), mode="same")
bed *= 1 - .5 * np.clip(env * 3, 0, 1)
bed = bed / np.max(np.abs(bed)) * .55
mix = voice + bed
t = np.arange(N) / SR
mix *= np.clip((T + .6 - t) / 1.0, 0, 1)      # tail fades at the very end
mix = mix[:int(T * SR)]
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.15) * .95
sf.write("audio/mix.wav", mix, SR, subtype="PCM_24")
print("mix", round(len(mix) / SR, 2), "s")

# ---------- captions: up to 7 words per card, timed on the real word boundaries ----------
def ts(x): return f"{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(round(x % 1 * 1000)) % 1000:03d}"
srt, k = [], 1
for l in tl["lines"]:
    ws = l["words"]; groups = []; cur = []
    for wd in ws:
        cur.append(wd)
        if len(cur) == 7 or (len(cur) >= 3 and wd is not ws[-1] and l["say"].split()[ws.index(wd)][-1] in ".,"): groups.append(cur); cur = []
    if cur: groups.append(cur)
    words = l["say"].split()
    for gi, g in enumerate(groups):
        i0 = ws.index(g[0]); text = " ".join(words[i0:i0 + len(g)])
        end = g[-1]["t1"] + .25
        if gi + 1 < len(groups): end = min(end, groups[gi + 1][0]["t0"] - .02)
        srt.append(f"{k}\n{ts(g[0]['t0'])} --> {ts(end)}\n{text}\n"); k += 1
open("subtitles.srt", "w").write("\n".join(srt))
print("captions", k - 1)
