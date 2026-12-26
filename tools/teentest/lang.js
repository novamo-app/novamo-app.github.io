// The app in another language, next to the English one: every known page is opened in both by tapping the same buttons.
// Reports: words still in English, text or buttons cut off, and taps that open another page than in English. Usage: node lang.js <repo folder> <zh|zh-hant|es> [size] [part, e.g. 1/2] [person]
const { chromium, serve, open } = require('./lib'), { store } = require('./people'), KNOWN = require('./paths.json'), fs = require('fs');
const [root, lang = 'zh', size = 'phone', part = '1/1', who = 'member'] = process.argv.slice(2), [pi, pn] = part.split('/').map(Number), shots = `/tmp/tt/lang-${lang}-${size}`; fs.mkdirSync(shots, { recursive: true });
const inPage = () => {
  const vis = e => e.getClientRects().length && e.getBoundingClientRect().width > 1, name = e => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').replace(/\d+/g, '#').slice(0, 46);
  const pathOf = e => { const a = []; for (; e && e !== document.documentElement; e = e.parentElement) { if (e.id) { a.unshift('#' + CSS.escape(e.id)); break; } if (e.hasAttribute('data-me-btn')) { a.unshift('.' + e.className.trim().split(/\s+/)[0] + '[data-me-btn]'); break; } a.unshift(e.tagName.toLowerCase() + ':nth-child(' + ([...e.parentElement.children].indexOf(e) + 1) + ')'); } return a.join('>'); };
  const shown = e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), a = []; for (let n; (n = w.nextNode());) a.push(n.nodeValue); return a.join(' ').replace(/\s+/g, ' ').trim(); }; // innerText gives the English back in other languages
  window.LT = {
    find(t) {
      let e; if (t.startsWith('css:')) { const all = [...document.querySelectorAll(t.slice(4))]; e = all.find(vis) || all.find(x => { const d = x.closest('details:not([open])'); if (d) d.open = true; return d && vis(x); }); }
      else { const want = t.replace(/@\d+$/, ''), id = want.startsWith('nvo:') && want.slice(4), nth = +(t.match(/@(\d+)$/) || [0, 1])[1]; const L = [...document.querySelectorAll(id ? `[data-nvo="${id}"]` : 'button,summary,[role=button]')].filter(x => { if (id) { const d = x.closest('details:not([open])'); if (d) d.open = true; } return vis(x) && (id || name(x) === want.replace(/\d+/g, '#')); }); e = L[nth - 1] || L[0]; }
      return e ? pathOf(e) : null;
    },
    tap(p) { const e = document.querySelector(p); if (!e) return false; const d = e.closest('details:not([open])'); if (d) d.open = true; e.click(); return true; },
    look() {
      const W = document.documentElement.clientWidth, T = [], C = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) { const s = n.nodeValue.replace(/\s+/g, ' ').trim(), e = n.parentElement; if (s && e && vis(e) && !/^(SCRIPT|STYLE|OPTION)$/.test(e.tagName) && !e.closest('[data-nolang]')) T.push(s); }
      for (const e of document.querySelectorAll('input[placeholder],[aria-label],img[alt]')) if (vis(e)) for (const a of ['placeholder', 'aria-label', 'alt']) { const s = e.getAttribute(a); if (s && !e.closest('[data-nolang]')) T.push('(' + a + ') ' + s.trim()); }
      for (const e of document.querySelectorAll('body *')) { if (!vis(e) || !e.innerText || !e.innerText.trim() || /^(SELECT|TEXTAREA|SVG)$/i.test(e.tagName)) continue; const c = getComputedStyle(e), b = e.getBoundingClientRect(), own = [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()); if (!own && e.tagName !== 'BUTTON') continue;
        const sw = e.scrollWidth - e.clientWidth, sh = e.scrollHeight - e.clientHeight; let m = '';
        if (c.display !== 'inline' && sw > 2 && !/auto|scroll/.test(c.overflowX)) m = `text ${sw}px too wide`; else if (c.display !== 'inline' && sh > 5 && /hidden|clip/.test(c.overflowY)) m = `text ${sh}px too tall`; else if (b.right > W + 2 || b.left < -2) { let s = 0; for (let x = e.parentElement; x; x = x.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(x).overflowX)) s = 1; if (!s) m = 'off the side'; }
        if (m) C.push([pathOf(e), m, shown(e).slice(0, 60)]); }
      return { T, C, over: document.documentElement.scrollWidth - W, ids: [...document.querySelectorAll('[id]')].filter(vis).map(e => e.id), miss: window.__nvMiss ? [...window.__nvMiss] : [] };
    }
  };
};
const OK = /^(\(.*?\) )?(novamo|xp|google|youtube|testteen.*|@testteen.*|kcal|bmi|ok|wi-?fi|spotify|tiktok|instagram|[a-z]{1,2}|[\d\W]*)$/i;
(async () => {
  const srv = await serve(root), br = await chromium.launch(), seen = new Map(), left = new Map(), cut = new Map(), wrong = [], other = [];
  for (const [id, v] of Object.entries(KNOWN)) { const k = JSON.stringify(v[0]); if (!seen.has(k)) seen.set(k, { path: v[0], id }); }
  const jobs = [...seen.values()].filter((j, i) => i % pn === pi - 1), total = jobs.length;
  await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift());) {
    const st = store(who), [e, l] = await Promise.all([open(br, srv.url, size, Object.assign({}, st, { 'novamo.lang': 'en' })), open(br, srv.url, size, Object.assign({}, st, { 'novamo.lang': lang }))]);
    try {
      await Promise.all([e.evaluate(inPage), l.evaluate(inPage)]); let ok = true;
      for (const t of j.path) { const p = await e.evaluate(t => LT.find(t), t); if (!p) { other.push(j.id + ': step missing in English: ' + t); ok = false; break; } const [, b] = await Promise.all([e.evaluate(p => LT.tap(p), p), l.evaluate(p => LT.tap(p), p)]); if (!b) { wrong.push(`${j.id}: "${t}" is not on the page in ${lang}`); ok = false; break; } await l.waitForTimeout(480); }
      if (ok) {
        await l.waitForTimeout(450); const [E, L] = await Promise.all([e.evaluate(() => LT.look()), l.evaluate(() => LT.look())]); await l.screenshot({ path: `${shots}/${j.id}.png`, fullPage: true }); if (process.env.EN) await e.screenshot({ path: `${shots}/${j.id}-en.png`, fullPage: true });
        const en = new Set(E.T), a = new Set(E.ids), b = new Set(L.ids), diff = [...a].filter(x => !b.has(x)).concat([...b].filter(x => !a.has(x))); if (diff.length > Math.max(4, a.size * .15)) wrong.push(`${j.id}: other page than in English (${diff.slice(0, 6).join(', ')})`);
        for (const s of L.T) if (/[A-Za-z]{2}/.test(s) && !OK.test(s) && (en.has(s) || (/^zh/.test(lang) && /[A-Za-z]{3,} [A-Za-z]{2,}/.test(s)))) left.has(s) || left.set(s, j.id);
        const ec = new Set(E.C.map(x => x[0])); for (const c of L.C) if (!ec.has(c[0])) cut.has(c[2]) || cut.set(c[2], c[1] + ' (' + j.id + ') ' + c[0].slice(-60)); if (L.over > 1) cut.set('page ' + j.id, L.over + 'px wider than the screen');
      }
    } catch (x) { other.push(j.id + ': test stopped: ' + String(x).split('\n')[0]); }
    if (l.errs.length) other.push(j.id + ': page error: ' + l.errs[0]); await Promise.all([e.context().close(), l.context().close()]);
  } }));
  await br.close(); srv.close(); const show = (h, L) => console.log(`${h}: ${L.length}` + L.map(x => '\n  ' + x).join(''));
  console.log(`${lang}, ${size}, part ${part}: ${total} pages`); show('STILL ENGLISH', [...left].map(([s, i]) => `${s.slice(0, 140)}  [${i}]`)); show('CUT OFF', [...cut].map(([s, m]) => `${s}: ${m}`)); show('WRONG PAGE', wrong); show('OTHER', other);
})();
