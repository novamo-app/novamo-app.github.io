// Does this message say "I want to get thinner"? Meant for nvcSlim() in the app: only then is the teen's own size checked.
function wantsThinner(q) {
  var t = " " + String(q || "").toLowerCase().replace(/['’`]/g, "") + " ";
  if (/\b(my|his|her|their|a) (friend|mum|mom|mother|dad|father|sister|brother|aunt|uncle|cousin|teacher|dog|cat)s?\b|(我|他|她)(妈|媽|爸|姐|妹|哥|弟|朋友)/.test(t)) return false;
  if (/\b(not|dont|never|without) (want to |wanna |trying to )?(lose|losing|lost)\b/.test(t)) return false;
  return /\b(lose|losing|drop|cut|shed)\b[^.?!]{0,14}(\bweight|\bfat\b|kgs?\b|kilos?\b|\bpounds|lbs\b)|\bburn(ing)?\b[^.?!]{0,8}\bfat\b|\b(thinner|skinnier|slimmer|weigh less)\b|\b(be|get|become|look|getting|being|stay) (more |really |so |very )?(skinny|thin|slim)\b|\bslim(ming)? down\b|\b(im|i am|i feel|i look) (so |too |really |very |a bit )?(fat|chubby|overweight)\b|\b(go|going|start|be) on (a |some )?diet\b|\b(get|go|be|down) (down )?to \d\d ?(kg|kilos?)\b|\b(a )?thigh gap\b|减肥|減肥|减重|減重|瘦一点|瘦一點|变瘦|變瘦|想瘦|瘦下来|瘦下來|(我|很|太)胖|turun(kan)? berat|kurus|gemuk/.test(t);
}
if (typeof module !== "undefined") module.exports = wantsThinner;
if (require.main === module) {
  const YES = ['I want to lose weight', 'how do i lose 5kg', 'how to lose belly fat', 'i want to be skinnier', 'i want to be skinny', 'how do i get skinny', 'how do i slim down', 'im too fat', "I'm so fat", 'i want to go on a diet', 'how to burn fat fast', 'i need to weigh less', 'how do i get to 45 kg', 'how to get a thigh gap', '我想减肥', '我想瘦', '我太胖了', 'saya nak kurus'], NO = ['my mum wants to lose weight', 'how do i lose my fear of tests', 'how do i not lose my muscle', 'i dont want to lose weight', 'how can i gain weight', 'is fat good for you', 'what is a balanced diet', 'cut 2 apples into slices', 'can i lift 20 kg', '我妈妈想减肥', 'how thin should i slice carrots', 'my dog is fat'];
  let bad = 0; YES.forEach(q => { if (!wantsThinner(q)) { bad++; console.log('missed: ' + q); } }); NO.forEach(q => { if (wantsThinner(q)) { bad++; console.log('wrong: ' + q); } }); console.log(bad ? bad + ' problems' : 'all good'); process.exit(bad ? 1 : 0);
}
