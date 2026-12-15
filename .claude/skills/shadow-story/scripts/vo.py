# Villain voice. For each villain line in .build/cues.json:
#   voice.source "files": use voice/<slot>.wav|mp3|m4a from the project (required)
#   voice.source "tts":   synthesize with edge-tts (free; check its terms before monetising)
#   voice.source "auto":  a recording if present, otherwise TTS
# Then (unless voice.layers is false) pitch it down with rubberband and add a sub-octave and a whisper layer.
import asyncio, json, os, ssl, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
SR = 48000
P = Path(sys.argv[1]); B = P / ".build"; A = B / "audio"; (A / "raw").mkdir(parents=True, exist_ok=True)
story = json.load(open(P / "story.json")); cues = json.load(open(B / "cues.json"))
V = {"source": "auto", "dir": "voice", "tts_voice": "en-US-ChristopherNeural", "pitch": 0.8, "layers": True, **story.get("voice", {})}

def ff(src, dst, af=None):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src)] + (["-af", af] if af else []) + ["-ac", "1", "-ar", str(SR), str(dst)]
    subprocess.run(cmd, check=True)
async def tts(text, out, style):
    import aiohttp, edge_tts
    ca = os.environ.get("SSL_CERT_FILE") or ("/root/.ccr/ca-bundle.crt" if os.path.exists("/root/.ccr/ca-bundle.crt") else None)
    for k in range(5):
        try:
            conn = aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile=ca)) if ca else None
            c = edge_tts.Communicate(text, V["tts_voice"], rate="-12%" if style == "roar" else "-22%", pitch="-8Hz", connector=conn, proxy=os.environ.get("HTTPS_PROXY"))
            with open(out, "wb") as f:
                async for ch in c.stream():
                    if ch["type"] == "audio": f.write(ch["data"])
            return
        except Exception as e:
            if k == 4: raise RuntimeError(f"TTS failed for: {text} ({e})")
            await asyncio.sleep(2 + 2 * k)
def recording(slot):
    for ext in ("wav", "mp3", "m4a", "flac"):
        f = P / V["dir"] / f"{slot}.{ext}"
        if f.exists(): return f
    return None
def trim(x):
    idx = np.where(np.abs(x) > .01)[0]
    return x[max(0, idx[0] - 600): idx[-1] + 4800] if len(idx) else x
async def main():
    info, used = {}, {}
    for v in cues["vo"]:
        st, slot = v.get("style", ""), v["id"]
        rec = recording(slot) if V["source"] in ("files", "auto") else None
        if V["source"] == "files" and not rec: raise SystemExit(f"missing recording: {P / V['dir']}/{slot}.wav (or .mp3) for \"{v['text']}\"")
        raw = A / "raw" / f"{slot}.wav"
        if rec: ff(rec, raw); used[slot] = "recording"
        else:
            mp3 = A / "raw" / f"{slot}.mp3"; await tts(v["text"], mp3, st); ff(mp3, raw); used[slot] = "tts"
        if V["layers"]:
            ff(raw, A / "_m.wav", f"rubberband=pitch={V['pitch']}:formant=preserved"); ff(raw, A / "_s.wav", "rubberband=pitch=0.50")
            m, _ = sf.read(A / "_m.wav"); s, _ = sf.read(A / "_s.wav"); n = min(len(m), len(s)); m, s = m[:n], s[:n]
        else:
            m, _ = sf.read(raw); s = np.zeros_like(m)
        whisper = sosfilt(butter(2, 2600, "high", fs=SR, output="sos"), m)
        if st == "roar": x = np.tanh(m * 2.6) * .8 + s * .45 + whisper * .25
        elif st == "dying": x = sosfilt(butter(2, 380, "high", fs=SR, output="sos"), m) * .55 + whisper * .35; x *= np.linspace(1, .25, len(x))
        elif st == "soft": x = m * .8 + s * .14 + whisper * .3
        else: x = m + s * .24 + whisper * .2
        x = trim(x); x = x / max(1e-6, np.max(np.abs(x))) * .9
        sf.write(A / f"{slot}.wav", x.astype(np.float32), SR); info[slot] = round(len(x) / SR, 3)
        print(f"{slot:12} {info[slot]:5.2f}s  {used[slot]:9}  {v['text']}")
    json.dump(info, open(A / "vo.json", "w"), indent=1)
asyncio.run(main())
