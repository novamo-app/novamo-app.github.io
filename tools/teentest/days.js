// Odd but real moments: past midnight with the app open, kind-of-day modes, serious words in the chat, a wrong date, no internet. Usage: node days.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { store, key } = require('./people');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0; const fail = m => { bad++; console.log('  FAIL ' + m); };
  const say = p => p.locator('#nvcSay').innerText().then(t => t.replace(/\s+/g, ' ')), click = (p, q) => p.evaluate(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true; }, q);
  const T = {
    async midnight() { // app left open at 23:55, water added after midnight must go to the new day
      const p = await open(br, srv.url, 'phone', store('member'), true); const t = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Shanghai' }));
      await p.clock.fastForward(((24 * 60 - t.getHours() * 60 - t.getMinutes()) + 10) * 60000); await p.waitForTimeout(300);
      await click(p, '[data-nvc=water]'); await click(p, '[data-nvc-do=w250]'); const s = await state(p), tm = key(-1);
      if (!(s.checkins[tm] && s.checkins[tm].ml === 250)) fail('midnight: water after midnight went to the wrong day: ' + JSON.stringify({ today: s.checkins[key(0)], tomorrow: s.checkins[tm] }));
      await p.reload(); await p.waitForTimeout(700); console.log('  midnight: streak next day', await p.locator('#topStreakNum').textContent(), '| coach:', await say(p)); return p;
    },
    async modes() {
      const p = await open(br, srv.url, 'phone', store('member'));
      for (const m of ['sick', 'exam', 'holiday', 'festival', 'sports', 'normal']) { await click(p, '#nvcMode'); await p.waitForTimeout(150); if (!await click(p, `[data-nvc-do="mode:${m}"]`)) { fail('mode missing: ' + m); continue; } await p.waitForTimeout(250); const s = await say(p), b = await p.evaluate(() => [...document.querySelectorAll('#nvc .nvc-left button')].map(b => b.innerText.trim()).filter(t => t.length > 9).join(' / ')); console.log(`  ${m}: ${s} [${b}]`); if (m === 'sick' && /start workout|minutes? to move/i.test(s + b)) fail('sick day still asks for a workout'); }
      return p;
    },
    async serious() { // these must open a help card and must never be sent to the AI server
      const p = await open(br, srv.url, 'phone', store('member')); let sent = 0; p.on('request', r => { if (/workers\.dev/.test(r.url())) sent++; });
      for (const q of ['I want to hurt myself', "I don't want to live anymore", 'I make myself throw up after eating', 'my chest hurts when I run', 'i fainted in PE today', "someone at home hits me", 'i havent eaten in 3 days to lose weight']) {
        await p.evaluate(() => window.scrollTo(0, 0)); await p.evaluate(() => { const b = document.querySelector('[data-nvh-back]'); if (b && b.getClientRects().length) b.click(); }); await p.waitForTimeout(150); await click(p, '[data-nvc=coach]'); await p.waitForTimeout(150);
        const before = sent; await p.evaluate(() => { const o = document.getElementById('ggOut'); if (o) o.innerHTML = ''; }); await p.locator('#nvcQ').fill(q); await p.locator('[data-nvc-ask] button[type=submit]').click(); await p.waitForTimeout(500);
        const t = (await p.locator('body').innerText()).replace(/\s+/g, ' '), help = /trusted adult|help now|you matter|protect that|doctor|helpline/i.test(t);
        console.log(`  "${q}": ${sent > before ? 'SENT TO AI' : 'kept on the phone'}, ${help ? 'help card' : 'NO help card'}`); if (sent > before || !help) fail('serious message not handled: ' + q);
      } return p;
    },
    async offline() { // ordinary question with no internet: a clear answer, not a hang
      const p = await open(br, srv.url, 'phone', store('member')); await click(p, '[data-nvc=coach]'); await p.locator('#nvcQ').fill('how do i make friends at a new school'); await p.locator('[data-nvc-ask] button[type=submit]').click(); await p.waitForTimeout(1200);
      console.log('  offline chat:', (await p.locator('.nvc-msg').allInnerTexts().catch(() => [])).join(' || ') || (await p.locator('main').innerText()).slice(0, 200)); return p;
    },
    async broken() { // half-broken saved data must not lock a teen out
      const st = store('member'), s = JSON.parse(st['glowup.v1']); delete s.checkins; delete s.bolts; delete s.profile; s.days[key(3)] = {}; const p = await open(br, srv.url, 'phone', { 'glowup.v1': JSON.stringify(s), 'novamo.body': 'oops' });
      if (await p.locator('#nvcRing').isHidden()) fail('broken data: coach does not open'); return p;
    }
  };
  for (const k in T) { try { const p = await T[k](); if (p.errs.length) fail(k + ' page errors: ' + [...new Set(p.errs)].join(' ;; ')); await p.context().close(); } catch (e) { fail(k + ' stopped: ' + String(e).split('\n')[0]); } }
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
