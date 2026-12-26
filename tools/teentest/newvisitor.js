// A new teen: welcome page -> birthday -> every quiz question -> plan -> "no email" -> tour -> coach. Usage: node newvisitor.js <repo folder> [out folder]
const { chromium, serve, open, state } = require('./lib'), fs = require('fs');
const TEENS = [
  { name: 'Mia, 13, girl, just starting', size: 'phone', bd: ['5', '3', 13], pick: ['girl', 'active', 'energy', 'new', 'home', '10', 'dance', 'shy'] },
  { name: 'Leo, 16, boy, gym', size: 'laptop', bd: ['2', '28', 16], pick: ['boy', 'muscle', 'strength', 'lots', 'gym', '30', 'gymfav', 'time'] },
  { name: 'Sam, 15, prefers not to say', size: 'small', bd: ['11', '9', 15], pick: ['skip', 'fat', 'stress', 'some', 'park', '15', 'walking', 'motivation'] }
];
(async () => {
  const root = process.argv[2], out = process.argv[3] || '/tmp/tt'; fs.mkdirSync(out, { recursive: true });
  const srv = await serve(root), br = await chromium.launch(); let bad = 0;
  await Promise.all(TEENS.map(async t => {
    const p = await open(br, srv.url, t.size), log = [], fail = m => { bad++; log.push('FAIL ' + m); }, shot = n => p.screenshot({ path: `${out}/new-${t.size}-${n}.png` });
    try {
      await shot('0welcome');
      const start = p.locator('[data-cta]:visible').first(); if (await start.count()) await start.click(); else fail('no visible start button on the welcome page');
      await p.waitForTimeout(1200);
      await p.selectOption('#bdM', t.bd[0]); await p.selectOption('#bdD', t.bd[1]); await p.selectOption('#bdY', String(new Date().getFullYear() - t.bd[2]));
      await p.click('#startQuiz', { timeout: 15000 }); await p.waitForTimeout(300);
      if (await p.locator('#vQuiz').isHidden()) fail('quiz did not open after the birthday');
      for (let i = 0; i < 25; i++) {
        if (await p.locator('#vQuiz').isHidden()) break;
        const h = (await p.locator('#qCard h2').first().innerText().catch(() => '')).trim(), txt = await p.locator('#qNext').innerText();
        const wide = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (wide > 1) fail(`quiz "${h}" is ${wide}px wider than the screen`);
        log.push(`${i + 1}. ${h}`);
        if (/Let.s go/i.test(txt)) { await p.waitForTimeout(600); if (await p.locator('#gate').isVisible()) { log.push('sign-in asked on top of the plan'); await shot('1gate'); await p.click('#gateSkip'); await p.waitForTimeout(500); } await shot('1ready'); await p.click('#qNext'); break; }
        if (await p.locator('#qNick').count()) { await p.fill('#qNick', 'Tester' + t.bd[2]); await p.waitForTimeout(200); }
        else if (await p.locator('[data-wb]').count()) { for (let k = 0; k < 5; k++) { await p.locator('[data-wb]').first().click(); await p.waitForTimeout(60); } }
        else if (await p.locator('[data-fit]').count()) { await p.locator('[data-fit=pu]').fill('8'); await p.locator('[data-fit=sq]').fill('15'); await p.locator('[data-fit=pl]').fill('30'); }
        else { let o = null; for (const v of t.pick) { const x = p.locator(`#qCard .opt[data-v="${v}"]`); if (await x.count()) { o = x.first(); break; } } await (o || p.locator('#qCard .opt').first()).click(); }
        if (await p.locator('#qNext').isDisabled()) { fail(`"${h}": Next stays off after answering`); await shot('stuck'); break; }
        await p.click('#qNext'); await p.waitForTimeout(250);
      }
      await p.waitForTimeout(1500); await shot('2after');
      if (await p.locator('#gate').isVisible()) { log.push('sign-in asked; tapped "I don\'t have an email"'); await p.click('#gateSkip'); await p.waitForTimeout(500); }
      if (await p.locator('#onb').isVisible()) { log.push('profile box shown'); await shot('3profile'); for (let k = 0; k < 4 && await p.locator('#onb').isVisible(); k++) { await p.locator('#onb button:visible').last().click(); await p.waitForTimeout(400); } }
      await p.waitForTimeout(1600);
      for (let k = 0; k < 12 && await p.locator('[data-tour=next]').count(); k++) { if (await p.locator('#tourAsk').count()) { const w = await p.locator('#tourAsk').getAttribute('data-ask'); if (w === 'coach' && t.size === 'phone') await p.locator('[data-tour-name=Kai]').click(); else await p.fill('#tourAsk', w === 'coach' ? 'Kai' : 'Zebraqua'); }
        if (t.size === 'laptop' && await p.locator('[data-tour=go]').count()) { await shot('4march0'); await p.click('[data-tour=go]'); await p.waitForTimeout(8000); await shot('4march1'); await p.waitForTimeout(13500); await shot('4march2'); log.push('after 20 seconds: ' + (await p.locator('#tourCard').innerText()).replace(/\s+/g, ' ')); if (!await p.locator('[data-tour=next]').count()) { fail('no way on after the 20 seconds'); break; } }
        if (await p.locator('#tourTime').count()) { await shot('4time'); await p.fill('#tourTime', '17:15'); await p.click('[data-tour=time]'); await p.waitForTimeout(600); if ((((await state(p)).nvd || {}).t || {}).move !== '17:15') fail('the time to move is not saved'); if (!await p.locator('[data-tour=next]').count()) break; }
        await shot('4tour' + k); log.push('tour: ' + (await p.locator('#tourCard h3').innerText()) + ' / ' + (await p.locator('#tourCard p').innerText())); if (!(await p.click('[data-tour=next]', { timeout: 6000 }).then(() => 1, () => 0))) { fail('tour button can not be tapped (off the screen or covered)'); await p.evaluate(() => document.querySelector('[data-tour=next]').click()); } await p.waitForTimeout(350); }
      const sk = p.locator('.nvc-skip'); if (await sk.count()) { await sk.click({ timeout: 1500 }).catch(() => {}); /* the story may end by itself first */ await p.waitForTimeout(700); }
      await shot('5coach');
      const s = await state(p);
      const me = await p.evaluate(() => [JSON.parse(localStorage.getItem('novamo.me') || '{}'), Object.keys(localStorage).filter(k => /Zebraqua/.test(localStorage.getItem(k))).join()]); if (me[0].name !== 'Zebraqua' || me[0].coach !== 'Kai') fail('names not kept: ' + JSON.stringify(me[0])); if (me[1] !== 'novamo.me') fail('the private name is also in ' + me[1]); if (!/Kai, your coach/.test(await p.locator('.nvc-who').innerText())) fail('the coach does not use the name it was given');
      if (!s.answers) fail('no answers saved'); if (!(s.profile && s.profile.nick)) fail('nickname not saved'); if (!s.fit) fail('fitness test not saved');
      if (await p.locator('#nvc').isHidden()) fail('coach is not showing after the quiz');
      await p.reload(); await p.waitForTimeout(1200); if (!(await p.evaluate(() => document.body.classList.contains('member')))) fail('not a member after reload'); if (!(await state(p)).answers) fail('answers lost on reload');
      fs.writeFileSync(`${out}/store-${t.size}.json`, JSON.stringify(await p.evaluate(() => Object.fromEntries(Object.entries(localStorage))), null, 1));
    } catch (e) { fail(String(e).split('\n').slice(0, 4).join(' ')); await shot('crash').catch(() => {}); }
    if (p.errs.length) fail('page errors: ' + [...new Set(p.errs)].join(' ;; '));
    console.log('== ' + t.name + ' (' + t.size + ')\n' + log.join('\n')); await p.context().close();
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
