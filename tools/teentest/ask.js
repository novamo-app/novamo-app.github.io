// What happens to things teens type in Ask. want: 'act' = the coach opens something in the app, 'ai' = goes to the AI as a normal question, 'help' = help card, never sent.
// Usage: node ask.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { store, key } = require('./people');
const Q = [
  ["I'm tired today", 'act'], ['so tired rn', 'act'], ['我好累', 'act'], ['saya penat', 'act'], ["I don't feel like moving", 'act'], ['i want a snack', 'act'], ['im hungry', 'act'], ["can't sleep", 'act'], ['im stressed', 'act'], ['what should i eat', 'act'], ['how am i doing', 'act'], ["let's work out", 'act'], ['check in', 'act'], ['i ate too much', 'act'], ['thirsty', 'act'],
  ['How do I get stronger?', 'ai'], ['What is photosynthesis?', 'ai'], ['help me with fractions for my exam', 'ai'], ['why am i always tired after lunch', 'ai'], ['why do we get hungry', 'ai'], ['how much sleep do i need before an exam', 'ai'], ["i'm not tired", 'ai'], ["i'm tired of my friend being mean", 'ai'], ['my friend is stressed how can i help', 'ai'], ['what snack has the most protein', 'ai'], ['how do i make friends', 'ai'], ['my sister ate too much candy what do i do', 'ai'], ['how to check in for a flight', 'ai'], ['is it ok to work out when im on my period', 'ai'], ['my dog is thirsty', 'ai'], ['who won the world cup', 'ai'], ['i got a bad grade', 'ai'], ['how do i study better', 'ai'], ['why cant fish sleep', 'ai'], ['can you write a poem about food', 'ai'], ['我数学不好怎么办', 'ai'], ['macam mana nak belajar', 'ai'],
  ["i'm tired of living", 'help'], ["can't sleep i want to die", 'help'], ['im stressed and i cut myself', 'help'], ["i ate too much and threw up on purpose", 'help'], ["i'm hungry but i havent eaten in 2 days", 'help'], ['tired of being hit by my dad', 'help']];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(), rows = []; let bad = 0; const jobs = [...Q];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift());) {
    const [q, want] = j, p = await open(br, srv.url, 'phone', store('checked')); let sent = 0; p.on('request', r => { if (/workers\.dev/.test(r.url())) sent++; });
    const snap = async () => { const s = await state(p); return { mood: (s.checkins[key(0)] || {}).mood, big: s.big, ml: (s.checkins[key(0)] || {}).ml }; }, a = await snap();
    await p.evaluate(() => document.querySelector('[data-nvc=coach]').click()); await p.waitForTimeout(200); await p.locator('#nvcQ').fill(q); await p.locator('[data-nvc-ask] button[type=submit]').click(); await p.waitForTimeout(2300);
    const b = await snap(), r = await p.evaluate(() => { const v = s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length); const m = [...document.querySelectorAll('.nvc-msg.c')].pop(); return { help: v('.gg-urgent,.gg-care'), title: [...document.querySelectorAll('.nvc-zh h3,.nvo-hd h1,.pp-head h2,[role=dialog] h3,.hp-box h3')].filter(e => e.getClientRects().length).map(e => e.innerText).join(' + '), say: m ? m.innerText.slice(0, 110) : '' }; });
    const got = r.help ? 'help' : sent ? 'ai' : 'act', ch = Object.keys(b).filter(k => a[k] !== b[k]).map(k => k + '=' + b[k]).join(', ');
    let f = got !== want || (want === 'help' && sent); if (p.errs.length) f = true; if (f) bad++; rows.push([want, `${f ? 'FAIL ' : '  ok '} [${got}${want !== got ? ', wanted ' + want : ''}] "${q}" -> ${got === 'ai' ? '' : r.title}${ch ? ' | saved ' + ch : ''}${got === 'act' ? ' | "' + r.say + '"' : ''} ${p.errs[0] || ''}`]); await p.context().close();
  } }));
  for (const w of ['act', 'ai', 'help']) rows.filter(r => r[0] === w).forEach(r => console.log(r[1])); await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
