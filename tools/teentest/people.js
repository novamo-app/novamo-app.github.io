// Made-up test people (no real person's data). Dates are always counted back from today.
const DAY = 864e5, key = n => new Date(Date.now() + 8 * 36e5 - n * DAY).toISOString().slice(0, 10); // China time, same as the test browser
const birth = age => { const d = new Date(Date.now() - (age * 365.25 + 120) * DAY); return d.toISOString().slice(0, 10); };
const answers = (o) => Object.assign({ goal: 'strength', goals: ['strength', 'sleep'], level: 'some', place: 'mix', places: ['bedroom', 'park'], spots: ['home', 'park'], mins: 20, fav: 'dance', favs: ['dance', 'sports'], struggles: ['time'], struggle: 'time', age: '15', custom: '', customNote: '', customRead: '', time: 'after', why: 'proud', days: ['1', '2', '4', '6'], avoid: [], ageSetOn: key(60) }, o);
function base(o) {
  return Object.assign({ answers: answers(), days: {}, likes: {}, best: 0, ageOk: true, birth: birth(15), gender: 'girl', hacks: { saved: {}, tried: {} }, lib: { done: {}, last: '' }, freezes: 1, frozen: {}, seenBadges: {}, lazy: 0, checkins: {}, reward: { best: 0, months: 0, last: '' }, profile: { nick: 'TestTeen', handle: '@testteen1', joined: 'Nov 2026', avatar: { base: 'coach', color: 'lime' } }, onbDone: 1, tourDone: key(40), skipAcct: key(0), nvcIntro: key(0), updatedAt: Date.now() - 36e5 }, o);
}
const day = i => ({ cards: ['lib:' + ['legs', 'core', 'arms', 'cardio'][i % 4]], mins: 15 + (i % 4) * 5, feel: 'great', other: i % 6 === 0 ? [{ t: 'PE', m: 30 }] : [] });
const check = i => ({ water: 6 + i % 3, ml: (6 + i % 3) * 250, sleep: true, bed: '22:30', wake: '07:00', sleepH: 8.5, sugar: i % 2, food: i % 3 !== 0, mood: ['great', 'okay', 'tired'][i % 3], saved: true, score: 85 });
function history(from, to) { const d = {}, c = {}; for (let i = from; i >= to; i--) { d[key(i)] = day(i); c[key(i)] = check(i); } return { days: d, checkins: c }; }
const PEOPLE = {
  // moved every one of the last 42 days, nothing done today yet
  member: () => ({ S: base(Object.assign({ best: 42, reward: { best: 42, months: 1, last: key(1) }, bolts: { spent: 40, own: {} }, fit: [{ d: key(42), pu: 6, sq: 14, pl: 25 }, { d: key(10), pu: 11, sq: 20, pl: 45 }], nvg: { sleep: '8', skill: 'push' }, wind: { wake: '07:00', hrs: 9 }, hacks: { saved: {}, tried: {} } }, history(42, 1))),
    body: { h: 162, goal: { type: 'muscle', weeks: 12, start: key(28), parts: { legs: 'grow', core: 'grow' } }, log: Object.fromEntries([28, 21, 14, 7, 3, 1].map((n, i) => [key(n), { w: 53 + i * .1, waist: 68 }])) } }),
  // 30 good days, then 9 days off: streak is over, the best one must stay
  back: () => ({ S: base(Object.assign({ best: 30, freezes: 0, answers: answers({ mins: 15, age: '17' }), birth: birth(17), gender: 'boy' }, history(39, 10))), body: { log: {} } }),
  // missed only yesterday, with one Streak Saver left
  saver: () => ({ S: base(Object.assign({ best: 12, freezes: 1 }, history(13, 2))), body: { log: {} } }),
  // the member, already checked in this morning
  checked: () => { const m = PEOPLE.member(); m.S.checkins[key(0)] = Object.assign(check(0), { water: 0, ml: 0, food: null }); return m; },
  // first day, quiz done, nothing logged
  fresh: () => ({ S: base({ tourDone: key(0), birth: birth(13), answers: answers({ level: 'new', mins: 10, age: '13' }) }), body: { log: {} } })
};
const store = n => { const p = PEOPLE[n](); return { 'glowup.v1': JSON.stringify(p.S), 'novamo.body': JSON.stringify(p.body) }; };
module.exports = { PEOPLE, store, key };
