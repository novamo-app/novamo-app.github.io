// "What got better" must be true: counts this week and last week from the saved days and compares with what the coach shows. Usage: node better.js <repo folder>
const { chromium, serve, open } = require('./lib'), { PEOPLE, key } = require('./people');
const drop = (S, from, to) => { for (let i = from; i >= to; i--) { delete S.days[key(i)]; delete S.checkins[key(i)]; } };
const C = { // name: change to the 42-day member
  'better week': S => { for (const i of [7, 8, 9, 10]) { delete S.days[key(i)]; Object.assign(S.checkins[key(i)], { sleepH: 6, ml: 500, water: 2, food: false }); } },
  'worse week': S => { for (const i of [1, 2, 3, 4]) { delete S.days[key(i)]; Object.assign(S.checkins[key(i)], { sleepH: 6, ml: 500, water: 2, food: false }); } delete S.fit; },
  'same week': S => { for (let i = 0; i < 15; i++) if (S.checkins[key(i)]) Object.assign(S.checkins[key(i)], { food: true, ml: 2000 }); delete S.days[key(13)]; delete S.checkins[key(13)]; delete S.fit; },
  'first week': S => { drop(S, 45, 4); delete S.fit; },
  'after 9 days off': S => { drop(S, 9, 1); },
  'weight went down': S => { delete S.fit; }
};
const span = (S, a, b) => { const o = { moved: 0, sl8: 0, water: 0, plate: 0 }; for (let i = a; i >= b; i--) { const c = S.checkins[key(i)] || {}, d = S.days[key(i)]; if (d && (d.cards.length || (d.other || []).length)) o.moved++; if (c.sleepH >= 8) o.sl8++; if (c.ml >= 1500) o.water++; if (c.food === true) o.plate++; } return o; };
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(Object.entries(C).map(async ([n, f]) => {
    const m = PEOPLE.member(); f(m.S); if (n === 'weight went down') m.body.log = { [key(9)]: { w: 60 }, [key(1)]: { w: 55 } };
    const p = await open(br, srv.url, 'phone', { 'glowup.v1': JSON.stringify(m.S), 'novamo.body': JSON.stringify(m.body) }), out = [n], fail = x => { bad++; out.push('  FAIL ' + x); };
    await p.evaluate(() => document.getElementById('nvcCore').click()); await p.waitForTimeout(300); const tile = await p.evaluate(() => { const b = document.querySelector('[data-nvc-open=progress]'), t = b && b.innerText.replace(/\s+/g, ' '); if (b) b.click(); return t; }); await p.waitForTimeout(400);
    const t = await p.evaluate(() => (document.querySelector('.nvc-better') || { innerText: '(no tile)' }).innerText.replace(/\s+/g, ' ')), a = span(m.S, 6, 0), b = span(m.S, 13, 7);
    out.push(`  true numbers: this week ${JSON.stringify(a)}, last week ${JSON.stringify(b)}`, '  shows: ' + t, '  tile: ' + tile);
    if (/\bkg\b|weight/i.test(t + tile)) fail('weight is shown'); if (/NaN|undefined|null/.test(t)) fail('broken text');
    for (const [k, r] of [['moved', /(\d+) more days? moved/i], ['sl8', /(\d+) more nights?/i], ['water', /(\d+) more water/i], ['plate', /(\d+) more good.plate/i]]) { const x = t.match(r), d = a[k] - b[k]; if (x && +x[1] !== d) fail(`${k}: says ${x[1]} more, really ${d}`); }
    const y = span(m.S, 7, 1), z = span(m.S, 14, 8); if (/quieter/i.test(t) && y.moved >= z.moved && y.sl8 >= z.sl8 && y.water >= z.water) fail(`says the week was quieter, but the last 7 full days are as good: moved ${y.moved} vs ${z.moved}`);
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (wide > 1) fail('too wide'); if (p.errs.length) fail(p.errs[0]);
    await p.screenshot({ path: `/tmp/tt/better-${n.replace(/ /g, '-')}.png` }); console.log(out.join('\n')); await p.context().close();
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
