// Camera test file from the app (team account: "Download camera test file") -> one body-points file per move,
// in the same shape landmarks.py writes, so replay.js / retest.sh can test them. Numbers only, no pictures.
// node split.js novamo-camtest-....json [keepDir] [label]   (keepDir default: /mnt/project-files/camtest/points, never this repo)
const fs = require('fs'); const path = require('path');
const [src, keep = '/mnt/project-files/camtest/points', label = 'app'] = process.argv.slice(2);
const D = JSON.parse(fs.readFileSync(src, 'utf8')); if (D.app !== 'novamo-camtest') throw new Error('Not a Novamo camera test file');
fs.mkdirSync(keep, { recursive: true });
for (const g of D.segs) {
  const slug = g.move.toLowerCase().replace(/[^a-z0-9]+/g, '-'), out = path.join(keep, `${slug}-${label}-${g.t}.json`);
  fs.writeFileSync(out, JSON.stringify({ move: g.move, fps: g.fps, ar: g.ar, frames: g.frames, app: g.res }));
  const r = g.res || {}; console.log(`${g.move}: ${g.frames.length} frames @ ${g.fps} fps, app counted ${r.r ?? '?'} reps, tapped ${r.tap ?? '?'}, lost ${r.lost ?? '?'}${r.learn ? ', lesson' : ''} -> ${out}`);
}
