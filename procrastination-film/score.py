# Original score + sound design + villain voice -> audio/mix.wav (stereo 48 kHz). Everything is synthesized here.
import json, math, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, oaconvolve

SR = 48000
C = json.load(open("cues.json")); VD = json.load(open("audio/vo.json"))
T = C["total"]; N = int((T + 4) * SR)
rng = np.random.default_rng(7)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
music = np.zeros((2, N), np.float32); sfx = np.zeros((2, N), np.float32); vo = np.zeros((2, N), np.float32)

def bq(x, kind, fr, order=2): return sosfilt(butter(order, fr, kind, fs=SR, output="sos"), x)
def put(bus, sig, t, g=1.0, pan=0.0):
    s = int(t * SR); e = min(N, s + len(sig))
    if e <= s or s < 0: return
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    bus[0, s:e] += (sig[:e - s] * g * l * 1.414).astype(np.float32); bus[1, s:e] += (sig[:e - s] * g * r * 1.414).astype(np.float32)
def tt(d): return np.arange(int(d * SR)) / SR
def env(d, a=.01, r=.3):
    t = tt(d); return np.minimum(1, t / max(a, 1e-4)) * np.clip((d - t) / max(r, 1e-4), 0, 1)
def noise(d): return rng.standard_normal(int(d * SR))

# ---------------- instruments ----------------
def piano(m, d=3.5, v=.5):
    t = tt(d); fr = f(m); x = np.zeros(len(t))
    for h in range(1, 9):
        fh = fr * h * math.sqrt(1 + .0004 * h * h)
        if fh > 10000: break
        x += np.sin(2 * np.pi * fh * t + rng.random() * 6) / h ** 1.2 * np.exp(-t * (.5 + .5 * h) * (fr / 260) ** .3)
    x += bq(noise(d), "band", [1500, 6000]) * np.exp(-t / .006) * .05
    return x * np.minimum(1, t / .004) * v
def pad(ms, d, a=1.2, r=1.5, harm=8, det=(-.08, 0, .07), vib=0, g=.1):
    t = tt(d); x = np.zeros(len(t))
    for m in ms:
        for dd in det:
            fr = f(m + dd); ph = 2 * np.pi * np.cumsum(fr * (1 + vib * np.sin(2 * np.pi * 5.1 * t + rng.random() * 6))) / SR
            for h in range(1, harm + 1): x += np.sin(h * ph) / h ** 1.15
    return x * env(d, a, r) * g / (len(ms) * len(det))
def strings(ms, d, a=1.2, r=1.6, g=.12): return bq(pad(ms, d, a, r, 7, vib=.004, g=g), "low", 3200)
def brass(ms, d, a=.06, r=.5, g=.14):
    x = pad(ms, d, a, r, 12, det=(-.05, .05), g=g); t = tt(d)
    lo, hi = bq(x, "low", 900), bq(x, "low", 3500); k = np.minimum(1, t / .25)
    return lo * (1 - k * .6) + hi * k * .9
def choir(ms, d, a=1.0, r=1.8, g=.16):
    x = pad(ms, d, a, r, 14, det=(-.1, -.03, .04, .1), vib=.005, g=1)
    y = bq(x, "band", [600, 900]) * 1.0 + bq(x, "band", [1050, 1400]) * .6 + bq(x, "band", [2400, 2900]) * .25
    return y * g + bq(noise(d), "band", [3000, 8000]) * env(d, a, r) * g * .04
def bass8(m, d=.24, v=.5):
    t = tt(d); fr = f(m); x = sum(np.sin(2 * np.pi * fr * h * t) / h for h in range(1, 9))
    return bq(x, "low", 1400) * np.exp(-t / .12) * v + np.sin(2 * np.pi * fr * t) * np.exp(-t / .2) * v * .6
def sub(m, d, v=.5): t = tt(d); return np.sin(2 * np.pi * f(m) * t) * env(d, .05, .4) * v
def kick(v=1.):
    t = tt(.5); fr = 45 + 110 * np.exp(-t * 30); return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 7) + bq(noise(.5), "high", 3000) * np.exp(-t * 200) * .3) * v
def snare(v=1.):
    t = tt(.35); return (bq(noise(.35), "band", [1500, 7000]) * np.exp(-t * 16) * .7 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * .5) * v
def hat(v=1.): t = tt(.08); return bq(noise(.08), "high", 7000) * np.exp(-t * 60) * v
def taiko(v=1., fr0=110):
    t = tt(1.4); fr = fr0 * .55 + fr0 * .45 * np.exp(-t * 12)
    return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 3.2) + bq(noise(1.4), "low", 600) * np.exp(-t * 14) * .5) * v
def crash(v=1., d=3.): t = tt(d); return bq(noise(d), "high", 4500) * np.exp(-t * 1.6) * v * .5
def braam(ms, d=2.6, v=1.):
    t = tt(d); x = np.zeros(len(t))
    for m in ms:
        for dd in (-.1, 0, .1): fr = f(m + dd); x += sum(np.sin(2 * np.pi * fr * h * t + rng.random() * 6) / h for h in range(1, 14))
    x = np.tanh(x * .35); lo, hi = bq(x, "low", 300), bq(x, "low", 2200); k = np.exp(-t * 1.5)
    return (lo * .9 + hi * k * .8) * env(d, .03, 1.2) * v
def riser(d, v=1.):
    t = tt(d); k = t / d; x = np.zeros(len(t)); n = noise(d)
    for lo, hi, w in [(200, 800, lambda k: 1 - k), (800, 3000, lambda k: np.sin(k * np.pi)), (3000, 12000, lambda k: k)]: x += bq(n, "band", [lo, hi]) * w(k)
    sw = np.sin(2 * np.pi * np.cumsum(200 * 2 ** (k * 3)) / SR) * .25
    return (x * .3 + sw) * k ** 2 * v
def boom(v=1., d=3.):
    t = tt(d); fr = 28 + 50 * np.exp(-t * 4)
    return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 1.3) + bq(noise(d), "low", 250) * np.exp(-t * 5) * .7 + bq(noise(d), "band", [800, 3000]) * np.exp(-t * 30) * .3) * v
def whoosh(d=.6, v=1., up=True):
    n = noise(d); t = tt(d); k = t / d; out = np.zeros(len(t)); seg = 2048
    for i in range(0, len(t), seg):
        c = 300 + (k[i] if up else 1 - k[i]) * 4000; out[i:i + seg] = bq(n[i:i + seg + 800], "band", [c * .6, min(c * 1.7, 20000)])[:len(out[i:i + seg])]
    return out * np.sin(np.pi * k) ** 2 * v
def heart(v=1.):
    t = tt(.6); lub = np.sin(2 * np.pi * 55 * t) * np.exp(-t * 22); dub = np.zeros(len(t)); s = int(.24 * SR); dub[s:] = np.sin(2 * np.pi * 48 * t[:len(t) - s]) * np.exp(-t[:len(t) - s] * 26) * .8
    return (lub + dub) * v
def click(v=1., fr=2500): t = tt(.03); return (bq(noise(.03), "high", fr) * np.exp(-t * 300)) * v
def thud(v=1.): t = tt(.4); return (np.sin(2 * np.pi * 80 * t) * np.exp(-t * 18) + bq(noise(.4), "low", 900) * np.exp(-t * 40) * .6) * v
def flick(v=1.): t = tt(.12); return bq(noise(.12), "band", [1200, 7000]) * np.exp(-t / .03) * np.minimum(1, t / .006) * v
def step(v=1., wet=False): t = tt(.18); x = np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30) + bq(noise(.18), "band", [300, 2500]) * np.exp(-t * 35) * .4; return (x + (bq(noise(.18), "band", [2000, 7000]) * np.exp(-t * 20) * .3 if wet else 0)) * v
def shatter(v=1., d=2.5):
    t = tt(d); x = bq(noise(d), "high", 2500) * np.exp(-t * 5) * .5
    for i in range(40):
        s = int(rng.random() * 1.6 * SR); fr = 2500 + rng.random() * 6000; L = len(t) - s; tl = t[:L]
        x[s:] += np.sin(2 * np.pi * fr * tl) * np.exp(-tl * (20 + rng.random() * 30)) * .25
    return x * v
def crowd(d, v=1.):
    t = tt(d); x = np.zeros(len(t))
    for i in range(14):
        n = bq(noise(d), "band", [300 + i * 80, 1400 + i * 120]); am = .5 + .5 * np.sin(2 * np.pi * (1 + rng.random() * 3) * t + rng.random() * 6); x += n * am
    for i in range(10):
        s = int(rng.random() * (d - 1) * SR); tl = tt(.6); fr = 1800 + 900 * np.sin(np.pi * tl / .6) + rng.random() * 400
        x[s:s + len(tl)] += np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * tl / .6) * 2
    return x * v * .08
def rainbed(d, v=1.):
    t = tt(d); x = bq(noise(d), "band", [700, 9000]) * (.8 + .2 * np.sin(2 * np.pi * .13 * t))
    for i in range(int(d * 30)):
        s = int(rng.random() * (d - .05) * SR); x[s:s + 240] += bq(noise(.005), "high", 3000)[:240] * (rng.random() * 3)
    return x * v * .12
def thunder(v=1., d=5.): t = tt(d); return (bq(noise(d), "low", 260) * np.minimum(1, t / .25) * np.exp(-t * .9) * 2 + bq(noise(d), "band", [400, 2000]) * np.exp(-t * 6) * .6) * v
def wind(d, v=1.): t = tt(d); return bq(noise(d), "band", [200, 1200]) * (.5 + .5 * np.sin(2 * np.pi * .2 * t)) * env(d, 1, 1.5) * v * .25
def shimmer(d, v=1., ms=(88, 91, 95, 100)): t = tt(d); return sum(np.sin(2 * np.pi * f(m) * t + i) for i, m in enumerate(ms)) * np.sin(np.pi * t / d) ** 2 * (1 + .3 * np.sin(2 * np.pi * 6 * t)) * v * .03
def birds(d, v=1.):
    x = np.zeros(int(d * SR))
    for i in range(int(d * 1.6)):
        s = int(rng.random() * (d - .3) * SR); tl = tt(.12 + rng.random() * .1); fr = 3000 + 1500 * np.sin(np.pi * tl / tl[-1]) + rng.random() * 800
        x[s:s + len(tl)] += np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * tl / tl[-1]) * .3
    return x * v
def alarm(d, v=1.):
    t = tt(d); sq = np.sign(np.sin(2 * np.pi * 2100 * t)) * .5; gate = ((t * 8) % 1 < .5) * ((t % 1) < .5)
    return bq(sq * gate, "low", 6000) * v * .4
def buzz(d, v=1.): t = tt(d); return (np.sin(2 * np.pi * 60 * t) + .5 * np.sin(2 * np.pi * 120 * t) + .3 * np.sin(2 * np.pi * 180 * t)) * v * .03
def glitch(d=.6, v=1.):
    x = np.zeros(int(d * SR))
    for i in range(10): s = int(rng.random() * (d - .05) * SR); L = int(.01 * SR + rng.random() * .04 * SR); x[s:s + L] += np.sign(np.sin(2 * np.pi * (200 + rng.random() * 2000) * tt(L / SR))) * .4
    return bq(x, "low", 8000) * v

# ---------------- score ----------------
CH = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'C': [48, 52, 55], 'G': [55, 59, 62], 'Dm': [50, 53, 57], 'E': [52, 56, 59],
      'D': [50, 54, 57], 'A': [57, 61, 64], 'Bm': [59, 62, 66], 'Gs': [55, 60, 62], 'Em': [52, 55, 59]}
root = lambda c: CH[c][0] - 12

# A: cold open: low drone + air
put(music, sub(33, 9.5, .5), 0); put(music, pad([45, 52], 10, 3, 2, 4, g=.08), 0)
# B: the loop, 66 bpm piano in A minor
beat = 60 / 66; prog = ['Am', 'F', 'C', 'G']
phrase = [[(0, 69, 1.4), (1, 72, 1.4), (2, 76, 1.4), (3, 74, 1.6)], [(0, 72, 1.6), (1.5, 71, 1.2), (2, 69, 2.4)], [(0, 67, 1.4), (1, 72, 1.4), (2, 71, 1.4), (3, 67, 1.6)], [(0, 69, 2.2), (2, 64, 2.6)]]
t0 = 9.0; b = 0
while t0 + b * 4 * beat < 60:
    bt = t0 + b * 4 * beat; c = prog[b % 4]
    put(music, piano(root(c), 4.5, .32), bt, 1, -.2)
    for k, m in enumerate([CH[c][0], CH[c][1], CH[c][2]]): put(music, piano(m, 2.8, .14), bt + (k + 1) * beat, 1, -.1 + k * .1)
    put(music, pad([m - 12 for m in CH[c]], 4 * beat + 1, 1.2, 1.4, 6, g=.05), bt)
    if bt >= 21:
        for (o, m, d) in phrase[b % 4]: put(music, piano(m, d + 1.5, .26), bt + o * beat, 1, .15)
    if bt >= 33: put(music, strings([m for m in CH[c]], 4 * beat + 1.2, 1.5, 1.5, g=.05), bt)
    b += 1
# mirror: tension and a sting when the reflection turns
put(music, pad([46, 57, 58], 12, 3, 1.5, 6, g=.07), 60); put(music, strings([69, 70], 8, 3, 1, g=.05), 62)
for tm, m in [(60.5, 45), (62.6, 46), (64.4, 45)]: put(music, piano(m, 4, .35), tm)
put(music, braam([33, 40], 3, .35), 65.1); put(sfx, whoosh(1.2, .5, False), 64.0)
# C: the weight: drone + sparse low piano + heartbeat
put(music, strings([38, 45], 32, 3, 3, g=.08), 72.5); put(music, pad([26, 33], 32, 3, 3, 4, g=.07), 72.5)
for tm, m in [(76, 45), (78.5, 41), (81, 40), (84, 45), (86.5, 44), (89, 45), (92, 41), (95, 40), (98, 45), (101, 44)]: put(music, piano(m, 4, .3), tm, 1, -.2)
for k in range(12): put(music, sub(33, .7, .25), 92 + k * 1.0)
put(sfx, riser(1.6, .25), 102.4)
# D: rock bottom: nearly nothing
put(music, shimmer(13, .5, (88,)), 104.5); put(music, pad([45], 14, 4, 3, 3, g=.04), 104)
for k in range(13): put(sfx, heart(.55 - k * .015), 104.6 + k * 1.08)
# E: the turn: one note, then arpeggios, strings, pulse, riser, drop
for k in range(3): put(music, piano(69, 3, .2 + k * .03), 118.3 + k * 1.1)
beat2 = .75; arp = [('Am', [57, 60, 64, 71]), ('F', [53, 57, 60, 64]), ('C', [48, 55, 60, 64]), ('G', [55, 59, 62, 67])]
for i in range(4):
    c, ns = arp[i]; bt = 121.5 + i * 6
    put(music, piano(root(c), 6, .3), bt, 1, -.2); put(music, pad([m - 12 for m in CH[c]], 6.5, 1.5, 1.5, 6, g=.05 + i * .01), bt)
    for k in range(16):
        if bt + k * .375 > 139.8: break
        put(music, piano(ns[k % 4] + (12 if (k // 4) % 2 else 0), 1.8, .14 + i * .03), bt + k * .375, 1, -.3 + (k % 4) * .2)
    if i >= 1: put(music, strings([m + 12 for m in CH[c]], 6.4, 2, 1.5, g=.05 + i * .02), bt)
put(music, pad([57, 64], 1.6, .05, 1.2, 5, g=.06), 139.9)
put(music, boom(.35), 141.4); put(music, piano(45, 3, .4), 141.4)
put(music, boom(.6), 143.9); put(music, strings([45, 52, 57], 2.4, .05, 1.2, g=.12), 143.9)
for k in range(20): put(music, piano([57, 60, 64, 69][k % 4] + 12 * (k >= 12), 1.2, .18 + k * .008), 144.4 + k * .25, 1, -.2 + (k % 4) * .15)
for k in range(40): put(music, bass8(33 if k < 16 else 29 if k < 24 else 31 if k < 32 else 33, .24, .35 + k * .006), 146 + k * .25)
put(music, strings([57, 64, 69], 10, 4, .3, g=.1), 146); put(music, choir([57, 64], 6, 3, .3, g=.1), 150)
for k in range(32): put(music, snare(.08 + k * .012), 152 + k * .125 * (1 - k * .012))
put(music, riser(4, .7), 152); put(sfx, whoosh(1.2, .5), 154.8)
# F: drop + montage: 120 bpm groove, Am F C G
B = 2.0; grp = ['Am', 'F', 'C', 'G']
def groove(t0, bars, prog, dense=1.0, bassv=.42):
    for b in range(bars):
        bt = t0 + b * B; c = prog[b % len(prog)]
        for k in range(4): put(music, kick(.8 if k % 2 == 0 else .45), bt + k * .5)
        for k in (1, 3): put(music, snare(.55), bt + k * .5)
        for k in range(8): put(music, hat(.18 if k % 2 else .28), bt + k * .25, 1, .3)
        for k in range(8): put(music, bass8(root(c) - 12 + (12 if k % 4 == 3 else 0), .22, bassv), bt + k * .25)
        put(music, strings([m + 12 for m in CH[c]], B + .3, .05, .4, g=.09 * dense), bt)
        put(music, brass([m for m in CH[c]], .6, .04, .4, g=.12 * dense), bt); put(music, brass([m for m in CH[c]], .4, .03, .3, g=.08 * dense), bt + 1.5)
        for k in range(16): put(music, piano(CH[c][k % 3] + 24, .5, .07), bt + k * .125, 1, .4 - (k % 3) * .3)
put(music, boom(1.0), 156); put(music, crash(.7), 156); put(music, braam([33, 45], 2.4, .5), 156)
groove(156, 11, grp)
put(music, choir([57, 64, 69], 22, 2, 1, g=.07), 156)
# G: the lure. Each temptation has its own sound; each refusal lands on a hit.
def musicbox(m, d=1.2, v=.2):
    t = tt(d); fr = f(m) * (1 + .006 * np.sin(2 * np.pi * 5 * t))   # detuned, warbling
    return (np.sin(2 * np.pi * np.cumsum(fr) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(fr) / SR)) * np.exp(-t * 3.2) * np.minimum(1, t / .003) * v
def ping(v=.3, fr=1800): t = tt(.25); return (np.sin(2 * np.pi * fr * t) + .5 * np.sin(2 * np.pi * fr * 1.5 * t)) * np.exp(-t * 14) * v
def laugh(d=.5, v=.3):
    t = tt(d); x = np.zeros(len(t)); n = noise(d)
    for k in range(3):
        s0 = int(k * .15 * SR); L = int(.11 * SR); seg = bq(n[s0:s0 + L], "band", [500 + k * 60, 1300]) * np.sin(np.pi * np.arange(L) / L)
        x[s0:s0 + L] += seg
    return np.tanh(x * 2) * v
def tear(v=.6): t = tt(.7); return bq(noise(.7), "band", [600, 6000]) * np.exp(-t * 4) * np.minimum(1, t / .02) * v
# void opens
put(sfx, glitch(.7, .6), 177.7); put(music, braam([33, 40], 3, .6), 178); put(sfx, thunder(.5, 6), 178.2)
put(music, pad([26, 33], 7, 3, 1, 4, g=.12), 177.5); put(music, braam([31, 38], 2.6, .5), 180.6); put(music, strings([45, 52], 3.5, .5, 1.5, g=.07), 180.6)
for k in range(4): put(sfx, heart(.35), 180.7 + k * .9)
# lure 1: the bed
put(music, pad([60, 64, 67], 7.6, 1.5, .4, 5, g=.06), 184)
mb = [76, 79, 84, 79, 77, 76, 74, 72, 74, 76, 72, 67]
for k, m in enumerate(mb):
    if 184.3 + k * .58 < 191.2: put(music, musicbox(m, 1.4, .22), 184.3 + k * .58, 1, .2)
for k in range(4): put(music, musicbox(48 + [0, 7, 4, 7][k], 2.2, .12), 184.3 + k * 1.74, 1, -.2)
put(sfx, tear(.8), C["beats"]["tear"]); put(music, boom(.6), C["beats"]["tear"]); put(music, pad([33, 34], 2.8, .2, 1, 4, g=.08), C["beats"]["tear"])
# lure 2: the feed
for k in range(28):
    tm = 194.2 + k * .23 + rng.random() * .12
    if tm < 200.5: put(sfx, ping(.18 + rng.random() * .1, [1760, 2093, 2349, 2637][k % 4]), tm, 1, rng.random() * 1.6 - .8)
for k in range(48):
    if 194 + k * .125 < 200.5: put(music, bass8(69 + [0, 3, 7, 10, 12, 10, 7, 3][k % 8], .12, .12), 194 + k * .125, 1, .3)
put(sfx, whoosh(.3, .6), 200.3); put(music, boom(.6), C["beats"]["fist"]); put(music, braam([33, 40], 1.6, .4), C["beats"]["fist"])
put(sfx, shatter(.6, 1.6), C["beats"]["crack"]); put(music, pad([33, 40], 2.6, .1, 1.2, 4, g=.08), C["beats"]["crack"])
# lure 3: the doubt
put(music, choir([58, 59, 60, 61], 6, 1, 1, g=.12), 204); put(music, pad([34, 35], 6, .5, 1, 5, g=.08), 204)
for k in range(10): put(sfx, laugh(.5, .22), 204.3 + k * .55 + rng.random() * .2, 1, rng.random() * 1.4 - .7)
put(music, strings([57, 60, 64], 2.2, 1.6, .2, g=.08), 208.2); put(music, strings([60, 64, 67, 72], 3.5, .4, 2, g=.12), C["beats"]["rise"])
put(sfx, whoosh(1.2, .5), C["beats"]["burn"] - .4); put(music, boom(.5), C["beats"]["burn"])
for k in range(40): put(sfx, click(.06, 3000), C["beats"]["burn"] + rng.random() * 3)
# lure 4: the mirror: almost nothing
put(music, strings([45, 52], 8, 2, 2, g=.05), 214.2)
for tm, m in [(214.6, 57), (217.4, 52), (219.8, 57)]: put(music, piano(m, 4, .2), tm, 1, -.1)
# the rage
roar = C["beats"]["roar"]
put(music, braam([28, 35, 40], 3.5, 1.0), roar); put(music, boom(1.0), roar); put(music, choir([52, 57, 60], 5, .1, 2, g=.2), roar); put(music, crash(.7), roar)
fpat = [0, .75, 1.5, 2, 2.5, 3, 3.5]
for b in range(6):
    bt = 222.6 + b * B
    for k in fpat: put(music, taiko(.65 if k in (0, 2) else .35, 95 if k in (0, 2) else 140), bt + k * .5, 1, -.3 + (k % 1.5) * .4)
    c = ['Dm', 'Am', 'F', 'E'][b % 4]; put(music, strings([m + 12 for m in CH[c]], B + .2, .3, .4, g=.11), bt); put(music, brass(CH[c], .5, .04, .3, g=.12), bt)
    for k in range(8): put(music, bass8(root(c) - 12, .22, .38), bt + k * .25)
put(sfx, whoosh(.8, .8, False), 223.8); put(sfx, whoosh(.6, .5), 224.2)
for tm in (226.0, 226.4, 226.9, 227.4, 227.9, 228.3): put(sfx, thud(.7), tm); put(sfx, bq(noise(.3), "band", [300, 2000]) * np.exp(-tt(.3) * 10) * .4, tm)
put(music, boom(1.0), C["beats"]["slam"]); put(sfx, thud(1.0), C["beats"]["slam"]); put(music, braam([28, 35], 2, .6), C["beats"]["slam"])
put(music, strings([57, 64, 69, 72], 2.6, 1.6, .2, g=.12), 231.4)
for tm in (231.6, 232.4, 233.2): put(sfx, whoosh(.4, .4), tm)
# gathering: the music falls to a heartbeat and one rising tone
put(sfx, thud(.8), 234.5)
for k in range(11): put(sfx, heart(.5 + k * .03), 234.8 + k * (.95 - k * .03))
tg = tt(10.2); put(music, np.sin(2 * np.pi * np.cumsum(180 * 2 ** (tg / 10.2 * 2.2)) / SR) * (tg / 10.2) ** 1.5 * .14, 234.2)
put(music, choir([57, 64], 10, 6, .2, g=.08), 234.2); put(music, riser(3.4, .7), 241.0)
# one blow: silence, then the biggest hit in the film
blow, hit = C["beats"]["blow"], C["beats"]["impact"]
put(sfx, whoosh(.5, .9), blow - .5)
put(music, boom(1.5, 4), hit); put(music, crash(1.0, 4), hit); put(music, braam([24, 36, 43], 3, .8), hit); put(sfx, thud(1.2), hit)
for k in range(14): put(sfx, np.sin(2 * np.pi * (1200 + k * 180) * tt(.25)) * np.exp(-tt(.25) * 9) * .05, hit + .3 + k * .13)
# shatter
blast = C["beats"]["shatter"]
put(music, boom(1.3, 4), blast); put(music, crash(1.0, 4), blast); put(sfx, shatter(1.0), blast + .02); put(music, braam([24, 36, 43], 3.5, .7), blast)
put(music, choir([48, 55, 60, 64, 67], 5.5, .05, 3, g=.2), blast + .05); put(music, strings([60, 64, 67, 72], 5.5, .05, 3, g=.12), blast + .05)
# H: aftermath: peace, the motif turns major
A = 250.0
put(music, strings([48, 55, 64], 10, 2.5, 2.5, g=.07), A + .5); put(music, shimmer(8, .8), A + .5)
for (o, m) in [(0, 64), (.9, 67), (1.8, 72), (2.7, 71), (4.2, 69), (5.1, 67), (6.0, 64)]: put(music, piano(m, 3.5, .24), A + 2.2 + o, 1, .1)
put(music, piano(48, 6, .3), A + 2.2); put(music, piano(53, 5, .25), A + 6)
put(sfx, whoosh(1.4, .35), A + 7.4)
# I: triumph in C, lifting to D at the hilltop
TR = 260.0
tri = ['C', 'G', 'Am', 'F']; mel = [[(0, 76), (.5, 79), (1.0, 84), (1.5, 83)], [(0, 81), (.5, 79), (1.0, 76)], [(0, 79), (.5, 84), (1.0, 83), (1.5, 79)], [(0, 81), (1.0, 76)]]
put(music, boom(.8), TR); put(music, crash(.6), TR)
for b in range(10):
    bt = TR + b * B; lift = 2 if bt >= TR + 14 else 0
    c = tri[b % 4]; ms = [m + lift for m in CH[c]]
    for k in range(4): put(music, kick(.85 if k % 2 == 0 else .5), bt + k * .5)
    for k in (1, 3): put(music, snare(.6), bt + k * .5)
    for k in range(8): put(music, hat(.2 if k % 2 else .3), bt + k * .25, 1, .3)
    for k in range(8): put(music, bass8(ms[0] - 24 + (12 if k % 4 == 3 else 0), .22, .45), bt + k * .25)
    put(music, strings([m + 12 for m in ms], B + .3, .1, .5, g=.11), bt); put(music, choir(ms, B + .3, .3, .5, g=.1), bt)
    for (o, m) in mel[b % 4]: put(music, brass([m + lift], .6 if o < 1.5 else .45, .05, .35, g=.16), bt + o, 1, .1)
    if bt in (TR, TR + 8, TR + 14): put(music, crash(.5), bt)
put(sfx, riser(1.6, .5), TR + 12.4); put(music, boom(.9), TR + 14); put(music, crash(.7), TR + 14)
# J: title: the final chord rings out
TT = 280.1
put(music, boom(1.0, 4), TT); put(music, brass([50, 57, 62, 66], 3.8, .05, 3, g=.16), TT); put(music, choir([50, 57, 62, 66, 69], 4, .05, 3.2, g=.18), TT); put(music, strings([62, 66, 69, 74], 4, .05, 3.2, g=.12), TT)

# ---------------- sound design ----------------
put(sfx, rainbed(34, .9), 0); put(sfx, rainbed(27, .35), 33)
for tm in C["beats"]["thunder"]: put(sfx, thunder(.9), tm)
for k in range(int((39 - 21) / .42)): put(sfx, click(.10, 4000), 21.3 + k * .42 + rng.random() * .1, 1, .3)
put(sfx, alarm(1.6, 1), 39.3); put(sfx, alarm(1.1, 1), 42.6)
for tm in C["beats"]["snooze"]: put(sfx, thud(1.0), tm)
fl = 45.0
while fl < 52: put(sfx, flick(.5), fl, 1, -.2); fl += max(.06, .5 - (fl - 45) * .08)
put(sfx, bq(noise(.5), "band", [2000, 6000]) * env(.5, .02, .1) * .25, 47.2); put(sfx, thud(.4), 49.4); put(sfx, thud(.35), 50.9)
for k in range(8): put(sfx, click(.25, 1800), 52.5 + k)
put(sfx, buzz(12, 1), 60); put(sfx, bq(noise(1), "band", [2000, 8000]) * (rng.random(SR) > .97) * .5, 65.6); put(sfx, thud(.8), 69.6)
put(music, boom(.6), 72)   # the lightning cut out of the mirror
put(sfx, shimmer(2, .8), 214.2)
put(sfx, np.sin(2 * np.pi * 950 * tt(1.6)) * (.5 + .5 * np.sin(2 * np.pi * 18 * tt(1.6))) * env(1.6, .02, .3) * .08, 75.3)
put(sfx, crowd(6, .5) * np.linspace(1, 0, 6 * SR), 75.2); put(sfx, flick(.4), 80.2)
for k in range(int(16 / .62)): put(sfx, step(.35, True), 88.3 + k * .62, 1, -.1)
put(sfx, rainbed(16.5, 1.1), 88)
put(sfx, whoosh(1.0, .3), 120.6); put(sfx, bq(noise(.4), "band", [300, 2000]) * env(.4, .05, .2) * .3, 126.3); put(sfx, flick(.6), 128.4); put(sfx, shimmer(2.5, 1), 133.4)
for k in range(9): put(sfx, click(.09, 4000), 136.2 + k * .42)
put(sfx, click(.8, 1200), 140.0); put(sfx, np.sin(2 * np.pi * np.cumsum(3000 * np.exp(-tt(.35) * 8)) / SR) * np.exp(-tt(.35) * 6) * .15, 140.02)
for tm in (147.8, 149.9): put(sfx, bq(noise(.25), "band", [1500, 6000]) * env(.25, .01, .15) * .45, tm)
put(sfx, bq(noise(.6), "band", [200, 1500]) * env(.6, .1, .3) * .25, 150.8)
put(sfx, whoosh(1.0, .6), 152.2); put(sfx, shimmer(3, 1.4), 152.6); put(sfx, birds(5, .5), 153)
for tm in (160, 164.5, 169, 173.5): put(sfx, whoosh(.5, .55), tm - .25)
for k in range(int(4.5 / .2)): put(sfx, step(.4), 160 + k * .2, 1, .1)
for k in range(30): put(sfx, bq(noise(.07), "band", [2500, 7000]) * .2, 164.6 + k * .14 + rng.random() * .05)
for k in range(5): put(sfx, bq(noise(.15), "band", [2500, 7000]) * env(.15, .01, .05) * .4, 173.8 + k * .6)
for k in range(4): put(sfx, bq(noise(.4), "band", [200, 900]) * env(.4, .1, .2) * .2, 169.3 + k * 1.0)
put(sfx, bq(noise(5), "low", 200) * np.linspace(0, 1, 5 * SR) * .6, 178)
put(sfx, bq(noise(3), "band", [100, 600]) * np.linspace(0, 1, 3 * SR) * .3, 199.6)
for k in range(30): put(sfx, np.sin(2 * np.pi * (3000 + rng.random() * 4000) * tt(.3)) * np.exp(-tt(.3) * 15) * .05, blast + .3 + rng.random() * 2.6, 1, rng.random() * 2 - 1)
put(sfx, wind(9, .6), 250); put(sfx, crowd(11, .9) * np.concatenate([np.linspace(.4, .7, 7 * SR), np.linspace(1.4, 1.0, 4 * SR)]), 260)
for k in range(int(7 / .2)): put(sfx, step(.35), 260 + k * .2, 1, .1)
put(sfx, bq(noise(.15), "high", 2000) * np.exp(-tt(.15) * 30) * .7, C["beats"]["tape"]); put(sfx, bq(noise(.4), "high", 3000) * np.exp(-tt(.4) * 12) * .4, C["beats"]["tape"] + .05)
put(sfx, wind(9.5, .7), 271); put(sfx, birds(8, .4), 272)

# ---------------- villain voice ----------------
def roomverb(x, secs, wet, lp=6000):
    n = int(secs * SR); t = np.arange(n) / SR; out = []
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 6.9 / secs); ir = bq(ir, "low", lp); ir[:int(.012 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
        out.append(oaconvolve(x, ir)[:len(x)])
    return [x * (1 - wet) + out[0] * wet, x * (1 - wet) + out[1] * wet]
for v in C["vo"]:
    a, _ = sf.read(f"audio/{v['id']}.wav"); a = np.concatenate([a, np.zeros(SR * 2)])
    st = v.get("style", ""); secs, wet = {"roar": (2.6, .38), "dying": (3.5, .6), "soft": (1.6, .25)}.get(st, (1.4, .22))
    L, R = roomverb(a, secs, wet); g = {"roar": 1.1, "dying": .7, "soft": .85}.get(st, 1.0)
    s = int(v["t"] * SR); e = min(N, s + len(L)); vo[0, s:e] += (L[:e - s] * g).astype(np.float32); vo[1, s:e] += (R[:e - s] * g).astype(np.float32)

# ---------------- mix ----------------
def busverb(x, secs, wet, lp):
    out = np.zeros_like(x); n = int(secs * SR); t = np.arange(n) / SR
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 6.9 / secs); ir = bq(ir, "low", lp); ir[:int(.015 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
        out[ch] = x[ch] * (1 - wet) + oaconvolve(x[ch], ir)[:N] * wet
    return out
music = busverb(music, 3.0, .32, 6000); sfx = busverb(sfx, 1.2, .15, 8000)
tv = np.arange(N) / SR
pts = [(0, .8), (60, .85), (72, .8), (104, .7), (118, .8), (146, .95), (156, 1.0), (284, 1.0), (288, 0)]
gain = np.interp(tv, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)
act = np.abs(vo[0]) + np.abs(vo[1]); act = np.convolve((act > .02).astype(np.float32), np.ones(int(.3 * SR), np.float32) / int(.3 * SR), mode="same")
duck = 1 - .45 * np.clip(act * 3, 0, 1)
music *= gain * duck; music /= np.max(np.abs(music)) / .6
sfx /= max(1e-6, np.max(np.abs(sfx))) / .5
vo /= np.max(np.abs(vo)) / .85
mix = music + sfx * .9 + vo
mix = mix[:, :int(T * SR)]
fade = np.clip((T - tv[:mix.shape[1]]) / .6, 0, 1); mix *= fade
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.4) / np.tanh(1.4) * .95
sf.write("audio/mix.wav", mix.T, SR, subtype="PCM_24")
print("mix written", mix.shape[1] / SR, "s")
for a, b in [(0, 21), (21, 60), (72, 104), (104, 118), (118, 146), (146, 158), (158, 178), (178, 206), (206, 216), (216, 236)]:
    seg = mix[:, int(a * SR):int(b * SR)]; print(f"{a:5}-{b:<5} rms {20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9):6.1f} dB")
