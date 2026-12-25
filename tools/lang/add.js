// Puts translations in a word list.   node tools/lang/add.js es file.txt [more files]
// Lines: number|translation (number from todo.js, run before the app changes again) or English<TAB>translation. "-" as the translation = not text, goes to skip.txt.
const { need, read, write, bump, slots } = require('./lib'), fs = require('fs'), path = require('path'), [c, ...files] = process.argv.slice(2);
const N = need(), D = read(c), skip = []; let n = 0, bad = 0;
for (const f of files) for (const x of fs.readFileSync(f, 'utf8').split('\n')) {
  if (!x.trim()) continue;
  const m = /^(\d+)\|([\s\S]*)$/.exec(x), [k, v] = m ? [N[+m[1]], m[2]] : x.split('\t');
  if (!k || !v) { bad++; console.log('cannot read:', x); continue; }
  if (v.trim() === '-') { skip.push(k); continue; }
  if (slots(k) !== slots(v)) { bad++; console.log('slots differ:', k, '=>', v); continue; }
  if (D[k] !== v) { D[k] = v; n++; }
}
write(c, D); if (skip.length) fs.appendFileSync(path.join(__dirname, 'skip.txt'), skip.join('\n') + '\n'); if (n) bump(c);
console.log(c, n, 'phrases added or changed,', Object.keys(D).length, 'in the list,', bad, 'wrong'); process.exit(bad ? 1 : 0);
