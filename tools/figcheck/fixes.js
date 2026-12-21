// Redrawn figures, built on a 3D skeleton (pose3d.js) from how each move is really done, then drawn from the front.
// node fixes.js  -> writes the FIGURE CHECK FIXES block into index.html (between its marker and `function midFrame`)
const fs = require('fs'), path = require('path');
const { build3, toFigs, lerpPose } = require('./pose3d');
const FIX = {};
const fig = (k, why, cycle, frames, extra) => {
  if (frames.yaw !== undefined && ![0, 90, -90].includes(frames.yaw)) throw new Error(k + ': diagonal view (yaw ' + frames.yaw + '). Use straight front (0) or side (-90).'); FIX[k] = Object.assign({ why, cycle, frames }, extra || {}); };
// mirror a pose left <-> right (for "now the other way")
const mir = P => { const o = Object.assign({}, P); o.LL = P.LR; o.LR = P.LL; o.AL = P.AR; o.AR = P.AL; if (P.x) o.x = -P.x; if (P.bend) o.bend = -P.bend; if (P.twist) o.twist = -P.twist; return o; };
const side = out => Math.asin(Math.max(-1, Math.min(1, out / 36))) * 180 / Math.PI; // foot offset from the hip -> side angle
const DOWN = [0, 8, 15], SWF = f => [f, 8, 25 + Math.max(0, f) * 0.5]; // relaxed arm; swinging arm (elbow bends more in front)

// GRAPEVINE: step out to the side, cross the other foot BEHIND, step out again, bring the feet together and clap. Then back.
// Arms swing like walking: one forward, one back, switching with every step. Straight front view (Yvonne 2026-12-16: no
// diagonal views). From the front a forward swing shows as that hand coming up in front of the body, the back arm stays low.
(function () {
  const g = (x, lf, ls, lk, rf, rs, rk, al, ar) => ({ x, LL: [lf, ls, lk], LR: [rf, rs, rk], AL: al, AR: ar });
  const FW = [55, 6, 70, 0, 18], BK = [-35, 10, 8];          // arm swung forward (hand up in front) / back (straight, low)
  const right = [
    [g(-10, 0, 0, 6, 0, 0, 6, DOWN, DOWN), 1, 3],                                   // feet together
    [g(-4, 0, side(6), 8, 0, side(6), 10, FW, BK), 0, 3],                            // right foot steps out, left arm forward
    [g(8, -8, side(-12), 10, 3, side(-11), 8, BK, FW), 1, 3],                        // left foot crosses behind, arms switch
    [g(16, 0, side(5), 8, 0, side(5), 10, FW, BK), 0, 3],                            // right foot steps out again
    [g(18, 12, side(-2), 34, 0, side(-1), 10, [60, 0, 80, 0, 30], [60, 0, 80, 0, 30]), 1, 3]   // left toe taps next to it, clap
  ];
  const keys = right.concat(right.map(([p, h, b]) => [mir(Object.assign({}, p, { x: p.x - 4 })), h, b]));
  keys.forEach(k => { k[0].x = (k[0].x || 0) - 4; });
  fig('grapevine', 'straight front view; arms swing one forward (hand comes up in front), one back, and switch; the foot crosses behind; travels to the side', 4.8, build3({ yaw: 0, keys }), { styles: {} });
})();

// STEP TOUCH: step one foot out to the side, bring the other foot in and tap it, clap on the tap. Then the other way.
(function () {
  const open = x => ({ x, LL: [0, side(6), 16], LR: [0, side(6), 16], AL: [8, 30, 20], AR: [8, 30, 20] });
  const tap = x => ({ x, LL: [8, side(-2), 28], LR: [0, side(-1), 14], AL: [65, -16, 72], AR: [65, -16, 72] });
  const keys = [[open(2), 1, 3], [tap(6), 1, 3], [mir(open(2)), 1, 3], [mir(tap(6)), 1, 3]];
  fig('steptouch', 'steps wide, then taps the other foot in and claps, then goes the other way', 3.2, build3({ yaw: 0, keys }), { styles: {} });
})();

// SEAL JACKS: feet together, hands together in front of the chest. Hop the feet wide while the arms open wide at
// shoulder height like a big hug, hop back in and clap the hands in front. Straight front view.
(function () {
  const CLAP = { u: [20, 60], f: [0, -100] };                            // elbows out, hands meet in front of the chest
  const shut = { LL: [0, 1, 6], LR: [0, 1, 6], AL: CLAP, AR: CLAP };
  const wide = { LL: [0, side(14), 8], LR: [0, side(14), 8], AL: { u: [0, 88], f: [0, 92] }, AR: { u: [0, 88], f: [0, 92] } };
  const mid = (a, b) => Object.assign(lerpPose(a, b, 0.5), { y: 3.5 });
  const keys = [[shut, 2, 2], [mid(shut, wide), 0, 2], [wide, 2, 2], [mid(wide, shut), 0, 2]];
  fig('sealjack', 'straight front view; hands clap together in front of the chest, then the arms open wide at shoulder height while the feet hop wide', 2.2, build3({ yaw: 0, keys }), { styles: {} });
})();
// ---- 2026-12-15 second round: the same front-view problems (knees bowing out sideways, arms pointing at the camera
// and shrinking to stubs) found on every other front-view move. Each is rebuilt in 3D from its own step text.
const SIDE = { 2: 'opacity:.4', 4: 'opacity:.4' };   // side view facing right: far leg + far arm lighter
const CHEST = [45, 0, 95, 0, 38];            // hands together at the chest
const SOFT = (o, k) => [6, side(o || 4), k || 14];  // standing with soft knees

// ARM SCISSORS: arms straight out to the sides at shoulder height, swing them in and cross in front of the chest,
// open wide again, switch which arm is on top.
(function () {
  const open = { LL: SOFT(4, 6), LR: SOFT(4, 6), AL: [90, 0, 0, 0, -88], AR: [90, 0, 0, 0, -88] };   // straight out to the sides, level
  const cross = top => ({ LL: SOFT(4, 6), LR: SOFT(4, 6), AL: [top ? 96 : 84, 0, 0, 0, 72], AR: [top ? 84 : 96, 0, 0, 0, 72] });
  fig('armsciss', 'straight arms swing in and cross over each other in front of the chest, then open; the top arm switches', 2.6, build3({
    yaw: 0, keys: [[open, 2, 2], [cross(true), 2, 2], [open, 2, 2], [cross(false), 2, 2]]
  }));
})();

// STAR JUMPS: crouch with soft knees, jump and open the arms and legs wide like a star, land softly with bent knees.
(function () {
  const crouch = { lean: 22, LL: [66, 20, 94], LR: [66, 20, 94], AL: [-25, 28, 10], AR: [-25, 28, 10] };
  const star = { y: 13, LL: [0, side(15), 0], LR: [0, side(15), 0], AL: [0, 140, 0], AR: [0, 140, 0] };
  const up = { y: 7, lean: 8, LL: [16, side(7), 18], LR: [16, side(7), 18], AL: [10, 80, 4], AR: [10, 80, 4] };
  fig('starjump', 'crouches with knees bent forward, then jumps into a wide star with arms up and out, and lands bent', 2.4, build3({
    yaw: 0, keys: [[crouch, 2, 1], [up, 0, 1], [star, 1, 1], [up, 0, 1]]
  }));
})();

// SIDE SHUFFLES: knees a little bent, chest up, quick shuffle steps to the side, then back. Straight front view,
// a calm ready stance: legs in an A shape with soft knees, hands loose in front of the belly.
(function () {
  const ARM = [25, 22, 60, 70];
  const st = (x, w) => ({ x, lean: 8, LL: [36, w, 62], LR: [36, w, 62], AL: ARM, AR: ARM });
  const go = [st(-12, 16), st(-8, 6), st(-3, 16), st(1, 6), st(6, 16)];
  const keys = go.concat(go.slice().reverse().slice(1, -1)).map(p => [p, 0, 2]);
  fig('shuffle', 'calm ready stance, legs in an A shape with soft knees (they used to bow out); feet step apart and together as it moves sideways', 3.2, build3({ yaw: 0, keys }), { styles: {} });
})();
// BREASTSTROKE ARMS: hands together at the chest, shoot them forward, sweep them out wide, scoop back to the chin.
(function () {
  const L = SOFT(3, 4);
  const p = a => ({ LL: L, LR: L, AL: a, AR: a });
  fig('breaststroke', 'hands shoot straight forward, sweep out wide, then scoop back in to the chin, seen from the side (from the front the forward arms looked like stubs)', 3.4, build3({
    yaw: -90, keys: [[p(CHEST), 1, 2], [p([90, 0, 0, 0, 10]), 1, 3], [p([88, 0, 6, 0, -70]), 0, 3], [p([55, 0, 110, 0, 25]), 0, 2]]
  }), { styles: SIDE });
})();

// ---- 2026-12-16: new moves from the night build, checked the same way.
// HEEL DIGS: soft knees, tap one heel out in front with the toes up, arms open; step back, other heel. Side view: from the
// front a heel tapped forward can't be seen (the leg just looks shorter), so it is drawn from the side, facing right.
(function () {
  const stand = { LL: [4, 0, 10], LR: [4, 0, 10], AL: [10, 0, 15], AR: [-10, 0, 15] };
  const dig = (l) => Object.assign({}, stand, l ? { LL: [34, 0, 0], LR: [-6, 0, 16] } : { LR: [34, 0, 0], LL: [-6, 0, 16] }, { AL: [50, 0, 20], AR: [50, 0, 20] });
  fig('heeldig', 'seen from the side: one heel taps out in front with the leg long, the arms swing open, then the other heel', 2.4, build3({
    yaw: -90, keys: [[stand, 0, 2], [dig(true), 1, 2], [stand, 0, 2], [dig(false), 1, 2]]
  }), { styles: SIDE });
})();

// ARM OPENERS: arms in front at chest height, open wide to the sides, bring them back in front. Straight front view;
// "in front" is drawn as a hug shape (elbows out, hands meeting in front of the chest) because straight arms pointing
// at you would shrink to stubs.
(function () {
  const L = SOFT(3, 4);
  const hug = { LL: L, LR: L, AL: { u: [20, 60], f: [0, -100] }, AR: { u: [20, 60], f: [0, -100] } };
  const open = { LL: L, LR: L, AL: { u: [0, 88], f: [0, 92] }, AR: { u: [0, 88], f: [0, 92] } };
  fig('armopen', 'straight front view; hands meet in front of the chest, then the arms open wide at shoulder height and come back', 3.6, build3({
    yaw: 0, keys: [[hug, 1, 4], [open, 2, 4]]
  }), { styles: {} });
})();

// OVERHEAD REACHES: feet hip-width, reach one arm up high and rise a little onto the toes, lower, other arm.
(function () {
  const L = [0, 2, 3], stand = { LL: L, LR: L, AL: DOWN, AR: DOWN };
  const reach = r => ({ y: 2, bend: r ? -4 : 4, LL: L, LR: L, AL: r ? DOWN : [172, -14, 0], AR: r ? [172, -14, 0] : DOWN });
  fig('reachup', 'straight front view; one arm reaches high above the head while the body lifts a little, then the other arm', 3.2, build3({
    yaw: 0, keys: [[stand, 1, 3], [reach(true), 1, 3], [stand, 1, 3], [reach(false), 1, 3]]
  }), { styles: {} });
})();

// ---- 2026-12-21: night-build moves whose knees bowed out sideways. Straight front view; in a squat the knees come
// forward and point the same way as the toes, so from the front they sit over the feet, not out past them.
const HANDS = { u: [20, 60], f: [0, -100] };            // hands together at the chest, elbows out
const UP = [172, -14, 0];                                  // arm reaching straight up

// POP SQUATS: narrow squat, hands at the chest; jump and land in a wide squat; jump back to narrow.
(function () {
  const sq = (w, hf, kb) => ({ lean: 24, LL: [hf, w, kb], LR: [hf, w, kb], AL: HANDS, AR: HANDS });
  const air = w => ({ y: 10, lean: 6, LL: [10, w, 12], LR: [10, w, 12], AL: HANDS, AR: HANDS });
  fig('popsquat', 'narrow squat, jump, land in a wide squat, jump back; knees over the toes the whole time (they used to bow out)', 2.6, build3({
    yaw: 0, keys: [[sq(6, 72, 96), 1, 2], [air(12), 0, 2], [sq(26, 74, 98), 1, 2], [air(12), 0, 2]]
  }), { styles: {} });
})();

// SQUAT AND REACH: feet a bit wider than the hips, sit back into a squat with the hands at the chest, stand and reach up.
(function () {
  const L = [0, side(8), 4];
  const stand = { LL: L, LR: L, AL: HANDS, AR: HANDS };
  const squat = { lean: 28, LL: [80, 16, 102], LR: [80, 16, 102], AL: HANDS, AR: HANDS };
  const reach = { LL: L, LR: L, AL: UP, AR: UP };
  fig('squatreach', 'sits back into a squat with knees over the toes and hands at the chest, then stands tall and reaches both arms up', 3.6, build3({
    yaw: 0, keys: [[stand, 0, 2], [squat, 1, 3], [reach, 1, 3]]
  }), { styles: {} });
})();

// SIDE STEP SQUATS: hands at the chest, step one foot out wide and sit into a squat, push up and step back in.
// Switch sides halfway, so the figure shows one side.
(function () {
  const stand = { x: 0, LL: [0, 1, 4], LR: [0, 1, 4], AL: HANDS, AR: HANDS };
  const out = { x: 6, LL: [0, side(9), 6], LR: [0, side(9), 6], AL: HANDS, AR: HANDS };
  const squat = { x: 6, lean: 24, LL: [70, 22, 92], LR: [70, 22, 92], AL: HANDS, AR: HANDS };
  fig('sidestepsq', 'one foot steps out wide, the body sits into a squat with knees over the toes, then stands and steps back in', 3.6, build3({
    yaw: 0, keys: [[stand, 1, 2], [out, 0, 2], [squat, 1, 2], [out, 0, 2]]
  }), { styles: {} });
})();

// SHAKE IT OUT: soft bouncy knees, arms loose by the sides shaking, then shake one foot, then the other.
(function () {
  const arm = (a, b) => [[4 + a, 10 + b, 12 + a * 2], [4 - a, 10 + a, 12 + b * 2]];
  const p = (y, a, b, l, r) => { const [al, ar] = arm(a, b); return { y, LL: l || [6, 2, 12], LR: r || [6, 2, 12], AL: al, AR: ar }; };
  const lift = [24, 6, 46], wig = [28, 10, 54];
  fig('shakeout', 'soft bouncing knees, loose arms shaking by the sides, then one foot shakes, then the other', 3.2, build3({
    yaw: 0, keys: [[p(0, 0, 0), 0, 1], [p(1.2, 6, -4), 0, 1], [p(0, -5, 6), 0, 1], [p(1.2, 6, -4), 0, 1],
      [p(0, 0, 4, [6, 2, 12], lift), 0, 1], [p(0, 4, 0, [6, 2, 12], wig), 0, 1], [p(0, 0, 4, [6, 2, 12], lift), 0, 1],
      [p(0, 0, 4, lift, [6, 2, 12]), 0, 1], [p(0, 4, 0, wig, [6, 2, 12]), 0, 1], [p(0, 0, 4, lift, [6, 2, 12]), 0, 1]]
  }), { styles: {} });
})();

// REVERSE LUNGES alternate legs each rep (Yvonne 2026-12-21). The original figure stepped back with one leg only, so it is
// played twice: the second time with the two legs swapped, so the other leg steps back.
(function () {
  const o = JSON.parse(fs.readFileSync(path.join(__dirname, 'base/revlunge.json'), 'utf8'));
  const sw = f => ({ h: f.h, p: [f.p[0], f.p[2], f.p[1], f.p[3], f.p[4]] });
  FIX.revlunge = { why: 'alternates legs: one leg steps back, then the other', cycle: +(o.cycle * 2).toFixed(2), frames: o.poses.concat(o.poses.map(sw)), styles: o.styles };
})();

// ---- Real-person motion (tools/figcheck/mocap): a move captured from a video of a real person wins over a spec above.
(function () {
  const dir = path.join(__dirname, 'mocap/figs');
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir).filter(f => f.endsWith('.json')).forEach(f => {
    const m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), k = f.replace(/\.json$/, '');
    FIX[k] = { why: `copied from a real person doing it (${m.src}, ${m.view} view)`, cycle: m.cycle, frames: m.frames.map(x => ({ h: x.h, p: x.p })), styles: m.styles };
  });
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
