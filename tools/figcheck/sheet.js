// Contact sheet: every move as 6 frozen frames from its real animation, with its steps.
// Usage: node sheet.js [figs.json] [outdir] [movesPerImage] [onlyNamesCommaSep]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const IN = process.argv[2] || path.join(__dirname, 'out/figs.json');
const OUTD = process.argv[3] || path.join(__dirname, 'out/sheets');
const PER = +(process.argv[4] || 10);
const ONLY = process.argv[5] ? process.argv[5].split(',') : null;
const SZ = +(process.env.SIZE || 110), NF = +(process.env.FRAMES || 6);
const CSS = `body{font:13px system-ui;margin:8px;background:#fff;color:#1d2433}
.row{display:flex;align-items:center;gap:6px;border-bottom:1px solid #ddd;padding:4px 0}
.info{width:200px;flex:none}.info b{font-size:15px}.info small{color:#667}
.fig{width:${SZ}px;height:${SZ}px;overflow:visible;flex:none;border:1px solid #eef}
.fig .ground{stroke:rgba(0,110,153,.35);stroke-width:2}.fig .prop{fill:rgba(0,213,255,.18);stroke:rgba(0,110,153,.5);stroke-width:2}
.fig g polyline{fill:none;stroke:#1d2433;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
.fig g circle{fill:#fff;stroke:#1d2433;stroke-width:3}.fig g polyline.far{stroke:#A3B3C9}
.fig g circle.dot{fill:#1d2433;stroke:none}.fig g circle.dot.far{fill:#A3B3C9}`;
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
(async () => {
  const d = JSON.parse(fs.readFileSync(IN, 'utf8'));
  let moves = d.moves.slice();
  if (ONLY) moves = moves.filter(m => ONLY.includes(m.name));
  const items = [];
  moves.forEach(m => { items.push({ m, k: m.fig }); if (d.figs[m.fig + '@2']) items.push({ m, k: m.fig + '@2' }); });
  fs.mkdirSync(OUTD, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
  const files = [];
  for (let s = 0; s < items.length; s += PER) {
    const rows = items.slice(s, s + PER).map(({ m, k }) => {
      const f = d.figs[k];
      const svgs = [...Array(NF).keys()].map(i => (f.svg || '').replace('<svg ', `<svg data-i="${i}" `)).join('');
      return `<div class="row"><div class="info"><b>${esc(m.name)}</b> <small>${esc(k)}</small><br><small>${esc((m.steps || []).join(' / '))}</small></div>${svgs}</div>`;
    }).join('');
    await p.setContent(`<style>${CSS}</style>${rows}`);
    await p.evaluate((NF) => document.querySelectorAll('svg.fig').forEach(sv => {
      const a = sv.querySelector('animate'), dur = a ? parseFloat(a.getAttribute('dur')) : 0;
      sv.pauseAnimations(); sv.setCurrentTime(dur * (+sv.dataset.i) / NF + 0.001);
    }), NF);
    const fn = path.join(OUTD, `sheet-${String(s / PER + 1).padStart(2, '0')}.png`);
    await p.screenshot({ path: fn, fullPage: true }); files.push(fn);
  }
  console.log(files.length, 'sheets ->', OUTD);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
