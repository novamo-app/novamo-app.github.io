// Every text that is different in the China copy: [exact text in index.html, new text, how many times (default 1)].
// index.html itself is never edited. If a text changes there, the build stops and names it, so nothing Google-only slips through.
// New wording is written in Chinese here, because the language files only know the app's own English sentences.
// A help text is always swapped as one whole paragraph: half a paragraph would lose its translation.
const TALK = "Malaysia: Talian HEAL 15555 or Befrienders 03-7627 2929. USA: call or text 988.";
const OTHER = ' Other countries: <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a>';
const LINE = "全国心理援助热线：12356。(Mental health helpline: call 12356.)";

export default ({ site, host, adminUid }) => [
  // where the app lives, and who may open the team page
  [`var CLOUD_OK = /github\\.io$/.test(location.hostname) || /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname);`, "var CLOUD_OK = true;"],
  [/var FB_CONFIG = \{[^\n]*\};/, "var FB_CONFIG = {};"],
  [`"https://www.gstatic.com/firebasejs/" + FB_VER + "/firebase-" + name + "-compat.js"`, '"about:blank"'], // never runs: window.firebase is already there
  [/var ADMIN_UID = "\w+";/, `var ADMIN_UID = ${JSON.stringify(adminUid || "PASTE_YVONNE_UID")};`],
  ["https://novamo-app.github.io/", site, "all"],
  ["novamo-app.github.io", host, "all"],

  // servers: the coach and the feedback box go through our own server (client/novamo-cn.js answers "cn:")
  ["https://novamo-coach.nnyyty123.workers.dev/", "cn:coach"],
  [/https:\/\/docs\.google\.com\/forms\/[^"]*/, "cn:form/"],
  ['toast("Opened the form. Tap Submit there.")', 'toast("没有发送成功，请检查网络后再试。")', 2],
  [`socClose(); toast("没有发送成功，请检查网络后再试。"); if (blk) frRemove(pid, true);`, `$("repSend").disabled = false; toast("没有发送成功，请检查网络后再试。");`],

  // videos: Bilibili searches instead of YouTube searches
  ["https://www.youtube.com/results?search_query=", "https://search.bilibili.com/all?keyword=", 2],
  ["Opens YouTube. Videos belong to their creators.", "点击后会打开哔哩哔哩。视频版权归原作者所有。"],
  ["<b>Watch on YouTube: ' + v[0] + '</b>", "<b>在哔哩哔哩观看：' + v[0] + '</b>"],
  ["▶ Watch a real video on YouTube", "▶ 在哔哩哔哩看真人视频"],
  ["&#9654; Watch how on YouTube", "&#9654; 在哔哩哔哩看做法"],
  ["Opens a YouTube search. Videos belong to their creators. Pick a cooking video, not a diet one.", "点击后会打开哔哩哔哩搜索。视频版权归原作者所有。请选做菜视频，不要选减肥视频。"],

  // calendar: the file that works in every phone calendar stays, the Google button goes
  [/'<a class="cm-pill" href="' \+ esc\(wdGcal\(p\)\)[^\n]*Google Calendar<\/a>' \+/, ""],
  [/"https:\/\/calendar\.google\.com[^"]*"/, '""'],
  ["'Apple or Outlook calendar</button>'", "'加到手机日历</button>'"],

  // camera coach and fonts: our own copies
  ["https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/", "pose/"],
  ["loaded from cdn.jsdelivr.net", "loaded from our own site"],
  ['<link rel="preconnect" href="https://fonts.googleapis.com">\n', ""],
  [/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="cn/fonts.css">'],

  // sign-in: phone or email with a code
  ["Sign in with Google or your email and your streak, badges and plan follow you to your phone, iPad and laptop. We only save your Novamo progress. Never your weight, height or photos.", "用手机号或邮箱登录，你的连续天数、徽章和计划就会同步到手机、平板和电脑。我们只保存你的 Novamo 进度，不保存体重、身高和照片。"],
  [">Sign in with Google</button>", ">手机号或邮箱登录</button>", 4],
  ['id="gateSkip" type="button">I don\'t have an email', 'id="gateSkip" type="button">暂时不登录'],
  ["Your browser blocked the Google window. Tap Sign in with Google again, or use your email.", "登录没有打开，请再点一次。"],
  ["Google sign-in doesn't work in this browser. Use your email, or open the site in Safari or Chrome.", "这个浏览器不能登录，请换一个浏览器打开。"],
  ["Sign-in did not work. Try again, or use your email.", "登录没有成功，请再试一次。"],
  ["Getting Google sign-in ready...", "正在准备登录…"],
  ["<b>We keep:</b> your email, the day you signed up,", "<b>我们保存：</b>你的手机号或邮箱、注册日期、连续天数，以及你用过的训练和计划，用来把 Novamo 做得更好。</li><li hidden>"],

  // help numbers
  ["Feeling unsafe, or low most days for 2 weeks? Please talk to a trusted adult: a parent, teacher or school counselor. " + TALK, "觉得不安全，或者连续两周大多数时候情绪低落？请告诉信任的大人：爸妈、老师或学校心理老师。" + LINE],
  ["Tell a trusted adult right away: a parent, teacher or school nurse. If you are in danger or feel very unwell, call your local emergency number (999 in Malaysia, 911 in the US, 112 in many countries).", "马上告诉信任的大人：爸妈、老师或校医。如果你有危险，或者身体非常不舒服，请马上拨打 120（急救）或 110（报警）。(Call 120 for an ambulance or 110 for the police.)"],
  ["If you are thinking about hurting yourself, you can talk to someone right now. " + TALK + OTHER, "如果你想伤害自己，现在就可以找人说说。" + LINE],
  ["You can also talk to someone right now. " + TALK + OTHER, "你也可以现在就找人说说。" + LINE],
  ["Talk to a parent, school counselor or doctor. In Malaysia you can call Talian HEAL 15555 or Befrienders 03-7627 2929. In the US, call or text 988. You are not alone.", "跟爸妈、学校心理老师或医生说。你不是一个人。" + LINE],

  // 14 and up in China: under 14 the law asks for a parent's consent and special rules
  ["if (age < 13) {", "if (age < 14) {"],
  ["(+p[0] + 13)", "(+p[0] + 14)"],
  [/"Come back on your 13th birthday, " \+ [^\n]*?p\[0\] \+ "[^"]*"/, '"等你 14 岁生日那天（" + p[0] + "年" + (+p[1]) + "月" + (+p[2]) + "日）再来吧，我们会和你一起庆祝！🎂💚"'],
  ["Come back when you are 13!", "等你 14 岁再来吧！"],
  ["Novamo is made for teens 13 and up, so it's not ready for you yet. You can still have fun moving today:", "Novamo 是给 14 岁及以上的青少年用的，现在还不适合你。不过今天也可以动一动，玩得开心："],
  ["<i></i> Teens 13+ <i></i>", "<i></i> 14 岁及以上 <i></i>"],
  ["Free personal coach for teens 13+", "14 岁以上青少年的免费私人教练"],
  ["Workouts, food, sleep and tracking in one free app for teens 13+. Scroll down to watch her story.", "训练、饮食、睡眠和记录，都在这个给 14 岁以上青少年的免费应用里。往下滑，看看她的故事。"],
  ["Novamo · Made for teens 13+", "Novamo · 为 14 岁以上青少年打造"],
  ["Made for teens 13+. We never sell your data or show you ads. Friends only see your nickname.", "为 14 岁以上青少年打造。我们不卖你的数据，也没有广告。朋友只能看到你的昵称。"],
  ["</svg>13+ only</span>", "</svg>仅限 14 岁以上</span>"],
  ["Novamo is for teens 13+. This app is not medical advice. Talk to a parent and a doctor before starting a new workout, and stop if anything hurts.</footer>", "Novamo 适合 14 岁及以上的青少年。本应用不提供医疗建议。开始新的训练前，请先和家长、医生商量；如果哪里疼，请马上停下。</footer>\n<!--CN-FOOT-->"],
  ["Novamo is for teens 13+. Tell a parent or guardian you are using it.", "Novamo 适合 14 岁及以上的青少年。请告诉家长你在使用它。"],
  ["friend streaks and easy food swaps for teens 13+.", "friend streaks and easy food swaps for teens 14+."],
  ["fitness and healthy food website for teens 13+.", "fitness and healthy food website for teens 14+."],
  ["<b>RM0</b>", "<b>¥0</b>"],

  // AI: off until the AI registration is done. Until then every question goes to the checked answers in the Guide.
  ["    if (a.n >= NVA_FREE) { a.log.push(", "    if (!window.NVCN.ai) { nvcAsk(q); return; }\n    if (a.n >= NVA_FREE) { a.log.push("],
  ["(left > 0 ? left + ' of ' + NVA_FREE + ' AI chats left today' : 'AI chats done for today')", "(!window.NVCN.ai ? '核对过的答案' : left > 0 ? left + ' of ' + NVA_FREE + ' AI chats left today' : 'AI chats done for today')"],
  ["AI coach: it can get things wrong. Don\\'t share your name, school or address. Serious things go to a grown-up you trust.", "' + (window.NVCN.ai ? 'AI coach: it can get things wrong. Don\\'t share your name, school or address. Serious things go to a grown-up you trust.' : 'AI 聊天还在办理备案。现在先用核对过的答案回答你。') + '"],
  ["Your photo goes to our AI to read the food. We don\\'t keep it. Only photograph the food, not people.", "' + (window.NVCN.ai ? 'Your photo goes to our AI to read the food. We don\\'t keep it. Only photograph the food, not people.' : '拍照识别还在办理备案，现在可以直接输入你吃了什么。') + '"],
  [`else if (a === "fphoto") { var f`, `else if (a === "fphoto") { if (!window.NVCN.ai) { toast("拍照识别很快开放，先输入你吃了什么吧。"); return; } var f`]
];

// If one of these is still in the finished copy, something in it would not load in mainland China.
export const BLOCKED = /googleapis|gstatic|google\.com|youtube|youtu\.be|workers\.dev|firebaseapp|firebaseio|firebasestorage|github\.io|jsdelivr|claude\.ai\/|findahelpline|Befrienders|Talian HEAL/i;
