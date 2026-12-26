// Shared helpers: serves the repo, opens the app offline as a given person on a given screen size, collects page errors.
require('fs').mkdirSync('/tmp/tt', { recursive: true });
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp3: 'audio/mpeg', mp4: 'video/mp4', css: 'text/css' };
const SIZES = { phone: { width: 390, height: 844 }, small: { width: 360, height: 640 }, laptop: { width: 1366, height: 768 }, tablet: { width: 820, height: 1180 }, landscape: { width: 844, height: 390 } };
async function serve(root) {
  root = path.resolve(root);
  const s = http.createServer((q, r) => {
    const f = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')));
    if (!f.startsWith(root + path.sep)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); });
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return { url: 'http://127.0.0.1:' + s.address().port + '/', close: () => s.close() };
}
// store = localStorage content to start with (written once, so a reload keeps what the app saved)
async function open(browser, url, size, store, fakeClock) {
  const phone = size !== 'laptop';
  const ctx = await browser.newContext({ viewport: SIZES[size], isMobile: phone, hasTouch: phone, timezoneId: 'Asia/Shanghai', locale: 'en-US' });
  await ctx.route(u => !u.href.startsWith(url) && !/^(data|blob):/.test(u.href), r => r.abort());
  if (store) await ctx.addInitScript(s => { if (!localStorage.getItem('teentest')) { localStorage.setItem('teentest', '1'); for (const k in s) localStorage.setItem(k, s[k]); } }, store);
  const page = await ctx.newPage(); page.setDefaultTimeout(5000); page.errs = [];
  page.on('pageerror', e => page.errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  if (fakeClock) await page.clock.install(fakeClock === true ? undefined : { time: fakeClock });
  await page.goto(url, { waitUntil: 'load', timeout: 20000 }); await page.waitForTimeout(700);
  return page;
}
const state = p => p.evaluate(() => JSON.parse(localStorage.getItem('glowup.v1') || 'null'));
module.exports = { chromium, serve, open, state, SIZES };
