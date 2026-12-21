# Inner-voice lines with edge-tts: one wav per line (audio/<id>.wav) plus word timings (audio/words.json).
import asyncio, json, os, ssl, subprocess, sys, aiohttp, edge_tts
VOICE = sys.argv[1] if len(sys.argv) > 1 else "en-US-AndrewNeural"
items = json.load(open("script.json"))
async def one(it):
    c = edge_tts.Communicate(it["say"], VOICE, rate=it.get("rate", "-10%"), pitch="-2Hz", boundary="WordBoundary",
        connector=aiohttp.TCPConnector(ssl=ssl.create_default_context(cafile="/root/.ccr/ca-bundle.crt")), proxy=os.environ.get("HTTPS_PROXY"))
    words, mp3 = [], open(f"audio/{it['id']}.mp3", "wb")
    async for ch in c.stream():
        if ch["type"] == "audio": mp3.write(ch["data"])
        elif ch["type"] == "WordBoundary": words.append({"w": ch["text"], "t0": ch["offset"] / 1e7, "t1": (ch["offset"] + ch["duration"]) / 1e7})
    mp3.close()
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"audio/{it['id']}.mp3", "-ac", "1", "-ar", "48000", f"audio/{it['id']}.wav"], check=True)
    return words
async def retry(it, n=4):
    for k in range(n):
        try: return await one(it)
        except edge_tts.exceptions.ConnectionClosedBeforeAudio:
            if k == n - 1: raise
            await asyncio.sleep(2 + 2 * k)   # the service sometimes drops a request; back off and retry
async def main():
    out = {}
    for it in items: out[it["id"]] = await retry(it); print(it["id"], round(out[it["id"]][-1]["t1"], 2), it["say"])
    json.dump(out, open("audio/words.json", "w"))
asyncio.run(main())
