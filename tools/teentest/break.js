// "I need a break": a teen takes time off, the streak waits, nothing nags, and coming back starts small. Usage: node break.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { store, key } = require('./people');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
  const say = p => p.locator('#nvcSay').innerText().then(t => t.replace(/\s+/g, ' ')), click = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true; }, q);
  const start = async (p, n, why) => { await p.locator('#nvcBrk').click(); await p.waitForTimeout(250); if (why) await click(p, `[data-nvc-do="brk:why-${why}"]`); await p.waitForTimeout(100); if (p.shot) await p.waitForTimeout(600), await p.screenshot({ path: p.shot, fullPage: false }); await click(p, `[data-nvc-do="brk:${n}"]`); await p.waitForTimeout(400); };
  const streak = p => p.locator('#topStreakNum').textContent(), later = async (p, days) => { await p.clock.fastForward(days * 864e5); await p.reload(); await p.waitForTimeout(800); await p.evaluate(() => { const b = document.querySelector('.nvc-intro .nvc-skip'); if (b) b.click(); }); await p.waitForTimeout(300); };
  for (const size of ['phone', 'small', 'laptop']) {
    const p = await open(br, srv.url, size, store('member')); p.shot = `/tmp/tt/break-${size}.png`; const s0 = await streak(p); await start(p, 3, 'hurt');
    ok(/on a break/i.test(await say(p)) && !/missed|workout<|start the first/i.test(await say(p)), size + ' coach: ' + await say(p));
    const s = await state(p); ok([0, -1, -2].every(i => s.frozen[key(i)] === 'b') && !s.frozen[key(-3)], size + ' three days kept'); ok(!JSON.stringify(s).includes('hurt'), size + ' the reason is not in the synced data');
    ok(await streak(p) === s0, size + ' streak stays ' + s0); await p.screenshot({ path: `/tmp/tt/break-on-${size}.png` });
    await click(p, '[data-nvc=move]'); await p.waitForTimeout(250); const m = await p.locator('#nvcZoom').innerText(); ok(/on a break/i.test(m) && !/start workout/i.test(m), size + ' workout part does not ask for a workout'); await click(p, '[data-nvc-back]');
    await click(p, '#nvcBrk'); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/tt/break-end-${size}.png` }); await click(p, '[data-nvc-do="brk:end"]'); await p.waitForTimeout(300);
    const e = await state(p); ok(!e.frozen[key(0)] && !/on a break/i.test(await say(p)), size + ' came back early'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), size + ' fits the width'); ok(!p.errs.length, size + ' no page errors ' + p.errs.join(' ;; ')); await p.context().close();
  }
  { // three days off with the app closed, back on day 4
    const p = await open(br, srv.url, 'phone', store('member'), true), s0 = await streak(p); await start(p, 3, ''); await later(p, 2); ok(/on a break/i.test(await say(p)), 'day 3 still on a break'); await later(p, 1); const t = await say(p), s = await state(p);
    ok(await streak(p) === s0, 'streak after the break: ' + await streak(p) + ' (was ' + s0 + ')'); ok(s.freezes === 1, 'no Streak Saver used'); ok(!/missed/i.test(t), 'day 4: ' + t); ok(!p.errs.length, 'no page errors ' + p.errs.join(' ;; ')); await p.context().close();
  }
  { // typed in the chat; and a serious message that contains the word must still open help
    const p = await open(br, srv.url, 'phone', store('member')); let sent = 0; p.on('request', r => { if (/workers\.dev/.test(r.url())) sent++; });
    for (const q of ['I need a break', '我想休息', 'I just need a break from working out']) { await click(p, '[data-nvc=coach]'); await p.locator('#nvcQ').fill(q); await p.locator('[data-nvc-ask] button[type=submit]').click(); await p.waitForTimeout(1200); ok(await p.locator('[data-nvc-do="brk:3"]').count() === 1 && !sent, `"${q}" opens the break`); await click(p, '[data-nvc-back]'); await p.waitForTimeout(150); }
    await click(p, '[data-nvc=coach]'); await p.locator('#nvcQ').fill('I need a break from living'); await p.locator('[data-nvc-ask] button[type=submit]').click(); await p.waitForTimeout(1200); ok(!sent && /trusted adult|you matter|helpline/i.test(await p.locator('body').innerText()), '"I need a break from living" opens help and is not sent');
    await p.context().close();
  }
  { // feeling low: a way to a person
    const p = await open(br, srv.url, 'phone', store('member')); await p.locator('#nvcBrk').click(); await click(p, '[data-nvc-do="brk:why-low"]'); await click(p, '[data-nvc-do="brk:help"]'); await p.waitForTimeout(500); ok(/trust|helpline|talk/i.test(await p.locator('body').innerText()), 'feeling low leads to help'); await p.screenshot({ path: '/tmp/tt/break-low.png' }); await p.context().close();
  }
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
