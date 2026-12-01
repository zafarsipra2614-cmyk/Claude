# Narration with edge-tts: one wav per line plus word timings for captions.
import asyncio, json, os, ssl, subprocess, sys, aiohttp
VOICE = sys.argv[1] if len(sys.argv) > 1 else "en-US-ChristopherNeural"
lines = json.load(open("script.json"))
async def one(i, text):
    c = __import__("edge_tts").Communicate(text, VOICE, rate="-14%", pitch="-6Hz", boundary="WordBoundary",
        connector=aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")), proxy=os.environ.get("HTTPS_PROXY"))
    words, mp3 = [], open(f"audio/line{i:02d}.mp3", "wb")
    async for ch in c.stream():
        if ch["type"] == "audio": mp3.write(ch["data"])
        elif ch["type"] == "WordBoundary":
            words.append({"w": ch["text"], "t0": ch["offset"] / 1e7, "t1": (ch["offset"] + ch["duration"]) / 1e7})
    mp3.close()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"audio/line{i:02d}.mp3", "-ac", "1", "-ar", "48000", f"audio/line{i:02d}.wav"], check=True)
    return words
async def main():
    out = []
    for i, l in enumerate(lines):
        w = await one(i, l["say"]); out.append(w); print(i, round(w[-1]["t1"], 2), l["say"])
    json.dump(out, open("audio/words.json", "w"))
asyncio.run(main())
