// One whole day with the coach: what it says and what its big button does at each time. Usage: node daytimes.js <repo folder> [person]
const { chromium, serve, open, state } = require('./lib'), { store, key } = require('./people');
const [root, who = 'checked'] = process.argv.slice(2), at = t => new Date(`${key(0)}T${t}:00+08:00`);
const AT = ['00:30', '06:30', '07:30', '10:00', '12:30', '15:45', '18:30', '20:30', '22:30'], MEAL = { '07:30': 'breakfast', '12:30': 'lunch', '15:45': 'snack', '18:30': 'dinner' };
(async () => {
  const srv = await serve(root), br = await chromium.launch(), rows = {}; let bad = 0; const fail = m => { bad++; console.log('  FAIL ' + m); }, jobs = [...AT];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let t; (t = jobs.shift());) {
    const p = await open(br, srv.url, 'phone', store(who), at(t)), L = [];
    const look = () => p.evaluate(() => { const b = [...document.querySelectorAll('#nvc .nvc-left button')].find(e => e.getClientRects().length && e.hasAttribute('data-nvc-do')); return [document.getElementById('nvcSay').innerText.replace(/\s+/g, ' '), b ? b.innerText.trim() : '(no button)', b ? b.getAttribute('data-nvc-do') : '']; });
    let last = ''; for (let i = 0; i < 6; i++) { // do what the button says for the one-tap things, up to 6 times
      const [say, btn, act] = await look(); L.push(`${say} [${btn}]`); if (last === say + btn) { fail(`${t}: the coach repeats itself after "${btn}"`); break; } last = say + btn;
      if (!/^(mealok|w250|plate)$/.test(act)) break; await p.evaluate(a => document.querySelector(`#nvc .nvc-left [data-nvc-do="${a}"]`).click(), act); await p.waitForTimeout(250);
      if (act === 'mealok') { const s = await state(p); if (!(s.meal && s.meal.ate && Object.keys(s.meal.ate).length)) fail(`${t}: "${btn}" did not save the meal: ` + JSON.stringify(s.meal)); }
    }
    if (MEAL[t] && !L.join().toLowerCase().includes(MEAL[t])) fail(`${t}: nothing about ${MEAL[t]}`);
    if (/00:30|22:30/.test(t) && /\[(start workout|start my|keep going)/i.test(L[0])) fail(`${t}: asks for a workout in the night`);
    const a = JSON.stringify((await state(p)).meal || null); await p.reload(); await p.waitForTimeout(500); if (JSON.stringify((await state(p)).meal || null) !== a) fail(t + ': meals changed after a reload');
    if (p.errs.length) fail(t + ' page error ' + p.errs[0]); rows[t] = L; await p.context().close();
  } }));
  for (const t of AT) console.log(t + '\n    ' + (rows[t] || []).join('\n    ')); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
