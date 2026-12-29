// "Walk or run with me": the coach's voice through every plan, start to end. Usage: node outside.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, store, key } = require('./people');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
  const click = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true; }, q);
  const go = async p => { await click(p, '[data-nvc=move]'); await p.waitForTimeout(150); return click(p, '[data-nvc-do="outside"]'); };
  const hear = p => p.evaluate(() => { window.__said = []; window.speechSynthesis.speak = u => window.__said.push(u.text); });
  const st = o => ({ 'glowup.v1': JSON.stringify(o.S), 'novamo.body': JSON.stringify(o.body) });
  const T = [
    ...[['phone', 'walk10', 10, 0], ['small', 'walk20', 20, 0], ['laptop', 'run1', 20, 4], ['phone', 'run2', 25, 4], ['small', 'run3', 20, 1]].map(([size, id, min, jogs]) => async () => {
      const w = size + ' ' + id, p = await open(br, srv.url, size, store('member'), true); await hear(p); ok(await go(p), w + ' reached from Workout'); await click(p, `[data-nvc-do="rn:${id}"]`); await p.clock.runFor(900);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), w + ' fits'); if (id !== 'run3' && id !== 'walk20') await p.screenshot({ path: `/tmp/tt/out-${size}-${id}.png`, fullPage: true });
      const before = ((await state(p)).days[key(0)] || {}).mins || 0; await click(p, `[data-nvc-do="rngo:${id}"]`);
      const at = []; let n = 0;
      for (let s = 0; s < min * 60 + 5; s += 5) { await p.clock.runFor(5000); const L = await p.evaluate(() => window.__said.splice(0)); if (L.length) at.push([s, L.join(' ')]); if (s === 300) await p.screenshot({ path: `/tmp/tt/out-run-${size}.png` });
        if (s === 100) { await click(p, '#wkPause'); await p.clock.runFor(60000); const q = await p.evaluate(() => window.__said.splice(0)); ok(!q.length, w + ' quiet while paused ' + q.join('')); await click(p, '#wkPause'); } n++; }
      const all = at.map(x => x[1]).join(' | '), gap = Math.min(...at.slice(1).map((x, i) => x[0] - at[i][0]));
      ok(/easy walk to warm up/.test(at[0] && at[0][1]) && /halfway/.test(all) && /One minute left/.test(all) && /You did it/.test(all) && /Walk slowly/.test(all), w + ` says the start, halfway, last minute and the end (${at.length} times)`);
      ok((all.match(/Time to jog|Last jog/g) || []).length === jogs, w + ' jogs: ' + jogs); ok(gap >= 10, w + ' never talks over itself, smallest gap ' + gap + ' s'); if (process.argv[3]) console.log(at.map(x => '    ' + x.join('s ')).join('\n'));
      ok(await p.locator('#wkAsk').isVisible(), w + ' asks how far (no sensors here)'); await click(p, '#wkAskSkip'); const d = (await state(p)).days[key(0)], o = d.other[d.other.length - 1];
      ok(o.m === min && o.t === (jogs ? 'custom:Run' : 'custom:Walk') && d.mins > before, w + ' saved ' + JSON.stringify(o)); await p.screenshot({ path: `/tmp/tt/out-done-${size}.png` }); await click(p, '#wkEnd');
      ok(!await p.locator('#wkOv').isVisible(), w + ' closes back to the coach'); ok(!p.errs.length, w + ' no page errors ' + p.errs.join(' ;; ')); await p.context().close();
    }),
    async () => { // reload in the middle: same plan, same place, no old lines read again; phone asleep: no pile of lines
      const p = await open(br, srv.url, 'phone', store('member'), true); await hear(p); await go(p); await click(p, '[data-nvc-do="rngo:run1"]'); await p.clock.runFor(320000); await p.reload(); await p.clock.runFor(1500); await hear(p);
      ok(await p.locator('#wkOv').isVisible(), 'reload: still there'); await click(p, '#wkPause'); await p.clock.runFor(10000); let L = await p.evaluate(() => window.__said.splice(0)); ok(!/warm up|Time to jog\. /.test(L.join(' ')), 'reload: old lines not repeated: ' + L.join(' ')); ok(/Walk and breathe/.test(await p.locator('#wkPart').innerText()), 'reload: right part');
      await p.clock.fastForward(300000); await p.clock.runFor(3000); L = await p.evaluate(() => window.__said.splice(0)); ok(L.length <= 3, 'asleep 5 minutes: ' + L.length + ' lines'); await p.clock.fastForward(3600000); await p.clock.runFor(2000); await click(p, '#wkAskSkip'); const o = (await state(p)).days[key(0)].other.pop(); ok(o.m === 20, 'asleep an hour: saves the plan only, ' + o.m + ' min'); ok(!p.errs.length, 'reload: no page errors ' + p.errs.join(';')); await p.context().close();
    },
    async () => { // free walk as before; sore knees = walks only; pain = nothing; voice off = offered
      let p = await open(br, srv.url, 'phone', store('member'), true); await hear(p); await click(p, '#wkGo'); await p.clock.runFor(310000); let L = (await p.evaluate(() => window.__said)).join(' '); ok(/Walk started/.test(L) && /5 minutes! Keep going/.test(L) && !/warm up/.test(L) && !await p.locator('#wkPart').isVisible(), 'free walk works as before: ' + L); await p.context().close();
      const P = PEOPLE.checked(); P.S.answers.avoid = ['knees']; P.S.sound = false; p = await open(br, srv.url, 'phone', st(P)); await go(p); await p.waitForTimeout(300); const t = await p.locator('#nvcZoom').innerText(); ok(/Easy walk/.test(t) && !/First run/.test(t), 'sore knees: walks only'); ok(/Turn my voice on/.test(t), 'voice off: offered'); await click(p, '[data-nvc-do=rnvoice]'); ok((await state(p)).sound === true, 'voice on again'); await p.context().close();
      P.S.checkins[key(0)].sore = 'pain'; p = await open(br, srv.url, 'phone', st(P)); ok(!await go(p), 'something hurts: not offered'); await p.context().close();
    }
  ];
  await Promise.all(T.map(t => t().catch(e => ok(false, String(e).split('\n')[0])))); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
