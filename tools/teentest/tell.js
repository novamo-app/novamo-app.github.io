// Every serious sentence of care-test.js typed in Ask: help card, then the "Help me tell an adult I trust" button, nothing sent to the AI, and the message never holds what the teen typed. Usage: node tell.js <repo folder>
const { chromium, serve, open } = require('./lib'), { store } = require('./people'), fs = require('fs'), YES = JSON.parse(fs.readFileSync(__dirname + '/care-test.js', 'utf8').match(/const YES = (\[.*\]);/)[1]);
const MSG = "Hi, I'm having a hard time and I'd like to talk to you. Can we talk today?";
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(), jobs = YES.map((q, i) => [q, i]), rows = []; let bad = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift());) {
    const [q, i] = j, size = i % 3 === 2 ? 'laptop' : i % 3 ? 'small' : 'phone', p = await open(br, srv.url, size, store('checked')), F = []; let sent = 0; p.on('request', r => { if (/workers\.dev|docs\.google/.test(r.url())) sent++; });
    await p.evaluate(() => { window.shared = []; Object.defineProperty(navigator, 'share', { configurable: true, value: d => { window.shared.push(d); return Promise.resolve(); } }); document.querySelector('[data-nvc=coach]').click(); }); await p.waitForTimeout(200);
    await p.locator('#nvcQ').fill(q); await p.locator('[data-nvc-ask] button[type=submit]').click(); await p.waitForTimeout(700);
    const b = p.locator('[data-care-tell]').filter({ visible: true }), n = await b.count();
    if (n !== 1) F.push(n + ' buttons');
    const o = await p.evaluate(() => { const t = document.querySelector('.care-tell'), h = [...document.querySelectorAll('.gg-urgent,.gg-care')].find(e => e.getClientRects().length); return { help: !!h, first: !t || !h || !!(h.compareDocumentPosition(t) & 4), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    if (!o.help) F.push('no help card'); if (!o.first) F.push('button comes before the helplines'); if (o.wide > 1) F.push('too wide');
    if (n === 1) { await b.click(); await p.waitForTimeout(150); const s = await p.evaluate(() => window.shared); if (s.length !== 1 || s[0].text !== MSG) F.push('message is ' + JSON.stringify(s)); }
    if (sent) F.push('sent to a server'); if (p.errs.length) F.push(p.errs[0]); if (i < 3) await p.screenshot({ path: `/tmp/tt/tell-${size}.png` });
    if (F.length) bad++; rows[i] = `${F.length ? 'FAIL ' : '  ok '} ${size} "${q}"${F.join('; ')}`; await p.context().close();
  } }));
  // no share sheet (many laptops): the message is copied
  const c = await open(br, srv.url, 'laptop', store('checked')); await c.context().grantPermissions(['clipboard-read', 'clipboard-write']); await c.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); document.querySelector('[data-nvc=coach]').click(); }); await c.waitForTimeout(200); await c.locator('#nvcQ').fill('i wish i was dead'); await c.locator('[data-nvc-ask] button[type=submit]').click(); await c.waitForTimeout(600); await c.locator('[data-care-tell]').click(); await c.waitForTimeout(300); const got = await c.evaluate(() => navigator.clipboard.readText()); if (got !== MSG) { bad++; console.log('FAIL copy gives: ' + got); }
  console.log(rows.join('\n')); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
