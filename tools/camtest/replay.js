// Camera coach test, step 2: play the body points from landmarks.py into the REAL app's camera coach, in real time,
// and report what it counted and said. node replay.js ../../index.html points.json "Move name" [expected reps]
// Uses the #fctest + #mintest hooks (test only). Nothing is saved: the page runs in a fresh browser profile.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [page, pts, move, want] = process.argv.slice(2); const D = JSON.parse(fs.readFileSync(pts, 'utf8'));
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => localStorage.setItem('glowup.v1', JSON.stringify({ camAsk: 'never', answers: { goal: 'fit', goals: ['fit'], level: 'some', place: 'home', places: ['home'], spots: ['home'], mins: 15, age: 15 } })));
  await pg.goto('file://' + path.resolve(page) + '#mintest,fctest'); await pg.waitForTimeout(800);
  const kind = await pg.evaluate(([mv, ar]) => {
    window.__minTest.start({ work: 600, rest: 5, noWarm: true, fixed: true, moves: [{ name: mv, tip: '', fig: 'jack' }] }, '__t');
    const T = window.__minTest.T(); clearInterval(T.iv); T.s = 1; T.left = 600; window.__fcTest.on(ar); window.__fcTest.ready(false); window.__fcTest.step(mv); window.__minTest.tick();
    return window.__fcTest.state().m ? 'started' : 'ok';
  }, [move, D.ar]);
  await pg.waitForTimeout(4300); // the 4 s "watch first" figure
  const msgs = []; let last = '';
  for (const P of D.frames) {
    await pg.evaluate(P => window.__fcTest.feed(P), P);
    const m = await pg.evaluate(() => window.__fcTest.state().msg); if (m !== last) { msgs.push(m); last = m; }
    await pg.waitForTimeout(1000 / D.fps);
  }
  const s = await pg.evaluate(() => { const x = window.__fcTest.state().m; return x ? { reps: x.reps, pts: x.pts, kind: x.kind, good: x.good || 0 } : null; });
  console.log(JSON.stringify({ move, expected: want ? +want : null, result: s, messages: msgs.slice(0, 40), errors: errs }, null, 1));
  await b.close();
})();
