// The name a teen tells the coach, and the name they give the coach, stay on the device: a signed-in teen uses the app with a pretend cloud that writes down everything it is sent. Usage: node private.js <repo folder>
const { chromium, serve, open, state } = require('./lib'), { PEOPLE, key } = require('./people');
const ME = { name: 'Zebraqua', coach: 'Quokkabot' }, SECRET = /zebraqua|quokkabot/i;
function cloud(signedIn) { // a pretend Firebase that answers "empty" and records every write and query
  const rec = JSON.parse(sessionStorage.getItem('cloudlog') || '[]'), put = (op, path, d) => { rec.push(op + ' ' + path + ' ' + JSON.stringify(d === undefined ? null : d)); sessionStorage.setItem('cloudlog', JSON.stringify(rec)); }; window.cloudLog = rec;
  const none = { exists: false, data: () => undefined, forEach() {}, docs: [], empty: true, size: 0 };
  const ref = p => ({ id: p.split('/').pop(), path: p, get: async () => none, set: async d => put('set', p, d), update: async d => put('update', p, d), delete: async () => put('delete', p), onSnapshot: f => { setTimeout(() => f(none)); return () => {}; }, collection: c => col(p + '/' + c) });
  const col = p => ({ doc: id => ref(p + '/' + (id || 'auto')), add: async d => { put('add', p, d); return ref(p + '/auto'); }, where: (...a) => { put('where', p, a); return col(p); }, orderBy: () => col(p), limit: () => col(p), get: async () => none, onSnapshot: f => { setTimeout(() => f(none)); return () => {}; } });
  const db = { collection: col, doc: ref, settings() {}, runTransaction: async f => f({ get: async r => none, set: (r, d) => put('set', r.path, d), update: (r, d) => put('update', r.path, d), delete: r => put('delete', r.path) }), batch: () => ({ set: (r, d) => put('set', r.path, d), update: (r, d) => put('update', r.path, d), delete() {}, commit: async () => {} }) };
  const user = { uid: 'testuid1', email: 'teen@example.test', displayName: 'Test', providerData: [{ providerId: 'google.com' }], metadata: { creationTime: new Date().toString() }, getIdToken: async () => 'x', delete: async () => {} };
  const auth = Object.assign(() => ({ onAuthStateChanged: f => { setTimeout(() => f(user), 50); return () => {}; }, currentUser: user, signOut: async () => {}, getRedirectResult: async () => ({}), setPersistence: async () => {}, useDeviceLanguage() {} }), { GoogleAuthProvider: function () { this.setCustomParameters = () => {}; }, Auth: { Persistence: { LOCAL: 'local' } } });
  window.firebase = { apps: [1], initializeApp() {}, auth, firestore: Object.assign(() => db, { FieldValue: { serverTimestamp: () => 'now', increment: n => n, delete: () => null, arrayUnion: (...a) => a, arrayRemove: (...a) => a } }) };
}
(async () => {
  const srv = await serve(process.argv[2]), br = await chromium.launch(); let bad = 0;
  await Promise.all(['phone', 'laptop'].map(async size => {
    const out = ['== ' + size], fail = m => { bad++; out.push('  FAIL ' + m); }, net = [], S = PEOPLE.member().S; S.news = true; S.days[key(0)] = { ...(S.days[key(0)] || {}), pts: 60 }; // points today, or on a Monday there is no league yet
   
    const p = await open(br, srv.url, size, { 'glowup.v1': JSON.stringify(S), 'novamo.me': JSON.stringify(ME) }), seen = async s => (await p.evaluate(() => document.body.innerText)).match(s);
    p.context().on('request', r => { if (!r.url().startsWith(srv.url) && !/^(data|blob):/.test(r.url())) net.push(r.url() + ' ' + (r.postData() || '')); });
    try {
      await p.context().addInitScript(cloud); await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => { const b = document.querySelector('.nvc-skip'); if (b) b.click(); }); await p.waitForTimeout(900);
      if (!await seen(/Quokkabot/i)) fail('the coach does not use its own name');
      await p.evaluate(() => document.querySelector('[data-nvc=coach]').click()); await p.waitForTimeout(300);
      for (const q of ['What should I eat before PE?', 'how do i get stronger']) { await p.locator('#nvcQ').fill(q); await p.locator('[data-nvc-ask] button[type=submit]').click(); await p.waitForTimeout(1200); }
      const L0 = await p.evaluate(() => window.cloudLog.length); for (const v of ['me', 'profile', 'friends', 'progress', 'league', 'guide']) await p.evaluate(v => { try { const b = document.querySelector(`[data-go="${v}"],[data-nav="${v}"],[data-nvc-do="go:${v}"]`); if (b) b.click(); } catch (e) {} }, v), await p.waitForTimeout(250);
      await p.reload(); await p.waitForTimeout(1500); // leaving the page saves once more
      const log = await p.evaluate(() => window.cloudLog), kinds = [...new Set(log.map(x => x.split(' ').slice(0, 2).join(' ').replace(/leagues\/.*/, 'leagues/...')))]; out.push(`  ${log.length} cloud writes: ${kinds.join(', ')}`, `  ${net.length} outside requests: ${[...new Set(net.map(x => { try { return new URL(x.split(' ')[0]).host; } catch (e) { return x.slice(0, 40); } }))].join(', ')}`);
      if (!log.some(x => /^set users\//.test(x)) || !log.some(x => /^set stats\//.test(x)) || !log.some(x => /^set leagues\//.test(x)) || !log.some(x => /^set users_public\//.test(x))) fail('test is blind: not every kind of cloud save happened'); if (!log.some(x => /TestTeen/.test(x))) fail('test is blind: the nickname is not in the cloud either'); if (!net.some(x => /workers\.dev/.test(x) && /PE|stronger/.test(x))) fail('test is blind: nothing went to the AI');
      const leak = log.concat(net).filter(x => SECRET.test(x) || SECRET.test(decodeURIComponent(x.replace(/%(?![0-9a-f]{2})/gi, '%25').replace(/\+/g, ' ')))); if (leak.length) fail('the private name left the device: ' + leak[0].slice(0, 220));
      const keys = await p.evaluate(() => Object.keys(localStorage).filter(k => /zebraqua|quokkabot/i.test(localStorage.getItem(k)))); out.push('  kept in: ' + keys); if (keys.join() !== 'novamo.me') fail('the private name is stored in ' + keys);
    } catch (e) { fail(String(e).split('\n').slice(0, 3).join(' ')); }
    if (p.errs.length) fail(p.errs[0]); console.log(out.join('\n')); await p.context().close();
  }));
  await br.close(); srv.close(); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
})();
