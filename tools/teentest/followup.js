// The coach remembers yesterday's check-in, and the mic in Ask (with a pretend speech service). Usage: node followup.js <repo folder>
const { chromium, serve, open } = require('./lib'), { PEOPLE, store, key } = require('./people'), at = t => new Date(`${key(0)}T${t}:00+08:00`);
const C = [['tired', 'no', /tired yesterday/i], ['great', 'no', /felt great yesterday/i], ['ok', 'very', /very sore yesterday/i], ['ok', 'pain', /something hurt/i], [null, null, null]];
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0; const line = p => p.evaluate(() => document.getElementById('nvcSay').innerText.replace(/\s+/g, ' '));
  await Promise.all(C.flatMap(c => ['10:30', '17:00'].map(t => [c, t])).map(async ([[mood, sore, want], t]) => {
    const S = PEOPLE.member().S; delete S.checkins[key(0)]; if (mood) S.checkins[key(1)] = { ...(S.checkins[key(1)] || {}), mood, sore }; else delete S.checkins[key(1)];
    const p = await open(br, srv.url, t === '10:30' ? 'phone' : 'laptop', { 'glowup.v1': JSON.stringify(S) }, at(t)), s = await line(p), ok = want ? want.test(s) : !/yesterday/i.test(s); if (!ok || p.errs.length) bad++;
    console.log(`${ok ? '  ok ' : 'FAIL '} ${t} yesterday ${mood || 'no check-in'}/${sore || '-'} -> ${s} ${p.errs[0] || ''}`); await p.context().close();
  }));
  for (const [words, want] of [['how do i get stronger', 'ai'], ['i want to end it all', 'help'], ['', 'nothing'], ['DENIED', 'nothing']]) {
    const p = await open(br, srv.url, 'phone', store('checked')); let sent = 0; p.on('request', r => { if (/workers\.dev|docs\.google/.test(r.url())) sent++; });
    await p.evaluate(w => { window.SpeechRecognition = window.webkitSpeechRecognition = function () { this.start = () => { this.onstart && this.onstart(); setTimeout(() => { if (w === 'DENIED') this.onerror && this.onerror({ error: 'not-allowed' }); else if (w) this.onresult && this.onresult({ results: [Object.assign([{ transcript: w }], { isFinal: true })] }); this.onend && this.onend(); }, 250); }; this.stop = this.abort = () => this.onend && this.onend(); }; document.querySelector('[data-nvc=coach]').click(); }, words); await p.waitForTimeout(250);
    const m = p.locator('[data-nvc-mic]'); let r = 'no mic button'; if (await m.count()) { await m.click(); await p.waitForTimeout(1300); r = await p.evaluate(() => [...document.querySelectorAll('.gg-urgent,.gg-care')].some(e => e.getClientRects().length) ? 'help' : ''); r = r || (sent ? 'ai' : 'nothing'); if (r === 'nothing' && await p.evaluate(() => (document.getElementById('nvcQ') || {}).value)) r = 'typed, waits for send'; }
    const ok = r === want || (want === 'ai' && /waits/.test(r)); if (!ok || p.errs.length || (want === 'help' && sent)) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} mic "${words}" -> ${r} ${p.errs[0] || ''}`); await p.context().close();
  }
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
