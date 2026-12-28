// Private medals: earned for quiet wins, kept, never shown to friends, one new-medal note, a share picture. Usage: node medals.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, store, key } = require('./people');
const from = P => ({ 'glowup.v1': JSON.stringify(P.S), 'novamo.body': JSON.stringify(P.body) });
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
  const click = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true; }, q);
  const T = [
    ...['phone', 'small', 'laptop'].map(size => async () => { // someone with weeks of wins already
      const p = await open(br, srv.url, size, store('member')), s = await state(p), g = Object.keys(s.medals || {}).sort().join();
      ok(g === 'honest,sleep,strong,tired', size + ' old wins found: ' + g); ok(await p.locator('#nvcMd').isHidden(), size + ' no pile of pop-ups the first time');
      await click(p, '#nvcCore'); await click(p, '[data-nvc-open=progress]'); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/tt/medals-tile-${size}.png` });
      ok(await click(p, '[data-nvc-do=medals]'), size + ' reached from Progress'); await p.waitForTimeout(900); ok(await p.locator('.nvmd').count() === 8 && await p.locator('.nvmd.on').count() === 4, size + ' 8 medals, 4 earned');
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), size + ' fits the width'); await p.screenshot({ path: `/tmp/tt/medals-${size}.png`, fullPage: true });
      if (size === 'laptop') { const [d] = await Promise.all([p.waitForEvent('download'), click(p, '[data-nvc-do="mdshare:strong"]')]); await d.saveAs('/tmp/tt/medal-share.png'); ok(require('fs').statSync('/tmp/tt/medal-share.png').size > 20000, 'share picture made'); }
      ok(!/medal/i.test(await p.evaluate(() => fetch('index.html').then(r => r.text()).then(t => (t.match(/function frBadges\(\)[^\n]*/) || [''])[0]))), size + ' friends get badges, not medals'); ok(!p.errs.length, size + ' no page errors ' + p.errs.join(' ;; ')); await p.context().close();
    }),
    async () => { // back after 9 days off: moving today earns "Came back" and shows it once
      const P = PEOPLE.back(); P.S.medals = {}; const p = await open(br, srv.url, 'phone', from(P)); const s0 = await state(p); ok(!s0.medals.back, 'not earned before moving');
      await p.evaluate(k => { const s = JSON.parse(localStorage.getItem('glowup.v1')); s.days[k] = { cards: ['lib:legs'], mins: 12, feel: 'great', other: [] }; const set = Storage.prototype.setItem; set.call(localStorage, 'glowup.v1', JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, key(0));
      await p.reload(); await p.waitForTimeout(900); const s = await state(p); ok(s.medals.back === key(0), 'Came back earned'); ok(/Came back/.test(await p.locator('#nvcMd').innerText()), 'new-medal note on Home'); await p.screenshot({ path: '/tmp/tt/medals-new.png' });
      await click(p, '#nvcMd'); await p.waitForTimeout(300); await click(p, '[data-nvc-back]'); await p.waitForTimeout(300); ok(await p.locator('#nvcMd').isHidden(), 'the note goes away after looking'); ok(!p.errs.length, 'no page errors ' + p.errs.join(' ;; ')); await p.context().close();
    },
    async () => { // first day: nothing earned
      const p = await open(br, srv.url, 'phone', store('fresh')), s = await state(p); ok(Object.keys(s.medals || {}).length === 0 && await p.locator('#nvcMd').isHidden(), 'new teen starts at 0'); await p.context().close();
    }
  ];
  await Promise.all(T.map(t => t().catch(e => ok(false, String(e).split('\n')[0])))); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
