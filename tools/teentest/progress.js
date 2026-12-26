// Saved progress must survive: open as each person, use the app, reload, compare. Usage: node progress.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { store, PEOPLE, key } = require('./people');
const root = process.argv[2], sum = s => ({ days: Object.keys(s.days).length, mins: Object.values(s.days).reduce((a, d) => a + (d.mins || 0), 0), checkins: Object.keys(s.checkins).length, best: s.best, spent: (s.bolts || {}).spent, nick: s.profile.nick, quiz: JSON.stringify(s.answers), fit: (s.fit || []).length, wind: JSON.stringify(s.wind) });
const WANT = { member: { streak: 42 }, back: { streak: 0, best: 30 }, saver: { streak: 12, frozen: 1 }, fresh: { streak: 0 } };
(async () => {
  const srv = await serve(root), br = await chromium.launch(); let bad = 0;
  const jobs = []; for (const who in WANT) for (const size of ['phone', 'laptop']) jobs.push([who, size]);
  const run = async ([who, size]) => {
    const fail = m => { bad++; out.push('  FAIL ' + m); }, out = [`${who}, ${size}`], st = store(who), before = PEOPLE[who]().S, p = await open(br, srv.url, size, st);
    try {
      const A = sum(before), one = await state(p);
      const cmp = (b, w, skip = []) => { for (const k in A) if (!skip.includes(k) && A[k] !== undefined && b[k] !== A[k]) fail(`${w}: ${k} was ${String(A[k]).slice(0, 80)}, now ${String(b[k]).slice(0, 80)}`); };
      cmp(sum(one), 'after opening');
      const st0 = +(await p.evaluate(() => document.getElementById('sStreak').textContent || document.getElementById('topStreakNum').textContent)), w = WANT[who];
      const top = +(await p.evaluate(() => document.getElementById('topStreakNum').textContent)); if (top !== w.streak) fail(`streak shows ${top} (progress ${st0}), should be ${w.streak}`);
      if (w.frozen && !one.frozen[key(1)]) fail('Streak Saver was not used for yesterday');
      out.push('  coach says: ' + (await p.locator('#nvcSay').innerText()).replace(/\s+/g, ' '));
      const wide = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (wide > 1) fail(`home is ${wide}px wider than the screen`);
      await p.screenshot({ path: `/tmp/tt/home-${who}-${size}.png` });
      // a real day: water, plate, easy log of PE, check-in saved
      await p.evaluate(() => document.querySelector('[data-nvc=water]').click()); await p.waitForTimeout(300);
      for (let i = 0; i < 3; i++) { await p.locator('[data-nvc-do=w250]:visible').first().click(); await p.waitForTimeout(80); }
      await p.locator('[data-nvc-do=wundo]:visible').first().click();
      await p.evaluate(() => { document.querySelector('[data-nvc=food]').click(); document.querySelector('[data-nvc-do=plate],[data-nvc-do=mealok]').click(); document.querySelector('[data-nvc=move]').click(); }); await p.waitForTimeout(300);
      const opened = await p.evaluate(() => { const b = document.querySelector('[data-nvo=other]'); if (!b) return false; b.click(); return true; }); await p.waitForTimeout(500);
      if (!opened) fail('no way to "Moved another way?" from Workout');
      await p.locator('#logType button:visible').first().click(); await p.locator('#logMinsTxt').fill('30 min'); await p.locator('#logAdd').click(); await p.waitForTimeout(500);
      const two = await state(p), t = key(0), ml = (two.checkins[t] || {}).ml; 
      if (!two.days[t] || two.days[t].mins !== 30) fail('30 minutes logged, saved as ' + JSON.stringify(two.days[t]));
      if (!(two.checkins[t] && two.checkins[t].food === true)) fail('good plate not saved'); if (ml !== undefined && ml !== 500) fail('3 glasses minus 1 = 500 ml, saved ' + ml);
      await p.reload(); await p.waitForTimeout(1300);
      const three = await state(p), S3 = +(await p.evaluate(() => document.getElementById('topStreakNum').textContent)); if (S3 !== w.streak + 1) fail(`streak after moving and reloading shows ${S3}, should be ${w.streak + 1}`);
      const B = sum(three), D = A.days + 1; if (B.days !== D) fail(`days ${B.days}, should be ${D}`); if (B.mins !== A.mins + 30) fail(`minutes ${B.mins}, should be ${A.mins + 30}`);
      if (B.best < A.best) fail(`best streak dropped from ${A.best} to ${B.best}`); if (who === 'member' && B.best !== 43) out.push('  note: best streak saved ' + B.best);
      cmp(B, 'after a day', ['days', 'mins', 'checkins', 'best']);
      const body = JSON.parse(await p.evaluate(() => localStorage.getItem('novamo.body'))); if (JSON.stringify(body.log) !== JSON.stringify(PEOPLE[who]().body.log)) fail('body numbers changed');
      // next morning: the page is opened a day later
      out.push('  ok to day end: streak ' + S3 + ', best ' + B.best + ', ' + B.mins + ' minutes');
    } catch (e) { fail(String(e).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: `/tmp/tt/fail-${who}-${size}.png` }).catch(() => {}); }
    if (p.errs.length) fail('page errors: ' + [...new Set(p.errs)].join(' ;; ')); console.log(out.join('\n')); await p.context().close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await run(j); }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
