// Redrawn figures, built on a 3D skeleton (pose3d.js) from how each move is really done, then drawn from the front.
// node fixes.js  -> writes the FIGURE CHECK FIXES block into index.html (between its marker and `function midFrame`)
const fs = require('fs'), path = require('path');
const { build3, toFigs } = require('./pose3d');
const FIX = {};
const fig = (k, why, cycle, frames, extra) => { FIX[k] = Object.assign({ why, cycle, frames }, extra || {}); };
// mirror a pose left <-> right (for "now the other way")
const mir = P => { const o = Object.assign({}, P); o.LL = P.LR; o.LR = P.LL; o.AL = P.AR; o.AR = P.AL; if (P.x) o.x = -P.x; if (P.bend) o.bend = -P.bend; if (P.twist) o.twist = -P.twist; return o; };
const side = out => Math.asin(Math.max(-1, Math.min(1, out / 36))) * 180 / Math.PI; // foot offset from the hip -> side angle
const DOWN = [0, 8, 15], SWF = f => [f, 8, 25 + Math.max(0, f) * 0.5]; // relaxed arm; swinging arm (elbow bends more in front)

// GRAPEVINE: step out to the side, cross the other foot BEHIND, step out again, bring the feet together and clap. Then back.
// Arms swing like walking: one forward, one back, and they switch with every step. Seen a little from the side so the
// forward/back arms and the foot crossing behind are easy to see.
(function () {
  const g = (x, lf, ls, lk, rf, rs, rk, al, ar) => ({ x, LL: [lf, ls, lk], LR: [rf, rs, rk], AL: al, AR: ar });
  const right = [
    [g(-10, 0, 0, 6, 0, 0, 6, DOWN, DOWN), 1, 3],                                   // feet together
    [g(-4, 0, side(6), 8, 0, side(6), 10, SWF(60), SWF(-45)), 0, 3],                 // right foot steps out, left arm forward
    [g(8, -8, side(-12), 10, 3, side(-11), 8, SWF(-45), SWF(60)), 1, 3],       // left foot crosses behind, arms switch
    [g(16, 0, side(5), 8, 0, side(5), 10, SWF(60), SWF(-45)), 0, 3],                 // right foot steps out again
    [g(18, 12, side(-2), 34, 0, side(-1), 10, [60, -28, 75], [60, -28, 75]), 1, 3]   // left toe taps next to it, clap
  ];
  const keys = right.concat(right.map(([p, h, b]) => [mir(Object.assign({}, p, { x: p.x - 4 })), h, b]));
  keys.forEach(k => { k[0].x = (k[0].x || 0) - 4; });
  fig('grapevine', 'arms swing one forward, one back, and switch; the foot crosses behind; the feet travel to the side', 4.8, build3({ yaw: 16, keys }), { styles: {} });
})();

// STEP TOUCH: step one foot out to the side, bring the other foot in and tap it, clap on the tap. Then the other way.
(function () {
  const open = x => ({ x, LL: [0, side(6), 16], LR: [0, side(6), 16], AL: [8, 30, 20], AR: [8, 30, 20] });
  const tap = x => ({ x, LL: [8, side(-2), 28], LR: [0, side(-1), 14], AL: [65, -16, 72], AR: [65, -16, 72] });
  const keys = [[open(2), 1, 3], [tap(6), 1, 3], [mir(open(2)), 1, 3], [mir(tap(6)), 1, 3]];
  fig('steptouch', 'steps wide, then taps the other foot in and claps, then goes the other way', 3.2, build3({ yaw: 0, keys }), { styles: {} });
})();

// SEAL JACKS: feet together, arms straight out in front with the hands together. Hop the feet wide while the arms open
// wide at shoulder height like a big hug, hop back in and clap the hands in front. Seen a little from the side so
// "arms out in front" is visible.
(function () {
  const shut = { LL: [0, 1, 6], LR: [0, 1, 6], AL: [88, -8, 4], AR: [88, -8, 4] };
  const wide = { LL: [0, side(14), 8], LR: [0, side(14), 8], AL: [8, 88, 4], AR: [8, 88, 4] };
  const mid = (a, b) => ({ y: 3.5, LL: a.LL.map((v, i) => (v + b.LL[i]) / 2), LR: a.LR.map((v, i) => (v + b.LR[i]) / 2), AL: a.AL.map((v, i) => (v + b.AL[i]) / 2), AR: a.AR.map((v, i) => (v + b.AR[i]) / 2) });
  const keys = [[shut, 2, 2], [mid(shut, wide), 0, 2], [wide, 2, 2], [mid(wide, shut), 0, 2]];
  fig('sealjack', 'arms go from straight out in front (hands together) to wide at shoulder height; feet hop together and wide', 2.2, build3({ yaw: 18, keys }), { styles: {} });
})();

function block() {
  let s = '  // FIGURE CHECK FIXES (2026-12-15, tools/figcheck): figures redrawn on a 3D skeleton (tools/figcheck/pose3d.js) so they\n' +
    '  // move the way a person really does. Regenerate with `node tools/figcheck/fixes.js`; don\'t edit by hand.\n  (function () {\n';
  Object.keys(FIX).forEach(k => {
    const x = FIX[k], o = { poses: toFigs(x.frames), smooth: true, cycle: x.cycle, styles: x.styles || {} };
    s += `    // ${k}: ${x.why}\n    FIGS.${k} = Object.assign({ prop: ${x.prop !== undefined ? JSON.stringify(x.prop) : '(FIGS.' + k + ' || {}).prop'} }, ${JSON.stringify(o)});\n`;
  });
  return s + '  })();\n';
}
if (require.main === module) {
  const IDX = path.join(__dirname, '../../index.html');
  let html = fs.readFileSync(IDX, 'utf8');
  const A = '  // FIGURE CHECK FIXES (', Bm = '  function midFrame(a, b) {';
  const bl = block();
  if (html.includes(A)) html = html.slice(0, html.indexOf(A)) + bl + html.slice(html.indexOf(Bm));
  else html = html.replace(Bm, bl + Bm);
  fs.writeFileSync(IDX, html);
  console.log('wrote', Object.keys(FIX).length, 'redrawn figures into index.html');
}
module.exports = { FIX };
