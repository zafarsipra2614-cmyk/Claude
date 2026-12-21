# Later's voice: edge-tts base read, then pitched down with rubberband and layered (sub-octave + whisper).
import asyncio, json, os, ssl, subprocess, aiohttp, edge_tts, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000
cues = json.load(open("cues.json"))
def ctx(): return aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt"))
async def tts(text, out, rate, pitch):
    for k in range(5):
        try:
            c = edge_tts.Communicate(text, "en-US-ChristopherNeural", rate=rate, pitch=pitch, connector=ctx(), proxy=os.environ.get("HTTPS_PROXY"))
            with open(out, "wb") as f:
                async for ch in c.stream():
                    if ch["type"] == "audio": f.write(ch["data"])
            return
        except edge_tts.exceptions.ConnectionClosedBeforeAudio:
            await asyncio.sleep(2 + 2 * k)
    raise RuntimeError("tts failed: " + text)
def ff(src, dst, af):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", af, "-ac", "1", "-ar", str(SR), dst], check=True)
def trim(x):
    idx = np.where(np.abs(x) > .01)[0]
    return x[max(0, idx[0] - 600): idx[-1] + 4800] if len(idx) else x
async def main():
    os.makedirs("audio/vo_raw", exist_ok=True); info = {}
    for v in cues["vo"]:
        st = v.get("style", "")
        raw = f"audio/vo_raw/{v['id']}.mp3"
        await tts(v["text"], raw, "-12%" if st == "roar" else "-22%", "-8Hz")
        ff(raw, "/tmp/_m.wav", "rubberband=pitch=0.80:formant=preserved")
        ff(raw, "/tmp/_s.wav", "rubberband=pitch=0.50")
        m, _ = sf.read("/tmp/_m.wav"); s, _ = sf.read("/tmp/_s.wav")
        n = min(len(m), len(s)); m, s = m[:n], s[:n]
        whisper = sosfilt(butter(2, 2600, "high", fs=SR, output="sos"), m)
        if st == "roar":
            x = np.tanh(m * 2.6) * .8 + s * .45 + whisper * .25
        elif st == "dying":
            x = sosfilt(butter(2, 380, "high", fs=SR, output="sos"), m) * .55 + whisper * .35
            x *= np.linspace(1, .25, len(x))
        elif st == "soft":
            x = m * .8 + s * .14 + whisper * .3
        else:
            x = m + s * .24 + whisper * .2
        x = trim(x); x = x / np.max(np.abs(x)) * .9
        sf.write(f"audio/{v['id']}.wav", x.astype(np.float32), SR)
        info[v["id"]] = round(len(x) / SR, 3); print(v["id"], info[v["id"]], v["text"])
    json.dump(info, open("audio/vo.json", "w"), indent=1)
asyncio.run(main())
