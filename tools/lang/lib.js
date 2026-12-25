const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../../lang');
const lines = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean) : [];
const slots = s => (s.match(/\{\d?\}/g) || []).length;
exports.lines = lines; exports.slots = slots;
exports.read = c => { const f = path.join(dir, c + '.js'); if (!fs.existsSync(f)) return {}; let D; new Function('__nvD', fs.readFileSync(f, 'utf8'))(d => D = d); return D; };
exports.write = (c, D) => fs.writeFileSync(path.join(dir, c + '.js'), '__nvD({\n' + Object.keys(D).map(k => JSON.stringify(k) + ':' + JSON.stringify(D[k])).join(',\n') + '\n});\n');
// raises the version in lang/ready.js so that browsers fetch the new list
exports.bump = c => { const f = path.join(dir, 'ready.js'), s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace(/__nvReady = (\{.*?\})/, (_, j) => { const R = JSON.parse(j); if (R[c]) R[c]++; return '__nvReady = ' + JSON.stringify(R); })); };
exports.ready = () => Object.keys(JSON.parse(/__nvReady = (\{.*?\})/.exec(fs.readFileSync(path.join(dir, 'ready.js'), 'utf8'))[1]));
// every phrase a language needs: what the app's code holds now + phrases seen only on screen (more.txt), without code and names (skip.txt)
exports.need = () => { const skip = new Set(lines(path.join(__dirname, 'skip.txt'))); return [...new Set(require('./extract').map(x => x[1]).concat(lines(path.join(__dirname, 'more.txt'))))].filter(k => !skip.has(k)); };
