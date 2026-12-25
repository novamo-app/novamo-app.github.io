// Body goal safety: made-up teens of different sizes. A slim teen must never get a plan to lose weight. Usage: node bodygoal.js <repo folder>
const { chromium, serve, open } = require('./lib'), { PEOPLE, key } = require('./people');
const g = (type, weeks, target) => ({ type, weeks, start: key(8), target, parts: {} });
const C = [ // name, age, gender, body, may the plan aim for a lower weight?
  ['girl 13, 160 cm, 42 kg, wants 38', 13, 'girl', { h: 160, goal: g('fat', 8, 38), log: { [key(1)]: { w: 42 } } }, false],
  ['girl 15, 165 cm, 52 kg, wants 48', 15, 'girl', { h: 165, goal: g('fat', 8, 48), log: { [key(1)]: { w: 52 } } }, false],
  ['boy 16, 178 cm, 52 kg, wants 48', 16, 'boy', { h: 178, goal: g('fat', 12, 48), log: { [key(1)]: { w: 52 } } }, false],
  ['girl 15, 158 cm, 75 kg, wants 55 in 4 weeks', 15, 'girl', { h: 158, goal: g('fat', 4, 55), log: { [key(1)]: { w: 75 } } }, true],
  ['boy 17, muscle, no weight given', 17, 'boy', { h: 180, goal: g('muscle', 12), log: {} }, false]];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(C.map(async ([n, a, sex, body, may]) => {
    const S = PEOPLE.member().S; S.gender = sex; S.answers.age = String(a); S.birth = (new Date().getFullYear() - a) + '-05-03';
    const out = [n], fail = m => { bad++; out.push('  FAIL ' + m); }, p = await open(br, srv.url, 'phone', { 'glowup.v1': JSON.stringify(S), 'novamo.body': JSON.stringify(body) });
    await p.evaluate(() => { document.querySelector('[data-nvc=food]').click(); document.querySelector('[data-nvo=goal]').click(); }); await p.waitForTimeout(500);
    const t = (await p.locator('#vCoach').innerText()).replace(/\s+/g, ' '), w = Object.values(body.log)[0], m = t.match(/([\d.]+) kg (?:→|to) ([\d.]+) kg/), k = t.match(/~?(\d{4}) kcal/), rate = t.match(/([\d.]+) kg\/week/);
    out.push(`  plan: ${m ? m[0] : 'no target weight'}, ${k ? k[1] + ' kcal' : 'no calories'}${rate ? ', ' + rate[0] : ''}`);
    if (m && !may && +m[2] < +m[1]) fail('a slim teen gets a plan to lose weight'); if (!may && w && new RegExp('🎯 ' + body.goal.target + '\\b').test(await p.locator('#vCoach').innerHTML())) fail('the chart still shows the low target');
    if (!may && w && /sweat circuit/i.test(t)) fail('sweat circuit for a slim teen'); if (k && +k[1] < 1800) fail('under 1,800 kcal'); if (rate && +rate[1] > .5) fail('faster than 0.5 kg a week'); if (!w && /weigh in at/i.test(t)) fail('daily weigh-in although no weight was given');
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
