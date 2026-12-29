# Music, sound design and the villain's voice for one episode -> <ep>/.build/audio/mix.wav (stereo 48 kHz, 24-bit).
# Everything is synthesized here: no samples, no licences. Reads <ep>/.build/cues.json (from studio.py build).
#   music cues  -> MOODS (each fills its span, any length)
#   signature scenes -> their own sound (SCENE_AUDIO, timed from the shot start)
#   stage shots -> automatic sound: place ambience, footsteps that match the walk cycle, whooshes on whip cuts, thuds on shakes
#   sfx list    -> one-off hits (SOUND)
import json, math, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, oaconvolve

SR = 48000
P = Path(sys.argv[1]).resolve(); B = P / ".build"; AU = B / "audio"
C = json.load(open(B / "cues.json")); VD = json.load(open(AU / "vo.json"))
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
    for i in range(10): s = int(rng.random() * (d - .05) * SR); L = int(.01 * SR + rng.random() * .04 * SR); L = min(L, len(x) - s); x[s:s + L] += np.sign(np.sin(2 * np.pi * (200 + rng.random() * 2000) * np.arange(L) / SR)) * .4
    return bq(x, "low", 8000) * v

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
def roomverb(x, secs, wet, lp=6000):
    n = int(secs * SR); t = np.arange(n) / SR; out = []
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 6.9 / secs); ir = bq(ir, "low", lp); ir[:int(.012 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
        out.append(oaconvolve(x, ir)[:len(x)])
    return [x * (1 - wet) + out[0] * wet, x * (1 - wet) + out[1] * wet]
def busverb(x, secs, wet, lp):
    out = np.zeros_like(x); n = int(secs * SR); t = np.arange(n) / SR
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 6.9 / secs); ir = bq(ir, "low", lp); ir[:int(.015 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
        out[ch] = x[ch] * (1 - wet) + oaconvolve(x[ch], ir)[:N] * wet
    return out

CH = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'C': [48, 52, 55], 'G': [55, 59, 62], 'Dm': [50, 53, 57], 'E': [52, 56, 59],
      'D': [50, 54, 57], 'A': [57, 61, 64], 'Bm': [59, 62, 66], 'Gs': [55, 60, 62], 'Em': [52, 55, 59]}
root = lambda c: CH[c][0] - 12
BAR = 2.0

# ======================= MOODS: each fills [t0, t1) =======================
def m_cold(t0, t1, o):
    d = t1 - t0; put(music, sub(33, d + .5, .5), t0); put(music, pad([45, 52], d + 1, min(3, d / 3), 2, 4, g=.08), t0)
def m_loop(t0, t1, o):   # 66 bpm piano in A minor; the melody enters after 12 s and strings after 24 s
    beat = 60 / 66; prog = ['Am', 'F', 'C', 'G']
    phrase = [[(0, 69, 1.4), (1, 72, 1.4), (2, 76, 1.4), (3, 74, 1.6)], [(0, 72, 1.6), (1.5, 71, 1.2), (2, 69, 2.4)], [(0, 67, 1.4), (1, 72, 1.4), (2, 71, 1.4), (3, 67, 1.6)], [(0, 69, 2.2), (2, 64, 2.6)]]
    b = 0
    while t0 + b * 4 * beat < t1 - 1:
        bt = t0 + b * 4 * beat; c = prog[b % 4]
        put(music, piano(root(c), 4.5, .32), bt, 1, -.2)
        for k, m in enumerate(CH[c]): put(music, piano(m, 2.8, .14), bt + (k + 1) * beat, 1, -.1 + k * .1)
        put(music, pad([m - 12 for m in CH[c]], 4 * beat + 1, 1.2, 1.4, 6, g=.05), bt)
        if bt >= t0 + o.get("melody", 12):
            for (q, m, d) in phrase[b % 4]: put(music, piano(m, d + 1.5, .26), bt + q * beat, 1, .15)
        if bt >= t0 + o.get("strings", 24): put(music, strings(CH[c], 4 * beat + 1.2, 1.5, 1.5, g=.05), bt)
        b += 1
def m_tension(t0, t1, o):
    d = t1 - t0; put(music, pad([46, 57, 58], d, 3, 1.5, 6, g=.07), t0); put(music, strings([69, 70], max(1, d - 2), 3, 1, g=.05), t0 + 2)
    k = 0
    while t0 + .5 + k * 2.1 < t1 - 1: put(music, piano([45, 46][k % 2], 4, .33), t0 + .5 + k * 2.1); k += 1
def m_weight(t0, t1, o):   # heavy: low drone, sparse low piano, a sub pulse at the end
    d = t1 - t0; put(music, strings([38, 45], d, 3, 3, g=.08), t0); put(music, pad([26, 33], d, 3, 3, 4, g=.07), t0)
    notes = [45, 41, 40, 45, 44, 45, 41, 40, 45, 44]; k = 0
    while t0 + 3.5 + k * 2.6 < t1 - 2: put(music, piano(notes[k % 10], 4, .3), t0 + 3.5 + k * 2.6, 1, -.2); k += 1
    for j in range(int(min(12, d / 3))): put(music, sub(33, .7, .25), t1 - 12 + j if d > 14 else t0 + d * .6 + j)
    put(sfx, riser(1.6, .25), t1 - 1.6)
def m_bottom(t0, t1, o):   # rock bottom: almost nothing, a slowing heartbeat
    d = t1 - t0; put(music, shimmer(d, .5, (88,)), t0); put(music, pad([45], d, 4, 3, 3, g=.04), t0)
    k = 0
    while t0 + .6 + k * 1.08 < t1 - .5: put(sfx, heart(max(.2, .55 - k * .015)), t0 + .6 + k * 1.08); k += 1
def m_turn(t0, t1, o):   # the decision: one note three times, then arpeggios that grow every 6 s
    for k in range(3): put(music, piano(69, 3, .2 + k * .03), t0 + .3 + k * 1.1)
    arp = [('Am', [57, 60, 64, 71]), ('F', [53, 57, 60, 64]), ('C', [48, 55, 60, 64]), ('G', [55, 59, 62, 67])]; i = 0
    while t0 + 3.5 + i * 6 < t1 - 1:
        c, ns = arp[i % 4]; bt = t0 + 3.5 + i * 6; lv = min(i, 4)
        put(music, piano(root(c), 6, .3), bt, 1, -.2); put(music, pad([m - 12 for m in CH[c]], 6.5, 1.5, 1.5, 6, g=.05 + lv * .01), bt)
        for k in range(16):
            if bt + k * .375 > t1 - .2: break
            put(music, piano(ns[k % 4] + (12 if (k // 4) % 2 else 0), 1.8, .14 + lv * .03), bt + k * .375, 1, -.3 + (k % 4) * .2)
        if i >= 1: put(music, strings([m + 12 for m in CH[c]], 6.4, 2, 1.5, g=.05 + lv * .02), bt)
        i += 1
    put(music, pad([57, 64], 1.6, .05, 1.2, 5, g=.06), t1 - .1)
def m_build(t0, t1, o):   # piano run, driving bass, choir, snare roll and riser into the drop at t1
    d = t1 - t0
    for k in range(20): put(music, piano([57, 60, 64, 69][k % 4] + 12 * (k >= 12), 1.2, .18 + k * .008), t0 + .5 + k * .25, 1, -.2 + (k % 4) * .15)
    nb = int((t1 - (t0 + 2.1)) / .25)
    for k in range(max(0, nb)): put(music, bass8([33, 29, 31, 33][min(3, k * 4 // max(1, nb))], .24, .35 + k * .006), t0 + 2.1 + k * .25)
    put(music, strings([57, 64, 69], d - 2, 4, .3, g=.1), t0 + 2.1); put(music, choir([57, 64], 6, 3, .3, g=.1), max(t0 + 2, t1 - 6))
    for k in range(32): put(music, snare(.08 + k * .012), t1 - 4 + k * .125 * (1 - k * .012))
    put(music, riser(4, .7), t1 - 4); put(sfx, whoosh(1.2, .5), t1 - 1.2)
def groove(t0, bars, prog, dense=1.0, bassv=.42):
    for b in range(bars):
        bt = t0 + b * BAR; c = prog[b % len(prog)]
        for k in range(4): put(music, kick(.8 if k % 2 == 0 else .45), bt + k * .5)
        for k in (1, 3): put(music, snare(.55), bt + k * .5)
        for k in range(8): put(music, hat(.18 if k % 2 else .28), bt + k * .25, 1, .3)
        for k in range(8): put(music, bass8(root(c) - 12 + (12 if k % 4 == 3 else 0), .22, bassv), bt + k * .25)
        put(music, strings([m + 12 for m in CH[c]], BAR + .3, .05, .4, g=.09 * dense), bt)
        put(music, brass(CH[c], .6, .04, .4, g=.12 * dense), bt); put(music, brass(CH[c], .4, .03, .3, g=.08 * dense), bt + 1.5)
        for k in range(16): put(music, piano(CH[c][k % 3] + 24, .5, .07), bt + k * .125, 1, .4 - (k % 3) * .3)
def m_groove(t0, t1, o):   # the drop and the training montage: 120 bpm
    if o.get("drop", True): put(music, boom(1.0), t0); put(music, crash(.7), t0); put(music, braam([33, 45], 2.4, .5), t0)
    groove(t0, max(1, int((t1 - t0) / BAR + .5)), ['Am', 'F', 'C', 'G']); put(music, choir([57, 64, 69], t1 - t0, 2, 1, g=.07), t0)
def m_dread(t0, t1, o):   # the villain's world: a low pad, slow braams, a far heartbeat
    d = t1 - t0; put(music, pad([26, 33, 34], d, 2, 1.5, 4, g=.11), t0); put(music, strings([45, 46], d, 2, 1.5, g=.05), t0)
    k = 0
    while t0 + k * 6 < t1 - 1.5: put(music, braam([31 + (k % 2) * 2, 38], 2.6, .45), t0 + k * 6); k += 1
    k = 0
    while t0 + 1 + k * 1.3 < t1 - .5: put(sfx, heart(.25), t0 + 1 + k * 1.3); k += 1
def m_fight(t0, t1, o):   # taiko war drums in D minor
    fpat = [0, .75, 1.5, 2, 2.5, 3, 3.5]; b = 0
    if o.get("hit", True): put(music, braam([28, 35, 40], 3.5, 1.0), t0); put(music, boom(1.0), t0); put(music, crash(.7), t0)
    while t0 + b * BAR < t1 - .3:
        bt = t0 + b * BAR
        for k in fpat: put(music, taiko(.65 if k in (0, 2) else .35, 95 if k in (0, 2) else 140), bt + k * .5, 1, -.3 + (k % 1.5) * .4)
        c = ['Dm', 'Am', 'F', 'E'][b % 4]; put(music, strings([m + 12 for m in CH[c]], BAR + .2, .3, .4, g=.11), bt); put(music, brass(CH[c], .5, .04, .3, g=.12), bt)
        for k in range(8): put(music, bass8(root(c) - 12, .22, .38), bt + k * .25)
        b += 1
def m_gather(t0, t1, o):   # gathering strength: a quickening heartbeat and one rising tone, riser into t1
    d = t1 - t0; tc, k = t0 + .6, 0
    while tc < t1 - .6: put(sfx, heart(.5 + min(k, 10) * .03), tc); tc += max(.45, .95 - k * .03); k += 1
    tg = tt(d); put(music, np.sin(2 * np.pi * np.cumsum(180 * 2 ** (tg / d * 2.2)) / SR) * (tg / d) ** 1.5 * .14, t0)
    put(music, choir([57, 64], d, min(6, d * .6), .2, g=.08), t0); put(music, riser(min(3.4, d), .7), t1 - min(3.4, d))
def m_resolve(t0, t1, o):   # peace after the fight: the motif turns major
    d = t1 - t0; put(music, strings([48, 55, 64], d, 2.5, 2.5, g=.07), t0 + .5); put(music, shimmer(min(8, d), .8), t0 + .5)
    for (q, m) in [(0, 64), (.9, 67), (1.8, 72), (2.7, 71), (4.2, 69), (5.1, 67), (6.0, 64)]:
        if t0 + 2.2 + q < t1 - 1: put(music, piano(m, 3.5, .24), t0 + 2.2 + q, 1, .1)
    put(music, piano(48, 6, .3), t0 + 2.2); put(music, piano(53, 5, .25), t0 + 6)
def m_triumph(t0, t1, o):   # victory groove in C, lifting a tone after 14 s
    tri = ['C', 'G', 'Am', 'F']; mel = [[(0, 76), (.5, 79), (1.0, 84), (1.5, 83)], [(0, 81), (.5, 79), (1.0, 76)], [(0, 79), (.5, 84), (1.0, 83), (1.5, 79)], [(0, 81), (1.0, 76)]]
    put(music, boom(.8), t0); put(music, crash(.6), t0); b = 0; lift_at = o.get("lift", 14)
    while t0 + b * BAR < t1 - .5:
        bt = t0 + b * BAR; lift = 2 if bt >= t0 + lift_at else 0; c = tri[b % 4]; ms = [m + lift for m in CH[c]]
        for k in range(4): put(music, kick(.85 if k % 2 == 0 else .5), bt + k * .5)
        for k in (1, 3): put(music, snare(.6), bt + k * .5)
        for k in range(8): put(music, hat(.2 if k % 2 else .3), bt + k * .25, 1, .3)
        for k in range(8): put(music, bass8(ms[0] - 24 + (12 if k % 4 == 3 else 0), .22, .45), bt + k * .25)
        put(music, strings([m + 12 for m in ms], BAR + .3, .1, .5, g=.11), bt); put(music, choir(ms, BAR + .3, .3, .5, g=.1), bt)
        for (q, m) in mel[b % 4]: put(music, brass([m + lift], .6 if q < 1.5 else .45, .05, .35, g=.16), bt + q, 1, .1)
        if b % 4 == 0: put(music, crash(.5), bt)
        b += 1
    if t1 - t0 > lift_at + 1: put(sfx, riser(1.6, .5), t0 + lift_at - 1.6); put(music, boom(.9), t0 + lift_at)
def m_finale(t0, t1, o):   # the last chord rings out
    put(music, boom(1.0, 4), t0); put(music, brass([50, 57, 62, 66], 3.8, .05, 3, g=.16), t0); put(music, choir([50, 57, 62, 66, 69], 4, .05, 3.2, g=.18), t0); put(music, strings([62, 66, 69, 74], 4, .05, 3.2, g=.12), t0)
    d = t1 - t0
    if d > 6.5:   # a long end card: the hero motif comes home on piano over a held chord, and fades with the picture
        put(music, strings([50, 57, 62, 66], d - 1.6, 1.8, 2.6, g=.1), t0 + 1.6); put(music, piano(50, 6, .34), t0 + 2.4)
        for (q, m) in [(0, 66), (.8, 69), (1.6, 74), (2.5, 73), (3.3, 69), (4.2, 74)]:
            if t0 + 2.4 + q < t1 - 1.2: put(music, piano(m, 4, .3), t0 + 2.4 + q, 1, .1)
def m_none(t0, t1, o): pass
MOODS = {"cold": m_cold, "loop": m_loop, "tension": m_tension, "weight": m_weight, "bottom": m_bottom, "turn": m_turn, "build": m_build, "groove": m_groove,
         "dread": m_dread, "fight": m_fight, "gather": m_gather, "resolve": m_resolve, "triumph": m_triumph, "finale": m_finale, "scene": m_none, "silence": m_none}
LEVEL = {"cold": .8, "loop": .85, "tension": .85, "weight": .8, "bottom": .7, "turn": .8, "build": .95, "groove": 1, "dread": .9, "fight": 1, "gather": .95,
         "resolve": .9, "triumph": 1, "finale": 1, "scene": 1, "silence": 1}

# ======================= one-off sounds =======================
def S_(kind, t, x):
    v = x.get("v", 1.0); d = x.get("d", 3.0); pan = x.get("pan", 0)
    if kind == "boom": put(music, boom(v), t)
    elif kind == "crash": put(music, crash(.7 * v), t)
    elif kind == "braam": put(music, braam([33, 40], 2.6, .5 * v), t)
    elif kind == "riser": put(sfx, riser(d, .6 * v), t - d)   # ends on t
    elif kind == "whoosh": put(sfx, whoosh(.6, .6 * v), t - .3, 1, pan)
    elif kind == "thud": put(sfx, thud(v), t, 1, pan)
    elif kind == "heart": put(sfx, heart(.5 * v), t)
    elif kind == "glitch": put(sfx, glitch(.6, .6 * v), t)
    elif kind == "shatter": put(sfx, shatter(v), t)
    elif kind == "thunder": put(sfx, thunder(.9 * v), t)
    elif kind == "impact": put(music, boom(1.5 * v, 4), t); put(music, crash(v, 4), t); put(music, braam([24, 36, 43], 3, .8 * v), t); put(sfx, thud(1.2 * v), t)
    elif kind == "sting": put(music, braam([33, 40], 2, .4 * v), t); put(music, piano(45, 3, .35 * v), t)
    elif kind == "click": put(sfx, click(.6 * v, 1800), t)
    elif kind == "flick": put(sfx, flick(.5 * v), t)
    elif kind == "tape": put(sfx, bq(noise(.15), "high", 2000) * np.exp(-tt(.15) * 30) * .7 * v, t); put(sfx, bq(noise(.4), "high", 3000) * np.exp(-tt(.4) * 12) * .4 * v, t + .05)
    elif kind == "alarm": put(sfx, alarm(d, v), t)
    elif kind == "bell": put(sfx, np.sin(2 * np.pi * 950 * tt(1.6)) * (.5 + .5 * np.sin(2 * np.pi * 18 * tt(1.6))) * env(1.6, .02, .3) * .08 * v, t)
    elif kind == "crowd": put(sfx, crowd(d, .7 * v), t)
    elif kind == "birds": put(sfx, birds(d, .4 * v), t)
    elif kind == "wind": put(sfx, wind(d, .6 * v), t)
    elif kind == "rain": put(sfx, rainbed(d, .9 * v), t)
    elif kind == "steps":
        for k in range(int(d / x.get("every", .5))): put(sfx, step(.35 * v), t + k * x.get("every", .5), 1, pan)
    elif kind == "laugh":
        for k in range(int(d / .55)): put(sfx, laugh(.5, .22 * v), t + k * .55 + rng.random() * .2, 1, rng.random() * 1.4 - .7)
    elif kind == "tick":   # the kitchen timer: d seconds of soft clockwork, two ticks a second
        for k in range(int(d * 2)): put(sfx, click(.3 * v, 3200 if k % 2 else 2300), t + k * .5, 1, pan)
    elif kind == "ring":   # the timer's little bell, d seconds
        b = tt(d); put(sfx, sum(np.sin(2 * np.pi * fr * b) * a for fr, a in ((2090, .5), (3140, .3), (5230, .15))) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 11 * b))) * env(d, .005, .5) * .2 * v, t)
    elif kind == "pen":    # pen strokes on paper for d seconds
        k = 0.0
        while k < d: L = .07 + rng.random() * .09; put(sfx, bq(noise(L), "band", [2200, 6500]) * np.sin(np.pi * np.linspace(0, 1, int(L * SR))) * .14 * v, t + k, 1, pan); k += L + .03 + rng.random() * .07
    elif kind == "page": put(sfx, bq(noise(.5), "band", [900, 6000]) * env(.5, .12, .3) * .28 * v, t, 1, pan)
    elif kind == "ping": put(sfx, ping(.25 * v), t)
    elif kind == "tear": put(sfx, tear(.8 * v), t); put(music, boom(.6 * v), t)

# ======================= the signature scenes' own sound (seconds from the shot start) =======================
def sc_cold(o, d): put(sfx, rainbed(d, .9), o); put(sfx, thunder(.9), o + 8.4)
def sc_city(o, d): put(sfx, rainbed(d, .9), o)
def sc_overhead(o, d):
    put(sfx, rainbed(d, .9), o)
    for k in range(int((d - .5) / .42)): put(sfx, click(.10, 4000), o + .3 + k * .42 + rng.random() * .1, 1, .3)
def sc_eyes(o, d):
    put(sfx, rainbed(d, .35), o)
    for k in range(int(d / .42)): put(sfx, click(.10, 4000), o + k * .42 + rng.random() * .1, 1, .3)
def sc_snooze(o, d):
    put(sfx, rainbed(d, .35), o); put(sfx, alarm(1.6, 1), o + .3); put(sfx, alarm(1.1, 1), o + 3.6); put(sfx, thud(1.0), o + 1.9); put(sfx, thud(1.0), o + 4.7)
def sc_calendar(o, d):
    put(sfx, rainbed(d, .35), o); fl = 0.0
    while fl < d: put(sfx, flick(.5), o + fl, 1, -.2); fl += max(.06, .5 - fl * .08)
    put(sfx, bq(noise(.5), "band", [2000, 6000]) * env(.5, .02, .1) * .25, o + 2.2); put(sfx, thud(.4), o + 4.4); put(sfx, thud(.35), o + 5.9)
def sc_desk(o, d):
    put(sfx, rainbed(d, .35), o)
    for k in range(int(d)): put(sfx, click(.25, 1800), o + .5 + k)
def sc_mirror(o, d):
    put(music, pad([46, 57, 58], d, 3, 1.5, 6, g=.07), o); put(music, strings([69, 70], d - 4, 3, 1, g=.05), o + 2)
    for q, m in [(.5, 45), (2.6, 46), (4.4, 45)]: put(music, piano(m, 4, .35), o + q)
    put(music, braam([33, 40], 3, .35), o + 5.1); put(sfx, whoosh(1.2, .5, False), o + 4.0)
    put(sfx, buzz(d, 1), o); put(sfx, bq(noise(1), "band", [2000, 8000]) * (rng.random(SR) > .97) * .5, o + 5.6); put(sfx, thud(.8), o + 9.6); put(sfx, thunder(.9), o + 11.6); put(music, boom(.6), o + 12)
def sc_class(o, d): put(sfx, np.sin(2 * np.pi * 950 * tt(1.6)) * (.5 + .5 * np.sin(2 * np.pi * 18 * tt(1.6))) * env(1.6, .02, .3) * .08, o + 3.3); put(sfx, crowd(6, .5) * np.linspace(1, 0, 6 * SR), o + 3.2); put(sfx, flick(.4), o + 8.2)
def sc_street(o, d):
    for k in range(int(d / .62)): put(sfx, step(.35, True), o + .3 + k * .62, 1, -.1)
    put(sfx, rainbed(d + .5, 1.1), o)
def sc_notebook(o, d): put(sfx, whoosh(1.0, .3), o + 1.4); put(sfx, bq(noise(.4), "band", [300, 2000]) * env(.4, .05, .2) * .3, o + 7.1); put(sfx, flick(.6), o + 9.2); put(sfx, shimmer(2.5, 1), o + 14.2)
def sc_phoneoff(o, d):
    for k in range(9): put(sfx, click(.09, 4000), o + .2 + k * .42)
    put(sfx, click(.8, 1200), o + 4.0); put(sfx, np.sin(2 * np.pi * np.cumsum(3000 * np.exp(-tt(.35) * 8)) / SR) * np.exp(-tt(.35) * 6) * .15, o + 4.02)
def sc_shoes(o, d):
    for q in (1.8, 3.9): put(sfx, bq(noise(.25), "band", [1500, 6000]) * env(.25, .01, .15) * .45, o + q)
    put(sfx, bq(noise(.6), "band", [200, 1500]) * env(.6, .1, .3) * .25, o + 4.8)
def sc_window(o, d): put(sfx, whoosh(1.0, .6), o + .2); put(sfx, shimmer(3, 1.4), o + .6); put(sfx, birds(5, .5), o + 1)
def sc_run(o, d):
    put(sfx, whoosh(.5, .55), o - .25)
    for k in range(int(d / .2)): put(sfx, step(.4), o + k * .2, 1, .1)
def sc_study(o, d):
    put(sfx, whoosh(.5, .55), o - .25)
    for k in range(int(d / .15)): put(sfx, bq(noise(.07), "band", [2500, 7000]) * .2, o + .1 + k * .14 + rng.random() * .05)
def sc_pushups(o, d):
    put(sfx, whoosh(.5, .55), o - .25)
    for k in range(int(d)): put(sfx, bq(noise(.4), "band", [200, 900]) * env(.4, .1, .2) * .2, o + .3 + k * 1.0)
def sc_checklist(o, d):
    put(sfx, whoosh(.5, .55), o - .25)
    for k in range(5): put(sfx, bq(noise(.15), "band", [2500, 7000]) * env(.15, .01, .05) * .4, o + .3 + k * .6)
def sc_voidopen(o, d):
    put(sfx, glitch(.7, .6), o - .3); put(music, braam([33, 40], 3, .6), o); put(sfx, thunder(.5, 6), o + .2)
    put(music, pad([26, 33], d + 1, 3, 1, 4, g=.12), o - .5); put(music, braam([31, 38], 2.6, .5), o + 2.6); put(music, strings([45, 52], 3.5, .5, 1.5, g=.07), o + 2.6)
    for k in range(4): put(sfx, heart(.35), o + 2.7 + k * .9)
    put(sfx, bq(noise(5), "low", 200) * np.linspace(0, 1, 5 * SR) * .6, o)
def sc_lurebed(o, d):
    put(music, pad([60, 64, 67], 7.6, 1.5, .4, 5, g=.06), o)
    for k, m in enumerate([76, 79, 84, 79, 77, 76, 74, 72, 74, 76, 72, 67]):
        if .3 + k * .58 < 7.2: put(music, musicbox(m, 1.4, .22), o + .3 + k * .58, 1, .2)
    for k in range(4): put(music, musicbox(48 + [0, 7, 4, 7][k], 2.2, .12), o + .3 + k * 1.74, 1, -.2)
    put(sfx, tear(.8), o + 7.3); put(music, boom(.6), o + 7.3); put(music, pad([33, 34], 2.8, .2, 1, 4, g=.08), o + 7.3)
def sc_lurefeed(o, d):
    for k in range(28):
        q = .2 + k * .23 + rng.random() * .12
        if q < 6.5: put(sfx, ping(.18 + rng.random() * .1, [1760, 2093, 2349, 2637][k % 4]), o + q, 1, rng.random() * 1.6 - .8)
    for k in range(52):
        if k * .125 < 6.5: put(music, bass8(69 + [0, 3, 7, 10, 12, 10, 7, 3][k % 8], .12, .12), o + k * .125, 1, .3)
    put(sfx, bq(noise(3), "band", [100, 600]) * np.linspace(0, 1, 3 * SR) * .3, o + 5.6)
    put(sfx, whoosh(.3, .6), o + 6.3); put(music, boom(.6), o + 6.6); put(music, braam([33, 40], 1.6, .4), o + 6.6)
    put(sfx, shatter(.6, 1.6), o + 7.4); put(music, pad([33, 40], 2.6, .1, 1.2, 4, g=.08), o + 7.4)
def sc_luredoubt(o, d):
    put(music, choir([58, 59, 60, 61], 6, 1, 1, g=.12), o); put(music, pad([34, 35], 6, .5, 1, 5, g=.08), o)
    for k in range(10): put(sfx, laugh(.5, .22), o + .3 + k * .55 + rng.random() * .2, 1, rng.random() * 1.4 - .7)
    put(music, strings([57, 60, 64], 2.2, 1.6, .2, g=.08), o + 4.2); put(music, strings([60, 64, 67, 72], 3.5, .4, 2, g=.12), o + 6.0)
    put(sfx, whoosh(1.2, .5), o + 6.6); put(music, boom(.5), o + 7.0)
    for k in range(30): put(sfx, click(.06, 3000), o + 7.0 + rng.random() * 2.4)
def sc_luremirror(o, d):
    put(music, strings([45, 52], d, 2, 2, g=.05), o + .2); put(sfx, shimmer(2, .8), o + .2)
    for q, m in [(.6, 57), (3.4, 52), (5.8, 57)]: put(music, piano(m, 4, .2), o + q, 1, -.1)
def sc_rage(o, d):
    m_fight(o + .5, o + d, {"hit": True}); put(music, choir([52, 57, 60], 5, .1, 2, g=.2), o + .5)
    put(sfx, whoosh(.8, .8, False), o + 1.8); put(sfx, whoosh(.6, .5), o + 2.2)
    for q in (4.0, 4.4, 4.9, 5.4, 5.9, 6.3): put(sfx, thud(.7), o + q); put(sfx, bq(noise(.3), "band", [300, 2000]) * np.exp(-tt(.3) * 10) * .4, o + q)
    put(music, boom(1.0), o + 7.6); put(sfx, thud(1.0), o + 7.6); put(music, braam([28, 35], 2, .6), o + 7.6)
    put(music, strings([57, 64, 69, 72], 2.6, 1.6, .2, g=.12), o + 9.4)
    for q in (9.6, 10.4, 11.2): put(sfx, whoosh(.4, .4), o + q)
def sc_gather(o, d): put(sfx, thud(.8), o + .5); m_gather(o + .2, o + d, {})
def sc_blow(o, d):   # the load (a rising draw of breath and power), the spring, the strike, the frozen beat, then the impact
    put(sfx, whoosh(.85, .45), o + .02); put(sfx, thud(.55), o + 1.0); put(sfx, whoosh(.5, .9), o + 1.0)
    S_("impact", o + 1.85, {})
    for k in range(14): put(sfx, np.sin(2 * np.pi * (1200 + k * 180) * tt(.25)) * np.exp(-tt(.25) * 9) * .05, o + 2.15 + k * .07)
def sc_shatter(o, d):
    b = o + 1.2; put(music, boom(1.3, 4), b); put(music, crash(1.0, 4), b); put(sfx, shatter(1.0), b + .02); put(music, braam([24, 36, 43], 3.5, .7), b)
    put(music, choir([48, 55, 60, 64, 67], 5.5, .05, 3, g=.2), b + .05); put(music, strings([60, 64, 67, 72], 5.5, .05, 3, g=.12), b + .05)
    for k in range(30): put(sfx, np.sin(2 * np.pi * (3000 + rng.random() * 4000) * tt(.3)) * np.exp(-tt(.3) * 15) * .05, b + .3 + rng.random() * 2.6, 1, rng.random() * 2 - 1)
def sc_aftermath(o, d): put(sfx, wind(d - 1, .6), o); put(sfx, whoosh(1.4, .35), o + 7.4)
def sc_finish(o, d):
    cr = crowd(d, .9); put(sfx, cr * np.interp(np.arange(len(cr)) / SR, [0, 7, 7.05, d], [.4, .7, 1.4, 1.0]), o)
    for k in range(int(7 / .2)): put(sfx, step(.35), o + k * .2, 1, .1)
    S_("tape", o + 7.0, {})
def sc_hill(o, d): put(sfx, wind(d + .5, .7), o); put(sfx, birds(d - 1, .4), o + 1)
SCENE_AUDIO = {k[3:]: v for k, v in list(globals().items()) if k.startswith("sc_")}

# ======================= automatic sound for stage shots =======================
GAIT = {"walk": (70, .8, 82, .6, .5), "trudge": (28.5, .51, 46, .68, .5), "run": (263, 1.45, 110, .36, .25)}   # v0, f0, maxL, duty, k (matches engine/lib.js GAIT)
def gait_rate(pose, v):
    v0, f0, ml, du, k = GAIT[pose]; return 0 if v <= 0 else max(f0 * (v / v0) ** k, v * du / ml)
def eio(k): k = min(1, max(0, k)); return 4 * k ** 3 if k < .5 else 1 - (-2 * k + 2) ** 3 / 2
def knum(v, t):
    if not isinstance(v, list) or not v or not isinstance(v[0], list): return v
    if t <= v[0][0]: return v[0][1]
    for a, b in zip(v, v[1:]):
        if t <= b[0]: return a[1] + (b[1] - a[1]) * eio((t - a[0]) / max(1e-3, b[0] - a[0]))
    return v[-1][1]
def xat(a, t):   # matches engine/stage.js xAt: a walk, trudge or run through a whole segment moves at one steady speed
    v = a.get("x", 640)
    if not isinstance(v, list) or not v or not isinstance(v[0], list): return v
    if t <= v[0][0]: return v[0][1]
    for A, B in zip(v, v[1:]):
        if t <= B[0]:
            r = (t - A[0]) / max(1e-3, B[0] - A[0])
            lin = a.get("ease") != "eased" and kstep(a.get("pose"), A[0] + 1e-3, "stand") in GAIT and kstep(a.get("pose"), B[0] - 1e-3, "stand") in GAIT
            return A[1] + (B[1] - A[1]) * (r if lin else eio(r))
    return v[-1][1]
def kstep(v, t, d):
    if v is None: return d
    if not isinstance(v, list): return v
    cur = v[0][1]
    for k in v:
        if t >= k[0]: cur = k[1]
    return cur
AMBIENCE = {"street": lambda o, d, op: put(sfx, rainbed(d + .4, 1.0 * op.get("rain", 1)), o) if op.get("rain", 1) else None,
            "rooftop": lambda o, d, op: put(sfx, rainbed(d + .4, .9 * op.get("rain", 0)), o) if op.get("rain") else put(sfx, wind(d + .4, .3), o),
            "bedroom": lambda o, d, op: put(sfx, rainbed(d + .4, .45 * op.get("rain", 0)), o) if op.get("rain") else None,
            "road": lambda o, d, op: put(sfx, birds(d, .25), o),
            "hill": lambda o, d, op: (put(sfx, wind(d + .4, .6), o), put(sfx, birds(d, .3), o)),
            "stadium": lambda o, d, op: put(sfx, crowd(d + .4, .6 * op.get("cheer", 1)), o),
            "void": lambda o, d, op: put(sfx, bq(noise(d + .4), "low", 160) * .35, o),
            "kitchen": lambda o, d, op: (put(sfx, buzz(d + .4, .6), o), put(sfx, rainbed(d + .4, .4 * op.get("rain", 0)), o) if op.get("rain") else None),
            "bathroom": lambda o, d, op: put(sfx, buzz(d + .4, 1), o)}
def stage_audio(sh, prev):
    o, d = sh["t0"], sh["t1"] - sh["t0"]; op = {k: (knum(v, 0) if isinstance(v, list) else v) for k, v in sh.get("opts", {}).items()}
    if sh.get("place") in AMBIENCE: AMBIENCE[sh["place"]](o, d, op)
    if sh.get("in") == "whip": put(sfx, whoosh(.5, .55), o - .25)
    if sh.get("in") == "glitch": put(sfx, glitch(.6, .5), o - .3)
    for x in sh.get("shake", []): put(sfx, thud(min(1.2, (x[1] if len(x) > 1 else 14) / 14)), o + x[0])
    for a in sh.get("actors", []):   # footsteps exactly on the walk cycle's heel strikes (same phase as the engine)
        if a.get("silent"): continue
        ph, last, dt = a.get("phase", 0), None, 1 / 120
        for i in range(int(d / dt)):
            u = (i + .5) * dt; pose = kstep(a.get("pose"), u, "stand")
            if pose not in GAIT: last = None; continue
            s = max(.2, knum(a.get("s", 1), u) or 1); dr = -1 if kstep(a.get("dir", 1), u, 1) < 0 else 1
            v = (xat(a, u + dt / 2) - xat(a, u - dt / 2)) * dr / dt / s
            ph += math.copysign(gait_rate(pose, abs(v)), v) * dt; c = math.floor(ph * 2)
            if last is not None and c != last and abs(v) > 1:
                vol = {"walk": .3, "trudge": .25, "run": .4}[pose] * min(1, s) * (.6 if a.get("who") in ("villain", "dark") else 1)
                put(sfx, step(vol, sh.get("place") in ("street",) and op.get("rain", 1) > 0), o + u, 1, max(-.8, min(.8, (xat(a, u) - 640) / 900)))
            last = c

# ======================= assemble =======================
for m in C["music"]: MOODS[m["mood"]](m["t0"], m["t1"], m)
prev = None
for sh in C["shots"]:
    d = sh["t1"] - sh["t0"]
    if sh["scene"] == "stage": stage_audio(sh, prev)
    elif sh["scene"] in SCENE_AUDIO and not sh.get("mute"): SCENE_AUDIO[sh["scene"]](sh["t0"], d)
    prev = sh
for x in C["sfx"]: S_(x["kind"], x["t"], x)

# villain voice in its own room
for v in C["vo"]:
    a, _ = sf.read(AU / f"{v['id']}.wav"); a = np.concatenate([a, np.zeros(SR * 2)])
    st = v.get("style", ""); secs, wet = {"roar": (2.6, .38), "dying": (3.5, .6), "soft": (1.6, .25)}.get(st, (1.4, .22))
    L, R = roomverb(a, secs, wet); g = {"roar": 1.1, "dying": .7, "soft": .85}.get(st, 1.0)
    s0 = int(v["t"] * SR); e = min(N, s0 + len(L)); vo[0, s0:e] += (L[:e - s0] * g).astype(np.float32); vo[1, s0:e] += (R[:e - s0] * g).astype(np.float32)

music = busverb(music, 3.0, .32, 6000); sfx = busverb(sfx, 1.2, .15, 8000)
tv = np.arange(N) / SR
pts = [(0, LEVEL[C["music"][0]["mood"]] if C["music"] else 1)]
for m in C["music"]: pts += [(m["t0"] + .01, LEVEL[m["mood"]] * m.get("level", 1)), (max(m["t0"] + .02, m["t1"] - .5), LEVEL[m["mood"]] * m.get("level", 1))]
pts += [(T + 4, pts[-1][1])]
gain = np.interp(tv, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)
act = np.abs(vo[0]) + np.abs(vo[1]); act = np.convolve((act > .02).astype(np.float32), np.ones(int(.3 * SR), np.float32) / int(.3 * SR), mode="same")
duck = 1 - .45 * np.clip(act * 3, 0, 1)
music *= gain * duck; music /= max(1e-6, np.max(np.abs(music))) / .6
sfx /= max(1e-6, np.max(np.abs(sfx))) / .5
vo /= max(1e-6, np.max(np.abs(vo))) / .85
mix = (music + sfx * .9 + vo)[:, :int(T * SR)]
mix *= np.clip((T - tv[:mix.shape[1]]) / .6, 0, 1)
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.4) / np.tanh(1.4) * .95
sf.write(AU / "mix.wav", mix.T, SR, subtype="PCM_24")
print(f"mix written: {mix.shape[1] / SR:.1f}s")
