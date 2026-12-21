// node preview.js figs/<key>.json out.png [n]  -> n frames of a captured figure side by side (raw lines, no feet)
const { chromium } = require('playwright'); const d = require(require('path').resolve(process.argv[2]));
const n = +(process.argv[4] || 6), fr = d.frames, pick = [...Array(Math.min(n, fr.length)).keys()].map(i => fr[Math.round(i * (fr.length - 1) / Math.max(1, n - 1))]);
const st = i => (d.styles || {})[i] ? 'stroke:#A3B3C9' : '';
const svg = f => `<svg viewBox="0 0 100 100" width="200" height="200"><line x1="0" y1="92" x2="100" y2="92" stroke="#9cc" stroke-width="1"/>` + f.p.map((l, i) => `<polyline points="${l.map(q => q.join(',')).join(' ')}" style="fill:none;stroke:#1d2433;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;${st(i)}"/>`).join('') + `<circle cx="${f.h[0]}" cy="${f.h[1]}" r="5.5" fill="#fff" stroke="#1d2433" stroke-width="2"/></svg>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 200 * pick.length, height: 200 } });
  await p.setContent('<body style="margin:0;display:flex">' + pick.map(svg).join('') + '</body>'); await p.screenshot({ path: process.argv[3] }); await b.close(); })();
