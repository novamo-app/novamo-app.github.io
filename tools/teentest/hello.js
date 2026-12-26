// The big coach hello once a day: all four steps fit the screen, the button opens the part it names, Skip and Later work, and it does not come back the same day but does the next day. Usage: node hello.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, key } = require('./people');
const T = [['member', 'phone', '07:30', 'go'], ['member', 'small', '22:30', 'go'], ['back', 'landscape', '15:00', 'end'], ['fresh', 'small', '16:00', 'go'], ['saver', 'laptop', '18:30', 'skip'], ['checked', 'tablet', '01:00', 'end'], ['member', 'small', '12:30', 'go', 'es'], ['member', 'small', '12:30', 'skip', 'ja'], ['member', 'landscape', '19:00', 'go', 'zh'], ['member', 'phone', '10:00', 'esc']];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(), jobs = T.slice(); let bad = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift());) {
    const [who, size, time, how, lang = 'en'] = j, id = `${who}-${size}-${lang}-${how}`, out = [`${who}, ${size}, ${time}, ${lang}, ${how}`], fail = m => { bad++; out.push('  FAIL ' + m); }, P = PEOPLE[who](); delete P.S.nvcIntro;
    const p = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(P.S), 'novamo.body': JSON.stringify(P.body), 'novamo.lang': lang }, new Date(`${key(0)}T${time}:00+08:00`)), H = p.locator('.nvh2:not(.out)'), tick = async ms => { for (; ms > 0; ms -= 300) await p.clock.runFor(Math.min(300, ms)); await p.waitForTimeout(150); };
    try {
      for (let i = 0; i < 12 && !await H.count(); i++) await tick(300); if (!await H.count()) throw 'the hello never shows';
      let last = ''; for (let s = 0; s < 4; s++) {
        for (let i = 0, b; i < 40; i++) { b = await p.locator('.nvh2 .nvh2-b').textContent(); if (b !== last) { last = b; break; } if (i === 0 && how === 'esc' && s) await p.locator('.nvh2').click({ position: { x: 20, y: 60 } }); /* this teen taps, the others wait */ else await tick(300); }
        await p.waitForTimeout(s === 2 ? 2700 : 600); // the list slides in one by one
        const r = await p.evaluate(() => { const o = document.querySelector('.nvh2'), W = document.documentElement.clientWidth, V = document.documentElement.clientHeight, t = e => { const w = document.createTreeWalker(e, 4), a = []; for (let n; (n = w.nextNode());) a.push(n.nodeValue); return a.join('').replace(/\s+/g, ' ').trim(); }; return { text: t(o.querySelector('.nvh2-b')), out: [...o.querySelectorAll('.nvh2-t,.nvh2-s,.nvh2-l li,.nvh2-go button,.nvc-skip,.nvh2-fig')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.top < -2 || b.bottom > V + 2 || b.left < -2 || b.right > W + 2); }).map(e => (e.className || e.tagName) + ' "' + t(e).slice(0, 30) + '" ' + Math.round(e.getBoundingClientRect().top) + '-' + Math.round(e.getBoundingClientRect().bottom) + ' of ' + V), wide: [...o.querySelectorAll('.nvh2-l li *,.nvh2-go button')].filter(e => e.scrollWidth - e.clientWidth > 3 && getComputedStyle(e).display !== 'inline').map(t), scroll: /auto|scroll/.test(getComputedStyle(o).overflowY) }; });
        out.push(`    ${s + 1}. ${r.text}`); if (r.out.length) fail(`step ${s + 1} runs off the screen${r.scroll ? ' (can scroll)' : ' and can not scroll'}: ${r.out.slice(0, 3).join('; ')}`); if (r.wide.length) fail('text too wide: ' + r.wide); await p.screenshot({ path: `/tmp/tt/hello-${id}-${s + 1}.png` });
        if (how === 'skip' && s === 0) break; if (await p.locator('.nvh2 .nvh2-go').count()) { if (s !== 3) fail('reached the last step too early, at step ' + (s + 1)); break; }
      }
      if (how === 'skip') await p.locator('.nvh2 .nvc-skip').click(); else if (how === 'esc') await p.keyboard.press('Escape'); else { const b = p.locator(`[data-h2=${how}]`); if (await b.count()) await b.click(); else { out.push('    (no ' + how + ' button)'); await p.locator('[data-h2=end]').click(); } }
      await tick(900); if (await p.locator('.nvh2').count()) fail('it does not close'); out.push('    then: ' + await p.evaluate(() => { const z = document.querySelector('#nvc'); return (z.classList.contains('zoomed') ? 'opens ' : 'home ') + ((document.querySelector('#nvcZoom h2,#nvcZoom h3,.nvc-zt') || {}).textContent || '').slice(0, 40); }));
      if (how === 'go' && !await p.evaluate(() => document.querySelector('#nvc').classList.contains('zoomed'))) fail('"Let\'s go" opens nothing');
      if ((await state(p)).nvcIntro !== key(0)) fail('not marked as shown: ' + (await state(p)).nvcIntro); await p.reload(); await tick(2400); if (await p.locator('.nvh2').count()) fail('it comes back the same day');
      await p.clock.setSystemTime(new Date(`${key(-1)}T08:00:00+08:00`)); await p.reload(); await tick(2400); if (!await p.locator('.nvh2').count()) fail('it does not come the next day');
    } catch (e) { fail(String(e).split('\n').slice(0, 2).join(' ')); await p.screenshot({ path: `/tmp/tt/hello-${id}-stuck.png` }); }
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  } })); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
