// Opens every known page and checks: fits the screen, has a way back, going back works, no page errors.
// Usage: node pages.js <repo folder> [phone|small|laptop]
const { chromium, serve, open } = require('./lib'), { store } = require('./people'), KNOWN = require('./paths.json'), fs = require('fs');
const [root, size = 'phone'] = process.argv.slice(2), shots = '/tmp/tt/pages-' + size; fs.mkdirSync(shots, { recursive: true });
(async () => {
  const srv = await serve(root), br = await chromium.launch(), seen = new Map(), bad = [];
  for (const [id, v] of Object.entries(KNOWN)) { const k = JSON.stringify(v[0]); seen.has(k) ? seen.get(k).ids.push(id) : seen.set(k, { path: v[0], ids: [id] }); }
  const jobs = [...seen.values()].filter(j => j.path.length), total = jobs.length;
  await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift());) {
    const p = await open(br, srv.url, size, store('member')), at = j.ids.slice(0, 3).join(', '), note = m => bad.push(at + ': ' + m);
    try {
      let ok = true;
      for (const t of j.path) {
        ok = await p.evaluate(t => {
          const vis = e => e.getClientRects().length && e.getBoundingClientRect().width > 1; let e;
          if (t.startsWith('css:')) { const all = [...document.querySelectorAll(t.slice(4))]; e = all.find(vis) || all.find(x => { const d = x.closest('details:not([open])'); if (d) d.open = true; return d && vis(x); }); }
          else { const want = t.replace(/@\d+$/, ''), id = want.startsWith('nvo:') && want.slice(4); e = [...document.querySelectorAll(id ? `[data-nvo="${id}"]` : 'button,summary,[role=button]')].find(x => { if (id) { const d = x.closest('details:not([open])'); if (d) d.open = true; } return vis(x) && (id || (x.innerText || x.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').replace(/\d+/g, '#').slice(0, 46) === want.replace(/\d+/g, '#')); }); }
          if (!e) return false; e.click(); return true;
        }, t); if (!ok) { note('step missing: ' + t); break; } await p.waitForTimeout(450);
      }
      if (ok) {
        await p.waitForTimeout(400); await p.screenshot({ path: `${shots}/${j.ids[0]}.png` });
        const r = await p.evaluate(() => {
          const W = document.documentElement.clientWidth, vis = e => e.getClientRects().length && e.getBoundingClientRect().width > 1, over = document.documentElement.scrollWidth - W;
          const clip = [...document.querySelectorAll('main button, main input, [role=dialog] button')].filter(e => { if (!vis(e)) return false; const b = e.getBoundingClientRect(); if (b.right <= W + 2 && b.left >= -2) return false; for (let x = e.parentElement; x; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowX)) return false; return true; }).map(e => e.innerText.trim().slice(0, 25));
          const back = [...document.querySelectorAll('button')].filter(e => vis(e) && (/^(ring|coach|back|←|✕|×|close.*|done|quit|cancel|not now)$/i.test(e.innerText.trim()) || /close|back/i.test(e.getAttribute('aria-label') || '') || e.hasAttribute('data-nvc-back')));
          const spill = [...document.querySelectorAll('main *, [role=dialog] *')].filter(e => { if (!vis(e) || !(e instanceof HTMLElement) || ![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) return false; const c = getComputedStyle(e); return c.display !== 'inline' && c.overflowY === 'visible' && e.scrollHeight - e.clientHeight > 12 && e.clientHeight > 0 && !/^You \d/.test(e.innerText.trim()); }).map(e => e.innerText.trim().replace(/\s+/g, ' ').slice(0, 40));
          const heads = [...document.querySelectorAll('.nvh,.nvo-hd')].filter(vis).length, hidden = [...document.querySelectorAll('#nvcRing')].some(vis); return { over, clip, spill, back: back.length, heads, ring: hidden, old: document.body.classList.contains('nvo-focus') ? '' : ['vMe', 'vToday', 'vGuide', 'vWelcome'].filter(i => { const v = document.getElementById(i); return v && vis(v) && [...v.querySelectorAll('.card')].filter(vis).length > 4; }).join() };
        });
        if (r.over > 1) note(`page is ${r.over}px wider than the screen`); if (r.clip.length) note('cut off at the side: ' + r.clip.slice(0, 4).join(', '));
        if (r.spill.length) note('text runs out of its box, over other text: ' + r.spill.slice(0, 3).join(' / ')); if (!r.back && !r.ring) note('NO WAY BACK to the coach'); if (r.old) note('the whole old page is showing: ' + r.old); if (r.heads > 1) note(r.heads + ' coach headers');
      }
    } catch (e) { note('test stopped: ' + String(e).split('\n')[0]); }
    if (p.errs.length) note('page error: ' + p.errs[0]); await p.context().close();
  } }));
  await br.close(); srv.close(); console.log(`${size}: ${total} pages opened\n` + (bad.length ? bad.map(x => '  ' + x).join('\n') : '  all good'));
})();
