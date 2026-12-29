// The Novamo coach rulebook as a check. It reads the steps the workout timer will really run and says which rule is broken.
// It has its own lists on purpose (it does not trust the app's), so a mistake in the app can't hide itself. Rules in words: README.md.
const set = s => new Set(s.split('|'));
// You are down on the mat (on your back, tummy, hands or knees).
const FLOOR = set("Knee push-ups|Glute bridge|Plank hold|Superman|Cat and cow|Bear crawl|Dead bug|Mat stretch|Hip flexor stretch|Plank shoulder taps|Knee hug|Dumbbell floor press|Push-ups|Seated forward fold|Butterfly stretch|Donkey kicks|Reverse tabletop|Hollow hold|Lying leg raises|Bicycle crunch|Plank to down dog|Glute bridge march|Pike push-ups|Prone swimmers|Plank up-downs|Flutter kicks|Downward dog|Inchworm|Crab walk|Bird dog|Prone Y-T-W raises|Mountain climbers|Side plank (knees down)|Reverse crunch|Heel taps|Child's pose|Cobra stretch");
// Both feet leave the ground, or you run on the spot.
const JUMP = set("Jumping jacks|Skips|Short sprints|Squat jumps|Fast feet|Seal jacks|Lunge jumps|Tuck jumps|Pogo hops|Cross jacks|Ski hops|Frog jumps|Spider jump|Pretend jump rope|High knees|Butt kicks|Skater steps|Star jumps|Pop squats");
// Easy, moving, no jump: good to start with.
const GENTLE = set("March in place|Dance break|Fast walk|Tall walk|Treadmill walk|Bike warm up|Easy jog|Heel digs|Step touch|Grapevine|Step jacks|Hip sways|Toy soldiers|Arm circles|Leg swings|Shoulder rolls|Cat and cow|Standing hip circles|Windmills|Wall angels|Overhead reaches|Arm openers|Arm scissors|Shake it out|Breaststroke arms|Swim strokes|Standing knee hug|Power pose + breathe|Mirror check-in|Rowing machine");
const CALM = set("Power pose + breathe|Mirror check-in|Shake it out|Star stretch|Tree pose|Warrior 2");
// Held stretches and the muscle groups they reach.
const STRETCH = { "Standing quad stretch": "quads", "Hip flexor stretch": "quads", "Toe touch stretch": "backleg calves", "Hamstring stretch": "backleg calves", "Seated forward fold": "backleg", "Wall calf stretch": "calves", "Figure-4 glute stretch": "backleg", "Butterfly stretch": "backleg", "Knee hug": "backleg", "Standing knee hug": "backleg", "Mat stretch": "backleg", "Chest opener stretch": "chest shoulders", "Cross-body shoulder stretch": "shoulders back", "Self hug stretch": "shoulders back", "Wall lat stretch": "back", "Child's pose": "back", "Cobra stretch": "core", "Standing side bend": "core back", "Triangle pose": "core backleg", "Downward dog": "backleg calves shoulders", "Neck side stretch": "" };
const GROUP = { quads: 'quads', glutes: 'backleg', hams: 'backleg', hamstrings: 'backleg', calves: 'calves', pecs: 'chest', chest: 'chest', delts: 'shoulders', shoulders: 'shoulders', triceps: 'shoulders', lats: 'back', back: 'back', 'lower back': 'back', 'upper back': 'back', traps: 'back', biceps: 'back', forearms: 'back', 'upper abs': 'core', 'lower abs': 'core', abs: 'core', obliques: 'core', core: 'core', sides: 'core' };
// What gets each body part ready (g legs, a core, r arms + chest, b back, c heart).
const WAKES = { g: "Leg swings|Standing hip circles|March in place|Step touch|Toy soldiers|Fast walk|Tall walk|Treadmill walk|Bike warm up|Easy jog|Heel digs|Grapevine|Step jacks|Standing knee hug|Dance break|Rowing machine", a: "Cat and cow|Windmills|Hip sways|March in place|Toy soldiers|Dance break", r: "Arm circles|Shoulder rolls|Arm openers|Arm scissors|Overhead reaches|Step jacks|Breaststroke arms|Swim strokes|Wall angels", b: "Cat and cow|Arm openers|Arm circles|Shoulder rolls|Wall angels|Windmills|Breaststroke arms|Swim strokes|Rowing machine", c: "March in place|Step touch|Step jacks|Fast walk|Tall walk|Treadmill walk|Bike warm up|Easy jog|Dance break|Heel digs|Grapevine|Hip sways|Toy soldiers" };
for (const k in WAKES) WAKES[k] = set(WAKES[k]);
const HARD_NEW = set("Tuck jumps|Lunge jumps|Pike push-ups|Plank up-downs|Hollow hold|Lying leg raises|Hanging knee raises|Flexed-arm hang|Negative pull-up|Pull-up"); // too hard for a beginner
const LIFT = set("Light dumbbell rows|Goblet squat|Romanian deadlift|Dumbbell shoulder press|Dumbbell floor press|Lat pulldown|Seated cable row|Leg press"); // weights: not at 13-14
const AVOID = { nojump: n => JUMP.has(n), nofloor: n => FLOOR.has(n), knees: n => JUMP.has(n) || /lunge|squat|step-up|wall sit/i.test(n), wrists: n => /push-up|^plank|bear crawl|crab|burpee|mountain|down dog|downward|inchworm|tabletop|dips/i.test(n), ankles: n => JUMP.has(n), back: n => /superman|good morning|deadlift|crunch|leg raises|hollow|flutter|swimmers/i.test(n), shoulders: n => /push-up|pike|overhead|press|bear crawl|up-down|dips|punch/i.test(n) && n !== 'Leg press' };
const SPOT_NO = { travel: 'nojump', school: 'nofloor', court: 'nofloor', street: 'nofloor', stairs: 'both', pool: 'both' };

const isStretch = n => n in STRETCH;
const isWork = n => !isStretch(n) && !GENTLE.has(n) && !CALM.has(n) && !/balance/i.test(n);

// w = { steps: [{name, secs, rest, extra, kind, body, mus}], level, young, avoid: [], spot, own (move list belongs to another place), sets (rounds on purpose), fast (tabata), skill (a pull-up path), intervals }
function check(w) {
  const bad = [], say = (rule, why) => bad.push({ rule, why });
  const mv = w.steps.filter(s => !s.rest), names = mv.map(s => s.name), work = names.map((n, i) => isWork(n) ? i : -1).filter(i => i >= 0);
  if (!mv.length) { say('empty', 'no moves'); return bad; }
  const first = work[0], last = work[work.length - 1];
  if (work.length) {
    const warm = names.slice(0, first);
    if (!warm.some(n => GENTLE.has(n) && !JUMP.has(n) && n !== 'Mirror check-in' && n !== 'Power pose + breathe')) say('1 warm-up', 'starts with ' + names[0]);
    else {
      const c = {}; work.forEach(i => (mv[i].body || '').replace('s', '').split('').forEach(t => c[t] = (c[t] || 0) + 1));
      const top = Object.keys(c).sort((a, b) => c[b] - c[a])[0];
      if (top && !Object.keys(c).filter(t => c[t] === c[top]).some(t => warm.some(n => WAKES[t].has(n)))) say('1 warm-up', 'warm-up (' + warm.join(', ') + ') does not wake up part ' + top);
    }
    const early = names.slice(0, last).filter(n => isStretch(n) && n !== 'Standing knee hug'); if (early.length) say('2 stretch last', early.join(', ') + ' before the last hard move');
    const need = new Set(work.map(i => GROUP[(mv[i].mus || '').split(', ')[0]]).filter(Boolean)), got = new Set(names.slice(last + 1).flatMap(n => (STRETCH[n] || '').split(' ')));
    const miss = [...need].filter(g => !got.has(g)); if (miss.length) say('3 stretch what you trained', 'no stretch for ' + miss.join(', '));
    if (!isStretch(names[names.length - 1]) && !CALM.has(names[names.length - 1])) say('3 stretch what you trained', 'ends with ' + names[names.length - 1]);
  }
  let trips = 0; names.forEach((n, i) => { if (FLOOR.has(n) && !(i && FLOOR.has(names[i - 1]))) trips++; }); if (trips > 1) say('4 one trip to the floor', 'gets down ' + trips + ' times: ' + names.map(n => FLOOR.has(n) ? '_' : '|').join(''));
  if (!w.fast && !w.intervals) {
    const jumps = names.filter(n => JUMP.has(n)).length, other = work.filter(i => !JUMP.has(names[i])).length; let run = 0, max = 0; names.forEach(n => { run = JUMP.has(n) ? run + 1 : 0; max = Math.max(max, run); });
    const floorOnly = work.filter(i => FLOOR.has(names[i])).length, can = Math.max(2, Math.ceil(jumps / (other - floorOnly + 1))); if (max > can) say('5 jumps spread out', max + ' jumping moves in a row, could be ' + can);
  }
  if (!w.fast && !w.intervals) {
    const min = w.level === 'lots' ? 10 : w.level === 'some' ? 12 : 15;
    w.steps.forEach((s, i) => { const a = w.steps[i - 1], b = w.steps[i + 1]; if (!s.rest || !a || !b || a.rest || !isWork(a.name)) return; const m = isStretch(b.name) || GENTLE.has(b.name) || CALM.has(b.name) || GENTLE.has(a.name) ? 6 : min; if (s.secs < m) say('6 enough rest', s.secs + ' s after ' + a.name + ', needs ' + m); });
  }
  if (!w.sets && !w.intervals) { const d = names.filter((n, i) => names.indexOf(n) !== i && !CALM.has(n)); if (d.length) say('7 no repeats', [...new Set(d)].join(', ')); }
  if (w.level === 'new' && !w.skill) { const h = names.filter(n => HARD_NEW.has(n)); if (h.length) say('8 fits the level', 'too hard for a beginner: ' + [...new Set(h)].join(', ')); }
  if (w.young) { const h = names.filter(n => LIFT.has(n)); if (h.length) say('8 fits the level', 'weights at 13-14: ' + h.join(', ')); }
  (w.avoid || []).forEach(k => { const h = names.filter(n => AVOID[k](n)); if (h.length) say('9 respects your body', k + ': ' + [...new Set(h)].join(', ')); });
  // on the stairs "Fast feet" is toe taps on the bottom step, no jump
  const no = w.own ? '' : SPOT_NO[w.spot]; if (no) { const h = names.filter(n => (no !== 'nofloor' && JUMP.has(n) && !(w.spot === 'stairs' && n === 'Fast feet')) || (no !== 'nojump' && FLOOR.has(n))); if (h.length) say('10 fits the place', w.spot + ': ' + [...new Set(h)].join(', ')); }
  return bad;
}
module.exports = { check, FLOOR, JUMP, GENTLE, STRETCH, isWork };
