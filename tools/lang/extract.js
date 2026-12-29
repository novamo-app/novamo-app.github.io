// All the English words of the app, as [line, phrase, kind]. "{}" stands for a value the app fills in.   needs: npm i acorn
const fs = require('fs'), a = require('acorn'), path = require('path');
const file = path.join(__dirname, '../../index.html'), s = fs.readFileSync(file, 'utf8');
const re=/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/g;let m;const html=s.replace(re,'\n').replace(/<!--[\s\S]*?-->/g,'');
const out=new Map(); const ents={amp:'&',lt:'<',gt:'>',quot:'"',nbsp:' ',rarr:'→',larr:'←',times:'×',middot:'·',ndash:'–',mdash:'—',hellip:'…',rsquo:'’',lsquo:'‘',copy:'©',check:'✓'};
const dec=x=>x.replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&(\w+);/g,(q,n)=>ents[n]||q);
function add(p,ln,k){p=dec(p).replace(/\s+/g,' ').trim();if(!/[A-Za-z]{2}/.test(p.replace(/\{\}/g,'')))return;if(!out.has(p))out.set(p,[ln,k])}
function vis(x,ln,raw){
 x=x.replace(/<(svg|style)\b[\s\S]*?<\/\1>/g,'\u0001');
 if(raw){ // drop a leading piece that ends an open tag / trailing open tag
  const g=x.indexOf('>'),l=x.indexOf('<');if(g>=0&&(l<0||g<l)&&/[="']/.test(x.slice(0,g+1)))x=x.slice(g+1);}
 for(const at of x.matchAll(/(?:placeholder|aria-label|title|alt)="([^"]{2,})"/g))add(at[1],ln,'attr');
 x.replace(/<\/?[a-zA-Z!][^>]*(>|$)/g,'\u0001').split('\u0001').forEach(p=>add(p,ln,raw?'js':'html'))}
const NONUI=/^[a-z0-9_\-#.:\[\]="',>+*()@/%~^$|]+$/i;
function look(v,ln){ if(/^\s*[a-z][\w-]*$/.test(v)&&!/^[a-z]+$/.test(v))return; // ids
 if(/^[#.][\w-]/.test(v)&&!/ [a-z]+ [a-z]+ /.test(v))return; if(/^[MLCQAZHVmlcqazhv][\d\s.,\-A-Za-z]*$/.test(v)&&/\d/.test(v)&&!/[a-z]{3}/i.test(v))return;
 if(/^(https?:|data:|rgba?\(|cubic|translate|scale)/.test(v))return; if(/\{[^}]*:[^}]*\}/.test(v)&&/[;{]/.test(v)&&v.length>40&&!/<p|<b/.test(v))return;
 vis(v,ln,true)}
let base=0;
function walk(n,par){ if(!n||typeof n!='object')return; if(Array.isArray(n)){n.forEach(c=>walk(c,par));return}
 if(!n.type)return;
 const ln=()=>base+n.loc.start.line-1;
 if(n.type=='BinaryExpression'&&n.operator=='+'){const parts=[],str=x=>x.type=='Literal'?typeof x.value=='string':x.type=='BinaryExpression'&&x.operator=='+'&&(str(x.left)||str(x.right));(function f(x){if(x.type=='BinaryExpression'&&x.operator=='+'&&str(x)){f(x.left);f(x.right)}else parts.push(x)})(n); // (i + 1) is one value
  if(parts.some(p=>p.type=='Literal'&&typeof p.value=='string')){look(parts.map(p=>p.type=='Literal'?String(p.value):'{}').join(''),ln());parts.forEach(p=>{if(p.type!='Literal')walk(p,n)});return}}
 if(n.type=='TemplateLiteral'){look(n.quasis.map((q,i)=>q.value.cooked+(i<n.expressions.length?'{}':'')).join(''),ln());n.expressions.forEach(e=>walk(e,n));return}
 if(n.type=='Literal'){if(typeof n.value=='string')look(n.value,ln());return}
 if(n.type=='CallExpression'){const c=n.callee,nm=c.name||(c.property&&c.property.name);if(/^(\$|querySelector|querySelectorAll|closest|getElementById|addEventListener|removeEventListener|getAttribute|setAttribute|hasAttribute|removeAttribute|createElement|createElementNS|matches|toggle|contains|getItem|removeItem|indexOf|getContext|setProperty|toLocaleDateString|toLocaleTimeString)$/.test(nm)){walk(c,n);n.arguments.forEach((x,i)=>{if(nm=='setAttribute'&&i==1&&/label|title|placeholder|alt/.test((n.arguments[0]||{}).value||''))walk(x,n);else if(x.type!='Literal'&&nm!='setAttribute')walk(x,n)});return}}
 if(n.type=='BinaryExpression'&&/^[!=]=/.test(n.operator)){[n.left,n.right].forEach(x=>x.type!='Literal'&&walk(x,n));return}
 if(n.type=='SwitchCase'){walk(n.consequent,n);return}
 if(n.type=='Property'){if(n.computed)walk(n.key,n);else if(n.key.type=='Literal'&&/[A-Z]| /.test(n.key.value))look(String(n.key.value),ln());walk(n.value,n);return}
 if(n.type=='MemberExpression'){walk(n.object,n);if(n.computed&&n.property.type!='Literal')walk(n.property,n);return}
 for(const k in n)if(k!='loc'&&k!='type')walk(n[k],n)}
while(m=re.exec(s)){if(m[1]!='script'||m[3].length<50)continue;base=s.slice(0,m.index).split('\n').length;walk(a.parse(m[3],{ecmaVersion:2022,locations:true}))}
// the games (games/*.js) are loaded on their own
for(const g of fs.readdirSync(path.join(__dirname,'../../games'))){base=1;walk(a.parse(fs.readFileSync(path.join(__dirname,'../../games',g),'utf8'),{ecmaVersion:2022,locations:true}))}
vis(html,0,false);

const junk = (k, t) => /^[a-z][a-z0-9]*([A-Z][a-z0-9]*)+$|^[a-z0-9]+([-_.][a-z0-9]+)+$|^[\w-]+=|^\W*(px|rgba|var\()|^(viewBox|stroke|fill|width|x1|cx)/.test(k) || /^#[0-9A-F]{3,8}$/i.test(k) || t !== 'html' && /^[a-z]{2,14}$/.test(k)
  || /^(https?|www)|\.(mp3|jpg|webp|js|com)$|^(do|part|lib|vid|prog):/.test(k) || /^[A-Z][A-Z_0-9]{2,}$/.test(k) && /_/.test(k) || /^[\w-]+(\.[\w-]+)*( [.#>\[][\w\-="\].#]+)+$/.test(k)
  || /^(\{\}[ :]?)?[a-z-]+:/.test(k) && /px|\d|none|hidden|auto|var|flex|solid/.test(k) || /[{};]\s*[a-z-]+:|\[data-|\bcubic-|stroke=|class=|rgba?\(|translate|gradient/.test(k) || /^[a-z]{1,6}-\{\}$/.test(k);
module.exports = [...out].filter(([k, [l, t]]) => !junk(k, t)).map(([k, [l, t]]) => [l, k, t]);
if (require.main === module) console.log(module.exports.map(x => x[0] + '|' + x[1]).join('\n'));
