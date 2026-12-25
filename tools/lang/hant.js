// Traditional Chinese is made from Simplified Chinese (Taiwan wording).   node tools/lang/hant.js   needs: npm i opencc-js
const { read, write, bump } = require('./lib'), { Converter } = require('opencc-js'), cv = Converter({ from: 'cn', to: 'twp' });
// Taiwan words the converter does not know: [what it writes, what it should be], longer ones first
const FIX = '平板支撐,棒式;平板撐,棒式;俯臥撐,伏地挺身;臥推,臥推;弓步蹲,弓箭步蹲;弓步,弓箭步;拉伸,伸展;芝士,起司;乳酪,起司;酸奶,優格;土豆,馬鈴薯;三文魚,鮭魚;牛油果,酪梨;西蘭花,青花菜;紅薯,地瓜;獼猴桃,奇異果;薯片,洋芋片;小吃,小吃;外賣,外送;公交,公車;乒乓球,桌球;二維碼,QR Code;賬號,帳號;反饋,回饋;瑜伽,瑜珈;校醫,學校護理師;食堂,學生餐廳;輔導員,輔導老師;周圍,@1;四周,@2;周到,@3;周,週;@1,周圍;@2,四周;@3,周到'.split(';').map(x => x.split(','));
const MENU = /top menu/i; // "菜单" is food everywhere except in the browser's top menu
const S = read('zh'), old = JSON.stringify(read('zh-hant')), D = {};
for (const k in S) { let v = cv(S[k]).replace(/“/g, '「').replace(/”/g, '」').replace(/‘/g, '『').replace(/’/g, '』'); for (const [a, b] of FIX) v = v.split(a).join(b); if (!MENU.test(k)) v = v.replace(/選單/g, '菜單'); D[k] = v; }
write('zh-hant', D); if (JSON.stringify(D) !== old) bump('zh-hant'); console.log('zh-hant', Object.keys(D).length);
