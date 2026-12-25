// What still has to be translated.   node tools/lang/todo.js            one line per language
//                                    node tools/lang/todo.js es         number|English for Spanish (numbers fit add.js es)
const { need, read, ready } = require('./lib'), c = process.argv[2], N = need();
if (c) { const D = read(c); N.forEach((k, i) => { if (!D[k]) console.log(i + '|' + k); }); }
else for (const x of ready()) if (x !== 'zh-hant') { const D = read(x), m = N.filter(k => !D[k]); console.log(x, m.length ? m.length + ' missing' : 'complete'); }
