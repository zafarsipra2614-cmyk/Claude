// node render.js film.html total outdir workers fps scale -> outdir/seg*.mp4 + list.txt
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const [html, total, OUT, W = 4, FPS = 30, SCALE = 1] = process.argv.slice(2), WORKERS = +W, fps = +FPS, sc = +SCALE;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const frames = Math.round(+total * fps), per = Math.ceil(frames / WORKERS), t0 = Date.now();
  const browser = await chromium.launch();
  const job = async (w) => {
    const f0 = w * per, f1 = Math.min(frames, f0 + per);
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: sc });
    page.on('pageerror', e => console.log('ERR', w, e.message));
    await page.goto('file://' + path.resolve(html)); await page.evaluate(() => window.ready); await page.setViewportSize(await page.evaluate(() => ({ width: OW, height: OH })));
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', sc < 1 ? 'veryfast' : 'medium', '-crf', sc < 1 ? '23' : '17', '-pix_fmt', 'yuv420p', `${OUT}/seg${w}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(r => ff.on('close', r));
    for (let f = f0; f < f1; f++) {
      await page.evaluate(t => seek(t), f / fps);
      const buf = await page.screenshot({ type: 'jpeg', quality: sc < 1 ? 80 : 93 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (w === 0 && (f - f0) % 150 === 0) console.log(`  ${Math.round((f - f0) / (f1 - f0) * 100)}%  ${((Date.now() - t0) / 1000) | 0}s`);
    }
    ff.stdin.end(); await done; await page.close();
  };
  await Promise.all([...Array(WORKERS).keys()].map(job));
  await browser.close();
  fs.writeFileSync(`${OUT}/list.txt`, [...Array(WORKERS).keys()].map(w => `file '${path.resolve(OUT)}/seg${w}.mp4'`).join('\n'));
  console.log('rendered', frames, 'frames in', ((Date.now() - t0) / 1000) | 0, 's');
})();
