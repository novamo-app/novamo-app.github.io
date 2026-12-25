// Does a whole workout as the member: start, no camera, pause, resume, skip to the end, results, back to the coach. Also quits one early.
// Usage: node workout.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { store, key } = require('./people');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(['phone', 'small', 'laptop'].flatMap(z => [[z, 'finish'], [z, 'quit']]).map(async ([size, how]) => {
    const out = [`${how}, ${size}`], fail = m => { bad++; out.push('  FAIL ' + m); }, p = await open(br, srv.url, size, store('member'), how === 'finish'), shot = n => p.screenshot({ path: `/tmp/tt/w-${how}-${size}-${n}.png` });
    const tap = async (q, need = true) => { const e = p.locator(q).filter({ visible: true }).first(), ok = await e.click({ timeout: 3000 }).then(() => 1, () => 0); if (!ok && need) { fail('could not tap ' + q); await shot('stuck'); } await p.waitForTimeout(350); return ok; };
    try {
      await tap('[data-nvc=move]'); await tap('[data-nvc-do=move], [data-nvo=plan]'); await shot('plan');
      if (await p.locator('#timer').isHidden()) await tap('#misBody button:text-is("Start"), [data-mis="start"]');
      if (await p.locator('#timer').isHidden()) fail('timer did not open'); await shot('timer');
      await tap('button:text-is("Not now")', false);
      for (const id of ['tPause', 'tSkip', 'tQuit', 'tSound']) { const b = await p.locator('#' + id).boundingBox(); if (!b) fail(id + ' not visible'); else if (b.width < 40 || b.height < 40) fail(`${id} is only ${Math.round(b.width)}x${Math.round(b.height)}`); }
      await p.waitForTimeout(1200); if (how === 'quit') { await tap('#tPause'); const a = await p.locator('#tNum').textContent(); await p.waitForTimeout(1600); if (await p.locator('#tNum').textContent() !== a) fail('timer keeps counting while paused'); await tap('#tPause'); }
      if (how === 'quit') { await tap('#tSkip'); await tap('#tQuit'); await p.waitForTimeout(500); await shot('quit'); if (await p.locator('#timer').isVisible()) { await tap('button:text-matches("quit|stop|yes|leave", "i")'); } if (await p.locator('#timer').isVisible()) fail('timer still open after Quit'); if (((await state(p)).days[key(0)] || { cards: [] }).cards.length) fail('a workout that was quit at once counts as done'); }
      else {
        let n = 0; while (n < 1500 && (n % 20 || await p.locator('#timer').isVisible())) { await p.clock.fastForward(1000); n++; } // plays the whole workout with a fast clock
        await p.waitForTimeout(1500); await shot('end'); out.push('  took about ' + Math.round(n / 60) + ' minutes');
        const txt = (await p.locator('body').innerText()).replace(/\s+/g, ' '); out.push('  end screen: ' + (txt.match(/(mission complete|done|nice|great).{0,160}/i) || ['(nothing found) ' + txt.slice(0, 160)])[0]);
        out.push('  today saved: ' + JSON.stringify((await state(p)).days[key(0)] || null));
      }
      const inWork = await p.evaluate(() => [...document.querySelectorAll('[data-nvh-back],.nvo-hd button,.res-card button,[data-res]')].filter(e => e.getClientRects().length).map(e => e.innerText.trim())); out.push('  ways on: ' + inWork.join(' | ')); if (!inWork.length && await p.locator('#nvcRing').isHidden()) fail('no way back to the coach');
    } catch (e) { fail(String(e).split('\n')[0]); await shot('crash').catch(() => {}); }
    if (p.errs.length) fail('page errors: ' + [...new Set(p.errs)].join(' ;; ')); console.log(out.join('\n')); await p.context().close();
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
