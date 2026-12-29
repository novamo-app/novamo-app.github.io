// Workout music: plays in a workout, goes quiet while the coach talks, stops on pause and at the end, remembers Off, and survives no internet.
// Usage: node music.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { store } = require('./people');
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  const check = (ok, m) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + m); };
  // Listens to everything the app sends to the speakers through a GainNode with a buffer source behind it (= the music; coach clips go straight to the speakers).
  const spy = () => { const o = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d) { const r = o.apply(this, arguments); if (this instanceof AudioBufferSourceNode && d instanceof GainNode && !window.__an) { const a = d.context.createAnalyser(); a.fftSize = 32768; o.call(d, a); window.__an = a; window.__mg = d; } return r; }; };
  const gain = p => p.evaluate(() => window.__mg ? window.__mg.gain.value : -1);
  const loud = p => p.evaluate(() => { if (!window.__an) return 0; const b = new Float32Array(32768); window.__an.getFloatTimeDomainData(b); return Math.sqrt(b.reduce((t, x) => t + x * x, 0) / b.length); });
  const start = async p => { const tap = async q => { await p.locator(q).filter({ visible: true }).first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(350); };
    await tap('[data-nvc=move]'); await tap('[data-nvc-do=move], [data-nvo=plan]'); if (await p.locator('#timer').isHidden()) await tap('#misBody button:text-is("Start"), [data-mis="start"]'); await tap('button:text-is("Not now")'); };
  const until = async (f, ms) => { for (let t = 0; t < ms; t += 100) { if (await f()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  await Promise.all(['phone', 'small', 'laptop'].map(async size => {
    const out = [size], check = (ok, m) => { if (!ok) bad++; out.push((ok ? '  ok   ' : '  FAIL ') + m); }; const p = await open(br, srv.url, size, store('member')); await p.evaluate(spy); await start(p);
    check(await until(async () => await gain(p) > 0.001, 9000), 'music starts with the workout');
    check(await until(async () => await gain(p) > 0.3, 25000), 'music is at normal volume when the coach is silent'); const a = await loud(p); await p.screenshot({ path: `/tmp/tt/music-${size}.png` });
    check(a > 0.01, 'there is real sound (' + a.toFixed(3) + ')');
    await p.locator('#tSkip').click(); await p.waitForTimeout(450); const g = await gain(p); check(g < 0.1, 'very quiet as the coach starts talking (' + g.toFixed(3) + ')');
    for (const id of ['tMusic', 'tSongX']) { const b = await p.locator('#' + id).boundingBox(); check(b && b.height >= 40 && b.width >= 40, id + ' is big enough to tap'); }
    check(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'nothing sticks out sideways');
    const name = await p.locator('#tSongN').textContent(); await p.locator('#tSongX').click(); check(await until(async () => await p.locator('#tSongN').textContent() !== name, 6000), 'Next song changes the song');
    await p.locator('#tPause').click(); check(await until(async () => await gain(p) < 0.002, 4000), 'silent on pause'); await p.locator('#tPause').click(); check(await until(async () => await gain(p) > 0.02, 6000), 'back after Resume');
    await p.locator('#tMusic').click(); check(await until(async () => await gain(p) < 0.002, 4000), 'Music off is silent'); check((await state(p)).music === 'off', 'Off is remembered'); await p.locator('#tMusic').click(); check(await until(async () => await gain(p) > 0.02, 6000), 'Music on plays again');
    await p.locator('#tQuit').click(); await p.waitForTimeout(400); if (await p.locator('#timer').isVisible()) await p.locator('button:text-matches("quit|stop|yes|leave", "i")').filter({ visible: true }).first().click();
    check(await until(async () => await gain(p) < 0.002, 6000), 'stops when the workout ends'); check(!p.errs.length, 'no page errors ' + p.errs.join(' ;; ')); console.log(out.join('\n')); await p.context().close();
  }));
  console.log('the right music'); const src = require('fs').readFileSync(require('path').join(process.argv[2], 'index.html'), 'utf8'), songs = eval('[' + src.split('var MU_SONGS = [')[1].split('\n').slice(1).join('\n').split('];')[0] + ']');
  for (const x of songs) if (!require('fs').existsSync(require('path').join(process.argv[2], 'music', x[0] + '.mp3'))) check(false, 'missing file ' + x[0]);
  const c = await open(br, srv.url, 'phone', store('member')); await c.evaluate(() => { location.hash = 'mintest'; }); await c.reload(); await c.waitForTimeout(700); const want = { cardio: 'fast', groove: 'dance', gyma: 'strong', gymb: 'strong', core: 'strong', arms: 'strong', sore: 'calm', afterstretch: 'calm' };
  for (const id in want) { const m = await c.evaluate(i => window.__minTest.mood(i), id); check(m === want[id], id + ' gets ' + want[id] + ' music (' + m + ')'); }
  console.log('  others: ' + JSON.stringify(await c.evaluate(() => Object.fromEntries(['bedroom', 'park', 'gym', 'posture', 'styles', 'fun', 'classic'].map(i => [i, window.__minTest.mood(i)])))));
  await start(c); const moodNow = async () => { const n = await c.locator('#tSongN').textContent(); return (songs.find(x => x[1] === n) || [])[2]; }; check(await until(async () => await moodNow(), 6000), 'first song: ' + await moodNow());
  for (let i = 0; i < 80 && !/^cool/i.test(await c.locator('#tPhase').textContent()); i++) await c.locator('#tSkip').evaluate(b => b.click());
  check(await until(async () => await moodNow() === 'calm', 8000), 'calm music for the cool-down'); await c.context().close();
  console.log('no internet for the songs'); const q = await open(br, srv.url, 'phone', store('member')); await q.route('**/music/*.mp3', r => r.abort()); await start(q); const n = await q.locator('#tNum').textContent(); await q.waitForTimeout(2500);
  check(await q.locator('#tNum').textContent() !== n, 'the workout runs without music'); check(await q.locator('#tSong').isHidden(), 'no empty song line'); check(!q.errs.length, 'no page errors');
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
