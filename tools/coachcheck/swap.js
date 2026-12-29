// Swapping a move must change the move you tapped (the list is shown in coach order) and keep the workout inside the rulebook.
// Usage: node tools/coachcheck/swap.js <repo folder>
const { chromium, serve, open } = require('../teentest/lib'), { PEOPLE, key } = require('../teentest/people');
(async () => {
  const m = PEOPLE.member(); m.S.days[key(0)] = { cards: [], mins: 0, feel: '', other: [], mis: ['lib:legs', 'lib:core'] }; const me = { 'glowup.v1': JSON.stringify(m.S), 'novamo.body': JSON.stringify(m.body) }; // a plan with two library workouts
  const srv = await serve(process.argv[2] || '.'), br = await chromium.launch(), p = await open(br, srv.url, 'phone', me); let bad = 0, n = 0;
  await p.evaluate(() => { const t = [...document.querySelectorAll('[data-go="today"]')][0]; if (t) t.click(); });
  const read = q => p.evaluate(q => [...document.querySelectorAll(q)].map(e => (e.dataset.swap || '0').split(':')[0] + ' ' + e.closest('li').querySelector('b').textContent), q); // card number + move
  for (const kind of ['[data-swap]', '[data-mis-sw]']) {
    if (kind === '[data-mis-sw]') await p.evaluate(() => { const b = document.querySelector('[data-mis-peek="lib:legs"]'); if (b) b.click(); });
    await p.waitForTimeout(300); const len = (await read(kind)).length; if (!len) { bad++; console.log('FAIL nothing to swap for ' + kind); continue; }
    for (let i = 0; i < Math.min(len, 12); i++) {
      const was = await read(kind); await p.evaluate(([q, i]) => document.querySelectorAll(q)[i].click(), [kind, i]); await p.waitForTimeout(60); const now = await read(kind); n++;
      const gone = was.filter(x => !now.includes(x)), came = now.filter(x => !was.includes(x)), hint = await p.evaluate(() => (document.querySelector('#toast,.toast') || {}).textContent || '');
      if (!(gone.length === 1 && gone[0] === was[i] && came.length === 1) && !/No other moves/.test(hint)) { bad++; console.log(`FAIL ${kind} ${i}: tapped ${was[i]}, gone ${gone}, came ${came}, ${hint}`); }
    }
  }
  if (p.errs.length) { bad++; console.log('page errors: ' + p.errs.join(' ;; ')); }
  await br.close(); srv.close(); console.log(n + ' swaps, ' + (bad ? bad + ' problems' : 'all good')); process.exit(bad ? 1 : 0);
})();
