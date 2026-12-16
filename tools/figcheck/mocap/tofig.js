// Turn a real person's tracked motion (track.py -> track.json) into a move figure, drawn straight from the front or the side.
// node tofig.js track.json figKey front|side [startFrame endFrame] [--loop]
//   -> tools/figcheck/mocap/figs/<figKey>.json, picked up by fixes.js (a captured motion wins over a hand-made spec).
// The real 3D body points give each bone's DIRECTION; the figure keeps the app's bone lengths, so it moves exactly like the
// person but keeps the app's proportions. The view is computed from the body itself (hips line = sideways, chest = forward),
// so it is a straight front or side view even if the video was filmed at an angle.
const fs = require('fs'), path = require('path');
const { B } = require('../pose3d');
const [, , IN, KEY, VIEW = 'front', A0, A1] = process.argv;
const T = JSON.parse(fs.readFileSync(IN, 'utf8'));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], len = v => Math.hypot(...v), nrm = v => { const l = len(v) || 1; return v.map(x => x / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
let F = T.frames.map((f, i) => f && Object.assign({ i }, f)).filter(Boolean);
if (A0 !== undefined) F = F.filter(f => f.i >= +A0 && f.i <= +(A1 || 1e9));
// smooth the 3D points over 3 frames (tracking jitters a little)
const W = F.map((f, k) => f.w.map((p, j) => { const n = [F[k - 1], f, F[k + 1]].filter(Boolean); return [0, 1, 2].map(c => n.reduce((s, g) => s + g.w[j][c], 0) / n.length); }));
// body axes from the whole clip: up = average hips->shoulders, side = average left hip -> right hip, forward = side x up
const P = W.map(w => w.map(p => [p[0], -p[1], -p[2]]));       // y up, z toward the camera
let up = [0, 0, 0], sd = [0, 0, 0];
P.forEach(p => { up = add(up, nrm(sub(mid(p[11], p[12]), mid(p[23], p[24])))); sd = add(sd, nrm(sub(p[24], p[23]))); });
up = [0, 1, 0]; sd = nrm([sd[0], 0, sd[2]]);                  // keep "up" as real up (gravity), sideways level
let fw = nrm(crs(sd, up));                                     // person's forward
const nose = P.reduce((s, p) => add(s, sub(p[0], mid(p[11], p[12]))), [0, 0, 0]); if (dot(fw, nose) < 0) fw = fw.map(x => -x);
// screen axes: front view looks at the person's chest (screen-right = person's left); side view: screen-right = forward
const ax = VIEW === 'side' ? fw : sd.map(x => -x);
const toScr = v => [dot(v, ax), dot(v, up)];
const frames = P.map((p, k) => {
  const hip = mid(p[23], p[24]), sh = mid(p[11], p[12]);
  const dir = (a, b) => nrm(sub(p[b], p[a]));
  const tor = nrm(sub(sh, hip)), neck = add([0, 0, 0], tor, B.torso);
  const ear = mid(p[7], p[8]), hd = nrm(sub(ear, sh)), head = add(neck, hd, B.neck);
  const across = nrm(sub(p[11], p[12]));                        // person's right shoulder -> left
  const shJ = s => add(add(neck, tor, -3), across, s * B.shW);   // s=+1 person's left
  const hipAc = nrm(sub(p[23], p[24]));
  const leg = (h, kn, an, s) => { const hj = add([0, 0, 0], hipAc, s * B.hipW), knee = add(hj, dir(h, kn), B.thigh); return [[0, 0, 0], knee, add(knee, dir(kn, an), B.shin)]; };
  const arm = (shi, el, wr, s) => { const sj = shJ(s), e = add(sj, dir(shi, el), B.upper); return [neck, sj, e, add(e, dir(el, wr), B.fore)]; };
  return { head, torso: [neck, [0, 0, 0]], legs: [leg(23, 25, 27, 1), leg(24, 26, 28, -1)], arms: [arm(11, 13, 15, 1), arm(12, 14, 16, -1)], s: F[k].s };
});
// which leg/arm is drawn first: front view = the one on screen-left; side view = the near one first, far one lighter
const firstLeft = VIEW === 'side' ? 1 : (toScr(frames[0].legs[0][1])[0] < toScr(frames[0].legs[1][1])[0] ? 0 : 1);
// height: ground the lowest foot, plus real jumps measured in the video (feet leave their lowest image height)
const imgFoot = F.map(f => Math.max(f.s[27][1], f.s[28][1], f.s[31][1], f.s[32][1]));
const imgTorso = F.map(f => Math.hypot(f.s[11][0] - f.s[23][0], f.s[11][1] - f.s[23][1]));
const floorImg = Math.max(...imgFoot), torsoImg = imgTorso.slice().sort((a, b) => a - b)[imgTorso.length >> 1];
const out = frames.map((f, k) => {
  const all = [f.head].concat(f.torso, ...f.legs, ...f.arms);
  const low = Math.min(...f.legs.map(l => toScr(l[2])[1]));
  const hop = Math.max(0, (floorImg - imgFoot[k]) / torsoImg * B.torso); const lift = hop > 1.5 ? hop : 0;
  const pr = v => { const s = toScr(v); return [50 + s[0], 90 - (s[1] - low) - lift]; };
  const L = firstLeft ? [f.legs[1], f.legs[0]] : f.legs, A = firstLeft ? [f.arms[1], f.arms[0]] : f.arms;
  return { h: pr(f.head), p: [f.torso.map(pr), L[0].map(pr), L[1].map(pr), A[0].map(pr), A[1].map(pr)] };
});
// keep it centred, then pick at most 24 evenly spaced frames
const cx = out.reduce((s, f) => s + f.p[0][1][0], 0) / out.length;
out.forEach(f => { f.h[0] += 50 - cx; f.p.forEach(l => l.forEach(q => { q[0] += 50 - cx; })); });
const N = Math.min(24, out.length), pick = [...Array(N).keys()].map(i => out[Math.round(i * (out.length - 1) / Math.max(1, N - 1))]);
const res = { src: T.src, from: F[0].i, to: F[F.length - 1].i, view: VIEW, cycle: +(F.length / T.fps).toFixed(2), styles: VIEW === 'side' ? { 2: 'opacity:.4', 4: 'opacity:.4' } : {}, frames: pick };
const dir = path.join(__dirname, 'figs'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, KEY + '.json'), JSON.stringify(res));
console.log(KEY, VIEW, pick.length, 'frames,', res.cycle, 's ->', path.join(dir, KEY + '.json'));
