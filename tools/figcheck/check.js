// Automatic figure checker. Reads out/figs.json (from extract.js) and checks every move's real animation frames:
//  1. body rules (limbs keep their length, head on the neck, knees don't flip, nothing goes through the floor, no floating)
//  2. step rules (the move's own step text, e.g. "lie on your back" -> body flat, "squat" -> knees bend, "hang" -> feet off the floor)
// Usage: node check.js [figs.json] [report.json]   -> prints a summary, writes report.json + report.md
const fs = require('fs'), path = require('path');
const ARGS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const IN = ARGS[0] || path.join(__dirname, 'out/figs.json');
const OUT = ARGS[1] || path.join(__dirname, 'out/report.json');
const d = JSON.parse(fs.readFileSync(IN, 'utf8'));

const FLOOR = 90;          // feet stand at y = 90 (the ground line is drawn at 92)
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ang = (a, b, c) => { // angle at b, degrees (180 = straight)
  const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
  const cs = (u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1);
  return Math.acos(Math.max(-1, Math.min(1, cs))) * 180 / Math.PI;
};
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const tilt = (a, b) => Math.abs(Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * 180 / Math.PI); // 0 = flat, 90 = upright

// Turn one drawn frame into named joints.
function body(fr) {
  const p = fr.p, t = p[0];
  if (!t || p.length < 5) return null;
  const h = fr.h, e0 = t[0], e1 = t[t.length - 1];
  const neck = dist(h, e0) <= dist(h, e1) ? e0 : e1, hip = neck === e0 ? e1 : e0;
  const leg = q => { if (!q || q.length < 3) return null; const n = q.length; return n >= 5 && dist(q[0], q[1]) < 4 ? { hip: q[0], hj: q[n - 4], knee: q[n - 3], ankle: q[n - 2], toe: q[n - 1], pts: q } : { hip: q[0], knee: q[1], ankle: q[2], toe: q[3] || q[2], pts: q }; }; // newer figures: hip, hip joint(s), knee, ankle, toe
  const arm = q => { if (!q || q.length < 3) return null; const n = q.length; return { sh: q[n - 3], elbow: q[n - 2], hand: q[n - 1], root: q[0], pts: q }; };
  return { head: h, neck, hip, torso: t, legs: [leg(p[1]), leg(p[2])], arms: [arm(p[3]), arm(p[4])], extra: p.slice(5) };
}
function allPts(B) { const o = [B.head]; B.torso.forEach(q => o.push(q)); B.legs.concat(B.arms).forEach(l => l && l.pts.forEach(q => o.push(q))); return o; }

// Props: floor-standing things the figure may rest on (benches, boxes, bars). Rough box list from the SVG.
function props(prop) {
  const out = [];
  (prop || '').replace(/<rect[^>]*>/g, r => { const g = k => +((new RegExp(k + '="([-\\d.]+)"').exec(r) || [])[1] || 0); out.push({ x: g('x'), y: g('y'), w: g('width'), h: g('height') }); });
  (prop || '').replace(/<line[^>]*>/g, r => { const g = k => +((new RegExp(k + '="([-\\d.]+)"').exec(r) || [])[1] || 0); const x1 = g('x1'), x2 = g('x2'), y1 = g('y1'), y2 = g('y2'); out.push({ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), line: 1 }); });
  (prop || '').replace(/<circle[^>]*>/g, r => { const g = k => +((new RegExp(k + '="([-\\d.]+)"').exec(r) || [])[1] || 0); out.push({ any: 1, cx: g('cx'), cy: g('cy'), r: g('r') }); });
  (prop || '').replace(/<(polyline|path|ellipse)[^>]*>/g, () => out.push({ any: 1 }));
  return out;
}

function checkFig(k, f, moveTexts) {
  const issues = [], add = (sev, rule, msg, frames) => { const o = issues.find(x => x.rule === rule && x.msg === msg); if (o) { (frames || []).forEach(i => { if (!o.frames.includes(i)) o.frames.push(i); }); return; } issues.push({ sev, rule, msg, frames: (frames || []).slice() }); };
  const F = f.frames.map(body);
  if (!F.length || F.some(b => !b)) { add('high', 'shape', 'Figure does not have head, body, 2 legs and 2 arms in every frame'); return issues; }
  const sty = f.styles || {}, hidden = i => /opacity:\s*0(;|$)/.test(sty[i] || '');
  const farStyle = Object.keys(sty).some(i => /^\d+$/.test(i) && /opacity:\s*0?\.\d/.test(sty[i]) && +(/opacity:\s*(0?\.\d+)/.exec(sty[i])[1]) <= 0.5);
  const cx0 = (F[0].legs[0].hip[0] + F[0].legs[1].hip[0]) / 2, side = farStyle || !((F[0].legs[0].ankle[0] - cx0) * (F[0].legs[1].ankle[0] - cx0) < -4);
  const top = /@2$/.test(k) && /above/i.test(f.view || '');
  const P = props(f.prop), hasProp = P.length > 0, txt = moveTexts.toLowerCase();
  const n = F.length, idx = [...Array(n).keys()];
  const has = re => re.test(txt);
  const jumpy = has(/\bjump|\bhop|\bskip|tuck jump|star jump|sprint|\brun\b|jog|burpee|bounce|leap|in the air/);
  const hanging = has(/hang from|bar hang|from the bar|hanging|low bar|chin over the bar/);

  const torsoTilt0 = B => tilt(B.neck, B.hip), kneeA0 = (B, j) => ang(B.legs[j].hip, B.legs[j].knee, B.legs[j].ankle);
  // 1. bones keep their length
  const bones = { torso: B => dist(B.neck, B.hip), neck: B => dist(B.head, B.neck) };
  [0, 1].forEach(i => {
    bones['thigh' + (i + 1)] = B => dist(B.legs[i].hip, B.legs[i].knee);
    bones['shin' + (i + 1)] = B => dist(B.legs[i].knee, B.legs[i].ankle);
    bones['upper arm' + (i + 1)] = B => dist(B.arms[i].sh, B.arms[i].elbow);
    bones['forearm' + (i + 1)] = B => dist(B.arms[i].elbow, B.arms[i].hand);
  });
  const lens = {};
  Object.keys(bones).forEach(name => {
    const L = F.map(bones[name]); lens[name] = L;
    const mx = Math.max(...L), mn = Math.min(...L);
    const lim = 1.3;
    if (name === 'neck' || top) return;
    if (!side && (name === 'torso' || mx < 22)) return; // front view: a limb pointing at you looks shorter, that's fine
    if (mn < 3 && mx > 6) add('high', 'stretch', `${name} shrinks to almost nothing (${mn.toFixed(1)} vs ${mx.toFixed(1)})`, idx.filter(i => L[i] < 3));
    else if (mx / (mn || 1) > lim && mx - mn > 4) add(mx / mn > 1.6 ? 'high' : 'med', 'stretch', `${name} stretches like rubber: length ${mn.toFixed(1)} to ${mx.toFixed(1)}`, idx.filter(i => L[i] < mx / lim || L[i] === mx));
  });
  // proportions in the first frame
  const B0 = F[0], tor = lens.torso[0];
  [0, 1].forEach(i => {
    const leg = lens['thigh' + (i + 1)][0] + lens['shin' + (i + 1)][0], arm = lens['upper arm' + (i + 1)][0] + lens['forearm' + (i + 1)][0];
    if (top || hanging) return;
    if (side ? (leg < tor * 0.9 || leg > tor * 1.9) : (leg < tor * 0.75 || leg > tor * 1.9)) add('med', 'proportion', `leg ${i + 1} is ${(leg / tor).toFixed(2)}x the body length (normal 1.2-1.45)`, [0]);
    if (side && (arm < tor * 0.55 || arm > tor * 1.45)) add('med', 'proportion', `arm ${i + 1} is ${(arm / tor).toFixed(2)}x the body length (normal about 0.9-1.0)`, [0]);
  });
  // 2. head sits on the neck
  const neckBad = idx.filter(i => { const L = lens.neck[i]; return L < 5 || L > 11.5; });
  if (neckBad.length && side) add('high', 'head', `head is ${lens.neck[neckBad[0]] < 5.5 ? 'sunk into the body' : 'floating off the neck'} (gap ${lens.neck[neckBad[0]].toFixed(1)}, normal 8)`, neckBad);
  // limbs attached
  idx.forEach(i => {
    const B = F[i];
    B.legs.forEach((l, j) => { if (dist(l.hip, B.hip) > 3) add('high', 'detached', `leg ${j + 1} is not attached to the hip`, [i]); });
    B.arms.forEach((a, j) => { if (hidden(j + 3)) return; const s = Math.min(dist(a.root, B.neck), ...B.torso.map(q => dist(a.sh, q))); if (s > 6) add('high', 'detached', `arm ${j + 1} is not attached to the shoulders`, [i]); });
  });
  // 3. knees bend one way only (a knee can't flip from bending forward to bending backward)
  if (side) [0, 1].forEach(j => {
    const s = F.map(B => { const l = B.legs[j]; const a = ang(l.hip, l.knee, l.ankle); return a < 165 ? Math.sign(cross(l.hip, l.ankle, l.knee)) : 0; });
    const pos = idx.filter(i => s[i] > 0), neg = idx.filter(i => s[i] < 0);
    if (pos.length && neg.length) add('high', 'knee', `knee ${j + 1} bends the wrong way in some frames`, pos.length < neg.length ? pos : neg);
  });
  if (side) {
    const s = j => F.map(B => { const l = B.legs[j]; return ang(l.hip, l.knee, l.ankle) < 160 ? Math.sign(cross(l.hip, l.ankle, l.knee)) : 0; });
    const a = s(0), b = s(1), opp = idx.filter(i => a[i] && b[i] && a[i] !== b[i]);
    if (opp.length) add('low', 'knee', 'the two knees bend in opposite directions', opp);
  }
  // knee angle range (no leg folds tighter than a real knee)
  if (side) [0, 1].forEach(j => { const bad = idx.filter(i => { const l = F[i].legs[j]; return ang(l.hip, l.knee, l.ankle) < 25; }); if (bad.length) add(F[bad[0]].hip[1] > 75 ? 'low' : 'med', 'knee', `knee ${j + 1} folds shut (under 25 degrees)`, bad); });
  // feet: foot should point roughly away from the shin, not back up into the leg
  [0, 1].forEach(j => { const bad = idx.filter(i => { const l = F[i].legs[j]; if (l.pts.length < 4 || (l.toe[1] < l.ankle[1] && l.ankle[1] > 84)) return false; return ang(l.knee, l.ankle, l.toe) < 55; }); if (bad.length) add('low', 'foot', `foot ${j + 1} bends back into the shin`, bad); });
  // feet keep pointing the same way (side view, standing)
  if (side) [0, 1].forEach(j => {
    const dir = F.map(B => { const l = B.legs[j]; if (l.pts.length < 4 || torsoTilt0(B) < 50) return 0; const dx = l.toe[0] - l.ankle[0]; return Math.abs(dx) > 2 ? Math.sign(dx) : 0; });
    const pos = idx.filter(i => dir[i] > 0), neg = idx.filter(i => dir[i] < 0);
    if (pos.length && neg.length && (pos.length < neg.length ? pos : neg).some(i => kneeA0(F[i], j) > 110)) add('high', 'foot', `foot ${j + 1} flips to point backwards`, pos.length < neg.length ? pos : neg);
  });
  // the body can't fold through the legs (chest past the thighs)
  [0, 1].forEach(j => { const bad = idx.filter(i => { const B = F[i]; return ang(B.neck, B.hip, B.legs[j].knee) < 18; }); if (bad.length && !has(/hug|tuck|knees? to your chest|knees? toward your chest|curl|ankle on/)) add('med', 'fold', `body folds through leg ${j + 1} (chest closer than a real hip allows)`, bad); });
  // 4. floor
  const below = idx.filter(i => allPts(F[i]).some(q => q[1] > 93));
  if (below.length) add('high', 'floor', 'part of the body goes through the floor', below);
  const supportY = P.filter(p => !p.any && p.w > 4).map(p => p.y);
  const low = idx.map(i => Math.max(F[i].head[1] + 4, ...allPts(F[i]).slice(1).map(q => q[1]))); // a lying head rests on the floor too
  const onProp = i => supportY.length && allPts(F[i]).some(q => supportY.some(y => Math.abs(q[1] - y) < 6));
  const air = idx.filter(i => low[i] < FLOOR - 3 && !onProp(i) && !(hasProp && hanging));
  if (air.length && !top && !jumpy && !hanging && !P.some(p => p.any)) add(air.length === n ? 'high' : 'med', 'float', `body floats above the floor (lowest point ${Math.min(...air.map(i => low[i])).toFixed(0)}, floor 90)`, air);
  // feet stand on the floor when upright (a standing person with both feet in the air and no jump/hang)
  // 5. step-text rules
  const frames = (pred) => idx.filter(i => pred(F[i]));
  const kneeA = (B, j) => ang(B.legs[j].hip, B.legs[j].knee, B.legs[j].ankle);
  const minKnee = Math.min(...F.map(B => Math.min(kneeA(B, 0), kneeA(B, 1))));
  const torsoTilt = B => tilt(B.neck, B.hip);
  const rule = (re, ok, msg, sev) => { const m = re.exec(txt); if (m && !ok()) add(sev || 'high', 'steps', msg + ' ["' + m[0] + '"]'); };
  if (!top) rule(/lie on your back|lie on a mat on your back|lie on your back on/, () => F.some(B => (torsoTilt(B) < 30 && B.hip[1] > 75) || (B.head[1] > 78 && torsoTilt(B) < 45)), 'steps say lie on your back, but the body is never lying down');
  if (!top) rule(/lie on your (tummy|stomach|front)|face down/, () => F.some(B => torsoTilt(B) < 30 && B.hip[1] > 75), 'steps say lie on your tummy, but the body is never lying down');
  rule(/lie on your side/, () => F.some(B => B.hip[1] > 70), 'steps say lie on your side, but the hips are never near the floor');
  rule(/^stand|\. stand tall|^stand tall/, () => torsoTilt(F[0]) > 60 && F[0].head[1] < 40, 'steps start standing, but the first frame is not standing up', 'med');
  rule(/\bsquat\b|sit back|sit down like|chair is behind/, () => minKnee < 125 || (!side && Math.max(...F.map(B => B.hip[1])) > 61), `steps say squat / sit back, but the knees never bend much (tightest ${minKnee.toFixed(0)} degrees)`);
  const bent = (B, j) => side ? kneeA(B, j) < 150 : (B.legs[j].ankle[1] - B.legs[j].hip[1]) < 0.86 * 36; // front view: a leg (36 long) that bends forward looks shorter
  rule(/knees? bent|bend your knees(?! if| as much| a little to)|bend both knees|bend the front knee|bend one knee|knees bend/, () => F.some(B => bent(B, 0) || bent(B, 1)), `steps say knees bent, but the knees stay almost straight (tightest ${minKnee.toFixed(0)} degrees)`);
  const onSupport = q => Math.abs(q[1] - FLOOR) < 6 || supportY.some(y => Math.abs(q[1] - y) < 6);
  if (!top) rule(/(?<!start on your )hands and knees|hand and knee on/, () => F.some(B => B.legs.some(l => onSupport(l.knee)) && B.arms.some(a => onSupport(a.hand))), 'steps say hands and knees, but knees and hands are not on the floor/bench together');
  rule(/\bplank\b|straight line|body is straight|body straight/, () => F.some(B => B.legs.some(l => ang(B.neck, B.hip, l.knee) > 150 && (ang(B.hip, l.knee, l.ankle) > 150 || l.knee[1] > 84))), 'steps say straight body/plank, but shoulders-hips-legs never form a straight line');
  rule(/hands on your hips|hands on hips/, () => F.some(B => B.arms.every(a => dist(a.hand, B.hip) < 13 || Math.abs(a.hand[1] - B.hip[1]) < 6 && dist(a.hand, B.hip) < 16)), 'steps say hands on your hips, but the hands are never at the hips', 'med');
  rule(/hands? (lightly )?(behind|by) your head|hands behind your head/, () => F.some(B => B.arms.every(a => dist(a.hand, B.head) < 12)), 'steps say hands behind your head, but the hands are not at the head', 'med');
  rule(/\barms? up\b(?! to shoulder)|reach (your arms |one arm )?up|over your head|overhead|to the sky|punch up|hands together up/, () => F.some(B => B.arms.some(a => a.hand[1] < B.head[1] - 2)), 'steps say arms up / overhead, but no hand ever goes above the head', 'med');
  rule(/lift (one|your) knee|knee up|knees? (up )?(high|toward your chest|to your chest)|high knees|knee drives up|pull both knees/, () => F.some(B => B.legs.some(l => l.knee[1] <= Math.max(B.hip[1], l.hip[1]) + 9 || torsoTilt(B) < 45)), 'steps say lift the knee up, but no knee comes up near hip height', 'med');
  rule(/hold your foot|hold (your|the) (ankle|knee|shin)|hug it|hug both knees|hug the knee/, () => F.some(B => B.arms.some(a => B.legs.some(l => Math.min(dist(a.hand, l.toe), dist(a.hand, l.ankle), dist(a.hand, l.knee)) < 9))), 'steps say hold your foot/knee, but no hand reaches it', 'med');
  rule(/\bjump\b|\bhop\b|jump up/, () => F.some((B, i) => low[i] < FLOOR - 3), 'steps say jump, but the figure never leaves the floor', 'low');
  rule(/hands? on the floor|touch the ground|put your hands on the floor|hands on the grass/, () => F.some(B => B.arms.some(a => a.hand[1] > 80)), 'steps say hands on the floor, but no hand reaches the floor/support', 'med');
  rule(/arms? (straight )?out to the sides?|arms out|arms wide|like wings|(lift|raise) (both arms|them|your arms) out/, () => F.some(B => B.arms.some(a => Math.abs(a.hand[1] - a.sh[1]) < 8 && Math.abs(a.hand[0] - a.sh[0]) > 14)), 'steps say arms out to the side, but the arms never stretch out', 'med');
  if (hanging) { // hands up at the bar = hanging, so the feet must be off the floor
    const barY = Math.min(...P.filter(p => !p.any).map(p => p.y)), hang = idx.filter(i => F[i].arms.every(a => Math.abs(a.hand[1] - barY) < 5) && low[i] > FLOOR - 2.5);
    if (isFinite(barY) && hang.length) add('high', 'steps', 'hands hold the bar but the feet stand on the floor (steps say hang)', hang);
    // hands that grip the bar stay where they are (Yvonne 2026-12-16: hands must not slide along the bar)
    const grip = idx.filter(i => F[i].arms.every(a => Math.abs(a.hand[1] - barY) < 5));
    if (isFinite(barY) && grip.length > 1) [0, 1].forEach(j => { const xs = grip.map(i => F[i].arms[j].hand[0]), ys = grip.map(i => F[i].arms[j].hand[1]); const mv = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); if (mv > 1.5) add('high', 'grip', `hand ${j + 1} slides along the bar (moves ${mv.toFixed(1)}) while it should hold still`, grip); });
  }
  rule(/onto your toes|on your toes|rise up onto|calf raise/, () => F.some(B => B.legs.some(l => l.ankle[1] < FLOOR - 2.5 && l.toe[1] > FLOOR - 1.5)), 'steps say rise onto your toes, but no heel lifts with the toes on the floor', 'high');
  rule(/feet flat|heels? down|whole foot/, () => side ? F.some(B => B.legs.some(l => Math.abs(l.ankle[1] - FLOOR) < 2.5 && Math.abs(l.toe[1] - l.ankle[1]) < 2.5)) : true, 'steps say feet flat, but no foot is flat on the floor', 'low');
  // hands that should hold something (wall, bench, bar, handle) must touch a prop
  const segD = (q, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / L)); return Math.hypot(q[0] - a[0] - t * vx, q[1] - a[1] - t * vy); };
  const propD = q => Math.min(99, ...P.map(p => p.line ? segD(q, [p.x, p.y], [p.x + p.w, p.y + p.h]) : p.cx !== undefined ? Math.max(0, Math.hypot(q[0] - p.cx, q[1] - p.cy) - p.r) : p.any ? 99 : Math.max(0, p.x - q[0], q[0] - p.x - p.w, p.y - q[1], q[1] - p.y - p.h)));
  const hold = (i, q) => propD(q) < 5 || F[i].extra.some(l => l.some((pt, j) => j && segD(q, l[j - 1], pt) < 5) || l.some(pt => dist(pt, q) < 5));
  if (P.length || F[0].extra.length) rule(/hold (it|the bar|the handle|a wall|a tree|the bench)|hands? on (a|the) (wall|bench|bar|edge|chair)|hand and knee on a bench|hands on the edge|lie under it and hold/, () => idx.filter(i => F[i].arms.some(a => hold(i, a.hand))).length >= n / 2, 'steps say the hands hold something, but the hands are not on it', 'high');
  // a body folded flat onto its own legs looks broken (except hugs, tucks and child's pose)
  if (side && !has(/hug|tuck|child|curl|knees? (in )?(to|toward) your chest|ankle on/)) { const tight = idx.filter(i => F[i].legs.every(l => ang(F[i].neck, F[i].hip, l.knee) < 32)); if (tight.length) add('med', 'fold', 'body is folded flat onto the legs (looks squashed)', tight); }
  // 5b. front view: how a person sees it (Yvonne 2026-12-15: grapevine, seal jacks, step touch looked wrong)
  if (!side && !top && !hanging) {
    // a bent knee goes FORWARD. Seen from the front it looks shorter, it does not bow out sideways ("cowboy legs").
    const kneesOut = has(/sumo|butterfly|spider|warrior|side lunge|lunge to the side|hip circle|side crunch|side kick|kick out to the side|knees out|frog|lift one (long )?leg out|leg out to the side|leg to the side/);
    if (!kneesOut) [0, 1].forEach(j => {
      const bow = F.map(B => { const l = B.legs[j], h = l.hj || l.hip, cxh = B.hip[0], t = (l.knee[1] - h[1]) / ((l.ankle[1] - h[1]) || 1), lx = h[0] + (l.ankle[0] - h[0]) * t; return (l.knee[0] - lx) * Math.sign((l.ankle[0] - cxh) || (l.knee[0] - cxh) || 1); });
      // a front-view squat is a "box" (shins straight up over the feet, thighs slanting out): that's right. Wrong is
      // a knee further out than its foot (diamond legs) or knees bowing out while standing on nearly straight legs.
      const out = (B, q) => Math.abs(q[0] - B.hip[0]);
      const diamond = i => { const l = F[i].legs[j]; return out(F[i], l.knee) > out(F[i], l.ankle) + 4 && l.ankle[1] > 85 && (l.ankle[1] - (l.hj || l.hip)[1]) < 33; };
      const cowboy = i => { const l = F[i].legs[j]; return bow[i] > 6 && (l.ankle[1] - (l.hj || l.hip)[1]) > 31; };
      const bad = idx.filter(i => diamond(i) || cowboy(i));
      if (bad.length) add(Math.max(...bad.map(i => bow[i])) > 8 ? 'high' : 'med', 'bow', `knee ${j + 1} bows out past the foot or sideways on straight legs (${Math.max(...bad.map(i => bow[i])).toFixed(1)} off the hip-foot line)`, bad);
    });
    // an arm pointing straight at you shrinks to a stub; then the move can't be read from the front
    [0, 1].forEach(j => {
      if (hidden(j + 3)) return;
      const bad = idx.filter(i => { const a = F[i].arms[j]; return dist(a.sh, a.elbow) < 6 && dist(a.elbow, a.hand) < 6; });
      if (bad.length > n * 0.15) add('med', 'stub', `arm ${j + 1} points at the viewer and shrinks to a stub`, bad);
    });
  }
  // 6. does it move?
  const mv = Math.max(...allPts(F[0]).map((q, qi) => Math.max(...F.map(B => { const r = allPts(B)[qi]; return r ? dist(q, r) : 0; }))));
  if (mv < 1.5 && f.nPoses > 1 && !has(/hold|breathe|balance/)) add('low', 'still', 'figure barely moves', []);
  return issues;
}

const report = { when: new Date().toISOString(), source: d.source, figs: {}, moves: [] };
const textFor = {};
d.moves.forEach(m => { const k = m.fig; textFor[k] = (textFor[k] || '') + ' ' + m.name + '. ' + (m.steps || []).join(' ') + ' ' + (m.tip || ''); });
Object.keys(d.figs).forEach(k => {
  const f = d.figs[k]; if (f.missing) { report.figs[k] = [{ sev: 'high', rule: 'missing', msg: 'no figure', frames: [] }]; return; }
  // steps belong to the move; a figure shared by several moves gets checked once per move so rules use the right text
  report.figs[k] = null;
});
const W = { high: 3, med: 2, low: 1 };
// accepted.json: flags a person looked at and said are fine (key "fig" or "fig@2", value { rule: why })
const ACC = fs.existsSync(path.join(__dirname, 'accepted.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'accepted.json'), 'utf8')) : {};
d.moves.forEach(m => {
  const keys = [m.fig].concat(d.figs[m.fig + '@2'] ? [m.fig + '@2'] : []);
  keys.forEach(k => {
    const f = d.figs[k];
    if (k.endsWith('@2')) f.view = (d.alt || {})[m.fig] ? d.alt[m.fig][1] : '';
    const iss = f.missing ? [{ sev: 'high', rule: 'missing', msg: 'no figure', frames: [] }] : checkFig(k, f, m.name + '. ' + (m.steps || []).join(' '));
    iss.forEach(x => { const a = ACC[k] && ACC[k][x.rule]; if (a) { x.accepted = a; } });
    const score = iss.reduce((s, x) => s + (x.accepted ? 0 : W[x.sev]), 0);
    report.moves.push({ name: m.name, fig: k, steps: m.steps, plans: m.plans, issues: iss, score });
  });
});
report.moves.sort((a, b) => b.score - a.score);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const flagged = report.moves.filter(m => m.issues.some(i => i.sev !== 'low' && !i.accepted));
report.flagged = flagged.length;
fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
let md = `# Figure check\n\n${report.moves.length} move figures checked, ${flagged.length} flagged.\n\n`;
flagged.forEach(m => { md += `## ${m.name} (${m.fig}) score ${m.score}\n` + m.issues.map(i => `- **${i.sev}** ${i.rule}: ${i.msg}${i.frames.length ? ' (frames ' + i.frames.slice(0, 8).join(',') + (i.frames.length > 8 ? '…' : '') + ')' : ''}`).join('\n') + '\n\n'; });
fs.writeFileSync(OUT.replace(/\.json$/, '.md'), md);
console.log(`${report.moves.length} move figures checked, ${flagged.length} flagged (high: ${flagged.filter(m => m.issues.some(i => i.sev === 'high' && !i.accepted)).length}), ${report.moves.filter(m => m.issues.some(i => i.accepted)).length} with accepted exceptions`);
if (process.argv.includes('--list')) flagged.forEach(m => console.log(String(m.score).padStart(3), m.name, '(' + m.fig + '):', m.issues.filter(i => i.sev !== 'low' && !i.accepted).map(i => i.rule + ': ' + i.msg).join(' | ')));
