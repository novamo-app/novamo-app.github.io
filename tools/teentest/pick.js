// "Pick a workout" (body part, time, how hard) and "What this did for you" on the results screen. Usage: node pick.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, store, key } = require('./people');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; if (!c || m) console.log((c ? '  ok   ' : '  FAIL ') + m); };
  const click = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true; }, q), go = async p => { await click(p, '[data-nvc=move]'); await p.waitForTimeout(150); return click(p, '[data-nvc-do=pick]'); };
  const T = [
    ...['phone', 'small', 'laptop'].map(size => async () => {
      const p = await open(br, srv.url, size, store('member')); ok(await go(p), size + ' reached from Workout'); await p.waitForTimeout(800); let far = [], n = 0;
      for (const b of ['full', 'legs', 'glutes', 'core', 'arms', 'shoulders', 'back', 'sweat', 'stretch']) for (const h of ['easy', 'normal', 'hard']) for (const t of [5, 10, 15, 20]) {
        const r = await p.evaluate(L => { L.forEach(q => document.querySelector(`[data-nvc-do="${q}"]`).click()); const z = document.querySelector('#nvcZoom'); return [+(z.innerText.match(/About (\d+)/) || [])[1], [...z.querySelectorAll('.nvc-list li')].map(e => e.innerText)]; }, ['pk:b:' + b, 'pk:h:' + h, 'pk:t:' + t]); n++;
        if (!(Math.abs(r[0] - t) <= (t < 10 ? 1 : 2)) || r[1].length < 3 || new Set(r[1]).size !== r[1].length) far.push([b, h, t, ...r].join(' ')); }
      ok(!far.length, `${size} ${n} picks are close to the time, 3+ different moves ` + far.slice(0, 6).join(' | ')); ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), size + ' fits the width');
      await click(p, '[data-nvc-do="pk:b:legs"]'); await click(p, '[data-nvc-do="pk:t:10"]'); await click(p, '[data-nvc-do="pk:h:normal"]'); await p.waitForTimeout(200); await p.screenshot({ path: `/tmp/tt/pick-${size}.png`, fullPage: true }); ok(!p.errs.length, size + ' no page errors ' + p.errs.join(' ;; ')); await p.context().close();
    }),
    ...['phone', 'laptop'].map(size => async () => { // do a 5-minute one to the end
      const p = await open(br, srv.url, size, store('member'), true); await go(p); await click(p, '[data-nvc-do="pk:b:legs"]'); await click(p, '[data-nvc-do="pk:t:5"]'); await click(p, '[data-nvc-do="pkgo"]'); await p.waitForTimeout(300); ok(await p.locator('#timer').isVisible(), size + ' timer opens');
      await p.waitForTimeout(700); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Not now' && b.getClientRects().length); if (b) b.click(); }); let i = 0; while (i < 700 && (i % 20 || await p.locator('#timer').isVisible())) { await p.clock.fastForward(1000); i++; } await p.waitForTimeout(500);
      const w = await p.locator('.res-why').innerText().catch(() => ''); ok(/legs \+ glutes/i.test(w), size + ' says what it did: ' + w.replace(/\s+/g, ' ')); await p.locator('.res-why').scrollIntoViewIfNeeded(); await p.screenshot({ path: `/tmp/tt/why-${size}.png` });
      const m = (await state(p)).days[key(0)].mins; ok(m >= 3 && m <= 7, size + ' minutes saved: ' + m); ok(!p.errs.length, size + ' no page errors ' + p.errs.join(' ;; ')); await p.context().close();
    }),
    async () => { // moves to avoid stay out, and no workout when something hurts
      const P = PEOPLE.checked(); P.S.answers.avoid = ['knees']; const st = o => ({ 'glowup.v1': JSON.stringify(o.S), 'novamo.body': JSON.stringify(o.body) }); let p = await open(br, srv.url, 'phone', st(P)); await go(p); await click(p, '[data-nvc-do="pk:b:legs"]'); const L = await p.locator('#nvcZoom .nvc-list').innerText(); ok(!/lunge|split squat|squat jump/i.test(L), 'sore knees: ' + L.replace(/\n/g, ', ')); await p.context().close();
      P.S.checkins[key(0)].sore = 'pain'; p = await open(br, srv.url, 'phone', st(P)); ok(!await go(p), 'something hurts: no Pick a workout'); await p.context().close();
    }
  ];
  await Promise.all(T.map(t => t().catch(e => ok(false, String(e).split('\n')[0])))); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
