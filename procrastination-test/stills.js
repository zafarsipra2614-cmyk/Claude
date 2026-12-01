// Usage: node stills.js out_dir t1 t2 ... -> PNG per time, plus console errors
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const [out, ...ts] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto('file://' + path.resolve('scene.html')); await p.evaluate(() => window.ready);
  for (const t of ts) { await p.evaluate(t => seek(t), +t); await p.screenshot({ path: `${out}/t${(+t).toFixed(1).padStart(5, '0')}.png` }); }
  await b.close();
})();
