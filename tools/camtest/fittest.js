// Quiz fitness test: feeds made-up people doing right and wrong push-ups, squats and planks into the camera test (page#fctest) and checks what counts.
// Run: python3 -m http.server 8123 (in the repo), then node tools/camtest/fittest.js [http://localhost:8123/index.html]
const { chromium } = require('playwright');
const URL_ = process.argv[2] || 'http://localhost:8123/index.html', AR = 4 / 3, D = Math.PI / 180, FRAME = 80;
const J = { sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], kn: [25, 26], an: [27, 28] };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
// joints in screen-height units, x to the right, y down; the far side of the body is a little less visible
function body(j) {
  const P = Array.from({ length: 33 }, () => ({ x: j.sh[0] / AR, y: j.sh[1] - 0.08, visibility: 0.9 }));
  for (const k in J) J[k].forEach((i, far) => { P[i] = { x: (j[k][0] + far * 0.01 + rnd() * 0.008) / AR, y: j[k][1] + rnd() * 0.008, visibility: far ? 0.7 : 0.95 }; });
  return P;
}
const at = (p, deg, len) => [p[0] + Math.cos(deg * D) * len, p[1] - Math.sin(deg * D) * len];
function elbow(sh, wr, L) { const dx = wr[0] - sh[0], dy = wr[1] - sh[1], d = Math.min(Math.hypot(dx, dy), 2 * L - 1e-4), h = Math.sqrt(L * L - d * d / 4), n = Math.hypot(dx, dy); return [sh[0] + dx / 2 + dy / n * h, sh[1] + dy / 2 - dx / n * h]; }
// d = shoulder height above the hands (arm = 0.28 long), sag = hip drop, foot = pivot, knees = knee push-up, wall = hands on a wall
function push({ d, sag = 0, knees = false }) {
  const floor = 0.8, piv = [0.35, floor - 0.02], len = knees ? 0.42 : 0.66, sh = [piv[0] + Math.sqrt(len * len - (d - 0.02) ** 2), floor - d], wr = [0.35 + len * 0.97, floor];
  const mix = t => [piv[0] + (sh[0] - piv[0]) * t, piv[1] + (sh[1] - piv[1]) * t], hip = mix(knees ? 0.4 : 0.62); hip[1] += sag;
  return body({ sh, wr, el: elbow(sh, wr, 0.14), hip, kn: knees ? piv : mix(0.3), an: knees ? [piv[0] - 0.12, piv[1] - 0.14] : piv });
}
function wall(d) { const foot = [0.5, 0.9], hand = [0.86, 0.36], len = 0.6, x = hand[0] - d, a = Math.acos((x - foot[0]) / len) / D, sh = at(foot, a, len); return body({ sh, wr: hand, el: elbow(sh, hand, 0.14), hip: at(foot, a, 0.36), kn: at(foot, a, 0.18), an: foot }); }
const TOP = 0.279, LOW = 0.17;
function squat(knee, lean, other) { // knee angle, body lean from upright
  const an = [0.6, 0.88], bend = 180 - knee, kn = at(an, 90 - bend * 0.35, 0.2), hip = at(kn, 90 + bend * 0.65, 0.2), sh = at(hip, 90 - lean, 0.24);
  return body({ sh, hip, kn, an, el: at(sh, -80, 0.13), wr: at(sh, -60, 0.24), ...other });
}
const stand = (arm = 0) => { const sh = [0.6, 0.24], el = [0.6, 0.38]; return body({ sh, el, wr: at(el, -90 + arm, 0.13), hip: [0.6, 0.48], kn: [0.6, 0.68], an: [0.6, 0.88] }); };
const wave = (n, ms, f) => { const o = [], k = Math.round(ms / FRAME); for (let r = 0; r < n; r++) for (let i = 1; i <= k; i++) o.push(f((1 - Math.cos(2 * Math.PI * i / k)) / 2)); return o; };
const hold = (ms, f) => Array.from({ length: Math.round(ms / FRAME) }, f);
const mix = (a, b, t) => a + (b - a) * t;
const plank = (sag = 0) => { const p = [0.35, 0.78], sh = [0.98, 0.62]; return body({ sh, el: [0.98, 0.78], wr: [1.1, 0.78], hip: [0.75, 0.68 + sag], kn: [0.55, 0.73], an: p }); };
const flat = () => body({ sh: [0.98, 0.75], el: [1.02, 0.78], wr: [1.1, 0.78], hip: [0.75, 0.76], kn: [0.55, 0.77], an: [0.35, 0.78] });
const goodSq = t => squat(mix(176, 85, t), mix(4, 38, t));
const cases = [
  ['full push-ups', 'pu', push({ d: TOP }), wave(8, 2000, t => push({ d: mix(TOP, LOW, t) })), 8, 0],
  ['fast push-ups', 'pu', push({ d: TOP }), wave(20, 1100, t => push({ d: mix(TOP, LOW, t) })), 20, 0],
  ['knee push-ups', 'pu', push({ d: TOP, knees: true }), wave(6, 2000, t => push({ d: mix(TOP, LOW, t), knees: true })), 6, 0],
  ['wall push-ups', 'pu', wall(0.279), wave(6, 2000, t => wall(mix(0.279, 0.17, t))), 6, 0],
  ['push-ups not low enough', 'pu', push({ d: TOP }), wave(6, 1500, t => push({ d: mix(TOP, 0.235, t) })), 0, 6],
  ['push-ups with hips sagging', 'pu', push({ d: TOP }), wave(6, 2000, t => push({ d: mix(TOP, LOW, t), sag: 0.09 * t })), 0, 6],
  ['push-ups with hips up', 'pu', push({ d: TOP }), wave(6, 2000, t => push({ d: mix(TOP, LOW, t), sag: -0.12 * t })), 0, 6],
  ['good, wrong, good', 'pu', push({ d: TOP }), [...wave(3, 2000, t => push({ d: mix(TOP, LOW, t) })), ...wave(2, 1500, t => push({ d: mix(TOP, 0.235, t) })), ...wave(3, 2000, t => push({ d: mix(TOP, LOW, t) }))], 6, 2],
  ['push-up position, then stands and bends arms', 'pu', push({ d: TOP }), [...hold(1000, () => stand()), ...wave(6, 1500, t => stand(130 * t))], 0, null],
  ['good squats', 'sq', stand(), wave(10, 2000, goodSq), 10, 0],
  ['fast squats', 'sq', stand(), wave(20, 1200, goodSq), 20, 0],
  ['squats not low enough', 'sq', stand(), wave(8, 1800, t => squat(mix(176, 120, t), mix(4, 25, t))), 0, 8],
  ['squats leaning far forward', 'sq', stand(), wave(6, 2000, t => squat(mix(176, 85, t), mix(4, 68, t))), 0, 6],
  ['marching, not squatting', 'sq', stand(), wave(10, 1200, t => { const k = at([0.6, 0.48], -90 + 80 * t, 0.2); return body({ sh: [0.6, 0.24], el: [0.6, 0.38], wr: [0.6, 0.5], hip: [0.6, 0.48], kn: k, an: [k[0], k[1] + 0.2] }); }), 0, null],
  ['standing still', 'sq', stand(), hold(20000, () => stand()), 0, 0],
  ['somebody walks out', 'sq', stand(), [...wave(4, 2000, goodSq), ...hold(5000, () => null), ...wave(3, 2000, goodSq)], 7, 0]
];
const planks = [ // [name, frames, seconds held, still looking?]
  ['stands, goes down, holds 12 s, comes down', [...hold(3000, () => stand()), ...hold(12000, () => plank()), ...hold(4500, () => flat())], 12, false],
  ['hips drop for 2 s: the clock waits', [...hold(6000, () => plank()), ...hold(2000, () => plank(0.11)), ...hold(6000, () => plank()), ...hold(4500, () => stand())], 12, false],
  ['70 s: past the goal (a slow phone)', [...hold(28000, () => plank()), ...hold(1800, () => flat())], 70, false, 200],
  ['only lies flat: never starts', hold(8000, () => flat()), 0, true],
  ['only stands: never starts', hold(8000, () => stand()), 0, true]
];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const run = async (name, key, frames, check, step = FRAME) => {
    const c = await b.newContext({ viewport: { width: 390, height: 780 } }); await c.route(u => u.hostname !== 'localhost', r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message); });
    await p.goto(URL_ + '#fctest'); await p.waitForTimeout(500);
    await p.evaluate(k => { // our own clock, so a 70-second plank takes a moment and slow computers give the same answer
      let t = Date.now(), id = 1e6; const q = new Map(); Date.now = () => t;
      window.setTimeout = (f, ms) => { q.set(++id, { f, at: t + (ms || 0) }); return id; };
      window.setInterval = (f, ms) => { q.set(++id, { f, at: t + ms, every: ms }); return id; };
      window.clearTimeout = window.clearInterval = i => { q.delete(i); };
      window.__run = ms => { const end = t + ms; for (;;) { let n = null; q.forEach((v, i) => { if (v.at <= end && (!n || v.at < n.v.at)) n = { i, v }; }); if (!n) break; t = Math.max(t, n.v.at); if (n.v.every) n.v.at += n.v.every; else q.delete(n.i); n.v.f(); } t = end; };
      __ftTest.on(k);
    }, key);
    const feed = list => p.evaluate(([l, ms]) => { l.forEach(f => { __run(ms); __ftTest.feed(f); }); return __ftTest.state(); }, [list, step]);
    const res = await frames(feed, p), msg = check(res); if (msg) bad++;
    console.log((msg ? 'FAIL ' : 'ok   ') + name + ': ' + res.n + ' counted, not counted ' + JSON.stringify(res.bad) + ' (' + res.phase + ')' + (msg ? '  -> ' + msg : '')); await c.close();
  };
  const jobs = cases.map(([name, key, start, reps, good, wrong]) => () => run(name, key, async (feed, p) => {
    await feed(hold(1500, () => start)); const s = await p.evaluate(() => __ftTest.state().phase); if (s !== 'count') return { n: -1, bad: {}, phase: s };
    await feed(hold(3300, () => start)); await feed(reps); return feed(hold(600, () => start));
  }, r => { const w = Object.values(r.bad).reduce((a, x) => a + x, 0); return r.n !== good ? 'expected ' + good : wrong != null && w !== wrong ? 'expected ' + wrong + ' not counted' : ''; }))
    .concat(planks.map(([name, frames, secs, looking, step]) => () => run('plank, ' + name, 'pl', feed => feed(frames), r => Math.abs(r.n - secs) > 1 ? 'expected ' + secs : (r.phase === 'find') !== looking ? 'wrong phase' : '', step)));
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
  console.log(bad ? bad + ' problem(s)' : 'all good'); await b.close(); process.exit(bad ? 1 : 0);
})();
