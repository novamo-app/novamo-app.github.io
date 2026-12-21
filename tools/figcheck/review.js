// Review page: every move whose figure changed, BEFORE and AFTER side by side (live animations), with what was wrong.
// Usage: node review.js before-figs.json after-figs.json before-report.json after-report.json out.html
const fs = require('fs');
const [BF, AF, BR, AR, OUT] = process.argv.slice(2);
const b = JSON.parse(fs.readFileSync(BF, 'utf8')), a = JSON.parse(fs.readFileSync(AF, 'utf8'));
const br = JSON.parse(fs.readFileSync(BR, 'utf8')), ar = JSON.parse(fs.readFileSync(AR, 'utf8'));
// What a person saw on the contact sheets (the checker's own words are added below each).
const WAS = {
  grapevine: "Arms barely moved and the knees bowed out like a squat. Now: a straight front view; the arms swing one forward (that hand comes up in front) and one back, switching each step; the back foot crosses behind; the body travels sideways, claps, and goes back.",
  steptouch: 'Arms made bent wing shapes and the legs barely stepped. Now: a wide step out, the other foot taps in, hands clap on the tap, then the other way.',
  sealjack: "The figure stood at an angle and the knees bowed out. Now: a straight front view; the hands clap together in front of the chest, then the arms open wide at shoulder height while the feet hop wide.",
  armsciss: 'When the arms crossed they pointed at you and turned into stubs. Now: straight arms swing in and cross over each other in front of the chest, and the top arm switches each time.',
  starjump: 'The crouch had the knees bowing out like a cowboy. Now: a real crouch, a jump into a wide star (arms up and out), and a soft bent landing.',
  shuffle: "The knees bowed out sideways. Now: a calm ready stance, legs in an A shape with soft knees, and the feet step apart and together as the body moves sideways and back.",
  breaststroke: 'From the front, arms shooting forward looked like stubs. Now seen from the side: hands at the chest shoot straight forward, sweep out, and scoop back to the chin.',
  heeldig: "New move from last night. From the front, the heel tapping forward looked like a knee kicking out sideways. Now seen from the side: one heel taps out in front with the leg long, arms swing open, then the other heel.",
  armopen: "New move from last night. Arms 'in front' pointed at you and looked like stubs. Now: a straight front view; the hands meet in front of the chest, then the arms open wide at shoulder height and come back.",
  reachup: "New move from last night. The arms never went up. Now: one arm reaches high above the head while the body lifts a little, then the other arm.",
  popsquat: "The narrow squat had diamond knees (out past the feet) and there was no jump. Now: front-view box squats (shins straight over the feet, hips low): narrow squat, jump, wide squat, jump back.",
  squatreach: "Now seen from the side, using the same squat shape as Bodyweight squats: hips go back and down like sitting on a chair, hands at the chest, then stand and reach both arms up.",
  sidestepsq: "Now: one foot steps out wide, then a box squat (shins straight over the feet, hips low), then back in.",
  shakeout: "It barely moved. Now: soft bouncing knees, loose arms shaking by the sides, then one foot shakes, then the other.",
  revlunge: "Only one leg ever stepped back. Now it alternates: one leg steps back, then the other. The steps say 'Alternate legs each rep'."
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const changed = Object.keys(a.figs).filter(k => b.figs[k] && JSON.stringify(b.figs[k].frames) !== JSON.stringify(a.figs[k].frames));
const movesOf = k => a.moves.filter(m => m.fig === k);
const issuesOf = (r, k) => { const m = r.moves.find(x => x.fig === k); return m ? m.issues.filter(i => i.sev !== 'low' && !i.accepted) : []; };
const cards = changed.map(k => {
  const ms = movesOf(k), m = ms[0];
  const before = issuesOf(br, k), after = issuesOf(ar, k);
  return `<section class="card" id="${k}">
  <h2>${esc(ms.map(x => x.name).join(' · '))}</h2>
  <p class="steps">${esc((m.steps || []).join(' / '))}</p>
  <div class="pair">
    <figure><figcaption>Before</figcaption>${b.figs[k].svg}</figure>
    <figure class="after"><figcaption>After</figcaption>${a.figs[k].svg}</figure>
  </div>
  <p class="was"><b>What changed:</b> ${esc(WAS[k] || '')}</p>
  ${before.length ? `<p class="auto">Checker said: ${esc(before.map(i => i.msg).join('; '))}</p>` : ''}
  <p class="now">${after.length ? 'Checker still says: ' + esc(after.map(i => i.msg).join('; ')) : '✓ Passes every check now'}</p>
  <label class="ok"><input type="checkbox" data-k="${k}"> Looks right to me</label>
</section>`;
}).join('\n');
const acc = ar.moves.filter(m => m.issues.some(i => i.accepted));
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Move figures: before and after</title>\n<meta name="claude:search" content="A review page for workout stick-figure animations. Each card shows a move's old figure and its redrawn figure side by side, animating, with what was wrong. Tick the ones that look right. Like a before and after gallery.">
<style>
:root{--text:#1d2433;--li:#fff;--muted:#5b6475;--line:#e3e7ef;--accent:#00a6d6}
*{box-sizing:border-box}body{margin:0;font:16px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--text);background:#f6f8fb}
header{padding:28px 20px 8px;max-width:1100px;margin:auto}h1{font-size:26px;margin:0 0 6px}header p{margin:4px 0;color:var(--muted)}
.stats{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}.stat{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 14px}.stat b{display:block;font-size:22px}
main{max-width:1100px;margin:auto;padding:8px 20px 40px;display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:16px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px}.card h2{font-size:18px;margin:0 0 4px}
.steps{color:var(--muted);font-size:13px;margin:0 0 10px}.pair{display:flex;gap:10px}figure{margin:0;flex:1;text-align:center;background:#fafbfd;border-radius:12px;padding:6px}
figure.after{background:#eefaf3}figcaption{font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.fig{width:100%;height:auto;max-width:150px;overflow:visible}
.fig .ground{stroke:rgba(0,110,153,.35);stroke-width:2}.fig .prop{fill:rgba(0,213,255,.18);stroke:rgba(0,110,153,.5);stroke-width:2}
.fig g polyline{fill:none;stroke:var(--text);stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
.fig g circle{fill:var(--li);stroke:var(--text);stroke-width:3}.fig g polyline.far{stroke:#A3B3C9}
.fig g circle.dot{fill:var(--text);stroke:none}.fig g circle.dot.far{fill:#A3B3C9}
.was{font-size:14px;margin:10px 0 4px}.auto{font-size:12px;color:var(--muted);margin:0 0 4px}.now{font-size:13px;color:#14804a;margin:0 0 8px}
.ok{display:flex;gap:8px;align-items:center;font-size:14px;padding:8px 10px;border-radius:10px;background:#f2f5f9;cursor:pointer}
.ok input{width:18px;height:18px}.card.done{border-color:#7ad1a0}
footer{max-width:1100px;margin:auto;padding:0 20px 40px;color:var(--muted);font-size:14px}footer li{margin:4px 0}
.how{background:#fff;border:1px solid #e3e8ef;border-radius:14px;padding:16px 20px;margin:0 0 20px}.how h2{font-size:18px;margin:0 0 6px}.how ol{padding-left:20px;margin:6px 0}.how li{margin:3px 0}
</style></head><body>
<header><h1>Move figures: before and after</h1>
<p>The checker plays every move's figure frame by frame and tests it: limbs keep their length, knees bend the right way, feet stay on the floor, and the pose matches the move's own steps.</p>
<div class="stats"><div class="stat"><b>${a.moves.length}</b>moves checked</div><div class="stat"><b>${changed.length}</b>figures fixed</div><div class="stat"><b>${ar.flagged}</b>still flagged</div></div>
<p>Each card shows the old figure and the new one. Tick the ones that look right; tell me about any that still look off.</p></header>
<section class="how"><h2>How the checker decides a move is wrong</h2>
<p>It opens the real app, plays every move's figure, and measures each frame. A figure is flagged when:</p>
<ol>
<li><b>Bones change length</b> (an arm or leg stretches like rubber).</li>
<li><b>The body comes apart</b> (head floating off the neck, a limb not attached).</li>
<li><b>A knee bends backward</b>, or flips direction during the move.</li>
<li><b>It breaks the floor</b> (a foot goes through it, or the body floats with no jump).</li>
<li><b>It doesn't match its own steps</b>. Words in the steps become checks: "lie on your back" means the body must lie flat, "squat" means the hips drop, "hands on hips" means the hands are at the hips, "arms up" means a hand goes above the head, "hang" means the feet leave the floor.</li>
<li><b>Front view: knees bow out sideways</b>. A real bent knee comes forward, so from the front it just looks shorter.</li>
<li><b>Front view: an arm points at you</b> and shrinks to a stub, so you can't tell what it's doing.</li>
<li><b>Hands slide on a bar</b> they should be gripping.</li>
</ol>
<p>New figures are built on a 3D skeleton, so bones keep their length and knees bend forward. They are only drawn from straight in front or straight from the side, never at an angle.</p>
<p><b>What it can't see:</b> whether a move looks natural, scary, or like the real exercise. Numbers can't judge that, so I look at every changed figure frame by frame too, and your eye is the final check. Anything the checker flags that a person said is fine is listed at the bottom with the reason.</p>
</section>
<main>${cards}</main>
<footer><h3>Flags I checked and left as they are</h3><ul>${acc.map(m => [...new Set(m.issues.filter(i => i.accepted).map(i => i.accepted))].map(t => `<li><b>${esc(m.name)}</b>: ${esc(t)}</li>`).join('')).join('')}</ul>
<p>Made ${new Date().toISOString().slice(0, 10)} by tools/figcheck. Reduced motion settings freeze the animations.</p></footer>
<script>
try{var S=JSON.parse(localStorage.getItem('figReview')||'{}')}catch(e){S={}}
document.querySelectorAll('[data-k]').forEach(function(c){var k=c.dataset.k;c.checked=!!S[k];c.closest('.card').classList.toggle('done',c.checked);c.addEventListener('change',function(){S[k]=c.checked;try{localStorage.setItem('figReview',JSON.stringify(S))}catch(e){}c.closest('.card').classList.toggle('done',c.checked)})});
</script></body></html>`;
fs.writeFileSync(OUT, html);
console.log('review page:', changed.length, 'changed figures ->', OUT, '(' + Math.round(html.length / 1024) + ' KB)');
