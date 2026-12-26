// The welcome page as a visitor who scrolls it to the end, on three sizes; plus a 12-year-old who must be stopped kindly. Usage: node welcome.js <repo folder>
const { chromium, serve, open } = require('./lib');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0; const fail = m => { bad++; console.log('  FAIL ' + m); };
  await Promise.all(['phone', 'small', 'laptop'].map(async z => {
    const p = await open(br, srv.url, z), miss = new Set(); p.on('response', r => { if (r.status() === 404) miss.add(r.url().replace(srv.url, '')); });
    let y = 0, n = 0, wide = new Set(), t0 = Date.now(); const H = await p.evaluate(() => document.body.scrollHeight), vh = await p.evaluate(() => innerHeight), blank = [];
    while (y < H && n < 90) {
      await p.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(220);
      const look = () => p.evaluate(() => ({ w: document.documentElement.scrollWidth - document.documentElement.clientWidth, txt: [...document.querySelectorAll('#vWelcome *')].some(e => { const b = e.getBoundingClientRect(); return b.bottom > 80 && b.top < innerHeight - 20 && b.width > 20 && (/^(IMG|VIDEO|CANVAS|svg)$/i.test(e.tagName) || [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) && getComputedStyle(e).visibility !== 'hidden' && (() => { for (let x = e; x; x = x.parentElement) if (+getComputedStyle(x).opacity < .15) return false; return true; })(); }) }));
      let r = await look(); if (!r.txt) { await p.waitForTimeout(900); r = await look(); } /* cards fade in for half a second */ if (r.w > 1) wide.add(r.w); if (!r.txt) blank.push(y); if (n % 6 === 0) await p.screenshot({ path: `/tmp/tt/wel-${z}-${String(n).padStart(2, '0')}.png` }); y += Math.max(vh * .8, H / 88); n++;
    }
    console.log(`  ${z}: ${Math.round(H / vh)} screens long, ${n} stops, ${Math.round((Date.now() - t0) / 1000)}s`);
    if (wide.size) fail(`${z}: page is ${[...wide].join('/')}px wider than the screen`); if (blank.length) fail(`${z}: empty screens at ${blank.map(Math.round).join(', ')}`);
    if (miss.size) fail(`${z}: files missing: ${[...miss].join(', ')}`); if (p.errs.length) fail(`${z}: page errors ${[...new Set(p.errs)].slice(0, 3).join(' ;; ')}`);
    const small = await p.evaluate(() => [...document.querySelectorAll('#vWelcome button, #vWelcome select')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 36).map(e => (e.innerText || e.id).trim().slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().height) + 'px')); if (small.length) console.log(`  ${z}: small buttons: ` + small.slice(0, 8).join(', '));
    if (z === 'phone') { // 12 years old
      await p.selectOption('#bdM', '5'); await p.selectOption('#bdD', '3'); await p.selectOption('#bdY', String(new Date().getFullYear() - 12)); await p.click('#startQuiz'); await p.waitForTimeout(300);
      if (!(await p.locator('#kidBox').isVisible())) fail('a 12-year-old is not stopped'); await p.reload(); await p.waitForTimeout(700); if (await p.locator('#bdayBox').isVisible()) fail('a 12-year-old can pick another year after a reload');
      const saved = await p.evaluate(() => localStorage.getItem('glowup.v1')); if (/"birth"/.test(saved || '')) fail("a child's birthday was saved");
    }
    await p.context().close();
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
