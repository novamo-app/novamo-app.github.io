// Is there sound on an iPhone the very first time? Chromium pretends to have the iPhone's rules: the phone voice and web sound stay silent
// until the page used them inside a real tap (touchend or click, not pointerdown), and the silent switch mutes the page unless it asks for "playback".
// Usage: node sound.js <repo folder>
const { chromium, serve, open } = require('./lib'), { store } = require('./people');
const iphone = old => {
  let tap = false; const on = () => { tap = true; setTimeout(() => { tap = false; }, 0); };
  for (const e of ['touchend', 'click', 'keydown']) window.addEventListener(e, on, true);
  window.said = []; window.clips = []; let free = false;
  const sp = { speaking: false, pending: false, getVoices: () => [{ lang: 'en-US', name: 'Samantha', localService: true }, { lang: 'zh-CN', name: 'Tingting', localService: true }], addEventListener() {}, cancel() {},
    speak(u) { if (tap) free = true; if (!free) return; if (u.text.trim()) window.said.push(u.text); setTimeout(() => { u.onstart && u.onstart(); u.onend && u.onend(); }, 30); } };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: sp }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  const A = window.AudioContext; class C extends A { constructor() { super(); this.ok = tap; } get state() { return this.ok ? 'running' : 'suspended'; } resume() { if (tap) this.ok = true; return super.resume(); } }
  window.AudioContext = window.webkitAudioContext = C;
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { if (this.context.ok) window.clips.push(Math.round(this.buffer.duration * 10) / 10); return st.apply(this, arguments); };
  window.loops = 0; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (/^data:audio/.test(this.src)) window.loops++; return pl.apply(this, arguments); };
  Object.defineProperty(navigator, 'audioSession', { configurable: true, value: old ? undefined : { type: 'auto' } }); if (old) Object.defineProperty(navigator, 'userAgent', { value: 'iPhone' });
  window.Pose = function () { this.setOptions = this.onResults = () => {}; this.send = () => Promise.resolve(); };
};
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  const make = out => (ok, m) => { if (!ok) bad++; out.push((ok ? '  ok   ' : '  FAIL ') + m); };
  await Promise.all([['iPhone, English', '', false, 'phone'], ['iPhone, Chinese', 'zh', false, 'phone'], ['older iPhone, English', '', true, 'small']].map(async ([name, lang, old, size]) => {
    const out = [name], check = make(out), s = Object.assign({}, store('member')); if (lang) s['novamo.lang'] = lang;
    const p = await open(br, srv.url, size, s); await p.evaluate(() => { location.hash = 'fctest'; }); await p.reload(); await p.waitForTimeout(700); await p.evaluate(iphone, old); const type = () => p.evaluate(() => navigator.audioSession && navigator.audioSession.type);
    await p.evaluate(() => { window.__ftTest.on('pu'); document.getElementById('ftPanel').hidden = false; window.said = []; }); await p.locator('[data-ft=on]').tap(); await p.waitForTimeout(300);
    const hi = await p.evaluate(() => [window.said.length, window.clips.length]); check(hi[0] + hi[1] > 0, 'fitness test: the coach says hi right at the tap');
    await p.waitForTimeout(3000); const said = await p.evaluate(() => window.said); check(said.some(t => lang ? /[\u4e00-\u9fff]/.test(t) : /push-up position/.test(t)), 'fitness test: the coach speaks after the camera is on: ' + JSON.stringify(said).slice(0, 120));
    check(old ? await p.evaluate(() => window.loops > 0) : await type() === 'playback', 'the silent switch does not mute it');
    await p.screenshot({ path: '/tmp/tt/sound.png' }); await p.locator('#ftSkip').tap(); await p.locator('#ftSkip').tap(); await p.locator('#ftSkip').tap(); await p.waitForTimeout(15500);
    if (!old) check(await type() === 'auto', 'back to the normal setting after the test'); check(!p.errs.length, 'no page errors ' + (p.errs[0] || '')); await p.context().close(); console.log(out.join('\n'));
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
