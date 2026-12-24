// node stills.js film.html outdir t1 t2 ... -> one JPEG per time; page errors are printed
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const [html, out, ...ts] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  let errs = 0; p.on('pageerror', e => { errs++; if (errs < 6) console.log('ERR', e.message); }); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto('file://' + path.resolve(html)); await p.evaluate(() => window.ready); await p.setViewportSize(await p.evaluate(() => ({ width: OW, height: OH })));
  for (const [i, t] of ts.entries()) { await p.evaluate(t => seek(t), +t); await p.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}_t${(+t).toFixed(2)}.jpg`, type: 'jpeg', quality: 82 }); }
  await b.close(); if (errs) { console.log(errs, 'page errors'); process.exit(1); }
})();
