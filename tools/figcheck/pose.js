// Pose builder for figure fixes: describe a SIDE-VIEW figure with joint angles or hand/foot targets, and get
// the app's frames with every bone at its real length (no rubber limbs), feet on the floor.
// s = 1 faces right, -1 faces left. Angles in degrees.
//   x, y   hip position (y can be left out when the pose is grounded)
//   t      torso lean from upright (+ = lean forward, 90 = flat face-down, -90 = flat on the back)
//   n      head nod (+ = chin down)
//   L1/L2  legs [thigh angle from straight down (+ = knee forward), knee bend (+ = normal bend)]   (1 = near, 2 = far)
//   K1/K2  instead of L: where the ankle should be [x, y]; the knee bends forward (k1/k2 = -1 bends it backward)
//   A1/A2  arms [upper arm from the torso's "down" (+ = forward, 180 = overhead), elbow bend (+ = forearm forward/up)]
//   H1/H2  instead of A: where the hand should be [x, y]; e1/e2 = 1 elbow points down/back, -1 the other way
//   hr1/hr2 heel raise for explicit feet (fig.feet = 'keep'), 0 = flat
// fig.ground: 'feet' lowest ankle on the floor, 'toes' lowest toe, 'low' lowest body point, undefined = use y
// fig.plant: [x] keeps ankle 1 at this x (feet stay put while hips move)
const BONE = { torso: 26, neck: 8, sh: 3, thigh: 18, shin: 18, upper: 13, fore: 12, foot: 5.2 };
const FLOOR = 90;
const r1 = n => Math.round(n * 10) / 10;
const D = Math.PI / 180;
function vec(a, s) { return [s * Math.sin(a * D), Math.cos(a * D)]; } // angle measured from "straight down"
function add(p, v, l) { return [p[0] + v[0] * l, p[1] + v[1] * l]; }
function ik(root, target, a, b, side) { // two bones from root to target; side picks which way the middle joint goes
  let dx = target[0] - root[0], dy = target[1] - root[1], d = Math.hypot(dx, dy);
  const dd = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.01);
  const base = Math.atan2(dy, dx), off = Math.acos((a * a + dd * dd - b * b) / (2 * a * dd)) * side;
  const mid = [root[0] + Math.cos(base + off) * a, root[1] + Math.sin(base + off) * a];
  const u = [(target[0] - mid[0]), (target[1] - mid[1])], ul = Math.hypot(...u) || 1;
  return [root, mid, [mid[0] + u[0] / ul * b, mid[1] + u[1] / ul * b]];
}
function sidePose(P, s, fig, off) {
  off = off || [0, 0];
  const t = P.t || 0, hip = [P.x + off[0], (P.y === undefined ? 54 : P.y) + off[1]], up = vec(180 - t, s);
  const neck = add(hip, up, BONE.torso), head = add(neck, vec(180 - t - (P.n || 0), s), BONE.neck), sh = add(neck, up, -BONE.sh);
  const leg = (L, K, kb, hr) => {
    let q;
    if (K) q = ik(hip, [K[0], K[1]], BONE.thigh, BONE.shin, -s * (kb || 1));
    else { const knee = add(hip, vec(L[0], s), BONE.thigh); q = [hip, knee, add(knee, vec(L[0] - L[1], s), BONE.shin)]; }
    if (fig.feet === 'keep') { // foot square to the shin, pointing forward, tipped down by the heel raise
      const sv = [q[2][0] - q[1][0], q[2][1] - q[1][1]], sa = Math.atan2(sv[0] * s, sv[1]) / D;
      q.push(add(q[2], vec(sa + 90 - (hr || 0), s), BONE.foot));
    }
    return q;
  };
  // arm angles are measured from the torso's "down" (towards the hips): 0 = along the body, 90 = straight out in front
  const arm = (A, H, e) => H ? ik(sh, H, BONE.upper, BONE.fore, s * (e || 1)) : (() => { const el = add(sh, vec(A[0] - t, s), BONE.upper); return [sh, el, add(el, vec(A[0] - t + A[1], s), BONE.fore)]; })();
  return { h: head, p: [[neck, hip], leg(P.L1, P.K1, P.k1, P.hr1), leg(P.L2, P.K2, P.k2, P.hr2), arm(P.A1, P.H1, P.e1), arm(P.A2, P.H2, P.e2)] };
}
function lerp(a, b, t) { return typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : Array.isArray(a) && Array.isArray(b) ? a.map((x, i) => lerp(x, b[i], t)) : (t < 0.5 ? a : b); }
function lerpPose(A, B, t) { const o = {}; new Set(Object.keys(A).concat(Object.keys(B))).forEach(k => { o[k] = A[k] === undefined ? B[k] : B[k] === undefined ? A[k] : lerp(A[k], B[k], t); }); return o; }
function shift(f, dx, dy) { return { h: [f.h[0] + dx, f.h[1] + dy], p: f.p.map(l => l.map(q => [q[0] + dx, q[1] + dy])) }; }
// Where the body has to move so it stands on the floor (and the planted foot stays put). Hand/foot targets (H, K) are
// absolute, so the body is placed first and the arms reach for their targets after.
function place(P, s, fig) {
  const f = sidePose(P, s, fig), mode = P.g !== undefined ? P.g : fig.ground;
  let dy = 0, dx = 0;
  if (P.K1 || P.K2) return [0, P.gy || 0];
  if (mode === 'feet') dy = FLOOR - Math.max(f.p[1][2][1], f.p[2][2][1]);
  else if (mode === 'foot1') dy = FLOOR - f.p[1][2][1];
  else if (mode === 'toes') dy = FLOOR - Math.max(f.p[1][f.p[1].length - 1][1], f.p[2][f.p[2].length - 1][1]);
  else if (mode === 'low') dy = FLOOR - Math.max(f.h[1] + 4.5, ...f.p.slice(0, 3).flatMap(l => l.map(q => q[1])));
  if (P.gy) dy += P.gy;
  if (fig.plant !== undefined) dx = fig.plant - f.p[1][2][0];
  return [dx, dy];
}
// keys: [[pose, holdFrames, blendFrames]]. Blends happen in angle space, so limbs turn around joints and keep length.
function build(fig) {
  const s = fig.face || 1, out = [];
  fig.keys.forEach((e, i) => {
    const A = Object.assign({}, fig.base || {}, e[0]), B = Object.assign({}, fig.base || {}, fig.keys[(i + 1) % fig.keys.length][0]);
    for (let j = 0; j < e[1]; j++) out.push(A);
    for (let j = 1; j <= e[2]; j++) { const t = j / (e[2] + 1); out.push(lerpPose(A, B, t * t * (3 - 2 * t))); }
  });
  return out.map(P => { let f = sidePose(P, s, fig, place(P, s, fig)); if (fig.post) f = fig.post(f, P); return f; });
}
// Front view: give joints as points; blends move points in straight lines (fine for small front-view moves)
function buildPts(fig) {
  const out = [];
  fig.keys.forEach((e, i) => {
    const A = e[0], B = fig.keys[(i + 1) % fig.keys.length][0];
    for (let j = 0; j < e[1]; j++) out.push(A);
    for (let j = 1; j <= e[2]; j++) { const t = j / (e[2] + 1); out.push(lerp(A, B, t * t * (3 - 2 * t))); }
  });
  return out.map(k => ({ h: k[0], p: k.slice(1) }));
}
function toFigs(frames) { return frames.map(f => ({ h: [r1(f.h[0]), r1(f.h[1])], p: f.p.map(l => l.map(q => r1(q[0]) + ',' + r1(q[1])).join(' ')) })); }
module.exports = { sidePose, build, buildPts, toFigs, shift, ik, BONE, FLOOR };
