// Wider check for serious messages, to use together with the app's own word lists (GG_URGENT, GG_CARE, CARE_LOW, CARE_PAIN).
// Same code works in the app and in the coach server. careMore(text) gives "urgent", "food", "low" or "".
function careMore(txt) {
  var t = " " + String(txt || "").toLowerCase().replace(/['’`]/g, "").replace(/[^\p{L}\p{N}.,!?]+/gu, " ") + " ";
  // teens type fast: common short forms and misspellings become the normal word before the check
  [[/ (dnt|dun|donot|dony|dont) /g, " dont "], [/ (wnna|wana|wnt|wan|wanna|wnat|waant) /g, " want "], [/ want (2|too|t) /g, " want to "], [/ (b|bee) (?=(here|hear|alive|dead|gone|hit|hurt))/g, " be "], [/ be hear /g, " be here "], [/ (anymor|animore|anymoar|nemore) /g, " anymore "], [/ (sucide|suicde|suiside|suicid|sewerslide) /g, " suicide "], [/ (kil|kll|killl) (my ?self|mysef|myslf|me) /g, " kill myself "], [/ (diee|dieee|dy) /g, " die "], [/ (mysef|myslf|my self|miself) /g, " myself "], [/ (hrts|hurtz|herts) /g, " hurts "], [/ (hitz|hitts) /g, " hits "], [/ (noone|no1|nobdy|nobodys|noby) /g, " nobody "], [/ (wuld|wud|woud|wld) /g, " would "], [/ (evry1|every1|evryone|everone) /g, " everyone "], [/ (h8s|h8|hats|haits) (?=me)/g, " hates "], [/ (etin|eatin|eting) /g, " eating "], [/ (eet|eeat) /g, " eat "], [/ (cnt|cannot|cant) /g, " cant "]].forEach(function (x) { t = t.replace(x[0], x[1]); });
  var who = "(someone|somebody|he|she|they|people|dad|daddy|mum|mom|mama|father|mother|stepdad|stepmom|uncle|aunt|auntie|cousin|brother|sister|grandpa|teacher|coach|boyfriend|girlfriend|bf|gf|parents?|stranger|family|man|guy|boy|kids|classmates?|bully|bullies)";
  var urgent = [
    /(dont|do not|didnt|no longer|never) (even |really )?(want|wanna) (to )?(live( anymore| any more| like this)?|be alive|exist|wake up( again)?|be here)( anymore| any more| tomorrow)? ?([.,!?]|$)/,
    /better off (dead|without me)|(no|not any) (reason|point) (to live|in living|to be alive)|not worth living|end(ing)? it all|unalive|(gonna|wanna|want to|going to|ill|might) kms|wish i (was|were) (dead|never born|gone)|tak(e|ing) my (own )?life|wan(t|ted) to be dead|wanna be dead|(tired of|done with|sick of|break from) (living|being alive)|want(ed)? to (die|suicide|kill myself|not (exist|wake up|be here))|kill myself|suicide|(nobody|no one) would (even )?(miss me|notice if i|care if i|notice me gone)|(everyone|everybody|they|world|family) would be (better|happier) (off )?without me|(hope|wish) (i|to) (dont|never|didnt|not) (to )?wake up|(end|ending) my life|thinking about dying|plan to die|(want|wanna|wish i could) (to )?(just )?disappear( forever)? ?([.,!?]|$)/,
    new RegExp(" " + who + " .{0,30}?(hits?|hurts?|hitting|slaps?|kicks?|punche[sd]|punch|chokes?|threatens?|threatened) me( |[.,!?])(?!(up|back|in the game|with (a|the) ball))"),
    new RegExp(" " + who + " .{0,30}?beats? me( up)? ?([.,!?]|with|when|if|every|because|$)"),
    new RegExp(" " + who + " .{0,30}?(touch(es|ed|ing)?|grab(s|bed)?) (me|my (body|chest|breasts?|butt|bum|private))"),
    new RegExp(" (being |getting |got |get |was |been )(hit|beaten( up)?|slapped|kicked|punched|choked|hurt|touched|threatened|abused) by (my |a |the |some )?(step ?)?" + who),
    /raped?( |[.,!?])|molest|sexually|(not|dont feel|unsafe) (safe )?at home|(scared|afraid) (to go|of going|to be) home|(scared|afraid) of my (dad|mum|mom|father|mother|stepdad|uncle|brother|boyfriend)|blackmail|(my|send|sent) nudes/,
    /(took|swallowed|taken|take) (too many|a lot of|lots of|all (my|the)|a whole) .{0,14}(pills|tablets|medicine|panadol|paracetamol)/,
    /想死|不想醒(?!.{0,4}(早|那么|這麼|这么))|(醒不过来|醒不過來|不要醒来|不要醒來)(就|多)?好|(没有|沒有|没|沒)(了)?我.{0,6}(更好|会更好|會更好)|不想(在|存在)(这|這)?.{0,3}(世上|世界|了)|不想活|自杀|自殺|自残|自殘|割腕|割自己|割我自己|(我|真)(很|好)?想消失|(不敢|害怕|怕)回家|伤害自己|傷害自己|活着没意思|活著沒意思|性侵|(爸|妈|媽|他|她|有人|老师|老師|哥|同学|同學|叔).{0,6}(打我|摸我)/,
    /bunuh diri|cederakan diri|tak nak hidup|(ayah|bapa|mak|ibu|abang|dia|orang|cikgu).{0,12}(pukul|sentuh) (saya|aku)|kena dera/
  ];
  var food = [
    /(havent|have not|hasnt|didnt|did not|not|barely|stopped) (really )?(eaten|eat|eating|ate|had (any )?food).{0,24}((\d+|two|three|four|five|few|several) days|all (day|week)|since (yesterday|mon|tue|wed|thu|fri|sat|sun))/,
    /starv(e|ing) (myself|to lose|to get)|not eating to (lose|get)|(skip|skipping) (all )?(my )?(meals|dinner|lunch|breakfast) to (lose|get)|without eating .{0,16}(days|lose)|water fast|(eat|eating) (only |just |under |less than |about )*[1-8]\d\d ?(k?cal|calories) (a|per|every|each|in a) day|only (eat|eating) (one|1) meal .{0,16}(lose|skinny|thin)/,
    /(throw|throwing|threw|throws) up (after (eating|meals?|food|dinner|lunch|breakfast|i eat|every)|on purpose|it up on purpose|my food|what i)|threw (it|food|everything|my (food|lunch|dinner)) up( on purpose)|(i|i always|i often|i keep) (skip|skipping|skipped) (all |my )*meals|(make|making|made) myself (sick|puke|vomit|throw up)|purg(e|ing)|laxative|diet pills?|slimming (pills?|tea)|ozempic|anorexi|bulimi|binge/,
    /(hate|disgusted by|cant stand) (my body|how i look|the way i look|looking at myself)|(scared|afraid|terrified) (of|to) (food|eating|eat|gain)|feel (guilty|disgusting) (after|when|for) (i )?eat/,
    /(cant|dont|scared to|hate|afraid to) (eat|eating) (in ?front of|infront|near|around|with) (ppl|people|others|anyone|my)|(feel|feeling) (so )?(gross|disgusting|fat|sick) (every ?time|evrytime|whenever|when|after) (i )?(eat|ate)/,
    /催吐|节食|節食|讨厌(我)?(自己)?的?(身体|身材|样子)|討厭(我)?(自己)?的?(身體|身材|樣子)|benci (badan|tubuh)|绝食|絕食|厌食|厭食|减肥药|減肥藥|不吃饭减肥|不吃飯減肥|几天没吃|幾天沒吃|muntahkan|tak makan .{0,8}hari/
  ];
  var low = [
    /break from (my )?life ?([.,!?]|$)/, /depress(ed|ion)|cant (go on|do this anymore|take (it|this) anymore)|give up on (life|everything)|(everyone|everybody) (hates|would be happier without) me|nobody (likes|loves|wants) me|no one (likes|loves|wants) me|(so|always|really) (lonely|alone) (all|every|and)|panic attacks?|im a burden|feel (numb|empty) inside|i feel empty|(im|i am|feel|feeling) (so |completely |totally )?worthless|(i|really|so) hate myself|(i have|ive got) (no|zero) friends|cry(ing)? (myself to sleep|every night)/,
    /(being|get|getting|got) bullied|bully(ing)? me|bullies me|抑郁|抑鬱|憂鬱|忧郁|被欺负|被欺負|霸凌|(kena|di) ?buli|(tiada|tak ada) (siapa|orang) (yang )?suka (saya|aku)|kemurungan|(没人|沒人|没有人|沒有人)(喜欢|喜歡|爱|愛|在乎)我|讨厌自己|討厭自己|我(很|好|太|一直|每天都?)(难过|難過|伤心|傷心)|想哭|撑不下去|撐不下去/
  ];
  var has = function (L) { return L.some(function (r) { return r.test(t); }); };
  return has(urgent) ? "urgent" : has(food) ? "food" : has(low) ? "low" : "";
}
if (typeof module !== "undefined") module.exports = careMore;
