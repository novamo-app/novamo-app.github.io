// Every text that is different in the China copy: [exact text in index.html, new text, how many times (default 1)].
// index.html itself is never edited. If a text changes there, the build stops and names it, so nothing Google-only slips through.
// New wording is in English, like the app itself; its Chinese goes in words.mjs.
// A help text is always swapped as one whole paragraph: half a paragraph would lose its translation.
const TALK = "Malaysia: Talian HEAL 15555 or Befrienders 03-7627 2929. USA: call or text 988.";
const OTHER = ' Other countries: <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a>';
const LINE = "Mental health helpline: call 12356.";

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
  ['toast("Opened the form. Tap Submit there.")', 'toast("Could not send it. Check your internet and try again.")', 2],
  [`socClose(); toast("Could not send it. Check your internet and try again."); if (blk) frRemove(pid, true);`, `$("repSend").disabled = false; toast("Could not send it. Check your internet and try again.");`],

  // videos: Bilibili searches instead of YouTube searches
  ["https://www.youtube.com/results?search_query=", "https://search.bilibili.com/all?keyword=", 2],
  ["Opens YouTube. Videos belong to their creators.", "Opens Bilibili. Videos belong to their creators."],
  ["<b>Watch on YouTube: ' + v[0] + '</b>", "<b>Watch on Bilibili: ' + v[0] + '</b>"],
  ["▶ Watch a real video on YouTube", "▶ Watch a real video on Bilibili"],
  ["&#9654; Watch how on YouTube", "&#9654; Watch how on Bilibili"],
  ["Opens a YouTube search. Videos belong to their creators. Pick a cooking video, not a diet one.", "Opens a Bilibili search. Videos belong to their creators. Pick a cooking video, not a diet one."],

  // calendar: the file that works in every phone calendar stays, the Google button goes
  [/'<a class="cm-pill" href="' \+ esc\(wdGcal\(p\)\)[^\n]*Google Calendar<\/a>' \+/, ""],
  [/"https:\/\/calendar\.google\.com[^"]*"/, '""'],
  ["'Apple or Outlook calendar</button>'", "'Add to my phone calendar</button>'"],

  // camera coach and fonts: our own copies
  ["https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/", "pose/"],
  ["loaded from cdn.jsdelivr.net", "loaded from our own site"],
  ['<link rel="preconnect" href="https://fonts.googleapis.com">\n', ""],
  [/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="cn/fonts.css">'],

  // sign-in: phone or email with a code
  ["Sign in with Google or your email and your streak, badges and plan follow you to your phone, iPad and laptop. We only save your Novamo progress. Never your weight, height or photos.", "Sign in with your phone number or email and your streak, badges and plan follow you to your phone, iPad and laptop. We only save your Novamo progress. Never your weight, height or photos."],
  [">Sign in with Google</button>", ">Sign in with phone or email</button>", 4],
  ['id="gateSkip" type="button">I don\'t have an email', 'id="gateSkip" type="button">Not now'],
  ["Your browser blocked the Google window. Tap Sign in with Google again, or use your email.", "Sign-in did not open. Tap it again."],
  ["Google sign-in doesn't work in this browser. Use your email, or open the site in Safari or Chrome.", "Sign-in does not work in this browser. Try another browser."],
  ["Sign-in did not work. Try again, or use your email.", "Sign-in did not work. Try again."],
  ["Getting Google sign-in ready...", "Getting sign-in ready..."],
  ["<b>We keep:</b> your email, the day you signed up,", "<b>We keep:</b> your phone number or email, the day you signed up,"],

  // help numbers
  ["Feeling unsafe, or low most days for 2 weeks? Please talk to a trusted adult: a parent, teacher or school counselor. " + TALK, "Feeling unsafe, or low most days for 2 weeks? Please talk to a trusted adult: a parent, teacher or school counselor. " + LINE],
  ["Tell a trusted adult right away: a parent, teacher or school nurse. If you are in danger or feel very unwell, call your local emergency number (999 in Malaysia, 911 in the US, 112 in many countries).", "Tell a trusted adult right away: a parent, teacher or school nurse. If you are in danger or feel very unwell, call 120 (ambulance) or 110 (police)."],
  ["If you are thinking about hurting yourself, you can talk to someone right now. " + TALK + OTHER, "If you are thinking about hurting yourself, you can talk to someone right now. " + LINE],
  ["You can also talk to someone right now. " + TALK + OTHER, "You can also talk to someone right now. " + LINE],
  ["Talk to a parent, school counselor or doctor. In Malaysia you can call Talian HEAL 15555 or Befrienders 03-7627 2929. In the US, call or text 988. You are not alone.", "Talk to a parent, school counselor or doctor. You can call the mental health helpline on 12356. You are not alone."],

  // 14 and up in China: under 14 the law asks for a parent's consent and special rules
  ["if (age < 13) {", "if (age < 14) {"],
  ["(+p[0] + 13)", "(+p[0] + 14)"],
  [/"Come back on your 13th birthday, " \+ [^\n]*?p\[0\] \+ "[^"]*"/, `"Come back on your 14th birthday, " + p[0] + "-" + p[1] + "-" + p[2] + ". We'll be here to celebrate with you! 🎂💚"`],
  ["Come back when you are 13!", "Come back when you are 14!"],
  ["Novamo is made for teens 13 and up, so it's not ready for you yet. You can still have fun moving today:", "Novamo is made for teens 14 and up, so it's not ready for you yet. You can still have fun moving today:"],
  ["<i></i> Teens 13+ <i></i>", "<i></i> Teens 14+ <i></i>"],
  ["Free personal coach for teens 13+", "Free personal coach for teens 14+"],
  ["Workouts, food, sleep and tracking in one free app for teens 13+. Scroll down to watch her story.", "Workouts, food, sleep and tracking in one free app for teens 14+. Scroll down to watch her story."],
  ["Novamo · Made for teens 13+", "Novamo · Made for teens 14+"],
  ["Made for teens 13+. We never sell your data or show you ads. Friends only see your nickname.", "Made for teens 14+. We never sell your data or show you ads. Friends only see your nickname."],
  ["</svg>13+ only</span>", "</svg>14+ only</span>"],
  ["Novamo is for teens 13+. This app is not medical advice. Talk to a parent and a doctor before starting a new workout, and stop if anything hurts.</footer>", "Novamo is for teens 14+. This app is not medical advice. Talk to a parent and a doctor before starting a new workout, and stop if anything hurts.</footer>\n<!--CN-FOOT-->"],
  ["Novamo is for teens 13+. Tell a parent or guardian you are using it.", "Novamo is for teens 14+. Tell a parent or guardian you are using it."],
  ["friend streaks and easy food swaps for teens 13+.", "friend streaks and easy food swaps for teens 14+."],
  ["fitness and healthy food website for teens 13+.", "fitness and healthy food website for teens 14+."],
  ["<b>RM0</b>", "<b>¥0</b>"],

  // AI: off until the AI registration is done. Until then every question goes to the checked answers in the Guide.
  ["    if (a.n >= NVA_FREE) { a.log.push(", "    if (!window.NVCN.ai) { nvcAsk(q); return; }\n    if (a.n >= NVA_FREE) { a.log.push("],
  ["(left > 0 ? left + ' of ' + NVA_FREE + ' AI chats left today' : 'AI chats done for today')", "(!window.NVCN.ai ? 'checked answers' : left > 0 ? left + ' of ' + NVA_FREE + ' AI chats left today' : 'AI chats done for today')"],
  ["AI coach: it can get things wrong. Don\\'t share your name, school or address. Serious things go to a grown-up you trust.", "' + (window.NVCN.ai ? 'AI coach: it can get things wrong. Don\\'t share your name, school or address. Serious things go to a grown-up you trust.' : 'AI chat is waiting for its registration. For now I answer with checked answers.') + '"],
  ["Your photo goes to our AI to read the food. We don\\'t keep it. Only photograph the food, not people.", "' + (window.NVCN.ai ? 'Your photo goes to our AI to read the food. We don\\'t keep it. Only photograph the food, not people.' : 'Plate photos are waiting for their registration. For now, type what you ate.') + '"],
  [`else if (a === "fphoto") { var f`, `else if (a === "fphoto") { if (!window.NVCN.ai) { toast("Plate photos are waiting for their registration. For now, type what you ate."); return; } var f`]
];

// If one of these is still in the finished copy, something in it would not load in mainland China.
export const BLOCKED = /googleapis|gstatic|google\.com|youtube|youtu\.be|workers\.dev|firebaseapp|firebaseio|firebasestorage|github\.io|jsdelivr|claude\.ai\/|findahelpline|Befrienders|Talian HEAL/i;
