// A small check-in inside Workout, Food, Water, Calm and Sleep: every answer is saved as a normal check-in answer, the last one saves the day, pain says stop. Usage: node parts.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, key } = require('./people'), D = key(0);
const T = [ // name, size, time, moved today, order of parts, answers, cups already logged
  ['good day', 'phone', '19:00', 1, ['sleep', 'water', 'food', 'calm', 'move'], { bed: '22:00', wake: '07:00', water: 6, food: 'y', sugar: 0, mood: 'great', mfeel: 'easy' }],
  ['pain, no moves', 'small', '17:00', 0, ['move', 'calm', 'food', 'water', 'sleep'], { bed: '01:00', wake: '06:30', water: 0, food: 'n', sugar: 3, mood: 'tired', sore: 'pain' }],
  ['very sore', 'landscape', '16:00', 0, ['water', 'sleep', 'move', 'calm', 'food'], { bed: '23:00', wake: '07:00', water: 8, food: 'n', sugar: 1, mood: 'okay', sore: 'very' }],
  ['hard workout', 'laptop', '20:30', 1, ['calm', 'move', 'sleep', 'food', 'water'], { bed: '22:30', wake: '07:30', water: 3, food: 'y', sugar: 2, mood: 'okay', mfeel: 'hard' }]];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(T.map(async ([name, size, time, mv, order, A]) => {
    const out = [`== ${name} (${size}, ${time})`], fail = m => { bad++; out.push('  FAIL ' + m); }, P = PEOPLE.member(); delete P.S.checkins[D]; P.S.answers.days = ['0', '1', '2', '3', '4', '5', '6']; if (mv) P.S.days[D] = JSON.parse(JSON.stringify(P.S.days[key(1)])); else delete P.S.days[D];
    const p = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(P.S), 'novamo.body': JSON.stringify(P.body) }, new Date(`${D}T${time}:00+08:00`)), tick = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(120); }, C = p.locator('#nvc .nvpc').filter({ visible: true });
    const part = async k => { await p.evaluate(k => { const s = document.querySelector('.nvc-skip'); if (s) s.click(); const b = document.querySelector('[data-nvc-back]'); if (b) b.click(); document.querySelector(`#nvcRing [data-nvc=${k}]`).click(); }, k); await tick(700); }, tap = async a => { await C.locator(`[data-nvc-do="pc:${a}"]`).first().click(); await tick(500); }, txt = async () => (await C.first().innerText()).replace(/\s+/g, ' ');
    try {
      await tick(900);
      for (const k of order) {
        await part(k); if (await C.count() !== 1) { fail(k + ': ' + await C.count() + ' check-in cards'); continue; }
        if (k === 'sleep') { await p.fill('#pcBed', A.bed); await p.fill('#pcWake', A.wake); await tap('sleep'); } else if (k === 'water') await tap('water:' + A.water); else if (k === 'food') { await tap('food:' + A.food); await tap('sugar:' + A.sugar); } else if (k === 'calm') await tap('mood:' + A.mood); else await tap(A.mfeel ? 'mfeel:' + A.mfeel : 'sore:' + A.sore);
        out.push(`    ${k}: ` + await txt()); const w = await p.evaluate(() => [document.documentElement.scrollWidth - document.documentElement.clientWidth, document.querySelector('#nvc').classList.contains('zoomed'), !!document.querySelector('#nvc').getClientRects().length]); if (w[0] > 1) fail(k + ': ' + w[0] + 'px too wide'); if (!w[1] || !w[2]) fail(k + ': the teen is thrown out of the part after answering');
        if (k === 'move') { const t = await p.evaluate(() => document.querySelector('#nvcZoom').innerText.replace(/\s+/g, ' ')); out.push('      below: ' + t.slice(t.indexOf(await txt()) + (await txt()).length).slice(0, 220)); if (A.sore === 'pain' && !/doctor/i.test(t)) fail('pain does not name a doctor'); if (A.sore === 'pain' && /Start workout/i.test(t)) fail('"Something hurts" still offers "Start workout"'); await p.screenshot({ path: `/tmp/tt/parts-${size}-move.png` }); }
      }
      const c = (await state(p)).checkins[D] || {}; out.push('  saved ' + JSON.stringify(c)); for (const [k, v] of Object.entries({ bed: A.bed, wake: A.wake, water: A.water, food: A.food === 'y', sugar: A.sugar, mood: A.mood, mfeel: A.mfeel, sore: A.sore })) if (v !== undefined && c[k] !== v) fail(`${k} is ${c[k]}, the teen said ${v}`); if (!c.saved) fail('all five are answered but the day is not saved');
      const real = await p.evaluate(() => { const b = document.querySelector('[data-nvc-back]'); if (b) b.click(); return 1; }); await tick(500); await p.reload(); await tick(900); await part('water'); const t = await p.evaluate(() => document.querySelector('#nvcZoom').innerText.replace(/\s+/g, ' ')); out.push('  water page after a reload: ' + t.slice(0, 330)); if ((await state(p)).checkins[D].water !== A.water) fail('water changed after a reload'); await p.screenshot({ path: `/tmp/tt/parts-${size}-water.png` });
      const n0 = (await state(p)).checkins[D].water, add = p.locator('#nvcZoom button').filter({ hasText: 'Add a glass' }).first(); await add.click(); await tick(500); const n1 = (await state(p)).checkins[D].water; if (n1 !== n0 + 1) fail(`had ${n0} cups, "Add a glass" makes it ${n1}`);
      await tap('water:' + (n1 === 2 ? 5 : 2)); await add.click(); await tick(500); const n2 = (await state(p)).checkins[D].water, want = (n1 === 2 ? 5 : 2) + 1; if (n2 !== want) fail(`answered ${want - 1} cups, then "Add a glass": the app counts ${n2}, not ${want}`);
      await part('checkin'); const s = await p.evaluate(() => document.querySelector('#nvcZoom').innerText.replace(/\s+/g, ' ')); out.push('  check-in page: ' + s.slice(0, 200));
    } catch (e) { fail(String(e).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: `/tmp/tt/parts-${size}-stuck.png` }); }
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  })); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
