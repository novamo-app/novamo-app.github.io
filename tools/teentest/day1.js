// A new teen's first day after the quiz, all by tapping the coach's big button: check in, first workout, water, bedtime. Then the next morning.
// Run newvisitor.js first: it leaves the new teen's saved data in /tmp/tt. Usage: node day1.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { store, key } = require('./people'), fs = require('fs');
const at = t => new Date(`${key(0)}T${t}:00+08:00`);
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  const say = p => p.evaluate(() => { const b = document.querySelector('.nvc-gob'); return document.getElementById('nvcSay').innerText.replace(/\s+/g, ' ') + ' [' + (b ? b.innerText.trim() : 'no button') + ']'; });
  const jobs = [['phone', '16:00'], ['small', '08:10'], ['laptop', '21:20'], ['phone', '18:40']];
  await Promise.all(jobs.map(async ([size, time]) => {
    const out = [`new teen, ${size}, starts at ${time}`], fail = m => { bad++; out.push('  FAIL ' + m); }, st = JSON.parse(fs.readFileSync(`/tmp/tt/store-${size}.json`)); delete st.teentest;
    if (!JSON.parse(st['glowup.v1']).day1) fail('the quiz did not start day 1'); else if (!fs.readFileSync(`/tmp/tt/store-${size}.json`, 'utf8').includes(key(0))) { fail('the saved teen is from another day: run newvisitor.js again first'); return console.log(out.join('\n')); }
    const p = await open(br, srv.url, size, st, at(time)), tap = async q => { const e = p.locator(q).filter({ visible: true }).first(); if (!(await e.click({ timeout: 2500 }).then(() => 1, () => 0))) { fail('could not tap ' + q); await p.screenshot({ path: `/tmp/tt/day1-stuck-${size}.png` }); throw new Error('stuck'); } await p.waitForTimeout(350); };
    try {
      for (let k = 0; k < 4 && await p.locator('#onb').isVisible(); k++) { out.push('    profile box: ' + (await p.locator('#onb h2').innerText())); await tap('#onb .btn.cyan'); } // colour picker, once
      { const sk = p.locator('.nvc-skip'); if (await sk.count()) { await sk.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(700); } }
      const done = []; let last = '';
      for (let i = 0; i < 9; i++) {
        let s = await say(p); for (let w = 0; w < 5 && s === last && !/Wind down for bed/.test(s); w++) { await p.waitForTimeout(500); s = await say(p); } /* a busy computer paints late */ out.push('  ' + s); if (s === last && /Wind down for bed/.test(s)) { out.pop(); break; } /* the last thing of the day stays */ if (s === last) { fail('the coach did not move on'); break; } last = s; await p.screenshot({ path: `/tmp/tt/day1-${size}-${i}.png` });
        const act = await p.evaluate(() => { const b = document.querySelector('.nvc-gob'); return b ? b.getAttribute('data-nvc-do') || 'open:' + b.getAttribute('data-nvc-open') : ''; }); if (/^open:|^$/.test(act)) break; done.push(act); await tap('.nvc-gob');
        if (act === 'ci') { const L = p.locator('#ciRows button'); for (const t of ['Great', 'Yes']) { const e = p.locator('#ciRows button').filter({ hasText: new RegExp('^' + t + '$') }).filter({ visible: true }).first(); if (await e.count()) await e.click(); } await tap('#ciSave'); await p.waitForTimeout(600); if (await p.locator('#nvcRing').isHidden() && await p.locator('.nvc-gob').isHidden()) { const b = p.locator('#vCheckin button').filter({ visible: true }); out.push('    (went back by hand)'); await tap('#vCheckin .pp-back'); } }
        else if (act === 'move') { if (await p.locator('#timer').isHidden()) await tap('#misBody button:text-is("Start")'); const n = p.locator('button:text-is("Not now")').filter({ visible: true }); if (await n.count()) await n.first().click(); for (let k = 0; k < 1500 && (k % 20 || await p.locator('#timer').isVisible()); k++) await p.clock.fastForward(1000); await p.waitForTimeout(800); await p.screenshot({ path: `/tmp/tt/day1-${size}-result.png` }); if (!((await state(p)).days[key(0)] || { cards: [] }).cards.length) fail('the first workout was not saved'); const x = p.locator('.res-card button').filter({ visible: true }); out.push('    after the workout: ' + (await x.allInnerTexts()).join(' | ')); await x.last().click(); await p.waitForTimeout(400); if (await p.locator('.nvc-gob').isHidden()) await tap('[data-nvh-back], .nvo-hd button'); }
        else if (act === 'wind') { if (await p.locator('#wdWake').count()) { await p.locator('#wdWake').fill('06:30'); await tap('#wdSave'); const s2 = await state(p); if (!(s2.wind && s2.wind.wake === '06:30')) fail('wake time not saved'); out.push('    bedtime plan saved: ' + JSON.stringify(s2.wind)); } await p.screenshot({ path: `/tmp/tt/day1-${size}-wind.png` }); const c = p.locator('[aria-label="Close calm corner"]').filter({ visible: true }); if (await c.count()) await c.first().click(); await p.waitForTimeout(400); }
        else if (act === 'calm') { const c = p.locator('[aria-label="Close calm corner"]').filter({ visible: true }); if (await c.count()) await c.first().click(); break; }
      }
      out.push('  did: ' + done.join(', ')); const s = await state(p); await p.context().close();
      const n = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(s), 'novamo.body': st['novamo.body'] || '{}' }, new Date(at('10:00').getTime() + 864e5)); const sk = n.locator('.nvc-skip'); if (await sk.count()) await sk.click().catch(() => {}); const t = await say(n); out.push('  next morning: ' + t + ' streak ' + await n.locator('#topStreakNum').textContent()); if (/day 1/i.test(t)) fail('still day 1 the next morning'); if (n.errs.length) fail(n.errs[0]); await n.context().close();
    } catch (e) { fail(String(e).split('\n')[0]); }
    if (p.errs.length) fail('page error ' + p.errs[0]); console.log(out.join('\n'));
  }));
  // a member who changes quiz answers must not start day 1 again
  const m = await open(br, srv.url, 'phone', store('member')); if (/day 1/i.test(await say(m)) || (await state(m)).day1) { bad++; console.log('  FAIL an old member sees day 1'); }
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
