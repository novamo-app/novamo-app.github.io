// Catches the four game moves from the body points of the camera coach (33 points a frame, front view):
// side steps (3 lanes), squat, hop and both hands up. Everything is measured in "torso lengths", so it works near and far, tall and small.
// Only shoulders, hips, nose and wrists are used: feet may be out of the picture. Nothing is saved or sent.
(function (root) {
  var K = { vis: 0.45, laneIn: 0.55, laneOut: 0.32, duckSh: 0.30, duckHip: 0.20, upBy: 0.12, find: 900 };
  function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
  function Moves(ar) {
    this.ar = ar || 4 / 3; this.base = null; this.buf = []; this.lane = 0; this.on = {}; this.count = { step: 0, squat: 0, hop: 0, reach: 0 }; this.lost = 0; this.h = [];
  }
  // One frame. Returns { seen, ready, lane (-1 left, 0, 1 right, as YOU see it), squat, hop, reach, got: ["squat", ...] new moves in this frame }
  Moves.prototype.push = function (P, now) {
    var s = this, out = { seen: false, ready: !!s.base, lane: s.lane, squat: false, hop: false, reach: false, got: [] };
    var v = function (i) { var p = P[i]; return p.v != null ? p.v : p.visibility == null ? 1 : p.visibility; };
    if (!P || Math.min(v(11), v(12), v(23), v(24)) < K.vis) { s.lost = s.lost || now; if (now - s.lost > 600) { s.on = {}; s.buf = []; s.h = []; } return out; }
    s.lost = 0; out.seen = true;
    var sx = (P[11].x + P[12].x) / 2, sy = (P[11].y + P[12].y) / 2, hx = (P[23].x + P[24].x) / 2, hy = (P[23].y + P[24].y) / 2;
    var f = { t: now, x: hx * 0.7 + sx * 0.3, sy: sy, hy: hy, T: Math.hypot((sx - hx) * s.ar, sy - hy), w: Math.abs(P[11].x - P[12].x) * s.ar };
    if (!s.base) { // stand still for a moment: this is your middle
      s.buf.push(f); while (s.buf.length && now - s.buf[0].t > K.find) s.buf.shift();
      var r = function (k) { var a = s.buf.map(function (q) { return q[k]; }); return Math.max.apply(null, a) - Math.min.apply(null, a); };
      out.side = f.w < f.T * 0.32; // sideways to the camera
      if (s.buf.length > 5 && now - s.buf[0].t > K.find * 0.75 && f.T > 0.08 && !out.side && r("x") * s.ar < f.T * 0.25 && r("hy") < f.T * 0.16) {
        s.base = { x: med(s.buf.map(function (q) { return q.x; })), sy: med(s.buf.map(function (q) { return q.sy; })), hy: med(s.buf.map(function (q) { return q.hy; })), T: med(s.buf.map(function (q) { return q.T; })) }; out.ready = true;
      }
      return out;
    }
    // you walked to the phone, sat down or somebody else came in: your size or height changed for good, so find your middle again
    var b = s.base, odd = f.T > b.T * 1.6 || f.T < b.T * 0.45 || Math.abs(f.hy - b.hy) > b.T * 1.5;
    if (odd) { s.odd = s.odd || now; if (now - s.odd > 700) s.again(); out.ready = !!s.base; s.on = {}; return out; }
    s.odd = 0;
    var dx = -(f.x - b.x) * s.ar / b.T, dSh = (f.sy - b.sy) / b.T, dHip = (f.hy - b.hy) / b.T; // the picture is mirrored: your left = -1
    var L = s.lane, to = L; // sticky lanes, so a wobble on the line doesn't flicker
    if (L === 0) to = dx <= -K.laneIn ? -1 : dx >= K.laneIn ? 1 : 0;
    else if (dx * L < K.laneOut) to = dx * -L >= K.laneIn ? -L : 0;
    if (to !== L) { s.lane = to; s.count.step++; out.got.push("step"); }
    out.lane = s.lane;
    var wy = Math.max(P[15].y, P[16].y), ny = P[0].y, arms = Math.min(v(15), v(16)) > 0.3 && wy < ny;
    var sq = s.on.squat ? dSh > 0.16 && dHip > 0.1 : dSh > K.duckSh && dHip > K.duckHip;
    // a hop is quick: both shoulders and hips go up within 0.4 s, not a slow drift
    s.h.push(f); while (s.h.length && now - s.h[0].t > 420) s.h.shift();
    var lowS = Math.max.apply(null, s.h.map(function (q) { return q.sy; })), lowH = Math.max.apply(null, s.h.map(function (q) { return q.hy; }));
    var up = dSh < -K.upBy * (s.on.hop ? 0.4 : 1) && dHip < -K.upBy * (s.on.hop ? 0.4 : 0.8);
    var hp = s.on.hop ? up : up && (lowS - f.sy) / b.T > 0.1 && (lowH - f.hy) / b.T > 0.08;
    [["squat", sq], ["hop", hp], ["reach", arms]].forEach(function (m) { if (m[1] && !s.on[m[0]]) { s.count[m[0]]++; out.got.push(m[0]); } s.on[m[0]] = out[m[0]] = m[1]; });
    // nobody hops for over a second or squats for over five: then the middle was wrong
    if (!s.on.hop && !s.on.squat) s.stuck = 0; else { s.stuck = s.stuck || now; if (now - s.stuck > (s.on.hop ? 1200 : 5000)) s.again(); }
    // follow slow changes (you creep nearer to the phone), only while you stand normally in the middle height
    if (!sq && !hp && Math.abs(dSh) < 0.25) { var a = 0.03; b.sy += (f.sy - b.sy) * a; b.hy += (f.hy - b.hy) * a; b.T += (f.T - b.T) * a * 0.6; if (s.lane === 0 && Math.abs(dx) < 0.3) b.x += (f.x - b.x) * a * 0.4; }
    out.dx = dx; out.dSh = dSh; out.dHip = dHip; return out;
  };
  Moves.prototype.again = function () { this.base = null; this.buf = []; this.h = []; this.on = {}; this.odd = this.stuck = 0; };
  root.NVMoves = Moves; if (typeof module !== "undefined") module.exports = Moves;
})(typeof window !== "undefined" ? window : globalThis);
