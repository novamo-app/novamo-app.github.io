// Redrawn figures for the moves the checker (and a look at every contact sheet) found wrong.
// node fixes.js  -> writes the FIGURE CHECK FIXES block into index.html (between its two marker lines)
const fs = require('fs'), path = require('path');
const { build, buildPts, toFigs } = require('./pose');
const SIDE = { 2: 'opacity:.4', 4: 'opacity:.4' };
const FIX = {};
const fig = (k, why, cycle, frames, extra) => { FIX[k] = Object.assign({ why, cycle, frames }, extra || {}); };
const stand = { t: 0, L1: [0, 0], L2: [0, 0], A1: [5, 10], A2: [-5, 10] };

// Chest opener: hands together BEHIND the back, chest lifts, chin a little up (before: hands reached forward).
fig('chest', 'hands now clasp behind the back', 5.6, build({ face: 1, ground: 'feet', plant: 50, base: { x: 50, L1: [0, 0], L2: [0, 0] },
  keys: [[{ t: 0, A1: [-5, 15], A2: [-8, 15] }, 3, 5], [{ t: -4, n: -12, A1: [-30, 4], A2: [-32, 4] }, 6, 5]] }));

// Calf raises: heels go UP and the toes stay on the floor, hand on the wall (before: feet hooked backwards and floated).
fig('calf', 'heels lift, toes stay on the floor, feet point forward', 2.2, build({ face: 1, ground: 'toes', plant: 46, feet: 'keep',
  base: { x: 46, t: 0, L1: [0, 0], L2: [0, 0], H1: [64, 48], A2: [5, 10], e1: 1 },
  keys: [[{ hr1: 0, hr2: 0 }, 2, 5], [{ hr1: 70, hr2: 70 }, 3, 5]] }), { feet: 'keep' });

// Squat to calf raise: squat, stand, then a real calf raise (before: the raise part didn't show).
fig('squatcalf', 'squat, stand, then the heels clearly lift', 4.4, build({ face: 1, ground: 'toes', plant: 50, feet: 'keep', base: { x: 46 },
  keys: [[Object.assign({}, stand, { hr1: 0, hr2: 0 }), 1, 4], [{ t: 38, L1: [82, 112], L2: [82, 112], A1: [126, 0], A2: [126, 0], hr1: 0, hr2: 0 }, 2, 4],
    [Object.assign({}, stand, { hr1: 0, hr2: 0 }), 1, 3], [Object.assign({}, stand, { hr1: 70, hr2: 70, A1: [5, 25], A2: [-5, 25] }), 3, 3]] }), { feet: 'keep' });

// Standing knee hug: the knee comes up to the chest and both hands hold the shin (before: knee barely lifted, thigh shrank).
fig('kneehugst', 'knee comes up to the chest, hands hold the shin', 10, build({ face: 1, ground: 'feet', base: { x: 48 },
  keys: [[Object.assign({}, stand), 2, 6], [{ t: 8, L1: [0, 0], L2: [140, 150], H1: [61, 50], H2: [60, 51], e1: 1, e2: 1 }, 10, 6],
    [Object.assign({}, stand), 2, 6], [{ t: 8, L1: [140, 150], L2: [0, 0], H1: [61, 50], H2: [60, 51], e1: 1, e2: 1 }, 10, 6]] }).map(f => f));

// Toe touch / mat stretch: fold forward from the hips, arms hang toward the toes (before: the body folded through the legs).
fig('fold', 'folds from the hips, arms hang down, no folding through the legs', 4.2, build({ face: 1, ground: 'feet', plant: 50, base: { x: 50, L1: [0, 0], L2: [0, 0] },
  keys: [[{ t: 0, A1: [172, 0], A2: [168, 0] }, 2, 5], [{ t: 95, L1: [6, 12], L2: [6, 12], A1: [100, 0], A2: [97, 0], n: 20 }, 3, 3], [{ t: 125, L1: [8, 16], L2: [8, 16], A1: [128, 0], A2: [125, 0], n: 30 }, 3, 5]] }));

// Frog jumps: deep squat with fingers on the floor between the feet, jump up with arms up, land (before: the crouch was broken).
fig('frogjump', 'clean deep squat with hands on the floor, then a jump', 2.2, build({ face: 1, ground: 'feet', plant: 50, base: { x: 48 },
  keys: [[Object.assign({}, stand), 1, 3], [{ t: 46, L1: [88, 135], L2: [88, 135], H1: [58, 89], H2: [56, 89], n: -28 }, 3, 3],
    [{ t: 5, L1: [-4, 6], L2: [-4, 6], A1: [178, 5], A2: [172, 5], gy: -10 }, 1, 3], [{ t: 46, L1: [88, 135], L2: [88, 135], H1: [58, 89], H2: [56, 89], n: -28 }, 3, 3]] }));

// Rowing machine: seat slides on the rail, feet on the foot plate, hands pull the handle (before: no arms, the body fell flat).
fig('rower', 'arms pull the handle, feet stay on the plate, back stays tall', 3.4, build({ face: 1, base: { y: 81 },
  keys: [[{ x: 58, t: 8, K1: [80, 82], K2: [80, 82], H1: [80, 67], H2: [79, 68] }, 1, 4], [{ x: 46, t: 4, K1: [80, 82], K2: [80, 82], H1: [74, 67], H2: [73, 68] }, 0, 3],
    [{ x: 45.5, t: -18, K1: [80, 82], K2: [80, 82], H1: [50, 67], H2: [49, 68], e1: 1, e2: 1 }, 2, 6]] }), { styles: SIDE });

// Inverted row: hands hold the bar, heels on the ground, body straight, chest pulls up to the bar (before: hands held nothing).
(function () {
  const keys = [], bar = [69, 53];
  [[13, 1, 4], [27, 2, 4]].forEach(([th, hold, blend]) => {
    const r = th * Math.PI / 180, heel = [14, 89], len = 36 + 23; // heel to shoulder
    const shx = heel[0] + Math.cos(r) * len, shy = heel[1] - Math.sin(r) * len;
    const hip = [heel[0] + Math.cos(r) * 36, heel[1] - Math.sin(r) * 36];
    keys.push([{ x: hip[0], y: hip[1], t: -(90 - th), L1: [90 - th, 0], L2: [90 - th, 0], H1: bar, H2: [bar[0] - 1, bar[1] + 0.5], e1: -1, e2: -1, n: -10 }, hold, blend]);
  });
  fig('invrow', 'both hands hold the bar, body straight from heels to shoulders', 2.8, build({ face: -1, feet: 'keep', keys }),
    { feet: 'keep', prop: '<line class="ground" x1="69" y1="53" x2="69" y2="92" style="opacity:.5"/><circle class="ground" cx="69" cy="53" r="2.2" style="stroke-width:2"/>' });
})();

// Light dumbbell rows: far knee and far hand on the bench, near foot on the floor, flat back, near hand rows the dumbbell.
fig('row', 'knee + hand on the bench, flat back, dumbbell pulls to the side', 2.4, build({ face: 1,
  base: { x: 34, y: 56, t: 80, n: 5, K1: [40, 90], K2: [24, 74], k2: 1, H2: [60, 74], e2: -1 },
  keys: [[{ H1: [58, 74], e1: 1 }, 2, 4], [{ H1: [47, 60], e1: 1 }, 2, 4]],
  post: f => { const h = f.p[3][2]; f.p.push([[h[0] - 3.5, h[1]], [h[0] + 3.5, h[1]]]); return f; } }),
  { styles: { 2: 'opacity:.45', 4: 'opacity:.45', 5: 'stroke-width:7' }, prop: '<rect class="prop" x="12" y="76" width="60" height="7" rx="3"/><line class="ground" x1="20" y1="83" x2="20" y2="92"/><line class="ground" x1="64" y1="83" x2="64" y2="92"/>' });

// Beginner burpee: squat with hands down, step back one foot at a time to a plank, step in, stand (before: legs bent the wrong way coming back in).
(function () {
  const hands = { H1: [64, 89], H2: [63, 89], e1: 1, e2: 1 };
  const squat = Object.assign({ x: 50, t: 44, L1: [88, 128], L2: [88, 128], n: -20, g: 'feet' }, hands);
  const plank = Object.assign({ x: 41.5, y: 69, t: 68, K1: [9, 90], K2: [11, 90], n: -8, g: undefined }, hands);
  const half = Object.assign({}, plank, { K2: undefined, L2: [70, 115], x: 45, y: 70, t: 64, g: undefined });
  fig('burpee', 'steps back and in with knees bending the right way', 6, build({ face: 1, base: {},
    keys: [[Object.assign({ x: 50 }, stand, { g: 'feet' }), 2, 4], [squat, 2, 4], [half, 1, 4], [plank, 4, 4], [half, 1, 4], [squat, 2, 4]] }));
})();

// Single-leg balance (front view): the knee comes up to hip height, arms open like wings.
fig('balance', 'knee comes up to hip height', 4.8, buildPts({ keys: [
  [[[50, 20], [[50, 28], [50, 54]], [[50, 54], [48, 72], [47, 90]], [[50, 54], [52, 72], [53, 90]], [[50, 28], [45, 31], [44, 44], [45, 56]], [[50, 28], [55, 31], [56, 44], [55, 56]]], 2, 6],
  [[[50, 20], [[50, 28], [50, 54]], [[50, 54], [49, 72], [49, 90]], [[50, 54], [56, 58], [57, 76]], [[50, 28], [45, 31], [33, 30], [21, 31]], [[50, 28], [55, 31], [67, 30], [79, 31]]], 3, 3],
  [[[50, 20], [[50, 28], [50, 54]], [[50, 54], [49, 72], [49, 90]], [[50, 54], [56, 58], [57, 76]], [[50, 28], [45, 31], [33, 32], [21, 34]], [[50, 28], [55, 31], [67, 32], [79, 34]]], 3, 6]] }), { styles: {} });

function block() {
  let s = '  // FIGURE CHECK FIXES (2026-12-14, tools/figcheck): figures the automatic checker + contact sheets found wrong, redrawn with\n' +
    '  // real bone lengths (tools/figcheck/pose.js). Regenerate with `node tools/figcheck/fixes.js`; don\'t edit by hand.\n  (function () {\n';
  Object.keys(FIX).forEach(k => {
    const x = FIX[k], o = { poses: toFigs(x.frames), smooth: true, cycle: x.cycle, styles: Object.assign({}, x.styles || SIDE, x.feet ? { feet: x.feet } : {}) };
    s += `    // ${k}: ${x.why}\n    FIGS.${k} = Object.assign({ prop: ${x.prop !== undefined ? JSON.stringify(x.prop) : '(FIGS.' + k + ' || {}).prop'} }, ${JSON.stringify(o)});\n`;
  });
  // Hanging on a bar: steps say bend the knees so the feet lift; feet were standing on the floor.
  s += '    // bar hangs: steps say bend your knees so the feet lift off the floor; feet were standing on it\n';
  s += '    ["scappull", "negpull", "pullup"].forEach(function (k) { var f = FIGS[k]; if (!f || !f.poses) return; f.poses = f.poses.map(function (p) { return { h: p.h, p: p.p.map(function (l, i) { if (i !== 1 && i !== 2) return l; var q = l.split(" ").map(function (s) { return s.split(",").map(Number); }); if (q.length < 3 || q[2][1] <= 86) return l; var knee = q[1]; q[2] = [knee[0] + (q[2][0] - knee[0]) * 0.6, 84]; return q.slice(0, 3).map(function (c) { return c[0].toFixed(1) + "," + c[1].toFixed(1); }).join(" "); }) }; }); });\n';
  s += '  })();\n';
  return s;
}
const IDX = path.join(__dirname, '../../index.html');
let html = fs.readFileSync(IDX, 'utf8');
const A = '  // FIGURE CHECK FIXES (', B = '  function midFrame(a, b) {';
const bl = block();
if (html.includes(A)) html = html.slice(0, html.indexOf(A)) + bl + html.slice(html.indexOf(B));
else html = html.replace(B, bl + B);
fs.writeFileSync(IDX, html);
console.log('wrote', Object.keys(FIX).length, 'redrawn figures + 1 fix-up into index.html');
