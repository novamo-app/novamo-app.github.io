// My day (the timetable in the coach): change a time, switch parts off, get the calendar file, and see a reminder. Usage: node myday.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, key } = require('./people'), fs = require('fs');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  const go = async (name, size, hhmm, late, fn) => {
    const out = [`${name} (${size}, ${hhmm})`], fail = m => { bad++; out.push('  FAIL ' + m); }, S = PEOPLE.member().S; if (late) S.wind = Object.assign({}, S.wind, late);
    const p = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(S) }, new Date(`${key(0)}T${hhmm}:00+08:00`)), tick = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(150); };
    p.panel = async () => { await p.evaluate(() => { const b = document.querySelector('.nvc-skip'); if (b) b.click(); }); await tick(900); if (!await p.evaluate(() => { const b = document.querySelector('[data-nvc-open=day]') || document.querySelector('[data-nvc-open=all]'); if (b) b.click(); return !!b; })) await p.locator('#nvc .nvc-gob, #nvc [data-nvc=all]').first().click(); await tick(500); if (!await p.locator('.nvd-l').count()) { await p.evaluate(() => { const b = document.querySelector('[data-nvc-open=day]'); if (b) b.click(); }); await tick(500); } };
    p.rows = () => p.$$eval('.nvd-r', L => L.map(r => { const t = r.querySelector('.nvd-tm'); return (t.value || t.textContent) + ' ' + r.querySelector('b').firstChild.textContent.trim() + (r.classList.contains('off') ? ' OFF' : '') + (r.classList.contains('now') ? ' NEXT' : ''); }));
    try { await fn(p, tick, fail, m => out.push('    ' + m)); } catch (e) { fail(String(e).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: `/tmp/tt/md-${size}-stuck.png` }); }
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  };
  await Promise.all([
    ...['phone', 'small', 'laptop', 'landscape'].map(size => go('changes the day', size, '16:20', null, async (p, tick, fail, say) => {
      await p.panel(); const r0 = await p.rows(); say(r0.join(' | ')); if (r0.length !== 8) fail(r0.length + ' parts, not 8'); await p.screenshot({ path: `/tmp/tt/md-${size}.png` });
      const w = await p.evaluate(() => [document.documentElement.scrollWidth - document.documentElement.clientWidth, [...document.querySelectorAll('.nvd-sw,.nvd-tm')].filter(e => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > document.documentElement.clientWidth; }).length]); if (w[0] > 1 || w[1]) fail('does not fit: ' + w);
      const t = p.locator('[data-nvd-t=dinner]'); await t.scrollIntoViewIfNeeded(); const b = await t.boundingBox(); await p.mouse.click(b.x + 22, b.y + b.height / 2); await p.keyboard.type('0645PM', { delay: 30 }); await tick(300);
      const S1 = await state(p); say('typed 06:45 PM for dinner, saved as ' + JSON.stringify((S1.nvd || {}).t)); if (((S1.nvd || {}).t || {}).dinner !== '18:45') fail('typing a new time with the keyboard does not work');
      await p.locator('[data-nvc-do="dsw:snack"]').click(); await tick(300); if (!(await p.rows()).some(x => /After school OFF/.test(x))) fail('switch does not turn After school off');
      const [d] = await Promise.all([p.waitForEvent('download'), p.locator('[data-nvc-do=dics]').click()]), ics = fs.readFileSync(await d.path(), 'utf8'), ev = ics.split('BEGIN:VEVENT').slice(1).map(x => ['SUMMARY', 'DTSTART[^:]*', 'RRULE'].map(k => (x.match(new RegExp(k + ':(.*)')) || [])[1]).join(' ').replace(/\r/g, '')); if (size === 'phone') ev.forEach(say);
      if (ev.length !== 7 || /After school/.test(ics)) fail('calendar file has ' + ev.length + ' parts, not 7'); if (/DTSTART:\d+T\d+Z/.test(ics) && /RRULE/.test(ics)) fail('calendar times are in UTC, so they move by an hour when clocks change, and the workout can land on the wrong weekday abroad');
      await p.reload(); await tick(900); await p.panel(); if (!(await p.rows()).some(x => /After school OFF/.test(x))) fail('changes are lost after a reload');
    })),
    go('reminder', 'phone', '18:58', null, async (p, tick, fail, say) => {
      await p.panel(); await p.locator('[data-nvc-do=drem]').click(); await tick(500); if (!((await state(p)).nvd || {}).rem) fail('reminders do not switch on'); if (await p.locator('#nvdBan:visible').count()) fail('banner before its time');
      for (let i = 0; i < 6; i++) await p.clock.fastForward(30000); await tick(300); const b = p.locator('#nvdBan:visible'); if (!await b.count()) return fail('no dinner reminder at 19:00'); say('19:00 ' + (await b.innerText()).replace(/\s+/g, ' ')); await p.screenshot({ path: '/tmp/tt/md-ban.png' }); await p.locator('[data-nvd-x]').click(); for (let i = 0; i < 4; i++) await p.clock.fastForward(30000); await tick(300); if (await b.count()) fail('the same reminder comes back');
    }),
    go('goes to bed after midnight', 'phone', '20:00', { wake: '09:30', hrs: 9 }, async (p, tick, fail, say) => { await p.panel(); const r = await p.rows(); say(r.join(' | ')); if (/Sleep/.test(r[0])) fail('Sleep after midnight is shown first, before Wake up'); if (!r.some(x => /NEXT/.test(x))) fail('nothing is shown as next, though wind down and sleep are still to come'); }),
  ]);
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
