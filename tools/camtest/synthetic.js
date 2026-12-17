// Synthetic body points for the 2026-12-17 camera rules (writes /tmp/t/syn-<rule>.json). Test: node replay.js ../../index.html /tmp/t/syn-deadbug.json "Dead bug"
require('fs').mkdirSync('/tmp/t', { recursive: true });
const fs = require('fs');
const base = () => { const P = []; for (let i = 0; i < 33; i++) P.push({ x: .5, y: .5, v: .95 }); return P; };
const L = (a, b, t) => a + (b - a) * t;
// FRONT standing: o = { kb: [deg bend L, R], wr: [[x,y],[x,y]], tilt, shrug, hipW }
function front(o = {}) {
  const P = base(), set = (i, x, y, v = .95) => P[i] = { x, y, v };
  const sh = .3 + (o.shrug || 0) * -.03;
  set(0, .5 + (o.tilt || 0) * .03, .2); set(7, .46, .21 + (o.tilt || 0) * .03); set(8, .54, .21 - (o.tilt || 0) * .03);
  set(11, .43, sh); set(12, .57, sh); set(23, .46, .55); set(24, .54, .55);
  const wr = o.wr || [[.44, .56], [.56, .56]];
  set(15, wr[0][0], wr[0][1]); set(16, wr[1][0], wr[1][1]); set(13, (.43 + wr[0][0]) / 2 - .02, (sh + wr[0][1]) / 2); set(14, (.57 + wr[1][0]) / 2 + .02, (sh + wr[1][1]) / 2);
  [[23, 25, 27, -1, 0], [24, 26, 28, 1, 1]].forEach(([h, k, a, dir, i]) => { const bend = ((o.kb || [0, 0])[i]) * Math.PI / 180; const hx = P[h].x, hy = P[h].y;
    // knee pushes out sideways when bending (front view): thigh goes out+down, shin back in
    const th = .17, kx = hx + dir * Math.sin(bend / 2) * th * .75, ky = hy + Math.cos(bend / 2) * th, ax = hx + dir * .005, ay = ky + Math.cos(bend / 2) * th; set(k, kx, ky); set(a, ax, ay); });
  return P;
}
// SIDE: give joints as [x,y] for sh, el, wr, hip, kn, an, nose (both sides same, far side a bit lower visibility)
function side(j) { const P = base(), set = (i, p, v = .95) => P[i] = { x: p[0], y: p[1], v };
  set(0, j.nose); set(7, j.nose); set(8, j.nose); [[11, 13, 15, 23, 25, 27], [12, 14, 16, 24, 26, 28]].forEach((ids, s) => { const k = s && j.k2 ? j.k2 : null;
    set(ids[0], j.sh); set(ids[1], j.el || j.sh); set(ids[2], j.wr || j.sh); set(ids[3], j.hip); set(ids[4], k ? k.kn : j.kn); set(ids[5], k ? k.an : j.an); });
  return P; }
const ramp = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const reps = (k, one, still = 3) => { let o = []; for (let r = 0; r < k; r++) o = o.concat(one(r)); return o; };
const T = {};
// squat hold: side view, knees ~95 deg, upright
const pt = (hip, ang, len) => [hip[0] + Math.cos(ang) * len, hip[1] + Math.sin(ang) * len];
function sideSquat(knee) { const hip = [.5, .55 + (180 - knee) / 90 * .12], kn = pt(hip, -Math.PI * ((180 - knee) / 2) / 180 + Math.PI / 2 - Math.PI * (180 - knee) / 180 / 2 * 0 , .17);
  const a = (180 - knee) * Math.PI / 180; const knee2 = [hip[0] + Math.sin(a) * .17 * .9, hip[1] + Math.cos(a) * .17 * .5 + .06]; const an = [knee2[0] - .02, .9];
  return side({ nose: [.5, hip[1] - .33], sh: [.5, hip[1] - .25], hip, kn: knee2, an }); }
T.squathold = Array(120).fill(0).map(() => sideSquat(95));
T.fsquat = [].concat(Array(5).fill(front()), reps(5, () => ramp(10, t => front({ kb: [L(0, 90, t), L(0, 90, t)] })).concat(ramp(10, t => front({ kb: [L(90, 0, t), L(90, 0, t)] })), Array(3).fill(front()))));
// kickback: side view, one ankle goes far back
T.kickback = [].concat(Array(5).fill(side({ nose: [.5, .2], sh: [.5, .3], hip: [.5, .55], kn: [.5, .72], an: [.5, .9] })),
  reps(5, () => ramp(10, t => side({ nose: [.5, .2], sh: [.5, .3], hip: [.5, .55], kn: [.5, .72], an: [.5, .9], k2: { kn: [.5 - .12 * t, .72 - .02 * t], an: [.5 - .25 * t, .88 - .1 * t] } }))
    .concat(ramp(10, t => side({ nose: [.5, .2], sh: [.5, .3], hip: [.5, .55], kn: [.5, .72], an: [.5, .9], k2: { kn: [.38 + .12 * t, .7 + .02 * t], an: [.25 + .25 * t, .78 + .12 * t] } })))));
// cat cow: all fours side view; head goes down (cat) then up (cow)
const four = (h) => side({ nose: [.25, .5 + h * .12], sh: [.32, .5], el: [.32, .62], wr: [.32, .75], hip: [.62, .5], kn: [.62, .75], an: [.8, .75] });
T.catcow = [].concat(Array(5).fill(four(0)), reps(4, () => ramp(15, t => four(t * 1.2)).concat(ramp(15, t => four(1.2 - t * 1.8)), ramp(8, t => four(-.6 + .6 * t)))));
T.shrug = [].concat(Array(10).fill(front()), reps(5, () => ramp(8, t => front({ shrug: t * 1.6 })).concat(ramp(8, t => front({ shrug: 1.6 - t * 1.6 })), Array(4).fill(front()))));
T.necktilt = [].concat(Array(10).fill(front()), Array(120).fill(front({ tilt: 1.3 })));
T.selfhug = [].concat(Array(10).fill(front()), Array(120).fill(front({ wr: [[.6, .33], [.4, .33]] })));
// dead bug: lying on back side view; knees up 90, one leg extends
const lie = (e) => side({ nose: [.2, .7], sh: [.3, .72], wr: [.3, .5], hip: [.6, .72], kn: [.62, .55], an: [.76, .55], k2: { kn: [.62 + .13 * e, .55 + .15 * e], an: [.76 + .14 * e, .55 + .13 * e] } });
T.deadbug = [].concat(Array(5).fill(lie(0)), reps(5, () => ramp(12, t => lie(t)).concat(ramp(12, t => lie(1 - t)), Array(4).fill(lie(0)))));
// wood chops: hands high over one shoulder, chop down across to other knee
const chop = (t) => front({ wr: [[L(.62, .4, t), L(.12, .72, t)], [L(.64, .42, t), L(.12, .72, t)]] });
T.woodchop = [].concat(Array(5).fill(chop(0)), reps(5, () => ramp(10, t => chop(t)).concat(ramp(12, t => chop(1 - t)), Array(3).fill(chop(0)))));
T.sidecrunch = [].concat(Array(5).fill(front()), reps(6, (r) => { const one = (t) => { const P = front({ wr: [[.4, .2], [.6, .2]] }); const i = r % 2 ? 26 : 25, a = r % 2 ? 28 : 27; P[i] = { x: P[i].x + (r % 2 ? .08 : -.08) * t, y: .72 - .14 * t, v: .95 }; P[a] = { x: P[a].x, y: .9 - .12 * t, v: .95 }; return P; }; return ramp(8, one).concat(ramp(8, t => one(1 - t)), Array(3).fill(one(0))); }));
for (const k in T) fs.writeFileSync('/tmp/t/syn-' + k + '.json', JSON.stringify({ fps: 15, ar: 4 / 3, frames: T[k] }));
console.log(Object.keys(T).map(k => k + ':' + T[k].length).join(' '));
