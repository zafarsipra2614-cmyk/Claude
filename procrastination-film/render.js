// Renders film.html at 30 fps, 1920x1080, split across workers -> render/seg*.mp4
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const FPS = 30, WORKERS = +(process.argv[2] || 4), OUT = 'render';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const total = JSON.parse(fs.readFileSync('cues.json')).total, frames = Math.round(total * FPS), per = Math.ceil(frames / WORKERS);
  const browser = await chromium.launch();
  const job = async (w) => {
    const f0 = w * per, f1 = Math.min(frames, f0 + per);
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', e => console.log('ERR', w, e.message));
    await page.goto('file://' + path.resolve('film.html')); await page.evaluate(() => window.ready);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', `${OUT}/seg${w}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(r => ff.on('close', r));
    for (let f = f0; f < f1; f++) {
      await page.evaluate(t => seek(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 300 === 0) console.log('w' + w, f - f0, '/', f1 - f0, new Date().toISOString().slice(11, 19));
    }
    ff.stdin.end(); await done; await page.close();
  };
  await Promise.all([...Array(WORKERS).keys()].map(job));
  await browser.close();
  fs.writeFileSync(`${OUT}/list.txt`, [...Array(WORKERS).keys()].map(w => `file 'seg${w}.mp4'`).join('\n'));
  console.log('done', frames, 'frames');
})();
