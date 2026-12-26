// The check-in as a chat: answer every question as different teens, go back, leave half way, and check the answers are kept. Usage: node checkin.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, key } = require('./people'), at = t => new Date(`${key(0)}T${t}:00+08:00`);
const T = [ // name, size, moved today?, sleep, taps for treats/food/mood, age
  ['good day', 'phone', true, ['22:00', '07:00'], ['0'], 'y', 'great', 'friends', 15], ['rough day', 'small', false, ['01:00', '06:30'], ['3', 'Bubble tea', 'meh'], 'n', 'tired', 'stress', 15],
  ['tired from school', 'laptop', false, ['23:00', '07:00'], ['1', 'Candy or chocolate', 'good'], 'y', 'tired', 'school', 14], ['tired from sport', 'phone', true, ['22:30', '06:30'], ['0'], 'y', 'tired', 'sport', 14], ['18 year old, 7.5 hours', 'landscape', true, ['23:30', '07:00'], ['0'], 'y', 'okay', 'walk', 18]];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(T.map(async ([name, size, mv, sl, tr, food, mood, why, age]) => {
    const out = [`${name} (${size})`], fail = m => { bad++; out.push('  FAIL ' + m); }, S = PEOPLE.member().S; delete S.checkins[key(0)]; S.answers.age = String(age); S.birth = (new Date().getFullYear() - age) + '-05-03'; if (mv) S.days[key(0)] = JSON.parse(JSON.stringify(S.days[key(1)])); else delete S.days[key(0)];
    const p = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(S) }, at('19:00')), cur = p.locator('#ciRows .ci-row.cur'), q = async () => (await cur.count()) ? (await cur.locator('.ci-q').innerText()) : 'END', tick = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(120); };
    const say = async () => out.push('    ' + (await cur.innerText()).replace(/\s+/g, ' ').slice(0, 330)), tap = async s => { const e = cur.locator(s).filter({ visible: true }).first(); await e.click(); await tick(100); }, on = async n => { const r = p.locator('#ciRows .ci-nav [data-ci-to]').last(), h = await r.boundingBox(); if (!h) fail('no Next button at ' + n); };
    try {
      await p.evaluate(() => { const b = document.querySelector('.nvc-skip'); if (b) b.click(); }); await tick(900); await p.evaluate(() => { document.querySelector('[data-nvc=checkin]').click(); }); await tick(400); if (await p.locator('#ciRows').isHidden()) { await p.locator('[data-nvc-do=ci]').filter({ visible: true }).first().click(); await tick(400); }
      const next = async () => { const was = await q(); await p.locator('#ciRows .ci-nav [data-ci-to]').last().click(); await tick(200); if (await q() === was) fail('Next does not move on from ' + was); };
      if (await p.locator('#ciRows .ci-row:visible').count() !== 1) fail('more than one question at a time'); const seen = [await q()]; await on('move'); await say();
      if (mv) { await tap('[data-ci-f=mfeel][data-ci-fv=hard]'); await say(); await tick(1300); } else await tap('[data-ci-skip]'); seen.push(await q());
      await cur.locator('button').first().click().catch(() => fail('no water button')); await tick(200); if (/water/.test(await q())) await next(); seen.push(await q());
      await p.fill('#ciBed', sl[0]); await p.fill('#ciWake', sl[1]); await p.locator('#ciWake').dispatchEvent('change'); await tick(200); await say(); if (name === 'rough day' && !(await cur.locator('[data-ci-go=sleep]').count())) fail('no "Set my bedtime" after a short night'); if (/sleep/.test(await q())) await next(); seen.push(await q());
      await tap(`[data-sugar="${tr[0]}"]`); await tick(700); if (tr[1]) { await tap(`[data-ci-treat="${tr[1]}"]`); await tap(`[data-ci-tfeel="${tr[2]}"]`); await say(); await tick(1200); } if (/treats/.test(await q())) await next(); seen.push(await q());
      await cur.locator('[data-ci=food]').nth(food === 'y' ? 0 : 1).click(); await tick(100); if (/swap/.test(await q())) await say(); await tick(700); if (/swap/.test(await q())) await next(); seen.push(await q());
      await tap(`[data-mood="${mood}"]`); await tap(`[data-ci-fv="${why}"]`); await say(); if (mood === 'tired' && /proud of you|lifts your mood/i.test(await cur.innerText())) fail('a cheerful answer to a tired teen'); await tick(1400); if (await q() !== 'END') fail('does not finish after the mood: ' + await q()); if (new Set(seen).size !== 6) fail('questions seen: ' + seen.join(' / '));
      await p.screenshot({ path: `/tmp/tt/ci-${size}-end.png` }); await p.locator('#ciSave').click(); await tick(600); const c = (await state(p)).checkins[key(0)] || {}; out.push('  saved ' + JSON.stringify(c)); if (!c.saved || c.mood !== mood || c.bed !== sl[0] || c.sugar !== +tr[0] || c.food !== (food === 'y') || c.mwhy !== why) fail('an answer was not saved');
      const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (w > 1) fail(w + 'px too wide'); if (await p.evaluate(() => { const h = document.querySelector('header.top').getBoundingClientRect(); return Math.abs(h.left) > 1 || Math.abs(h.right - document.documentElement.clientWidth) > 1; })) fail('top bar is not full width');
    } catch (e) { fail(String(e).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: `/tmp/tt/ci-${size}-stuck.png` }); }
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
