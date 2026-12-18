// 3D pose builder: a real skeleton (bones keep their length in 3D) posed with joint angles, then projected to the
// app's 2D figure. Fixes the front-view problem where a bent knee was drawn bowing out sideways: in 3D a bent knee
// goes FORWARD, so from the front it just looks shorter, the way a person really looks.
// Axes: x = figure's right on screen, y = up, z = toward the camera. Angles in degrees.
// Pose fields (all optional):
//   x, y, z     root shift (x = travel sideways, y = up, e.g. a hop)
//   lean, bend, twist   torso: lean forward (+), side bend to screen-right (+), twist (+ turns chest to screen-right)
//   nod         head forward (+)
//   LL / LR     left/right leg [hip flex forward (+) / back (-), hip out to the side (+), knee bend (+)]
//               LL is the leg on screen-left, LR on screen-right. Side angle is "away from the body".
//   AL / AR     arms [shoulder flex forward (+, 90 = straight ahead, 180 = up), out to the side (+, 90 = T), elbow bend (+)]
//               elbow bends the forearm forward/up toward the face; a 4th number folds it in toward the body;
//               a 5th swings the whole arm across the front of the body (+) or out to the side (-), like a hug
//   cross       leg crosses: LL/LR side angle can be negative (leg crosses in front/behind the other)
const B = { pelvis: 0, hipW: 4, torso: 26, neck: 8, shW: 5.5, thigh: 18, shin: 18, upper: 13, fore: 12 };
const D = Math.PI / 180;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
function rotX(v, a) { const c = Math.cos(a * D), s = Math.sin(a * D); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; }
function rotZ(v, a) { const c = Math.cos(a * D), s = Math.sin(a * D); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; }
function rotY(v, a) { const c = Math.cos(a * D), s = Math.sin(a * D); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
// a limb direction from "straight down": flex swings it forward (toward camera), side swings it outward (sign = which side)
function limbDir(flex, side, sgn) { let v = [0, -1, 0]; v = rotX(v, -flex); v = rotZ(v, sgn * side); return v; }
// torso frame: rotate a body-space vector by twist, side bend and lean
function torsoRot(v, P) { v = rotY(v, P.twist || 0); v = rotZ(v, -(P.bend || 0)); v = rotX(v, P.lean || 0); return v; }
function pose3(P) {
  const root = [P.x || 0, (P.y || 0), P.z || 0];                  // pelvis centre, hips at height 0
  const up = torsoRot([0, 1, 0], P), right = torsoRot([1, 0, 0], P);
  const neck = add(root, up, B.torso); const head = add(neck, torsoRot(rotX([0, 1, 0], -(P.nod || 0)), P), B.neck);
  const shoulder = s => add(add(neck, up, -3), right, s * B.shW);
  const hipJ = s => add(root, [s, 0, 0], B.hipW);
  const leg = (A, s) => {
    A = A || [0, 0, 0];
    const h = hipJ(s), th = limbDir(A[0], A[1], s), knee = add(h, th, B.thigh);
    const sh = limbDir(A[0] - A[2], A[1], s);                        // knee bend swings the shin back
    return [root, knee, add(knee, sh, B.shin)];
  };
  const arm = (A, s) => {
    if (A && !Array.isArray(A)) {   // {u: [flex, side, swing], f: [flex, side, swing]}: upper arm and forearm aimed on their own
      const sj = shoulder(s), dir = q => torsoRot(rotY(limbDir(q[0], q[1], s), -s * (q[2] || 0)), P);
      const el = add(sj, dir(A.u), B.upper);
      return [neck, sj, el, add(el, dir(A.f), B.fore)];
    }
    A = A || [0, 10, 10];
    const sj = shoulder(s), hz = v => rotY(v, -s * (A[4] || 0));  // A[4] swings the arm across the body (+) or out (-), level
    let u = torsoRot(hz(limbDir(A[0], A[1], s)), P);
    const el = add(sj, u, B.upper);
    // forearm: start along the upper arm, bend it by the elbow angle toward the front (turned by eb)
    let f = limbDir(A[0] + A[2], A[1] - (A[3] || 0), s); // A[3] folds the forearm in toward the body (hands on hips)
    f = torsoRot(hz(f), P);
    return [neck, sj, el, add(el, f, B.fore)];
  };
  return { head, torso: [neck, root], legs: [leg(P.LL, -1), leg(P.LR, 1)], arms: [arm(P.AL, -1), arm(P.AR, 1)] };
}
// project to the app's 100x100 box: hips at (50, 54), standing feet on y = 90. yaw turns the camera (+ = see the figure's left side).
function project(S, yaw, cx, floorY) {
  const pr = v => { const r = rotY(v, -(yaw || 0)); return [cx + r[0], floorY - r[1]]; };
  const L = S.legs, A = S.arms;
  return { h: pr(S.head), p: [S.torso.map(pr), L[0].map(pr), L[1].map(pr), A[0].map(pr), A[1].map(pr)], z: L.map(l => rotY(l[2], -(yaw || 0))[2]) };
}
function lerp(a, b, t) { return typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => lerp(x, b[i] === undefined ? x : b[i], t)) : a && b && typeof a === 'object' && typeof b === 'object' ? lerpPose(a, b, t) : (t < 0.5 ? a : b); }
function lerpPose(A, B, t) { const o = {}; new Set(Object.keys(A).concat(Object.keys(B))).forEach(k => { o[k] = A[k] === undefined ? B[k] : B[k] === undefined ? A[k] : lerp(A[k], B[k], t); }); return o; }
// keys: [[pose, hold, blend]]; ground: keep the lowest foot on the floor unless the pose sets y (a hop) with g:false
function build3(fig) {
  const out = [];
  fig.keys.forEach((e, i) => {
    const A = Object.assign({}, fig.base || {}, e[0]), Bk = Object.assign({}, fig.base || {}, fig.keys[(i + 1) % fig.keys.length][0]);
    for (let j = 0; j < e[1]; j++) out.push(A);
    for (let j = 1; j <= e[2]; j++) { const t = j / (e[2] + 1); out.push(lerpPose(A, Bk, t * t * (3 - 2 * t))); }
  });
  const res = out.map(P => {
    const S = pose3(Object.assign({}, P, { y: 0 }));
    let dy;
    if (fig.handsY !== undefined) dy = (90 - fig.handsY) - Math.max(S.arms[0][3][1], S.arms[1][3][1]); // hanging: hands on the bar
    else dy = -Math.min(S.legs[0][2][1], S.legs[1][2][1]);                                              // lowest ankle on the floor
    const S2 = pose3(Object.assign({}, P, { y: dy + (P.y || 0) }));
    return project(S2, fig.yaw, fig.cx || 50, 90);
  });
  res.yaw = fig.yaw || 0;   // fixes.js refuses diagonal views
  return res;
}
const r1 = n => Math.round(n * 10) / 10;
function toFigs(frames) { return frames.map(f => ({ h: [r1(f.h[0]), r1(f.h[1])], p: f.p.map(l => l.map(q => r1(q[0]) + ',' + r1(q[1])).join(' ')) })); }
module.exports = { pose3, build3, toFigs, lerpPose, B };
