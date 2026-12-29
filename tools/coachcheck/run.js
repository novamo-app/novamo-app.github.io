// Checks every workout the app can make against the coach rulebook. Usage: node tools/coachcheck/run.js <repo folder> [show]
// Opens the real app offline, builds each workout with the app's own code, and checks the exact steps the timer would run.
const { chromium, serve } = require('../teentest/lib'), { PEOPLE } = require('../teentest/people'), { check } = require('./rules'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.'), show = process.argv.includes('show');
// Runs inside the app: makes all the workouts, returns their steps.
function make(part) { // part 0-2: one level each, all places; 3: programs + coach; 4-6: asked for in Ask; 7: careful bodies
  const out = [], today = dayNum(), realDay = dayNum, realKey = todayKey, realStart = startTimer;
  const base = JSON.parse(JSON.stringify(S.answers)), ages = { young: '13', mid: '15', older: '17' };
  let who = {}, caught = null;
  startTimer = function (i, blk, id) { caught = { b: blk || plan[i], id: id }; };
  const add = (src, b, id, o) => { if (!b || !b.moves || !b.moves.length) return; out.push(Object.assign({ src, steps: timerSteps(b, id).steps.map(s => ({ name: s.name, secs: s.secs, rest: !!s.rest, extra: !!s.extra, body: BODY[s.name] || '', mus: MUS[s.name] || '' })) }, who, o || {})); };
  const click = (src, id, o) => { caught = null; $(id).click(); if (caught) add(src, caught.b, caught.id, o); };
  const be = (level, age, avoid, spot, more) => {
    S.answers = Object.assign({}, base, { level, age: ages[age], avoid: avoid || [] }, more || {}); const y = new Date(); y.setFullYear(y.getFullYear() - +ages[age]); y.setMonth(y.getMonth() - 3); S.birth = key(y);
    S.todayPlace = { d: todayKey(), p: SPOT_BASE[spot], s: spot }; S.swaps = {}; S.misSw = null; S.noMat = false;
    who = { level, young: age === 'young', avoid: avoid || [], spot };
  };
  const lib = tag => LIB.forEach(p => {
    if (p.id === 'movebank') return;
    LIB_TAG[p.id] && LIB_TAG[p.id][0].split(' ').forEach(sp => { if (sp !== who.spot) return; const x = misMoves('lib:' + p.id); add(tag + 'library ' + p.id, x, p.id); });
  });
  const levels = ['new', 'some', 'lots'], spots = SPOT_ORDER;
  levels.forEach((lv, li) => li === part && spots.forEach((sp, si) => {
    const age = ['young', 'mid', 'older'][(li + si) % 3]; be(lv, age, [], sp); lib('');
    // Home / Park / Gym versions of the library
    if (sp === 'home' || sp === 'park' || sp === 'gym') LIB.forEach(p => { if (p.id !== 'movebank' && LIB_TAG[p.id]) { LP.id = p.id; LP.tab = SPOT_BASE[sp]; const v = lpPlan(p.id), t = libTiming(v); add('library tab ' + p.id, { work: t.work, rest: t.rest, noWarm: !!v.noWarm, moves: applyNoMat(v.moves.map(m => ({ name: m[0], tip: m[2][1], fig: m[1] })), ageBand(S.answers)) }, p.id, { own: true }); } });
    // Today's plan, 40 days, changing goals and favourites
    const G = Object.keys(GOAL_TAG), F = Object.keys(FAV_MOVES);
    for (let d = 0; d < 40; d++) { dayNum = () => today + d; be(lv, age, [], sp, { goals: [G[d % G.length], G[(d + 3) % G.length]].slice(0, 1 + d % 2), favs: [F[d % F.length]], mins: [10, 20, 30][d % 3] }); buildPlan().forEach((b, i) => add('plan day+' + d + ' #' + i, b)); }
    // Make my own
    for (let d = 0; d < 4; d++) { dayNum = () => today + d; CB_FOCUS.forEach(f => CB_MINS.forEach(m => { S.custom = { focus: f[0], mins: m }; add('own ' + f[0] + ' ' + m + ' min', cbBuild(), '__custom'); })); }
    dayNum = realDay; be(lv, age, [], sp); plan = buildPlan();
    for (let i = 0; i < 6; i++) click('surprise', 'surpriseGo'); click('lazy', 'lazyGo'); click('sore', 'soreGo'); Object.keys(EASY_S).forEach(k => add('easy ' + k, misBlock(k), '__easy'));
    // All in one go
    const op = misOptions().filter(k => /^(card|lib|easy):/.test(k)); for (let i = 0; i + 2 < op.length; i += 2) add('combo ' + op.slice(i, i + 3).join('+'), comboBlock(op.slice(i, i + 3)), '__combo');
  }));
  levels.forEach((lv, li) => (part === 3 || part === 4 + li) && ['young', 'older'].forEach(age => {
    be(lv, age, [], age === 'young' ? 'home' : 'gym');
    // "Pick a workout" and "give me a 1 hour workout" in Ask
    if (part > 3) NVPK_B.forEach(b => ['easy', 'normal', 'hard'].forEach(h => { for (let n = 0; n < 2; n++) { const lvl = { easy: 'new', normal: lv === 'new' ? 'some' : lv, hard: 'lots' }[h];
      NVPK_T.forEach(t => add('pick ' + b[0] + ' ' + t + ' ' + h, nvpkBlock({ b: b[0], t, h, n }).b, '__coach', { sets: b[0] !== 'sweat' }));
      [5, 10, 20, 30, 45, 60].forEach(t => [0, 1].forEach(q => { if (b[0] === 'stretch' && t > 20) return; const W = { b: b[0], t, h, n, quiet: !!q }; nvwkAs(W, () => add('asked ' + b[0] + ' ' + t + ' ' + h, nvwkBlock(W).b, '__coach', { sets: b[0] !== 'sweat' || t > 30, level: lvl, avoid: q ? ['nojump'] : [] })); })); } }));
    if (part > 3) return;
    PROGS.forEach(P => { for (let n = 1; n <= P.days; n++) { const s = progDay(P, n), b = progBlock(s); add('program ' + P.id + ' ' + n, b, '__prog', { own: true, sets: P.id === 'push14' || P.id === 'rope14' || P.id === 'conf7', skill: P.id === 'pull56' || P.id === 'push14', intervals: P.id === 'run21' }); if (P.id === 'pull56') out[out.length - 1].sets = true; } });
    if (CB.goal) for (let d = 0; d < 14; d++) { todayKey = () => key(addDays(new Date(), d)); [['sweat'], ['core'], ['focus', 'glutes'], ['focus', 'back'], ['focus', 'arms'], ['focus', 'shoulders'], ['focus', 'legs'], ['focus', 'full']].forEach(k => { const b = coBlock(k[0], k[1]); add('coach ' + k.join(' '), { work: b.work, rest: b.rest, moves: b.moves }, '__coach', { sets: true }); }); coTabata(); add('coach tabata', caught.b, caught.id, { sets: true, fast: true }); todayKey = realKey; }
  }));
  // Something hurts or the teen can't jump / lie down: library, plans and my own again
  Object.keys(CARE_BAD).concat('nomat').forEach(k => { if (part !== 7 || k === 'norun') return; ['new', 'lots'].forEach(lv => ['home', 'park', 'gym'].forEach(sp => {
    be(lv, 'mid', k === 'nomat' ? ['nofloor'] : [k], sp); if (k === 'nomat') { S.answers.avoid = []; S.noMat = true; } lib(k + ' ');
    for (let d = 0; d < 10; d++) { dayNum = () => today + d; buildPlan().forEach(b => add(k + ' plan day+' + d, b)); } dayNum = realDay;
    ['full', 'legs', 'arms', 'core', 'sweat'].forEach(b => [15, 60].forEach(t => { const W = { b, t, h: lv === 'new' ? 'easy' : 'hard' }; nvwkAs(W, () => add(k + ' asked ' + b + ' ' + t, nvwkBlock(W).b, '__coach', { sets: true })); }));
    if (CB.goal) { [['sweat'], ['core'], ['focus', 'glutes'], ['focus', 'arms'], ['focus', 'legs']].forEach(c => { const b = coBlock(c[0], c[1]); add(k + ' coach ' + c.join(' '), { work: b.work, rest: b.rest, moves: b.moves }, '__coach', { sets: true }); }); coTabata(); add(k + ' coach tabata', caught.b, caught.id, { sets: true, fast: true }); }
    ['full', 'g', 'a', 'r', 'c'].forEach(f => { S.custom = { focus: f, mins: 10 }; add(k + ' own ' + f, cbBuild(), '__custom'); });
  })); });
  startTimer = realStart; return out;
}
(async () => {
  const srv = await serve(root), br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(u => !u.href.startsWith(srv.url), r => r.abort());
  const spot = '  function warmCool(moves, long) {', html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); if (html.split(spot).length !== 2) throw new Error('warmCool not found in index.html');
  await ctx.route(srv.url, r => r.fulfill({ body: html.replace(spot, () => '  window.__cc = function (x) { return eval(x); };\n' + spot), contentType: 'text/html; charset=utf-8' })); // a door into the app, only in this test
  const m = PEOPLE.member(); await ctx.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); }, { 'glowup.v1': JSON.stringify(m.S), 'novamo.body': JSON.stringify(m.body) });
  const all = [], jobs = [0, 1, 2, 3, 4, 5, 6, 7];
  await Promise.all([1, 2, 3].map(async () => { for (let n; (n = jobs.shift()) != null;) {
    const p = await ctx.newPage(); p.on('pageerror', e => console.log('page error: ' + e)); await p.goto(srv.url); await p.waitForTimeout(1000);
    all.push(...await p.evaluate(s => window.__cc(s), '(' + make + ')(' + n + ')')); await p.close();
  } })); await br.close(); srv.close();
  const rules = {}, kinds = {}; let ok = 0, secs = 0;
  all.forEach(w => { const b = check(w), k = w.src.replace(/^(knees|ankles|wrists|back|shoulders|nojump|nofloor|nomat) /, 'careful: ').split(' ').slice(0, w.src.includes('program') ? 2 : /^(careful|coach)/.test(w.src) ? 2 : 1).join(' '); kinds[k] = kinds[k] || [0, 0]; kinds[k][1]++; secs += w.steps.reduce((t, s) => t + s.secs, 0); if (!b.length) { ok++; kinds[k][0]++; }
    new Set(b.map(x => x.rule)).forEach(r => { (rules[r] = rules[r] || { n: 0, ex: [] }).n++; }); b.forEach(x => { if (rules[x.rule].ex.length < 400) rules[x.rule].ex.push(`${w.src} [${w.level} ${w.spot}${w.young ? ' 13' : ''}]: ${x.why}`); }); });
  console.log(`${ok} of ${all.length} workouts pass every rule (${(ok / all.length * 100).toFixed(1)}%), ${(secs / all.length / 60).toFixed(1)} min on average`);
  Object.keys(rules).sort((a, b) => parseInt(a) - parseInt(b)).forEach(r => { console.log(`  ${r}: ${rules[r].n} fail`); const ex = rules[r].ex, st = Math.max(1, Math.floor(ex.length / (show ? 12 : 3))); for (let i = 0; i < ex.length; i += st) console.log('      ' + ex[i].slice(0, 260)); });
  console.log('  by kind: ' + Object.keys(kinds).map(k => `${k} ${kinds[k][0]}/${kinds[k][1]}`).join(', '));
  console.log(ok === all.length ? 'all good' : all.length - ok + ' problems'); process.exit(ok === all.length ? 0 : 1);
})();
