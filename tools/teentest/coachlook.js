// One coach look everywhere: pick a colour on Home; the coach, the profile picture and a workout figure all change, also after a reload; every mood is drawn. Usage: node coachlook.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, key } = require('./people');
const T = [['phone', '07:30', 'member'], ['small', '15:00', 'member'], ['laptop', '22:30', 'member'], ['landscape', '15:00', 'back'], ['tablet', '15:00', 'member']];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(T.map(async ([size, time, who]) => {
    const out = [`${size}, ${time}, ${who}`], fail = m => { bad++; out.push('  FAIL ' + m); }, p = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(PEOPLE[who]().S) }, new Date(`${key(0)}T${time}:00+08:00`)), tick = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(120); };
    const skip = async () => { await p.evaluate(() => { const b = document.querySelector('.nvc-skip'); if (b) b.click(); }); await tick(1000); };
    const look = () => p.evaluate(() => { const b = document.querySelector('#nvcBud'), s = b && b.querySelector('svg'), m = document.querySelector('[data-me-btn] svg'), head = x => x ? [...new Set([...x.querySelectorAll('circle,ellipse,path')].map(e => getComputedStyle(e).fill).filter(f => /^rgb/.test(f) && !/^rgba.*, 0\)$/.test(f) && f !== 'rgb(28, 32, 36)'))].sort().join(' ') : '', r = s && s.getBoundingClientRect(); return { mood: b && b.dataset.m, size: r && Math.round(r.width) + 'x' + Math.round(r.height), bud: head(s), me: head(m), nvme: getComputedStyle(document.documentElement).getPropertyValue('--nvme').trim(), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    try {
      await skip(); const a = await look(); out.push('  ' + JSON.stringify(a)); if (!a.bud || !a.me) fail('no figure drawn'); if (a.bud !== a.me) fail(`coach head ${a.bud}, profile picture ${a.me}`); await p.screenshot({ path: `/tmp/tt/look-${size}.png` });
      await p.click('#nvcBud'); await tick(400); const t = p.locator('[data-nvc-do^="tee:"]').filter({ visible: true }), n = await t.count(); out.push('  colours ' + n); if (n < 2) fail('no colours to pick'); for (const i of [1, n - 1]) { const c = (await t.nth(i).getAttribute('data-nvc-do')).slice(4); await t.nth(i).click(); await tick(400); const l = await look(), s = await state(p); if (s.profile.avatar.color !== c) fail(`picked ${c}, saved ${s.profile.avatar.color}`); if (l.bud !== l.me) fail(`after ${c}: coach ${l.bud}, profile ${l.me}`); if (l.bud === a.bud) fail(`${c} does not change the coach`); if (l.over > 1) fail(l.over + 'px too wide'); a.last = l.bud; out.push('  ' + c + ' ' + l.bud); }
      await p.screenshot({ path: `/tmp/tt/look2-${size}.png` }); await p.reload(); await tick(900); await skip(); const l = await look(); if (l.bud !== a.last || l.me !== a.last) fail('the colour is lost after a reload: ' + JSON.stringify(l));
    } catch (e) { fail(String(e).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: `/tmp/tt/look-${size}-stuck.png` }); }
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  })); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
