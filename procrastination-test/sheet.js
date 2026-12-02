// node sheet.js out.png -> renders characters.html
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2600, height: 1660 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.resolve('characters.html')); await p.evaluate(() => window.ready);
  await p.screenshot({ path: process.argv[2] }); await b.close();
})();
