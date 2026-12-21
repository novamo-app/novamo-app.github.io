// One command: check every move figure in index.html.
//   node tools/figcheck/run.js            -> extract + check, prints flagged moves (exit code 1 if any)
//   node tools/figcheck/run.js --sheets   -> also writes contact sheets of every move to out/sheets
const { execFileSync } = require('child_process'), path = require('path');
const here = __dirname, node = process.execPath, run = (f, a) => execFileSync(node, [path.join(here, f)].concat(a || []), { stdio: 'inherit' });
run('extract.js');
if (process.argv.includes('--sheets')) run('sheet.js');
try { run('check.js', ['--list']); } catch (e) { process.exit(1); }
const r = require(path.join(here, 'out/report.json'));
process.exit(r.flagged ? 1 : 0);
