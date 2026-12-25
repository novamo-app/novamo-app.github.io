// Is every feature in features.json reachable by tapping, starting from the coach? Usage: node reach.js <repo folder> [person] [size] [start: coach|tabs]
const { chromium, serve, open } = require('./lib'), { store } = require('./people'), F = require('./features.json').filter(f => !f[4].startsWith('(')), KNOWN = require('./paths.json'), fs = require('fs');
const [root, who = 'member', size = 'phone', out] = process.argv.slice(2), WORKERS = +(process.env.W || 4), LIMIT = +(process.env.LIMIT || 55) * 1000;
const inPage = () => {
  const vis = e => { if (!e || !e.isConnected || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && +c.opacity > 0; };
  const top = () => [...document.querySelectorAll('[role=dialog],.overlay,.move-modal,.care-ov,.adm-ov,.calm-ov')].filter(e => vis(e) && getComputedStyle(e).position === 'fixed').pop() || document.body;
  window.TT = {
    list() { const R = top(), n = {}; return [...R.querySelectorAll('button,summary,.fold-head,[role=button]')].filter(e => vis(e) && !e.disabled && !/delete|sign (in|out)|yes, reset|replay|pick my song|google|create account/i.test(e.innerText)).map(e => { const t = (e.getAttribute('data-nvo') ? 'nvo:' + e.getAttribute('data-nvo') : (e.innerText || e.getAttribute('aria-label') || e.id || '').trim().replace(/\s+/g, ' ').replace(/\d+/g, '#').slice(0, 46)); n[t] = (n[t] || 0) + 1; e.dataset.tt = t + '@' + n[t]; return e.dataset.tt; }); },
    tap(t) { if (t.startsWith('css:')) { const all = [...document.querySelectorAll(t.slice(4))], e = all.find(vis) || all.find(x => { const d = x.closest('details:not([open])'); if (d) d.open = true; return d && vis(x); }); if (!e) return false; e.click(); return true; } TT.list(); const e = [...document.querySelectorAll('[data-tt]')].find(x => x.dataset.tt === t && vis(x)); if (!e) return false; e.click(); return true; },
    see(F) { const txt = document.body.innerText.toLowerCase().replace(/’/g, "'"); return F.filter(f => f[4].split(/, (?=text:|#|\.|\[)/).some(a => a.startsWith('text:') ? txt.includes(a.slice(5).toLowerCase()) : [...document.querySelectorAll(a)].some(vis))).map(f => f[0]); },
    sig() { return top().innerText.replace(/\d+/g, '#').replace(/\s+/g, ' ').slice(0, 700); }
  };
};
(async () => {
  const srv = await serve(root), br = await chromium.launch(), t0 = Date.now(), found = {}, errs = {}, seen = new Set(), known = [...new Map(Object.values(KNOWN).flat().map(x => [JSON.stringify(x), x])).values()], queue = [], st = store(who);
  if (who === 'member') { const s = JSON.parse(st['glowup.v1']); s.myQuestions = [{ id: 't1', q: 'Is it ok to run every day?', d: '2026-12-20' }]; st['glowup.v1'] = JSON.stringify(s); }
  let crawl = false; let busy = 0, n = 0;
  const work = async () => {
    const p = await open(br, srv.url, size, st);
    while (Date.now() - t0 < LIMIT && F.some(f => !found[f[0]])) {
      const path = known.shift() || queue.shift(); if (!path && !busy && !crawl && F.some(f => !found[f[0]])) { crawl = true; queue.push([]); continue; } if (!path) { if (!busy) break; await p.waitForTimeout(100); continue; }
      busy++; n++;
      try {
        await p.evaluate(s => { onbeforeunload = null; localStorage.clear(); localStorage.setItem('teentest', '1'); for (const k in s) localStorage.setItem(k, s[k]); Storage.prototype.setItem = () => {}; }, st);
        await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(450); await p.evaluate(inPage);
        let ok = true; for (const t of path) { ok = await p.evaluate(x => TT.tap(x), t); if (!ok) break; await p.waitForTimeout(260); }
        if (!ok) continue;
        await p.waitForTimeout(200); await p.mouse.wheel(0, 4000);
        for (const id of await p.evaluate(f => TT.see(f), F)) if (!found[id] || found[id].length > path.length) found[id] = path;
        if (p.errs.length) { for (const e of p.errs) errs[e] = errs[e] || path; p.errs.length = 0; }
        const sig = await p.evaluate(() => TT.sig()); if (!crawl || seen.has(sig) || path.length >= 4) continue; seen.add(sig);
        const L = await p.evaluate(() => TT.list()), dup = {};
        for (const t of L) { const b = t.replace(/@\d+$/, ''), g = path.length > 1 ? (dup['*'] = (dup['*'] || 0) + 1) > 14 : false; dup[b] = (dup[b] || 0) + 1; if (dup[b] > 1 || g || path.includes(t)) continue; queue.push([...path, t]); } queue.sort((a, b) => a.length - b.length || /profile|Replay/.test(a[0]) - /profile|Replay/.test(b[0]));
      } catch (e) { errs['test: ' + String(e).split('\n')[0]] = path; } finally { busy--; }
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, work)); await br.close(); srv.close();
  const miss = F.filter(f => !found[f[0]]), show = x => x.map(t => t.replace(/@\d+$/, '')).join(' > ') || '(first screen)';
  if (out) fs.writeFileSync(out, JSON.stringify(found, null, 1));
  console.log(`${who}, ${size}: ${F.length - miss.length} of ${F.length} found, ${n} places visited, ${queue.length} left in ${Math.round((Date.now() - t0) / 1000)}s`);
  if (process.env.V) for (const f of F) if (found[f[0]]) console.log('  ok', f[0], ':', show(found[f[0]]));
  for (const f of miss) console.log('  NOT FOUND', f[0], '|', f[2], '| was:', f[3]);
  for (const e in errs) console.log('  ERROR', e, '| after:', show(errs[e]));
})();
