// My goals as a chat: pick every kind of goal, skip, change and clear, on several screens. Usage: node goals.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE } = require('./people');
const T = [['picks all', 'phone', 0], ['skips all', 'small', 99], ['skips every other one', 'laptop', 2], ['picks the last answers', 'landscape', -1]];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(T.map(async ([name, size, how]) => {
    const out = [`${name} (${size})`], fail = m => { bad++; out.push('  FAIL ' + m); }, S = PEOPLE.member().S; delete S.nvg; const p = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(S) });
    const show = () => p.evaluate(() => { const b = document.querySelector('.nvc-skip'); if (b) b.click(); }).then(() => p.waitForTimeout(700)).then(() => p.evaluate(() => { let b = document.querySelector('[data-nvc-open=goals]'); if (!b) { document.querySelector('#nvcCore').click(); } })).then(() => p.waitForTimeout(500)).then(() => p.evaluate(() => { const b = document.querySelector('[data-nvc-open=goals]'); if (b) b.click(); })).then(() => p.waitForTimeout(500));
    try {
      await show(); const want = {}, seen = [];
      for (let i = 0; i < 8; i++) {
        const c = p.locator('#nvc .nvg-chat'), o = c.locator('[data-nvc-do^="gq:"]').filter({ visible: true }), all = await o.evaluateAll(L => L.map(e => e.getAttribute('data-nvc-do'))), ans = all.filter(x => x.split(':').length === 3), sk = all.find(x => x === 'gq:skip'); if (!ans.length) break;
        const q = await c.locator('.nvg-q').innerText(); if (seen.includes(q)) { fail('asks the same thing twice: ' + q); break; } seen.push(q); out.push('    ' + (await c.innerText()).replace(/\s+/g, ' ').slice(0, 210)); if (!sk) fail('no skip on: ' + q);
        const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (w > 1) fail(w + 'px too wide'); const skip = how === 99 || (how === 2 && i % 2 === 1), pick = how === -1 ? ans[ans.length - 1] : ans[0];
        if (!skip) { const a = pick.split(':'); want[a[1]] = a[2]; } await c.locator(`[data-nvc-do="${skip ? 'gq:skip' : pick}"]`).click(); await p.waitForTimeout(350);
      }
      const G = (await state(p)).nvg || {}; out.push('  saved ' + JSON.stringify(G)); for (const k in want) if (String(G[k]) !== want[k]) fail(`${k}: picked ${want[k]}, saved ${G[k]}`); if (how === 99 && ['sleep', 'mood', 'skill', 'school'].some(k => G[k])) fail('a goal is saved after skipping all'); if (how !== 99 && seen.length < 4) fail('only ' + seen.length + ' questions');
      out.push('    end: ' + (await p.locator('#nvc .nvg-chat').first().innerText().catch(() => '(no closing line)')).replace(/\s+/g, ' ').slice(0, 160)); await p.screenshot({ path: `/tmp/tt/goals-${size}.png` });
      await p.reload(); await p.waitForTimeout(900); await show(); const on = await p.locator('#nvc .nvg-ch.on').count(), n = Object.keys(want).length; if (n && on !== n) fail(`after a reload ${on} goals are marked, not ${n}`); if (n) { const b = p.locator('#nvc [data-nvc-do^="g:"]:not(.on)').first(), d = (await b.getAttribute('data-nvc-do')).split(':'); await b.click(); await p.waitForTimeout(300); if (String(((await state(p)).nvg || {})[d[1]]) !== d[2]) fail('changing a goal does not save'); }
      if (how === 99 && !await p.locator('#nvc .nvg-chat').count()) fail('a teen who skipped can not start again');
    } catch (e) { fail(String(e).split('\n').slice(0, 2).join(' ')); await p.screenshot({ path: `/tmp/tt/goals-${size}-stuck.png` }); }
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  })); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
