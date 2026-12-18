// Loads index.html in a headless browser and dumps every move's figure:
// the frames the app really draws (after feet are added), the styles, the SVG, and the move's steps.
// Usage: node extract.js [path/to/index.html] [out.json]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const SRC = path.resolve(process.argv[2] || path.join(__dirname, '../../index.html'));
const OUT = process.argv[3] || path.join(__dirname, 'out/figs.json');
const HOOK_A = '  function figSvg(k, dur, still) {';
const HOOK_B = '    frames = withFeet(frames, side0, sty.feet);';
(async () => {
  let html = fs.readFileSync(SRC, 'utf8');
  if (!html.includes(HOOK_A) || !html.includes(HOOK_B)) throw new Error('hook lines not found in ' + SRC);
  html = html.replace(HOOK_A, '  window.__FIG = function () { return { FIGS: FIGS, LIB: LIB, MOVE_FIG: MOVE_FIG, FIG_ALT: FIG_ALT, figSvg: figSvg }; };\n' + HOOK_A)
             .replace(HOOK_B, HOOK_B + '\n    if (window.__cap) window.__cap.push({ frames: frames, sty: sty });');
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }).listen(0);
  const port = srv.address().port;
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route(/gstatic|googleapis|firebase/, r => r.abort());
  await p.goto('http://localhost:' + port + '/');
  await p.waitForFunction(() => window.__FIG, null, { timeout: 15000 });
  const data = await p.evaluate(() => {
    const F = window.__FIG(), moves = {}, out = { moves: [], figs: {} };
    F.LIB.forEach(pl => pl.moves.forEach(m => {
      if (!moves[m[0]]) moves[m[0]] = { name: m[0], fig: m[1], steps: m[2], tip: m[3], plans: [] };
      moves[m[0]].plans.push(pl.name);
    }));
    Object.keys(F.MOVE_FIG).forEach(n => { if (!moves[n]) moves[n] = { name: n, fig: F.MOVE_FIG[n], steps: [], tip: '', plans: [] }; });
    out.moves = Object.values(moves); out.alt = F.FIG_ALT;
    const keys = new Set(out.moves.map(m => m.fig));
    Object.keys(F.FIG_ALT).forEach(k => { if (F.FIGS[k + '@2']) keys.add(k + '@2'); });
    keys.forEach(k => {
      if (!F.FIGS[k]) { out.figs[k] = { missing: true }; return; }
      window.__cap = [];
      const svg = F.figSvg(k, 1.8, false), cap = window.__cap.pop(); window.__cap = null;
      const f = F.FIGS[k];
      out.figs[k] = { svg: svg, styles: f.styles || {}, prop: f.prop || '', nPoses: f.poses ? f.poses.length : 2,
        poses: f.poses ? f.poses.map(x => ({ h: x.h, p: x.p.map(s => s.split(' ').map(q => q.split(',').map(Number))) })) : null,
        frames: cap ? cap.frames.map(fr => ({ h: fr.h, p: fr.p })) : [] };
    });
    return out;
  });
  data.source = path.basename(SRC); data.when = new Date().toISOString();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(data));
  console.log('moves', data.moves.length, 'figures', Object.keys(data.figs).length, '->', OUT);
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
